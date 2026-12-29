import { describe, expect, it } from 'vitest';
import { MISSIONS, PASSIVES, RELICS, ZONES } from '../data/content';
import { ALL_UNITS, GRADES, LEGEND } from '../data/units';
import { play } from '../tools/bot';
import { buyLuck, buyLock, canMerge, challenge, choose, learn, luckCost, merge, move, newGame, odds, pull, pullPrice, sell, sellPrice, setAuto, step, upgrade, useSkill, type Game } from './game';
import { SLOTS } from './path';
import { loadGame, loadMeta, relicPool, saveGame, type KV } from './save';

const put = (st: Game, i: number, def: string, n = 1) => { st.field[i] = { def, n, cd: 0, skill: 0, sleep: 0 }; };
const kv = (): KV => { const m = new Map<string, string>(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }; };
const only = (st: Game, id: string) => { st.missions = [id]; };

describe('내용', () => {
  it('유닛 32, 유물 30, 히든 미션 24, 패시브 10단계', () => {
    expect([ALL_UNITS.length, Object.keys(RELICS).length, Object.keys(MISSIONS).length]).toEqual([32, 30, 24]);
    expect(Object.values(PASSIVES).every(p => p.steps.length === 10)).toBe(true);
  });
});

describe('뽑기', () => {
  it('확률의 합은 행운·유물과 상관없이 100', () => {
    const st = newGame(1);
    const sum = () => odds(st).reduce((a, b) => a + b, 0);
    expect(sum()).toBeCloseTo(100);
    st.luck = 8; st.relics = ['black'];
    expect(sum()).toBeCloseTo(100);
  });
  it('실제로 나온 비율이 표시된 확률과 맞는다', () => {
    const st = newGame(3); st.auto = false; st.missions = [];
    const n = [0, 0, 0, 0, 0]; const N = 20000;
    for (let i = 0; i < N; i++) { st.field.fill(null); st.gold = 100; st.pity = 0; const id = pull(st), g = ALL_UNITS.find(u => u.id === id)!.g; n[Math.min(4, g)]++; }
    [50.01, 30, 12, 5.5, 2.49].forEach((p, g) => expect(Math.abs((n[g] / N) * 100 - p)).toBeLessThan(1.2));
  });
  it('뽑아서 바로 파는 것으로 돈을 벌 수 없다', () => {
    for (const relics of [[], ['sale'], ['black'], ['black', 'sale'], ['dice', 'sale', 'black']]) for (const zone of [null, 'hive']) {
      const st = newGame(1); st.luck = 8; st.relics = relics; st.zone = zone; st.pullCost = 8.5;
      const ev = odds(st).reduce((a, p, g) => a + (p / 100) * sellPrice(st, 'bow'[0] + g), 0);
      expect(ev, `${relics} ${zone}`).toBeLessThan(pullPrice(st));
    }
  });
  it('보호 횟수가 차면 전설 이상', () => {
    const st = newGame(5); st.pity = 59;
    const id = pull(st);
    expect(ALL_UNITS.find(u => u.id === id)!.g).toBeGreaterThanOrEqual(LEGEND);
    expect(st.pity).toBe(0);
  });
  it('종류 고정은 20번 동안 그 종류만', () => {
    const st = newGame(5); st.stars = 3; st.gold = 1e4; st.missions = [];
    buyLock(st, 'magic');
    for (let i = 0; i < 20; i++) { st.field.fill(null); expect(pull(st)![0]).toBe('m'); }
    expect(st.lock).toBeNull();
  });
  it('돈이나 자리가 없으면 못 뽑는다', () => {
    const st = newGame(5); st.gold = 9;
    expect(pull(st)).toBeNull();
    st.gold = 100; for (let i = 0; i < SLOTS; i++) put(st, i, 'b3', 3);
    expect(pull(st)).toBeNull(); expect(st.gold).toBe(100);
  });
});

describe('합치기·도전', () => {
  it('셋이 모이면 윗등급 하나, 영웅은 못 합친다', () => {
    const st = newGame(1); st.auto = false; put(st, 0, 'b0', 3); put(st, 1, 'b3', 3);
    expect(canMerge(st, 1)).toBe(false);
    expect(merge(st, 0)).toBe(true);
    const got = st.field.filter(s => s && s.def !== 'b3');
    expect(got.length).toBe(1); expect(got[0]!.def[1]).toBe('1');
  });
  it('자동 합치기를 켜면 바로 합쳐지고, 도박장에서는 안 된다', () => {
    const st = newGame(1); st.auto = false; put(st, 0, 'b0', 3); st.zone = 'casino';
    setAuto(st, true); expect(st.field[0]!.n).toBe(3);
    st.zone = null; setAuto(st, true); expect(st.field.some(s => s?.def === 'b0')).toBe(false);
  });
  it('도전은 재료를 정확히 쓴다', () => {
    let ok = 0;
    for (let seed = 0; seed < 300; seed++) {
      const st = newGame(seed); st.missions = []; put(st, 0, 'b3', 2); put(st, 1, 'c3', 2);
      const r = challenge(st, 'legend');
      const total = st.field.reduce((a, s) => a + (s?.n ?? 0), 0);
      expect(total).toBe(2); // 성공: 영웅 1 + 전설 1, 실패: 영웅 1 + 돌려받은 1
      if (r) ok++;
    }
    expect(ok / 300).toBeGreaterThan(0.25); expect(ok / 300).toBeLessThan(0.45);
    expect(challenge(newGame(1), 'relic')).toBeNull();
  });
  it('옮기기: 바꾸기와 겹치기', () => {
    const st = newGame(1); st.auto = false; put(st, 0, 'b3', 2); put(st, 1, 'b3', 2); put(st, 2, 'c3');
    move(st, 0, 2); expect(st.field[0]!.def).toBe('c3');
    move(st, 2, 1); expect(st.field[1]!.n).toBe(3); expect(st.field[2]!.n).toBe(1);
  });
});

