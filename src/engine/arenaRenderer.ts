import type { ArenaDef, ArenaId } from '../types';
import {
  drawPixelDashedLine,
  drawPixelLine,
  fillPixelCircle,
  fillPixelEllipse,
  strokePixelEllipse,
} from './pixelVfx';

export const VIRTUAL_W = 640;
export const VIRTUAL_H = 360;

export const STAGE_HALF_X = 228;
export const STAGE_HALF_Y = 68;
export const STAGE_CENTER_X = 320;
export const STAGE_CENTER_Y = 248;

// Must match scripts/pack_arenas.py pre-baked perspective floor projection
const PROJ_ORIGIN_X = 63;
const PROJ_ORIGIN_Y = 198;
const PROJ_W = 514;
const PROJ_H = 100;
const SKY_W = 704;
const SKY_BLEED = (SKY_W - VIRTUAL_W) / 2; // 32px left & right bleed for camX parallax

const ARENA_IDS: ArenaId[] = [
  'floating_dojo',
  'tournament_ring',
  'shibuya_night',
  'volcanic_rift',
  'infinite_void',
];

interface ArenaAssets {
  sky: HTMLImageElement;
  floor: HTMLImageElement;
  skyReady: boolean;
  floorReady: boolean;
}

const arenaCache = new Map<ArenaId, ArenaAssets>();
let preloaded = false;

function ensureArenaAssets(id: ArenaId): ArenaAssets {
  const existing = arenaCache.get(id);
  if (existing) return existing;
  const sky = new Image();
  const floor = new Image();
  const entry: ArenaAssets = { sky, floor, skyReady: false, floorReady: false };
  sky.onload = () => {
    entry.skyReady = sky.naturalWidth > 0;
  };
  floor.onload = () => {
    entry.floorReady = floor.naturalWidth > 0;
  };
  sky.src = `/arenas/${id}_sky.png`;
  floor.src = `/arenas/${id}_floor.png`;
  arenaCache.set(id, entry);
  return entry;
}

export function preloadAllArenas(): void {
  if (preloaded) return;
  preloaded = true;
  for (const id of ARENA_IDS) {
    ensureArenaAssets(id);
  }
}

export interface ProjectedPoint {
  sx: number;
  sy: number;
  scale: number;
  groundY: number;
}

export function project(x: number, y: number, z = 0): ProjectedPoint {
  const depthT = (y + STAGE_HALF_Y) / (STAGE_HALF_Y * 2); // 0 back .. 1 front
  const scale = 0.84 + depthT * 0.28;
  const sx = STAGE_CENTER_X + x * scale;
  const groundY = STAGE_CENTER_Y + y * 0.72;
  return {
    sx,
    sy: groundY - z * (0.92 + depthT * 0.14),
    scale,
    groundY,
  };
}

export interface FloorDecal {
  x: number;
  y: number;
  kind: 'crater' | 'scorch' | 'slash' | 'crack';
  radius: number;
  color: string;
  alpha: number;
}

interface WeatherDrop {
  x: number;
  y: number;
  speed: number;
  size: number;
  drift: number;
  color: string;
}

export class ArenaRenderer {
  private weather: WeatherDrop[] = [];
  private activeWeather: ArenaDef['weather'] = 'none';
  private decals: FloorDecal[] = [];

  public resetDecals(): void {
    this.decals = [];
  }

  public addDecal(decal: FloorDecal): void {
    this.decals.push(decal);
    if (this.decals.length > 85) {
      this.decals.shift();
    }
  }

