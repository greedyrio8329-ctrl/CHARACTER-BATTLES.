import React from 'react';
import { ARENA_MAP } from '../data/arenas';
import type { BattleHudSnapshot } from '../types';
import { FighterPortrait } from './FighterPortrait';
import { PixelIcon } from './PixelIcon';

interface Props {
  hud: BattleHudSnapshot;
  showCombatText?: boolean;
}

export const ArenaHUD: React.FC<Props> = ({ hud, showCombatText = false }) => {
  const isDuel = hud.fighters.length === 2;
  const p1 = hud.fighters[0];
  const p2 = hud.fighters[1];
  const arena = ARENA_MAP[hud.arenaId];

  const aliveCount = hud.fighters.filter((f) => f.alive).length;

  return (
    <div className="arena-hud-overlay">
      {isDuel && p1 && p2 ? (
        <div className="duel-hud-row">
          {/* Player 1 */}
          <div className="hud-fighter left">
            <div className={`hud-portrait-frame ${p1.transformed ? 'transformed' : ''}`}>
              <FighterPortrait id={p1.id} size={46} transformed={p1.transformed} />
            </div>
            <div className="hud-bars">
              <div className="hud-name-line">
                <span className="hud-name">
                  {p1.name}
                  {p1.isPlayerControlled && <span className="p1-tag">YOU</span>}
                  {p1.transformed && <span className="form-tag">{p1.transformName}</span>}
                </span>
                <span className="hud-hp-num">
                  {p1.hp}/{p1.maxHp}
                </span>
              </div>
              <div className="hp-track">
                <div
                  className="hp-ghost"
                  style={{ width: `${Math.max(0, (p1.ghostHp / p1.maxHp) * 100)}%` }}
                />
                <div
                  className="hp-fill"
                  style={{
                    width: `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`,
                    backgroundColor: p1.hp < p1.maxHp * 0.3 ? '#ef4444' : p1.accentColor,
                  }}
                />
              </div>
              <div className="ki-row">
                <div className="ki-track">
                  <div
                    className={`ki-fill ${p1.ki >= 58 ? 'ready' : ''}`}
                    style={{ width: `${Math.max(0, (p1.ki / p1.maxKi) * 100)}%` }}
                  />
                </div>
                <div className="round-pips">
                  {Array.from({ length: hud.roundsToWin }).map((_, i) => (
                    <span key={i} className={`pip ${i < p1.roundWins ? 'won' : ''}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Center Clock / Round */}
          <div className="hud-center">
            <div className="hud-clock">{formatClock(hud.timer)}</div>
            <div className="hud-round-label">
              {hud.suddenDeath ? 'SUDDEN DEATH' : `RD ${hud.round} · ${arena.name}`}
            </div>
          </div>

          {/* Player 2 */}
          <div className="hud-fighter right">
            <div className="hud-bars">
              <div className="hud-name-line reverse">
                <span className="hud-name">
                  {p2.transformed && <span className="form-tag">{p2.transformName}</span>}
                  {p2.name}
                </span>
                <span className="hud-hp-num">
                  {p2.hp}/{p2.maxHp}
                </span>
              </div>
              <div className="hp-track reverse">
                <div
                  className="hp-ghost"
                  style={{ width: `${Math.max(0, (p2.ghostHp / p2.maxHp) * 100)}%` }}
                />
                <div
                  className="hp-fill"
                  style={{
                    width: `${Math.max(0, (p2.hp / p2.maxHp) * 100)}%`,
                    backgroundColor: p2.hp < p2.maxHp * 0.3 ? '#ef4444' : p2.accentColor,
                  }}
                />
              </div>
              <div className="ki-row reverse">
                <div className="ki-track reverse">
                  <div
                    className={`ki-fill ${p2.ki >= 58 ? 'ready' : ''}`}
                    style={{ width: `${Math.max(0, (p2.ki / p2.maxKi) * 100)}%` }}
                  />
                </div>
                <div className="round-pips">
                  {Array.from({ length: hud.roundsToWin }).map((_, i) => (
                    <span key={i} className={`pip ${i < p2.roundWins ? 'won' : ''}`} />
                  ))}
                </div>
              </div>
            </div>
            <div className={`hud-portrait-frame ${p2.transformed ? 'transformed' : ''}`}>
              <FighterPortrait id={p2.id} size={46} transformed={p2.transformed} />
            </div>
          </div>
        </div>
      ) : (
        <div className="royale-hud-row">
          <div className="royale-badge">
            <PixelIcon name="skull" size={14} color="#fb7185" />
            <span>
              ALIVE: <strong>{aliveCount}</strong>/{hud.fighters.length}
            </span>
          </div>
          <div className="hud-center compact">
            <div className="hud-clock">{formatClock(hud.timer)}</div>
            <div className="hud-round-label">
              {hud.suddenDeath ? 'SUDDEN DEATH' : arena.name}
            </div>
          </div>
          <div className="royale-chips">
            {hud.fighters.map((f) => (
              <div
                key={f.uid}
                className={`royale-chip ${!f.alive ? 'ko' : ''} ${f.transformed ? 'awoken' : ''}`}
                title={`${f.name}: ${f.hp}/${f.maxHp} HP · ${f.kills} KOs`}
              >
                <FighterPortrait id={f.id} size={22} transformed={f.transformed} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Beam Clash Tug-of-War Bar! */}
      {hud.beamClash && hud.beamClash.active && (
        <div className="beam-clash-bar">
          <div className="beam-clash-title">
            ⚡ BEAM CLASH: {hud.beamClash.leftName} VS {hud.beamClash.rightName} ⚡
          </div>
          <div className="beam-clash-track">
            <div
              className="beam-clash-left"
              style={{
                width: `${hud.beamClash.balance * 100}%`,
                backgroundColor: hud.beamClash.leftColor,
              }}
            />
            <div
              className="beam-clash-right"
              style={{
                width: `${(1 - hud.beamClash.balance) * 100}%`,
                backgroundColor: hud.beamClash.rightColor,
              }}
            />
            <div
              className="beam-clash-spark"
              style={{ left: `${hud.beamClash.balance * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Dramatic Anime Cut-In Banner (off by default to keep fighters unobstructed) */}
      {showCombatText && hud.banner && (
        <div
          className="anime-banner"
          style={{
            backgroundColor: hud.banner.bg,
            borderColor: hud.banner.accent,
            boxShadow: `0 0 28px ${hud.banner.accent}88`,
          }}
        >
          {hud.banner.fighterId && (
            <FighterPortrait id={hud.banner.fighterId} size={52} transformed />
          )}
          <div className="anime-banner-text">
            <div className="anime-banner-title" style={{ color: hud.banner.accent }}>
              {hud.banner.title}
            </div>
            <div className="anime-banner-sub">{hud.banner.subtitle}</div>
          </div>
        </div>
      )}
    </div>
  );
};

function formatClock(seconds: number): string {
  const s = Math.floor(seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}
