export type SfxSlot =
  | 'punch_light'
  | 'punch_heavy'
  | 'slash'
  | 'sword_clash'
  | 'explosion'
  | 'beam_charge'
  | 'beam'
  | 'lightning'
  | 'poof'
  | 'spring'
  | 'odm_zip'
  | 'spin'
  | 'teleport'
  | 'gong'
  | 'transform'
  | 'serious_punch'
  | 'ko'
  | 'arrow'
  | 'block';

const SAMPLE_FILES: Record<string, string> = {
  punch_h1: '/sfx/hit-punch-heavy-1.wav',
  punch_h2: '/sfx/hit-punch-heavy-2.wav',
  punch_m1: '/sfx/hit-punch-medium-1.wav',
  impact_deep: '/sfx/impact-deep-hard.wav',
  impact_heavy: '/sfx/impact-heavy-hard.wav',
  impact_hits: '/sfx/impact-hits.mp3',
  metal_h1: '/sfx/hit-metal-heavy-1.wav',
  metal_h2: '/sfx/hit-metal-heavy-2.wav',
  sword_clash: '/sfx/sword-clash.mp3',
  swipe: '/sfx/swipe-fast-firm.wav',
  swish: '/sfx/swish-hard.wav',
  whoosh: '/sfx/whoosh-fast-hard.wav',
  whoosh_cuts: '/sfx/whoosh-cuts.mp3',
  zip_in: '/sfx/zip-in-hard.wav',
  poof: '/sfx/appear-poof.wav',
  burst: '/sfx/appear-burst.wav',
  spring: '/sfx/move-spring.wav',
  spin: '/sfx/move-spin.wav',
  riser: '/sfx/riser-1s-strong.wav',
  rev_whoosh: '/sfx/reverse-whoosh-short-strong.wav',
  shimmer: '/sfx/shimmer-medium-bright.wav',
  magic: '/sfx/magic-textures.mp3',
  boom_drop: '/sfx/boom-drop-strong.wav',
  boom_hit: '/sfx/boom-hit-strong.wav',
  sub_drop: '/sfx/bass-sub-drop-medium.wav',
  cine_slam: '/sfx/cinematic-slam-massive.wav',
  cine_drum: '/sfx/cinematic-drum-massive.wav',
  cine_metal: '/sfx/cinematic-metal-massive.wav',
  cine_thunder: '/sfx/cinematic-thunder-massive.wav',
  lightning1: '/sfx/lightning-1.mp3',
  lightning2: '/sfx/lightning-2.mp3',
  gong1: '/sfx/gong-1.mp3',
  gong2: '/sfx/gong-2.mp3',
  drum_loud: '/sfx/drum-center-loud.mp3',
  drum_edge: '/sfx/drum-edge-loud.mp3',
  arrow: '/sfx/arrow.mp3',
};

export const SFX_SLOT_LABELS: Array<{ slot: SfxSlot; label: string }> = [
  { slot: 'punch_light', label: 'Light Hit' },
  { slot: 'punch_heavy', label: 'Heavy Punch' },
  { slot: 'slash', label: 'Katana Slash' },
  { slot: 'sword_clash', label: 'Blade Clash' },
  { slot: 'spring', label: 'Rubber Snap' },
  { slot: 'poof', label: 'Clone Poof' },
  { slot: 'odm_zip', label: 'ODM Zip' },
  { slot: 'teleport', label: 'Flash Step / IT' },
  { slot: 'beam_charge', label: 'Ki Charge' },
  { slot: 'beam', label: 'Beam Roar' },
  { slot: 'lightning', label: 'Lightning / Chidori' },
  { slot: 'explosion', label: 'Explosion' },
  { slot: 'transform', label: 'Awakening / Domain' },
  { slot: 'gong', label: 'Shrine Gong' },
  { slot: 'serious_punch', label: 'Serious Punch' },
  { slot: 'ko', label: 'K.O. Finisher' },
];

/**
 * Peak-normalize every loaded sample to 0.92 and trim dead leading silence so
 * every punch, slash, clash, boom, riser, and zip lands instantly & hits hard!
 * (Raw CC0 WAVs measured -11 to -18 dBFS peak with up to 392ms leading air.)
 */
