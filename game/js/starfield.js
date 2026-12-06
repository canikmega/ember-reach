// Ember Reach — the sky itself: a seeded starfield and nebula painted once
// to an offscreen canvas, then drawn with parallax as the camera moves.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildStarfield(width, height) {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d");
  const rand = mulberry32(2187);

  // Deep-space wash.
  const wash = ctx.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, "#05070f");
  wash.addColorStop(0.5, "#070b1a");
  wash.addColorStop(1, "#04050c");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  // Nebula veils: soft, original colour fields, never a photograph.
  const veils = [
    { x: 0.16, y: 0.3, r: 0.42, color: "38, 84, 150" },
    { x: 0.55, y: 0.68, r: 0.46, color: "150, 62, 52" },
    { x: 0.86, y: 0.26, r: 0.38, color: "62, 120, 130" },
    { x: 0.38, y: 0.12, r: 0.3, color: "110, 70, 140" },
  ];
  for (const v of veils) {
    const g = ctx.createRadialGradient(
      v.x * width, v.y * height, 0,
      v.x * width, v.y * height, v.r * width,
    );
    g.addColorStop(0, `rgba(${v.color},0.20)`);
    g.addColorStop(1, `rgba(${v.color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // Three depths of stars: dim far dust, mid stars, bright near stars.
  const depths = [
    { count: 900, maxR: 1.0, alpha: 0.5 },
    { count: 260, maxR: 1.6, alpha: 0.85 },
    { count: 70, maxR: 2.4, alpha: 1.0 },
  ];
  for (const d of depths) {
    for (let i = 0; i < d.count; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 0.4 + rand() * d.maxR;
      const warm = rand();
      ctx.globalAlpha = d.alpha * (0.5 + rand() * 0.5);
      ctx.fillStyle = warm > 0.8 ? "#ffe9c4" : warm > 0.6 ? "#cfe0ff" : "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      // A few bright stars earn a cross sparkle.
      if (r > 2.0 && rand() > 0.6) {
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x - r * 3, y - 0.5, r * 6, 1);
        ctx.fillRect(x - 0.5, y - r * 3, 1, r * 6);
      }
    }
  }
  ctx.globalAlpha = 1;
  return layer;
}

// Draw the starfield under the camera with gentle parallax: the sky drifts
// slower than the world, so flight feels like motion through depth.
export function drawStarfield(ctx, layer, camX, camY, viewW, viewH) {
  const w = layer.width;
  const h = layer.height;
  const ox = -((camX * 0.25) % w);
  const oy = -((camY * 0.25) % h);
  for (let x = ox - w; x < viewW; x += w) {
    for (let y = oy - h; y < viewH; y += h) {
      ctx.drawImage(layer, x, y);
    }
  }
}
