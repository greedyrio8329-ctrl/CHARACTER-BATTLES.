import type { FighterId } from '../types';

export interface HdSpriteAsset {
  img: HTMLImageElement;
  flashWhite: HTMLCanvasElement;
  /** Articulated lower body (planted legs/boots) for zero-floating grounded locomotion */
  legsImg: HTMLCanvasElement;
  /** Articulated upper body (head, torso, arms, cape, weapons) pivoting smoothly at the waist */
  upperImg: HTMLCanvasElement;
  /** Split line ratio (0..1 from top) defining the waist pivot */
  waistSplit: number;
  w: number;
  h: number;
  headCropY: number;
  headCropH: number;
  worldHeight: number;
}

interface HdMeta {
  headCropY: number;
  headCropH: number;
  worldHeight: number;
  waistSplit?: number;
}

const AVAILABLE_HD: Record<FighterId, HdMeta> = {
  goku: { headCropY: 0.0, headCropH: 0.44, worldHeight: 68, waistSplit: 0.56 },
  naruto: { headCropY: 0.0, headCropH: 0.44, worldHeight: 67, waistSplit: 0.56 },
  luffy: { headCropY: 0.0, headCropH: 0.44, worldHeight: 68, waistSplit: 0.55 },
  ichigo: { headCropY: 0.04, headCropH: 0.46, worldHeight: 79, waistSplit: 0.58 },
  gojo: { headCropY: 0.0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.56 },
  sukuna: { headCropY: 0.0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.57 },
  saitama: { headCropY: 0.0, headCropH: 0.44, worldHeight: 69, waistSplit: 0.56 },
  tanjiro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 72, waistSplit: 0.58 },
  levi: { headCropY: 0.06, headCropH: 0.48, worldHeight: 74, waistSplit: 0.58 },
  zoro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 75, waistSplit: 0.57 },
  vegeta: { headCropY: 0.0, headCropH: 0.44, worldHeight: 72, waistSplit: 0.58 },
  sasuke: { headCropY: 0.02, headCropH: 0.45, worldHeight: 72, waistSplit: 0.57 },
};

const AVAILABLE_HD_TRANSFORMED: Record<FighterId, HdMeta> = {
  goku: { headCropY: 0.0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.58 },
  naruto: { headCropY: 0.0, headCropH: 0.44, worldHeight: 69, waistSplit: 0.56 },
  luffy: { headCropY: 0.0, headCropH: 0.44, worldHeight: 72, waistSplit: 0.56 },
  ichigo: { headCropY: 0.06, headCropH: 0.44, worldHeight: 79, waistSplit: 0.58 },
  gojo: { headCropY: 0.0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.56 },
  sukuna: { headCropY: 0.0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.57 },
  saitama: { headCropY: 0.0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.56 },
  tanjiro: { headCropY: 0.02, headCropH: 0.44, worldHeight: 74, waistSplit: 0.58 },
  levi: { headCropY: 0.06, headCropH: 0.48, worldHeight: 75, waistSplit: 0.58 },
  zoro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 77, waistSplit: 0.57 },
  vegeta: { headCropY: 0.0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.58 },
  sasuke: { headCropY: 0.02, headCropH: 0.45, worldHeight: 74, waistSplit: 0.57 },
};

const AVAILABLE_HD_ATTACK: Record<FighterId, HdMeta> = {
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.55 },
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 68, waistSplit: 0.56 },
  luffy: { headCropY: 0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.55 },
  ichigo: { headCropY: 0.04, headCropH: 0.46, worldHeight: 80, waistSplit: 0.58 },
  gojo: { headCropY: 0, headCropH: 0.44, worldHeight: 71, waistSplit: 0.56 },
  sukuna: { headCropY: 0, headCropH: 0.44, worldHeight: 72, waistSplit: 0.57 },
  saitama: { headCropY: 0, headCropH: 0.44, worldHeight: 67, waistSplit: 0.55 },
  tanjiro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 70, waistSplit: 0.57 },
  levi: { headCropY: 0.06, headCropH: 0.48, worldHeight: 73, waistSplit: 0.58 },
  zoro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 77, waistSplit: 0.57 },
  vegeta: { headCropY: 0, headCropH: 0.44, worldHeight: 71, waistSplit: 0.56 },
  sasuke: { headCropY: 0.02, headCropH: 0.45, worldHeight: 71, waistSplit: 0.57 },
};

