// Procedural Web Audio soundtrack engine:
// - Levels 1-10 (Kitchen): Playful, varied 4-section Mediterranean cafe groove (mandolin + walking bass + light brush).
// - Levels 11-20 (Convent): Lush, slow, sensual nocturnal bolero/noir atmosphere (warm Rhodes pads + gliding cello bass + breathy melody + stereo-like echo).

const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

// Kitchen progression (64 eighth-note steps = 8 bars, lively & non-repetitive)
const KITCHEN_CHORDS: number[][] = [
  [48, 52, 55, 59], // Cmaj7
  [45, 48, 52, 55], // Am7
  [41, 45, 48, 52], // Fmaj7
  [43, 47, 50, 53], // G7
  [50, 53, 57, 60], // Dm7
  [43, 47, 50, 55], // G13
  [48, 52, 55, 62], // Cadd9
  [43, 47, 50, 53], // G7
];

const KITCHEN_LEAD: (number | null)[] = [
  // Bar 1 (Cmaj7)
  72, null, 74, 76, 79, null, 76, 74,
  // Bar 2 (Am7)
  72, null, 69, 72, 76, 74, 72, null,
  // Bar 3 (Fmaj7)
  69, 72, 74, 77, 76, null, 74, 72,
  // Bar 4 (G7)
  71, null, 74, 79, 77, 74, 71, null,
  // Bar 5 (Dm7)
  74, 77, 81, 79, 77, null, 74, 72,
  // Bar 6 (G)
  71, 74, 79, null, 76, 74, 72, 74,
  // Bar 7 (C)
  76, null, 79, 84, 83, 79, 76, 74,
  // Bar 8 (G7 turnaround)
  72, 71, 74, null, 67, null, 71, 74,
];

const KITCHEN_BASS: (number | null)[] = [
  // 2 bass hits per bar (root, 5th/approach)
  48, null, null, null, 55, null, null, null,
  45, null, null, null, 52, null, null, null,
  41, null, null, null, 48, null, null, null,
  43, null, null, null, 50, null, 47, null,
  50, null, null, null, 45, null, null, null,
  43, null, null, null, 50, null, null, null,
  48, null, null, null, 55, null, 52, null,
  43, null, null, null, 47, null, 50, null,
];

// Convent progression (64 slow steps = 8 bars in lush D minor / noir romance)
const CONVENT_CHORDS: number[][] = [
  [50, 53, 57, 60, 64], // Dm9
  [46, 50, 53, 57, 60], // Bbmaj9
  [43, 46, 50, 53, 57], // Gm9
  [45, 49, 52, 55, 62], // A7sus/A7
  [50, 53, 57, 60, 64], // Dm9
  [48, 52, 55, 57, 62], // C6/9
  [46, 50, 53, 57, 62], // Bbmaj7(#11 feel)
  [45, 49, 52, 55, 58], // A7(b9)
];

const CONVENT_BASS: (number | null)[] = [
  38, null, null, null, null, 45, null, null,
  34, null, null, null, null, 41, null, null,
  31, null, null, null, null, 38, null, null,
  33, null, null, null, null, 40, null, 37,
  38, null, null, null, null, 45, null, null,
  36, null, null, null, null, 43, null, null,
  34, null, null, null, null, 41, null, null,
  33, null, null, null, 40, null, 37, null,
];

// Sensual, unhurried, breathy melody gliding softly over the chords
const CONVENT_LEAD: (number | null)[] = [
  // Bar 1 (Dm9)
  null, null, 69, null, 72, null, 74, null,
  // Bar 2 (Bbmaj9)
  null, 72, 69, null, 65, null, null, null,
  // Bar 3 (Gm9)
  null, null, 67, null, 70, null, 74, null,
  // Bar 4 (A7)
  73, null, null, 69, 70, 69, null, null,
  // Bar 5 (Dm9)
  null, null, 74, null, 77, null, 76, 74,
  // Bar 6 (C6/9)
  null, 72, null, 69, 67, null, null, null,
  // Bar 7 (Bbmaj7)
  null, null, 65, 69, 74, null, 72, null,
  // Bar 8 (A7b9 sigh)
  70, null, 69, null, 64, null, null, null,
];

// Broken World progression (64 driving synthwave/trading-floor steps in A minor)
const BROKEN_CHORDS: number[][] = [
  [45, 52, 57, 60], // Am
  [41, 48, 53, 57], // F
  [43, 50, 55, 59], // G
  [40, 47, 52, 56], // E7
  [45, 52, 57, 64], // Am(add9)
  [41, 48, 53, 60], // Fmaj
  [38, 45, 50, 53], // Dm
  [40, 47, 52, 55], // Em
];

