/**
 * Visual propagation model.
 * Computes visual sensory events based on:
 *  1. Light level at the target (ambient + nearby light sources)
 *  2. Field-of-view cone (things outside FOV are invisible)
 *  3. Line-of-sight occlusion (walls block vision)
 *  4. Distance (closer = more salient)
 *  5. Spatial density contrast (lone objects are more salient)
 *  6. Material contrast (different from surroundings = more salient)
 *
 * Unlike smell/sound which iterate "emitting" entities, vision iterates
 * ALL entities with a transform and materialRef — anything can be seen.
 * Saliency scoring determines what's worth narrating.
 */
import { createSensoryEvent } from './sensory-event.js';
import { getPlayerBody } from './sensory-utils.js';

export function createVisualPropagation(ecsWorld, materialDb, physicsWorld, prng, config) {
  // Cache light source info (doesn't change at runtime for now)
  let lightCache = null;

  function buildLightCache() {
    const lights = [];
    const lightEntities = ecsWorld.getEntitiesWith('light', 'transform', 'materialRef');
    for (const entityId of lightEntities) {
      const transform = ecsWorld.getComponent(entityId, 'transform');
      const matRef = ecsWorld.getComponent(entityId, 'materialRef');
      const material = materialDb.get(matRef.materialId);
      if (!material || !material.light || material.light.intensity === 0) continue;
      lights.push({
        position: transform.position,
        intensity: material.light.intensity,
        radius: material.light.radius,
        flicker: material.light.flicker,
      });
    }
    return lights;
  }

  /**
   * Compute illumination level at a world position.
   * Combines ambient light with contributions from each light source.
   * Light is blocked by walls (line-of-sight check).
   */
  function illuminationAt(pos, excludeBodies) {
    let level = config.AMBIENT_LIGHT;

    if (!lightCache) lightCache = buildLightCache();

    for (const light of lightCache) {
      const dx = light.position.x - pos.x;
      const dy = light.position.y - pos.y;
      const dz = light.position.z - pos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist > light.radius) continue;

      // Check line-of-sight from position to light
      // Use 2D raycast at entity height (not ceiling height)
      const rayFrom = { x: pos.x, y: Math.min(pos.y, 1.5), z: pos.z };
      const rayTo = { x: light.position.x, y: Math.min(light.position.y, 1.5), z: light.position.z };

      const hitBody = physicsWorld.raycastWall(rayFrom, rayTo, excludeBodies || []);
      if (hitBody) continue; // Light blocked by wall

      // Inverse-square-ish falloff, smooth at edges
      const t = dist / light.radius;
      const falloff = 1.0 - t * t;
      let contribution = light.intensity * falloff;

      // Apply flicker (random per-tick variation)
      if (light.flicker > 0) {
        contribution *= 1.0 - prng.nextRange(0, light.flicker);
      }

      level += contribution;
    }

    return Math.min(level, 1.0);
  }

  /**
   * Check if an entity is within the player's field of view.
   * Returns the relative angle and whether it's in the peripheral zone.
   */
  function checkFOV(playerFacing, dx, dz) {
    const angleToEntity = Math.atan2(dx, dz);
    let relAngle = angleToEntity - playerFacing;
    while (relAngle > Math.PI) relAngle -= 2 * Math.PI;
    while (relAngle < -Math.PI) relAngle += 2 * Math.PI;

    const halfFOV = (config.VISION_FOV / 2) * (Math.PI / 180);
    const absAngle = Math.abs(relAngle);

    if (absAngle > halfFOV) return null; // Outside FOV

    const peripheralStart = halfFOV - (config.VISION_PERIPHERAL_ANGLE * Math.PI / 180);
    const isPeripheral = absAngle > peripheralStart;

    return { relAngle, isPeripheral, angleToEntity };
  }

  /**
   * Count nearby entities to compute spatial density.
   * More neighbors = lower contrast saliency.
   */
  function spatialDensity(entityId, pos, allEntities, radius) {
    let count = 0;
    for (const otherId of allEntities) {
      if (otherId === entityId) continue;
      const otherTransform = ecsWorld.getComponent(otherId, 'transform');
      if (!otherTransform) continue;
      const dx = otherTransform.position.x - pos.x;
      const dz = otherTransform.position.z - pos.z;
      if (dx * dx + dz * dz < radius * radius) count++;
    }
    return count;
  }

  /**
   * Compute material contrast: how different is this entity's appearance
   * from the dominant material of nearby walls.
   */
  function materialContrast(material, entityPos) {
    // Find the nearest wall and compare optical properties
    const walls = ecsWorld.getEntitiesWith('wall', 'materialRef');
    let nearestWallDist = Infinity;
    let nearestWallMat = null;

    for (const wallId of walls) {
      const wallTransform = ecsWorld.getComponent(wallId, 'transform');
      if (!wallTransform) continue;
      const dx = wallTransform.position.x - entityPos.x;
      const dz = wallTransform.position.z - entityPos.z;
      const dist = dx * dx + dz * dz;
      if (dist < nearestWallDist) {
        nearestWallDist = dist;
        const wallMatRef = ecsWorld.getComponent(wallId, 'materialRef');
        nearestWallMat = wallMatRef ? materialDb.get(wallMatRef.materialId) : null;
      }
    }

    if (!nearestWallMat) return 0.5;

    // Compare color and reflectivity
    const entityColor = material.optical?.color || 'grey';
    const wallColor = nearestWallMat.optical?.color || 'grey';
    const colorDiff = entityColor !== wallColor ? 0.5 : 0;

    const entityRefl = material.optical?.reflectivity ?? 0.5;
    const wallRefl = nearestWallMat.optical?.reflectivity ?? 0.5;
    const reflDiff = Math.abs(entityRefl - wallRefl);

    return colorDiff + reflDiff * 0.5;
  }

  /**
   * Compute a visual descriptor quality string from the material.
   */
  function visualQuality(material) {
    const color = material.optical?.color || 'grey';
    const refl = material.optical?.reflectivity ?? 0.5;

    // Map to descriptor keys used by the descriptor library
    if (refl > 0.7) return 'reflective';
    if (color === 'dark' || color === 'dark_metal') return 'dark_shape';
    if (color === 'red') return 'colored_object';
    if (color === 'green') return 'organic_shape';
    if (color === 'pale_wood' || color === 'brown') return 'wooden_shape';
    if (color === 'silver') return 'metallic_shape';
    return 'dim_shape';
  }

  return {
    channel: 'visual',

    update(playerState) {
      const events = [];
      const playerPos = playerState.position;
      const playerFacing = playerState.facing;
      const isLooking = playerState.isLooking;
      const playerBody = getPlayerBody(ecsWorld);

      // Illumination at the player's position determines if they can see at all
      const playerExclude = [playerBody].filter(Boolean);
      const playerLight = illuminationAt(playerPos, playerExclude);

      if (playerLight < 0.02) return events; // Too dark to see anything

      const allEntities = ecsWorld.getEntitiesWith('transform', 'materialRef');
      const nonWallEntities = [];
      const wallEntities = [];

      for (const entityId of allEntities) {
        if (ecsWorld.getComponent(entityId, 'player')) continue;
        if (ecsWorld.getComponent(entityId, 'light')) continue;
        if (ecsWorld.getComponent(entityId, 'wall')) {
          wallEntities.push(entityId);
        } else {
          nonWallEntities.push(entityId);
        }
      }

      // Process visible entities — non-wall entities first (more interesting),
      // then nearby walls (for describing the space)
      const candidates = [...nonWallEntities, ...wallEntities];

      for (const entityId of candidates) {
        const transform = ecsWorld.getComponent(entityId, 'transform');
        const matRef = ecsWorld.getComponent(entityId, 'materialRef');
        const material = materialDb.get(matRef.materialId);
        if (!material) continue;

        const dx = transform.position.x - playerPos.x;
        const dz = transform.position.z - playerPos.z;
        const distSq = dx * dx + dz * dz;
        const dist = Math.sqrt(distSq);

        if (dist > config.VISION_MAX_RANGE) continue;

        // FOV check
        const fov = checkFOV(playerFacing, dx, dz);
        if (!fov) continue;

        // Line-of-sight
        const excludeBodies = [playerBody].filter(Boolean);
        const sourceBody = ecsWorld.getComponent(entityId, 'physicsBody')?.body;
        if (sourceBody) excludeBodies.push(sourceBody);

        if (!physicsWorld.hasLineOfSight(playerPos, transform.position, excludeBodies)) continue;

        // Illumination at the entity (exclude its own body so it doesn't block itself)
        const entityLight = illuminationAt(transform.position, excludeBodies);
        if (entityLight < 0.02) continue;

        // --- Saliency scoring ---
        const isWall = !!ecsWorld.getComponent(entityId, 'wall');

        // 1. Proximity — strong for close objects, tapers for distant
        const proximitySaliency = 1.0 / (1.0 + dist * 0.3);

        // 2. Light — sqrt curve so dim light still contributes meaningfully
        //    0.05 ambient → 0.22, full light → 1.0
        const lightMod = Math.sqrt(entityLight);

        // 3. Peripheral vision — reduced detail but still visible
        const peripheralMod = fov.isPeripheral ? 0.5 : 1.0;

        // 4. Spatial density contrast (non-wall only)
        let densityBonus = 0;
        if (!isWall) {
          const nearby = spatialDensity(entityId, transform.position, nonWallEntities, 3.0);
          densityBonus = 0.3 / (1.0 + nearby); // lone objects get up to 0.3 bonus
        }

        // 5. Material contrast bonus (non-wall only)
        let contrastBonus = 0;
        if (!isWall) {
          contrastBonus = materialContrast(material, transform.position) * 0.3;
        }

        // 6. Base saliency: walls provide spatial info, objects are inherently interesting
        const baseSaliency = isWall ? 0.25 : 0.4;

        // Combine: additive base + bonuses, gated by proximity, light, and peripheral
        let saliency = (baseSaliency + densityBonus + contrastBonus)
          * proximitySaliency * lightMod * peripheralMod;

        // Boost when actively looking
        if (isLooking) saliency *= config.VISION_LOOK_BOOST;

        // Threshold check
        const threshold = config.VISION_MIN_THRESHOLD;
        if (saliency < threshold) continue;

        const quality = visualQuality(material);
        const direction = {
          x: Math.sin(fov.angleToEntity),
          y: 0,
          z: Math.cos(fov.angleToEntity),
        };

        events.push(createSensoryEvent({
          channel: 'visual',
          quality,
          intensity: Math.min(saliency, 1.0),
          direction,
          distance: dist,
          sourceEntity: entityId,
        }));
      }

      // Sort by saliency and limit to prevent flooding the narrative
      events.sort((a, b) => b.intensity - a.intensity);
      return events.slice(0, 5);
    },
  };
}
