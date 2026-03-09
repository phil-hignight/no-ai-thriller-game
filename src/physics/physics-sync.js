/**
 * Synchronizes ECS transform data with cannon-es body positions.
 * Player velocity is applied before stepping; positions are read back after.
 */
export function createPhysicsSync(ecsWorld, physicsWorld) {
  return {
    /**
     * Apply player-intended velocity to the physics body before stepping.
     */
    applyPlayerVelocity(playerEntityId, velocity) {
      const physBody = ecsWorld.getComponent(playerEntityId, 'physicsBody');
      if (!physBody) return;
      const body = physBody.body;

      body.velocity.x = velocity.x;
      body.velocity.z = velocity.z;
      // Keep Y velocity from physics (gravity + ground contact)
    },

    /**
     * After physics step, copy cannon-es positions back into ECS transforms.
     */
    syncFromPhysics() {
      const entities = ecsWorld.getEntitiesWith('transform', 'physicsBody');
      for (const entityId of entities) {
        const transform = ecsWorld.getComponent(entityId, 'transform');
        const physBody = ecsWorld.getComponent(entityId, 'physicsBody');
        const body = physBody.body;

        transform.position.x = body.position.x;
        transform.position.y = body.position.y;
        transform.position.z = body.position.z;
      }
    },
  };
}
