import { buyHint, buyLegend, buyLuck, challenge, chalCost, choose, learn, luckCost, newGame, pull, readySkills, step, units, upCost, upgrade, useSkill, hasRoom, sell, type Game } from '../core/game';
import type { Branch } from '../data/content';
import { KINDS, type Kind } from '../data/units';

export type Style = 'bow' | 'cannon' | 'magic' | 'gamble' | 'mixed' | 'novice';
export const STYLES: Style[] = ['bow', 'cannon', 'magic', 'gamble', 'mixed', 'novice'];

/** 밸런스용 자동 플레이: 1초에 한 번 생각한다 */
export function think(st: Game, style: Style) {
  const novice = style === 'novice';
  while (st.queue.length) choose(st, st.queue[0].opts[st.queue[0].type === 'quest' ? 0 : st.nextId % st.queue[0].opts.length]);
  const order: Branch[] = style === 'gamble' ? ['draw', 'lead'] : ['lead', 'draw'];
  while (st.points > 0 && (learn(st, order[0]) || learn(st, order[1])));
  for (const i of readySkills(st)) useSkill(st, i);
  // 강화할 종류: 정해 둔 종류, 아니면 지금 가장 센 종류
  let main: Kind = 'bow';
  if (style === 'bow' || style === 'cannon' || style === 'magic') main = style;
  else { let top = -1; for (const k of KINDS) { const v = units(st).reduce((a, u) => a + (u.d.kind === k ? u.d.dmg * u.d.rate * u.s.n : 0), 0); if (v > top) { top = v; main = k; } } }
  const upShare = novice ? 0.2 : style === 'gamble' ? 0.3 : 0.45;
  const spentUp = KINDS.reduce((a, k) => a + 30 * st.up[k] + 5 * st.up[k] * (st.up[k] - 1), 0);
  if (st.round > 8 && spentUp < (spentUp + st.pulls * 10) * upShare) { if (st.gold >= upCost(st, main)) upgrade(st, main); }
  else for (let n = 0; n < (novice ? 3 : 20) && pull(st); n++);
  if (!hasRoom(st)) { // 자리가 없으면 가장 약한 칸을 판다
    const w = units(st).filter(u => u.d.g < 8).sort((a, b) => a.d.g - b.d.g || a.s.n - b.s.n)[0];
    if (w) sell(st, w.i);
  }
  if (novice) return;
  if (chalCost(st, 'legend') && (st.round > 12)) challenge(st, 'legend');
  if (style === 'gamble') { challenge(st, 'relic'); challenge(st, 'myth'); }
  if (st.luck < 6) { if (st.stars >= luckCost(st)) buyLuck(st); }
  else if (style !== 'gamble') { if (st.stars >= 15) buyLegend(st, main); } else buyHint(st);
}

export function play(seed: number, style: Style, diff = 1): Game {
  const st = newGame(seed, diff);
  let k = 0;
  while (st.phase === 'play' && k < 100000) {
    if (k++ % (style === 'novice' ? 80 : 20) === 0) think(st, style);
    step(st);
    st.c.peak = Math.max(st.c.peak ?? 0, st.mobs.length);
    if (st.mobs.length >= 40) st.c.t40 = (st.c.t40 ?? 0) + 1 / 20;
    st.fx.length = 0; st.ev.length = 0;
  }
  return st;
}
