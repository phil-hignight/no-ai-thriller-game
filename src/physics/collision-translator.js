/**
 * Translates cannon-es collision contacts into game events.
 * Collisions produce contact events with material information.
 * No special-case "found" or "discovered" logic — just physics contacts
 * routed through the event bus with the entities and materials involved.
 */
export function createCollisionTranslator(physicsWorld, ecsWorld, materialDb, eventBus) {
  // Track active contacts to emit begin/end, not per-tick repeats
  const activeContacts = new Set();

  function contactKey(idA, idB) {
    return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
  }

  function handleContact(event) {
    const entityA = physicsWorld.getEntityForBody(event.bodyA);
    const entityB = physicsWorld.getEntityForBody(event.bodyB);

    if (entityA === null || entityB === null) return;

    const key = contactKey(entityA, entityB);
    if (activeContacts.has(key)) return;
    activeContacts.add(key);

    // Look up materials for both entities
    const matRefA = ecsWorld.getComponent(entityA, 'materialRef');
    const matRefB = ecsWorld.getComponent(entityB, 'materialRef');
    const materialA = matRefA ? materialDb.get(matRefA.materialId) : null;
    const materialB = matRefB ? materialDb.get(matRefB.materialId) : null;

    eventBus.emit('contact-begin', {
      entityA,
      entityB,
      materialA,
      materialB,
      contactPoint: event.contact ? {
        x: event.contact.ri.x + event.bodyA.position.x,
        y: event.contact.ri.y + event.bodyA.position.y,
        z: event.contact.ri.z + event.bodyA.position.z,
      } : null,
    });
  }

  function handleEndContact(event) {
    const entityA = physicsWorld.getEntityForBody(event.bodyA);
    const entityB = physicsWorld.getEntityForBody(event.bodyB);

    if (entityA === null || entityB === null) return;

    const key = contactKey(entityA, entityB);
    if (!activeContacts.has(key)) return;
    activeContacts.delete(key);

    eventBus.emit('contact-end', {
      entityA,
      entityB,
    });
  }

  return {
    initialize() {
      physicsWorld.world.addEventListener('beginContact', handleContact);
      physicsWorld.world.addEventListener('endContact', handleEndContact);
    },
  };
}
