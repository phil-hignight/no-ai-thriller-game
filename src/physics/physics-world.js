import * as CANNON from 'cannon-es';

/**
 * Wraps cannon-es. Provides the ground truth physics simulation.
 * All spatial queries, collisions, and movement resolve here.
 */
export function createPhysicsWorld() {
  const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -9.82, 0),
  });

  // Contact materials
  const groundMaterial = new CANNON.Material('ground');
  const playerMaterial = new CANNON.Material('player');
  const wallMaterial = new CANNON.Material('wall');

  world.addContactMaterial(new CANNON.ContactMaterial(groundMaterial, playerMaterial, {
    friction: 0,
    restitution: 0,
  }));
  world.addContactMaterial(new CANNON.ContactMaterial(playerMaterial, wallMaterial, {
    friction: 0,
    restitution: 0,
  }));

  // Body -> entity ID mapping
  const bodyToEntity = new Map();

  return {
    world,
    bodyToEntity,

    createGroundPlane() {
      const body = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Plane(),
        material: groundMaterial,
      });
      body.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
      world.addBody(body);
      return body;
    },

    createPlayerBody(position, radius) {
      const body = new CANNON.Body({
        mass: 70,
        shape: new CANNON.Sphere(radius),
        position: new CANNON.Vec3(position.x, position.y, position.z),
        material: playerMaterial,
        linearDamping: 0,
        angularDamping: 1.0,
        fixedRotation: true,
      });
      world.addBody(body);
      return body;
    },

    createStaticBody(position, radius) {
      const body = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Sphere(radius),
        position: new CANNON.Vec3(position.x, position.y, position.z),
      });
      world.addBody(body);
      return body;
    },

    createWallBody(position, halfExtents) {
      const body = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(halfExtents.x, halfExtents.y, halfExtents.z)),
        position: new CANNON.Vec3(position.x, position.y, position.z),
        material: wallMaterial,
      });
      world.addBody(body);
      return body;
    },

    /**
     * Check line-of-sight between two points.
     * Returns true if nothing blocks the path (excluding specified bodies).
     */
    hasLineOfSight(from, to, excludeBodies) {
      const fromVec = new CANNON.Vec3(from.x, from.y, from.z);
      const toVec = new CANNON.Vec3(to.x, to.y, to.z);
      const result = new CANNON.RaycastResult();
      const hasHit = world.raycastClosest(fromVec, toVec, {}, result);

      if (!hasHit) return true;
      if (excludeBodies && excludeBodies.includes(result.body)) return true;
      return false;
    },

    /**
     * Raycast and return the transmission loss of the first wall hit.
     * Returns 0 if no wall blocks the path, otherwise the wall body for lookup.
     */
    raycastWall(from, to, excludeBodies) {
      const fromVec = new CANNON.Vec3(from.x, from.y, from.z);
      const toVec = new CANNON.Vec3(to.x, to.y, to.z);
      const result = new CANNON.RaycastResult();
      const hasHit = world.raycastClosest(fromVec, toVec, {}, result);

      if (!hasHit) return null;
      if (excludeBodies && excludeBodies.includes(result.body)) return null;
      return result.body;
    },

    mapBodyToEntity(body, entityId) {
      bodyToEntity.set(body.id, entityId);
    },

    getEntityForBody(body) {
      return bodyToEntity.get(body.id) ?? null;
    },

    step(dt) {
      world.step(dt);
    },
  };
}
