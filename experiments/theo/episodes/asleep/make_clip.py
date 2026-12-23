# The film of the fight as it runs on every phone of chapter X: twelve frames of the shot film10 without the phone round it -> assets/clip.jpg, 4 x 3 squares of 480 px.
#   node render.mjs --ep asleep --q "part=siege&clean=1" --stills 5.42,5.62,5.82,6.02,6.22,6.42,6.62,6.82,7.02,7.22,7.42,7.62 --dir clip      then  python3 episodes/asleep/make_clip.py
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../../build/asleep/clip'); S = 480; A = Image.new('RGB', (4 * S, 3 * S))
for i in range(12):
    im = Image.open(os.path.join(SRC, 't%.2f.jpg' % (5.42 + 0.2 * i))).convert('RGB'); k = im.size[1] / 1080
    A.paste(im.crop((round(210 * k), 0, round(1290 * k), round(1080 * k))).resize((S, S), Image.LANCZOS), (i % 4 * S, i // 4 * S))
A.save(os.path.join(HERE, 'assets/clip.jpg'), quality=86); print(A.size)
