/**
 * UI tuning constants — separated from sim CONFIG so UI tweaks
 * don't require touching the simulation config.
 *
 * Pixel values are authored for a 1440px-wide reference viewport.
 * vScale() scales them proportionally to the actual viewport,
 * clamped so the UI stays usable at extremes.
 */

const REF_WIDTH = 1440;
const MIN_SCALE = 0.55;   // floor — phone in portrait
const MAX_SCALE = 1.0;    // ceiling — desktop

function vScale(px) {
  const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE,
    Math.min(window.innerWidth, window.innerHeight) / REF_WIDTH));
  return Math.round(px * s);
}

export const UI = {
  TEXT_STREAM: {
    MAX_ACTIVE: 8,
    LULL_THRESHOLD: 4000,       // ms — clear screen after lull
    get PADDING()        { return vScale(14); },
    get EXCLUDE_RIGHT()  { return vScale(140); },
    get EXCLUDE_BOTTOM() { return vScale(160); },
    LAST_FRAG_OPACITY: 0.4,
    get SLIDE_DISTANCE() { return vScale(12); },
    TAIL_LENGTH: 50,            // px (CSS-driven, not used in layout)
    DRIFT_STRENGTH: 0.08,       // blend toward ideal position
    get JITTER()         { return vScale(60); },
    MAX_PLACEMENT_ATTEMPTS: 30,
    FADE_IN_DURATION: 500,      // ms
    FADE_OUT_DURATION: 600,     // ms
    MIN_LINGER: 4000,           // ms
    MAX_LINGER: 10000,          // ms
    MIN_FONT_SIZE: 0.95,        // rem (scales via CSS clamp on html)
    MAX_FONT_SIZE: 2.0,         // rem
  },
  GLOW: {
    get MAX_SPEED()      { return vScale(400); },
    get CLUSTER_SPEED()  { return vScale(120); },
    CLUSTER_WINDOW: 2000,       // ms — window for cluster detection
    CLUSTER_MIN_COUNT: 3,       // fragments to trigger cluster mode
    get BASE_SIZE()      { return vScale(120); },
    get INTENSITY_SCALE(){ return vScale(80); },
    get CLUSTER_SIZE()   { return vScale(250); },
    get CLUSTER_INTENSITY_SCALE() { return vScale(100); },
    BREATHE_MIN_DURATION: 3000, // ms
    BREATHE_VARIANCE: 1000,     // ms
  },
  MOVEMENT_INDICATOR: {
    STEP_CYCLE_DURATION: 2800,  // ms — full left-right-left cycle
    SIZE: 100,                  // px — SVG viewbox (scaled via CSS)
  },
};
