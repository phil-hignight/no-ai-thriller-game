/**
 * Command builder UI.
 * Step-by-step command construction: verb -> options -> add/submit.
 * Builds one or more commands, then submits them all to resume play.
 */
import { COMMANDS, createCommand } from '../commands/command-types.js';

export function createCommandBuilderUI(builderEl, stepsEl, queueDisplayEl, submitBtn) {
  let pendingCommands = [];
  let onSubmit = null;

  function render() {
    stepsEl.innerHTML = '';
    renderVerbButtons();
    renderQueueDisplay();
    submitBtn.classList.toggle('hidden', pendingCommands.length === 0);
  }

  function renderVerbButtons() {
    for (const [verbId, def] of Object.entries(COMMANDS)) {
      const btn = document.createElement('button');
      btn.className = 'verb-btn';
      btn.textContent = def.verb;
      btn.addEventListener('click', () => handleVerbSelect(verbId, def));
      stepsEl.appendChild(btn);
    }
  }

  function handleVerbSelect(verbId, def) {
    if (def.options.length === 0) {
      // No options needed — add command immediately
      pendingCommands.push(createCommand(verbId, null));
      render();
      return;
    }

    // Show option buttons
    stepsEl.innerHTML = '';

    const label = document.createElement('p');
    label.textContent = `${def.verb}:`;
    label.style.color = '#888';
    label.style.marginBottom = '0.8rem';
    stepsEl.appendChild(label);

    for (const option of def.options) {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = option.label;
      btn.addEventListener('click', () => {
        pendingCommands.push(createCommand(verbId, option.id));
        render();
      });
      stepsEl.appendChild(btn);
    }

    // Back button
    const backBtn = document.createElement('button');
    backBtn.className = 'option-btn';
    backBtn.textContent = 'Back';
    backBtn.style.color = '#666';
    backBtn.addEventListener('click', render);
    stepsEl.appendChild(backBtn);
  }

  function renderQueueDisplay() {
    queueDisplayEl.innerHTML = '';
    if (pendingCommands.length === 0) {
      queueDisplayEl.textContent = 'No commands queued.';
      return;
    }

    for (let i = 0; i < pendingCommands.length; i++) {
      const cmd = pendingCommands[i];
      const def = COMMANDS[cmd.verbId];
      const option = cmd.optionId
        ? def.options.find(o => o.id === cmd.optionId)
        : null;

      const el = document.createElement('div');
      el.className = 'queued-command';

      const text = option ? `${def.verb} ${option.label}` : def.verb;
      el.textContent = `${i + 1}. ${text}`;

      // Remove button
      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'x';
      removeBtn.style.cssText = 'margin-left:0.5rem;padding:0.2rem 0.5rem;font-size:0.8rem;min-height:auto;';
      removeBtn.addEventListener('click', () => {
        pendingCommands.splice(i, 1);
        render();
      });
      el.appendChild(removeBtn);

      queueDisplayEl.appendChild(el);
    }
  }

  submitBtn.addEventListener('click', () => {
    if (pendingCommands.length > 0 && onSubmit) {
      onSubmit([...pendingCommands]);
      pendingCommands = [];
    }
  });

  return {
    show() {
      pendingCommands = [];
      builderEl.classList.remove('hidden');
      render();
    },

    hide() {
      builderEl.classList.add('hidden');
    },

    setOnSubmit(fn) {
      onSubmit = fn;
    },
  };
}
