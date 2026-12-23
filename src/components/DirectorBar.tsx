import React, { useState } from 'react';
import { ARENAS } from '../data/arenas';
import type { ArenaId, BattleHudSnapshot, TwistAction } from '../types';
import { PixelIcon } from './PixelIcon';

interface Props {
  hud: BattleHudSnapshot;
  onTogglePause: () => void;
  onSetSpeed: (speed: number) => void;
  onTwist: (action: TwistAction) => void;
  onForceClash: () => void;
  onSwapArena: (arenaId: ArenaId) => void;
  onCrownWinner: (uid: string) => void;
  onToggleManual: () => void;
  onRematch: () => void;
}

export const DirectorBar: React.FC<Props> = ({
  hud,
  onTogglePause,
  onSetSpeed,
  onTwist,
  onForceClash,
  onSwapArena,
  onCrownWinner,
  onToggleManual,
  onRematch,
}) => {
  const [showHotkeys, setShowHotkeys] = useState(false);
  const aliveFighters = hud.fighters.filter((f) => f.alive);

  return (
    <section className="director-bar pixel-box">
      <div className="director-row">
        <div className="director-group">
          <span className="group-label">TIME</span>
          <button
            className={`px-btn ${hud.paused ? 'active' : ''}`}
            onClick={onTogglePause}
            title="Play / Pause"
          >
            <PixelIcon name={hud.paused ? 'play' : 'pause'} size={12} />
            <span>{hud.paused ? 'PLAY' : 'PAUSE'}</span>
          </button>
          {[0.5, 1, 2, 4].map((spd) => (
            <button
              key={spd}
              className={`px-btn sm ${hud.speed === spd && !hud.paused ? 'active' : ''}`}
              onClick={() => onSetSpeed(spd)}
            >
              {spd}×
            </button>
          ))}
        </div>

        <div className="director-group">
          <span className="group-label">MODE</span>
          <button
            className={`px-btn ${hud.manualControl ? 'active-cyan' : ''}`}
            onClick={onToggleManual}
            title="Switch between AI Watch Mode and playing as Fighter 1 (WASD + J/K/L/U)"
          >
            <PixelIcon name="gamepad" size={12} />
            <span>{hud.manualControl ? 'PLAY P1 ON' : 'WATCH AI'}</span>
          </button>
          <select
            className="px-select"
            value={hud.arenaId}
            onChange={(e) => onSwapArena(e.target.value as ArenaId)}
            title="Swap 2.5D Arena Live"
          >
            {ARENAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="director-row">
        <div className="director-group wrap">
          <span className="group-label">TWISTS</span>
          <button
            className="px-btn twist-yellow"
            onClick={onForceClash}
            disabled={hud.matchFinished || hud.fighters.filter((f) => f.alive).length < 2}
          >
            <PixelIcon name="sword" size={12} />
            <span>BEAM CLASH</span>
          </button>
          <button
            className="px-btn twist-orange"
            onClick={() => onTwist('meteor_shower')}
            disabled={hud.matchFinished}
          >
            <PixelIcon name="meteor" size={12} />
            <span>METEOR</span>
          </button>
          <button
            className="px-btn twist-green"
            onClick={() => onTwist('power_orb')}
            disabled={hud.matchFinished}
          >
            <PixelIcon name="orb" size={12} />
            <span>SENZU ORB</span>
          </button>
          <button
            className="px-btn twist-yellow"
            onClick={() => onTwist('force_awaken_all')}
            disabled={hud.matchFinished}
          >
            <PixelIcon name="bolt" size={12} />
            <span>AWAKEN ALL</span>
          </button>
          <button
            className="px-btn twist-cyan"
            onClick={() => onTwist('lightning_smite')}
            disabled={hud.matchFinished}
          >
            <PixelIcon name="bolt" size={12} />
            <span>SMITE</span>
          </button>
          <button
            className="px-btn twist-red"
            onClick={() => onTwist('sudden_death')}
            disabled={hud.matchFinished || hud.suddenDeath}
          >
            <PixelIcon name="flame" size={12} />
            <span>SUDDEN DEATH</span>
          </button>
          <button
            className="px-btn twist-green"
            onClick={() => onTwist('heal_all')}
            disabled={hud.matchFinished}
          >
            <span>+HEAL</span>
          </button>
        </div>
      </div>

      <div className="director-row">
        <div className="director-group wrap">
          <span className="group-label">DECIDE</span>
          {!hud.matchFinished &&
            aliveFighters.slice(0, 4).map((f) => (
              <button
                key={f.uid}
                className="px-btn judge-btn"
                onClick={() => onCrownWinner(f.uid)}
                title={`Override match & crown ${f.name}`}
              >
                <PixelIcon name="crown" size={11} color="#fde047" />
                <span>CROWN {f.name}</span>
              </button>
            ))}
          {!hud.matchFinished && aliveFighters.length > 4 && (
            <select
              className="px-select judge-select"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) onCrownWinner(e.target.value);
                e.target.value = '';
              }}
            >
              <option value="" disabled>
                CROWN FIGHTER...
              </option>
              {aliveFighters.map((f) => (
                <option key={f.uid} value={f.uid}>
                  👑 {f.name}
                </option>
              ))}
            </select>
          )}
          <button
            className={`px-btn sm ${showHotkeys ? 'active' : ''}`}
            onClick={() => setShowHotkeys((v) => !v)}
            title="Show Director & P1 Keyboard Shortcuts"
          >
            <span>KEYS</span>
          </button>
          <button className="px-btn" onClick={onRematch}>
            <span>REMATCH</span>
          </button>
        </div>
      </div>

      {hud.manualControl && (
        <div className="manual-controls-hint">
          P1 CONTROLS: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move 2.5D ·{' '}
          <kbd>J</kbd> Strike · <kbd>K</kbd> Special · <kbd>L</kbd>/<kbd>SPACE</kbd> Jump · <kbd>U</kbd> Awaken / Ult · <kbd>M</kbd> Mute
        </div>
      )}
      {showHotkeys && !hud.manualControl && (
        <div className="manual-controls-hint">
          DIRECTOR KEYS: <kbd>SPACE</kbd> Pause · <kbd>1</kbd>–<kbd>4</kbd> Speed (0.5×–4×) ·{' '}
          <kbd>C</kbd> Beam Clash · <kbd>A</kbd> Awaken All · <kbd>R</kbd> Rematch · <kbd>S</kbd> SFX Lab · <kbd>M</kbd> Mute
        </div>
      )}
    </section>
  );
};
