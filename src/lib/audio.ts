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

  /** Vibration (Android Chrome & most Chromium browsers; silently ignored elsewhere, e.g. iOS) */
  haptic(pattern: number | number[]) {
    if (!this.enabled) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* not supported */
    }
  }

  /** Short, crisp UI tap — audible on phone speakers */
  tap() {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx || !this.bus) return;
    this.warmPluck(this.phone ? 1320 : 880, 0.07, this.phone ? 0.09 : 0.035, 0);
    this.pinkBurst(0.018, 'bandpass', 2400, 1800, 2.4, this.phone ? 0.11 : 0.05, 0);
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
      highRoll.frequency.value = this.phone ? 7000 : 3200;
      highRoll.Q.value = 0.6;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.008;
      comp.release.value = 0.14;

      const masterGain = this.ctx.createGain();
      masterGain.gain.value = this.phone ? 1.9 : 0.88;

      lowShelf.connect(highRoll);
      highRoll.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(this.ctx.destination);
      this.bus = lowShelf;

      // Pre-compute 1.2s of warm pink noise (Paul Kellet 3-pole approximation)
      const len = Math.floor(this.ctx.sampleRate * 1.2);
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

    if (actionKey === 'shaker' || actionKey === 'muddler') {
      // Soft rhythmic damped shaker / wooden muddle (warm mid-band pink noise)
      [0, 0.115, 0.23].forEach((d, idx) => {
        this.pinkBurst(0.085, 'bandpass', idx % 2 ? 1550 : 2100, 1250, 1.6, 0.14, d);
        this.woodyThump(260 + idx * 18, 130, 0.045, 0.06, d);
      });
    } else if (actionKey === 'cocktail' || actionKey === 'ice' || actionKey === 'jigger') {
      // Delicate warm crystal chime (an octave warmer than piercing glass)
      this.warmPluck(1046.5, 0.28, 0.055, 0);
      this.warmPluck(1318.5, 0.32, 0.045, 0.065);
    } else if (actionKey === 'bake') {
      // Cozy muffled oven-door thud + warm air bloom
      this.woodyThump(140, 68, 0.09, 0.16, 0);
      this.pinkBurst(0.32, 'lowpass', 900, 420, 0.8, 0.09, 0.04);
    } else if (actionKey === 'flame' || actionKey === 'tadka') {
      // Warm cast-iron pan sizzle (rounded pink noise, zero harsh hiss)
      this.woodyThump(150, 78, 0.06, 0.08, 0);
      this.pinkBurst(0.42, 'bandpass', 1200, 2100, 1.1, 0.15, 0.01);
      [0.06, 0.15, 0.25].forEach(d =>
        this.pinkBurst(0.035, 'bandpass', 1800 + Math.random() * 600, 1100, 2.2, 0.09, d)
      );
    } else if (actionKey === 'knife' || actionKey === 'pastryPrep') {
      // Warm end-grain wooden cutting-board double chop
      [0, 0.11].forEach((d, idx) => {
        this.woodyThump(210 + idx * 14, 92, 0.058, 0.18, d);
        this.pinkBurst(0.032, 'bandpass', 1100, 750, 1.5, 0.07, d);
      });
    } else if (actionKey === 'mix' || actionKey === 'whisk' || actionKey === 'sifter') {
      // Smooth ceramic bowl whisking swoosh
      [0, 0.14].forEach(d => this.pinkBurst(0.14, 'bandpass', 480, 1150, 1.8, 0.13, d));
      this.warmPluck(587.33, 0.12, 0.035, 0.12);
    } else if (actionKey === 'blend') {
      // Smooth warm low-passed motor purr (no harsh sawtooth buzz)
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, t0);
      osc.frequency.exponentialRampToValueAtTime(195, t0 + 0.18);
      osc.frequency.exponentialRampToValueAtTime(145, t0 + 0.42);
      flt.type = 'lowpass';
      flt.frequency.value = 460;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.44);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.bus);
      osc.start(t0);
      osc.stop(t0 + 0.46);
      this.pinkBurst(0.36, 'lowpass', 720, 480, 1.0, 0.08, 0.02);
    } else if (actionKey === 'simmer' || actionKey === 'rest' || actionKey === 'chill') {
      // Cozy heavy-pot gentle bubbles
      this.pinkBurst(0.34, 'lowpass', 820, 520, 0.9, 0.06, 0);
      [0.03, 0.14, 0.25].forEach((d, i) => {
        if (!this.ctx || !this.bus) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = 190 + i * 55;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0 + d);
        osc.frequency.exponentialRampToValueAtTime(f * 1.55, t0 + d + 0.065);
        g.gain.setValueAtTime(0.0001, t0 + d);
        g.gain.linearRampToValueAtTime(0.085, t0 + d + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.075);
        osc.connect(g);
        g.connect(this.bus);
        osc.start(t0 + d);
        osc.stop(t0 + d + 0.085);
      });
    } else if (actionKey === 'pour' || actionKey === 'strainer' || actionKey === 'glaze') {
      // Warm liquid pour + gentle soft droplets
      this.pinkBurst(0.36, 'bandpass', 420, 1080, 2.0, 0.13, 0);
      this.warmPluck(440, 0.12, 0.04, 0.10);
      this.warmPluck(523.25, 0.14, 0.04, 0.22);
    } else if (actionKey === 'serve' || actionKey === 'cake') {
      // Warm welcoming marimba chord
      this.warmPluck(392.0, 0.38, 0.07, 0);
      this.warmPluck(523.25, 0.42, 0.075, 0.06);
      this.warmPluck(659.25, 0.46, 0.065, 0.12);
    }

    // Warm rosewood pentatonic confirmation note (C4–C5 range, never piercing)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const note = scale[Math.min(Math.max(0, streak - 1), scale.length - 1)];
    this.warmPluck(note, 0.24, 0.075, 0.08);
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
 * Global tap feedback: every button / link / tab press unlocks audio (required on mobile),
 * plays a crisp tap and a light vibration. Elements inside [data-rich-sound] (the cooking grid,
 * the servings stepper) have their own richer sounds, so they only unlock audio.
 */
export function installTapFeedback() {
  if (typeof document === 'undefined') return () => {};
  const SELECTOR = 'button, a[href], [role="button"], [role="tab"], [role="link"], summary, input[type="checkbox"], label';
  const onPointerDown = (e: PointerEvent) => {
    sound.unlock();
    const target = e.target as Element | null;
    const el = target?.closest?.(SELECTOR) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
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
