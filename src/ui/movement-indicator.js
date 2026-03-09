import { COMMANDS } from '../commands/command-types.js';
import { UI } from './ui-config.js';

/**
 * Movement indicator — bottom-right HUD element.
 * Two shoe prints (staggered) inside a compass ring.
 * Shoe prints alternate opacity to show footsteps.
 * Compass rotates opposite to player facing (world rotates around player).
 * Action label shows current discrete step; clickable to view full queue.
 */
export function createMovementIndicator(container, eventBus) {
  const SIZE = UI.MOVEMENT_INDICATOR.SIZE;
  const el = document.createElement('div');
  el.id = 'movement-indicator';
  container.appendChild(el);

  el.innerHTML = `
    <svg viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
      <g id="compass-ring">
        <!-- Outer ring -->
        <circle cx="50" cy="50" r="38" fill="none" stroke="#777" stroke-width="1.5"/>
        <!-- North triangle — outside ring with gap -->
        <polygon points="50,1 44,8 56,8" fill="#cc4444" stroke="#ee6666" stroke-width="0.5" stroke-linejoin="round"/>
        <!-- South triangle — outside ring with gap, dim -->
        <polygon points="50,99 44,92 56,92" fill="#666" stroke="#888" stroke-width="0.5" stroke-linejoin="round"/>
      </g>

      <!-- Left shoe print (offset left and up) -->
      <g id="shoe-left" transform="translate(34, 34)" opacity="0.2">
        <path d="M2,14 C2,6 4,1 7.5,0.5 C11,0 13,5 13,10 C13.5,14 13,18 11,20 C9,21.5 5,21.5 3,20 C1,18 1.5,16 2,14Z"
              fill="#ccc" stroke="none"/>
        <ellipse cx="7.5" cy="24" rx="4.5" ry="3" fill="#ccc"/>
      </g>

      <!-- Right shoe print (offset right and down) -->
      <g id="shoe-right" transform="translate(52, 40)" opacity="0.2">
        <path d="M2,14 C2,6 4,1 7.5,0.5 C11,0 13,5 13,10 C13.5,14 13,18 11,20 C9,21.5 5,21.5 3,20 C1,18 1.5,16 2,14Z"
              fill="#ccc" stroke="none"/>
        <ellipse cx="7.5" cy="24" rx="4.5" ry="3" fill="#ccc"/>
      </g>
    </svg>
  `;

  // Action label above the compass — clickable
  const actionLabel = document.createElement('div');
  actionLabel.id = 'current-action';
  el.insertBefore(actionLabel, el.firstChild);

  let onActionClick = null;

  actionLabel.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onActionClick) onActionClick();
  });

  const compassRing = el.querySelector('#compass-ring');
  const shoeLeft = el.querySelector('#shoe-left');
  const shoeRight = el.querySelector('#shoe-right');

  let stepPhase = 0;
  let isWalking = false;

  const STEP_CYCLE_DURATION = UI.MOVEMENT_INDICATOR.STEP_CYCLE_DURATION;
  let lastStepTime = 0;

  return {
    update(facingAngle, walking, currentCommand) {
      const wasWalking = isWalking;
      isWalking = walking;

      // Current action label — just the current discrete step
      actionLabel.textContent = formatCommand(currentCommand);

      // Compass: rotate opposite to player facing
      const targetDeg = -(facingAngle * 180 / Math.PI);
      compassRing.style.transformOrigin = '50px 50px';
      compassRing.style.transform = `rotate(${targetDeg}deg)`;
      compassRing.style.transition = 'transform 0.3s ease-out';

      // Shoe prints
      if (!isWalking) {
        shoeLeft.style.opacity = '0.2';
        shoeRight.style.opacity = '0.2';
        shoeLeft.style.transition = 'opacity 0.3s';
        shoeRight.style.transition = 'opacity 0.3s';
        stepPhase = 0;
        return;
      }

      const now = performance.now();
      if (!wasWalking) {
        lastStepTime = now;
        stepPhase = 0;
      }

      stepPhase = ((now - lastStepTime) % STEP_CYCLE_DURATION) / STEP_CYCLE_DURATION;
      const leftDown = stepPhase < 0.5;
      shoeLeft.style.opacity = leftDown ? '0.9' : '0.25';
      shoeRight.style.opacity = leftDown ? '0.25' : '0.9';
      shoeLeft.style.transition = 'opacity 0.15s';
      shoeRight.style.transition = 'opacity 0.15s';
    },

    setOnActionClick(fn) {
      onActionClick = fn;
    },
  };
}

export function formatCommand(cmd) {
  if (!cmd) return 'Idle';
  const def = COMMANDS[cmd.verbId];
  if (!def) return '?';
  const option = cmd.optionId
    ? def.options.find(o => o.id === cmd.optionId)
    : null;
  return option ? `${def.verb} ${option.label}` : def.verb;
}
