import { FIGHTER_MAP } from '../data/fighters';
import type { ArenaId, BalanceMode, BracketMatch, FighterId, TournamentState } from '../types';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createTournament(
  fighterIds: FighterId[],
  size: 4 | 8,
  arenaId: ArenaId,
  balanceMode: BalanceMode,
  randomize = true
): TournamentState {
  const pool = (randomize ? shuffle(fighterIds) : [...fighterIds]).slice(0, size);
  const matches: BracketMatch[] = [];

  if (size === 4) {
    matches.push(
      {
        id: 'sf1',
        roundIndex: 0,
        slotIndex: 0,
        fighterA: pool[0],
        fighterB: pool[1],
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'final',
        nextSlot: 'A',
      },
      {
        id: 'sf2',
        roundIndex: 0,
        slotIndex: 1,
        fighterA: pool[2],
        fighterB: pool[3],
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'final',
        nextSlot: 'B',
      },
      {
        id: 'final',
        roundIndex: 1,
        slotIndex: 0,
        fighterA: null,
        fighterB: null,
        winner: null,
        decidedByJudge: false,
        nextMatchId: null,
        nextSlot: null,
      }
    );
  } else {
    matches.push(
      {
        id: 'qf1',
        roundIndex: 0,
        slotIndex: 0,
        fighterA: pool[0],
        fighterB: pool[1],
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'sf1',
        nextSlot: 'A',
      },
      {
        id: 'qf2',
        roundIndex: 0,
        slotIndex: 1,
        fighterA: pool[2],
        fighterB: pool[3],
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'sf1',
        nextSlot: 'B',
      },
      {
        id: 'qf3',
        roundIndex: 0,
        slotIndex: 2,
        fighterA: pool[4],
        fighterB: pool[5],
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'sf2',
        nextSlot: 'A',
      },
      {
        id: 'qf4',
        roundIndex: 0,
        slotIndex: 3,
        fighterA: pool[6],
        fighterB: pool[7],
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'sf2',
        nextSlot: 'B',
      },
      {
        id: 'sf1',
        roundIndex: 1,
        slotIndex: 0,
        fighterA: null,
        fighterB: null,
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'final',
        nextSlot: 'A',
      },
      {
        id: 'sf2',
        roundIndex: 1,
        slotIndex: 1,
        fighterA: null,
        fighterB: null,
        winner: null,
        decidedByJudge: false,
        nextMatchId: 'final',
        nextSlot: 'B',
      },
      {
        id: 'final',
        roundIndex: 2,
        slotIndex: 0,
        fighterA: null,
        fighterB: null,
        winner: null,
        decidedByJudge: false,
        nextMatchId: null,
        nextSlot: null,
      }
    );
  }

  return {
    size,
    arenaId,
    balanceMode,
    matches,
    champion: null,
    createdAt: Date.now(),
  };
}

export function advanceBracket(
  state: TournamentState,
  matchId: string,
  winner: FighterId,
  decidedByJudge: boolean
): TournamentState {
  const matches = state.matches.map((m) => ({ ...m }));
  const target = matches.find((m) => m.id === matchId);
  if (!target) return state;

  target.winner = winner;
  target.decidedByJudge = decidedByJudge;

  if (target.nextMatchId && target.nextSlot) {
    const next = matches.find((m) => m.id === target.nextMatchId);
    if (next) {
      if (target.nextSlot === 'A') next.fighterA = winner;
      else next.fighterB = winner;
    }
  }

  const finalMatch = matches.find((m) => m.id === 'final');
  return {
    ...state,
    matches,
    champion: finalMatch?.winner ?? null,
  };
}

export function quickSimMatch(
  a: FighterId,
  b: FighterId,
  balanceMode: BalanceMode
): FighterId {
  const fa = FIGHTER_MAP[a];
  const fb = FIGHTER_MAP[b];
  const sa = balanceMode === 'lore' ? fa.loreStats : fa.balancedStats;
  const sb = balanceMode === 'lore' ? fb.loreStats : fb.balancedStats;
  const scoreA = sa.hp * 0.08 + sa.attack + sa.speed * 0.7 + sa.defense * 0.6 + Math.random() * 140;
  const scoreB = sb.hp * 0.08 + sb.attack + sb.speed * 0.7 + sb.defense * 0.6 + Math.random() * 140;
  return scoreA >= scoreB ? a : b;
}
