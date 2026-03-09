# Bookmark — Where We Are and What's Next

Last updated: 2026-03-09

---

## What We've Built

A text-based sensory thriller game where the player navigates a dark building using non-visual senses (smell, sound, touch) plus limited vision. No AI — all behavior emerges from material properties and physics simulation.

### Architecture (all real, not placeholder)
- **ECS** with integer entity IDs, factory functions, event bus
- **cannon-es 3D physics** at 60Hz fixed timestep, sim runs at 1/3 real time
- **Seeded PRNG** for deterministic simulation, session recording for replay
- **Generic sensory pipeline** — pluggable propagation models per channel
- **Narrative engine** — sensory events → text via descriptor library, pacing, repetition management, channel diversity

### Four Sensory Channels
1. **Smell** — concentration falloff, wall occlusion, sniff threshold reduction
2. **Sound** — directional with noise, wall attenuation via material acoustic properties
3. **Touch** — raycast probe, material-based descriptions
4. **Vision** — saliency-based attention model (proximity, FOV, light level, line-of-sight, spatial density, material contrast)

### Scenario: Dark Building
Four rooms (Entry, Tool Room, Boiler, Storage) connected by a corridor with doorways. Different wall materials (concrete, metal, wood). Five sensory sources (gasoline, decay, pine wood, dripping pipe, machinery). Two lights (dim bulb in Entry, fluorescent in corridor).

### UI
- Spatial text stream — fragments positioned on screen by source direction, with tails, drift, glow effects
- Tap to pause → enter commands → submit to resume
- Movement indicator (SVG compass + shoe animation)
- Command queue modal

### Commands
Walk, Turn, Stop, Smell, Listen, Touch, Look

---

## What We Just Did (This Session)

### Fixed Visual System Bugs
The visual propagation model was generating almost no events due to two bugs:

1. **Illumination self-blocking** — `illuminationAt()` raycasted from an entity's position to light sources but didn't exclude the entity's own physics body from the raycast. Every wall's box body blocked its own illumination, so all entities only received ambient light (0.05). Fixed by passing exclude bodies through to the illumination check.

2. **Peripheral zone too large** — `VISION_PERIPHERAL_ANGLE: 45` with a 120° FOV meant central vision was only ±15°. Almost everything got a 0.5x penalty, dropping saliency below threshold. Changed to 15° so central vision is ±45° and only the outer ±15° band is peripheral.

After fixes: 7 visual events per tick, visual narration appears on screen ("A shape, barely visible.", "Pale wood, just visible.", "A faint glint.").

### Also tuned:
- Dim bulb intensity: 0.5 → 0.8 (brighter in Entry room)
- Wall baseSaliency: 0.15 → 0.25 (walls provide meaningful spatial info)

### Deployment
- Committed full project to GitHub
- Made repo public
- Added GitHub Actions workflow for GitHub Pages deployment
- Live at: https://phil-hignight.github.io/no-ai-thriller-game/

---

## What's Next — Composition Layer (Priority #1)

### The Problem
Stimuli feel repetitive and scattered — random observations arriving independently with no cohesion. It reads like a sensor readout, not an experience. We want it to feel like poetry: concise, evocative, strategically impactful. Maximum impact in minimum words.

### The Vision: Directed Beats

Instead of independent fragments appearing randomly, the system composes **beats** — short, curated moments grouped by direction.

**Current (scattered):**
```
"A faint drip."          (appears at some position)
"Something metallic."    (appears elsewhere)
"Chemical tinge."        (appears elsewhere)
```

**Goal (composed, poetic):**
```
[ahead, large, appears first]
"Drip on metal. Chemical underneath."

[right, smaller, appears after]
"Hum. Steady."
```

Still concise. Still short. But the juxtaposition is intentional — things placed next to each other *because* they create a feeling together.

### Design Decisions

#### 1. Group by direction cluster
Events within ~30° of each other become one beat. Events in very different directions stay separate beats. Non-directional events (ambient smell, general feelings) become their own "ambient" beat.

#### 2. Rank the clusters
Each cluster gets a priority score based on its best event — novelty, intensity, change-since-last. The highest-priority cluster is the "lead" for this moment.

#### 3. Compose within each cluster
The 2-3 events in a cluster get compressed into a short composed fragment. Internal ordering rules:
- Most novel first, anchor second, subtle last
- **Spatial word ordering**: the word whose source is more clockwise (right in the world) appears on the right side of the sentence, and vice versa. Left-to-right reading order matches left-to-right in the world. Subtle but feels *correct*.

#### 4. Per-word directional tails (smudges)
The composed beat renders as one text block positioned at the cluster's centroid direction. But each sub-phrase within the block gets its own tail/smudge pointing at its specific source angle. Two sources 29° apart → two tails fanning out slightly from the same text block. If angles are very close (< 15°), merge into one tail at the average.

