/**
 * Pause overlay UI.
 * Shows pause state, current smell summary, and buttons for
 * entering commands or resuming.
 */
export function createPauseOverlay(overlayEl, summaryEl, commandsBtn, resumeBtn, eventBus) {
  let onEnterCommands = null;
  let onResume = null;

  commandsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onEnterCommands) onEnterCommands();
  });

  resumeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onResume) onResume();
  });

  return {
    show(playerState) {
      overlayEl.classList.remove('hidden');

      // Build summary text
      let summary = '';
      if (playerState) {
        const { isMoving } = playerState;
        summary += isMoving ? 'You were walking.' : 'Standing still.';
      }
      summaryEl.textContent = summary;
    },

    hide() {
      overlayEl.classList.add('hidden');
    },

    setOnEnterCommands(fn) {
      onEnterCommands = fn;
    },

    setOnResume(fn) {
      onResume = fn;
    },
  };
}
