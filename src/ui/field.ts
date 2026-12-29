import Phaser from 'phaser';
import { bossOf, isBoss, mods, move, step, TICK, type Fx, type Game } from '../core/game';
import { CH, COLS, CW, FX, FY, PATH, ROWS, SLOTS, slotPos, VIEW } from '../core/path';
import { ALL_UNITS, GRADES, UNITS } from '../data/units';
import { MOBS } from '../data/content';
import ART from '../data/art.json';
import { sfx } from './sfx';

const Z = 1.5; // 판 좌표보다 촘촘하게 그린다 (폰 화면 점 수에 맞춤)
const COLOR = GRADES.map(g => Phaser.Display.Color.HexStringToColor(g.color).color);
const ADD = Phaser.BlendModes.ADD;
const MAX_FX = 90, MAX_NUM = 24;
interface Meta { ax: number; ay: number; h: number; k: number }
const art = ART as unknown as Record<string, Meta>;
/** 등급이 높을수록 조금 크게 */
const TALL = [148, 150, 152, 158, 166, 174, 186, 196, 174];

export interface Host { st: Game | null; speed: number; paused: boolean; selected: number | null; select(i: number | null): void; frame(): void; ready(): void; slowmo: number }

export function startField(parent: string, host: Host): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: '#0b0d16', banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: VIEW.w * Z, height: VIEW.h * Z },
    scene: new FieldScene(host),
  });
}

interface Slot { sig: string; body: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; pips: Phaser.GameObjects.Text; hit: number; face: number; born: number; dx: number; dy: number }
interface Spark { o: Phaser.GameObjects.Image; life: number; len: number; go: (o: Phaser.GameObjects.Image, k: number) => void }
interface MobView { o: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; hp: number; hurt: number; size: number }

class FieldScene extends Phaser.Scene {
  private acc = 0;
  private now = 0;
  private bg!: Phaser.GameObjects.Image;
  private zone = '';
  private under!: Phaser.GameObjects.Graphics;
  private top!: Phaser.GameObjects.Graphics;
  private slots: Slot[] = [];
  private mobs = new Map<number, MobView>();
  private sparks: Spark[] = [];
  private pool: Phaser.GameObjects.Image[] = [];
  private nums: { o: Phaser.GameObjects.Text; life: number }[] = [];
  private bossName!: Phaser.GameObjects.Text;
  private drag: { from: number; x: number; y: number; px: number; py: number; on: boolean } | null = null;
  private flash = 0; private flashC = 0xffffff;

  constructor(private host: Host) { super('field'); }

  preload() {
    this.load.setPath('art/');
    this.load.image('bg-gate', 'bg/gate.webp');
    for (const d of ALL_UNITS) { this.load.image(d.id, `unit/${d.id}.webp`); this.load.image(d.id + '_a', `unit/${d.id}_a.webp`); }
    for (const t of Object.keys(MOBS)) if (t !== 'boss') { this.load.image(t, `mob/${t}.webp`); this.load.image(t + '_a', `mob/${t}_a.webp`); }
    for (let i = 0; i < 10; i++) this.load.image('boss' + i, `mob/boss${i}.webp`);
    for (const f of ['fire', 'arcane', 'light', 'smoke']) this.load.image('fx-' + f, `fx/${f}.webp`);
    const bar = document.getElementById('load');
    this.load.on('progress', (p: number) => { if (bar) bar.textContent = `영웅을 부르는 중 ${Math.round(p * 100)}%`; });
  }

