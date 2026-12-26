/**
 * Procedural Web Audio API Vietnamese Spa & Chill Music Synthesizer.
 * Generates lush, relaxing Vietnamese-inspired soundscapes locally with zero
 * external MP3 dependencies and instant style switching.
 */

export type MusicStyleId = 'spa_lotus' | 'bamboo_flute' | 'han_rain' | 'danang_lofi';

export interface MusicStyleOption {
  id: MusicStyleId;
  label: { ru: string; en: string; vi: string };
  subtitle: { ru: string; en: string; vi: string };
}

export const MUSIC_STYLES: MusicStyleOption[] = [
  {
    id: 'spa_lotus',
    label: { ru: 'Лотос Спа', en: 'Lotus Spa', vi: 'Sen Spa' },
    subtitle: { ru: 'Đàn Bầu · чаши', en: 'Đàn Bầu · bowls', vi: 'Đàn Bầu · chuông' },
  },
  {
    id: 'bamboo_flute',
    label: { ru: 'Флейта Sáo Trúc', en: 'Bamboo Flute', vi: 'Sáo Trúc' },
    subtitle: { ru: 'Бриз · медитация', en: 'Breeze · meditation', vi: 'Gió nhẹ · thiền' },
  },
  {
    id: 'han_rain',
    label: { ru: 'Дождь у реки', en: 'River Rain', vi: 'Mưa Sông Hàn' },
    subtitle: { ru: 'Ливень · калимба', en: 'Rain · kalimba', vi: 'Mưa · kalimba' },
  },
  {
    id: 'danang_lofi',
    label: { ru: 'Вечерний Дананг', en: 'Da Nang Chill', vi: 'Chiều Đà Nẵng' },
    subtitle: { ru: 'Лаунж · родес', en: 'Lounge · Rhodes', vi: 'Lounge · Rhodes' },
  },
];

// Vietnamese pentatonic scales (D minor pentatonic & G major pentatonic, Hz)
const SCALE_D_PENTA = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99];
const SCALE_G_PENTA = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88];

// Warm lounge chord voicings (Hz) for Da Nang Chill
const LOFI_CHORDS = [
  [146.83, 220.0, 261.63, 329.63, 392.0], // Dm9
  [196.0, 246.94, 293.66, 349.23, 440.0], // G9
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [110.0, 164.81, 196.0, 246.94, 329.63], // Am9
];

class VietnameseMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private styleGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private loopTimers: number[] = [];
  private activeNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private playing = false;
  private style: MusicStyleId = 'spa_lotus';
  private volume = 0.45;
  private chordStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      // Soft stereo impulse response reverb for spa spaciousness
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(this.ctx, 2.8, 2.4);

      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.68;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.48;

      this.masterGain.connect(dryGain);
      this.masterGain.connect(this.reverbNode);
      this.reverbNode.connect(wetGain);
      dryGain.connect(this.ctx.destination);
      wetGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private createImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return buf;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown', seconds = 4): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buf.getChannelData(0);
    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 2.8;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.05;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  private clearStyleNodes() {
    for (const id of this.loopTimers) window.clearInterval(id);
    this.loopTimers = [];

    for (const node of this.activeNodes) {
      try {
        node.stop?.();
      } catch {
        // Already stopped
      }
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeNodes = [];

    if (this.styleGain) {
      try {
        this.styleGain.disconnect();
      } catch {
        // Ignore
      }
      this.styleGain = null;
    }
  }

  private startPadDrone(ctx: AudioContext, dest: AudioNode, freqs: number[], gainVal: number) {
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;
    const padGain = ctx.createGain();
    padGain.gain.value = gainVal;
    padFilter.connect(padGain);
    padGain.connect(dest);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = f * 1.0025;
      const g2 = ctx.createGain();
      g2.gain.value = 0.25;
      osc.connect(padFilter);
      osc2.connect(g2);
      g2.connect(padFilter);
      osc.start();
      osc2.start();
      this.activeNodes.push(osc, osc2);
    }
  }

  private playDanBauPluck(ctx: AudioContext, dest: AudioNode, freq: number, vol = 0.16) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    // Signature expressive pitch glide of Vietnamese Đàn Bầu monochord
    const startFreq = freq * (Math.random() > 0.5 ? 0.94 : 1.05);
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.18);
    osc.frequency.setValueAtTime(freq, now + 0.6);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.012, now + 1.4);

    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, now);
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.28;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 2.8);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + 3.3);
    oscHarm.stop(now + 3.3);
  }

  private playSingingBowl(ctx: AudioContext, dest: AudioNode, freq: number) {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.8);
    gain.connect(dest);

    for (const [mult, amp] of [
      [1, 1.0],
      [2.76, 0.35],
      [5.4, 0.12],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g);
      g.connect(gain);
      osc.start(now);
      osc.stop(now + 6.0);
    }
  }

  private playFluteNote(ctx: AudioContext, dest: AudioNode, freq: number, dur = 2.4) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.14);

    // Gentle bamboo vibrato
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.6;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 2.8;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // Soft breath noise through bandpass
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'pink', 3);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq * 1.02;
    bp.Q.value = 9;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.065;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.13, now + 0.28);
    env.gain.setValueAtTime(0.11, now + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(env);
    env.connect(dest);

    osc.start(now);
    lfo.start(now);
    noise.start(now);
    osc.stop(now + dur + 0.1);
    lfo.stop(now + dur + 0.1);
    noise.stop(now + dur + 0.1);
  }

  private playKalimbaDrop(ctx: AudioContext, dest: AudioNode, freq: number) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  private playLofiChord(ctx: AudioContext, dest: AudioNode, chord: number[]) {
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1150, now);
    lp.frequency.exponentialRampToValueAtTime(520, now + 3.2);
    lp.connect(dest);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.065, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    env.connect(lp);

    for (const f of chord) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.connect(env);
      osc.start(now);
      osc.stop(now + 3.5);
    }
  }

  private buildStyleGraph(ctx: AudioContext, style: MusicStyleId) {
    this.clearStyleNodes();
    if (!this.masterGain) return;

    const sGain = ctx.createGain();
    sGain.gain.value = 1.0;
    sGain.connect(this.masterGain);
    this.styleGain = sGain;

    if (style === 'spa_lotus') {
      // Warm D-minor pentatonic spa drone + Đàn Bầu plucks + singing bowls
      this.startPadDrone(ctx, sGain, [146.83, 220.0, 293.66], 0.065);
      this.playSingingBowl(ctx, sGain, 293.66);
      this.playDanBauPluck(ctx, sGain, SCALE_D_PENTA[3]);

      const melodyTimer = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.styleGain) return;
        const note = SCALE_D_PENTA[Math.floor(Math.random() * SCALE_D_PENTA.length)];
        this.playDanBauPluck(this.ctx, this.styleGain, note, 0.14);
      }, 2600);

      const bowlTimer = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.styleGain) return;
        const freq = [220.0, 293.66, 392.0, 440.0][Math.floor(Math.random() * 4)];
        this.playSingingBowl(this.ctx, this.styleGain, freq);
      }, 7200);

      this.loopTimers.push(melodyTimer, bowlTimer);
    } else if (style === 'bamboo_flute') {
      // Gentle breeze bed + G-pentatonic pad + breathy Sáo Trúc bamboo flute
      const breeze = ctx.createBufferSource();
      breeze.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      breeze.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.value = 460;
      const bGain = ctx.createGain();
      bGain.gain.value = 0.22;
      breeze.connect(bp);
      bp.connect(bGain);
      bGain.connect(sGain);
      breeze.start();
      this.activeNodes.push(breeze);

      this.startPadDrone(ctx, sGain, [196.0, 293.66], 0.055);
      this.playFluteNote(ctx, sGain, SCALE_G_PENTA[4], 2.8);

      const fluteTimer = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.styleGain) return;
        const idx = Math.floor(Math.random() * SCALE_G_PENTA.length);
        this.playFluteNote(this.ctx, this.styleGain, SCALE_G_PENTA[idx], 2.1 + Math.random() * 1.4);
      }, 3100);

      this.loopTimers.push(fluteTimer);
    } else if (style === 'han_rain') {
      // Coastal rain soundscape + warm river pad + soft kalimba droplets
      const rain = ctx.createBufferSource();
      rain.buffer = this.createNoiseBuffer(ctx, 'brown', 5);
      rain.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 980;
      const rGain = ctx.createGain();
      rGain.gain.value = 0.14;
      rain.connect(lp);
      lp.connect(rGain);
      rGain.connect(sGain);
      rain.start();
      this.activeNodes.push(rain);

      const mist = ctx.createBufferSource();
      mist.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      mist.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1400;
      const mGain = ctx.createGain();
      mGain.gain.value = 0.18;
      mist.connect(hp);
      hp.connect(mGain);
      mGain.connect(sGain);
      mist.start();
      this.activeNodes.push(mist);

      this.startPadDrone(ctx, sGain, [146.83, 220.0], 0.032);
      const dropTimer = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.styleGain) return;
        if (Math.random() < 0.72) {
          const f = SCALE_D_PENTA[Math.floor(Math.random() * SCALE_D_PENTA.length)];
          this.playKalimbaDrop(this.ctx, this.styleGain, f);
        }
      }, 1750);
      this.loopTimers.push(dropTimer);
    } else {
      // Evening Da Nang chillout Rhodes chords + warm subtle bass pulse
      this.chordStep = 0;
      this.playLofiChord(ctx, sGain, LOFI_CHORDS[0]);

      const chordTimer = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.styleGain) return;
        this.chordStep = (this.chordStep + 1) % LOFI_CHORDS.length;
        this.playLofiChord(this.ctx, this.styleGain, LOFI_CHORDS[this.chordStep]);
      }, 3600);

      const melodyTimer = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.styleGain) return;
        if (Math.random() > 0.35) {
          const f = SCALE_D_PENTA[2 + Math.floor(Math.random() * (SCALE_D_PENTA.length - 2))];
          this.playKalimbaDrop(this.ctx, this.styleGain, f);
        }
      }, 1800);

      this.loopTimers.push(chordTimer, melodyTimer);
    }
  }

  public start(style?: MusicStyleId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (style) this.style = style;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.playing = true;
    this.buildStyleGraph(ctx, this.style);
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.65);
  }

  public stop() {
    this.playing = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      window.setTimeout(() => {
        if (!this.playing) this.clearStyleNodes();
      }, 420);
    } else {
      this.clearStyleNodes();
    }
  }

  public setStyle(next: MusicStyleId) {
    this.style = next;
    if (this.playing && this.ctx) {
      this.buildStyleGraph(this.ctx, next);
    }
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.playing && this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getState() {
    return { playing: this.playing, style: this.style, volume: this.volume };
  }
}

export const vietnameseMusicEngine = new VietnameseMusicEngine();
