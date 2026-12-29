import type { Size } from './units';

// ---- 몹 ----
export type MobType = 'grunt' | 'swarm' | 'runner' | 'armor' | 'healer' | 'split' | 'bit' | 'treasure' | 'elite' | 'boss';
export interface MobDef { name: string; size: Size; hp: number; speed: number; count: number; gold: number }
export const MOBS: Record<MobType, MobDef> = {
  grunt: { name: '먼지 뭉치', size: 1, hp: 1, speed: 1, count: 20, gold: 1 },
  swarm: { name: '보풀 떼', size: 0, hp: 0.6, speed: 1.1, count: 32, gold: 0.6 },
  runner: { name: '구르는 단추', size: 1, hp: 0.8, speed: 1.6, count: 20, gold: 1 },
  armor: { name: '깡통 껍데기', size: 2, hp: 1.3, speed: 0.8, count: 16, gold: 1.3 },
  healer: { name: '반창고 뭉치', size: 1, hp: 1, speed: 1, count: 18, gold: 1.1 },
  split: { name: '갈라지는 실밥', size: 0, hp: 0.8, speed: 1, count: 16, gold: 0.9 },
  bit: { name: '실밥 조각', size: 0, hp: 0.25, speed: 1.2, count: 0, gold: 0.2 },
  treasure: { name: '도망치는 동전', size: 0, hp: 5, speed: 1.4, count: 0, gold: 15 },
  elite: { name: '큰 먼지', size: 2, hp: 9, speed: 0.8, count: 0, gold: 8 },
  boss: { name: '보스', size: 1, hp: 6, speed: 0.7, count: 0, gold: 40 },
};

export type Trait = 'shield' | 'summon' | 'blink' | 'picky' | 'sleep' | 'twin' | 'harden' | 'shift';
export interface BossDef { name: string; size: Size; traits: Trait[]; desc: string }
export const BOSSES: BossDef[] = [
  { name: '먼지 대장', size: 0, traits: [], desc: '그냥 크고 튼튼하다.' },
  { name: '깡통 기사', size: 2, traits: ['shield'], desc: '12초마다 방어막을 두른다.' },
  { name: '보풀 여왕', size: 1, traits: ['summon'], desc: '8초마다 졸개를 부른다.' },
  { name: '깜빡 전구', size: 0, traits: ['blink'], desc: '6초마다 앞으로 순간이동한다.' },
  { name: '편식쟁이 인형', size: 2, traits: ['picky'], desc: '내 주력 종류의 피해를 절반만 받는다.' },
  { name: '자장가 부엉이', size: 1, traits: ['sleep'], desc: '10초마다 유닛 세 칸을 5초 재운다.' },
  { name: '반쪽 쌍둥이', size: 0, traits: ['twin'], desc: '체력이 절반이 되면 둘로 나뉜다.' },
  { name: '녹슨 금고', size: 2, traits: ['harden'], desc: '체력이 줄수록 단단해진다.' },
  { name: '분실물 더미', size: 1, traits: ['shield', 'summon'], desc: '방어막을 두르고 졸개도 부른다.' },
  { name: '문 닫는 시간', size: 0, traits: ['shift', 'sleep'], desc: '크기가 계속 바뀌고 유닛을 재운다.' },
];

// ---- 구역 ----
export const ZONES: Record<string, { name: string; bad: string; good: string }> = {
  mine: { name: '장난감 광산', bad: '대형 몹이 많이 나온다', good: '골드 수입 +30%' },
  hive: { name: '보풀 벌집', bad: '소형 몹 떼가 자주 나온다', good: '뽑기 값 -2' },
  fog: { name: '안개 진열장', bad: '사거리 -15%', good: '히든 미션 힌트 1개' },
  casino: { name: '뒷방 도박장', bad: '합치기 불가', good: '도전 성공률 +10%p' },
  tower: { name: '저주받은 선반', bad: '라운드마다 큰 먼지 1마리', good: '끝나면 유물을 2번 고른다' },
  store: { name: '고요한 창고', bad: '골드 수입 -20%', good: '몹 수 -20%' },
  ice: { name: '냉동 창고', bad: '내 공격 속도 -12%', good: '몹이 20% 느려진다' },
  mirror: { name: '거울 방', bad: '몹 체력 +15%', good: '끝나면 별조각 4개' },
};

