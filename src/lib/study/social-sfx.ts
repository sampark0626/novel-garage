"use client";

export type SocialSfxKind =
  | "step"
  | "interact"
  | "ritual"
  | "correct"
  | "wrong"
  | "bossHit"
  | "barrier"
  | "rescue"
  | "trap"
  | "victory";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  peakGain: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Play crisp procedural Web Audio SFX without external audio files. */
export function playSocialSfx(kind: SocialSfxKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (kind) {
      case "step":
        scheduleTone(ctx, 165, 0, 0.045, "triangle", 0.025);
        break;
      case "interact":
        scheduleTone(ctx, 520, 0, 0.07, "sine", 0.06);
        scheduleTone(ctx, 680, 0.04, 0.07, "sine", 0.05);
        break;
      case "ritual":
        scheduleTone(ctx, 392, 0, 0.14, "sine", 0.08);
        scheduleTone(ctx, 493.88, 0.09, 0.14, "sine", 0.08);
        scheduleTone(ctx, 587.33, 0.18, 0.24, "triangle", 0.09);
        break;
      case "correct":
        scheduleTone(ctx, 523.25, 0, 0.11, "sine", 0.08);
        scheduleTone(ctx, 659.25, 0.07, 0.12, "sine", 0.08);
        scheduleTone(ctx, 783.99, 0.14, 0.22, "triangle", 0.09);
        break;
      case "wrong":
        scheduleTone(ctx, 240, 0, 0.12, "sawtooth", 0.045);
        scheduleTone(ctx, 185, 0.11, 0.18, "sawtooth", 0.045);
        break;
      case "bossHit":
        scheduleTone(ctx, 130, 0, 0.18, "sawtooth", 0.08);
        scheduleTone(ctx, 740, 0.02, 0.14, "square", 0.05);
        scheduleTone(ctx, 440, 0.1, 0.18, "triangle", 0.07);
        break;
      case "barrier":
        scheduleTone(ctx, 329.63, 0, 0.1, "triangle", 0.08);
        scheduleTone(ctx, 440, 0.07, 0.1, "triangle", 0.08);
        scheduleTone(ctx, 554.37, 0.14, 0.12, "triangle", 0.08);
        scheduleTone(ctx, 659.25, 0.21, 0.28, "sine", 0.09);
        break;
      case "rescue":
        scheduleTone(ctx, 440, 0, 0.12, "sine", 0.08);
        scheduleTone(ctx, 554.37, 0.08, 0.12, "sine", 0.08);
        scheduleTone(ctx, 659.25, 0.16, 0.26, "sine", 0.09);
        break;
      case "trap":
        scheduleTone(ctx, 280, 0, 0.14, "sawtooth", 0.07);
        scheduleTone(ctx, 210, 0.12, 0.14, "sawtooth", 0.07);
        scheduleTone(ctx, 150, 0.24, 0.24, "sawtooth", 0.07);
        break;
      case "victory":
        scheduleTone(ctx, 523.25, 0, 0.12, "triangle", 0.08);
        scheduleTone(ctx, 659.25, 0.1, 0.12, "triangle", 0.08);
        scheduleTone(ctx, 783.99, 0.2, 0.12, "triangle", 0.08);
        scheduleTone(ctx, 1046.5, 0.3, 0.36, "sine", 0.1);
        break;
    }
  } catch {
    // Ignore Web Audio errors on restricted devices
  }
}
