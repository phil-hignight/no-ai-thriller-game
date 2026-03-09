/**
 * Fragment lifecycle — creation, slide-in animation, tail management,
 * drift, dimming, expiry, and removal.
 */
import { UI } from './ui-config.js';

const T = UI.TEXT_STREAM;

/**
 * Create a fragment wrapper (DOM element + tail).
 * Returns the wrapper element, the text element, and the optional tail.
 */
export function createFragmentDOM(text, type, intensity, worldAngle) {
  const wrapper = document.createElement('div');
  wrapper.className = 'frag-wrapper';
  wrapper.style.position = 'absolute';
  wrapper.style.pointerEvents = 'none';

  const el = document.createElement('span');
  el.className = `frag frag-${type}`;
  el.textContent = text;

  const size = T.MIN_FONT_SIZE + intensity * (T.MAX_FONT_SIZE - T.MIN_FONT_SIZE);
  el.style.fontSize = `${size}rem`;
  el.style.position = 'relative';

  wrapper.appendChild(el);

  let tail = null;
  if (worldAngle !== null) {
    tail = document.createElement('div');
    tail.className = 'frag-tail';
    wrapper.appendChild(tail);
  }

  return { wrapper, el, tail };
}

/**
 * Measure a fragment off-screen without triggering layout at the final position.
 * Returns { textW, textH, contW, contH }. Removes the wrapper from DOM after measuring.
 */
export function measureFragment(wrapper, el, container) {
  wrapper.style.visibility = 'hidden';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '-9999px';
  container.appendChild(wrapper);

  const textW = el.offsetWidth;
  const textH = el.offsetHeight;
  const contW = container.offsetWidth;
  const contH = container.offsetHeight;

  container.removeChild(wrapper);

  return { textW, textH, contW, contH };
}

/**
 * Place a fragment at its final position and add to DOM.
 */
export function placeFragment(wrapper, container, x, y) {
  wrapper.style.left = `${x}px`;
  wrapper.style.top = `${y}px`;
  wrapper.style.visibility = '';
  wrapper.style.opacity = '0';
  container.appendChild(wrapper);
}

/**
 * Animate the slide-in from source direction + fade in.
 */
export function animateSlideIn(wrapper, direction) {
  let slideX = 0, slideY = 0;
  if (direction !== null && direction !== undefined) {
    slideX = Math.sin(direction) * T.SLIDE_DISTANCE;
    slideY = -Math.cos(direction) * T.SLIDE_DISTANCE;
  }

  wrapper.animate([
    { opacity: 0, transform: `translate(${slideX}px, ${slideY}px)` },
    { opacity: 1, transform: 'translate(0, 0)' },
  ], { duration: T.FADE_IN_DURATION, fill: 'forwards', easing: 'ease-out' });
}

/**
 * Enable drift transition after the initial position is committed.
 */
export function enableDrift(wrapper, frag) {
  frag.driftReady = false;
  requestAnimationFrame(() => {
    wrapper.style.transition = 'left 0.3s ease-out, top 0.3s ease-out';
    frag.driftReady = true;
  });
}

/**
 * Compute expiry time for a fragment.
 */
export function computeExpiry(streamTime, type, intensity) {
  const linger = T.MIN_LINGER + intensity * (T.MAX_LINGER - T.MIN_LINGER);
  const totalLinger = type === 'discovery' ? linger * 1.5 : linger;
  return {
    expireAt: streamTime + T.FADE_IN_DURATION + totalLinger,
    fadeOutDuration: T.FADE_OUT_DURATION,
  };
}

/**
 * Schedule removal with fade-out. If it's the last fragment, dim instead.
 */
export function scheduleRemoval(frag, activeFragments, removeFn) {
  if (activeFragments.length <= 1) {
    frag.dimmed = true;
    frag.el.animate([
      { opacity: 1 },
      { opacity: T.LAST_FRAG_OPACITY },
    ], { duration: frag.fadeOutDuration, fill: 'forwards', easing: 'ease-in' });
    return;
  }

  frag.el.animate([
    { opacity: 1 },
    { opacity: 0 },
  ], { duration: frag.fadeOutDuration, fill: 'forwards', easing: 'ease-in' });

  setTimeout(() => removeFn(frag), frag.fadeOutDuration);
}

/**
 * Fade out a dimmed fragment (when new content arrives).
 */
export function fadeDimmedFragment(frag, removeFn) {
  frag.el.animate([
    { opacity: T.LAST_FRAG_OPACITY },
    { opacity: 0 },
  ], { duration: 400, fill: 'forwards', easing: 'ease-in' });
  setTimeout(() => removeFn(frag), 400);
}

/**
 * Update tail direction to point toward the source.
 */
export function updateTailDirection(frag, relAngle) {
  if (!frag.tail || relAngle === null) return;

  const dx = Math.sin(relAngle);
  const dy = -Math.cos(relAngle);

  const anchorX = frag.textW / 2 + dx * (frag.textW / 2);
  const anchorY = frag.textH / 2 + dy * (frag.textH / 2);

  frag.tail.style.left = `${anchorX}px`;
  frag.tail.style.top = `${anchorY - 3}px`;

  const cssDeg = (relAngle * 180 / Math.PI) - 90;
  frag.tail.style.transform = `rotate(${cssDeg}deg)`;
}

/**
 * Update fragment drift toward current ideal screen position.
 */
export function updateFragmentDrift(frag, idealX, idealY) {
  if (!frag.driftReady) return;

  const driftX = (idealX - frag.originX) * T.DRIFT_STRENGTH;
  const driftY = (idealY - frag.originY) * T.DRIFT_STRENGTH;

  frag.el.style.left = `${frag.originX + driftX}px`;
  frag.el.style.top = `${frag.originY + driftY}px`;
}