// ---- 유물 (앞 20개는 처음부터, 뒤 10개는 히든 미션을 2개 찾을 때마다 1개씩 열린다) ----
export const RELICS: Record<string, { name: string; desc: string }> = {
  even: { name: '짝수 동전', desc: '짝수 번째 뽑기는 고급 이상, 홀수 번째는 모두 일반' },
  mirror: { name: '깨진 거울', desc: '전설 이상을 뽑으면 25%로 하나 더' },
  loner: { name: '외톨이 왕관', desc: '신화 이상이 딱 1기면 그 유닛 피해 2배' },
  rebel: { name: '일반인의 반란', desc: '일반 유닛 피해 6배, 합치기 불가' },
  note: { name: '실패 수첩', desc: '도전에 실패할 때마다 다음 성공률 +7%p (성공하면 처음으로)' },
  contract: { name: '검은 계약', desc: '바로 유물급 1기, 대신 몹 한도 -15' },
  heat: { name: '과열 대포', desc: '대포 공격 속도 +60%, 10초마다 2초 멈춤' },
  string: { name: '팽팽한 활줄', desc: '활 피해 +45%, 활 사거리 -15%' },
  prism: { name: '프리즘', desc: '마법이 모든 크기에 100% 피해, 마법 공격 속도 -10%' },
  bank: { name: '배부른 저금통', desc: '라운드가 끝나면 가진 골드의 5%를 더 받는다 (최대 40)' },
  spring: { name: '녹슨 태엽', desc: '공격 속도 +30%, 보스 라운드에는 -10%' },
  lens: { name: '돋보기', desc: '사거리 +25%, 공격 속도 -5%' },
  tack: { name: '압정 상자', desc: '몹이 45마리 이상이면 모두 1초마다 체력 1.5%를 잃는다' },
  crowd: { name: '북적이는 가게', desc: '몹이 40마리 이상이면 모든 피해 +50%' },
  clean: { name: '말끔한 바닥', desc: '몹이 10마리 이하면 골드 수입 +50%' },
  dice: { name: '값 매기는 주사위', desc: '뽑기 값이 매번 5~12 사이에서 바뀐다' },
  sale: { name: '폐점 세일', desc: '판매 값 +25%, 뽑기 값 +2' },
  trio: { name: '삼총사 배지', desc: '3기가 겹친 칸 피해 +35%, 1기뿐인 칸 -10%' },
  glass: { name: '무지개 유리', desc: '세 종류의 영웅 이상이 모두 있으면 모든 피해 +35%' },
  mono: { name: '외골수 안경', desc: '강화가 가장 높은 종류 피해 +50%, 나머지 -30%' },
  sand: { name: '큰 모래시계', desc: '보스 제한 시간 +15초, 일반 라운드가 1초 짧아진다' },
  battery: { name: '새 건전지', desc: '기술 대기 시간 -35%, 기본 공격 피해 -8%' },
  glue: { name: '끈끈이', desc: '느리게 하는 효과 1.5배, 몹 이동 속도 기본 +5%' },
  jar: { name: '별사탕 병', desc: '바로 별조각 9개, 골드 수입 -8%' },
  black: { name: '검은 고양이', desc: '전설 이상 확률 1.5배, 보호 횟수 +30' },
  white: { name: '하얀 고양이', desc: '보호 횟수 -20, 전설 이상 확률 -20%' },
  trophy: { name: '사냥 트로피', desc: '보스 피해 +60%, 일반 몹 피해 -10%' },
  scrap: { name: '고철 자루', desc: '이제부터 합칠 때마다 모든 피해 +0.5% (최대 60%)' },
  candle: { name: '마지막 촛불', desc: '몹 한도에 닿으면 한 번만 몹 절반을 없앤다' },
  blade: { name: '유리 칼날', desc: '모두 치명타 +20%, 몹 한도 -10' },
};

