import React, { useEffect, useRef } from 'react';
import { ARENAS } from '../data/arenas';
import { FIGHTER_MAP, FIGHTERS, PRESET_ROSTERS } from '../data/fighters';
import { getHdSprite, onHdSpritesReady } from '../engine/hdSprites';
import { getFighterSprites, SPRITE_H, SPRITE_W } from '../engine/sprites';
import type { ArenaId, BalanceMode, FighterDef, FighterId, GameMode } from '../types';
import { FighterPortrait } from './FighterPortrait';
import { PixelIcon } from './PixelIcon';

const FighterSpritePreview: React.FC<{ id: FighterId; facing: 1 | -1 }> = ({ id, facing }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const unsub = onHdSpritesReady(() => {});

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const hd = getHdSprite(id);
      if (hd) {
        const breathe = 1 + Math.sin(t * 4.2) * 0.025;
        // Integer-friendly nearest-neighbor showcase scale anchored straight to boot row!
        const scale = Math.max(1, (canvas.height - 20) / Math.max(48, hd.contentH));
        const drawW = hd.w * scale;
        const drawH = hd.h * scale;
        ctx.save();
        ctx.translate(Math.round(canvas.width / 2), canvas.height - 10);
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(0, 1, Math.min(46, hd.contentW * scale * 0.44), 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.scale(facing * (1 - (breathe - 1) * 0.5), breathe);
        ctx.drawImage(hd.img, -hd.anchorX * scale, -hd.anchorY * scale, drawW, drawH);
        ctx.restore();
      } else {
        const pose = Math.floor(t * 3) % 2 === 0 ? 'idle0' : 'idle1';
        const sprites = getFighterSprites(id);
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height - 8);
        ctx.scale(facing * 2.1, 2.1);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(sprites.normal[pose], -SPRITE_W / 2, -SPRITE_H + 5);
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, [id, facing]);

  return (
    <canvas
      ref={ref}
      width={156}
      height={152}
      style={{ imageRendering: 'pixelated', width: 156, height: 152 }}
    />
  );
};

interface Props {
  mode: GameMode;
  arenaId: ArenaId;
  onChangeArena: (id: ArenaId) => void;
  balanceMode: BalanceMode;
  onChangeBalance: (m: BalanceMode) => void;
  duelP1: FighterId;
  duelP2: FighterId;
  duelPickingSlot: 1 | 2;
  onChangeDuelSlot: (slot: 1 | 2) => void;
  onSelectDuelFighter: (id: FighterId) => void;
  onPickRivalry: (p1: FighterId, p2: FighterId) => void;
  roundsToWin: number;
  onChangeRoundsToWin: (n: number) => void;
  autoTransform: boolean;
  onChangeAutoTransform: (v: boolean) => void;
  royaleIds: FighterId[];
  onToggleRoyaleFighter: (id: FighterId) => void;
  onApplyPreset: (ids: FighterId[]) => void;
  ringHazard: boolean;
  onChangeRingHazard: (v: boolean) => void;
  tournamentSize: 4 | 8;
  onChangeTournamentSize: (n: 4 | 8) => void;
  tournamentIds: FighterId[];
  onToggleTournamentFighter: (id: FighterId) => void;
  onRandomizeMatch: () => void;
  onStartDuel: () => void;
  onStartRoyale: () => void;
  onCreateTournament: () => void;
}

