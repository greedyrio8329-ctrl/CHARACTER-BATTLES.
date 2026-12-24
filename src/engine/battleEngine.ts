import { ARENA_MAP } from '../data/arenas';
import { FIGHTER_MAP } from '../data/fighters';
import {
  ArenaRenderer,
  project,
  STAGE_HALF_X,
  STAGE_HALF_Y,
  VIRTUAL_H,
  VIRTUAL_W,
} from './arenaRenderer';
import { audio } from './audio';
import {
  getHdAttackSprite,
  getHdBeamSprite,
  getHdDashSprite,
  getHdGuardSprite,
  getHdHitSprite,
  getHdJumpSprite,
  getHdRunSprite,
  getHdSprite,
} from './hdSprites';
import {
  drawPixelAuraFlames,
  drawPixelDustPuff,
  drawPixelEnergyOrb,
  drawPixelLightning,
  drawPixelLine,
  drawPixelSlashArc,
  drawPixelStarBurst,
  fillPixelCircle,
  fillPixelEllipse,
  strokePixelEllipse,
} from './pixelVfx';
import {
  drawFirePillar,
  drawGetsugaWave,
  drawGrandFireball,
  drawGroundTrench,
  drawPhoenixCyclone,
  drawRasenshurikenOrb,
  drawRockSlab,
  drawSakugaBolt,
  drawSakugaEmber,
  drawSakugaImpactFrame,
  drawSakugaSlashWave,
  drawSeriousShockCone,
  drawSkyArrow,
  drawSpinningWheelAura,
  drawUfotableRibbon,
  drawWarpLink,
  drawWindVortexDome,
  getFighterSakugaStyle,
  SAKUGA_PALETTES,
  type FirePillar,
  type GroundTrench,
  type HakiBolt,
  type RockSlab,
  type SakugaEmber,
  type SakugaStyle,
  type SeriousShockCone,
  type SkyArrow,
  type WarpLink,
  type WaterWheelAura,
  type WindVortexDome,
} from './sakugaVfx';
import type {
  ArenaId,
  BannerState,
  BattleHudSnapshot,
  BattleResultSummary,
  FighterDef,
  FighterId,
  LogEntry,
  MatchConfig,
  MoveDef,
  SpritePose,
  TwistAction,
} from '../types';

interface FighterEntity {
  uid: string;
  def: FighterDef;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  squashX: number;
  squashY: number;
  spinAngle: number; // Levi Beyblade spin!
  spinTimer: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  ki: number;
  maxKi: number;
  attack: number;
  speed: number;
  defense: number;
  alive: boolean;
  transformed: boolean;
  transformAuraTimer: number;
  pose: SpritePose;
  animTimer: number;
  actionTimer: number;
  activeMove: MoveDef | null;
  activeMoveHitTargets: Set<string>;
  activeMoveTick: number;
  chargePhase: number; // Kamehameha / Hollow Purple anticipation wind-up!
  chargeMove: MoveDef | null;
  chargeTargetUid: string | null;
  cooldowns: Record<string, number>;
  stunTimer: number;
  hitFlashTimer: number;
  invulnTimer: number;
  blockTimer: number;
  infinityTimer: number; // Gojo Limitless barrier flash!
  combo: number;
  comboTimer: number;
  comboChain: number;
  comboWindow: number;
  chaseCooldown: number;
  wallBounceUsed: boolean;
  kills: number;
  damageDealt: number;
  roundWins: number;
  aiDecisionTimer: number;
  aiStrafeDir: number;
  aiGoal: 'approach' | 'retreat' | 'strafe' | 'orb';
  odmAnchorX: number;
  odmAnchorZ: number;
  odmTimer: number;
  isPlayerControlled: boolean;
}

interface ProjectileEntity {
  id: number;
  ownerUid: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  knockback: number;
  launchZ: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  kind: 'orb' | 'slash' | 'shuriken' | 'fireball' | 'arrow' | 'purple' | 'fist' | 'cyclone' | 'red_pulse' | 'solar_ring' | 'getsuga_wave' | 'rasenshuriken_proj' | 'spear';
  bankai?: boolean;
  hitSet: Set<string>;
  frozenByInfinity?: boolean;
  curveY?: number;
}

interface BeamEntity {
  id: number;
  ownerUid: string;
  x: number;
  y: number;
  z: number;
  dir: 1 | -1;
  length: number;
  maxLength: number;
  width: number;
  color: string;
  secondaryColor: string;
  damage: number;
  knockback: number;
  launchZ: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  clashing: boolean;
  clashPower: number;
}

interface ElasticArm {
  ownerUid: string;
  x0: number;
  y0: number;
  z0: number;
  tx: number;
  ty: number;
  tz: number;
  life: number;
  maxLife: number;
  haki: boolean;
  flaming: boolean;
}

interface ShadowClone {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  pose: SpritePose;
  life: number;
  maxLife: number;
  transformed: boolean;
  targetUid: string;
  hasHit: boolean;
  ownerUid: string;
}

interface GravityVortex {
  ownerUid: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  tick: number;
}

interface DragonRibbon {
  x: number;
  y: number;
  z: number;
  facing: 1 | -1;
  color: string;
  core: string;
  life: number;
  maxLife: number;
  phase: number;
  style?: SakugaStyle;
  scale?: number;
}

interface DelayedCut {
  x: number;
  y: number;
  z: number;
  angle: number;
  length: number;
  color: string;
  ownerUid: string;
  targetUid?: string;
  damage: number;
  delay: number;
  detonated: boolean;
  life: number;
}

interface GiantFist {
  x: number;
  y: number;
  z: number;
  startZ: number;
  ownerUid: string;
  damage: number;
  hitDone: boolean;
  life: number;
  maxLife: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface DebrisChunk {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  rot: number;
  rotV: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  glow?: boolean;
}

interface Afterimage {
  x: number;
  y: number;
  z: number;
  facing: 1 | -1;
  pose: SpritePose;
  id: FighterId;
  transformed: boolean;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  z: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface HazardMeteor {
  x: number;
  y: number;
  z: number;
  vz: number;
  radius: number;
  color: string;
  damage: number;
  isLightning?: boolean;
  life: number;
}

interface PowerOrb {
  id: number;
  x: number;
  y: number;
  z: number;
  bobPhase: number;
  life: number;
}

interface SlashEffect {
  x: number;
  y: number;
  z: number;
  facing: 1 | -1;
  radius: number;
  color: string;
  secondary: string;
  life: number;
  maxLife: number;
  angle: number;
  style?: SakugaStyle;
}

interface DomainOverlayState {
  kind: string;
  ownerUid: string;
  timer: number;
  maxTimer: number;
  slashTick: number;
}

const audioPan = (worldX: number) => Math.max(-0.85, Math.min(0.85, worldX / STAGE_HALF_X));

export class BattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private buffer: HTMLCanvasElement;
  private bctx: CanvasRenderingContext2D;
  private arenaRenderer = new ArenaRenderer();

  private config: MatchConfig;
  private arenaId: ArenaId;
  private onHudUpdate: (snap: BattleHudSnapshot) => void;
  private onMatchComplete: (summary: BattleResultSummary) => void;
  private showCombatText = false;

  private rafId: number | null = null;
  private lastFrameTs = 0;
  private elapsed = 0;
  private matchTime = 0;
  private actPhase: 1 | 2 | 3 = 1;
  private openingClashDone = false;
  private hudEmitTimer = 0;

  // Dynamic Cinematic Camera!
  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private focusUid: string | null = null;
  private focusTimer = 0;

  private fighters: FighterEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private beams: BeamEntity[] = [];
  private elasticArms: ElasticArm[] = [];
  private shadowClones: ShadowClone[] = [];
  private vortexes: GravityVortex[] = [];
  private ribbons: DragonRibbon[] = [];
  private hakiBolts: HakiBolt[] = [];
  private warpLinks: WarpLink[] = [];
  private embers: SakugaEmber[] = [];
  private groundTrenches: GroundTrench[] = [];
  private firePillars: FirePillar[] = [];
  private wheelAuras: WaterWheelAura[] = [];
  private windDomes: WindVortexDome[] = [];
  private skyArrows: SkyArrow[] = [];
  private rockSlabs: RockSlab[] = [];
  private airCones: SeriousShockCone[] = [];
  private mugetsuDarkTimer = 0;
  private delayedCuts: DelayedCut[] = [];
  private giantFists: GiantFist[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private groundCracks: Array<{ x: number; y: number; r: number; seed: number; scorch?: string }> = [];
  private debris: DebrisChunk[] = [];
  private particles: Particle[] = [];
  private afterimages: Afterimage[] = [];
  private floatingTexts: FloatingText[] = [];
  private hazards: HazardMeteor[] = [];
  private powerOrbs: PowerOrb[] = [];
  private slashEffects: SlashEffect[] = [];
  private logs: LogEntry[] = [];
  private nextId = 1;
  private logId = 1;

  private paused = false;
  private speed = 1;
  private suddenDeath = false;
  private ringShrink = 0;
  private manualControl = false;

  // Sakuga Juice!
  private hitstop = 0;
  private slowMoTimer = 0;
  private shakeMag = 0;
  private impactFlash = 0;
  private impactFlashColor = '#ffffff';
  private impactFrameTimer = 0;
  private impactFrameMax = 0.08;
  private impactFrameInvert = false;
  private impactFrameStyle: SakugaStyle = 'haki';
  private impactFrameX = VIRTUAL_W / 2;
  private impactFrameY = VIRTUAL_H / 2;
  private speedLineTimer = 0;
  private skySplitTimer = 0;

  private round = 1;
  private phase: BattleHudSnapshot['phase'] = 'intro';
  private phaseTimer = 1.5;
  private banner: BannerState | null = null;
  private domainOverlay: DomainOverlayState | null = null;
  private winnerUid: string | null = null;
  private matchFinished = false;
  private resultSent = false;
  private decidedByJudge = false;

  private beamClash: {
    active: boolean;
    leftUid: string;
    rightUid: string;
    leftBeamId: number;
    rightBeamId: number;
    balance: number;
    timer: number;
  } | null = null;

  private cutIn: {
    id: FighterId;
    transformed: boolean;
    label: string;
    color: string;
    timer: number;
    maxTimer: number;
  } | null = null;

  private flurryClash: {
    aUid: string;
    bUid: string;
    x: number;
    y: number;
    timer: number;
    sparkTick: number;
    colorA: string;
    colorB: string;
  } | null = null;

  private keys = new Set<string>();

  constructor(
    canvas: HTMLCanvasElement,
    config: MatchConfig,
    onHudUpdate: (snap: BattleHudSnapshot) => void,
    onMatchComplete: (summary: BattleResultSummary) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    this.buffer = document.createElement('canvas');
    this.buffer.width = VIRTUAL_W;
    this.buffer.height = VIRTUAL_H;
    this.bctx = this.buffer.getContext('2d')!;
    this.bctx.imageSmoothingEnabled = false;

    this.config = config;
    this.arenaId = config.arenaId;
    this.manualControl = config.manualControlP1;
    this.onHudUpdate = onHudUpdate;
    this.onMatchComplete = onMatchComplete;

    this.initFighters(true);
    this.startRound(1);
    this.emitHud(true);
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTs = performance.now();
    let loggedError = false;
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
      this.lastFrameTs = now;
      try {
        this.step(rawDt);
        this.render();
      } catch (err) {
        if (!loggedError) {
          loggedError = true;
          console.error('[BattleEngine frame error]', err);
        }
        try {
          this.ctx.save();
          this.ctx.fillStyle = 'rgba(8, 10, 22, 0.85)';
          this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
          this.ctx.fillStyle = '#fb7185';
          this.ctx.font = 'bold 16px monospace';
          this.ctx.fillText(
            `ENGINE ERROR: ${err instanceof Error ? err.message : String(err)}`,
            20,
            40
          );
          this.ctx.restore();
        } catch {
          // ignore secondary draw errors
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setKeyState(code: string, pressed: boolean): void {
    if (pressed) this.keys.add(code);
    else this.keys.delete(code);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.emitHud(true);
  }

  public setSpeed(s: number): void {
    this.speed = s;
    this.emitHud(true);
  }

  public setManualControl(enabled: boolean): void {
    this.manualControl = enabled;
    if (this.fighters[0]) this.fighters[0].isPlayerControlled = enabled;
    this.addLog(
      enabled ? 'MANUAL CONTROL: P1 ready (WASD + J/K/L/Space/U)!' : 'AUTO-WATCH AI resumed for P1!',
      '#38bdf8',
      'info'
    );
    this.emitHud(true);
  }

  public setShowCombatText(enabled: boolean): void {
    this.showCombatText = enabled;
    if (!enabled) {
      this.floatingTexts = [];
      this.cutIn = null;
    }
  }

  public swapArena(arenaId: ArenaId): void {
    this.arenaId = arenaId;
    this.arenaRenderer.resetDecals();
    this.impactFlash = 0.28;
    this.impactFlashColor = ARENA_MAP[arenaId].accentColor;
    this.addLog(
      `REALM SHIFT: Warped to ${ARENA_MAP[arenaId].name}!`,
      ARENA_MAP[arenaId].accentColor,
      'twist'
    );
    audio.playTransform(0);
    this.emitHud(true);
  }

  public rematch(): void {
    this.round = 1;
    this.matchTime = 0;
    this.suddenDeath = false;
    this.ringShrink = 0;
    this.matchFinished = false;
    this.resultSent = false;
    this.decidedByJudge = false;
    this.winnerUid = null;
    this.logs = [];
    this.skySplitTimer = 0;
    this.arenaRenderer.resetDecals();
    this.initFighters(true);
    this.startRound(1);
    this.emitHud(true);
  }

  public triggerTwist(action: TwistAction): void {
    if (this.matchFinished) return;
    audio.unlock();
    const alive = this.fighters.filter((f) => f.alive);
    if (alive.length === 0) return;

    switch (action) {
      case 'meteor_shower': {
        audio.playExplosion(0);
        this.addLog('DIRECTOR TWIST: METEOR SHOWER incoming!', '#fb923c', 'twist');
        for (let i = 0; i < 7; i++) {
          const tx = (Math.random() * 2 - 1) * (STAGE_HALF_X - 32);
          const ty = (Math.random() * 2 - 1) * (STAGE_HALF_Y - 14);
          this.hazards.push({
            x: tx,
            y: ty,
            z: 220 + i * 38,
            vz: -245,
            radius: 32,
            color: i % 2 === 0 ? '#f97316' : '#facc15',
            damage: 68,
            life: 2.5,
          });
        }
        this.shakeMag = Math.max(this.shakeMag, 7);
        break;
      }
      case 'power_orb': {
        audio.playUiClick(780);
        const tx = (Math.random() * 2 - 1) * 110;
        const ty = (Math.random() * 2 - 1) * 32;
        this.powerOrbs.push({ id: this.nextId++, x: tx, y: ty, z: 24, bobPhase: 0, life: 14 });
        this.addLog('SENZU CHAKRA ORB dropped onto the stage!', '#4ade80', 'twist');
        break;
      }
      case 'force_awaken_all': {
        let count = 0;
        for (const f of alive) {
          if (!f.transformed) {
            this.activateTransform(f);
            count++;
          } else {
            f.ki = f.maxKi;
          }
        }
        if (count === 0) this.addLog('All fighters surged to MAX KI!', '#fde047', 'twist');
        break;
      }
      case 'force_awaken_p1': {
        const p1 = this.fighters[0];
        if (p1?.alive) {
          if (!p1.transformed) this.activateTransform(p1);
          else p1.ki = p1.maxKi;
        }
        break;
      }
      case 'force_awaken_p2': {
        const p2 = this.fighters[1];
        if (p2?.alive) {
          if (!p2.transformed) this.activateTransform(p2);
          else p2.ki = p2.maxKi;
        }
        break;
      }
      case 'lightning_smite': {
        const target = alive[Math.floor(Math.random() * alive.length)];
        audio.playLightning(audioPan(target.x));
        this.triggerImpactFrame(0.06, false);
        this.hazards.push({
          x: target.x,
          y: target.y,
          z: 0,
          vz: 0,
          radius: 40,
          color: '#67e8f9',
          damage: 0,
          isLightning: true,
          life: 0.5,
        });
        this.applyDamage(null, target, 105, 65, 82, '#67e8f9', true);
        this.spawnShockwave(target.x, target.y, 64, '#67e8f9');
        this.addLog(`SKY SMITE struck ${target.def.name}!`, '#67e8f9', 'twist');
        this.shakeMag = Math.max(this.shakeMag, 9);
        break;
      }
      case 'sudden_death': {
        this.suddenDeath = true;
        audio.playShrineGong();
        this.triggerImpactFrame(0.09, true);
        for (const f of alive) {
          f.hp = Math.max(80, Math.min(f.hp, Math.round(f.maxHp * 0.45)));
          f.ghostHp = f.hp;
          f.ki = f.maxKi;
        }
        this.showBanner('SUDDEN DEATH!', 'MAX KI · 2.2× DAMAGE', '#2d060a', '#fb7185', undefined, 1.5);
        this.addLog('DIRECTOR TWIST: SUDDEN DEATH activated!', '#f43f5e', 'twist');
        break;
      }
      case 'heal_all': {
        audio.playTransform(0);
        for (const f of alive) {
          const heal = Math.round(f.maxHp * 0.35);
          f.hp = Math.min(f.maxHp, f.hp + heal);
          f.ghostHp = f.hp;
          this.spawnText(f.x, f.y, f.z + 44, `+${heal}`, '#4ade80', 1);
          this.spawnShockwave(f.x, f.y, 44, '#4ade80');
          this.spawnBurst(f.x, f.y, f.z + 18, 12, '#4ade80', '#dcfce7', 75);
        }
        this.addLog('RECOVERY PULSE healed all active fighters!', '#4ade80', 'twist');
        break;
      }
    }
    this.emitHud(true);
  }

  public crownWinner(uid: string): void {
    const winner = this.fighters.find((f) => f.uid === uid);
    if (!winner || this.matchFinished) return;
    this.decidedByJudge = true;
    audio.playKo();
    this.triggerImpactFrame(0.11, true);
    this.slowMoTimer = 0.5;
    for (const f of this.fighters) {
      if (f.uid === uid) {
        f.alive = true;
        if (f.hp < 1) f.hp = 1;
        f.roundWins = this.config.roundsToWin;
      } else if (f.alive) {
        f.hp = 0;
        f.alive = false;
        f.pose = 'ko';
        f.vx = f.x >= winner.x ? 120 : -120;
        f.vz = 95;
        this.spawnBurst(f.x, f.y, 18, 22, '#fde047', f.def.accentColor, 140);
        this.spawnDebris(f.x, f.y, 8, 6);
      }
    }
    this.winnerUid = uid;
    this.focusUid = uid;
    this.focusTimer = 2.0;
    this.phase = 'match_end';
    this.phaseTimer = 99;
    this.matchFinished = true;
    this.shakeMag = 12;
    this.addLog(`JUDGE DECISION: ${winner.def.name} crowned WINNER!`, '#fde047', 'ko');
    this.showBanner(`${winner.def.name} WINS!`, 'BY JUDGE DECISION', '#181304', '#fde047', winner.def.id, 2.8);
    this.finishMatchAndReport(winner.def.id);
    this.emitHud(true);
  }

  private triggerImpactFrame(
    duration = 0.075,
    invert = false,
    worldX = 0,
    worldY = 0,
    worldZ = 20,
    style: SakugaStyle = 'haki'
  ): void {
    this.impactFrameTimer = Math.max(this.impactFrameTimer, duration);
    this.impactFrameMax = Math.max(duration, 0.04);
    this.impactFrameInvert = invert;
    this.impactFrameStyle = style;
    const p = project(worldX, worldY, worldZ);
    this.impactFrameX = p.sx;
    this.impactFrameY = p.sy;
  }

  private spawnSakugaBolts(
    x: number,
    y: number,
    z: number,
    style: SakugaStyle,
    count = 3,
    reach = 115,
    thickness = 3.5
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.85;
      const dist = reach * (0.65 + Math.random() * 0.55);
      this.hakiBolts.push({
        x0: x,
        y0: y,
        z0: z,
        x1: x + Math.cos(ang) * dist,
        y1: y,
        z1: Math.max(6, z + Math.sin(ang) * dist * 0.72),
        style,
        thickness,
        seed: Math.random() * 100,
        life: 0.16 + Math.random() * 0.1,
        maxLife: 0.26,
      });
    }
    if (this.hakiBolts.length > 18) this.hakiBolts.splice(0, this.hakiBolts.length - 18);
  }

  private spawnWarpLink(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    style: SakugaStyle
  ): void {
    const pal = SAKUGA_PALETTES[style];
    this.warpLinks.push({
      x0, y0, z0, x1, y1, z1,
      color: pal.mid,
      core: pal.core,
      life: 0.24,
      maxLife: 0.24,
    });
    if (this.warpLinks.length > 12) this.warpLinks.shift();
  }

  private spawnSakugaEmbers(
    x: number,
    y: number,
    z: number,
    style: SakugaStyle,
    count = 10,
    speed = 115
  ): void {
    const pal = SAKUGA_PALETTES[style];
    const shape: SakugaEmber['shape'] =
      style === 'water'
        ? 'drop'
        : style === 'sun' || style === 'kurama' || style === 'ki_gold'
        ? 'flame'
        : style === 'haki' || style === 'shrine' || style === 'getsuga'
        ? 'ink'
        : 'spark';
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.9);
      this.embers.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        z: z + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: (Math.random() - 0.5) * 28,
        vz: Math.abs(Math.sin(ang)) * spd * 0.8 + 20,
        color: i % 2 === 0 ? pal.mid : pal.outer,
        core: pal.core,
        size: shape === 'ink' ? 3 : 2 + (i % 2),
        shape,
        life: 0.34 + Math.random() * 0.28,
        maxLife: 0.62,
      });
    }
    if (this.embers.length > 72) this.embers.splice(0, this.embers.length - 72);
  }

  private spawnGroundTrench(x: number, y: number, maxRadius: number, style: SakugaStyle): void {
    const pal = SAKUGA_PALETTES[style];
    this.groundTrenches.push({
      x,
      y,
      radius: 12,
      maxRadius,
      outerColor: pal.mid,
      innerColor: pal.core,
      life: 0.36,
      maxLife: 0.36,
    });
    if (this.groundTrenches.length > 10) this.groundTrenches.shift();
  }

  public forceClash(): void {
    if (this.matchFinished) return;
    const alive = this.fighters.filter((f) => f.alive);
    if (alive.length < 2) return;
    audio.unlock();
    const a = alive[0];
    const b = alive[1];
    a.x = -120;
    a.y = 0;
    a.z = 0;
    a.facing = 1;
    a.stunTimer = 0;
    a.activeMove = null;
    a.chargeMove = null;
    b.x = 120;
    b.y = 0;
    b.z = 0;
    b.facing = -1;
    b.stunTimer = 0;
    b.activeMove = null;
    b.chargeMove = null;

    // Trigger dramatic Beam Clash between both legends!
    this.beams = [];
    this.beamClash = null;
    audio.playBeam(0);
    this.triggerImpactFrame(0.08, true, 0, 0, 22);
    this.speedLineTimer = 2.2;
    this.shakeMag = 10;
    const leftBeam: BeamEntity = {
      id: this.nextId++,
      ownerUid: a.uid,
      x: a.x + 20,
      y: 0,
      z: 20,
      dir: 1,
      length: 118,
      maxLength: 320,
      width: 28,
      color: a.def.accentColor,
      secondaryColor: '#ffffff',
      damage: 140,
      knockback: 145,
      launchZ: 70,
      life: 2.6,
      maxLife: 2.6,
      tickTimer: 0.2,
      clashing: true,
      clashPower: a.attack * (a.transformed ? 1.4 : 1),
    };
    const rightBeam: BeamEntity = {
      id: this.nextId++,
      ownerUid: b.uid,
      x: b.x - 20,
      y: 0,
      z: 20,
      dir: -1,
      length: 118,
      maxLength: 320,
      width: 28,
      color: b.def.accentColor,
      secondaryColor: '#ffffff',
      damage: 140,
      knockback: 145,
      launchZ: 70,
      life: 2.6,
      maxLife: 2.6,
      tickTimer: 0.2,
      clashing: true,
      clashPower: b.attack * (b.transformed ? 1.4 : 1),
    };
    this.beams.push(leftBeam, rightBeam);
    this.beamClash = {
      active: true,
      leftUid: a.uid,
      rightUid: b.uid,
      leftBeamId: leftBeam.id,
      rightBeamId: rightBeam.id,
      balance: 0.5,
      timer: 2.4,
    };
    this.showBanner('FORCED CLASH!!', `${a.def.name} VS ${b.def.name}`, '#14061f', '#fde047', undefined, 1.4);
    this.addLog(`⚡ DIRECTOR CLASH: ${a.def.name} vs ${b.def.name}!`, '#fde047', 'clash');
    this.emitHud(true);
  }