This creates a subtle "spread" effect — the text is softly pulled in two slightly different directions, like the words are leaning toward their sources. When the player turns, both tails rotate live (already works), preserving the angular difference.

#### 5. Present with hierarchy
- **Lead cluster**: appears first, larger text, lingers longer (~8s)
- **Secondary cluster(s)**: appear 200-400ms later, smaller, shorter lifespan (~5s)
- **Ambient**: smallest, appears last, fades quickest
- **Silence is meaningful**: if nothing changed, no new beat. Empty screen *is* the message.

#### 6. State-change driven output
Most information arrives in response to *changes* — moved, turned, used a sense. Between changes, mostly silence. Not a continuous 2.5s ticker.

### Ordering Within Beats — "Poetic" Rules
- Lead with the most *novel* thing (what changed since last beat)
- Follow with the most *persistent* thing (what anchors the scene)
- End with the most *distant/subtle* thing (what's lurking)
- If two events share a direction, compress: "Metal ahead. Dripping, same direction."
- If two events contrast, juxtapose: "Pine. Then rot beneath it."
- If nothing changed, say almost nothing: "Still." or just silence

### Architecture
The composition layer sits between the narrative engine's event selection and the text stream. No existing systems need to be replaced:

```
sensory events → narrative engine (filter/select) → COMPOSITION LAYER (new) → text stream
```

The composition layer:
1. Receives the batch of selected events from the narrative engine
2. Groups by direction cluster (~30° threshold)
3. Ranks clusters by priority
4. Composes each cluster into a short text beat with spatial word ordering
5. Emits beat objects to the text stream with: text, per-word tail angles, priority rank, sizing hints

### Future Enhancements (not for initial build)
These will make composition better over time but aren't needed to start:
- **Character mood filtering** — fear narrows attention, calm broadens it
- **Habituation** — things you've been near for a while fade from output
- **Novelty detection** — "something new appeared" vs "same stuff as before"
- **Cross-channel composition** — "The smell follows the sound" when smell and sound come from the same source

---

## Other Next Steps

### Housekeeping
- **IMPLEMENTATION.md is stale** — Still says "Visual Channel: Not implemented" and doesn't mention the light system, optical material properties, or the code cleanup/refactoring done this session (text-stream decomposition, config extraction, shared sensory utils).

### After Composition Layer
- **More lights / light variety** — Add dim bulbs to other rooms so vision works throughout. Flickering, colored lights for atmosphere.
- **Richer visual descriptors** — The current vocabulary is minimal. More varieties per quality, more material-specific descriptions.
- **Passive visual narration of the light itself** — Currently light entities are skipped by the visual model. Could narrate seeing the light source ("A dim glow overhead.").
- **Sound improvements** — Footstep sounds from walking, environmental audio cues that change with proximity.
- **Interactive objects** — Pick up, use, combine. Requires extending the command system and adding object interaction verbs.
- **Multiple scenarios** — New building layouts, outdoor spaces, different material palettes.
- **Physiological simulation** — Heart rate, breathing, fatigue. Drives pacing and sensory filtering.
- **NPC entities** — Other characters with their own sensory models and behaviors.

### Bigger Architecture Items (from DESIGN.md)
- Compositional hierarchy (objects made of sub-components)
- Tiered lazy generation (detail on demand)
- Awareness/memory system (experiential history)
- Material state changes (fracture, deformation)

---

## Key Files

| File | Purpose |
|------|---------|
| `src/main.js` | Bootstrap, tick order, system wiring |
| `src/sensory/visual-propagation.js` | Vision: saliency scoring, FOV, illumination |
| `src/sensory/smell-propagation.js` | Smell: concentration, wall occlusion |
| `src/sensory/sound-propagation.js` | Sound: falloff, direction noise, wall attenuation |
| `src/sensory/touch-probe.js` | Touch: raycast probe |
| `src/narrative/narrative-engine.js` | Sensory events → text, channel diversity |
| `src/narrative/descriptor-library.js` | Text fragments by channel/quality/intensity |
| `src/scenario/dark-building.js` | Building layout data |
| `src/scenario/scenario-loader.js` | Data → ECS entities + physics bodies |
| `src/ui/text-stream.js` | Spatial text display coordinator |
| `src/config.js` | Simulation constants |
| `src/ui/ui-config.js` | UI tuning constants |
| `src/narrative/narrative-config.js` | Narrative tuning constants |
| `test/browser-test.mjs` | Puppeteer integration test |
| `DESIGN.md` | Full vision document |
| `IMPLEMENTATION.md` | What's actually built (needs update) |
