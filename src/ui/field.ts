import Phaser from 'phaser';
import { bossOf, isBoss, mods, move, step, TICK, type Fx, type Game } from '../core/game';
import { CELL, COLS, FX, FY, PATH, ROWS, SLOTS, slotPos, VIEW } from '../core/path';
import { ALL_UNITS, GRADES, UNITS } from '../data/units';
import { MOBS, type MobType } from '../data/content';
import { canvas, drawBoss, drawMob, drawUnit } from './art';
import { sfx } from './sfx';

const Z = 2; // 화면이 선명하도록 두 배로 그린다
const COLOR = GRADES.map(g => Phaser.Display.Color.HexStringToColor(g.color).color);
const MAX_SHOTS = 70, MAX_NUM = 24;

export interface Host { st: Game | null; speed: number; paused: boolean; selected: number | null; select(i: number | null): void; frame(): void; slowmo: number }

export function startField(parent: string, host: Host): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO, parent, transparent: true, banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: VIEW.w * Z, height: VIEW.h * Z },
    scene: new FieldScene(host),
  });
}

interface Slot { box: Phaser.GameObjects.Container; sig: string; kick: number }

class FieldScene extends Phaser.Scene {
  private acc = 0;
  private g!: Phaser.GameObjects.Graphics;
  private top!: Phaser.GameObjects.Graphics;
  private slots: Slot[] = [];
  private mobs = new Map<number, Phaser.GameObjects.Image>();
  private shots: (Fx & { t: 'shot'; life: number })[] = [];
  private booms: { x: number; y: number; r: number; g: number; life: number }[] = [];
  private puffs: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  private nums: { o: Phaser.GameObjects.Text; life: number }[] = [];
  private bossName!: Phaser.GameObjects.Text;
  private drag: { from: number; x: number; y: number; on: boolean } | null = null;
  private flash = 0; private flashC = 0xffffff;

  constructor(private host: Host) { super('field'); }

