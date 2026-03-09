import { CONFIG } from '../config.js';
import { COMMANDS } from './command-types.js';

/**
 * Translates commands into physics: velocity and rotation.
 * Runs each tick, reads the current command, applies forces.
 */
export function createCommandExecutor(ecsWorld, physicsSync, commandQueue, eventBus) {
  let playerEntityId = null;
  let facingAngle = 0;
  let turnTarget = null;
  let isSniffing = false;
  let isListening = false;
  let isLooking = false;
  let lookingTicksRemaining = 0;
  const LOOK_DURATION_TICKS = 30; // ~0.5s sim time
  let lastNarratedAction = null;

  const TURN_AMOUNT = Math.PI / 2;

  function narrateAction(text) {
    if (text === lastNarratedAction) return;
    lastNarratedAction = text;
    eventBus.emit('narrative-text', { text, type: 'action', intensity: 0.15 });
  }

  function getVelocityForDirection(optionId) {
    const speed = CONFIG.WALK_SPEED;
    let angle = facingAngle;

    switch (optionId) {
      case 'forward': break;
      case 'backward': angle += Math.PI; break;
      case 'left': angle -= Math.PI / 2; break;
      case 'right': angle += Math.PI / 2; break;
      default: break;
    }

    return {
      x: Math.sin(angle) * speed,
      z: Math.cos(angle) * speed,
    };
  }

  return {
    setPlayer(entityId) {
      playerEntityId = entityId;
    },

    getFacingAngle() {
      return facingAngle;
    },

    getPlayerState() {
      if (!playerEntityId) return null;
      const transform = ecsWorld.getComponent(playerEntityId, 'transform');
      const cmd = commandQueue.current();
      const isMoving = cmd && cmd.verbId === 'walk';

      return {
        position: transform ? { ...transform.position } : { x: 0, y: 0, z: 0 },
        facing: facingAngle,
        isMoving: !!isMoving,
        isSniffing,
        isListening,
        isLooking,
      };
    },

    update(simDt) {
      if (!playerEntityId) return;
      isSniffing = false;
      isListening = false;
      if (lookingTicksRemaining > 0) {
        lookingTicksRemaining--;
        isLooking = true;
      } else {
        isLooking = false;
      }

      const cmd = commandQueue.current();
      if (!cmd) {
        physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });
        return;
      }

      switch (cmd.verbId) {
        case 'walk': {
          const vel = getVelocityForDirection(cmd.optionId || 'forward');
          physicsSync.applyPlayerVelocity(playerEntityId, vel);
          narrateAction('Walking.');
          if (commandQueue.hasQueued() && commandQueue.current() === cmd) {
            commandQueue.completeCurrent();
          }
          break;
        }

        case 'turn': {
          if (turnTarget === null) {
            const direction = cmd.optionId === 'left' ? -1 : 1;
            turnTarget = facingAngle + direction * TURN_AMOUNT;
            narrateAction(cmd.optionId === 'left' ? 'Turning left.' : 'Turning right.');
          }

          const turnSpeed = (CONFIG.TURN_SPEED * Math.PI) / 180;
          const remaining = turnTarget - facingAngle;
          const step = Math.sign(remaining) * Math.min(Math.abs(remaining), turnSpeed * simDt);
          facingAngle += step;

          physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });

          if (Math.abs(turnTarget - facingAngle) < 0.01) {
            facingAngle = turnTarget;
            turnTarget = null;
            commandQueue.completeCurrent();
          }
          break;
        }

        case 'stop': {
          physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });
          narrateAction('Still.');
          if (commandQueue.hasQueued()) {
            commandQueue.completeCurrent();
          }
          break;
        }

        case 'smell': {
          isSniffing = true;
          physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });
          narrateAction('Sniffing.');
          commandQueue.consumeCurrent();
          break;
        }

        case 'listen': {
          isListening = true;
          physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });
          narrateAction('Listening.');
          commandQueue.consumeCurrent();
          break;
        }

        case 'look': {
          isLooking = true;
          lookingTicksRemaining = LOOK_DURATION_TICKS;
          physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });
          narrateAction('Looking around.');
          commandQueue.consumeCurrent();
          break;
        }

        case 'touch': {
          physicsSync.applyPlayerVelocity(playerEntityId, { x: 0, z: 0 });
          narrateAction('Reaching out.');
          // Emit a touch probe event — the narrative engine handles nearby contacts
          eventBus.emit('touch-action', { entityId: playerEntityId, facing: facingAngle });
          commandQueue.consumeCurrent();
          break;
        }
      }
    },
  };
}
