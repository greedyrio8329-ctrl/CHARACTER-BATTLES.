import { useCallback, useEffect, useRef, useState } from 'react';
import { ArenaHUD } from './components/ArenaHUD';
import { BattleCanvas, type BattleCanvasHandle } from './components/BattleCanvas';
import { CommentaryPanel } from './components/CommentaryPanel';
import { DirectorBar } from './components/DirectorBar';
import { LeaderboardView } from './components/LeaderboardView';
import { PixelIcon } from './components/PixelIcon';
import { SelectScreen } from './components/SelectScreen';
import { SfxLabModal } from './components/SfxLabModal';
import { TournamentView } from './components/TournamentView';
import { VsIntroOverlay } from './components/VsIntroOverlay';
import { FIGHTER_MAP, FIGHTERS } from './data/fighters';
import { audio } from './engine/audio';
import { loadStats, recordBattleResult, recordTournamentChampion, resetStats } from './engine/storage';
import { advanceBracket, createTournament, quickSimMatch } from './engine/tournament';
import type {
  AppScreen,
  ArenaId,
  BalanceMode,
  BattleHudSnapshot,
  BattleResultSummary,
  BracketMatch,
  FighterId,
  GameMode,
  MatchConfig,
  StoredStats,
  TournamentState,
  TwistAction,
} from './types';

const ALL_IDS: FighterId[] = FIGHTERS.map((f) => f.id);

