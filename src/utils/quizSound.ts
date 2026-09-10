/**
 * Web Audio API based sound synthesizer for interactive Quiz Mode.
 * Completely self-contained, offline-safe, zero network latency.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx && typeof window !== "undefined") {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  } catch (e) {
    return null;
  }
}

/**
 * Play an energetic Kahoot-style ascending chime for correct answers
 */
export function playCorrectSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  const startTime = ctx.currentTime;

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime + i * 0.08);

    gain.gain.setValueAtTime(0, startTime + i * 0.08);
    gain.gain.linearRampToValueAtTime(0.18, startTime + i * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + i * 0.08 + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime + i * 0.08);
    osc.stop(startTime + i * 0.08 + 0.3);
  });
}

/**
 * Play a gentle low buzzer for incorrect answer
 */
export function playWrongSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(180, startTime);
  osc.frequency.exponentialRampToValueAtTime(120, startTime + 0.25);

  gain.gain.setValueAtTime(0.15, startTime);
  gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.28);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.3);
}

/**
 * Play celebratory fanfare on quiz completion
 */
export function playFanfareSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  const startTime = ctx.currentTime;

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startTime + i * 0.1);

    gain.gain.setValueAtTime(0.2, startTime + i * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + i * 0.1 + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime + i * 0.1);
    osc.stop(startTime + i * 0.1 + 0.45);
  });
}
