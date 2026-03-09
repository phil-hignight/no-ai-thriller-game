export const CONFIG = {
  // Simulation
  TICK_RATE: 60,
  TIME_SCALE: 1 / 3,

  // Player
  WALK_SPEED: 1.4,       // m/s
  TURN_SPEED: 90,        // degrees/sec
  PLAYER_RADIUS: 0.3,    // physics body radius

  // World
  BOUNDARY_RADIUS: 50,   // fallback, walls now contain the player
  SOURCE_RADIUS: 0.5,    // collision volume radius
  WALL_HEIGHT: 2.5,      // meters
  WALL_THICKNESS: 0.2,   // meters

  // Sensory - Smell
  SMELL_MIN_THRESHOLD: 0.02,
  SMELL_SNIFF_THRESHOLD: 0.005,
  // Sensory - Sound
  SOUND_MIN_THRESHOLD: 0.03,
  SOUND_LISTEN_THRESHOLD: 0.01,
  SOUND_DIRECTION_NOISE_BASE: 15,  // degrees, sound is easier to locate than smell
  SOUND_DIRECTION_NOISE_LISTEN: 5,

  // Sensory - Vision
  VISION_FOV: 120,                 // degrees — field of view cone
  VISION_MAX_RANGE: 15,            // meters — max visual range
  VISION_MIN_THRESHOLD: 0.05,      // minimum saliency to register
  VISION_LOOK_BOOST: 1.5,          // multiplier when actively looking
  VISION_PERIPHERAL_ANGLE: 15,     // degrees from edge of FOV for peripheral zone
  VISION_PERIPHERAL_DETAIL: 0.3,   // detail multiplier in peripheral vision
  AMBIENT_LIGHT: 0.05,             // base ambient light level [0, 1]

  // Narrative
  NARRATIVE_BASE_INTERVAL: 2500,    // ms between text outputs (sparse)
  NARRATIVE_DENSE_INTERVAL: 1500,   // ms between text outputs (dense)
  REPETITION_COOLDOWN_MS: 5000,     // min ms before repeating same descriptor for same source
  INTENSITY_CHANGE_THRESHOLD: 0.08, // min change to trigger transition text
};
