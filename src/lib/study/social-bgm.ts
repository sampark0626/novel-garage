"use client";

export type BgmZone = 1 | 2 | 3;

interface BgmPreset {
  bpm: number;
  rootHz: number;
  /** Intervals in semitones from rootHz */
  scale: number[];
  pattern: number[];
  breezeGain: number;
  label: string;
}

const CASE_BGM_PRESETS: Record<string, BgmPreset> = {
  "case-01": {
    bpm: 78,
    rootHz: 220, // A3 평조/궁정풍 단아함
    scale: [0, 2, 5, 7, 9, 12, 14, 17],
    pattern: [0, 2, 4, 5, 4, 2, 1, 2],
    breezeGain: 0.014,
    label: "종갓집 고택 서정 선율",
  },
  "case-02": {
    bpm: 84,
    rootHz: 246.94, // B3 집현전 지혜의 선율
    scale: [0, 2, 5, 7, 10, 12, 14, 17],
    pattern: [0, 3, 2, 4, 5, 3, 2, 0],
    breezeGain: 0.012,
    label: "집현전 서고 신비 선율",
  },
  "case-03": {
    bpm: 92,
    rootHz: 196, // G3 계면조 긴장·전란
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    pattern: [0, 1, 3, 4, 3, 1, 2, 0],
    breezeGain: 0.022,
    label: "남한산성 칼바람 전란 테마",
  },
  "case-04": {
    bpm: 86,
    rootHz: 261.63, // C4 수원 화성 평온한 개혁
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    pattern: [0, 2, 3, 5, 4, 3, 2, 1],
    breezeGain: 0.012,
    label: "수원 화성 실학 행진 테마",
  },
  "case-05": {
    bpm: 96,
    rootHz: 293.66, // D4 5일장 활기찬 민속 5음계
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    pattern: [0, 2, 4, 5, 4, 3, 2, 4],
    breezeGain: 0.014,
    label: "조선 장터 흥겨운 미스터리 테마",
  },
  "case-06": {
    bpm: 82,
    rootHz: 207.65, // G#3 바닷가 해무 종소리
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    pattern: [0, 2, 1, 4, 3, 2, 0, 1],
    breezeGain: 0.024,
    label: "강화도 해무 초지진 테마",
  },
  "case-07": {
    bpm: 90,
    rootHz: 246.94, // B3 독립문 장엄
    scale: [0, 2, 5, 7, 9, 12, 14, 17],
    pattern: [0, 2, 4, 5, 6, 4, 3, 2],
    breezeGain: 0.016,
    label: "독립문 자주독립 선율",
  },
  "case-08": {
    bpm: 98,
    rootHz: 220, // A3 근대 전차·교환국 오스티나토
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    pattern: [0, 4, 2, 5, 3, 4, 1, 3],
    breezeGain: 0.015,
    label: "한성 전차·교환국 미스터리 오스티나토",
  },
  "case-09": {
    bpm: 88,
    rootHz: 185, // F#3 중명전·항일 의병 비장 선율
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    pattern: [0, 1, 4, 3, 2, 5, 3, 1],
    breezeGain: 0.022,
    label: "중명전·항일 의병 비장 선율",
  },
};

function semiToHz(rootHz: number, semis: number): number {
  return rootHz * Math.pow(2, semis / 12);
}

/**
 * Multi-layer procedural Web Audio Korean Mystery BGM & Zone Tension synthesizer.
 * Zero external audio dependencies; unlocks cleanly on user interaction.
 */
