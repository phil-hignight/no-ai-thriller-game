/**
 * Shared utilities for sensory propagation models.
 * Eliminates duplicated player body lookup and source entity iteration.
 */

/**
 * Get the player's physics body for raycast exclusion.
 */
export function getPlayerBody(ecsWorld) {
  const playerEntities = ecsWorld.getEntitiesWith('player', 'physicsBody');
  for (const pid of playerEntities) {
    const pb = ecsWorld.getComponent(pid, 'physicsBody');
    if (pb) return pb.body;
  }
  return null;
}

/**
 * Iterate entities with transform + materialRef and yield source info.
 * Only yields entities whose material has a non-zero property in the given category.
 * @param {object} ecsWorld
 * @param {object} materialDb
 * @param {string} category - 'smell' or 'sound'
 * @param {object} playerPos - { x, y, z }
 * @yields {{ entityId, material, sourceTransform, dx, dy, dz, distSq, dist }}
 */
export function* iterateSources(ecsWorld, materialDb, category, playerPos) {
  const entities = ecsWorld.getEntitiesWith('transform', 'materialRef');

  for (const entityId of entities) {
    const matRef = ecsWorld.getComponent(entityId, 'materialRef');
    const material = materialDb.get(matRef.materialId);
    if (!material) continue;

    const catData = material[category];
    if (!catData || !catData.quality || catData.intensity === 0) continue;

    const sourceTransform = ecsWorld.getComponent(entityId, 'transform');
    const dx = sourceTransform.position.x - playerPos.x;
    const dy = sourceTransform.position.y - playerPos.y;
    const dz = sourceTransform.position.z - playerPos.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    const dist = Math.sqrt(distSq);

    yield { entityId, material, sourceTransform, dx, dy, dz, distSq, dist };
  }
}

/**
 * Get the exclude-bodies array for raycasting (player + source).
 */
export function getExcludeBodies(playerBody, ecsWorld, entityId) {
  const sourceBody = ecsWorld.getComponent(entityId, 'physicsBody')?.body;
  return [playerBody, sourceBody].filter(Boolean);
}
