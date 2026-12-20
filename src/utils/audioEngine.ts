export type AmbientTrack = 'rain' | 'wind' | 'brown' | 'drone' | 'woodfish';

interface ActiveTrackNode {
  gain: GainNode;
  cleanup: () => void;
}

class ZenAudioEngine {
  private ctx: AudioContext | null = null;
  private volumes: Record<AmbientTrack, number> = {
    rain: 0,
    wind: 0,
    brown: 0,
    drone: 0,
    woodfish: 0,
  };
  private activeTracks: Partial<Record<AmbientTrack, ActiveTrackNode>> = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown', seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (type === 'pink') {
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.4;
        }
      }
      // Gentle 40ms edge crossfade so loops never click
      const fadeSamples = Math.floor(sampleRate * 0.04);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const endIdx = length - fadeSamples + i;
        data[i] = data[i] * t + data[endIdx] * (1 - t);
      }
    }
    return buffer;
  }

  public playSingingBowl(intensity: 'soft' | 'full' = 'full'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = intensity === 'soft' ? 4.4 : 6.2;
    const baseFreq = intensity === 'soft' ? 256 : 216;
    const masterPeak = intensity === 'soft' ? 0.14 : 0.24;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(masterPeak, now + 0.025);
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    master.connect(ctx.destination);

    // Authentic Tibetan singing bowl harmonic partial ratios + subtle acoustic beating
    const partials: Array<{ ratio: number; detuneHz: number; amp: number; decay: number }> = [
      { ratio: 1.0, detuneHz: 0, amp: 0.65, decay: duration },
      { ratio: 1.0, detuneHz: 1.15, amp: 0.35, decay: duration * 0.94 },
      { ratio: 2.756, detuneHz: 0, amp: 0.28, decay: duration * 0.72 },
      { ratio: 2.756, detuneHz: 1.9, amp: 0.16, decay: duration * 0.65 },
      { ratio: 5.404, detuneHz: 0, amp: 0.10, decay: duration * 0.42 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio + p.detuneHz, now);

      gain.gain.setValueAtTime(p.amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + p.decay + 0.08);
    });

    // Soft felt-mallet strike transient
    const strikeOsc = ctx.createOscillator();
    const strikeGain = ctx.createGain();
    strikeOsc.type = 'triangle';
    strikeOsc.frequency.setValueAtTime(baseFreq * 0.5, now);
    strikeOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.25, now + 0.09);
    strikeGain.gain.setValueAtTime(masterPeak * 0.35, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    strikeOsc.connect(strikeGain);
    strikeGain.connect(ctx.destination);
    strikeOsc.start(now);
    strikeOsc.stop(now + 0.13);
  }

  public playGentleChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [528, 1056, 1584];
    const amps = [0.11, 0.045, 0.02];

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amps[idx], now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4 - idx * 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    });
  }

  public playBreathCue(phase: 'inhale' | 'hold' | 'exhale'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    if (phase === 'inhale') {
      osc.frequency.setValueAtTime(288, now);
      osc.frequency.exponentialRampToValueAtTime(384, now + 0.45);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (phase === 'hold') {
      osc.frequency.setValueAtTime(432, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    } else {
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.55);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    }
  }

  private playSingleWoodfishTap(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(590, now);
    osc1.frequency.exponentialRampToValueAtTime(465, now + 0.09);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1180, now);
    osc2.frequency.exponentialRampToValueAtTime(920, now + 0.05);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720, now);
    filter.Q.setValueAtTime(2.6, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.42, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.22);
    osc2.stop(now + 0.22);
  }

  private startAmbientTrack(track: AmbientTrack, initialVol: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    const scaled = this.scaleVolume(track, initialVol);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(scaled, ctx.currentTime, 0.18);
    gain.connect(ctx.destination);

    if (track === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(520, ctx.currentTime);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4400, ctx.currentTime);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
      lfoGain.gain.setValueAtTime(420, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(gain);

      src.start();
      lfo.start();

      this.activeTracks[track] = {
        gain,
        cleanup: () => {
          try {
            src.stop();
            lfo.stop();
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignore already stopped
          }
        },
      };
    } else if (track === 'wind') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 6);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, ctx.currentTime);
      bp.Q.setValueAtTime(1.8, ctx.currentTime);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.075, ctx.currentTime);
      lfoGain.gain.setValueAtTime(180, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      src.connect(bp);
      bp.connect(gain);

      src.start();
      lfo.start();

      this.activeTracks[track] = {
        gain,
        cleanup: () => {
          try {
            src.stop();
            lfo.stop();
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        },
      };
    } else if (track === 'brown') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 6);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, ctx.currentTime);

      src.connect(lp);
      lp.connect(gain);
      src.start();

      this.activeTracks[track] = {
        gain,
        cleanup: () => {
          try {
            src.stop();
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        },
      };
    } else if (track === 'drone') {
      const freqs = [144, 216, 288, 432];
      const amps = [0.28, 0.36, 0.22, 0.14];
      const oscs: OscillatorNode[] = [];

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(680, ctx.currentTime);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.06, ctx.currentTime);
      lfoGain.gain.setValueAtTime(140, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const subGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + (i === 1 ? 0.45 : 0), ctx.currentTime);
        subGain.gain.setValueAtTime(amps[i], ctx.currentTime);
        osc.connect(subGain);
        subGain.connect(lp);
        osc.start();
        oscs.push(osc);
      });

      lp.connect(gain);
      lfo.start();

      this.activeTracks[track] = {
        gain,
        cleanup: () => {
          try {
            oscs.forEach((o) => o.stop());
            lfo.stop();
            gain.disconnect();
          } catch {
            // ignore
          }
        },
      };
    } else if (track === 'woodfish') {
      // Gentle rhythmic wooden fish tap every 1.45s
      this.playSingleWoodfishTap(ctx, gain);
      const timerId = window.setInterval(() => {
        if (this.ctx && this.ctx.state === 'running') {
          this.playSingleWoodfishTap(this.ctx, gain);
        }
      }, 1450);

      this.activeTracks[track] = {
        gain,
        cleanup: () => {
          window.clearInterval(timerId);
          try {
            gain.disconnect();
          } catch {
            // ignore
          }
        },
      };
    }
  }

  private scaleVolume(track: AmbientTrack, v: number): number {
    const clamped = Math.max(0, Math.min(1, v));
    const curves: Record<AmbientTrack, number> = {
      rain: 0.42,
      wind: 0.36,
      brown: 0.32,
      drone: 0.16,
      woodfish: 0.35,
    };
    return clamped * clamped * curves[track];
  }

  public setAmbientVolume(track: AmbientTrack, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volumes[track] = clamped;

    const existing = this.activeTracks[track];
    if (clamped <= 0.001) {
      if (existing) {
        if (this.ctx) {
          existing.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
          window.setTimeout(() => {
            if (this.volumes[track] <= 0.001 && this.activeTracks[track] === existing) {
              existing.cleanup();
              delete this.activeTracks[track];
            }
          }, 260);
        } else {
          existing.cleanup();
          delete this.activeTracks[track];
        }
      }
      return;
    }

    if (!existing) {
      this.startAmbientTrack(track, clamped);
    } else if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      existing.gain.gain.setTargetAtTime(
        this.scaleVolume(track, clamped),
        this.ctx.currentTime,
        0.12
      );
    }
  }

  public getAmbientVolumes(): Record<AmbientTrack, number> {
    return { ...this.volumes };
  }

  public stopAllAmbient(): void {
    (['rain', 'wind', 'brown', 'drone', 'woodfish'] as AmbientTrack[]).forEach((track) => {
      this.setAmbientVolume(track, 0);
    });
  }

  public isAnyAmbientPlaying(): boolean {
    return Object.values(this.volumes).some((v) => v > 0.001);
  }
}

export const audioEngine = new ZenAudioEngine();
