/**
 * Loads a scenario from data into the ECS and physics world.
 * Scenario data is a plain object with wallSegments, sources, and player config.
 */
import { CONFIG } from '../config.js';
import { DARK_BUILDING } from './dark-building.js';

const HALF_T = CONFIG.WALL_THICKNESS / 2;
const HALF_H = CONFIG.WALL_HEIGHT / 2;

function resolveHalfT(value) {
  return value === 'HALF_T' ? HALF_T : value;
}

export function loadScenario(ecsWorld, physicsWorld, materialDb, prng) {
  return loadScenarioData(DARK_BUILDING, ecsWorld, physicsWorld, materialDb, prng);
}

export function loadScenarioData(scenario, ecsWorld, physicsWorld, materialDb, prng) {
  // --- Ground plane ---
  const ground = ecsWorld.createEntity();
  ecsWorld.addComponent(ground, 'transform', {
    position: { x: 0, y: 0, z: 0 },
    rotation: { y: 0 },
  });
  ecsWorld.addComponent(ground, 'materialRef', { materialId: 'concrete' });
  physicsWorld.createGroundPlane();

  // --- Player ---
  const player = ecsWorld.createEntity();
  const playerPos = {
    x: scenario.player.position.x,
    y: CONFIG.PLAYER_RADIUS,
    z: scenario.player.position.z,
  };
  ecsWorld.addComponent(player, 'transform', {
    position: { ...playerPos },
    rotation: { y: 0 },
  });
  ecsWorld.addComponent(player, 'player', { isPlayer: true });
  const playerBody = physicsWorld.createPlayerBody(playerPos, CONFIG.PLAYER_RADIUS);
  ecsWorld.addComponent(player, 'physicsBody', { body: playerBody });
  physicsWorld.mapBodyToEntity(playerBody, player);

  // --- Walls ---
  for (const seg of scenario.wallSegments) {
    const entity = ecsWorld.createEntity();
    const pos = { x: seg.cx, y: HALF_H, z: seg.cz };
    const halfExtents = {
      x: resolveHalfT(seg.hx),
      y: HALF_H,
      z: resolveHalfT(seg.hz),
    };

    ecsWorld.addComponent(entity, 'transform', {
      position: pos,
      rotation: { y: 0 },
    });
    ecsWorld.addComponent(entity, 'materialRef', { materialId: seg.mat });
    ecsWorld.addComponent(entity, 'wall', { halfExtents });

    const body = physicsWorld.createWallBody(pos, halfExtents);
    ecsWorld.addComponent(entity, 'physicsBody', { body });
    physicsWorld.mapBodyToEntity(body, entity);
  }

  // --- Sources ---
  const sourceEntities = [];

  for (const src of scenario.sources) {
    const x = src.pos.x + prng.nextRange(-0.5, 0.5);
    const z = src.pos.z + prng.nextRange(-0.5, 0.5);
    const y = CONFIG.SOURCE_RADIUS;

    const entity = ecsWorld.createEntity();
    ecsWorld.addComponent(entity, 'transform', {
      position: { x, y, z },
      rotation: { y: 0 },
    });
    ecsWorld.addComponent(entity, 'materialRef', { materialId: src.materialId });
    ecsWorld.addComponent(entity, 'entityInfo', { name: src.name });

    const body = physicsWorld.createStaticBody({ x, y, z }, CONFIG.SOURCE_RADIUS);
    ecsWorld.addComponent(entity, 'physicsBody', { body });
    physicsWorld.mapBodyToEntity(body, entity);

    sourceEntities.push(entity);
  }

  // --- Lights ---
  if (scenario.lights) {
    for (const light of scenario.lights) {
      const entity = ecsWorld.createEntity();
      ecsWorld.addComponent(entity, 'transform', {
        position: { x: light.pos.x, y: CONFIG.WALL_HEIGHT - 0.3, z: light.pos.z },
        rotation: { y: 0 },
      });
      ecsWorld.addComponent(entity, 'materialRef', { materialId: light.materialId });
      ecsWorld.addComponent(entity, 'entityInfo', { name: light.name });
      ecsWorld.addComponent(entity, 'light', { isLight: true });
    }
  }

  return { player, sourceEntities };
}
