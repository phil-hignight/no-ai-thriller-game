/**
 * Simple publish/subscribe event bus.
 * Systems communicate through typed events, never by importing each other.
 */
export function createEventBus() {
  const listeners = new Map();

  return {
    on(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },

    off(type, handler) {
      const list = listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(handler);
      if (idx !== -1) list.splice(idx, 1);
    },

    emit(type, data) {
      const list = listeners.get(type);
      if (!list) return;
      for (const handler of list) {
        handler(data);
      }
    },
  };
}
