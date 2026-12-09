/* =========================================================
 * S26 PANIC! — Synthesized Arcade Audio Engine (Web Audio)
 * Zero external assets, instant playback, dynamic tempo!
 * ========================================================= */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmSpeed = 1.0;
      this.bgmPlaying = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = m;
      if (m) this.stopBgm();
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    tone(freq, dur, type = 'triangle', vol = 0.14, delay = 0, slideTo = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    noise(dur, vol = 0.08, delay = 0, filterFreq = 1800) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    // --- SFX ---
    tap() {
      this.tone(540, 0.07, 'triangle', 0.15, 0, 760);
    }

    whoosh() {
      this.noise(0.11, 0.09, 0, 1100);
      this.tone(240, 0.1, 'sine', 0.09, 0, 460);
    }

    warn() {
      this.tone(720, 0.07, 'square', 0.08, 0);
      this.tone(960, 0.09, 'square', 0.08, 0.07);
    }

    sparkle() {
      const notes = [880, 1108.7, 1318.5, 1760, 2217.5];
      notes.forEach((n, i) => {
        this.tone(n, 0.18, 'sine', 0.11, i * 0.045);
      });
    }

    erase() {
      this.tone(680, 0.12, 'sine', 0.14, 0, 1480);
      this.noise(0.08, 0.06, 0.03, 2800);
    }

    zap(ratio = 0.5) {
      const base = 360 + ratio * 650;
      this.tone(base, 0.08, 'sawtooth', 0.09, 0, base * 1.45);
    }

    shutter() {
      this.noise(0.05, 0.14, 0, 3200);
      this.tone(1100, 0.06, 'triangle', 0.12, 0.02, 740);
    }

    tick(urgent = false) {
      this.tone(urgent ? 980 : 620, 0.045, 'square', urgent ? 0.08 : 0.045);
    }

    badClick() {
      this.tone(210, 0.16, 'sawtooth', 0.12, 0, 120);
    }

    splash() {
      this.noise(0.16, 0.11, 0, 1400);
      this.tone(320, 0.09, 'sine', 0.11, 0, 740);
      this.tone(520, 0.08, 'sine', 0.09, 0.05, 980);
    }

    ding() {
      this.tone(1046.5, 0.14, 'sine', 0.14, 0);
      this.tone(1567.98, 0.24, 'sine', 0.13, 0.07);
    }

    beep(pitchRatio = 1) {
      const r = Math.max(0.25, Math.min(3, Number(pitchRatio) || 1));
      this.tone(660 * r, 0.06, 'triangle', 0.1, 0);
    }

    win() {
      const seq = [
        [523.25, 0.09, 0],
        [659.25, 0.09, 0.08],
        [783.99, 0.09, 0.16],
        [1046.5, 0.28, 0.24],
      ];
      seq.forEach(([f, d, t]) => this.tone(f, d, 'triangle', 0.17, t));
      this.tone(1567.98, 0.24, 'sine', 0.08, 0.24);
    }

    lose() {
      // Hilarious descending comic wah-wah
      this.tone(392, 0.18, 'sawtooth', 0.11, 0, 365);
      this.tone(369.99, 0.18, 'sawtooth', 0.11, 0.19, 345);
      this.tone(349.23, 0.2, 'sawtooth', 0.11, 0.38, 325);
      this.tone(311.13, 0.42, 'sawtooth', 0.12, 0.58, 220);
    }

    speedUp() {
      const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
      notes.forEach((n, i) => {
        this.tone(n, 0.11, 'square', 0.09, i * 0.065);
      });
    }

    intermissionJingle(wonLast) {
      if (wonLast === true) {
        this.tone(587.3, 0.07, 'triangle', 0.12, 0);
        this.tone(880, 0.11, 'triangle', 0.12, 0.08);
      } else if (wonLast === false) {
        this.tone(293.6, 0.09, 'triangle', 0.12, 0);
        this.tone(246.9, 0.14, 'triangle', 0.12, 0.1);
      } else {
        this.tone(440, 0.07, 'triangle', 0.12, 0);
        this.tone(659.2, 0.09, 'triangle', 0.12, 0.08);
      }
    }

    // --- Dynamic WarioWare-style groove ---
    startBgm(speed = 1.0) {
      this.bgmSpeed = speed;
      if (this.muted) return;
      this.stopBgm();
      this.bgmPlaying = true;
      this.bgmStep = 0;

      // 8-step bouncy pop bass + chip melody
      const bass = [130.8, 0, 164.8, 196.0, 146.8, 0, 196.0, 220.0];
      const lead = [523.2, 659.2, 783.9, 659.2, 587.3, 739.9, 880.0, 783.9];
      const pitchShift = 1 + (speed - 1) * 0.18;
      const stepMs = Math.max(95, Math.round(180 / speed));

      const playStep = () => {
        if (!this.bgmPlaying || this.muted) return;
        const idx = this.bgmStep % 8;
        const b = bass[idx];
        const l = lead[idx];
        if (b) this.tone(b * pitchShift, 0.09, 'triangle', 0.065);
        if (idx % 2 === 0) this.tone(l * pitchShift, 0.06, 'sine', 0.045);
        if (idx % 2 === 1) this.noise(0.025, 0.022, 0, 4200);
        this.bgmStep++;
      };

      playStep();
      this.bgmTimer = setInterval(playStep, stepMs);
    }

    stopBgm() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  global.S26Audio = new SoundEngine();
})(window);
