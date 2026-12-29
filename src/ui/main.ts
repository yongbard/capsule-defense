import { bossOf, buyHint, buyLegend, buyLock, buyLuck, canHint, canMerge, challenge, chalChance, chalCost, CHALS, choose, hasRoom, HINT_COST, hitDamage, isBoss, learn, LEGEND_COST, LOCK_COST, LOCK_N, LUCK_MAX, luckCost, merge, mergeBlocked, mods, newGame, nextIsFree, odds, pull, pullPrice, questProgress, readySkills, rerollCost, rerollRelic, ROUNDS, sell, sellPrice, setAuto, upCost, upgrade, useSkill, type Chal } from '../core/game';
import { clearSave, loadGame, loadMeta, record, relicPool, saveGame, saveMeta } from '../core/save';
import { MISSIONS, MOBS, PASSIVES, QUESTS, QUEST_TIERS, RELICS, ZONES, type Branch } from '../data/content';
import { ALL_UNITS, GRADES, KIND_NAME, KINDS, LEGEND, MYTH, PRIMAL, SIZE_NAME, UNITS, type Kind } from '../data/units';
import { short, startField, type Host } from './field';
import { sfx, sound } from './sfx';

/** 몸 전체 그림. face 는 얼굴 둘레만 */
const full = (id: string) => `art/full/${id}.webp`, face = (id: string) => `art/face/${id}.webp`, relicImg = (id: string) => `art/relic/${id}.webp`;
const $ = (id: string) => document.getElementById(id)!;
const kv = localStorage;
const meta = loadMeta(kv);
sound.mute = meta.mute;

type Sheet = 'star' | 'passive' | 'relic' | 'mission' | 'chal' | null;
let viewing = '';
let sheet: Sheet = null, page: 'title' | 'game' | 'end' | 'pause' | 'dex' | 'how' | 'view' = 'title', back: 'title' | 'pause' = 'title', diff = meta.maxDiff;
let ready = false;
const host: Host = {
  st: null, speed: 1, paused: true, selected: null, slowmo: 0,
  select(i) { host.selected = i; }, frame() { frame(); }, ready() { ready = true; for (const d of ALL_UNITS) new Image().src = face(d.id); },
};

// ---- 그리기 도우미: 내용이 바뀐 때만 고치고, 누르고 있는 동안에는 고치지 않는다 (누르던 단추가 사라지지 않게) ----
const shown = new WeakMap<Element, string>();
let held = false;
addEventListener('pointerdown', () => { held = true; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { held = false; }), true);
function set(el: Element, html: string) {
  if (held || shown.get(el) === html) return;
  const focus = el.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.a : undefined;
  shown.set(el, html); el.innerHTML = html;
  if (focus) el.querySelector<HTMLElement>(`[data-a="${focus}"]`)?.focus(); // 다시 그려도 키보드 위치를 잃지 않게
}
const btn = (act: string, label: string, on = true, cls = 'btn') => `<button class="${cls}" data-a="${act}" ${on ? '' : 'disabled'}>${label}</button>`;

function toast(text: string, cls = '') {
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.textContent = text;
  const box = $('toasts'); box.append(el); while (box.children.length > 3) box.firstChild!.remove();
  setTimeout(() => el.remove(), cls ? 4500 : 2800);
}

// ---- 판 시작·끝 ----
function start(st: ReturnType<typeof newGame>) {
  host.st = st; host.selected = null; host.slowmo = 0; sheet = null; page = 'game'; host.paused = false;
}
function save() { if (host.st?.phase === 'play' && page !== 'title') saveGame(host.st, kv); record2(); }
function record2() { if (host.st) { record(meta, host.st); saveMeta(meta, kv); } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return;
  save();
  if (page === 'game') { page = 'pause'; host.paused = true; }
});

