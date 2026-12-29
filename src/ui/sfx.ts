let ac: AudioContext | null = null;
export const sound = { mute: false };
const last: Record<string, number> = {};

function tone(f: number, at: number, len: number, type: OscillatorType, vol: number, to = f) {
  const t = ac!.currentTime + at, o = ac!.createOscillator(), g = ac!.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac!.destination); o.start(t); o.stop(t + len);
}
const chord = (fs: number[], gap: number, vol = 0.08) => fs.forEach((f, i) => tone(f, i * gap, 0.5, 'triangle', vol));
const S = {
  pull: () => tone(420, 0, 0.07, 'square', 0.025, 620),
  merge: () => chord([523, 784], 0.06, 0.05),
  sell: () => tone(900, 0, 0.08, 'triangle', 0.05, 1300),
  up: () => chord([392, 523, 659], 0.05, 0.05),
  no: () => tone(160, 0, 0.14, 'square', 0.03, 120),
  die: () => tone(260, 0, 0.05, 'triangle', 0.02, 130),
  boss: () => { tone(110, 0, 0.7, 'sawtooth', 0.06, 70); tone(82, 0.25, 0.8, 'sawtooth', 0.06, 55); },
  win: () => chord([523, 659, 784, 1047], 0.1),
  lose: () => chord([392, 330, 262], 0.18),
  mission: () => chord([659, 880, 988, 1319], 0.08, 0.07),
  legend: () => chord([523, 659, 784, 1047], 0.07),
  relic: () => chord([440, 659, 880, 1175, 1319], 0.08),
  myth: () => { tone(80, 0, 1, 'sine', 0.2, 40); chord([523, 698, 880, 1047, 1397, 1760], 0.09); },
};
export function sfx(k: keyof typeof S) {
  if (sound.mute) return;
  const now = performance.now();
  if (now - (last[k] ?? 0) < 50) return;
  last[k] = now;
  try { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume(); S[k](); } catch { /* 소리를 못 내는 환경 */ }
}
