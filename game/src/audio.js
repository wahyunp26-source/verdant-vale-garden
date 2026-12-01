// Verdant Vale — procedural WebAudio sounds. No audio files, no network:
// every effect is a small oscillator / noise envelope built at runtime.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export function playPlant() {
  tone(320, 0.12, 'sine', 0.18, 0, 520);
  tone(640, 0.1, 'triangle', 0.1, 0.06);
}

export function playWater() {
  noiseBurst(0.35, 0.16, 1200);
  tone(500, 0.3, 'sine', 0.06, 0, 220);
}

export function playHarvest() {
  tone(523, 0.1, 'triangle', 0.16);
  tone(659, 0.1, 'triangle', 0.16, 0.08);
  tone(784, 0.16, 'triangle', 0.18, 0.16);
}

export function playCoin() {
  tone(988, 0.09, 'square', 0.07);
  tone(1319, 0.14, 'square', 0.07, 0.07);
}

export function playError() {
  tone(160, 0.18, 'sawtooth', 0.08, 0, 110);
}

export function playDay() {
  tone(392, 0.12, 'sine', 0.12);
  tone(523, 0.12, 'sine', 0.12, 0.1);
  tone(659, 0.2, 'sine', 0.12, 0.2);
}

export function playQuest() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, i * 0.09));
}

export function playWeed() {
  noiseBurst(0.15, 0.14, 700);
  tone(220, 0.12, 'square', 0.06, 0, 330);
}

export function playClick() {
  tone(700, 0.05, 'sine', 0.08);
}