// ---- 전설 이상이 나왔을 때 ----
const reveals: string[] = []; let revealing = false;
function reveal() {
  const name = reveals.shift(); if (!name) return;
  revealing = true;
  const d = ALL_UNITS.find(u => u.name === name)!, g = GRADES[d.g], el = $('reveal');
  if (d.g >= LEGEND) navigator.vibrate?.(d.g === LEGEND ? 30 : [40, 40, 90]);
  el.className = 'on' + (d.g === PRIMAL ? ' dark' : ''); el.style.setProperty('--c', g.color);
  el.innerHTML = `<i class="rays"></i><img src="${full(d.id)}" alt=""><div class="nm"><small>${g.name} · ${KIND_NAME[d.kind]}</small><b>${d.name}</b></div>`;
  sfx(d.g === LEGEND ? 'legend' : d.g === MYTH || d.g === PRIMAL ? 'myth' : 'relic');
  if (d.g === MYTH || d.g === PRIMAL) host.slowmo = 1.6;
  setTimeout(() => { el.className = ''; revealing = false; reveal(); }, d.g === LEGEND ? 1500 : 2400);
}

function events() {
  const st = host.st!;
  for (const e of st.ev.splice(0)) {
    if (e.t === 'unit') { if (reveals.length < 3) reveals.push(e.text); if (!revealing) reveal(); }
    else if (e.t === 'boss') { toast(`보스: ${e.text}`); sfx('boss'); }
    else if (e.t === 'bossDead') { toast(`${e.text} 처치! 별조각 3`); sfx('win'); }
    else if (e.t === 'mission') { const [n, r] = e.text.split('|'); toast(`히든 미션 「${n}」 — ${r}`, 'mission'); sfx('mission'); }
    else if (e.t === 'quest') { toast(e.text); sfx('mission'); }
    else if (e.t === 'round') save();
    else if (e.t === 'won' || e.t === 'lost') {
      if (e.t === 'won') { meta.wins++; if (st.diff === meta.maxDiff && meta.maxDiff < 10) meta.maxDiff++; }
      sfx(e.t === 'won' ? 'win' : 'lose'); record2(); clearSave(kv); diff = meta.maxDiff; page = 'end'; sheet = null;
    } else toast(e.text);
  }
}

// ---- 매 프레임 ----
let n = 0;
function frame() {
  if (host.st) events();
  if (n++ % 6 && !dirty) return;
  dirty = false;
  host.paused = page !== 'game' || !ready;
  if (host.st) drawGame();
  drawModal();
}
let dirty = true;

const TIPS: [number, string][] = [
  [1, '금빛 단추로 뽑으세요. 같은 영웅 셋은 저절로 윗등급이 됩니다.'], [2, '유닛을 끌어 옮길 수 있어요. 눌러 보면 사거리가 보입니다.'],
  [4, '활은 맨몸, 대포는 철갑에 강합니다. 마법은 고르게 80%.'], [5, '강화는 종류마다 따로. 많이 가진 종류부터 올리세요.'],
  [6, '별조각으로 행운을 올리면 전설 이상이 더 잘 나옵니다.'], [7, '길 위의 적이 한도까지 쌓이면 집니다.'], [8, '10라운드는 보스. 45초 안에 잡아야 합니다.'], [13, '영웅 3기가 모이면 도전으로 전설을 노려 보세요.'],
];

