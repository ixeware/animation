#!/usr/bin/env python3
"""Which rendered blocks are out of date? Compares every frame of the last check with the same frame of its block.

    node render.mjs --ep ep01 --check                       (fresh check frames of the whole film)
    python3 tools/compare_blocks.py ep01                    -> build/ep01/compare/cmp.json, a list of changed frames per block
    python3 tools/compare_blocks.py ep01 --sheet 145_l061_0_0,160_l066_2_1    -> build/ep01/compare/sheet.jpg

Blocks are build/<ep>/blocks/<first frame, 6 digits>.mp4 with their .json (from, to, hash), as render.mjs writes them.
A check frame is a JPEG, a block frame comes out of x264, so the two never match to the pixel: both are shrunk to 480x270
(box filter) and the best of the block's frames k-1, k, k+1 is taken (a seek can land one frame off). The measure is the
largest mean difference over a 32x36 px tile, 0-255. Compression noise stays under 4.5; real changes (a lamp, a moved prop,
a new pose) give 6 and up. Some frames also differ between a block and the check when nothing changed, because their look
depends on the frames rendered before them (eyes, crowds, timers: ep01 had 6-19 on such frames), so look at the pairs
before re-rendering a block. The sheet shows per frame: block | now | the most changed place at full size (block above,
now below).
"""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS, LIMIT = 30, 6.0
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def blocks_of(build):
    out = []
    for p in sorted(glob.glob(os.path.join(build, 'blocks', '[0-9]' * 6 + '.mp4'))):
        j = json.load(open(p + '.json'))
        out.append(dict(path=p, name=os.path.basename(p)[:6], f0=round(j['from'] * FPS), f1=round(j['to'] * FPS), hash=j['hash']))
    return out


def grab(path, k, n=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{max(0.0, (k - 0.3) / FPS):.4f}', '-i', path, '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 1080, 1920, 3)


def small(a):
    return np.asarray(Image.fromarray(a).resize((480, 270), Image.BOX), np.float32)


def compare(build, out):
    rep = json.load(open(os.path.join(build, 'check', 'report.json'))); blocks = blocks_of(build)

    def one(s):
        b = next((b for b in blocks if b['f0'] <= s['f'] < b['f1']), None)
        if b is None: return dict(id=s['id'], shot=s['shot'], t=round(s['t'], 2), f=s['f'], block=None)
        k = s['f'] - b['f0']; k0 = max(0, k - 1); fr = grab(b['path'], k0, 3)
        new = small(np.asarray(Image.open(os.path.join(build, 'check', 'frames', s['id'] + '.jpg')).convert('RGB'))); best = None
        for i in range(fr.shape[0]):
            old = small(fr[i]); d = np.abs(old - new).mean(2); tiles = d.reshape(30, 9, 60, 8).mean((1, 3))
            mse = float(((old - new) ** 2).mean()); c = (float(tiles.max()), k0 + i - k, 99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse), np.unravel_index(tiles.argmax(), tiles.shape))
            if best is None or c[0] < best[0]: best = c
        return dict(id=s['id'], shot=s['shot'], t=round(s['t'], 2), f=s['f'], block=b['name'], same=b['hash'] == rep['hash'], off=best[1],
                    tile=round(best[0], 1), psnr=round(best[2], 1), at=[int(best[3][1] * 32 + 16), int(best[3][0] * 36 + 18)])

    with ThreadPoolExecutor(6) as ex: res = list(ex.map(one, rep['samples']))
    json.dump(res, open(os.path.join(out, 'cmp.json'), 'w'), indent=1)
    same = [r for r in res if r.get('same')]
    if same: print(f"blocks rendered from these sources: largest tile {max(r['tile'] for r in same):.1f} (noise and frames that depend on earlier ones)")
    miss = [r for r in res if not r['block']]
    if miss: print(f"{len(miss)} check frames are in no block: {', '.join(r['id'] for r in miss[:20])}")
    by = {}
    for r in res:
        if r['block'] and r['tile'] > LIMIT: by.setdefault(r['block'], []).append(r)
    print(f"{len(res)} check frames, {sum(len(v) for v in by.values())} changed (tile > {LIMIT})")
    for k in sorted(by): print(f"  block {k}: " + ' '.join(f"{r['id']}@{r['t']:.1f}s({r['tile']:.0f})" for r in sorted(by[k], key=lambda r: -r['tile'])))


def sheet(build, out, ids):
    res = {r['id']: r for r in json.load(open(os.path.join(out, 'cmp.json')))}; blocks = {b['name']: b for b in blocks_of(build)}
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
    except OSError: font = ImageFont.load_default()
    PW, PH, CW, CH = 560, 315, 280, 157; rows = []
    for i in ids:
        r = res[i]; b = blocks[r['block']]
        old = Image.fromarray(grab(b['path'], r['f'] - b['f0'] + r['off'])[0]); new = Image.open(os.path.join(build, 'check', 'frames', i + '.jpg')).convert('RGB')
        x, y = r['at']; cx = min(max(0, x - 280), 1920 - 560); cy = min(max(0, y - 157), 1080 - 315)
        row = Image.new('RGB', (PW * 2 + CW + 12, PH + 30), (17, 17, 17))
        row.paste(old.resize((PW, PH)), (0, 30)); row.paste(new.resize((PW, PH)), (PW + 6, 30))
        row.paste(old.crop((cx, cy, cx + 560, cy + 315)).resize((CW, CH)), (2 * PW + 12, 30)); row.paste(new.crop((cx, cy, cx + 560, cy + 315)).resize((CW, CH)), (2 * PW + 12, 31 + CH))
        ImageDraw.Draw(row).text((6, 3), f"{i}  {r['t']:.2f}s  block {r['block']}  tile {r['tile']}   (left: block, right: now)", fill=(255, 210, 60), font=font); rows.append(row)
    s = Image.new('RGB', (rows[0].width, sum(r.height + 6 for r in rows)), (17, 17, 17)); y = 0
    for r in rows: s.paste(r, (0, y)); y += r.height + 6
    p = os.path.join(out, 'sheet.jpg'); s.save(p, quality=90); print(p)


if __name__ == '__main__':
    a = sys.argv[1:]; build = os.path.join(HERE, 'build', a[0]); out = os.path.join(build, 'compare'); os.makedirs(out, exist_ok=True)
    if '--sheet' in a: sheet(build, out, a[a.index('--sheet') + 1].split(','))
    else: compare(build, out)
