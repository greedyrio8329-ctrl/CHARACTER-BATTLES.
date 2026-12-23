import { FIGHTERS } from '../data/fighters';
import type { BattleResultSummary, FighterId, FighterRecord, StoredStats } from '../types';

const STORAGE_KEY = 'pixel_clash_25d_stats_v1';

function emptyRecord(): FighterRecord {
  return {
    wins: 0,
    losses: 0,
    kos: 0,
    damageDealt: 0,
    royaleWins: 0,
    tournamentWins: 0,
  };
}

export function createEmptyStats(): StoredStats {
  const records = {} as Record<FighterId, FighterRecord>;
  for (const f of FIGHTERS) records[f.id] = emptyRecord();
  return { records, history: [] };
}

export function loadStats(): StoredStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    const base = createEmptyStats();
    if (parsed.records) {
      for (const f of FIGHTERS) {
        if (parsed.records[f.id]) {
          base.records[f.id] = { ...emptyRecord(), ...parsed.records[f.id] };
        }
      }
    }
    if (Array.isArray(parsed.history)) {
      base.history = parsed.history.slice(0, 30);
    }
    return base;
  } catch {
    return createEmptyStats();
  }
}

export function recordBattleResult(stats: StoredStats, summary: BattleResultSummary): StoredStats {
  const next: StoredStats = {
    records: { ...stats.records },
    history: [summary, ...stats.history].slice(0, 30),
  };
  for (const p of summary.participants) {
    const rec = { ...(next.records[p.id] ?? emptyRecord()) };
    if (p.won) {
      rec.wins += 1;
      if (summary.mode === 'royale') rec.royaleWins += 1;
    } else {
      rec.losses += 1;
    }
    rec.kos += p.kills;
    rec.damageDealt += p.damageDealt;
    next.records[p.id] = rec;
  }
  saveStats(next);
  return next;
}

export function recordTournamentChampion(stats: StoredStats, championId: FighterId): StoredStats {
  const next: StoredStats = {
    ...stats,
    records: { ...stats.records },
  };
  const rec = { ...(next.records[championId] ?? emptyRecord()) };
  rec.tournamentWins += 1;
  next.records[championId] = rec;
  saveStats(next);
  return next;
}

export function saveStats(stats: StoredStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore quota errors
  }
}

export function resetStats(): StoredStats {
  const empty = createEmptyStats();
  saveStats(empty);
  return empty;
}
