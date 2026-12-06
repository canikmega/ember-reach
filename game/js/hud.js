// Ember Reach — the helm readouts: fuel, credits, Atlas progress, the
// mission clock, and the chart minimap in the corner.

import { SYSTEMS, WORLDS, worldPosition, WORLD_WIDTH, WORLD_HEIGHT } from "./worlds.js";

function clockText(clock) {
  const m = Math.floor(clock / 60).toString().padStart(2, "0");
  const s = Math.floor(clock % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function updateHud(els, state) {
  const fuelPct = Math.max(0, Math.min(100, (state.fuel / state.maxFuel) * 100));
  els.fuelBar.style.width = `${fuelPct}%`;
  els.fuelBar.classList.toggle("low", fuelPct < 25);
  els.fuelValue.textContent = String(Math.ceil(state.fuel));
  els.creditsValue.textContent = String(state.credits);
  els.dataValue.textContent = `${state.surveyed} / ${state.total}`;
  els.clockValue.textContent = clockText(state.clock);
  els.scoreValue.textContent = String(state.score);
  els.systemName.textContent = `${state.systemName} SYSTEM`;
}

export function drawMinimap(canvas, ship, surveyedIds, contactedIds, time) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / WORLD_WIDTH;
  const sy = h / WORLD_HEIGHT;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(4,7,15,0.9)";
  ctx.fillRect(0, 0, w, h);

  // Lanes.
  ctx.strokeStyle = "rgba(140,175,230,0.35)";
  ctx.lineWidth = 1;
  for (let i = 0; i < SYSTEMS.length - 1; i++) {
    ctx.beginPath();
    ctx.moveTo(SYSTEMS[i].star.x * sx, SYSTEMS[i].star.y * sy);
    ctx.lineTo(SYSTEMS[i + 1].star.x * sx, SYSTEMS[i + 1].star.y * sy);
    ctx.stroke();
  }
  // Stars.
  for (const s of SYSTEMS) {
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.arc(s.star.x * sx, s.star.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Worlds: gold when charted, teal when contacted, dim otherwise.
  for (const world of WORLDS) {
    const p = worldPosition(world, time);
    ctx.fillStyle = surveyedIds.has(world.id)
      ? "#ffc857"
      : contactedIds.has(world.id)
        ? "#5fd6c9"
        : "rgba(223,234,255,0.55)";
    ctx.beginPath();
    ctx.arc(p.x * sx, p.y * sy, world.depot ? 3.4 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The ship, bright and unmistakable.
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ff7a4d";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ship.x * sx, ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
