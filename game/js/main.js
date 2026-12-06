// Ember Reach — the voyage itself: the game loop, input, camera, routing
// decisions and the win/stranded states, wired to the helm.

import {
  WORLDS,
  TOTAL_WORLDS,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  worldPosition,
  nearestSystem,
} from "./worlds.js";
import { buildStarfield, drawStarfield } from "./starfield.js";
import { createShip, resetShip, steerShip, shipSpeed, drawShip } from "./ship.js";
import {
  createScanner,
  fireScan,
  scanContacts,
  updateSurvey,
  nearestWorld,
  drawScanFx,
  SCAN_RANGE,
} from "./scan.js";
import { drawLanes, drawStar, drawWorld, drawWaypoint } from "./render.js";
import {
  createLog,
  logLine,
  logDiscovery,
  renderContacts,
  showBanner,
  updateBanner,
} from "./log.js";
import { updateHud, drawMinimap } from "./hud.js";
import {
  ensureAudio,
  soundScan,
  soundDiscovery,
  soundRefuel,
  soundAlarm,
} from "./audio.js";
import { SYSTEMS } from "./worlds.js";

const canvas = document.getElementById("space");
const ctx = canvas.getContext("2d");
const minimap = document.getElementById("minimap");

const els = {
  fuelBar: document.getElementById("fuel-bar"),
  fuelValue: document.getElementById("fuel-value"),
  creditsValue: document.getElementById("credits-value"),
  dataValue: document.getElementById("data-value"),
  clockValue: document.getElementById("clock-value"),
  scoreValue: document.getElementById("score-value"),
  systemName: document.getElementById("system-name"),
};

const log = createLog(document.getElementById("log-list"));
const contactList = document.getElementById("contact-list");
const ship = createShip();
const scanner = createScanner();
const starfield = buildStarfield(2048, 1024);

const state = {
  running: false,
  over: false,
  clock: 0,
  credits: 0,
  surveyed: new Set(),
  contacted: new Set(),
  waypoint: null,
  strandedTimer: 0,
  warnedLow: false,
  warnedCritical: false,
  lastContactsKey: "",
};

const input = {
  thrust: false,
  left: false,
  right: false,
  brake: false,
  surveyHeld: false,
  refuelHeld: false,
  pointerThrust: false,
  pointerX: 0,
  pointerY: 0,
};

let camera = { x: 0, y: 0 };

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
fitCanvas();
window.addEventListener("resize", fitCanvas);

function scoreNow() {
  return state.credits + state.surveyed.size * 100;
}

function resetVoyage() {
  resetShip(ship);
  scanner.pulse = null;
  scanner.cooldownUntil = 0;
  scanner.contacts = [];
  scanner.surveyTarget = null;
  scanner.surveyProgress = 0;
  state.clock = 0;
  state.credits = 0;
  state.surveyed = new Set();
  state.contacted = new Set();
  state.waypoint = null;
  state.strandedTimer = 0;
  state.warnedLow = false;
  state.warnedCritical = false;
  state.lastContactsKey = "";
  state.over = false;
  document.getElementById("log-list").innerHTML = "";
  document.getElementById("end-screen").classList.add("hidden");
}

function beginVoyage() {
  resetVoyage();
  state.running = true;
  document.getElementById("start-screen").classList.add("hidden");
  ensureAudio();
  logLine(log, "Departed <b>Haven</b>. The Ember Reach awaits its chart.", 0);
  showBanner("EXPEDITION UNDER WAY", "Survey all 12 worlds to complete the Atlas.", "ISV LUMEN", 3000);
}

function endVoyage(won, title, body) {
  state.running = false;
  state.over = true;
  document.getElementById("end-kicker").textContent = won ? "EXPEDITION COMPLETE" : "VOYAGE ENDED";
  document.getElementById("end-title").textContent = title;
  document.getElementById("end-body").textContent = body;
  document.getElementById("end-screen").classList.remove("hidden");
}

function onSurveyComplete(world) {
  state.surveyed.add(world.id);
  state.credits += world.credits;
  logDiscovery(log, world, state.clock);
  if (world.hazard === "storm") {
    ship.fuel = Math.max(0, ship.fuel - 12);
    logLine(log, "The storm took <b>12 fuel</b> from the survey pass.", state.clock);
  }
  soundDiscovery();
  showBanner(
    world.name.toUpperCase(),
    `${world.kind} charted. +${world.credits} credits. ${world.blurb}`,
    "DISCOVERY",
    3600,
  );
  if (state.surveyed.size >= TOTAL_WORLDS) {
    endVoyage(
      true,
      "ATLAS COMPLETE",
      `All ${TOTAL_WORLDS} worlds charted in ${Math.floor(state.clock / 60)} minutes, ` +
        `with ${state.credits} credits earned and ${Math.ceil(ship.fuel)} fuel to spare. ` +
        "The Ember Reach is no longer unmapped. Score: " + scoreNow() + ".",
    );
  }
}

