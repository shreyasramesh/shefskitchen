import { nativeHaptic, type HapticKind } from './native';

/**
 * Warm Acoustic Culinary Foley & Tactile Confirmation Engine (Web Audio API).
 *
 * Uses a master warmth bus (low-shelf body + 3.2kHz low-pass + gentle compressor)
 * and Paul Kellet pink-noise buffers so every tap feels organic, wooden, and warm —
 * never shrill or tinny.
 */
class CulinaryAudioEngine {
  private ctx: AudioContext | null = null;
  private bus: AudioNode | null = null;
  private pinkBuf: AudioBuffer | null = null;
  private timerClipBuf: AudioBuffer | null = null;
  private timerClipLoading: Promise<AudioBuffer | null> | null = null;
  private activeTimerSrc: AudioBufferSourceNode | null = null;
  public enabled = true;
  /** Phones (coarse pointer) get a louder, brighter mix — tiny speakers can't reproduce the low "wood" body */
  private readonly phone =
    typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  private unlocked = false;

  /**
   * Mobile browsers only allow audio after a user gesture, and an AudioContext created or resumed
   * outside one stays silent. Call this from the first pointerdown/touch (see installTapFeedback).
   */
  unlock() {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this.unlocked) {
      // Playing a 1-sample silent buffer inside the gesture fully unlocks audio on Android/iOS
      const b = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = b;
      src.connect(this.ctx.destination);
      src.start(0);
      this.unlocked = true;
    }
  }

  /** Crisp native Android haptics via Capacitor (falls back to navigator.vibrate on mobile web) */
  haptic(pattern: number | number[], kind?: HapticKind) {
    if (!this.enabled) return;
    const inferred: HapticKind =
      kind ??
      (Array.isArray(pattern)
        ? pattern[0] >= 100
          ? 'warning'
          : pattern.length >= 4
            ? 'success'
            : 'medium'
        : pattern <= 10
          ? 'light'
          : pattern <= 20
            ? 'medium'
            : 'heavy');
    nativeHaptic(inferred, pattern);
  }

  /** Classy micro-acoustic tactile detent (Apple/Leica-style damped wood-ceramic tick, zero tonal beep) */
  tap() {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx || !this.bus) return;
    const t = this.ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;

    // 1. Tight 14ms damped physical detent (pitch drops fast so it reads as a tactile click, not a note)
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const startHz = (this.phone ? 460 : 320) * jitter;
    const endHz = (this.phone ? 160 : 105) * jitter;
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.014);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(this.phone ? 0.14 : 0.075, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.022);

    // 2. Crisp 9ms silk-ceramic micro-transient so it's clean and audible on phone speakers
    this.pinkBurst(
      0.009,
      'bandpass',
      (this.phone ? 2900 : 1950) * jitter,
      (this.phone ? 1700 : 1150) * jitter,
      1.9,
      this.phone ? 0.085 : 0.036,
      0
    );
  }

  private loadTimerClip(): Promise<AudioBuffer | null> {
    if (this.timerClipBuf) return Promise.resolve(this.timerClipBuf);
    if (this.timerClipLoading) return this.timerClipLoading;
    this.timerClipLoading = fetch('/assets/audio/timer-tick.mp3')
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(arr => (arr && this.ctx ? this.ctx.decodeAudioData(arr) : null))
      .then(buf => {
        if (buf) this.timerClipBuf = buf;
        return buf;
      })
      .catch(() => null);
    return this.timerClipLoading;
  }

  private ensure() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();

      // Master warmth bus: gentle low-shelf body -> smooth 3.2kHz low-pass -> soft compressor
      const lowShelf = this.ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 240;
      lowShelf.gain.value = 3.5;

      const highRoll = this.ctx.createBiquadFilter();
      highRoll.type = 'lowpass';
      highRoll.frequency.value = this.phone ? 9000 : 7500;
      highRoll.Q.value = 0.6;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 16;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.006;
      comp.release.value = 0.14;

      const masterGain = this.ctx.createGain();
      masterGain.gain.value = this.phone ? 2.1 : 1.05;

      lowShelf.connect(highRoll);
      highRoll.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(this.ctx.destination);
      this.bus = lowShelf;

      // Pre-compute 2.4s of warm pink noise (Paul Kellet 3-pole approximation)
      const len = Math.floor(this.ctx.sampleRate * 2.4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
        b6 = white * 0.115926;
      }
      this.pinkBuf = buf;
      // Warm up custom timer-tick MP3 buffer immediately on first interaction
      void this.loadTimerClip();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /** Warm rosewood marimba / ceramic confirmation pluck */
  private warmPluck(freq: number, dur = 0.24, vol = 0.08, delay = 0) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx || !this.bus) return;
    const t = this.ctx.currentTime + delay;

    // Fundamental sine (warm body)
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.linearRampToValueAtTime(vol, t + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc1.connect(g1);
    g1.connect(this.bus);
    osc1.start(t);
    osc1.stop(t + dur + 0.02);

    // Subtle warm 2nd harmonic (decays faster than fundamental like real wood/ceramic)
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(vol * 0.18, t + 0.005);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.42);
    osc2.connect(g2);
    g2.connect(this.bus);
    osc2.start(t);
    osc2.stop(t + dur * 0.45);

    if (this.phone) {
      // Extra upper partials so the note is audible on a phone speaker (which drops < ~400 Hz)
      const osc3 = this.ctx.createOscillator();
      const g3 = this.ctx.createGain();
      osc3.type = 'triangle';
      osc3.frequency.setValueAtTime(freq < 600 ? freq * 3 : freq * 1.5, t);
      g3.gain.setValueAtTime(0.0001, t);
      g3.gain.linearRampToValueAtTime(vol * 0.55, t + 0.006);
      g3.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.6);
      osc3.connect(g3);
      g3.connect(this.bus);
      osc3.start(t);
      osc3.stop(t + dur * 0.65);
    }
  }

  /** Warm low wooden thud / percussive body */
  private woodyThump(startHz: number, endHz: number, dur = 0.075, vol = 0.16, delay = 0) {
    if (!this.ctx || !this.bus) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), t + dur * 0.85);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(t);
    osc.stop(t + dur + 0.015);
    if (this.phone) this.warmPluck(Math.min(1400, startHz * 4), dur * 0.9, vol * 0.45, delay);
  }

  /** Smooth filtered pink-noise texture burst (organic sizzle, pour, whisk, shake) */
  private pinkBurst(
    dur: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    Q: number,
    vol: number,
    delay = 0
  ) {
    if (!this.ctx || !this.bus || !this.pinkBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.Q.value = Q;
    flt.frequency.setValueAtTime(freqStart, t);
    if (freqEnd && freqEnd !== freqStart) {
      flt.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.035, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.bus);
    src.start(t, Math.random() * 0.35);
    src.stop(t + dur + 0.03);
  }

  playAction(actionKey: string, streak = 1) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx || !this.bus) return;
    const t0 = this.ctx.currentTime;

    switch (actionKey) {
      case 'tadka': {
        // Rapid crackling mustard seeds & curry leaves popping in hot ghee (2x length)
        this.haptic([10, 22, 10, 22, 14]);
        this.pinkBurst(0.84, 'bandpass', 2200, 3800, 1.2, 0.20, 0);
        [0.03, 0.11, 0.19, 0.28, 0.37, 0.46, 0.56, 0.65, 0.74].forEach((d, idx) => {
          const f = 2600 + ((idx * 537) % 2400);
          this.pinkBurst(0.045, 'bandpass', f, f * 0.6, 3.2, 0.22, d);
        });
        break;
      }

      case 'flame': {
        // Deep cast-iron pan sear & rich oil sizzle (2x length)
        this.haptic(24);
        this.woodyThump(135, 65, 0.14, 0.15, 0);
        this.pinkBurst(1.0, 'bandpass', 1400, 3200, 0.9, 0.26, 0.02);
        this.pinkBurst(0.62, 'highpass', 3600, 2800, 0.7, 0.12, 0.08);
        break;
      }

      case 'pressure': {
        // Classic Indian pressure cooker rising steam whistle (2x length)
        this.haptic([18, 25, 36]);
        this.pinkBurst(1.1, 'highpass', 2800, 4800, 1.0, 0.22, 0);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1480, t0 + 0.04);
        osc.frequency.exponentialRampToValueAtTime(2240, t0 + 0.42);
        osc.frequency.exponentialRampToValueAtTime(1820, t0 + 1.02);
        g.gain.setValueAtTime(0.0001, t0 + 0.04);
        g.gain.linearRampToValueAtTime(0.10, t0 + 0.22);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.08);
        osc.connect(g);
        g.connect(this.bus);
        osc.start(t0 + 0.04);
        osc.stop(t0 + 1.12);
        break;
      }

      case 'simmer': {
        // Heavy pot bubbling bloop-bloop-bloop (2x length)
        this.haptic([12, 32, 12]);
        this.pinkBurst(0.92, 'lowpass', 900, 560, 0.9, 0.10, 0);
        [0.03, 0.16, 0.29, 0.42, 0.56, 0.69, 0.80].forEach((d, i) => {
          if (!this.ctx || !this.bus) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          const f = 220 + (i % 3) * 75 + (i % 4) * 20;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t0 + d);
          osc.frequency.exponentialRampToValueAtTime(f * 1.9, t0 + d + 0.11);
          g.gain.setValueAtTime(0.0001, t0 + d);
          g.gain.linearRampToValueAtTime(0.14, t0 + d + 0.024);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.13);
          osc.connect(g);
          g.connect(this.bus);
          osc.start(t0 + d);
          osc.stop(t0 + d + 0.15);
        });
        break;
      }

      case 'blend': {
        // Mixer-grinder / blender harmonic motor rev with blade pulse (2x length)
        this.haptic(42);
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(125, t0);
        osc.frequency.exponentialRampToValueAtTime(290, t0 + 0.32);
        osc.frequency.exponentialRampToValueAtTime(175, t0 + 0.92);
        osc2.frequency.setValueAtTime(250, t0);
        osc2.frequency.exponentialRampToValueAtTime(580, t0 + 0.32);
        osc2.frequency.exponentialRampToValueAtTime(350, t0 + 0.92);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(650, t0);
        flt.frequency.exponentialRampToValueAtTime(1400, t0 + 0.36);
        flt.frequency.exponentialRampToValueAtTime(600, t0 + 0.92);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.14, t0 + 0.10);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.96);
        osc.connect(flt);
        osc2.connect(flt);
        flt.connect(g);
        g.connect(this.bus);
        osc.start(t0);
        osc2.start(t0);
        osc.stop(t0 + 1.0);
        osc2.stop(t0 + 1.0);
        this.pinkBurst(0.84, 'bandpass', 1100, 750, 1.2, 0.13, 0.04);
        break;
      }

      case 'knife': {
        // Crisp chef-knife wooden cutting-board chops (2x length)
        this.haptic([12, 42, 12, 42, 14]);
        [0, 0.14, 0.28, 0.42, 0.56].forEach((d, idx) => {
          this.woodyThump(235 + (idx % 3) * 18, 95, 0.075, 0.24, d);
          this.pinkBurst(0.042, 'bandpass', 2200 + idx * 140, 1100, 1.8, 0.18, d);
        });
        break;
      }

      case 'bake': {
        // Warm oven door thud + dry convection crackle + lingering oven ding (2x length)
        this.haptic([24, 50, 14]);
        this.woodyThump(128, 56, 0.18, 0.24, 0);
        this.pinkBurst(0.56, 'bandpass', 1400, 700, 1.0, 0.14, 0.08);
        this.warmPluck(1567.98, 0.68, 0.075, 0.26);
        break;
      }

      case 'smoke': {
        // Deep charcoal dhungar ember snap + smoky whoosh (2x length)
        this.haptic([22, 35, 16]);
        this.pinkBurst(0.96, 'lowpass', 720, 260, 0.8, 0.22, 0);
        [0.08, 0.24, 0.44, 0.64, 0.80].forEach((d, idx) => {
          this.pinkBurst(0.035, 'highpass', 3200 + idx * 320, 1800, 2.5, 0.20, d);
        });
        break;
      }

      case 'mix': {
        // Ceramic bowl wooden-spoon stir swoosh + soft rim clink (2x length)
        this.haptic([14, 30, 10]);
        this.pinkBurst(0.30, 'bandpass', 520, 1250, 1.8, 0.18, 0);
        this.pinkBurst(0.30, 'bandpass', 1250, 560, 1.8, 0.16, 0.28);
        this.pinkBurst(0.28, 'bandpass', 560, 1180, 1.8, 0.15, 0.56);
        this.warmPluck(987.77, 0.22, 0.06, 0.68);
        break;
      }

      case 'whisk': {
        // Fast metallic wire-whisk aeration arcs (2x length)
        this.haptic([8, 22, 8, 22, 8, 22, 10]);
        [0, 0.10, 0.20, 0.30, 0.40, 0.50, 0.60].forEach((d, idx) => {
          this.pinkBurst(0.10, 'bandpass', idx % 2 ? 1500 : 2800, idx % 2 ? 2900 : 1400, 2.4, 0.18, d);
        });
        break;
      }

      case 'knead': {
        // Soft weighted dough palm thump-pat-pat on flour board (2x length)
        this.haptic([24, 55, 18]);
        this.woodyThump(118, 48, 0.15, 0.28, 0);
        this.woodyThump(132, 54, 0.14, 0.22, 0.24);
        this.woodyThump(122, 50, 0.15, 0.24, 0.48);
        this.pinkBurst(0.10, 'lowpass', 650, 320, 0.9, 0.12, 0.02);
        break;
      }

      case 'pour': {
        // Rising liquid glug-glug pour (2x length)
        this.haptic([12, 28, 12]);
        this.pinkBurst(0.76, 'bandpass', 480, 1550, 2.2, 0.22, 0);
        [0.08, 0.24, 0.40, 0.56].forEach((d, i) => {
          this.warmPluck(380 + i * 105, 0.18, 0.075, d);
        });
        break;
      }

      case 'strainer': {
        // Bright colander water rinse splash & cascade (2x length)
        this.haptic(16);
        this.pinkBurst(0.88, 'highpass', 1800, 3600, 0.8, 0.22, 0);
        this.pinkBurst(0.60, 'bandpass', 3200, 1200, 1.4, 0.16, 0.16);
        break;
      }

      case 'rest': {
        // Calm warm resonant singing-bowl fifth (2x length)
        this.haptic(12);
        this.warmPluck(392.0, 1.04, 0.095, 0);
        this.warmPluck(587.33, 1.12, 0.08, 0.14);
        break;
      }

      case 'chill': {
        // Crisp frosty crystal bell sparkle (2x length)
        this.haptic([10, 28, 10]);
        this.warmPluck(1318.5, 0.48, 0.075, 0);
        this.warmPluck(1760.0, 0.52, 0.07, 0.13);
        this.warmPluck(2093.0, 0.64, 0.065, 0.26);
        break;
      }

      case 'sifter': {
        // Feather-light fine flour sifter shake (2x length)
        this.haptic([8, 28, 8]);
        [0, 0.15, 0.30, 0.45, 0.60].forEach(d => {
          this.pinkBurst(0.11, 'highpass', 3400, 5200, 1.5, 0.15, d);
        });
        break;
      }

      case 'glaze': {
        // Silky warm caramel/syrup drizzle swirl (2x length)
        this.haptic(16);
        this.pinkBurst(0.64, 'bandpass', 620, 1180, 2.2, 0.16, 0);
        this.warmPluck(659.25, 0.52, 0.07, 0.16);
        this.warmPluck(783.99, 0.60, 0.065, 0.32);
        break;
      }

      case 'pastryPrep': {
        // Wooden rolling pin roll + neat tap (2x length)
        this.haptic([14, 36, 12]);
        this.pinkBurst(0.44, 'lowpass', 580, 420, 1.1, 0.16, 0);
        this.woodyThump(195, 88, 0.11, 0.20, 0.32);
        this.woodyThump(210, 94, 0.10, 0.18, 0.50);
        break;
      }

      case 'shaker': {
        // Crisp ice-in-tin cocktail shaker chika-chika-chika (2x length)
        this.haptic([10, 24, 10, 24, 14]);
        [0, 0.14, 0.28, 0.42, 0.56, 0.70].forEach((d, idx) => {
          this.pinkBurst(0.11, 'bandpass', idx % 2 ? 2200 : 3400, 1600, 1.9, 0.24, d);
          this.woodyThump(300 + (idx % 3) * 20, 150, 0.055, 0.08, d);
        });
        break;
      }

      case 'muddler': {
        // Wooden muddler herb crush thud (2x length)
        this.haptic([20, 45, 20]);
        [0, 0.22, 0.44].forEach((d, idx) => {
          this.woodyThump(180 + idx * 14, 72, 0.12, 0.26, d);
          this.pinkBurst(0.09, 'bandpass', 1400, 800, 1.5, 0.15, d + 0.02);
        });
        break;
      }

      case 'ice': {
        // Ice cubes clinking into a glass (2x length)
        this.haptic([10, 35, 10]);
        this.warmPluck(1568.0, 0.44, 0.085, 0);
        this.warmPluck(1975.5, 0.52, 0.08, 0.16);
        this.warmPluck(1760.0, 0.48, 0.07, 0.32);
        this.pinkBurst(0.06, 'highpass', 3800, 2400, 2.0, 0.12, 0.02);
        break;
      }

      case 'jigger': {
        // Crisp stainless jigger precision measure pour (2x length)
        this.haptic(12);
        this.warmPluck(1174.66, 0.32, 0.07, 0);
        this.pinkBurst(0.42, 'bandpass', 1100, 2100, 2.2, 0.16, 0.10);
        break;
      }

      case 'cocktail': {
        // Bright crystal coupe glass clink (2x length)
        this.haptic([12, 24, 16]);
        this.warmPluck(1046.5, 0.76, 0.085, 0);
        this.warmPluck(1567.98, 0.84, 0.075, 0.10);
        break;
      }

      case 'cake': {
        // Sweet patisserie celesta Major-7th sparkle (2x length)
        this.haptic([14, 24, 20]);
        [523.25, 659.25, 783.99, 987.77].forEach((f, i) => this.warmPluck(f, 0.72, 0.07, i * 0.10));
        break;
      }

      case 'serve':
      default: {
        // Warm ceramic plate set-down + joyful marimba triad (2x length)
        this.haptic([14, 24, 22]);
        this.woodyThump(260, 140, 0.08, 0.10, 0);
        this.warmPluck(392.0, 0.72, 0.085, 0.04);
        this.warmPluck(523.25, 0.80, 0.09, 0.16);
        this.warmPluck(659.25, 0.88, 0.08, 0.28);
        break;
      }
    }

    // Subtle rising streak confirmation note after the action foley
    const scale = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const note = scale[Math.min(Math.max(0, streak - 1), scale.length - 1)];
    this.warmPluck(note, 0.38, 0.045, 0.50);
  }

  stepDone(streak: number) {
    this.haptic(18);
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.warmPluck(scale[Math.min(Math.max(0, streak - 1), scale.length - 1)], 0.24, 0.085, 0);
  }

  undo() {
    this.haptic(10);
    this.warmPluck(246.94, 0.16, 0.065, 0);
    this.warmPluck(196.0, 0.18, 0.055, 0.05);
  }

  locked() {
    this.haptic([12, 40, 12]);
    // Soft polite wooden double-knock
    this.woodyThump(155, 92, 0.065, 0.13, 0);
    this.woodyThump(132, 82, 0.07, 0.10, 0.075);
  }

  mergeUnlock() {
    this.haptic([15, 30, 25]);
    [261.63, 329.63, 392.0, 523.25].forEach((f, i) => this.warmPluck(f, 0.40, 0.075, i * 0.055));
  }

  dishComplete() {
    this.haptic([30, 50, 30, 50, 60]);
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, i) => this.warmPluck(f, 0.54, 0.08, i * 0.065));
  }

  /** Play the real uploaded mechanical kitchen-timer sound for exactly 1.5 seconds with smooth fade-out */
  private playTimerBuffer(buf: AudioBuffer) {
    if (!this.enabled || !this.ctx) return;
    if (this.activeTimerSrc) {
      try {
        this.activeTimerSrc.stop();
      } catch {
        // already stopped
      }
      this.activeTimerSrc = null;
    }
    const dur = Math.min(1.5, buf.duration);
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.85, t);
    g.gain.setValueAtTime(0.85, t + Math.max(0.05, dur - 0.14));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(t, 0, dur);
    src.onended = () => {
      if (this.activeTimerSrc === src) this.activeTimerSrc = null;
    };
    this.activeTimerSrc = src;
  }

  timerStart() {
    if (!this.enabled) return;
    this.haptic(25);
    this.ensure();
    if (!this.ctx) return;
    if (this.timerClipBuf) {
      this.playTimerBuffer(this.timerClipBuf);
    } else {
      void this.loadTimerClip().then(buf => {
        if (buf) this.playTimerBuffer(buf);
      });
    }
  }

  timerDone() {
    this.haptic([220, 120, 220, 120, 220]);
    [523.25, 659.25, 523.25, 659.25].forEach((f, i) => this.warmPluck(f, 0.28, 0.085, i * 0.15));
  }

  /** Weighted tactile bass-click detent for serving-size stepper (+ slightly brighter, − slightly deeper) */
  hazeScrub(dir: 'up' | 'down' = 'up') {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx || !this.bus) return;
    this.haptic(8);
    const startHz = dir === 'up' ? 168 : 138;
    const endHz = dir === 'up' ? 66 : 52;
    const clickHz = dir === 'up' ? 1150 : 880;
    // Deep warm bass thump
    this.woodyThump(startHz, endHz, 0.068, 0.22, 0);
    // Tight 14ms damped tactile click transient
    this.pinkBurst(0.016, 'bandpass', clickHz, clickHz * 0.65, 2.2, 0.075, 0);
  }
}

export const sound = new CulinaryAudioEngine();

/**
 * Card-scoped tap feedback: any pointer press unlocks audio (required on mobile),
 * while the subtle tactile tap sound plays ONLY for interactive controls inside a
 * recipe card ([data-card-sound]). Elements inside [data-rich-sound] (the cooking
 * grid, the servings stepper) already play their own richer sounds.
 */
export function installTapFeedback() {
  if (typeof document === 'undefined') return () => {};
  const SELECTOR = 'button, a[href], [role="button"], [role="tab"], [role="link"], summary, input[type="checkbox"], label';
  const onPointerDown = (e: PointerEvent) => {
    sound.unlock();
    const target = e.target as Element | null;
    const el = target?.closest?.(SELECTOR) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (!el.closest('[data-card-sound]')) return;
    if (el.closest('[data-rich-sound]')) return;
    sound.tap();
    sound.haptic(8);
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') sound.unlock();
  };
  document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    document.removeEventListener('pointerdown', onPointerDown, { capture: true } as EventListenerOptions);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