export function App() {
  const [screen, setScreen] = useState<AppScreen>('select');
  const [mode, setMode] = useState<GameMode>('duel');
  const [arenaId, setArenaId] = useState<ArenaId>('floating_dojo');
  const [balanceMode, setBalanceMode] = useState<BalanceMode>('lore');
  const [roundsToWin, setRoundsToWin] = useState<number>(2);
  const [autoTransform, setAutoTransform] = useState<boolean>(true);
  const [ringHazard, setRingHazard] = useState<boolean>(true);

  const [duelP1, setDuelP1] = useState<FighterId>('goku');
  const [duelP2, setDuelP2] = useState<FighterId>('gojo');
  const [duelPickingSlot, setDuelPickingSlot] = useState<1 | 2>(1);

  const [royaleIds, setRoyaleIds] = useState<FighterId[]>([
    'goku',
    'naruto',
    'luffy',
    'ichigo',
    'gojo',
    'sukuna',
    'saitama',
    'zoro',
  ]);
  const [tournamentSize, setTournamentSize] = useState<4 | 8>(8);
  const [tournamentIds, setTournamentIds] = useState<FighterId[]>(ALL_IDS.slice(0, 8));
  const [tournament, setTournament] = useState<TournamentState | null>(null);

  const [matchConfig, setMatchConfig] = useState<MatchConfig | null>(null);
  const [hud, setHud] = useState<BattleHudSnapshot | null>(null);
  const [stats, setStats] = useState<StoredStats>(() => loadStats());

  const [muted, setMuted] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [showSfxLab, setShowSfxLab] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showCombatText, setShowCombatText] = useState(false);
  const battleRef = useRef<BattleCanvasHandle>(null);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audio.setMuted(next);
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    audio.unlock();
    audio.setVolume(v);
    if (muted && v > 0) {
      setMuted(false);
      audio.setMuted(false);
    }
  };

  const toggleBgm = () => {
    audio.unlock();
    const next = !bgmOn;
    setBgmOn(next);
    audio.setBgmEnabled(next);
  };

  const switchTab = (nextMode: GameMode) => {
    audio.unlock();
    audio.playUiClick(580);
    setMode(nextMode);
    if (nextMode === 'tournament' && tournament) {
      setScreen('bracket');
    } else {
      setScreen('select');
    }
  };

  const handleSelectDuelFighter = (id: FighterId) => {
    audio.unlock();
    audio.playUiClick(duelPickingSlot === 1 ? 660 : 740);
    if (duelPickingSlot === 1) {
      setDuelP1(id);
      setDuelPickingSlot(2);
    } else {
      setDuelP2(id);
      setDuelPickingSlot(1);
    }
  };

  const handleToggleRoyaleFighter = (id: FighterId) => {
    audio.unlock();
    audio.playUiClick(620);
    setRoyaleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleToggleTournamentFighter = (id: FighterId) => {
    audio.unlock();
    audio.playUiClick(640);
    setTournamentIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= tournamentSize) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleChangeTournamentSize = (size: 4 | 8) => {
    audio.playUiClick(600);
    setTournamentSize(size);
    setTournamentIds((prev) => {
      if (prev.length > size) return prev.slice(0, size);
      const fill = ALL_IDS.filter((id) => !prev.includes(id)).slice(0, size - prev.length);
      return [...prev, ...fill];
    });
  };

  const handleRandomize = () => {
    audio.unlock();
    audio.playUiClick(820);
    const shuffled = [...ALL_IDS].sort(() => Math.random() - 0.5);
    if (mode === 'duel') {
      setDuelP1(shuffled[0]);
      setDuelP2(shuffled[1]);
    } else if (mode === 'tournament') {
      setTournamentIds(shuffled.slice(0, tournamentSize));
    }
  };

  const startDuel = () => {
    audio.unlock();
    audio.playUiClick(920);
    setHud(null);
    setMatchConfig({
      mode: 'duel',
      arenaId,
      fighterIds: [duelP1, duelP2],
      roundsToWin,
      balanceMode,
      autoTransform,
      ringHazard: false,
      manualControlP1: false,
    });
    setScreen('battle');
  };

  const startRoyale = () => {
    if (royaleIds.length < 3) return;
    audio.unlock();
    audio.playUiClick(920);
    setHud(null);
    setMatchConfig({
      mode: 'royale',
      arenaId,
      fighterIds: [...royaleIds],
      roundsToWin: 1,
      balanceMode,
      autoTransform,
      ringHazard,
      manualControlP1: false,
    });
    setScreen('battle');
  };

  const handleCreateTournament = () => {
    if (tournamentIds.length !== tournamentSize) return;
    audio.unlock();
    audio.playUiClick(880);
    const t = createTournament(tournamentIds, tournamentSize, arenaId, balanceMode, true);
    setTournament(t);
    setScreen('bracket');
  };

  const handleWatchTournamentMatch = (m: BracketMatch) => {
    if (!m.fighterA || !m.fighterB || !tournament) return;
    audio.unlock();
    audio.playUiClick(920);
    setHud(null);
    setMatchConfig({
      mode: 'tournament',
      arenaId: tournament.arenaId,
      fighterIds: [m.fighterA, m.fighterB],
      roundsToWin: 1,
      balanceMode: tournament.balanceMode,
      autoTransform,
      ringHazard: false,
      manualControlP1: false,
      tournamentMatchId: m.id,
    });
    setScreen('battle');
  };

  const handleQuickSimTournamentMatch = (m: BracketMatch) => {
    if (!m.fighterA || !m.fighterB || !tournament) return;
    audio.unlock();
    audio.playKo();
    const winner = quickSimMatch(m.fighterA, m.fighterB, tournament.balanceMode);
    const next = advanceBracket(tournament, m.id, winner, false);
    setTournament(next);
    setStats((prev) => {
      let updated = recordBattleResult(prev, {
        mode: 'tournament',
        arenaId: tournament.arenaId,
        winnerId: winner,
        participants: [
          { id: m.fighterA!, kills: winner === m.fighterA ? 1 : 0, damageDealt: 850, transformed: true, won: winner === m.fighterA },
          { id: m.fighterB!, kills: winner === m.fighterB ? 1 : 0, damageDealt: 780, transformed: true, won: winner === m.fighterB },
        ],
        duration: 18,
        decidedByJudge: false,
        tournamentMatchId: m.id,
        timestamp: Date.now(),
      });
      if (next.champion) updated = recordTournamentChampion(updated, next.champion);
      return updated;
    });
  };

  const handleDecideTournamentWinner = (matchId: string, winner: FighterId) => {
    if (!tournament) return;
    audio.unlock();
    audio.playVictory();
    const next = advanceBracket(tournament, matchId, winner, true);
    setTournament(next);
    if (next.champion) {
      setStats((prev) => recordTournamentChampion(prev, next.champion!));
    }
  };

  const handleMatchComplete = useCallback((summary: BattleResultSummary) => {
    setStats((prev) => {
      const updated = recordBattleResult(prev, summary);
      return updated;
    });
    if (summary.mode === 'tournament' && summary.tournamentMatchId) {
      setTournament((prev) => {
        if (!prev) return prev;
        const next = advanceBracket(prev, summary.tournamentMatchId!, summary.winnerId, summary.decidedByJudge);
        if (next.champion && !prev.champion) {
          setStats((s) => recordTournamentChampion(s, next.champion!));
        }
        return next;
      });
    }
  }, []);

  const handleBackFromBattle = () => {
    audio.playUiClick(520);
    if (matchConfig?.mode === 'tournament' && tournament) {
      setScreen('bracket');
    } else {
      setScreen('select');
    }
  };

  const handleTwist = (action: TwistAction) => battleRef.current?.triggerTwist(action);

  // Director Booth keyboard hotkeys during live watch mode!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showSfxLab) {
        setShowSfxLab(false);
        return;
      }
      if (screen !== 'battle' || !hud || showSfxLab) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (key === 'm') {
        setMuted((prev) => {
          const next = !prev;
          audio.setMuted(next);
          return next;
        });
        return;
      }
      if (hud.manualControl) return;

      if (e.code === 'Space') {
        e.preventDefault();
        battleRef.current?.setPaused(!hud.paused);
      } else if (key === '1') {
        battleRef.current?.setSpeed(0.5);
      } else if (key === '2') {
        battleRef.current?.setSpeed(1);
      } else if (key === '3') {
        battleRef.current?.setSpeed(2);
      } else if (key === '4') {
        battleRef.current?.setSpeed(4);
      } else if (key === 'c') {
        battleRef.current?.forceClash();
      } else if (key === 'a') {
        battleRef.current?.triggerTwist('force_awaken_all');
      } else if (key === 'r') {
        battleRef.current?.rematch();
      } else if (key === 's') {
        audio.unlock();
        setShowSfxLab(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, hud, showSfxLab]);

  const winnerDef = hud?.winnerId ? FIGHTER_MAP[hud.winnerId] : null;

  return (
    <div className="app-shell">
      {/* Top Arcade Header */}
      <header className="top-bar">
        <button
          className="brand-btn"
          onClick={() => {
            audio.playUiClick(560);
            setScreen('select');
          }}
        >
          <span className="brand-badge">2.5D</span>
          <span className="brand-title">PIXEL CLASH</span>
        </button>

        <nav className="mode-tabs">
          <button
            className={`tab-btn ${mode === 'duel' && screen !== 'battle' ? 'active' : ''}`}
            onClick={() => switchTab('duel')}
          >
            <PixelIcon name="sword" size={12} />
            <span>1v1 DUEL</span>
          </button>
          <button
            className={`tab-btn ${mode === 'royale' && screen !== 'battle' ? 'active' : ''}`}
            onClick={() => switchTab('royale')}
          >
            <PixelIcon name="flame" size={12} />
            <span>ROYALE</span>
          </button>
          <button
            className={`tab-btn ${mode === 'tournament' && screen !== 'battle' ? 'active' : ''}`}
            onClick={() => switchTab('tournament')}
          >
            <PixelIcon name="trophy" size={12} />
            <span>BRACKET</span>
          </button>
          <button
            className={`tab-btn ${mode === 'records' && screen !== 'battle' ? 'active' : ''}`}
            onClick={() => switchTab('records')}
          >
            <PixelIcon name="crown" size={12} />
            <span>RECORDS</span>
          </button>
        </nav>

        <div className="header-actions">
          <button
            className={`px-btn sm ${showSfxLab ? 'active' : ''}`}
            onClick={() => {
              audio.unlock();
              audio.playUiClick(720);
              setShowSfxLab(true);
            }}
            title="Test real studio SFX or upload your own custom .mp3/.wav sound clips!"
          >
            <PixelIcon name="bolt" size={12} color="#fde047" />
            <span>SFX LAB</span>
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="vol-slider"
            title="Master SFX Volume"
          />
          <button
            className={`px-btn sm ${bgmOn ? 'active' : ''}`}
            onClick={toggleBgm}
            title="Toggle Rock Battle BGM"
          >
            <PixelIcon name="music" size={12} />
            <span>{bgmOn ? 'BGM' : 'OFF'}</span>
          </button>
          <button
            className={`px-btn sm ${muted ? 'twist-red' : ''}`}
            onClick={toggleMute}
            title="Mute / Unmute SFX"
          >
            <PixelIcon name={muted ? 'mute' : 'sound'} size={12} />
            <span>{muted ? 'MUTE' : 'SFX'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className={`main-content ${screen === 'battle' ? 'cinema-mode' : ''}`}>
        {screen === 'select' && mode !== 'records' && (
          <SelectScreen
            mode={mode}
            arenaId={arenaId}
            onChangeArena={(id) => {
              audio.unlock();
              audio.playUiClick(610);
              setArenaId(id);
            }}
            balanceMode={balanceMode}
            onChangeBalance={setBalanceMode}
            duelP1={duelP1}
            duelP2={duelP2}
            duelPickingSlot={duelPickingSlot}
            onChangeDuelSlot={setDuelPickingSlot}
            onSelectDuelFighter={handleSelectDuelFighter}
            onPickRivalry={(p1, p2) => {
              audio.unlock();
              audio.playUiClick(760);
              setDuelP1(p1);
              setDuelP2(p2);
            }}
            roundsToWin={roundsToWin}
            onChangeRoundsToWin={setRoundsToWin}
            autoTransform={autoTransform}
            onChangeAutoTransform={setAutoTransform}
            royaleIds={royaleIds}
            onToggleRoyaleFighter={handleToggleRoyaleFighter}
            onApplyPreset={(ids) => {
              audio.playUiClick(740);
              setRoyaleIds(ids);
            }}
            ringHazard={ringHazard}
            onChangeRingHazard={setRingHazard}
            tournamentSize={tournamentSize}
            onChangeTournamentSize={handleChangeTournamentSize}
            tournamentIds={tournamentIds}
            onToggleTournamentFighter={handleToggleTournamentFighter}
            onRandomizeMatch={handleRandomize}
            onStartDuel={startDuel}
            onStartRoyale={startRoyale}
            onCreateTournament={handleCreateTournament}
          />
        )}

        {screen === 'select' && mode === 'records' && (
          <LeaderboardView
            stats={stats}
            onReset={() => {
              audio.playUiClick(440);
              setStats(resetStats());
            }}
          />
        )}

        {screen === 'bracket' && tournament && (
          <TournamentView
            tournament={tournament}
            onWatchMatch={handleWatchTournamentMatch}
            onQuickSim={handleQuickSimTournamentMatch}
            onDecideWinner={handleDecideTournamentWinner}
            onNewTournament={() => {
              setTournament(null);
              setScreen('select');
            }}
          />
        )}

        {screen === 'battle' && matchConfig && (
          <div className="battle-screen">
            <div className="battle-top-nav">
              <button className="px-btn sm" onClick={handleBackFromBattle}>
                <PixelIcon name="back" size={12} />
                <span>{matchConfig.mode === 'tournament' ? 'BACK TO BRACKET' : 'FIGHTER SELECT'}</span>
              </button>
              <div className="battle-match-tag">
                {matchConfig.mode === 'royale'
                  ? `BATTLE ROYALE · ${matchConfig.fighterIds.length} LEGENDS`
                  : matchConfig.mode === 'tournament'
                  ? 'TOURNAMENT CLASH'
                  : '1v1 EXHIBITION CLASH'}
              </div>
              <div className="battle-top-actions">
                <button
                  className={`px-btn sm ${showCombatText ? 'active-cyan' : ''}`}
                  onClick={() => setShowCombatText((v) => !v)}
                  title="Toggle center banners, cut-ins, and floating damage/callout text"
                >
                  <span>{showCombatText ? 'TEXT ON' : 'TEXT OFF'}</span>
                </button>
                <button
                  className={`px-btn sm ${showLog ? 'active-cyan' : ''}`}
                  onClick={() => setShowLog((v) => !v)}
                  title="Toggle Battle Commentary Overlay"
                >
                  <span>{showLog ? 'HIDE LOG' : 'LOG'}</span>
                </button>
                {hud?.matchFinished && (
                  <button
                    className="px-btn sm start-btn"
                    onClick={() => battleRef.current?.rematch()}
                  >
                    <PixelIcon name="sword" size={12} />
                    <span>REMATCH</span>
                  </button>
                )}
              </div>
            </div>

            <div className="battle-layout">
              <div className="arena-column">
                <div className="arena-frame pixel-box">
                  <BattleCanvas
                    ref={battleRef}
                    config={matchConfig}
                    showCombatText={showCombatText}
                    onHudUpdate={setHud}
                    onMatchComplete={handleMatchComplete}
                  />
                  {hud && <ArenaHUD hud={hud} showCombatText={showCombatText} />}

                  {showLog && (
                    <div className="commentary-drawer">
                      <CommentaryPanel logs={hud?.logs ?? []} />
                    </div>
                  )}

                  {hud?.phase === 'intro' &&
                    matchConfig.mode !== 'royale' &&
                    matchConfig.fighterIds.length >= 2 && (
                      <VsIntroOverlay
                        leftId={matchConfig.fighterIds[0]}
                        rightId={matchConfig.fighterIds[1]}
                        balanceMode={matchConfig.balanceMode}
                      />
                    )}

                  {hud?.matchFinished && winnerDef && (() => {
                    const winSnap = hud.fighters.find((f) => f.uid === hud.winnerUid);
                    return (
                      <div className="victory-strip">
                        <div className="victory-info">
                          <span className="victory-quote">
                            <strong style={{ color: winnerDef.accentColor }}>{winnerDef.name}:</strong>{' '}
                            "{winnerDef.winQuote}"
                          </span>
                          {winSnap && (
                            <span className="verdict-stats">
                              VERDICT · DMG <strong>{winSnap.damageDealt.toLocaleString()}</strong> · KOs <strong>{winSnap.kills}</strong> · TIME <strong>{Math.round(hud.timer)}s</strong> {winSnap.transformed ? `· ${winSnap.transformName}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="victory-btns">
                          <button
                            className="px-btn sm start-btn"
                            onClick={() => battleRef.current?.rematch()}
                          >
                            RUN IT BACK
                          </button>
                          <button className="px-btn sm" onClick={handleBackFromBattle}>
                            {matchConfig.mode === 'tournament' ? 'NEXT MATCH →' : 'CHANGE FIGHTERS'}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {hud && (
                  <DirectorBar
                    hud={hud}
                    onTogglePause={() => battleRef.current?.setPaused(!hud.paused)}
                    onSetSpeed={(s) => battleRef.current?.setSpeed(s)}
                    onTwist={handleTwist}
                    onForceClash={() => battleRef.current?.forceClash()}
                    onSwapArena={(id) => battleRef.current?.swapArena(id)}
                    onCrownWinner={(uid) => battleRef.current?.crownWinner(uid)}
                    onToggleManual={() => battleRef.current?.setManualControl(!hud.manualControl)}
                    onRematch={() => battleRef.current?.rematch()}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      {showSfxLab && <SfxLabModal onClose={() => setShowSfxLab(false)} />}
    </div>
  );
}

export default App;
