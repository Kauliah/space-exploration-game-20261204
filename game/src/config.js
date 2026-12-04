// Starward Survey — tuning constants and the bodies of the Vesper Reach.
// One file, one job: every number the game balances on lives here so the
// rest of the code can read like the fiction instead of arithmetic.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The panel on the right holds the mission readouts and the log.
export const PANEL_X = 968;
export const PANEL_W = VIEW_W - PANEL_X;
export const HUD_H = 64;

// Mission budget: twelve sols, each sol twenty-five seconds of flight.
export const SOL_SECONDS = 25;
export const MISSION_SOLS = 12;

// The ship.
export const SHIP = {
  maxFuel: 100,
  thrustAccel: 150, // world units per second squared
  turnRate: 3.4, // radians per second
  brakeAccel: 220,
  maxSpeed: 260,
  fuelPerSecond: 3.2, // drained while the main engine burns
  brakeFuelPerSecond: 0.8,
  scanRange: 150, // world units from a body's centre
  scanSeconds: 3,
};

// What a scan is worth. Outer bodies pay more: the map rewards going far.
export const SCAN = {
  baseData: 40,
  distanceBonusPerUnit: 0.02,
  relicBonus: 60,
  fuelScoop: 6, // solar scoop tops the tanks a little on every scan
  gasGiantFuel: 40, // helium-3 harvested from Varkesh
};

// Calling the tug home costs time and data, so it is a real decision.
export const TUG = { sols: 2, data: 20 };

// The star system. Distances are world units from the star; every body
// drifts along its orbit so the map is alive while you fly it.
export const STAR = { name: 'Vesper', radius: 90, color: '#ffb347' };

export const BODIES = [
  {
    id: 'meridian', kind: 'station', name: 'Port Meridian', orbit: 330,
    radius: 26, speed: 0.055, color: '#7fd4ff', angle: 0.6,
    blurb: 'Home port. Docking here refuels the Kestrel, free of charge.',
    survey: false,
  },
  {
    id: 'cinder', kind: 'planet', name: 'Cinder', orbit: 520,
    radius: 30, speed: 0.042, color: '#e07840', angle: 2.4,
    blurb: 'A scorched rock world. Its glass deserts hold the wreck of a probe from the First Expedition.',
    survey: true, data: 40,
  },
  {
    id: 'thalassa', kind: 'planet', name: 'Thalassa', orbit: 780,
    radius: 38, speed: 0.033, color: '#3fa8d8', angle: 4.4,
    blurb: 'An ocean world. Beneath its black sea a reef of singing crystal — the first structure no human built.',
    survey: true, data: 60,
  },
  {
    id: 'halcyon', kind: 'derelict', name: 'SS Halcyon', orbit: 950,
    radius: 22, speed: 0.028, color: '#c9c9d4', angle: 1.2,
    blurb: 'A derelict colony ship, dark for forty years. Her log ends mid-sentence: “it followed us home”.',
    survey: true, data: 80,
  },
  {
    id: 'varkesh', kind: 'gas', name: 'Varkesh', orbit: 1120,
    radius: 62, speed: 0.024, color: '#d8a24a', angle: 5.6,
    blurb: 'A storm giant. Its clouds are thick with helium-3 — skim some and the tanks fill again.',
    survey: true, data: 70, fuel: SCAN.gasGiantFuel,
  },
  {
    id: 'aurel', kind: 'planet', name: 'Aurel', orbit: 1300,
    radius: 34, speed: 0.020, color: '#c98f5a', angle: 3.1,
    blurb: 'A desert world. The dunes shift over buried cities; the sand still remembers streets.',
    survey: true, data: 90,
  },
  {
    id: 'nyx', kind: 'planet', name: 'Nyx', orbit: 1480,
    radius: 36, speed: 0.016, color: '#9fd8e8', angle: 0.2,
    blurb: 'An ice world at the edge of the light. Its caves preserve a frozen garden, seeds from a world that died.',
    survey: true, data: 100,
  },
  {
    id: 'beacon', kind: 'anomaly', name: 'The Beacon', orbit: 1680,
    radius: 18, speed: 0.012, color: '#e8e8ff', angle: 2.9,
    blurb: 'Older than the star chart. It is not broadcasting — it is pointing. At a comet that should not be there.',
    survey: true, data: 120, reveals: 'ghost',
  },
  {
    id: 'ghost', kind: 'comet', name: 'Ghost Comet', orbit: 1850,
    radius: 20, speed: 0.010, color: '#b8f0d8', angle: 5.0,
    blurb: 'The Ghost Comet is not ice. It is a ship, asleep for a thousand years, waiting for a name.',
    survey: true, data: 150, relic: true, hidden: true,
  },
];

export const SURVEY_TARGETS = BODIES.filter((b) => b.survey).length;
