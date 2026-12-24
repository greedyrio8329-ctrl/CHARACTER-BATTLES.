/**
 * Crisp grid-snapped arcade pixel-art VFX drawing helpers.
 * Matches the 128x96 nearest-neighbor JUS fighter sprites so every shockwave,
 * hit spark, slash crescent, energy sphere, lightning bolt, shadow, and dust
 * cloud stays locked to integer virtual pixels (640x360).
 */

/** Crisp filled pixel ellipse rendered from integer horizontal spans. */
export function fillPixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color?: string
): void {
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  if (color) ctx.fillStyle = color;
  for (let y = -iry; y <= iry; y++) {
    const t = y / iry;
    const span = Math.round(irx * Math.sqrt(Math.max(0, 1 - t * t)));
    if (span <= 0) continue;
    ctx.fillRect(icx - span, icy + y, span * 2, 1);
  }
}

/** Crisp filled pixel circle. */
export function fillPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color?: string
): void {
  fillPixelEllipse(ctx, cx, cy, r, r, color);
}

/**
 * Crisp pixel-stepped hollow ellipse ring (for ground shockwaves & shields).
 * Batches horizontal pixel spans on shallow arcs for ~6x fewer fillRect calls!
 */
export function strokePixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  thickness = 1,
  color?: string
): void {
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const th = Math.max(1, Math.round(thickness));
  const half = Math.floor(th / 2);
  if (color) ctx.fillStyle = color;
  // Walk top-to-bottom half by rows and emit exact mirrored left/right horizontal edge segments
  for (let y = 0; y < iry; y++) {
    const t0 = y / iry;
    const x0 = Math.round(irx * Math.sqrt(Math.max(0, 1 - t0 * t0)));
    const t1 = Math.min(1, (y + 1) / iry);
    const x1 = y === iry - 1 ? 0 : Math.round(irx * Math.sqrt(Math.max(0, 1 - t1 * t1)));
    const isApex = y === iry - 1;
    if (isApex) {
      const aw = Math.max(th, x0 * 2);
      const ax = icx - Math.floor(aw / 2);
      ctx.fillRect(ax, icy + y - half, aw, th);
      ctx.fillRect(ax, icy - y - half, aw, th);
      continue;
    }
    const spanW = Math.max(th, Math.abs(x0 - x1) + th - 1);
    const lx = x1 < x0 ? x1 : x0;
    const rStart = lx - half;
    const lStart = -(rStart + spanW);
    ctx.fillRect(icx + rStart, icy + y - half, spanW, th);
    ctx.fillRect(icx + lStart, icy + y - half, spanW, th);
    if (y > 0) {
      ctx.fillRect(icx + rStart, icy - y - half, spanW, th);
      ctx.fillRect(icx + lStart, icy - y - half, spanW, th);
    }
  }
}

/**
 * Integer Bresenham pixel line with automatic horizontal/vertical run batching
 * (zero anti-aliasing AND dramatically fewer fillRect calls than per-pixel!).
 */
export function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness = 1,
  color?: string
): void {
  const ix0 = Math.round(x0);
  const iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const th = Math.max(1, Math.round(thickness));
  const half = Math.floor(th / 2);
  if (color) ctx.fillStyle = color;

  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  if (dy === 0) {
    ctx.fillRect(Math.min(ix0, ix1) - half, iy0 - half, dx + th, th);
    return;
  }
  if (dx === 0) {
    ctx.fillRect(ix0 - half, Math.min(iy0, iy1) - half, th, dy + th);
    return;
  }

  // Always iterate along the major axis and emit ONE fillRect per staircase run!
  if (dx >= dy) {
    const startX = ix0 < ix1 ? ix0 : ix1;
    const startY = ix0 < ix1 ? iy0 : iy1;
    const endX = ix0 < ix1 ? ix1 : ix0;
    const endY = ix0 < ix1 ? iy1 : iy0;
    const stepY = endY >= startY ? 1 : -1;
    const absDy = Math.abs(endY - startY);
    const totalDx = endX - startX;
    let err = totalDx - absDy;
    let x = startX;
    let y = startY;
    let runX = x;
    let runY = y;
    for (let i = 0; i <= totalDx; i++) {
      if (y !== runY) {
        ctx.fillRect(runX - half, runY - half, (x - runX) + th - 1, th);
        runX = x;
        runY = y;
      }
      if (i === totalDx) {
        ctx.fillRect(runX - half, runY - half, (x - runX) + th, th);
        break;
      }
      err -= absDy * 2;
      if (err < 0) {
        y += stepY;
        err += totalDx * 2;
      }
      x += 1;
    }
  } else {
    const startX = iy0 < iy1 ? ix0 : ix1;
    const startY = iy0 < iy1 ? iy0 : iy1;
    const endX = iy0 < iy1 ? ix1 : ix0;
    const endY = iy0 < iy1 ? iy1 : iy0;
    const stepX = endX >= startX ? 1 : -1;
    const absDx = Math.abs(endX - startX);
    const totalDy = endY - startY;
    let err = totalDy - absDx;
    let x = startX;
    let y = startY;
    let runX = x;
    let runY = y;
    for (let i = 0; i <= totalDy; i++) {
      if (x !== runX) {
        ctx.fillRect(runX - half, runY - half, th, (y - runY) + th - 1);
        runX = x;
        runY = y;
      }
      if (i === totalDy) {
        ctx.fillRect(runX - half, runY - half, th, (y - runY) + th);
        break;
      }
      err -= absDx * 2;
      if (err < 0) {
        x += stepX;
        err += totalDy * 2;
      }
      y += 1;
    }
  }
}

