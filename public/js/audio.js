/**
 * Procedural Web Audio API ASMR Engine
 * Synthesizes realistic aluminum pull-tab snap, pressurized CO2 hiss,
 * effervescent micro-bubble pops, ice clinks, and flavor transition cues.
 * Zero external audio file dependencies.
 */

export class AsmrAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.ambientGain = null;
    this.ambientSource = null;
    this.noiseBuffer = null;
    this.isUnlocked = false;
    this.isMuted = false;
    this.ambientPopTimer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.85;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._createNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isUnlocked = true;
    return true;
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2.5;
    const buffer = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Hybrid white/pink crisp noise for realistic CO2 fizz
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        const pink = (b0 + b1 + b2 + white * 0.1848) * 0.12;
        data[i] = white * 0.65 + pink * 0.35;
      }
    }
    this.noiseBuffer = buffer;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (!this.isUnlocked && !this.isMuted) {
      this.unlock();
      this.startAmbientFizz();
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.85, now, 0.04);
    }
    return this.isMuted;
  }

  /**
   * Signature Prologue ASMR:
   * 1. Crisp metallic pull-tab lever click
   * 2. Pressurized 3.8-bar seal crack & CO2 gas escape ("PSSSHHH-T!")
   * 3. Sparkling carbonation micro-bubble cascade + subtle ice chime
   */
  playPullTabCrack() {
    if (!this.unlock() || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Stage 1: Metallic aluminum tab lever click (t = 0.00s)
    [2850, 4420, 6350].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.045);

      gain.gain.setValueAtTime(0.24 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.055);
    });

    // Stage 2A: Internal pressure seal thump (t = 0.058s)
    const popTime = now + 0.058;
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(165, popTime);
    subOsc.frequency.exponentialRampToValueAtTime(42, popTime + 0.11);
    subGain.gain.setValueAtTime(0.55, popTime);
    subGain.gain.exponentialRampToValueAtTime(0.0001, popTime + 0.12);
    subOsc.connect(subGain);
    subGain.connect(this.compressor);
    subOsc.start(popTime);
    subOsc.stop(popTime + 0.13);

    // Stage 2B: Pressurized CO2 escape hiss ("PSSSHHHHH!")
    if (this.noiseBuffer) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1500, popTime);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.15, popTime);
      bp.frequency.setValueAtTime(6400, popTime);
      bp.frequency.exponentialRampToValueAtTime(2200, popTime + 0.42);

      const hissGain = ctx.createGain();
      hissGain.gain.setValueAtTime(0.001, popTime);
      hissGain.gain.linearRampToValueAtTime(0.68, popTime + 0.014);
      hissGain.gain.exponentialRampToValueAtTime(0.14, popTime + 0.18);
      hissGain.gain.exponentialRampToValueAtTime(0.0001, popTime + 0.65);

      hiss.connect(hp);
      hp.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(this.compressor);
      hiss.start(popTime);
      hiss.stop(popTime + 0.7);
    }

    // Stage 3: Effervescent bubble cascade & chilled ice resonance
    for (let i = 0; i < 34; i++) {
      const delay = 0.09 + Math.pow(Math.random(), 1.5) * 1.35;
      this._scheduleBubblePop(now + delay, 0.05 + Math.random() * 0.09);
    }

    // Subtle frosty ice clink tail
    const iceTime = now + 0.16;
    [2180, 3560].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, iceTime);
      g.gain.setValueAtTime(0.065 / (i + 1), iceTime);
      g.gain.exponentialRampToValueAtTime(0.0001, iceTime + 0.24);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(iceTime);
      osc.stop(iceTime + 0.26);
    });

    this.startAmbientFizz();
  }

  _scheduleBubblePop(when, volume = 0.06) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const gain = ctx.createGain();

    const baseFreq = 2100 + Math.random() * 5400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.75, when);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, when + 0.011);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.014);

    if (panner) {
      panner.pan.setValueAtTime((Math.random() * 2 - 1) * 0.75, when);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.compressor);
    } else {
      osc.connect(gain);
      gain.connect(this.compressor);
    }

    osc.start(when);
    osc.stop(when + 0.018);
  }

  startAmbientFizz() {
    if (!this.ctx || !this.noiseBuffer || this.ambientSource) return;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4600;

    const bp = ctx.createBiquadFilter();
    bp.type = 'peaking';
    bp.frequency.value = 7200;
    bp.gain.value = 5;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.ambientGain.gain.linearRampToValueAtTime(0.022, ctx.currentTime + 0.8);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(this.ambientGain);
    this.ambientGain.connect(this.compressor);
    src.start();
    this.ambientSource = src;

    // Gentle periodic micro-bubble pops while tab is active
    if (!this.ambientPopTimer) {
      this.ambientPopTimer = window.setInterval(() => {
        if (!this.ctx || this.isMuted || document.hidden) return;
        if (Math.random() < 0.65) {
          this._scheduleBubblePop(this.ctx.currentTime + Math.random() * 0.18, 0.018 + Math.random() * 0.022);
        }
      }, 280);
    }
  }

  setScrollFizzBoost(velocityNorm) {
    if (!this.ambientGain || !this.ctx || this.isMuted) return;
    const target = 0.02 + Math.min(0.065, velocityNorm * 0.06);
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  playFlavorSwitch(flavorKey) {
    if (!this.isUnlocked || this.isMuted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const profiles = {
      classic: { sub: 110, notes: [523.25, 783.99], filterFreq: 3400 },
      zero: { sub: 78, notes: [392.0, 587.33], filterFreq: 2100 },
      diet: { sub: 135, notes: [783.99, 1174.66], filterFreq: 5400 }
    };
    const p = profiles[flavorKey] || profiles.classic;

    // Low tactile thump
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(p.sub, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    subG.gain.setValueAtTime(0.28, now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    sub.connect(subG);
    subG.connect(this.compressor);
    sub.start(now);
    sub.stop(now + 0.16);

    // Metallic/ice harmonic shimmer
    p.notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.028);
      g.gain.setValueAtTime(0.085 / (idx + 1), now + idx * 0.028);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 + idx * 0.04);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(now + idx * 0.028);
      osc.stop(now + 0.34 + idx * 0.04);
    });

    // Quick frosted air whoosh
    if (this.noiseBuffer) {
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.0;
      bp.frequency.setValueAtTime(p.filterFreq * 0.5, now);
      bp.frequency.exponentialRampToValueAtTime(p.filterFreq, now + 0.12);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.001, now);
      wg.gain.linearRampToValueAtTime(0.14, now + 0.04);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      whoosh.connect(bp);
      bp.connect(wg);
      wg.connect(this.compressor);
      whoosh.start(now);
      whoosh.stop(now + 0.24);
    }
  }

  playShakeBurst() {
    if (!this.unlock() || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      // Liquid slosh inside aluminum cylinder
      const slosh = ctx.createBufferSource();
      slosh.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.Q.value = 2.4;
      lp.frequency.setValueAtTime(280, now);
      lp.frequency.linearRampToValueAtTime(760, now + 0.08);
      lp.frequency.linearRampToValueAtTime(320, now + 0.16);
      lp.frequency.linearRampToValueAtTime(860, now + 0.24);

      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.01, now);
      sg.gain.linearRampToValueAtTime(0.32, now + 0.06);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

      slosh.connect(lp);
      lp.connect(sg);
      sg.connect(this.compressor);
      slosh.start(now);
      slosh.stop(now + 0.34);

      // Effervescent foam surge
      const surge = ctx.createBufferSource();
      surge.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2400;

      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.001, now + 0.12);
      fg.gain.linearRampToValueAtTime(0.36, now + 0.22);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

      surge.connect(hp);
      hp.connect(fg);
      fg.connect(this.compressor);
      surge.start(now + 0.12);
      surge.stop(now + 0.95);
    }

    for (let i = 0; i < 24; i++) {
      this._scheduleBubblePop(now + 0.14 + Math.random() * 0.72, 0.04 + Math.random() * 0.07);
    }
  }
}
