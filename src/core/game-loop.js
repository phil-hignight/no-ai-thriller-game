/**
 * Fixed-timestep game loop using requestAnimationFrame.
 * Guarantees deterministic tick count regardless of frame rate.
 */
export function createGameLoop(tickFn, tickRate) {
  const fixedDt = 1 / tickRate;
  let accumulator = 0;
  let lastTime = null;
  let rafId = null;
  let running = false;

  function frame(timestamp) {
    if (!running) return;

    if (lastTime === null) {
      lastTime = timestamp;
      rafId = requestAnimationFrame(frame);
      return;
    }

    const realDt = Math.min((timestamp - lastTime) / 1000, 0.1); // cap to avoid spiral
    lastTime = timestamp;
    accumulator += realDt;

    while (accumulator >= fixedDt) {
      tickFn(fixedDt);
      accumulator -= fixedDt;
    }

    rafId = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastTime = null;
      accumulator = 0;
      rafId = requestAnimationFrame(frame);
    },

    stop() {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
}