/** Crisp pixel-stepped dashed line for shrink ring borders & laser locks. */
export function drawPixelDashedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  dash = 5,
  gap = 4,
  thickness = 2,
  color?: string
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  if (color) ctx.fillStyle = color;
  const ux = dx / dist;
  const uy = dy / dist;
  const stride = dash + gap;
  for (let d = 0; d < dist; d += stride) {
    const end = Math.min(dist, d + dash);
    drawPixelLine(ctx, x0 + ux * d, y0 + uy * d, x0 + ux * end, y0 + uy * end, thickness);
  }
}

/**
 * Tapered pixel-art crescent slash wave (Capcom / JUS / Guilty Gear style).
 * Drawn strictly with integer rectangles along the arc — thick in the center,
 * razor-sharp tips, bright white inner core.
 */
export function drawPixelSlashArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAng: number,
  endAng: number,
  maxThick: number,
  outerColor: string,
  coreColor: string,
  facing = 1
): void {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const steps = Math.max(12, Math.round(Math.abs(endAng - startAng) * radius * 1.15));
  // Outer colored crescent body
  ctx.fillStyle = outerColor;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const taper = Math.sin(u * Math.PI); // 0 at tips, 1 at center
    const th = Math.max(1, Math.round(maxThick * taper));
    const ang = startAng + (endAng - startAng) * u;
    const px = Math.round(icx + Math.cos(ang) * radius * facing);
    const py = Math.round(icy + Math.sin(ang) * radius);
    const half = Math.floor(th / 2);
    ctx.fillRect(px - half, py - half, th, th);
  }
  // Inner hot core offset slightly toward leading edge
  ctx.fillStyle = coreColor;
  const coreR = radius + Math.max(1, maxThick * 0.22);
  for (let i = 2; i <= steps - 2; i++) {
    const u = i / steps;
    const taper = Math.sin(u * Math.PI);
    const th = Math.max(1, Math.round(maxThick * 0.42 * taper));
    const ang = startAng + (endAng - startAng) * u;
    const px = Math.round(icx + Math.cos(ang) * coreR * facing);
    const py = Math.round(icy + Math.sin(ang) * coreR);
    const half = Math.floor(th / 2);
    ctx.fillRect(px - half, py - half, th, th);
  }
}

/** Crisp 4-point arcade anime hit-spark star burst! */
export function drawPixelStarBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  coreColor: string,
  tipColor: string,
  diagonal = false
): void {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const r = Math.max(3, Math.round(outerR));
  const core = Math.max(2, Math.round(r * 0.34));
  // Colored outer spikes
  ctx.fillStyle = tipColor;
  ctx.fillRect(ix - r, iy - 1, r * 2 + 1, 2);
  ctx.fillRect(ix - 1, iy - r, 2, r * 2 + 1);
  if (diagonal) {
    const dr = Math.round(r * 0.62);
    for (let k = -dr; k <= dr; k++) {
      ctx.fillRect(ix + k, iy + k, 1, 1);
      ctx.fillRect(ix + k, iy - k, 1, 1);
    }
  }
  // Tapered mid-shoulders
  const mid = Math.max(2, Math.round(r * 0.48));
  ctx.fillRect(ix - mid, iy - 2, mid * 2 + 1, 4);
  ctx.fillRect(ix - 2, iy - mid, 4, mid * 2 + 1);
  // Crisp white-hot center diamond
  ctx.fillStyle = coreColor;
  ctx.fillRect(ix - core, iy - 1, core * 2 + 1, 2);
  ctx.fillRect(ix - 1, iy - core, 2, core * 2 + 1);
  ctx.fillRect(ix - 1, iy - 1, 3, 3);
}

