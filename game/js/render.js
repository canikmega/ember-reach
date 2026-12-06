// Ember Reach — painting places: stars, lanes and twelve worlds that read
// as places in a single frame, all drawn in code.

import { SYSTEMS, LANES, systemById, worldPosition } from "./worlds.js";

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(text) {
  let a = hashSeed(text);
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawLanes(ctx) {
  ctx.save();
  ctx.strokeStyle = "rgba(140,175,230,0.22)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 9]);
  for (const [a, b] of LANES) {
    const sa = systemById(a).star;
    const sb = systemById(b).star;
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y);
    ctx.lineTo(sb.x, sb.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawStar(ctx, system, now) {
  const s = system.star;
  const pulse = 1 + Math.sin(now * 0.8 + s.x) * 0.04;
  const glow = ctx.createRadialGradient(s.x, s.y, s.radius * 0.3, s.x, s.y, s.radius * 3.4);
  glow.addColorStop(0, s.glow);
  glow.addColorStop(0.35, s.glow + "55");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius * 3.4, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(
    s.x - s.radius * 0.3, s.y - s.radius * 0.3, 2,
    s.x, s.y, s.radius * pulse,
  );
  core.addColorStop(0, "#ffffff");
  core.addColorStop(0.45, s.core);
  core.addColorStop(1, s.glow);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(223,234,255,0.9)";
  ctx.font = "600 13px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(system.name, s.x, s.y + s.radius + 20);
  ctx.textAlign = "left";
}

export function drawWorld(ctx, world, time, opts) {
  const p = worldPosition(world, time);
  const rand = seeded(world.id);
  const [light, dark] = world.colors;

  // Orbit path, faint, so the map reads as a system.
  ctx.save();
  const star = systemById(world.system).star;
  ctx.strokeStyle = "rgba(140,175,230,0.13)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(star.x, star.y, world.orbit, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Depot ring: gold, so fuel stops are findable at a glance.
  if (world.depot) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,200,87,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, world.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // Surveyed worlds wear a solid gold ring: progress you can see.
  if (opts.surveyed) {
    ctx.save();
    ctx.strokeStyle = "#ffc857";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, world.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (opts.contacted) {
    ctx.save();
    ctx.strokeStyle = "rgba(95,214,201,0.8)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, world.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // The world itself: shaded sphere, bands, craters, a lit limb.
  const shade = ctx.createRadialGradient(
    p.x - world.radius * 0.4, p.y - world.radius * 0.45, world.radius * 0.1,
    p.x, p.y, world.radius * 1.15,
  );
  shade.addColorStop(0, light);
  shade.addColorStop(0.6, world.colors[1]);
  shade.addColorStop(1, "#0a0e1a");
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(p.x, p.y, world.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface bands clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, world.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = dark;
  const bands = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < bands; i++) {
    const y = p.y - world.radius + ((i + 0.5) / bands) * world.radius * 2;
    ctx.fillRect(p.x - world.radius, y, world.radius * 2, 3 + rand() * 6);
  }
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#000000";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(
      p.x + (rand() - 0.5) * world.radius * 1.3,
      p.y + (rand() - 0.5) * world.radius * 1.3,
      2 + rand() * 4, 0, Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();

  // Ring for the Vault world.
  if (world.ring) {
    ctx.save();
    ctx.strokeStyle = "rgba(240,232,200,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, world.radius * 1.7, world.radius * 0.55, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Name label with a dark halo so it reads over any sky.
  ctx.save();
  ctx.font = "600 13px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  const label = world.name.toUpperCase() + (world.depot ? " · DEPOT" : "");
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(3,5,11,0.85)";
  ctx.strokeText(label, p.x, p.y + world.radius + 18);
  ctx.fillStyle = opts.surveyed ? "#ffc857" : "#dfeaff";
  ctx.fillText(label, p.x, p.y + world.radius + 18);
  ctx.restore();
  return p;
}

// A small diamond waypoint marker where the player clicked.
export function drawWaypoint(ctx, waypoint) {
  if (!waypoint) return;
  ctx.save();
  ctx.translate(waypoint.x, waypoint.y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = "#ffc857";
  ctx.lineWidth = 2;
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();
}