  private initFighters(resetWins: boolean): void {
    const prevWins = new Map<string, number>();
    if (!resetWins) {
      for (const f of this.fighters) prevWins.set(f.uid, f.roundWins);
    }

    const total = this.config.fighterIds.length;
    this.fighters = this.config.fighterIds.map((id, idx) => {
      const def = FIGHTER_MAP[id];
      const stats = this.config.balanceMode === 'lore' ? def.loreStats : def.balancedStats;
      const uid = `${id}_${idx}`;

      let x = 0;
      let y = 0;
      let facing: 1 | -1 = 1;
      if (total === 2) {
        x = idx === 0 ? -128 : 128;
        y = 0;
        facing = idx === 0 ? 1 : -1;
      } else {
        const angle = (idx / total) * Math.PI * 2;
        x = Math.cos(angle) * 158;
        y = Math.sin(angle) * 44;
        facing = x <= 0 ? 1 : -1;
      }

      const maxHp = this.config.mode === 'royale' ? Math.round(stats.hp * 0.85) : stats.hp;
      return {
        uid,
        def,
        x,
        y,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        facing,
        squashX: 1,
        squashY: 1,
        spinAngle: 0,
        spinTimer: 0,
        hp: maxHp,
        maxHp,
        ghostHp: maxHp,
        ki: 28,
        maxKi: 100,
        attack: stats.attack,
        speed: stats.speed * 1.18,
        defense: stats.defense,
        alive: true,
        transformed: false,
        transformAuraTimer: 0,
        pose: 'idle0',
        animTimer: Math.random() * 2,
        actionTimer: 0,
        activeMove: null,
        activeMoveHitTargets: new Set<string>(),
        activeMoveTick: 0,
        chargePhase: 0,
        chargeMove: null,
        chargeTargetUid: null,
        cooldowns: {},
        stunTimer: 0,
        hitFlashTimer: 0,
        invulnTimer: 0,
        blockTimer: 0,
        infinityTimer: 0,
        combo: 0,
        comboTimer: 0,
        comboChain: 0,
        comboWindow: 0,
        chaseCooldown: 0,
        wallBounceUsed: false,
        kills: 0,
        damageDealt: 0,
        roundWins: prevWins.get(uid) ?? 0,
        aiDecisionTimer: Math.random() * 0.25,
        aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
        aiGoal: 'approach',
        odmAnchorX: 0,
        odmAnchorZ: 140,
        odmTimer: 0,
        isPlayerControlled: idx === 0 && this.manualControl,
      };
    });
  }

  private startRound(roundNum: number): void {
    this.round = roundNum;
    this.projectiles = [];
    this.beams = [];
    this.elasticArms = [];
    this.shadowClones = [];
    this.vortexes = [];
    this.ribbons = [];
    this.hakiBolts = [];
    this.warpLinks = [];
    this.embers = [];
    this.groundTrenches = [];
    this.firePillars = [];
    this.wheelAuras = [];
    this.windDomes = [];
    this.skyArrows = [];
    this.rockSlabs = [];
    this.airCones = [];
    this.mugetsuDarkTimer = 0;
    this.delayedCuts = [];
    this.giantFists = [];
    this.shockwaves = [];
    this.groundCracks = [];
    this.cutIn = null;
    this.flurryClash = null;
    this.debris = [];
    this.hazards = [];
    this.powerOrbs = [];
    this.slashEffects = [];
    this.beamClash = null;
    this.domainOverlay = null;
    this.ringShrink = 0;
    this.actPhase = 1;
    this.openingClashDone = false;
    this.focusUid = null;
    this.focusTimer = 0;
    this.phase = 'intro';
    this.phaseTimer = this.config.mode === 'royale' ? 1.35 : 1.95;
    if (roundNum > 1) {
      this.initFighters(false);
    }

    // Death Battle slide-in dramatic entrance!
    for (const f of this.fighters) {
      f.vx = f.facing * 95;
      if (f.def.id === 'levi') {
        f.z = 52;
        f.odmTimer = 0.8;
        f.odmAnchorX = f.x + f.facing * 80;
        f.odmAnchorZ = 155;
      }
      if (f.def.id === 'gojo') {
        f.infinityTimer = 1.1;
      }
    }

    const label =
      this.config.mode === 'royale'
        ? `BATTLE ROYALE (${this.fighters.length})`
        : this.config.roundsToWin > 1
        ? `ROUND ${roundNum}`
        : 'CLASH!';
    this.showBanner(label, 'FIGHT!!', '#0f172a', '#fde047', undefined, 1.25);
    audio.playLightning(0);
    this.addLog(`--- ${label}: ${ARENA_MAP[this.arenaId].name} ---`, '#fde047', 'info');
  }

  private showBanner(
    title: string,
    subtitle: string,
    bg: string,
    accent: string,
    fighterId?: FighterId,
    duration = 1.2
  ): void {
    this.banner = {
      title,
      subtitle,
      bg,
      accent,
      fighterId,
      timer: duration,
      maxTimer: duration,
    };
  }

  private addLog(text: string, color: string, kind: LogEntry['kind']): void {
    this.logs.unshift({
      id: this.logId++,
      time: this.matchTime,
      text,
      color,
      kind,
    });
    if (this.logs.length > 42) this.logs.pop();
  }

  private step(rawDt: number): void {
    const arena = ARENA_MAP[this.arenaId];
    this.arenaRenderer.updateWeather(arena, this.paused ? 0 : rawDt * Math.min(2, this.speed));

    if (this.paused) return;

    if (this.banner) {
      this.banner.timer -= rawDt;
      if (this.banner.timer <= 0) this.banner = null;
    }
    if (this.impactFlash > 0) this.impactFlash = Math.max(0, this.impactFlash - rawDt * 2.8);
    if (this.impactFrameTimer > 0) this.impactFrameTimer = Math.max(0, this.impactFrameTimer - rawDt);
    if (this.cutIn) {
      this.cutIn.timer -= rawDt;
      if (this.cutIn.timer <= 0) this.cutIn = null;
    }
    if (this.flurryClash) {
      const fc = this.flurryClash;
      fc.timer -= rawDt;
      fc.sparkTick -= rawDt;
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this.speedLineTimer = Math.max(this.speedLineTimer, 0.2);
      if (fc.sparkTick <= 0) {
        fc.sparkTick = 0.095;
        const ox = fc.x + (Math.random() - 0.5) * 46;
        const oy = fc.y + (Math.random() - 0.5) * 18;
        audio.playSwordClash(audioPan(fc.x));
        this.spawnBurst(ox, oy, 22 + Math.random() * 24, 12, Math.random() < 0.5 ? fc.colorA : fc.colorB, '#ffffff', 165);
        this.spawnShockwave(ox, oy, 36 + Math.random() * 18, Math.random() < 0.5 ? '#ffffff' : '#fde047');
        const fa = this.fighters.find((f) => f.uid === fc.aUid);
        const fb = this.fighters.find((f) => f.uid === fc.bUid);
        if (fa) {
          fa.x = ox - 18 + (Math.random() - 0.5) * 16;
          fa.facing = Math.random() < 0.5 ? 1 : -1;
          fa.pose = 'attack2';
        }
        if (fb) {
          fb.x = ox + 18 + (Math.random() - 0.5) * 16;
          fb.facing = fa ? (fa.facing === 1 ? -1 : 1) : -1;
          fb.pose = 'attack2';
        }
      }
      if (fc.timer <= 0) {
        const fa = this.fighters.find((f) => f.uid === fc.aUid);
        const fb = this.fighters.find((f) => f.uid === fc.bUid);
        if (fa && fb) {
          fa.vx = -185;
          fb.vx = 185;
          fa.vz = 110;
          fb.vz = 110;
          fa.stunTimer = 0.28;
          fb.stunTimer = 0.28;
          fa.invulnTimer = 0.35;
          fb.invulnTimer = 0.35;
        }
        this.spawnCrack(fc.x, fc.y, 44, '#fde047');
        this.spawnShockwave(fc.x, fc.y, 110, '#ffffff');
        this.spawnDebris(fc.x, fc.y, 6, 12);
        this.triggerImpactFrame(0.08, true, fc.x, fc.y, 26);
        this.shakeMag = 12;
        this.hitstop = 0.08;
        this.spawnText(fc.x, fc.y, 58, 'BOOM!!', '#fef08a', 1.35);
        this.flurryClash = null;
      }
    }
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - rawDt * 30);
    if (this.speedLineTimer > 0) this.speedLineTimer = Math.max(0, this.speedLineTimer - rawDt);
    if (this.skySplitTimer > 0) this.skySplitTimer = Math.max(0, this.skySplitTimer - rawDt * 0.45);
    if (this.focusTimer > 0) {
      this.focusTimer -= rawDt;
      if (this.focusTimer <= 0) this.focusUid = null;
    }

