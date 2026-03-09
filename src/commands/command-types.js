/**
 * Command definitions.
 * Each command has a verb and the options it accepts.
 * The command builder UI uses this to present valid choices.
 */
export const COMMANDS = {
  walk: {
    verb: 'Walk',
    options: [
      { id: 'forward', label: 'Forward' },
      { id: 'left', label: 'Left' },
      { id: 'right', label: 'Right' },
      { id: 'backward', label: 'Backward' },
    ],
    isStandingOrder: true,
  },
  turn: {
    verb: 'Turn',
    options: [
      { id: 'left', label: 'Left' },
      { id: 'right', label: 'Right' },
    ],
    isStandingOrder: false,
  },
  stop: {
    verb: 'Stop',
    options: [],
    isStandingOrder: true,
  },
  smell: {
    verb: 'Smell',
    options: [],
    isStandingOrder: false,
  },
  listen: {
    verb: 'Listen',
    options: [],
    isStandingOrder: false,
  },
  touch: {
    verb: 'Touch',
    options: [],
    isStandingOrder: false,
  },
  look: {
    verb: 'Look',
    options: [],
    isStandingOrder: false,
  },
};

export function createCommand(verbId, optionId) {
  return {
    verbId,
    optionId: optionId || null,
    timestamp: null,
  };
}
