// Ember Reach — ship sounds, synthesized in code: no audio files, no
// network, just the Web Audio oscillator. Sound is garnish; every event it
// marks also lands visually, so silence costs nothing.

let audioCtx = null;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

function blip(freq, dur, type, gain, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain || 0.06, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function soundScan() {
  blip(880, 0.35, "sine", 0.05, 440);
}

export function soundDiscovery() {
  blip(523, 0.14, "triangle", 0.07);
  setTimeout(() => blip(659, 0.14, "triangle", 0.07), 110);
  setTimeout(() => blip(784, 0.28, "triangle", 0.08), 220);
}

export function soundRefuel() {
  blip(330, 0.2, "sine", 0.05, 520);
}

export function soundAlarm() {
  blip(220, 0.3, "square", 0.04, 180);
}
