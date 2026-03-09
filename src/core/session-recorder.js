/**
 * Records a session as seed + initial state + timestamped inputs.
 * Enables deterministic replay.
 */
export function createSessionRecorder(seed) {
  const inputs = [];

  return {
    recordInput(tickCount, command) {
      inputs.push({ tick: tickCount, command });
    },

    getRecording() {
      return { seed, inputs: [...inputs] };
    },

    toJSON() {
      return JSON.stringify(this.getRecording());
    },
  };
}
