// 그림은 모두 코드로 그린다. 유닛은 캡슐 반쪽에서 튀어나온 장난감, 몹은 먼지와 잡동사니
import { GRADES, type UnitDef } from '../data/units';
import type { MobType } from '../data/content';

type C = CanvasRenderingContext2D;
const INK = '#2a1f1a', TAU = Math.PI * 2;
const HUE: Record<string, number> = { b0: 28, b1: 96, b2: 185, b3: 215, b4: 45, b5: 205, b6: 250, b7: 170, c0: 110, c1: 20, c2: 48, c3: 85, c4: 350, c5: 25, c6: 8, c7: 265, m0: 330, m1: 285, m2: 195, m3: 310, m4: 200, m5: 165, m6: 40, m7: 28, king: 35, clown: 0, god: 275, monk: 32, piggy: 340, robot: 200, shadow: 260, cuckoo: 25 };

function dot(c: C, x: number, y: number, r: number, f: string, line = 0) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
}
function poly(c: C, pts: number[][], f: string, line = 4) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = f; c.fill(); if (line) { c.lineWidth = line; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); }
}
function star(c: C, x: number, y: number, r: number, f: string, line = 3) {
  poly(c, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), f, line);
}
function eyes(c: C, x: number, y: number, gap: number, r: number, mood: 'cute' | 'angry' | 'sleepy' = 'cute') {
  for (const s of [-1, 1]) {
    if (mood === 'sleepy') { c.beginPath(); c.arc(x + s * gap, y, r, 0, Math.PI); c.lineWidth = r * 0.6; c.strokeStyle = INK; c.stroke(); continue; }
    dot(c, x + s * gap, y, r, INK); dot(c, x + s * gap - r * 0.3, y - r * 0.35, r * 0.36, '#fff');
    if (mood === 'angry') { c.beginPath(); c.moveTo(x + s * (gap + r * 1.2), y - r * 1.8); c.lineTo(x + s * (gap - r * 0.9), y - r * 1.0); c.lineWidth = r * 0.55; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(); }
  }
}

