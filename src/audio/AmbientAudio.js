import { CLINIC_CONFIG } from '../config/clinic.js';

/**
 * Ambient Audio Controller (OFF by default)
 * ----------------------------------------------------------------------------
 * Remains completely muted and inactive on load. Starts a calm, soft Cmaj9
 * clinic soundscape only when the user explicitly presses Play Sound.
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

    this._setState(false);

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
    const { ambientTrackUrl, masterVolume } = CLINIC_CONFIG.audio;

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
      this._buildCalmPad();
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

  _buildCalmPad() {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;

    filter.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Gentle Cmaj9 frequencies
    const freqs = [130.81, 164.81, 196.0, 246.94, 293.66];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      oscGain.gain.value = 0.12 / (idx + 1);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.06 + idx * 0.02;
      lfoGain.gain.value = 0.4;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      lfo.start();
      this.nodes.push(osc, lfo);
    });
  }

  _setState(playing) {
    this.isPlaying = playing;
    if (this.toggleBtn) {
      this.toggleBtn.classList.toggle('is-playing', playing);
      this.toggleBtn.setAttribute('aria-pressed', String(playing));
    }
    if (this.labelEl) {
      this.labelEl.textContent = playing ? 'Mute Audio' : 'Ambient Audio Off';
    }
  }
}
