// Lightweight Web Audio API pentatonic Wuxia ambience (zero external assets)
const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

let ctx: AudioContext | null = null;
let timerId: number | null = null;
let playing = false;

function playPluck(audioCtx: AudioContext, freq: number): void {
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 2.7);
}

export function isAmbiencePlaying(): boolean {
  return playing;
}

export function toggleAmbience(): boolean {
  if (typeof window === 'undefined') return false;
  if (playing) {
    playing = false;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    return false;
  }

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  playing = true;
  const note = () => {
    if (!ctx || !playing) return;
    const freq = PENTATONIC_HZ[Math.floor(Math.random() * PENTATONIC_HZ.length)];
    playPluck(ctx, freq);
  };
  note();
  timerId = window.setInterval(note, 2900);
  return true;
}