function masterSample(ctx: AudioContext, buf: AudioBuffer): AudioBuffer {
  const chs = buf.numberOfChannels;
  const len = buf.length;
  if (len === 0 || chs === 0) return buf;

  let peak = 0;
  for (let c = 0; c < chs; c++) {
    const data = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const a = Math.abs(data[i]);
      if (a > peak) peak = a;
    }
  }
  if (peak < 0.0005) return buf;

  // Trim leading silence below 4% of peak (leaving a tiny 1ms safety cushion)
  const thr = peak * 0.04;
  let start = 0;
  outer: for (let i = 0; i < len; i++) {
    for (let c = 0; c < chs; c++) {
      if (Math.abs(buf.getChannelData(c)[i]) >= thr) {
        start = Math.max(0, i - Math.floor(buf.sampleRate * 0.001));
        break outer;
      }
    }
  }
  // Never trim too close to the end of ultra-short files
  if (len - start < Math.floor(buf.sampleRate * 0.02)) start = 0;

  const outLen = len - start;
  const out = ctx.createBuffer(chs, outLen, buf.sampleRate);
  const gain = Math.min(6.0, 0.92 / peak);
  for (let c = 0; c < chs; c++) {
    const src = buf.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < outLen; i++) {
      // Soft clip so boosted transients stay crisp and punchy without harsh digital clipping
      const s = src[start + i] * gain;
      dst[i] = Math.tanh(s * 1.15) * 0.94;
    }
  }
  return out;
}

class AnimeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private customBuffers = new Map<SfxSlot, AudioBuffer>();
  private loadingStarted = false;
  private loadedCount = 0;

  private muted = false;
  private volume = 0.85;
  private bgmEnabled = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private lastPlayed = new Map<string, number>();

  public getSampleStatus(): { loaded: number; total: number } {
    return { loaded: this.loadedCount, total: Object.keys(SAMPLE_FILES).length };
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        // Crisp punchy arcade bus limiter (preserves attack transients instead of squashing them!)
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -8;
        this.compressor.knee.value = 10;
        this.compressor.ratio.value = 4;
        this.compressor.attack.value = 0.002;
        this.compressor.release.value = 0.085;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Tight short arena slap reverb (0.34s steep decay — punchy, never muddy!)
        const rate = this.ctx.sampleRate;
        const irLen = Math.floor(rate * 0.34);
        const ir = this.ctx.createBuffer(2, irLen, rate);
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch);
          for (let i = 0; i < irLen; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 4.4) * 0.36;
          }
        }
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = ir;
        const send = this.ctx.createGain();
        send.gain.value = 0.14;
        this.reverbNode.connect(send);
        send.connect(this.compressor);
      }

      if (this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }

      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;
      }

      if (!this.loadingStarted) {
        this.loadingStarted = true;
        void this.preloadAllSamples();
      }

      return this.ctx;
    } catch {
      return null;
    }
  }

  private async preloadAllSamples(): Promise<void> {
    const entries = Object.entries(SAMPLE_FILES);
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arr.slice(0));
          this.buffers.set(key, masterSample(this.ctx, decoded));
          this.loadedCount++;
        } catch {
          // Safe fallback to synth layer
        }
      })
    );
  }

  public async setCustomSample(slot: SfxSlot, file: File): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      const arr = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.customBuffers.set(slot, decoded);
      this.previewSlot(slot);
      return true;
    } catch {
      return false;
    }
  }

  public clearCustomSample(slot: SfxSlot): void {
    this.customBuffers.delete(slot);
  }

  public hasCustomSample(slot: SfxSlot): boolean {
    return this.customBuffers.has(slot);
  }

  public previewSlot(slot: SfxSlot): void {
    this.unlock();
    switch (slot) {
      case 'punch_light': this.playHit(false, 0, 1); break;
      case 'punch_heavy': this.playHit(true, 0, 4); break;
      case 'slash': this.playSlash(0, false); break;
      case 'sword_clash': this.playSwordClash(0); break;
      case 'spring': this.playRubberSnap(0); break;
      case 'poof': this.playClonePoof(0); break;
      case 'odm_zip': this.playOdmZip(0); break;
      case 'spin': this.playSample('spin', 0.85, 1.0, 0, 0.1); break;
      case 'teleport': this.playTeleport(0); break;
      case 'beam_charge': this.playBeamCharge(0); break;
      case 'beam': this.playBeam(0); break;
      case 'lightning': this.playChidori(0); break;
      case 'explosion': this.playExplosion(0); break;
      case 'transform': this.playTransform(0); break;
      case 'gong': this.playShrineGong(); break;
      case 'serious_punch': this.playSeriousPunch(0); break;
      case 'ko': this.playKo(); break;
      case 'arrow': this.playArrow(0); break;
      case 'block': this.playBlock(0); break;
    }
  }

  private throttle(key: string, minGapMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private makeBus(pan = 0, wet = 0.08): GainNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return null;
    const g = ctx.createGain();
    g.gain.value = 1;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      g.connect(panner);
      panner.connect(this.compressor);
      if (wet > 0 && this.reverbNode) {
        const send = ctx.createGain();
        send.gain.value = wet;
        panner.connect(send);
        send.connect(this.reverbNode);
      }
    } else {
      g.connect(this.compressor);
    }
    return g;
  }

  private playBuffer(
    buf: AudioBuffer,
    gainVal = 0.78,
    rate = 1.0,
    pan = 0,
    wet = 0.08,
    maxDur?: number
  ): void {
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, wet);
      if (!ctx || !out) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = gainVal;
      src.connect(g);
      g.connect(out);
      src.start(ctx.currentTime, 0, maxDur);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  private playSample(
    key: string,
    gainVal = 0.78,
    rate = 1.0,
    pan = 0,
    wet = 0.08,
    maxDur?: number
  ): boolean {
    const buf = this.buffers.get(key);
    if (!buf) return false;
    this.playBuffer(buf, gainVal, rate, pan, wet, maxDur);
    return true;
  }

  private maybeCustom(slot: SfxSlot, pan = 0, gainVal = 0.92): boolean {
    const custom = this.customBuffers.get(slot);
    if (!custom) return false;
    this.playBuffer(custom, gainVal, 0.97 + Math.random() * 0.06, pan, 0.1);
    return true;
  }

  /** Tight arcade slap/crack transient layered on hits so every strike cuts through! */
  private playArcadeSnap(heavy: boolean, pan = 0, combo = 1): void {
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.04);
      if (!ctx || !out || !this.noiseBuffer) return;
      const t = ctx.currentTime;
      const pitchBoost = 1 + Math.min(8, Math.max(0, combo - 1)) * 0.055;

      // 1. Sub-bass chest punch drop
      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime((heavy ? 185 : 225) * pitchBoost, t);
      sub.frequency.exponentialRampToValueAtTime(heavy ? 36 : 58, t + (heavy ? 0.16 : 0.075));
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(heavy ? 0.62 : 0.34, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.17 : 0.085));
      sub.connect(sg);
      sg.connect(out);
      sub.start(t);
      sub.stop(t + (heavy ? 0.18 : 0.095));

      // 2. High-mid filtered noise whip crack (Street Fighter / DBFZ crunch!)
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((heavy ? 2400 : 3200) * pitchBoost, t);
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.38 : 0.24, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.065 : 0.036));
      n.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      n.start(t, Math.random() * 0.12, heavy ? 0.07 : 0.04);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stopBgm();
    else if (this.bgmEnabled) this.startBgm();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain) this.masterGain.gain.value = this.volume;
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (enabled && !this.muted) this.startBgm();
    else this.stopBgm();
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public playUiClick(pitch = 660): void {
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(0, 0.04);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.5, t + 0.035);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.06);
    } catch {
      // Never block UI navigation or match start on Web Audio failures
    }
  }

  public playHit(heavy = false, pan = 0, combo = 1): void {
    if (!this.throttle(heavy ? 'hitH' : 'hitL', heavy ? 32 : 24)) return;
    const slot: SfxSlot = heavy ? 'punch_heavy' : 'punch_light';
    if (this.maybeCustom(slot, pan)) return;

    const climb = Math.min(0.42, Math.max(0, combo - 1) * 0.045);
    const rate = (heavy ? 0.94 : 1.02) + climb + (Math.random() - 0.5) * 0.08;
    // Always fire crisp arcade snap + normalized real punch sample together!
    this.playArcadeSnap(heavy, pan, combo);
    if (heavy) {
      this.playSample(Math.random() > 0.5 ? 'punch_h1' : 'punch_h2', 0.85, rate, pan, 0.12, 0.45);
      this.playSample('impact_heavy', 0.62, 0.96 + climb * 0.3, pan, 0.14, 0.35);
    } else {
      this.playSample('punch_m1', 0.68, rate, pan, 0.06, 0.25);
    }
  }

  public playSwordClash(pan = 0): void {
    if (!this.throttle('clash', 65)) return;
    if (this.maybeCustom('sword_clash', pan)) return;
    this.playSample('sword_clash', 0.88, 1.0 + (Math.random() - 0.5) * 0.12, pan, 0.18, 0.65);
    this.playSample(Math.random() > 0.5 ? 'metal_h1' : 'metal_h2', 0.72, 1.12, pan, 0.14, 0.32);
    // Crisp high anime steel ring transient!
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.14);
      if (ctx && out) {
        const t = ctx.currentTime;
        for (const freq of [1480, 2220]) {
          const o = ctx.createOscillator();
          o.type = 'square';
          o.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 60, t);
          o.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.16);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.08, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          o.connect(g);
          g.connect(out);
          o.start(t);
          o.stop(t + 0.19);
        }
      }
    } catch {
      // ignore
    }
  }

  public playWallBounce(pan = 0): void {
    if (!this.throttle('wallb', 70)) return;
    this.playArcadeSnap(true, pan, 1);
    this.playSample('impact_deep', 0.82, 0.88, pan, 0.16, 0.45);
    this.playSample('boom_hit', 0.48, 1.15, pan, 0.12, 0.3);
  }

  public playSeriousPunch(pan = 0): void {
    if (this.maybeCustom('serious_punch', pan)) return;
    this.playArcadeSnap(true, pan, 1);
    this.playSample('cine_slam', 0.95, 0.96, pan, 0.24, 1.8);
    this.playSample('sub_drop', 0.85, 0.95, pan, 0.18, 1.4);
    this.playSample('boom_drop', 0.65, 0.9, pan, 0.22, 1.6);
  }

  public playRubberSnap(pan = 0): void {
    if (!this.throttle('rubber', 50)) return;
    if (this.maybeCustom('spring', pan)) return;
    this.playSample('spring', 0.85, 1.28 + Math.random() * 0.2, pan, 0.08, 0.3);
    this.playSample('swish', 0.62, 1.2, pan, 0.06, 0.2);
  }

  public playSlash(pan = 0, cursed = false): void {
    if (!this.throttle('slash', 32)) return;
    if (this.maybeCustom('slash', pan)) return;
    const rate = cursed ? 0.86 + Math.random() * 0.12 : 1.05 + Math.random() * 0.2;
    this.playSample(cursed ? 'swipe' : 'whoosh', 0.72, rate, pan, 0.08, 0.25);
    this.playSample(Math.random() > 0.5 ? 'metal_h1' : 'metal_h2', cursed ? 0.5 : 0.62, rate + 0.1, pan, 0.1, 0.22);
  }

  public playWaterWave(pan = 0): void {
    if (!this.throttle('water', 55)) return;
    this.playSample('swish', 0.78, 0.85, pan, 0.14, 0.3);
    this.playSlash(pan, false);
  }

  public playFireBurst(pan = 0): void {
    if (!this.throttle('fire', 55)) return;
    this.playSample('boom_hit', 0.78, 1.15, pan, 0.16, 0.55);
    this.playSample('whoosh', 0.7, 0.7, pan, 0.12, 0.35);
  }

  public playChidori(pan = 0): void {
    if (this.maybeCustom('lightning', pan)) return;
    this.playSample(Math.random() > 0.5 ? 'lightning1' : 'lightning2', 0.82, 1.2, pan, 0.14, 0.6);
    this.playSample('zip_in', 0.76, 1.28, pan, 0.08, 0.28);
  }

  public playClonePoof(pan = 0): void {
    if (!this.throttle('poof', 40)) return;
    if (this.maybeCustom('poof', pan)) return;
    this.playSample('poof', 0.88, 1.02 + Math.random() * 0.18, pan, 0.08, 0.45);
  }

  public playOdmZip(pan = 0): void {
    if (!this.throttle('odm', 65)) return;
    if (this.maybeCustom('odm_zip', pan)) return;
    this.playSample('zip_in', 0.86, 1.2 + Math.random() * 0.14, pan, 0.08, 0.25);
    this.playSample('whoosh', 0.62, 1.32, pan, 0.06, 0.2);
  }

  public playTeleport(pan = 0): void {
    if (!this.throttle('tp', 42)) return;
    if (this.maybeCustom('teleport', pan)) return;
    // Iconic instant DBZ IT snap!
    this.playSample('burst', 0.68, 1.55, pan, 0.06, 0.18);
    this.playSample('swipe', 0.72, 1.5, pan, 0.05, 0.14);
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.04);
      if (ctx && out) {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(1600, t);
        o.frequency.exponentialRampToValueAtTime(340, t + 0.055);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        o.connect(g);
        g.connect(out);
        o.start(t);
        o.stop(t + 0.065);
      }
    } catch {
      // ignore
    }
  }

  public playVoidWarp(pan = 0): void {
    this.playSample('sub_drop', 0.88, 1.08, pan, 0.24, 1.2);
    this.playSample('magic', 0.76, 0.92, pan, 0.22, 0.8);
    this.playSample('shimmer', 0.56, 0.82, pan, 0.2, 0.7);
  }

  public playShrineGong(): void {
    if (this.maybeCustom('gong', 0)) return;
    this.playSample(Math.random() > 0.5 ? 'gong1' : 'gong2', 0.9, 0.95, 0, 0.28, 2.0);
    this.playSample('cine_metal', 0.66, 0.88, 0, 0.24, 1.6);
  }

  public playBlock(pan = 0): void {
    if (!this.throttle('block', 38)) return;
    if (this.maybeCustom('block', pan)) return;
    this.playSample('metal_h1', 0.74, 1.4, pan, 0.08, 0.16);
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.08);
      if (ctx && out) {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.setValueAtTime(1180, t);
        o.frequency.exponentialRampToValueAtTime(840, t + 0.08);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        o.connect(g);
        g.connect(out);
        o.start(t);
        o.stop(t + 0.1);
      }
    } catch {
      // ignore
    }
  }

  public playDash(pan = 0): void {
    if (!this.throttle('dash', 40)) return;
    this.playSample('whoosh', 0.62, 1.24 + Math.random() * 0.2, pan, 0.06, 0.2);
  }

  public playProjectile(pan = 0): void {
    if (!this.throttle('proj', 34)) return;
    this.playSample('swish', 0.65, 1.28 + Math.random() * 0.22, pan, 0.07, 0.18);
  }

  public playBeamCharge(pan = 0): void {
    if (this.maybeCustom('beam_charge', pan)) return;
    this.playSample('riser', 0.78, 1.35, pan, 0.14, 0.6);
    // Immediate rising anime energy whine (zero wait!)
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.12);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      for (const f0 of [240, 360]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f0 * 3.1, t + 0.42);
        const lp = ctx.createBiquadFilter();
        lp.type = 'bandpass';
        lp.frequency.setValueAtTime(f0 * 2, t);
        lp.frequency.exponentialRampToValueAtTime(f0 * 5, t + 0.42);
        lp.Q.value = 2.0;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.02, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.36);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        o.connect(lp);
        lp.connect(g);
        g.connect(out);
        o.start(t);
        o.stop(t + 0.45);
      }
    } catch {
      // ignore
    }
  }

  public playBeam(pan = 0): void {
    if (this.maybeCustom('beam', pan)) return;
    this.playSample('boom_drop', 0.85, 1.0, pan, 0.2, 1.3);
    this.playSample('cine_thunder', 0.58, 0.9, pan, 0.18, 1.1);

    // Bright aggressive energy roar sweeping cleanly without drowning in mud!
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.16);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4800, t);
      lp.frequency.exponentialRampToValueAtTime(1350, t + 1.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(0.26, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.08);
      lp.connect(g);
      g.connect(out);
      for (const f of [110, 165, 224]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * 0.95, t);
        o.frequency.linearRampToValueAtTime(f * 1.45, t + 0.1);
        o.frequency.linearRampToValueAtTime(f * 1.05, t + 1.05);
        o.connect(lp);
        o.start(t);
        o.stop(t + 1.1);
      }
    } catch {
      // ignore
    }
  }

  public playExplosion(pan = 0): void {
    if (!this.throttle('boom', 50)) return;
    if (this.maybeCustom('explosion', pan)) return;
    this.playArcadeSnap(true, pan, 1);
    this.playSample('boom_hit', 0.88, 0.98 + Math.random() * 0.14, pan, 0.2, 0.85);
    this.playSample('impact_deep', 0.65, 0.9, pan, 0.16, 0.6);
  }

  public playTransform(pan = 0): void {
    if (this.maybeCustom('transform', pan)) return;
    this.playSample('cine_drum', 0.88, 1.02, pan, 0.22, 1.2);
    this.playSample('shimmer', 0.78, 1.08, pan, 0.2, 0.9);
    this.playSample('burst', 0.82, 0.96, pan, 0.16, 0.65);
    this.playSample('drum_loud', 0.72, 0.96, pan, 0.14, 0.5);
  }

  public playKo(): void {
    if (this.maybeCustom('ko', 0)) return;
    this.playArcadeSnap(true, 0, 1);
    this.playSample('cine_slam', 0.95, 0.92, 0, 0.28, 2.0);
    this.playSample('gong1', 0.82, 0.95, 0, 0.26, 2.0);
    this.playSample('sub_drop', 0.78, 0.92, 0, 0.2, 1.5);
  }

  public playLightning(pan = 0): void {
    if (!this.throttle('zap', 42)) return;
    this.playSample(Math.random() > 0.5 ? 'lightning1' : 'lightning2', 0.82, 1.08, pan, 0.16, 0.7);
    this.playSample('cine_thunder', 0.62, 1.05, pan, 0.16, 0.85);
  }

  public playVictory(): void {
    this.playSample('shimmer', 0.82, 1.15, 0, 0.24, 1.1);
    this.playSample('cine_drum', 0.76, 1.08, 0, 0.2, 1.0);
    this.playSample('drum_loud', 0.72, 1.04, 0, 0.14, 0.6);
  }

  public playArrow(pan = 0): void {
    this.playSample('arrow', 0.85, 1.04 + Math.random() * 0.12, pan, 0.1, 0.45);
  }

  // Real taiko war-drum + driving anime battle synth BGM!
  private startBgm(): void {
    if (this.bgmTimer !== null) return;
    const bassLine = [110, 110, 130.8, 110, 146.8, 110, 98, 123.47];
    const leadLine = [440, 0, 523.25, 493.88, 587.33, 659.25, 0, 523.25, 440, 0, 392, 440, 587.33, 659.25, 784, 0];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      const ctx = this.ensureContext();
      const out = this.makeBus(0, 0.08);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const step = this.bgmStep++;

      if (step % 4 === 0) this.playSample('drum_loud', 0.28, 0.96, -0.1, 0.08, 0.28);
      else if (step % 2 === 0) this.playSample('drum_edge', 0.18, 1.06, 0.15, 0.06, 0.18);

      const bassFreq = bassLine[step % bassLine.length];
      const bass = ctx.createOscillator();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassFreq, t);
      const bf = ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.value = 680;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.09, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(out);
      bass.start(t);
      bass.stop(t + 0.14);

      const leadFreq = leadLine[step % leadLine.length];
      if (leadFreq > 0) {
        const lead = ctx.createOscillator();
        lead.type = 'square';
        lead.frequency.setValueAtTime(leadFreq, t);
        const lg = ctx.createGain();
        lg.gain.setValueAtTime(0.03, t);
        lg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        lead.connect(lg);
        lg.connect(out);
        lead.start(t);
        lead.stop(t + 0.13);
      }
    }, 150);
  }

  private stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audio = new AnimeAudioEngine();