const BROKEN_BASS: (number | null)[] = [
  33, null, 33, 45, 33, null, 40, null,
  29, null, 29, 41, 29, null, 36, null,
  31, null, 31, 43, 31, null, 38, null,
  28, null, 28, 40, 28, null, 35, 39,
  33, null, 33, 45, 33, null, 40, null,
  29, null, 29, 41, 29, null, 36, null,
  26, null, 26, 38, 26, null, 33, null,
  28, null, 31, null, 33, null, 35, null,
];

const BROKEN_LEAD: (number | null)[] = [
  69, null, 72, 76, null, 74, 72, null,
  69, null, 72, 77, null, 76, 72, null,
  71, null, 74, 79, null, 77, 74, null,
  68, null, 71, 76, null, 74, 71, null,
  81, null, 79, 76, null, 74, 72, 76,
  77, null, 76, 72, null, 69, 72, null,
  74, null, 72, 69, null, 65, 69, null,
  71, null, 74, 76, 79, null, 76, null,
];

export class GameAudio {
  private ac: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timer: number | null = null;
  private stepIndex = 0;
  private currentMode: 'kitchen' | 'convent' | 'broken' = 'kitchen';
  private muted = false;
  private getLevel: () => number;
  private lastStepTime = 0;
  private unlocked = false;

  constructor(getLevel: () => number) {
    this.getLevel = getLevel;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private enablePlaybackSession(): void {
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers without AudioSession API
    }
  }

  private playSilentUnlockBuffer(ac: AudioContext): void {
    try {
      const buf = ac.createBuffer(1, 1, ac.sampleRate || 22050);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      src.start(0);
    } catch {
      // Ignore unlock buffer errors
    }
  }

