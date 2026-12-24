import {
  drawPixelLine,
  drawPixelSlashArc,
  drawPixelStarBurst,
  fillPixelCircle,
  strokePixelEllipse,
} from './pixelVfx';

export type SakugaStyle =
  | 'water'
  | 'sun'
  | 'haki'
  | 'asura'
  | 'getsuga'
  | 'chidori'
  | 'kurama'
  | 'ki_gold'
  | 'ki_blue'
  | 'void'
  | 'shrine'
  | 'wind'
  | 'serious';

export interface SakugaPalette {
  ink: string;
  outer: string;
  mid: string;
  core: string;
  accent: string;
}

export const SAKUGA_PALETTES: Record<SakugaStyle, SakugaPalette> = {
  water:   { ink: '#061529', outer: '#0369a1', mid: '#38bdf8', core: '#f0f9ff', accent: '#bae6fd' },
  sun:     { ink: '#290a04', outer: '#b91c1c', mid: '#f97316', core: '#fef9c3', accent: '#fde047' },
  haki:    { ink: '#09090b', outer: '#7f1d1d', mid: '#dc2626', core: '#fef2f2', accent: '#09090b' },
  asura:   { ink: '#062018', outer: '#047857', mid: '#10b981', core: '#ecfdf5', accent: '#a78bfa' },
  getsuga: { ink: '#09090b', outer: '#991b1b', mid: '#ef4444', core: '#fef2f2', accent: '#1e1b4b' },
  chidori: { ink: '#0f172a', outer: '#1d4ed8', mid: '#38bdf8', core: '#ffffff', accent: '#c084fc' },
  kurama:  { ink: '#2b0d02', outer: '#c2410c', mid: '#fb923c', core: '#fef08a', accent: '#ffffff' },
  ki_gold: { ink: '#2e1a02', outer: '#ca8a04', mid: '#facc15', core: '#ffffff', accent: '#fef08a' },
  ki_blue: { ink: '#071c36', outer: '#0284c7', mid: '#38bdf8', core: '#ffffff', accent: '#7dd3fc' },
  void:    { ink: '#12052b', outer: '#6d28d9', mid: '#38bdf8', core: '#ffffff', accent: '#e879f9' },
  shrine:  { ink: '#180509', outer: '#881337', mid: '#fb7185', core: '#ffffff', accent: '#09090b' },
  wind:    { ink: '#0f172a', outer: '#475569', mid: '#cbd5e1', core: '#ffffff', accent: '#38bdf8' },
  serious: { ink: '#09090b', outer: '#b91c1c', mid: '#f8fafc', core: '#ffffff', accent: '#fde047' },
};

export function getFighterSakugaStyle(id: string, transformed: boolean): SakugaStyle {
  switch (id) {
    case 'tanjiro': return transformed ? 'sun' : 'water';
    case 'luffy': return 'haki';
    case 'zoro': return 'asura';
    case 'ichigo': return 'getsuga';
    case 'sasuke': return 'chidori';
    case 'naruto': return 'kurama';
    case 'goku': return transformed ? 'ki_gold' : 'ki_blue';
    case 'vegeta': return transformed ? 'ki_blue' : 'ki_gold';
    case 'gojo': return 'void';
    case 'sukuna': return 'shrine';
    case 'levi': return 'wind';
    case 'saitama': return 'serious';
    default: return 'ki_gold';
  }
}

export interface HakiBolt {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  style: SakugaStyle;
  thickness: number;
  seed: number;
  life: number;
  maxLife: number;
}

export interface WarpLink {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  color: string;
  core: string;
  life: number;
  maxLife: number;
}

export interface SakugaEmber {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  core: string;
  size: number;
  shape: 'flame' | 'drop' | 'spark' | 'ink';
  life: number;
  maxLife: number;
}

export interface GroundTrench {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  outerColor: string;
  innerColor: string;
  life: number;
  maxLife: number;
}

export interface FirePillar {
  x: number;
  y: number;
  radius: number;
  height: number;
  outerColor: string;
  midColor: string;
  coreColor: string;
  life: number;
  maxLife: number;
}

