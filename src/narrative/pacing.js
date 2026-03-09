/**
 * Adaptive pacing system.
 * More sensory events = more text per sim-second = slower narrative clock.
 * Fewer events = time compresses, text is sparse.
 */
import { CONFIG } from '../config.js';

export function createPacingSystem() {
  let eventHistory = []; // recent event counts
  const windowSize = 30; // ticks to average over (~0.5 sec)

  return {
    /**
     * Record event count for this tick.
     */
    recordTick(eventCount) {
      eventHistory.push(eventCount);
      if (eventHistory.length > windowSize) {
        eventHistory.shift();
      }
    },

    /**
     * Get the current interval between narrative outputs in real ms.
     */
    getOutputInterval() {
      if (eventHistory.length === 0) return CONFIG.NARRATIVE_BASE_INTERVAL;

      const avg = eventHistory.reduce((a, b) => a + b, 0) / eventHistory.length;

      // Lerp between base (sparse) and dense interval based on event density
      const t = Math.min(avg / 4, 1); // 4+ events per tick = fully dense
      return CONFIG.NARRATIVE_BASE_INTERVAL +
        t * (CONFIG.NARRATIVE_DENSE_INTERVAL - CONFIG.NARRATIVE_BASE_INTERVAL);
    },

    /**
     * Is the scene currently dense with events?
     */
    isDense() {
      if (eventHistory.length === 0) return false;
      const avg = eventHistory.reduce((a, b) => a + b, 0) / eventHistory.length;
      return avg > 2;
    },
  };
}
