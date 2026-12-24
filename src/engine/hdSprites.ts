import type { FighterId } from '../types';

export interface HdSpriteAsset {
  /** Sliced uniform 128x96 grid-snapped, palette-locked pixel-art cell */
  img: HTMLCanvasElement;
  /** Pre-baked crisp solid white hit-flash / smear silhouette */
  flashWhite: HTMLCanvasElement;
  /** Cell dimensions (always 128x96 across every fighter & frame!) */
  w: number;
  h: number;
  /** Foot-baseline anchor inside the 128x96 cell (64, 92) */
  anchorX: number;
  anchorY: number;
  /** Tight opaque bounding content size inside cell */
  contentW: number;
  contentH: number;
  /** Exact head-and-shoulders square crop [x, y, w, h] inside cell */
  headCrop: [number, number, number, number];
  worldHeight: number;
}

interface AtlasFrameMeta {
  x: number;
  y: number;
  w: number;
  h: number;
  worldHeight: number;
  contentW: number;
  contentH: number;
  headCrop: [number, number, number, number];
}

interface AtlasManifest {
  cellW: number;
  cellH: number;
  anchorX: number;
  anchorY: number;
  paletteColors: number;
  fighters: Partial<Record<FighterId, { sheet: string; frames: Record<string, AtlasFrameMeta> }>>;
}

const loadedCache = new Map<string, HdSpriteAsset>();
const listeners = new Set<() => void>();
let atlasPromise: Promise<void> | null = null;
let atlasLoaded = false;

export function onHdSpritesReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function notifyListeners(): void {
  for (const cb of listeners) cb();
}

function sliceCell(
  sheet: HTMLImageElement,
  fx: number,
  fy: number,
  fw: number,
  fh: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = fw;
  c.height = fh;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, fx, fy, fw, fh, 0, 0, fw, fh);
  return c;
}

function makeWhiteFlash(cell: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = cell.width;
  c.height = cell.height;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cell, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function loadFighterSheet(
  id: FighterId,
  url: string,
  frames: Record<string, AtlasFrameMeta>,
  anchorX: number,
  anchorY: number
): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      try {
        if (!img.naturalWidth || !img.naturalHeight) {
          resolve();
          return;
        }
        for (const [slot, meta] of Object.entries(frames)) {
          const cell = sliceCell(img, meta.x, meta.y, meta.w, meta.h);
          const asset: HdSpriteAsset = {
            img: cell,
            flashWhite: makeWhiteFlash(cell),
            w: meta.w,
            h: meta.h,
            anchorX,
            anchorY,
            contentW: meta.contentW,
            contentH: meta.contentH,
            headCrop: meta.headCrop,
            worldHeight: meta.worldHeight,
          };
          loadedCache.set(`${id}:${slot}`, asset);
        }
        notifyListeners();
      } catch {
        // Fallback safely to procedural sprites if canvas slicing fails
      }
      resolve();
    };
    img.onerror = () => resolve();
  });
}

export function preloadAllHdSprites(): void {
  if (atlasPromise || atlasLoaded) return;
  atlasPromise = (async () => {
    try {
      const res = await fetch('/sprites/sheets/atlas.json');
      if (!res.ok) return;
      const manifest = (await res.json()) as AtlasManifest;
      const jobs: Promise<void>[] = [];
      for (const [fid, entry] of Object.entries(manifest.fighters) as Array<
        [FighterId, { sheet: string; frames: Record<string, AtlasFrameMeta> } | undefined]
      >) {
        if (!entry) continue;
        jobs.push(loadFighterSheet(fid, entry.sheet, entry.frames, manifest.anchorX, manifest.anchorY));
      }
      await Promise.all(jobs);
      atlasLoaded = true;
    } catch {
      // Safe fallback to procedural 56x62 sprites
    }
  })();
}

function getSlot(id: FighterId, slot: string): HdSpriteAsset | null {
  if (!atlasPromise && !atlasLoaded) preloadAllHdSprites();
  return loadedCache.get(`${id}:${slot}`) ?? null;
}

export function getHdSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  if (transformed) {
    const t = getSlot(id, 't');
    if (t) return t;
  }
  return getSlot(id, 'base');
}

export function getHdAttackSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  return getSlot(id, transformed ? 't_atk' : 'atk');
}

export function getHdBeamSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  return getSlot(id, transformed ? 't_beam' : 'beam');
}

export function getHdRunSprite(id: FighterId, frame: 0 | 1, transformed = false): HdSpriteAsset | null {
  if (transformed) return getSlot(id, 't_run');
  return getSlot(id, frame === 0 ? 'run1' : 'run2');
}

export function getHdDashSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  return getSlot(id, transformed ? 't_dash' : 'dash');
}

export function getHdJumpSprite(id: FighterId): HdSpriteAsset | null {
  return getSlot(id, 'jump');
}

export function getHdGuardSprite(id: FighterId): HdSpriteAsset | null {
  return getSlot(id, 'guard');
}

export function getHdHitSprite(id: FighterId): HdSpriteAsset | null {
  return getSlot(id, 'hit');
}