/** Multi-band pixel-art energy sphere (ki blasts, Kamehameha charge, Rasengan, Hollow Purple). */
export function drawPixelEnergyOrb(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  outerColor: string,
  coreColor: string,
  time = 0,
  sparkle = true
): void {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const r = Math.max(2, Math.round(radius));
  fillPixelCircle(ctx, ix, iy, r, outerColor);
  fillPixelCircle(ctx, ix, iy, Math.max(1, Math.round(r * 0.62)), coreColor);
  if (sparkle && r >= 5) {
    ctx.fillStyle = coreColor;
    for (let i = 0; i < 4; i++) {
      const a = time * 14 + i * (Math.PI / 2);
      const sx = Math.round(ix + Math.cos(a) * (r + 2));
      const sy = Math.round(iy + Math.sin(a) * (r + 2));
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
}

/** Stepped pixel-art jagged lightning bolt between two points. */
export function drawPixelLightning(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segments: number,
  jitter: number,
  color: string,
  thickness = 1,
  seed = 0
): void {
  let px = Math.round(x0);
  let py = Math.round(y0);
  ctx.fillStyle = color;
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const tx = i === segments ? x1 : x0 + (x1 - x0) * t + Math.sin(seed * 17.3 + i * 31.7) * jitter;
    const ty = i === segments ? y1 : y0 + (y1 - y0) * t + Math.cos(seed * 11.1 + i * 23.9) * (jitter * 0.4);
    drawPixelLine(ctx, px, py, tx, ty, thickness);
    px = Math.round(tx);
    py = Math.round(ty);
  }
}

/** Pixel-art clustered dust puff (two stepped blocky circles with crisp rim). */
export function drawPixelDustPuff(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  highlight?: string
): void {
  const r = Math.max(2, Math.round(radius));
  fillPixelCircle(ctx, cx, cy, r, color);
  fillPixelCircle(ctx, cx - Math.round(r * 0.65), cy + Math.round(r * 0.2), Math.max(1, Math.round(r * 0.62)), color);
  if (highlight && r >= 3) {
    ctx.fillStyle = highlight;
    ctx.fillRect(Math.round(cx - r * 0.5), Math.round(cy - r * 0.7), Math.max(2, Math.round(r * 0.8)), 2);
  }
}

/**
 * Tapered, flickering pixel-art DBZ/JUS flame aura tongues (zero boxy skyline!).
 * Draws curved rising ki licks narrowing cleanly upward with sinusoidal sway.
 */
export function drawPixelAuraFlames(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  scale: number,
  outerColor: string,
  coreColor: string,
  time: number
): void {
  const ix = Math.round(cx);
  const iy = Math.round(footY);
  const maxH = Math.max(30, Math.round(54 * scale));
  const halfW = Math.max(12, Math.round(21 * scale));

  // Tapered teardrop outer aura shell rising in 3px horizontal pixel slices
  ctx.fillStyle = outerColor;
  for (let row = 0; row < maxH; row += 2) {
    const t = row / maxH; // 0 feet .. 1 flame tip
    const baseEnv = Math.sin(Math.pow(1 - t, 0.72) * Math.PI * 0.5);
    const flicker = Math.sin(t * 14 - time * 24) * 3.2 * t * scale;
    const sway = Math.round(Math.sin(t * 6 - time * 16) * 2.5 * t * scale);
    const rw = Math.max(2, Math.round(halfW * (baseEnv * (1 - t * 0.18)) + flicker * 0.4));
    ctx.fillRect(ix - rw + sway, iy - row - 2, rw * 2, 2);
  }

  // 4 flanking flickering side flame spikes curving upward
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const spikeH = Math.round((24 + k * 14) * scale + Math.sin(time * 28 + k * 2 + side) * 5 * scale);
      const baseX = ix + side * Math.round((halfW * (k === 0 ? 0.9 : 0.58)));
      for (let row = 0; row < spikeH; row += 2) {
        const u = row / spikeH;
        const sw = Math.max(1, Math.round((1 - u) * (4 - k * 0.5) * scale));
        const ox = Math.round(-side * u * 5 * scale + Math.sin(time * 22 + row * 0.2) * 1.2);
        ctx.fillRect(baseX + ox - sw, iy - row - 2, sw * 2, 2);
      }
    }
  }

  // Bright inner core flame
  ctx.fillStyle = coreColor;
  const coreH = Math.round(maxH * 0.72);
  const coreW = Math.round(halfW * 0.58);
  for (let row = 0; row < coreH; row += 2) {
    const t = row / coreH;
    const env = Math.sin(Math.pow(1 - t, 0.78) * Math.PI * 0.5);
    const sway = Math.round(Math.sin(t * 7 - time * 20) * 1.8 * t * scale);
    const rw = Math.max(1, Math.round(coreW * env));
    ctx.fillRect(ix - rw + sway, iy - row - 2, rw * 2, 2);
  }
}
