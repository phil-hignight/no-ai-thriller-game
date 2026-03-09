/**
 * v0.2 scenario data: a small dark building interior.
 *
 * Layout (top-down, X right, Z up):
 *
 *   z=14 ________________________________
 *       |              |    |            |
 *       |  BOILER (C)  |corr| STORAGE(D)|
 *       |  concrete    |idor|  wood      |
 *       |              |    |            |
 *   z=6 |____    ______|  __|__    ______|
 *       |              |    |            |
 *       |  ENTRY (A)   |    | TOOL RM(B)|
 *       |  concrete    |    |  metal     |
 *       |              |    |            |
 *   z=0 |______________|____|____________|
 *       x=0           x=6  x=8         x=12
 *
 * Doorways (1m gaps):
 *   D1: x=6 wall, z=[2.5, 3.5]  (A <-> corridor)
 *   D2: x=8 wall, z=[2.5, 3.5]  (corridor <-> B)
 *   D3: x=6 wall, z=[9.5, 10.5] (C <-> corridor)
 *   D4: x=8 wall, z=[9.5, 10.5] (corridor <-> D)
 *   D5: z=6 wall, x=[2.5, 3.5]  (A <-> C direct)
 */

export const DARK_BUILDING = {
  name: 'Dark Building',

  player: {
    position: { x: 3, z: 3 },
  },

  wallSegments: [
    // --- Perimeter ---
    { cx: 6, cz: 0, hx: 6, hz: 'HALF_T', mat: 'concrete' },   // South
    { cx: 6, cz: 14, hx: 6, hz: 'HALF_T', mat: 'concrete' },  // North
    { cx: 0, cz: 7, hx: 'HALF_T', hz: 7, mat: 'concrete' },   // West
    { cx: 12, cz: 3, hx: 'HALF_T', hz: 3, mat: 'metal' },     // East bottom (Room B)
    { cx: 12, cz: 10, hx: 'HALF_T', hz: 4, mat: 'wood' },     // East top (Room D)

    // --- Internal: x=6 wall (Room A/C <-> corridor) ---
    { cx: 6, cz: 1.25, hx: 'HALF_T', hz: 1.25, mat: 'concrete' },
    { cx: 6, cz: 4.75, hx: 'HALF_T', hz: 1.25, mat: 'concrete' },
    { cx: 6, cz: 7.75, hx: 'HALF_T', hz: 1.75, mat: 'concrete' },
    { cx: 6, cz: 12.25, hx: 'HALF_T', hz: 1.75, mat: 'concrete' },

    // --- Internal: x=8 wall (corridor <-> Room B/D) ---
    { cx: 8, cz: 1.25, hx: 'HALF_T', hz: 1.25, mat: 'metal' },
    { cx: 8, cz: 4.75, hx: 'HALF_T', hz: 1.25, mat: 'metal' },
    { cx: 8, cz: 7.75, hx: 'HALF_T', hz: 1.75, mat: 'wood' },
    { cx: 8, cz: 12.25, hx: 'HALF_T', hz: 1.75, mat: 'wood' },

    // --- Internal: z=6 wall (top/bottom room divider) ---
    { cx: 1.25, cz: 6, hx: 1.25, hz: 'HALF_T', mat: 'concrete' },
    { cx: 4.75, cz: 6, hx: 1.25, hz: 'HALF_T', mat: 'concrete' },
    { cx: 10, cz: 6, hx: 2, hz: 'HALF_T', mat: 'metal' },
  ],

  sources: [
    { name: 'gas can', materialId: 'gasoline', pos: { x: 10, z: 2 } },
    { name: 'dead animal', materialId: 'decaying_organic', pos: { x: 2, z: 12 } },
    { name: 'wood pile', materialId: 'pine_wood', pos: { x: 10, z: 11 } },
    { name: 'dripping pipe', materialId: 'water_drip', pos: { x: 1, z: 10 } },
    { name: 'humming machine', materialId: 'machinery', pos: { x: 11, z: 4 } },
  ],

  lights: [
    { name: 'entry light', materialId: 'dim_bulb', pos: { x: 3, z: 3 } },
    { name: 'corridor light', materialId: 'fluorescent_light', pos: { x: 7, z: 7 } },
  ],
};
