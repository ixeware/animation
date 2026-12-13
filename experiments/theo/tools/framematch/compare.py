# Side by side (reference | ours) and a similarity score.
#   python3 compare.py ours.jpg out_prefix [label]
# Writes <prefix>_sbs.jpg (1920x540: Miko left, ours right) and prints: SSIM of luminance at 480x270, colour error (mean
# Delta-E-ish in Lab at 240x135 after blur), and per-region colour errors (head, torso, pole, background).
import sys, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
REF = __import__('os').environ.get('MIKO_REF', '/mnt/project-files/demo/miko_frame_match/miko_ref_045s.png')
def lab(a):
    a = a / 255.0; a = np.where(a > 0.04045, ((a + 0.055) / 1.055) ** 2.4, a / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); xyz = a @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def ssim(x, y):
    k = np.exp(-0.5 * (np.arange(-5, 6) / 1.5) ** 2); k /= k.sum()
    def blur(a):
        a = np.apply_along_axis(lambda m: np.convolve(np.pad(m, 5, mode='edge'), k, 'valid'), 1, a)
        return np.apply_along_axis(lambda m: np.convolve(np.pad(m, 5, mode='edge'), k, 'valid'), 0, a)
    C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    mx, my = blur(x), blur(y); sxx = blur(x * x) - mx * mx; syy = blur(y * y) - my * my; sxy = blur(x * y) - mx * my
    return float((((2 * mx * my + C1) * (2 * sxy + C2)) / ((mx * mx + my * my + C1) * (sxx + syy + C2))).mean())
REGIONS = {'head': (800, 250, 1160, 610), 'torso': (820, 640, 1100, 960), 'pole': (480, 0, 740, 1080), 'bg_right': (1180, 0, 1920, 820), 'bg_left': (0, 0, 470, 1080)}
def main(ours, prefix, label=''):
    r = Image.open(REF).convert('RGB'); o = Image.open(ours).convert('RGB').resize(r.size)
    ra, oa = np.asarray(r).astype(float), np.asarray(o).astype(float)
    lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])
    rs = np.asarray(r.resize((480, 270), Image.LANCZOS)).astype(float); os_ = np.asarray(o.resize((480, 270), Image.LANCZOS)).astype(float)
    s = ssim(lum(rs), lum(os_))
    rb = np.asarray(r.filter(ImageFilter.GaussianBlur(6)).resize((240, 135))).astype(float); ob = np.asarray(o.filter(ImageFilter.GaussianBlur(6)).resize((240, 135))).astype(float)
    de = float(np.linalg.norm(lab(rb) - lab(ob), axis=-1).mean())
    reg = {}
    for k, (x0, y0, x1, y1) in REGIONS.items():
        a, b = ra[y0:y1, x0:x1], oa[y0:y1, x0:x1]
        reg[k] = round(float(np.linalg.norm(lab(a.reshape(-1, 3).mean(0)[None]) - lab(b.reshape(-1, 3).mean(0)[None]))), 1)
    sbs = Image.new('RGB', (1920, 560), '#111'); sbs.paste(r.resize((960, 540), Image.LANCZOS), (0, 20)); sbs.paste(o.resize((960, 540), Image.LANCZOS), (960, 20))
    d = ImageDraw.Draw(sbs)
    try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
    except Exception: f = None
    d.text((8, 2), 'Miko (100x Gravity, 0:45)', fill='#FFE94A', font=f); d.text((968, 2), f'наш движок {label}   SSIM {s:.3f}  ΔE {de:.1f}', fill='#FFE94A', font=f)
    sbs.save(prefix + '_sbs.jpg', quality=90)
    print(json.dumps({'ssim': round(s, 4), 'dE': round(de, 2), 'region_dE_mean_colour': reg}))
if __name__ == '__main__': main(*sys.argv[1:])