export interface WaterWheelAura {
  ownerUid: string;
  colorOuter: string;
  colorMid: string;
  colorCore: string;
  ink: string;
  radius: number;
  spinSpeed: number;
  life: number;
  maxLife: number;
}

/**
 * Draw Tanjiro's iconic 360° spinning ukiyo-e Water Wheel / Clear Blue Sky solar halo ring!
 * Wraps directly around the somersaulting fighter as they spin through the air.
 */
export function drawSpinningWheelAura(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  radius: number,
  angle: number,
  ink: string,
  outer: string,
  mid: string,
  core: string,
  progress: number
): void {
  const cx = Math.round(sx);
  const cy = Math.round(sy);
  const r = Math.round(radius);
  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 1.4);
  // Crisp outer ink wheel rim -> saturated wave ring -> bright inner core ring
  strokePixelEllipse(ctx, cx, cy, r + 3, r + 3, 4, ink);
  strokePixelEllipse(ctx, cx, cy, r + 1, r + 1, 5, outer);
  strokePixelEllipse(ctx, cx, cy, r - 1, r - 1, 3, mid);
  strokePixelEllipse(ctx, cx, cy, r - 3, r - 3, 1, core);

  // Rotating ukiyo-e wave crests / solar flame tongues spiraling around the ring!
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a0 = angle + (i / spokes) * Math.PI * 2;
    const a1 = a0 + 0.42;
    const x0 = cx + Math.cos(a0) * (r + 1);
    const y0 = cy + Math.sin(a0) * (r + 1);
    const x1 = cx + Math.cos(a1) * (r + 8);
    const y1 = cy + Math.sin(a1) * (r + 8);
    drawPixelLine(ctx, x0, y0, x1, y1, 4, ink);
    drawPixelLine(ctx, x0, y0, x1, y1, 2, i % 2 === 0 ? core : mid);
    fillPixelCircle(ctx, x1, y1, 2, core);
  }
  ctx.restore();
}

/**
 * Draw Sukuna's colossal vertical Divine Flame (Fuga) / roaring inferno pillar!
 */
export function drawFirePillar(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  p: FirePillar,
  elapsed: number
): void {
  const ratio = Math.max(0, p.life / p.maxLife);
  const w = Math.round(p.radius * 2 * (0.45 + 0.55 * Math.sin(Math.min(1, (1 - ratio) * 3.5) * Math.PI * 0.5)) * (0.65 + 0.35 * ratio));
  const h = Math.round(p.height * (0.55 + 0.45 * Math.min(1, (1 - ratio) * 6)));
  const cx = Math.round(sx);
  const gy = Math.round(groundY);
  const left = cx - Math.round(w / 2);

  ctx.save();
  ctx.globalAlpha = Math.min(1, ratio * 1.5);
  // Dark ink edge framing column so the fiery inferno pops violently off any sky
  ctx.fillStyle = '#180509';
  ctx.fillRect(left - 3, gy - h, w + 6, h + 4);
  // Outer crimson flame column with jagged stepped pulsing edges
  ctx.fillStyle = p.outerColor;
  ctx.fillRect(left, gy - h, w, h + 2);
  for (let y = gy - 8; y > gy - h; y -= 14) {
    const wave = Math.round(Math.sin(elapsed * 26 + y * 0.09) * 8);
    ctx.fillRect(left - 6 + wave, y - 6, w + 12, 8);
  }
  // Swirling molten orange mid-column
  const mw = Math.max(6, Math.round(w * 0.66));
  ctx.fillStyle = p.midColor;
  ctx.fillRect(cx - Math.round(mw / 2), gy - h, mw, h);
  // White-yellow furnace core
  const cw = Math.max(3, Math.round(w * 0.34));
  ctx.fillStyle = p.coreColor;
  ctx.fillRect(cx - Math.round(cw / 2), gy - h, cw, h);

  // Horizontal swirling flame pressure collars climbing up the pillar!
  for (let k = 0; k < 4; k++) {
    const ry = gy - Math.round(((elapsed * 260 + k * (h / 4)) % Math.max(40, h)));
    strokePixelEllipse(ctx, cx, ry, Math.round(w * 0.72), 9, 2, p.coreColor);
  }
  // Molten dome base shock ring
  fillPixelCircle(ctx, cx, gy - 6, Math.round(w * 0.68), p.outerColor);
  fillPixelCircle(ctx, cx, gy - 6, Math.round(w * 0.42), p.coreColor);
  ctx.restore();
}