export class SocialBgmController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padOsc1: OscillatorNode | null = null;
  private padOsc2: OscillatorNode | null = null;
  private breezeSource: AudioBufferSourceNode | null = null;
  private breezeGain: GainNode | null = null;
  private timerId: number | null = null;

  private enabled = true;
  private running = false;
  private caseId = "case-01";
  private zone: BgmZone = 1;
  private bossActive = false;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public start(caseId: string): void {
    this.caseId = caseId;
    if (this.running) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const preset = CASE_BGM_PRESETS[caseId] ?? CASE_BGM_PRESETS["case-01"];
      const master = ctx.createGain();
      master.gain.value = this.enabled ? 0.45 : 0.0001;
      master.connect(ctx.destination);
      this.masterGain = master;

      // 1. Warm atmospheric low-pass drone pad
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 460;
      const padGain = ctx.createGain();
      padGain.gain.value = 0.07;

      const osc1 = ctx.createOscillator();
      osc1.type = "triangle";
      osc1.frequency.value = preset.rootHz * 0.5;
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = semiToHz(preset.rootHz * 0.5, 7);

      osc1.connect(padFilter);
      osc2.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(master);
      osc1.start();
      osc2.start();
      this.padOsc1 = osc1;
      this.padOsc2 = osc2;

      // 2. Gentle filtered ambient breeze layer
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 580;
      band.Q.value = 1.6;

      const bGain = ctx.createGain();
      bGain.gain.value = preset.breezeGain;
      noise.connect(band);
      band.connect(bGain);
      bGain.connect(master);
      noise.start();
      this.breezeSource = noise;
      this.breezeGain = bGain;

      // 3. Step sequencer for Korean Pentatonic Plucks & Zone 2 Boss Tension Pulse
      this.running = true;
      this.stepIdx = 0;
      const intervalMs = Math.round((60 / preset.bpm / 2) * 1000);
      this.timerId = window.setInterval(() => this.tick(), intervalMs);
    } catch {
      this.running = false;
    }
  }

  private tick(): void {
    if (!this.running || !this.enabled || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
      return;
    }

    const preset = CASE_BGM_PRESETS[this.caseId] ?? CASE_BGM_PRESETS["case-01"];
    const step = this.stepIdx++;
    const now = this.ctx.currentTime;

    // Plucked Korean string note every 2nd/3rd beat feel
    const noteIndex = preset.pattern[step % preset.pattern.length];
    const semi = preset.scale[noteIndex % preset.scale.length];
    const freq = semiToHz(preset.rootHz, semi) * (this.zone === 3 ? 1.25 : 1.0);

    if (step % 2 === 0 || (this.bossActive && step % 4 === 3)) {
      const pluck = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      pluck.type = this.zone === 2 && this.bossActive ? "sawtooth" : "triangle";
      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(
        this.zone === 2 && this.bossActive ? 1400 : 1900,
        now
      );
      filt.frequency.exponentialRampToValueAtTime(340, now + 0.55);

      pluck.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(
        this.zone === 2 && this.bossActive ? 0.055 : 0.065,
        now + 0.015
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      pluck.connect(filt);
      filt.connect(gain);
      gain.connect(this.masterGain);
      pluck.start(now);
      pluck.stop(now + 0.68);
    }

    // Deep tension heartbeat pulse in Zone 2 when Boss is active
    if (this.zone === 2 && this.bossActive && step % 2 === 0) {
      const drum = this.ctx.createOscillator();
      const dGain = this.ctx.createGain();
      drum.type = "sine";
      drum.frequency.setValueAtTime(step % 4 === 0 ? 78 : 65, now);
      drum.frequency.exponentialRampToValueAtTime(38, now + 0.22);

      dGain.gain.setValueAtTime(0.0001, now);
      dGain.gain.exponentialRampToValueAtTime(0.11, now + 0.014);
      dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      drum.connect(dGain);
      dGain.connect(this.masterGain);
      drum.start(now);
      drum.stop(now + 0.26);
    }

    // Hopeful high chime once inside Zone 3 rescue/exit terrace
    if (this.zone === 3 && step % 8 === 0) {
      const bell = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(freq * 2, now);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.exponentialRampToValueAtTime(0.038, now + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      bell.connect(bGain);
      bGain.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + 0.95);
    }
  }

  public setZoneState(zone: BgmZone, bossActive: boolean): void {
    this.zone = zone;
    this.bossActive = bossActive;
    if (this.breezeGain && this.ctx) {
      const preset = CASE_BGM_PRESETS[this.caseId] ?? CASE_BGM_PRESETS["case-01"];
      this.breezeGain.gain.setTargetAtTime(
        zone === 2 && bossActive ? preset.breezeGain * 1.45 : preset.breezeGain,
        this.ctx.currentTime,
        0.3
      );
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        enabled ? 0.45 : 0.0001,
        this.ctx.currentTime,
        0.08
      );
    }
    if (enabled && !this.running) {
      this.start(this.caseId);
    }
  }

  public stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    try {
      this.padOsc1?.stop();
      this.padOsc2?.stop();
      this.breezeSource?.stop();
    } catch {
      // ignore already stopped
    }
    this.padOsc1 = null;
    this.padOsc2 = null;
    this.breezeSource = null;
    this.breezeGain = null;
    if (this.masterGain) {
      this.masterGain.disconnect();
      this.masterGain = null;
    }
  }
}

export function getBgmThemeLabel(caseId: string): string {
  return (CASE_BGM_PRESETS[caseId] ?? CASE_BGM_PRESETS["case-01"]).label;
}
