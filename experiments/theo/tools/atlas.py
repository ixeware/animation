#!/usr/bin/env python3
"""The sheets of episodes/crowdatlas (white and black ground) -> assets/mk/crowd_atlas.png with a clean edge.

    node render.mjs --ep crowdatlas --stills $(seq -s, 0 31) && python3 -I tools/atlas.py
"""
import glob, os
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CW, CH, PX, K = 128, 176, 74, 2.4
S = {round(float(os.path.basename(f).split('_')[-1].rsplit('.', 1)[0].lstrip('t').rstrip('s'))): f for f in glob.glob(os.path.join(D, 'build/crowdatlas/stills/*.jpg')) if 'sheet' not in f}
A = np.zeros((8 * CH, 20 * CW, 4), np.uint8); cw, ch = CW * K, CH * K
for page in range(16):
    w, b = (np.asarray(Image.open(S[p]).convert('RGB')).astype(np.int16) for p in (page, page + 16)); al = 255 - np.clip((w - b).mean(2), 0, 255); al = np.clip((al - 16) * 255 / 224, 0, 255)
    rgba = np.dstack([np.clip(b, 0, 255), al]).astype(np.uint8)      # over black the colour is already multiplied by its share
    im = Image.fromarray(rgba, 'RGBA')
    for q in range(10):
        x0 = 960 + (q % 5 - 2.5) * cw; y0 = 540 + (q // 5 - 1) * ch; c = im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch)))
        c = Image.merge('RGBA', [Image.fromarray(np.asarray(c)[:, :, i]).resize((CW, CH), Image.LANCZOS) for i in range(4)]); a = np.asarray(c).copy(); a[a[:, :, 3] < 10] = 0
        # back to plain colour for the PNG
        f = a[:, :, 3:4].astype(np.float32) / 255; a[:, :, :3] = np.clip(np.where(f > 0, a[:, :, :3] / np.maximum(f, 1e-3), 0), 0, 255); col = (page % 2) * 10 + q; A[(page // 2) * CH:(page // 2 + 1) * CH, col * CW:(col + 1) * CW] = a
Image.fromarray(A, 'RGBA').save(os.path.join(D, 'assets/mk/crowd_atlas.png'), optimize=False); print('atlas', A.shape, os.path.getsize(os.path.join(D, 'assets/mk/crowd_atlas.png')) // 1024, 'KB')
