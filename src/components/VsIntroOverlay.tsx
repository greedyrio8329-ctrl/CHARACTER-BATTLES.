import React from 'react';
import { FIGHTER_MAP } from '../data/fighters';
import type { BalanceMode, FighterId } from '../types';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  leftId: FighterId;
  rightId: FighterId;
  balanceMode: BalanceMode;
}

const STYLE_LABELS: Record<string, string> = {
  rushdown: 'RUSHDOWN',
  beam_zoner: 'BEAM ZONER',
  swordsman: 'SWORDSMAN',
  trickster: 'TRICKSTER',
  juggernaut: 'JUGGERNAUT',
};

export const VsIntroOverlay: React.FC<Props> = ({ leftId, rightId, balanceMode }) => {
  const left = FIGHTER_MAP[leftId];
  const right = FIGHTER_MAP[rightId];
  const lStats = balanceMode === 'lore' ? left.loreStats : left.balancedStats;
  const rStats = balanceMode === 'lore' ? right.loreStats : right.balancedStats;

  return (
    <div className="vs-intro-overlay" aria-hidden="true">
      <div
        className="vs-side vs-left"
        style={{
          background: `linear-gradient(125deg, ${left.accentColor}44 0%, rgba(7,10,24,0.88) 72%)`,
          borderColor: left.accentColor,
        }}
      >
        <FighterPortrait id={left.id} size={76} className="vs-portrait" />
        <div className="vs-meta">
          <div className="vs-anime">{left.anime}</div>
          <div className="vs-name" style={{ color: left.accentColor }}>{left.name}</div>
          <div className="vs-epithet">{left.epithet}</div>
          <div className="vs-stats">
            <span>PWR {lStats.powerRating}</span>
            <span>·</span>
            <span>{STYLE_LABELS[left.fightingStyle] ?? left.fightingStyle}</span>
          </div>
        </div>
      </div>

      <div className="vs-badge-wrap">
        <div className="vs-badge">VS</div>
      </div>

      <div
        className="vs-side vs-right"
        style={{
          background: `linear-gradient(-125deg, ${right.accentColor}44 0%, rgba(7,10,24,0.88) 72%)`,
          borderColor: right.accentColor,
        }}
      >
        <div className="vs-meta align-right">
          <div className="vs-anime">{right.anime}</div>
          <div className="vs-name" style={{ color: right.accentColor }}>{right.name}</div>
          <div className="vs-epithet">{right.epithet}</div>
          <div className="vs-stats">
            <span>{STYLE_LABELS[right.fightingStyle] ?? right.fightingStyle}</span>
            <span>·</span>
            <span>PWR {rStats.powerRating}</span>
          </div>
        </div>
        <FighterPortrait id={right.id} size={76} className="vs-portrait" />
      </div>
    </div>
  );
};
