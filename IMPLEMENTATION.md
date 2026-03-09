# Sensory Thriller — Implementation Status (v0.2)

What's actually built, what's simplified, and where we're headed. Mirrors the structure of DESIGN.md (the full vision).

---

## Foundational Principles — How They're Honored

### Everything Is Materials in Structures
**Implemented.** The material database exists with a real schema (`material-database.js`). Materials have mechanical, thermal, acoustic, optical, smell, and sound property categories. No behavior is hardcoded to entity "types" — the sensory pipeline queries material properties to determine what events to generate. A wall blocks smell because a raycast hits a physics body whose entity has a material with properties, not because it's tagged "wall."

**Limitation:** Materials currently have flat property bags rather than the full compositional hierarchy described in the design. No state changes (fracture, deformation). No substance flow networks. Properties are populated only for the categories we actively query (smell, sound, acoustic.transmissionLoss).

### Compositional Hierarchy
**Partially implemented.** Entities exist in an ECS (`world.js`) with integer IDs and component bags. But objects are single-component — no component trees, no parent-child spatial relationships, no construction grammars. A wall is one entity with one material, not studs + panels + fasteners.

**This is fine for now.** The ECS structure supports composition; we just haven't needed depth yet. When force resolution or detailed interaction requires it, components nest into the same system.

### Tiered Lazy Generation
**Not implemented.** Everything is fully specified at load time. The scenario loader places every wall segment and source entity explicitly. No generation-on-demand, no resolution tiers.

**Planned:** This becomes necessary when environments grow beyond hand-placement. The PRNG infrastructure is already in place for deterministic generation.

### Literal Simulation, No Intelligence
**Implemented.** The player character is a physics body. Commands apply velocity/rotation directly. Walk into a wall = collision. No pathfinding, no safety nets, no AI assistance. The command executor (`command-executor.js`) translates commands to physics forces, nothing more.

### Emergent Everything
**Partially implemented.** Smell events emerge from material properties + distance + wall occlusion. Sound events emerge from material properties + distance + wall attenuation. Touch events emerge from raycasting + material lookup. No behavior is scripted per-source.

**Not yet emergent:** No physiological simulation, so no emergent fear/exhaustion/stress. No material state changes, so no emergent breaking/deformation. Pacing is time-based, not driven by simulated arousal.

---

## Core Architecture

### Deterministic State Machine
**Implemented.** Seeded PRNG (`prng.js`), session recorder (`session-recorder.js`) capturing seed + timestamped inputs. Fixed-timestep game loop at 60Hz (`game-loop.js`). Defined tick order in `main.js`:
1. Command execution (velocity/rotation)
2. Physics step
3. ECS sync from physics
4. Boundary check
5. Sensory pipeline
6. Narrative engine
7. Text stream facing update
8. Movement indicator update
9. Clock advance

**Limitation:** Replay playback system not built yet — we record but can't replay.

### Tick System
**Implemented.** 60Hz fixed timestep. Simulation runs at 1/3 real time (TIME_SCALE = 0.333). Clock tracks sim time and tick count. Pause freezes everything.

---

## Material System

**Implemented.** `material-database.js` provides a property store with defaults per category. `materials-v01.js` registers:

| Material | Smell | Sound | Acoustic | Purpose |
|----------|-------|-------|----------|---------|
| concrete | — | — | transmissionLoss: 0.8 | Walls, floor |
| metal | — | — | transmissionLoss: 0.9 | Walls |
| wood (structural) | — | — | transmissionLoss: 0.3 | Walls |
| pine_wood | resinous, 0.8 | — | — | Smell source |
| gasoline | chemical, 1.0 | — | — | Smell source |
| floral_organic | sweet, 0.6 | — | — | Smell source |
| decaying_organic | putrid, 0.9 | — | — | Smell source |
| water_drip | — | dripping, 0.7 | — | Sound source |
| machinery | — | mechanical_hum, 0.5 | — | Sound source |

**Not implemented:** State changes, material interactions, force resolution against properties, thermal properties, optical properties (transparency, reflectivity, color). These are schema-ready (defaults exist) but unpopulated and unqueried.

---

## Compositional Object System

**Minimal.** Entities are integer IDs in the ECS with flat component bags (position, velocity, material, physics body reference). No component trees, no construction grammars, no spatial relationships between sub-components, no affordance computation.

**Sufficient for current needs.** Wall segments, source entities, and the player all work as single-component entities. Deeper composition waits for object interaction (pick up, break, combine).

---

## Physics Engine

**Implemented** using cannon-es.

- Player: sphere body, mass 70, zero linear damping
- Walls: static Box bodies via `createWallBody(position, halfExtents)`
- Ground: static infinite plane
- Zero-friction ContactMaterial between player and walls/ground
- Gravity: -9.82 Y

