/**
 * Entity-Component store.
 * Entities are integer IDs. Components are plain objects keyed by type string.
 */
export function createWorld() {
  let nextId = 1;
  const components = new Map(); // componentType -> Map<entityId, data>
  const entityComponents = new Map(); // entityId -> Set<componentType>

  return {
    createEntity() {
      const id = nextId++;
      entityComponents.set(id, new Set());
      return id;
    },

    addComponent(entityId, componentType, data) {
      if (!components.has(componentType)) {
        components.set(componentType, new Map());
      }
      components.get(componentType).set(entityId, data);
      entityComponents.get(entityId).add(componentType);
    },

    getComponent(entityId, componentType) {
      const store = components.get(componentType);
      return store ? store.get(entityId) || null : null;
    },

    getEntitiesWith(...componentTypes) {
      if (componentTypes.length === 0) return [];

      // Start with the smallest set for efficiency
      let smallest = null;
      let smallestSize = Infinity;
      for (const type of componentTypes) {
        const store = components.get(type);
        const size = store ? store.size : 0;
        if (size < smallestSize) {
          smallestSize = size;
          smallest = store;
        }
      }

      if (!smallest) return [];

      const result = [];
      for (const entityId of smallest.keys()) {
        let hasAll = true;
        for (const type of componentTypes) {
          if (type === componentTypes[0] && smallest === components.get(type)) continue;
          const store = components.get(type);
          if (!store || !store.has(entityId)) {
            hasAll = false;
            break;
          }
        }
        if (hasAll) result.push(entityId);
      }
      return result;
    },

    removeEntity(entityId) {
      const types = entityComponents.get(entityId);
      if (!types) return;
      for (const type of types) {
        const store = components.get(type);
        if (store) store.delete(entityId);
      }
      entityComponents.delete(entityId);
    },
  };
}