/**
 * Draw Zoro's spiraling emerald 1080 Pound Phoenix tornado blade wave!
 */
export function drawPhoenixCyclone(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  radius: number,
  elapsed: number,
  color: string,
  secondary: string
): void {
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const yOff = (k - 1) * 10;
    const xWave = Math.round(Math.sin(elapsed * 32 + k * 2.1) * 4);
    const rw = Math.round(radius * (0.65 + (k === 1 ? 0.35 : 0.1)));
    strokePixelEllipse(ctx, sx + xWave, sy + yOff, rw + 2, 7, 3, '#062018');
    strokePixelEllipse(ctx, sx + xWave, sy + yOff, rw, 5, 2, k === 1 ? color : secondary);
  }
  drawPixelSlashArc(ctx, sx + 4, sy, radius * 1.15, -1.15, 1.15, 6, '#062018', color, 1);
  drawPixelSlashArc(ctx, sx + 4, sy, radius * 1.15, -1.05, 1.05, 3, color, '#ecfdf5', 1);
  ctx.restore();
}

/** Deterministic integer-snapped jagged lightning polyline points (crisp at 60fps!) */
function buildJaggedPath(
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  segs: number,
  amp: number,
  seed: number
): Array<[number, number]> {
  const dx = sx1 - sx0;
  const dy = sy1 - sy0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const pts: Array<[number, number]> = [[Math.round(sx0), Math.round(sy0)]];
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const wave = Math.sin(seed * 19.3 + i * 7.91) * 0.65 + Math.cos(seed * 31.7 + i * 13.13) * 0.35;
    const envelope = Math.sin(t * Math.PI);
    const off = wave * amp * envelope;
    pts.push([Math.round(sx0 + dx * t + nx * off), Math.round(sy0 + dy * t + ny * off)]);
  }
  pts.push([Math.round(sx1), Math.round(sy1)]);
  return pts;
}

/**
 * Draw Conqueror's Haki / Elemental sky-splitting lightning bolt:
 * Thick dark ink silhouette -> vivid elemental rim -> razor core (pure One Piece Wano!)
 */
export function drawSakugaBolt(
  ctx: CanvasRenderingContext2D,
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  style: SakugaStyle,
  thickness: number,
  seed: number,
  alpha: number
): void {
  const pal = SAKUGA_PALETTES[style];
  const pts = buildJaggedPath(sx0, sy0, sx1, sy1, 8, Math.max(8, thickness * 4.5), seed);
  const wInk = Math.max(3, Math.round(thickness + 3));
  const wMid = Math.max(2, Math.round(thickness + 1));
  const wCore = Math.max(1, Math.round(thickness * 0.52));

  ctx.save();
  ctx.globalAlpha = alpha;
  // Pass 1: thick anime ink silhouette (makes crimson/black Haki pop off any bright sky!)
  for (let i = 0; i < pts.length - 1; i++) {
    drawPixelLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], wInk, style === 'haki' ? '#09090b' : pal.ink);
  }
  // Pass 2: saturated elemental glow band
  for (let i = 0; i < pts.length - 1; i++) {
    drawPixelLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], wMid, pal.mid);
  }
  // Pass 3: iconic inner black Haki core OR white-hot electric core
  const innerCol = style === 'haki' ? '#09090b' : pal.core;
  for (let i = 0; i < pts.length - 1; i++) {
    drawPixelLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], wCore, innerCol);
  }
  // Secondary side fork at midpoint!
  const mid = pts[Math.floor(pts.length * 0.5)];
  const forkX = mid[0] + Math.round(Math.cos(seed * 11.4) * 28);
  const forkY = mid[1] + Math.round(Math.sin(seed * 8.2) * 24);
  const forkPts = buildJaggedPath(mid[0], mid[1], forkX, forkY, 4, 7, seed + 4.1);
  for (let i = 0; i < forkPts.length - 1; i++) {
    drawPixelLine(ctx, forkPts[i][0], forkPts[i][1], forkPts[i + 1][0], forkPts[i + 1][1], Math.max(2, wMid - 1), pal.mid);
    drawPixelLine(ctx, forkPts[i][0], forkPts[i][1], forkPts[i + 1][0], forkPts[i + 1][1], 1, innerCol);
  }
  ctx.restore();
}

