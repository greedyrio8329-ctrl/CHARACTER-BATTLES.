import React, { useEffect, useRef, useState } from 'react';
import { FIGHTER_MAP } from '../data/fighters';
import { getHdSprite, onHdSpritesReady } from '../engine/hdSprites';
import { getFighterSprites } from '../engine/sprites';
import type { FighterId } from '../types';

interface Props {
  id: FighterId;
  size?: number;
  transformed?: boolean;
  className?: string;
}

export const FighterPortrait: React.FC<Props> = ({ id, size = 48, transformed = false, className }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => onHdSpritesReady(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const hd = getHdSprite(id, transformed);
    if (hd) {
      const def = FIGHTER_MAP[id];
      const grad = ctx.createLinearGradient(0, 0, cw, ch);
      grad.addColorStop(0, transformed ? def.transform.bannerBg : '#10162c');
      grad.addColorStop(1, transformed ? def.transform.bannerAccent : def.accentColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);

      // Crisp diagonal anime speed lines behind portrait!
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, ch * 0.22, cw, 2);
      ctx.fillRect(0, ch * 0.62, cw, 2);

      // Draw zoomed head-and-shoulders crop centered inside portrait square
      const cropH = Math.round(hd.h * hd.headCropH);
      const cropY = Math.round(hd.h * hd.headCropY);
      const cropW = Math.min(hd.w, cropH);
      const cropX = Math.round((hd.w - cropW) * 0.5);
      ctx.drawImage(hd.img, cropX, cropY, cropW, cropH, 0, 2, cw, ch - 2);

      if (transformed) {
        ctx.strokeStyle = def.transform.bannerAccent;
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, cw - 4, ch - 4);
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, cw - 2, ch - 2);
      }
      return;
    }

    // Fallback procedural portrait (e.g., Sasuke until generated)
    const sprites = getFighterSprites(id);
    const src = transformed ? sprites.portraitTransformed : sprites.portrait;
    ctx.drawImage(src, 0, 0, cw, ch);
  }, [id, transformed, tick]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      className={className}
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
};
