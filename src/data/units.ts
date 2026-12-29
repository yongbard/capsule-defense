export type Kind = 'bow' | 'cannon' | 'magic';
export type Size = 0 | 1 | 2; // 맨몸, 가죽, 철갑
export const KINDS: Kind[] = ['bow', 'cannon', 'magic'];
export const KIND_NAME: Record<Kind, string> = { bow: '활', cannon: '대포', magic: '마법' };
export const SIZE_NAME = ['맨몸', '가죽', '철갑'];
export const SIZE_MUL: Record<Kind, [number, number, number]> = {
  bow: [1, 0.75, 0.5], cannon: [0.5, 0.75, 1], magic: [0.8, 0.8, 0.8],
};

export interface Grade { name: string; color: string; pct: number; dps: number; sell: number }
export const HERO = 3, LEGEND = 4, RELIC = 5, MYTH = 6, PRIMAL = 7, HIDDEN = 8;
export const GRADES: Grade[] = [
  { name: '일반', color: '#b9b4a8', pct: 50.01, dps: 10, sell: 2 },
  { name: '고급', color: '#7fc27a', pct: 30, dps: 24, sell: 4 },
  { name: '희귀', color: '#5fa8e8', pct: 12, dps: 60, sell: 8 },
  { name: '영웅', color: '#b07be8', pct: 5.5, dps: 150, sell: 16 },
  { name: '전설', color: '#f5b83d', pct: 1.8, dps: 480, sell: 22 },
  { name: '유물급', color: '#f0713c', pct: 0.5, dps: 1400, sell: 50 },
  { name: '신화', color: '#f0457a', pct: 0.15, dps: 4200, sell: 120 },
  { name: '태초', color: '#59e6d6', pct: 0.04, dps: 12000, sell: 300 },
  { name: '히든', color: '#e9e4ff', pct: 0, dps: 0, sell: 100 },
];

/** auto: 저절로 나가는 기술, active: 누르는 기술 */
export type Skill = { cd: number; mul: number } & (
  | { type: 'volley'; n: number }      // n 마리에게 한 발씩
  | { type: 'blast'; r: number }       // 목표 주변 폭발
  | { type: 'freeze'; sec: number }    // 모두 멈춤 + 피해
  | { type: 'snipe' }                  // 체력이 가장 많은 적 하나
  | { type: 'all' }                    // 모든 적
  | { type: 'percent'; pct: number }   // 모든 적 최대 체력의 pct
);
export interface UnitDef {
  id: string; name: string; g: number; kind: Kind; desc: string;
  dmg: number; rate: number; range: number; crit: number; splash: number; slow: number; weak: number; multi: number;
  auto?: Skill; active?: Skill;
}

const BASE: Record<Kind, Pick<UnitDef, 'rate' | 'range' | 'crit' | 'splash' | 'slow' | 'weak' | 'multi'> & { k: number }> = {
  bow: { rate: 1.6, range: 325, crit: 0.05, splash: 0, slow: 0, weak: 0, multi: 1, k: 1.3 },
  cannon: { rate: 0.6, range: 280, crit: 0, splash: 68, slow: 0, weak: 0, multi: 1, k: 0.68 },
  magic: { rate: 1, range: 300, crit: 0, splash: 0, slow: 0.12, weak: 0, multi: 1, k: 1.25 },
};
function u(id: string, name: string, g: number, kind: Kind, desc: string, over: Partial<UnitDef> = {}, dps = GRADES[g].dps): UnitDef {
  const { k, ...b } = BASE[kind];
  const d = { id, name, g, kind, desc, dmg: 0, ...b, ...over };
  d.dmg = (dps * k) / d.rate;
  return d;
}

