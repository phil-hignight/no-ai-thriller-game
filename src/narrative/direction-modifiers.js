/**
 * Converts a 3D direction vector (relative to world) into descriptive text,
 * taking into account the player's facing direction.
 */
import { NARRATIVE } from './narrative-config.js';

const D = NARRATIVE.DIRECTION;

export function getDirectionText(direction, playerFacing, intensity) {
  if (intensity < D.LOW_INTENSITY_CUTOFF) return '';

  const sourceAngle = Math.atan2(direction.x, direction.z);
  let relative = sourceAngle - playerFacing;

  while (relative > Math.PI) relative -= 2 * Math.PI;
  while (relative < -Math.PI) relative += 2 * Math.PI;

  const degrees = (relative * 180) / Math.PI;
  const confidence = Math.min(intensity * 3, 1);

  if (confidence < D.VAGUE_CONFIDENCE) {
    const vague = [
      'Hard to tell where.',
      'From somewhere.',
      'Could be anywhere.',
    ];
    return vague[Math.floor(Math.abs(degrees) / 120) % vague.length];
  }

  const absDeg = Math.abs(degrees);

  if (absDeg < D.AHEAD_ANGLE) return 'Ahead.';
  if (absDeg > D.BEHIND_ANGLE) return 'Behind you.';

  if (confidence < D.MODERATE_CONFIDENCE) {
    if (degrees < 0) return 'Somewhere to the left.';
    return 'Somewhere to the right.';
  }

  if (degrees < -D.SIDE_BEHIND_ANGLE) return 'From the left, behind.';
  if (degrees < 0) return 'From the left.';
  if (degrees > D.SIDE_BEHIND_ANGLE) return 'From the right, behind.';
  return 'From the right.';
}
