/**
 * v0.1 materials. Same schema as all future materials.
 * Mechanical, smell, acoustic, and sound properties populated as needed.
 */
export function registerV01Materials(db) {
  // --- Structural materials (walls, floors) ---

  db.register({
    id: 'concrete',
    name: 'Concrete',
    mechanical: { density: 2400, hardness: 7, friction: 0.7 },
    acoustic: { transmissionLoss: 0.8 },
    optical: { color: 'grey', reflectivity: 0.3 },
  });

  db.register({
    id: 'metal',
    name: 'Metal',
    mechanical: { density: 7800, hardness: 6, friction: 0.4 },
    acoustic: { transmissionLoss: 0.9 },
    optical: { color: 'silver', reflectivity: 0.8 },
  });

  db.register({
    id: 'wood',
    name: 'Wood',
    mechanical: { density: 600, hardness: 3, friction: 0.6 },
    acoustic: { transmissionLoss: 0.3 },
    optical: { color: 'brown', reflectivity: 0.2 },
  });

  // --- Smell sources ---

  db.register({
    id: 'pine_wood',
    name: 'Pine Wood',
    mechanical: { density: 500, hardness: 2.5 },
    smell: { quality: 'resinous', intensity: 0.8 },
    optical: { color: 'pale_wood', reflectivity: 0.25 },
  });

  db.register({
    id: 'gasoline',
    name: 'Gasoline',
    mechanical: { density: 750 },
    smell: { quality: 'chemical', intensity: 1.0 },
    optical: { color: 'red', reflectivity: 0.6 },
  });

  db.register({
    id: 'floral_organic',
    name: 'Floral Organic',
    mechanical: { density: 200 },
    smell: { quality: 'sweet', intensity: 0.6 },
    optical: { color: 'green', reflectivity: 0.15 },
  });

  db.register({
    id: 'decaying_organic',
    name: 'Decaying Organic',
    mechanical: { density: 600 },
    smell: { quality: 'putrid', intensity: 0.9 },
    optical: { color: 'dark', reflectivity: 0.1 },
  });

  // --- Sound sources ---

  db.register({
    id: 'water_drip',
    name: 'Dripping Water',
    mechanical: { density: 1000 },
    sound: { quality: 'dripping', intensity: 0.7 },
    optical: { color: 'silver', reflectivity: 0.7 },
  });

  db.register({
    id: 'machinery',
    name: 'Machinery',
    mechanical: { density: 7800 },
    sound: { quality: 'mechanical_hum', intensity: 0.9 },
    optical: { color: 'dark_metal', reflectivity: 0.5 },
  });

  // --- Light source ---

  db.register({
    id: 'dim_bulb',
    name: 'Dim Bulb',
    mechanical: { density: 200 },
    optical: { color: 'warm', reflectivity: 0.4 },
    light: { intensity: 0.8, radius: 5.0, flicker: 0.15 },
  });

  db.register({
    id: 'fluorescent_light',
    name: 'Fluorescent Light',
    mechanical: { density: 500 },
    optical: { color: 'white', reflectivity: 0.9 },
    light: { intensity: 1.0, radius: 8.0, flicker: 0.15 },
  });
}
