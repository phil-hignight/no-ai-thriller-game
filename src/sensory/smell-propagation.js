/**
 * Smell propagation model.
 * Computes olfactory sensory events based on distance and wall occlusion.
 *
 * Smell has NO direction — humans can't localize smell. The player navigates
 * by gradient: moving and comparing intensities.
 *
 * Walls fully block smell. Smell only travels through openings (doorways).
 */
import { createSensoryEvent } from './sensory-event.js';
import { getPlayerBody, iterateSources, getExcludeBodies } from './sensory-utils.js';

export function createSmellPropagation(ecsWorld, materialDb, physicsWorld, prng, config) {
  function concentration(sourceIntensity, distanceSq) {
    return sourceIntensity / (1 + distanceSq);
  }

  return {
    channel: 'olfactory',

    update(playerState) {
      const threshold = playerState.isSniffing
        ? config.SMELL_SNIFF_THRESHOLD
        : config.SMELL_MIN_THRESHOLD;

      const effectiveThreshold = playerState.isMoving
        ? threshold * 1.5
        : threshold;

      const events = [];
      const playerPos = playerState.position;
      const playerBody = getPlayerBody(ecsWorld);

      for (const source of iterateSources(ecsWorld, materialDb, 'smell', playerPos)) {
        const conc = concentration(source.material.smell.intensity, source.distSq);
        if (conc < effectiveThreshold) continue;

        // Wall occlusion: smell only travels through openings
        const excludeBodies = getExcludeBodies(playerBody, ecsWorld, source.entityId);
        if (!physicsWorld.hasLineOfSight(playerPos, source.sourceTransform.position, excludeBodies)) {
          continue;
        }

        events.push(createSensoryEvent({
          channel: 'olfactory',
          quality: source.material.smell.quality,
          intensity: conc,
          direction: null,
          distance: source.dist,
          sourceEntity: source.entityId,
        }));
      }

      return events;
    },
  };
}
