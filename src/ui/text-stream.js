/**
 * Atmospheric text display — thin coordinator.
 *
 * Directional fragments: positioned on screen by angle (top=ahead, right=right, etc).
 * They slide in from the source direction and have a faint tail/smudge pointing
 * back toward the source. The tail updates live as the player turns.
 *
 * Non-directional fragments (smell, ambient): appear in the center area.
 *
 * Focus glow: sparse mode drifts to each fragment, cluster mode expands
 * and drifts to centroid.
 */
import { UI } from './ui-config.js';
import { createGlowAnimator } from './glow-animator.js';
import { findPosition, idealPositionForAngle } from './fragment-layout.js';
import {
  createFragmentDOM, measureFragment, placeFragment,
  animateSlideIn, enableDrift, computeExpiry,
  scheduleRemoval, fadeDimmedFragment,
  updateTailDirection, updateFragmentDrift,
} from './fragment-lifecycle.js';

const T = UI.TEXT_STREAM;
const G = UI.GLOW;

export function createTextStream(container, eventBus) {
  const history = [];
  const activeFragments = [];
  let lastFragmentTime = 0;
  let currentFacing = 0;
  let streamTime = 0;
  let paused = false;

  const glowAnimator = createGlowAnimator(container);

  // Cluster detection
  const recentFragmentTimes = [];
  let clusterMode = false;

  function updateClusterState(now) {
    recentFragmentTimes.push(now);
    while (recentFragmentTimes.length > 0 && now - recentFragmentTimes[0] > G.CLUSTER_WINDOW) {
      recentFragmentTimes.shift();
    }
    clusterMode = recentFragmentTimes.length >= G.CLUSTER_MIN_COUNT;
  }

  function computeClusterCentroid() {
    let sumX = 0, sumY = 0, count = 0;
    for (const frag of activeFragments) {
      if (frag.dimmed) continue;
      const cx = frag.rect.x + frag.rect.w / 2;
      const cy = frag.rect.y + frag.rect.h / 2;
      sumX += cx;
      sumY += cy;
      count++;
    }
    if (count === 0) return null;
    return { x: sumX / count, y: sumY / count };
  }

  // --- Relative angle from world angle and current facing ---
  function relativeAngle(worldAngle) {
    if (worldAngle === null || worldAngle === undefined) return null;
    let rel = worldAngle - currentFacing;
    while (rel > Math.PI) rel -= 2 * Math.PI;
    while (rel < -Math.PI) rel += 2 * Math.PI;
    return rel;
  }

  function removeFragment(fragment) {
    if (fragment.el.parentNode) fragment.el.remove();
    const idx = activeFragments.indexOf(fragment);
    if (idx !== -1) activeFragments.splice(idx, 1);
  }

  function clearScreen() {
    for (const frag of [...activeFragments]) {
      frag.el.animate([
        { opacity: parseFloat(getComputedStyle(frag.el).opacity) },
        { opacity: 0 },
      ], { duration: 300, fill: 'forwards' });
      const ref = frag;
      setTimeout(() => removeFragment(ref), 300);
    }
    recentFragmentTimes.length = 0;
    clusterMode = false;
  }

  // --- Main event listener ---
  eventBus.on('narrative-text', ({ text, type, intensity, fixed, direction, worldAngle }) => {
    const wAngle = worldAngle ?? null;
    const relDir = wAngle !== null ? relativeAngle(wAngle) : (direction ?? null);
    addFragment(text, type, intensity ?? 0.3, fixed, relDir, wAngle);
  });

  function addFragment(text, type, intensity, fixed, direction, worldAngle) {
    const now = performance.now();
    history.push({ text, type, intensity, timestamp: Date.now() });
    updateClusterState(now);

    // Screen management
    const timeSinceLast = now - lastFragmentTime;
    if (activeFragments.length >= T.MAX_ACTIVE ||
        (timeSinceLast > T.LULL_THRESHOLD && activeFragments.length > 3)) {
      clearScreen();
    } else {
      for (const frag of [...activeFragments]) {
        if (frag.dimmed) fadeDimmedFragment(frag, removeFragment);
      }
    }
    lastFragmentTime = now;

    // Create DOM
    const { wrapper, el, tail } = createFragmentDOM(text, type, intensity, worldAngle);

    // Measure off-screen
    const { textW, textH, contW, contH } = measureFragment(wrapper, el, container);

    // Position
    let pos;
    if (fixed) {
      const x = (fixed.xPercent / 100) * contW - (fixed.centered ? textW / 2 : 0);
      const y = (fixed.yPercent / 100) * contH;
      pos = { x, y };
    } else {
      const activeRects = activeFragments.map(f => f.rect);
      pos = findPosition(textW, textH, contW, contH, intensity, direction, activeRects);
    }

    // Place and animate
    placeFragment(wrapper, container, pos.x, pos.y);

    const rect = {
      x: pos.x - T.PADDING,
      y: pos.y - T.PADDING,
      w: textW + T.PADDING * 2,
      h: textH + T.PADDING * 2,
    };

    const { expireAt, fadeOutDuration } = computeExpiry(streamTime, type, intensity);

    const fragment = {
      el: wrapper, tail, rect, worldAngle, dimmed: false, removing: false,
      expireAt, fadeOutDuration,
      originX: pos.x, originY: pos.y,
      textW, textH, contW, contH,
      driftReady: false,
    };
    activeFragments.push(fragment);

    // Tail + glow + slide-in + drift
    const rel = relativeAngle(worldAngle);
    updateTailDirection(fragment, rel);

    const centroid = clusterMode ? computeClusterCentroid() : null;
    glowAnimator.move(pos.x + textW / 2, pos.y + textH / 2, intensity, clusterMode, centroid);

    animateSlideIn(wrapper, direction);
    enableDrift(wrapper, fragment);
  }

  function updateAllTails() {
    for (const frag of activeFragments) {
      if (frag.worldAngle === null) continue;
      const rel = relativeAngle(frag.worldAngle);
      updateTailDirection(frag, rel);

      if (frag.driftReady && rel !== null) {
        const ideal = idealPositionForAngle(rel, frag.contW, frag.contH, frag.textW, frag.textH);
        updateFragmentDrift(frag, ideal.x, ideal.y);
      }
    }
  }

  function checkExpiries() {
    for (const frag of [...activeFragments]) {
      if (frag.removing || frag.dimmed) continue;
      if (streamTime >= frag.expireAt) {
        frag.removing = true;
        scheduleRemoval(frag, activeFragments, removeFragment);
      }
    }
  }

  return {
    addFragment,
    getHistory() { return [...history]; },
    clearScreen,
    updateFacing(facing, dt) {
      currentFacing = facing;
      if (!paused) {
        streamTime += (dt || 0) * 1000;
        checkExpiries();
      }
      updateAllTails();
    },
    pause() { paused = true; },
    resume() { paused = false; },
  };
}
