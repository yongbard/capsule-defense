import { play, STYLES } from './bot';
import { units } from '../core/game';

export function main(n: number, only?: string, diff = 1) {
  console.log('방법     승률  중간 라운드  도달 라운드(10%~90%)  뽑기  유물급+  히든미션  분');
  for (const s of STYLES.filter(s => !only || s === only)) {
    const g = Array.from({ length: n }, (_, i) => play(1000 + i * 77, s, diff));
    const r = g.map(x => x.round).sort((a, b) => a - b), q = (p: number) => r[Math.floor(p * (n - 1))];
    const avg = (f: (x: (typeof g)[0]) => number) => (g.reduce((a, x) => a + f(x), 0) / n).toFixed(1);
    console.log(s.padEnd(8), `${Math.round((g.filter(x => x.phase === 'won').length / n) * 100)}%`.padStart(4), String(q(0.5)).padStart(8), `${q(0.1)}~${q(0.9)}`.padStart(16),
      avg(x => x.pulls).padStart(12), avg(x => units(x).reduce((a, u) => a + (u.d.g >= 5 && u.d.g < 8 ? u.s.n : 0), 0)).padStart(6), avg(x => x.found.length).padStart(6), avg(x => x.time / 60).padStart(7),
      ' 최대 몹', avg(x => x.c.peak), ' 40마리 넘은 초', avg(x => x.c.t40 ?? 0), ' 진 이유:', g.filter(x => x.lostBy.includes('제때')).length, '보스 /', g.filter(x => x.lostBy.includes('마리')).length, '몹');
  }
}
