# capsule_defense_261229 — 백 번째 밤

- JIRA 주소: 없음 (취미)
- 목적: 스타크래프트 유즈맵 메운디 방식의 뽑기 디펜스에 로그라이크, 패시브, 히든 미션을 더한 폰 웹 게임. 목표 100라운드.
- 현재 상태: 2026-12-29 그림을 모두 새로 만든 둘째 판 배포 (첫 판 이름은 한밤의 뽑기 가게) https://yongbard.github.io/capsule-defense/ (공개 레포 yongbard/capsule-defense, main push 시 Actions 가 시험·빌드·배포). 해 본 느낌과 실제 폰 확인 대기.

## 데이터

유닛·유물·미션은 src/data 의 코드. 그림 후보와 고른 번호(picks.json)는 data/art/ (git 에 넣지 않음).

## 모델(출처)

- 그림: FLUX.2-klein-4B (Black Forest Labs, Apache 2.0) 로 이 PC 에서 생성. 가중치는 ../gene_league_261216/models/hf 의 것을 쓴다.
- 배경 지우기: rembg 의 u2net (Apache 2.0)
- 소리는 코드로 낸다. 글꼴은 Google Fonts 의 Noto Serif KR, Noto Sans KR.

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
│   ├── ui/sfx.ts         소리
│   ├── data/art.json     그림마다 발 자리와 몸 높이 (build.py 가 만듦)
│   ├── public/art/       게임에 들어가는 그림 (unit 판, full 전신, face 얼굴, mob, relic, bg, fx)
│   ├── tools/            bot.ts, sim.ts, sim.mjs, par.sh 밸런스용 봇
│   └── tools/art/        그림 만들기: roster.py 설명글, jobs.py 목록, flux.py 생성, cut.py 오리기, build.py 게임용 파일, sheet.py 모아 보기
├── data/art/             그림 후보와 고른 번호 (git 에 넣지 않음)
├── archive/art-toys.ts   첫 판의 코드 그림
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

그림 다시 만들기 (Git Bash, conda env pixelgen 과 triposr)

```
export HF_HOME=$(cygpath -m ../gene_league_261216/models/hf) HF_HUB_OFFLINE=1 PYTHONUTF8=1 PYTHONPATH=src/tools/art
python src/tools/art/jobs.py base              목록 만들기 (base, icon, pose, map)
{pixelgen}/python.exe src/tools/art/flux.py data/art/jobs_base.json
data/art/picks.json 에 고른 번호를 적는다
{triposr}/python.exe src/tools/art/build.py unit   (unit, mob, rest)
```

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\capsule_defense_261229
- 서버: 없음
- 배포: https://yongbard.github.io/capsule-defense/
