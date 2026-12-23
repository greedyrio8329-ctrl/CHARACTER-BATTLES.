import React from 'react';
import { ARENA_MAP } from '../data/arenas';
import { FIGHTER_MAP, FIGHTERS } from '../data/fighters';
import type { StoredStats } from '../types';
import { FighterPortrait } from './FighterPortrait';
import { PixelIcon } from './PixelIcon';

interface Props {
  stats: StoredStats;
  onReset: () => void;
}

export const LeaderboardView: React.FC<Props> = ({ stats, onReset }) => {
  const rows = FIGHTERS.map((f) => {
    const r = stats.records[f.id];
    const total = r.wins + r.losses;
    const winPct = total > 0 ? Math.round((r.wins / total) * 100) : 0;
    return { fighter: f, rec: r, total, winPct };
  }).sort((a, b) => b.rec.wins - a.rec.wins || b.winPct - a.winPct || b.rec.kos - a.rec.kos);

  return (
    <div className="records-view">
      <div className="records-main pixel-box">
        <div className="section-header-row">
          <div className="panel-title">
            <PixelIcon name="trophy" size={14} color="#fde047" /> HALL OF LEGENDS
          </div>
          <button className="px-btn sm twist-red" onClick={onReset}>
            RESET STATS
          </button>
        </div>

        <div className="records-table-wrap">
          <table className="records-table">
            <thead>
              <tr>
                <th>#</th>
                <th>FIGHTER</th>
                <th>W</th>
                <th>L</th>
                <th>WIN%</th>
                <th>KOs</th>
                <th>ROYALE</th>
                <th>CUPS</th>
                <th>DMG</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.fighter.id}>
                  <td>{idx + 1}</td>
                  <td>
                    <div className="table-fighter">
                      <FighterPortrait id={row.fighter.id} size={26} />
                      <span style={{ color: row.fighter.accentColor }}>{row.fighter.name}</span>
                    </div>
                  </td>
                  <td className="win-col">{row.rec.wins}</td>
                  <td>{row.rec.losses}</td>
                  <td>{row.total > 0 ? `${row.winPct}%` : '—'}</td>
                  <td>{row.rec.kos}</td>
                  <td>{row.rec.royaleWins}</td>
                  <td className="cup-col">{row.rec.tournamentWins}</td>
                  <td>{row.rec.damageDealt.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="history-panel pixel-box">
        <div className="panel-title">RECENT CLASHES</div>
        {stats.history.length === 0 ? (
          <div className="commentary-empty">No battles recorded yet. Start a clash!</div>
        ) : (
          <div className="history-list">
            {stats.history.map((h, i) => (
              <div key={`${h.timestamp}_${i}`} className="history-row">
                <FighterPortrait id={h.winnerId} size={32} transformed />
                <div className="history-meta">
                  <div className="history-winner">
                    👑 {FIGHTER_MAP[h.winnerId].name} won ({h.mode.toUpperCase()})
                  </div>
                  <div className="history-sub">
                    {ARENA_MAP[h.arenaId].name} · {h.participants.length} fighters · {h.duration}s
                    {h.decidedByJudge ? ' · JUDGE' : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