/**
 * Draw ufotable Demon Slayer-grade multi-layered breathing/aura ribbon dragon!
 * Features dark ukiyo-e outer ink edge, sweeping tapered sine body, cresting white
 * wave foam curls / blazing flame tongues, and razor tip flare!
 */
export function drawUfotableRibbon(
  ctx: CanvasRenderingContext2D,
  headSx: number,
  headSy: number,
  facing: 1 | -1,
  style: SakugaStyle,
  phase: number,
  progress: number, // 0..1 alive ratio (1 = fresh burst, 0 = fading tail)
  elapsed: number,
  scale = 1
): void {
  const pal = SAKUGA_PALETTES[style];
  const segs = 14;
  const span = 8.5 * scale;
  const pts: Array<[number, number]> = [];
  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    const wave = Math.sin(s * 0.62 - elapsed * 22 + phase) * (13 + t * 8) * scale;
    const curl = Math.cos(s * 0.35 + phase) * 5 * scale;
    pts.push([
      Math.round(headSx - facing * s * span + curl),
      Math.round(headSy + wave),
    ]);
  }

  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 1.45);

  // Layer 1: Inked ukiyo-e outer silhouette (gives real drawn anime punch!)
  for (let i = 0; i < segs; i++) {
    const taper = (1 - i / segs) * progress;
    const w = Math.max(3, Math.round((13 * taper + 2) * scale));
    drawPixelLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, pal.ink);
  }
  // Layer 2: Deep outer pigment (indigo wave / crimson flame / dark emerald wind)
  for (let i = 0; i < segs; i++) {
    const taper = (1 - i / segs) * progress;
    const w = Math.max(2, Math.round((10 * taper + 1) * scale));
    drawPixelLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, pal.outer);
  }
  // Layer 3: Vibrant middle stream (bright cyan / glowing orange / Haki red)
  for (let i = 0; i < segs; i++) {
    const taper = (1 - i / segs) * progress;
    const w = Math.max(1, Math.round(6.5 * taper * scale));
    drawPixelLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, pal.mid);
  }
  // Layer 4: White cresting ukiyo-e foam / blazing inner core ribbon + curling wave spikes!
  for (let i = 0; i < segs - 1; i++) {
    const taper = (1 - i / segs) * progress;
    drawPixelLine(ctx, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, Math.max(1, Math.round(2.4 * taper)), pal.core);
    if (i % 2 === 0 && i < 10) {
      const crestDir = i % 4 === 0 ? -1 : 1;
      const cx = pts[i][0] + facing * 3;
      const cy = pts[i][1] + crestDir * Math.round((6 + taper * 6) * scale);
      fillPixelCircle(ctx, cx, cy, Math.max(1, Math.round(2.5 * taper)), pal.ink);
      fillPixelCircle(ctx, cx, cy, Math.max(1, Math.round(1.6 * taper)), i % 4 === 0 ? pal.core : pal.accent);
    }
  }
  // Dramatic sweeping crest flare right at the dragon/blade head!
  if (progress > 0.25) {
    drawPixelStarBurst(ctx, pts[0][0], pts[0][1], Math.round(14 * progress * scale), pal.core, pal.mid, progress > 0.55);
  }
  ctx.restore();
}

