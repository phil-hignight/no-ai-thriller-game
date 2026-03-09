/**
 * Generates transition text when intensity changes for a source.
 * Channel-agnostic — works for smell, sound, or any future sense.
 */
import { CONFIG } from '../config.js';

export function getTransitionText(prevIntensity, currIntensity) {
  const diff = currIntensity - prevIntensity;

  if (Math.abs(diff) < CONFIG.INTENSITY_CHANGE_THRESHOLD) return null;

  // First detection handled by the base descriptor, not transition text
  if (prevIntensity < 0.01 && currIntensity >= 0.01) return null;

  // Faded below detection
  if (currIntensity < 0.01 && prevIntensity >= 0.01) return 'Gone.';

  if (diff > 0.2) return 'Much stronger.';
  if (diff > 0) return 'Getting stronger.';
  if (diff < -0.2) return 'Fading fast.';
  return 'Fading.';
}
