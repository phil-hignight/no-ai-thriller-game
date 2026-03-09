/**
 * Fragment positioning engine.
 * Maps direction angles to screen positions, handles jitter to prevent
 * stacking, and avoids overlap with existing fragments.
 */
import { UI } from './ui-config.js';

const T = UI.TEXT_STREAM;

/**
 * Find a screen position for a text fragment.
 * @param {number} textW - measured text width
 * @param {number} textH - measured text height
 * @param {number} contW - container width
 * @param {number} contH - container height
 * @param {number} intensity - 0-1
 * @param {number|null} direction - relative angle in radians, or null for non-directional
 * @param {Array} activeRects - array of { x, y, w, h } occupied regions
 * @returns {{ x: number, y: number }}
 */
export function findPosition(textW, textH, contW, contH, intensity, direction, activeRects) {
  const margin = T.PADDING;
  const maxX = contW - textW - margin;
  const maxY = contH - textH - margin;
  const minX = margin;
  const minY = margin;

  const exclLeft = contW - T.EXCLUDE_RIGHT;
  const exclTop = contH - T.EXCLUDE_BOTTOM;

  let idealX, idealY;

  if (direction !== null && direction !== undefined) {
    const screenX = Math.sin(direction);
    const screenY = -Math.cos(direction);
    idealX = minX + (screenX + 1) / 2 * (maxX - minX);
    idealY = minY + (screenY + 1) / 2 * (maxY - minY);
  } else {
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const spreadX = (maxX - minX) * 0.3;
    const spreadY = (maxY - minY) * 0.3;
    idealX = centerX + (Math.random() - 0.5) * spreadX;
    idealY = centerY + (Math.random() - 0.5) * spreadY;
  }

  let bestPos = null;
  let bestOverlap = Infinity;

  for (let i = 0; i < T.MAX_PLACEMENT_ATTEMPTS; i++) {
    const jitterX = (Math.random() - 0.5) * T.JITTER * 2;
    const jitterY = (Math.random() - 0.5) * T.JITTER * 2;

    const x = Math.max(minX, Math.min(maxX, idealX + jitterX));
    const y = Math.max(minY, Math.min(maxY, idealY + jitterY));

    if (x + textW > exclLeft && y + textH > exclTop) continue;

    const candidateRect = {
      x: x - T.PADDING,
      y: y - T.PADDING,
      w: textW + T.PADDING * 2,
      h: textH + T.PADDING * 2,
    };

    let totalOverlap = 0;
    for (const rect of activeRects) {
      totalOverlap += rectOverlap(candidateRect, rect);
    }

    if (totalOverlap === 0) return { x, y };

    if (totalOverlap < bestOverlap) {
      bestOverlap = totalOverlap;
      bestPos = { x, y };
    }
  }

  return bestPos || { x: idealX, y: idealY };
}

/**
 * Compute the ideal screen position for a given relative angle.
 * Used by drift to track the source as the player turns.
 */
export function idealPositionForAngle(relAngle, contW, contH, textW, textH) {
  const margin = T.PADDING;
  const maxX = contW - textW - margin;
  const maxY = contH - textH - margin;
  const minX = margin;
  const minY = margin;

  const screenX = Math.sin(relAngle);
  const screenY = -Math.cos(relAngle);
  return {
    x: minX + (screenX + 1) / 2 * (maxX - minX),
    y: minY + (screenY + 1) / 2 * (maxY - minY),
  };
}

function rectOverlap(a, b) {
  const overlapX = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const overlapY = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return overlapX * overlapY;
}