function drawGame() {
  const st = host.st!, m = mods(st), boss = isBoss(st.round), left = Math.max(0, (boss ? m.bossSec : m.roundSec) - st.t);
  set($('hud'), `<div class="round j">${st.round}<small>/${ROUNDS}</small></div>
    <div class="cell j ${st.mobs.length >= m.cap * 0.75 ? 'bad' : ''}"><small>적</small>${st.mobs.length}/${m.cap}</div>
    <div class="cell j gold"><small>골드</small>${st.gold}</div><div class="cell j star"><small>별조각</small>${st.stars}</div>`);
  set($('ctl'), `<button class="sq" data-a="speed" aria-label="빠르기 ${host.speed}배">×${host.speed}</button><button class="sq" data-a="pause" aria-label="멈춤">II</button>`);
  const bar = $('bar'); bar.className = boss ? 'boss' : ''; (bar.firstElementChild as HTMLElement).style.width = `${(left / (boss ? m.bossSec : m.roundSec)) * 100}%`;
  // 퀘스트 줄
  const q = st.quest, pr = questProgress(st), tip = meta.wins || st.diff > 1 ? null : TIPS.findLast(([r]) => r <= st.round && r >= st.round - 1);
  $('quest').className = q?.done ? 'done' : '';
  set($('quest'), q ? `<span>퀘스트 <b>${QUESTS[q.id].name}</b></span><b>${q.done ? '완료' : q.id === 'tide' || q.id === 'tight' ? '진행 중' : pr!.join(' / ')}</b>` : `<span>${tip ? tip[1] : st.zone ? ZONES[st.zone].name : '곧 첫 퀘스트가 열립니다'}</span>`);
  // 고른 유닛, 아니면 다음 라운드
  if (host.selected !== null && !st.field[host.selected]) host.selected = null;
  const i = host.selected;
  if (i !== null) {
    const s = st.field[i]!, d = UNITS[s.def], g = GRADES[d.g];
    const acts = [d.active ? btn('skill', s.skill > 0 ? `${Math.ceil(s.skill)}초` : '기술', s.skill <= 0, 'btn go') : '', d.g < 3 ? btn('merge', '합치기', canMerge(st, i)) : '', btn('sell', `판매<small>+${sellPrice(st, s.def)}</small>`, true, 'btn dark')].join('');
    set($('info'), `<img src="${face(d.id)}" style="border-color:${g.color}" alt=""><div class="tx"><b style="color:${g.color}">${d.name}${s.n > 1 ? ` ×${s.n}` : ''}</b> ${g.name} ${KIND_NAME[d.kind]} · 피해 ${short(hitDamage(st, i, m))}<span>${d.desc}</span></div>${acts}`);
  }
  const info = $('info'); info.hidden = i === null; info.className = i !== null && i >= 12 ? 'up' : '';
  $('next').hidden = i !== null && i >= 12;
  set($('next'), st.plan.slice(st.round, st.round + 3).map((t, k) => { const b = t === 'boss' ? bossOf(st.round + 1 + k) : null; return `<span class="${b ? 'boss' : ''}">${k ? '' : '다음 '}${(b ?? MOBS[t]).name}<small>${SIZE_NAME[(b ?? MOBS[t]).size]}</small></span>`; }).join(''));
  // 강화
  set($('ups'), KINDS.map(k => { const c = upCost(st, k); return btn('up:' + k, `<span>${KIND_NAME[k]} <small>${st.up[k]}단계</small></span><span class="c">${c}</span>`, st.gold >= c, ''); }).join(''));
  // 뽑기
  const price = pullPrice(st), free = nextIsFree(st), room = hasRoom(st), can = room && (free || st.gold >= price), skills = readySkills(st).length, chal = (Object.keys(CHALS) as Chal[]).filter(c => c !== 'swap' && chalCost(st, c)).length;
  set($('main'), btn('ten', `10번<small>연속 뽑기</small>`, can, '') +
    btn('pull', room ? `뽑기 ${free ? '무료' : price}<small>${st.lock ? `${KIND_NAME[st.lock.kind]} 고정 ${st.lock.left}번` : `전설 이상 확정까지 ${Math.max(1, m.pity - st.pity)}번`}</small>` : '자리 없음<small>합치거나 팔아 주세요</small>', can, 'pull') +
    (skills ? btn('skills', `기술 쓰기<small>${skills}개 준비됨</small>`, true, 'hot') : btn('sheet:chal', `도전<small>${chal ? '재료 있음' : '유닛을 걸고'}</small>`, true, chal ? 'hot' : '')));
  const tab = (id: Sheet, name: string, n = 0) => `<button data-a="sheet:${id}" class="${sheet === id ? 'on' : ''}">${name}${n ? `<i>${n}</i>` : ''}</button>`;
  set($('nav'), tab('chal', '도전') + tab('star', '별조각') + tab('passive', '패시브', st.points) + tab('relic', '유물') + tab('mission', '미션'));
  const sh = $('sheet'), html = sheet ? drawSheet(sheet) : '';
  if (sh.hidden !== !sheet) sh.hidden = !sheet;
  const y = sh.scrollTop; set(sh, html); sh.scrollTop = y;
}