  create() {
    const tex = (key: string, w: number, h: number, s: number, draw: Parameters<typeof canvas>[3]) => this.textures.addCanvas(key, canvas(w, h, s, draw));
    for (const d of ALL_UNITS) tex(d.id, 160, 160, 1.5, c => drawUnit(c, d));
    for (const t of Object.keys(MOBS) as MobType[]) if (t !== 'boss') tex(t, 100, 100, 1.2, c => drawMob(c, t));
    for (let i = 0; i < 10; i++) tex('boss' + i, 200, 200, 1.4, c => drawBoss(c, i));
    tex('floor', VIEW.w, VIEW.h, Z, drawFloor);
    this.cameras.main.setZoom(Z).centerOn(VIEW.w / 2, VIEW.h / 2);
    this.add.image(0, 0, 'floor').setOrigin(0).setDisplaySize(VIEW.w, VIEW.h);
    this.g = this.add.graphics().setDepth(1);
    this.top = this.add.graphics().setDepth(20);
    for (let i = 0; i < SLOTS; i++) { const p = slotPos(i); this.slots.push({ box: this.add.container(p.x, p.y).setDepth(5), sig: '', kick: 0 }); }
    for (let i = 0; i < MAX_NUM; i++) this.nums.push({ o: this.add.text(0, 0, '', { fontFamily: 'Jua, sans-serif', fontSize: '20px', color: '#fff', stroke: '#2a1f1a', strokeThickness: 4, resolution: Z }).setOrigin(0.5).setDepth(22).setVisible(false), life: 0 });
    this.bossName = this.add.text(VIEW.w / 2, 88, '', { fontFamily: 'Jua, sans-serif', fontSize: '20px', color: '#fff6e2', stroke: '#2a1f1a', strokeThickness: 5, resolution: Z }).setOrigin(0.5).setDepth(21);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const i = this.slotAt(p.worldX, p.worldY);
      if (i < 0 || !this.host.st?.field[i]) this.host.select(null);
      else this.drag = { from: i, x: p.worldX, y: p.worldY, on: false };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const d = this.drag;
      if (!d) return;
      if (Math.hypot(p.worldX - d.x, p.worldY - d.y) > 14) d.on = true;
      if (d.on) this.slots[d.from].box.setPosition(p.worldX, p.worldY).setDepth(30);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.drop(p));
  }
  private drop(p: Phaser.Input.Pointer) {
    const d = this.drag; this.drag = null;
    if (!d) return;
    const c = slotPos(d.from); this.slots[d.from].box.setPosition(c.x, c.y).setDepth(5);
    const to = this.slotAt(p.worldX, p.worldY), st = this.host.st;
    if (!d.on) this.host.select(this.host.selected === d.from ? null : d.from);
    else if (to >= 0 && st && st.phase === 'play') { move(st, d.from, to); this.host.select(st.field[to] ? to : null); }
  }
  private slotAt(x: number, y: number) {
    const c = Math.floor((x - FX) / CELL), r = Math.floor((y - FY) / CELL);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1;
  }

  update(_: number, ms: number) {
    const st = this.host.st, dt = Math.min(ms / 1000, 0.25);
    if (st && !this.host.paused) {
      this.acc += dt * this.host.speed * (this.host.slowmo > 0 ? 0.25 : 1);
      while (this.acc >= TICK) { this.acc -= TICK; step(st); }
    }
    this.host.slowmo -= dt;
    this.takeFx(st);
    this.draw(st, dt);
    this.host.frame();
  }

  private takeFx(st: Game | null) {
    if (!st) return;
    for (const f of st.fx) {
      if (f.t === 'shot') {
        if (this.shots.length < MAX_SHOTS) this.shots.push({ ...f, life: 1 });
        const i = Math.floor((f.y - FY) / CELL) * COLS + Math.floor((f.x - FX) / CELL);
        if (this.slots[i]) this.slots[i].kick = 1;
      } else if (f.t === 'boom') { if (this.booms.length < 24) this.booms.push({ ...f, life: 1 }); }
      else if (f.t === 'dmg') {
        const n = this.nums.find(n => n.life <= 0);
        if (n) { n.life = 1; n.o.setText(short(f.v)).setPosition(f.x + (Math.random() - 0.5) * 30, f.y - 20).setColor(f.crit ? '#ffd04f' : '#ffffff').setScale(f.crit ? 1.15 : 0.85); }
      } else if (f.t === 'die') { sfx('die'); for (let k = 0; k < 4 && this.puffs.length < 90; k++) this.puffs.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.7) * 120, life: 1 }); }
      else { this.flash = 0.5; this.flashC = COLOR[f.g]; }
    }
    st.fx.length = 0;
  }

  private draw(st: Game | null, dt: number) {
    const g = this.g.clear(), top = this.top.clear();
    // 유닛
    const sel = this.host.selected;
    for (let i = 0; i < SLOTS; i++) {
      const s = st?.field[i], v = this.slots[i], sig = s ? s.def + s.n : '';
      if (sig !== v.sig) {
        v.sig = sig; v.box.removeAll(true);
        if (s) {
          const at = s.n === 1 ? [[0, 0]] : s.n === 2 ? [[-15, -4], [15, 5]] : [[0, -12], [-20, 6], [20, 6]];
          for (const [x, y] of at) v.box.add(this.add.image(x, y, s.def).setDisplaySize(s.n === 1 ? 78 : 60, s.n === 1 ? 78 : 60));
          v.kick = 1.5;
        }
      }
      if (!s) continue;
      const p = slotPos(i), d = UNITS[s.def];
      v.kick = Math.max(0, v.kick - dt * 6);
      v.box.setScale(1 + v.kick * 0.09, 1 - v.kick * 0.06).setAlpha(s.sleep > 0 ? 0.45 : 1);
      if (d.g >= 4) { g.fillStyle(COLOR[d.g], 0.22).fillRoundedRect(p.x - 42, p.y - 42, 84, 84, 12); g.lineStyle(2, COLOR[d.g], 0.9).strokeRoundedRect(p.x - 42, p.y - 42, 84, 84, 12); }
      if (d.active) { // 기술 대기: 아래 막대
        const k = 1 - Math.max(0, s.skill) / d.active.cd;
        top.fillStyle(0x2a1f1a, 0.8).fillRect(p.x - 32, p.y + 36, 64, 6); top.fillStyle(k >= 1 ? 0xffd04f : 0x8fb4c0, 1).fillRect(p.x - 31, p.y + 37, 62 * k, 4);
      }
      if (sel === i && st) {
        const m = mods(st);
        g.lineStyle(3, 0xfff6e2, 0.7).strokeCircle(p.x, p.y, d.range * m.range * m.kr[d.kind]); g.fillStyle(0xfff6e2, 0.05).fillCircle(p.x, p.y, d.range * m.range * m.kr[d.kind]);
        top.lineStyle(4, 0xfff6e2, 1).strokeRoundedRect(p.x - 43, p.y - 43, 86, 86, 12);
      }
    }
    // 몹
    const seen = new Set<number>();
    for (const m of st?.mobs ?? []) {
      seen.add(m.id);
      const boss = m.type === 'boss';
      let o = this.mobs.get(m.id);
      if (!o) this.mobs.set(m.id, (o = this.add.image(m.x, m.y, boss ? 'boss' + (st!.round / 10 - 1) : m.type).setDepth(boss ? 9 : 8)));
      const size = boss ? 96 : m.type === 'elite' ? 62 : 48, bob = Math.sin((m.s + m.id * 40) / 16);
      o.setPosition(Phaser.Math.Linear(o.x, m.x, Math.abs(o.x - m.x) + Math.abs(o.y - m.y) > 100 ? 1 : 0.5), Phaser.Math.Linear(o.y, m.y, Math.abs(o.x - m.x) + Math.abs(o.y - m.y) > 100 ? 1 : 0.5));
      o.setDisplaySize(size * (1 + bob * 0.05), size * (1 - bob * 0.05));
      if (m.stun > 0) o.setTint(0x8fd4ff); else if (m.slow > 0.15) o.setTint(0xc4e2ff); else o.clearTint();
      if (!boss && m.hp < m.max) { top.fillStyle(0x2a1f1a, 0.8).fillRect(o.x - 17, o.y - 27, 34, 6); top.fillStyle(0xf2604a, 1).fillRect(o.x - 16, o.y - 26, 32 * Math.max(0, m.hp / m.max), 4); }
      if (m.shield > 0) top.lineStyle(4, 0x9fe0ff, 0.9).strokeCircle(o.x, o.y, size * 0.55);
    }
    for (const [id, o] of this.mobs) if (!seen.has(id)) { o.destroy(); this.mobs.delete(id); }
    // 보스 체력
    const bosses = st && isBoss(st.round) ? st.mobs.filter(m => m.type === 'boss') : [];
    this.bossName.setVisible(bosses.length > 0);
    if (st && bosses.length) {
      const hp = bosses.reduce((a, b) => a + b.hp, 0) / Math.max(bosses.reduce((a, b) => a + b.max, 0), 1);
      this.bossName.setText(bossOf(st.round).name);
      top.fillStyle(0x2a1f1a, 0.9).fillRoundedRect(210, 102, 300, 16, 8); top.fillStyle(0xe8402f, 1).fillRoundedRect(213, 105, Math.max(10, 294 * hp), 10, 5);
    }
    // 효과
    for (const s of this.shots) {
      s.life -= dt * 7;
      const k = 1 - Math.max(0, s.life), x = s.x + (s.tx - s.x) * k, y = s.y + (s.ty - s.y) * k, big = s.g >= 4 ? 1.7 : 1;
      if (s.kind === 'bow') { const b = Math.max(0, k - 0.25); top.lineStyle(3 * big, COLOR[s.g], 1).lineBetween(s.x + (s.tx - s.x) * b, s.y + (s.ty - s.y) * b, x, y); }
      else if (s.kind === 'cannon') top.fillStyle(0x2a1f1a, 1).fillCircle(x, y - Math.sin(k * Math.PI) * 30, 6 * big).fillStyle(COLOR[s.g], 1).fillCircle(x, y - Math.sin(k * Math.PI) * 30, 4 * big);
      else { top.fillStyle(COLOR[s.g], 0.4).fillCircle(x, y, 9 * big).fillStyle(0xffffff, 1).fillCircle(x, y, 4 * big); }
    }
    this.shots = this.shots.filter(s => s.life > 0);
    for (const b of this.booms) { b.life -= dt * 3.5; const k = 1 - Math.max(0, b.life); top.fillStyle(COLOR[b.g], 0.28 * (1 - k)).fillCircle(b.x, b.y, b.r * (0.4 + 0.6 * k)); top.lineStyle(4 * (1 - k) + 0.5, 0xfff6e2, 1 - k).strokeCircle(b.x, b.y, b.r * (0.4 + 0.6 * k)); }
    this.booms = this.booms.filter(b => b.life > 0);
    for (const p of this.puffs) { p.life -= dt * 2.4; p.x += p.vx * dt; p.y += p.vy * dt; top.fillStyle(0xd9cfc0, Math.max(0, p.life) * 0.8).fillCircle(p.x, p.y, 3 + 5 * (1 - p.life)); }
    this.puffs = this.puffs.filter(p => p.life > 0);
    for (const n of this.nums) { if (n.life > 0) { n.life -= dt * 1.6; n.o.y -= dt * 40; } n.o.setVisible(n.life > 0).setAlpha(Math.min(1, n.life * 2)); }
    if (this.flash > 0) { this.flash -= dt; top.fillStyle(this.flashC, this.flash * 0.35).fillRect(0, 0, VIEW.w, VIEW.h); }
  }
}