const AVAILABLE_HD_TRANSFORMED_ATTACK: Record<FighterId, HdMeta> = {
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 75, waistSplit: 0.57 },
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 72, waistSplit: 0.56 },
  luffy: { headCropY: 0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.56 },
  ichigo: { headCropY: 0.04, headCropH: 0.46, worldHeight: 80, waistSplit: 0.58 },
  gojo: { headCropY: 0, headCropH: 0.44, worldHeight: 72, waistSplit: 0.56 },
  sukuna: { headCropY: 0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.57 },
  saitama: { headCropY: 0, headCropH: 0.44, worldHeight: 68, waistSplit: 0.55 },
  tanjiro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 72, waistSplit: 0.57 },
  levi: { headCropY: 0.06, headCropH: 0.48, worldHeight: 70, waistSplit: 0.57 },
  zoro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 77, waistSplit: 0.57 },
  vegeta: { headCropY: 0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.56 },
  sasuke: { headCropY: 0.02, headCropH: 0.45, worldHeight: 68, waistSplit: 0.56 },
};

const AVAILABLE_HD_BEAM: Partial<Record<FighterId, HdMeta>> = {
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 66, waistSplit: 0.56 },
  vegeta: { headCropY: 0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.56 },
};

const AVAILABLE_HD_TRANSFORMED_BEAM: Partial<Record<FighterId, HdMeta>> = {
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.57 },
  vegeta: { headCropY: 0, headCropH: 0.44, worldHeight: 73, waistSplit: 0.56 },
};

const AVAILABLE_HD_RUN: Partial<Record<FighterId, [HdMeta, HdMeta]>> = {
  luffy: [
    { headCropY: 0, headCropH: 0.44, worldHeight: 68, waistSplit: 0.56 },
    { headCropY: 0, headCropH: 0.44, worldHeight: 66, waistSplit: 0.56 },
  ],
  naruto: [
    { headCropY: 0, headCropH: 0.44, worldHeight: 64, waistSplit: 0.56 },
    { headCropY: 0, headCropH: 0.44, worldHeight: 64, waistSplit: 0.56 },
  ],
  goku: [
    { headCropY: 0, headCropH: 0.44, worldHeight: 67, waistSplit: 0.56 },
    { headCropY: 0, headCropH: 0.44, worldHeight: 67, waistSplit: 0.56 },
  ],
  vegeta: [
    { headCropY: 0, headCropH: 0.44, worldHeight: 71, waistSplit: 0.56 },
    { headCropY: 0, headCropH: 0.44, worldHeight: 71, waistSplit: 0.56 },
  ],
  ichigo: [
    { headCropY: 0.04, headCropH: 0.44, worldHeight: 62, waistSplit: 0.56 },
    { headCropY: 0.04, headCropH: 0.44, worldHeight: 58, waistSplit: 0.56 },
  ],
  zoro: [
    { headCropY: 0.02, headCropH: 0.46, worldHeight: 72, waistSplit: 0.56 },
    { headCropY: 0.02, headCropH: 0.46, worldHeight: 73, waistSplit: 0.56 },
  ],
};

const AVAILABLE_HD_TRANSFORMED_RUN: Partial<Record<FighterId, HdMeta>> = {
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 69, waistSplit: 0.56 },
};

const AVAILABLE_HD_DASH: Partial<Record<FighterId, HdMeta>> = {
  luffy: { headCropY: 0, headCropH: 0.44, worldHeight: 66, waistSplit: 0.56 },
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 62, waistSplit: 0.56 },
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 64, waistSplit: 0.56 },
};

const AVAILABLE_HD_TRANSFORMED_DASH: Partial<Record<FighterId, HdMeta>> = {
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 69, waistSplit: 0.56 },
};

