# Sensory Thriller — Module Map (v3)

A high-level inventory of the systems that would need to exist in a fully realized version of this game. Not a build plan — a thinking tool for understanding the scope and how the pieces relate.

---

## Foundational Principles

These principles govern the entire design. Every system in the game derives from them.

### Everything Is Materials in Structures

The world and the body are built the same way. Everything is **materials** with measurable bulk properties (strength, elasticity, density, thermal conductivity, metabolic capacity, etc.) assembled into **structures** with spatial relationships and connections. **Forces** act on structures and are resolved against material properties. **Substances** (blood, hormones, air, water) flow through **networks** and have functional effects on the materials they contact. When any material exceeds a property threshold, it changes state — it fractures, tears, deforms, ruptures — and that state change propagates through the structure and generates sensory events.

A concrete wall, a human femur, a glass bottle, and a heart valve are all the same thing at this abstraction level: materials in structures under load. The only difference is which properties matter most and what networks they're connected to.

**The modeling floor:** We model at the level of identifiable materials with bulk mechanical and functional properties, assembled into structures where the connections between components matter. We do not go below the material. We don't model wood grain, individual muscle fibers, or the molecular structure of bone. Wood has properties. Muscle tissue has properties. That's the floor. The test: "Am I modeling a material's properties, or am I modeling the internal structure of a material?" If the former, you're at the right level. If the latter, you've gone too deep.

**Chemical substances** fit the same principle. Blood is a fluid with oxygen-carrying capacity, flowing through a network of vessels. Adrenaline is a substance produced at a rate by a gland, distributed by blood flow, with defined effects on target tissues at given concentrations, metabolized at a clearance rate. We don't model molecular receptor binding. We model that adrenaline at concentration X reaching muscle tissue produces effect Y. Bulk functional properties, not internal mechanisms.

### Compositional Hierarchy

Nothing in the world is a predefined "type" with hardcoded behaviors. Every entity is composed of components, each component is made of materials, and behavior emerges from the materials and their arrangement. A door isn't a "door" — it's a wooden frame containing glass panes, mounted on metal hinges, fitted with a metal handle. A wall isn't a "wall" — it's drywall panels fastened to wooden studs on a plate. A human arm isn't an "arm" — it's bones connected at joints, wrapped in muscle tissue anchored by tendons, laced with blood vessels and nerves, covered in skin.

Construction grammars define how structures are assembled from components. A "drywall partition" grammar knows: studs at 16 inches on center, bottom and top plates, drywall panels in standard dimensions with seams at stud locations, fasteners at standard intervals. A "human body" grammar knows: where bones are, where muscles attach, where vessels run, where organs sit. The scenario author places a wall or a character; the construction grammar populates the internal structure.

Construction grammars can vary. A well-built wall has studs at 16 on center; a shoddy one at 24. An old building uses plaster and lath instead of drywall — completely different material properties, completely different failure modes. A larger character has denser bone, more muscle mass. These aren't special cases — they're different parameters to the same grammar.

### Tiered Lazy Generation

The world starts coarse and generates detail on demand, one level of the compositional hierarchy at a time.

**The rule:** Queries propagate down the hierarchy only as far as they need to, and only in the branch they touch. Generation never cascades laterally or deeper than the query demands. Each level fully generates its immediate children when asked, but those children remain opaque until something specifically asks about their internals.

**How it works in practice:**

Looking at a building from across the street — the query is visual at a distance. Generate the building's immediate children: exterior wall surfaces, windows as visible rectangles, roof, doors. Material and color for each. Don't generate what's inside those walls.

Walking up and touching the front door — generate the door's composition: wood panel, glass inset, metal handle. The wall next to it stays at surface level.

Kicking the door — force query propagates to the door's structural components: frame, hinges, latch, lock. The adjacent wall still doesn't care.

Punching a wall — generate that wall's full construction grammar: studs, panels, fasteners. The wall on the other side of the room stays at surface level.

The body works identically. Running — gross muscle groups, cardiovascular output, respiratory rate. Top level of the body's functional hierarchy. Getting stabbed in the arm — generate the tissue composition of that specific arm region. The liver stays at its current resolution.

**Performance guarantee:** The maximum work per query is bounded by the number of immediate children at one level of one branch. Any single interaction touches only a thin slice of the hierarchy, regardless of total world complexity.

**Caching:** Once generated, detail persists permanently in the state machine. The seeded PRNG ensures that if a structure is ever regenerated, it produces identical results.

**Query types that may not require deeper generation:**
- Sound transmission through a wall — bulk material properties and thickness often suffice without generating internal structure.
- Visual appearance at a distance — surface material and shape, no internals needed.
- Temperature of a surface — material thermal properties at the surface level.

