import type { SoundSlot, SurpriseSounds } from '../types/surprise';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeSfxAudio: HTMLAudioElement | null = null;
  private activeSfxGainNodes: GainNode[] = [];
  private bgAudio: HTMLAudioElement | null = null;
  private bgMusicUrl: string | undefined = undefined;
  private bgPadTimer: number | null = null;
  private isMuted = false;
  private isBgPlaying = false;
  private bgVolume = 0.35;
  private listeners = new Set<() => void>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public getState() {
    return {
      isMuted: this.isMuted,
      isBgPlaying: this.isBgPlaying,
      bgVolume: this.bgVolume,
      hasCustomBgMusic: Boolean(this.bgMusicUrl),
    };
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.bgAudio) {
      this.bgAudio.muted = muted;
    }
    if (this.activeSfxAudio) {
      this.activeSfxAudio.muted = muted;
    }
    if (muted) {
      this.stopActiveSynthSfx();
      if (this.bgPadTimer !== null) {
        window.clearInterval(this.bgPadTimer);
        this.bgPadTimer = null;
      }
    } else if (this.isBgPlaying && !this.bgMusicUrl) {
      this.startAmbientPadLoop();
    }
    this.notify();
  }

  public toggleMute() {
    this.setMuted(!this.isMuted);
  }

  public stopPreviousSfx() {
    if (this.activeSfxAudio) {
      this.activeSfxAudio.pause();
      this.activeSfxAudio.currentTime = 0;
      this.activeSfxAudio = null;
    }
    this.stopActiveSynthSfx();
  }

  private stopActiveSynthSfx() {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.activeSfxGainNodes.forEach((g) => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0.0001, now, 0.02);
      } catch {
        // ignore disposed nodes
      }
    });
    this.activeSfxGainNodes = [];
  }

  public playSlot(slot: SoundSlot, sounds?: SurpriseSounds) {
    this.stopPreviousSfx();
    if (this.isMuted) return;

    const customUrl = sounds?.[slot];
    if (customUrl) {
      const audio = new Audio(customUrl);
      audio.volume = 0.85;
      audio.muted = this.isMuted;
      this.activeSfxAudio = audio;
      audio.play().catch(() => {
        // Fallback to synthesized chime if browser blocked or unsupported format
        this.playSynthChime(slot);
      });
      return;
    }

    this.playSynthChime(slot);
  }

  private playSynthChime(slot: SoundSlot) {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;

    const presets: Record<SoundSlot, { freqs: number[]; step: number; dur: number; type: OscillatorType }> = {
      enterSurprise: { freqs: [523.25, 659.25, 783.99, 1046.5], step: 0.08, dur: 0.9, type: 'sine' },
      envelopeOpen: { freqs: [440, 554.37, 659.25, 880], step: 0.07, dur: 0.75, type: 'triangle' },
      teddyReveal: { freqs: [587.33, 739.99, 880, 1174.66, 1479.98], step: 0.075, dur: 1.05, type: 'sine' },
      photoMemory: { freqs: [659.25, 880], step: 0.06, dur: 0.55, type: 'sine' },
      finalSurprise: { freqs: [523.25, 659.25, 783.99, 987.77, 1318.5], step: 0.09, dur: 1.3, type: 'sine' },
      keepSmile: { freqs: [587.33, 783.99, 987.77, 1174.66], step: 0.08, dur: 1.1, type: 'sine' },
    };

    const preset = presets[slot];
    const now = ctx.currentTime;

    preset.freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = preset.type;
      osc.frequency.setValueAtTime(freq, now + idx * preset.step);

      gain.gain.setValueAtTime(0.0001, now + idx * preset.step);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * preset.step + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * preset.step + preset.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * preset.step);
      osc.stop(now + idx * preset.step + preset.dur + 0.05);
      this.activeSfxGainNodes.push(gain);
    });
  }

  public configureBgMusic(url: string | undefined, volume: number) {
    const normalizedVol = Math.max(0, Math.min(1, volume));
    this.bgVolume = normalizedVol;

    if (url !== this.bgMusicUrl) {
      const wasPlaying = this.isBgPlaying;
      this.stopBgMusic();
      this.bgMusicUrl = url;
      if (url) {
        const audio = new Audio(url);
        audio.loop = true;
        audio.volume = normalizedVol;
        audio.muted = this.isMuted;
        this.bgAudio = audio;
      }
      if (wasPlaying) {
        this.playBgMusic();
      }
    } else if (this.bgAudio) {
      this.bgAudio.volume = normalizedVol;
    }
    this.notify();
  }

  public setBgVolume(volume: number) {
    this.bgVolume = Math.max(0, Math.min(1, volume));
    if (this.bgAudio) {
      this.bgAudio.volume = this.bgVolume;
    }
    this.notify();
  }

  public playBgMusic() {
    this.ensureContext();
    this.isBgPlaying = true;

    if (this.bgMusicUrl) {
      if (!this.bgAudio) {
        this.bgAudio = new Audio(this.bgMusicUrl);
        this.bgAudio.loop = true;
      }
      this.bgAudio.volume = this.bgVolume;
      this.bgAudio.muted = this.isMuted;
      this.bgAudio.play().catch(() => {
        this.isBgPlaying = false;
        this.notify();
      });
    } else if (!this.isMuted) {
      this.startAmbientPadLoop();
    }
    this.notify();
  }

  public pauseBgMusic() {
    this.isBgPlaying = false;
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
    if (this.bgPadTimer !== null) {
      window.clearInterval(this.bgPadTimer);
      this.bgPadTimer = null;
    }
    this.notify();
  }

  public toggleBgMusic() {
    if (this.isBgPlaying) {
      this.pauseBgMusic();
    } else {
      this.playBgMusic();
    }
  }

  public stopBgMusic() {
    this.isBgPlaying = false;
    if (this.bgAudio) {
      this.bgAudio.pause();
      this.bgAudio.currentTime = 0;
      this.bgAudio = null;
    }
    if (this.bgPadTimer !== null) {
      window.clearInterval(this.bgPadTimer);
      this.bgPadTimer = null;
    }
    this.notify();
  }

  private startAmbientPadLoop() {
    if (this.bgPadTimer !== null || this.isMuted || !this.isBgPlaying) return;
    const playSoftMusicboxPhrase = () => {
      if (this.isMuted || !this.isBgPlaying) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25];
      const now = ctx.currentTime;
      const vol = Math.max(0.01, this.bgVolume * 0.06);
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.65);
        gain.gain.setValueAtTime(0.0001, now + i * 0.65);
        gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.65 + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.65 + 1.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.65);
        osc.stop(now + i * 0.65 + 1.65);
      });
    };

    playSoftMusicboxPhrase();
    this.bgPadTimer = window.setInterval(playSoftMusicboxPhrase, 4200);
  }
}

export const soundEngine = new SoundEngine();