/**
 * Draw ink-edged multi-band Sakuga crescent slash (never a flat single-color arc!)
 */
export function drawSakugaSlashWave(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAng: number,
  endAng: number,
  thickness: number,
  style: SakugaStyle,
  facing: 1 | -1,
  progress: number
): void {
  const pal = SAKUGA_PALETTES[style];
  const sweepR = Math.round(radius * (1.26 - progress * 0.26));
  const tOut = Math.max(3, Math.round((thickness + 3) * progress));
  const tMid = Math.max(2, Math.round(thickness * progress));

  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 1.4);
  // Crisp outer black ink silhouette behind slash so it pops against bright skies & beams!
  drawPixelSlashArc(ctx, cx, cy, sweepR, startAng, endAng, tOut, pal.ink, pal.outer, facing);
  // Vivid layered blade crescent!
  drawPixelSlashArc(ctx, cx, cy, sweepR, startAng, endAng, tMid, pal.mid, pal.core, facing);
  // Sharp trailing accent echo arc!
  drawPixelSlashArc(ctx, cx - facing * 5, cy + 1, Math.round(sweepR * 0.84), startAng + 0.14, endAng - 0.14, Math.max(1, Math.round(tMid * 0.48)), pal.accent, pal.core, facing);
  // Tip impact starburst flare sweeping along leading edge!
  if (progress > 0.3) {
    const tipAng = endAng - (endAng - startAng) * 0.15;
    const tx = cx + Math.cos(tipAng) * sweepR * facing;
    const ty = cy + Math.sin(tipAng) * sweepR;
    drawPixelStarBurst(ctx, tx, ty, Math.round((5 + thickness * 1.2) * progress), pal.core, pal.mid, true);
  }
  ctx.restore();
}

/**
 * Draw crisp directional warp-streak connecting origin -> destination so EVERY
 * teleport / Shunpo / IT / Oni Giri / Amenotejikara / Air Vanish reads 100% logically!
 */
export function drawWarpLink(
  ctx: CanvasRenderingContext2D,
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  color: string,
  core: string,
  progress: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = progress * 0.92;
  const th = Math.max(1, Math.round(4 * progress));
  drawPixelLine(ctx, sx0, sy0, sx1, sy1, th + 2, color);
  drawPixelLine(ctx, sx0, sy0, sx1, sy1, Math.max(1, th - 1), core);
  // Parallel wind-shear companion streaks!
  drawPixelLine(ctx, sx0, sy0 - 7, sx1, sy1 - 7, 1, core);
  drawPixelLine(ctx, sx0, sy0 + 7, sx1, sy1 + 7, 1, color);
  // Origin diamond vanish snap
  drawPixelStarBurst(ctx, sx0, sy0, Math.round(9 * progress), '#ffffff', color, false);
  ctx.restore();
}

/**
 * Draw high-impact ink-outlined expanding ground shockwave trench (One Piece / DBZ heavy feel!)
 */
export function drawGroundTrench(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  radius: number,
  outerColor: string,
  innerColor: string,
  progress: number
): void {
  const rx = Math.round(radius);
  const ry = Math.max(3, Math.round(radius * 0.34));
  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 1.3);
  strokePixelEllipse(ctx, sx, sy, rx + 2, ry + 1, Math.max(2, Math.round(4 * progress)), '#09090b');
  strokePixelEllipse(ctx, sx, sy, rx, ry, Math.max(1, Math.round(2.8 * progress)), outerColor);
  if (progress > 0.35) {
    strokePixelEllipse(ctx, sx, sy, Math.round(rx * 0.7), Math.round(ry * 0.7), 1, innerColor);
  }
  ctx.restore();
}

/**
 * Draw stylized Sakuga ember / water droplet / diamond spark / Haki ink fleck!
 */
