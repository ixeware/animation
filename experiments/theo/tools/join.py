#!/usr/bin/env python3
"""A long episode is rendered part by part; this puts the parts together and gives them their sound.

    python3 tools/join.py asleep --src <folder with f_<part>.mp4> [--parts half2,half3] [--kbps 9000] [--out film.mp4] [--check]

Reads build/<ep>/film.json (the shots of the whole film with their parts), takes f_<part>.mp4 of every part in the order of
the film, lays over them the repaired shots build/<ep>/patches/<part>_<first frame of the patch in its part>.mp4, checks that
every part has as many frames as the film wants, and encodes H.264 in two passes with the sound of build/<ep>/mix.wav:
1920x1080, 30 fps, bt709 (the renders are bt601, so the colours are converted, not only relabelled), moov atom in front.
--parts makes an excerpt with the sound of that place.  --check only counts the frames.
A repaired shot:  node render.mjs --ep <ep> --q part=half2 --from 17.36667 --to 18.5 --out patches/half2_521.mp4
"""
import json, subprocess, sys, tempfile
from pathlib import Path
FPS = 30; HERE = Path(__file__).resolve().parent.parent
def run(*a): subprocess.run([str(x) for x in a], check=True)
def frames(p): return int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True).stdout.strip().split(',')[0])
def main():
    a = sys.argv[1:]; ep = a[0]; B = HERE / 'build' / ep; opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d; src = Path(opt('--src', B)); kbps = int(opt('--kbps', 9000)); film = json.loads((B / 'film.json').read_text()); P = {}
    for s in film['shots']: q = P.setdefault(s['part'], [s['t0'], s['t1']]); q[1] = max(q[1], s['t1'])
    names = opt('--parts').split(',') if opt('--parts') else list(P); t0, t1 = P[names[0]][0], P[names[-1]][1]; bad = 0; tmp = Path(tempfile.mkdtemp(prefix='join_')); lst = []
    for p in names:
        f = src / f'f_{p}.mp4'; want = round(P[p][1] * FPS) - round(P[p][0] * FPS)
        if not f.exists(): print(f'{p}: no render'); bad += 1; continue
        n = frames(f); L = sorted((B / 'patches').glob(f'{p}_*.mp4'), key=lambda q: int(q.stem.split('_')[-1])); L = [q for q in L if q.stem.rsplit('_', 1)[0] == p]; print(f'{p}: {n} frames' + ('' if n == want else f', the film wants {want}') + ''.join(f'; repaired {q.stem.split("_")[-1]}+{frames(q)}' for q in L)); bad += n != want
        if '--check' in a: continue
        if L:                                                                  # the repaired shots are laid over the part first
            g = []; cur = '0:v'; ins = ['-i', f]
            for i, q in enumerate(L): ins += ['-i', q]; g += [f'[{i + 1}:v]setpts=PTS-STARTPTS+{int(q.stem.split("_")[-1])}/({FPS}*TB)[p{i}]', f'[{cur}][p{i}]overlay=eof_action=pass:repeatlast=0[v{i}]']; cur = f'v{i}'
            f = tmp / f'{p}.mp4'; run('ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(g), '-map', f'[{cur}]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '9', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt470bg', '-r', FPS, f)
        lst.append(f)
    if bad: sys.exit(f'{bad} part(s) are not ready')
    if '--check' in a: return
    (tmp / 'list.txt').write_text(''.join(f"file '{f.resolve()}'\n" for f in lst)); out = Path(opt('--out', B / 'film.mp4'))
    vid = ['-f', 'concat', '-safe', '0', '-i', tmp / 'list.txt']; enc = ['-vf', 'colormatrix=bt601:bt709,format=yuv420p', '-c:v', 'libx264', '-preset', opt('--preset', 'slow'), '-b:v', f'{kbps}k', '-maxrate', f'{kbps * 2}k', '-bufsize', f'{kbps * 3}k', '-profile:v', 'high', '-bf', '2', '-g', FPS, '-r', FPS, '-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-passlogfile', tmp / 'p']
    run('ffmpeg', '-v', 'error', '-y', *vid, *enc, '-pass', '1', '-an', '-f', 'mp4', '/dev/null'); run('ffmpeg', '-v', 'error', '-y', *vid, '-ss', f'{t0:.5f}', '-t', f'{t1 - t0:.5f}', '-i', B / 'mix.wav', '-map', '0:v', '-map', '1:a', *enc, '-pass', '2', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out)
    for q in tmp.iterdir(): q.unlink()
    tmp.rmdir(); print(f'{out}: {frames(out)} frames, {(t1 - t0):.2f} s, {out.stat().st_size / 1e6:.0f} MB')
if __name__ == '__main__': main()
