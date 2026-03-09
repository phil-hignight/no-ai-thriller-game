/**
 * Soft boundary system.
 * Checks if player has wandered beyond the play area.
 * Resets position and emits a system message.
 * Explicitly a prototype guardrail, not an in-fiction element.
 */
import { CONFIG } from '../config.js';

export function createBoundarySystem(ecsWorld, physicsSync, eventBus) {
  let playerEntityId = null;

  return {
    setPlayer(entityId) {
      playerEntityId = entityId;
    },

    update() {
      if (!playerEntityId) return;

      const transform = ecsWorld.getComponent(playerEntityId, 'transform');
      if (!transform) return;

      const { x, z } = transform.position;
      const distSq = x * x + z * z;

      if (distSq > CONFIG.BOUNDARY_RADIUS * CONFIG.BOUNDARY_RADIUS) {
        // Reset player to origin
        const physBody = ecsWorld.getComponent(playerEntityId, 'physicsBody');
        if (physBody) {
          physBody.body.position.set(0, CONFIG.PLAYER_RADIUS, 0);
          physBody.body.velocity.set(0, 0, 0);
        }
        transform.position.x = 0;
        transform.position.y = CONFIG.PLAYER_RADIUS;
        transform.position.z = 0;

        eventBus.emit('narrative-text', {
          text: 'Nothing out here.',
          type: 'system',
          intensity: 0.4,
        });
      }
    },
  };
}
