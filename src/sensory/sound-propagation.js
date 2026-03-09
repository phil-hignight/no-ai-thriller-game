/**
 * Sound propagation model.
 * Computes auditory sensory events based on distance, wall occlusion,
 * and material transmission loss.
 *
 * Unlike smell, sound IS directional — humans can localize it.
 * Sound attenuates linearly with distance (carries further than smell).
 * Walls reduce but don't fully block sound (transmission loss from material).
 */
import { createSensoryEvent } from './sensory-event.js';
import { getPlayerBody, iterateSources, getExcludeBodies } from './sensory-utils.js';

export function createSoundPropagation(ecsWorld, materialDb, physicsWorld, prng, config) {
  function attenuation(sourceIntensity, distance, wallLoss) {
    const base = sourceIntensity / (1 + distance * 0.5);
    return base * (1 - wallLoss);
  }

  function noisyDirection(playerPos, sourcePos, noiseDeg) {
    const dx = sourcePos.x - playerPos.x;
    const dz = sourcePos.z - playerPos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.001) return { x: 0, y: 0, z: 0 };

    const baseAngle = Math.atan2(dx, dz);
    const noiseRad = (noiseDeg * Math.PI) / 180;
    const noisedAngle = baseAngle + prng.nextRange(-noiseRad, noiseRad);

    return {
      x: Math.sin(noisedAngle),
      y: 0,
      z: Math.cos(noisedAngle),
    };
  }

  return {
    channel: 'auditory',

    update(playerState) {
      const threshold = playerState.isListening
        ? config.SOUND_LISTEN_THRESHOLD
        : config.SOUND_MIN_THRESHOLD;
      const directionNoise = playerState.isListening
        ? config.SOUND_DIRECTION_NOISE_LISTEN
        : config.SOUND_DIRECTION_NOISE_BASE;

      const events = [];
      const playerPos = playerState.position;
      const playerBody = getPlayerBody(ecsWorld);

      for (const source of iterateSources(ecsWorld, materialDb, 'sound', playerPos)) {
        // Check for wall between player and source
        const excludeBodies = getExcludeBodies(playerBody, ecsWorld, source.entityId);
        let wallLoss = 0;

        const hitBody = physicsWorld.raycastWall(playerPos, source.sourceTransform.position, excludeBodies);
        if (hitBody) {
          const wallEntityId = physicsWorld.getEntityForBody(hitBody);
          if (wallEntityId !== null) {
            const wallMatRef = ecsWorld.getComponent(wallEntityId, 'materialRef');
            if (wallMatRef) {
              const wallMat = materialDb.get(wallMatRef.materialId);
              wallLoss = wallMat?.acoustic?.transmissionLoss ?? 0.5;
            }
          }
        }

        const intensity = attenuation(source.material.sound.intensity, source.dist, wallLoss);
        if (intensity < threshold) continue;

        const scaledNoise = directionNoise * (1 - Math.min(intensity, 1) * 0.7);

        events.push(createSensoryEvent({
          channel: 'auditory',
          quality: source.material.sound.quality,
          intensity,
          direction: noisyDirection(playerPos, source.sourceTransform.position, scaledNoise),
          distance: source.dist,
          sourceEntity: source.entityId,
        }));
      }

      return events;
    },
  };
}
