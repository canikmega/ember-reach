// Ember Reach — the survey skiff ISV Lumen: thrust, drift and the ship's
// own silhouette, drawn in code.

export const SHIP_START = { x: 700, y: 1450, angle: -Math.PI / 2 };

export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    angle: SHIP_START.angle,
    fuel: 100,
    maxFuel: 100,
    thrusting: false,
    flameUntil: 0,
    trail: [],
  };
}

export function resetShip(ship) {
  const fresh = createShip();
  Object.assign(ship, fresh);
  ship.trail.length = 0;
}

// Steering + thrust. dt is seconds. Returns fuel spent this tick.
export function steerShip(ship, input, dt) {
  const TURN = 2.9;
  const THRUST = 250;
  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;

  let wantThrust = input.thrust;
  let thrustAngle = ship.angle;
  if (input.pointerThrust) {
    const dx = input.pointerX - ship.x;
    const dy = input.pointerY - ship.y;
    if (Math.hypot(dx, dy) > 24) {
      wantThrust = true;
      thrustAngle = Math.atan2(dy, dx);
      // Ease the nose toward the cursor so the silhouette reads the intent.
      let diff = thrustAngle - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
    }
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 3.2 * dt);
    ship.vy *= Math.max(0, 1 - 3.2 * dt);
  }

  let spent = 0;
  ship.thrusting = false;
  if (wantThrust && ship.fuel > 0) {
    ship.vx += Math.cos(thrustAngle) * THRUST * dt;
    ship.vy += Math.sin(thrustAngle) * THRUST * dt;
    spent += 6 * dt;
    ship.thrusting = true;
  }
  // Life support sips fuel even while coasting: standing still is a choice.
  spent += 0.12 * dt;
  ship.fuel = Math.max(0, ship.fuel - spent);

  // Gentle drag keeps drift readable without killing momentum.
  const drag = Math.max(0, 1 - 0.22 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  const cap = 420;
  if (speed > cap) {
    ship.vx = (ship.vx / speed) * cap;
    ship.vy = (ship.vy / speed) * cap;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  ship.trail.push({ x: ship.x, y: ship.y, a: ship.thrusting ? 0.5 : 0.14 });
  if (ship.trail.length > 26) ship.trail.shift();
  return spent;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// The Lumen's silhouette: a dart hull, swept fins, a lit cockpit, and a
// gold survey stripe. The engine flame is drawn while thrusting.
export function drawShip(ctx, ship, now) {
  ctx.save();
  // Drift trail: fading wake behind the hull.
  for (let i = 0; i < ship.trail.length; i++) {
    const p = ship.trail[i];
    const f = i / ship.trail.length;
    ctx.globalAlpha = p.a * f * 0.35;
    ctx.fillStyle = "#7fb8e8";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1 + f * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  const flaming = ship.thrusting || now < ship.flameUntil;
  if (flaming) {
    const flick = 14 + Math.sin(now * 31) * 4 + Math.random() * 4;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flick - 12, 0);
    grad.addColorStop(0, "rgba(255,220,150,0.95)");
    grad.addColorStop(0.5, "rgba(255,122,77,0.75)");
    grad.addColorStop(1, "rgba(255,80,40,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -4.5);
    ctx.lineTo(-14 - flick - 12, 0);
    ctx.lineTo(-13, 4.5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull.
  ctx.fillStyle = "#e8eef8";
  ctx.strokeStyle = "#3a4a66";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(2, -7);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-8, -4);
  ctx.lineTo(-14, -3);
  ctx.lineTo(-14, 3);
  ctx.lineTo(-8, 4);
  ctx.lineTo(-12, 13);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Swept fins.
  ctx.fillStyle = "#c25a3a";
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-12, 4);
  ctx.closePath();
  ctx.fill();
  // Gold survey stripe + cockpit.
  ctx.strokeStyle = "#ffc857";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, 0);
  ctx.stroke();
  ctx.fillStyle = "#5fd6c9";
  ctx.beginPath();
  ctx.ellipse(8, 0, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
