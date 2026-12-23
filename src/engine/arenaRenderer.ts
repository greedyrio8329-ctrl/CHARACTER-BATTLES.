import type { ArenaDef, ArenaId } from '../types';

export const VIRTUAL_W = 640;
export const VIRTUAL_H = 360;

export const STAGE_HALF_X = 228;
export const STAGE_HALF_Y = 68;
export const STAGE_CENTER_X = 320;
export const STAGE_CENTER_Y = 248;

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
      arena.weather === 'rain' ? 95 : arena.weather === 'stars' ? 56 : arena.weather === 'none' ? 0 : 38;
    for (let i = 0; i < count; i++) {
      this.weather.push({
        x: Math.random() * VIRTUAL_W,
        y: Math.random() * VIRTUAL_H,
        speed:
          arena.weather === 'rain'
            ? 320 + Math.random() * 140
            : arena.weather === 'embers'
            ? -48 - Math.random() * 34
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

  // Far parallax sky layer (drawn BEFORE camera zoom/pan for authentic 2.5D depth!)
  public drawSkyParallax(
    ctx: CanvasRenderingContext2D,
    arena: ArenaDef,
    time: number,
    camX: number,
    domainTint: { kind: string; intensity: number } | null,
    skySplit: number
  ): void {
    const bands = 16;
    const skyBottomY = 230;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const y = Math.floor(t * skyBottomY);
      const h = Math.ceil(skyBottomY / bands) + 2;
      ctx.fillStyle =
        t < 0.48
          ? lerpColor(arena.skyTop, arena.skyMid, t / 0.48)
          : lerpColor(arena.skyMid, arena.skyBottom, (t - 0.48) / 0.52);
      ctx.fillRect(0, y, VIRTUAL_W, h);
    }

    // Sub-horizon lower backdrop
    ctx.fillStyle =
      arena.id === 'volcanic_rift'
        ? '#5c140a'
        : arena.id === 'floating_dojo'
        ? '#3f1e38'
        : arena.platformFaceDark;
    ctx.fillRect(0, skyBottomY, VIRTUAL_W, VIRTUAL_H - skyBottomY);

    const pFar = -camX * 0.14;
    const pMid = -camX * 0.34;

    if (arena.id === 'floating_dojo') {
      // Giant sunset sun + parallax clouds + floating temple islands
      drawPixelCircle(ctx, 320 + pFar, 138, 48, '#ff9e43');
      drawPixelCircle(ctx, 320 + pFar, 138, 40, '#ffd166');
      drawPixelCircle(ctx, 320 + pFar, 138, 30, '#fef08a');
      for (let i = 0; i < 7; i++) {
        const cx = ((i * 112 + time * (5 + (i % 2) * 3) + pMid) % (VIRTUAL_W + 150)) - 75;
        const cy = 62 + (i % 3) * 36;
        ctx.fillStyle = i % 2 === 0 ? '#7d3a58' : '#a84d55';
        ctx.fillRect(Math.round(cx), cy, 78, 9);
        ctx.fillRect(Math.round(cx + 12), cy - 6, 46, 7);
        ctx.fillStyle = '#f29f67';
        ctx.fillRect(Math.round(cx + 8), cy + 7, 62, 2);
      }
      drawMountainStrip(ctx, 188, 46, '#3b1f40', 0.032, pFar);
      drawMountainStrip(ctx, 200, 28, '#28132d', 0.055, pMid);
      drawMiniIsland(ctx, 88 + pMid, 124 + Math.round(Math.sin(time * 0.9) * 4), '#4a2b3f', '#c93c2e');
      drawMiniIsland(ctx, 552 + pMid, 112 + Math.round(Math.cos(time * 0.8) * 4), '#4a2b3f', '#c93c2e');
      for (let x = -40; x < VIRTUAL_W + 80; x += 48) {
        const cy = 292 + Math.round(Math.sin(x * 0.06 + time * 0.6) * 4);
        ctx.fillStyle = '#9c4352';
        ctx.fillRect(Math.round(x + pMid * 0.6), cy, 56, 78);
        ctx.fillStyle = '#e07a5f';
        ctx.fillRect(Math.round(x + 4 + pMid * 0.6), cy, 46, 5);
      }
    } else if (arena.id === 'tournament_ring') {
      drawPixelCircle(ctx, 520 + pFar, 56, 26, '#fef08a');
      drawPixelCircle(ctx, 520 + pFar, 56, 18, '#ffffff');
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 130 + time * 8 + pMid) % (VIRTUAL_W + 130)) - 65;
        const cy = 34 + (i % 3) * 24;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(cx), cy, 62, 12);
        ctx.fillRect(Math.round(cx + 10), cy - 7, 38, 8);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(Math.round(cx), cy + 10, 62, 2);
      }
      // Stadium stands + lively animated crowd silhouettes
      ctx.fillStyle = '#1e4e73';
      ctx.fillRect(0, 146, VIRTUAL_W, 64);
      ctx.fillStyle = '#d7d5cb';
      ctx.fillRect(0, 162, VIRTUAL_W, 4);
      ctx.fillRect(0, 178, VIRTUAL_W, 4);
      for (let x = -16; x < VIRTUAL_W + 24; x += 8) {
        const bob = Math.sin(time * 10 + x * 0.4) > 0.3 ? -3 : 0;
        const col = (x * 7) % 3 === 0 ? '#f87171' : (x * 3) % 2 === 0 ? '#fde047' : '#e0f2fe';
        const sx = Math.round(x + ((pMid * 0.6) % 8));
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx, 150 + bob, 5, 11);
        ctx.fillStyle = col;
        ctx.fillRect(sx + 1, 151 + bob, 3, 4);
      }
      ctx.fillStyle = '#2f855a';
      ctx.fillRect(0, 276, VIRTUAL_W, 90);
      ctx.fillStyle = '#276749';
      for (let x = -32; x < VIRTUAL_W + 32; x += 32) {
        ctx.fillRect(Math.round(x + pMid * 0.4), 276, 16, 90);
      }
    } else if (arena.id === 'shibuya_night') {
      drawPixelCircle(ctx, 112 + pFar, 56, 22, '#e2e8f0');
      drawPixelCircle(ctx, 120 + pFar, 52, 20, arena.skyTop);
      const bldgs = [
        [-20, 74, 48], [26, 56, 40], [66, 92, 54], [118, 48, 46], [162, 84, 52],
        [212, 42, 48], [258, 72, 58], [314, 50, 44], [356, 76, 54], [408, 38, 48],
        [454, 66, 58], [510, 48, 52], [560, 82, 58], [614, 54, 56],
      ];
      bldgs.forEach(([bx, by, bw], idx) => {
        const sx = Math.round(bx + pMid * 0.65);
        ctx.fillStyle = idx % 2 === 0 ? '#0c0f22' : '#141937';
        ctx.fillRect(sx, by, bw, 210 - by);
        for (let wy = by + 8; wy < 194; wy += 9) {
          for (let wx = sx + 5; wx < sx + bw - 6; wx += 8) {
            const flicker = (wx * 13 + wy * 7 + Math.floor(time * 0.6)) % 9;
            if (flicker < 3) {
              ctx.fillStyle = flicker === 0 ? '#fde047' : flicker === 1 ? '#38bdf8' : '#e879f9';
              ctx.fillRect(wx, wy, 4, 4);
            }
          }
        }
        if (idx % 3 === 1) {
          const pulse = Math.sin(time * 4 + idx) > -0.25;
          ctx.fillStyle = pulse ? (idx % 2 === 0 ? '#ec4899' : '#22d3ee') : '#334155';
          ctx.fillRect(sx + 4, by + 12, 6, 36);
        }
      });
      ctx.fillStyle = '#070812';
      ctx.fillRect(0, 278, VIRTUAL_W, 88);
      for (let x = 16; x < VIRTUAL_W; x += 64) {
        ctx.fillStyle = x % 128 === 16 ? 'rgba(236,72,153,0.24)' : 'rgba(56,189,248,0.24)';
        ctx.fillRect(Math.round(x + pMid * 0.4), 298 + Math.round(Math.sin(time * 3 + x) * 2), 36, 4);
      }
    } else if (arena.id === 'volcanic_rift') {
      drawMountainStrip(ctx, 192, 68, '#230d10', 0.04, pFar);
      drawMountainStrip(ctx, 206, 44, '#18080a', 0.068, pMid);
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 5; i++) {
        const fx = Math.round(78 + i * 124 + pMid * 0.5);
        ctx.fillRect(fx, 152, 3, 52);
        ctx.fillRect(fx + 3, 166, 2, 26);
      }
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(0, 280, VIRTUAL_W, 86);
      for (let x = -20; x < VIRTUAL_W + 40; x += 22) {
        const h = Math.round(Math.sin(time * 3.2 + x * 0.12) * 4);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x, 282 + h, 18, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 3, 287 + h, 8, 4);
      }
    } else if (arena.id === 'infinite_void') {
      for (let i = 0; i < 6; i++) {
        const nx = 68 + i * 106 + Math.sin(time * 0.4 + i) * 18 + pFar;
        const ny = 78 + (i % 2) * 48;
        drawPixelCircle(
          ctx,
          nx,
          ny,
          56,
          i % 2 === 0 ? 'rgba(139,92,246,0.18)' : 'rgba(34,211,238,0.16)'
        );
      }
      for (let i = 0; i < 18; i++) {
        const ox = (i * 48 + time * 12 + pMid) % VIRTUAL_W;
        const oy = 38 + Math.sin(time + i) * 36 + (i % 3) * 38;
        ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#c084fc';
        ctx.fillRect(Math.round(ox), Math.round(oy), 3, 3);
        ctx.fillRect(Math.round(ox + 1), Math.round(oy - 1), 1, 5);
      }
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(320 + pFar, 168, 190, 46, -0.06, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Domain expansion dramatic sky takeover!
    if (domainTint && domainTint.intensity > 0.01) {
      this.drawDomainSky(ctx, domainTint.kind, domainTint.intensity, time);
    }

    // Saitama Serious Punch sky-splitting rift!
    if (skySplit > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, skySplit);
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(0, 118);
      ctx.lineTo(VIRTUAL_W, 84);
      ctx.lineTo(VIRTUAL_W, 134);
      ctx.lineTo(0, 152);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 135);
      ctx.lineTo(VIRTUAL_W, 108);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawDomainSky(
    ctx: CanvasRenderingContext2D,
    kind: string,
    alpha: number,
    time: number
  ): void {
    ctx.save();
    ctx.globalAlpha = Math.min(0.84, alpha);
    if (kind === 'void') {
      ctx.fillStyle = '#030512';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      for (let r = 24; r < 340; r += 34) {
        const rad = (r + time * 85) % 340;
        ctx.strokeStyle = rad % 68 < 34 ? '#67e8f9' : '#a855f7';
        ctx.globalAlpha = Math.min(0.55, alpha * (1 - rad / 350));
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(320, 158, rad * 1.35, rad * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0f2fe';
      for (let i = 0; i < 24; i++) {
        const x = (i * 67 + time * 320) % VIRTUAL_W;
        ctx.fillRect(Math.round(x), (i * 19) % 210, 38, 1);
      }
    } else if (kind === 'shrine') {
      ctx.fillStyle = '#28030a';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      drawPixelCircle(ctx, 320, 118, 72, '#9f1239');
      drawPixelCircle(ctx, 320, 118, 58, '#e11d48');
      // Towering Malevolent Shrine silhouette rising from fog!
      const rise = Math.round((1 - Math.min(1, alpha * 1.4)) * 36);
      const sy = 104 + rise;
      ctx.fillStyle = '#0a070b';
      ctx.fillRect(246, sy + 56, 148, 72);
      // Glowing demon shrine doorway & teeth arches
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(290, sy + 72, 60, 48);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(306, sy + 86, 8, 5);
      ctx.fillRect(326, sy + 86, 8, 5);
      // Curved pagoda roofs
      ctx.fillStyle = '#0a070b';
      ctx.fillRect(210, sy + 46, 220, 12);
      ctx.fillRect(230, sy + 32, 180, 14);
      ctx.fillRect(256, sy + 18, 128, 14);
      ctx.fillRect(282, sy + 6, 76, 12);
      ctx.fillRect(306, sy - 6, 28, 12);
      // White slash flashes ripping across sky
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      for (let i = 0; i < 10; i++) {
        const lx = (i * 93 + Math.floor(time * 28) * 37) % VIRTUAL_W;
        const ly = (i * 47 + Math.floor(time * 22) * 23) % 240;
        ctx.fillRect(lx, ly, 48, 1);
      }
    } else if (kind === 'gold' || kind === 'solar') {
      ctx.fillStyle = kind === 'solar' ? '#431407' : '#2b1b03';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      ctx.strokeStyle = 'rgba(253,224,71,0.42)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + time * 0.45;
        ctx.beginPath();
        ctx.moveTo(320, 160);
        ctx.lineTo(320 + Math.cos(ang) * 380, 160 + Math.sin(ang) * 260);
        ctx.stroke();
      }
    } else if (kind === 'gear5') {
      ctx.fillStyle = '#1b182e';
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      for (let i = 0; i < 9; i++) {
        drawPixelCircle(
          ctx,
          (i * 92 + time * 26) % VIRTUAL_W,
          60 + (i % 3) * 34,
          26,
          'rgba(248,250,252,0.24)'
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
    const bl = project(-STAGE_HALF_X, STAGE_HALF_Y);
    const br = project(STAGE_HALF_X, STAGE_HALF_Y);
    const tl = project(-STAGE_HALF_X, -STAGE_HALF_Y);
    const tr = project(STAGE_HALF_X, -STAGE_HALF_Y);
    const dropH = 38;

    // Grounded under-shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(
      Math.round(bl.sx + 8),
      Math.round(bl.groundY + dropH - 3),
      Math.round(br.sx - bl.sx - 16),
      12
    );

    // Extruded 2.5D cliff/stone front wall
    ctx.beginPath();
    ctx.moveTo(bl.sx, bl.groundY);
    ctx.lineTo(br.sx, br.groundY);
    ctx.lineTo(br.sx, br.groundY + dropH);
    ctx.lineTo(bl.sx, bl.groundY + dropH);
    ctx.closePath();
    ctx.fillStyle = arena.platformFace;
    ctx.fill();

    const blocks = 16;
    for (let i = 0; i < blocks; i++) {
      const bx = bl.sx + ((br.sx - bl.sx) * i) / blocks;
      const bw = (br.sx - bl.sx) / blocks;
      ctx.fillStyle = i % 2 === 0 ? arena.platformFaceDark : arena.platformFace;
      ctx.fillRect(Math.round(bx), Math.round(bl.groundY + 6), Math.round(bw - 1), dropH - 6);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(Math.round(bx), Math.round(bl.groundY + 21), Math.round(bw), 2);
      ctx.fillStyle = arena.platformBorder;
      ctx.fillRect(Math.round(bx), Math.round(bl.groundY), Math.round(bw), 5);
    }

    // Main top surface trapezoid
    ctx.beginPath();
    ctx.moveTo(tl.sx, tl.groundY);
    ctx.lineTo(tr.sx, tr.groundY);
    ctx.lineTo(br.sx, br.groundY);
    ctx.lineTo(bl.sx, bl.groundY);
    ctx.closePath();
    ctx.fillStyle = arena.platformTop;
    ctx.fill();

    ctx.save();
    ctx.clip();

    const rows = 7;
    const cols = 14;
    for (let r = 0; r < rows; r++) {
      const y0 = -STAGE_HALF_Y + (r / rows) * (STAGE_HALF_Y * 2);
      const y1 = -STAGE_HALF_Y + ((r + 1) / rows) * (STAGE_HALF_Y * 2);
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) continue;
        const x0 = -STAGE_HALF_X + (c / cols) * (STAGE_HALF_X * 2);
        const x1 = -STAGE_HALF_X + ((c + 1) / cols) * (STAGE_HALF_X * 2);
        const p0 = project(x0, y0);
        const p1 = project(x1, y0);
        const p2 = project(x1, y1);
        const p3 = project(x0, y1);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.groundY);
        ctx.lineTo(p1.sx, p1.groundY);
        ctx.lineTo(p2.sx, p2.groundY);
        ctx.lineTo(p3.sx, p3.groundY);
        ctx.closePath();
        ctx.fillStyle = arena.platformTileAlt;
        ctx.fill();
      }
    }

    const center = project(0, 0);
    ctx.strokeStyle = arena.accentColor;
    ctx.globalAlpha = arena.id === 'shibuya_night' ? 0.5 : 0.36;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(center.sx, center.groundY, 72, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(center.sx, center.groundY, 16, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (arena.id === 'shibuya_night') {
      ctx.fillStyle = 'rgba(226,232,240,0.24)';
      for (let c = -6; c <= 6; c++) {
        const p0 = project(c * 28 - 7, -50);
        const p1 = project(c * 28 + 7, -50);
        const p2 = project(c * 28 + 7, 50);
        const p3 = project(c * 28 - 7, 50);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.groundY);
        ctx.lineTo(p1.sx, p1.groundY);
        ctx.lineTo(p2.sx, p2.groundY);
        ctx.lineTo(p3.sx, p3.groundY);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.strokeStyle = arena.platformBorder;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tl.sx + 5, tl.groundY + 2);
    ctx.lineTo(tr.sx - 5, tr.groundY + 2);
    ctx.lineTo(br.sx - 5, br.groundY - 2);
    ctx.lineTo(bl.sx + 5, bl.groundY - 2);
    ctx.closePath();
    ctx.stroke();

    // Persistent craters, slash scars & scorch marks!
    for (const d of this.decals) {
      const p = project(d.x, d.y);
      ctx.save();
      ctx.globalAlpha = d.alpha;
      if (d.kind === 'crater' || d.kind === 'scorch') {
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.ellipse(p.sx, p.groundY, d.radius * p.scale, d.radius * 0.42 * p.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        if (d.kind === 'crater') {
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          // Radial crack spokes!
          ctx.strokeStyle = 'rgba(0,0,0,0.75)';
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2 + d.x;
            ctx.beginPath();
            ctx.moveTo(p.sx, p.groundY);
            ctx.lineTo(p.sx + Math.cos(ang) * d.radius * 1.35, p.groundY + Math.sin(ang) * d.radius * 0.52);
            ctx.stroke();
          }
        }
      } else if (d.kind === 'slash') {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.sx - d.radius, p.groundY - 3);
        ctx.lineTo(p.sx + d.radius, p.groundY + 3);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (domainTint && domainTint.intensity > 0.05) {
      ctx.fillStyle =
        domainTint.kind === 'shrine'
          ? `rgba(220,38,38,${domainTint.intensity * 0.25})`
          : domainTint.kind === 'void'
          ? `rgba(56,189,248,${domainTint.intensity * 0.22})`
          : `rgba(250,204,21,${domainTint.intensity * 0.16})`;
      ctx.fillRect(0, 170, VIRTUAL_W, 180);
    }

    ctx.restore();

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tl.sx, tl.groundY);
    ctx.lineTo(tr.sx, tr.groundY);
    ctx.lineTo(br.sx, br.groundY);
    ctx.lineTo(bl.sx, bl.groundY);
    ctx.closePath();
    ctx.stroke();

    this.drawBackProps(ctx, arena.id, time);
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
        // Soft additive lantern halo!
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawPixelCircle(ctx, lx + 4, py - 46, 14, 'rgba(251,146,60,0.28)');
        ctx.restore();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(lx, py - 52, 8, 11);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(lx + 1, py - 51, 6, 9);
      }
    } else if (arenaId === 'shibuya_night') {
      for (const p of [left, right]) {
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY);
        ctx.fillStyle = '#334155';
        ctx.fillRect(px - 3, py - 78, 6, 78);
        ctx.fillRect(px - 9, py - 82, 18, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px - 6, py - 76, 12, 3);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(56,189,248,0.12)';
        ctx.beginPath();
        ctx.moveTo(px - 6, py - 74);
        ctx.lineTo(px + 6, py - 74);
        ctx.lineTo(px + 36, py);
        ctx.lineTo(px - 36, py);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (arenaId === 'volcanic_rift') {
      for (const p of [left, right]) {
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY);
        ctx.fillStyle = '#181014';
        ctx.beginPath();
        ctx.moveTo(px - 12, py);
        ctx.lineTo(px - 3, py - 56);
        ctx.lineTo(px + 6, py - 34);
        ctx.lineTo(px + 13, py);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px - 3, py - 42, 3, 24);
      }
    } else if (arenaId === 'infinite_void') {
      for (const p of [left, right]) {
        const bob = Math.round(Math.sin(time * 2 + p.sx) * 6);
        const px = Math.round(p.sx);
        const py = Math.round(p.groundY - 34 + bob);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawPixelCircle(ctx, px, py, 16, 'rgba(34,211,238,0.28)');
        ctx.restore();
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
    const pulse = 0.55 + Math.sin(time * 10) * 0.2;
    const tl = project(-safeHalfX, -safeHalfY);
    const tr = project(safeHalfX, -safeHalfY);
    const br = project(safeHalfX, safeHalfY);
    const bl = project(-safeHalfX, safeHalfY);

    ctx.save();
    ctx.strokeStyle = `rgba(244, 63, 94, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(tl.sx, tl.groundY);
    ctx.lineTo(tr.sx, tr.groundY);
    ctx.lineTo(br.sx, br.groundY);
    ctx.lineTo(bl.sx, bl.groundY);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  public drawWeatherForeground(ctx: CanvasRenderingContext2D, arena: ArenaDef): void {
    if (arena.weather === 'none') return;
    ctx.save();
    for (const w of this.weather) {
      ctx.fillStyle = w.color;
      if (arena.weather === 'rain') {
        ctx.globalAlpha = 0.52;
        ctx.fillRect(Math.round(w.x), Math.round(w.y), 1, 9);
        ctx.fillRect(Math.round(w.x - 1), Math.round(w.y + 6), 1, 6);
      } else {
        ctx.globalAlpha = arena.weather === 'stars' ? 0.72 : 0.85;
        ctx.fillRect(Math.round(w.x), Math.round(w.y), w.size, w.size);
      }
    }
    ctx.restore();
  }

  // Subtle close-plane parallax silhouettes + cinematic edge vignette for true 2.5D depth!
  public drawForegroundFraming(
    ctx: CanvasRenderingContext2D,
    arena: ArenaDef,
    camX: number,
    time: number
  ): void {
    const pFg = -camX * 0.52;
    ctx.save();

    if (arena.id === 'floating_dojo') {
      // Drifting foreground torii corner posts + sakura branch silhouette
      ctx.fillStyle = 'rgba(24, 9, 26, 0.72)';
      ctx.fillRect(Math.round(-18 + pFg * 0.25), 0, 22, VIRTUAL_H);
      ctx.fillRect(Math.round(VIRTUAL_W - 4 + pFg * 0.25), 0, 22, VIRTUAL_H);
      ctx.fillStyle = 'rgba(253, 164, 175, 0.32)';
      const sway = Math.round(Math.sin(time * 1.4) * 3);
      ctx.fillRect(Math.round(6 + pFg * 0.2 + sway), 10, 42, 8);
      ctx.fillRect(Math.round(VIRTUAL_W - 48 + pFg * 0.2 - sway), 12, 42, 8);
    } else if (arena.id === 'shibuya_night') {
      // Close wet-glass neon edge streaks!
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(236, 72, 153, 0.16)';
      ctx.fillRect(0, 0, 14, VIRTUAL_H);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.fillRect(VIRTUAL_W - 14, 0, 14, VIRTUAL_H);
    } else if (arena.id === 'volcanic_rift') {
      // Jagged basalt foreground shards framing bottom corners
      ctx.fillStyle = 'rgba(18, 6, 8, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, VIRTUAL_H);
      ctx.lineTo(0, VIRTUAL_H - 72);
      ctx.lineTo(Math.round(38 + pFg * 0.2), VIRTUAL_H - 22);
      ctx.lineTo(Math.round(58 + pFg * 0.2), VIRTUAL_H);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(VIRTUAL_W, VIRTUAL_H);
      ctx.lineTo(VIRTUAL_W, VIRTUAL_H - 76);
      ctx.lineTo(Math.round(VIRTUAL_W - 38 + pFg * 0.2), VIRTUAL_H - 24);
      ctx.lineTo(Math.round(VIRTUAL_W - 58 + pFg * 0.2), VIRTUAL_H);
      ctx.closePath();
      ctx.fill();
    } else if (arena.id === 'infinite_void') {
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.12 + Math.sin(time * 2.2) * 0.05;
      ctx.fillStyle = `rgba(168, 85, 247, ${pulse})`;
      ctx.fillRect(0, 0, 22, VIRTUAL_H);
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.fillRect(VIRTUAL_W - 22, 0, 22, VIRTUAL_H);
    }

    // Subtle cinematic edge vignette (keeps center crisp and bright!)
    ctx.globalCompositeOperation = 'source-over';
    const vig = ctx.createRadialGradient(
      VIRTUAL_W / 2,
      VIRTUAL_H / 2,
      VIRTUAL_W * 0.28,
      VIRTUAL_W / 2,
      VIRTUAL_H / 2,
      VIRTUAL_W * 0.62
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(3,5,14,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);

    ctx.restore();
  }
}

function drawPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  ctx.fillStyle = color;
  for (let y = -radius; y <= radius; y += 2) {
    const span = Math.round(Math.sqrt(radius * radius - y * y));
    ctx.fillRect(Math.round(cx - span), Math.round(cy + y), span * 2, 2);
  }
}

function drawMountainStrip(
  ctx: CanvasRenderingContext2D,
  baseY: number,
  maxH: number,
  color: string,
  freq: number,
  offsetX = 0
): void {
  ctx.fillStyle = color;
  for (let x = -24; x < VIRTUAL_W + 24; x += 8) {
    const wx = x - offsetX;
    const h = Math.round(
      Math.abs(Math.sin(wx * freq)) * maxH + Math.abs(Math.cos(wx * freq * 2.3)) * (maxH * 0.35)
    );
    ctx.fillRect(x, baseY - h, 8, h + 46);
  }
}

function drawMiniIsland(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rock: string,
  roof: string
): void {
  const ix = Math.round(cx);
  ctx.fillStyle = rock;
  ctx.fillRect(ix - 20, cy, 40, 7);
  ctx.fillRect(ix - 13, cy + 7, 26, 7);
  ctx.fillRect(ix - 6, cy + 14, 12, 7);
  ctx.fillStyle = roof;
  ctx.fillRect(ix - 10, cy - 11, 20, 4);
  ctx.fillRect(ix - 7, cy - 18, 14, 4);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ix - 3, cy - 7, 6, 7);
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
