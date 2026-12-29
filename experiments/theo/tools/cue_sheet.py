#!/usr/bin/env python3
"""Does every sound hit its frame? Three frames round every cue: 0.08 s before it, 0.02 and 0.12 s after it, two cues in a row.

    python3 tools/cue_sheet.py build/<ep>/g0.mp4 --cues build/<ep>/cues_4-5.json --part ghost --out build/<ep>/cue_sheets [--only land,slam] [--skip steps,hum] [--per 18]

The picture is a finished chapter or one range of it (the .json next to it says where it begins); the cues are those the sound was made from.
Look at every sheet: the blow, the landing, the door have to be in the middle frame. A cue written as a number while the picture waits for a
word of the narrator is the usual culprit (chapter IV: the wolf's bite was heard 0.27 s before it was seen).
"""
import io, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw

QUIET = ('voice', 'steps', 'wind', 'night', 'room', 'crowd', 'birds', 'morning', 'hum', 'siren hold', 'growl', 'breath', 'warm')     # beds and steps have no single frame of their own


def main():
    a = sys.argv[1:]; opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    video = Path(a[0]); info = json.loads(Path(opt('--cues')).read_text()); part = opt('--part'); out = Path(opt('--out', video.with_suffix(''))); per = int(opt('--per', 18)); out.mkdir(parents=True, exist_ok=True)
    zero = min(s['t0'] for s in info['shots'] if not part or s.get('part') == part); meta = Path(str(video) + '.json'); meta = json.loads(meta.read_text()) if meta.exists() else {}
    a0 = zero + meta.get('from', 0); length = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(video)], capture_output=True, text=True, check=True).stdout)
    only = [x for x in opt('--only', '').split(',') if x]; skip = [x for x in opt('--skip', '').split(',') if x] + ([] if only else list(QUIET))
    cues = [c for c in info['cues'] if a0 <= c['t'] < a0 + length - 0.13 and not any(x in c['name'] for x in skip) and (not only or any(x in c['name'] for x in only))]

    def frame(t):
        raw = subprocess.run(['nice', '-n', '10', 'ffmpeg', '-v', 'error', '-ss', f'{max(0, t - a0):.3f}', '-i', str(video), '-frames:v', '1', '-vf', 'scale=330:-2', '-f', 'image2pipe', '-c:v', 'mjpeg', '-q:v', '3', '-'], capture_output=True, check=True).stdout
        return Image.open(io.BytesIO(raw))
    for n in range(0, len(cues), per):
        L = cues[n:n + per]; jobs = [(k, j, c['t'] + o) for k, c in enumerate(L) for j, o in enumerate((-0.08, 0.02, 0.12))]
        with ThreadPoolExecutor(3) as ex: pics = list(ex.map(lambda q: frame(q[2]), jobs))
        h = pics[0].size[1]; S = Image.new('RGB', (6 * 334 + 10, (len(L) + 1) // 2 * (h + 18))); D = ImageDraw.Draw(S)
        for (k, j, t), im in zip(jobs, pics):
            x, y = (k % 2) * (3 * 334 + 10) + j * 334, k // 2 * (h + 18); S.paste(im, (x, y + 16)); D.text((x + 4, y + 2), f'{t - zero:.2f}  ' + (f"{L[k]['name']}  [{L[k].get('shot', '')}]" if j == 1 else ''), fill=(255, 230, 80))
        p = out / f'{video.stem}_{n // per}.jpg'; S.save(p, quality=86); print(f'{p}  {len(L)} cues, {L[0]["t"] - zero:.2f} to {L[-1]["t"] - zero:.2f} s of the part')
    if not cues: print('no cues in this range')


if __name__ == '__main__': main()