export function drawSakugaEmber(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  e: SakugaEmber,
  scale: number
): void {
  const a = Math.max(0, Math.min(1, e.life / e.maxLife));
  const ix = Math.round(sx);
  const iy = Math.round(sy);
  const sz = Math.max(1, Math.round(e.size * scale));
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 1.3);
  if (e.shape === 'ink') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(ix - sz, iy - Math.max(1, sz - 1), sz * 2, sz);
    ctx.fillStyle = e.color;
    ctx.fillRect(ix - Math.max(1, sz - 1), iy, sz, 1);
  } else if (e.shape === 'drop') {
    ctx.fillStyle = '#061529';
    ctx.fillRect(ix - sz, iy - sz, sz * 2 + 1, sz * 2 + 1);
    ctx.fillStyle = e.color;
    ctx.fillRect(ix - sz + 1, iy - sz + 1, sz * 2 - 1, sz * 2 - 1);
    ctx.fillStyle = e.core;
    ctx.fillRect(ix, iy - sz + 1, 1, 1);
  } else if (e.shape === 'flame') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = e.color;
    ctx.fillRect(ix - sz, iy - sz, sz * 2, sz * 2);
    ctx.fillStyle = e.core;
    ctx.fillRect(ix - Math.max(0, sz - 1), iy - sz - 1, Math.max(1, sz), Math.max(1, sz));
  } else {
    ctx.globalCompositeOperation = 'lighter';
    drawPixelStarBurst(ctx, ix, iy, sz * 2, e.core, e.color, a > 0.6);
  }
  ctx.restore();
}

/**
 * 2-stage Demon Slayer / One Piece Wano Sakuga Impact Frame!
 * Stage 1 (fresh): Stark black/accent hand-inked lightning fissure across the center + radial wedges!
 * Stage 2 (decaying): Inverted crisp flash starburst + double shock rings!
 */
export function drawSakugaImpactFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ix: number,
  iy: number,
  invert: boolean,
  style: SakugaStyle,
  elapsed: number,
  remainingRatio: number
): void {
  const pal = SAKUGA_PALETTES[style];
  const fg = invert ? '#000000' : '#ffffff';
  const accent = invert ? pal.mid : pal.ink;

  ctx.save();
  // Stage-1 bold angled elemental crack across the whole frame!
  if (remainingRatio > 0.45) {
    const diagAng = 0.28 + Math.sin(elapsed * 41) * 0.14;
    const dx = Math.cos(diagAng) * w * 0.72;
    const dy = Math.sin(diagAng) * w * 0.72;
    drawSakugaBolt(ctx, ix - dx, iy - dy, ix + dx, iy + dy, style, 6, elapsed * 13, 0.96);
    drawSakugaBolt(ctx, ix + dy * 0.6, iy - dx * 0.5, ix - dy * 0.6, iy + dx * 0.5, style, 3, elapsed * 17 + 2, 0.85);
  }

  // Hand-inked sharp radial speed wedges centered cleanly on the collision point!
  ctx.fillStyle = fg;
  for (let i = 0; i < 32; i++) {
    const ang = (i / 32) * Math.PI * 2 + elapsed * 28;
    const inner = 26 + (i % 4) * 14;
    const outer = Math.max(w, h) * 1.15;
    const halfW = i % 4 === 0 ? 0.056 : i % 2 === 0 ? 0.028 : 0.015;
    ctx.beginPath();
    ctx.moveTo(Math.round(ix + Math.cos(ang - halfW) * inner), Math.round(iy + Math.sin(ang - halfW) * inner));
    ctx.lineTo(Math.round(ix + Math.cos(ang) * outer), Math.round(iy + Math.sin(ang) * outer));
    ctx.lineTo(Math.round(ix + Math.cos(ang + halfW) * inner), Math.round(iy + Math.sin(ang + halfW) * inner));
    ctx.closePath();
    ctx.fill();
  }

  // Crisp double impact rings + star flare right at the knuckle/blade point!
  strokePixelEllipse(ctx, ix, iy, 28, 28, 4, accent);
  strokePixelEllipse(ctx, ix, iy, 48, 30, 2, pal.mid);
  drawPixelStarBurst(ctx, ix, iy, 42, '#ffffff', pal.mid, true);
  ctx.restore();
}
