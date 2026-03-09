import { formatCommand } from './movement-indicator.js';

/**
 * Command queue modal.
 * Shows the full command queue with the current action highlighted.
 * Opened by clicking the action label; pauses the game.
 */
export function createQueueModal(container) {
  const overlay = document.createElement('div');
  overlay.id = 'queue-modal';
  overlay.className = 'hidden';
  overlay.innerHTML = `
    <div id="queue-modal-content">
      <p class="queue-modal-title">COMMAND QUEUE</p>
      <div id="queue-list"></div>
      <div id="queue-standing-order"></div>
      <button id="queue-modal-close">Close</button>
    </div>
  `;
  container.appendChild(overlay);

  const listEl = overlay.querySelector('#queue-list');
  const standingEl = overlay.querySelector('#queue-standing-order');
  const closeBtn = overlay.querySelector('#queue-modal-close');

  let onClose = null;

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hide();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) hide();
  });

  function hide() {
    overlay.classList.add('hidden');
    if (onClose) onClose();
  }

  return {
    show(queuedCommands, currentCommand, standingOrder) {
      overlay.classList.remove('hidden');
      listEl.innerHTML = '';
      standingEl.innerHTML = '';

      if (queuedCommands.length === 0 && !currentCommand) {
        listEl.innerHTML = '<p class="queue-empty">No commands queued.</p>';
      } else {
        // Show queued commands
        for (const cmd of queuedCommands) {
          const row = document.createElement('div');
          row.className = 'queue-item';

          const isCurrent = cmd === currentCommand;
          if (isCurrent) row.classList.add('queue-current');

          row.innerHTML = isCurrent
            ? `<strong><em>${formatCommand(cmd)}</em></strong>`
            : formatCommand(cmd);

          listEl.appendChild(row);
        }
      }

      // Show standing order if there is one
      if (standingOrder) {
        const isCurrent = standingOrder === currentCommand;
        standingEl.innerHTML = `
          <p class="queue-standing-label">Standing order:</p>
          <div class="queue-item ${isCurrent ? 'queue-current' : 'queue-standing'}">
            ${isCurrent
              ? `<strong><em>${formatCommand(standingOrder)}</em></strong>`
              : formatCommand(standingOrder)}
          </div>
        `;
      }
    },

    hide,

    setOnClose(fn) {
      onClose = fn;
    },
  };
}