**Added for v0.2:**
- `hasLineOfSight(from, to, excludeBodies)` — raycast for smell occlusion
- `raycastWall(from, to, excludeBodies)` — raycast returning hit body for sound attenuation (material lookup)
- Wall material with zero-friction player contact

**Not implemented:** Force resolution against hierarchy, environmental state (weather, temperature, wind), articulated bodies, detailed collision response beyond contact.

### World Geometry (v0.2: Dark Building)

The scenario (`scenario-loader.js`) defines a multi-room building:

```
Room A (Entry)     |  Corridor  |  Room B (Tool Room)
concrete walls     |   6-8 x   |  metal walls
0-6 x, 0-6 z      |   0-14 z  |  8-12 x, 0-6 z
Player starts (3,3)|            |  gasoline, machinery
                   |            |
------- doorway ---|            |--- doorway --------
                   |            |
Room C (Boiler)    |            |  Room D (Storage)
concrete walls     |            |  wood walls
0-6 x, 6-14 z     |            |  8-12 x, 6-14 z
water_drip, decay  |            |  pine_wood
```

5 doorways as 1m gaps in wall segments. Walls are 2.5m tall, 0.2m thick. Each wall segment is an entity with a material and a physics body.

---

## Physiological Simulation

**Not implemented.** No musculoskeletal, cardiovascular, respiratory, endocrine, or nervous system simulation. Walk speed is a config constant. No fatigue, no injury, no hormonal state.

**Impact:** Pacing can't be driven by arousal. Sensory filtering can't be modulated by physiological state. Movement capability can't degrade. These are future systems that plug into the existing event bus and sensory pipeline.

---

## Entities & AI

**Not implemented.** No NPCs. No behavior systems, no NPC sensory models, no NPC physical simulation. The world is static except for the player.

---

## Sensory Pipeline

**Implemented** as a generic, channel-agnostic system (`sensory-pipeline.js`).

Architecture: pluggable propagation models register with the pipeline. Each model has a `channel` identifier and an `update(playerState)` method that returns sensory events. The pipeline collects all events and emits them on the event bus.

### Olfactory Channel (Smell)
**Model:** `smell-propagation.js`