/** 160×160 */
export function drawUnit(c: C, d: UnitDef) {
  const g = GRADES[d.g], h = HUE[d.id] ?? 30, body = `hsl(${h} 62% 66%)`, dark = `hsl(${h} 50% 45%)`, pale = `hsl(${h} 70% 86%)`;
  c.save(); c.lineCap = 'round';
  // 뒤: 높은 등급의 빛살과 날개
  if (d.g >= 5) for (let i = 0; i < 12; i++) { c.save(); c.translate(80, 74); c.rotate((i * TAU) / 12); c.globalAlpha = 0.35; poly(c, [[-5, 0], [5, 0], [0, -76]], g.color, 0); c.restore(); }
  if (d.g === 7 || d.id === 'god') for (const s of [-1, 1]) { c.save(); c.translate(80, 78); c.scale(s, 1); poly(c, [[20, 0], [72, -44], [66, -14], [76, -6], [60, 12], [62, 24], [24, 22]], d.id === 'god' ? '#6a5a86' : '#fff8e6'); c.restore(); }
  // 캡슐 아래 반쪽
  c.beginPath(); c.arc(80, 104, 46, 0, Math.PI); c.closePath(); c.fillStyle = g.color; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(80, 104, 33, 0.35, 1.1); c.lineWidth = 6; c.strokeStyle = '#ffffff99'; c.stroke();
  // 몸
  c.beginPath(); c.ellipse(80, 100, 30, 24, 0, Math.PI, TAU); c.fillStyle = dark; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  // 머리
  if (d.id === 'robot') { c.beginPath(); c.roundRect(48, 40, 64, 54, 10); c.fillStyle = body; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); }
  else dot(c, 80, 68, 33, d.id === 'shadow' ? '#3a3350' : body, 5);
  if (d.id === 'cuckoo') { dot(c, 80, 68, 25, '#fff6df', 3); }
  if (d.id === 'm7') { dot(c, 54, 42, 12, body, 4); dot(c, 106, 42, 12, body, 4); }
  if (d.id === 'shadow') { dot(c, 69, 68, 6, '#ffe58a'); dot(c, 91, 68, 6, '#ffe58a'); }
  else eyes(c, 80, 69, 12, 5.5, d.id === 'god' ? 'angry' : d.id === 'monk' || d.id === 'm7' ? 'sleepy' : 'cute');
  c.globalAlpha = 0.5; dot(c, 60, 79, 5, '#ff7d6e'); dot(c, 100, 79, 5, '#ff7d6e'); c.globalAlpha = 1;
  if (d.id === 'piggy') { c.beginPath(); c.ellipse(80, 82, 11, 8, 0, 0, TAU); c.fillStyle = pale; c.fill(); c.lineWidth = 3; c.stroke(); dot(c, 76, 82, 2, INK); dot(c, 84, 82, 2, INK); }
  else if (d.id === 'clown') { dot(c, 80, 78, 7, '#e8402f', 3); }
  else { c.beginPath(); c.arc(80, 78, 5, 0.2, Math.PI - 0.2); c.lineWidth = 3; c.strokeStyle = d.id === 'shadow' ? '#ffe58a' : INK; c.stroke(); }
  // 모자
  if (d.id === 'king') poly(c, [[54, 42], [50, 14], [67, 28], [80, 8], [93, 28], [110, 14], [106, 42]], '#cfcabd');
  else if (d.id === 'clown') { dot(c, 48, 50, 13, '#e8402f', 4); dot(c, 112, 50, 13, '#3f8fe0', 4); poly(c, [[62, 40], [80, 6], [98, 40]], '#f5b83d'); }
  else if (d.id === 'cuckoo') poly(c, [[38, 46], [80, 12], [122, 46]], '#8a4b2b');
  else if (d.id === 'robot') { c.beginPath(); c.moveTo(80, 40); c.lineTo(88, 22); c.lineWidth = 5; c.stroke(); dot(c, 90, 18, 7, '#e8402f', 3); }
  else if (d.id === 'monk') { c.beginPath(); c.arc(80, 98, 24, Math.PI, TAU); c.setLineDash([1, 9]); c.lineWidth = 8; c.strokeStyle = '#7a3d1d'; c.stroke(); c.setLineDash([]); }
  else if (d.kind === 'bow' && d.g < 8) { poly(c, [[46, 52], [58, 32], [92, 26], [116, 48]], dark); c.beginPath(); c.moveTo(96, 32); c.quadraticCurveTo(108, 8, 124, 12); c.lineWidth = 7; c.strokeStyle = g.color; c.stroke(); }
  else if (d.kind === 'cannon' && d.g < 8) { c.beginPath(); c.arc(80, 54, 31, Math.PI, TAU); c.closePath(); c.fillStyle = dark; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); dot(c, 80, 40, 6, g.color, 3); }
  else if (d.kind === 'magic' && d.g < 8 && d.id !== 'm7') { poly(c, [[44, 48], [84, 2], [116, 48]], dark); star(c, 82, 32, 9, g.color, 2); }
  if (d.g === 6 || d.g === 7) for (const [x, y] of [[36, 30], [126, 34], [80, -2]]) star(c, x, y + 6, 8, g.color, 2);
  // 무기
  if (d.kind === 'bow') {
    c.beginPath(); c.arc(112, 96, 24, -1.3, 1.3); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#d99a55'; c.stroke();
    c.beginPath(); c.moveTo(118, 73); c.lineTo(118, 119); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
    c.beginPath(); c.moveTo(100, 96); c.lineTo(146, 96); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); poly(c, [[142, 89], [156, 96], [142, 103]], g.color, 2);
  } else if (d.kind === 'cannon') {
    c.save(); c.translate(108, 104); c.rotate(-0.35); c.beginPath(); c.roundRect(-14, -13, 50, 26, 8); c.fillStyle = '#5b6470'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.roundRect(28, -16, 12, 32, 4); c.fillStyle = g.color; c.fill(); c.stroke(); c.restore();
  } else { c.beginPath(); c.moveTo(114, 124); c.lineTo(130, 78); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#d99a55'; c.stroke(); star(c, 132, 70, 15, g.color); }
  c.restore();
}

