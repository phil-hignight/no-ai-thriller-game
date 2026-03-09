/**
 * Touch probe system.
 * Listens for touch-action events and raycasts forward from the player
 * to find the nearest surface, then emits a tactile narrative event
 * describing the material.
 */
import { NARRATIVE } from '../narrative/narrative-config.js';

const TOUCH = NARRATIVE.TOUCH;

export function createTouchProbe(ecsWorld, materialDb, physicsWorld, eventBus) {
  eventBus.on('touch-action', ({ entityId, facing }) => {
    const transform = ecsWorld.getComponent(entityId, 'transform');
    if (!transform) return;

    const pos = transform.position;
    const playerBody = ecsWorld.getComponent(entityId, 'physicsBody')?.body;

    const targetPos = {
      x: pos.x + Math.sin(facing) * TOUCH.REACH_DISTANCE,
      y: pos.y + TOUCH.PROBE_HEIGHT,
      z: pos.z + Math.cos(facing) * TOUCH.REACH_DISTANCE,
    };
    const fromPos = {
      x: pos.x,
      y: pos.y + TOUCH.PROBE_HEIGHT,
      z: pos.z,
    };

    const hitBody = physicsWorld.raycastWall(fromPos, targetPos, playerBody ? [playerBody] : []);

    if (!hitBody) {
      eventBus.emit('narrative-text', {
        text: 'Nothing within reach.',
        type: 'narrative',
        intensity: 0.2,
      });
      return;
    }

    const hitEntityId = physicsWorld.getEntityForBody(hitBody);
    if (hitEntityId === null) {
      eventBus.emit('narrative-text', {
        text: 'Something there, but hard to tell what.',
        type: 'narrative',
        intensity: 0.3,
      });
      return;
    }

    const matRef = ecsWorld.getComponent(hitEntityId, 'materialRef');
    if (!matRef) {
      eventBus.emit('narrative-text', {
        text: 'Your hand meets a surface.',
        type: 'narrative',
        intensity: 0.3,
      });
      return;
    }

    const material = materialDb.get(matRef.materialId);
    const text = describeTouchMaterial(material);

    eventBus.emit('narrative-text', {
      text,
      type: 'discovery',
      intensity: 0.7,
    });
  });
}

function describeTouchMaterial(material) {
  if (!material) return 'A surface. Hard to identify.';

  const id = material.id;
  const hardness = material.mechanical?.hardness;
  const density = material.mechanical?.density;

  // Structural materials
  if (id === 'concrete') return 'Cold concrete. Rough, pitted surface under your fingertips.';
  if (id === 'metal') return 'Metal. Cold, smooth. Your fingers leave no impression.';
  if (id === 'wood') return 'Wood grain under your fingers. Dry. Old.';

  // Smell sources
  if (id === 'pine_wood') return 'Rough timber. Stacked wood. The resin sticks to your fingers.';
  if (id === 'gasoline') return 'A metal container. Slightly warm. Liquid sloshes inside.';
  if (id === 'decaying_organic') return 'Something soft. Damp. You pull your hand back.';
  if (id === 'floral_organic') return 'Soft petals. Stems. A plant of some kind.';

  // Sound sources
  if (id === 'water_drip') return 'A pipe. Cold, slick with condensation.';
  if (id === 'machinery') return 'Metal casing. Vibrating faintly under your palm.';

  // Fallback by properties
  if (hardness >= 6) return 'Hard surface. Unyielding.';
  if (hardness >= 3) return 'Firm material. Gives slightly.';
  if (density > 2000) return 'Dense and heavy material.';

  return 'A surface. Hard to identify.';
}