- Concentration: `intensity / (1 + distance²)`
- No direction (humans can't localize smell — removed in v0.2)
- Wall occlusion: binary via `hasLineOfSight` raycast — smell fully blocked by walls
- Queries `material.smell.quality` and `material.smell.intensity` from material database
- Threshold: configurable minimum concentration

**Limitation:** No air flow/wind carrying smells. No dissipation over time. Binary wall blocking (no partial transmission). No active sniff enhancement (the Smell command just lowers threshold slightly).

### Auditory Channel (Sound)
**Model:** `sound-propagation.js` (new in v0.2)

- Falloff: `intensity / (1 + distance * 0.5)` (linear, not inverse-square)
- Directional: events carry world-space direction vectors
- Direction noise: 15° base, 5° when listening (gaussian noise via PRNG)
- Wall attenuation: `raycastWall` finds hit body → material's `acoustic.transmissionLoss` reduces intensity
- Queries `material.sound.quality` and `material.sound.intensity`
- Two thresholds: base (0.03) and listen-enhanced (0.01)

**Limitation:** No reflection/reverberation. No self-noise masking (footsteps, breathing). Single-ray wall check (no multi-path propagation). Sound sources are static — no dynamic sound events from physics interactions.

### Tactile Channel (Touch)
**System:** `touch-probe.js` (new in v0.2)

- Event-driven, not a pipeline model (responds to `touch-action` events)
- Raycasts forward 1.5m from player in facing direction
- Looks up material of hit surface
- Emits narrative text based on material ID

**Limitation:** Overly simplistic. Only probes forward. Hardcoded descriptions per material ID rather than deriving description from material properties. No passive touch (bumping into things, feeling underfoot). No thermal sensing. Placeholder for a richer tactile system.

### Visual Channel (Sight)
**Not implemented.** This is the next major phase. See [Visual Attention Plan](#visual-attention-plan) below.

### Generic Gradient/Delta Tracking
**Implemented** in the narrative engine (v0.2). Tracks previous intensity per `channel:sourceEntity` key. Computes importance as:
```
importance = intensity + (|delta| * DELTA_BOOST_FACTOR) + (0.1 if first detection)
```
This is channel-agnostic — works for smell, sound, and any future sensory channel. Intensity changes (even decreasing) boost importance, making gradient navigation feel responsive.

---

## Awareness & Memory

**Not implemented.** No active perception tracking, no experiential history, no spatial mental model. The player relies entirely on the text stream. Command options are static verb lists, not populated from perception history.

---

## Command System

**Implemented** as a structured command builder (`command-builder-ui.js`, `command-queue.js`, `command-executor.js`).

### Available Commands (v0.2)

| Verb | Options | Duration | Notes |
|------|---------|----------|-------|
| Walk | Forward | Continuous | Standing order, continues until stopped |
| Turn | Left, Right | 0.5s | Rotates 90° |
| Stop | — | Instant | Clears current command |
| Smell | — | Instant | Lowers olfactory threshold |
| Listen | — | Instant | Lowers auditory threshold, tightens direction |
| Touch | — | Instant | Raycasts forward, reports material |

**Implemented features:**
- Command queue with sequential execution
- Standing orders (Walk continues until interrupted)
- Pause → enter commands → submit → resume flow
- Queue modal (view/manage queued commands via movement indicator click)

**Not implemented:** Compound commands, contextual option lists populated from perception, typing to filter options, target selection from experiential history, object interaction verbs (pick up, throw, use, break).

---

## Narrative Output

### Text Generation Engine
**Implemented** (`narrative-engine.js`). Converts filtered sensory events to text fragments via the descriptor library. Selects descriptors based on channel, quality, and intensity bucket (low/medium/high). Manages pacing intervals and repetition cooldowns.

### Descriptor Library
**Implemented** (`descriptor-library.js`). Contains:
- Olfactory descriptors: 4 qualities × 3 intensity levels, multiple variants each
- Auditory descriptors: dripping, mechanical_hum, creak × 3 intensity levels
- Ambient/idle text: "Darkness. Enclosed.", "Silence.", "Your breathing.", etc.
- Transition descriptors (`transition-descriptors.js`): channel-agnostic phrases for intensity changes

**Not implemented:** Physiological narration (heartbeat, breathing, pain). Directional modifiers removed from smell (correctly — humans can't localize smell). Visual descriptors (needed for sight phase).

### Pacing & Time Dilation
**Partially implemented** (`pacing.js`). Adjusts narration interval based on event density. Base interval 2500ms, dense interval 1500ms. Not driven by physiological arousal (no physiology yet).

### Repetition Management
**Implemented** (`repetition-tracker.js`). Cooldown-based suppression prevents repeating the same descriptor for the same source within a configurable window (default from `CONFIG.REPETITION_COOLDOWN_MS`).

---

## Time System

**Implemented.**
- Simulation clock at 60Hz fixed timestep
- TIME_SCALE 0.333 (sim runs at 1/3 real time)
- Instant pause/resume (clock, text stream, physics all freeze)
- Pause-aware fragment timers in text stream (streamTime-based expiry, not setTimeout)

**Not implemented:** Variable narrative clock ratio (partial — pacing adjusts interval but doesn't warp sim time). Timeline viewer / scrollable history.

---

## Scenario Definition

**Minimal.** `scenario-loader.js` hand-codes the building layout. Wall positions, material assignments, and source entity placements are explicit. No world configuration files, no construction grammars, no parameterized generation.

**The scenario is deterministic** — same seed produces identical PRNG sequences for any randomized elements.

---

## Player Interface

### Text Stream Display
**Implemented** (`text-stream.js`). Major features:
- **Spatial positioning:** Direction angle maps to screen position via sin/cos. The screen IS the compass — sources ahead appear at top, sources right appear at right edge. Non-directional text centers with random spread.
- **Directional slide-in:** Fragments animate from source direction using Web Animations API.
- **Tails/smudges:** Gradient tail anchored at text edge nearest the source, rotates live as player turns.
- **Fragment drift:** 8% blend toward current ideal position (left/top with CSS transition) as player turns — text follows its source around the screen.
- **Cluster glow:** 3+ fragments within 2s → expanded glow drifts to centroid.
- **Pause-aware expiry:** Fragments expire based on streamTime, not real time. Pausing freezes all timers.
- **Dimmed residue cleanup:** New fragments fade out any previously dimmed fragments to prevent accumulation.
- **Jitter:** 60px random offset prevents fragment stacking.

### Pause Overlay
**Implemented** (`pause-overlay.js`). Shows player state summary. Buttons for "Enter Commands" and "Resume."

### Command Builder UI
**Implemented** (`command-builder-ui.js`). Verb buttons → option selection → queue display → submit. Static verb list (not contextual).

### Movement Indicator
**Implemented** (`movement-indicator.js`). SVG compass ring + shoe animation. Compass rotates with facing direction. Shoes alternate opacity when walking. Clicking the action label opens the queue modal.

### Queue Modal
**Implemented** (`queue-modal.js`). Shows queued commands, current command, and standing order. Close to resume.

**Not implemented:** Active perception panel, character state view, timeline viewer/scrubber, tutorial space.

---

## Session Recording

**Implemented** (`session-recorder.js`). Records seed + timestamped player inputs. Replay playback not yet built.

---

## Audio

**Not implemented.** No ambient sound, no physiological audio.

---

## Testing

**Implemented** (`test/browser-test.mjs`). Puppeteer test that:
- Starts Vite dev server
- Loads game, checks DOM elements exist (movement indicator, compass, shoes)
- Executes Walk, Turn, Listen, Touch, Smell commands via UI interaction
- Verifies compass rotation, shoe animation, verb buttons, narration content
- Checks player position within building bounds

---

## Visual Attention Plan

The next major phase: adding sight as a sensory channel. Unlike smell (scalar concentration) or sound (direction + intensity), sight requires deciding **what to describe** from a potentially overwhelming visual field. This is the visual saliency/attention system.

### Implementing First

These factors will be built into the initial visual propagation model:

**1. Proximity**
Closer things are more salient. Simple distance weighting — similar to how smell/sound already work, but with sharper falloff since vision is precise.

**2. Field-of-view cone**
Vision is directional. A ~120° cone from the player's facing direction. Things outside the cone aren't seen. Things at the edge are lower-confidence (peripheral vision: shape and motion but not detail).

**3. Line-of-sight occlusion**
Raycasting from player to entity. Walls block vision completely. Already have `hasLineOfSight` infrastructure from smell. Will need to handle partial occlusion (entity half behind a wall).

**4. Movement detection**
Moving things are more salient than static things. Velocity magnitude contributes to saliency score. Even in peripheral vision, movement registers.

**5. Spatial density / visual complexity contrast**
A lone object in an empty space is more salient than the same object on a cluttered shelf. Computed as:
```
nearbyCount = entities within radius R of target
contrastSaliency = 1 / (1 + nearbyCount)
```
This captures the "gas can on empty floor vs. gas can on packed shelf" distinction.

**6. Material contrast**
An entity whose material visually differs from its surroundings is more salient. Metal on concrete floor stands out more than concrete block on concrete floor. Compare entity material's optical properties (color, reflectivity) to the dominant material of nearby surfaces.

**7. Light level**
Vision requires light. Ambient light level affects what can be seen. Light sources illuminate nearby entities. In darkness, visual channel produces nothing (our current state). As light is introduced, the visual channel activates.

### Deferring

These factors are real and important but require systems we haven't built yet:

**Categorical novelty / pattern-break**
"Something that doesn't belong here." Requires understanding what *should* be in a location — needs awareness/memory systems and potentially semantic categorization. Deferred until experiential history exists.

**Character intention / goal-directed filtering**
Looking *for* something biases attention toward matching objects. Requires a goal/intention system. Deferred until the command system supports search-type commands.

**Emotional state modulation**
Fear narrows attention to threat-relevant stimuli. Requires the endocrine/physiological simulation. Deferred until body systems exist.

**Familiarity suppression**
Things you've seen many times become less salient. Requires the experiential history and memory systems. Deferred until awareness/memory is built.

**Scale / size saliency**
Unusually large or small things draw attention. Requires a sense of "normal" scale for context. Partially implementable (absolute size weighting) but full contextual scale comparison is deferred.

### Visual Output Strategy

Visual events will enter the same spatial text system. A seen entity produces a narrative fragment positioned on screen corresponding to its direction from the player — the same system directional sounds already use, but with higher positional precision (vision gives exact angles, not noisy ones).

The descriptor library will need visual descriptors keyed to material optical properties: color, reflectivity, texture, shape. "Dull grey concrete." "Glinting metal surface." "Dark wooden panel."

Visual fragments may need different pacing than other senses — sight delivers more information faster. The pacing system will need to handle higher event density without overwhelming the text stream. Likely approach: cap visual narration rate and prioritize by saliency score.

---

## What's Architecturally Real

Everything built so far is the real system at minimal depth:

- 3D physics engine at 60Hz with raycasting infrastructure
- Deterministic state machine with seeded PRNG and session recording
- Material property database with extensible schema
- Entity-component system (flat but extensible to hierarchical)
- Generic sensory pipeline with pluggable per-channel models
- Channel-agnostic gradient/delta tracking for importance scoring
- Adaptive pacing (time-based, upgradable to physiology-driven)
- Repetition management with cooldowns
- Structured command builder (static verbs, upgradable to contextual)
- Spatial text display with directional positioning, animation, and drift
- Pause-aware timing throughout
- Event bus for cross-system communication

Nothing needs to be scrapped. Visual propagation plugs into the sensory pipeline. Physiological systems plug into the event bus. Deeper composition extends the ECS. Construction grammars generate entities into the existing world. Each new system makes the existing systems richer without replacing them.
