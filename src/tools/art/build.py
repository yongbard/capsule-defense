# 고른 그림을 오려 게임에 넣을 파일로 만든다: python build.py [unit|mob|rest] [id ...] (env triposr)
# 결과 src/public/art/, 자리 정보 src/data/art.json (ax, ay: 발 자리 비율, h: 그림 안에서 몸 높이)
import json, pathlib, sys
import numpy as np
from PIL import Image
from cut import cut
from roster import UNITS, MOBS, BOSSES, RELICS, MAPS, FX
A, O = pathlib.Path("data/art"), pathlib.Path("src/public/art"); what, only = sys.argv[1], sys.argv[2:]
P = json.loads((A / "picks.json").read_text()); FACE = json.loads((A / "face.json").read_text()) if (A / "face.json").exists() else {}
meta = {}; HOLLOW = {'b6': 2, 'm6': 2, 'b7': 1, 'clown': 1, 'piggy': 2, 'shadow': 2}
def save(im, p, q=86): p = O / p; p.parent.mkdir(parents=True, exist_ok=True); im.save(p, quality=q, method=6)
def box(a, t=128): ys, xs = np.where(a > t); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def shift(a, b):
    # b 를 얼마나 옮겨야 a 와 겹치나 (몸이 튀지 않게)
    f = lambda i: np.asarray(i.convert("L").resize((i.width // 4, i.height // 4))).astype(float); x, y = f(a), f(b); x -= x.mean(); y -= y.mean()
    c = np.fft.ifft2(np.fft.fft2(x) * np.conj(np.fft.fft2(y))).real; m = np.full(c.shape, -np.inf); r = 14
    for s1 in (slice(0, r), slice(-r, None)):
        for s2 in (slice(0, r), slice(-r, None)): m[s1, s2] = c[s1, s2]
    dy, dx = np.unravel_index(m.argmax(), c.shape); return (dx - c.shape[1] if dx > c.shape[1] // 2 else dx) * 4, (dy - c.shape[0] if dy > c.shape[0] // 2 else dy) * 4
def lift(f, g):  # 적은 어두운 색이 많아 판 위에서 안 보인다. 어두운 곳을 밝힌다
    a = np.asarray(f).astype(float); a[..., :3] = 255 * (a[..., :3] / 255) ** g; return Image.fromarray(a.astype(np.uint8), "RGBA")
def sprite(k, src, pose, H, out):
    raw = Image.open(src).convert("RGB"); hol = HOLLOW.get(k, 0); im = cut(raw, hol); al = np.asarray(im)[..., 3]; x0, y0, x1, y1 = box(al); h = y1 - y0
    low = al[int(y1 - h * .2):y1] > 128; ax = np.where(low)[1].mean() if low.any() else (x0 + x1) / 2
    frames = [im]
    if pose.exists():
        r2 = Image.open(pose).convert("RGB"); dx, dy = shift(raw, r2); c = Image.new("RGBA", im.size); c.paste(cut(r2, max(1, hol)), (int(dx), int(dy))); frames.append(c)
    bs = [box(np.asarray(f)[..., 3], 20) for f in frames]; X0, Y0, X1, Y1 = min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
    frames = [lift(f, .74 if out == "mob" else .84) for f in frames]
    s = H / h; size = (round((X1 - X0) * s), round((Y1 - Y0) * s))
    for f, n in zip(frames, ("", "_a")): save(f.crop((X0, Y0, X1, Y1)).resize(size, Image.LANCZOS), f"{out}/{k}{n}.webp")
    meta[k] = dict(ax=round((ax - X0) / (X1 - X0), 4), ay=round((y1 - Y0) / (Y1 - Y0), 4), h=H)
    return im, al, (x0, y0, x1, y1), ax
def ground(z):
    # path.ts 의 판(720×890)을 1.5배로. 길은 가장자리 안쪽 90, 가운데가 바닥
    W, H, R = 1080, 1335, (132, 172, 948, 1206); y, x = np.mgrid[0:H, 0:W].astype(float)
    tex = lambda n: np.asarray(Image.open(A / f"map/{z}_{n}.png").convert("RGB").resize((W, H), Image.LANCZOS)).astype(float) / 255
    def inside(l, t, r, b, rad):  # 둥근 네모까지의 거리 (안쪽이 +)
        dx, dy = np.abs(x - (l + r) / 2) - (r - l) / 2 + rad, np.abs(y - (t + b) / 2) - (b - t) / 2 + rad
        return rad - np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) - np.minimum(np.maximum(dx, dy), 0)
    d = inside(*R, 30); out = inside(0, 0, W, H, 40); s = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)[..., None]
    fl, rd = tex("floor"), tex("road"); calm = lambda t, sat, con, mean: np.clip((lambda g: (lambda u: (u - u.mean()) * con + mean)(g + (t - g) * sat))(t.mean(-1, keepdims=True)), .02, 1)
    fl, rd = calm(fl, .5, .62, .23) * (.92, .97, 1.12), calm(rd, .42, .75, .33)  # 캐릭터가 도드라지게 바탕은 색과 대비를 줄인다
    fl = fl * (.72 + .28 * s(d, 0, 90)); rd = rd * (.6 + .4 * s(-d, 8, 40)) * (.35 + .65 * s(out, 0, 60))
    im = rd * s(-d, -1, 1) + fl * s(d, -1, 1); c = s(d + 13, 0, 2) * s(13 - d, 0, 2)  # 경계석: 위는 밝고 아래는 어둡게
    stone = np.clip(rd.mean(-1, keepdims=True) * np.array([1.0, .95, .88]) * 1.35 * (1.15 - .5 * s(d, -13, 13)), 0, 1); im = im * (1 - c) + stone * c
    warm = {"gate": (1, .6, .25), "mine": (1, .6, .3), "hive": (1, .3, .25), "fog": (.4, 1, .5), "casino": (1, .5, .2), "tower": (.7, .4, 1), "store": (.4, .6, 1), "ice": (.4, .75, 1), "mirror": (.6, .9, 1)}[z]
    spots = [(R[0], R[1]), (R[2], R[1]), (R[0], R[3]), (R[2], R[3])]
    for px, py in spots: im += np.exp(-((x - px) ** 2 + (y - py) ** 2) / 2 / 130 ** 2)[..., None] * np.array(warm) * .26
    im = Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).convert("RGBA")
    pr = cut(Image.open(A / f"map/{z}_prop.png")); pr = pr.crop(box(np.asarray(pr)[..., 3], 40)); pr = pr.resize((round(pr.width * 132 / pr.height), 132), Image.LANCZOS)
    for i, (px, py) in enumerate(spots): im.alpha_composite(pr if i % 2 == 0 else pr.transpose(Image.FLIP_LEFT_RIGHT), (int(px - pr.width / 2), int(py - 100)))
    return im.convert("RGB")
if what == "unit":
    for k in only or UNITS:
        im, al, (x0, y0, x1, y1), ax = sprite(k, A / f"cand/{k}_{P[k]}.png", A / f"pose/{k}.png", 330, "unit")
        save(im.crop(box(al, 20)), f"full/{k}.webp", 84)
        h = y1 - y0; mid = al[int(y0 + h * .3):int(y0 + h * .5)] > 128; cx = np.median(np.where(mid)[1])
        win = al[:, int(cx - h * .05):int(cx + h * .05)] > 128; top = np.where(win.mean(1) > .5)[0][0]; w = h * .3
        cx, top, w = FACE.get(k, (cx, top - h * .02, w)); f = Image.new("RGBA", im.size); f.alpha_composite(im)
        save(f.crop((int(cx - w / 2), int(top), int(cx + w / 2), int(top + w))).resize((168, 168), Image.LANCZOS), f"face/{k}.webp")
if what == "mob":
    for k in only or [*MOBS, *(f"boss{i}" for i in range(10))]: sprite(k, A / f"cand/{k}_{P[k]}.png", A / f"pose/{k}.png", 420 if k[:4] == "boss" else 200, "mob")
if what == "rest":
    for k in RELICS: save(Image.open(A / f"icon/{k}.png").convert("RGB").resize((192, 192), Image.LANCZOS), f"relic/{k}.webp", 82)
    for k in MAPS:
        im = ground(k); save(im, f"bg/{k}.webp", 82); save(im.crop((0, 0, 1080, 418)).resize((600, 232), Image.LANCZOS), f"bg/{k}_s.webp", 78)
    for k in FX:
        a = np.asarray(Image.open(A / f"fx/{k}_{P['fx-' + k]}.png").convert("RGB")).astype(float); a = np.clip((a - 14) * 1.06, 0, 255)
        n = a.shape[0]; y, x = np.mgrid[0:n, 0:n] / (n / 2) - 1; a *= np.clip((1 - np.hypot(x, y)) * 5, 0, 1)[..., None]  # 네모 가장자리가 안 보이게
        al = a.max(-1, keepdims=True); save(Image.fromarray(np.dstack([np.clip(a / np.maximum(al, 1) * 255, 0, 255), al]).astype(np.uint8), "RGBA").resize((320, 320), Image.LANCZOS), f"fx/{k}.webp", 84)
    save(Image.open(A / f"title/{P['title']}.png").convert("RGB"), "title.webp", 82)
M = A / "meta"; M.mkdir(exist_ok=True)  # 여러 개를 나눠 돌려도 되게 하나씩 적고 모은다
for k, v in meta.items(): (M / f"{k}.json").write_text(json.dumps(v))
pathlib.Path("src/data/art.json").write_text(json.dumps({f.stem: json.loads(f.read_text()) for f in sorted(M.glob("*.json"))}) + "\n")
print(what, len(meta))
