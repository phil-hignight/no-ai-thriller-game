/**
 * Simulation and narrative clocks.
 * simTime advances at TIME_SCALE rate.
 * narrativeTime advances at a variable ratio driven by pacing.
 */
export function createClock(timeScale) {
  return {
    simTime: 0,
    tickCount: 0,
    narrativeTime: 0,
    narrativeRatio: 1,
    timeScale,
    paused: false,

    tick(dt) {
      if (this.paused) return;
      const simDt = dt * this.timeScale;
      this.simTime += simDt;
      this.tickCount++;
      this.narrativeTime += simDt * this.narrativeRatio;
    },

    pause() {
      this.paused = true;
    },

    resume() {
      this.paused = false;
    },

    setNarrativeRatio(ratio) {
      this.narrativeRatio = ratio;
    },

    getSimDt(dt) {
      return dt * this.timeScale;
    },
  };
}
