/**
 * Material property database.
 * Every material uses the same schema. Unpopulated properties return defaults.
 * The schema grows as systems are added — the structure never changes.
 */

const DEFAULTS = {
  mechanical: {
    density: 1000,        // kg/m³
    tensileStrength: null, // Pa
    compressiveStrength: null,
    elasticity: null,
    hardness: null,
    friction: 0.5,
  },
  thermal: {
    conductivity: null,   // W/(m·K)
    specificHeat: null,
    ignitionPoint: null,
  },
  acoustic: {
    transmissionLoss: null,
    resonance: null,
  },
  sound: {
    quality: null,        // string descriptor key
    intensity: 0,         // emission strength [0, 1]
  },
  optical: {
    transparency: 0,
    reflectivity: 0.5,
    color: null,
  },
  smell: {
    quality: null,        // string descriptor key
    intensity: 0,         // emission strength [0, 1]
  },
  light: {
    intensity: 0,         // emission strength [0, 1]
    radius: 0,            // illumination radius in meters
    flicker: 0,           // flicker magnitude [0, 1]
  },
};

function mergeDefaults(partial) {
  const result = {};
  for (const category of Object.keys(DEFAULTS)) {
    result[category] = { ...DEFAULTS[category], ...(partial[category] || {}) };
  }
  result.id = partial.id;
  result.name = partial.name || partial.id;
  return result;
}

export function createMaterialDatabase() {
  const materials = new Map();

  return {
    register(partialDef) {
      const material = mergeDefaults(partialDef);
      materials.set(material.id, material);
    },

    get(id) {
      return materials.get(id) || null;
    },

    getProperty(id, category, property) {
      const mat = materials.get(id);
      if (!mat) return DEFAULTS[category]?.[property] ?? null;
      return mat[category]?.[property] ?? DEFAULTS[category]?.[property] ?? null;
    },
  };
}
