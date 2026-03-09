import { COMMANDS } from './command-types.js';

/**
 * Manages the command queue and standing order.
 * Queued commands execute in sequence. The last standing-order command
 * becomes the persistent behavior (e.g. walk continues until stopped).
 */
export function createCommandQueue() {
  const queue = [];
  let standingOrder = null; // default: standing still

  return {
    enqueue(command) {
      queue.push(command);
    },

    enqueueAll(commands) {
      queue.push(...commands);
    },

    /**
     * Get the current command to execute.
     * Returns the next queued command, or the standing order, or null (idle).
     */
    current() {
      if (queue.length > 0) return queue[0];
      return standingOrder;
    },

    /**
     * Mark the current queued command as completed.
     * If it's a standing order type, it becomes the new standing order.
     */
    completeCurrent() {
      if (queue.length === 0) return;
      const completed = queue.shift();
      const def = COMMANDS[completed.verbId];
      if (def && def.isStandingOrder) {
        standingOrder = completed;
      }
    },

    /**
     * For instantaneous commands (smell), remove from queue immediately.
     */
    consumeCurrent() {
      if (queue.length > 0) queue.shift();
    },

    getStandingOrder() {
      return standingOrder;
    },

    getQueuedCommands() {
      return [...queue];
    },

    clear() {
      queue.length = 0;
    },

    hasQueued() {
      return queue.length > 0;
    },
  };
}