The principle is: don't generate deeper than the query demands. Many queries are fully answered by bulk properties at the current level.

### Literal Simulation, No Intelligence

The character has no AI, no instincts, no self-preservation, no interpretation. The player is the brain; the character is a body. Commands are executed exactly as given against the physics simulation. "Run forward" into a wall means a collision. "Jump" off a building means a fall. The character is a physics body that does precisely what it's told, and the world responds according to material properties.

When a command fails because the world state doesn't support it (reaching for an object that isn't there), the character stops. The failed expectation generates physiological stress — adrenaline spikes, heart rate increases — which causes the pacing system to dilate time, giving the player a natural moment to pause and reassess. This isn't a designed game mechanic; it's the body reacting to surprise.

### Emergent Everything

No behavior is scripted if it can emerge from lower-level systems. Fear is not an emotional state — it's elevated adrenaline, rising cortisol, increased heart rate, fast shallow breathing, degraded fine motor control, narrowed sensory focus. Exhaustion is not a stamina bar — it's specific muscles depleted of glycogen, elevated lactate, cardiovascular system unable to meet demand, tremors from depleted stabilizer muscles. A wall breaking is not an event — it's gypsum exceeding tensile strength at the point of impact. A character bleeding out is not a health bar draining — it's blood volume dropping, blood pressure falling, heart rate compensating, consciousness fading when perfusion is insufficient.

---

## Core Architecture

**Deterministic State Machine**
The entire simulation is a deterministic state machine. Given an initial state, a PRNG seed, and a sequence of player inputs with timestamps, the simulation produces identical results every time. This enables exact replay, tick-by-tick debugging, state serialization and restoration, and sharing of scenario seeds for comparing player outcomes.

**Tick System**
The simulation runs at a fixed high-frequency tick rate (30-60Hz). Every system updates each tick in a defined order. The tick granularity ensures that mid-stride pauses land on meaningful, distinct states.

---

## Material System

The foundation that everything else builds on.

**Material Property Database**
A library of materials, each defined by bulk physical and functional properties. These include mechanical properties (tensile strength, compressive strength, elasticity, hardness, density, friction coefficient), thermal properties (conductivity, specific heat, ignition point), acoustic properties (transmission loss, resonance characteristics), optical properties (transparency, reflectivity, color), and any material-specific functional properties (electrical conductivity for metals, metabolic capacity for biological tissues, oxygen-carrying capacity for blood).

**State Changes**
Materials change state when thresholds are exceeded. Glass shatters (becomes fragments with sharp edges). Wood splinters (becomes fibrous fragments). Metal bends or fractures depending on the force profile. Water freezes or evaporates. Biological tissue bruises, tears, or necrotizes. State changes produce new components with properties derived from the original material — glass fragments inherit glass properties, are sharp because glass fractures are sharp, and cut skin because sharp things under pressure exceed skin's tensile strength.

**Material Interactions**
When two materials contact, the interaction is governed by both materials' properties. A fist (skin over bone) hitting drywall (gypsum on paper backing) — the gypsum's tensile strength versus the impact force, the skin's abrasion resistance versus the gypsum's surface roughness, the bone's compressive strength versus the reaction force. Every contact is a two-sided material query.

---

## Compositional Object System

**Entity-Component Architecture**
Every thing in the world — a wall, a door, a chair, a person — is an entity composed of components in spatial relationships. Components are made of materials. Behavior emerges from the materials and arrangement.

**Construction Grammars**
Parameterized rules for generating the internal structure of common entity types. A grammar takes a type and parameters (dimensions, quality, age, variant) and produces a component tree with materials and spatial relationships. Grammars exist for architectural elements (walls, floors, doors, windows, roofs, stairs), furniture and objects (chairs, tables, containers, tools, vehicles), natural elements (trees, terrain, rock formations), and biological entities (human bodies, animals).

**Component Composition**
Components have spatial relationships within their parent entity. A glass pane is *positioned within* the door frame. A blade is *attached to* a handle. A liquid is *contained by* a vessel. A tendon *connects* muscle to bone. These relationships determine how forces propagate and how state changes in one component affect others. Breaking the container releases the liquid. Severing the tendon disconnects the muscle from the bone.

**Affordances**
What can be done with a component emerges from its physical properties. An object below a certain weight with a graspable dimension can be picked up. A rigid object can be used to strike. A sharp edge can cut. A flat surface can support weight if its structural properties allow it. Affordances are computed from the material and structural properties, not authored per object.

---

## Physics Engine

**Collision & Dynamics**
The ground truth of the simulation. 3D collision detection, gravity, momentum, friction, all resolved against material properties. Every interaction is a physics interaction. There are no special-case "game" behaviors.