function tryScan(now) {
  const result = fireScan(scanner, ship, now);
  if (result === "ok") {
    soundScan();
    logLine(log, "Scan pulse away. Listening for contacts…", state.clock);
  } else if (result === "no-fuel") {
    logLine(log, "Scan failed: <b>not enough fuel</b>.", state.clock);
    soundAlarm();
  }
}

function depotInReach() {
  for (const w of WORLDS) {
    if (!w.depot) continue;
    const p = worldPosition(w, state.clock);
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - w.radius;
    if (d <= 110 && shipSpeed(ship) < 90) return w;
  }
  return null;
}

function updateCamera() {
  const vw = canvas.width;
  const vh = canvas.height;
  const tx = ship.x - vw / 2;
  const ty = ship.y - vh / 2;
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - vw, tx));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - vh, ty));
  if (WORLD_WIDTH < vw) camera.x = (WORLD_WIDTH - vw) / 2;
  if (WORLD_HEIGHT < vh) camera.y = (WORLD_HEIGHT - vh) / 2;
}

function updateContacts(now) {
  const found = scanContacts(scanner, WORLDS, state.clock, now);
  for (const id of found) state.contacted.add(id);
  const key = [...state.contacted].sort().join(",") + "|" + [...state.surveyed].sort().join(",");
  if (key !== state.lastContactsKey) {
    state.lastContactsKey = key;
    renderContacts(contactList, WORLDS, state.contacted, state.surveyed);
  }
}

function updateFuelWarnings() {
  if (ship.fuel < 10 && !state.warnedCritical) {
    state.warnedCritical = true;
    logLine(log, "<b>Fuel critical.</b> Reach a depot or drift.", state.clock);
    soundAlarm();
  } else if (ship.fuel < 25 && !state.warnedLow) {
    state.warnedLow = true;
    logLine(log, "Fuel low. Plan the route to the nearest depot.", state.clock);
  }
  if (ship.fuel > 30) {
    state.warnedLow = false;
    state.warnedCritical = false;
  }
}

function updateStranded(dt) {
  const nearDepot = depotInReach() !== null;
  if (ship.fuel <= 0 && shipSpeed(ship) < 5 && !nearDepot) {
    state.strandedTimer += dt;
    if (state.strandedTimer > 5) {
      endVoyage(
        false,
        "STRANDED",
        `The Lumen drifted to a stop with ${state.surveyed.size} of ${TOTAL_WORLDS} worlds ` +
          `charted and ${state.credits} credits banked. The rescue beacon is lit; the chart ` +
          "keeps what you found, but the voyage is over. Score: " + scoreNow() + ".",
      );
    }
  } else {
    state.strandedTimer = 0;
  }
}

function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - (frame.last || nowMs)) / 1000);
  frame.last = nowMs;
  updateBanner(dt);

  if (state.running) {
    state.clock += dt;
    steerShip(ship, input, dt);
    // World edge: the chart ends; the hull does not.
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > WORLD_WIDTH - 20) { ship.x = WORLD_WIDTH - 20; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > WORLD_HEIGHT - 20) { ship.y = WORLD_HEIGHT - 20; ship.vy = -Math.abs(ship.vy) * 0.4; }

    updateContacts(now);
    const near = nearestWorld(ship, WORLDS, state.clock);
    const surveyPos = near && !state.surveyed.has(near.world.id)
      ? { x: near.pos.x, y: near.pos.y, radius: near.world.radius }
      : null;
    updateSurvey(scanner, ship, WORLDS, state.clock, dt, input.surveyHeld, state.surveyed, onSurveyComplete);
    state.surveyPos = surveyPos;

    const depot = depotInReach();
    if (input.refuelHeld && depot && ship.fuel < ship.maxFuel) {
      const before = ship.fuel;
      ship.fuel = Math.min(ship.maxFuel, ship.fuel + 25 * dt);
      if (before < ship.maxFuel && ship.fuel >= ship.maxFuel) {
        soundRefuel();
        logLine(log, `Tanks full at <b>${depot.name}</b>.`, state.clock);
      }
    }
    updateFuelWarnings();
    updateStranded(dt);
    updateCamera();
  }

  draw(now);
}