    // Slow-motion ramp on finishers / beam clashes!
    let slowScale = 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      slowScale = 0.28;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - rawDt);
      this.updateParticles(rawDt * 0.16);
      this.updateCamera(rawDt * 0.4);
      return;
    }

    const scaledDt = rawDt * this.speed * slowScale;
    this.elapsed += scaledDt;

    const subSteps = this.speed >= 4 ? 4 : this.speed >= 2 ? 2 : 1;
    const dt = scaledDt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      this.stepSimulation(dt);
    }

    this.updateCamera(rawDt);

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private updateCamera(rawDt: number): void {
    const alive = this.fighters.filter((f) => f.alive);
    let targetX = 0;
    let targetY = 0;
    let targetZoom = 1.0;

    if (this.focusUid) {
      const ff = this.fighters.find((f) => f.uid === this.focusUid);
      if (ff) {
        const p = project(ff.x, ff.y, ff.z * 0.6);
        targetX = (p.sx - VIRTUAL_W / 2) * 0.78;
        targetY = (p.sy - VIRTUAL_H * 0.64) * 0.42;
        targetZoom = 1.58;
      }
    } else if (alive.length === 2) {
      const a = alive[0];
      const b = alive[1];
      const midX = (a.x + b.x) * 0.5;
      const dist = Math.abs(a.x - b.x);
      targetX = midX * 0.62;
      targetY = (a.y + b.y) * 0.22 - Math.max(a.z, b.z) * 0.16 + 8;
      if (this.beams.length > 0 || this.beamClash) {
        targetZoom = 1.18;
      } else {
        targetZoom = Math.max(1.24, Math.min(1.58, 1.62 - dist / 430));
      }
    } else if (alive.length > 2) {
      const avgX = alive.reduce((sum, f) => sum + f.x, 0) / alive.length;
      targetX = avgX * 0.34;
      targetY = 6;
      targetZoom = 1.08;
    }

    const lerp = Math.min(1, rawDt * 5.2);
    this.camX += (targetX - this.camX) * lerp;
    this.camY += (targetY - this.camY) * lerp;
    this.camZoom += (targetZoom - this.camZoom) * lerp;
  }

  private stepSimulation(dt: number): void {
    if (this.domainOverlay) {
      this.domainOverlay.timer -= dt;
      // Malevolent Shrine rains rapid slashes across the whole arena!
      if (this.domainOverlay.kind === 'shrine' && this.phase === 'fight') {
        this.domainOverlay.slashTick -= dt;
        if (this.domainOverlay.slashTick <= 0) {
          this.domainOverlay.slashTick = 0.22;
          const owner = this.fighters.find((f) => f.uid === this.domainOverlay?.ownerUid);
          const enemies = this.fighters.filter((f) => f.alive && f.uid !== this.domainOverlay?.ownerUid);
          if (enemies.length > 0) {
            const victim = enemies[Math.floor(Math.random() * enemies.length)];
            this.delayedCuts.push({
              x: victim.x + (Math.random() - 0.5) * 28,
              y: victim.y,
              z: victim.z + 12 + Math.random() * 24,
              angle: (Math.random() - 0.5) * 1.4,
              length: 42 + Math.random() * 28,
              color: Math.random() > 0.4 ? '#fb7185' : '#ffffff',
              ownerUid: owner?.uid ?? '',
              targetUid: victim.uid,
              damage: 14,
              delay: 0.14,
              detonated: false,
              life: 0.36,
            });
          }
        }
      }
      if (this.domainOverlay.timer <= 0) this.domainOverlay = null;
    }

    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      for (const f of this.fighters) {
        f.animTimer += dt;
        f.x += f.vx * dt;
        f.vx *= Math.pow(0.08, dt);
        if (f.odmTimer > 0) f.odmTimer -= dt;
        f.pose = Math.abs(f.vx) > 15 ? (`run${Math.floor(f.animTimer * 10) % 4}` as SpritePose) : 'idle0';
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'fight';
        audio.playUiClick(920);
        // Explosive round-start dash-in clash for 1v1 duels!
        if (this.config.mode !== 'royale' && !this.openingClashDone && this.fighters.length >= 2) {
          this.openingClashDone = true;
          const a = this.fighters[0];
          const b = this.fighters[1];
          a.vx = 250;
          b.vx = -250;
          a.pose = 'air_dash';
          b.pose = 'air_dash';
          a.aiGoal = 'approach';
          b.aiGoal = 'approach';
          audio.playDash(-0.35);
          audio.playDash(0.35);
          this.spawnAfterimage(a, a.def.accentColor);
          this.spawnAfterimage(b, b.def.accentColor);
        }
        this.emitHud(true);
      }
      this.updateParticles(dt);
      return;
    }

    if (this.phase === 'round_end') {
      this.phaseTimer -= dt;
      this.updateFightersPhysicsOnly(dt);
      this.updateDebris(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateShockwaves(dt);
      if (this.phaseTimer <= 0) this.startRound(this.round + 1);
      return;
    }

    if (this.phase === 'match_end') {
      for (const f of this.fighters) {
        if (f.alive && f.uid === this.winnerUid) {
          f.pose = 'victory';
        }
      }
      this.updateFightersPhysicsOnly(dt);
      this.updateDebris(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateShockwaves(dt);
      return;
    }

    this.matchTime += dt;

    // Structured Death Battle-style Act Pacing (Act I -> Act II Escalation -> Final Act Overdrive!)
    const aliveList = this.fighters.filter((f) => f.alive);
    if (aliveList.length >= 2) {
      const minHpRatio = Math.min(...aliveList.map((f) => f.hp / f.maxHp));
      if (this.actPhase === 1 && (minHpRatio < 0.65 || this.matchTime > 18)) {
        this.actPhase = 2;
        this.speedLineTimer = Math.max(this.speedLineTimer, 0.9);
        this.shakeMag = Math.max(this.shakeMag, 6);
        audio.playLightning(0);
        this.showBanner('ACT II', 'ESCALATION!', '#101835', '#38bdf8', undefined, 1.05);
        this.addLog('⚡ ACT II: The battle escalates!', '#38bdf8', 'info');
      } else if (this.actPhase < 3 && minHpRatio < 0.32) {
        this.actPhase = 3;
        this.speedLineTimer = Math.max(this.speedLineTimer, 1.6);
        this.shakeMag = Math.max(this.shakeMag, 10);
        audio.playShrineGong();
        this.triggerImpactFrame(0.06, false, 0, 0, 22);
        this.showBanner('FINAL ACT!!', 'ALL-OUT CLIMAX', '#2b0710', '#fde047', undefined, 1.25);
        this.addLog('🔥 FINAL ACT: All-out Sakuga overdrive!', '#fde047', 'twist');
      }
      // Subtle Ki recharge boost during Final Act so ultimates pop off dramatically!
      if (this.actPhase === 3) {
        for (const f of aliveList) {
          f.ki = Math.min(f.maxKi, f.ki + dt * 6.5);
        }
      }
    }

    if (this.config.mode === 'royale' && this.config.ringHazard && this.matchTime > 12) {
      this.ringShrink = Math.min(1, (this.matchTime - 12) / 38);
    }

    this.updateBeamClash(dt);
    this.updateFighters(dt);
    this.updateShadowClones(dt);
    this.updateElasticArms(dt);
    this.updateVortexes(dt);
    this.updateRibbons(dt);
    this.updateDelayedCuts(dt);
    this.updateGiantFists(dt);
    this.updateProjectiles(dt);
    this.updateBeams(dt);
    this.updateHazards(dt);
    this.updatePowerOrbs(dt);
    this.updateSlashEffects(dt);
    this.updateShockwaves(dt);
    this.updateDebris(dt);
    this.updateAfterimages(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    const alive = this.fighters.filter((f) => f.alive);
    if (alive.length <= 1) {
      const winner =
        alive[0] ?? this.fighters.reduce((a, b) => (a.damageDealt >= b.damageDealt ? a : b));
      if (!winner.alive) {
        winner.alive = true;
        winner.hp = Math.max(1, winner.hp);
      }
      winner.roundWins++;
      audio.playKo();
      this.triggerImpactFrame(0.11, true);
      this.slowMoTimer = 0.65;
      this.focusUid = winner.uid;
      this.focusTimer = 2.0;

      if (winner.roundWins >= this.config.roundsToWin || this.config.mode === 'royale') {
        this.winnerUid = winner.uid;
        this.matchFinished = true;
        this.phase = 'match_end';
        this.phaseTimer = 99;
        this.showBanner(
          `${winner.def.name} WINS!`,
          winner.def.epithet,
          '#111827',
          winner.def.accentColor,
          winner.def.id,
          3.4
        );
        this.addLog(`🏆 ${winner.def.name} wins the battle!`, '#fde047', 'ko');
        audio.playVictory();
        this.finishMatchAndReport(winner.def.id);
      } else {
        this.phase = 'round_end';
        this.phaseTimer = 2.2;
        this.showBanner(
          `K.O.!`,
          `${winner.def.name} takes Round ${this.round}!`,
          '#1f060c',
          '#fb7185',
          winner.def.id,
          1.9
        );
        this.addLog(`K.O.! ${winner.def.name} wins Round ${this.round}!`, '#fb7185', 'ko');
      }
      this.emitHud(true);
    }
  }

  private finishMatchAndReport(winnerId: FighterId): void {
    if (this.resultSent) return;
    this.resultSent = true;
    const summary: BattleResultSummary = {
      mode: this.config.mode,
      arenaId: this.arenaId,
      winnerId,
      participants: this.fighters.map((f) => ({
        id: f.def.id,
        kills: f.kills,
        damageDealt: Math.round(f.damageDealt),
        transformed: f.transformed,
        won: f.uid === this.winnerUid,
      })),
      duration: Math.round(this.matchTime * 10) / 10,
      decidedByJudge: this.decidedByJudge,
      tournamentMatchId: this.config.tournamentMatchId,
      timestamp: Date.now(),
    };
    this.onMatchComplete(summary);
  }

  private updateFightersPhysicsOnly(dt: number): void {
    for (const f of this.fighters) {
      f.animTimer += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;
      if (f.z > 0) f.vz -= 340 * dt;
      else {
        f.z = 0;
        f.vz = 0;
        f.vx *= Math.pow(0.06, dt);
        f.vy *= Math.pow(0.06, dt);
      }
      f.x = Math.max(-STAGE_HALF_X + 14, Math.min(STAGE_HALF_X - 14, f.x));
      f.y = Math.max(-STAGE_HALF_Y + 8, Math.min(STAGE_HALF_Y - 8, f.y));
      f.ghostHp += (f.hp - f.ghostHp) * Math.min(1, dt * 4);
      f.pose = !f.alive
        ? 'ko'
        : f.z <= 0
        ? this.phase === 'round_end' || (this.phase === 'match_end' && f.uid === this.winnerUid)
          ? 'victory'
          : Math.floor(f.animTimer * 3.5) % 2 === 0
          ? 'idle0'
          : 'idle1'
        : 'jump';
    }
  }

  private updateFighters(dt: number): void {
    const safeHalfX = STAGE_HALF_X * (1 - this.ringShrink * 0.56);
    const safeHalfY = STAGE_HALF_Y * (1 - this.ringShrink * 0.45);

    for (const f of this.fighters) {
      f.animTimer += dt;
      f.ghostHp += (f.hp - f.ghostHp) * Math.min(1, dt * 5);

      if (!f.alive) {
        f.pose = 'ko';
        f.x += f.vx * dt;
        f.z += f.vz * dt;
        if (f.z > 0) f.vz -= 340 * dt;
        else {
          f.z = 0;
          f.vz = 0;
          f.vx *= Math.pow(0.04, dt);
        }
        f.x = Math.max(-STAGE_HALF_X + 12, Math.min(STAGE_HALF_X - 12, f.x));
        continue;
      }

      const kiRate = this.suddenDeath ? 28 : f.transformed ? 10 : 7;
      f.ki = Math.min(f.maxKi, f.ki + kiRate * dt);

      for (const k of Object.keys(f.cooldowns)) {
        if (f.cooldowns[k] > 0) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
      }
      if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
      if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      if (f.blockTimer > 0) f.blockTimer = Math.max(0, f.blockTimer - dt);
      if (f.infinityTimer > 0) f.infinityTimer = Math.max(0, f.infinityTimer - dt);
      if (f.odmTimer > 0) f.odmTimer = Math.max(0, f.odmTimer - dt);
      if (f.spinTimer > 0) {
        f.spinTimer = Math.max(0, f.spinTimer - dt);
        f.spinAngle += dt * 36;
      } else {
        f.spinAngle = 0;
      }
      if (f.comboTimer > 0) {
        f.comboTimer -= dt;
        if (f.comboTimer <= 0) {
          f.combo = 0;
          f.comboChain = 0;
        }
      }
      if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
      if (f.chaseCooldown > 0) f.chaseCooldown = Math.max(0, f.chaseCooldown - dt);
      if (f.stunTimer <= 0 && f.z <= 0) f.wallBounceUsed = false;

      // Transformed aura particles + DBZ hover!
      if (f.transformed) {
        f.transformAuraTimer += dt;
        if (f.transformAuraTimer >= 0.06) {
          f.transformAuraTimer = 0;
          const auraCol = f.def.transform.paletteOverride.aura ?? f.def.palette.aura;
          this.particles.push({
            x: f.x + (Math.random() - 0.5) * 26,
            y: f.y + (Math.random() - 0.5) * 10,
            z: f.z + Math.random() * 18,
            vx: (Math.random() - 0.5) * 18,
            vy: 0,
            vz: 54 + Math.random() * 58,
            size: Math.random() > 0.45 ? 3 : 2,
            color: Math.random() > 0.3 ? auraCol : '#ffffff',
            life: 0.36,
            maxLife: 0.36,
            gravity: -25,
            glow: true,
          });
        }
      }

      // Ring hazard
      if (this.ringShrink > 0.02 && (Math.abs(f.x) > safeHalfX || Math.abs(f.y) > safeHalfY)) {
        f.hp = Math.max(1, f.hp - 36 * dt);
        if (Math.random() < dt * 4) {
          this.spawnText(f.x, f.y, f.z + 42, 'ZONE!', '#fb7185', 0.8);
        }
      }

      // Recover squash & stretch smoothly
      f.squashX += (1 - f.squashX) * Math.min(1, dt * 14);
      f.squashY += (1 - f.squashY) * Math.min(1, dt * 14);

      // Physics
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;
      const isFlyer = (f.def.id === 'goku' || f.def.id === 'vegeta') && f.transformed && f.z > 8;
      if (f.z > 0) {
        f.vz -= (isFlyer ? 110 : f.def.id === 'levi' ? 210 : 340) * dt;
      } else {
        if (f.vz < -195 && f.stunTimer > 0 && !f.wallBounceUsed) {
          // Cinematic anime GROUND BOUNCE after an air spike!
          f.z = 1;
          f.vz = 152;
          f.vx *= 0.6;
          f.wallBounceUsed = true;
          f.squashX = 1.38;
          f.squashY = 0.68;
          this.hitstop = Math.max(this.hitstop, 0.045);
          this.shakeMag = Math.max(this.shakeMag, 8);
          audio.playWallBounce(audioPan(f.x));
          this.spawnShockwave(f.x, f.y, 52, '#f8fafc');
          this.spawnGroundTrench(f.x, f.y, 68, 'haki');
          this.spawnSakugaBolts(f.x, f.y, 12, 'haki', 3, 95, 3.2);
          this.spawnSakugaEmbers(f.x, f.y, 8, 'haki', 10, 125);
          this.triggerImpactFrame(0.055, false, f.x, f.y, 12, 'haki');
          this.spawnCrack(f.x, f.y, 28);
          this.spawnDebris(f.x, f.y, 2, 4);
        } else if (f.vz < -105) {
          f.squashX = 1.28;
          f.squashY = 0.76;
          this.spawnShockwave(f.x, f.y, 24, '#e2e8f0');
          this.spawnBurst(f.x, f.y, 1, 5, '#e2e8f0', '#94a3b8', 48);
          if (f.vz < -175) {
            this.spawnCrack(f.x, f.y, 20);
            this.spawnDebris(f.x, f.y, 2, 3);
          }
        }
        if (f.vz <= 0) {
          f.z = 0;
          f.vz = 0;
        }
      }

      const wallLimit = STAGE_HALF_X - 16;
      if (f.stunTimer > 0 && !f.wallBounceUsed && Math.abs(f.vx) > 95 && Math.abs(f.x) >= wallLimit - 2) {
        // Dramatic corner WALL BOUNCE setting up follow-up juggles!
        const side = f.x >= 0 ? 1 : -1;
        f.x = side * (wallLimit - 2);
        f.vx = -side * Math.max(125, Math.abs(f.vx) * 0.68);
        f.vz = Math.max(f.vz, 130);
        f.stunTimer = Math.max(f.stunTimer, 0.42);
        f.wallBounceUsed = true;
        f.squashX = 0.68;
        f.squashY = 1.32;
        this.hitstop = Math.max(this.hitstop, 0.055);
        this.shakeMag = Math.max(this.shakeMag, 9);
        audio.playWallBounce(audioPan(f.x));
        this.spawnShockwave(f.x, f.y, 58, '#fde047');
        this.spawnGroundTrench(f.x, f.y, 64, 'haki');
        this.spawnSakugaBolts(f.x, f.y, f.z + 20, 'haki', 4, 115, 3.5);
        this.spawnSakugaEmbers(f.x, f.y, f.z + 20, 'haki', 12, 130);
        this.triggerImpactFrame(0.06, true, f.x, f.y, f.z + 20, 'haki');
        this.spawnBurst(f.x, f.y, f.z + 20, 10, '#fef08a', '#ffffff', 120);
        this.spawnDebris(f.x, f.y, Math.max(4, f.z + 12), 4);
      }
      f.x = Math.max(-wallLimit, Math.min(wallLimit, f.x));
      f.y = Math.max(-STAGE_HALF_Y + 9, Math.min(STAGE_HALF_Y - 9, f.y));

      // Grounded sprint dust (and Gear 2 pink steam puffs for Luffy!)
      if (f.z <= 0 && Math.hypot(f.vx, f.vy) > 65 && Math.random() < dt * 10) {
        const isLuffySteam = f.def.id === 'luffy' && Math.hypot(f.vx, f.vy) > 120;
        this.particles.push({
          x: f.x - f.facing * 6,
          y: f.y + 1,
          z: isLuffySteam ? 14 + Math.random() * 12 : 1,
          vx: -f.facing * (14 + Math.random() * 18),
          vy: 0,
          vz: isLuffySteam ? 26 + Math.random() * 18 : 16 + Math.random() * 12,
          size: isLuffySteam ? 4 : 3,
          color: isLuffySteam ? '#fecdd3' : '#cbd5e1',
          life: 0.28,
          maxLife: 0.28,
          gravity: isLuffySteam ? -18 : 40,
        });
      }

      // High-speed Vanish Flurry Clash lock!
      if (this.flurryClash && (f.uid === this.flurryClash.aUid || f.uid === this.flurryClash.bUid)) {
        f.vx = 0;
        f.vy = 0;
        f.pose = 'attack2';
        continue;
      }

      // Beam clash lock!
      if (this.beamClash && (f.uid === this.beamClash.leftUid || f.uid === this.beamClash.rightUid)) {
        f.pose = 'special';
        f.vx = 0;
        f.vy = 0;
        continue;
      }

      // Anticipation charge phase (Goku Kamehameha / Vegeta Final Flash / Gojo Hollow Purple!)
      if (f.chargeMove && f.chargePhase > 0) {
        f.chargePhase -= dt;
        f.pose = 'charge';
        f.vx = 0;
        f.vy = 0;
        // Pull glowing charge particles inward!
        if (Math.random() < dt * 45) {
          const ang = Math.random() * Math.PI * 2;
          this.particles.push({
            x: f.x + f.facing * 12 + Math.cos(ang) * 34,
            y: f.y,
            z: f.z + 20 + Math.sin(ang) * 30,
            vx: -Math.cos(ang) * 95,
            vy: 0,
            vz: -Math.sin(ang) * 85,
            size: 3,
            color: f.chargeMove.color,
            life: 0.22,
            maxLife: 0.22,
            gravity: 0,
            glow: true,
          });
        }
        if (f.chargePhase <= 0) {
          const move = f.chargeMove;
          const target =
            this.fighters.find((o) => o.uid === f.chargeTargetUid && o.alive) ?? this.pickTarget(f);
          f.chargeMove = null;
          f.chargeTargetUid = null;
          if (target) this.releaseChargedMove(f, move, target);
        }
        continue;
      }

      if (f.stunTimer > 0) {
        f.stunTimer = Math.max(0, f.stunTimer - dt);
        f.pose = 'hit';
        // Carry dramatic anime knockback momentum across the stage instead of stopping on a dime!
        f.vx *= Math.pow(0.32, dt);
        f.vy *= Math.pow(0.18, dt);
        continue;
      }

      if (f.activeMove) {
        this.stepActiveMove(f, dt);
        continue;
      }

      if (f.blockTimer > 0) {
        f.pose = 'guard';
        f.vx *= Math.pow(0.04, dt);
        f.vy *= Math.pow(0.04, dt);
        continue;
      }

      const target = this.pickTarget(f);
      if (!target) continue;

      if (this.config.autoTransform && !f.transformed && this.shouldAutoTransform(f, target)) {
        this.activateTransform(f);
        continue;
      }

      if (f.isPlayerControlled) {
        this.stepManualPlayer(f, target, dt);
      } else {
        this.stepAiFighter(f, target, dt);
      }
    }
  }

  private pickTarget(f: FighterEntity): FighterEntity | null {
    let best: FighterEntity | null = null;
    let bestScore = Infinity;
    for (const o of this.fighters) {
      if (!o.alive || o.uid === f.uid) continue;
      const dist = Math.hypot(o.x - f.x, (o.y - f.y) * 1.4);
      const score = dist - (1 - o.hp / o.maxHp) * 32;
      if (score < bestScore) {
        bestScore = score;
        best = o;
      }
    }
    return best;
  }

  private stepManualPlayer(f: FighterEntity, target: FighterEntity, dt: number): void {
    const moveSpeed = f.speed * (f.transformed ? f.def.transform.speedMult : 1);
    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      f.vx = (mx / len) * moveSpeed;
      f.vy = (my / len) * moveSpeed * 0.65;
      if (mx !== 0) f.facing = mx > 0 ? 1 : -1;
      f.pose = f.z > 2 ? 'jump' : (`run${Math.floor(f.animTimer * 10) % 4}` as SpritePose);
    } else {
      f.vx *= Math.pow(0.05, dt);
      f.vy *= Math.pow(0.05, dt);
      f.facing = target.x >= f.x ? 1 : -1;
      f.pose = f.z > 2 ? 'jump' : Math.floor(f.animTimer * 3.5) % 2 === 0 ? 'idle0' : 'idle1';
    }

    if ((this.keys.has('KeyL') || this.keys.has('Space')) && f.z <= 0) {
      f.vz = 185;
      audio.playDash(audioPan(f.x));
    }
    if (this.keys.has('KeyJ')) {
      this.tryStartMove(f, f.def.moves.basic, target);
    } else if (this.keys.has('KeyK')) {
      if (!this.tryStartMove(f, f.def.moves.special, target)) {
        this.tryStartMove(f, f.def.moves.heavy, target);
      }
    } else if (this.keys.has('KeyU')) {
      if (!f.transformed && f.ki >= 45) this.activateTransform(f);
      else this.tryStartMove(f, f.def.moves.ultimate, target);
    }
  }

  private stepAiFighter(f: FighterEntity, target: FighterEntity, dt: number): void {
    const dx = target.x - f.x;
    const dy = target.y - f.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    f.facing = dx >= 0 ? 1 : -1;

    const baseSpeed =
      f.speed * (f.transformed ? f.def.transform.speedMult : 1) * (this.suddenDeath ? 1.25 : 1);

      // DBZ / Anime Fighter Instant Vanish AIR-CHASE when opponent is launched high!
    if (
      target.z > 28 &&
      target.stunTimer > 0.08 &&
      f.chaseCooldown <= 0 &&
      absDx > 44 &&
      absDx < 225 &&
      Math.random() < dt * 8.5
    ) {
      const oldX = f.x;
      const oldY = f.y;
      const oldZ = f.z + 22;
      const style = getFighterSakugaStyle(f.def.id, f.transformed);
      this.spawnAfterimage(f, f.def.accentColor);
      audio.playTeleport(audioPan(f.x));
      f.x = Math.max(-STAGE_HALF_X + 20, Math.min(STAGE_HALF_X - 20, target.x + (target.x > 0 ? -32 : 32)));
      f.y = target.y;
      f.z = target.z + 10;
      f.vz = -45;
      f.facing = target.x >= f.x ? 1 : -1;
      target.facing = (f.facing * -1) as 1 | -1;
      f.chaseCooldown = 2.4;
      f.pose = 'attack2';
      // Logical warp streak linking origin -> air chase point!
      this.spawnWarpLink(oldX, oldY, oldZ, f.x, f.y, f.z + 22, style);
      this.spawnSakugaBolts(target.x, target.y, target.z + 20, style, 3, 95, 3.2);
      this.spawnSakugaEmbers(target.x, target.y, target.z + 20, style, 12, 130);
      this.spawnSlash(target.x, target.y, target.z + 16, f.facing, 34, f.def.accentColor, '#ffffff', style);
      this.triggerImpactFrame(0.06, false, target.x, target.y, target.z + 20, style);
      this.applyDamage(f, target, Math.round(f.def.moves.heavy.damage * 0.9 * this.getDamageScale(f)), 110, 0, f.def.accentColor, true);
      target.vz = -275;
      return;
    }

    // Crisp Parry / Guard reaction against close-range enemy attacks!
    if (
      absDx < 96 &&
      absDy < 32 &&
      Math.random() < dt * 1.15 &&
      target.activeMove &&
      target.activeMove.kind !== 'beam'
    ) {
      f.blockTimer = 0.24 + Math.random() * 0.14;
      f.aiDecisionTimer = 0.08;
      return;
    }

    // Auto-combo cancel chain: basic -> step-in basic -> launcher heavy / special!
    if (f.comboWindow > 0 && absDx < 108 && absDy < 34) {
      const heavy = f.def.moves.heavy;
      const spec = f.def.moves.special;
      const basic = f.def.moves.basic;
      if (f.comboChain === 1 && this.canUseMove(f, basic)) {
        f.vx = f.facing * baseSpeed * 0.85;
        f.comboChain = 2;
        f.comboWindow = 0;
        this.tryStartMove(f, basic, target);
        return;
      }
      if (f.comboChain >= 2) {
        f.comboWindow = 0;
        f.comboChain = 0;
        if (this.canUseMove(f, spec) && Math.random() < 0.65) {
          this.tryStartMove(f, spec, target);
          return;
        }
        if (this.canUseMove(f, heavy)) {
          f.vx = f.facing * baseSpeed * 0.9;
          this.tryStartMove(f, heavy, target);
          return;
        }
      }
    }

    const nearOrb = this.powerOrbs.find((o) => Math.hypot(o.x - f.x, o.y - f.y) < 170);

    const ult = f.def.moves.ultimate;
    if (
      this.canUseMove(f, ult) &&
      absDx <= ult.range * 1.1 &&
      absDy <= ult.depthRange * 1.2 &&
      Math.random() < dt * (f.transformed ? 3.5 : 1.9)
    ) {
      this.tryStartMove(f, ult, target);
      return;
    }

    const spec = f.def.moves.special;
    if (
      this.canUseMove(f, spec) &&
      absDx <= spec.range * 1.1 &&
      absDy <= spec.depthRange * 1.3 &&
      Math.random() < dt * 2.8
    ) {
      this.tryStartMove(f, spec, target);
      return;
    }

    const heavy = f.def.moves.heavy;
    if (
      this.canUseMove(f, heavy) &&
      absDx <= heavy.range * 1.1 &&
      absDy <= heavy.depthRange * 1.3 &&
      Math.random() < dt * 2.6
    ) {
      this.tryStartMove(f, heavy, target);
      return;
    }

    const basic = f.def.moves.basic;
    const stretchReach = f.def.id === 'luffy' ? 128 : basic.range + 16;
    if (this.canUseMove(f, basic) && absDx <= stretchReach && absDy <= basic.depthRange + 6) {
      f.comboChain = 1;
      this.tryStartMove(f, basic, target);
      return;
    }

    f.aiDecisionTimer -= dt;
    if (f.aiDecisionTimer <= 0) {
      f.aiDecisionTimer = 0.28 + Math.random() * 0.38;
      f.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
      if (nearOrb) f.aiGoal = 'orb';
      else if (f.def.fightingStyle === 'beam_zoner' && absDx < 90 && Math.random() < 0.45) f.aiGoal = 'retreat';
      else if (Math.random() < 0.18 && f.z <= 0) f.aiGoal = 'strafe';
      else f.aiGoal = 'approach';

      // Canon movement flair!
      if (f.def.id === 'levi' && Math.random() < 0.42) {
        f.vz = 150 + Math.random() * 55;
        f.odmTimer = 0.55;
        f.odmAnchorX = target.x;
        f.odmAnchorZ = 165;
        audio.playOdmZip(audioPan(f.x));
      } else if (f.def.id === 'luffy' && absDx > 118 && f.aiGoal === 'approach' && Math.random() < 0.34) {
        // Gear 2 SORU vanish blink + steam puff trail!
        const oldX = f.x;
        audio.playTeleport(audioPan(oldX));
        this.spawnAfterimage(f, '#fda4af');
        this.spawnBurst(oldX, f.y, f.z + 18, 10, '#fecdd3', '#ffffff', 72);
        f.x = Math.max(-STAGE_HALF_X + 22, Math.min(STAGE_HALF_X - 22, target.x - f.facing * 52));
        f.y = target.y;
        f.squashX = 1.24;
        f.squashY = 0.8;
        f.pose = 'air_dash';
        this.spawnBurst(f.x, f.y, f.z + 18, 10, '#fecdd3', '#ef4444', 78);
        this.spawnText(oldX, f.y, 44, 'SORU!', '#fecdd3', 0.82);
      } else if (f.z <= 0 && Math.random() < (f.def.id === 'luffy' ? 0.26 : 0.16)) {
        f.vz = 155 + Math.random() * 45;
      }
    }

    let gx = target.x;
    let gy = target.y;
    if (f.aiGoal === 'orb' && nearOrb) {
      gx = nearOrb.x;
      gy = nearOrb.y;
    } else if (f.aiGoal === 'retreat') {
      gx = f.x - f.facing * 120;
      gy = f.y + f.aiStrafeDir * 30;
    } else if (f.aiGoal === 'strafe') {
      gx = target.x - f.facing * 64;
      gy = f.y + f.aiStrafeDir * 36;
    } else {
      gx = target.x - f.facing * (f.def.id === 'luffy' ? 92 : basic.range * 0.72);
      gy = target.y;
    }

    const mdx = gx - f.x;
    const mdy = gy - f.y;
    const mlen = Math.hypot(mdx, mdy);
    if (mlen > 5) {
      f.vx = (mdx / mlen) * baseSpeed;
      f.vy = (mdy / mlen) * baseSpeed * 0.68;
      f.pose = f.z > 2 ? 'jump' : (`run${Math.floor(f.animTimer * 11) % 4}` as SpritePose);
    } else {
      f.vx *= Math.pow(0.05, dt);
      f.vy *= Math.pow(0.05, dt);
      f.pose = f.z > 2 ? 'jump' : Math.floor(f.animTimer * 3.5) % 2 === 0 ? 'idle0' : 'idle1';
    }
  }

  private canUseMove(f: FighterEntity, m: MoveDef): boolean {
    if ((f.cooldowns[m.id] ?? 0) > 0) return false;
    if (f.ki < m.kiCost) return false;
    return true;
  }

  private tryStartMove(f: FighterEntity, move: MoveDef, target: FighterEntity): boolean {
    if (!this.canUseMove(f, move)) return false;
    f.ki = Math.max(0, f.ki - move.kiCost + move.kiGain);
    f.cooldowns[move.id] = move.cooldown * (f.transformed ? 0.78 : 1);
    f.facing = target.x >= f.x ? 1 : -1;

    if (move.callout) {
      this.spawnText(f.x, f.y, f.z + 52, move.callout, move.color, move.kiCost >= 50 ? 1.15 : 0.9);
    }

    // Authentic Anime Anticipation Charge Phase on Beam Ultimates & Hollow Purple!
    if (
      move.id === 'kamehameha' ||
      move.id === 'final_flash' ||
      move.id === 'galick_gun' ||
      move.id === 'hollow_purple' ||
      move.id === 'mugetsu' ||
      move.id === 'serious_punch'
    ) {
      f.chargeMove = move;
      f.chargeTargetUid = target.uid;
      f.chargePhase = move.kiCost >= 50 ? 0.42 : 0.25;
      audio.playBeamCharge(audioPan(f.x));
      if (move.id === 'serious_punch') {
        this.spawnShockwave(f.x, f.y, 64, '#f8fafc');
        this.spawnText(f.x, f.y, f.z + 52, 'SERIOUS...', '#ffffff', 0.9);
      } else if (move.id === 'final_flash') {
        this.spawnShockwave(f.x, f.y, 70, '#fde047');
        this.spawnText(f.x, f.y, f.z + 52, 'FINAL...!', '#fde047', 0.9);
      }
      if (move.kiCost >= 50) {
        this.focusUid = f.uid;
        this.focusTimer = 0.9;
        this.speedLineTimer = 0.95;
        this.cutIn = {
          id: f.def.id,
          transformed: f.transformed,
          label: move.name,
          color: move.color,
          timer: 0.62,
          maxTimer: 0.62,
        };
        this.showBanner(move.name, `${f.def.name} · ULTIMATE`, '#0c0a1a', move.color, f.def.id, 1.0);
        this.addLog(`${f.def.name} is charging ${move.name}!`, move.color, 'special');
      }
      return true;
    }

    this.executeMoveImmediate(f, move, target);
    return true;
  }

  private releaseChargedMove(f: FighterEntity, move: MoveDef, target: FighterEntity): void {
    f.activeMove = move;
    f.actionTimer = move.duration;
    f.activeMoveHitTargets.clear();
    f.activeMoveTick = 0;
    f.pose = 'special';
    f.facing = target.x >= f.x ? 1 : -1;

    if (move.id === 'hollow_purple') {
      // Gojo's giant void-destroying Hollow Purple sphere!
      audio.playVoidWarp(audioPan(f.x));
      this.triggerImpactFrame(0.08, true);
      this.projectiles.push({
        id: this.nextId++,
        ownerUid: f.uid,
        x: f.x + f.facing * 26,
        y: f.y,
        z: f.z + 22,
        vx: f.facing * 210,
        vy: (target.y - f.y) * 0.4,
        vz: 0,
        radius: 34,
        damage: move.damage * this.getDamageScale(f),
        knockback: move.knockback,
        launchZ: move.launchZ,
        color: '#a855f7',
        secondaryColor: '#f5d0fe',
        life: 2.2,
        maxLife: 2.2,
        kind: 'purple',
        hitSet: new Set<string>(),
      });
      this.shakeMag = Math.max(this.shakeMag, 9);
      this.spawnSakugaBolts(f.x + f.facing * 24, f.y, f.z + 24, 'void', 5, 140, 4.0);
      this.spawnGroundTrench(f.x + f.facing * 24, f.y, 92, 'void');
      this.spawnShockwave(f.x + f.facing * 20, f.y, 70, '#c084fc');
      return;
    }

    if (move.id === 'dragon_damnation') {
      // Zoro King of Hell: twin roaring Asura dragon ribbons flanking a massive emerald/violet slash wave!
      audio.playSlash(audioPan(f.x), true);
      audio.playExplosion(audioPan(f.x));
      this.triggerImpactFrame(0.095, true, f.x + f.facing * 45, f.y, f.z + 24, 'asura');
      for (let k = -1; k <= 1; k += 2) {
        this.ribbons.push({
          x: f.x + f.facing * 24,
          y: f.y + k * 14,
          z: f.z + 24 + k * 12,
          facing: f.facing,
          color: k === -1 ? '#10b981' : '#a78bfa',
          core: '#ecfdf5',
          life: 0.78,
          maxLife: 0.78,
          phase: k * 2.5,
          style: 'asura',
          scale: 1.45,
        });
      }
      this.spawnSakugaBolts(f.x + f.facing * 35, f.y, f.z + 24, 'asura', 5, 145, 4.0);
      this.spawnGroundTrench(f.x + f.facing * 35, f.y, 88, 'asura');
    }

    if (move.id === 'serious_punch') {
      // Saitama's sky-splitting Serious Punch + colossal air-pressure shock cone!
      audio.playSeriousPunch(audioPan(f.x));
      this.triggerImpactFrame(0.11, true, f.x + f.facing * 28, f.y, f.z + 24, 'serious');
      this.airCones.push({
        x: f.x + f.facing * 24,
        y: f.y,
        z: f.z + 24,
        dir: f.facing,
        life: 0.65,
        maxLife: 0.65,
      });
      this.spawnSakugaBolts(f.x + f.facing * 28, f.y, f.z + 24, 'serious', 5, 165, 4.4);
      this.spawnGroundTrench(f.x + f.facing * 32, f.y, 128, 'serious');
      this.skySplitTimer = 1.8;
      this.shakeMag = 14;
      this.hitstop = 0.11;
      this.spawnShockwave(f.x + f.facing * 28, f.y, 130, '#fef9c3');
      this.spawnDebris(f.x + f.facing * 48, f.y, 6, 8);
    } else if (move.id === 'mugetsu') {
      // Ichigo Final Getsuga Tenshou: world plunges obsidian pitch-black with one heavens-splitting slash!
      audio.playSlash(audioPan(f.x), true);
      audio.playSeriousPunch(audioPan(f.x));
      this.mugetsuDarkTimer = 1.25;
      this.triggerImpactFrame(0.12, false, f.x + f.facing * 40, f.y, f.z + 24, 'getsuga');
      this.spawnSakugaBolts(f.x + f.facing * 40, f.y, f.z + 24, 'getsuga', 6, 175, 4.5);
      this.spawnGroundTrench(f.x + f.facing * 40, f.y, 130, 'getsuga');
      this.shakeMag = 14;
      this.hitstop = 0.1;
    } else {
      audio.playBeam(audioPan(f.x));
      this.triggerImpactFrame(0.055, false, f.x + f.facing * 24, f.y, f.z + 22, getFighterSakugaStyle(f.def.id, f.transformed));
      this.spawnGroundTrench(f.x + f.facing * 20, f.y, move.kiCost >= 50 ? 96 : 62, getFighterSakugaStyle(f.def.id, f.transformed));
      this.shakeMag = Math.max(this.shakeMag, move.kiCost >= 50 ? 8 : 5);
    }

    this.beams.push({
      id: this.nextId++,
      ownerUid: f.uid,
      x: f.x + f.facing * 20,
      y: f.y,
      z: f.z + 20,
      dir: f.facing,
      length: 30,
      maxLength: move.range * 1.18,
      width: move.beamWidth ?? 26,
      color: move.color,
      secondaryColor: move.secondaryColor,
      damage: move.damage * this.getDamageScale(f),
      knockback: move.knockback,
      launchZ: move.launchZ,
      life: move.duration,
      maxLife: move.duration,
      tickTimer: 0,
      clashing: false,
      clashPower: f.attack * (f.transformed ? 1.4 : 1) + (move.kiCost >= 50 ? 60 : 25),
    });
  }

  private executeMoveImmediate(f: FighterEntity, move: MoveDef, target: FighterEntity): void {
    f.activeMove = move;
    f.actionTimer = move.duration;
    f.activeMoveHitTargets.clear();
    f.activeMoveTick = 0;

    if (move.kiCost >= 50) {
      this.focusUid = f.uid;
      this.focusTimer = 0.85;
      this.speedLineTimer = 0.85;
      this.showBanner(move.name, `${f.def.name} · ULTIMATE`, '#0c0a1a', move.color, f.def.id, 0.95);
      this.addLog(`${f.def.name} unleashed ${move.name}!`, move.color, 'special');
    }

    const pan = audioPan(f.x);

    // === CANON CHARACTER SIGNATURE MOVES ===

    // LUFFY: Elastic stretching rubber arm (Pistol / Red Hawk) & Bajrang Giant Fist!
    if (f.def.id === 'luffy') {
      if (move.id === 'pistol' || move.id === 'red_hawk') {
        f.pose = 'attack2';
        f.facing = target.x >= f.x ? 1 : -1;
        audio.playRubberSnap(pan);
        if (move.id === 'red_hawk') audio.playFireBurst(pan);
        const reach = move.id === 'red_hawk' ? 165 : 125;
        const hitX = f.x + Math.max(-reach, Math.min(reach, target.x - f.x));
        this.elasticArms.push({
          ownerUid: f.uid,
          x0: f.x,
          y0: f.y,
          z0: f.z + 20,
          tx: hitX,
          ty: target.y,
          tz: target.z + 18,
          life: 0.28,
          maxLife: 0.28,
          haki: f.transformed || move.id === 'red_hawk',
          flaming: move.id === 'red_hawk',
        });
        if (move.id === 'red_hawk') {
          this.spawnSakugaBolts(hitX, target.y, target.z + 20, 'haki', 4, 125, 3.8);
          this.spawnGroundTrench(hitX, target.y, 74, 'sun');
          this.spawnSakugaEmbers(hitX, target.y, target.z + 20, 'sun', 16, 150);
          this.ribbons.push({
            x: hitX,
            y: target.y,
            z: target.z + 20,
            facing: f.facing,
            color: '#f97316',
            core: '#fef08a',
            life: 0.42,
            maxLife: 0.42,
            phase: Math.random() * 6,
            style: 'sun',
            scale: 1.05,
          });
        }
        if (Math.hypot(target.x - hitX, target.y - f.y) < 46) {
          this.applyDamage(
            f,
            target,
            move.damage * this.getDamageScale(f),
            move.knockback,
            move.launchZ,
            move.color,
            move.id === 'red_hawk'
          );
          if (move.id === 'red_hawk') {
            this.spawnShockwave(target.x, target.y, 58, '#f97316');
          }
        }
        return;
      }
      if (move.id === 'gatling') {
        // Dense anime Jet Gatling cone: 18 blurred stretching fist streaks + steam shock ring!
        f.pose = 'attack2';
        f.squashX = 1.24;
        f.squashY = 0.82;
        audio.playRubberSnap(pan);
        audio.playHit(false, pan, 6);
        this.spawnGroundTrench(f.x + f.facing * 24, f.y, 48, 'haki');
        this.spawnSakugaEmbers(f.x + f.facing * 20, f.y, f.z + 22, 'haki', 10, 115);
        for (let i = 0; i < 18; i++) {
          const fan = ((i / 17) - 0.5) * 42;
          this.projectiles.push({
            id: this.nextId++,
            ownerUid: f.uid,
            x: f.x + f.facing * (12 + (i % 3) * 8),
            y: f.y + fan * 0.55,
            z: f.z + 8 + ((i * 7) % 28),
            vx: f.facing * (355 + (i % 4) * 48),
            vy: fan * 1.1,
            vz: 0,
            radius: i % 3 === 0 ? 11 : 8,
            damage: 6.5 * this.getDamageScale(f),
            knockback: 22,
            launchZ: 16,
            color: f.transformed ? '#f8fafc' : i % 2 === 0 ? '#dc2626' : '#f0bc90',
            secondaryColor: '#fde047',
            life: 0.28 + (i % 3) * 0.04,
            maxLife: 0.36,
            kind: 'fist',
            hitSet: new Set<string>(),
          });
        }
        return;
      }
      if (move.id === 'bajrang') {
        // Colossal descending Gear 5 Bajrang Gun fist from the sky!
        audio.playExplosion(pan);
        this.triggerImpactFrame(0.085, true);
        this.giantFists.push({
          x: target.x,
          y: target.y,
          z: 220,
          startZ: 220,
          ownerUid: f.uid,
          damage: move.damage * this.getDamageScale(f),
          hitDone: false,
          life: 0.85,
          maxLife: 0.85,
        });
        return;
      }
    }

    // NARUTO: Hand-Sign Golden Seal Flash + 4 Coordinated Pincer Shadow Clones!
    if (f.def.id === 'naruto' && move.id === 'clone_punch') {
      f.pose = 'charge';
      audio.playClonePoof(pan);
      this.spawnShockwave(f.x, f.y, 44, '#fde047');
      this.spawnBurst(f.x, f.y, f.z + 22, 12, '#fef08a', '#fb923c', 70);
      this.spawnText(f.x, f.y, 50, f.transformed ? 'MULTI-CLONE!' : 'KAGE BUNSHIN!', '#fde047', 0.78);
      const offsets: Array<{ dx: number; dy: number; z: number; pose: SpritePose }> = [
        { dx: -52, dy: -12, z: 0, pose: 'attack2' },
        { dx: 52, dy: 12, z: 0, pose: 'attack2' },
        { dx: -26, dy: 6, z: 54, pose: 'air_dash' },
        { dx: 34, dy: -18, z: 24, pose: 'air_dash' },
      ];
      for (const off of offsets) {
        const cx = Math.max(-STAGE_HALF_X + 20, Math.min(STAGE_HALF_X - 20, target.x + off.dx));
        const cy = Math.max(-STAGE_HALF_Y + 10, Math.min(STAGE_HALF_Y - 10, target.y + off.dy));
        this.spawnBurst(cx, cy, off.z + 18, 8, '#f8fafc', '#cbd5e1', 55);
        this.shadowClones.push({
          x: cx,
          y: cy,
          z: off.z,
          vx: (target.x - cx) * 4.1,
          vy: (target.y - cy) * 3.1,
          facing: cx <= target.x ? 1 : -1,
          pose: off.pose,
          life: 0.65,
          maxLife: 0.65,
          transformed: f.transformed,
          targetUid: target.uid,
          hasHit: false,
          ownerUid: f.uid,
        });
      }
      return;
    }

    // GOJO: Lapse Blue gravity vortex!
    if (f.def.id === 'gojo' && move.id === 'blue_pull') {
      f.pose = 'special';
      audio.playVoidWarp(pan);
      this.vortexes.push({
        ownerUid: f.uid,
        x: target.x,
        y: target.y,
        z: 24,
        radius: 95,
        color: '#38bdf8',
        life: 0.95,
        maxLife: 0.95,
        tick: 0,
      });
      return;
    }

    // SUKUNA: Dismantle delayed cross-slashes & Malevolent Shrine Fuga!
    if (f.def.id === 'sukuna' && (move.id === 'dismantle' || move.id === 'cleave')) {
      f.pose = 'special';
      audio.playSlash(pan, true);
      const count = move.id === 'cleave' ? 5 : 3;
      for (let i = 0; i < count; i++) {
        this.delayedCuts.push({
          x: target.x + (Math.random() - 0.5) * 34,
          y: target.y,
          z: target.z + 10 + Math.random() * 28,
          angle: (Math.random() - 0.5) * 1.6,
          length: move.id === 'cleave' ? 56 : 44,
          color: i % 2 === 0 ? '#ffffff' : '#fb7185',
          ownerUid: f.uid,
          targetUid: target.uid,
          damage: (move.damage / count) * 1.35 * this.getDamageScale(f),
          delay: 0.08 + i * 0.075,
          detonated: false,
          life: 0.45 + i * 0.075,
        });
      }
      return;
    }

    // SASUKE: Amenotejikara instant swap + Chidori lightning spear!
    if (f.def.id === 'sasuke' && move.id === 'chidori') {
      audio.playChidori(pan);
      this.spawnAfterimage(f, '#818cf8');
      if (Math.random() < 0.45) {
        // Amenotejikara instant swap with logical link tether + synced facing!
        const ox = f.x;
        const oy = f.y;
        const tx = target.x;
        const ty = target.y;
        target.x = ox;
        target.y = oy;
        f.x = Math.max(-STAGE_HALF_X + 20, Math.min(STAGE_HALF_X - 20, tx - f.facing * 28));
        f.y = ty;
        f.facing = target.x >= f.x ? 1 : -1;
        target.facing = (f.facing * -1) as 1 | -1;
        this.spawnWarpLink(ox, oy, f.z + 22, f.x, f.y, f.z + 22, 'chidori');
        this.spawnWarpLink(tx, ty, target.z + 22, target.x, target.y, target.z + 22, 'void');
        this.spawnSakugaBolts(f.x, f.y, f.z + 22, 'chidori', 3, 95, 3.2);
        this.spawnText(f.x, f.y, f.z + 48, 'SWAP!', '#c084fc', 0.9);
        this.spawnShockwave(target.x, target.y, 44, '#a855f7');
      } else {
        f.vx = f.facing * 320;
        this.spawnSakugaBolts(f.x, f.y, f.z + 22, 'chidori', 2, 75, 2.8);
      }
      this.spawnBurst(f.x, f.y, f.z + 18, 12, '#38bdf8', '#ffffff', 85);
      return;
    }

    // NARUTO: Wind Style Rasenshuriken thrown 4-blade projectile -> expands into giant wind vortex dome!
    if (f.def.id === 'naruto' && move.id === 'rasenshuriken') {
      f.facing = target.x >= f.x ? 1 : -1;
      f.pose = 'special';
      audio.playOdmZip(pan);
      audio.playSlash(pan, false);
      this.spawnGroundTrench(f.x + f.facing * 20, f.y, 64, 'ki_blue');
      this.spawnSakugaEmbers(f.x + f.facing * 22, f.y, f.z + 24, 'water', 14, 130);
      this.projectiles.push({
        id: this.nextId++,
        ownerUid: f.uid,
        x: f.x + f.facing * 22,
        y: f.y,
        z: f.z + 24,
        vx: f.facing * 275,
        vy: (target.y - f.y) * 0.65,
        vz: 0,
        radius: 20,
        damage: move.damage * this.getDamageScale(f),
        knockback: move.knockback,
        launchZ: move.launchZ,
        color: '#38bdf8',
        secondaryColor: '#f0f9ff',
        life: 1.5,
        maxLife: 1.5,
        kind: 'rasenshuriken_proj',
        hitSet: new Set<string>(),
      });
      return;
    }

    // SASUKE: Indra's Arrow / Kirin diagonal Susanoo sky-piercing lightning arrow!
    if (f.def.id === 'sasuke' && move.id === 'indras_arrow') {
      f.facing = target.x >= f.x ? 1 : -1;
      f.pose = 'special';
      audio.playLightning(audioPan(target.x));
      audio.playExplosion(audioPan(target.x));
      this.triggerImpactFrame(0.095, true, target.x, target.y, 26, 'chidori');
      this.skyArrows.push({
        x0: target.x - f.facing * 125,
        y0: target.y,
        z0: 255,
        x1: target.x,
        y1: target.y,
        z1: 4,
        color: '#a855f7',
        core: '#ffffff',
        life: 0.72,
        maxLife: 0.72,
      });
      this.spawnSakugaBolts(target.x, target.y, 24, 'chidori', 6, 165, 4.2);
      this.spawnGroundTrench(target.x, target.y, 118, 'chidori');
      this.spawnSakugaEmbers(target.x, target.y, 22, 'chidori', 26, 175);
      this.arenaRenderer.addDecal({ x: target.x, y: target.y, kind: 'crater', radius: 52, color: '#a855f7', alpha: 0.7 });
      this.shakeMag = 14;
      this.hitstop = 0.09;
      for (const o of this.fighters) {
        if (!o.alive || o.uid === f.uid) continue;
        if (Math.hypot(o.x - target.x, (o.y - target.y) * 1.4) <= 125) {
          this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, '#a855f7', true);
        }
      }
      return;
    }

    // LEVI: Ackerman Blitz — 3-angle high-speed ODM grapple crisscross slice around target!
    if (f.def.id === 'levi' && move.id === 'ackerman_blitz') {
      const startX = f.x;
      const startY = f.y;
      const startZ = f.z + 24;
      f.odmTimer = 0.85;
      f.odmAnchorX = target.x;
      f.odmAnchorZ = 185;
      f.spinTimer = 0.52;
      f.vz = 145;
      audio.playOdmZip(pan);
      audio.playSlash(audioPan(target.x), false);
      const pts: Array<[number, number, number]> = [
        [target.x - 58, target.y - 8, 86],
        [target.x + 56, target.y + 8, 34],
        [target.x - 36, target.y, 14],
      ];
      let px = startX, py = startY, pz = startZ;
      for (let k = 0; k < pts.length; k++) {
        const [nx, ny, nz] = pts[k];
        this.spawnWarpLink(px, py, pz, nx, ny, nz, 'wind');
        this.delayedCuts.push({
          x: target.x + (k - 1) * 12,
          y: target.y,
          z: target.z + 18 + (k - 1) * 8,
          angle: k === 0 ? 0.65 : k === 1 ? -0.65 : 0.08,
          length: 76,
          color: k === 1 ? '#38bdf8' : '#ffffff',
          ownerUid: f.uid,
          targetUid: target.uid,
          damage: (move.damage / 3.2) * this.getDamageScale(f),
          delay: 0.06 + k * 0.07,
          detonated: false,
          life: 0.45 + k * 0.07,
        });
        px = nx; py = ny; pz = nz;
      }
      f.x = Math.max(-STAGE_HALF_X + 20, Math.min(STAGE_HALF_X - 20, target.x + (target.x > 0 ? -44 : 44)));
      f.y = target.y;
      f.facing = target.x >= f.x ? 1 : -1;
      this.triggerImpactFrame(0.07, true, target.x, target.y, 24, 'wind');
      this.spawnSakugaEmbers(target.x, target.y, 24, 'wind', 18, 155);
      return;
    }

    // LEVI: ODM Grapple zip + Beyblade spinning slash!
    if (f.def.id === 'levi' && move.id === 'spin_slash') {
      f.spinTimer = 0.45;
      f.odmTimer = 0.65;
      f.odmAnchorX = target.x;
      f.odmAnchorZ = 175;
      f.vz = 130;
      f.vx = f.facing * 300;
      audio.playOdmZip(pan);
      audio.playSlash(pan, false);
    }

    // ZORO: Oni Giri dash-through warp streak + back-to-back sheath + Asura dragon ribbon!
    if (f.def.id === 'zoro' && move.id === 'oni_giri') {
      const ox = f.x;
      const oy = f.y;
      const oldFacing = f.facing;
      f.pose = 'air_dash';
      audio.playSlash(pan, false);
      this.spawnAfterimage(f, '#10b981');
      this.spawnText(f.x, f.y, f.z + 48, 'ONI GIRI!', '#34d399', 0.85);
      this.arenaRenderer.addDecal({ x: target.x, y: target.y, kind: 'slash', radius: 36, color: '#34d399', alpha: 0.6 });
      f.x = Math.max(-STAGE_HALF_X + 20, Math.min(STAGE_HALF_X - 20, target.x + oldFacing * 48));
      f.facing = (oldFacing * -1) as 1 | -1; // Samurai back-to-back sheath stance!
      this.spawnWarpLink(ox, oy, f.z + 24, f.x, f.y, f.z + 24, 'asura');
      this.spawnSakugaBolts(target.x, target.y, target.z + 22, 'asura', 3, 110, 3.2);
      this.spawnSakugaEmbers(target.x, target.y, target.z + 22, 'asura', 14, 145);
      this.spawnGroundTrench(target.x, target.y, 68, 'asura');
      this.ribbons.push({
        x: target.x,
        y: target.y,
        z: target.z + 22,
        facing: oldFacing,
        color: '#10b981',
        core: '#ecfdf5',
        life: 0.5,
        maxLife: 0.5,
        phase: Math.random() * 6,
        style: 'asura',
        scale: 1.12,
      });
      this.triggerImpactFrame(0.065, true, target.x, target.y, target.z + 22, 'asura');
      for (let i = -1; i <= 1; i++) {
        this.delayedCuts.push({
          x: target.x,
          y: target.y,
          z: target.z + 18 + i * 7,
          angle: i * 0.55,
          length: 62,
          color: i === 0 ? '#ffffff' : '#34d399',
          ownerUid: f.uid,
          targetUid: target.uid,
          damage: (move.damage / 2.2) * this.getDamageScale(f),
          delay: 0.16,
          detonated: false,
          life: 0.44,
        });
      }
      return;
    }

    // TANJIRO: Exact anime Water Wheel, Clear Blue Sky & Sun Halo Dragon!
    if (f.def.id === 'tanjiro') {
      if (move.id === 'water_wheel') {
        // 2nd Form: Water Wheel — vertical somersault wrapped in a spinning ukiyo-e wave wheel!
        f.facing = target.x >= f.x ? 1 : -1;
        f.pose = 'air_dash';
        f.spinTimer = 0.54;
        f.vz = 165;
        f.vx = f.facing * 270;
        f.vy = (target.y - f.y) * 2.2;
        audio.playWaterWave(pan);
        audio.playSlash(pan, false);
        this.wheelAuras.push({
          ownerUid: f.uid,
          ink: '#061529',
          colorOuter: '#0369a1',
          colorMid: '#38bdf8',
          colorCore: '#f0f9ff',
          radius: 30,
          spinSpeed: 22,
          life: 0.58,
          maxLife: 0.58,
        });
        this.spawnGroundTrench(f.x, f.y, 58, 'water');
        this.spawnSakugaEmbers(f.x + f.facing * 18, f.y, f.z + 24, 'water', 16, 130);
        return;
      }
      if (move.id === 'clear_sky') {
        // Hinokami Kagura: Clear Blue Sky — 360° blazing solar halo ring cleave!
        f.facing = target.x >= f.x ? 1 : -1;
        f.pose = 'attack2';
        f.spinTimer = 0.44;
        f.vz = 145;
        audio.playFireBurst(pan);
        this.wheelAuras.push({
          ownerUid: f.uid,
          ink: '#290a04',
          colorOuter: '#b91c1c',
          colorMid: '#f97316',
          colorCore: '#fef9c3',
          radius: 38,
          spinSpeed: 26,
          life: 0.52,
          maxLife: 0.52,
        });
        this.spawnSakugaBolts(f.x, f.y, f.z + 26, 'sun', 3, 105, 3.2);
        this.spawnSakugaEmbers(f.x, f.y, f.z + 26, 'sun', 18, 145);
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: f.uid,
          x: f.x + f.facing * 20,
          y: f.y,
          z: f.z + 22,
          vx: f.facing * 265,
          vy: (target.y - f.y) * 0.65,
          vz: 0,
          radius: 24,
          damage: move.damage * this.getDamageScale(f),
          knockback: move.knockback,
          launchZ: move.launchZ,
          color: '#f97316',
          secondaryColor: '#fef9c3',
          life: 1.4,
          maxLife: 1.4,
          kind: 'solar_ring',
          hitSet: new Set<string>(),
        });
        return;
      }
      if (move.id === 'sun_dragon') {
        // Sun Halo Dragon Head Dance — 3 colossal sweeping solar flame dragons across the arena!
        f.facing = target.x >= f.x ? 1 : -1;
        f.pose = 'special';
        audio.playFireBurst(pan);
        audio.playExplosion(audioPan(target.x));
        this.triggerImpactFrame(0.095, true, target.x, target.y, 28, 'sun');
        for (let k = -1; k <= 1; k++) {
          this.ribbons.push({
            x: f.x + f.facing * (28 + Math.abs(k) * 18),
            y: f.y + k * 14,
            z: f.z + 24 + k * 16,
            facing: f.facing,
            color: '#f97316',
            core: '#fef9c3',
            life: 0.85,
            maxLife: 0.85,
            phase: k * 2.1,
            style: 'sun',
            scale: 1.5,
          });
        }
        this.firePillars.push({
          x: target.x,
          y: target.y,
          radius: 36,
          height: 220,
          outerColor: '#b91c1c',
          midColor: '#f97316',
          coreColor: '#fef9c3',
          life: 0.62,
          maxLife: 0.62,
        });
        this.spawnSakugaBolts(target.x, target.y, 28, 'sun', 5, 145, 4.0);
        this.spawnSakugaEmbers(target.x, target.y, 24, 'sun', 24, 165);
        this.spawnGroundTrench(target.x, target.y, 98, 'sun');
        this.shakeMag = 12;
        this.hitstop = 0.085;
        for (const o of this.fighters) {
          if (!o.alive || o.uid === f.uid) continue;
          this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, '#f97316', true);
        }
        return;
      }
      // Basic Surface Slash — crisp ukiyo-e Water/Sun dragon curl!
      const isSun = f.transformed;
      const st: SakugaStyle = isSun ? 'sun' : 'water';
      if (isSun) audio.playFireBurst(pan);
      else audio.playWaterWave(pan);
      this.spawnSakugaEmbers(f.x + f.facing * 24, f.y, f.z + 22, st, 12, 115);
      this.ribbons.push({
        x: f.x + f.facing * 20,
        y: f.y,
        z: f.z + 22,
        facing: f.facing,
        color: isSun ? '#f97316' : '#38bdf8',
        core: isSun ? '#fef08a' : '#e0f2fe',
        life: 0.48,
        maxLife: 0.48,
        phase: Math.random() * 6,
        style: st,
        scale: isSun ? 1.15 : 1.05,
      });
    }

    // ZORO: 1080 Pound Phoenix triple spiraling tornado blade waves!
    if (f.def.id === 'zoro' && move.id === 'phoenix') {
      f.facing = target.x >= f.x ? 1 : -1;
      f.pose = 'attack2';
      audio.playSlash(pan, false);
      this.spawnGroundTrench(f.x + f.facing * 18, f.y, 56, 'asura');
      this.spawnSakugaEmbers(f.x + f.facing * 20, f.y, f.z + 22, 'asura', 14, 130);
      for (let i = -1; i <= 1; i++) {
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: f.uid,
          x: f.x + f.facing * 20,
          y: f.y + i * 16,
          z: f.z + 22,
          vx: f.facing * 290,
          vy: i * 28,
          vz: 0,
          radius: 19,
          damage: (move.damage * 0.65) * this.getDamageScale(f),
          knockback: move.knockback,
          launchZ: move.launchZ,
          color: '#10b981',
          secondaryColor: '#a78bfa',
          life: 1.5,
          maxLife: 1.5,
          kind: 'cyclone',
          hitSet: new Set<string>(),
        });
      }
      return;
    }

    // GOJO: Reversal: Red supersonic repulsion orb!
    if (f.def.id === 'gojo' && move.id === 'reversal_red') {
      f.facing = target.x >= f.x ? 1 : -1;
      f.pose = 'special';
      audio.playFireBurst(pan);
      this.spawnSakugaBolts(f.x + f.facing * 22, f.y, f.z + 24, 'sun', 3, 85, 3.0);
      this.spawnGroundTrench(f.x + f.facing * 18, f.y, 50, 'haki');
      this.projectiles.push({
        id: this.nextId++,
        ownerUid: f.uid,
        x: f.x + f.facing * 22,
        y: f.y,
        z: f.z + 24,
        vx: f.facing * 320,
        vy: (target.y - f.y) * 0.6,
        vz: 0,
        radius: 18,
        damage: move.damage * this.getDamageScale(f),
        knockback: move.knockback * 1.35,
        launchZ: move.launchZ + 20,
        color: '#ef4444',
        secondaryColor: '#fecaca',
        life: 1.4,
        maxLife: 1.4,
        kind: 'red_pulse',
        hitSet: new Set<string>(),
      });
      return;
    }

    // SUKUNA: Divine Flame (Fuga) — towering swirling vertical furnace pillar!
    if (f.def.id === 'sukuna' && move.id === 'fuga') {
      f.facing = target.x >= f.x ? 1 : -1;
      f.pose = 'special';
      audio.playExplosion(audioPan(target.x));
      audio.playShrineGong();
      this.triggerImpactFrame(0.095, true, target.x, target.y, 28, 'sun');
      this.firePillars.push({
        x: target.x,
        y: target.y,
        radius: 44,
        height: 290,
        outerColor: '#991b1b',
        midColor: '#f97316',
        coreColor: '#fef9c3',
        life: 0.92,
        maxLife: 0.92,
      });
      this.spawnSakugaBolts(target.x, target.y, 32, 'shrine', 5, 150, 4.2);
      this.spawnGroundTrench(target.x, target.y, 118, 'sun');
      this.spawnSakugaEmbers(target.x, target.y, 28, 'sun', 28, 175);
      this.arenaRenderer.addDecal({ x: target.x, y: target.y, kind: 'crater', radius: 52, color: '#f97316', alpha: 0.72 });
      this.shakeMag = 14;
      this.hitstop = 0.09;
      for (const o of this.fighters) {
        if (!o.alive || o.uid === f.uid) continue;
        if (Math.hypot(o.x - target.x, (o.y - target.y) * 1.4) <= 135) {
          this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, '#f97316', true);
        }
      }
      return;
    }

    // SAITAMA: Consecutive Normal Punches wall + Table Flip rock blocks!
    if (f.def.id === 'saitama' && move.id === 'consecutive') {
      f.pose = 'attack2';
      audio.playHit(true, pan);
      for (let i = 0; i < 12; i++) {
        this.projectiles.push({
          id: this.nextId++,
          ownerUid: f.uid,
          x: f.x + f.facing * 18,
          y: f.y + (Math.random() - 0.5) * 36,
          z: f.z + 8 + Math.random() * 28,
          vx: f.facing * (340 + Math.random() * 120),
          vy: (Math.random() - 0.5) * 36,
          vz: 0,
          radius: 12,
          damage: 14 * this.getDamageScale(f),
          knockback: 42,
          launchZ: 28,
          color: '#dc2626',
          secondaryColor: '#fef08a',
          life: 0.28,
          maxLife: 0.28,
          kind: 'fist',
          hitSet: new Set<string>(),
        });
      }
      return;
    }

    // Default kind behaviors
    switch (move.kind) {
      case 'melee':
        f.pose = 'attack1';
        f.vx = f.facing * 58;
        if (f.def.fightingStyle === 'swordsman') audio.playSlash(pan, false);
        else audio.playDash(pan);
        break;
      case 'rapid':
        f.pose = 'attack2';
        f.vx = f.facing * 68;
        audio.playDash(pan);
        break;
      case 'dash':
        f.pose = f.z > 6 || move.id === 'instant_combo' || move.id === 'flash_step' ? 'air_dash' : 'attack2';
        if (move.id === 'instant_combo' || move.id === 'flash_step') {
          const ox = f.x;
          const oy = f.y;
          const oz = f.z + 22;
          const st = getFighterSakugaStyle(f.def.id, f.transformed);
          audio.playTeleport(pan);
          this.spawnAfterimage(f, move.color);
          this.spawnBurst(f.x, f.y, f.z + 18, 8, '#e2e8f0', move.color, 72);
          this.spawnText(
            f.x,
            f.y,
            f.z + 46,
            move.id === 'instant_combo' ? 'IT!' : 'SHUNPO!',
            move.id === 'instant_combo' ? '#67e8f9' : '#fb7185',
            0.84
          );
          f.x = Math.max(-STAGE_HALF_X + 20, Math.min(STAGE_HALF_X - 20, target.x - f.facing * 26));
          f.y = target.y;
          f.facing = target.x >= f.x ? 1 : -1;
          this.spawnWarpLink(ox, oy, oz, f.x, f.y, f.z + 22, st);
          this.spawnGroundTrench(ox, oy, 46, st);
          this.spawnSakugaEmbers(f.x, f.y, f.z + 22, st, 10, 120);
          this.spawnAfterimage(f, move.secondaryColor);
          this.spawnBurst(f.x, f.y, f.z + 18, 8, move.color, move.secondaryColor, 78);
        } else {
          audio.playDash(pan);
          f.vx = f.facing * 310;
          f.vy = (target.y - f.y) * 2.2;
        }
        break;
      case 'projectile': {
        f.pose = 'special';
        if (move.id === 'fireball') audio.playFireBurst(pan);
        else if (move.id === 'thunder_spear' || move.id === 'kunai_storm') audio.playArrow(pan);
        else audio.playProjectile(pan);
        const count = move.projectiles ?? 1;
        for (let i = 0; i < count; i++) {
          const spreadY = count === 1 ? 0 : (i - (count - 1) / 2) * 18;
          const pKind: ProjectileEntity['kind'] =
            move.id === 'getsuga'
              ? 'getsuga_wave'
              : move.id === 'phoenix' || move.id === 'clear_sky'
              ? 'slash'
              : move.id === 'kunai_storm'
              ? 'shuriken'
              : move.id === 'fireball'
              ? 'fireball'
              : move.id === 'thunder_spear'
              ? 'spear'
              : 'orb';
          this.projectiles.push({
            id: this.nextId++,
            ownerUid: f.uid,
            x: f.x + f.facing * 18,
            y: f.y + spreadY * 0.22,
            z: f.z + 20,
            vx: f.facing * (pKind === 'orb' ? 245 : pKind === 'spear' ? 320 : 285),
            vy: spreadY * 0.85,
            vz: 0,
            radius: pKind === 'fireball' ? 24 : pKind === 'getsuga_wave' ? 22 : count === 1 ? 18 : 10,
            damage: move.damage * this.getDamageScale(f),
            knockback: move.knockback,
            launchZ: move.launchZ,
            color: f.def.id === 'ichigo' && f.transformed ? '#dc2626' : move.color,
            secondaryColor: move.secondaryColor,
            life: 1.7,
            maxLife: 1.7,
            kind: pKind,
            bankai: f.def.id === 'ichigo' && f.transformed,
            hitSet: new Set<string>(),
            curveY: f.def.id === 'vegeta' ? (i - 2) * 26 : 0,
          });
        }
        break;
      }
      case 'aoe': {
        f.pose = 'special';
        audio.playExplosion(audioPan(target.x));
        this.triggerImpactFrame(0.07, false);
        const cx = target.x;
        const cy = target.y;
        this.arenaRenderer.addDecal({
          x: cx,
          y: cy,
          kind: 'crater',
          radius: 42,
          color: move.color,
          alpha: 0.6,
        });
        this.spawnShockwave(cx, cy, 96, move.color);
        this.spawnDebris(cx, cy, 10, 9);
        this.spawnBurst(cx, cy, 16, 32, move.color, move.secondaryColor, 170);
        this.shakeMag = Math.max(this.shakeMag, 10);
        this.hitstop = 0.085;
        for (const o of this.fighters) {
          if (!o.alive || o.uid === f.uid) continue;
          if (Math.hypot(o.x - cx, (o.y - cy) * 1.4) <= Math.max(88, move.range * 0.44)) {
            this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, move.color, true);
          }
        }
        break;
      }
      case 'uppercut': {
        // Saitama Table Flip — colossal inked rock slabs erupting & tumbling skyward!
        f.pose = 'uppercut';
        audio.playExplosion(pan);
        this.triggerImpactFrame(0.085, false, f.x + f.facing * 32, f.y, 20, 'serious');
        f.vz = 115;
        const arena = ARENA_MAP[this.arenaId];
        for (let k = 0; k < 8; k++) {
          this.rockSlabs.push({
            x: f.x + f.facing * (18 + k * 22) + (Math.random() - 0.5) * 24,
            y: f.y + (Math.random() - 0.5) * 24,
            z: 6 + (k % 3) * 10,
            vx: f.facing * (45 + k * 14) + (Math.random() - 0.5) * 35,
            vy: (Math.random() - 0.5) * 28,
            vz: 175 + Math.random() * 140,
            w: 16 + (k % 3) * 8,
            h: 10 + (k % 2) * 6,
            colorTop: arena.platformTop,
            colorSide: arena.platformFace,
            tilt: (Math.random() - 0.5) * 0.5,
            tiltV: (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 5),
            life: 1.35 + Math.random() * 0.35,
            maxLife: 1.7,
          });
        }
        this.arenaRenderer.addDecal({
          x: f.x + f.facing * 28,
          y: f.y,
          kind: 'crater',
          radius: 46,
          color: move.secondaryColor,
          alpha: 0.72,
        });
        this.spawnGroundTrench(f.x + f.facing * 32, f.y, 112, 'serious');
        this.spawnSakugaBolts(f.x + f.facing * 32, f.y, 20, 'serious', 4, 130, 3.6);
        this.spawnShockwave(f.x + f.facing * 28, f.y, 92, '#fde047');
        this.spawnDebris(f.x + f.facing * 32, f.y, 12, 8);
        this.shakeMag = 13;
        for (const o of this.fighters) {
          if (!o.alive || o.uid === f.uid) continue;
          if (Math.hypot(o.x - f.x, (o.y - f.y) * 1.4) <= move.range * 1.15) {
            this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, move.secondaryColor, true);
          }
        }
        break;
      }
      case 'strike_target': {
        f.pose = 'special';
        audio.playLightning(audioPan(target.x));
        this.triggerImpactFrame(0.07, true);
        this.hazards.push({
          x: target.x,
          y: target.y,
          z: 0,
          vz: 0,
          radius: 44,
          color: move.color,
          damage: 0,
          isLightning: true,
          life: 0.5,
        });
        this.spawnShockwave(target.x, target.y, 80, move.color);
        this.spawnSlash(target.x, target.y, 24, 1, 36, move.color, move.secondaryColor);
        this.spawnSlash(target.x, target.y, 24, -1, 34, move.secondaryColor, move.color);
        this.arenaRenderer.addDecal({ x: target.x, y: target.y, kind: 'slash', radius: 34, color: move.color, alpha: 0.62 });
        this.applyDamage(f, target, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, move.color, true);
        this.hitstop = 0.085;
        this.shakeMag = 9;
        break;
      }
      case 'beam':
        this.releaseChargedMove(f, move, target);
        break;
      default:
        break;
    }
  }

  private stepActiveMove(f: FighterEntity, dt: number): void {
    const move = f.activeMove;
    if (!move) return;
    f.actionTimer -= dt;
    f.activeMoveTick += dt;

    if (move.kind === 'dash' || move.id === 'instant_combo') {
      if (Math.random() < dt * 32) this.spawnAfterimage(f, move.color);
      for (const o of this.fighters) {
        if (!o.alive || o.uid === f.uid || f.activeMoveHitTargets.has(o.uid)) continue;
        if (Math.abs(o.x - f.x) < 40 && Math.abs(o.y - f.y) < move.depthRange + 6) {
          f.activeMoveHitTargets.add(o.uid);
          this.spawnSlash(o.x, o.y, o.z + 20, f.facing, 34, move.color, move.secondaryColor, getFighterSakugaStyle(f.def.id, f.transformed));
          this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, move.color, true);
          if (f.def.fightingStyle === 'swordsman') audio.playSlash(audioPan(o.x), false);
        }
      }
    } else if (move.kind === 'melee') {
      if (f.actionTimer < move.duration * 0.62) f.pose = 'attack2';
      if (f.actionTimer < move.duration * 0.56 && f.activeMoveHitTargets.size === 0) {
        for (const o of this.fighters) {
          if (!o.alive || o.uid === f.uid) continue;
          const dx = (o.x - f.x) * f.facing;
          if (dx >= -10 && dx <= move.range + 10 && Math.abs(o.y - f.y) <= move.depthRange) {
            f.activeMoveHitTargets.add(o.uid);
            this.spawnSlash(
              f.x + f.facing * 24,
              f.y,
              f.z + 20,
              f.facing,
              f.def.fightingStyle === 'swordsman' ? 32 : 22,
              move.color,
              move.secondaryColor,
              getFighterSakugaStyle(f.def.id, f.transformed)
            );
            this.applyDamage(f, o, move.damage * this.getDamageScale(f), move.knockback, move.launchZ, move.color, false);
            if (move === f.def.moves.basic) {
              // Keep aggressive fighting-game momentum & open cancel window on hit!
              f.vx = f.facing * 75;
              f.comboWindow = 0.55;
            }
            break;
          }
        }
      }
    } else if (move.kind === 'rapid') {
      const hits = move.projectiles ?? 3;
      const interval = move.duration / hits;
      if (f.activeMoveTick >= interval) {
        f.activeMoveTick = 0;
        f.pose = f.pose === 'attack1' ? 'attack2' : 'attack1';
        for (const o of this.fighters) {
          if (!o.alive || o.uid === f.uid) continue;
          const dx = (o.x - f.x) * f.facing;
          if (dx >= -8 && dx <= move.range + 16 && Math.abs(o.y - f.y) <= move.depthRange + 6) {
            this.spawnSlash(o.x, o.y, o.z + 16 + Math.random() * 14, f.facing, 18, move.color, move.secondaryColor);
            this.applyDamage(
              f,
              o,
              move.damage * this.getDamageScale(f),
              move.knockback * 0.65,
              move.launchZ * 0.5,
              move.color,
              false
            );
          }
        }
      }
    }

    if (f.actionTimer <= 0) {
      f.activeMove = null;
      f.pose = 'idle0';
      f.vx *= 0.35;
    }
  }

  private shouldAutoTransform(f: FighterEntity, target: FighterEntity): boolean {
    if (f.ki >= 98) return true;
    const hpRatio = f.hp / f.maxHp;
    const enemyTransformed = target.transformed;
    switch (f.def.id) {
      case 'luffy':
        // Drums of Liberation heartbeat awakening — triggers only when pushed near the brink!
        return hpRatio <= 0.48 && f.ki >= 20;
      case 'goku':
        // Saiyan rage — snaps to Super Saiyan under pressure or when rival powers up
        return (hpRatio <= 0.68 && f.ki >= 24) || (enemyTransformed && f.ki >= 30);
      case 'vegeta':
        // Royal Saiyan pride — refuses to stay in base form against Goku or a transformed foe!
        return (hpRatio <= 0.72 && f.ki >= 24) || ((target.def.id === 'goku' || enemyTransformed) && f.ki >= 22);
      case 'gojo':
        // Removes blindfold against Domain users (Sukuna) or when genuinely pushed
        return (hpRatio <= 0.58 && f.ki >= 24) || (target.def.id === 'sukuna' && target.transformed);
      case 'sukuna':
        // Instantly opens Malevolent Shrine to counter Unlimited Void Domain Clash!
        return (hpRatio <= 0.6 && f.ki >= 24) || (target.def.id === 'gojo' && target.transformed);
      case 'saitama':
        // Fights bored and casual until genuinely forced past 16s or ~55% HP!
        return (hpRatio <= 0.55 || this.matchTime >= 16) && f.ki >= 22;
      case 'ichigo':
        return (hpRatio <= 0.65 && f.ki >= 22) || (target.def.fightingStyle === 'swordsman' && hpRatio <= 0.78);
      case 'zoro':
        return (hpRatio <= 0.6 && f.ki >= 24) || (target.def.fightingStyle === 'swordsman' && hpRatio <= 0.72);
      case 'sasuke':
        return (hpRatio <= 0.62 && f.ki >= 24) || (target.def.id === 'naruto' && target.transformed);
      case 'naruto':
        return (hpRatio <= 0.62 && f.ki >= 24) || (enemyTransformed && f.ki >= 28);
      case 'tanjiro':
        return hpRatio <= 0.58 && f.ki >= 22;
      case 'levi':
        return hpRatio <= 0.62 && f.ki >= 20;
    }
  }

  private activateTransform(f: FighterEntity): void {
    f.transformed = true;
    const tr = f.def.transform;
    const heal = Math.round(f.maxHp * tr.healPct);
    f.hp = Math.min(f.maxHp, f.hp + heal);
    f.ghostHp = f.hp;
    f.ki = Math.min(f.maxKi, f.ki + 38);
    f.attack = Math.round(f.attack * tr.atkMult);
    f.defense = Math.round(f.defense * tr.defMult);
    f.invulnTimer = 0.75;

    if (f.def.id === 'sukuna') audio.playShrineGong();
    else audio.playTransform(audioPan(f.x));

    const trStyle = getFighterSakugaStyle(f.def.id, true);
    this.triggerImpactFrame(0.095, true, f.x, f.y, f.z + 24, trStyle);
    this.spawnSakugaBolts(f.x, f.y, f.z + 24, trStyle, 6, 165, 4.4);
    this.spawnGroundTrench(f.x, f.y, 108, trStyle);
    this.spawnSakugaEmbers(f.x, f.y, f.z + 24, trStyle, 22, 165);
    for (const dir of [-1, 1] as const) {
      this.ribbons.push({
        x: f.x,
        y: f.y,
        z: f.z + 20,
        facing: dir,
        color: SAKUGA_PALETTES[trStyle].mid,
        core: SAKUGA_PALETTES[trStyle].core,
        life: 0.62,
        maxLife: 0.62,
        phase: Math.random() * 6,
        style: trStyle,
        scale: 1.25,
      });
    }
    this.hitstop = 0.095;
    this.shakeMag = 11;
    this.impactFlash = 0.36;
    this.impactFlashColor = tr.bannerAccent;
    this.speedLineTimer = 1.2;
    this.focusUid = f.uid;
    this.focusTimer = 1.1;
    this.spawnCrack(f.x, f.y, 46, tr.bannerAccent);
    this.cutIn = {
      id: f.def.id,
      transformed: true,
      label: tr.name,
      color: tr.bannerAccent,
      timer: 0.72,
      maxTimer: 0.72,
    };

    if (tr.domainOverlay) {
      // Iconic Gojo vs Sukuna DOMAIN CLASH when both domains activate simultaneously!
      const rivalDomain = this.fighters.find(
        (o) => o.uid !== f.uid && o.alive && o.transformed && o.def.transform.domainOverlay && (o.def.id === 'gojo' || o.def.id === 'sukuna')
      );
      if ((f.def.id === 'gojo' || f.def.id === 'sukuna') && rivalDomain) {
        this.skySplitTimer = 2.6;
        this.speedLineTimer = 2.0;
        this.shakeMag = 14;
        this.spawnShockwave(0, 0, 180, '#e879f9');
        this.spawnText(0, 0, 62, 'DOMAIN CLASH!!', '#fde047', 1.35);
        this.addLog(`🌀 DOMAIN CLASH: ${f.def.name} vs ${rivalDomain.def.name} tears the sky apart!`, '#e879f9', 'clash');
      }
      this.domainOverlay = {
        kind: tr.domainOverlay,
        ownerUid: f.uid,
        timer: 7.0,
        maxTimer: 7.0,
        slashTick: 0.2,
      };
    }

    this.spawnShockwave(f.x, f.y, 118, tr.bannerAccent);
    this.spawnDebris(f.x, f.y, 8, 8);
    this.spawnBurst(f.x, f.y, f.z + 22, 34, tr.bannerAccent, '#ffffff', 155);
    this.arenaRenderer.addDecal({
      x: f.x,
      y: f.y,
      kind: 'crater',
      radius: 34,
      color: tr.bannerAccent,
      alpha: 0.5,
    });
    this.showBanner(tr.name, `${f.def.name} · ${tr.callout}`, tr.bannerBg, tr.bannerAccent, f.def.id, 1.4);
    this.addLog(`⚡ ${f.def.name} transformed into ${tr.name}!`, tr.bannerAccent, 'transform');
  }

  private getDamageScale(f: FighterEntity): number {
    return (f.attack / 100) * (this.suddenDeath ? 2.2 : 1);
  }

  private applyDamage(
    attacker: FighterEntity | null,
    defender: FighterEntity,
    rawDmg: number,
    knockback: number,
    launchZ: number,
    color: string,
    heavy: boolean
  ): void {
    if (!defender.alive || defender.invulnTimer > 0) return;

    // Dramatic SWORD / FIST CLASH (Swordsmen gain higher parry & steel clash rate!)
    const clashChance =
      attacker?.def.fightingStyle === 'swordsman' || defender.def.fightingStyle === 'swordsman'
        ? 0.42
        : 0.28;
    if (
      attacker &&
      defender.activeMove &&
      (defender.activeMove.kind === 'melee' || defender.activeMove.kind === 'dash' || defender.activeMove.kind === 'rapid') &&
      Math.abs(attacker.x - defender.x) < 62 &&
      Math.random() < clashChance
    ) {
      const mx = (attacker.x + defender.x) * 0.5;
      const my = (attacker.y + defender.y) * 0.5;
      attacker.activeMove = null;
      defender.activeMove = null;
      // High-speed DBZ / One Piece / Naruto Vanish Flurry Clash!
      if (!this.flurryClash && !this.beamClash && Math.random() < 0.36) {
        this.flurryClash = {
          aUid: attacker.uid,
          bUid: defender.uid,
          x: mx,
          y: my,
          timer: 0.78,
          sparkTick: 0.02,
          colorA: attacker.def.accentColor,
          colorB: defender.def.accentColor,
        };
        this.focusUid = attacker.uid;
        this.focusTimer = 0.85;
        this.spawnText(mx, my, 54, 'VANISH CLASH!!', '#fef08a', 1.25);
        this.addLog(`⚡ VANISH CLASH: ${attacker.def.name} vs ${defender.def.name}!`, '#fde047', 'clash');
        return;
      }
      audio.playSwordClash(audioPan(mx));
      const clashStyle: SakugaStyle =
        attacker.transformed || defender.transformed ? 'haki' : getFighterSakugaStyle(attacker.def.id, attacker.transformed);
      this.triggerImpactFrame(0.08, false, mx, my, 22, clashStyle);
      this.spawnSakugaBolts(mx, my, 22, clashStyle, 5, 145, 4.2);
      this.spawnGroundTrench(mx, my, 82, clashStyle);
      this.spawnSakugaEmbers(mx, my, 22, clashStyle, 16, 155);
      this.hitstop = Math.max(this.hitstop, 0.085);
      this.shakeMag = Math.max(this.shakeMag, 8);
      attacker.vx = attacker.x <= defender.x ? -95 : 95;
      defender.vx = defender.x >= attacker.x ? 95 : -95;
      attacker.squashX = 0.8;
      attacker.squashY = 1.24;
      defender.squashX = 0.8;
      defender.squashY = 1.24;
      this.spawnCrack(mx, my, 28, '#fde047');
      this.spawnShockwave(mx, my, 58, '#fde047');
      this.spawnBurst(mx, my, 22, 22, '#fef08a', '#ffffff', 160);
      this.spawnText(mx, my, 48, 'CLASH!', '#fde047', 1.25);
      this.addLog(`⚔ CLASH: ${attacker.def.name} vs ${defender.def.name}!`, '#fde047', 'clash');
      return;
    }

    if (defender.blockTimer > 0 && !heavy) {
      const chip = Math.max(4, Math.round(rawDmg * 0.2));
      defender.hp = Math.max(1, defender.hp - chip);
      defender.ki = Math.min(defender.maxKi, defender.ki + 12);
      // Crisp counter-parry sparks & pushback!
      const pDir = attacker ? (defender.x >= attacker.x ? 1 : -1) : -defender.facing;
      defender.vx = pDir * 65;
      if (attacker) attacker.vx = -pDir * 55;
      defender.aiDecisionTimer = 0.05;
      audio.playBlock(audioPan(defender.x));
      this.spawnBurst(defender.x + defender.facing * 12, defender.y, defender.z + 24, 7, '#bae6fd', '#ffffff', 95);
      this.spawnText(defender.x, defender.y, defender.z + 44, 'BLOCK!', '#93c5fd', 0.85);
      this.spawnShockwave(defender.x, defender.y, 26, '#38bdf8');
      return;
    }

    // Canonical Matchup Advantages!
    let advMult = 1;
    if (attacker && defender.def.id === 'luffy') {
      const isBlade =
        attacker.def.fightingStyle === 'swordsman' ||
        attacker.def.id === 'sukuna';
      if (isBlade) {
        advMult = 1.12; // Blades bypass rubber!
      } else if (attacker.def.id === 'sasuke' && attacker.activeMove?.id === 'chidori') {
        advMult = 0.25; // Iconic One Piece lightning immunity!
        this.spawnText(defender.x, defender.y, defender.z + 52, 'RUBBER! NO EFFECT!', '#fde047', 0.72);
      } else {
        advMult = 0.68; // Rubber absorbs blunt punches!
      }
    }

    const crit = Math.random() < (heavy ? 0.24 : 0.12);
    const dmg = Math.max(5, Math.round((rawDmg * advMult * (crit ? 1.35 : 1) * 95) / Math.max(55, defender.defense)));
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.hitFlashTimer = heavy ? 0.18 : 0.11;
    defender.stunTimer = Math.max(defender.stunTimer, heavy ? 0.52 : launchZ > 90 ? 0.46 : 0.22);
    defender.squashX = heavy ? 0.72 : 0.86;
    defender.squashY = heavy ? 1.32 : 1.16;
    defender.activeMove = null;
    defender.ki = Math.min(defender.maxKi, defender.ki + 10);

    const dir = attacker ? (defender.x >= attacker.x ? 1 : -1) : defender.facing * -1;
    // Logical combat facing: defender snaps toward attacker on frontal/side impact!
    if (attacker && Math.abs(defender.x - attacker.x) > 5) {
      defender.facing = (dir * -1) as 1 | -1;
    }
    defender.vx = dir * knockback * (heavy ? 1.35 : 0.9);
    if (launchZ > 0) defender.vz = Math.max(defender.vz, launchZ * 1.15);

    if (attacker) {
      attacker.damageDealt += dmg;
      attacker.combo++;
      attacker.comboTimer = 2.2;
    }

    const hitStyle: SakugaStyle = attacker
      ? getFighterSakugaStyle(attacker.def.id, attacker.transformed)
      : 'ki_gold';

    audio.playHit(heavy || crit, audioPan(defender.x), attacker?.combo ?? 1);
    this.spawnBurst(
      defender.x,
      defender.y,
      defender.z + 20,
      heavy || crit ? 14 : 8,
      color,
      '#ffffff',
      heavy ? 135 : 85
    );
    this.spawnSakugaEmbers(
      defender.x,
      defender.y,
      defender.z + 20,
      hitStyle,
      heavy || crit ? 14 : 5,
      heavy ? 145 : 85
    );
    if (heavy || crit) {
      this.spawnShockwave(defender.x, defender.y, 50, color);
      this.spawnGroundTrench(defender.x, defender.y, heavy ? 74 : 54, hitStyle);
      this.spawnSakugaBolts(defender.x, defender.y, defender.z + 22, hitStyle, crit ? 4 : 3, 120, crit ? 3.8 : 3.0);
      this.spawnCrack(defender.x, defender.y, 24 + Math.min(22, knockback * 0.3), heavy ? color : undefined);
      this.spawnDebris(defender.x, defender.y, Math.max(4, defender.z + 8), crit ? 4 : 3);
      if (heavy) {
        this.ribbons.push({
          x: defender.x,
          y: defender.y,
          z: defender.z + 22,
          facing: dir as 1 | -1,
          color: SAKUGA_PALETTES[hitStyle].mid,
          core: SAKUGA_PALETTES[hitStyle].core,
          life: 0.34,
          maxLife: 0.34,
          phase: Math.random() * 6,
          style: hitStyle,
          scale: crit ? 1.1 : 0.85,
        });
        this.triggerImpactFrame(crit ? 0.08 : 0.055, crit, defender.x, defender.y, defender.z + 22, hitStyle);
      }
    }

    this.spawnText(
      defender.x + (Math.random() - 0.5) * 12,
      defender.y,
      defender.z + 42,
      crit ? `${dmg}!` : `${dmg}`,
      crit ? '#fde047' : heavy ? '#fb7185' : '#ffffff',
      crit || heavy ? 1.25 : 0.95
    );

    if (heavy || crit) {
      this.hitstop = Math.max(this.hitstop, crit ? 0.065 : 0.045);
      this.shakeMag = Math.max(this.shakeMag, crit ? 7 : 5);
    }

    if (defender.hp <= 0) {
      defender.alive = false;
      defender.pose = 'ko';
      defender.vx = dir * 165;
      defender.vz = 115;
      this.hitstop = 0.14;
      this.triggerImpactFrame(0.095, true);
      this.slowMoTimer = 0.45;
      this.shakeMag = 12;
      this.spawnShockwave(defender.x, defender.y, 108, '#fde047');
      this.spawnDebris(defender.x, defender.y, 8, 8);
      this.spawnBurst(defender.x, defender.y, defender.z + 20, 32, '#fde047', defender.def.accentColor, 165);
      if (attacker) {
        attacker.kills++;
        this.addLog(`💀 ${attacker.def.name} ELIMINATED ${defender.def.name}!`, attacker.def.accentColor, 'ko');
      } else {
        this.addLog(`💀 ${defender.def.name} was knocked out by arena hazard!`, '#fb7185', 'ko');
      }
      this.emitHud(true);
    }
  }

  private updateShadowClones(dt: number): void {
    for (let i = this.shadowClones.length - 1; i >= 0; i--) {
      const c = this.shadowClones[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const target = this.fighters.find((f) => f.uid === c.targetUid && f.alive);
      if (target) {
        // Coordinated pincer steering onto target mid-flight (including diving air clone!)
        const tx = target.x - c.x;
        const ty = target.y - c.y;
        const dist = Math.hypot(tx, ty) || 1;
        c.vx += ((tx / dist) * 240 - c.vx) * Math.min(1, dt * 8);
        c.vy += ((ty / dist) * 170 - c.vy) * Math.min(1, dt * 8);
        c.z += (target.z - c.z) * Math.min(1, dt * 6);
        c.facing = tx >= 0 ? 1 : -1;
      }
      if (target && !c.hasHit && Math.hypot(c.x - target.x, (c.y - target.y) * 1.4) < 34) {
        c.hasHit = true;
        const owner = this.fighters.find((f) => f.uid === c.ownerUid) ?? null;
        this.applyDamage(owner, target, 18 * (owner ? this.getDamageScale(owner) : 1), 24, 24, '#fb923c', false);
        audio.playClonePoof(audioPan(c.x));
        this.spawnBurst(c.x, c.y, c.z + 18, 10, '#f8fafc', '#cbd5e1', 55);
        this.shadowClones.splice(i, 1);
        continue;
      }
      if (c.life <= 0) {
        this.spawnBurst(c.x, c.y, c.z + 18, 6, '#f8fafc', '#cbd5e1', 42);
        this.shadowClones.splice(i, 1);
      }
    }
  }

  private updateElasticArms(dt: number): void {
    for (let i = this.elasticArms.length - 1; i >= 0; i--) {
      const arm = this.elasticArms[i];
      arm.life -= dt;
      const owner = this.fighters.find((f) => f.uid === arm.ownerUid);
      if (owner) {
        arm.x0 = owner.x;
        arm.y0 = owner.y;
        arm.z0 = owner.z + 20;
      }
      if (arm.life <= 0) this.elasticArms.splice(i, 1);
    }
  }

  private updateVortexes(dt: number): void {
    for (let i = this.vortexes.length - 1; i >= 0; i--) {
      const v = this.vortexes[i];
      v.life -= dt;
      v.tick -= dt;
      for (const f of this.fighters) {
        if (!f.alive || f.uid === v.ownerUid) continue;
        const dx = v.x - f.x;
        const dy = v.y - f.y;
        const dist = Math.hypot(dx, dy);
        if (dist < v.radius && dist > 6) {
          f.x += (dx / dist) * 145 * dt;
          f.y += (dy / dist) * 90 * dt;
        }
      }
      if (v.tick <= 0) {
        v.tick = 0.22;
        const owner = this.fighters.find((f) => f.uid === v.ownerUid) ?? null;
        for (const f of this.fighters) {
          if (!f.alive || f.uid === v.ownerUid) continue;
          if (Math.hypot(f.x - v.x, (f.y - v.y) * 1.4) < v.radius * 0.52) {
            this.applyDamage(owner, f, 18 * (owner ? this.getDamageScale(owner) : 1), -12, 26, v.color, false);
          }
        }
      }
      if (v.life <= 0) this.vortexes.splice(i, 1);
    }
  }

  private updateRibbons(dt: number): void {
    for (let i = this.ribbons.length - 1; i >= 0; i--) {
      const r = this.ribbons[i];
      r.life -= dt;
      r.x += r.facing * 145 * dt;
      if (r.life <= 0) this.ribbons.splice(i, 1);
    }
    for (let i = this.hakiBolts.length - 1; i >= 0; i--) {
      this.hakiBolts[i].life -= dt;
      if (this.hakiBolts[i].life <= 0) this.hakiBolts.splice(i, 1);
    }
    for (let i = this.warpLinks.length - 1; i >= 0; i--) {
      this.warpLinks[i].life -= dt;
      if (this.warpLinks[i].life <= 0) this.warpLinks.splice(i, 1);
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life -= dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.z += e.vz * dt;
      if (e.shape === 'drop') e.vz -= 210 * dt;
      else if (e.shape === 'flame') e.vz += 45 * dt;
      else e.vz *= Math.pow(0.18, dt);
      e.vx *= Math.pow(0.32, dt);
      if (e.z < 0) e.z = 0;
      if (e.life <= 0) this.embers.splice(i, 1);
    }
    for (let i = this.groundTrenches.length - 1; i >= 0; i--) {
      const g = this.groundTrenches[i];
      g.life -= dt;
      const t = 1 - Math.max(0, g.life / g.maxLife);
      g.radius = 12 + (g.maxRadius - 12) * Math.pow(t, 0.55);
      if (g.life <= 0) this.groundTrenches.splice(i, 1);
    }
    for (let i = this.firePillars.length - 1; i >= 0; i--) {
      this.firePillars[i].life -= dt;
      if (this.firePillars[i].life <= 0) this.firePillars.splice(i, 1);
    }
    for (let i = this.wheelAuras.length - 1; i >= 0; i--) {
      this.wheelAuras[i].life -= dt;
      if (this.wheelAuras[i].life <= 0) this.wheelAuras.splice(i, 1);
    }
    for (let i = this.windDomes.length - 1; i >= 0; i--) {
      this.windDomes[i].life -= dt;
      if (this.windDomes[i].life <= 0) this.windDomes.splice(i, 1);
    }
    for (let i = this.skyArrows.length - 1; i >= 0; i--) {
      this.skyArrows[i].life -= dt;
      if (this.skyArrows[i].life <= 0) this.skyArrows.splice(i, 1);
    }
    for (let i = this.rockSlabs.length - 1; i >= 0; i--) {
      const s = this.rockSlabs[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vz -= 290 * dt;
      s.tilt += s.tiltV * dt;
      if (s.z < 0) {
        s.z = 0;
        s.vz = Math.abs(s.vz) * 0.25;
      }
      if (s.life <= 0) this.rockSlabs.splice(i, 1);
    }
    for (let i = this.airCones.length - 1; i >= 0; i--) {
      this.airCones[i].life -= dt;
      if (this.airCones[i].life <= 0) this.airCones.splice(i, 1);
    }
    if (this.mugetsuDarkTimer > 0) {
      this.mugetsuDarkTimer = Math.max(0, this.mugetsuDarkTimer - dt);
    }
  }

  private updateDelayedCuts(dt: number): void {
    for (let i = this.delayedCuts.length - 1; i >= 0; i--) {
      const c = this.delayedCuts[i];
      c.life -= dt;
      c.delay -= dt;
      if (c.delay <= 0 && !c.detonated) {
        c.detonated = true;
        audio.playSlash(audioPan(c.x), true);
        this.arenaRenderer.addDecal({
          x: c.x,
          y: c.y,
          kind: 'slash',
          radius: 26,
          color: c.color,
          alpha: 0.55,
        });
        const target = this.fighters.find((f) => f.uid === c.targetUid && f.alive);
        const owner = this.fighters.find((f) => f.uid === c.ownerUid) ?? null;
        if (target) {
          this.applyDamage(owner, target, c.damage, 28, 22, c.color, false);
        }
      }
      if (c.life <= 0) this.delayedCuts.splice(i, 1);
    }
  }

  private updateGiantFists(dt: number): void {
    for (let i = this.giantFists.length - 1; i >= 0; i--) {
      const gf = this.giantFists[i];
      gf.life -= dt;
      const t = 1 - gf.life / gf.maxLife;
      gf.z = Math.max(0, gf.startZ * (1 - Math.min(1, t * 2.2)));
      if (gf.z <= 4 && !gf.hitDone) {
        gf.hitDone = true;
        audio.playSeriousPunch(audioPan(gf.x));
        this.triggerImpactFrame(0.095, true, gf.x, gf.y, 24, 'haki');
        this.spawnSakugaBolts(gf.x, gf.y, 24, 'haki', 6, 175, 4.6);
        this.spawnGroundTrench(gf.x, gf.y, 132, 'haki');
        this.spawnSakugaEmbers(gf.x, gf.y, 20, 'haki', 24, 175);
        this.shakeMag = 14;
        this.spawnShockwave(gf.x, gf.y, 136, '#ef4444');
        this.spawnDebris(gf.x, gf.y, 12, 14);
        this.arenaRenderer.addDecal({ x: gf.x, y: gf.y, kind: 'crater', radius: 58, color: '#ef4444', alpha: 0.72 });
        const owner = this.fighters.find((f) => f.uid === gf.ownerUid) ?? null;
        for (const o of this.fighters) {
          if (!o.alive || o.uid === gf.ownerUid) continue;
          if (Math.hypot(o.x - gf.x, (o.y - gf.y) * 1.4) < 120) {
            this.applyDamage(owner, o, gf.damage, 165, 118, '#ef4444', true);
          }
        }
      }
      if (gf.life <= 0) this.giantFists.splice(i, 1);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.frozenByInfinity) {
        p.vx *= 0.72;
        if (p.life <= 0) this.projectiles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += (p.vy + (p.curveY ?? 0) * Math.sin(this.elapsed * 6)) * dt;
      p.z += p.vz * dt;

      if (p.life <= 0 || Math.abs(p.x) > STAGE_HALF_X + 75) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (Math.random() < dt * 26) {
        this.particles.push({
          x: p.x,
          y: p.y,
          z: p.z,
          vx: (Math.random() - 0.5) * 18,
          vy: 0,
          vz: (Math.random() - 0.5) * 18,
          size: p.kind === 'purple' ? 4 : 2,
          color: p.color,
          life: 0.22,
          maxLife: 0.22,
          gravity: 0,
          glow: true,
        });
      }

      for (const f of this.fighters) {
        if (!f.alive || f.uid === p.ownerUid || p.hitSet.has(f.uid)) continue;
        const dist = Math.hypot(f.x - p.x, (f.y - p.y) * 1.4);

        // GOJO CANON PASSIVE: Limitless Infinity freezes weak/medium incoming projectiles!
        if (
          f.def.id === 'gojo' &&
          p.kind !== 'purple' &&
          dist < 42 &&
          dist > 20 &&
          Math.random() < (f.transformed ? 0.55 : 0.35)
        ) {
          p.frozenByInfinity = true;
          p.life = Math.min(p.life, 0.35);
          f.infinityTimer = 0.55;
          audio.playVoidWarp(audioPan(f.x));
          this.spawnText(f.x, f.y, f.z + 44, 'INFINITY!', '#67e8f9', 0.85);
          this.spawnShockwave(p.x, p.y, 26, '#67e8f9');
          continue;
        }

        if (dist < p.radius + 14 && Math.abs(f.z - (p.z - 18)) < 36) {
          p.hitSet.add(f.uid);
          const owner = this.fighters.find((o) => o.uid === p.ownerUid) ?? null;
          this.applyDamage(owner, f, p.damage, p.knockback, p.launchZ, p.color, p.radius >= 16);
          if (p.kind === 'rasenshuriken_proj') {
            audio.playExplosion(audioPan(p.x));
            audio.playSlash(audioPan(p.x), true);
            this.windDomes.push({ x: p.x, y: p.y, z: p.z, maxRadius: 72, life: 0.72, maxLife: 0.72 });
            this.spawnSakugaBolts(p.x, p.y, p.z, 'ki_blue', 5, 130, 3.6);
            this.spawnGroundTrench(p.x, p.y, 98, 'ki_blue');
            this.triggerImpactFrame(0.085, true, p.x, p.y, p.z, 'ki_blue');
            this.shakeMag = 12;
          } else if (p.kind === 'spear') {
            audio.playExplosion(audioPan(p.x));
            this.spawnShockwave(p.x, p.y, 68, '#f97316');
            this.spawnGroundTrench(p.x, p.y, 72, 'sun');
            this.spawnSakugaEmbers(p.x, p.y, p.z, 'sun', 16, 150);
            this.shakeMag = 10;
          }
          if (p.kind !== 'slash' && p.kind !== 'purple' && p.kind !== 'getsuga_wave' && p.kind !== 'cyclone') {
            this.projectiles.splice(i, 1);
          }
          break;
        }
      }
    }
  }

  private updateBeams(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      b.tickTimer -= dt;
      const owner = this.fighters.find((f) => f.uid === b.ownerUid);
      if (owner?.alive) {
        b.x = owner.x + owner.facing * 20;
        b.y = owner.y;
        b.z = owner.z + 20;
        b.dir = owner.facing;
      }

      if (!b.clashing) {
        b.length = Math.min(b.maxLength, b.length + 880 * dt);
      }

      if (!b.clashing && !this.beamClash) {
        for (const other of this.beams) {
          if (other.id === b.id || other.ownerUid === b.ownerUid) continue;
          if (other.dir !== b.dir && Math.abs(other.y - b.y) < 38) {
            const left = b.dir === 1 ? b : other;
            const right = b.dir === 1 ? other : b;
            left.clashing = true;
            right.clashing = true;
            left.life = Math.max(left.life, 2.2);
            right.life = Math.max(right.life, 2.2);
            this.beamClash = {
              active: true,
              leftUid: left.ownerUid,
              rightUid: right.ownerUid,
              leftBeamId: left.id,
              rightBeamId: right.id,
              balance: 0.5,
              timer: 2.2,
            };
            const lf = this.fighters.find((f) => f.uid === left.ownerUid);
            const rf = this.fighters.find((f) => f.uid === right.ownerUid);
            this.showBanner('BEAM CLASH!!', `${lf?.def.name ?? ''} VS ${rf?.def.name ?? ''}`, '#14061f', '#fde047', undefined, 1.4);
            this.addLog(`💥 BEAM CLASH: ${lf?.def.name} vs ${rf?.def.name}!`, '#fde047', 'clash');
            audio.playExplosion(0);
            this.triggerImpactFrame(0.08, true);
            this.speedLineTimer = 2.0;
            this.emitHud(true);
            break;
          }
        }
      }

      if (!b.clashing && b.tickTimer <= 0) {
        b.tickTimer = 0.13;
        const startX = b.x;
        const endX = b.x + b.dir * b.length;
        const minX = Math.min(startX, endX);
        const maxX = Math.max(startX, endX);
        for (const f of this.fighters) {
          if (!f.alive || f.uid === b.ownerUid) continue;
          if (f.x >= minX - 10 && f.x <= maxX + 10 && Math.abs(f.y - b.y) <= b.width + 10) {
            this.applyDamage(
              owner ?? null,
              f,
              Math.max(12, b.damage * 0.23),
              b.knockback * 0.42,
              b.launchZ * 0.45,
              b.color,
              true
            );
            this.arenaRenderer.addDecal({ x: f.x, y: f.y, kind: 'scorch', radius: 18, color: b.color, alpha: 0.34 });
          }
        }
      }

      if (b.life <= 0) this.beams.splice(i, 1);
    }
  }

  private updateBeamClash(dt: number): void {
    if (!this.beamClash) return;
    const clash = this.beamClash;
    const leftBeam = this.beams.find((b) => b.id === clash.leftBeamId);
    const rightBeam = this.beams.find((b) => b.id === clash.rightBeamId);
    if (!leftBeam || !rightBeam) {
      this.beamClash = null;
      return;
    }

    clash.timer -= dt;
    const push = (leftBeam.clashPower - rightBeam.clashPower) * 0.0028 + (Math.random() - 0.5) * 0.44;
    clash.balance = Math.max(0.05, Math.min(0.95, clash.balance + push * dt));

    const span = Math.max(48, rightBeam.x - leftBeam.x);
    const meetX = leftBeam.x + span * clash.balance;
    leftBeam.length = Math.max(18, meetX - leftBeam.x);
    rightBeam.length = Math.max(18, rightBeam.x - meetX);

    this.shakeMag = Math.max(this.shakeMag, 5.5);
    this.spawnBurst(meetX, (leftBeam.y + rightBeam.y) * 0.5, 20, 3, '#fef08a', '#ffffff', 115);

    if (clash.timer <= 0 || clash.balance <= 0.1 || clash.balance >= 0.9) {
      const leftWins = clash.balance >= 0.5;
      const loser = this.fighters.find((f) => f.uid === (leftWins ? clash.rightUid : clash.leftUid));
      const winner = this.fighters.find((f) => f.uid === (leftWins ? clash.leftUid : clash.rightUid));
      if (loser && winner) {
        this.applyDamage(winner, loser, 155, 185, 92, leftWins ? leftBeam.color : rightBeam.color, true);
        this.spawnShockwave(loser.x, loser.y, 120, '#fde047');
        this.spawnDebris(loser.x, loser.y, 8, 10);
        this.addLog(`${winner.def.name} WON the Beam Clash!`, '#fde047', 'clash');
      }
      audio.playSeriousPunch(0);
      this.triggerImpactFrame(0.11, true);
      this.slowMoTimer = 0.35;
      this.shakeMag = 14;
      this.beamClash = null;
      leftBeam.life = 0;
      rightBeam.life = 0;
      this.emitHud(true);
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      if (h.isLightning) {
        if (h.life <= 0) this.hazards.splice(i, 1);
        continue;
      }
      h.z += h.vz * dt;
      if (h.z <= 0) {
        audio.playExplosion(audioPan(h.x));
        this.shakeMag = Math.max(this.shakeMag, 7);
        this.arenaRenderer.addDecal({ x: h.x, y: h.y, kind: 'crater', radius: 26, color: '#fb923c', alpha: 0.65 });
        this.spawnShockwave(h.x, h.y, 62, '#fb923c');
        this.spawnDebris(h.x, h.y, 6, 7);
        this.spawnBurst(h.x, h.y, 4, 22, '#fb923c', '#fde047', 140);
        for (const f of this.fighters) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - h.x, (f.y - h.y) * 1.4) <= h.radius + 16) {
            this.applyDamage(null, f, h.damage, 95, 78, '#fb923c', true);
          }
        }
        this.hazards.splice(i, 1);
      }
    }
  }

  private updatePowerOrbs(dt: number): void {
    for (let i = this.powerOrbs.length - 1; i >= 0; i--) {
      const orb = this.powerOrbs[i];
      orb.life -= dt;
      orb.bobPhase += dt * 4.5;
      for (const f of this.fighters) {
        if (!f.alive) continue;
        if (Math.hypot(f.x - orb.x, (f.y - orb.y) * 1.4) <= 26) {
          const heal = Math.round(f.maxHp * 0.35);
          f.hp = Math.min(f.maxHp, f.hp + heal);
          f.ghostHp = f.hp;
          f.ki = Math.min(f.maxKi, f.ki + 55);
          audio.playTransform(audioPan(f.x));
          this.spawnText(f.x, f.y, f.z + 44, `+${heal} HP & KI!`, '#4ade80', 1.05);
          this.spawnShockwave(f.x, f.y, 52, '#4ade80');
          this.spawnBurst(f.x, f.y, 20, 18, '#4ade80', '#fef08a', 105);
          this.addLog(`${f.def.name} grabbed the Power Orb!`, '#4ade80', 'twist');
          this.powerOrbs.splice(i, 1);
          break;
        }
      }
      if (orb.life <= 0) this.powerOrbs.splice(i, 1);
    }
  }

  private updateSlashEffects(dt: number): void {
    for (let i = this.slashEffects.length - 1; i >= 0; i--) {
      this.slashEffects[i].life -= dt;
      if (this.slashEffects[i].life <= 0) this.slashEffects.splice(i, 1);
    }
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const t = 1 - s.life / s.maxLife;
      s.radius = s.maxRadius * (1 - Math.pow(1 - t, 3));
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }
  }

  private updateDebris(dt: number): void {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.rot += d.rotV * dt;
      d.vz -= 340 * dt;
      if (d.z < 0) {
        d.z = 0;
        d.vz *= -0.42;
        d.vx *= 0.65;
        d.vy *= 0.65;
      }
      if (d.life <= 0) this.debris.splice(i, 1);
    }
  }

  private updateAfterimages(dt: number): void {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= p.gravity * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vz *= -0.35;
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.z += t.vy * dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string): void {
    this.shockwaves.push({ x, y, radius: 6, maxRadius, color, life: 0.34, maxLife: 0.34 });
  }

  private spawnCrack(x: number, y: number, r: number, scorch?: string): void {
    this.groundCracks.push({
      x,
      y,
      r,
      seed: Math.random() * Math.PI * 2,
      scorch,
    });
    if (this.groundCracks.length > 26) this.groundCracks.shift();
  }

  private spawnDebris(x: number, y: number, z: number, count: number): void {
    const arena = ARENA_MAP[this.arenaId];
    const capped = Math.min(4, count);
    for (let i = 0; i < capped; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 105;
      this.debris.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.3,
        vz: 95 + Math.random() * 115,
        size: 2 + (i % 2), // Crisp 2-3px pixel rock chips (never giant flying boxes!)
        color: i % 2 === 0 ? arena.platformTop : arena.platformFace,
        rot: 0,
        rotV: 0,
        life: 0.72 + Math.random() * 0.35,
      });
    }
    if (this.debris.length > 20) this.debris.splice(0, this.debris.length - 20);
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorA: string,
    colorB: string,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.3,
        vz: (Math.random() - 0.15) * spd * 0.85,
        size: Math.random() > 0.4 ? 3 : 2,
        color: i % 2 === 0 ? colorA : colorB,
        life: 0.25 + Math.random() * 0.32,
        maxLife: 0.55,
        gravity: 210,
        glow: i % 3 === 0,
      });
    }
    if (this.particles.length > 320) this.particles.splice(0, this.particles.length - 320);
  }

  private spawnText(x: number, y: number, z: number, text: string, color: string, scale = 1): void {
    if (!this.showCombatText) return;
    this.floatingTexts.push({ x, y, z, vy: 42, text, color, scale, life: 0.85, maxLife: 0.85 });
  }

  private spawnAfterimage(f: FighterEntity, color: string): void {
    this.afterimages.push({
      x: f.x,
      y: f.y,
      z: f.z,
      facing: f.facing,
      pose: f.pose,
      id: f.def.id,
      transformed: f.transformed,
      color,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  private spawnSlash(
    x: number,
    y: number,
    z: number,
    facing: 1 | -1,
    radius: number,
    color: string,
    secondary: string,
    style?: SakugaStyle
  ): void {
    this.slashEffects.push({
      x,
      y,
      z,
      facing,
      radius,
      color,
      secondary,
      life: 0.24,
      maxLife: 0.24,
      angle: (Math.random() - 0.5) * 0.9,
      style,
    });
  }

  private emitHud(force: boolean): void {
    if (!force && !this.onHudUpdate) return;
    const winner = this.winnerUid ? this.fighters.find((f) => f.uid === this.winnerUid) : null;
    let beamClashSnap: BattleHudSnapshot['beamClash'] = null;
    if (this.beamClash) {
      const lf = this.fighters.find((f) => f.uid === this.beamClash!.leftUid);
      const rf = this.fighters.find((f) => f.uid === this.beamClash!.rightUid);
      const lb = this.beams.find((b) => b.id === this.beamClash!.leftBeamId);
      const rb = this.beams.find((b) => b.id === this.beamClash!.rightBeamId);
      if (lf && rf && lb && rb) {
        beamClashSnap = {
          active: true,
          leftName: lf.def.name,
          rightName: rf.def.name,
          leftColor: lb.color,
          rightColor: rb.color,
          balance: this.beamClash.balance,
        };
      }
    }

    this.onHudUpdate({
      mode: this.config.mode,
      arenaId: this.arenaId,
      fighters: this.fighters.map((f) => ({
        uid: f.uid,
        id: f.def.id,
        name: f.def.name,
        hp: Math.round(f.hp),
        maxHp: f.maxHp,
        ghostHp: Math.round(f.ghostHp),
        ki: Math.round(f.ki),
        maxKi: f.maxKi,
        transformed: f.transformed,
        transformName: f.def.transform.shortName,
        alive: f.alive,
        kills: f.kills,
        damageDealt: Math.round(f.damageDealt),
        combo: f.combo,
        accentColor: f.def.accentColor,
        roundWins: f.roundWins,
        isPlayerControlled: f.isPlayerControlled,
      })),
      round: this.round,
      roundsToWin: this.config.roundsToWin,
      timer: this.matchTime,
      paused: this.paused,
      speed: this.speed,
      suddenDeath: this.suddenDeath,
      ringShrink: this.ringShrink,
      manualControl: this.manualControl,
      beamClash: beamClashSnap,
      banner: this.banner ? { ...this.banner } : null,
      winnerUid: this.winnerUid,
      winnerId: winner?.def.id ?? null,
      winnerName: winner?.def.name ?? null,
      matchFinished: this.matchFinished,
      phase: this.phase,
      logs: [...this.logs],
    });
  }

  private render(): void {
    const bctx = this.bctx;
    const arena = ARENA_MAP[this.arenaId];

    // 1. Far parallax sky (independent of world zoom for true 2.5D depth!)
    const dTint = this.domainOverlay
      ? { kind: this.domainOverlay.kind, intensity: Math.min(1, this.domainOverlay.timer / 1.5) }
      : null;
    this.arenaRenderer.drawSkyParallax(bctx, arena, this.elapsed, this.camX, dTint, this.skySplitTimer);

    // 2. Apply Cinematic Dynamic Camera + Screen Shake!
    const shakeX = this.shakeMag > 0.2 ? Math.round((Math.random() - 0.5) * this.shakeMag * 2) : 0;
    const shakeY = this.shakeMag > 0.2 ? Math.round((Math.random() - 0.5) * this.shakeMag * 2) : 0;

    bctx.save();
    bctx.translate(VIRTUAL_W / 2 + shakeX, VIRTUAL_H * 0.58 + shakeY);
    bctx.scale(this.camZoom, this.camZoom);
    bctx.translate(-VIRTUAL_W / 2 - this.camX, -VIRTUAL_H * 0.58 - this.camY);

    // Stage floor + persistent craters + back props
    this.arenaRenderer.drawPlatform(bctx, arena, this.elapsed, dTint);
    this.arenaRenderer.drawShrinkRing(bctx, this.ringShrink, this.elapsed);

    // Perspective pixel-snapped ground shockwave rings!
    for (const s of this.shockwaves) {
      const p = project(s.x, s.y, 0);
      const a = s.life / s.maxLife;
      bctx.save();
      bctx.globalAlpha = a;
      strokePixelEllipse(
        bctx,
        p.sx,
        p.groundY,
        s.radius * p.scale,
        Math.max(2, s.radius * 0.36 * p.scale),
        Math.max(1, Math.round(3 * a)),
        s.color
      );
      bctx.restore();
    }

    // Dynamic additive stage floor light pools under beams & transformed legends!
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    for (const f of this.fighters) {
      if (!f.alive || !f.transformed) continue;
      const gp = project(f.x, f.y, 0);
      const auraCol = f.def.transform.paletteOverride.aura ?? f.def.palette.aura;
      bctx.globalAlpha = 0.22;
      fillPixelEllipse(bctx, gp.sx, gp.groundY, 32 * gp.scale, 11 * gp.scale, auraCol);
    }
    for (const b of this.beams) {
      const start = project(b.x, b.y, 0);
      const end = project(b.x + b.dir * b.length, b.y, 0);
      const minX = Math.min(start.sx, end.sx);
      bctx.globalAlpha = 0.2;
      bctx.fillStyle = b.color;
      bctx.fillRect(Math.round(minX), Math.round(start.groundY - 11), Math.round(Math.abs(end.sx - start.sx)), 22);
    }
    bctx.restore();

    // Y-depth-sorted render queue!
    const drawList: Array<{ y: number; draw: () => void }> = [];

    // Persistent Ground Impact Cracks & Scorch Craters (crisp pixel craters + jagged crack lines!)
    if (this.groundCracks.length > 0) {
      bctx.save();
      for (const c of this.groundCracks) {
        const cp = project(c.x, c.y, 0);
        const rx = Math.max(4, Math.round(c.r * cp.scale));
        const ry = Math.max(2, Math.round(rx * 0.34));
        if (c.scorch) {
          bctx.globalAlpha = 0.14;
          fillPixelEllipse(bctx, cp.sx, cp.groundY, rx * 0.9, ry * 0.9, c.scorch);
        }
        bctx.globalAlpha = 0.68;
        fillPixelEllipse(bctx, cp.sx, cp.groundY, rx * 0.42, ry * 0.42, 'rgba(0,0,0,0.46)');
        bctx.globalAlpha = 0.85;
        bctx.fillStyle = 'rgba(15,10,24,0.88)';
        for (let k = 0; k < 7; k++) {
          const ang = c.seed + (k / 7) * Math.PI * 2;
          const len = rx * (0.65 + (k % 2) * 0.38);
          const x0 = cp.sx + Math.cos(ang) * rx * 0.16;
          const y0 = cp.groundY + Math.sin(ang) * ry * 0.16;
          const x1 = cp.sx + Math.cos(ang + 0.12) * len * 0.56;
          const y1 = cp.groundY + Math.sin(ang + 0.12) * len * 0.22;
          const x2 = cp.sx + Math.cos(ang - 0.08) * len;
          const y2 = cp.groundY + Math.sin(ang - 0.08) * len * 0.35;
          drawPixelLine(bctx, x0, y0, x1, y1, 1);
          drawPixelLine(bctx, x1, y1, x2, y2, 1);
        }
      }
      bctx.restore();
    }

    // Ground shadows (crisp stepped pixel ovals!)
    for (const f of this.fighters) {
      drawList.push({
        y: f.y - 100,
        draw: () => {
          const p = project(f.x, f.y, 0);
          const shrink = Math.max(0.35, 1 - f.z / 210);
          fillPixelEllipse(
            bctx,
            p.sx,
            p.groundY,
            16 * p.scale * shrink,
            5.5 * p.scale * shrink,
            `rgba(0,0,0,${f.alive ? 0.44 * shrink : 0.25})`
          );
        },
      });
    }

    // Afterimages (exact matching JUS action silhouette + true form!)
    for (const img of this.afterimages) {
      drawList.push({
        y: img.y - 1,
        draw: () => {
          const p = project(img.x, img.y, img.z);
          const runFrame: 0 | 1 = Math.floor(this.elapsed * 12) % 2 === 0 ? 0 : 1;
          const hd =
            (img.pose === 'air_dash' ? getHdDashSprite(img.id, img.transformed) : null) ??
            (img.pose === 'jump' ? getHdJumpSprite(img.id) : null) ??
            (img.pose === 'attack1' || img.pose === 'attack2' || img.pose === 'uppercut' || img.pose === 'special'
              ? getHdAttackSprite(img.id, img.transformed)
              : null) ??
            (img.pose.startsWith('run') ? getHdRunSprite(img.id, runFrame, img.transformed) : null) ??
            (img.pose === 'charge' ? getHdBeamSprite(img.id, img.transformed) : null) ??
            getHdSprite(img.id, img.transformed);
          if (!hd) return;
          const dw = Math.round(hd.w * p.scale);
          const dh = Math.round(hd.h * p.scale);
          bctx.save();
          bctx.globalAlpha = (img.life / img.maxLife) * 0.36;
          bctx.translate(Math.round(p.sx), Math.round(p.sy));
          bctx.scale(img.facing, 1);
          bctx.drawImage(hd.flashWhite, -Math.round(hd.anchorX * p.scale), -Math.round(hd.anchorY * p.scale), dw, dh);
          bctx.restore();
        },
      });
    }

    // Shadow clones (real Naruto Shunshin dash, jump & Ninja-Run multi-frame HD sprites!)
    for (const c of this.shadowClones) {
      drawList.push({
        y: c.y,
        draw: () => {
          const p = project(c.x, c.y, c.z);
          const runFrame: 0 | 1 = Math.floor(this.elapsed * 13 + c.x * 0.05) % 2 === 0 ? 0 : 1;
          const hd =
            (c.pose === 'air_dash' ? getHdDashSprite('naruto', c.transformed) : null) ??
            (c.z > 6 && c.pose === 'jump' && !c.transformed ? getHdJumpSprite('naruto') : null) ??
            (c.pose.startsWith('run') ? getHdRunSprite('naruto', runFrame, c.transformed) : null) ??
            (c.pose === 'attack2' || c.pose === 'special' ? getHdAttackSprite('naruto', c.transformed) : null) ??
            getHdSprite('naruto', c.transformed);
          if (!hd) return;
          const cs = p.scale * 0.96;
          const dw = hd.w * cs;
          const dh = hd.h * cs;
          bctx.save();
          bctx.globalAlpha = Math.min(0.95, c.life * 3);
          bctx.translate(Math.round(p.sx), Math.round(p.sy));
          bctx.scale(c.facing, 1);
          if (c.pose === 'air_dash' && !getHdDashSprite('naruto', c.transformed)) bctx.rotate(0.22);
          bctx.drawImage(hd.img, -hd.anchorX * cs, -hd.anchorY * cs, dw, dh);
          bctx.restore();
        },
      });
    }

    // Power orbs (crisp pixel energy spheres!)
    for (const orb of this.powerOrbs) {
      drawList.push({
        y: orb.y,
        draw: () => {
          const z = orb.z + Math.sin(orb.bobPhase) * 6;
          const p = project(orb.x, orb.y, z);
          bctx.save();
          bctx.globalCompositeOperation = 'lighter';
          bctx.globalAlpha = 0.42;
          fillPixelCircle(bctx, p.sx, p.sy, 12, '#4ade80');
          bctx.restore();
          drawPixelEnergyOrb(bctx, p.sx, p.sy, 7, '#22c55e', '#fef08a', this.elapsed, true);
        },
      });
    }

    // Fighters
    for (const f of this.fighters) {
      drawList.push({ y: f.y, draw: () => this.drawFighter(bctx, f) });
    }

    // Crisp integer pixel rock chips (zero blurry rotating boxes!)
    for (const d of this.debris) {
      drawList.push({
        y: d.y + 1,
        draw: () => {
          const p = project(d.x, d.y, d.z);
          const sz = Math.max(1, Math.round(d.size));
          const sx = Math.round(p.sx - sz / 2);
          const sy = Math.round(p.sy - sz / 2);
          bctx.fillStyle = '#09090b';
          bctx.fillRect(sx - 1, sy - 1, sz + 2, sz + 2);
          bctx.fillStyle = d.color;
          bctx.fillRect(sx, sy, sz, sz);
        },
      });
    }

    // Projectiles
    for (const proj of this.projectiles) {
      drawList.push({ y: proj.y + 2, draw: () => this.drawProjectile(bctx, proj) });
    }

    // Meteors / Lightning
    for (const h of this.hazards) {
      drawList.push({
        y: h.y + 4,
        draw: () => {
          const ground = project(h.x, h.y, 0);
          if (h.isLightning) {
            bctx.save();
            bctx.globalCompositeOperation = 'lighter';
            bctx.globalAlpha = Math.min(1, h.life * 2.5);
            bctx.fillStyle = h.color;
            bctx.fillRect(Math.round(ground.sx - 16), -80, 32, Math.round(ground.groundY + 86));
            bctx.fillStyle = '#ffffff';
            bctx.fillRect(Math.round(ground.sx - 6), -80, 12, Math.round(ground.groundY + 86));
            bctx.restore();
          } else {
            strokePixelEllipse(bctx, ground.sx, ground.groundY, 22, 8, 2, 'rgba(251,146,60,0.82)');
            const mp = project(h.x, h.y, h.z);
            bctx.fillStyle = '#09090b';
            bctx.fillRect(Math.round(mp.sx - 11), Math.round(mp.sy - 11), 22, 22);
            bctx.fillStyle = '#7c2d12';
            bctx.fillRect(Math.round(mp.sx - 10), Math.round(mp.sy - 10), 20, 20);
            bctx.fillStyle = h.color;
            bctx.fillRect(Math.round(mp.sx - 6), Math.round(mp.sy - 6), 12, 12);
            bctx.fillStyle = '#fef08a';
            bctx.fillRect(Math.round(mp.sx - 3), Math.round(mp.sy - 16), 6, 10);
          }
        },
      });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // Stretching Luffy Gum-Gum rubber arms (crisp pixel-stepped limbs + giant fist!)
    for (const arm of this.elasticArms) {
      const p0 = project(arm.x0, arm.y0, arm.z0);
      const t = arm.life / arm.maxLife;
      const ext = Math.sin(Math.min(1, (1 - t) * 1.45) * Math.PI);
      const tipX = arm.x0 + (arm.tx - arm.x0) * ext;
      const tipZ = arm.z0 + (arm.tz - arm.z0) * ext;
      const p1 = project(tipX, arm.ty, tipZ);
      bctx.save();
      drawPixelLine(bctx, p0.sx, p0.sy, p1.sx, p1.sy, 8, '#09090b');
      drawPixelLine(bctx, p0.sx, p0.sy, p1.sx, p1.sy, 5, arm.flaming ? '#f97316' : '#f0bc90');
      fillPixelCircle(bctx, p1.sx, p1.sy, arm.flaming ? 13 : 10, '#09090b');
      fillPixelCircle(bctx, p1.sx, p1.sy, arm.flaming ? 11 : 8, arm.flaming ? '#f97316' : arm.haki ? '#1e1b2e' : '#f0bc90');
      if (arm.flaming) {
        fillPixelCircle(bctx, p1.sx, p1.sy, 6, '#fef08a');
      }
      bctx.restore();
    }

    // Colossal Gear 5 Bajrang Gun descending fist (Haki coating + swirling Gear 5 cloud halo + lightning!)
    for (const gf of this.giantFists) {
      const gp = project(gf.x, gf.y, 0);
      const fp = project(gf.x, gf.y, gf.z);
      bctx.save();
      fillPixelEllipse(bctx, gp.sx, gp.groundY, 64, 21, 'rgba(0,0,0,0.52)');
      // Swirling white Gear 5 liberation cloud ring wrapping the descending forearm!
      strokePixelEllipse(bctx, fp.sx, fp.sy - 46, 56, 16, 5, '#e2e8f0');
      strokePixelEllipse(bctx, fp.sx, fp.sy - 46, 52, 13, 3, '#ffffff');
      // Colossal Haki-blackened fist body with crimson rim!
      fillPixelCircle(bctx, fp.sx, fp.sy - 26, 50, '#09090b');
      fillPixelCircle(bctx, fp.sx, fp.sy - 26, 44, '#18181b');
      fillPixelCircle(bctx, fp.sx + 4, fp.sy - 30, 32, '#27272a');
      // Glowing crimson Conqueror's Haki knuckle rim
      strokePixelEllipse(bctx, fp.sx, fp.sy - 26, 46, 42, 3, '#dc2626');
      // Red bandana / wristband cuff
      bctx.fillStyle = '#09090b';
      bctx.fillRect(Math.round(fp.sx - 30), Math.round(fp.sy - 15), 60, 14);
      bctx.fillStyle = '#ef4444';
      bctx.fillRect(Math.round(fp.sx - 28), Math.round(fp.sy - 14), 56, 12);
      // Live crackling Haki lightning arcs around the descending giant fist!
      const t = Math.floor(this.elapsed * 22);
      drawSakugaBolt(bctx, fp.sx - 52, fp.sy - 56, fp.sx - 22, fp.sy + 8, 'haki', 3.4, t + 1, 0.94);
      drawSakugaBolt(bctx, fp.sx + 52, fp.sy - 52, fp.sx + 24, fp.sy + 10, 'haki', 3.4, t + 9, 0.94);
      bctx.restore();
    }

    // Sukuna Divine Flame (Fuga) & Sun Halo Dragon towering vertical fire pillars!
    for (const fp of this.firePillars) {
      const p = project(fp.x, fp.y, 0);
      drawFirePillar(bctx, p.sx, p.groundY, fp, this.elapsed);
    }

    // Naruto Rasenshuriken colossal expanding wind-blade vortex domes!
    for (const wd of this.windDomes) {
      const p = project(wd.x, wd.y, wd.z);
      drawWindVortexDome(bctx, p.sx, p.sy, wd, this.elapsed);
    }

    // Sasuke Indra's Arrow / Kirin diagonal sky-piercing Susanoo lightning arrows!
    for (const sa of this.skyArrows) {
      const p0 = project(sa.x0, sa.y0, sa.z0);
      const p1 = project(sa.x1, sa.y1, sa.z1);
      drawSkyArrow(bctx, p0.sx, p0.sy, p1.sx, p1.sy, sa.color, sa.core, Math.max(0, sa.life / sa.maxLife));
    }

    // Saitama Serious Table Flip tumbling inked earth/rock slabs!
    for (const slab of this.rockSlabs) {
      const sp = project(slab.x, slab.y, slab.z);
      drawRockSlab(bctx, sp.sx, sp.sy, slab);
    }

    // Saitama Serious Punch colossal white air-pressure shock cone!
    for (const cone of this.airCones) {
      const cp = project(cone.x, cone.y, cone.z);
      drawSeriousShockCone(bctx, cp.sx, cp.sy, cone, this.elapsed);
    }

    // Tanjiro spinning 360° ukiyo-e Water Wheel / Clear Blue Sky halo auras!
    for (const wa of this.wheelAuras) {
      const owner = this.fighters.find((f) => f.uid === wa.ownerUid && f.alive);
      if (!owner) continue;
      const wp = project(owner.x, owner.y, owner.z + 28);
      drawSpinningWheelAura(
        bctx,
        wp.sx,
        wp.sy,
        wa.radius * wp.scale,
        this.elapsed * wa.spinSpeed * owner.facing,
        wa.ink,
        wa.colorOuter,
        wa.colorMid,
        wa.colorCore,
        Math.max(0, wa.life / wa.maxLife)
      );
    }

    // Gojo Lapse: Blue gravity vortex spheres (pixel-art swirling orb!)
    for (const v of this.vortexes) {
      const p = project(v.x, v.y, v.z);
      const r = 21 + Math.round(Math.sin(this.elapsed * 32) * 3);
      bctx.save();
      bctx.globalCompositeOperation = 'lighter';
      strokePixelEllipse(bctx, p.sx, p.sy, r + 5, r + 5, 2, '#38bdf8');
      drawPixelEnergyOrb(bctx, p.sx, p.sy, r, '#1d4ed8', '#67e8f9', this.elapsed, true);
      bctx.restore();
    }

    // Ink-outlined expanding ground shockwave trenches!
    for (const g of this.groundTrenches) {
      const gp = project(g.x, g.y, 0);
      drawGroundTrench(bctx, gp.sx, gp.groundY, g.radius, g.outerColor, g.innerColor, Math.max(0, g.life / g.maxLife));
    }

    // Directional warp-streak trails linking origin -> destination of EVERY dash/teleport!
    for (const w of this.warpLinks) {
      const p0 = project(w.x0, w.y0, w.z0);
      const p1 = project(w.x1, w.y1, w.z1);
      drawWarpLink(bctx, p0.sx, p0.sy, p1.sx, p1.sy, w.color, w.core, Math.max(0, w.life / w.maxLife));
    }

    // ufotable Demon Slayer / Toei Wano elemental dragon ribbons!
    for (const r of this.ribbons) {
      const p = project(r.x, r.y, r.z);
      const a = Math.max(0, r.life / r.maxLife);
      const st: SakugaStyle = r.style ?? (r.color === '#f97316' ? 'sun' : 'water');
      drawUfotableRibbon(bctx, p.sx, p.sy, r.facing, st, r.phase, a, this.elapsed, r.scale ?? 1.0);
    }

    // Sukuna / Zoro delayed slash cut lines (crisp Bresenham diagonal slashes!)
    for (const c of this.delayedCuts) {
      const p = project(c.x, c.y, c.z);
      const dx = Math.cos(c.angle) * (c.length / 2);
      const dy = Math.sin(c.angle) * (c.length / 2);
      drawPixelLine(
        bctx,
        p.sx - dx,
        p.sy - dy,
        p.sx + dx,
        p.sy + dy,
        c.detonated ? 4 : 1,
        c.detonated ? c.color : 'rgba(255,255,255,0.58)'
      );
      if (c.detonated) {
        drawPixelLine(bctx, p.sx - dx, p.sy - dy, p.sx + dx, p.sy + dy, 1, '#ffffff');
      }
    }

    // Additive-glow Pixel Energy Beams!
    for (const b of this.beams) this.drawBeam(bctx, b);

    // Ink-edged multi-band Sakuga crescent slash waves!
    for (const s of this.slashEffects) {
      const p = project(s.x, s.y, s.z);
      const t = Math.max(0, s.life / s.maxLife);
      drawSakugaSlashWave(
        bctx,
        p.sx,
        p.sy,
        s.radius,
        s.angle - Math.PI * 0.48,
        s.angle + Math.PI * 0.48,
        7,
        s.style ?? 'wind',
        s.facing,
        t
      );
    }

    // Conqueror's Haki & Elemental sky-splitting lightning arcs!
    for (const b of this.hakiBolts) {
      const p0 = project(b.x0, b.y0, b.z0);
      const p1 = project(b.x1, b.y1, b.z1);
      drawSakugaBolt(bctx, p0.sx, p0.sy, p1.sx, p1.sy, b.style, b.thickness, b.seed, Math.max(0, b.life / b.maxLife));
    }

    // Stylized Sakuga embers, water droplets, diamond sparks & Haki ink flecks!
    for (const e of this.embers) {
      const ep = project(e.x, e.y, e.z);
      drawSakugaEmber(bctx, ep.sx, ep.sy, e, ep.scale);
    }

    // Crisp pixel particles + anime 4-point star impact sparks!
    for (const pt of this.particles) {
      const p = project(pt.x, pt.y, pt.z);
      const lifeT = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      bctx.save();
      if (pt.glow) bctx.globalCompositeOperation = 'lighter';
      bctx.globalAlpha = lifeT;
      const sz = Math.max(1, Math.round(pt.size * p.scale));
      if (pt.glow && sz >= 4 && lifeT > 0.35) {
        drawPixelStarBurst(bctx, p.sx, p.sy, sz * 1.9, '#ffffff', pt.color, lifeT > 0.72);
      } else if (pt.glow && sz >= 3) {
        bctx.fillStyle = pt.color;
        const ix = Math.round(p.sx);
        const iy = Math.round(p.sy);
        bctx.fillRect(ix - sz, iy, sz * 2 + 1, 1);
        bctx.fillRect(ix, iy - sz, 1, sz * 2 + 1);
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(ix, iy, 1, 1);
      } else {
        bctx.fillStyle = pt.color;
        bctx.fillRect(Math.round(p.sx - sz / 2), Math.round(p.sy - sz / 2), sz, sz);
      }
      bctx.restore();
    }

    // Floating damage numbers & callouts (off by default to keep fighters unobstructed)
    if (this.showCombatText) {
      for (const t of this.floatingTexts) {
        const p = project(t.x, t.y, t.z);
        bctx.save();
        bctx.globalAlpha = Math.min(1, t.life * 2.2);
        bctx.font = `bold ${Math.round(11 * t.scale)}px "Press Start 2P", monospace`;
        bctx.textAlign = 'center';
        bctx.lineWidth = 3;
        bctx.strokeStyle = '#09090b';
        bctx.strokeText(t.text, Math.round(p.sx), Math.round(p.sy));
        bctx.fillStyle = t.color;
        bctx.fillText(t.text, Math.round(p.sx), Math.round(p.sy));
        bctx.restore();
      }
    }

    bctx.restore(); // end camera transform!

    // 3. Weather foreground + subtle 2.5D foreground parallax framing & vignette
    this.arenaRenderer.drawWeatherForeground(bctx, arena);
    this.arenaRenderer.drawForegroundFraming(bctx, arena, this.camX, this.elapsed);

    // 4. Radial Anime Speed Lines (crisp pixel-snapped lines!)
    if (this.speedLineTimer > 0) {
      bctx.save();
      bctx.globalAlpha = Math.min(0.45, this.speedLineTimer * 0.6);
      bctx.fillStyle = '#ffffff';
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2 + this.elapsed * 10;
        const r0 = 152 + (i % 3) * 22;
        drawPixelLine(
          bctx,
          VIRTUAL_W / 2 + Math.cos(ang) * r0,
          VIRTUAL_H / 2 + Math.sin(ang) * (r0 * 0.6),
          VIRTUAL_W / 2 + Math.cos(ang) * 410,
          VIRTUAL_H / 2 + Math.sin(ang) * 255,
          1
        );
      }
      bctx.restore();
    }

    // 5. High-Speed Vanish Flurry Clash Sphere (pixel-art star bursts & ring!)
    if (this.flurryClash) {
      const fp = project(this.flurryClash.x, this.flurryClash.y, 24);
      const r = 24 + Math.round(Math.sin(this.elapsed * 55) * 5);
      bctx.save();
      bctx.globalCompositeOperation = 'lighter';
      strokePixelEllipse(bctx, fp.sx, fp.sy, r, r, 2, '#fef08a');
      strokePixelEllipse(bctx, fp.sx, fp.sy, r + 6, r + 6, 1, '#38bdf8');
      drawPixelStarBurst(bctx, fp.sx, fp.sy, r * 0.9, '#ffffff', '#fef08a', true);
      fillPixelCircle(bctx, fp.sx, fp.sy, Math.round(r * 0.45), 'rgba(255,255,255,0.48)');
      bctx.restore();
    }

    // 5.5 Anime Ultimate / Transform Diagonal Manga Cut-In Slash Strip!
    if (this.showCombatText && this.cutIn) {
      const c = this.cutIn;
      const prog = 1 - c.timer / c.maxTimer;
      const slideIn = prog < 0.16 ? prog / 0.16 : prog > 0.8 ? (1 - prog) / 0.2 : 1;
      const bandH = Math.round(52 * slideIn);
      const bandY = 76;
      const art = getHdAttackSprite(c.id, c.transformed) ?? getHdSprite(c.id, c.transformed);
      if (bandH > 4) {
        bctx.save();
        bctx.beginPath();
        bctx.moveTo(0, bandY + 12);
        bctx.lineTo(VIRTUAL_W, bandY - 12);
        bctx.lineTo(VIRTUAL_W, bandY - 12 + bandH);
        bctx.lineTo(0, bandY + 12 + bandH);
        bctx.closePath();
        bctx.fillStyle = 'rgba(9, 7, 18, 0.9)';
        bctx.fill();
        bctx.strokeStyle = c.color;
        bctx.lineWidth = 2.5;
        bctx.stroke();
        bctx.clip();

        // Diagonal anime speedlines streaking behind portrait!
        bctx.strokeStyle = c.color;
        bctx.globalAlpha = 0.35;
        bctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const ly = bandY - 10 + i * 7;
          const ox = ((this.elapsed * 900 + i * 90) % (VIRTUAL_W + 180)) - 180;
          bctx.beginPath();
          bctx.moveTo(ox, ly);
          bctx.lineTo(ox + 150, ly - 6);
          bctx.stroke();
        }
        bctx.globalAlpha = 1;

        if (art) {
          const [cx, cy, cw, ch] = art.headCrop;
          const targetH = bandH * 1.45;
          const targetW = (cw / Math.max(1, ch)) * targetH;
          const sx = 120 + (1 - slideIn) * -120;
          bctx.drawImage(
            art.img,
            cx, cy, cw, ch,
            Math.round(sx - targetW / 2),
            Math.round(bandY - bandH * 0.22),
            Math.round(targetW),
            Math.round(targetH)
          );
        }
        bctx.font = 'bold 20px monospace';
        bctx.textAlign = 'left';
        bctx.fillStyle = '#090712';
        bctx.fillText(c.label.toUpperCase(), 202, bandY + bandH * 0.54 + 2);
        bctx.fillStyle = '#ffffff';
        bctx.fillText(c.label.toUpperCase(), 200, bandY + bandH * 0.54);
        bctx.restore();
      }
    }

    // Ichigo Final Getsuga Tenshou (Mugetsu) obsidian darkness sky shroud!
    if (this.mugetsuDarkTimer > 0) {
      bctx.save();
      bctx.globalAlpha = Math.min(0.68, this.mugetsuDarkTimer * 0.72);
      bctx.fillStyle = '#04040a';
      bctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      bctx.restore();
    }

    // 5. Screen-space flash frame!
    if (this.impactFlash > 0) {
      bctx.save();
      bctx.globalAlpha = this.impactFlash;
      bctx.fillStyle = this.impactFlashColor;
      bctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
      bctx.restore();
    }

    // 6. 2-Stage Demon Slayer / One Piece Wano Sakuga Impact Frame!
    if (this.impactFrameTimer > 0) {
      drawSakugaImpactFrame(
        bctx,
        VIRTUAL_W,
        VIRTUAL_H,
        this.impactFrameX,
        this.impactFrameY,
        this.impactFrameInvert,
        this.impactFrameStyle,
        this.elapsed,
        Math.max(0, Math.min(1, this.impactFrameTimer / this.impactFrameMax))
      );
    }

    const dw = this.canvas.width;
    const dh = this.canvas.height;
    this.ctx.save();
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, dw, dh);
    if (this.impactFrameTimer > 0) {
      try {
        this.ctx.filter = this.impactFrameInvert
          ? 'grayscale(100%) contrast(450%) invert(100%)'
          : 'grayscale(100%) contrast(500%)';
      } catch {
        // Older WebViews may reject ctx.filter
      }
    }
    this.ctx.drawImage(this.buffer, 0, 0, dw, dh);
    this.ctx.restore();
  }

  private drawFighter(ctx: CanvasRenderingContext2D, f: FighterEntity): void {
    const p = project(f.x, f.y, f.z);
    const flash = f.hitFlashTimer > 0;

    // Levi taut ODM grapple cables (crisp pixel lines!)
    if (f.def.id === 'levi' && f.odmTimer > 0 && f.alive) {
      const anchor = project(f.odmAnchorX, -STAGE_HALF_Y, f.odmAnchorZ);
      ctx.save();
      drawPixelLine(ctx, p.sx, p.sy - 16, anchor.sx - 18, anchor.sy, 1, 'rgba(226,232,240,0.9)');
      drawPixelLine(ctx, p.sx, p.sy - 16, anchor.sx + 18, anchor.sy, 1, 'rgba(226,232,240,0.9)');
      ctx.restore();
    }

    // Transformed glowing pixel-art flame aura + jagged DBZ lightning flickers!
    if (f.transformed && f.alive) {
      const auraCol = f.def.transform.paletteOverride.aura ?? f.def.palette.aura;
      const coreCol = f.def.transform.paletteOverride.auraCore ?? '#ffffff';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.26;
      drawPixelAuraFlames(ctx, p.sx, p.sy, p.scale, auraCol, coreCol, this.elapsed + f.x * 0.05);
      if (f.def.id === 'goku' || f.def.id === 'vegeta' || f.def.id === 'sasuke') {
        ctx.globalAlpha = 0.78;
        const tick = Math.floor(this.elapsed * 20);
        for (let k = 0; k < 2; k++) {
          const sx = p.sx + Math.sin(tick * 5.7 + k * 3.1) * 16 * p.scale;
          const sy = p.sy - 6 * p.scale;
          const ex = p.sx + Math.cos(tick * 4.3 + k * 2.4) * 19 * p.scale;
          const ey = p.sy - 46 * p.scale;
          drawPixelLightning(ctx, sx, sy, ex, ey, 4, 7, '#fef9c3', 1, tick + k * 13);
        }
      }
      ctx.restore();
    }

    // Naruto towering pixel-art Kurama fox head silhouette when transformed!
    if (f.def.id === 'naruto' && f.transformed && f.alive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3;
      fillPixelCircle(ctx, p.sx, p.sy - 36 * p.scale, 24 * p.scale, '#f97316');
      // Stepped pixel fox ears
      ctx.fillStyle = '#f97316';
      for (const side of [-1, 1]) {
        const bx = Math.round(p.sx + side * 14 * p.scale);
        const by = Math.round(p.sy - 54 * p.scale);
        ctx.fillRect(bx - 6, by, 12, 8);
        ctx.fillRect(bx + side * 2 - 4, by - 9, 8, 9);
        ctx.fillRect(bx + side * 5 - 2, by - 16, 4, 7);
      }
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(p.sx - 10 * p.scale), Math.round(p.sy - 40 * p.scale), 6, 3);
      ctx.fillRect(Math.round(p.sx + 4 * p.scale), Math.round(p.sy - 40 * p.scale), 6, 3);
      ctx.restore();
    }

    // Draw FULL MULTI-FRAME JUS HD PIXEL SPRITE (Peter Coffee / Jump Ultimate Stars fluid animation — 82 sprites!)
    const hd = getHdSprite(f.def.id, f.transformed);
    const inBeamClash = Boolean(
      this.beamClash && (f.uid === this.beamClash.leftUid || f.uid === this.beamClash.rightUid)
    );
    const firingBeam =
      inBeamClash ||
      f.pose === 'charge' ||
      (f.pose === 'special' &&
        (f.activeMove?.kind === 'beam' || this.beams.some((b) => b.ownerUid === f.uid)));
    const isAttack1 = f.pose === 'attack1';
    const isAttackPose = f.pose === 'attack2' || f.pose === 'uppercut' || f.pose === 'special';
    const isDashing = f.pose === 'air_dash' || (f.alive && Math.abs(f.vx) > 205 && !isAttackPose && !firingBeam);
    const isRunning = f.pose.startsWith('run');
    const isAirborne = f.z > 6;
    const isGuarding = f.pose === 'guard' || f.pose === 'block';
    const isHit = f.pose === 'hit';

    // Speed-proportional stride rhythm so slow approaches take heavier steps & full blitzes pump fast!
    const speedMag = Math.hypot(f.vx, f.vy * 0.8);
    const runCadence = 7.2 + Math.min(7.5, speedMag / 28);
    const runPhase = f.animTimer * runCadence + (f.uid.charCodeAt(0) || 0) * 0.37;
    const runFrame: 0 | 1 = Math.floor(runPhase) % 2 === 0 ? 0 : 1;
    const strideSin = Math.sin(runPhase * Math.PI);

    // 4-beat anticipation -> active lunge -> follow-through timing for attack1 jabs!
    const atk1Prog =
      isAttack1 && f.activeMove ? 1 - Math.max(0, f.actionTimer) / Math.max(0.05, f.activeMove.duration) : 0.5;
    const atk1Swinging = isAttack1 && atk1Prog >= 0.24;

    // Pick the exact canon JUS pose sprite in priority order (including transformed run/dash!)
    const beamSprite = firingBeam && f.alive ? getHdBeamSprite(f.def.id, f.transformed) : null;
    const hitSprite = !f.transformed && isHit && f.alive ? getHdHitSprite(f.def.id) : null;
    const guardSprite = !f.transformed && isGuarding && f.alive ? getHdGuardSprite(f.def.id) : null;
    const dashSprite =
      !beamSprite && !hitSprite && !guardSprite && isDashing && f.alive
        ? getHdDashSprite(f.def.id, f.transformed)
        : null;
    const jumpSprite =
      !beamSprite && !hitSprite && !guardSprite && !dashSprite && !isAttackPose && !isAttack1 && isAirborne && !f.transformed && f.alive
        ? getHdJumpSprite(f.def.id)
        : null;
    const runSprite =
      !beamSprite && !hitSprite && !guardSprite && !dashSprite && !jumpSprite && (isRunning || isDashing) && f.alive
        ? getHdRunSprite(f.def.id, runFrame, f.transformed)
        : null;
    const atkSprite =
      !beamSprite && !hitSprite && !guardSprite && (isAttackPose || atk1Swinging) && f.alive
        ? getHdAttackSprite(f.def.id, f.transformed)
        : null;

    const actionSprite = beamSprite ?? hitSprite ?? guardSprite ?? dashSprite ?? jumpSprite ?? runSprite ?? atkSprite;

    if (hd) {
      const active = actionSprite ?? hd;
      const dw = Math.round(active.w * p.scale);
      const dh = Math.round(active.h * p.scale);
      const ax = Math.round(active.anchorX * p.scale);
      const ay = Math.round(active.anchorY * p.scale);

      // Ground pixel dust puffs on running footfalls, dashes, jumps, and knockback skids!
      if (f.alive && f.z <= 3 && (isRunning || isDashing || (isHit && Math.abs(f.vx) > 130))) {
        ctx.save();
        const puffPhase = (runPhase * 0.65) % 1;
        const dir = isHit ? -Math.sign(f.vx || -f.facing) : f.facing;
        const px1 = p.sx - dir * (10 + puffPhase * 22) * p.scale;
        const py1 = p.sy - (2 + puffPhase * 10) * p.scale;
        ctx.globalAlpha = 0.64 * (1 - puffPhase);
        drawPixelDustPuff(
          ctx,
          px1,
          py1,
          (3.2 + puffPhase * 5.2) * p.scale,
          isHit ? '#fbbf24' : '#e2e8f0',
          isHit ? '#fef08a' : '#ffffff'
        );
        ctx.restore();
      }

      // Shunpo / Soru crisp integer wind-shear streaks during high-speed runs & blitz dashes!
      if (f.alive && (isDashing || speedMag > 155)) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = f.transformed ? f.def.transform.paletteOverride.aura ?? '#ffffff' : '#e0f2fe';
        ctx.globalAlpha = isDashing ? 0.62 : 0.34;
        const count = isDashing ? 5 : 3;
        const th = isDashing ? 2 : 1;
        const len = Math.round((isDashing ? 28 : 18) * p.scale);
        for (let k = 0; k < count; k++) {
          const drift = ((this.elapsed * 22 + k * 0.27) % 1) * 14 * p.scale;
          const sx = Math.round(p.sx - f.facing * (10 + k * 8) * p.scale - f.facing * drift);
          const sy = Math.round(p.sy - (10 + k * 11) * p.scale);
          ctx.fillRect(f.facing > 0 ? sx - len : sx, sy, len, th);
        }
        ctx.restore();
      }

      // Whole-silhouette grounded animation kinematics (ZERO ugly waist-slice paper-doll seam!)
      let rot = 0;
      let ox = 0;
      let oy = 0;
      let sx = f.squashX;
      let sy = f.squashY;
      const breathe = Math.sin(this.elapsed * 4.8 + (f.uid.charCodeAt(0) || 0));

      if (!f.alive) {
        rot = -1.48;
        oy = -4 * p.scale;
        sx *= 1.04;
        sy *= 0.96;
      } else if (f.spinTimer > 0) {
        rot = f.spinAngle;
        oy = -dh * 0.42;
      } else if (beamSprite) {
        ox = inBeamClash ? Math.sin(this.elapsed * 55) * 1.8 * p.scale : -2.5 * p.scale;
        sx *= inBeamClash ? 1.03 : 1.0;
        sy *= inBeamClash ? 0.97 : 1.0;
      } else if (isHit) {
        // Crisp knockback jitter; only tilt when launched airborne!
        const kb = Math.min(1, Math.abs(f.vx) / 220);
        ox = Math.round(-5 * p.scale - kb * 3 * p.scale + Math.sin(this.elapsed * 75) * 1.5 * p.scale);
        oy = isAirborne ? Math.round(-2 * p.scale) : 0;
        rot = isAirborne ? -0.28 - kb * 0.2 : 0;
        sx *= 0.96;
        sy *= 1.04;
      } else if (isGuarding) {
        ox = Math.round(-3 * p.scale);
        sx *= 1.04;
        sy *= 0.95;
        rot = 0;
      } else if (dashSprite) {
        // Dedicated horizontal blitz sprite — zero pixel-rotating skew!
        ox = Math.round(5 * p.scale);
        oy = Math.round(-2 * p.scale + Math.sin(this.elapsed * 40) * p.scale);
        rot = 0;
        sx *= 1.06;
        sy *= 0.95;
      } else if (isDashing) {
        // Fighters without a dash PNG yet still commit to a dramatic horizontal blitz lean!
        ox = Math.round(8 * p.scale);
        oy = Math.round(-3 * p.scale);
        rot = 0.22;
        sx *= 1.08;
        sy *= 0.94;
      } else if (isAttackPose) {
        if (f.def.id === 'levi' && atkSprite) {
          ox = Math.round(11 * p.scale);
          oy = Math.round(-8 * p.scale);
          rot = 0;
          sx *= 1.06;
          sy *= 0.95;
        } else if (f.pose === 'uppercut') {
          ox = Math.round(4 * p.scale);
          oy = Math.round(-7 * p.scale);
          rot = 0;
          sx *= 0.94;
          sy *= 1.08;
        } else if (f.pose === 'attack2') {
          ox = Math.round(9 * p.scale);
          rot = 0;
          sx *= 1.08;
          sy *= 0.95;
        } else {
          ox = Math.round(6 * p.scale);
          rot = 0;
          sx *= 1.04;
          sy *= 0.97;
        }
      } else if (isAttack1) {
        if (atk1Swinging) {
          ox = Math.round(8 * p.scale);
          rot = 0;
          sx *= 1.07;
          sy *= 0.95;
        } else {
          // Crisp anticipation crouch before snapping into strike!
          ox = Math.round(-4 * p.scale);
          rot = 0;
          sx *= 1.05;
          sy *= 0.93;
        }
      } else if (isAirborne) {
        // Rising stretch -> apex tuck -> forward dive fall (crisp zero-blur pixel art!)
        rot = jumpSprite ? 0 : f.vz > 45 ? -0.1 : f.vz < -45 ? 0.16 : 0;
        if (f.vz > 45) {
          sx *= 0.94;
          sy *= 1.08;
        } else if (f.vz < -45) {
          sx *= 0.96;
          sy *= 1.04;
        } else {
          sx *= 1.04;
          sy *= 0.96;
        }
      } else if (runSprite) {
        // Grounded pixel-crisp galloping bounce synced directly to stride phase (zero rotation shimmer!)
        const bounce = Math.abs(strideSin);
        oy = -Math.round(bounce * 4.5 * p.scale);
        rot = 0;
        sx *= 1.03 - bounce * 0.04;
        sy *= 0.97 + bounce * 0.05;
      } else if (isRunning) {
        // Fighters awaiting run PNGs still bound cleanly with athletic forward sprint lean!
        const bounce = Math.abs(strideSin);
        ox = 4 * p.scale;
        oy = -bounce * 5.2 * p.scale;
        rot = 0.22 + strideSin * 0.05;
        sx *= 1.05 - bounce * 0.06;
        sy *= 0.94 + bounce * 0.08;
      } else if (f.pose === 'victory') {
        const hop = Math.abs(Math.sin(this.elapsed * 6.5));
        oy = -Math.round(hop * 5.5 * p.scale);
        sx *= 1 - hop * 0.04;
        sy *= 1 + hop * 0.05;
      } else if (f.pose === 'charge') {
        // Tense pixel-crisp power-up stance vibrating with energy!
        ox = Math.round(Math.sin(this.elapsed * 65) * 1.2 * p.scale);
        sx *= 1.05;
        sy *= 0.94;
        rot = 0;
      } else {
        // Razor-sharp grounded fighting-stance breathing (zero sub-pixel rotation shimmer!)
        sx *= 1 - breathe * 0.022;
        sy *= 1 + breathe * 0.028;
        rot = 0;
      }

      // Crisp anime motion-smear silhouette ghost trailing behind strikes & blitzes!
      if (f.alive && ((atkSprite && (isAttackPose || atk1Swinging)) || dashSprite)) {
        ctx.save();
        ctx.translate(Math.round(p.sx + f.facing * (ox - (dashSprite ? 14 : 10) * p.scale)), Math.round(p.sy + oy));
        ctx.scale(f.facing * sx, sy);
        ctx.globalAlpha = dashSprite ? 0.24 : 0.2;
        ctx.drawImage(active.flashWhite, -ax, -ay, dw, dh);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(Math.round(p.sx + f.facing * ox), Math.round(p.sy + oy));
      ctx.scale(f.facing * sx, sy);
      ctx.rotate(rot);
      if (!f.alive) ctx.globalAlpha = 0.72;
      ctx.drawImage(
        flash ? active.flashWhite : active.img,
        -ax,
        -ay + (f.spinTimer > 0 ? active.contentH * p.scale * 0.44 : 0),
        dw,
        dh
      );
      ctx.restore();
    }

    // Dynamic Sakuga ink-edged elemental crescent smear arc on attacks!
    if (f.alive && (f.pose === 'attack2' || f.pose === 'uppercut' || (f.pose === 'attack1' && atk1Swinging))) {
      const fStyle = getFighterSakugaStyle(f.def.id, f.transformed);
      if (f.pose === 'uppercut') {
        drawSakugaSlashWave(ctx, p.sx + f.facing * 12 * p.scale, p.sy - 34 * p.scale, 26 * p.scale, -1.5, 0.35, 5.2, fStyle, f.facing, 0.92);
      } else if (f.pose === 'attack1') {
        drawSakugaSlashWave(ctx, p.sx + f.facing * 11 * p.scale, p.sy - 30 * p.scale, 22 * p.scale, -0.78, 0.58, 4.0, fStyle, f.facing, 0.85);
      } else {
        drawSakugaSlashWave(ctx, p.sx + f.facing * 12 * p.scale, p.sy - 32 * p.scale, 29 * p.scale, -1.02, 0.78, 5.8, fStyle, f.facing, 0.95);
      }
    }
    // Pixel-stepped guard shield arc in front of defending fighter!
    if (f.alive && isGuarding) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawPixelSlashArc(ctx, p.sx + f.facing * 11 * p.scale, p.sy - 32 * p.scale, 18 * p.scale, -1.0, 1.0, 2.2 * p.scale, f.def.accentColor, '#ffffff', f.facing);
      ctx.restore();
    }

    // Anticipation charge VFX (TRUE Gojo Red + Blue convergence for Hollow Purple!)
    if (f.chargeMove && f.chargePhase > 0) {
      const maxP = f.chargeMove.kiCost >= 50 ? 0.42 : 0.25;
      const prog = Math.max(0, Math.min(1, 1 - f.chargePhase / maxP));
      const cx = p.sx + f.facing * (beamSprite ? 18 : 14) * p.scale;
      const cy = p.sy - 28 * p.scale;
      if (f.chargeMove.id === 'hollow_purple') {
        const sep = (1 - prog) * 38 * p.scale;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        // Red (Reversal) + Blue (Lapse) sliding together to form Hollow Purple!
        drawPixelEnergyOrb(ctx, cx - sep, cy, (9 + prog * 4) * p.scale, '#ef4444', '#fecaca', this.elapsed, true);
        drawPixelEnergyOrb(ctx, cx + sep, cy, (9 + prog * 4) * p.scale, '#38bdf8', '#e0f2fe', this.elapsed, true);
        if (prog > 0.55) {
          drawPixelEnergyOrb(ctx, cx, cy, (8 + (prog - 0.55) * 28) * p.scale, '#a855f7', '#ffffff', this.elapsed, true);
          drawSakugaBolt(ctx, cx - sep, cy, cx + sep, cy, 'void', 2.8, Math.floor(this.elapsed * 26), 0.92);
        }
        ctx.restore();
      } else if (f.chargeMove.id === 'final_flash') {
        const r = 10 + Math.sin(this.elapsed * 48) * 3 + prog * 18;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawPixelEnergyOrb(ctx, cx, cy, r, '#facc15', '#ffffff', this.elapsed, true);
        const tk = Math.floor(this.elapsed * 24);
        drawSakugaBolt(ctx, cx - 44 * p.scale, cy - 28 * p.scale, cx, cy, 'ki_gold', 2.8, tk + 1, 0.92);
        drawSakugaBolt(ctx, cx + 44 * p.scale, cy + 20 * p.scale, cx, cy, 'ki_gold', 2.8, tk + 5, 0.92);
        ctx.restore();
      } else {
        const r = 6 + Math.sin(this.elapsed * 42) * 2.5 + prog * 12;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawPixelEnergyOrb(ctx, cx, cy, r, f.chargeMove.color, '#ffffff', this.elapsed, true);
        ctx.restore();
      }
    }

    // Naruto spinning pixel Rasengan in hand during dash!
    if (f.def.id === 'naruto' && f.activeMove?.id === 'rasengan') {
      const rx = p.sx + f.facing * 20 * p.scale;
      const ry = p.sy - 28 * p.scale;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawPixelEnergyOrb(ctx, rx, ry, 10 + Math.sin(this.elapsed * 50) * 2, '#38bdf8', '#e0f2fe', this.elapsed * 2, true);
      ctx.restore();
    }

    // Naruto Truth-Seeking Black Orbs floating behind back when transformed!
    if (f.def.id === 'naruto' && f.transformed && f.alive) {
      for (let i = 0; i < 5; i++) {
        const ang = (i / 4) * Math.PI - Math.PI * 0.95;
        const ox = p.sx + Math.cos(ang) * 22 * p.scale;
        const oy = p.sy - 28 * p.scale + Math.sin(ang) * 14 * p.scale + Math.sin(this.elapsed * 4 + i) * 2;
        fillPixelCircle(ctx, ox, oy, 3, '#09090b');
        ctx.fillStyle = '#52525b';
        ctx.fillRect(Math.round(ox - 1), Math.round(oy - 2), 2, 1);
      }
    }

    // Gojo Infinity distortion ripple / pixel Guard shield!
    if ((f.blockTimer > 0 || f.infinityTimer > 0) && f.alive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      strokePixelEllipse(
        ctx,
        p.sx,
        p.sy - 22 * p.scale,
        24 * p.scale,
        28 * p.scale,
        2,
        f.def.id === 'gojo' ? '#67e8f9' : '#e2e8f0'
      );
      ctx.restore();
    }

    if (f.isPlayerControlled && f.alive) {
      const py = p.sy - 56 * p.scale + Math.round(Math.sin(this.elapsed * 8) * 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(p.sx - 5), Math.round(py), 10, 2);
      ctx.fillRect(Math.round(p.sx - 3), Math.round(py + 2), 6, 2);
      ctx.fillRect(Math.round(p.sx - 1), Math.round(py + 4), 2, 2);
    }

    if (f.alive && this.config.mode === 'royale') {
      const bw = 34;
      const bx = Math.round(p.sx - bw / 2);
      const by = Math.round(p.sy - 54 * p.scale);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = f.transformed ? f.def.transform.bannerAccent : f.def.accentColor;
      ctx.fillRect(bx, by, Math.max(1, Math.round((f.hp / f.maxHp) * bw)), 4);
      ctx.font = 'bold 8px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090b';
      ctx.fillText(f.def.name, p.sx + 1, by - 2);
      ctx.fillStyle = f.transformed ? '#fde047' : '#f8fafc';
      ctx.fillText(f.def.name, p.sx, by - 3);
    }
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, proj: ProjectileEntity): void {
    const p = project(proj.x, proj.y, proj.z);
    const dir = proj.vx >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(Math.round(p.sx), Math.round(p.sy));
    ctx.scale(dir, 1);

    if (proj.kind === 'slash') {
      ctx.globalCompositeOperation = 'lighter';
      drawPixelSlashArc(ctx, -5, 0, proj.radius * 0.95, -Math.PI * 0.46, Math.PI * 0.46, 6, proj.color, proj.secondaryColor, 1);
      // Faint trailing echo crescent
      ctx.globalAlpha = 0.45;
      drawPixelSlashArc(ctx, -11, 0, proj.radius * 0.78, -Math.PI * 0.36, Math.PI * 0.36, 3, proj.color, '#ffffff', 1);
    } else if (proj.kind === 'shuriken') {
      ctx.globalCompositeOperation = 'lighter';
      const spin = Math.floor(this.elapsed * 22) % 2 === 0;
      ctx.fillStyle = proj.color;
      if (spin) {
        ctx.fillRect(-8, -1, 16, 2);
        ctx.fillRect(-1, -8, 2, 16);
      } else {
        drawPixelLine(ctx, -6, -6, 6, 6, 2);
        drawPixelLine(ctx, -6, 6, 6, -6, 2);
      }
      ctx.fillStyle = proj.secondaryColor;
      ctx.fillRect(-2, -2, 5, 5);
    } else if (proj.kind === 'purple') {
      ctx.globalCompositeOperation = 'lighter';
      drawPixelEnergyOrb(ctx, 0, 0, proj.radius, '#a855f7', '#f5d0fe', this.elapsed, true);
      strokePixelEllipse(ctx, 0, 0, proj.radius + 5 + Math.round(Math.sin(this.elapsed * 30) * 3), proj.radius + 5, 2, '#ffffff');
      const tick = Math.floor(this.elapsed * 18);
      drawPixelLightning(ctx, -proj.radius - 4, -4, proj.radius + 4, 4, 4, 5, '#e879f9', 1, tick);
    } else if (proj.kind === 'getsuga_wave') {
      drawGetsugaWave(ctx, proj.radius, Boolean(proj.bankai));
    } else if (proj.kind === 'rasenshuriken_proj') {
      drawRasenshurikenOrb(ctx, proj.radius, this.elapsed);
    } else if (proj.kind === 'fireball') {
      drawGrandFireball(ctx, proj.radius, this.elapsed);
    } else if (proj.kind === 'spear') {
      // Whistling Levi Thunder Spear rocket + trailing wire & smoke plume!
      ctx.fillStyle = 'rgba(226,232,240,0.6)';
      ctx.fillRect(-34, -1, 20, 2);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-15, -4, 30, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-13, -2, 22, 4);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(6, -3, 8, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-16, -2, 5, 4);
    } else if (proj.kind === 'cyclone') {
      drawPhoenixCyclone(ctx, 0, 0, proj.radius, this.elapsed, proj.color, proj.secondaryColor);
    } else if (proj.kind === 'solar_ring') {
      drawSpinningWheelAura(ctx, 0, 0, proj.radius * 0.85, this.elapsed * 22, '#290a04', '#b91c1c', '#f97316', '#fef9c3', 0.95);
    } else if (proj.kind === 'red_pulse') {
      ctx.globalCompositeOperation = 'lighter';
      drawPixelEnergyOrb(ctx, 0, 0, proj.radius, '#dc2626', '#fef2f2', this.elapsed, true);
      strokePixelEllipse(ctx, -4, 0, proj.radius + 6, Math.round(proj.radius * 1.15), 3, '#ef4444');
      strokePixelEllipse(ctx, -12, 0, Math.round(proj.radius * 0.85), Math.round(proj.radius * 1.35), 2, '#fecaca');
    } else if (proj.kind === 'fist') {
      // Blurred rubber-fist punch streak for Luffy Jet Gatling & Saitama Consecutive Punches!
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-26, -3, 24, 6);
      ctx.fillStyle = proj.secondaryColor;
      ctx.fillRect(-24, -2, 18, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-18, -1, 12, 2);
      fillPixelCircle(ctx, 2, 0, Math.max(6, Math.round(proj.radius * 0.82)), '#09090b');
      fillPixelCircle(ctx, 2, 0, Math.max(5, Math.round(proj.radius * 0.68)), proj.color);
      strokePixelEllipse(ctx, 4, 0, proj.radius + 2, proj.radius + 2, 1, '#fef08a');
    } else if (proj.kind === 'arrow') {
      ctx.fillStyle = proj.color;
      ctx.fillRect(-14, -3, 28, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(8, -5, 6, 10);
      ctx.fillRect(14, -2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12, -1, 22, 2);
    } else {
      ctx.globalCompositeOperation = 'lighter';
      // Crisp trailing pixel energy tail
      ctx.fillStyle = proj.color;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(Math.round(-proj.radius * 1.9), -2, Math.round(proj.radius * 1.3), 4);
      ctx.fillRect(Math.round(-proj.radius * 2.5), -1, Math.round(proj.radius * 0.7), 2);
      ctx.globalAlpha = 1;
      drawPixelEnergyOrb(ctx, 0, 0, Math.max(4, proj.radius * 0.78), proj.color, proj.secondaryColor, this.elapsed, true);
    }
    ctx.restore();
  }

  private drawBeam(ctx: CanvasRenderingContext2D, b: BeamEntity): void {
    const start = project(b.x, b.y, b.z);
    const end = project(b.x + b.dir * b.length, b.y, b.z);
    const sx = Math.round(Math.min(start.sx, end.sx));
    const w = Math.max(2, Math.round(Math.abs(end.sx - start.sx)));
    const flicker = Math.round(Math.sin(this.elapsed * 52 + b.id) * 4);
    const h = Math.max(8, Math.round((b.width + flicker) * Math.min(1, b.life * 4)));
    const cy = Math.round(start.sy);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Wide pixel-stepped ambient glow halo
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.34;
    ctx.fillRect(sx, Math.round(cy - h * 0.85), w, Math.round(h * 1.7));
    // Core beam body + jagged stepped edge pulse
    ctx.globalAlpha = 0.92;
    ctx.fillRect(sx, Math.round(cy - h / 2), w, h);
    for (let px = sx; px < sx + w; px += 18) {
      const wave = Math.sin(this.elapsed * 38 + px * 0.08) > 0 ? 2 : -1;
      ctx.fillRect(px, Math.round(cy - h / 2 - wave), 10, h + wave * 2);
    }
    // White-hot inner core
    ctx.fillStyle = b.secondaryColor;
    ctx.globalAlpha = 0.98;
    const coreH = Math.max(3, Math.round(h * 0.46));
    ctx.fillRect(sx, Math.round(cy - coreH / 2), w, coreH);
    // Crisp pixel shockwave rings travelling down the beam + spiral energy helix!
    for (let k = 0; k < 3; k++) {
      const rx = start.sx + b.dir * ((this.elapsed * 420 + k * 90) % Math.max(40, w));
      strokePixelEllipse(ctx, rx, cy, 5, Math.max(6, Math.round(h * 0.68)), 2, '#ffffff');
    }
    const stepX = 12;
    let prevHx = Math.round(start.sx);
    let prevHy = cy;
    for (let off = stepX; off <= w; off += stepX) {
      const hx = Math.round(start.sx + b.dir * off);
      const hy = Math.round(cy + Math.sin(off * 0.14 - this.elapsed * 30) * h * 0.56);
      drawPixelLine(ctx, prevHx, prevHy, hx, hy, 2, '#ffffff');
      prevHx = hx;
      prevHy = hy;
    }
    // Pixel-art origin flare & starburst
    drawPixelEnergyOrb(ctx, start.sx, cy, Math.round(h * 0.7), b.color, '#ffffff', this.elapsed, false);
    drawPixelStarBurst(ctx, start.sx, cy, Math.round(h * 0.95), '#ffffff', b.color, true);
    // Tip explosion burst
    drawPixelEnergyOrb(ctx, end.sx, cy, Math.round(h * 0.82), b.color, '#ffffff', this.elapsed, false);
    drawPixelStarBurst(ctx, end.sx, cy, Math.round(h * 1.15), '#ffffff', b.color, true);
    ctx.restore();
  }
}