const AVAILABLE_HD_JUMP: Partial<Record<FighterId, HdMeta>> = {
  luffy: { headCropY: 0, headCropH: 0.44, worldHeight: 69, waistSplit: 0.56 },
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 66, waistSplit: 0.56 },
};

const AVAILABLE_HD_GUARD: Partial<Record<FighterId, HdMeta>> = {
  luffy: { headCropY: 0, headCropH: 0.44, worldHeight: 66, waistSplit: 0.56 },
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 65, waistSplit: 0.56 },
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 67, waistSplit: 0.56 },
  vegeta: { headCropY: 0, headCropH: 0.44, worldHeight: 70, waistSplit: 0.56 },
  zoro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 74, waistSplit: 0.56 },
};

const AVAILABLE_HD_HIT: Partial<Record<FighterId, HdMeta>> = {
  luffy: { headCropY: 0, headCropH: 0.44, worldHeight: 67, waistSplit: 0.56 },
  naruto: { headCropY: 0, headCropH: 0.44, worldHeight: 66, waistSplit: 0.56 },
  goku: { headCropY: 0, headCropH: 0.44, worldHeight: 68, waistSplit: 0.56 },
  vegeta: { headCropY: 0, headCropH: 0.44, worldHeight: 71, waistSplit: 0.56 },
  ichigo: { headCropY: 0.04, headCropH: 0.46, worldHeight: 79, waistSplit: 0.57 },
  zoro: { headCropY: 0.02, headCropH: 0.46, worldHeight: 74, waistSplit: 0.56 },
};

const loadedCache = new Map<string, HdSpriteAsset>();
const loadingSet = new Set<string>();
const listeners = new Set<() => void>();

export function onHdSpritesReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function makeWhiteFlash(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function slicePart(img: HTMLImageElement, sy: number, sh: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = sh;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, sy, img.naturalWidth, sh, 0, 0, img.naturalWidth, sh);
  return c;
}

function loadByKey(key: string, url: string, meta: HdMeta): HdSpriteAsset | null {
  const cached = loadedCache.get(key);
  if (cached) return cached;

  if (!loadingSet.has(key)) {
    loadingSet.add(key);
    const img = new Image();
    img.src = url;
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) {
        loadingSet.delete(key);
        return;
      }
      try {
        const split = meta.waistSplit ?? 0.56;
        const splitY = Math.round(h * split);
        const overlap = Math.max(4, Math.round(h * 0.045));
        loadedCache.set(key, {
          img,
          flashWhite: makeWhiteFlash(img),
          legsImg: slicePart(img, Math.max(0, splitY - overlap), h - Math.max(0, splitY - overlap)),
          upperImg: slicePart(img, 0, Math.min(h, splitY + overlap)),
          waistSplit: split,
          w,
          h,
          headCropY: meta.headCropY,
          headCropH: meta.headCropH,
          worldHeight: meta.worldHeight,
        });
        for (const cb of listeners) cb();
      } catch {
        loadingSet.delete(key);
      }
    };
    img.onerror = () => {
      loadingSet.delete(key);
    };
  }
  return null;
}

export function getHdSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  if (transformed) {
    const tMeta = AVAILABLE_HD_TRANSFORMED[id];
    const tAsset = loadByKey(`${id}_t`, `/sprites/${id}_t.png`, tMeta);
    if (tAsset) return tAsset;
  }
  const meta = AVAILABLE_HD[id];
  return loadByKey(id, `/sprites/${id}.png`, meta);
}

export function getHdAttackSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  if (transformed) {
    const tMeta = AVAILABLE_HD_TRANSFORMED_ATTACK[id];
    if (tMeta) return loadByKey(`${id}_t_atk`, `/sprites/${id}_t_atk.png`, tMeta);
    return null;
  }
  const meta = AVAILABLE_HD_ATTACK[id];
  return loadByKey(`${id}_atk`, `/sprites/${id}_atk.png`, meta);
}

