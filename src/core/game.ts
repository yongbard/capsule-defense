// 판 계산. 화면을 모른다. 상태는 모두 JSON 으로 저장할 수 있는 값이다
import { BOSSES, MISSIONS, MOBS, PASSIVES, QUESTS, QUEST_TIERS, RELICS, ZONES, type Branch, type MobType, type Trait } from '../data/content';
import { GRADES, HERO, HIDDEN, KINDS, LEGEND, MYTH, PRIMAL, RELIC, SIZE_MUL, UNITS, unitId, type Kind, type Size, type Skill, type UnitDef } from '../data/units';
import { COLS, PATH_LEN, pathPos, SLOTS, slotPos } from './path';
import { makeRng, pick, rand, type Rng } from './rng';

export const TICK = 0.05, ROUNDS = 100, ROUND_SEC = 15, BOSS_SEC = 45, MOB_CAP = 80, STACK = 3, LUCK_MAX = 8;
const MOB_SPEED = 85;

export interface Stack { def: string; n: number; cd: number; skill: number; sleep: number }
export interface Mob {
  id: number; type: MobType; size: Size; hp: number; max: number; s: number; x: number; y: number; speed: number; gold: number;
  slow: number; slowT: number; stun: number; weak: number; weakT: number; shield: number; laps: number;
  traits?: Trait[]; tt?: Partial<Record<Trait, number>>; picky?: Kind; quest?: boolean; dead?: boolean;
}
export type Choice = { type: 'relic' | 'zone' | 'quest'; opts: string[] };
export interface Quest { id: string; base: number; start: number; flag: boolean; done: boolean }
export type Fx =
  | { t: 'shot'; x: number; y: number; tx: number; ty: number; kind: Kind; g: number }
  | { t: 'boom'; x: number; y: number; r: number; g: number }
  | { t: 'dmg'; x: number; y: number; v: number; crit: boolean }
  | { t: 'die'; x: number; y: number; type: MobType }
  | { t: 'flash'; g: number };
export type Ev = { t: 'round' | 'boss' | 'bossDead' | 'won' | 'lost' | 'mission' | 'quest' | 'info' | 'unit' | 'passive'; text: string; g?: number };

export interface Game {
  v: 1; rng: Rng; diff: number; round: number; t: number; time: number; phase: 'play' | 'won' | 'lost'; lostBy: string;
  gold: number; stars: number; field: (Stack | null)[]; inbox: string[]; mobs: Mob[]; nextId: number;
  plan: MobType[]; spawnLeft: number; spawnT: number;
  pulls: number; pity: number; luck: number; lock: { kind: Kind; left: number } | null; pullCost: number; kindRun: number; lastKind: Kind | null; grayRun: number; lastPull: number;
  up: Record<Kind, number>; pass: Record<Branch, number>; points: number;
  relics: string[]; relicPool: string[]; noteN: number; scrap: number; candleUsed: boolean;
  zone: string | null; queue: Choice[]; quest: Quest | null;
  missions: string[]; found: string[]; hints: string[]; cliff: boolean; failRun: number; cleanRun: number; ticket: number;
  c: Record<string, number>; seen: string[]; auto: boolean; fx: Fx[]; ev: Ev[];
}

export const bossOf = (round: number) => BOSSES[Math.floor(round / 10) - 1];
export const isBoss = (round: number) => round % 10 === 0;

// ---- 새 판 ----
export function newGame(seed: number, diff = 1, relicPool = Object.keys(RELICS).slice(0, 20)): Game {
  const st: Game = {
    v: 1, rng: makeRng(seed), diff, round: 0, t: 0, time: 0, phase: 'play', lostBy: '',
    gold: 100, stars: 2, field: new Array(SLOTS).fill(null), inbox: [], mobs: [], nextId: 1,
    plan: [], spawnLeft: 0, spawnT: 0,
    pulls: 0, pity: 0, luck: 0, lock: null, pullCost: 10, kindRun: 0, lastKind: null, grayRun: 0, lastPull: 0,
    up: { bow: 0, cannon: 0, magic: 0 }, pass: { draw: 0, lead: 0, explore: 0 }, points: 0,
    relics: [], relicPool, noteN: 0, scrap: 0, candleUsed: false,
    zone: null, queue: [], quest: null,
    missions: [], found: [], hints: [], cliff: false, failRun: 0, cleanRun: 0, ticket: 0,
    c: {}, seen: [], auto: true, fx: [], ev: [],
  };
  st.missions = sample(st, Object.keys(MISSIONS), 12);
  planRounds(st);
  nextRound(st);
  return st;
}
const inc = (st: Game, k: string, n = 1) => { st.c[k] = (st.c[k] ?? 0) + n; };
const ev = (st: Game, t: Ev['t'], text: string, g?: number) => { st.ev.push({ t, text, g }); };

function sample<T>(st: Game, from: T[], n: number): T[] {
  const a = [...from], out: T[] = [];
  while (a.length && out.length < n) out.push(a.splice(Math.floor(rand(st.rng) * a.length), 1)[0]);
  return out;
}

/** 다음 10라운드의 몹 종류를 정한다. 구역에 따라 비율이 다르다 */
function planRounds(st: Game) {
  const w: [MobType, number][] = [['grunt', 3], ['swarm', st.zone === 'hive' ? 8 : 2], ['runner', 2], ['armor', st.zone === 'mine' ? 8 : 2], ['healer', st.round >= 20 ? 1.5 : 0], ['split', st.round >= 10 ? 1.5 : 0]];
  const from = st.plan.length;
  for (let i = 0; i < 10; i++) st.plan.push(from + i === 0 ? 'grunt' : i === 9 ? 'boss' : pick(st.rng, w));
}

