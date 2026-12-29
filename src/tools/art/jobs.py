# 후보 그림 목록 만들기: python jobs.py base|pose|icon → data/art/jobs_*.json
import json, pathlib, sys
from roster import *
A = pathlib.Path("data/art"); what = sys.argv[1]; J = []
add = lambda out, prompt, seed, w, h, ref=None: J.append(dict(out=str(A / out).replace("\\", "/"), prompt=prompt, seed=seed, w=w, h=h, ref=ref))
if what == "base":
    for k, p in UNITS.items():
        for s in (1, 2, 3): add(f"cand/{k}_{s}.png", f"{p}. {STYLE}", s, 704, 896)
    for k, p in MOBS.items():
        for s in (1, 2, 3): add(f"cand/{k}_{s}.png", f"{p}. {MOB}", s, 640, 640)
    for i, p in enumerate(BOSSES):
        for s in (1, 2, 3): add(f"cand/boss{i}_{s}.png", f"{p}. {MOB}", s, 896, 896)
if what == "icon":
    for k, p in RELICS.items(): add(f"icon/{k}.png", f"{p}. {ICON}", 1, 384, 384)
if what == "pose":  # 고른 그림(picks.json)을 참고로 공격·걷기 모습
    P = json.loads((A / "picks.json").read_text())
    for k in UNITS: add(f"pose/{k}.png", POSE[POSE_KIND.get(k, k[0])], 1, 704, 896, f"data/art/cand/{k}_{P[k]}.png")
    for k in MOBS: add(f"pose/{k}.png", WALKS.get(k, WALK), 1, 640, 640, f"data/art/cand/{k}_{P[k]}.png")
if what == "map":
    for z, (f, r, p) in MAPS.items():
        add(f"map/{z}_floor.png", TEX.format(f), 1, 704, 880); add(f"map/{z}_road.png", TEX.format(r), 2, 704, 880); add(f"map/{z}_prop.png", PROP.format(p), 1, 512, 640)
    for f, p in FX.items():
        for s in (1,): add(f"fx/{f}_{s}.png", p + FXS, s, 512, 512)
    for s in (1, 2): add(f"title/{s}.png", TITLE, s, 832, 1248)
pathlib.Path(f"data/art/jobs_{what}.json").write_text(json.dumps(J, ensure_ascii=False), encoding="utf-8"); print(len(J))