const LIST: UnitDef[] = [
  u('b0', '견습 궁수', 0, 'bow', '활을 잡은 지 얼마 안 됐지만 부지런하다.'),
  u('c0', '민병대 포수', 0, 'cannon', '성문을 지키던 사람. 주변도 조금 맞는다.'),
  u('m0', '견습 마법사', 0, 'magic', '맞은 적이 조금 느려진다.'),
  u('b1', '숲 파수꾼', 1, 'bow', '숲에서 온 과묵한 궁수.'),
  u('c1', '성벽 포병', 1, 'cannon', '청동 포를 혼자 들고 쏜다.'),
  u('m1', '약초 마녀', 1, 'magic', '끈적한 약으로 발을 묶는다.'),
  u('b2', '매사냥꾼', 2, 'bow', '치명타 15%', { crit: 0.15 }),
  u('c2', '드워프 폭파병', 2, 'cannon', '폭발이 넓다', { splash: 94 }),
  u('m2', '서리 술사', 2, 'magic', '맞은 적 30% 느려짐', { slow: 0.3 }),
  u('b3', '은빛 엘프', 3, 'bow', '치명타 25%', { crit: 0.25 }),
  u('c3', '흑철 포기사', 3, 'cannon', '넓은 폭발', { splash: 112 }),
  u('m3', '달의 무녀', 3, 'magic', '맞은 적이 받는 피해 +12%', { slow: 0.2, weak: 0.12 }),
  u('b4', '별바람 레인저', 4, 'bow', '6초마다 8마리에게 별빛 화살을 쏜다', { crit: 0.2, auto: { type: 'volley', n: 8, cd: 6, mul: 3 } }),
  u('c4', '화룡 포술사', 4, 'cannon', '7초마다 큰 폭발', { splash: 100, auto: { type: 'blast', r: 190, cd: 7, mul: 3 } }),
  u('m4', '눈보라 여왕', 4, 'magic', '8초마다 모든 적을 1초 얼린다', { slow: 0.3, auto: { type: 'freeze', sec: 1, cd: 8, mul: 1 } }),
  u('b5', '은화살 성기사', 5, 'bow', '누르는 기술: 가장 튼튼한 적에게 한 발', { crit: 0.25, active: { type: 'snipe', cd: 20, mul: 25 } }),
  u('c5', '강철 거신병', 5, 'cannon', '누르는 기술: 아주 큰 폭발', { splash: 119, active: { type: 'blast', r: 275, cd: 20, mul: 9 } }),
  u('m5', '별을 읽는 현자', 5, 'magic', '누르는 기술: 모든 적을 3초 멈춘다', { slow: 0.35, weak: 0.15, active: { type: 'freeze', sec: 3, cd: 22, mul: 4 } }),
  u('b6', '월광의 여신', 6, 'bow', '3마리를 함께 쏜다. 모든 활의 공격 속도 +25%', { crit: 0.3, multi: 3 }, 2600),
  u('c6', '화산의 군주', 6, 'cannon', '큰 폭발. 모든 대포의 피해 +25%', { splash: 150 }),
  u('m6', '시간의 마녀', 6, 'magic', '모두 공격 속도 +12%, 보스 제한 시간 +10초', { slow: 0.4, weak: 0.2 }),
  u('b7', '태초의 세라핌', 7, 'bow', '5마리를 함께 쏜다. 모두 치명타 +15%', { crit: 0.4, multi: 5 }, 6500),
  u('c7', '별을 삼킨 용기사', 7, 'cannon', '5초마다 화면 전체가 폭발한다', { splash: 162, auto: { type: 'all', cd: 5, mul: 1.5 } }),
  u('m7', '꿈의 여신', 7, 'magic', '모든 적 25% 느려짐, 모든 피해 +25%', { slow: 0.4, weak: 0.2, multi: 2 }, 8000),
  // 히든: 히든 미션으로만 얻는다
  u('king', '평민왕', 8, 'bow', '일반 유닛의 피해 4배', { multi: 2 }, 900),
  u('clown', '웃는 광대', 8, 'magic', '적의 갑옷을 가리지 않는다. 모든 피해 +10%', { multi: 3 }, 1000),
  u('god', '버려진 신', 8, 'cannon', '화가 많이 났다. 아주 강한 폭발', { splash: 162 }, 7000),
  u('monk', '침묵의 수도승', 8, 'bow', '버틴 라운드마다 자기 피해 +2%', { crit: 0.3 }, 2600),
  u('piggy', '황금 용', 8, 'cannon', '모든 골드 수입 +25%', { splash: 100 }, 700),
  u('robot', '부서진 골렘', 8, 'cannon', '도전 성공률 +10%p', { splash: 125 }, 1200),
  u('shadow', '그림자 술사', 8, 'magic', '옆 칸 유닛의 피해 +50%', { slow: 0.3 }, 800),
  u('cuckoo', '종지기', 8, 'magic', '10초마다 모든 적 체력의 4%를 깎는다', { auto: { type: 'percent', pct: 0.04, cd: 10, mul: 0 } }, 800),
];
export const UNITS: Record<string, UnitDef> = Object.fromEntries(LIST.map(d => [d.id, d]));
export const ALL_UNITS = LIST;
export const unitId = (g: number, k: Kind) => k[0] + g;