describe('히든 미션', () => {
  it('빈손의 용기: 3라운드까지 안 뽑으면 영웅', () => {
    const st = newGame(2); only(st, 'empty');
    while (st.round < 4 && st.phase === 'play') { if (st.queue.length) choose(st, st.queue[0].opts[0]); step(st); }
    expect(st.phase).toBe('play'); expect(st.found).toEqual(['empty']);
    expect(st.field.some(s => s && s.def[1] === '3')).toBe(true);
  });
  it('작별: 신화를 팔면 버려진 신', () => {
    const st = newGame(2); only(st, 'bye'); put(st, 0, 'b6'); sell(st, 0);
    expect(st.field.some(s => s?.def === 'god')).toBe(true);
  });
  it('운의 끝, 구두쇠, 네 모퉁이, 삼형제, 균형', () => {
    let st = newGame(2); only(st, 'lucky'); st.stars = 99; while (buyLuck(st)); expect(st.found).toEqual(['lucky']); expect(luckCost(st)).toBe(10);
    st = newGame(2); only(st, 'miser'); st.gold = 1100; upgrade(st, 'bow'); expect(st.found).toEqual(['miser']);
    st = newGame(2); only(st, 'corner'); for (const i of [0, 5, 18]) put(st, i, 'm3'); put(st, 9, 'm3'); move(st, 9, 23); expect(st.found).toEqual(['corner']);
    st = newGame(2); only(st, 'triplet'); put(st, 0, 'b4', 2); put(st, 1, 'b4'); move(st, 1, 0); expect(st.found).toEqual(['triplet']);
    st = newGame(2); only(st, 'balance'); st.up = { bow: 10, cannon: 10, magic: 9 }; st.gold = 500; upgrade(st, 'magic'); expect(st.found).toEqual(['balance']);
  });
  it('이번 판에 켜지지 않은 미션은 달성되지 않는다', () => {
    const st = newGame(2); st.missions = []; put(st, 0, 'b6'); sell(st, 0); expect(st.found).toEqual([]);
  });
});

describe('판', () => {
  it('아무것도 안 하면 몹 한도로 진다', () => {
    const st = newGame(1); st.missions = [];
    for (let i = 0; i < 1e5 && st.phase === 'play'; i++) { if (st.queue.length) choose(st, st.queue[0].opts[1]); step(st); }
    expect(st.phase).toBe('lost'); expect(st.lostBy).toContain('80');
  });
  it('보스를 잡으면 유물 → 구역 → 퀘스트를 고르고 11라운드로', () => {
    const st = newGame(1); st.round = 9; st.t = 14.99; st.spawnLeft = 0; step(st);
    expect(st.round).toBe(10); expect(st.mobs.some(m => m.type === 'boss')).toBe(true);
    put(st, 8, 'c7', 3);
    for (let i = 0; i < 900 && !st.queue.length; i++) step(st);
    expect(st.queue.map(q => q.type)).toEqual(['relic', 'zone', 'quest']);
    const t = st.time; step(st); expect(st.time).toBe(t); // 고르는 동안 멈춘다
    while (st.queue.length) { expect(st.queue[0].opts.length).toBeGreaterThan(1); choose(st, st.queue[0].opts[0]); }
    expect(st.round).toBe(11); expect(st.points).toBe(1); expect(st.zone! in ZONES).toBe(true);
  });
  it('패시브는 점수만큼만 찍힌다', () => {
    const st = newGame(1); expect(learn(st, 'draw')).toBe(false);
    st.points = 11; for (let i = 0; i < 10; i++) learn(st, 'lead');
    expect(learn(st, 'lead')).toBe(false); expect(st.points).toBe(1);
  });
  it('누르는 기술은 대기 시간이 있다', () => {
    const st = newGame(1); put(st, 8, 'b5'); step(st);
    for (let i = 0; i < 40; i++) step(st);
    expect(useSkill(st, 8)).toBe(true); expect(useSkill(st, 8)).toBe(false);
  });
  it('봇이 끝까지 돌려도 상태가 깨지지 않고, 같은 시드면 결과가 같다', () => {
    const a = play(42, 'mixed'), b = play(42, 'mixed');
    expect(a.round).toBeGreaterThan(20);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(Number.isInteger(a.gold) && a.gold >= 0 && a.stars >= 0).toBe(true);
    expect(a.field.every(s => !s || (s.n >= 1 && s.n <= 3))).toBe(true);
  });
});

describe('저장', () => {
  it('저장했다 불러오면 이어서 똑같이 흘러간다', () => {
    const st = newGame(9), k = kv(); for (let i = 0; i < 5; i++) pull(st); for (let i = 0; i < 200; i++) step(st);
    saveGame(st, k); const re = loadGame(k)!;
    for (let i = 0; i < 200; i++) { step(st); step(re); }
    expect({ ...re, fx: 0, ev: 0 }).toEqual({ ...st, fx: 0, ev: 0 });
  });
  it('깨진 저장은 무시한다', () => {
    const k = kv(); k.setItem('capsule-defense-save', '{'); k.setItem('capsule-defense-meta', 'x');
    expect(loadGame(k)).toBeNull(); expect(relicPool(loadMeta(k)).length).toBe(20);
    expect(relicPool({ ...loadMeta(k), missions: Object.keys(MISSIONS) }).length).toBe(30);
    expect(GRADES.length).toBe(9);
  });
});
