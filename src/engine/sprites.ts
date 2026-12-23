import { FIGHTER_MAP } from '../data/fighters';
import type { FighterDef, FighterId, PaletteConfig, SpritePose } from '../types';

export const SPRITE_W = 56;
export const SPRITE_H = 62;

export interface BakedFighterSprites {
  normal: Record<SpritePose, HTMLCanvasElement>;
  normalFlash: Record<SpritePose, HTMLCanvasElement>;
  transformed: Record<SpritePose, HTMLCanvasElement>;
  transformedFlash: Record<SpritePose, HTMLCanvasElement>;
  portrait: HTMLCanvasElement;
  portraitTransformed: HTMLCanvasElement;
}

const cache = new Map<FighterId, BakedFighterSprites>();

function resolvePalette(def: FighterDef, transformed: boolean): PaletteConfig & { weaponGlow?: string } {
  if (!transformed) return { ...def.palette };
  const ov = def.transform.paletteOverride;
  return {
    ...def.palette,
    skin: ov.skin ?? def.palette.skin,
    outfitMain: ov.outfitMain ?? def.palette.outfitMain,
    outfitSecondary: ov.outfitSecondary ?? def.palette.outfitSecondary,
    outfitShadow: ov.outfitShadow ?? def.palette.outfitShadow,
    eyes: ov.eyes ?? def.palette.eyes,
    aura: ov.aura ?? def.palette.aura,
    auraCore: ov.auraCore ?? def.palette.auraCore,
    weaponGlow: ov.weaponGlow,
    hair: {
      ...def.palette.hair,
      base: ov.hairBase ?? def.palette.hair.base,
      highlight: ov.hairHighlight ?? def.palette.hair.highlight,
      shadow: ov.hairShadow ?? def.palette.hair.shadow,
    },
  };
}

class PixelCanvas {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public w: number;
  public h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    const ctx = this.canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }

  px(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(ix, iy, 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(ix, iy, Math.round(w), Math.round(h));
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, thick = 1): void {
    let ax = Math.round(x0);
    let ay = Math.round(y0);
    const bx = Math.round(x1);
    const by = Math.round(y1);
    const dx = Math.abs(bx - ax);
    const dy = Math.abs(by - ay);
    const sx = ax < bx ? 1 : -1;
    const sy = ay < by ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.rect(ax, ay, thick, thick, color);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ax += sx;
      }
      if (e2 < dx) {
        err += dx;
        ay += sy;
      }
    }
  }

  arc(cx: number, cy: number, r: number, a0: number, a1: number, color: string, thick = 1): void {
    const steps = Math.max(8, Math.ceil(r * Math.abs(a1 - a0) * 1.4));
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      this.rect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, thick, thick, color);
    }
  }

  applyOutline(outlineColor: string): void {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const copy = new Uint8ClampedArray(d);
    const r = parseInt(outlineColor.slice(1, 3), 16);
    const g = parseInt(outlineColor.slice(3, 5), 16);
    const b = parseInt(outlineColor.slice(5, 7), 16);

    const hasPixel = (x: number, y: number): boolean => {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
      return copy[(y * this.w + x) * 4 + 3] > 180;
    };

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const idx = (y * this.w + x) * 4;
        if (copy[idx + 3] > 10) continue;
        if (hasPixel(x - 1, y) || hasPixel(x + 1, y) || hasPixel(x, y - 1) || hasPixel(x, y + 1)) {
          d[idx] = r;
          d[idx + 1] = g;
          d[idx + 2] = b;
          d[idx + 3] = 255;
        }
      }
    }
    this.ctx.putImageData(img, 0, 0);
  }
}

