# 회색 바탕에서 캐릭터만 오려낸다. u2net 이 큰 덩어리를 정하고, 바탕색과의 차이로 머리카락·활시위 같은 가는 부분을 살린다
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
_s = None
def cut(im, hollow=0):  # hollow: 고리처럼 속이 빈 그림. 1 둘레 뿌연 것 지움, 2 비친 바탕까지 뚫음
    global _s
    from rembg import new_session, remove
    _s = _s or new_session("u2net", providers=["CPUExecutionProvider"])
    im = im.convert("RGB"); a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]
    m = np.asarray(remove(im, session=_s, only_mask=True)).astype(np.float32) / 255
    # 바탕: u2net 이 아니라고 한 곳에 2차 곡면을 맞춘다
    y, x = np.mgrid[0:H, 0:W] / max(H, W); X = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    far = (nd.maximum_filter(m, 31) < 0.05); far[int(H * .8):] = False
    if far.sum() < 2000: far = np.zeros_like(far); far[:8] = far[:, :6] = far[:, -6:] = True
    bg = X @ np.linalg.lstsq(X[far], a[far], rcond=None)[0]
    d = a - bg; diff = np.abs(d).max(-1); sat = a.max(-1) - a.min(-1)
    col = np.clip((diff - 10) / 34, 0, 1)
    shadow = (d.max(-1) < 4) & (sat < 22) & (y * max(H, W) > H * .55)   # 바닥 그림자: 어둡고 색이 없다
    col[shadow & (m < .5)] = 0
    rows = np.where((m > .6).any(1))[0]; foot = rows[-1] if len(rows) else H; top = rows[0] if len(rows) else 0
    low = (np.arange(H) > foot - (foot - top) * .17)[:, None]   # 발 둘레는 그림자가 붙기 쉬워 몸 바로 옆만 살린다
    col = np.where(low & (nd.maximum_filter(m, 7) < .5), 0, col)
    near = nd.maximum_filter(m, 25) > .3
    keep = np.maximum(np.where(m > .85, 1, m * np.clip(diff / 14, 0, 1)), col * near)
    lab, n = nd.label(col > .35)  # 몸에 붙어 있는 빛·끈도 살린다
    if n:
        ids = np.unique(lab[(m > .6) & (lab > 0)]); keep = np.maximum(keep, col * np.isin(lab, ids))
    if hollow:
        gray = nd.gaussian_filter(diff, 1) < 22; gray &= sat < 26; lab, n = nd.label(nd.binary_opening(gray, iterations=2))
        big = [i + 1 for i, c in enumerate(nd.sum(lab > 0, lab, range(1, n + 1))) if c > 250]
        if hollow > 1: keep = np.where(nd.binary_dilation(np.isin(lab, big), iterations=2) & (diff < 30) & (sat < 30), 0, keep)
        keep = np.where((d.max(-1) < 6) & (sat < 26) & (m < .8), 0, keep)
        keep = np.where((np.arange(H) > top + (foot - top) * .55)[:, None] & (sat < 34) & (m < .6), 0, keep)  # 무릎 아래에 남는 바닥 얼룩
    al = nd.gaussian_filter(keep, .6)
    al = np.where(keep > .98, 1, al)
    lab, n = nd.label(al > .08)
    if n > 1:
        s = nd.sum(al > .08, lab, range(1, n + 1)); al[np.isin(lab, [i + 1 for i in range(n) if s[i] < 60])] = 0
    # 가장자리에 밴 바탕색을 뺀다
    k = np.clip(al, .15, 1)[..., None]; rgb = np.clip((a - bg * (1 - k)) / k, 0, 255)
    rgb = np.where(al[..., None] > .97, a, rgb)
    return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), "RGBA")
if __name__ == "__main__":
    for f in sys.argv[2:]: cut(Image.open(f)).save(sys.argv[1] + "/" + f.replace("\\", "/").split("/")[-1])