**Force Resolution Against Hierarchy**
When a force acts on an entity, the physics engine queries the compositional hierarchy at the appropriate depth. A gentle push on a wall — resolved at the bulk level, the wall doesn't move. A punch — query goes one level deeper to determine if there's a stud behind the impact point, then resolves the force against the specific materials encountered. A bullet — penetration query along a ray, generating and resolving against each layer encountered.

**World Geometry**
The spatial layout of the environment — rooms, buildings, streets, terrain. Defined as entities in the compositional hierarchy. Terrain is a structure with its own construction grammar (soil layers, rock, vegetation). Buildings are structures containing rooms containing surfaces. All subject to the same material and generation rules.

**Environmental State**
Weather, temperature, ambient light level, time of day, air movement. These are continuous systems that affect the entire world. Rain adds water to surfaces (changing friction, conductivity, appearance). Wind carries sounds and smells via propagation. Temperature affects material properties (cold metal becomes more brittle, muscles perform differently in cold). Darkness eliminates visual sensing.

---

## Physiological Simulation

The character's body, modeled as a compositional entity using the same material and structural principles as everything else. Each system is a set of materials performing their function, connected to other systems through substance transport networks. There is no concept of "injury" or "health" — there is only tissue under load, substances in flow, and materials exceeding or operating within their thresholds.

**Musculoskeletal System**
Bones as structural materials with compressive and tensile strength, positioned by the anatomical construction grammar. Muscles as contractile tissue with force generation capacity, metabolic demand per unit of contraction, fatigue characteristics (glycogen depletion rate, lactate accumulation), and failure thresholds (tear when load exceeds tensile strength). Tendons and ligaments as connective tissue with elasticity ranges and failure points. Joints as constrained ranges of motion defined by the connecting structures. Movement is muscles contracting to produce force across joints, moving bones. The metabolic cost of any action is a direct function of which muscles contract, how hard, and for how long.