function makeFlashCanvas(source: HTMLCanvasElement, tint = '#ffffff'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function drawHair(
  pc: PixelCanvas,
  hx: number,
  hy: number,
  pal: PaletteConfig,
  transformed: boolean
): void {
  const h = pal.hair;
  switch (h.type) {
    case 'spiky_goku':
      pc.rect(hx - 5, hy - 3, 11, 5, h.base);
      pc.rect(hx - 8, hy - 1, 4, 2, h.base);
      pc.rect(hx - 9, hy + 1, 4, 2, h.shadow);
      pc.rect(hx - 6, hy - 5, 4, 3, h.base);
      pc.rect(hx - 2, hy - 8, 4, 5, h.highlight);
      pc.rect(hx + 2, hy - 7, 4, 4, h.base);
      pc.rect(hx + 4, hy - 4, 4, 2, h.highlight);
      pc.rect(hx + 5, hy - 1, 3, 2, h.base);
      pc.rect(hx + 1, hy - 1, 3, 2, h.base);
      pc.px(hx - 1, hy - 9, h.highlight);
      pc.px(hx, hy - 10, h.highlight);
      if (transformed) {
        pc.rect(hx - 5, hy - 9, 3, 5, h.highlight);
        pc.rect(hx + 2, hy - 9, 3, 4, h.highlight);
        pc.rect(hx - 1, hy - 11, 2, 4, h.highlight);
        pc.rect(hx - 8, hy - 4, 3, 3, h.highlight);
      }
      break;
    case 'spiky_naruto':
      pc.rect(hx - 5, hy - 4, 11, 4, h.base);
      pc.rect(hx - 6, hy - 6, 3, 3, h.base);
      pc.rect(hx - 3, hy - 7, 3, 3, h.highlight);
      pc.rect(hx + 1, hy - 7, 3, 3, h.highlight);
      pc.rect(hx + 4, hy - 5, 3, 3, h.base);
      pc.rect(hx - 5, hy - 1, 3, 2, h.shadow);
      pc.rect(hx + 4, hy - 1, 2, 2, h.base);
      // Leaf headband + metal plate glare
      pc.rect(hx - 5, hy, 11, 2, '#1e3a8a');
      pc.rect(hx - 2, hy, 6, 2, '#cbd5e1');
      pc.rect(hx - 1, hy, 2, 1, '#f8fafc');
      pc.px(hx + 2, hy + 1, '#475569');
      // Flowing back ribbon tail
      pc.line(hx - 5, hy + 1, hx - 10, hy + 4, '#1d4ed8', 1);
      pc.line(hx - 6, hy + 2, hx - 11, hy + 6, '#1e3a8a', 1);
      break;
    case 'straw_hat':
      pc.rect(hx - 5, hy, 11, 3, h.base);
      pc.rect(hx + 2, hy + 1, 3, 2, h.base);
      // Wide sculpted golden straw hat
      pc.rect(hx - 9, hy - 1, 19, 2, '#eab308');
      pc.rect(hx - 8, hy - 1, 17, 1, '#fef08a');
      pc.rect(hx - 5, hy - 5, 11, 4, '#eab308');
      pc.rect(hx - 4, hy - 6, 9, 2, '#facc15');
      pc.rect(hx - 5, hy - 2, 11, 1, '#dc2626');
      pc.rect(hx - 5, hy - 5, 2, 3, '#ca8a04');
      break;
    case 'spiky_ichigo':
      pc.rect(hx - 5, hy - 4, 11, 5, h.base);
      pc.rect(hx - 6, hy - 2, 3, 4, h.shadow);
      pc.rect(hx - 3, hy - 7, 5, 3, h.highlight);
      pc.rect(hx + 2, hy - 6, 4, 4, h.highlight);
      pc.rect(hx + 4, hy - 1, 3, 2, h.base);
      pc.px(hx + 2, hy + 1, h.base);
      pc.px(hx + 5, hy + 1, h.shadow);
      break;
    case 'spiky_gojo':
      pc.rect(hx - 5, hy - 5, 11, 6, h.base);
      pc.rect(hx - 6, hy - 8, 4, 4, h.base);
      pc.rect(hx - 2, hy - 9, 4, 4, h.highlight);
      pc.rect(hx + 2, hy - 8, 4, 4, h.highlight);
      pc.rect(hx + 4, hy - 6, 4, 4, h.base);
      pc.rect(hx - 5, hy - 1, 2, 3, h.shadow);
      if (!transformed) {
        pc.rect(hx - 5, hy + 1, 11, 3, '#09090b');
        pc.rect(hx - 4, hy + 1, 9, 1, '#334155');
      } else {
        pc.rect(hx - 1, hy + 2, 2, 1, '#67e8f9');
        pc.rect(hx + 3, hy + 2, 2, 1, '#67e8f9');
        pc.px(hx, hy + 2, '#ffffff');
        pc.px(hx + 4, hy + 2, '#ffffff');
      }
      break;
    case 'spiky_sukuna':
      pc.rect(hx - 5, hy - 4, 11, 4, h.base);
      pc.rect(hx - 6, hy - 6, 3, 3, h.shadow);
      pc.rect(hx - 2, hy - 8, 4, 4, h.highlight);
      pc.rect(hx + 2, hy - 7, 4, 4, h.highlight);
      pc.rect(hx + 5, hy - 4, 3, 2, h.base);
      pc.rect(hx - 5, hy, 2, 3, '#18181b');
      pc.px(hx, hy, '#18181b');
      pc.px(hx + 3, hy, '#18181b');
      pc.px(hx + 1, hy + 4, '#18181b');
      pc.px(hx + 4, hy + 4, '#18181b');
      break;
    case 'bald':
      pc.rect(hx - 4, hy - 3, 9, 4, h.base);
      pc.rect(hx - 3, hy - 4, 7, 1, h.highlight);
      pc.rect(hx + 1, hy - 3, 3, 2, '#ffffff');
      pc.px(hx + 2, hy - 4, '#ffffff');
      break;
    case 'hanafuda_tanjiro':
      pc.rect(hx - 5, hy - 4, 11, 5, h.base);
      pc.rect(hx - 6, hy - 1, 3, 4, h.shadow);
      pc.rect(hx - 3, hy - 6, 5, 3, h.highlight);
      pc.rect(hx + 2, hy - 5, 4, 4, h.base);
      // Forehead scar
      pc.rect(hx + 3, hy, 2, 2, '#dc2626');
      // Iconic Hanafuda earring
      pc.rect(hx - 3, hy + 5, 2, 3, '#f8fafc');
      pc.px(hx - 2, hy + 5, '#ef4444');
      break;
    case 'undercut_levi':
      pc.rect(hx - 5, hy - 3, 11, 4, h.base);
      pc.rect(hx - 5, hy - 4, 9, 1, h.highlight);
      pc.rect(hx - 5, hy + 1, 2, 3, '#27272a');
      pc.px(hx + 1, hy + 1, h.base);
      pc.px(hx + 4, hy + 1, h.base);
      break;
    case 'short_zoro':
      pc.rect(hx - 5, hy - 4, 11, 5, h.base);
      pc.rect(hx - 4, hy - 5, 9, 2, h.highlight);
      pc.rect(hx - 5, hy - 1, 3, 2, h.shadow);
      pc.rect(hx + 3, hy - 2, 3, 2, h.highlight);
      if (transformed) {
        pc.rect(hx - 5, hy - 2, 11, 3, '#18181b');
        pc.rect(hx - 3, hy - 2, 7, 1, '#34d399');
        pc.line(hx - 5, hy - 1, hx - 9, hy + 2, '#18181b', 1);
      }
      break;
    case 'flame_vegeta':
      pc.rect(hx - 5, hy - 6, 10, 6, h.base);
      pc.rect(hx - 4, hy - 9, 8, 4, h.highlight);
      pc.rect(hx - 2, hy - 11, 4, 3, h.highlight);
      pc.rect(hx - 6, hy - 4, 2, 5, h.shadow);
      pc.rect(hx + 3, hy - 2, 2, 2, h.base);
      pc.px(hx + 1, hy, h.base);
      pc.px(hx + 1, hy + 1, h.base);
      break;
    case 'spiky_sasuke':
      pc.rect(hx - 5, hy - 4, 11, 5, h.base);
      pc.rect(hx - 8, hy - 2, 4, 2, h.base);
      pc.rect(hx - 9, hy - 5, 4, 3, h.highlight);
      pc.rect(hx - 5, hy - 7, 4, 3, h.highlight);
      pc.rect(hx + 3, hy - 2, 3, 5, h.shadow);
      pc.px(hx + 1, hy + 1, h.base);
      break;
  }
}

function drawWeapon(
  pc: PixelCanvas,
  weapon: PaletteConfig['weapon'],
  x: number,
  y: number,
  pose: SpritePose,
  glow?: string
): void {
  if (!weapon || weapon === 'none') return;
  const blade = glow ?? '#e2e8f0';
  const edge = glow ? '#ffffff' : '#94a3b8';

  if (weapon === 'big_sword') {
    if (pose === 'attack2' || pose === 'special' || pose === 'air_dash') {
      pc.line(x + 2, y - 2, x + 19, y - 12, edge, 3);
      pc.line(x + 3, y - 1, x + 18, y - 11, blade, 2);
      pc.line(x + 3, y, x + 18, y - 10, '#09090b', 1);
    } else if (pose === 'uppercut') {
      pc.line(x + 1, y - 3, x + 13, y - 22, edge, 3);
      pc.line(x + 2, y - 3, x + 12, y - 21, blade, 2);
    } else if (pose === 'attack1' || pose === 'charge') {
      pc.line(x - 1, y - 6, x - 12, y - 21, edge, 3);
      pc.line(x - 2, y - 6, x - 12, y - 20, blade, 2);
    } else if (pose === 'victory') {
      pc.line(x - 1, y - 2, x + 2, y - 24, edge, 3);
      pc.line(x, y - 2, x + 2, y - 23, blade, 2);
    } else {
      pc.line(x - 1, y + 1, x - 14, y - 18, '#09090b', 3);
      pc.line(x - 1, y, x - 13, y - 18, blade, 2);
    }
  } else if (weapon === 'katana_water') {
    if (pose === 'attack2' || pose === 'special' || pose === 'air_dash') {
      pc.line(x + 1, y, x + 18, y - 5, blade, 2);
      pc.line(x + 2, y - 1, x + 18, y - 6, edge, 1);
      pc.rect(x, y - 1, 2, 3, '#facc15');
    } else if (pose === 'uppercut') {
      pc.line(x + 1, y - 1, x + 12, y - 20, blade, 2);
      pc.line(x + 2, y - 2, x + 12, y - 21, edge, 1);
    } else if (pose === 'victory') {
      pc.line(x, y - 2, x + 4, y - 22, blade, 2);
      pc.rect(x - 1, y - 2, 3, 2, '#facc15');
    } else {
      pc.line(x, y + 1, x + 13, y - 12, blade, 1);
      pc.line(x + 1, y + 1, x + 14, y - 12, edge, 1);
      pc.rect(x - 1, y, 2, 3, '#facc15');
    }
  } else if (weapon === 'dual_blades') {
    if (pose === 'attack2' || pose === 'special' || pose === 'air_dash') {
      pc.line(x + 1, y - 2, x + 17, y - 10, blade, 1);
      pc.line(x + 1, y + 2, x + 16, y + 5, edge, 1);
    } else if (pose === 'uppercut') {
      pc.line(x + 1, y - 2, x + 12, y - 19, blade, 1);
      pc.line(x - 2, y, x + 6, y - 16, edge, 1);
    } else {
      pc.line(x + 1, y, x + 13, y - 8, blade, 1);
      pc.line(x - 4, y + 1, x - 15, y - 7, edge, 1);
    }
  } else if (weapon === 'triple_katana') {
    if (pose === 'attack2' || pose === 'special' || pose === 'air_dash') {
      pc.line(x + 1, y - 6, x + 18, y - 14, blade, 1);
      pc.line(x + 1, y - 1, x + 18, y - 2, '#f8fafc', 1);
      pc.line(x + 1, y + 3, x + 17, y + 8, glow ?? '#a855f7', 1);
    } else if (pose === 'uppercut') {
      pc.line(x + 1, y - 4, x + 13, y - 22, blade, 1);
      pc.line(x + 1, y - 1, x + 16, y - 14, '#f8fafc', 1);
      pc.line(x - 2, y - 2, x + 6, y - 20, glow ?? '#a855f7', 1);
    } else {
      pc.line(x - 2, y - 8, x + 13, y - 16, '#f8fafc', 1);
      pc.line(x, y + 1, x + 14, y - 6, blade, 1);
      pc.line(x - 5, y + 2, x - 16, y - 6, glow ?? '#a855f7', 1);
    }
  }
}

function drawSmearArc(
  pc: PixelCanvas,
  cx: number,
  cy: number,
  pose: SpritePose,
  pal: PaletteConfig & { weaponGlow?: string }
): void {
  const smearCol = pal.weaponGlow ?? pal.aura;
  if (pose === 'attack2') {
    pc.arc(cx + 4, cy - 10, 15, -0.95, 0.72, smearCol, 2);
    pc.arc(cx + 5, cy - 10, 13, -0.75, 0.52, '#ffffff', 1);
  } else if (pose === 'uppercut') {
    pc.arc(cx + 5, cy - 16, 16, -1.9, -0.15, smearCol, 2);
    pc.arc(cx + 6, cy - 16, 14, -1.7, -0.35, '#ffffff', 1);
  } else if (pose === 'air_dash') {
    pc.line(cx - 18, cy - 16, cx - 4, cy - 16, smearCol, 2);
    pc.line(cx - 16, cy - 10, cx - 4, cy - 10, '#ffffff', 1);
    pc.line(cx - 14, cy - 22, cx - 4, cy - 22, smearCol, 1);
  }
}

function drawFighterPose(def: FighterDef, pose: SpritePose, transformed: boolean): HTMLCanvasElement {
  const pal = resolvePalette(def, transformed);
  const pc = new PixelCanvas(SPRITE_W, SPRITE_H);

  // KO lying flat on ground!
  if (pose === 'ko') {
    const baseY = 52;
    pc.rect(10, baseY + 1, 9, 4, pal.boots);
    pc.rect(17, baseY, 10, 5, pal.outfitSecondary);
    pc.rect(25, baseY - 2, 12, 7, pal.outfitMain);
    pc.rect(27, baseY, 8, 4, pal.outfitShadow);
    pc.rect(36, baseY - 3, 8, 8, pal.skin);
    pc.rect(37, baseY - 6, 8, 4, pal.hair.base);
    pc.px(41, baseY, '#09090b');
    pc.px(42, baseY + 1, '#09090b');
    pc.px(42, baseY, '#09090b');
    pc.px(41, baseY + 1, '#09090b');
    pc.applyOutline(pal.outline);
    return pc.canvas;
  }

  let bobY = 0;
  let leanX = 0;
  let legSpread = 3;
  let stride = 0;
  let armFwdX = 0;
  let armFwdY = 0;

  switch (pose) {
    case 'idle0':
      bobY = 0;
      break;
    case 'idle1':
      bobY = 1;
      break;
    case 'run0':
      leanX = 3;
      stride = 6;
      bobY = -1;
      break;
    case 'run1':
      leanX = 3;
      stride = 2;
      bobY = 1;
      break;
    case 'run2':
      leanX = 3;
      stride = -6;
      bobY = -1;
      break;
    case 'run3':
      leanX = 3;
      stride = -2;
      bobY = 1;
      break;
    case 'attack1':
      leanX = -3;
      armFwdX = -4;
      armFwdY = -2;
      legSpread = 4;
      break;
    case 'attack2':
      leanX = 5;
      armFwdX = 9;
      armFwdY = -1;
      legSpread = 5;
      break;
    case 'uppercut':
      leanX = 3;
      bobY = -4;
      armFwdX = 6;
      armFwdY = -9;
      legSpread = 4;
      stride = 3;
      break;
    case 'air_dash':
      leanX = 7;
      bobY = -5;
      armFwdX = 8;
      armFwdY = 0;
      stride = 6;
      break;
    case 'special':
      leanX = 3;
      armFwdX = 7;
      armFwdY = -2;
      bobY = 1;
      legSpread = 5;
      break;
    case 'charge':
      leanX = -1;
      bobY = 3;
      legSpread = 6;
      armFwdX = -2;
      armFwdY = 2;
      break;
    case 'hit':
      leanX = -5;
      bobY = -1;
      armFwdX = -4;
      armFwdY = -5;
      break;
    case 'block':
    case 'guard':
      leanX = -2;
      bobY = 2;
      legSpread = 4;
      armFwdX = 4;
      armFwdY = -4;
      break;
    case 'victory':
      leanX = 0;
      bobY = -1;
      legSpread = 4;
      armFwdX = 3;
      armFwdY = -10;
      break;
    case 'jump':
      bobY = -5;
      leanX = 2;
      stride = 4;
      break;
  }

  const cx = 25 + leanX;
  const feetY = 57 + bobY;

  // Sakuga motion smear arc behind swing / dash!
  if (pose === 'attack2' || pose === 'uppercut' || pose === 'air_dash') {
    drawSmearArc(pc, cx, feetY - 14, pose, pal);
  }

  // Iconic Transformed Silhouette Extras behind fighter!
  if (transformed && def.id === 'luffy') {
    pc.rect(cx - 14, feetY - 30, 7, 4, '#f8fafc');
    pc.rect(cx - 16, feetY - 26, 5, 5, '#e2e8f0');
    pc.rect(cx + 7, feetY - 30, 7, 4, '#f8fafc');
    pc.rect(cx + 11, feetY - 26, 5, 5, '#e2e8f0');
    pc.rect(cx - 8, feetY - 36, 16, 3, '#f8fafc');
  } else if (transformed && def.id === 'sasuke') {
    pc.line(cx - 12, feetY - 31, cx - 14, feetY - 10, '#a855f7', 2);
    pc.line(cx + 12, feetY - 31, cx + 14, feetY - 10, '#a855f7', 2);
    pc.rect(cx - 12, feetY - 28, 4, 2, '#e9d5ff');
    pc.rect(cx + 9, feetY - 28, 4, 2, '#e9d5ff');
    pc.rect(cx - 13, feetY - 21, 5, 2, '#e9d5ff');
    pc.rect(cx + 9, feetY - 21, 5, 2, '#e9d5ff');
  } else if (transformed && def.id === 'naruto') {
    pc.line(cx - 7, feetY - 13, cx - 18, feetY - 25, '#fbbf24', 2);
    pc.line(cx - 7, feetY - 10, cx - 17, feetY - 15, '#f97316', 2);
    pc.line(cx - 6, feetY - 15, cx - 15, feetY - 31, '#fef08a', 1);
  } else if (transformed && def.id === 'zoro') {
    pc.line(cx - 8, feetY - 25, cx - 19, feetY - 38, '#34d399', 1);
    pc.line(cx + 8, feetY - 25, cx + 19, feetY - 38, '#a855f7', 1);
    pc.line(cx - 6, feetY - 22, cx - 17, feetY - 22, '#34d399', 1);
  }

  // Charge pose energy aura flare painted softly into sprite silhouette!
  if (pose === 'charge') {
    pc.line(cx - 9, feetY - 2, cx - 12, feetY - 18, pal.aura, 1);
    pc.line(cx + 9, feetY - 2, cx + 12, feetY - 18, pal.aura, 1);
    pc.px(cx - 10, feetY - 24, pal.auraCore);
    pc.px(cx + 10, feetY - 24, pal.auraCore);
  }

  // Flowing cape / scarf
  if (pal.accessory === 'cape' || pal.accessory === 'cloak_high') {
    const capeColor = pal.accessory === 'cape' ? '#f8fafc' : pal.outfitMain;
    const capeShadow = pal.accessory === 'cape' ? '#cbd5e1' : pal.outfitShadow;
    const sway = pose.startsWith('run') || pose === 'air_dash' ? -7 : pose === 'attack2' ? -8 : -3;
    pc.line(cx - 4, feetY - 23, cx - 11 + sway, feetY - 6, capeShadow, 5);
    pc.line(cx - 3, feetY - 24, cx - 8 + sway, feetY - 7, capeColor, 5);
  } else if (pal.accessory === 'scarf') {
    const sway = pose.startsWith('run') || pose === 'attack2' || pose === 'air_dash' ? -8 : -3;
    pc.line(cx - 3, feetY - 25, cx - 10 + sway, feetY - 20, '#e2e8f0', 2);
  }

  // Articulated legs (thighs, calves, boots + rim highlight)
  const leftLegX = cx - legSpread + stride;
  const rightLegX = cx + legSpread - stride;
  if (pose === 'jump' || pose === 'air_dash') {
    pc.rect(cx - 7, feetY - 12, 5, 8, pal.outfitSecondary);
    pc.rect(cx + 2, feetY - 13, 5, 7, pal.outfitSecondary);
    pc.rect(cx - 8, feetY - 5, 6, 4, pal.boots);
    pc.rect(cx + 2, feetY - 6, 6, 4, pal.boots);
  } else {
    pc.rect(leftLegX - 3, feetY - 13, 5, 9, pal.outfitShadow);
    pc.rect(leftLegX - 3, feetY - 4, 6, 4, pal.boots);
    pc.rect(rightLegX - 2, feetY - 13, 5, 9, pal.outfitSecondary);
    pc.rect(rightLegX + 1, feetY - 10, 1, 3, '#e2e8f0'); // subtle knee highlight
    pc.rect(rightLegX - 2, feetY - 4, 6, 4, pal.boots);
    pc.rect(rightLegX, feetY - 4, 3, 1, '#94a3b8'); // boot sheen
  }

  // Sculpted tapered anime torso
  const torsoTop = feetY - 26;
  pc.rect(cx - 6, torsoTop, 13, 5, pal.outfitMain); // broad shoulders
  pc.rect(cx - 5, torsoTop + 5, 11, 5, pal.outfitMain);
  pc.rect(cx - 4, torsoTop + 10, 9, 4, pal.outfitShadow); // tapered waist
  pc.rect(cx - 6, torsoTop + 3, 3, 8, pal.outfitShadow);
  pc.rect(cx + 3, torsoTop, 4, 5, pal.outfitSecondary); // lit chest side
  pc.rect(cx + 6, torsoTop, 1, 4, pal.auraCore); // crisp rim highlight!

  // Special outfit patterns
  if (pal.accessory === 'haori_check') {
    for (let dy = 0; dy < 12; dy += 2) {
      for (let dx = -5; dx < 6; dx += 2) {
        const isBlack = ((dx + 12) / 2 + dy / 2) % 2 === 0;
        pc.rect(cx + dx, torsoTop + dy, 2, 2, isBlack ? '#111827' : '#10b981');
      }
    }
  } else if (pal.accessory === 'armor') {
    pc.rect(cx - 6, torsoTop, 13, 9, '#f8fafc');
    pc.rect(cx - 6, torsoTop + 7, 13, 2, '#cbd5e1');
    pc.rect(cx - 3, torsoTop, 2, 4, '#facc15');
    pc.rect(cx + 2, torsoTop, 2, 4, '#facc15');
    pc.rect(cx - 8, torsoTop - 1, 4, 4, '#f8fafc');
    pc.rect(cx + 5, torsoTop - 1, 4, 4, '#f8fafc');
  } else if (pal.accessory === 'sash' || pal.beltOrTrim) {
    pc.rect(cx - 5, torsoTop + 10, 11, 3, pal.beltOrTrim);
  }
  if (pal.accessory === 'tattoos') {
    pc.px(cx - 3, torsoTop + 2, '#111827');
    pc.px(cx + 1, torsoTop + 4, '#111827');
    pc.px(cx + 4, torsoTop + 7, '#111827');
    pc.px(cx - 1, torsoTop + 8, '#111827');
  }

  // Luffy chest X-scar
  if (def.id === 'luffy') {
    pc.rect(cx - 2, torsoTop + 2, 5, 8, pal.skin);
    pc.px(cx, torsoTop + 5, '#991b1b');
    pc.px(cx - 1, torsoTop + 4, '#991b1b');
    pc.px(cx + 1, torsoTop + 6, '#991b1b');
    pc.px(cx + 1, torsoTop + 4, '#991b1b');
    pc.px(cx - 1, torsoTop + 6, '#991b1b');
  }

  // Sculpted head + jawline
  const headX = cx;
  const headY = torsoTop - 9;
  pc.rect(headX - 5, headY, 11, 8, pal.skin);
  pc.rect(headX - 4, headY + 8, 9, 1, pal.skinShadow);
  pc.rect(headX - 5, headY + 5, 3, 4, pal.skinShadow);

  // Expressive anime eyes (facing right)
  if (pal.accessory !== 'blindfold' || transformed) {
    pc.rect(headX + 2, headY + 3, 3, 2, '#ffffff');
    pc.rect(headX + 3, headY + 3, 2, 2, pal.eyes);
    pc.px(headX, headY + 3, pal.eyes);
    pc.rect(headX - 1, headY + 2, 6, 1, def.palette.hair.shadow); // fierce brow
  }
  if (def.id === 'naruto') {
    pc.px(headX + 1, headY + 5, '#92400e');
    pc.px(headX + 4, headY + 5, '#92400e');
    pc.px(headX + 2, headY + 6, '#92400e');
  }
  if (def.id === 'zoro') {
    pc.px(headX, headY + 2, '#991b1b');
    pc.px(headX, headY + 4, '#991b1b');
  }

  // Back arm
  pc.rect(cx - 8, torsoTop + 2, 4, 5, pal.outfitShadow);
  pc.rect(cx - 8, torsoTop + 7, 4, 4, def.id === 'saitama' ? '#dc2626' : pal.skinShadow);

  // Hair & headgear
  drawHair(pc, headX, headY, pal, transformed);

  // Front arm (punching / guard / uppercut / victory / casting!)
  const fistColor =
    def.id === 'saitama'
      ? '#dc2626'
      : def.id === 'luffy' && (pose === 'attack2' || pose === 'uppercut')
      ? '#ef4444'
      : pal.skin;

  if (pose === 'special') {
    pc.rect(cx + 3, torsoTop + 1, 8, 4, pal.outfitMain);
    pc.rect(cx + 10, torsoTop, 5, 5, fistColor);
    pc.rect(cx + 14, torsoTop + 1, 3, 3, pal.auraCore);
  } else if (pose === 'block' || pose === 'guard') {
    pc.rect(cx + 4, torsoTop - 2, 4, 9, pal.outfitMain);
    pc.rect(cx + 5, torsoTop - 3, 4, 4, fistColor);
    pc.rect(cx + 9, torsoTop - 2, 2, 8, pal.auraCore); // energy guard gleam
  } else if (pose === 'victory') {
    pc.rect(cx + 4, torsoTop - 8, 4, 10, pal.outfitMain);
    pc.rect(cx + 4, torsoTop - 12, 4, 4, fistColor);
  } else if (pose === 'uppercut') {
    pc.rect(cx + 4, torsoTop - 6, 4, 9, pal.outfitMain);
    pc.rect(cx + 5, torsoTop - 11, 5, 5, fistColor);
    pc.rect(cx + 7, torsoTop - 12, 2, 2, '#ffffff');
  } else {
    const ax = cx + 3 + armFwdX;
    const ay = torsoTop + 3 + armFwdY;
    pc.rect(cx + 2, torsoTop + 2, Math.max(4, Math.abs(armFwdX) + 4), 4, pal.outfitMain);
    pc.rect(ax + 1, ay, 5, 4, fistColor);
    if (pose === 'attack2' && def.id === 'luffy') {
      pc.rect(cx + 3, ay + 1, 9, 2, pal.skin);
      pc.rect(cx + 11, ay - 2, 7, 7, '#dc2626');
    }
  }

  // Weapon overlay
  drawWeapon(pc, pal.weapon, cx + 5 + armFwdX * 0.5, torsoTop + 4 + armFwdY * 0.5, pose, pal.weaponGlow);

  pc.applyOutline(pal.outline);
  return pc.canvas;
}

function drawPortrait(def: FighterDef, transformed: boolean): HTMLCanvasElement {
  const pal = resolvePalette(def, transformed);
  const pc = new PixelCanvas(24, 24);
  const ctx = pc.ctx;

  const grad = ctx.createLinearGradient(0, 0, 24, 24);
  grad.addColorStop(0, transformed ? def.transform.bannerBg : '#15192e');
  grad.addColorStop(1, transformed ? def.transform.bannerAccent : def.accentColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 24, 24);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 3, 24, 1);
  ctx.fillRect(0, 12, 24, 1);
  ctx.fillRect(0, 19, 24, 1);

  pc.rect(4, 19, 16, 5, pal.outfitMain);
  pc.rect(4, 19, 4, 5, pal.outfitShadow);
  pc.rect(14, 19, 6, 5, pal.outfitSecondary);
  if (pal.accessory === 'armor') {
    pc.rect(4, 18, 16, 6, '#f8fafc');
    pc.rect(8, 18, 2, 3, '#facc15');
    pc.rect(14, 18, 2, 3, '#facc15');
  }
  if (pal.accessory === 'haori_check') {
    for (let y = 19; y < 24; y += 2) {
      for (let x = 4; x < 20; x += 2) {
        pc.rect(x, y, 2, 2, ((x + y) / 2) % 2 === 0 ? '#111827' : '#10b981');
      }
    }
  }

  pc.rect(6, 7, 12, 12, pal.skin);
  pc.rect(6, 15, 3, 4, pal.skinShadow);
  pc.rect(6, 18, 12, 1, pal.skinShadow);
  pc.rect(10, 18, 4, 2, pal.skinShadow);

  if (pal.accessory !== 'blindfold' || transformed) {
    pc.rect(8, 11, 3, 2, '#ffffff');
    pc.rect(13, 11, 3, 2, '#ffffff');
    pc.px(10, 11, pal.eyes);
    pc.px(10, 12, pal.eyes);
    pc.px(15, 11, pal.eyes);
    pc.px(15, 12, pal.eyes);
    pc.rect(8, 10, 3, 1, '#111827');
    pc.rect(13, 10, 3, 1, '#111827');
  } else {
    pc.rect(6, 10, 12, 3, '#09090b');
    pc.rect(7, 10, 10, 1, '#1e293b');
  }

  pc.rect(10, 15, 4, 1, '#7c2d12');
  if (def.id === 'naruto') {
    pc.px(7, 14, '#92400e');
    pc.px(8, 15, '#92400e');
    pc.px(15, 14, '#92400e');
    pc.px(16, 15, '#92400e');
  }
  if (def.id === 'sukuna') {
    pc.px(9, 10, '#111827');
    pc.px(14, 10, '#111827');
    pc.px(8, 14, '#111827');
    pc.px(15, 14, '#111827');
    pc.px(11, 9, '#111827');
    pc.px(12, 9, '#111827');
  }
  if (def.id === 'tanjiro') {
    pc.rect(13, 8, 3, 2, '#dc2626');
  }

  const h = pal.hair;
  if (h.type === 'bald') {
    pc.rect(7, 5, 10, 3, pal.skin);
    pc.rect(13, 6, 3, 2, '#ffffff');
  } else if (h.type === 'straw_hat') {
    pc.rect(1, 6, 22, 2, '#eab308');
    pc.rect(2, 6, 20, 1, '#fef08a');
    pc.rect(5, 2, 14, 4, '#eab308');
    pc.rect(6, 1, 12, 1, '#facc15');
    pc.rect(5, 4, 14, 2, '#dc2626');
    pc.rect(6, 8, 12, 2, h.base);
  } else {
    pc.rect(5, 4, 14, 5, h.base);
    pc.rect(4, 6, 3, 4, h.shadow);
    pc.rect(17, 6, 3, 4, h.base);
    pc.rect(7, 2, 4, 3, h.highlight);
    pc.rect(12, 2, 5, 3, h.highlight);
    pc.rect(10, 1, 4, 2, h.highlight);
    if (h.type === 'spiky_naruto') {
      pc.rect(6, 7, 12, 2, '#1e3a8a');
      pc.rect(9, 7, 6, 2, '#cbd5e1');
    }
    if (h.type === 'flame_vegeta') {
      pc.rect(8, 0, 8, 3, h.highlight);
      pc.rect(11, 8, 2, 2, h.base);
    }
    if (h.type === 'spiky_goku') {
      pc.rect(2, 5, 4, 3, h.base);
      pc.rect(18, 5, 4, 3, h.base);
    }
  }

  ctx.strokeStyle = transformed ? def.transform.bannerAccent : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 24, 24);
  return pc.canvas;
}