// ---- 효과 합계 ----
export interface Mods {
  dmg: number; kd: Record<Kind, number>; spd: number; ks: Record<Kind, number>; range: number; kr: Record<Kind, number>;
  crit: number; boss: number; mob: number; gold: number; cap: number; chal: number; pity: number; skillCd: number; slow: number;
  mobSpeed: number; bossSec: number; roundSec: number; legend: number; upCost: number;
}
const has = (st: Game, id: string) => st.relics.includes(id);
export function units(st: Game): { s: Stack; d: UnitDef; i: number }[] {
  return st.field.flatMap((s, i) => (s ? [{ s, d: UNITS[s.def], i }] : []));
}
export function mods(st: Game): Mods {
  const m: Mods = {
    dmg: 1, kd: { bow: 1, cannon: 1, magic: 1 }, spd: 1, ks: { bow: 1, cannon: 1, magic: 1 }, range: 1, kr: { bow: 1, cannon: 1, magic: 1 },
    crit: 0, boss: 1, mob: 1, gold: 1, cap: MOB_CAP, chal: 0, pity: 60, skillCd: 1, slow: 1, mobSpeed: 1, bossSec: BOSS_SEC, roundSec: ROUND_SEC, legend: 1 + 0.15 * st.luck, upCost: 1,
  };
  const us = units(st), own = new Set(us.map(u => u.d.id));
  const alive = st.mobs.length;
  // 유닛
  if (own.has('b6')) m.ks.bow *= 1.25;
  if (own.has('c6')) m.kd.cannon *= 1.25;
  if (own.has('m6')) { m.spd *= 1.12; m.bossSec += 10; }
  if (own.has('b7')) m.crit += 0.15;
  if (own.has('m7')) { m.dmg *= 1.25; m.mobSpeed *= 0.75; }
  if (own.has('clown')) m.dmg *= 1.1;
  if (own.has('piggy')) m.gold *= 1.25;
  if (own.has('robot')) m.chal += 0.1;
  // 패시브
  const { draw, lead, explore: _ } = st.pass;
  m.pity -= 5 * clamp(draw - 3, 0, 3);
  m.chal += 0.03 * clamp(draw - 6, 0, 3);
  m.spd *= 1 + 0.04 * clamp(lead, 0, 3);
  m.upCost -= 0.05 * clamp(lead - 3, 0, 3);
  m.boss *= 1 + 0.1 * clamp(lead - 6, 0, 3);
  const high = us.filter(u => u.d.g >= HERO), kinds = new Set(high.map(u => u.d.kind));
  if (lead >= 10 && kinds.size === 1) m.dmg *= 1.6;
  // 구역
  if (st.zone === 'mine') m.gold *= 1.3;
  if (st.zone === 'fog') m.range *= 0.85;
  if (st.zone === 'casino') m.chal += 0.1;
  if (st.zone === 'store') m.gold *= 0.8;
  if (st.zone === 'ice') { m.spd *= 0.88; m.mobSpeed *= 0.8; }
  // 유물
  for (const r of st.relics) switch (r) {
    case 'contract': m.cap -= 15; break;
    case 'blade': m.crit += 0.2; m.cap -= 10; break;
    case 'heat': m.ks.cannon *= 1.6; break;
    case 'string': m.kd.bow *= 1.45; m.kr.bow *= 0.85; break;
    case 'prism': m.ks.magic *= 0.9; break;
    case 'spring': m.spd *= isBoss(st.round) ? 0.9 : 1.3; break;
    case 'lens': m.range *= 1.25; m.spd *= 0.95; break;
    case 'crowd': if (alive >= 40) m.dmg *= 1.5; break;
    case 'clean': if (alive <= 10) m.gold *= 1.5; break;
    case 'glass': if (kinds.size === 3) m.dmg *= 1.35; break;
    case 'mono': {
      const top = Math.max(...KINDS.map(k => st.up[k]));
      const lead1 = KINDS.find(k => st.up[k] === top)!;
      for (const k of KINDS) m.kd[k] *= k === lead1 ? 1.5 : 0.7;
      break;
    }
    case 'sand': m.bossSec += 15; m.roundSec -= 1; break;
    case 'battery': m.skillCd *= 0.65; break;
    case 'glue': m.slow *= 1.5; m.mobSpeed *= 1.05; break;
    case 'jar': m.gold *= 0.92; break;
    case 'black': m.legend *= 1.5; m.pity += 30; break;
    case 'white': m.legend *= 0.8; m.pity -= 20; break;
    case 'trophy': m.boss *= 1.6; m.mob *= 0.9; break;
    case 'note': m.chal += 0.07 * st.noteN; break;
  }
  m.dmg *= 1 + Math.min(0.6, 0.005 * st.scrap);
  if (st.quest?.id === 'tight' && !st.quest.done) m.cap = Math.min(m.cap, 50);
  return m;
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** 한 칸이 한 번 칠 때의 피해 (치명타·크기 상성 빼고) */
export function hitDamage(st: Game, i: number, m = mods(st)): number {
  const s = st.field[i]!, d = UNITS[s.def];
  let x = d.dmg * s.n * (1 + 0.16 * st.up[d.kind]) * m.dmg * m.kd[d.kind];
  const us = units(st);
  if (d.g === 0) {
    if (has(st, 'rebel')) x *= 6;
    if (us.some(u => u.d.id === 'king')) x *= 4;
  }
  if (d.g === HIDDEN && st.pass.explore >= 10) x *= 2;
  if (d.id === 'monk') x *= 1 + 0.02 * st.round;
  if (has(st, 'trio')) x *= s.n === STACK ? 1.35 : s.n === 1 ? 0.9 : 1;
  if (has(st, 'loner') && (d.g === MYTH || d.g === PRIMAL) && us.reduce((a, u) => a + (u.d.g === MYTH || u.d.g === PRIMAL ? u.s.n : 0), 0) === 1) x *= 2;
  if (us.some(u => u.d.id === 'shadow' && u.i !== i && Math.abs(u.i % COLS - i % COLS) + Math.abs(Math.floor(u.i / COLS) - Math.floor(i / COLS)) === 1)) x *= 1.5;
  return x;
}

// ---- 뽑기 ----
export function pullPrice(st: Game): number {
  const base = has(st, 'dice') ? st.pullCost : 10;
  return Math.max(1, base - (st.zone === 'hive' ? 2 : 0) + (has(st, 'sale') ? 2 : 0));
}
const freeEvery = (st: Game) => [0, 20, 14, 10][clamp(st.pass.draw, 0, 3)];
export const nextIsFree = (st: Game) => { const n = freeEvery(st); return n > 0 && (st.pulls + 1) % n === 0; };
export const hasRoom = (st: Game) => st.field.includes(null);

/** 등급별 실제 확률(%). 화면에 그대로 보여 준다 */
export function odds(st: Game, m = mods(st)): number[] {
  const p = GRADES.slice(0, 8).map((g, i) => (i >= LEGEND ? g.pct * m.legend : g.pct));
  const high = p.slice(LEGEND).reduce((a, b) => a + b, 0), low = p.slice(0, LEGEND).reduce((a, b) => a + b, 0);
  return p.map((x, i) => (i >= LEGEND ? x : (x * (100 - high)) / low));
}

export function pull(st: Game): string | null {
  const free = nextIsFree(st), price = free ? 0 : pullPrice(st);
  if (st.phase !== 'play' || st.queue.length || st.gold < price || !hasRoom(st)) return null;
  const m = mods(st), p = odds(st, m);
  st.gold -= price;
  st.pulls++; st.pity++; st.lastPull = st.time;
  if (has(st, 'dice')) st.pullCost = 5 + Math.floor(rand(st.rng) * 8);
  let g: number;
  if (st.pass.draw >= 10 && st.pulls % 100 === 0) g = RELIC;
  else if (st.pity >= m.pity) g = pick(st.rng, p.slice(LEGEND).map((w, i) => [i + LEGEND, w] as const));
  else {
    g = pick(st.rng, p.map((w, i) => [i, w] as const));
    if (has(st, 'even') && g < LEGEND) g = st.pulls % 2 ? 0 : Math.max(1, g);
  }
  if (g >= LEGEND) st.pity = 0;
  let kind = KINDS[Math.floor(rand(st.rng) * 3)];
  if (st.lock) { kind = st.lock.kind; if (--st.lock.left <= 0) st.lock = null; }
  st.kindRun = !st.lock && kind === st.lastKind ? st.kindRun + 1 : 1;
  st.lastKind = kind;
  st.grayRun = g === 0 ? st.grayRun + 1 : 0;
  const id = unitId(g, kind);
  give(st, id);
  if (g >= LEGEND) {
    st.fx.push({ t: 'flash', g });
    if (has(st, 'mirror') && rand(st.rng) < 0.25) { give(st, id); ev(st, 'info', '깨진 거울: 하나 더!'); }
  }
  if (st.pulls === 77 && st.gold % 10 === 7) mission(st, 'seven');
  if (st.kindRun >= 7) mission(st, 'streak');
  if (st.grayRun >= 10) mission(st, 'gray');
  after(st);
  return id;
}

/** 유닛을 넣는다. 자리가 없으면 대기 상자로 간다 */
function give(st: Game, id: string) {
  const d = UNITS[id];
  if (!st.seen.includes(id)) st.seen.push(id);
  if (d.g >= LEGEND) { inc(st, 'legend'); ev(st, 'unit', d.name, d.g); }
  if (!place(st, id)) st.inbox.push(id);
}
function place(st: Game, id: string): boolean {
  const s = st.field.find(s => s?.def === id && s.n < STACK);
  if (s) { s.n++; return true; }
  const i = [14, 15, 8, 9, 13, 16, 7, 10, 20, 21, 2, 3, 19, 22, 1, 4, 12, 17, 6, 11, 18, 23, 0, 5].find(i => !st.field[i]);
  if (i === undefined) return false;
  st.field[i] = { def: id, n: 1, cd: 0, skill: UNITS[id].auto?.cd ?? 0, sleep: 0 };
  return true;
}
/** 행동 뒤 정리: 자동 합치기 → 대기 상자 비우기 → 히든 미션 확인 */
function after(st: Game) {
  for (let again = true; again;) {
    again = false;
    if (st.auto) for (let i = 0; i < SLOTS; i++) if (canMerge(st, i)) { doMerge(st, i); again = true; }
    while (st.inbox.length && place(st, st.inbox[0])) { st.inbox.shift(); again = true; }
  }
  checkMissions(st);
}
export function setAuto(st: Game, on: boolean) { st.auto = on; after(st); }

// ---- 합치기·판매·옮기기 ----
export const mergeBlocked = (st: Game) => has(st, 'rebel') || st.zone === 'casino';
export function canMerge(st: Game, i: number): boolean {
  const s = st.field[i];
  return !!s && s.n === STACK && UNITS[s.def].g < HERO && !mergeBlocked(st) && st.phase === 'play';
}
function doMerge(st: Game, i: number) {
  const g = UNITS[st.field[i]!.def].g + 1;
  st.field[i] = null;
  inc(st, 'merge');
  if (has(st, 'scrap')) st.scrap++;
  give(st, unitId(g, KINDS[Math.floor(rand(st.rng) * 3)]));
}
export function merge(st: Game, i: number): boolean {
  if (!canMerge(st, i)) return false;
  doMerge(st, i); after(st);
  return true;
}
export const sellPrice = (st: Game, id: string) => Math.floor(GRADES[UNITS[id].g].sell * (has(st, 'sale') ? 1.25 : 1));
export function sell(st: Game, i: number): boolean {
  const s = st.field[i];
  if (!s || st.phase !== 'play') return false;
  const d = UNITS[s.def];
  st.gold += sellPrice(st, s.def);
  if (--s.n <= 0) st.field[i] = null;
  inc(st, 'sell');
  if (d.g === 0) inc(st, 'sell0');
  if (d.g === MYTH || d.g === PRIMAL) mission(st, 'bye');
  after(st);
  return true;
}
export function move(st: Game, a: number, b: number) {
  const A = st.field[a], B = st.field[b];
  if (a === b || !A) return;
  if (B && B.def === A.def && B.n < STACK) {
    const k = Math.min(STACK - B.n, A.n);
    B.n += k; A.n -= k;
    if (!A.n) st.field[a] = null;
  } else { st.field[a] = B; st.field[b] = A; }
  after(st);
}

// ---- 강화 ----
export const upCost = (st: Game, k: Kind) => Math.round((30 + 10 * st.up[k]) * mods(st).upCost);
export function upgrade(st: Game, k: Kind): boolean {
  const c = upCost(st, k);
  if (st.gold < c || st.phase !== 'play') return false;
  st.gold -= c; st.up[k]++; inc(st, 'up'); after(st);
  return true;
}

// ---- 도전 ----
export type Chal = 'legend' | 'relic' | 'myth' | 'swap';
export const CHALS: Record<Chal, { name: string; from: number; need: number; to: number; p: number; back: number; gold: number }> = {
  legend: { name: '전설 도전', from: HERO, need: 3, to: LEGEND, p: 0.35, back: 1, gold: 0 },
  relic: { name: '유물급 도전', from: LEGEND, need: 2, to: RELIC, p: 0.4, back: 1, gold: 0 },
  myth: { name: '신화 도전', from: RELIC, need: 2, to: MYTH, p: 0.3, back: 1, gold: 0 },
  swap: { name: '신화 바꾸기', from: MYTH, need: 1, to: MYTH, p: 1, back: 0, gold: 300 },
};
export const chalChance = (st: Game, c: Chal) => (c === 'swap' ? 1 : Math.min(0.95, CHALS[c].p + mods(st).chal));
const gradeCount = (st: Game, g: number) => units(st).reduce((a, u) => a + (u.d.g === g ? u.s.n : 0), 0);
/** 바칠 유닛: 강화가 낮은 종류부터 고른다. 신화 도전권이 있으면 유물급 없이 */
export function chalCost(st: Game, c: Chal): string[] | null {
  const q = CHALS[c];
  if (c === 'myth' && st.ticket > 0) return [];
  if (st.gold < q.gold || gradeCount(st, q.from) < q.need) return null;
  const pool = units(st).filter(u => u.d.g === q.from).sort((a, b) => st.up[a.d.kind] - st.up[b.d.kind] || a.s.n - b.s.n);
  return pool.flatMap(u => new Array<string>(u.s.n).fill(u.d.id)).slice(0, q.need);
}
function take(st: Game, id: string) {
  const i = st.field.findIndex(s => s?.def === id);
  if (--st.field[i]!.n <= 0) st.field[i] = null;
}
/** 성공하면 얻은 유닛 id, 실패하면 false, 재료가 없으면 null */
export function challenge(st: Game, c: Chal): string | false | null {
  const cost = chalCost(st, c), q = CHALS[c];
  if (!cost || st.phase !== 'play' || st.queue.length) return null;
  const p = chalChance(st, c);
  if (!cost.length) st.ticket--;
  cost.forEach(id => take(st, id));
  st.gold -= q.gold;
  if (rand(st.rng) < p) {
    const ks = c === 'swap' ? KINDS.filter(k => k !== UNITS[cost[0]].kind) : KINDS;
    const id = unitId(q.to, ks[Math.floor(rand(st.rng) * ks.length)]);
    give(st, id);
    if (c !== 'swap') { inc(st, 'chalOk'); st.failRun = 0; st.noteN = 0; }
    after(st);
    return id;
  }
  cost.slice(cost.length - q.back).forEach(id => place(st, id)); // 방금 비운 자리라 늘 들어간다
  inc(st, 'chalFail'); st.failRun++; st.noteN++;
  if (st.failRun >= 5) mission(st, 'badday');
  if (st.c.chalFail >= 10) mission(st, 'junk');
  after(st);
  return false;
}

// ---- 별조각 ----
export const luckCost = (st: Game) => 2 + st.luck;
export const LOCK_COST = 3, LOCK_N = 20, LEGEND_COST = 15, HINT_COST = 1;
const pay = (st: Game, n: number) => st.phase === 'play' && st.stars >= n && ((st.stars -= n), true);
export function buyLuck(st: Game): boolean {
  if (st.luck >= LUCK_MAX || !pay(st, luckCost(st))) return false;
  if (++st.luck >= LUCK_MAX) mission(st, 'lucky');
  after(st);
  return true;
}
export function buyLock(st: Game, kind: Kind): boolean {
  if (!pay(st, LOCK_COST)) return false;
  st.lock = { kind, left: LOCK_N };
  return true;
}
export function buyLegend(st: Game, kind: Kind): boolean {
  if (!pay(st, LEGEND_COST)) return false;
  give(st, unitId(LEGEND, kind)); after(st);
  return true;
}
const hintable = (st: Game) => st.missions.filter(id => !st.found.includes(id) && !st.hints.includes(id));
export const canHint = (st: Game) => hintable(st).length > 0;
function addHint(st: Game) { st.hints.push(...sample(st, hintable(st), 1)); }
export function buyHint(st: Game): boolean {
  if (!canHint(st) || !pay(st, HINT_COST)) return false;
  addHint(st);
  return true;
}

// ---- 패시브 ----
export function learn(st: Game, b: Branch): boolean {
  if (st.points <= 0 || st.pass[b] >= PASSIVES[b].steps.length) return false;
  st.points--; st.pass[b]++;
  if (b === 'explore' && st.pass[b] >= 7 && st.pass[b] <= 9) addHint(st);
  return true;
}

// ---- 고르기: 유물, 구역, 퀘스트 ----
function relicOpts(st: Game): string[] {
  const n = 3 + (st.pass.explore >= 4 ? 1 : 0) + (st.pass.explore >= 6 ? 1 : 0);
  return sample(st, st.relicPool.filter(r => !st.relics.includes(r)), n);
}
export const rerollCost = (st: Game) => (st.pass.explore >= 5 ? 1 : 2);
export function rerollRelic(st: Game): boolean {
  if (st.queue[0]?.type !== 'relic' || !pay(st, rerollCost(st))) return false;
  st.queue[0].opts = relicOpts(st);
  return true;
}
function queueBossChoices(st: Game) {
  const n = st.zone === 'tower' ? 2 : 1;
  if (st.zone === 'mirror') st.stars += 4;
  for (let i = 0; i < n; i++) st.queue.push({ type: 'relic', opts: [] });
  st.queue.push({ type: 'zone', opts: sample(st, Object.keys(ZONES).filter(z => z !== st.zone), 2) });
  queueQuest(st);
  if (!st.queue[0].opts.length) st.queue[0].opts = relicOpts(st);
}
function queueQuest(st: Game) {
  st.queue.push({ type: 'quest', opts: [0, 1, 2].map(t => sample(st, Object.keys(QUESTS).filter(q => QUESTS[q].tier === t), 1)[0]) });
}
export function choose(st: Game, id: string): boolean {
  const c = st.queue[0];
  if (!c || !c.opts.includes(id)) return false;
  st.queue.shift();
  if (c.type === 'relic') {
    st.relics.push(id);
    if (id === 'contract') give(st, unitId(RELIC, KINDS[Math.floor(rand(st.rng) * 3)]));
    if (id === 'jar') st.stars += 9;
    if (st.queue[0]?.type === 'relic') st.queue[0].opts = relicOpts(st);
  } else if (c.type === 'zone') {
    st.zone = id;
    planRounds(st);
    if (id === 'fog') addHint(st);
  } else {
    st.quest = { id, base: questCount(st, id), start: st.time, flag: false, done: false };
    if (id === 'elite') for (let i = 0; i < 3; i++) spawn(st, 'elite', i * 60, 1).quest = true;
  }
  if (!st.queue.length && st.mobs.length === 0 && st.spawnLeft === 0 && st.t === 0 && isBoss(st.round)) nextRound(st);
  after(st);
  return true;
}

// ---- 퀘스트 ----
const COUNTER: Record<string, string> = { merge: 'merge', up: 'up', legend: 'legend', sell: 'sell', chal: 'chalOk', crowd: 'crowd', fast: 'fast20', elite: 'eliteQ' };
const questCount = (st: Game, id: string) => st.c[COUNTER[id]] ?? 0;
export function questProgress(st: Game): [number, number] | null {
  const q = st.quest;
  if (!q) return null;
  const goal = QUESTS[q.id].goal;
  if (q.done) return [goal, goal];
  let v: number;
  if (q.id === 'calm') v = st.time - Math.max(q.start, st.lastPull);
  else if (q.id === 'trio') v = new Set(units(st).filter(u => u.d.g >= HERO).map(u => u.d.kind)).size;
  else if (q.id === 'rich') v = st.gold;
  else if (q.id === 'tide' || q.id === 'tight') v = 0;
  else v = questCount(st, q.id) - q.base;
  return [Math.min(goal, Math.floor(v)), goal];
}
function questDone(st: Game) {
  const q = st.quest!, tier = QUEST_TIERS[QUESTS[q.id].tier];
  q.done = true;
  const stars = tier.stars + clamp(st.pass.explore, 0, 3);
  st.stars += stars; st.gold += tier.gold; inc(st, 'quest');
  ev(st, 'quest', `퀘스트 완료! 별조각 ${stars}, 골드 ${tier.gold}`);
}
function checkQuest(st: Game) {
  const q = st.quest;
  if (!q || q.done) return;
  if (q.id === 'tide') {
    if (st.mobs.length >= 50) q.flag = true;
    if (q.flag && st.mobs.length <= 10) questDone(st);
  } else { const [v, g] = questProgress(st)!; if (v >= g) questDone(st); }
}

// ---- 히든 미션 ----
function mission(st: Game, id: string) {
  if (st.found.includes(id) || !st.missions.includes(id)) return;
  st.found.push(id);
  const { name, reward: r } = MISSIONS[id];
  let what = '';
  if ('stars' in r) { st.stars += r.stars; what = `별조각 ${r.stars}`; }
  else if ('gold' in r) { st.gold += r.gold; what = `골드 ${r.gold}`; }
  else if ('ticket' in r) { st.ticket++; what = '신화 도전권 1장'; }
  else {
    const u = 'unit' in r ? r.unit : unitId(r.grade, KINDS[Math.floor(rand(st.rng) * 3)]);
    give(st, u); what = UNITS[u].name;
  }
  ev(st, 'mission', `${name}|${what}`);
}
function checkMissions(st: Game) {
  const us = units(st), n = us.reduce((a, u) => a + u.s.n, 0);
  if (us.some(u => u.d.g === LEGEND && u.s.n === STACK)) mission(st, 'triplet');
  if (n >= 6 && [0, 1, 2, 3, 4, 5].every(g => us.some(u => u.d.g === g))) mission(st, 'rainbow');
  if (st.gold >= 1000) mission(st, 'miser');
  if (st.up.bow >= 10 && st.up.bow === st.up.cannon && st.up.bow === st.up.magic) mission(st, 'balance');
  const high = us.filter(u => u.d.g >= HERO);
  if (high.reduce((a, u) => a + u.s.n, 0) >= 10 && new Set(high.map(u => u.d.kind)).size === 1) mission(st, 'color');
  if (st.stars >= 15) mission(st, 'jar');
  if (st.round > 10 && st.gold === 0) mission(st, 'zero');
  const corner = [0, COLS - 1, SLOTS - COLS, SLOTS - 1].map(i => st.field[i]?.def);
  if (corner[0] && corner.every(d => d === corner[0])) mission(st, 'corner');
  if ((st.c.sell0 ?? 0) >= 30) mission(st, 'farewell');
}

// ---- 라운드 ----
/** 라운드 r 의 몹 한 마리 기본 체력 */
export function mobHp(r: number, diff: number): number {
  return 110 * Math.pow(1.076, r - 1) * (1 + r / 12) * (1 + 0.15 * (diff - 1));
}
function spawn(st: Game, type: MobType, s = 0, hpMul = 1): Mob {
  const d = MOBS[type];
  const hp = mobHp(st.round, st.diff) * d.hp * hpMul * (st.zone === 'mirror' ? 1.15 : 1);
  const p = pathPos(s);
  const m: Mob = { id: st.nextId++, type, size: d.size, hp, max: hp, s, x: p.x, y: p.y, speed: d.speed, gold: d.gold, slow: 0, slowT: 0, stun: 0, weak: 0, weakT: 0, shield: 0, laps: 0 };
  st.mobs.push(m);
  return m;
}
function nextRound(st: Game) {
  st.round++; st.t = 0; st.spawnT = 0;
  const type = st.plan[st.round - 1];
  if (type === 'boss') {
    const b = bossOf(st.round), m = spawn(st, 'boss');
    m.size = b.size; m.traits = b.traits; m.tt = {};
    if (b.traits.includes('picky')) {
      const by = KINDS.map(k => units(st).reduce((a, u) => a + (u.d.kind === k ? u.d.dmg * u.d.rate * u.s.n * (1 + 0.16 * st.up[k]) : 0), 0));
      m.picky = KINDS[by.indexOf(Math.max(...by))];
    }
    st.spawnLeft = 0;
    ev(st, 'boss', b.name);
  } else {
    st.spawnLeft = Math.round(MOBS[type].count * (st.zone === 'store' ? 0.8 : 1));
    if (st.zone === 'tower') spawn(st, 'elite');
    if (st.round > 3 && rand(st.rng) < 0.1) spawn(st, 'treasure');
  }
  if (st.round === 4 && st.pulls === 0) mission(st, 'empty');
  if (st.round === 3) { queueQuest(st); }
  ev(st, 'round', String(st.round));
}
function endRound(st: Game) {
  const r = st.round;
  st.gold += Math.round((18 + r * 0.6) * mods(st).gold);
  if (has(st, 'bank')) st.gold += Math.min(40, Math.floor(st.gold * 0.05));
  st.cleanRun = st.mobs.length === 0 ? st.cleanRun + 1 : 0;
  if (st.cleanRun >= 10) mission(st, 'spotless');
  if (r >= 50 && !st.c.up) mission(st, 'silence');
  if (r >= ROUNDS) { st.phase = 'won'; ev(st, 'won', ''); return; }
  if (r % 5 === 0) { st.points++; ev(st, 'passive', '패시브 1점을 얻었다'); }
  if (isBoss(r)) {
    st.t = 0; st.spawnLeft = 0; st.mobs = []; // 보스를 잡으면 남은 졸개도 사라진다
    queueBossChoices(st);
  } else nextRound(st);
  after(st);
}
function lose(st: Game, why: string) { st.phase = 'lost'; st.lostBy = why; ev(st, 'lost', why); }

// ---- 전투 ----
function hit(st: Game, m: Mods, mob: Mob, base: number, d: UnitDef, extraCrit = 0) {
  if (mob.dead) return;
  const any = d.id === 'clown' || (d.kind === 'magic' && has(st, 'prism'));
  let x = base * (any ? 1 : SIZE_MUL[d.kind][mob.size]) * (1 + mob.weak) * (mob.type === 'boss' ? m.boss : m.mob);
  const crit = rand(st.rng) < d.crit + m.crit + extraCrit;
  if (crit) x *= 2;
  if (mob.picky === d.kind) x *= 0.5;
  if (mob.traits?.includes('harden')) x *= 0.4 + 0.6 * (mob.hp / mob.max);
  hurt(st, m, mob, x);
  if (crit || mob.type === 'boss' || d.g >= LEGEND) st.fx.push({ t: 'dmg', x: mob.x, y: mob.y, v: x, crit });
  const resist = mob.type === 'boss' ? 0.4 : 1;
  if (d.slow) { mob.slow = Math.max(mob.slow, Math.min(0.7, d.slow * m.slow * resist)); mob.slowT = 1.5; }
  if (d.weak) { mob.weak = Math.max(mob.weak, d.weak); mob.weakT = 3; }
}
function hurt(st: Game, m: Mods, mob: Mob, x: number) {
  if (mob.dead) return;
  if (mob.shield > 0) { const a = Math.min(mob.shield, x); mob.shield -= a; x -= a; }
  mob.hp -= x;
  if (mob.traits?.includes('twin') && mob.hp > 0 && mob.hp <= mob.max / 2) {
    mob.traits = []; mob.max /= 2; mob.hp = mob.max / 2;
    st.mobs.push({ ...mob, id: st.nextId++, s: mob.s + 220, slow: 0, stun: 0, gold: 0, tt: {} });
    ev(st, 'info', '둘로 나뉘었다!');
  }
  if (mob.hp > 0) return;
  mob.dead = true;
  st.gold += goldFor(st, mob.gold * m.gold);
  inc(st, 'kill');
  st.fx.push({ t: 'die', x: mob.x, y: mob.y, type: mob.type });
  if (mob.type === 'split') for (const o of [0, 14]) spawn(st, 'bit', mob.s + o);
  if (mob.type === 'treasure') { st.stars++; inc(st, 'coin'); ev(st, 'info', '도망치는 동전을 잡았다! 별조각 1'); if (st.c.coin >= 3) mission(st, 'coin'); }
  if (mob.type === 'elite' && mob.quest) inc(st, 'eliteQ');
}
/** 소수 골드는 그 확률로 1을 준다 (골드는 늘 정수) */
function goldFor(st: Game, x: number): number {
  x *= 1 + st.round / 40;
  const f = Math.floor(x);
  return f + (rand(st.rng) < x - f ? 1 : 0);
}

function cast(st: Game, m: Mods, i: number, sk: Skill, targets: Mob[]) {
  const s = st.field[i]!, d = UNITS[s.def], base = hitDamage(st, i, m) * sk.mul, p = slotPos(i);
  const alive = targets.filter(t => !t.dead);
  if (!alive.length) return false;
  if (sk.type === 'volley') for (const t of alive.slice(0, sk.n)) { st.fx.push({ t: 'shot', ...p, tx: t.x, ty: t.y, kind: d.kind, g: d.g }); hit(st, m, t, base, d); }
  else if (sk.type === 'snipe') {
    const t = alive.reduce((a, b) => (b.hp > a.hp ? b : a));
    st.fx.push({ t: 'shot', ...p, tx: t.x, ty: t.y, kind: d.kind, g: MYTH }, { t: 'boom', x: t.x, y: t.y, r: 60, g: d.g });
    hit(st, m, t, base, d, 1);
  } else if (sk.type === 'blast') {
    // 가장 많이 맞는 자리를 고른다
    let best = alive[0], n = -1;
    for (const a of alive) { const k = alive.filter(b => near(a, b, sk.r)).length + (a.type === 'boss' ? 5 : 0); if (k > n) { n = k; best = a; } }
    st.fx.push({ t: 'boom', x: best.x, y: best.y, r: sk.r, g: d.g });
    for (const t of alive) if (near(best, t, sk.r)) hit(st, m, t, base, d);
  } else if (sk.type === 'freeze') {
    st.fx.push({ t: 'flash', g: 2 });
    for (const t of alive) { t.stun = Math.max(t.stun, sk.sec * (t.type === 'boss' ? 0.3 : 1)); hit(st, m, t, base, d); }
  } else if (sk.type === 'all') {
    st.fx.push({ t: 'flash', g: d.g });
    for (const t of alive) hit(st, m, t, base, d);
  } else {
    st.fx.push({ t: 'flash', g: 1 });
    for (const t of alive) hurt(st, m, t, t.max * sk.pct * (t.type === 'boss' ? 0.25 : 1));
  }
  return true;
}
const near = (a: Mob, b: Mob, r: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r * r;

export const readySkills = (st: Game) => units(st).filter(u => u.d.active && u.s.skill <= 0 && u.s.sleep <= 0).map(u => u.i);
/** 누르는 기술 쓰기 */
export function useSkill(st: Game, i: number): boolean {
  const s = st.field[i], d = s && UNITS[s.def];
  if (!s || !d?.active || s.skill > 0 || s.sleep > 0 || st.phase !== 'play' || st.queue.length) return false;
  const m = mods(st);
  if (!cast(st, m, i, d.active, st.mobs)) return false;
  s.skill = d.active.cd * m.skillCd;
  st.mobs = st.mobs.filter(x => !x.dead);
  return true;
}

function bossTraits(st: Game, b: Mob) {
  const tt = b.tt!;
  const every = (t: Trait, sec: number) => {
    if (!b.traits!.includes(t)) return false;
    tt[t] = (tt[t] ?? 0) + TICK;
    if (tt[t]! < sec) return false;
    tt[t] = 0;
    return true;
  };
  if (every('shield', 12)) b.shield = b.max * 0.08;
  if (every('summon', 8)) for (let i = 0; i < 4; i++) spawn(st, 'grunt', b.s + i * 25);
  if (every('blink', 6)) b.s += 300;
  if (every('sleep', 10)) for (const u of sample(st, units(st), 3)) u.s.sleep = 5;
  if (b.traits!.includes('shift')) b.size = (Math.floor((1 - b.hp / b.max) * 9.99) % 3) as Size;
}

export function step(st: Game): void {
  if (st.phase !== 'play' || st.queue.length) return;
  st.time += TICK; st.t += TICK;
  const m = mods(st), boss = isBoss(st.round);
  // 몹 나오기: 라운드 앞쪽 80% 동안 고르게
  if (st.spawnLeft > 0 && (st.spawnT -= TICK) <= 0) {
    const type = st.plan[st.round - 1];
    st.spawnT += (m.roundSec * 0.8) / MOBS[type].count;
    st.spawnLeft--;
    spawn(st, type);
  }
  // 몹 움직이기
  const tack = has(st, 'tack') && st.mobs.length >= 45;
  for (const b of [...st.mobs]) {
    if ((b.slowT -= TICK) <= 0) b.slow = 0;
    if ((b.weakT -= TICK) <= 0) b.weak = 0;
    if (b.stun > 0) b.stun -= TICK;
    else b.s += MOB_SPEED * b.speed * (1 - b.slow) * m.mobSpeed * TICK;
    if (b.s >= PATH_LEN) { b.s -= PATH_LEN; b.laps++; if (b.type === 'treasure') b.dead = true; }
    const p = pathPos(b.s); b.x = p.x; b.y = p.y;
    if (b.type === 'healer' && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.03 * TICK);
    if (tack && b.type !== 'boss') hurt(st, m, b, b.max * 0.015 * TICK);
    if (b.tt) bossTraits(st, b);
  }
  // 치료사는 1초마다 둘레를 고친다
  if (Math.floor(st.time) !== Math.floor(st.time - TICK)) for (const h of st.mobs) if (h.type === 'healer') for (const o of st.mobs) if (o !== h && o.type !== 'boss' && near(h, o, 70)) o.hp = Math.min(o.max, o.hp + o.max * 0.04);
  // 유닛 공격
  const heatStop = has(st, 'heat') && st.time % 10 > 8;
  for (const { s, d, i } of units(st)) {
    if (d.active || d.auto) s.skill -= TICK;
    if (s.sleep > 0) { s.sleep -= TICK; continue; }
    if (d.auto && s.skill <= 0 && cast(st, m, i, d.auto, st.mobs)) s.skill = d.auto.cd * m.skillCd;
    s.cd -= TICK;
    if (s.cd > 0 || (heatStop && d.kind === 'cannon')) continue;
    const p = slotPos(i), r2 = (d.range * m.range * m.kr[d.kind]) ** 2;
    let shots = d.multi, base = -1;
    for (const t of st.mobs) {
      if (t.dead || (t.x - p.x) ** 2 + (t.y - p.y) ** 2 > r2) continue;
      if (base < 0) base = hitDamage(st, i, m) * (has(st, 'battery') ? 0.92 : 1);
      st.fx.push({ t: 'shot', x: p.x, y: p.y, tx: t.x, ty: t.y, kind: d.kind, g: d.g });
      if (d.splash) {
        st.fx.push({ t: 'boom', x: t.x, y: t.y, r: d.splash, g: d.g });
        for (const o of st.mobs) if (near(t, o, d.splash)) hit(st, m, o, base, d);
      } else hit(st, m, t, base, d);
      if (--shots <= 0) break;
    }
    if (base >= 0) s.cd = Math.max(0, s.cd + 1 / (d.rate * m.spd * m.ks[d.kind]));
    else s.cd = 0;
  }
  st.mobs = st.mobs.filter(x => !x.dead);

  const n = st.mobs.length;
  if (n >= 35) inc(st, 'crowd', TICK);
  if (n >= m.cap - 5) st.cliff = true;
  if (st.cliff && n <= m.cap / 2) { st.cliff = false; if (n > 0 || !boss) mission(st, 'cliff'); }
  checkQuest(st);
  if (n >= m.cap) {
    if (has(st, 'candle') && !st.candleUsed) {
      st.candleUsed = true;
      const keep = st.mobs.filter(b => b.type === 'boss');
      st.mobs = [...keep, ...st.mobs.filter(b => b.type !== 'boss').filter((_, i) => i % 2)];
      st.fx.push({ t: 'flash', g: LEGEND }); ev(st, 'info', '마지막 촛불이 몹 절반을 태웠다');
    } else return lose(st, `길 위의 몹이 ${m.cap}마리가 됐다`);
  }
  if (boss) {
    if (!st.mobs.some(b => b.type === 'boss')) {
      inc(st, 'boss');
      if (st.t <= 20) inc(st, 'fast20');
      if (st.t <= 12) { inc(st, 'fast12'); if (st.c.fast12 >= 3) mission(st, 'clock'); }
      const us = units(st);
      if (st.round === 20 && us.length && us.every(u => u.d.g === 0)) mission(st, 'king');
      if (st.round >= 30 && us.length <= 6) mission(st, 'few');
      st.stars += 3;
      ev(st, 'bossDead', bossOf(st.round).name);
      if (st.quest?.id === 'tight' && !st.quest.done) questDone(st);
      endRound(st);
    } else if (st.t >= m.bossSec) lose(st, `${bossOf(st.round).name}을(를) 제때 잡지 못했다`);
  } else if (st.t >= m.roundSec) endRound(st);
}
