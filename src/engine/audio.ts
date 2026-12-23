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
  private volume = 0.7;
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

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -12;
        this.compressor.knee.value = 16;
        this.compressor.ratio.value = 7;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Stereo arena impulse reverb
        const rate = this.ctx.sampleRate;
        const irLen = Math.floor(rate * 0.9);
        const ir = this.ctx.createBuffer(2, irLen, rate);
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch);
          for (let i = 0; i < irLen; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3.0) * 0.48;
          }
        }
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = ir;
        const send = this.ctx.createGain();
        send.gain.value = 0.24;
        this.reverbNode.connect(send);
        send.connect(this.compressor);
      }

      if (this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }

      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 1.4);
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
          this.buffers.set(key, decoded);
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
      case 'punch_light': this.playHit(false, 0); break;
      case 'punch_heavy': this.playHit(true, 0); break;
      case 'slash': this.playSlash(0, false); break;
      case 'sword_clash': this.playSwordClash(0); break;
      case 'spring': this.playRubberSnap(0); break;
      case 'poof': this.playClonePoof(0); break;
      case 'odm_zip': this.playOdmZip(0); break;
      case 'spin': this.playSample('spin', 0.7, 1.0, 0, 0.25); break;
      case 'teleport': this.playTeleport(0); break;
      case 'beam_charge': this.playBeamCharge(0); break;
      case 'beam': this.playBeam(0); break;
      case 'lightning': this.playChidori(0); break;
      case 'explosion': this.playExplosion(0); break;
      case 'transform': this.playTransform(0); break;
      case 'gong': this.playShrineGong(); break;
      case 'serious_punch': this.playSeriousPunch(0); break;
      case 'ko': this.playKo(); break;
      case 'arrow': this.playSample('arrow', 0.85, 1.0, 0, 0.25); break;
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

  private makeBus(pan = 0, wet = 0.16): GainNode | null {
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
    gainVal = 0.75,
    rate = 1.0,
    pan = 0,
    wet = 0.2,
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
    gainVal = 0.75,
    rate = 1.0,
    pan = 0,
    wet = 0.22,
    maxDur?: number
  ): boolean {
    const buf = this.buffers.get(key);
    if (!buf) return false;
    this.playBuffer(buf, gainVal, rate, pan, wet, maxDur);
    return true;
  }

  private maybeCustom(slot: SfxSlot, pan = 0, gainVal = 0.9): boolean {
    const custom = this.customBuffers.get(slot);
    if (!custom) return false;
    this.playBuffer(custom, gainVal, 0.97 + Math.random() * 0.06, pan, 0.22);
    return true;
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

  public playUiClick(pitch = 620): void {
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(0, 0.08);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, t + 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.07);
    } catch {
      // Never block UI navigation or match start on Web Audio failures
    }
  }

  public playHit(heavy = false, pan = 0): void {
    if (!this.throttle(heavy ? 'hitH' : 'hitL', heavy ? 38 : 26)) return;
    const slot: SfxSlot = heavy ? 'punch_heavy' : 'punch_light';
    if (this.maybeCustom(slot, pan)) return;

    const jit = 0.9 + Math.random() * 0.2;
    const played = heavy
      ? this.playSample(Math.random() > 0.5 ? 'punch_h1' : 'punch_h2', 0.95, jit, pan, 0.28)
      : this.playSample('punch_m1', 0.68, jit + 0.08, pan, 0.14);
    if (heavy) {
      this.playSample('impact_deep', 0.72, 0.96, pan, 0.36);
    } else if (!played) {
      this.playSynthThud(false, pan);
    }
  }

  public playSwordClash(pan = 0): void {
    if (!this.throttle('clash', 80)) return;
    if (this.maybeCustom('sword_clash', pan)) return;
    const ok = this.playSample('sword_clash', 0.95, 0.94 + Math.random() * 0.14, pan, 0.38, 0.8);
    this.playSample(Math.random() > 0.5 ? 'metal_h1' : 'metal_h2', 0.85, 1.05, pan, 0.3);
    if (!ok) this.playSlash(pan, false);
  }

  public playSeriousPunch(pan = 0): void {
    if (this.maybeCustom('serious_punch', pan)) return;
    const s1 = this.playSample('cine_slam', 1.0, 0.92, pan, 0.52);
    this.playSample('sub_drop', 0.95, 0.95, pan, 0.4);
    this.playSample('boom_drop', 0.72, 0.88, pan, 0.48);
    if (!s1) this.playExplosion(pan);
  }

  public playRubberSnap(pan = 0): void {
    if (!this.throttle('rubber', 55)) return;
    if (this.maybeCustom('spring', pan)) return;
    this.playSample('spring', 0.88, 1.25 + Math.random() * 0.22, pan, 0.18, 0.35);
    this.playSample('swish', 0.7, 1.15, pan, 0.14);
  }

  public playSlash(pan = 0, cursed = false): void {
    if (!this.throttle('slash', 38)) return;
    if (this.maybeCustom('slash', pan)) return;
    const rate = cursed ? 0.78 + Math.random() * 0.12 : 0.95 + Math.random() * 0.22;
    this.playSample(cursed ? 'swipe' : 'whoosh', 0.78, rate, pan, 0.2);
    this.playSample(Math.random() > 0.5 ? 'metal_h1' : 'metal_h2', cursed ? 0.58 : 0.72, rate, pan, 0.28);
    if (cursed) this.playSample('whoosh_cuts', 0.52, 0.92, pan, 0.28, 0.55);
  }

  public playWaterWave(pan = 0): void {
    if (!this.throttle('water', 60)) return;
    this.playSample('swish', 0.8, 0.72, pan, 0.32);
    this.playSample('rev_whoosh', 0.65, 1.15, pan, 0.3);
    this.playSlash(pan, false);
  }

  public playFireBurst(pan = 0): void {
    if (!this.throttle('fire', 65)) return;
    this.playSample('boom_hit', 0.82, 1.1, pan, 0.38);
    this.playSample('whoosh', 0.85, 0.62, pan, 0.36);
  }

  public playChidori(pan = 0): void {
    if (this.maybeCustom('lightning', pan)) return;
    this.playSample(Math.random() > 0.5 ? 'lightning1' : 'lightning2', 0.88, 1.15, pan, 0.32, 0.7);
    this.playSample('cine_thunder', 0.72, 1.1, pan, 0.35, 0.85);
    this.playSample('zip_in', 0.78, 1.25, pan, 0.2);
  }

  public playClonePoof(pan = 0): void {
    if (!this.throttle('poof', 45)) return;
    if (this.maybeCustom('poof', pan)) return;
    const ok = this.playSample('poof', 0.95, 0.95 + Math.random() * 0.2, pan, 0.2);
    if (!ok) this.playSynthThud(false, pan);
  }

  public playOdmZip(pan = 0): void {
    if (!this.throttle('odm', 70)) return;
    if (this.maybeCustom('odm_zip', pan)) return;
    this.playSample('zip_in', 0.92, 1.15 + Math.random() * 0.15, pan, 0.2);
    this.playSample('whoosh', 0.72, 1.25, pan, 0.18);
  }

  public playTeleport(pan = 0): void {
    if (!this.throttle('tp', 48)) return;
    if (this.maybeCustom('teleport', pan)) return;
    this.playSample('burst', 0.72, 1.45, pan, 0.2, 0.25);
    this.playSample('swipe', 0.65, 1.35, pan, 0.15);
  }

  public playVoidWarp(pan = 0): void {
    this.playSample('sub_drop', 0.92, 1.1, pan, 0.58);
    this.playSample('magic', 0.82, 0.85, pan, 0.52, 0.9);
    this.playSample('shimmer', 0.62, 0.75, pan, 0.48);
  }

  public playShrineGong(): void {
    if (this.maybeCustom('gong', 0)) return;
    this.playSample(Math.random() > 0.5 ? 'gong1' : 'gong2', 0.95, 0.92, 0, 0.62, 2.2);
    this.playSample('cine_metal', 0.78, 0.82, 0, 0.55);
  }

  public playBlock(pan = 0): void {
    if (!this.throttle('block', 45)) return;
    if (this.maybeCustom('block', pan)) return;
    this.playSample('metal_h1', 0.7, 1.35, pan, 0.18);
  }

  public playDash(pan = 0): void {
    if (!this.throttle('dash', 45)) return;
    this.playSample('whoosh', 0.52, 1.1 + Math.random() * 0.25, pan, 0.12);
  }

  public playProjectile(pan = 0): void {
    if (!this.throttle('proj', 38)) return;
    this.playSample('swish', 0.62, 1.2 + Math.random() * 0.22, pan, 0.16);
  }

  public playBeamCharge(pan = 0): void {
    if (this.maybeCustom('beam_charge', pan)) return;
    this.playSample('riser', 0.88, 1.25, pan, 0.36, 0.9);
    this.playSample('rev_whoosh', 0.75, 1.0, pan, 0.3);
  }

  public playBeam(pan = 0): void {
    if (this.maybeCustom('beam', pan)) return;
    this.playSample('boom_drop', 0.88, 0.95, pan, 0.45);
    this.playSample('cine_thunder', 0.7, 0.82, pan, 0.42, 1.3);

    // Layer detuned sawtooth energy beam roar on top of real bass samples!
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.36);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, t);
      lp.frequency.exponentialRampToValueAtTime(750, t + 1.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      lp.connect(g);
      g.connect(out);
      for (const f of [110, 114, 220]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * 0.9, t);
        o.frequency.linearRampToValueAtTime(f * 1.4, t + 0.14);
        o.frequency.linearRampToValueAtTime(f, t + 1.05);
        o.connect(lp);
        o.start(t);
        o.stop(t + 1.12);
      }
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  public playExplosion(pan = 0): void {
    if (!this.throttle('boom', 60)) return;
    if (this.maybeCustom('explosion', pan)) return;
    const ok = this.playSample('boom_hit', 0.92, 0.92 + Math.random() * 0.16, pan, 0.48);
    this.playSample('impact_heavy', 0.78, 0.88, pan, 0.36);
    if (!ok) this.playSynthThud(true, pan);
  }

  public playTransform(pan = 0): void {
    if (this.maybeCustom('transform', pan)) return;
    this.playSample('cine_drum', 0.95, 0.98, pan, 0.48);
    this.playSample('shimmer', 0.86, 1.0, pan, 0.45);
    this.playSample('burst', 0.85, 0.88, pan, 0.42);
    this.playSample('drum_loud', 0.8, 0.92, pan, 0.32);
  }

  public playKo(): void {
    if (this.maybeCustom('ko', 0)) return;
    this.playSample('cine_slam', 1.0, 0.9, 0, 0.62);
    this.playSample('gong1', 0.88, 0.92, 0, 0.58, 2.2);
    this.playSample('cine_drum', 0.85, 0.85, 0, 0.52);
  }

  public playLightning(pan = 0): void {
    if (!this.throttle('zap', 48)) return;
    this.playSample(Math.random() > 0.5 ? 'lightning1' : 'lightning2', 0.92, 1.0, pan, 0.4, 0.85);
    this.playSample('cine_thunder', 0.78, 1.0, pan, 0.42, 1.0);
  }

  public playVictory(): void {
    this.playSample('shimmer', 0.85, 1.1, 0, 0.52);
    this.playSample('cine_drum', 0.82, 1.05, 0, 0.45);
    this.playSample('drum_loud', 0.75, 1.0, 0, 0.32);
  }

  public playArrow(pan = 0): void {
    this.playSample('arrow', 0.88, 1.0 + Math.random() * 0.14, pan, 0.25);
  }

  private playSynthThud(heavy: boolean, pan = 0): void {
    try {
      const ctx = this.ensureContext();
      const out = this.makeBus(pan, 0.2);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(heavy ? 150 : 210, t);
      sub.frequency.exponentialRampToValueAtTime(34, t + (heavy ? 0.22 : 0.1));
      const g = ctx.createGain();
      g.gain.setValueAtTime(heavy ? 0.8 : 0.45, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      sub.connect(g);
      g.connect(out);
      sub.start(t);
      sub.stop(t + 0.26);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  // Real taiko war-drum + driving anime battle synth BGM!
  private startBgm(): void {
    if (this.bgmTimer !== null) return;
    const bassLine = [110, 110, 130.8, 110, 146.8, 110, 98, 123.47];
    const leadLine = [440, 0, 523.25, 493.88, 587.33, 659.25, 0, 523.25, 440, 0, 392, 440, 587.33, 659.25, 784, 0];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      const ctx = this.ensureContext();
      const out = this.makeBus(0, 0.18);
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      const step = this.bgmStep++;

      // Real taiko war drums!
      if (step % 4 === 0) this.playSample('drum_loud', 0.26, 0.96, -0.1, 0.18, 0.3);
      else if (step % 2 === 0) this.playSample('drum_edge', 0.18, 1.05, 0.15, 0.16, 0.2);

      const bassFreq = bassLine[step % bassLine.length];
      const bass = ctx.createOscillator();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassFreq, t);
      const bf = ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.value = 540;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.08, t);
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
        lg.gain.setValueAtTime(0.025, t);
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
