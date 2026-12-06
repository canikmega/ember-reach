// Ember Reach — the chart itself: five star systems and twelve worlds,
// hand-authored so every voyage plays the same map. Positions are in world
// coordinates; each world orbits its system's star.

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3400;
export const TOTAL_WORLDS = 12;

export const SYSTEMS = [
  {
    id: "solmere",
    name: "SOLMERE",
    star: { x: 700, y: 1750, radius: 58, core: "#ffd98a", glow: "#ff9d4d" },
    note: "Home system. The depot world Haven keeps the lights on.",
  },
  {
    id: "bramble",
    name: "BRAMBLE REACH",
    star: { x: 1720, y: 1380, radius: 50, core: "#ffe9c4", glow: "#e08a5a" },
    note: "Thick with green worlds. Fuel is spent getting here, not back.",
  },
  {
    id: "cinder",
    name: "CINDER VEIL",
    star: { x: 2720, y: 2050, radius: 62, core: "#ffb37a", glow: "#e0543a" },
    note: "A foundry system under a red star. Storms eat the unwary.",
  },
  {
    id: "hollow",
    name: "HOLLOW CHOIR",
    star: { x: 3720, y: 1480, radius: 46, core: "#cfe4ff", glow: "#7a9ae0" },
    note: "A cold blue star. Something here sings on the long band.",
  },
  {
    id: "meridian",
    name: "THE PALE MERIDIAN",
    star: { x: 4720, y: 1900, radius: 54, core: "#f2f6ff", glow: "#a8bce8" },
    note: "The far edge. The richest chart entries in the Reach wait here.",
  },
];

// Lanes between neighbouring systems, drawn faintly on the chart.
export const LANES = [
  ["solmere", "bramble"],
  ["bramble", "cinder"],
  ["cinder", "hollow"],
  ["hollow", "meridian"],
];

export const WORLDS = [
  {
    id: "haven",
    system: "solmere",
    name: "Haven",
    kind: "Depot world",
    radius: 40,
    orbit: 215,
    speed: 0.021,
    angle0: 0.6,
    colors: ["#7fd6a8", "#2e7d5b"],
    depot: true,
    credits: 40,
    blurb: "Gardens under glass and a full fuel farm. The voyage starts here.",
  },
  {
    id: "dustfall",
    system: "solmere",
    name: "Dustfall",
    kind: "Dust desert",
    radius: 30,
    orbit: 335,
    speed: 0.014,
    angle0: 3.4,
    colors: ["#e0b47e", "#8a5f36"],
    credits: 60,
    blurb: "Wind-carved dunes hide a riverbed of black glass.",
  },
  {
    id: "thornwick",
    system: "bramble",
    name: "Thornwick",
    kind: "Jungle world",
    radius: 42,
    orbit: 205,
    speed: 0.024,
    angle0: 2.2,
    colors: ["#8fe08a", "#2f7d46"],
    credits: 80,
    blurb: "Canopy seas hum at dusk. Spore-light charts a second sky.",
  },
  {
    id: "mirelight",
    system: "bramble",
    name: "Mirelight",
    kind: "Swamp moon",
    radius: 26,
    orbit: 315,
    speed: 0.016,
    angle0: 5.1,
    colors: ["#a8d8b0", "#4a7d68"],
    credits: 75,
    blurb: "Lantern algae bloom where the marsh meets the tide.",
  },
  {
    id: "bramble-station",
    system: "bramble",
    name: "Wayfarer Rock",
    kind: "Listening rock",
    radius: 22,
    orbit: 420,
    speed: 0.011,
    angle0: 1.2,
    colors: ["#b8c4d8", "#5a6a86"],
    credits: 70,
    blurb: "A hollowed asteroid, still repeating a signal no one sent.",
  },
  {
    id: "slagharbor",
    system: "cinder",
    name: "Slagharbor",
    kind: "Foundry depot",
    radius: 38,
    orbit: 220,
    speed: 0.02,
    angle0: 4.4,
    colors: ["#f08a5a", "#7d3226"],
    depot: true,
    credits: 50,
    blurb: "Smelters burn day and night. Fuel here is cheap and the air is not.",
  },
  {
    id: "ashen-choir",
    system: "cinder",
    name: "Ashen Choir",
    kind: "Storm world",
    radius: 44,
    orbit: 340,
    speed: 0.013,
    angle0: 0.2,
    colors: ["#d8c8b8", "#6a5a4e"],
    hazard: "storm",
    credits: 110,
    blurb: "Lightning walks the ash plains in choirs. Surveying here burns fuel.",
  },
  {
    id: "vespers",
    system: "hollow",
    name: "Vespers",
    kind: "Crystal world",
    radius: 34,
    orbit: 210,
    speed: 0.026,
    angle0: 2.9,
    colors: ["#a8e0f0", "#3a6a9e"],
    credits: 100,
    blurb: "Crystal fields ring when the star rises. The sound carries for days.",
  },
  {
    id: "hollow-bell",
    system: "hollow",
    name: "The Hollow Bell",
    kind: "Ancient ruin",
    radius: 30,
    orbit: 330,
    speed: 0.015,
    angle0: 5.6,
    colors: ["#c8b8e8", "#5e4a8a"],
    credits: 150,
    blurb: "A bell the size of a city, silent, waiting to be rung by a survey.",
  },
  {
    id: "choirlight",
    system: "hollow",
    name: "Choirlight",
    kind: "Ice world",
    radius: 28,
    orbit: 435,
    speed: 0.01,
    angle0: 1.7,
    colors: ["#e8f4ff", "#7a9ab8"],
    credits: 90,
    blurb: "Frozen hymns under the ice. The drills sing back.",
  },
  {
    id: "lastlight",
    system: "meridian",
    name: "Lastlight",
    kind: "Frontier depot",
    radius: 36,
    orbit: 215,
    speed: 0.022,
    angle0: 3.9,
    colors: ["#f0d8a8", "#8a6a3a"],
    depot: true,
    credits: 60,
    blurb: "The last fuel before the dark. Every crew carves a mark on its wall.",
  },
  {
    id: "meridian-vault",
    system: "meridian",
    name: "Meridian Vault",
    kind: "Vault world",
    radius: 46,
    orbit: 345,
    speed: 0.012,
    angle0: 0.9,
    colors: ["#f0e8c8", "#9a7a3a"],
    ring: true,
    credits: 200,
    blurb: "A ringed world holding the Reach's richest chart entry. Worth the fuel.",
  },
];

export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id);
}

export function starPosition(systemId) {
  const s = systemById(systemId);
  return { x: s.star.x, y: s.star.y };
}

// A world's centre at mission time t (seconds): slow, stately orbits.
export function worldPosition(world, t) {
  const star = starPosition(world.system);
  const a = world.angle0 + world.speed * t;
  return {
    x: star.x + Math.cos(a) * world.orbit,
    y: star.y + Math.sin(a) * world.orbit,
  };
}

// Which system is nearest to a point: the chart's "current system" label.
export function nearestSystem(x, y) {
  let best = SYSTEMS[0];
  let bestD = Infinity;
  for (const s of SYSTEMS) {
    const d = (s.star.x - x) ** 2 + (s.star.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}
