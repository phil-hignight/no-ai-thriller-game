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

## What's Next

### Immediate Priorities
1. **Playtesting / tuning** — Try the game on phone and desktop. Is the visual text frequency right? Are descriptions interesting? Does the spatial positioning feel correct? Tune light intensity, saliency thresholds, descriptor vocabulary based on experience.

2. **IMPLEMENTATION.md is stale** — Still says "Visual Channel: Not implemented" and doesn't mention the light system, optical material properties, or the code cleanup/refactoring done this session (text-stream decomposition, config extraction, shared sensory utils).

### Natural Next Steps (in rough priority order)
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
