/**
 * Transforms sensory events into text fragments.
 * Listens to sensory events, buffers them, and at the narrative clock
 * interval selects and renders the most relevant into text.
 *
 * Generic gradient tracking: intensity changes (deltas) boost an event's
 * importance, making it more likely to be narrated even if absolute
 * intensity is low.
 */
import { NARRATIVE } from './narrative-config.js';
import { intensityBucket } from './descriptor-library.js';
import { getTransitionText } from './transition-descriptors.js';

export function createNarrativeEngine(eventBus, descriptorLibrary, repetitionTracker, pacing, clock) {
  const eventBuffer = [];
  const previousIntensities = new Map(); // key -> intensity (keyed by channel:sourceEntity)
  let lastOutputRealTime = 0;
  let ticksSinceLastEvent = 0;

  eventBus.on('sensory-event', (event) => {
    eventBuffer.push(event);
  });

  function intensityKey(event) {
    return `${event.channel}:${event.sourceEntity}`;
  }

  function computeImportance(event) {
    const key = intensityKey(event);
    const prev = previousIntensities.get(key);
    let importance = event.intensity;

    if (prev !== undefined) {
      const delta = Math.abs(event.intensity - prev);
      importance += delta * NARRATIVE.DELTA_BOOST_FACTOR;
    } else {
      importance += NARRATIVE.FIRST_DETECTION_BOOST;
    }

    return importance;
  }

  function processBuffer(now) {
    if (eventBuffer.length === 0) {
      ticksSinceLastEvent++;
      if (ticksSinceLastEvent >= NARRATIVE.AMBIENT_THRESHOLD_TICKS) {
        ticksSinceLastEvent = 0;
        const ambient = descriptorLibrary.getAmbient();
        eventBus.emit('narrative-text', { text: ambient, type: 'narrative', intensity: 0.1 });
      }
      return;
    }

    ticksSinceLastEvent = 0;
    const interval = pacing.getOutputInterval();

    if (now - lastOutputRealTime < interval) return;
    lastOutputRealTime = now;

    // Group events by source entity, take the most recent per source
    const bySource = new Map();
    for (const event of eventBuffer) {
      bySource.set(event.sourceEntity, event);
    }
    eventBuffer.length = 0;

    const simTimeMs = clock.simTime * 1000;

    // Sort by computed importance (intensity + delta boost)
    const sorted = [...bySource.values()].sort(
      (a, b) => computeImportance(b) - computeImportance(a)
    );

    const maxOutputsPerCycle = pacing.isDense()
      ? NARRATIVE.MAX_OUTPUTS_DENSE
      : NARRATIVE.MAX_OUTPUTS_SPARSE;

    // Channel diversity: pick best event per channel, then fill from overall sorted list.
    // This prevents smell/sound from always drowning out visual events.
    const bestPerChannel = new Map();
    for (const event of sorted) {
      if (!bestPerChannel.has(event.channel)) {
        bestPerChannel.set(event.channel, event);
      }
    }

    // Build output list: one per channel first, then remaining from sorted
    const outputCandidates = [...bestPerChannel.values()].sort(
      (a, b) => computeImportance(b) - computeImportance(a)
    );
    const usedSources = new Set(outputCandidates.map(e => e.sourceEntity));
    for (const event of sorted) {
      if (!usedSources.has(event.sourceEntity)) {
        outputCandidates.push(event);
        usedSources.add(event.sourceEntity);
      }
    }

    let outputs = 0;

    for (const event of outputCandidates) {
      if (outputs >= maxOutputsPerCycle) break;

      const bucket = intensityBucket(event.intensity);
      const descriptor = descriptorLibrary.getDescriptor(event.channel, event.quality, bucket);
      if (!descriptor) continue;

      if (!repetitionTracker.canOutput(event.sourceEntity, descriptor, simTimeMs)) continue;

      let text = descriptor;

      // Transition text for intensity changes
      const key = intensityKey(event);
      const prev = previousIntensities.get(key);
      if (prev !== undefined) {
        const transition = getTransitionText(prev, event.intensity);
        if (transition && repetitionTracker.canOutputForSource(event.sourceEntity, simTimeMs)) {
          text += ' ' + transition;
        }
      }

      previousIntensities.set(key, event.intensity);
      repetitionTracker.record(event.sourceEntity, descriptor, simTimeMs);

      // Pass world-space angle so the text stream can compute both position
      // and live tail direction using the current player facing
      let worldAngle = null;
      if (event.direction) {
        worldAngle = Math.atan2(event.direction.x, event.direction.z);
      }

      eventBus.emit('narrative-text', { text, type: 'narrative', intensity: event.intensity, worldAngle });
      outputs++;
    }

    // Update intensities for events we didn't narrate (so gradient still tracks)
    for (const event of sorted) {
      const key = intensityKey(event);
      if (!previousIntensities.has(key)) {
        previousIntensities.set(key, event.intensity);
      }
    }
  }

  return {
    update(now) {
      pacing.recordTick(eventBuffer.length);
      processBuffer(now);
    },
  };
}
