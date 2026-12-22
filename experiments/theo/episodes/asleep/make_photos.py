"""The challengers' photographs for the newspapers: stills of --q part=faces -> assets/photos.jpg, 6 x 4 cells of 360 x 450, grey, some with a black eye.
python3 -I episodes/asleep/make_photos.py <folder with t0.50.jpg ...> <log with "man i Lx Ly Rx Ry">"""
import re, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, log = sys.argv[1], open(sys.argv[2], encoding='utf-8', errors='ignore').read()
eyes = {int(m[0]): [int(x) for x in m[1:]] for m in re.findall(r'man (\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+)', log)}
CW, CH = 360, 450; out = Image.new('L', (CW * 6, CH * 4), 200)
BLACK = {0: 'L', 2: 'R', 5: 'R', 7: 'L', 10: 'R', 11: 'L', 14: 'L', 15: 'R', 17: 'L', 20: 'R', 21: 'L', 23: 'R', 3: 'R', 18: 'L'}
for i in range(24):
    im = Image.open(f'{src}/t{i}.50.jpg').convert('L'); e = eyes[i]; cx, cy = (e[0] + e[2]) / 2, (e[1] + e[3]) / 2
    if i in BLACK:
        x, y = (e[0], e[1]) if BLACK[i] == 'L' else (e[2], e[3]); lay = Image.new('L', im.size, 0); d = ImageDraw.Draw(lay); d.ellipse([x - 40, y - 26, x + 40, y + 42], fill=205); d.ellipse([x - 28, y - 10, x + 30, y + 50], fill=225); lay = lay.filter(ImageFilter.GaussianBlur(9)); im = Image.composite(Image.blend(im, Image.new('L', im.size, 22), 0.62), im, lay)
    w, h = 700, 875; x0, y0 = int(cx - w / 2 + 20), int(cy - 300); im = im.crop((x0, y0, x0 + w, y0 + h)).resize((CW, CH), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255; yy, xx = np.mgrid[0:CH, 0:CW]; bg = 0.80 - 0.16 * (yy / CH) - 0.10 * np.hypot(xx / CW - 0.5, yy / CH - 0.4); m = np.abs(a - a[4, 4]) < 0.02; a = np.where(m, bg, np.clip((a - 0.08) * 1.12, 0, 1)); out.paste(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), ((i % 6) * CW, (i // 6) * CH))
out.save('episodes/asleep/assets/photos.jpg', quality=86); print(out.size)