function draw(now) {
  const vw = canvas.width;
  const vh = canvas.height;
  drawStarfield(ctx, starfield, camera.x, camera.y, vw, vh);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawLanes(ctx);
  for (const s of SYSTEMS) drawStar(ctx, s, now);
  for (const w of WORLDS) {
    drawWorld(ctx, w, state.clock, {
      surveyed: state.surveyed.has(w.id),
      contacted: state.contacted.has(w.id),
    });
  }
  drawWaypoint(ctx, state.waypoint);
  drawShip(ctx, ship, now);
  drawScanFx(ctx, scanner, now, state.surveyPos || null);
  // Scan-range hint ring around the ship while a pulse is live.
  if (scanner.pulse) {
    ctx.save();
    ctx.strokeStyle = "rgba(95,214,201,0.12)";
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SCAN_RANGE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Nearest-world prompt, drawn in screen space above the ship.
  if (state.running) {
    const near = nearestWorld(ship, WORLDS, state.clock);
    if (near && near.edge <= 170) {
      const sx = near.pos.x - camera.x;
      const sy = near.pos.y - camera.y;
      ctx.save();
      ctx.font = "600 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      const label = state.surveyed.has(near.world.id)
        ? `${near.world.name.toUpperCase()} · CHARTED`
        : near.world.depot
          ? `${near.world.name.toUpperCase()} · PRESS R TO REFUEL`
          : `${near.world.name.toUpperCase()} · SLOW DOWN + PRESS F TO SURVEY`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(3,5,11,0.85)";
      ctx.strokeText(label, sx, sy - near.world.radius - 30);
      ctx.fillStyle = "#ffc857";
      ctx.fillText(label, sx, sy - near.world.radius - 30);
      ctx.restore();
    }
  }

  updateHud(els, {
    fuel: ship.fuel,
    maxFuel: ship.maxFuel,
    credits: state.credits,
    surveyed: state.surveyed.size,
    total: TOTAL_WORLDS,
    clock: state.clock,
    score: scoreNow(),
    systemName: nearestSystem(ship.x, ship.y).name,
  });
  drawMinimap(minimap, ship, state.surveyed, state.contacted, state.clock);
}

// --- Input: keyboard and mouse -------------------------------------------

const GAME_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyE", "KeyF", "KeyR", "Space"]);

window.addEventListener("keydown", (e) => {
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  switch (e.code) {
    case "KeyW":
    case "ArrowUp":
      input.thrust = true;
      break;
    case "KeyA":
    case "ArrowLeft":
      input.left = true;
      break;
    case "KeyD":
    case "ArrowRight":
      input.right = true;
      break;
    case "KeyS":
    case "ArrowDown":
      input.brake = true;
      break;
    case "KeyE":
      if (state.running) tryScan(performance.now() / 1000);
      break;
    case "KeyF":
    case "Space":
      input.surveyHeld = true;
      break;
    case "KeyR":
      input.refuelHeld = true;
      break;
    case "Enter":
      if (!state.running && !state.over) beginVoyage();
      break;
  }
});

window.addEventListener("keyup", (e) => {
  switch (e.code) {
    case "KeyW":
    case "ArrowUp":
      input.thrust = false;
      break;
    case "KeyA":
    case "ArrowLeft":
      input.left = false;
      break;
    case "KeyD":
    case "ArrowRight":
      input.right = false;
      break;
    case "KeyS":
    case "ArrowDown":
      input.brake = false;
      break;
    case "KeyF":
    case "Space":
      input.surveyHeld = false;
      break;
    case "KeyR":
      input.refuelHeld = false;
      break;
  }
});

function pointerWorld(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
  return { x: sx + camera.x, y: sy + camera.y };
}

canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  const p = pointerWorld(e);
  input.pointerThrust = true;
  input.pointerX = p.x;
  input.pointerY = p.y;
});
window.addEventListener("pointermove", (e) => {
  if (!input.pointerThrust) return;
  const p = pointerWorld(e);
  input.pointerX = p.x;
  input.pointerY = p.y;
});
window.addEventListener("pointerup", (e) => {
  if (input.pointerThrust) {
    input.pointerThrust = false;
    // A short click (no drag) drops a waypoint instead of thrusting far.
    const p = pointerWorld(e);
    state.waypoint = { x: p.x, y: p.y };
  }
});

function bindHold(id, set) {
  const el = document.getElementById(id);
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    ensureAudio();
    set(true);
  });
  el.addEventListener("pointerup", () => set(false));
  el.addEventListener("pointerleave", () => set(false));
}