**Cardiovascular System**
Heart as a pump with rate and stroke volume, producing cardiac output. Blood vessels as a distribution network with resistance properties. Blood as a transport fluid carrying oxygen, glucose, hormones, and metabolic waste. Blood pressure as a function of cardiac output and vascular resistance. Blood volume as a finite quantity that decreases with bleeding and determines pressure. When muscles demand more oxygen (because they're contracting harder), the heart rate increases to supply it. If blood volume drops (because a vessel has been breached — which is just tissue failing under force like anything else), pressure drops, the heart compensates up to its limits, and eventually perfusion is insufficient to sustain consciousness. None of this is authored as "bleeding out" — it's the cardiovascular model running with reduced volume.

**Respiratory System**
Lungs as gas exchange surfaces with capacity and efficiency. Breathing rate driven by oxygen demand from the cardiovascular system. The airway as a physical passage that can be obstructed. Heavy breathing produces sound events that enter the sensory pipeline — both for the player character and for any NPCs whose sensory models can detect them. Holding breath is possible but limited by oxygen reserves and current metabolic demand.

**Endocrine System**
Glands as substance producers — adrenal glands producing adrenaline and cortisol, etc. Each hormone is a substance with a production rate (triggered by stimuli — perceived threat, pain signals, exertion level), a distribution mechanism (carried by blood flow, so distribution rate depends on cardiovascular state), defined functional effects on target tissues at given concentrations, and a metabolic clearance rate. Adrenaline reaching muscle tissue increases contraction rate and suppresses fatigue sensitivity. Adrenaline reaching the heart increases rate and output. Cortisol accumulating over sustained stress degrades fine motor performance. Endorphins suppress pain signal transmission. The endocrine system modifies how every other system performs, and its own output is driven by what's happening in every other system. "Emotional states" are emergent patterns in this chemistry — fear is a recognizable hormone profile, not a labeled state.

**Nervous System**
Sensory nerves carrying signals from tissue to the brain — this is the input side of the sensory pipeline. Motor nerves carrying commands from the command system to muscles. Pain as a signal generated by tissue under damaging load, transmitted through nerves, subject to modulation by endorphins and adrenaline concentration. Nerve damage (from tissue failure in the region of a nerve) degrades signal transmission — reduced sensation from a body region, reduced motor control of muscles served by that nerve. The nervous system is the bridge between the physics happening to the body and the sensory events the player perceives.

**Body As Physics Object**
The character's body exists in the physics simulation with realistic dimensions, mass, and articulation. Hands have grip strength determined by the musculoskeletal state of the hand and forearm — affected by fatigue, injury, wetness, temperature. Carrying something occupies a hand. Whether the character can climb while holding something depends on whether they have sufficient free hands, grip strength, and reach — computed from the musculoskeletal model, not from a rule table.

---

## Entities & AI

**NPC Physical Simulation**
NPCs are entities with the same anatomical construction grammar as the player character. Same body systems, same material properties, same physics. They can be injured, fatigued, affected by their own endocrine state. A pursuing NPC who has been sprinting for two minutes has depleted muscles and elevated heart rate just like the player character would.

**NPC Behavior System**
What drives NPCs to act. Patrol patterns, search behavior, pursuit logic, investigation of sounds, communication between NPCs, reaction to environmental changes. Behavior is parameterized — NPCs don't all act the same way.

**NPC Sensory Model**
NPCs perceive the world through the same sensory pipeline as the player character, subject to the same propagation and occlusion rules. Vision cones, hearing ranges, awareness based on what they can actually perceive. The player can exploit this — staying outside vision cones, masking sounds, creating distractions. NPCs never cheat.

**NPC Personality & Skill**
A trained operative searches methodically, communicates with teammates, manages their exertion. A panicked civilian is erratic. An animal tracks by scent. Personality parameterizes behavior selection and persistence. Skill affects how well they manage their own body — a trained person paces their exertion better, controls their breathing to reduce noise, makes better tactical decisions.

---

## Sensory Pipeline

**Sensory Event Generation**
Every physics event and every physiological state change generates sensory events tagged by channel: visual, auditory, tactile, olfactory, thermal, proprioceptive, pain. The properties of each event derive from the material system — a footstep on gravel generates an auditory event with qualities determined by gravel's material properties under foot-force impact. A metal railing touched generates tactile (hard, smooth) and thermal (cold, conductive) events. Internal physiological events generate proprioceptive and pain events — a pounding heart, burning lungs, a throb in a damaged ankle.

**Propagation & Occlusion**
Sensory events travel through the environment, interacting with structures along the way. Sound transmits through walls based on the wall's bulk acoustic properties (which may not require generating internal structure). Light requires line of sight through transparent or open components. Smell drifts with air movement from the environmental system. The character perceives only what physically reaches them.

**Sensory Filtering**
The character's physiological state determines what registers. The endocrine system directly modulates filtering — elevated adrenaline narrows focus to threat-relevant stimuli, suppresses non-urgent signals. Heavy self-noise from exertion (breathing, heartbeat, footfalls) masks quieter external sounds. Pain in a body region may dominate awareness. Facing direction constrains the visual field. Filtering is not a game mechanic — it's the nervous system operating under the current biochemical conditions.

**Sensory Resolution**
How precisely an event can be interpreted. A function of signal strength, distance, channel clarity, and the character's current nervous system state. A loud close sound: precise location, clear material signature. A faint distant sound: vague direction, uncertain quality. Peripheral vision: shape and motion but not detail. Resolution affects both the narrative description and the confidence level attached to items in the awareness system.

---

## Awareness & Memory

**Active Perception**
Everything the character can currently sense — ongoing sensory contact exists. As long as the character can see, hear, touch, or smell something, it's in active perception. The moment all sensory contact breaks, it moves to the internal experiential history. Items in active perception are prioritized in the command builder's option lists.

**Experiential History (Internal)**
A complete, ordered log of everything the character has perceived, done, and experienced. Timestamped and tagged with the character's location, physiological state, and a derived importance weighting. Nothing is discarded. The player never directly browses this data structure — it is used internally by the command builder to determine what options to surface. When the player is constructing a command and reaches a point where they need to specify a target, the system queries the experiential history, finds relevant items the character has encountered, ranks them by recency and contextual relevance, and presents them as selectable options. Things in active perception appear at the top. Things from earlier — a pipe the character touched three rooms ago — appear further down but are still available. Items from history are tagged as "last known" — the world may have changed since the character was last there.

The player's interface to their past experience is simply rewinding the text stream — scrolling back through the same stimulus output they already read. The structured history behind the scenes is what makes previously encountered things show up as command options without the player having to remember and specify them manually.

**Spatial Mental Model**
Accumulated from the character's perceptual history. Not an objective map — a subjective reconstruction based on what was sensed, from what position, through which senses. A room explored visually produces a more accurate mental model than one navigated in the dark by touch. The model is queryable: "where am I relative to where I started?" returns the character's best reconstruction, which may contain errors.

---

## Command System

**Structured Command Builder**
The player constructs commands by selecting from contextual option lists, not by typing freeform text. At each step, the system presents valid choices based on what has been selected so far. Select "throw" → system offers things the character is holding. Select "run" → system offers directions, or "toward" followed by reachable targets. Select "pick up" → system offers objects in active perception plus relevant items from the experiential history, ranked by recency and proximity. The player can optionally type to filter the current option set, but typing always searches within the available options — it doesn't introduce freeform input that needs parsing.

This eliminates the NLP problem entirely. The player always knows what's possible because they're choosing from what's available. The system never fails to understand a command because every command is composed of valid selections. The depth and creativity of player actions comes from the combinatorial space of valid option chains, not from language interpretation.

**Standing Orders**
Commands that persist until completed, interrupted, or contradicted. "Walk forward slowly" continues until the player interrupts or physics terminates it (collision, edge, obstacle). The simulation continuously executes the current standing order.

**Compound Commands**
Multi-step instructions executed sequentially. "Pick up the bottle → throw it → left → then → run → right." If a step fails (no bottle found), the character stops. The physiological stress response to the failed expectation triggers time dilation, giving the player a natural moment to reassess.

**Literal Execution**
No interpretation, no intelligence, no pathfinding, no safety net. Commands are resolved against the physics simulation exactly as given. The character does not navigate around obstacles, avoid hazards, or reconsider bad instructions. "Run → toward → [book from history]" in a room with no book means running, not finding the book, and continuing until physics stops you.

---

## Narrative Output

**Text Generation Engine**
Translates the stream of filtered sensory events into stream-of-consciousness text. Short fragments, sensory impressions, not narration. "Cold metal. Railing. Footsteps above — two people? Heavy. Moving fast." The engine selects from the descriptor library based on the sensory event's material-derived qualities and the character's physiological state.

**Descriptor Library**
Text fragments keyed to sensory event properties — material, force, distance, direction, clarity, body region, physiological context. Describes sensory qualities, not objects. Glass breaking nearby versus far away. The feel of rough concrete versus smooth metal under the hand. The difference in how a heartbeat feels at 80 bpm versus 160 bpm. Variants exist to avoid repetition. Intensity scales with event properties.

**Physiological Narration**
The character's internal state produces its own sensory stream. Heart pounding. Lungs burning. A throb in the ankle. Hands shaking from adrenaline or from depleted stabilizer muscles (different quality of shaking — the descriptor library distinguishes). Under extreme physiological stress, internal sensations can dominate the narrative output, emergent from the sensory filtering system being overwhelmed by internal signals.

**Pacing & Time Dilation**
The narrative clock runs at a variable ratio to the simulation clock, targeting a readable information density. High stimulus (many sensory events passing through filtering) slows the ratio. Low stimulus compresses time. Physiological arousal (adrenaline, pain, stress response from failed commands) produces more internal sensory events, which increases total stimulus, which dilates time. The system doesn't slow down because something dramatic is happening — it slows down because the character's body is perceiving more per second.

**Repetition Management**
Continuous sensory events (own footsteps, ambient hum, rain) are introduced and then suppressed unless they change. Changes resurface them. Silence after noise is itself an event. The engine tracks what has been recently narrated to avoid restating stable conditions.

---

## Time System

**Simulation Clock**
The master clock at fixed tick rate.

**Narrative Clock**
Variable ratio to simulation clock, driven by the pacing system.

**Pause State**
Player taps to pause; simulation freezes instantly at the current tick. Player can review active perception, browse experiential history, inspect character state, and formulate commands. No simulation time passes.

**Timeline Viewer**
Scrollable read-only history of all narrative text output. Could include a density indicator showing where time was compressed versus dilated, giving the player a sense of the experience's rhythm.

---

## Scenario Definition

**World Configuration**
The initial state of the world: entity placement (each referencing a construction grammar and parameters), environmental conditions, NPC placement with behavior and personality parameters, character starting position and physical state. A scenario is a complete serialized top-level world state at tick zero plus a PRNG seed. Internal structure generates lazily from the grammars as interactions demand.

**Emergent Scenario Goals**
Scenarios define a world and its threats. Goals emerge from the situation. If someone is hunting you, survival is implicit. If you're in a burning building, escape is implied. The player discovers what they need to do from the sensory stream. No briefing screen, no objectives list.

**Threat Configuration**
NPCs, environmental hazards, time-based environmental changes (fire spreading based on material flammability, water rising). All configured but not scripted — fire spreads because materials are flammable, not because a script says the fire advances. NPCs search because their behavior model directs them, not because a cutscene triggers.

---

## Dynamic Story Generation (Future)

**Story Pattern Library**
Formalized narrative structures — chase, infiltration, escape, confrontation, mystery — described as tension shapes and phase transitions. Not scripts, but patterns of what kinds of world configurations and NPC behaviors produce recognizable narrative arcs.

**Situation Analyzer**
Reads world state and player behavior to classify what's happening narratively. Is this a pursuit? A standoff? An exploration? Maps simulation state to narrative concepts — recognizing "story" in emergent gameplay.

**Story Composer**
Dynamically configures world elements — placing NPCs, triggering environmental changes, adjusting threat density — to produce narratively satisfying experiences. A scenario designer that operates at runtime.

**Narrative Coherence System**
Ensures dynamically generated situations are internally consistent. Motives, cause and effect, escalation logic. Likely where an LLM becomes essential.

---

## Player Interface

**Text Stream Display**
The primary display. Flowing text fragments at variable speed with instant pausing.

**Active Perception Panel**
Accessible during pause. Everything currently sensed, organized by sense and confidence.

**Character State View**
Accessible during pause. Physical condition expressed in perceptible terms — not numbers, but what the character feels. "Left ankle throbs with each heartbeat. Breathing ragged. Hands steady but cold."

**Command Builder**
The primary input interface. Presents contextual option lists that the player selects from sequentially to construct commands. Options are populated from active perception and the internal experiential history, ranked by relevance. Typing filters the current option set. Common action shortcuts available for speed. The player constructs commands by choosing, not by composing text.

**Timeline Viewer**
Read-only scrollable history of narrative output with time density visualization. This is the player's way of reviewing what they've experienced — rewinding and re-reading the stimulus stream. Not a structured data browser, just the same text they already read, scrollable.

**Tutorial Space**
An introductory scenario within the fiction. Low-stakes environment for learning movement, sensing, commanding, object interaction, and spatial awareness through experience.

---

## Audio (Optional/Future)

**Ambient Sound Layer**
Environmental audio matching world state. Atmospheric, not informational.

**Physiological Audio**
Heartbeat and breathing driven by the cardiovascular and respiratory simulation. Visceral reinforcement of the character's physical state.

---

## Analytics & Tuning

**Session Recording**
A session is fully recorded as: initial state + PRNG seed + timestamped player inputs. Minimal storage, enables exact replay.

**Replay System**
Reproduces any session tick by tick. Supports variable speed playback, pausing at any tick to inspect full world state, and branching ("what if the player had done X here instead?").

**Pacing Analysis**
Measures information density, pause frequency, command patterns, and tension curves across real sessions. Tunes the time dilation system and descriptor library.

**Player Behavior Patterns**
Aggregated data on player interactions. Where do players get confused? What commands does the parser fail on? What sensory cues get missed? Feeds back into improving the parser and descriptor coverage.

---
---

# Prototype v0.1 — Smell in the Dark

A buildable spec for the minimum viable version. Every system here is the real architecture at minimum depth — nothing needs to be scrapped or reworked as the game grows. Systems get deeper and wider, but the structure is correct from day one.

---

## Player Experience

You're in a dark, open space. You can't see anything. You can walk and turn and stop. You can smell.

There are three or four distinct smells somewhere in this space. As you walk, smells get stronger or weaker. You can actively sniff to get a more detailed read. Your goal is to find the sources. When you reach one, the game tells you — you've found it, here's what it is.

If you wander too far from the area where things are, the game tells you there's nothing out here and moves you back to a starting position. This is an explicit guardrail, not an in-fiction explanation — it exists to keep testing focused.

The text stream shows you what you're sensing as you move. Faint fragments. Smell getting stronger. Your own footsteps (the one auditory freebie — you can hear your footfalls change when you walk into a source object, which is just the physics engine registering a collision and producing a minimal audio event). When you stop, silence and whatever smell is in the air.

---

## The Space

**3D from day one.** A flat ground plane in a 3D engine. The player moves on the ground plane but the coordinate system, physics engine, and all data structures are 3D. When floors, walls, and verticality come later, nothing changes architecturally.

**Ground plane:** A large flat surface. Material: concrete. Exists as a proper entity in the compositional system with a material assignment. Could later be replaced with grass, tile, gravel — the sensory pipeline would produce different footstep audio events. For now, it's just concrete.

**Boundaries:** A soft boundary radius centered on the play area. When the player crosses it, the system outputs a message ("Nothing out here. You've wandered too far.") and resets the player's position to the starting point. This is a prototype convenience, not a game mechanic. It will be removed when real environments replace the open plane.

**Smell sources:** 3-4 objects placed at fixed positions on the ground plane. Each is a real entity in the compositional system with at least one component that has a material, and that material has an "emission" property defining its smell. Examples:

- A pile of cut wood — material: pine wood. Smell quality: resinous, sharp.
- An open container of gasoline — material: gasoline (liquid). Smell quality: chemical, acrid.
- A patch of flowers — material: organic/floral. Smell quality: sweet, green.
- A dead animal — material: organic/decay. Smell quality: putrid, heavy.

Each source has a physical position and a collision volume. Walking into one registers as a collision and counts as "found."

---

## Systems to Build

### 1. Material System (Minimal)

A material property table with entries for:

- **Concrete** — density, hardness. (Ground plane material. Will eventually have acoustic properties for footstep sound generation.)
- **Pine wood** — density, hardness. Smell emission: { quality: "resinous", intensity: 0.8 }
- **Gasoline** — density (liquid). Smell emission: { quality: "chemical", intensity: 1.0 }
- **Floral organic** — density (light). Smell emission: { quality: "sweet", intensity: 0.6 }
- **Decaying organic** — density. Smell emission: { quality: "putrid", intensity: 0.9 }

Each material is an entry in the real material database with the same schema that will eventually hold tensile strength, thermal conductivity, acoustic properties, etc. For now, most fields are empty or default. Only the properties the prototype queries are populated. The system doesn't know the difference between "we haven't filled this in yet" and "this material doesn't have this property" — it just returns defaults for unset properties.

### 2. Compositional Object System (Minimal)

Each smell source is a real entity with a component tree, even though the trees are trivial right now.

Example — the wood pile:
```
Entity: wood_pile
  Component: wood_pieces
    Material: pine_wood
    Shape: box (approximate bounding volume)
    Position: (x, y, z) in world space
```

Example — the gasoline container:
```
Entity: gas_can
  Component: container
    Material: metal (placeholder, not yet sensed)
    Shape: cylinder
  Component: gasoline
    Material: gasoline
    Contained_by: container
    Position: (x, y, z) in world space
```

The construction grammar system isn't needed yet — these objects are simple enough to define directly. But they live in the same entity-component data structure that constructed-grammar-generated objects will use later.

### 3. Physics Engine

**Use Cannon.js or Ammo.js.** The 3D physics engine handles:

- The player as a physics body (capsule or sphere) on the ground plane.
- Smell source objects as static physics bodies with collision volumes.
- Movement: applying velocity to the player body based on current command (walk forward, turn).
- Collision detection: player contacting a source object, player contacting the boundary.

The physics engine runs at the real tick rate (e.g., 60Hz). The game state updates every tick. This is the real simulation clock from day one.

**Translation layer:** A thin layer sits between the physics engine and the game systems. When Cannon.js reports a collision, this layer identifies which entities were involved, looks up their components and materials, and generates the appropriate events. For v0.1, collisions with smell sources produce a "found" event. Collisions with the boundary trigger the reset behavior. Later, this layer becomes the full force-resolution-against-hierarchy system. For now it's just entity identification and event routing.

### 4. Sensory Pipeline (Smell Only)

**Smell propagation model:**

Each smell source has a position and an emission defined by its material's smell properties (quality and intensity). At each tick (or at a lower update rate if performance requires — smell doesn't change fast), the system computes the smell concentration at the player's position from each source:

