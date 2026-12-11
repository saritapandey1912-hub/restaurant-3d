import { RESTAURANT_CONFIG } from '../config/restaurant.js';

/**
 * Ambient Audio Controller
 * ----------------------------------------------------------------------------
 * Provides a soft, atmospheric dining-room soundscape via the Web Audio API
 * (warm low-pass drone + subtle glass chime overtones) with zero external file
 * dependencies. If `RESTAURANT_CONFIG.audio.ambientTrackUrl` is set, it plays
 * that audio file on loop instead.
 */
export class AmbientAudio {
  constructor() {
    this.isPlaying = false;
    this.ctx = null;
    this.masterGain = null;
    this.nodes = [];
    this.audioEl = null;

    this.toggleBtn = document.getElementById('sound-toggle');
    this.labelEl = document.getElementById('sound-toggle-label');

    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }
  }

  async toggle() {
    if (this.isPlaying) {
      this.mute();
    } else {
      await this.play();
    }
  }

  async play() {
    const { ambientTrackUrl, masterVolume } = RESTAURANT_CONFIG.audio;

    if (ambientTrackUrl) {
      if (!this.audioEl) {
        this.audioEl = new Audio(ambientTrackUrl);
        this.audioEl.loop = true;
        this.audioEl.volume = masterVolume;
      }
      try {
        await this.audioEl.play();
        this._setState(true);
      } catch {
        this._setState(false);
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this._buildGenerativePad(masterVolume);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(masterVolume, now + 1.2);

    this._setState(true);
  }

  mute() {
    if (this.audioEl) {
      this.audioEl.pause();
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
    }

    this._setState(false);
  }

  _buildGenerativePad(targetVolume) {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.8;

    filter.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Warm D-minor 9th harmonic frequencies (low & unintrusive)
    const freqs = [73.42, 110.0, 146.83, 174.61, 220.0];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      oscGain.gain.value = 0.14 / (idx + 1);

      // Slow organic LFO shimmer on frequency
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.08 + idx * 0.03;
      lfoGain.gain.value = 0.6;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      lfo.start();
      this.nodes.push(osc, lfo);
    });

    // Subtle warm room-air noise floor
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.25;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = Math.min(0.08, targetVolume * 0.25);
    noise.connect(noiseGain);
    noiseGain.connect(filter);
    noise.start();
    this.nodes.push(noise);
  }

  _setState(playing) {
    this.isPlaying = playing;
    if (this.toggleBtn) {
      this.toggleBtn.classList.toggle('is-playing', playing);
      this.toggleBtn.setAttribute('aria-pressed', String(playing));
    }
    if (this.labelEl) {
      this.labelEl.textContent = playing ? 'Mute Sound' : 'Play Sound';
    }
  }
}