  create() {
    makeTextures(this);
    document.getElementById('load')?.remove();
    this.cameras.main.setZoom(Z).centerOn(VIEW.w / 2, VIEW.h / 2);
    this.bg = this.add.image(0, 0, 'bg-gate').setOrigin(0).setDisplaySize(VIEW.w, VIEW.h).setDepth(-10);
    this.under = this.add.graphics().setDepth(-5);
    this.top = this.add.graphics().setDepth(3000);
    for (let i = 0; i < SLOTS; i++) this.slots.push({
      sig: '', hit: 0, face: 1, born: 0, dx: 0, dy: 0,
      shade: this.add.image(0, 0, 'shade').setVisible(false).setDepth(-3), ring: this.add.image(0, 0, 'ring').setBlendMode(ADD).setVisible(false).setDepth(-2),
      glow: this.add.image(0, 0, 'glow').setBlendMode(ADD).setVisible(false).setDepth(-1), body: this.add.image(0, 0, 'glow').setVisible(false),
      pips: this.text(0, 0, 17, '#ffe9b0').setDepth(2000),
    });
    for (let i = 0; i < MAX_FX; i++) this.pool.push(this.add.image(0, 0, 'glow').setVisible(false).setBlendMode(ADD));
    for (let i = 0; i < MAX_NUM; i++) this.nums.push({ o: this.text(0, 0, 21, '#fff').setDepth(3100).setVisible(false), life: 0 });
    this.bossName = this.text(VIEW.w / 2, 20, 24, '#ffe9c4').setDepth(3101);
    // 떠다니는 재
    this.add.particles(0, 0, 'dot', { x: { min: 0, max: VIEW.w }, y: { min: 0, max: VIEW.h }, lifespan: 6000, speedY: { min: -26, max: -8 }, speedX: { min: -10, max: 14 }, scale: { start: 0.35, end: 0 }, alpha: { start: 0.6, end: 0 }, tint: [0xffb45e, 0xff7a3c, 0x9fb6ff], frequency: 260, blendMode: 'ADD' }).setDepth(2500);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const i = this.slotAt(p.worldX, p.worldY);
      if (i < 0 || !this.host.st?.field[i]) this.host.select(null);
      else this.drag = { from: i, x: p.worldX, y: p.worldY, px: p.worldX, py: p.worldY, on: false };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const d = this.drag; if (!d) return;
      d.px = p.worldX; d.py = p.worldY;
      if (Math.hypot(d.px - d.x, d.py - d.y) > 14) d.on = true;
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.drop(p));
    this.host.ready();
  }
  private text(x: number, y: number, size: number, color: string) {
    return this.add.text(x, y, '', { fontFamily: "'Noto Serif KR', serif", fontStyle: '700', fontSize: size + 'px', color, stroke: '#0a0810', strokeThickness: 5, resolution: Z * 1.4 }).setOrigin(0.5);
  }
  private drop(p: Phaser.Input.Pointer) {
    const d = this.drag; this.drag = null;
    if (!d) return;
    const to = this.slotAt(p.worldX, p.worldY), st = this.host.st;
    if (!d.on) this.host.select(this.host.selected === d.from ? null : d.from);
    else if (to >= 0 && st && st.phase === 'play') { move(st, d.from, to); this.host.select(st.field[to] ? to : null); }
  }
  private slotAt(x: number, y: number) {
    const c = Math.floor((x - FX) / CW), r = Math.floor((y - FY) / CH);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1;
  }

  update(_: number, ms: number) {
    const st = this.host.st, dt = Math.min(ms / 1000, 0.25);
    this.now += dt;
    if (st && !this.host.paused) {
      this.acc += dt * this.host.speed * (this.host.slowmo > 0 ? 0.25 : 1);
      while (this.acc >= TICK) { this.acc -= TICK; step(st); }
    }
    this.host.slowmo -= dt;
    this.setZone(st?.zone ?? 'gate');
    if (st) this.takeFx(st);
    this.drawUnits(st, dt);
    this.drawMobs(st, dt);
    this.drawFx(dt);
    this.host.frame();
  }

  /** 구역마다 다른 배경. 처음 갈 때 받아 온다 */
  private setZone(z: string) {
    if (z === this.zone) return;
    this.zone = z;
    const key = 'bg-' + z, show = () => { if (this.zone === z) this.bg.setTexture(key).setDisplaySize(VIEW.w, VIEW.h); };
    if (this.textures.exists(key)) return show();
    this.load.image(key, `bg/${z}.webp`); this.load.once('complete', show); this.load.start();
  }

  private spark(tex: string, len: number, tint: number, go: Spark['go'], blend = ADD, depth = 2600) {
    const o = this.pool.pop(); if (!o) return;
    o.setTexture(tex).setTint(tint).setBlendMode(blend).setAlpha(1).setRotation(0).setScale(1).setOrigin(0.5).setDepth(depth).setVisible(true);
    this.sparks.push({ o, life: 0, len, go });
  }
  private boom(x: number, y: number, r: number, g: number, kind: string) {
    const tex = kind === 'cannon' ? 'fx-fire' : kind === 'magic' ? 'fx-arcane' : 'fx-light', rot = Math.random() * 6.28;
    const tint = kind === 'cannon' ? 0xffffff : COLOR[g], w = this.textures.get(tex).getSourceImage().width;
    this.spark(tex, 0.36, tint, (o, k) => o.setPosition(x, y).setRotation(rot + k * 0.3).setScale(((r * 2.5) / w) * (0.45 + 0.65 * Math.sqrt(k))).setAlpha(1 - k * k));
    if (r > 90) this.spark('wave', 0.45, COLOR[g], (o, k) => o.setPosition(x, y).setScale((r / 120) * (0.2 + k), (r / 120) * (0.2 + k) * 0.6).setAlpha(1 - k));
  }

  private takeFx(st: Game) {
    for (const f of st.fx) {
      if (f.t === 'shot') this.shoot(f);
      else if (f.t === 'boom') { if (this.pool.length > 25 || f.g >= 4) this.boom(f.x, f.y - 20, f.r, f.g, 'cannon'); }
      else if (f.t === 'dmg') {
        const n = this.nums.find(n => n.life <= 0);
        if (n) { n.life = 1; n.o.setText(short(f.v)).setPosition(f.x + (Math.random() - 0.5) * 90, f.y - 40 - Math.random() * 50).setColor(f.crit ? '#ffd45c' : '#ffffff').setScale(f.crit ? 1.2 : 0.85); }
      } else if (f.t === 'die') {
        sfx('die');
        if (this.pool.length > 20) {
          const { x, y } = f, big = f.type === 'boss' ? 3.4 : f.type === 'elite' ? 1.8 : 1, r = Math.random() * 6;
          this.spark('fx-smoke', 0.6, 0x8fa4d8, (o, k) => o.setPosition(x, y - 26 - k * 34).setRotation(r + k).setScale(0.2 * big * (0.6 + k)).setAlpha(0.75 * (1 - k)));
        }
        if (f.type === 'boss') { this.cameras.main.shake(320, 0.008); this.boom(f.x, f.y - 40, 170, 4, 'cannon'); }
      } else { this.flash = 0.5; this.flashC = COLOR[f.g]; if (f.g >= 6) this.cameras.main.shake(160, 0.004); }
    }
    st.fx.length = 0;
  }

  private shoot(f: Fx & { t: 'shot' }) {
    const i = Math.floor((f.y - FY) / CH) * COLS + Math.floor((f.x - FX) / CW), s = this.slots[i];
    if (s) { s.hit = 1; s.face = f.tx < f.x ? -1 : 1; }
    if (this.pool.length < 18) return;
    const x0 = f.x + (s?.face ?? 1) * 34, y0 = f.y - 26, x1 = f.tx, y1 = f.ty - 24, a = Math.atan2(y1 - y0, x1 - x0), c = COLOR[f.g], big = 0.8 + f.g * 0.1;
    if (f.kind === 'bow') {
      this.spark('arrow', 0.15, c, (o, k) => o.setPosition(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k).setRotation(a).setScale(big, big * 0.9));
      if (f.g >= 3) this.spark('fx-light', 0.24, c, (o, k) => o.setPosition(x1, y1).setRotation(a).setScale(0.18 * big * (0.4 + k)).setAlpha(k < 0.4 ? 0 : 1.6 * (1 - k)));
    } else if (f.kind === 'cannon') {
      this.spark('fx-fire', 0.16, 0xffffff, (o, k) => o.setPosition(x0, y0).setScale(0.13 * big * (0.6 + k)).setAlpha(1 - k));
      this.spark('orb', 0.18, 0xffa04a, (o, k) => o.setPosition(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * 3.14) * 34).setScale(0.55 * big));
    } else {
      this.spark('orb', 0.22, c, (o, k) => o.setPosition(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * 6) * 9).setScale(0.5 * big));
      if (f.g >= 2) this.spark('fx-arcane', 0.34, c, (o, k) => o.setPosition(x1, y1).setRotation(k * 2).setScale(0.17 * big * (0.4 + k)).setAlpha(k < 0.5 ? 0 : 2 * (1 - k)));
    }
  }

  private drawUnits(st: Game | null, dt: number) {
    const g = this.under.clear(), top = this.top.clear(), sel = this.host.selected, m = st && sel !== null ? mods(st) : null;
    for (let i = 0; i < SLOTS; i++) {
      const s = st?.field[i], v = this.slots[i], sig = s ? s.def + s.n : '';
      if (sig !== v.sig) {
        const fresh = !!s && !v.sig.startsWith(s.def);
        v.sig = sig;
        for (const o of [v.body, v.shade, v.ring, v.glow, v.pips]) o.setVisible(!!s);
        if (s) {
          const d = UNITS[s.def], p = slotPos(i);
          v.born = 1; v.pips.setText(s.n > 1 ? '×' + s.n : '');
          v.ring.setTint(COLOR[d.g]).setVisible(d.g >= 3); v.glow.setTint(COLOR[d.g]).setVisible(d.g >= 4);
          if (fresh && this.pool.length > 20) { const c = COLOR[d.g]; this.spark('beam', 0.45, c, (o, k) => o.setOrigin(0.5, 1).setPosition(p.x, p.y + 50).setScale(0.8 * (1 - k * 0.7), 0.8 + d.g * 0.08).setAlpha(1 - k)); }
        }
      }
      if (!s) continue;
      const d = UNITS[s.def], a = art[d.id], p = slotPos(i), foot = p.y + CH * 0.42, dragged = this.drag?.on && this.drag.from === i;
      v.hit = Math.max(0, v.hit - dt * 4.5); v.born = Math.max(0, v.born - dt * 4);
      const x = dragged ? this.drag!.px : p.x, y = dragged ? this.drag!.py + 50 : foot, firing = v.hit > 0.25;
      const breathe = Math.sin(this.now * 2.1 + i * 1.7), h = TALL[d.g], scale = (h / a.h) * (1 + v.born * 0.12);
      const recoil = v.hit * (d.kind === 'cannon' ? -9 : 7) * v.face;
      v.body.setTexture(firing ? d.id + '_a' : d.id).setOrigin(v.face < 0 ? 1 - a.ax : a.ax, a.ay).setFlipX(v.face < 0)
        .setPosition(x + recoil, y).setScale(scale * (1 - breathe * 0.004), scale * (1 + breathe * 0.011)).setDepth(dragged ? 2400 : y).setAlpha(s.sleep > 0 ? 0.5 : 1);
      if (s.sleep > 0) v.body.setTint(0x7a88c8); else v.body.clearTint();
      v.shade.setPosition(x, y).setScale(0.62, 0.5);
      if (d.g >= 3) v.ring.setPosition(x, y).setScale(0.5, 0.2).setAlpha(0.5 + 0.2 * breathe);
      if (d.g >= 4) v.glow.setPosition(x, y - h * 0.4).setScale(0.7 + d.g * 0.05, 0.95 + d.g * 0.05).setAlpha(0.2 + (d.g - 4) * 0.05 + breathe * 0.04);
      v.pips.setPosition(x + 46, y - 6);
      if (d.active) {
        const k = 1 - Math.max(0, s.skill) / d.active.cd;
        top.fillStyle(0x0a0810, 0.85).fillRect(x - 36, y + 5, 72, 6); top.fillStyle(k >= 1 ? 0xffd45c : 0x7f9fd0, 1).fillRect(x - 35, y + 6, 70 * k, 4);
      }
      if (sel === i && m) {
        const r = d.range * m.range * m.kr[d.kind];
        g.fillStyle(COLOR[d.g], 0.09).fillCircle(p.x, p.y, r); g.lineStyle(2.5, 0xffe9b0, 0.8).strokeCircle(p.x, p.y, r);
        g.lineStyle(3, 0xffe9b0, 1).strokeEllipse(p.x, foot, 104, 40);
      }
    }
    if (this.drag?.on) { const t = this.slotAt(this.drag.px, this.drag.py); if (t >= 0) { const p = slotPos(t); g.lineStyle(3, 0xffe9b0, 0.9).strokeRoundedRect(p.x - CW / 2 + 5, p.y - CH / 2 + 5, CW - 10, CH - 10, 10); } }
  }

  private drawMobs(st: Game | null, dt: number) {
    const top = this.top, seen = new Set<number>();
    for (const m of st?.mobs ?? []) {
      seen.add(m.id);
      const boss = m.type === 'boss', key = boss ? 'boss' + (st!.round / 10 - 1) : m.type, a = art[key];
      let v = this.mobs.get(m.id);
      if (!v) {
        const size = boss ? 212 : m.type === 'elite' ? 136 : m.type === 'swarm' ? 78 : m.type === 'bit' ? 46 : m.type === 'runner' ? 74 : m.type === 'armor' ? 108 : 100;
        this.mobs.set(m.id, (v = { o: this.add.image(m.x, m.y, key), shade: this.add.image(0, 0, 'shade').setDepth(-4), hp: m.hp, hurt: 0, size }));
      }
      const { o } = v, far = Math.abs(o.x - m.x) + Math.abs(o.y - m.y - 24) > 140, l = far ? 1 : 0.5;
      if (m.hp < v.hp - m.max * 0.002) v.hurt = 1;
      v.hp = m.hp; v.hurt = Math.max(0, v.hurt - dt * 7);
      const stride = m.s / 15 + m.id * 2.4, fly = m.type === 'swarm' ? 26 : 0, bob = Math.abs(Math.sin(stride / 2)) * (boss ? 5 : 4), left = m.y < PATH.y0 + 6 || (m.x > PATH.x1 - 6 && m.y > VIEW.h / 2) || (m.x < PATH.x0 + 6 && m.y < 0);
      const x = Phaser.Math.Linear(o.x, boss ? Phaser.Math.Clamp(m.x, 92, VIEW.w - 92) : m.x, l), y = Phaser.Math.Linear(o.y + bob + fly, m.y + 24, l), k = v.size / a.h;
      if (!boss) o.setTexture(m.stun <= 0 && Math.sin(stride) > 0 ? key + '_a' : key);
      o.setOrigin(left ? 1 - a.ax : a.ax, a.ay).setFlipX(left).setPosition(x, y - bob - fly).setScale(k).setRotation(Math.sin(stride / 2) * 0.03).setDepth(y);
      v.shade.setPosition(x, y).setScale(v.size / 190, v.size / 260);
      if (v.hurt > 0.5) o.setTint(0xffb0a0); else if (m.stun > 0) o.setTint(0x7fc4ff); else if (m.slow > 0.15) o.setTint(0xb4d2ff); else o.clearTint();
      const hy = y - v.size - fly - 9;
      if (!boss && m.hp < m.max) { top.fillStyle(0x0a0810, 0.85).fillRect(x - 21, hy, 42, 6); top.fillStyle(m.type === 'elite' ? 0xffa23c : 0xe5483a, 1).fillRect(x - 20, hy + 1, 40 * Math.max(0, m.hp / m.max), 4); }
      if (m.shield > 0) { top.fillStyle(0x86c8ff, 0.18).fillEllipse(x, y - v.size / 2, v.size * 0.95, v.size * 1.15); top.lineStyle(3, 0xc4e6ff, 0.9).strokeEllipse(x, y - v.size / 2, v.size * 0.95, v.size * 1.15); }
    }
    for (const [id, v] of this.mobs) if (!seen.has(id)) { v.o.destroy(); v.shade.destroy(); this.mobs.delete(id); }
    const bosses = st && isBoss(st.round) ? st.mobs.filter(m => m.type === 'boss') : [];
    this.bossName.setVisible(bosses.length > 0);
    if (st && bosses.length) {
      const hp = bosses.reduce((a, b) => a + b.hp, 0) / Math.max(bosses.reduce((a, b) => a + b.max, 0), 1);
      this.bossName.setText(bossOf(st.round).name);
      top.fillStyle(0x0a0810, 0.9).fillRect(130, 38, 460, 16); top.lineStyle(2, 0xc9a45c, 1).strokeRect(130, 38, 460, 16);
      top.fillGradientStyle(0xff7a4a, 0xff7a4a, 0xa3182a, 0xa3182a, 1).fillRect(133, 41, 454 * Math.max(0, hp), 10);
    }
  }

  private drawFx(dt: number) {
    this.sparks = this.sparks.filter(s => {
      s.life += dt / s.len;
      if (s.life >= 1) { s.o.setVisible(false); this.pool.push(s.o); return false; }
      s.go(s.o, s.life); return true;
    });
    for (const n of this.nums) { if (n.life > 0) { n.life -= dt * 1.6; n.o.y -= dt * 44; } n.o.setVisible(n.life > 0).setAlpha(Math.min(1, n.life * 2)); }
    if (this.flash > 0) { this.flash -= dt; this.top.fillStyle(this.flashC, Math.max(0, this.flash) * 0.4).fillRect(0, 0, VIEW.w, VIEW.h); }
  }
}