// ---- 패시브 ----
export type Branch = 'draw' | 'lead' | 'explore';
export const PASSIVES: Record<Branch, { name: string; steps: string[] }> = {
  draw: { name: '뽑기꾼', steps: ['뽑기 20번마다 1번 무료', '뽑기 14번마다 1번 무료', '뽑기 10번마다 1번 무료', '보호 횟수 -5', '보호 횟수 -5', '보호 횟수 -5', '도전 성공률 +3%p', '도전 성공률 +3%p', '도전 성공률 +3%p', '뽑기 100번마다 유물급 확정'] },
  lead: { name: '지휘관', steps: ['공격 속도 +4%', '공격 속도 +4%', '공격 속도 +4%', '강화 값 -5%', '강화 값 -5%', '강화 값 -5%', '보스 피해 +10%', '보스 피해 +10%', '보스 피해 +10%', '영웅 이상이 모두 한 종류면 피해 +60%'] },
  explore: { name: '탐험가', steps: ['퀘스트 별조각 +1', '퀘스트 별조각 +1', '퀘스트 별조각 +1', '유물 선택지 +1', '유물 다시 뽑기 값 -1', '유물 선택지 +1', '히든 미션 힌트 1개', '히든 미션 힌트 1개', '히든 미션 힌트 1개', '히든 유닛 피해 2배'] },
};

// ---- 퀘스트 (보이는 것) ----
export const QUESTS: Record<string, { tier: 0 | 1 | 2; name: string; goal: number }> = {
  calm: { tier: 0, name: '30초 동안 뽑지 않기', goal: 30 },
  merge: { tier: 0, name: '합치기 6번', goal: 6 },
  up: { tier: 0, name: '강화 3번', goal: 3 },
  trio: { tier: 0, name: '활·대포·마법 영웅 이상 모으기', goal: 3 },
  fast: { tier: 1, name: '보스를 20초 안에 잡기', goal: 1 },
  tide: { tier: 1, name: '몹을 50마리 넘겼다가 10마리 아래로', goal: 1 },
  legend: { tier: 1, name: '전설 이상 1기 얻기', goal: 1 },
  sell: { tier: 1, name: '유닛 15기 팔기', goal: 15 },
  rich: { tier: 1, name: '골드 500 모으기', goal: 500 },
  elite: { tier: 2, name: '큰 먼지 3마리를 불러 잡기', goal: 3 },
  chal: { tier: 2, name: '도전 2번 성공', goal: 2 },
  crowd: { tier: 2, name: '몹 35마리 이상인 채로 30초', goal: 30 },
  tight: { tier: 2, name: '몹 한도 50으로 다음 보스까지', goal: 1 },
};
export const QUEST_TIERS = [{ name: '쉬움', stars: 1, gold: 60 }, { name: '보통', stars: 2, gold: 60 }, { name: '위험', stars: 4, gold: 60 }];