```
concentration = source_intensity / (1 + distance^2)
```

Or a similar inverse-square falloff. The exact formula is tunable. The result for each source is a { quality, concentration } pair.

**Sensory event generation:**

Each source whose concentration at the player's position exceeds a minimum threshold generates a sensory event:
```
{
  channel: "olfactory",
  quality: "resinous",        // from material
  intensity: 0.45,            // computed concentration
  direction: 220,             // angle from player's facing direction
  distance_estimate: "moderate", // bucketed from actual distance
  source_entity: wood_pile    // internal reference, not shown to player
}
```

Direction is approximate — smell doesn't give precise direction, just a vague sense. The resolution system adds uncertainty. Maybe ±30 degrees of noise on the direction, more at lower concentrations.

**Sensory filtering:**

For v0.1, filtering is minimal. If the player is walking, their own movement slightly reduces smell sensitivity (raise the minimum threshold a bit). If they're stopped and actively sniffing (the "smell" command), lower the threshold and tighten the directional estimate. This is the real filtering system with one simple rule: movement state affects olfactory threshold.

### 5. Narrative Engine (Minimal)

**Descriptor library for smell:**

A small set of text fragments keyed to smell quality and intensity bucket. Three intensity levels per quality is enough to start.

Resinous:
- Low: "Something faintly woody. Pine maybe."
- Medium: "Sawdust and sap. Stronger now."  
- High: "Sharp resin smell, close. Fresh cut wood."