const head = (t: string) => `<div class="hd"><h2>${t}</h2><button class="x" data-a="close" aria-label="닫기">✕</button></div>`;
function drawSheet(s: NonNullable<Sheet>): string {
  const st = host.st!;
  if (s === 'chal') return head('도전') + '<div>유닛을 걸고 윗등급을 노립니다. 강화가 낮은 종류부터 씁니다.</div>' + (Object.keys(CHALS) as Chal[]).map(c => {
    const q = CHALS[c], cost = chalCost(st, c), names = cost?.map(id => UNITS[id].name).join(', ');
    return `<div class="row"><div class="tx"><b>${q.name} ${Math.round(chalChance(st, c) * 100)}%</b>${c === 'myth' && st.ticket ? '도전권 사용' : `${GRADES[q.from].name} ${q.need}기${q.gold ? `, 골드 ${q.gold}` : ''}`}${q.back ? ` · 실패하면 ${q.back}기 돌려받음` : ''}${names ? `<br>쓸 유닛: ${names}` : ''}</div>${btn('chal:' + c, '도전', !!cost)}</div>`;
  }).join('');
  if (s === 'star') {
    const p = odds(st), kinds = (a: string, cost: number) => `<div class="three">${KINDS.map(k => btn(`${a}:${k}`, KIND_NAME[k], st.stars >= cost)).join('')}</div>`;
    return head(`별조각 ${st.stars}`) +
      `<div class="row"><div class="tx"><b>행운 ${st.luck} / ${LUCK_MAX}</b>전설 이상 확률이 단계마다 원래 값의 +15%</div>${btn('luck', st.luck >= LUCK_MAX ? '끝' : `${luckCost(st)}개`, st.luck < LUCK_MAX && st.stars >= luckCost(st))}</div>
      <div class="row"><div class="tx"><b>종류 고정 · ${LOCK_COST}개</b>다음 뽑기 ${LOCK_N}번은 한 종류만</div>${kinds('lock', LOCK_COST)}</div>
      <div class="row"><div class="tx"><b>전설 고르기 · ${LEGEND_COST}개</b>원하는 종류의 전설 1기</div>${kinds('leg', LEGEND_COST)}</div>
      <div class="row"><div class="tx"><b>미션 힌트</b>히든 미션 하나의 실마리</div>${btn('hint', `${HINT_COST}개`, canHint(st) && st.stars >= HINT_COST)}</div>
      <h3>지금 뽑기 확률</h3><div class="odds">${p.map((x, g) => `<span><i style="background:${GRADES[g].color}"></i>${GRADES[g].name}<br>${x.toFixed(x < 1 ? 3 : 1)}%</span>`).join('')}</div>`;
  }
  if (s === 'passive') return head(`패시브 · 남은 점수 ${st.points}`) + `<div class="steps">${(Object.keys(PASSIVES) as Branch[]).map(b => { const p = PASSIVES[b], v = st.pass[b]; return `<div>${btn('learn:' + b, `${p.name} ${v}`, st.points > 0 && v < 10)}<ol>${p.steps.map((t, i) => `<li class="${i < v ? 'on' : i === v ? 'next' : ''}">${t}</li>`).join('')}</ol></div>`; }).join('')}</div>`;
  if (s === 'relic') return head(`유물 ${st.relics.length}`) + (st.zone ? `<div class="row"><div class="tx"><b>지금 구역: ${ZONES[st.zone].name}</b>${ZONES[st.zone].bad} / ${ZONES[st.zone].good}</div></div>` : '') +
    (st.relics.map(r => `<div class="row"><img src="${relicImg(r)}" alt=""><div class="tx"><b>${RELICS[r].name}</b>${RELICS[r].desc}</div></div>`).join('') || '<p>10라운드마다 보스를 잡으면 하나씩 고릅니다.</p>');
  return head(`히든 미션 ${st.found.length} / ${st.missions.length}`) + '<div>판마다 24개 중 12개가 숨어 있습니다. 찾으면 도감에 남습니다.</div>' + st.missions.map(id => {
    const q = MISSIONS[id], got = st.found.includes(id), known = got || meta.missions.includes(id);
    return `<div class="row ${got ? 'got' : ''}"><div class="tx"><b>${known ? q.name : '???'}${got ? ' · 달성' : ''}</b>${known ? q.cond : st.hints.includes(id) ? `“${q.hint}”` : '아직 아무도 모른다'}</div></div>`;
  }).join('');
}