  public unlock(): void {
    if (this.muted) return;
    this.enablePlaybackSession();
    if (!this.ac) {
      this.start();
    }
    const ac = this.ac;
    if (!ac) return;

    const state = ac.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void ac.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.playSilentUnlockBuffer(ac);
      if (ac.state === 'running') {
        this.unlocked = true;
      }
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.unlocked = false;
      this.start();
      this.unlock();
    }
    if (this.musicBus && this.ac) {
      this.musicBus.gain.setTargetAtTime(this.muted ? 0 : 1.0, this.ac.currentTime, 0.06);
    }
    return this.muted;
  }

  public start(): void {
    this.enablePlaybackSession();
    if (this.ac) {
      const state = this.ac.state as string;
      if (state === 'suspended' || state === 'interrupted') {
        void this.ac.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.playSilentUnlockBuffer(this.ac);
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ac = new AudioCtx();
    this.ac = ac;

    // Gentle compressor so boosted mobile levels stay warm and clear without clipping
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.01;
    comp.release.value = 0.18;
    comp.connect(ac.destination);

    // Master output bus
    const master = ac.createGain();
    master.gain.value = 0.95;
    master.connect(comp);
    this.masterGain = master;

    // Separate music bus so muting smoothly fades background music
    const musicBus = ac.createGain();
    musicBus.gain.value = this.muted ? 0 : 1.0;
    musicBus.connect(master);
    this.musicBus = musicBus;

    // Subtle lush delay echo send (adds warmth & velvety depth in convent)
    const delay = ac.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const delayFilter = ac.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1550;
    const delayFb = ac.createGain();
    delayFb.gain.value = 0.3;
    const delayWet = ac.createGain();
    delayWet.gain.value = 0.24;

    delay.connect(delayFilter);
    delayFilter.connect(delayFb);
    delayFb.connect(delay);
    delayFilter.connect(delayWet);
    delayWet.connect(musicBus);

    this.delayNode = delay;
    this.delayGain = delayWet;

    // Pre-generate short white noise buffer for gentle brushed percussion
    const bufLen = Math.floor(ac.sampleRate * 0.08);
    const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;

    ac.onstatechange = () => {
      if (ac.state === 'running') {
        this.unlocked = true;
      }
    };

    const state = ac.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void ac.resume().catch(() => {});
    }
    this.playSilentUnlockBuffer(ac);

    this.lastStepTime = performance.now();
    this.scheduleNextTick();
  }

  private scheduleNextTick(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
    }
    const lv = this.getLevel();
    const mode: 'kitchen' | 'convent' | 'broken' = lv >= 20 ? 'broken' : lv > 9 ? 'convent' : 'kitchen';
    if (mode !== this.currentMode) {
      this.currentMode = mode;
      this.stepIndex = 0;
      if (this.delayGain && this.ac) {
        this.delayGain.gain.setTargetAtTime(
          mode === 'convent' ? 0.38 : mode === 'broken' ? 0.28 : 0.14,
          this.ac.currentTime,
          0.2
        );
      }
    }

    // Kitchen: upbeat ~128 BPM | Convent: slow sensual ~66 BPM | Broken: crisp synthwave ~142 BPM
    const isOffbeat = this.stepIndex % 2 === 1;
    const baseMs = mode === 'convent' ? 245 : mode === 'broken' ? 162 : 185;
    const swingMs =
      mode === 'convent' ? (isOffbeat ? -22 : 22) : mode === 'broken' ? 0 : isOffbeat ? -14 : 14;
    const interval = baseMs + swingMs;

    this.timer = window.setTimeout(() => {
      if (!document.hidden && !this.muted && this.ac) {
        if (this.ac.state === 'running') {
          const now = performance.now();
          if (now - this.lastStepTime < 1500) {
            if (mode === 'broken') {
              this.playBrokenStep(this.stepIndex % 64);
            } else if (mode === 'convent') {
              this.playConventStep(this.stepIndex % 64);
            } else {
              this.playKitchenStep(this.stepIndex % 64);
            }
          }
          this.lastStepTime = now;
          this.stepIndex = (this.stepIndex + 1) % 64;
        }
      }
      this.scheduleNextTick();
    }, interval);
  }

  private playKitchenStep(step: number): void {
    const ac = this.ac;
    const bus = this.musicBus;
    if (!ac || !bus) return;
    const t = ac.currentTime + 0.015;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = KITCHEN_CHORDS[bar];

    // Gentle acoustic guitar/mandolin chord chop on beats 2 & 6 (light Mediterranean bounce)
    if (beatInBar === 2 || beatInBar === 6) {
      for (const note of chord.slice(1, 4)) {
        this.playPluck(midiToHz(note + 12), t, 0.2, 0.085, 2600, true);
      }
    }

    // Light mandolin arpeggio sparkle on step 4 occasionally for variation
    if (beatInBar === 0) {
      this.playPluck(midiToHz(chord[1] + 12), t, 0.32, 0.09, 2200, true);
    }

    // Cheerful lead melody (varied 8-bar Italian cafe theme)
    const lead = KITCHEN_LEAD[step];
    if (lead !== null) {
      this.playPluck(midiToHz(lead), t, 0.28, 0.16, 3200, true);
    }

    // Warm upright bass (with mid-range harmonic presence for phone speakers)
    const bass = KITCHEN_BASS[step];
    if (bass !== null) {
      this.playTone(midiToHz(bass), t, 0.36, 'triangle', 0.22, 680, false);
      this.playTone(midiToHz(bass + 12), t, 0.26, 'sine', 0.08, 900, false);
    }

    // Subtle soft brush shaker on off-beats
    if (beatInBar % 2 === 1) {
      this.playBrush(t, 0.045, 4200);
    }
  }

  private playConventStep(step: number): void {
    const ac = this.ac;
    const bus = this.musicBus;
    if (!ac || !bus) return;
    const t = ac.currentTime + 0.015;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = CONVENT_CHORDS[bar];

    // Lush warm electric-piano / velvet pad chord swell at bar start (subtle arpeggiated roll)
    if (beatInBar === 0) {
      chord.forEach((m, idx) => {
        const startAt = t + idx * 0.045;
        this.playPad(midiToHz(m), startAt, 1.85, 0.075);
      });
    }

    // Gentle mid-bar shimmer note (low-volume romantic harmonic)
    if (beatInBar === 4) {
      this.playPad(midiToHz(chord[chord.length - 1] + 12), t, 0.95, 0.045);
    }

    // Deep velvety cello/upright bass line (+ subtle upper octave warmth for small speakers)
    const bass = CONVENT_BASS[step];
    if (bass !== null) {
      this.playBassGlide(midiToHz(bass), t, 1.05, 0.22);
      this.playBassGlide(midiToHz(bass + 12), t, 0.85, 0.07);
    }

    // Breathy, unhurried, sensual melody with soft attack & lush echo tail
    const lead = CONVENT_LEAD[step];
    if (lead !== null) {
      this.playVelvetLead(midiToHz(lead), t, 0.72, 0.16);
    }

    // Silky whispered jazz brush on beats 2 & 6
    if (beatInBar === 2 || beatInBar === 6) {
      this.playBrush(t, 0.04, 3000);
    }
  }

  private playBrokenStep(step: number): void {
    const ac = this.ac;
    const bus = this.musicBus;
    if (!ac || !bus) return;
    const t = ac.currentTime + 0.015;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = BROKEN_CHORDS[bar];

    // Fast cyber-trading arpeggio shimmer
    const arpNote = chord[beatInBar % chord.length] + 12;
    this.playPluck(midiToHz(arpNote), t, 0.16, 0.06, 3600, true);

    // Driving synth bass
    const bass = BROKEN_BASS[step];
    if (bass !== null) {
      this.playTone(midiToHz(bass), t, 0.22, 'sawtooth', 0.11, 520, false);
      this.playTone(midiToHz(bass + 12), t, 0.18, 'triangle', 0.09, 1000, false);
    }

    // Crisp neon lead melody
    const lead = BROKEN_LEAD[step];
    if (lead !== null) {
      this.playTone(midiToHz(lead), t, 0.24, 'square', 0.068, 2800, true);
    }

    // Tight electronic ticker hi-hat
    if (beatInBar % 2 === 1) {
      this.playBrush(t, 0.048, 6200);
    } else if (beatInBar === 0 || beatInBar === 4) {
      this.playTone(72, t, 0.09, 'sine', 0.16, 200, false);
    }
  }

  private playPluck(
    freq: number,
    t: number,
    dur: number,
    vol: number,
    cutoff: number,
    sendEcho: boolean
  ): void {
    if (!this.ac || !this.musicBus) return;
    const osc = this.ac.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    const filt = this.ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420, cutoff * 0.25), t + dur);

    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filt).connect(gain).connect(this.musicBus);
    if (sendEcho && this.delayNode) {
      gain.connect(this.delayNode);
    }
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playTone(
    freq: number,
    t: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    cutoff: number,
    sendEcho: boolean
  ): void {
    if (!this.ac || !this.musicBus) return;
    const osc = this.ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    const filt = this.ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = cutoff;

    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filt).connect(gain).connect(this.musicBus);
    if (sendEcho && this.delayNode) gain.connect(this.delayNode);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playPad(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ac || !this.musicBus) return;
    const osc1 = this.ac.createOscillator();
    const osc2 = this.ac.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 1.0025, t); // warm subtle chorus detune

    const filt = this.ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(980, t);
    filt.frequency.exponentialRampToValueAtTime(480, t + dur);

    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc1.connect(filt);
    osc2.connect(filt);
    filt.connect(gain).connect(this.musicBus);
    if (this.delayNode) gain.connect(this.delayNode);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.04);
    osc2.stop(t + dur + 0.04);
  }

  private playBassGlide(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ac || !this.musicBus) return;
    const osc = this.ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.08);

    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gain).connect(this.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  private playVelvetLead(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ac || !this.musicBus) return;
    const osc = this.ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.992, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.06);

    const harmonic = this.ac.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq, t);

    // Subtle slow vibrato for sensual breathiness
    const lfo = this.ac.createOscillator();
    lfo.frequency.value = 4.6;
    const lfoGain = this.ac.createGain();
    lfoGain.gain.value = 2.6;
    lfo.connect(lfoGain).connect(osc.frequency);
    lfo.start(t + 0.14);
    lfo.stop(t + dur + 0.05);

    const harmGain = this.ac.createGain();
    harmGain.gain.value = 0.25;

    const filt = this.ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1650, t);
    filt.frequency.exponentialRampToValueAtTime(750, t + dur);

    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filt);
    harmonic.connect(harmGain).connect(filt);
    filt.connect(gain).connect(this.musicBus);
    if (this.delayNode) gain.connect(this.delayNode);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + dur + 0.05);
    harmonic.stop(t + dur + 0.05);
  }

  private playBrush(t: number, vol: number, cutoff: number): void {
    if (!this.ac || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ac.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filt = this.ac.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = cutoff;

    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);

    src.connect(filt).connect(gain).connect(this.musicBus);
    src.start(t);
    src.stop(t + 0.07);
  }

  public note(f: number, d: number, tipo: OscillatorType, vol: number): void {
    if (!this.ac || !this.masterGain || this.muted) return;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    const t = this.ac.currentTime;
    o.type = tipo;
    o.frequency.value = f;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(this.masterGain);
    o.start(t);
    o.stop(t + d);
  }

  public dispose(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ac) {
      void this.ac.close();
      this.ac = null;
    }
  }
}