const MOB_COLOR: Record<MobType, string> = { grunt: '#9a9186', swarm: '#c9b8d6', runner: '#d08a4e', armor: '#8fa3ad', healer: '#e9a4a4', split: '#8fb389', bit: '#b9d4b3', treasure: '#ffd04f', elite: '#6f6478', boss: '#6f6478' };
function fuzz(c: C, x: number, y: number, r: number, f: string, n = 18, depth = 0.16) {
  c.beginPath();
  for (let i = 0; i <= n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r : r * (1 - depth); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fillStyle = f; c.fill(); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
}
/** 100×100 */
export function drawMob(c: C, t: MobType) {
  const f = MOB_COLOR[t];
  c.save();
  if (t === 'runner') { dot(c, 50, 50, 34, f, 4); dot(c, 50, 50, 24, '#e6a869', 2); eyes(c, 50, 46, 10, 5, 'angry'); dot(c, 42, 62, 3, INK); dot(c, 58, 62, 3, INK); }
  else if (t === 'armor') { c.beginPath(); c.roundRect(18, 20, 64, 62, 10); c.fillStyle = f; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); for (const y of [34, 70]) { c.beginPath(); c.moveTo(20, y); c.lineTo(80, y); c.lineWidth = 3; c.stroke(); } eyes(c, 50, 52, 12, 6, 'angry'); }
  else if (t === 'treasure') { dot(c, 50, 50, 32, f, 4); star(c, 50, 36, 9, '#fff3c0', 2); eyes(c, 50, 54, 10, 5); }
  else {
    const r = t === 'elite' ? 46 : t === 'swarm' ? 28 : t === 'bit' ? 22 : 36;
    fuzz(c, 50, 50, r, f, t === 'elite' ? 24 : 18, t === 'split' ? 0.28 : 0.16);
    eyes(c, 50, 48, r * 0.3, r * 0.15, t === 'elite' ? 'angry' : 'cute');
    if (t === 'healer') { c.save(); c.translate(50, 26); c.rotate(-0.3); c.beginPath(); c.roundRect(-18, -7, 36, 14, 6); c.fillStyle = '#fff2dc'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore(); }
  }
  c.restore();
}

