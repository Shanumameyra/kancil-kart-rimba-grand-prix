// Kancil Kart: Rimba Grand Prix — shared constants for the whole game.
// One place for every tuning number so physics, rendering and AI agree.

export const VIEW = { width: 1280, height: 720 };

export const ROAD = {
  segmentLength: 200,      // world units per road segment
  rumbleLength: 3,         // segments per red/white rumble stripe
  roadWidth: 2100,         // half-width of the asphalt in world units
  lanes: 3,
  cameraHeight: 1180,
  cameraDepth: 0.84,       // 1 / tan(fov/2)
  drawDistance: 190,       // segments drawn ahead of the camera
  fogDensity: 4.2,
  centrifugal: 0.31,       // how hard curves push the kart outward
};

export const KART = {
  maxSpeed: 12000,         // world units per second (segmentLength * 60)
  accel: 4200,
  braking: -9500,
  decel: -1400,
  offRoadDecel: -7500,
  offRoadLimit: 3600,
  boostSpeed: 15800,
  steerRate: 2.35,         // lateral units per second at full speed
  driftSteerBonus: 1.55,
};

export const RACE = {
  laps: 3,
  racers: 8,
  countdownSeconds: 3.6,
};

// The eight racers of the Rimba Grand Prix. Kancil the mouse-deer is you;
// the rest are jungle rivals, each with a colour the eye can track in a pack.
export const RACERS = [
  { name: 'Kancil',  animal: 'mouse-deer', body: '#f59e0b', trim: '#92400e', helmet: '#fbbf24', skill: 1.00 },
  { name: 'Harimau', animal: 'tiger',      body: '#ea580c', trim: '#7c2d12', helmet: '#fdba74', skill: 0.985 },
  { name: 'Gajah',   animal: 'elephant',   body: '#64748b', trim: '#334155', helmet: '#cbd5e1', skill: 0.965 },
  { name: 'Buaya',   animal: 'crocodile',  body: '#16a34a', trim: '#14532d', helmet: '#86efac', skill: 0.975 },
  { name: 'Merak',   animal: 'peacock',    body: '#0ea5e9', trim: '#075985', helmet: '#7dd3fc', skill: 0.955 },
  { name: 'Badak',   animal: 'rhino',      body: '#a855f7', trim: '#581c87', helmet: '#d8b4fe', skill: 0.945 },
  { name: 'Kera',    animal: 'monkey',     body: '#dc2626', trim: '#7f1d1d', helmet: '#fca5a5', skill: 0.935 },
  { name: 'Kura',    animal: 'turtle',     body: '#14b8a6', trim: '#134e4a', helmet: '#5eead4', skill: 0.92 },
];

// Pickup items. Every item reads at a glance: a shape, a colour, one job.
export const ITEMS = {
  turbo:  { label: 'Turbo Jambu',   icon: 'flame',  color: '#f97316', blurb: 'Boost!' },
  banana: { label: 'Pisang Licin',  icon: 'banana', color: '#facc15', blurb: 'Drop a slippery peel' },
  shell:  { label: 'Tempurung',     icon: 'shell',  color: '#22c55e', blurb: 'Homing shell ahead' },
  shield: { label: 'Perisai Daun',  icon: 'leaf',   color: '#4ade80', blurb: 'Leaf shield' },
  star:   { label: 'Bintang Rimba', icon: 'star',   color: '#fde047', blurb: 'Invincible + fast' },
};

export const COLORS = {
  skyTop: '#38bdf8', skyMid: '#7dd3fc', skyLow: '#fef3c7',
  mountainFar: '#2f7d5b', mountainNear: '#1d5c40',
  grassLight: '#41a94b', grassDark: '#3da047',
  roadLight: '#6b7280', roadDark: '#626a76',
  rumbleLight: '#f8fafc', rumbleDark: '#dc2626',
  lane: '#f8fafc',
  dirtLight: '#c98d4b', dirtDark: '#b97e3e',
  fog: '#cfe8d8',
};
