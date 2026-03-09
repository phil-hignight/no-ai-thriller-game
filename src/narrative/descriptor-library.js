/**
 * Text fragments keyed by sensory quality and intensity bucket.
 * The narrative engine looks up descriptors by the material-derived
 * quality of a sensory event and its intensity.
 *
 * Structure: channel -> quality -> intensityBucket -> [variants]
 */
const DESCRIPTORS = {
  olfactory: {
    resinous: {
      low: [
        'Something faintly woody.',
        'A trace of resin on the air.',
      ],
      medium: [
        'Sawdust and sap.',
        'Pine, sharper.',
        'Wood resin, unmistakable.',
      ],
      high: [
        'Sharp resin smell. Fresh cut wood.',
        'Overpowering pine.',
      ],
    },
    chemical: {
      low: [
        'A chemical tinge.',
        'Something acrid, faint.',
      ],
      medium: [
        'Gasoline. Unmistakable.',
        'Chemical fumes, sharper now.',
      ],
      high: [
        'Fumes, thick and sharp.',
        'Gasoline, choking close.',
      ],
    },
    sweet: {
      low: [
        'A whisper of something sweet.',
        'Faint sweetness.',
      ],
      medium: [
        'Flowers. Definitely flowers.',
        'Sweet and green.',
      ],
      high: [
        'Lush, almost heavy sweetness.',
        'Flowers everywhere.',
      ],
    },
    putrid: {
      low: [
        'Something off. Faintly sour.',
        'A hint of something wrong.',
      ],
      medium: [
        'Rotting. Organic.',
        'Decay.',
      ],
      high: [
        'Overwhelming decay.',
        'Putrid. Gagging close.',
      ],
    },
  },

  auditory: {
    dripping: {
      low: [
        'A faint drip.',
        'Water, maybe. Far off.',
      ],
      medium: [
        'Steady dripping.',
        'Water hitting stone.',
      ],
      high: [
        'Dripping, right here.',
        'Splashing close by.',
      ],
    },
    mechanical_hum: {
      low: [
        'A low hum.',
        'Something vibrating, far away.',
      ],
      medium: [
        'Machinery humming.',
        'Electrical hum.',
      ],
      high: [
        'Loud humming. Right next to it.',
        'Machinery, vibrating the air.',
      ],
    },
    creak: {
      low: [
        'Was that a creak?',
        'Something shifted.',
      ],
      medium: [
        'Creaking. Like weight on old boards.',
        'Wood groaning.',
      ],
      high: [
        'Loud creak.',
        'The floor protests.',
      ],
    },
  },

  tactile: {
    default: {
      low: ['Something brushes against you.'],
      medium: ['Your foot hits something.'],
      high: ['You walk right into something.'],
    },
  },

  visual: {
    dim_shape: {
      low: ['A shape, barely visible.', 'Something there. Just.', 'An outline, faint.'],
      medium: ['Something there. Hard to make out.', 'A form in the dimness.', 'A shape. Can\'t tell what.'],
      high: ['A dark form, close.', 'Right there. A solid mass.', 'Something large, just ahead.'],
    },
    dark_shape: {
      low: ['A dark mass, low.', 'Something dark.', 'A shadow on the ground.'],
      medium: ['Something dark on the ground.', 'A heap. Dark, shapeless.', 'Dark shape, low.'],
      high: ['A dark shape, right there.', 'Dark and close. Something wrong about it.', 'Right at your feet, something dark.'],
    },
    reflective: {
      low: ['A faint glint.', 'Something catches what little light there is.', 'A gleam, barely.'],
      medium: ['Something catches the light.', 'A reflection. Smooth surface.', 'Light bouncing off something.'],
      high: ['A bright reflection, close.', 'Glinting right here.', 'Shining surface, unmistakable.'],
    },
    metallic_shape: {
      low: ['A dull gleam.', 'Metal, maybe. Faint.', 'Something metallic.'],
      medium: ['Metal. Pipes, maybe.', 'A metal surface.', 'Metallic. Industrial.'],
      high: ['Metal surface, catching the light.', 'Metal right here. Cold-looking.', 'Bright metal, close.'],
    },
    colored_object: {
      low: ['A hint of color.', 'Something not grey.', 'Color. Faint but there.'],
      medium: ['Something colored. Red, maybe.', 'Stands out. Color in the grey.', 'Colored shape.'],
      high: ['A red shape, unmistakable.', 'Bright color, close.', 'Vivid against the grey.'],
    },
    organic_shape: {
      low: ['Something natural. Hard to see.', 'Not concrete. Something else.', 'Organic. Barely visible.'],
      medium: ['Plant-like. Leaves or stems.', 'Green, maybe. Something growing.', 'Natural. Doesn\'t belong here.'],
      high: ['Vegetation. Clearly visible.', 'Plants. Here, of all places.', 'Growing things, right there.'],
    },
    wooden_shape: {
      low: ['Pale wood, just visible.', 'Wood. Barely see it.', 'Something wooden.'],
      medium: ['Wood. Stacked or piled.', 'Timber. Rough edges.', 'Wooden. Old-looking.'],
      high: ['Timber, close. Rough-cut.', 'Wood pile, right here.', 'Stacked timber, unmistakable.'],
    },
    wall_surface: {
      low: ['A wall. Barely lit.'],
      medium: ['Wall surface. Flat, solid.'],
      high: ['The wall, rough and close.'],
    },
    wall_concrete: {
      low: ['Grey wall, dim.'],
      medium: ['Concrete wall.'],
      high: ['Concrete, stained and close.'],
    },
    wall_metal: {
      low: ['Metal wall, a faint sheen.'],
      medium: ['Metal panels.'],
      high: ['Corrugated metal, right here.'],
    },
    wall_wood: {
      low: ['Wooden boards, barely visible.'],
      medium: ['Wood-paneled wall.'],
      high: ['Rough wooden wall, close.'],
    },
    light_source: {
      low: ['A glow, somewhere.'],
      medium: ['A light. Flickering.'],
      high: ['Fluorescent light, buzzing.'],
    },
    doorway: {
      low: ['An opening in the wall.'],
      medium: ['A doorway. Dark beyond.'],
      high: ['Open doorway, right ahead.'],
    },
  },
};

/**
 * Idle/ambient descriptors when nothing is happening.
 */
const AMBIENT = [
  'Darkness. Enclosed.',
  'Silence.',
  'Dark. Still.',
  'Empty air.',
  'Your breathing.',
];

export function createDescriptorLibrary(prng) {
  return {
    getDescriptor(channel, quality, intensityBucket) {
      const channelDescs = DESCRIPTORS[channel];
      if (!channelDescs) return null;

      const qualityDescs = channelDescs[quality] || channelDescs['default'];
      if (!qualityDescs) return null;

      const variants = qualityDescs[intensityBucket];
      if (!variants || variants.length === 0) return null;

      return variants[prng.nextInt(0, variants.length - 1)];
    },

    getAmbient() {
      return AMBIENT[prng.nextInt(0, AMBIENT.length - 1)];
    },
  };
}

export function intensityBucket(intensity) {
  if (intensity >= 0.5) return 'high';
  if (intensity >= 0.15) return 'medium';
  return 'low';
}
