"use client";

let audioCtx: AudioContext | null = null;
let mutedFlag = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined" || mutedFlag) return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function setSoundMuted(muted: boolean) {
  mutedFlag = muted;
}

export function isSoundMuted(): boolean {
  return mutedFlag;
}

export function playTone(
  freq: number,
  duration = 0.14,
  type: OscillatorType = "sine",
  volume = 0.08,
  slideTo?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio context restrictions
  }
}

export const gameSfx = {
  pop: () => playTone(520, 0.11, "triangle", 0.09, 880),
  click: () => playTone(440, 0.06, "sine", 0.05, 520),
  correct: () => {
    playTone(523.25, 0.12, "triangle", 0.08);
    setTimeout(() => playTone(659.25, 0.14, "triangle", 0.08), 80);
    setTimeout(() => playTone(783.99, 0.22, "triangle", 0.09), 160);
  },
  wrong: () => playTone(240, 0.22, "sawtooth", 0.05, 160),
  jump: () => playTone(280, 0.14, "triangle", 0.07, 560),
  coin: () => {
    playTone(987.77, 0.09, "sine", 0.07);
    setTimeout(() => playTone(1318.51, 0.16, "sine", 0.08), 65);
  },
  unlock: () => {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.18, "triangle", 0.07), i * 75);
    });
  },
  fanfare: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.28, "triangle", 0.085), i * 100);
    });
  },
  tick: () => playTone(760, 0.04, "square", 0.025),
  beat: (lane: number) => {
    const freqs = [261.63, 329.63, 392.0, 523.25];
    playTone(freqs[lane % 4], 0.13, "triangle", 0.09);
  },
};

export function triggerConfetti(colors?: string[]) {
  void import("canvas-confetti").then(({ default: confetti }) => {
    confetti({
      particleCount: 85,
      spread: 70,
      origin: { y: 0.62 },
      colors: colors ?? ["#5a126f", "#d84b8c", "#e5bc5b", "#9c1c6b", "#ff7eb6"],
    });
  }).catch(() => {});
}