const ALL_POSES: SpritePose[] = [
  'idle0',
  'idle1',
  'run0',
  'run1',
  'run2',
  'run3',
  'attack1',
  'attack2',
  'special',
  'charge',
  'air_dash',
  'uppercut',
  'guard',
  'victory',
  'hit',
  'block',
  'jump',
  'ko',
];

export function getFighterSprites(id: FighterId): BakedFighterSprites {
  const existing = cache.get(id);
  if (existing) return existing;

  const def = FIGHTER_MAP[id];
  const normal = {} as Record<SpritePose, HTMLCanvasElement>;
  const normalFlash = {} as Record<SpritePose, HTMLCanvasElement>;
  const transformed = {} as Record<SpritePose, HTMLCanvasElement>;
  const transformedFlash = {} as Record<SpritePose, HTMLCanvasElement>;

  for (const pose of ALL_POSES) {
    normal[pose] = drawFighterPose(def, pose, false);
    normalFlash[pose] = makeFlashCanvas(normal[pose], '#ffffff');
    transformed[pose] = drawFighterPose(def, pose, true);
    transformedFlash[pose] = makeFlashCanvas(transformed[pose], def.transform.bannerAccent);
  }

  const baked: BakedFighterSprites = {
    normal,
    normalFlash,
    transformed,
    transformedFlash,
    portrait: drawPortrait(def, false),
    portraitTransformed: drawPortrait(def, true),
  };
  cache.set(id, baked);
  return baked;
}