/** 보스 0~9, 200×200 */
export function drawBoss(c: C, i: number) {
  const X = 100, Y = 106;
  c.save(); c.lineCap = 'round';
  const face = (y = Y, gap = 24, r = 11) => { eyes(c, X, y, gap, r, 'angry'); c.beginPath(); c.arc(X, y + 34, 16, Math.PI + 0.4, TAU - 0.4); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); };
  const box = (x: number, y: number, w: number, h: number, r: number, f: string) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); };
  if (i === 0) { fuzz(c, X, Y, 80, '#8d8479', 30); poly(c, [[60, 40], [56, 6], [80, 24], [100, 2], [120, 24], [144, 6], [140, 40]], '#f5b83d', 6); face(); }
  else if (i === 1) { box(36, 34, 128, 146, 18, '#93a7b3'); box(30, 26, 140, 24, 10, '#c4d2da'); box(50, 78, 100, 34, 8, '#33424c'); dot(c, 80, 95, 8, '#ff5b45'); dot(c, 120, 95, 8, '#ff5b45'); box(150, 90, 40, 56, 14, '#d8412f'); }
  else if (i === 2) { fuzz(c, X, Y, 78, '#c3a8d8', 26, 0.24); for (const s of [-1, 1]) fuzz(c, X + s * 66, 164, 22, '#dcc9ea', 12, 0.24); poly(c, [[70, 34], [74, 10], [100, 28], [126, 10], [130, 34]], '#f0457a', 5); face(); }
  else if (i === 3) { c.shadowColor = '#ffe58a'; c.shadowBlur = 30; dot(c, X, 88, 66, '#ffe9a0', 6); c.shadowBlur = 0; box(72, 146, 56, 40, 8, '#8a939c'); c.beginPath(); c.moveTo(80, 60); c.lineTo(92, 42); c.lineTo(108, 60); c.lineTo(120, 42); c.lineWidth = 5; c.strokeStyle = '#d98a1f'; c.stroke(); face(92, 22, 10); }
  else if (i === 4) { dot(c, X, 92, 66, '#f0c39c', 6); c.beginPath(); c.arc(X, 82, 68, Math.PI, TAU); c.fillStyle = '#a63c2b'; c.fill(); c.lineWidth = 6; c.stroke(); for (const s of [-1, 1]) fuzz(c, X + s * 70, 100, 24, '#a63c2b', 10, 0.2); poly(c, [[50, 190], [72, 148], [128, 148], [150, 190]], '#3f8f8a', 6); face(104, 24, 11); }
  else if (i === 5) { poly(c, [[40, 60], [36, 16], [74, 40], [126, 40], [164, 16], [160, 60]], '#6b5240', 6); dot(c, X, 108, 72, '#8a6b52', 6); dot(c, 72, 92, 28, '#f3e3c8', 5); dot(c, 128, 92, 28, '#f3e3c8', 5); eyes(c, X, 92, 28, 12, 'sleepy'); poly(c, [[90, 112], [110, 112], [100, 134]], '#f5b83d', 5); }
  else if (i === 6) { c.save(); c.beginPath(); c.rect(0, 0, 100, 200); c.clip(); dot(c, X, Y, 74, '#5fa8e8', 6); c.restore(); c.save(); c.beginPath(); c.rect(100, 0, 100, 200); c.clip(); dot(c, X, Y, 74, '#f0713c', 6); c.restore(); c.beginPath(); c.moveTo(100, 30); for (let y = 30, k = 0; y < 184; y += 14, k++) c.lineTo(100 + (k % 2 ? 8 : -8), y); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); face(); }
  else if (i === 7) { box(28, 28, 144, 148, 14, '#7a6a55'); box(44, 44, 112, 116, 8, '#94825f'); dot(c, X, 128, 22, '#c9b98c', 5); c.beginPath(); c.moveTo(X, 110); c.lineTo(X, 146); c.moveTo(82, 128); c.lineTo(118, 128); c.lineWidth = 5; c.stroke(); eyes(c, X, 78, 24, 11, 'angry'); }
  else if (i === 8) { box(30, 110, 140, 70, 10, '#a8804f'); box(46, 66, 60, 54, 6, '#4f7fa8'); dot(c, 128, 84, 34, '#c95b4b', 6); poly(c, [[74, 68], [92, 18], [112, 66]], '#e0c060', 6); eyes(c, X, 138, 30, 13, 'angry'); }
  else { dot(c, X, X, 82, '#22304a', 7); dot(c, X, X, 66, '#f6ead0', 5); for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12; dot(c, X + Math.cos(a) * 56, X + Math.sin(a) * 56, k % 3 ? 3 : 6, INK); } c.beginPath(); c.moveTo(X, X); c.lineTo(X, 52); c.moveTo(X, X); c.lineTo(94, 60); c.lineWidth = 7; c.strokeStyle = '#d8412f'; c.stroke(); eyes(c, X, 112, 24, 11, 'angry'); }
  c.restore();
}

export function canvas(w: number, h: number, scale: number, draw: (c: C) => void): HTMLCanvasElement {
  const el = document.createElement('canvas'); el.width = w * scale; el.height = h * scale;
  const c = el.getContext('2d')!; c.scale(scale, scale); draw(c);
  return el;
}
const cache = new Map<string, string>();
/** 단추·목록에 쓰는 유닛 그림 주소 */
export function unitImg(d: UnitDef): string {
  let s = cache.get(d.id);
  if (!s) cache.set(d.id, (s = canvas(160, 160, 1, c => drawUnit(c, d)).toDataURL()));
  return s;
}
