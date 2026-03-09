/**
 * Bootstrap.
 * Creates all systems, wires them via the event bus, starts the game loop.
 * The tick function defines the exact update order — this is the
 * determinism contract.
 */
import { CONFIG } from './config.js';
import { createPRNG } from './core/prng.js';
import { createClock } from './core/clock.js';
import { createEventBus } from './core/event-bus.js';
import { createGameLoop } from './core/game-loop.js';
import { createSessionRecorder } from './core/session-recorder.js';
import { createWorld } from './ecs/world.js';
import { createMaterialDatabase } from './materials/material-database.js';
import { registerV01Materials } from './materials/materials-v01.js';
import { createPhysicsWorld } from './physics/physics-world.js';
import { createPhysicsSync } from './physics/physics-sync.js';
import { createCollisionTranslator } from './physics/collision-translator.js';
import { createSensoryPipeline } from './sensory/sensory-pipeline.js';
import { createSmellPropagation } from './sensory/smell-propagation.js';
import { createSoundPropagation } from './sensory/sound-propagation.js';
import { createTouchProbe } from './sensory/touch-probe.js';
import { createVisualPropagation } from './sensory/visual-propagation.js';
import { createDescriptorLibrary } from './narrative/descriptor-library.js';
import { createRepetitionTracker } from './narrative/repetition-tracker.js';
import { createPacingSystem } from './narrative/pacing.js';
import { createNarrativeEngine } from './narrative/narrative-engine.js';
import { createCommandQueue } from './commands/command-queue.js';
import { createCommandExecutor } from './commands/command-executor.js';
import { loadScenario } from './scenario/scenario-loader.js';
import { createBoundarySystem } from './scenario/boundary.js';
import { createTextStream } from './ui/text-stream.js';
import { createPauseOverlay } from './ui/pause-overlay.js';
import { createCommandBuilderUI } from './ui/command-builder-ui.js';
import { createApp } from './ui/app.js';
import { createMovementIndicator } from './ui/movement-indicator.js';
import { createQueueModal } from './ui/queue-modal.js';

// --- Seed ---
const seed = Math.floor(Math.random() * 2147483647);
const prng = createPRNG(seed);

// --- Core systems ---
const clock = createClock(CONFIG.TIME_SCALE);
const eventBus = createEventBus();
const sessionRecorder = createSessionRecorder(seed);

// --- ECS + Materials ---
const ecsWorld = createWorld();
const materialDb = createMaterialDatabase();
registerV01Materials(materialDb);

// --- Physics ---
const physicsWorld = createPhysicsWorld();
const physicsSync = createPhysicsSync(ecsWorld, physicsWorld);
const collisionTranslator = createCollisionTranslator(physicsWorld, ecsWorld, materialDb, eventBus);
collisionTranslator.initialize();

// --- Load scenario ---
const { player, sourceEntities } = loadScenario(ecsWorld, physicsWorld, materialDb, prng);

// --- Sensory pipeline ---
const sensoryPipeline = createSensoryPipeline(eventBus);
const smellModel = createSmellPropagation(ecsWorld, materialDb, physicsWorld, prng, CONFIG);
sensoryPipeline.registerModel(smellModel);
const soundModel = createSoundPropagation(ecsWorld, materialDb, physicsWorld, prng, CONFIG);
sensoryPipeline.registerModel(soundModel);
const visualModel = createVisualPropagation(ecsWorld, materialDb, physicsWorld, prng, CONFIG);
sensoryPipeline.registerModel(visualModel);

// --- Touch probe (event-driven, not a pipeline model) ---
createTouchProbe(ecsWorld, materialDb, physicsWorld, eventBus);

// --- Narrative ---
const descriptorLibrary = createDescriptorLibrary(prng);
const repetitionTracker = createRepetitionTracker(CONFIG.REPETITION_COOLDOWN_MS);
const pacing = createPacingSystem();
const narrativeEngine = createNarrativeEngine(eventBus, descriptorLibrary, repetitionTracker, pacing, clock);

// --- Commands ---
const commandQueue = createCommandQueue();
const commandExecutor = createCommandExecutor(ecsWorld, physicsSync, commandQueue, eventBus);
commandExecutor.setPlayer(player);

// --- Boundary ---
const boundary = createBoundarySystem(ecsWorld, physicsSync, eventBus);
boundary.setPlayer(player);

// --- UI ---
const textStream = createTextStream(document.getElementById('text-stream'), eventBus);
const pauseOverlay = createPauseOverlay(
  document.getElementById('pause-overlay'),
  document.getElementById('pause-summary'),
  document.getElementById('enter-commands-btn'),
  document.getElementById('resume-btn'),
  eventBus
);
const commandBuilder = createCommandBuilderUI(
  document.getElementById('command-builder'),
  document.getElementById('command-steps'),
  document.getElementById('command-queue-display'),
  document.getElementById('submit-commands-btn')
);

const movementIndicator = createMovementIndicator(document.getElementById('game'), eventBus);
const queueModal = createQueueModal(document.getElementById('game'));

const app = createApp(
  textStream,
  pauseOverlay,
  commandBuilder,
  queueModal,
  movementIndicator,
  clock,
  commandQueue,
  eventBus,
  sessionRecorder,
  () => commandExecutor.getPlayerState()
);

// --- Fixed timestep ---
const fixedDt = 1 / CONFIG.TICK_RATE;
const simDt = fixedDt * CONFIG.TIME_SCALE;

// --- Game loop tick ---
function tick(dt) {
  if (clock.paused) return;

  // 1. Execute commands -> apply velocity/rotation
  commandExecutor.update(simDt);

  // 2. Step physics
  physicsWorld.step(simDt);

  // 3. Sync positions back to ECS
  physicsSync.syncFromPhysics();

  // 4. Boundary check
  boundary.update();

  // 5. Sensory pipeline
  const playerState = commandExecutor.getPlayerState();
  sensoryPipeline.update(playerState);

  // 6. Narrative engine
  narrativeEngine.update(performance.now());

  // 7. Update text stream facing (for directional tails) + expiry checks
  textStream.updateFacing(commandExecutor.getFacingAngle(), dt);

  // 8. Movement indicator
  movementIndicator.update(commandExecutor.getFacingAngle(), playerState.isMoving, commandQueue.current());

  // 9. Advance clock
  clock.tick(dt);
}

// --- Start ---
const gameLoop = createGameLoop(tick, CONFIG.TICK_RATE);

gameLoop.start();

// Opening text
eventBus.emit('narrative-text', {
  text: 'Tap to pause.',
  type: 'instruction',
  intensity: 0.4,
  fixed: { xPercent: 50, yPercent: 6, centered: true },
});
setTimeout(() => {
  eventBus.emit('narrative-text', {
    text: 'Darkness. Enclosed.',
    type: 'narrative',
    intensity: 0.5,
  });
}, 2500);
setTimeout(() => {
  eventBus.emit('narrative-text', {
    text: 'Concrete underfoot. Walls close.',
    type: 'narrative',
    intensity: 0.25,
  });
}, 5000);

// Debug exposure
window.__debug = {
  getPlayerPos: () => commandExecutor.getPlayerState()?.position,
  getPlayerState: () => commandExecutor.getPlayerState(),
  getClock: () => ({ simTime: clock.simTime, ticks: clock.tickCount, paused: clock.paused }),
};

console.log(`Game started. Seed: ${seed}`);
