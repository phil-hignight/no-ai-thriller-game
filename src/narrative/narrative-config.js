/**
 * Narrative system tuning constants — thresholds, boost factors,
 * and direction confidence levels used by the narrative engine
 * and direction modifiers.
 */
export const NARRATIVE = {
  AMBIENT_THRESHOLD_TICKS: 180,
  DELTA_BOOST_FACTOR: 0.5,
  FIRST_DETECTION_BOOST: 0.1,
  MAX_OUTPUTS_DENSE: 3,
  MAX_OUTPUTS_SPARSE: 2,

  DIRECTION: {
    LOW_INTENSITY_CUTOFF: 0.05,
    VAGUE_CONFIDENCE: 0.3,
    MODERATE_CONFIDENCE: 0.6,
    AHEAD_ANGLE: 30,          // degrees — within this = "ahead"
    BEHIND_ANGLE: 150,        // degrees — beyond this = "behind"
    SIDE_BEHIND_ANGLE: 60,    // degrees — side-behind boundary
  },

  TOUCH: {
    REACH_DISTANCE: 1.5,      // meters — arm's reach
    PROBE_HEIGHT: 0.5,        // meters — hand height offset
  },
};