document.getElementById("btn-scan").addEventListener("click", () => {
  if (state.running) tryScan(performance.now() / 1000);
});
bindHold("btn-survey", (v) => { input.surveyHeld = v; });
bindHold("btn-refuel", (v) => { input.refuelHeld = v; });
document.getElementById("btn-launch").addEventListener("click", beginVoyage);
document.getElementById("btn-again").addEventListener("click", () => {
  document.getElementById("start-screen").classList.add("hidden");
  beginVoyage();
});

// --- Scripted states for screenshots -------------------------------------
// ?shot=cover|scan|distant|lowfuel poses the real game in a real state:
// the ship, the log and the HUD are the game's own, placed by its own code.

function poseShipNear(worldId, dx, dy, angle, speed) {
  const w = WORLDS.find((x) => x.id === worldId);
  // Pose against the world's position at the preset's mission clock, not
  // at t=0: the worlds orbit, and the ship must start beside the world.
  const p = worldPosition(w, state.clock);
  ship.x = p.x + dx;
  ship.y = p.y + dy;
  ship.angle = angle;
  ship.vx = Math.cos(angle) * (speed || 0);
  ship.vy = Math.sin(angle) * (speed || 0);
}

function markSurveyed(ids, clockBase) {
  ids.forEach((id, i) => {
    const w = WORLDS.find((x) => x.id === id);
    state.surveyed.add(id);
    logDiscovery(log, w, clockBase + i * 47);
  });
}

function applyShot(name) {
  const now = performance.now() / 1000;
  document.getElementById("start-screen").classList.add("hidden");
  state.running = true;
  ensureAudio();
  if (name === "cover") {
    state.clock = 372;
    state.credits = 255;
    ship.fuel = 72;
    markSurveyed(["haven", "dustfall", "thornwick"], 40);
    poseShipNear("mirelight", 215, 55, -2.35, 55);
    state.contacted.add("mirelight");
    state.contacted.add("bramble-station");
    state.waypoint = { x: 2720, y: 2050 };
    ship.flameUntil = now + 2.5;
    scanner.pulse = { x: ship.x, y: ship.y, startedAt: now - 0.35 };
    scanner.cooldownUntil = now + 5;
    logLine(log, "Scan pulse away. Listening for contacts…", 368);
    updateCamera();
  } else if (name === "scan") {
    state.clock = 618;
    state.credits = 145;
    ship.fuel = 58;
    markSurveyed(["haven", "dustfall"], 60);
    poseShipNear("slagharbor", 150, -95, -0.6, 70);
    ship.flameUntil = now + 2.5;
    state.contacted.add("thornwick");
    state.contacted.add("slagharbor");
    state.contacted.add("ashen-choir");
    scanner.pulse = { x: ship.x, y: ship.y, startedAt: now - 0.5 };
    scanner.cooldownUntil = now + 5;
    state.waypoint = { x: 2720, y: 2050 };
    logLine(log, "Three contacts on the long band. Cinder Veil ahead.", 612);
    updateCamera();
  } else if (name === "distant") {
    state.clock = 1185;
    state.credits = 760;
    ship.fuel = 34;
    markSurveyed(
      ["haven", "dustfall", "thornwick", "mirelight", "bramble-station",
       "slagharbor", "ashen-choir", "vespers", "hollow-bell"],
      40,
    );
    state.contacted.add("choirlight");
    state.contacted.add("lastlight");
    state.contacted.add("meridian-vault");
    poseShipNear("meridian-vault", 235, 155, -2.2, 30);
    state.waypoint = { x: 4720, y: 1900 };
    showBanner(
      "THE HOLLOW BELL",
      "Ancient ruin charted. +150 credits. A bell the size of a city, silent, waiting.",
      "DISCOVERY",
      60000,
    );
    updateCamera();
  } else if (name === "lowfuel") {
    state.clock = 940;
    state.credits = 420;
    ship.fuel = 9;
    markSurveyed(
      ["haven", "dustfall", "thornwick", "slagharbor", "vespers"],
      40,
    );
    ship.x = 4150;
    ship.y = 1750;
    ship.angle = 0.15;
    ship.vx = 40;
    ship.vy = 8;
    state.contacted.add("lastlight");
    state.contacted.add("meridian-vault");
    state.waypoint = { x: 4720, y: 1900 };
    logLine(log, "<b>Fuel critical.</b> Reach a depot or drift.", 936);
    state.warnedCritical = true;
    updateCamera();
  }
  renderContacts(contactList, WORLDS, state.contacted, state.surveyed);
}

const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) applyShot(shot);

requestAnimationFrame(frame);
