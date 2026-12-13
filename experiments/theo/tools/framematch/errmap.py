# Where a render differs most from the reference: blurred Lab difference as a heat map over the reference (python3 errmap.py ours.jpg out.jpg)
import sys
import numpy as np
from PIL import Image, ImageFilter
def lab(im):
    a = np.asarray(im).astype(float) / 255.0
    a = np.where(a > 0.04045, ((a + 0.055) / 1.055) ** 2.4, a / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = a @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
W, H = 480, 270
ref = Image.open(__import__('os').environ.get('MIKO_REF', '/mnt/project-files/demo/miko_frame_match/miko_ref_045s.png')).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2))
our = Image.open(sys.argv[1]).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2))
d = np.sqrt(((lab(ref) - lab(our)) ** 2).sum(-1))
print('mean dE', round(d.mean(), 2))
# worst cells on a 12x8 grid
gy, gx = 8, 12
cells = [(d[j * H // gy:(j + 1) * H // gy, i * W // gx:(i + 1) * W // gx].mean(), i, j) for j in range(gy) for i in range(gx)]
cells.sort(reverse=True)
print('worst cells (x0,y0 in 1920x1080, dE):', [(i * 160, j * 135, round(v, 1)) for v, i, j in cells[:10]])
hm = np.clip(d / 30.0, 0, 1)
heat = np.stack([hm, 0.2 * hm, 1 - hm], -1) * 255
base = np.asarray(ref.convert('L').convert('RGB')).astype(float)
out = (0.45 * base + 0.55 * heat).astype(np.uint8)
Image.fromarray(out).resize((960, 540)).save(sys.argv[2], quality=88)