export const SelectScreen: React.FC<Props> = ({
  mode,
  arenaId,
  onChangeArena,
  balanceMode,
  onChangeBalance,
  duelP1,
  duelP2,
  duelPickingSlot,
  onChangeDuelSlot,
  onSelectDuelFighter,
  onPickRivalry,
  roundsToWin,
  onChangeRoundsToWin,
  autoTransform,
  onChangeAutoTransform,
  royaleIds,
  onToggleRoyaleFighter,
  onApplyPreset,
  ringHazard,
  onChangeRingHazard,
  tournamentSize,
  onChangeTournamentSize,
  tournamentIds,
  onToggleTournamentFighter,
  onRandomizeMatch,
  onStartDuel,
  onStartRoyale,
  onCreateTournament,
}) => {
  const f1 = FIGHTER_MAP[duelP1];
  const f2 = FIGHTER_MAP[duelP2];

  const handleCardClick = (id: FighterId) => {
    if (mode === 'duel') onSelectDuelFighter(id);
    else if (mode === 'royale') onToggleRoyaleFighter(id);
    else if (mode === 'tournament') onToggleTournamentFighter(id);
  };

  const renderStatBar = (label: string, val: number, color: string) => (
    <div className="stat-mini-row">
      <span>{label}</span>
      <div className="stat-mini-track">
        <div style={{ width: `${Math.min(100, (val / 128) * 100)}%`, backgroundColor: color }} />
      </div>
    </div>
  );

  const renderDuelCard = (f: FighterDef, slot: 1 | 2) => {
    const s = balanceMode === 'lore' ? f.loreStats : f.balancedStats;
    const active = duelPickingSlot === slot;
    return (
      <div
        className={`duel-preview-card pixel-box ${active ? 'picking' : ''}`}
        onClick={() => onChangeDuelSlot(slot)}
        style={{ borderColor: active ? '#fde047' : f.accentColor }}
      >
        <div className="slot-badge" style={{ backgroundColor: slot === 1 ? '#ef4444' : '#38bdf8' }}>
          P{slot} {active ? '· PICKING' : ''}
        </div>
        <div className="preview-stage">
          <FighterSpritePreview id={f.id} facing={slot === 1 ? 1 : -1} />
        </div>
        <div className="preview-name" style={{ color: f.accentColor }}>
          {f.name}
        </div>
        <div className="preview-sub">
          {f.anime} · {f.transform.shortName}
        </div>
        <div className="preview-stats">
          {renderStatBar('HP', Math.round(s.hp / 10), '#4ade80')}
          {renderStatBar('ATK', s.attack, '#f97316')}
          {renderStatBar('SPD', s.speed, '#38bdf8')}
          {renderStatBar('DEF', s.defense, '#c084fc')}
        </div>
        <div className="preview-ult">ULT: {f.moves.ultimate.name}</div>
      </div>
    );
  };

const RIVALRY_PRESETS: Array<{ label: string; p1: FighterId; p2: FighterId }> = [
  { label: 'GOKU vs VEGETA', p1: 'goku', p2: 'vegeta' },
  { label: 'NARUTO vs SASUKE', p1: 'naruto', p2: 'sasuke' },
  { label: 'GOJO vs SUKUNA', p1: 'gojo', p2: 'sukuna' },
  { label: 'LUFFY vs NARUTO', p1: 'luffy', p2: 'naruto' },
  { label: 'SAITAMA vs GOKU', p1: 'saitama', p2: 'goku' },
  { label: 'LEVI vs TANJIRO', p1: 'levi', p2: 'tanjiro' },
];

  const canStartTournament = tournamentIds.length === tournamentSize;
  const canStartRoyale = royaleIds.length >= 3;

  return (
    <div className="select-screen">
      {/* Top Preview Strip */}
      {mode === 'duel' && (
        <>
          <div className="duel-showcase">
            {renderDuelCard(f1, 1)}
            <div className="vs-center">
              <div className="vs-badge">VS</div>
              <button className="px-btn large start-btn" onClick={onStartDuel}>
                <PixelIcon name="sword" size={16} />
                <span>START CLASH</span>
              </button>
              <button className="px-btn" onClick={onRandomizeMatch}>
                <PixelIcon name="shuffle" size={12} />
                <span>RANDOM</span>
              </button>
            </div>
            {renderDuelCard(f2, 2)}
          </div>
          <div className="rivalry-bar">
            <span className="group-label">RIVALRIES</span>
            {RIVALRY_PRESETS.map((r) => (
              <button
                key={r.label}
                className={`px-btn sm ${duelP1 === r.p1 && duelP2 === r.p2 ? 'active' : ''}`}
                onClick={() => onPickRivalry(r.p1, r.p2)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </>
      )}

      {mode === 'royale' && (
        <div className="mode-summary-bar pixel-box">
          <div className="summary-left">
            <div className="summary-title">
              BATTLE ROYALE — <span style={{ color: '#fde047' }}>{royaleIds.length}</span> / 12 FIGHTERS
            </div>
            <div className="preset-row">
              {PRESET_ROSTERS.map((p) => (
                <button key={p.id} className="px-btn sm" onClick={() => onApplyPreset(p.ids)}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="summary-right">
            <label className="px-toggle">
              <input
                type="checkbox"
                checked={ringHazard}
                onChange={(e) => onChangeRingHazard(e.target.checked)}
              />
              <span>SHRINKING RING</span>
            </label>
            <button
              className="px-btn large start-btn"
              disabled={!canStartRoyale}
              onClick={onStartRoyale}
            >
              <PixelIcon name="flame" size={16} />
              <span>LAUNCH ROYALE</span>
            </button>
          </div>
        </div>
      )}

      {mode === 'tournament' && (
        <div className="mode-summary-bar pixel-box">
          <div className="summary-left">
            <div className="summary-title">
              KNOCKOUT BRACKET —{' '}
              <span style={{ color: canStartTournament ? '#4ade80' : '#fde047' }}>
                {tournamentIds.length} / {tournamentSize}
              </span>{' '}
              SELECTED
            </div>
            <div className="preset-row">
              <button
                className={`px-btn sm ${tournamentSize === 4 ? 'active' : ''}`}
                onClick={() => onChangeTournamentSize(4)}
              >
                4 FIGHTERS
              </button>
              <button
                className={`px-btn sm ${tournamentSize === 8 ? 'active' : ''}`}
                onClick={() => onChangeTournamentSize(8)}
              >
                8 FIGHTERS
              </button>
              <button className="px-btn sm" onClick={onRandomizeMatch}>
                <PixelIcon name="shuffle" size={11} />
                <span>AUTO FILL</span>
              </button>
            </div>
          </div>
          <div className="summary-right">
            <button
              className="px-btn large start-btn"
              disabled={!canStartTournament}
              onClick={onCreateTournament}
            >
              <PixelIcon name="trophy" size={16} />
              <span>BUILD BRACKET</span>
            </button>
          </div>
        </div>
      )}

      {/* Fighter Roster Grid */}
      <div className="roster-section pixel-box">
        <div className="section-header-row">
          <div className="panel-title">
            {mode === 'duel'
              ? `PICK FIGHTER FOR P${duelPickingSlot}`
              : mode === 'royale'
              ? 'TOGGLE FIGHTERS (MIN 3)'
              : `PICK ${tournamentSize} BRACKET CONTENDERS`}
          </div>
          <div className="rules-inline">
            <button
              className={`px-btn sm ${balanceMode === 'lore' ? 'active' : ''}`}
              onClick={() => onChangeBalance('lore')}
              title="Canon-inspired strength differences (Saitama/Gojo/Sukuna/Goku slightly stronger)"
            >
              LORE STATS
            </button>
            <button
              className={`px-btn sm ${balanceMode === 'balanced' ? 'active' : ''}`}
              onClick={() => onChangeBalance('balanced')}
              title="Normalized stats for super close matchups"
            >
              FAIR STATS
            </button>
            {mode === 'duel' && (
              <select
                className="px-select sm"
                value={roundsToWin}
                onChange={(e) => onChangeRoundsToWin(Number(e.target.value))}
              >
                <option value={1}>1 ROUND</option>
                <option value={2}>BEST OF 3</option>
                <option value={3}>BEST OF 5</option>
              </select>
            )}
            <label className="px-toggle">
              <input
                type="checkbox"
                checked={autoTransform}
                onChange={(e) => onChangeAutoTransform(e.target.checked)}
              />
              <span>AWAKENINGS</span>
            </label>
          </div>
        </div>

        <div className="roster-grid">
          {FIGHTERS.map((f) => {
            const isP1 = mode === 'duel' && duelP1 === f.id;
            const isP2 = mode === 'duel' && duelP2 === f.id;
            const inRoyale = mode === 'royale' && royaleIds.includes(f.id);
            const inTourn = mode === 'tournament' && tournamentIds.includes(f.id);
            const selected = isP1 || isP2 || inRoyale || inTourn;
            const s = balanceMode === 'lore' ? f.loreStats : f.balancedStats;

            return (
              <button
                key={f.id}
                className={`fighter-card ${selected ? 'selected' : ''} ${isP1 ? 'p1' : ''} ${
                  isP2 ? 'p2' : ''
                }`}
                style={{ '--accent': f.accentColor } as React.CSSProperties}
                onClick={() => handleCardClick(f.id)}
              >
                <div className="card-portrait-wrap">
                  <FighterPortrait id={f.id} size={54} />
                  {isP1 && <span className="corner-tag p1">P1</span>}
                  {isP2 && <span className="corner-tag p2">P2</span>}
                  {(inRoyale || inTourn) && <span className="corner-tag sel">IN</span>}
                </div>
                <div className="card-meta">
                  <div className="card-name">{f.name}</div>
                  <div className="card-pwr">PWR {s.powerRating}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2.5D Arena Picker */}
      <div className="arena-section pixel-box">
        <div className="panel-title">SELECT 2.5D ARENA</div>
        <div className="arena-grid">
          {ARENAS.map((a) => {
            const active = arenaId === a.id;
            return (
              <button
                key={a.id}
                className={`arena-card ${active ? 'active' : ''}`}
                style={{
                  borderColor: active ? a.accentColor : 'rgba(255,255,255,0.16)',
                  backgroundImage: `linear-gradient(180deg, rgba(6,8,18,0.18) 0%, rgba(6,8,18,0.58) 65%, rgba(6,8,18,0.86) 100%), url('/arenas/${a.id}_sky.png')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  imageRendering: 'pixelated',
                }}
                onClick={() => onChangeArena(a.id)}
              >
                <div className="arena-card-title" style={{ color: active ? '#fde047' : '#ffffff' }}>
                  {a.name}
                </div>
                <div className="arena-card-sub">{a.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
