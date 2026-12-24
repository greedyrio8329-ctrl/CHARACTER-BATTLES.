import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { VIRTUAL_H, VIRTUAL_W } from '../engine/arenaRenderer';
import { BattleEngine } from '../engine/battleEngine';
import type { ArenaId, BattleHudSnapshot, BattleResultSummary, MatchConfig, TwistAction } from '../types';

export interface BattleCanvasHandle {
  setPaused: (p: boolean) => void;
  setSpeed: (s: number) => void;
  triggerTwist: (action: TwistAction) => void;
  forceClash: () => void;
  swapArena: (arenaId: ArenaId) => void;
  crownWinner: (uid: string) => void;
  setManualControl: (enabled: boolean) => void;
  setShowCombatText: (enabled: boolean) => void;
  rematch: () => void;
}

interface Props {
  config: MatchConfig;
  showCombatText?: boolean;
  onHudUpdate: (snap: BattleHudSnapshot) => void;
  onMatchComplete: (summary: BattleResultSummary) => void;
}

export const BattleCanvas = React.forwardRef<BattleCanvasHandle, Props>(
  ({ config, showCombatText = false, onHudUpdate, onMatchComplete }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<BattleEngine | null>(null);
    const showCombatTextRef = useRef(showCombatText);
    showCombatTextRef.current = showCombatText;

    useImperativeHandle(ref, () => ({
      setPaused: (p) => engineRef.current?.setPaused(p),
      setSpeed: (s) => engineRef.current?.setSpeed(s),
      triggerTwist: (a) => engineRef.current?.triggerTwist(a),
      forceClash: () => engineRef.current?.forceClash(),
      swapArena: (id) => engineRef.current?.swapArena(id),
      crownWinner: (uid) => engineRef.current?.crownWinner(uid),
      setManualControl: (e) => engineRef.current?.setManualControl(e),
      setShowCombatText: (e) => engineRef.current?.setShowCombatText(e),
      rematch: () => engineRef.current?.rematch(),
    }));

    useEffect(() => {
      engineRef.current?.setShowCombatText(showCombatText);
    }, [showCombatText]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const updateSize = () => {
        const container = containerRef.current;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        // Keep exact 16:9 virtual integer multiples when possible for ultra-crisp pixels
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(VIRTUAL_W, Math.floor(rect.width * dpr));
        const h = Math.max(VIRTUAL_H, Math.floor(rect.height * dpr));
        canvas.width = w;
        canvas.height = h;
      };

      updateSize();
      const ro = new ResizeObserver(updateSize);
      if (containerRef.current) ro.observe(containerRef.current);

      const engine = new BattleEngine(canvas, config, onHudUpdate, onMatchComplete);
      engine.setShowCombatText(showCombatTextRef.current);
      engineRef.current = engine;
      engine.start();

      const onKeyDown = (e: KeyboardEvent) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        engine.setKeyState(e.code, true);
      };
      const onKeyUp = (e: KeyboardEvent) => {
        engine.setKeyState(e.code, false);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        ro.disconnect();
        engine.destroy();
        engineRef.current = null;
      };
    }, [config, onHudUpdate, onMatchComplete]);

    return (
      <div ref={containerRef} className="battle-canvas-wrap">
        <canvas ref={canvasRef} className="battle-canvas" />
      </div>
    );
  }
);

BattleCanvas.displayName = 'BattleCanvas';
