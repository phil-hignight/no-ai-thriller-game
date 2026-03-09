/**
 * UI tuning constants — separated from sim CONFIG so UI tweaks
 * don't require touching the simulation config.
 */
export const UI = {
  TEXT_STREAM: {
    MAX_ACTIVE: 8,
    LULL_THRESHOLD: 4000,       // ms — clear screen after lull
    PADDING: 14,                // px — spacing around fragments
    EXCLUDE_RIGHT: 140,         // px — reserved for movement indicator
    EXCLUDE_BOTTOM: 160,        // px — reserved for movement indicator
    LAST_FRAG_OPACITY: 0.4,
    SLIDE_DISTANCE: 12,         // px — directional slide-in
    TAIL_LENGTH: 50,            // px
    DRIFT_STRENGTH: 0.08,       // blend toward ideal position
    JITTER: 60,                 // px — anti-stacking scatter
    MAX_PLACEMENT_ATTEMPTS: 30,
    FADE_IN_DURATION: 500,      // ms
    FADE_OUT_DURATION: 600,     // ms
    MIN_LINGER: 4000,           // ms
    MAX_LINGER: 10000,          // ms
    MIN_FONT_SIZE: 0.95,        // rem
    MAX_FONT_SIZE: 2.0,         // rem
  },
  GLOW: {
    MAX_SPEED: 400,             // px/s — single-target tracking
    CLUSTER_SPEED: 120,         // px/s — centroid tracking
    CLUSTER_WINDOW: 2000,       // ms — window for cluster detection
    CLUSTER_MIN_COUNT: 3,       // fragments to trigger cluster mode
    BASE_SIZE: 120,             // px
    INTENSITY_SCALE: 80,        // px per unit intensity
    CLUSTER_SIZE: 250,          // px
    CLUSTER_INTENSITY_SCALE: 100,
    BREATHE_MIN_DURATION: 3000, // ms
    BREATHE_VARIANCE: 1000,     // ms
  },
  MOVEMENT_INDICATOR: {
    STEP_CYCLE_DURATION: 2800,  // ms — full left-right-left cycle
    SIZE: 100,                  // px — SVG viewbox
  },
};
