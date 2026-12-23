# Cuts the pictures of part=reflect to 400 x 560 and puts them into assets/ (what stands in somebody's eye, see reflect.js).
#   python3 episodes/asleep/make_reflect.py [name ...]        and with "girls": the seven photographs of girls.js (assets/girl_0 ... girl_6)
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../../build/asleep/reflect'); NAMES = ['sleep', 'seven', 'boy', 'lean', 'rib', 'elbow', 'knee', 'fist']; GIRLS = sys.argv[1:] == ['girls']; OUT = 'eye_%s.jpg'
if GIRLS: SRC, NAMES, OUT = os.path.join(HERE, '../../build/asleep/girls'), list('0123456'), 'girl_%s.jpg'
for i, n in enumerate(NAMES):
    if len(sys.argv) > 1 and not GIRLS and n not in sys.argv[1:]: continue
    im = Image.open(os.path.join(SRC, 't%.2f.jpg' % (i + 0.5))).convert('RGB'); w, h = im.size; q = round(h * 400 / 560); x = (w - q) // 2
    im.crop((x, 0, x + q, h)).resize((400, 560), Image.LANCZOS).save(os.path.join(HERE, 'assets', OUT % n), quality=88)
    print(n, im.size)