Chemical:
- Low: "A chemical tinge. Hard to place."
- Medium: "Gasoline. Unmistakable. Getting stronger."
- High: "Fumes, thick and sharp. Right here almost."

Sweet:
- Low: "A whisper of something sweet on the air."
- Medium: "Flowers. Definitely flowers. Closer."
- High: "Lush, almost heavy sweetness. Very close."

Putrid:
- Low: "Something off. Faintly sour."
- Medium: "Rotting. Organic. Stronger toward..."
- High: "Overwhelming decay. Right on top of it."

Plus directional modifiers: "...from the left," "...somewhere ahead," "...hard to tell where." Applied based on the direction value and its confidence.

Plus transition descriptors for when intensity changes: "Fading now." "Getting stronger." "Gone."

Plus the collision/found descriptor: "Your foot hits something. [Source-specific discovery text.]"

Plus the idle/nothing descriptor: "Nothing on the air right now." "Just concrete underfoot."

**Repetition management:**

Track what was last output. Don't repeat the same descriptor for the same source within a short window. If intensity hasn't changed meaningfully, say nothing about that source. If everything is stable, compress time and output sparse ambient fragments.

**Pacing / time dilation:**

Even in this minimal version, implement the real adaptive pacing. Walking into an area where multiple smells overlap = more sensory events = text slows down (more descriptors per second of sim time). Walking in empty space = few events = time compresses, text is sparse. The system targets a readable output rate. This is the real pacing system, just with fewer events flowing through it.

