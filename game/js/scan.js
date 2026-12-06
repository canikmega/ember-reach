// Ember Reach — scanning and surveying: the ping that answers, and the
// slow pass beside a world that turns a contact into a chart entry.

import { worldPosition } from "./worlds.js";

export const SCAN_RANGE = 430;
export const SCAN_COST = 3;
export const SCAN_COOLDOWN = 6;
export const SURVEY_RANGE = 78;
export const SURVEY_MAX_SPEED = 70;
export const SURVEY_TIME = 1.2;

export function createScanner() {
  return {
    pulse: null, // {x, y, startedAt}
    cooldownUntil: 0,
    contacts: [], // world ids revealed by the latest scan
    surveyTarget: null,
    surveyProgress: 0,
  };
}

// Fire a scan ping from the ship. Costs fuel; answers with the contacts it
// reaches. Returns "ok", "cooldown" or "no-fuel".
export function fireScan(scanner, ship, now) {
  if (now < scanner.cooldownUntil) return "cooldown";
  if (ship.fuel < SCAN_COST) return "no-fuel";
  ship.fuel -= SCAN_COST;
  scanner.pulse = { x: ship.x, y: ship.y, startedAt: now };
  scanner.cooldownUntil = now + SCAN_COOLDOWN;
  return "ok";
}

// Which worlds the expanding ring has reached by time `now`.
export function scanContacts(scanner, worlds, time, now) {
  if (!scanner.pulse) return [];
  const age = now - scanner.pulse.startedAt;
  const radius = Math.min(SCAN_RANGE, age * 480);
  const found = [];
  for (const w of worlds) {
    const p = worldPosition(w, time);
    const d = Math.hypot(p.x - scanner.pulse.x, p.y - scanner.pulse.y);
    if (d <= radius + w.radius) found.push(w.id);
  }
  scanner.contacts = found;
  return found;
}

// Survey progress: hold station, slow, beside a world. Returns the world
// whose survey completed this tick, or null.
export function updateSurvey(scanner, ship, worlds, time, dt, surveying, surveyedIds, onDone) {
  let best = null;
  let bestD = Infinity;
  for (const w of worlds) {
    const p = worldPosition(w, time);
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - w.radius;
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  const inRange = best && bestD <= SURVEY_RANGE && speed <= SURVEY_MAX_SPEED;
  if (surveying && inRange && !surveyedIds.has(best.id)) {
    if (scanner.surveyTarget !== best.id) {
      scanner.surveyTarget = best.id;
      scanner.surveyProgress = 0;
    }
    scanner.surveyProgress += dt / SURVEY_TIME;
    if (scanner.surveyProgress >= 1) {
      scanner.surveyProgress = 0;
      scanner.surveyTarget = null;
      if (onDone) onDone(best);
      return best;
    }
  } else if (!surveying || !inRange) {
    scanner.surveyTarget = null;
    scanner.surveyProgress = 0;
  }
  return null;
}

// The nearest world worth showing a prompt for, whatever its survey state.
export function nearestWorld(ship, worlds, time) {
  let best = null;
  let bestD = Infinity;
  for (const w of worlds) {
    const p = worldPosition(w, time);
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - w.radius;
    if (d < bestD) {
      bestD = d;
      best = { world: w, pos: p, edge: d };
    }
  }
  return best;
}

// Draw the expanding scan ring and the survey progress ring.
export function drawScanFx(ctx, scanner, now, surveyWorldPos) {
  if (scanner.pulse) {
    const age = now - scanner.pulse.startedAt;
    const radius = Math.min(SCAN_RANGE, age * 480);
    const fade = Math.max(0, 1 - age / 2.0);
    if (fade > 0) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#5fd6c9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(scanner.pulse.x, scanner.pulse.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = fade * 0.5;
      ctx.beginPath();
      ctx.arc(scanner.pulse.x, scanner.pulse.y, radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      scanner.pulse = null;
    }
  }
  if (surveyWorldPos && scanner.surveyProgress > 0) {
    ctx.save();
    ctx.strokeStyle = "#ffc857";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(
      surveyWorldPos.x, surveyWorldPos.y,
      surveyWorldPos.radius + 12,
      -Math.PI / 2,
      -Math.PI / 2 + scanner.surveyProgress * Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
  }
}
