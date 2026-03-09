/**
 * Tracks recently output descriptors to suppress repetition.
 * Keyed by source entity + descriptor text hash.
 */
export function createRepetitionTracker(cooldownMs) {
  const lastOutput = new Map(); // key -> timestamp (sim time in ms)

  function key(sourceEntity, text) {
    return `${sourceEntity}:${text}`;
  }

  return {
    canOutput(sourceEntity, text, simTimeMs) {
      const k = key(sourceEntity, text);
      const last = lastOutput.get(k);
      if (last === undefined) return true;
      return (simTimeMs - last) >= cooldownMs;
    },

    record(sourceEntity, text, simTimeMs) {
      lastOutput.set(key(sourceEntity, text), simTimeMs);
    },

    /**
     * Check if any output for this source is allowed (for transition text).
     */
    canOutputForSource(sourceEntity, simTimeMs) {
      for (const [k, time] of lastOutput) {
        if (k.startsWith(`${sourceEntity}:`) && (simTimeMs - time) < cooldownMs * 0.5) {
          return false;
        }
      }
      return true;
    },
  };
}