// ---- 히든 미션 ----
export type Reward = { stars: number } | { gold: number } | { grade: number } | { unit: string } | { ticket: 1 };
export const MISSIONS: Record<string, { name: string; hint: string; cond: string; reward: Reward }> = {
  empty: { name: '빈손의 용기', hint: '가게를 열고도 기계에 손대지 않는다면.', cond: '3라운드가 끝날 때까지 한 번도 뽑지 않기', reward: { grade: 3 } },
  seven: { name: '행운의 7', hint: '일흔일곱 번째, 주머니에도 같은 숫자가.', cond: '77번째 뽑기 때 골드 끝자리가 7', reward: { stars: 7 } },
  triplet: { name: '삼형제', hint: '전설은 셋이 모이면 달라진다.', cond: '같은 전설 3기 모으기', reward: { grade: 5 } },
  badday: { name: '지독한 하루', hint: '다섯 번 넘어져도 다시.', cond: '도전 5번 연속 실패', reward: { ticket: 1 } },
  cliff: { name: '벼랑 끝', hint: '한 마리만 더 왔어도 끝이었다.', cond: '몹 한도까지 5마리 이하로 몰렸다가 절반 아래로 줄이기', reward: { stars: 6 } },
  king: { name: '평민의 왕', hint: '귀한 것 없이 깡통 기사를 쓰러뜨려라.', cond: '일반 유닛만으로 20라운드 보스 잡기', reward: { unit: 'king' } },
  rainbow: { name: '무지개', hint: '여섯 가지 색을 한자리에.', cond: '일반부터 유물급까지 동시에 갖기', reward: { unit: 'clown' } },
  bye: { name: '작별', hint: '가장 귀한 것을 놓아줄 수 있는가.', cond: '신화 이상 판매하기', reward: { unit: 'god' } },
  silence: { name: '고요', hint: '반이 지나도록 망치 소리가 들리지 않는다.', cond: '50라운드까지 강화하지 않기', reward: { unit: 'monk' } },
  miser: { name: '구두쇠', hint: '저금통이 천 번 배부르면.', cond: '골드 1000 모으기', reward: { unit: 'piggy' } },
  junk: { name: '고물상', hint: '실패도 열 번이면 부품이 된다.', cond: '한 판에서 도전 10번 실패', reward: { unit: 'robot' } },
  few: { name: '텅 빈 진열장', hint: '진열장이 비어 보일수록 그림자는 짙다.', cond: '30라운드 이후 유닛 6칸 이하로 보스 잡기', reward: { unit: 'shadow' } },
  clock: { name: '정각', hint: '세 번이나 시계보다 빨랐다.', cond: '보스를 12초 안에 3번 잡기', reward: { unit: 'cuckoo' } },
  streak: { name: '한 우물', hint: '같은 것만 일곱 번.', cond: '같은 종류를 7번 연속 뽑기', reward: { stars: 3 } },
  gray: { name: '잿빛 행렬', hint: '열 번 내리 회색.', cond: '일반만 10번 연속 뽑기', reward: { grade: 4 } },
  coin: { name: '동전 추격자', hint: '도망치는 것을 세 번 잡아라.', cond: '도망치는 동전 3마리 잡기', reward: { stars: 4 } },
  balance: { name: '균형', hint: '세 갈래를 똑같이, 열까지.', cond: '세 종류 강화를 모두 10단계 이상 같은 단계로', reward: { gold: 500 } },
  color: { name: '한 가지 마음', hint: '영웅 열이 같은 무기를 든다.', cond: '영웅 이상 10기가 모두 같은 종류', reward: { grade: 4 } },
  jar: { name: '별 항아리', hint: '쓰지 않고 모은 별 열다섯.', cond: '별조각 15개 갖고 있기', reward: { stars: 5 } },
  spotless: { name: '티끌 하나 없이', hint: '열 번 내리 깨끗한 바닥.', cond: '10라운드 연속 몹 0마리로 끝내기', reward: { stars: 4 } },
  zero: { name: '빈 주머니', hint: '마지막 한 닢까지.', cond: '10라운드 이후 골드를 정확히 0으로 만들기', reward: { gold: 100 } },
  corner: { name: '네 모퉁이', hint: '같은 얼굴이 네 구석을 지킨다.', cond: '진열장 네 구석에 같은 종류의 같은 등급 유닛', reward: { stars: 4 } },
  farewell: { name: '큰 정리', hint: '회색 장난감 서른을 떠나보내면.', cond: '일반 유닛 30기 팔기', reward: { stars: 5 } },
  lucky: { name: '운의 끝', hint: '행운에도 꼭대기가 있다.', cond: '행운 8단계', reward: { grade: 5 } },
};
