/**
 * Channel-agnostic sensory pipeline.
 * Takes pluggable propagation models (one per channel) and runs them
 * each tick. Events from all channels flow through the same output.
 *
 * When new senses are added (hearing, vision, touch), they register
 * as additional propagation models. The pipeline doesn't change.
 */
export function createSensoryPipeline(eventBus) {
  const propagationModels = [];

  return {
    /**
     * Register a propagation model for a sensory channel.
     * Each model must have: { channel: string, update(playerState) -> [SensoryEvent] }
     */
    registerModel(model) {
      propagationModels.push(model);
    },

    /**
     * Run all propagation models and emit events.
     * Returns the total event count for pacing.
     */
    update(playerState) {
      let totalEvents = 0;

      for (const model of propagationModels) {
        const events = model.update(playerState);
        for (const event of events) {
          eventBus.emit('sensory-event', event);
        }
        totalEvents += events.length;
      }

      return totalEvents;
    },
  };
}