// ---- 큰 창 ----
function drawModal() {
  const el = $('modal'), st = host.st, c = page === 'game' ? st?.queue[0] : null;
  let h = '';
  if (page === 'title') {
    const saved = loadGame(kv);
    h = `<div class="card title"><h1>백 번째 밤</h1><p>영웅을 뽑아 백 번의 밤을 버티세요</p><div class="menu">${saved ? btn('resume', `이어 하기 · ${saved.round}라운드`, true, 'btn go') : ''}
      ${btn('new', '새 판', true, 'btn red')}<div class="diff">${btn('diff:-1', '◀', diff > 1, 'sq')}난이도 ${diff}${btn('diff:1', '▶', diff < meta.maxDiff, 'sq')}</div>${btn('dex', '도감')}${btn('how', '하는 법')}</div>
      ${meta.played ? `<p style="margin-top:12px">최고 ${meta.best}라운드 · ${meta.wins}번 지켜 냄</p>` : ''}</div>`;
  } else if (page === 'dex') {
    h = `<div class="full"><div class="hd"><h2>도감</h2><button class="x" data-a="back" aria-label="닫기">✕</button></div>
      <h3>영웅 ${meta.units.length} / ${ALL_UNITS.length}</h3><div class="dex">${ALL_UNITS.map(d => { const ok = meta.units.includes(d.id); return `<div class="${ok ? '' : 'no'}" ${ok ? `role="button" tabindex="0" data-a="view:${d.id}"` : ''}><img src="${face(d.id)}" style="border-color:${GRADES[d.g].color}" alt="" loading="lazy">${ok ? d.name : '???'}<br>${GRADES[d.g].name}</div>`; }).join('')}</div>
      <h3>히든 미션 ${meta.missions.length} / ${Object.keys(MISSIONS).length}</h3>${Object.entries(MISSIONS).map(([id, q]) => `<div class="row"><div class="tx">${meta.missions.includes(id) ? `<b>${q.name}</b>${q.cond}` : '<b>???</b>'}</div></div>`).join('')}
      <h3>유물 ${meta.relics.length} / ${Object.keys(RELICS).length}</h3><div>히든 미션을 2개 찾을 때마다 새 유물이 하나 열립니다. 지금 ${relicPool(meta).length}개가 나옵니다.</div>${Object.entries(RELICS).map(([id, r]) => `<div class="row"><div class="tx">${meta.relics.includes(id) ? `<b>${r.name}</b>${r.desc}` : `<b>${relicPool(meta).includes(id) ? '아직 안 가져 봄' : '잠김'}</b>`}</div></div>`).join('')}</div>`;
  } else if (page === 'view') {
    const d = UNITS[viewing], g = GRADES[d.g];
    h = `<div class="view" style="--c:${g.color}" data-a="unview" role="button" tabindex="0" aria-label="도감으로"><img src="${full(d.id)}" alt=""><div><small>${g.name} · ${KIND_NAME[d.kind]}</small><b>${d.name}</b><p>${d.desc}</p></div></div>`;
  } else if (page === 'how') {
    h = `<div class="full"><div class="hd"><h2>하는 법</h2><button class="x" data-a="back" aria-label="닫기">✕</button></div>
      <h3>지는 조건</h3>길 위의 적이 80마리가 되거나, 10라운드마다 나오는 보스를 45초 안에 못 잡으면 집니다.
      <h3>유닛</h3>같은 유닛 3기는 윗등급 하나로 합쳐집니다. 영웅까지만 합쳐지고, 전설부터는 뽑기·도전·미션으로 얻습니다.
      <h3>갑옷 상성</h3>활은 맨몸 100 · 가죽 75 · 철갑 50%, 대포는 그 반대, 마법은 모두 80%.
      <h3>골드와 별조각</h3>골드는 뽑기와 강화에, 별조각은 행운·종류 고정·전설 고르기·힌트에 씁니다. 별조각은 보스, 퀘스트, 히든 미션에서 나옵니다.
      <h3>보스 뒤</h3>유물, 다음 구역, 퀘스트를 고릅니다. 5라운드마다 패시브 1점을 얻습니다.</div>`;
  } else if (page === 'pause') {
    h = `<div class="card"><h1>잠시 멈춤</h1><p>${st!.round}라운드</p><div class="menu">${btn('play', '계속하기', true, 'btn go')}${btn('auto', `자동 합치기 ${st!.auto ? '켜짐' : '꺼짐'}`)}${btn('mute', `소리 ${sound.mute ? '꺼짐' : '켜짐'}`)}${btn('dex', '도감')}${btn('how', '하는 법')}${btn('quit', '저장하고 나가기', true, 'btn dark')}</div></div>`;
  } else if (page === 'end') {
    const s = st!, won = s.phase === 'won';
    h = `<div class="card"><h1>${won ? '백 번째 밤이 지나갔다' : '성문이 무너졌다'}</h1><p>${won ? `난이도 ${s.diff}, 100라운드를 버텨 냈다` : s.lostBy}</p>
      <div class="stat"><div><b>${s.round}</b>라운드</div><div><b>${s.pulls}</b>뽑기</div><div><b>${s.found.length}</b>히든 미션</div><div><b>${s.c.chalOk ?? 0}/${(s.c.chalOk ?? 0) + (s.c.chalFail ?? 0)}</b>도전 성공</div><div><b>${s.c.kill ?? 0}</b>처치</div><div><b>${Math.floor(s.time / 60)}분</b>버틴 시간</div></div>
      <div class="menu">${btn('new', '다시 하기', true, 'btn red')}${btn('title', '처음으로')}</div></div>`;
  } else if (c && st) {
    if (c.type === 'relic') h = `<div class="card"><h1>유물 하나를 고르세요</h1><p>판이 끝날 때까지 남습니다</p><div class="pick">${c.opts.map(o => btn('pick:' + o, `<img src="${relicImg(o)}" alt=""><span><b>${RELICS[o].name}</b>${RELICS[o].desc}</span>`, true, 'rel')).join('')}</div><div class="menu">${btn('reroll', `다시 뽑기 · 별조각 ${rerollCost(st)} (${st.stars}개 있음)`, st.stars >= rerollCost(st), 'btn dark')}</div></div>`;
    else if (c.type === 'zone') h = `<div class="card"><h1>다음은 어디로?</h1><div class="foe"><img src="art/mob/boss${st.round / 10}.webp" alt=""><p>${st.round + 1}~${st.round + 10}라운드<br><b>${bossOf(st.round + 10).name}</b><br>${bossOf(st.round + 10).desc}</p></div><div class="pick">${c.opts.map(o => btn('pick:' + o, `<img src="art/bg/${o}_s.webp" alt=""><span><b>${ZONES[o].name}</b><span class="bad">${ZONES[o].bad}</span><br><span class="good">${ZONES[o].good}</span></span>`, true, 'zone')).join('')}</div></div>`;
    else h = `<div class="card"><h1>퀘스트를 고르세요</h1><p>다음 보스 뒤까지, 실패해도 벌은 없습니다</p><div class="pick">${c.opts.map(o => { const t = QUEST_TIERS[QUESTS[o].tier]; return btn('pick:' + o, `<b>${QUESTS[o].name}</b>${t.name} · 별조각 ${t.stars + Math.min(3, st.pass.explore)}, 골드 ${t.gold}`, true, ''); }).join('')}</div></div>`;
  }
  if (el.hidden !== !h) el.hidden = !h;
  el.className = page === 'title' || page === 'end' ? 'art' : '';
  set(el, h);
}

