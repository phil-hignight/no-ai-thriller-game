/**
 * Top-level UI state machine.
 * States: PLAYING, PAUSED, COMMANDING, QUEUE_VIEW
 *
 * PLAYING: text flows, sim runs, tap to pause
 * PAUSED: overlay shown, sim frozen, enter commands or resume
 * COMMANDING: command builder shown, build & submit to resume
 * QUEUE_VIEW: queue modal shown (entered from PLAYING via action label click)
 */
export function createApp(textStream, pauseOverlay, commandBuilder, queueModal, movementIndicator, clock, commandQueue, eventBus, sessionRecorder, getPlayerState) {
  let state = 'PLAYING';
  const textStreamEl = document.getElementById('text-stream');

  // Tap to pause (on the text stream area)
  let touchStart = null;

  textStreamEl.addEventListener('touchstart', (e) => {
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, time: Date.now() };
  }, { passive: true });

  textStreamEl.addEventListener('touchend', (e) => {
    if (state !== 'PLAYING' || !touchStart) return;
    const dt = Date.now() - touchStart.time;
    if (dt < 300) {
      e.preventDefault();
      pause();
    }
    touchStart = null;
  });

  // Click to pause (desktop)
  textStreamEl.addEventListener('click', (e) => {
    if (state !== 'PLAYING') return;
    pause();
  });

  function pause() {
    state = 'PAUSED';
    clock.pause();
    textStream.pause();
    pauseOverlay.show(getPlayerState());
  }

  function resume() {
    state = 'PLAYING';
    pauseOverlay.hide();
    commandBuilder.hide();
    queueModal.hide();
    textStream.resume();
    clock.resume();
  }

  // Pause overlay buttons
  pauseOverlay.setOnEnterCommands(() => {
    state = 'COMMANDING';
    pauseOverlay.hide();
    commandBuilder.show();
  });

  pauseOverlay.setOnResume(() => {
    resume();
  });

  // Command builder submit
  commandBuilder.setOnSubmit((commands) => {
    commandQueue.enqueueAll(commands);
    for (const cmd of commands) {
      sessionRecorder.recordInput(clock.tickCount, cmd);
    }
    resume();
  });

  // Action label click — pause and show queue modal
  movementIndicator.setOnActionClick(() => {
    if (state !== 'PLAYING') return;
    clock.pause();
    textStream.pause();
    state = 'QUEUE_VIEW';
    queueModal.show(
      commandQueue.getQueuedCommands(),
      commandQueue.current(),
      commandQueue.getStandingOrder()
    );
  });

  // Queue modal close — resume
  queueModal.setOnClose(() => {
    state = 'PLAYING';
    textStream.resume();
    clock.resume();
  });

  return {
    getState() {
      return state;
    },
  };
}