export function short(v: number): string {
  return v < 1000 ? String(Math.round(v)) : v < 1e4 ? (v / 1000).toFixed(1) + '천' : v < 1e8 ? (v / 1e4).toFixed(v < 1e5 ? 1 : 0) + '만' : (v / 1e8).toFixed(1) + '억';
}

/** 빛·그림자처럼 모양이 단순한 것은 코드로 만든다 (흰색, 쓸 때 색을 입힘) */
function makeTextures(s: Phaser.Scene) {
  const make = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!); s.textures.addCanvas(key, el); };
  const radial = (c: CanvasRenderingContext2D, r: number, stops: [number, string][]) => { const g = c.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([k, v]) => g.addColorStop(k, v)); c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2); };
  make('glow', 160, 160, c => radial(c, 80, [[0, '#ffffffcc'], [0.4, '#ffffff55'], [1, '#ffffff00']]));
  make('orb', 64, 64, c => radial(c, 32, [[0, '#ffffff'], [0.25, '#ffffffee'], [0.5, '#ffffff66'], [1, '#ffffff00']]));
  make('dot', 24, 24, c => radial(c, 12, [[0, '#ffffff'], [1, '#ffffff00']]));
  make('shade', 160, 80, c => { c.scale(1, 0.5); radial(c, 80, [[0, '#000000b0'], [0.55, '#00000070'], [1, '#00000000']]); });
  make('arrow', 90, 16, c => { const g = c.createLinearGradient(0, 0, 90, 0); g.addColorStop(0, '#ffffff00'); g.addColorStop(0.8, '#ffffffcc'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 8); c.lineTo(74, 4); c.lineTo(90, 8); c.lineTo(74, 12); c.fill(); });
  make('wave', 256, 256, c => { c.strokeStyle = '#ffffffdd'; c.lineWidth = 8; c.shadowColor = '#fff'; c.shadowBlur = 14; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke(); });
  make('beam', 100, 260, c => { const g = c.createLinearGradient(0, 0, 100, 0); g.addColorStop(0, '#ffffff00'); g.addColorStop(0.5, '#ffffffdd'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 100, 260); c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, 260); v.addColorStop(0, '#fff0'); v.addColorStop(1, '#ffff'); c.fillStyle = v; c.fillRect(0, 0, 100, 260); });
  make('ring', 256, 256, c => {
    c.translate(128, 128); c.strokeStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 10;
    for (const [r, w] of [[116, 5], [98, 2], [60, 2]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    c.lineWidth = 2.5; for (const o of [0, Math.PI]) { c.beginPath(); for (let i = 0; i <= 3; i++) c.lineTo(Math.cos(o + (i * 2 * Math.PI) / 3 + 0.52) * 98, Math.sin(o + (i * 2 * Math.PI) / 3 + 0.52) * 98); c.stroke(); }
    for (let i = 0; i < 24; i++) { c.save(); c.rotate((i * Math.PI) / 12); c.fillStyle = '#fff'; c.fillRect(104, -2, 7, i % 3 ? 2 : 6); c.restore(); }
  });
}
