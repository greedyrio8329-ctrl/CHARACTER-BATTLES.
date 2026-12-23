export type FighterId =
  | 'goku'
  | 'naruto'
  | 'luffy'
  | 'ichigo'
  | 'gojo'
  | 'sukuna'
  | 'saitama'
  | 'tanjiro'
  | 'levi'
  | 'zoro'
  | 'vegeta'
  | 'sasuke';

export type ArenaId =
  | 'floating_dojo'
  | 'tournament_ring'
  | 'shibuya_night'
  | 'volcanic_rift'
  | 'infinite_void';

export type GameMode = 'duel' | 'royale' | 'tournament' | 'records';

export type AppScreen = 'select' | 'battle' | 'bracket';

export type BalanceMode = 'lore' | 'balanced';

export type MoveKind =
  | 'melee'
  | 'rapid'
  | 'dash'
  | 'projectile'
  | 'beam'
  | 'aoe'
  | 'domain'
  | 'vortex'
  | 'strike_target'
  | 'uppercut'
  | 'shield';

export interface MoveDef {
  id: string;
  name: string;
  kind: MoveKind;
  damage: number;
  range: number;
  depthRange: number;
  cooldown: number;
  kiCost: number;
  kiGain: number;
  color: string;
  secondaryColor: string;
  knockback: number;
  launchZ: number;
  duration: number;
  projectiles?: number;
  beamWidth?: number;
  callout?: string;
}

export interface HairStyle {
  type:
    | 'spiky_goku'
    | 'spiky_naruto'
    | 'straw_hat'
    | 'spiky_ichigo'
    | 'spiky_gojo'
    | 'spiky_sukuna'
    | 'bald'
    | 'hanafuda_tanjiro'
    | 'undercut_levi'
    | 'short_zoro'
    | 'flame_vegeta'
    | 'spiky_sasuke';
  base: string;
  highlight: string;
  shadow: string;
}

export interface PaletteConfig {
  skin: string;
  skinShadow: string;
  outfitMain: string;
  outfitSecondary: string;
  outfitShadow: string;
  accent: string;
  beltOrTrim: string;
  boots: string;
  eyes: string;
  aura: string;
  auraCore: string;
  outline: string;
  hair: HairStyle;
  accessory?:
    | 'headband'
    | 'blindfold'
    | 'cape'
    | 'scarf'
    | 'haori_check'
    | 'tattoos'
    | 'armor'
    | 'cloak_high'
    | 'straw_hat'
    | 'sash';
  weapon?:
    | 'none'
    | 'big_sword'
    | 'katana_water'
    | 'dual_blades'
    | 'triple_katana'
    | 'energy_fist';
}

export interface FighterStats {
  hp: number;
  attack: number;
  speed: number;
  defense: number;
  powerRating: number; // display 0-100
}

export interface TransformConfig {
  name: string;
  shortName: string;
  callout: string;
  bannerBg: string;
  bannerAccent: string;
  atkMult: number;
  speedMult: number;
  defMult: number;
  healPct: number;
  domainOverlay?: 'void' | 'shrine' | 'solar' | 'asura' | 'storm' | 'gold' | 'gear5';
  paletteOverride: Partial<PaletteConfig> & {
    hairBase?: string;
    hairHighlight?: string;
    hairShadow?: string;
    aura?: string;
    auraCore?: string;
    eyes?: string;
    weaponGlow?: string;
  };
}

export interface FighterDef {
  id: FighterId;
  name: string;
  epithet: string;
  anime: string;
  accentColor: string;
  secondaryColor: string;
  loreStats: FighterStats;
  balancedStats: FighterStats;
  fightingStyle: 'rushdown' | 'beam_zoner' | 'swordsman' | 'trickster' | 'juggernaut';
  palette: PaletteConfig;
  transform: TransformConfig;
  moves: {
    basic: MoveDef;
    heavy: MoveDef;
    special: MoveDef;
    ultimate: MoveDef;
  };
  winQuote: string;
}

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  accentColor: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizonGlow: string;
  platformTop: string;
  platformTileAlt: string;
  platformBorder: string;
  platformFace: string;
  platformFaceDark: string;
  propColor: string;
  weather: 'petals' | 'none' | 'rain' | 'embers' | 'stars';
  ambientTint: string;
}

