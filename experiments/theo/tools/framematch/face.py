# Dark features inside the head (eyes, brows, mouth) and the head silhouette: centroids, sizes, ref vs ours (python3 face.py ours.jpg)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
def feats(path):
    im = np.asarray(Image.open(path).convert('L').resize((1920, 1080))).astype(float)
    x0, y0, x1, y1 = 820, 300, 1140, 560
    sub = im[y0:y1, x0:x1] < 70
    lab, n = ndimage.label(sub)
    out = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if len(xs) < 60 or len(xs) > 20000: continue
        out.append((int(xs.mean() + x0), int(ys.mean() + y0), int(xs.max() - xs.min()), int(ys.max() - ys.min()), len(xs)))
    out.sort()
    # head silhouette along the row and the column through the centre: first/last bright run
    row = im[428, 700:1300] > 110; col = im[150:700, 978] > 110
    xs = np.nonzero(row)[0]; ys = np.nonzero(col)[0]
    return out, (int(xs.min() + 700), int(xs.max() + 700)), (int(ys.min() + 150), int(ys.max() + 150))
for name, p in (('ref', __import__('os').environ.get('MIKO_REF', '/mnt/project-files/demo/miko_frame_match/miko_ref_045s.png')), ('ours', sys.argv[1])):
    f, hx, hy = feats(p)
    print(name, 'head x', hx, 'y', hy, 'features (cx, cy, w, h, px):', f)