  private ensureWeather(arena: ArenaDef): void {
    if (this.activeWeather === arena.weather && this.weather.length > 0) return;
    this.activeWeather = arena.weather;
    this.weather = [];
    const count =
      arena.weather === 'rain' ? 95 : arena.weather === 'stars' ? 56 : arena.weather === 'none' ? 0 : 40;
    for (let i = 0; i < count; i++) {
      this.weather.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * VIRTUAL_H,
        speed:
          arena.weather === 'rain'
            ? 320 + Math.random() * 140
            : arena.weather === 'embers'
            ? -50 - Math.random() * 36
            : arena.weather === 'stars'
            ? 10 + Math.random() * 14
            : 28 + Math.random() * 22,
        size: arena.weather === 'rain' ? 1 : arena.weather === 'petals' ? 3 : Math.random() > 0.55 ? 2 : 1,
        drift: arena.weather === 'rain' ? -62 : arena.weather === 'petals' ? -30 : (Math.random() - 0.5) * 18,
        color:
          arena.weather === 'rain'
            ? '#7dd3fc'
            : arena.weather === 'embers'
            ? Math.random() > 0.4
              ? '#fb923c'
              : '#fde047'
            : arena.weather === 'petals'
            ? Math.random() > 0.5
              ? '#fda4af'
              : '#fed7aa'
            : Math.random() > 0.5
            ? '#e0f2fe'
            : '#c4b5fd',
      });
    }
  }

  public updateWeather(arena: ArenaDef, dt: number): void {
    this.ensureWeather(arena);
    for (const w of this.weather) {
      w.x += w.drift * dt;
      w.y += w.speed * dt;
      if (w.y > VIRTUAL_H + 10) {
        w.y = -10;
        w.x = Math.random() * (VIRTUAL_W + 80);
      } else if (w.y < -14) {
        w.y = VIRTUAL_H + 8;
        w.x = Math.random() * VIRTUAL_W;
      }
      if (w.x < -14) w.x = VIRTUAL_W + 8;
      if (w.x > VIRTUAL_W + 14) w.x = -8;
    }
  }

  // Far parallax pixel-art sky layer (drawn BEFORE camera zoom/pan for authentic 2.5D depth!)
  public drawSkyParallax(
    ctx: CanvasRenderingContext2D,
    arena: ArenaDef,
    time: number,
    camX: number,
    domainTint: { kind: string; intensity: number } | null,
    skySplit: number
  ): void {
    ctx.imageSmoothingEnabled = false;
    const assets = ensureArenaAssets(arena.id);
    const shiftX = Math.max(-SKY_BLEED, Math.min(SKY_BLEED, Math.round(-camX * 0.14)));

    if (assets.skyReady) {
      ctx.drawImage(assets.sky, -SKY_BLEED + shiftX, 0, SKY_W, VIRTUAL_H);
    } else {
      // Lightweight fallback gradient bands only while image streams in
      const bands = 12;
      for (let i = 0; i < bands; i++) {
        const t = i / (bands - 1);
        const y = Math.floor(t * 230);
        ctx.fillStyle =
          t < 0.5
            ? lerpColor(arena.skyTop, arena.skyMid, t / 0.5)
            : lerpColor(arena.skyMid, arena.skyBottom, (t - 0.5) / 0.5);
        ctx.fillRect(0, y, VIRTUAL_W, Math.ceil(230 / bands) + 2);
      }
      ctx.fillStyle = arena.platformFaceDark;
      ctx.fillRect(0, 230, VIRTUAL_W, VIRTUAL_H - 230);
    }

    // Subtle living pixel-art atmospheric motion overlays so every backdrop feels alive!
    this.drawSkyAtmosphere(ctx, arena.id, time, shiftX);

    // Gentle readability scrim right behind fighter silhouette band on dark arenas
    if (arena.id === 'shibuya_night') {
      ctx.save();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
      ctx.fillRect(0, 138, VIRTUAL_W, 74);
      ctx.restore();
    }

    // Domain expansion dramatic pixel-art sky takeover!
    if (domainTint && domainTint.intensity > 0.01) {
      this.drawDomainSky(ctx, domainTint.kind, domainTint.intensity, time);
    }

    // Saitama Serious Punch sky-splitting rift (crisp integer pixels!)
    if (skySplit > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, skySplit);
      const riftH = Math.max(8, Math.round(28 * Math.min(1, skySplit * 1.4)));
      ctx.fillStyle = '#09090b';
      for (let x = 0; x < VIRTUAL_W; x += 8) {
        const t = x / VIRTUAL_W;
        const y = Math.round(126 - t * 34 + Math.sin(x * 0.14) * 3);
        ctx.fillRect(x, y - Math.floor(riftH / 2), 8, riftH);
      }
      drawPixelLine(ctx, 0, 126, VIRTUAL_W, 92, 2, '#fef9c3');
      ctx.restore();
    }
  }

  private drawSkyAtmosphere(
    ctx: CanvasRenderingContext2D,
    arenaId: ArenaId,
    time: number,
    shiftX: number
  ): void {
    ctx.save();
    if (arenaId === 'floating_dojo') {
      // Drifting sunset cloud wisps & golden sun gleam lines
      for (let i = 0; i < 4; i++) {
        const cx = Math.round(((i * 190 + time * (6 + i * 2) + shiftX * 1.6) % (VIRTUAL_W + 120)) - 60);
        const cy = 48 + (i % 3) * 38;
        ctx.fillStyle = 'rgba(254, 215, 170, 0.24)';
        ctx.fillRect(cx, cy, 48, 3);
        ctx.fillRect(cx + 8, cy - 2, 28, 2);
      }
      // Subtle twinkling sun-dust motes
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 6; i++) {
        const mx = Math.round(240 + ((i * 31 + time * 5) % 160) + shiftX);
        const my = Math.round(108 + Math.sin(time * 1.8 + i) * 18);
        ctx.globalAlpha = 0.25 + Math.sin(time * 4 + i * 1.7) * 0.2;
        ctx.fillRect(mx, my, 2, 2);
      }
    } else if (arenaId === 'tournament_ring') {
      // Crisp floating sunlit dust & subtle banner glint over stadium bleachers
      for (let i = 0; i < 3; i++) {
        const cx = Math.round(((i * 230 + time * 5 + shiftX * 1.2) % (VIRTUAL_W + 100)) - 50);
        const cy = 28 + (i % 2) * 26;
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(cx, cy, 44, 4);
        ctx.fillRect(cx + 8, cy - 3, 24, 3);
      }
    } else if (arenaId === 'shibuya_night') {
      // Pulsing neon tower beacons & drifting cool rain-mist streaks
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const pulse = Math.sin(time * (2.5 + (i % 3)) + i * 1.3);
        if (pulse < -0.1) continue;
        const nx = Math.round(74 + i * 96 + shiftX * 1.2);
        const ny = 68 + (i % 2) * 28;
        ctx.globalAlpha = 0.16 + pulse * 0.12;
        ctx.fillStyle = i % 2 === 0 ? '#ec4899' : '#22d3ee';
        ctx.fillRect(nx, ny, 4, 24);
      }
      // Subtle rooftop aircraft warning lights
      ctx.globalAlpha = Math.sin(time * 4.5) > 0.2 ? 0.9 : 0.2;
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(Math.round(142 + shiftX), 62, 2, 2);
      ctx.fillRect(Math.round(418 + shiftX), 44, 2, 2);
      ctx.fillRect(Math.round(612 + shiftX), 92, 2, 2);
    } else if (arenaId === 'volcanic_rift') {
      // Rising heat shimmer pixels & molten glow pulses on horizon
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {
        const ex = Math.round((i * 71 + Math.sin(time * 1.4 + i) * 14 + shiftX) % VIRTUAL_W);
        const ey = Math.round(210 - ((time * 26 + i * 29) % 160));
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
        ctx.fillRect(ex, ey, 2, 2);
      }
    } else if (arenaId === 'infinite_void') {
      // Twinkling crisp pixel cross-stars
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const tw = Math.sin(time * 3.5 + i * 2.1);
        if (tw < 0.05) continue;
        const sx = Math.round(((i * 53 + shiftX * 1.3) % VIRTUAL_W + VIRTUAL_W) % VIRTUAL_W);
        const sy = 22 + (i * 23) % 175;
        ctx.globalAlpha = 0.35 + tw * 0.55;
        ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#f5d0fe';
        ctx.fillRect(sx, sy, 1, 5);
        ctx.fillRect(sx - 2, sy + 2, 5, 1);
      }
    }
    ctx.restore();
  }

  private drawDomainSky(
    ctx: CanvasRenderingContext2D,
    kind: string,
    alpha: number,
    time: number
  ): void {
    ctx.save();
    ctx.globalAlpha = Math.min(0.86, alpha);
    if (kind === 'void') {
      ctx.fillStyle = '#030512';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      for (let r = 24; r < 310; r += 38) {
        const rad = Math.round((r + time * 85) % 310);
        ctx.globalAlpha = Math.min(0.55, alpha * (1 - rad / 320));
        strokePixelEllipse(
          ctx,
          320,
          158,
          rad * 1.35,
          Math.max(4, rad * 0.62),
          2,
          rad % 76 < 38 ? '#67e8f9' : '#a855f7'
        );
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.globalAlpha = Math.min(0.8, alpha);
      for (let i = 0; i < 24; i++) {
        const x = Math.round((i * 67 + time * 320) % VIRTUAL_W);
        ctx.fillRect(x, (i * 19) % 210, 32, 1);
      }
    } else if (kind === 'shrine') {
      ctx.fillStyle = '#28030a';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      fillPixelCircle(ctx, 320, 118, 72, '#9f1239');
      fillPixelCircle(ctx, 320, 118, 56, '#e11d48');
      // Towering Malevolent Shrine pixel silhouette rising from fog!
      const rise = Math.round((1 - Math.min(1, alpha * 1.4)) * 36);
      const sy = 104 + rise;
      ctx.fillStyle = '#0a070b';
      ctx.fillRect(246, sy + 56, 148, 72);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(290, sy + 72, 60, 48);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(306, sy + 86, 8, 5);
      ctx.fillRect(326, sy + 86, 8, 5);
      ctx.fillStyle = '#0a070b';
      ctx.fillRect(210, sy + 46, 220, 12);
      ctx.fillRect(230, sy + 32, 180, 14);
      ctx.fillRect(256, sy + 18, 128, 14);
      ctx.fillRect(282, sy + 6, 76, 12);
      ctx.fillRect(306, sy - 6, 28, 12);
      // White slash flashes ripping across sky
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 10; i++) {
        const lx = (i * 93 + Math.floor(time * 28) * 37) % VIRTUAL_W;
        const ly = (i * 47 + Math.floor(time * 22) * 23) % 240;
        ctx.fillRect(lx, ly, 44, 1);
      }
    } else if (kind === 'gold' || kind === 'solar') {
      ctx.fillStyle = kind === 'solar' ? '#431407' : '#2b1b03';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + time * 0.45;
        drawPixelLine(
          ctx,
          320,
          160,
          320 + Math.cos(ang) * 380,
          160 + Math.sin(ang) * 260,
          2,
          'rgba(253,224,71,0.42)'
        );
      }
    } else if (kind === 'gear5') {
      ctx.fillStyle = '#1b182e';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      for (let i = 0; i < 9; i++) {
        fillPixelCircle(
          ctx,
          (i * 92 + time * 26) % VIRTUAL_W,
          60 + (i % 3) * 34,
          24,
          'rgba(248,250,252,0.22)'
        );
      }
    } else {
      ctx.fillStyle = kind === 'asura' ? '#120826' : '#051f14';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    }
    ctx.restore();
  }

  public drawPlatform(
    ctx: CanvasRenderingContext2D,
    arena: ArenaDef,
    time: number,
    domainTint: { kind: string; intensity: number } | null
  ): void {
    ctx.imageSmoothingEnabled = false;
    const bl = project(-STAGE_HALF_X, STAGE_HALF_Y);
    const br = project(STAGE_HALF_X, STAGE_HALF_Y);
    const tl = project(-STAGE_HALF_X, -STAGE_HALF_Y);
    const tr = project(STAGE_HALF_X, -STAGE_HALF_Y);
    const xL = Math.round(bl.sx);
    const xR = Math.round(br.sx);
    const w = xR - xL;
    const yFront = Math.round(bl.groundY);
    const dropH = 30;

    // 1. Sculpted extruded front wall / cliff face (crisp pixel-art masonry & tapered floating underside!)
    this.drawPlatformFrontEdge(ctx, arena, xL, yFront, w, dropH, time);

    // 2. Pre-baked NearestNeighbor perspective-projected pixel-art top floor!
    const assets = ensureArenaAssets(arena.id);
    if (assets.floorReady) {
      ctx.drawImage(assets.floor, PROJ_ORIGIN_X, PROJ_ORIGIN_Y, PROJ_W, PROJ_H);
    } else {
      // Clean fallback trapezoid while floor image streams in
      ctx.fillStyle = arena.platformTop;
      ctx.beginPath();
      ctx.moveTo(Math.round(tl.sx), Math.round(tl.groundY));
      ctx.lineTo(Math.round(tr.sx), Math.round(tr.groundY));
      ctx.lineTo(xR, yFront);
      ctx.lineTo(xL, yFront);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Crisp pixel-stepped outer rim edges framing the arena floor
    drawPixelLine(ctx, tl.sx, tl.groundY, tr.sx, tr.groundY, 2, arena.platformBorder);
    drawPixelLine(ctx, tl.sx, tl.groundY, xL, yFront, 2, arena.platformBorder);
    drawPixelLine(ctx, tr.sx, tr.groundY, xR, yFront, 2, arena.platformBorder);
    drawPixelLine(ctx, tl.sx, tl.groundY - 1, tr.sx, tr.groundY - 1, 1, '#09090b');

    // 4. Persistent pixel-snapped craters, scorch marks & slash scars!
    for (const d of this.decals) {
      const p = project(d.x, d.y);
      ctx.save();
      ctx.globalAlpha = d.alpha;
      if (d.kind === 'crater' || d.kind === 'scorch') {
        const rx = Math.max(3, Math.round(d.radius * p.scale));
        const ry = Math.max(2, Math.round(rx * 0.42));
        fillPixelEllipse(ctx, p.sx, p.groundY, rx, ry, '#09090b');
        if (d.kind === 'crater') {
          strokePixelEllipse(ctx, p.sx, p.groundY, rx, ry, 1, d.color);
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2 + d.x;
            drawPixelLine(
              ctx,
              p.sx,
              p.groundY,
              p.sx + Math.cos(ang) * rx * 1.35,
              p.groundY + Math.sin(ang) * ry * 1.35,
              1,
              'rgba(0,0,0,0.75)'
            );
          }
        }
      } else if (d.kind === 'slash') {
        drawPixelLine(ctx, p.sx - d.radius, p.groundY - 3, p.sx + d.radius, p.groundY + 3, 2, d.color);
      }
      ctx.restore();
    }

    // 5. Domain floor tint overlay
    if (domainTint && domainTint.intensity > 0.05) {
      ctx.save();
      ctx.fillStyle =
        domainTint.kind === 'shrine'
          ? `rgba(220,38,38,${domainTint.intensity * 0.24})`
          : domainTint.kind === 'void'
          ? `rgba(56,189,248,${domainTint.intensity * 0.22})`
          : `rgba(250,204,21,${domainTint.intensity * 0.16})`;
      ctx.beginPath();
      ctx.moveTo(Math.round(tl.sx), Math.round(tl.groundY));
      ctx.lineTo(Math.round(tr.sx), Math.round(tr.groundY));
      ctx.lineTo(xR, yFront);
      ctx.lineTo(xL, yFront);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    this.drawBackProps(ctx, arena.id, time);
  }

  private drawPlatformFrontEdge(
    ctx: CanvasRenderingContext2D,
    arena: ArenaDef,
    xL: number,
    yF: number,
    w: number,
    dropH: number,
    time: number
  ): void {
    const isFloating =
      arena.id === 'floating_dojo' || arena.id === 'volcanic_rift' || arena.id === 'infinite_void';

    // Grounded shadow beneath stage slab
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.fillRect(xL + 10, yF + dropH - 1, w - 20, 6);

    // Base stone / alloy cliff face
    ctx.fillStyle = arena.platformFaceDark;
    ctx.fillRect(xL, yF, w, dropH);

    // Top beveled rim strip + specular highlight
    ctx.fillStyle = arena.platformBorder;
    ctx.fillRect(xL, yF, w, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(xL + 2, yF + 1, w - 4, 1);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(xL, yF + 5, w, 1);

    // Alternating chiseled masonry stone blocks with recessed mortar & subtle highlight bevels
    const blocks = 16;
    const bw = w / blocks;
    for (let i = 0; i < blocks; i++) {
      const bx = Math.round(xL + i * bw);
      const bWidth = Math.round(xL + (i + 1) * bw) - bx;
      const topShade = i % 2 === 0 ? arena.platformFace : arena.platformFaceDark;
      ctx.fillStyle = topShade;
      ctx.fillRect(bx + 1, yF + 6, Math.max(1, bWidth - 2), 11);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(bx + 1, yF + 6, Math.max(1, bWidth - 2), 1);

      // Staggered lower masonry course
      const ox = Math.round(bw * 0.5);
      const lbx = Math.max(xL, bx - ox);
      const lEnd = Math.min(xL + w, lbx + bWidth);
      ctx.fillStyle = i % 2 === 0 ? arena.platformFaceDark : arena.platformFace;
      ctx.fillRect(lbx + 1, yF + 18, Math.max(1, lEnd - lbx - 2), dropH - 20);

      // Mortar groove
      ctx.fillStyle = '#09090b';
      ctx.fillRect(bx, yF + 6, 1, 12);
      ctx.fillRect(lbx, yF + 18, 1, dropH - 19);
    }
    // Horizontal mid-course mortar shadow
    ctx.fillStyle = '#09090b';
    ctx.fillRect(xL, yF + 17, w, 1);

    // Arena-specific pixel-art front-edge signature accents!
    if (arena.id === 'floating_dojo') {
      // Gold corner temple caps + subtle jagged tapered rock spires underneath floating courtyard
      ctx.fillStyle = '#e2a33a';
      ctx.fillRect(xL, yF, 8, 8);
      ctx.fillRect(xL + w - 8, yF, 8, 8);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(xL + 2, yF + 1, 4, 4);
      ctx.fillRect(xL + w - 6, yF + 1, 4, 4);
      for (let i = 0; i < 11; i++) {
        const rx = Math.round(xL + 16 + i * ((w - 32) / 10));
        const rh = 6 + ((i * 7) % 14);
        ctx.fillStyle = i % 2 === 0 ? '#2b1e24' : '#1b1218';
        ctx.fillRect(rx - 14, yF + dropH, 28, Math.round(rh * 0.55));
        ctx.fillRect(rx - 8, yF + dropH + Math.round(rh * 0.55), 16, Math.round(rh * 0.45));
        ctx.fillStyle = '#09090b';
        ctx.fillRect(rx - 3, yF + dropH + rh, 6, 3);
      }
    } else if (arena.id === 'tournament_ring') {
      // Gold-bordered crimson tournament relief panels!
      for (let i = 0; i < 4; i++) {
        const px = Math.round(xL + 36 + i * ((w - 72) / 3) - 24);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(px, yF + 8, 48, 16);
        ctx.fillStyle = '#e2a33a';
        ctx.fillRect(px, yF + 8, 48, 1);
        ctx.fillRect(px, yF + 23, 48, 1);
        ctx.fillRect(px + 20, yF + 12, 8, 8);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(px + 22, yF + 14, 4, 4);
      }
    } else if (arena.id === 'shibuya_night') {
      // Pulsing neon magenta/cyan subway curb strip + wet grate vents
      const pulse = 0.65 + Math.sin(time * 5) * 0.35;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(xL + 2, yF + 2, Math.floor(w * 0.5) - 4, 2);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(xL + Math.floor(w * 0.5) + 2, yF + 2, Math.floor(w * 0.5) - 4, 2);
      ctx.restore();
      for (let gx = xL + 28; gx < xL + w - 28; gx += 64) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(gx, yF + 10, 20, 12);
        ctx.fillStyle = '#334155';
        for (let s = 0; s < 5; s++) {
          ctx.fillRect(gx + 2 + s * 4, yF + 11, 2, 10);
        }
      }
    } else if (arena.id === 'volcanic_rift') {
      // Glowing molten lava cracks along obsidian cliff lip + rugged rock underside
      const glow = 0.6 + Math.sin(time * 4.2) * 0.35;
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 9; i++) {
        const vx = Math.round(xL + 28 + i * ((w - 56) / 8));
        ctx.fillRect(vx, yF + 6, 2, 10 + (i % 3) * 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(vx, yF + 6, 1, 5);
        ctx.fillStyle = '#f97316';
      }
      ctx.restore();
      for (let i = 0; i < 12; i++) {
        const rx = Math.round(xL + 14 + i * ((w - 28) / 11));
        const rh = 7 + ((i * 5) % 13);
        ctx.fillStyle = '#140c0f';
        ctx.fillRect(rx - 13, yF + dropH, 26, rh);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(rx - 6, yF + dropH + rh, 12, 4);
      }
    } else if (arena.id === 'infinite_void') {
      // Pulsing cyan/violet astral rune inlays along obsidian prism rim!
      const glow = 0.55 + Math.sin(time * 3.2) * 0.35;
      ctx.save();
      ctx.globalAlpha = glow;
      for (let rx = xL + 24; rx < xL + w - 24; rx += 42) {
        ctx.fillStyle = (rx / 42) % 2 < 1 ? '#22d3ee' : '#a855f7';
        ctx.fillRect(rx, yF + 10, 12, 2);
        ctx.fillRect(rx + 5, yF + 7, 2, 8);
      }
      ctx.restore();
      for (let i = 0; i < 7; i++) {
        const rx = Math.round(xL + 38 + i * ((w - 76) / 6));
        const bob = Math.round(Math.sin(time * 2 + i) * 2);
        ctx.fillStyle = '#0c132b';
        ctx.fillRect(rx - 12, yF + dropH + 2 + bob, 24, 6);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(rx - 1, yF + dropH + 8 + bob, 2, 3);
      }
    }

    // Crisp outer dark border around slab
    ctx.fillStyle = '#09090b';
    ctx.fillRect(xL - 1, yF, 1, dropH + 1);
    ctx.fillRect(xL + w, yF, 1, dropH + 1);
    if (!isFloating) {
      ctx.fillRect(xL - 1, yF + dropH, w + 2, 2);
    }
  }

  private drawBackProps(ctx: CanvasRenderingContext2D, arenaId: ArenaId, time: number): void {
    const left = project(-194, -STAGE_HALF_Y + 4);
    const right = project(194, -STAGE_HALF_Y + 4);

    if (arenaId === 'floating_dojo') {
      for (const p of [left, right]) {
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(px - 8, py - 68, 16, 70);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(px - 7, py - 66, 14, 67);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(px - 4, py - 66, 4, 67);
        ctx.fillStyle = '#27272a';
        ctx.fillRect(px - 10, py - 70, 20, 6);
        ctx.fillRect(px - 9, py - 4, 18, 5);
        const sway = Math.round(Math.sin(time * 2.5 + px) * 2);
        const lx = px + (p === left ? 9 : -17) + sway;
        // Soft pixel-stepped warm lantern halo!
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        fillPixelCircle(ctx, lx + 4, py - 46, 14, 'rgba(251,146,60,0.24)');
        ctx.restore();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(lx - 1, py - 53, 10, 13);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(lx, py - 52, 8, 11);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(lx + 1, py - 51, 6, 9);
      }
    } else if (arenaId === 'shibuya_night') {
      for (const p of [left, right]) {
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(px - 4, py - 79, 8, 79);
        ctx.fillStyle = '#334155';
        ctx.fillRect(px - 3, py - 78, 6, 78);
        ctx.fillRect(px - 9, py - 82, 18, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px - 6, py - 76, 12, 3);
        // Pixel-stepped streetlight cone
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(56,189,248,0.10)';
        for (let y = 0; y < 74; y += 4) {
          const spread = 6 + Math.round((y / 74) * 28);
          ctx.fillRect(px - spread, py - 74 + y, spread * 2, 4);
        }
        ctx.restore();
      }
    } else if (arenaId === 'volcanic_rift') {
      for (const p of [left, right]) {
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY);
        ctx.fillStyle = '#181014';
        ctx.fillRect(px - 10, py - 14, 20, 14);
        ctx.fillRect(px - 7, py - 32, 14, 18);
        ctx.fillRect(px - 4, py - 48, 8, 16);
        ctx.fillRect(px - 2, py - 56, 4, 8);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px - 2, py - 42, 2, 26);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(px - 2, py - 42, 1, 8);
      }
    } else if (arenaId === 'infinite_void') {
      for (const p of [left, right]) {
        const bob = Math.round(Math.sin(time * 2 + p.sx) * 6);
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY - 34 + bob);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        fillPixelCircle(ctx, px, py, 16, 'rgba(34,211,238,0.22)');
        ctx.restore();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(px - 5, py - 15, 10, 30);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(px - 4, py - 14, 8, 28);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px - 2, py - 11, 4, 22);
      }
    }
  }

  public drawShrinkRing(ctx: CanvasRenderingContext2D, ringShrink: number, time: number): void {
    if (ringShrink <= 0.01) return;
    const safeHalfX = STAGE_HALF_X * (1 - ringShrink * 0.56);
    const safeHalfY = STAGE_HALF_Y * (1 - ringShrink * 0.45);
    const pulse = 0.55 + Math.sin(time * 10) * 0.25;
    const tl = project(-safeHalfX, -safeHalfY);
    const tr = project(safeHalfX, -safeHalfY);
    const br = project(safeHalfX, safeHalfY);
    const bl = project(-safeHalfX, safeHalfY);

    ctx.save();
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
    drawPixelDashedLine(ctx, tl.sx, tl.groundY, tr.sx, tr.groundY, 6, 4, 2);
    drawPixelDashedLine(ctx, tr.sx, tr.groundY, br.sx, br.groundY, 6, 4, 2);
    drawPixelDashedLine(ctx, br.sx, br.groundY, bl.sx, bl.groundY, 6, 4, 2);
    drawPixelDashedLine(ctx, bl.sx, bl.groundY, tl.sx, tl.groundY, 6, 4, 2);
    ctx.restore();
  }

  public drawWeatherForeground(ctx: CanvasRenderingContext2D, arena: ArenaDef): void {
    if (arena.weather === 'none') return;
    ctx.save();
    for (const w of this.weather) {
      ctx.fillStyle = w.color;
      if (arena.weather === 'rain') {
        ctx.globalAlpha = 0.48;
        ctx.fillRect(Math.round(w.x), Math.round(w.y), 1, 9);
        ctx.fillRect(Math.round(w.x - 1), Math.round(w.y + 6), 1, 6);
      } else {
        ctx.globalAlpha = arena.weather === 'stars' ? 0.72 : 0.85;
        ctx.fillRect(Math.round(w.x), Math.round(w.y), w.size, w.size);
      }
    }
    ctx.restore();
  }

  // Crisp pixel-snapped edge framing + gentle cinematic vignette keeping fighters bright!
  public drawForegroundFraming(
    ctx: CanvasRenderingContext2D,
    arena: ArenaDef,
    camX: number,
    time: number
  ): void {
    const pFg = -camX * 0.52;
    ctx.save();

    if (arena.id === 'floating_dojo') {
      ctx.fillStyle = 'rgba(24, 9, 26, 0.56)';
      ctx.fillRect(Math.round(-16 + pFg * 0.2), 0, 18, VIRTUAL_H);
      ctx.fillRect(Math.round(VIRTUAL_W - 2 + pFg * 0.2), 0, 18, VIRTUAL_H);
      ctx.fillStyle = 'rgba(253, 164, 175, 0.26)';
      const sway = Math.round(Math.sin(time * 1.4) * 3);
      ctx.fillRect(Math.round(4 + pFg * 0.16 + sway), 10, 36, 6);
      ctx.fillRect(Math.round(VIRTUAL_W - 40 + pFg * 0.16 - sway), 12, 36, 6);
    } else if (arena.id === 'shibuya_night') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(236, 72, 153, 0.12)';
      ctx.fillRect(0, 0, 10, VIRTUAL_H);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
      ctx.fillRect(VIRTUAL_W - 10, 0, 10, VIRTUAL_H);
    } else if (arena.id === 'volcanic_rift') {
      ctx.fillStyle = 'rgba(18, 6, 8, 0.65)';
      ctx.fillRect(0, VIRTUAL_H - 54, 14, 54);
      ctx.fillRect(14, VIRTUAL_H - 30, 16, 30);
      ctx.fillRect(30, VIRTUAL_H - 14, 16, 14);
      ctx.fillRect(VIRTUAL_W - 14, VIRTUAL_H - 58, 14, 58);
      ctx.fillRect(VIRTUAL_W - 30, VIRTUAL_H - 32, 16, 32);
      ctx.fillRect(VIRTUAL_W - 46, VIRTUAL_H - 14, 16, 14);
    } else if (arena.id === 'infinite_void') {
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.08 + Math.sin(time * 2.2) * 0.04;
      ctx.fillStyle = `rgba(168, 85, 247, ${pulse})`;
      ctx.fillRect(0, 0, 16, VIRTUAL_H);
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.fillRect(VIRTUAL_W - 16, 0, 16, VIRTUAL_H);
    }

    // Subtle crisp stepped border vignette keeping center bright and readable
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(3,5,14,0.16)';
    ctx.fillRect(0, 0, VIRTUAL_W, 18);
    ctx.fillRect(0, VIRTUAL_H - 18, VIRTUAL_W, 18);
    ctx.fillRect(0, 18, 18, VIRTUAL_H - 36);
    ctx.fillRect(VIRTUAL_W - 18, 18, 18, VIRTUAL_H - 36);
    ctx.fillStyle = 'rgba(3,5,14,0.22)';
    ctx.fillRect(0, 0, VIRTUAL_W, 6);
    ctx.fillRect(0, VIRTUAL_H - 6, VIRTUAL_W, 6);

    ctx.restore();
  }
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamp = Math.max(0, Math.min(1, t));
  const ar = parseInt(hexA.slice(1, 3), 16);
  const ag = parseInt(hexA.slice(3, 5), 16);
  const ab = parseInt(hexA.slice(5, 7), 16);
  const br = parseInt(hexB.slice(1, 3), 16);
  const bg = parseInt(hexB.slice(3, 5), 16);
  const bb = parseInt(hexB.slice(5, 7), 16);
  const r = Math.round(ar + (br - ar) * clamp);
  const g = Math.round(ag + (bg - ag) * clamp);
  const b = Math.round(ab + (bb - ab) * clamp);
  return `rgb(${r},${g},${b})`;
}