export function short(v: number): string {
  return v < 1000 ? String(Math.round(v)) : v < 1e4 ? (v / 1000).toFixed(1) + '천' : v < 1e8 ? (v / 1e4).toFixed(v < 1e5 ? 1 : 0) + '만' : (v / 1e8).toFixed(1) + '억';
}

/** 가게 바닥: 나무 마루, 장난감 기찻길, 천 깔린 진열장 */
function drawFloor(c: CanvasRenderingContext2D) {
  const { w, h } = VIEW;
  c.fillStyle = '#6d4932'; c.fillRect(0, 0, w, h);
  for (let y = 0, r = 0; y < h; y += 30, r++) {
    c.fillStyle = r % 2 ? '#734e36' : '#68452f'; c.fillRect(0, y, w, 30); c.fillStyle = '#4c3122'; c.fillRect(0, y, w, 2);
    for (let x = (r * 137) % 190; x < w; x += 190) c.fillRect(x, y, 2, 30);
  }
  // 기찻길
  const { x0, y0, x1, y1 } = PATH, W = x1 - x0, H = y1 - y0;
  c.fillStyle = '#c08a55';
  for (let x = x0; x <= x1; x += 18) for (const y of [y0, y1]) { c.fillRect(x - 4, y - 23, 8, 46); }
  for (let y = y0; y <= y1; y += 18) for (const x of [x0, x1]) c.fillRect(x - 23, y - 4, 46, 8);
  c.lineJoin = 'round';
  for (const o of [-13, 13]) { c.lineWidth = 6; c.strokeStyle = '#2f2622'; c.beginPath(); c.roundRect(x0 - o, y0 - o, W + 2 * o, H + 2 * o, 10); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#aeb9bd'; c.stroke(); }
  // 진열장
  c.fillStyle = '#2a1f1a'; c.beginPath(); c.roundRect(FX - 9, FY - 9, COLS * CELL + 18, ROWS * CELL + 18, 16); c.fill();
  c.fillStyle = '#1f4a47'; c.beginPath(); c.roundRect(FX - 5, FY - 5, COLS * CELL + 10, ROWS * CELL + 10, 13); c.fill();
  for (let i = 0; i < SLOTS; i++) { const p = slotPos(i); c.fillStyle = '#ffffff0f'; c.beginPath(); c.roundRect(p.x - 42, p.y - 42, 84, 84, 12); c.fill(); }
  // 등불
  const l = c.createRadialGradient(w / 2, h * 0.4, 60, w / 2, h / 2, w * 0.62); l.addColorStop(0, '#ffcf7a33'); l.addColorStop(0.6, '#00000000'); l.addColorStop(1, '#0a121899');
  c.fillStyle = l; c.fillRect(0, 0, w, h);
}