export type SpritePose =
  | 'idle0'
  | 'idle1'
  | 'run0'
  | 'run1'
  | 'run2'
  | 'run3'
  | 'attack1'
  | 'attack2'
  | 'special'
  | 'charge'
  | 'air_dash'
  | 'uppercut'
  | 'guard'
  | 'victory'
  | 'hit'
  | 'block'
  | 'jump'
  | 'ko';

export interface HudFighterSnapshot {
  uid: string;
  id: FighterId;
  name: string;
  hp: number;
  maxHp: number;
  ghostHp: number;
  ki: number;
  maxKi: number;
  transformed: boolean;
  transformName: string;
  alive: boolean;
  kills: number;
  damageDealt: number;
  combo: number;
  accentColor: string;
  roundWins: number;
  isPlayerControlled: boolean;
}

export interface LogEntry {
  id: number;
  time: number;
  text: string;
  color: string;
  kind: 'info' | 'hit' | 'special' | 'transform' | 'ko' | 'twist' | 'clash';
}

export interface BannerState {
  title: string;
  subtitle: string;
  bg: string;
  accent: string;
  fighterId?: FighterId;
  timer: number;
  maxTimer: number;
}

export interface BattleHudSnapshot {
  mode: 'duel' | 'royale' | 'tournament';
  arenaId: ArenaId;
  fighters: HudFighterSnapshot[];
  round: number;
  roundsToWin: number;
  timer: number;
  paused: boolean;
  speed: number;
  suddenDeath: boolean;
  ringShrink: number;
  manualControl: boolean;
  beamClash: {
    active: boolean;
    leftName: string;
    rightName: string;
    leftColor: string;
    rightColor: string;
    balance: number; // 0 = left winning, 1 = right winning
  } | null;
  banner: BannerState | null;
  winnerUid: string | null;
  winnerId: FighterId | null;
  winnerName: string | null;
  matchFinished: boolean;
  phase: 'intro' | 'fight' | 'round_end' | 'match_end';
  logs: LogEntry[];
}

export interface MatchConfig {
  mode: 'duel' | 'royale' | 'tournament';
  arenaId: ArenaId;
  fighterIds: FighterId[];
  roundsToWin: number;
  balanceMode: BalanceMode;
  autoTransform: boolean;
  ringHazard: boolean;
  manualControlP1: boolean;
  tournamentMatchId?: string;
}

export interface BattleResultSummary {
  mode: 'duel' | 'royale' | 'tournament';
  arenaId: ArenaId;
  winnerId: FighterId;
  participants: Array<{
    id: FighterId;
    kills: number;
    damageDealt: number;
    transformed: boolean;
    won: boolean;
  }>;
  duration: number;
  decidedByJudge: boolean;
  tournamentMatchId?: string;
  timestamp: number;
}

export interface FighterRecord {
  wins: number;
  losses: number;
  kos: number;
  damageDealt: number;
  royaleWins: number;
  tournamentWins: number;
}

export interface StoredStats {
  records: Record<FighterId, FighterRecord>;
  history: BattleResultSummary[];
}

export interface BracketMatch {
  id: string;
  roundIndex: number; // 0 = QF/SF, etc.
  slotIndex: number;
  fighterA: FighterId | null;
  fighterB: FighterId | null;
  winner: FighterId | null;
  decidedByJudge: boolean;
  nextMatchId: string | null;
  nextSlot: 'A' | 'B' | null;
}

export interface TournamentState {
  size: 4 | 8;
  arenaId: ArenaId;
  balanceMode: BalanceMode;
  matches: BracketMatch[];
  champion: FighterId | null;
  createdAt: number;
}

export type TwistAction =
  | 'meteor_shower'
  | 'power_orb'
  | 'force_awaken_all'
  | 'force_awaken_p1'
  | 'force_awaken_p2'
  | 'lightning_smite'
  | 'sudden_death'
  | 'heal_all';
