import React from 'react';
import { ARENA_MAP } from '../data/arenas';
import { FIGHTER_MAP } from '../data/fighters';
import type { BracketMatch, FighterId, TournamentState } from '../types';
import { FighterPortrait } from './FighterPortrait';
import { PixelIcon } from './PixelIcon';

interface Props {
  tournament: TournamentState;
  onWatchMatch: (match: BracketMatch) => void;
  onQuickSim: (match: BracketMatch) => void;
  onDecideWinner: (matchId: string, winner: FighterId) => void;
  onNewTournament: () => void;
}

export const TournamentView: React.FC<Props> = ({
  tournament,
  onWatchMatch,
  onQuickSim,
  onDecideWinner,
  onNewTournament,
}) => {
  const maxRound = tournament.size === 8 ? 2 : 1;
  const rounds = Array.from({ length: maxRound + 1 }, (_, i) => i);
  const roundLabel = (r: number) => {
    if (r === maxRound) return 'GRAND FINAL';
    if (r === maxRound - 1) return 'SEMIFINALS';
    return 'QUARTERFINALS';
  };

  return (
    <div className="tournament-view">
      <div className="tournament-top pixel-box">
        <div>
          <div className="summary-title">
            <PixelIcon name="trophy" size={16} color="#fde047" /> {tournament.size}-FIGHTER
            TOURNAMENT BRACKET
          </div>
          <div className="muted-sub">
            Arena: {ARENA_MAP[tournament.arenaId].name} · {tournament.balanceMode.toUpperCase()} STATS
          </div>
        </div>
        <button className="px-btn" onClick={onNewTournament}>
          NEW BRACKET
        </button>
      </div>

      {tournament.champion && (
        <div className="champion-banner pixel-box">
          <FighterPortrait id={tournament.champion} size={74} transformed />
          <div>
            <div className="champion-label">👑 TOURNAMENT CHAMPION 👑</div>
            <div className="champion-name" style={{ color: FIGHTER_MAP[tournament.champion].accentColor }}>
              {FIGHTER_MAP[tournament.champion].name}
            </div>
            <div className="champion-quote">"{FIGHTER_MAP[tournament.champion].winQuote}"</div>
          </div>
        </div>
      )}

      <div className="bracket-grid" style={{ gridTemplateColumns: `repeat(${rounds.length}, 1fr)` }}>
        {rounds.map((r) => {
          const matches = tournament.matches.filter((m) => m.roundIndex === r);
          return (
            <div key={r} className="bracket-col">
              <div className="bracket-col-title">{roundLabel(r)}</div>
              <div className="bracket-col-matches">
                {matches.map((m) => {
                  const ready = Boolean(m.fighterA && m.fighterB && !m.winner);
                  return (
                    <div key={m.id} className={`bracket-match pixel-box ${m.winner ? 'done' : ready ? 'ready' : ''}`}>
                      {renderSlot(m.fighterA, m.winner, ready ? () => onDecideWinner(m.id, m.fighterA!) : undefined)}
                      <div className="bracket-vs">VS</div>
                      {renderSlot(m.fighterB, m.winner, ready ? () => onDecideWinner(m.id, m.fighterB!) : undefined)}
                      {ready && (
                        <div className="bracket-actions">
                          <button className="px-btn sm start-btn" onClick={() => onWatchMatch(m)}>
                            <PixelIcon name="play" size={10} />
                            <span>WATCH</span>
                          </button>
                          <button className="px-btn sm" onClick={() => onQuickSim(m)}>
                            SIM
                          </button>
                        </div>
                      )}
                      {m.winner && m.decidedByJudge && (
                        <div className="judge-note">DECIDED BY YOU</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

function renderSlot(
  id: FighterId | null,
  winner: FighterId | null,
  onCrown?: () => void
) {
  if (!id) {
    return <div className="bracket-slot empty">TBD</div>;
  }
  const f = FIGHTER_MAP[id];
  const won = winner === id;
  const lost = Boolean(winner && winner !== id);
  return (
    <div className={`bracket-slot ${won ? 'won' : ''} ${lost ? 'lost' : ''}`}>
      <FighterPortrait id={id} size={28} transformed={won} />
      <span className="bracket-slot-name">{f.name}</span>
      {won && <PixelIcon name="crown" size={12} color="#fde047" />}
      {onCrown && !winner && (
        <button className="slot-crown-btn" onClick={onCrown} title={`Pick ${f.name} to advance`}>
          <PixelIcon name="crown" size={10} color="#fde047" />
        </button>
      )}
    </div>
  );
}
