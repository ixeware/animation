# Cuts the pictures of part=reflect to 400 x 560 and puts them into assets/ (what stands in somebody's eye, see reflect.js).
#   python3 episodes/asleep/make_reflect.py [name ...]        and with "girls": the seven photographs of girls.js (assets/girl_0 ... girl_6)
#   python3 episodes/asleep/make_reflect.py hands             the hands with a phone (stills 8.5 and 9.5): where the black and the white screen differ, the picture is a window (assets/hands.png)
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../../build/asleep/reflect'); NAMES = ['sleep', 'seven', 'boy', 'lean', 'rib', 'elbow', 'knee', 'fist']; GIRLS = sys.argv[1:] == ['girls']; OUT = 'eye_%s.jpg'
if GIRLS: SRC, NAMES, OUT = os.path.join(HERE, '../../build/asleep/girls'), list('0123456'), 'girl_%s.jpg'
if sys.argv[1:] == ['hands']:
    b, w = (np.asarray(Image.open(os.path.join(SRC, 't%.2f.jpg' % t)).convert('RGB'), 'f4') for t in (8.5, 9.5)); a = np.clip(1.02 - (w - b).mean(2) / 255 * 1.04, 0, 1); a[a < 0.02] = 0; a[a > 0.97] = 1
    rgb = np.clip(b / np.maximum(a, 0.2)[..., None], 0, 255); Image.fromarray(np.dstack([rgb, a * 255]).round().astype('u1'), 'RGBA').save(os.path.join(HERE, 'assets/hands.png')); print('hands', a.mean()); sys.exit()
for i, n in enumerate(NAMES):
    if len(sys.argv) > 1 and not GIRLS and n not in sys.argv[1:]: continue
    im = Image.open(os.path.join(SRC, 't%.2f.jpg' % (i + 0.5))).convert('RGB'); w, h = im.size; q = round(h * 400 / 560); x = (w - q) // 2
    im.crop((x, 0, x + q, h)).resize((400, 560), Image.LANCZOS).save(os.path.join(HERE, 'assets', OUT % n), quality=88)
    print(n, im.size)
