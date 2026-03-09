/**
 * Focus glow — a breathing radial highlight that tracks active text fragments.
 * In sparse mode, drifts to each new fragment.
 * In cluster mode (rapid bursts), expands and drifts to the centroid.
 */
import { UI } from './ui-config.js';

const G = UI.GLOW;

export function createGlowAnimator(container) {
  const glow = document.createElement('div');
  glow.className = 'focus-glow';
  container.appendChild(glow);

  let visible = false;
  let animating = false;
  let lastFrame = 0;

  const pos = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let size = G.BASE_SIZE;
  let targetSize = G.BASE_SIZE;
  let isCluster = false;

  function start() {
    if (animating) return;
    animating = true;
    lastFrame = performance.now();
    requestAnimationFrame(animate);
  }

  function animate(now) {
    if (!visible) { animating = false; return; }

    const dt = (now - lastFrame) / 1000;
    lastFrame = now;

    const sizeDiff = targetSize - size;
    size += sizeDiff * Math.min(1, dt * 3);
    glow.style.width = `${size}px`;
    glow.style.height = `${size}px`;

    const dx = target.x - pos.x;
    const dy = target.y - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 1 && Math.abs(sizeDiff) < 1) {
      pos.x = target.x;
      pos.y = target.y;
      applyPosition();
      animating = false;
      return;
    }

    if (dist > 0.5) {
      const maxSpeed = isCluster ? G.CLUSTER_SPEED : G.MAX_SPEED;
      const easedSpeed = maxSpeed * Math.min(1, dist / 80);
      const step = Math.min(easedSpeed * dt, dist);
      pos.x += (dx / dist) * step;
      pos.y += (dy / dist) * step;
    }

    applyPosition();
    requestAnimationFrame(animate);
  }

  function applyPosition() {
    glow.style.left = `${pos.x - size / 2}px`;
    glow.style.top = `${pos.y - size / 2}px`;
  }

  function startBreathing() {
    function breathe() {
      if (!visible) return;
      glow.animate([
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0.6, transform: 'scale(0.92)' },
        { opacity: 1, transform: 'scale(1)' },
      ], {
        duration: G.BREATHE_MIN_DURATION + Math.random() * G.BREATHE_VARIANCE,
        easing: 'ease-in-out',
      }).onfinish = breathe;
    }
    breathe();
  }

  return {
    /**
     * Move the glow toward a position. On first call, snaps instantly.
     */
    move(x, y, intensity, cluster, centroid) {
      isCluster = cluster;

      if (cluster && centroid) {
        target.x = centroid.x;
        target.y = centroid.y;
        targetSize = G.CLUSTER_SIZE + intensity * G.CLUSTER_INTENSITY_SCALE;
      } else {
        target.x = x;
        target.y = y;
        targetSize = G.BASE_SIZE + intensity * G.INTENSITY_SCALE;
      }

      if (!visible) {
        pos.x = target.x;
        pos.y = target.y;
        size = targetSize;
        applyPosition();
        glow.style.width = `${size}px`;
        glow.style.height = `${size}px`;
        glow.style.opacity = '1';
        visible = true;
        startBreathing();
      }

      start();
    },

    hide() {
      visible = false;
      glow.style.opacity = '0';
    },
  };
}
