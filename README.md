# capsule_defense_261229 — 한밤의 뽑기 가게

- JIRA 주소: 없음 (취미)
- 목적: 스타크래프트 유즈맵 메운디 방식의 뽑기 디펜스에 로그라이크, 패시브, 히든 미션을 더한 폰 웹 게임. 목표 100라운드.
- 현재 상태: 2026-12-29 첫 판 배포 https://yongbard.github.io/capsule-defense/ (공개 레포 yongbard/capsule-defense, main push 시 Actions 가 시험·빌드·배포). 해 본 느낌과 실제 폰 확인 대기.

## 데이터

없음 (유닛·유물·미션은 src/data 의 코드)

## 모델(출처)

없음. 그림은 코드로 그리고(src/ui/art.ts) 소리도 코드로 낸다. 글꼴은 Google Fonts 의 Jua, Gowun Dodum.

## 폴더 구조

```
capsule_defense_261229/
├── README.md, HISTORY.md
├── package.json, tsconfig.json, vite.config.ts   Phaser 4 + Vite + vitest
├── .github/workflows/pages.yml   main push → 시험·빌드 → GitHub Pages
├── docs/2026-12-29-design.md     설계
├── results/2026-12-29-balance.md 봇 밸런스 표
├── src/
│   ├── index.html, style.css
│   ├── data/units.ts     등급·확률·유닛 32
│   ├── data/content.ts   몹·보스·구역·유물·패시브·퀘스트·히든 미션
│   ├── core/game.ts      판 계산 (화면을 모름)
│   ├── core/path.ts, rng.ts, save.ts   길과 칸, 시드 난수, 저장·도감
│   ├── core/game.test.ts 시험
│   ├── ui/main.ts        단추·창·입력
│   ├── ui/field.ts       Phaser 로 그리는 판
│   ├── ui/art.ts, sfx.ts 그림, 소리
│   └── tools/            bot.ts, sim.ts, sim.mjs, par.sh 밸런스용 봇
└── conversations/        대화 기록 (git 에 넣지 않음)
```

## 실행

```
npm install
npm run dev                    개발 서버 (http://localhost:5173, 폰은 같은 와이파이에서 http://{PC IP}:5173)
npm test                       시험
npm run typecheck
bash src/tools/par.sh 40 1     봇 밸런스 (방법마다 40판, 난이도 1)
npm run build                  dist/ 에 배포 파일
```

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\capsule_defense_261229
- 서버: 없음
- 배포: https://yongbard.github.io/capsule-defense/
