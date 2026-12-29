# 그림 여러 장을 한 장으로 붙여 본다: python sheet.py 출력.jpg 칸너비 줄당수 그림...
import sys
from PIL import Image, ImageDraw
out, w, n, fs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = []
for f in fs:
    i = Image.open(f).convert("RGBA"); i = i.resize((w, i.height * w // i.width)); b = Image.new("RGBA", i.size, (52, 60, 72, 255)); b.alpha_composite(i)
    ImageDraw.Draw(b).text((4, 2), f.replace("\\", "/").split("/")[-1][:-4], fill="red"); ims.append(b.convert("RGB"))
h = max(i.height for i in ims); c = Image.new("RGB", (w * min(n, len(ims)), h * -(-len(ims) // n)))
for k, i in enumerate(ims): c.paste(i, (k % n * w, k // n * h))
c.save(out, quality=88)