// ---- 누르기 ----
const did = (ok: unknown, s: Parameters<typeof sfx>[0]) => sfx(ok ? s : 'no');
document.addEventListener('click', e => {
  const t = (e.target as Element).closest<HTMLElement>('[data-a]');
  if (!t) return;
  const [a, x] = t.dataset.a!.split(':'), st = host.st, i = host.selected;
  held = false; dirty = true;
  switch (a) {
    case 'new': clearSave(kv); start(newGame(Math.floor(Math.random() * 2 ** 32), diff, relicPool(meta))); return;
    case 'resume': { const g = loadGame(kv); if (g) start(g); return; }
    case 'diff': diff = Math.max(1, Math.min(meta.maxDiff, diff + Number(x))); return;
    case 'dex': case 'how': back = page === 'pause' ? 'pause' : 'title'; page = a; return;
    case 'back': page = back; return;
    case 'view': viewing = x; page = 'view'; return;
    case 'unview': page = 'dex'; return;
    case 'title': page = 'title'; host.st = null; return;
    case 'mute': sound.mute = meta.mute = !sound.mute; saveMeta(meta, kv); return;
  }
  if (!st) return;
  switch (a) {
    case 'play': page = 'game'; break;
    case 'pause': page = 'pause'; break;
    case 'quit': save(); page = 'title'; host.st = null; sheet = null; break;
    case 'speed': host.speed = host.speed === 1 ? 2 : host.speed === 2 ? 3 : 1; break;
    case 'auto': setAuto(st, !st.auto); break;
    case 'sheet': sheet = sheet === x ? null : (x as Sheet); break;
    case 'close': sheet = null; break;
    case 'pull': did(pull(st), 'pull'); break;
    case 'ten': { let k = 0; while (k < 10 && pull(st)) k++; did(k, 'pull'); break; }
    case 'up': did(upgrade(st, x as Kind), 'up'); break;
    case 'merge': if (i !== null) did(merge(st, i), 'merge'); if (mergeBlocked(st)) toast('지금은 합칠 수 없다'); break;
    case 'sell': if (i !== null) did(sell(st, i), 'sell'); break;
    case 'skill': if (i !== null) useSkill(st, i); break;
    case 'skills': readySkills(st).forEach(k => useSkill(st, k)); break;
    case 'chal': { const r = challenge(st, x as Chal); if (r === false) { toast('도전 실패…'); sfx('no'); } break; }
    case 'luck': did(buyLuck(st), 'up'); break;
    case 'lock': did(buyLock(st, x as Kind), 'up'); break;
    case 'leg': buyLegend(st, x as Kind); break;
    case 'hint': did(buyHint(st), 'up'); if (st.hints.length) toast(`힌트: ${MISSIONS[st.hints.at(-1)!].hint}`, 'mission'); break;
    case 'learn': did(learn(st, x as Branch), 'up'); break;
    case 'pick': choose(st, x); sfx('merge'); break;
    case 'reroll': did(rerollRelic(st), 'pull'); break;
  }
});
addEventListener('keydown', e => {
  if (e.repeat || page !== 'game') { if (e.key === 'Escape' && (page === 'pause' || page === 'dex' || page === 'how')) { page = page === 'pause' ? 'game' : back; dirty = true; } return; }
  if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
  const act = ({ ' ': 'pull', t: 'ten', 1: 'up:bow', 2: 'up:cannon', 3: 'up:magic', q: 'skills', Escape: sheet ? 'close' : 'pause' } as Record<string, string>)[e.key];
  if (act && !host.st?.queue.length) document.querySelector<HTMLButtonElement>(`#app [data-a="${act}"], #sheet [data-a="${act}"]`)?.click();
});

startField('field', host);
// 그림을 받는 동안에도 첫 화면은 바로 보인다
(function early() { if (!ready) { frame(); requestAnimationFrame(early); } })();
if (import.meta.env.DEV) (window as unknown as { host: Host }).host = host;
