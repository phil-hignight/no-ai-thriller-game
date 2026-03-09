/**
 * Sensory event data structure.
 * Channel-agnostic — every sense produces events with the same shape.
 */
export function createSensoryEvent({ channel, quality, intensity, direction, distance, sourceEntity }) {
  return {
    channel,        // 'olfactory', 'auditory', 'visual', 'tactile', etc.
    quality,        // material-derived descriptor key (e.g. 'resinous', 'sharp')
    intensity,      // 0-1 strength as perceived
    direction,      // { x, y, z } unit vector from player toward source
    distance,       // actual distance in meters
    sourceEntity,   // entity ID (internal, not shown to player)
  };
}
