import type { Game } from './game';
import { SLOTS } from './path';
import { RELICS } from '../data/content';

export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const SAVE = 'capsule-defense-save', META = 'capsule-defense-meta';

export interface Meta { units: string[]; relics: string[]; missions: string[]; wins: number; best: number; maxDiff: number; mute: boolean; played: boolean }
const EMPTY: Meta = { units: [], relics: [], missions: [], wins: 0, best: 0, maxDiff: 1, mute: false, played: false };

const write = (kv: KV, k: string, v: unknown) => { try { kv.setItem(k, JSON.stringify(v)); } catch { /* 사생활 모드·용량 초과: 저장 없이 계속 한다 */ } };

export const saveGame = (st: Game, kv: KV) => write(kv, SAVE, { ...st, fx: [], ev: [] });
export function clearSave(kv: KV) { try { kv.removeItem(SAVE); } catch { /* 지울 것이 없다 */ } }
export function loadGame(kv: KV): Game | null {
  try {
    const st = JSON.parse(kv.getItem(SAVE) ?? 'null') as Game | null;
    return st?.v === 1 && st.phase === 'play' && st.field.length === SLOTS && Array.isArray(st.mobs) && Array.isArray(st.queue) && typeof st.rng.s === 'number' ? st : null;
  } catch { return null; }
}
export function loadMeta(kv: KV): Meta {
  try { return { ...EMPTY, ...JSON.parse(kv.getItem(META) ?? '{}') }; } catch { return { ...EMPTY }; }
}
export const saveMeta = (m: Meta, kv: KV) => write(kv, META, m);
/** 처음 20개, 히든 미션을 2개 찾을 때마다 1개씩 더 */
export const relicPool = (m: Meta) => Object.keys(RELICS).slice(0, 20 + Math.floor(m.missions.length / 2));
/** 판에서 본 것을 도감에 더한다 */
export function record(m: Meta, st: Game) {
  const add = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  m.units = add(m.units, st.seen); m.relics = add(m.relics, st.relics); m.missions = add(m.missions, st.found);
  m.best = Math.max(m.best, st.round); m.played = true;
}
