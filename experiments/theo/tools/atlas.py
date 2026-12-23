#!/usr/bin/env python3
"""Cuts the sheets of tools/atlas.mjs (build/crowdatlas) into single pictures and packs them tightly:
assets/mk/crowd_c.webp (colours), crowd_n.webp (normal x, y, light from above), crowd.json: { w, h, rec: [person][row][view] = [x, y, w, h, ax, ay] }.
ax, ay: where the feet are in the picture (pixels from its left and lower edge).

    node tools/atlas.mjs 3 && python3 -I tools/atlas.py
"""
import json, os
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = os.path.join(D, 'build/crowdatlas'); A = os.path.join(D, 'assets/mk'); M = json.load(open(os.path.join(B, 'meta.json'))); WIDE, PAD = 8192, 6
cells = []
for i in range(M['people']):
    for s, (el, *L) in enumerate(M['sheets']):
        c, n = (np.asarray(Image.open(os.path.join(B, f'{i}_{s}_{k}.png')).convert(m)) for k, m in (('c', 'RGBA'), ('n', 'RGB'))); (w, h, foot), (a, b), px = M['cell'][str(el)], M['grid'][str(el)], M['px'][str(el)]; H, W = c.shape[:2]
        for k, (row, v) in enumerate(L):
            cx, cy = W / 2 + (k % a - (a - 1) / 2) * w * px, H / 2 - ((b - 1) / 2 - k // a) * h * px; x0, x1, y0, y1 = (int(round(q)) for q in (cx - w * px / 2, cx + w * px / 2, cy - h * px / 2, cy + h * px / 2)); x0, y0 = max(0, x0), max(0, y0)
            al = c[y0:y1, x0:x1, 3] > 6; ys, xs = np.where(al.any(1))[0], np.where(al.any(0))[0]; X0, X1, Y0, Y1 = x0 + xs[0] - 1, x0 + xs[-1] + 2, y0 + ys[0] - 1, y0 + ys[-1] + 2; X0, Y0, X1, Y1 = max(X0, x0), max(Y0, y0), min(X1, x1), min(Y1, y1)
            if xs[0] <= 1 or xs[-1] >= x1 - x0 - 2 or ys[0] <= 1: print('touches the edge of its cell:', i, row, v)
            cells.append((i, row, v, c[Y0:Y1, X0:X1], n[Y0:Y1, X0:X1], cx - X0, Y1 - (cy + h * px / 2 - foot * px)))
cells.sort(key=lambda q: (-q[3].shape[0], -q[3].shape[1])); x = y = PAD; hi = 0; at = []
for q in cells:
    h, w = q[3].shape[:2]
    if x + w + PAD > WIDE: x, y, hi = PAD, y + hi + PAD * 2, 0
    at.append((x, y)); hi = max(hi, h); x += w + PAD * 2
T = (y + hi + PAD + 63) // 64 * 64; C = np.zeros((T, WIDE, 4), np.uint8); N = np.empty((T, WIDE, 3), np.uint8); N[:] = (128, 128, 255); rec = [[[None] * len(M['views']) for _ in range(8)] for _ in range(M['people'])]
for (i, row, v, c, n, ax, ay), (x, y) in zip(cells, at):
    h, w = c.shape[:2]; C[y:y + h, x:x + w] = c; N[y:y + h, x:x + w] = n; rec[i][row][v] = [x, y, w, h, round(float(ax), 2), round(float(ay), 2)]
Image.fromarray(C, 'RGBA').save(os.path.join(A, 'crowd_c.webp'), quality=94, alpha_quality=100, method=3); Image.fromarray(N, 'RGB').save(os.path.join(A, 'crowd_n.webp'), quality=88, method=3)
json.dump({'w': WIDE, 'h': T, 'rec': rec}, open(os.path.join(A, 'crowd.json'), 'w'), separators=(',', ':'))
print(len(cells), 'pictures', WIDE, 'x', T, *(f"{k} {os.path.getsize(os.path.join(A, k)) / 1048576:.1f} MB" for k in ('crowd_c.webp', 'crowd_n.webp', 'crowd.json')))