### 6. Command Builder (Minimal)

**Verb set:** Walk, Turn, Stop, Smell.

**Walk:** Presents direction options — Forward, or a relative angle. The character walks in that direction at a fixed pace until stopped or until collision.

**Turn:** Presents direction options — Left, Right, or a specific angle. Rotates the character's facing direction.

**Stop:** No options needed. Terminates current movement.

**Smell:** No options needed. An active sense action. The character stops moving (if they were), and the sensory pipeline runs a smell query with enhanced sensitivity (lower threshold, tighter directional estimate). Results output as text. Could also be available while walking — "smell while walking" uses the reduced-sensitivity version.

This is the real structured command builder. The player selects a verb, then selects from contextual options for that verb. Typing filters options. When more verbs and targets exist, they slot into this same system.

### 7. Time System (Full Implementation)

**Simulation clock** at the physics tick rate.

**Narrative clock** at a variable ratio to simulation clock, driven by sensory event density. This should be fully implemented from the start since it's architectural and doesn't depend on content volume.

**Pause:** Tap to freeze. Review current smell readings, build commands, unpause. The full pause/resume system from day one.

### 8. State Machine (Full Implementation)

**Deterministic.** Seeded PRNG for any randomness (directional noise on smell, descriptor variant selection). Session recorded as initial state + seed + timestamped player inputs. Replayable.

