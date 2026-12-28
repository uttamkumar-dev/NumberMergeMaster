const AudioCtx = window.AudioContext || window.webkitAudioContext;
let ctx = null;
function playTone(freq, type, duration, vol = 0.2) {
  if (!ctx) ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + duration);
}
window.SFX = {
  place: () => playTone(300, 'sine', 0.08),
  merge: (combo = 1) => playTone(400 + (combo * 80), 'triangle', 0.15, 0.25),
  over: () => { playTone(250, 'sawtooth', 0.2); setTimeout(() => playTone(180, 'sawtooth', 0.3), 180); }
};