export function getHdBeamSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  if (transformed) {
    const tMeta = AVAILABLE_HD_TRANSFORMED_BEAM[id];
    if (tMeta) return loadByKey(`${id}_t_beam`, `/sprites/${id}_t_beam.png`, tMeta);
    return null;
  }
  const meta = AVAILABLE_HD_BEAM[id];
  if (!meta) return null;
  return loadByKey(`${id}_beam`, `/sprites/${id}_beam.png`, meta);
}

export function getHdRunSprite(id: FighterId, frame: 0 | 1, transformed = false): HdSpriteAsset | null {
  if (transformed) {
    const tMeta = AVAILABLE_HD_TRANSFORMED_RUN[id];
    if (tMeta) return loadByKey(`${id}_t_run`, `/sprites/${id}_t_run.png`, tMeta);
    return null;
  }
  const pair = AVAILABLE_HD_RUN[id];
  if (!pair) return null;
  const idx = frame === 0 ? 1 : 2;
  return loadByKey(`${id}_run${idx}`, `/sprites/${id}_run${idx}.png`, pair[frame]);
}

export function getHdDashSprite(id: FighterId, transformed = false): HdSpriteAsset | null {
  if (transformed) {
    const tMeta = AVAILABLE_HD_TRANSFORMED_DASH[id];
    if (tMeta) return loadByKey(`${id}_t_dash`, `/sprites/${id}_t_dash.png`, tMeta);
    return null;
  }
  const meta = AVAILABLE_HD_DASH[id];
  if (!meta) return null;
  return loadByKey(`${id}_dash`, `/sprites/${id}_dash.png`, meta);
}

export function getHdJumpSprite(id: FighterId): HdSpriteAsset | null {
  const meta = AVAILABLE_HD_JUMP[id];
  if (!meta) return null;
  return loadByKey(`${id}_jump`, `/sprites/${id}_jump.png`, meta);
}

export function getHdGuardSprite(id: FighterId): HdSpriteAsset | null {
  const meta = AVAILABLE_HD_GUARD[id];
  if (!meta) return null;
  return loadByKey(`${id}_guard`, `/sprites/${id}_guard.png`, meta);
}

export function getHdHitSprite(id: FighterId): HdSpriteAsset | null {
  const meta = AVAILABLE_HD_HIT[id];
  if (!meta) return null;
  return loadByKey(`${id}_hit`, `/sprites/${id}_hit.png`, meta);
}

export function preloadAllHdSprites(): void {
  for (const id of Object.keys(AVAILABLE_HD) as FighterId[]) {
    getHdSprite(id, false);
    getHdSprite(id, true);
    getHdAttackSprite(id, false);
  }
  for (const id of Object.keys(AVAILABLE_HD_TRANSFORMED_ATTACK) as FighterId[]) {
    getHdAttackSprite(id, true);
  }
  for (const id of Object.keys(AVAILABLE_HD_BEAM) as FighterId[]) {
    getHdBeamSprite(id, false);
  }
  for (const id of Object.keys(AVAILABLE_HD_TRANSFORMED_BEAM) as FighterId[]) {
    getHdBeamSprite(id, true);
  }
  for (const id of Object.keys(AVAILABLE_HD_RUN) as FighterId[]) {
    getHdRunSprite(id, 0);
    getHdRunSprite(id, 1);
  }
  for (const id of Object.keys(AVAILABLE_HD_TRANSFORMED_RUN) as FighterId[]) {
    getHdRunSprite(id, 0, true);
  }
  for (const id of Object.keys(AVAILABLE_HD_DASH) as FighterId[]) {
    getHdDashSprite(id, false);
  }
  for (const id of Object.keys(AVAILABLE_HD_TRANSFORMED_DASH) as FighterId[]) {
    getHdDashSprite(id, true);
  }
  for (const id of Object.keys(AVAILABLE_HD_JUMP) as FighterId[]) {
    getHdJumpSprite(id);
  }
  for (const id of Object.keys(AVAILABLE_HD_GUARD) as FighterId[]) {
    getHdGuardSprite(id);
  }
  for (const id of Object.keys(AVAILABLE_HD_HIT) as FighterId[]) {
    getHdHitSprite(id);
  }
}