This is also architectural and should be fully correct from day one.

### 9. Player Interface (Minimal)

**Text stream display:** The primary output. Scrolling text fragments. Variable speed based on pacing system.

**Command builder UI:** Verb buttons → contextual option selection. Minimal but real.

**Pause control:** Tap to pause/unpause.

**Timeline scrubber:** Scrollable read-only history of text output. Just scrollback, no density visualization yet.

**Boundary reset notification:** When the player hits the boundary, a clear system message (visually distinct from narrative text) explaining the reset.

---

## What's NOT in v0.1

- Vision, hearing, touch, thermal, pain, proprioception (senses added later)
- Walls, rooms, buildings, vertical space (geometry added later, on the same 3D foundation)
- Object interaction (pick up, throw, break — added with touch/vision and more verbs)
- Compositional object generation via construction grammars (objects are hand-defined for now)
- Physiological simulation (heart rate, breathing, fatigue, endocrine — added later as body system modules)
- NPCs (major system, cleanly separable)
- Injury / tissue failure (emerges when the body systems and force resolution are deeper)
- Dynamic story generation (future by design)
- Audio layer (future enhancement)
- Tutorial framing (the prototype IS the tutorial for now)

---

## What IS Architecturally Real in v0.1

- 3D physics engine at proper tick rate
- Deterministic state machine with seeded PRNG and session recording
- Material property database (small but real schema)
- Entity-component compositional object system (simple objects but real structure)
- Sensory pipeline: event generation → propagation → filtering → resolution → narrative
- Adaptive time dilation / pacing system
- Structured command builder (not freeform text parsing)
- Instant pause with full state freeze
- Scrollable timeline of narrative output
- Collision-to-event translation layer between physics engine and game systems

Every one of these is the real system, running with minimal content. When you add vision, it enters the same sensory pipeline. When you add rooms, they're entities in the same compositional system. When you add heart rate, it's a new module feeding into the same sensory filtering. Nothing gets scrapped. Everything gets deeper.

---

## Success Criteria for v0.1

The prototype is working when:

1. You can walk around the space and feel smells get stronger and weaker based on distance.
2. The text stream reads naturally — fragments, not data dumps.
3. The pacing feels right — text comes faster when you're in a rich smell area, sparser in empty space.
4. The command builder works — select verb, select options, command executes.
5. Pause works — tap, freeze, review, command, resume.
6. You can find all the sources by following smell gradients.
7. The boundary reset works cleanly.
8. A session can be replayed from the recording and produce identical output.