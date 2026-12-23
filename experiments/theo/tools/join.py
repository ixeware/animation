#!/usr/bin/env python3
"""A long episode is rendered part by part; this puts the parts together and gives them their sound.

    python3 tools/join.py asleep --src <folder with f_<part>.mp4> [--parts half2,half3] [--crf 20] [--light 25] [--out film.mp4] [--keep <folder>] [--check]

Reads build/<ep>/film.json (the shots of the whole film with their parts), takes f_<part>.mp4 of every part in the order of
the film, lays over them the repaired shots build/<ep>/patches/<part>_<first frame of the patch in its part>.mp4, checks that
every part has as many frames as the film wants, and encodes every part once: H.264 at constant quality, 1920x1080, 30 fps,
bt709 (the renders are bt601, so the colours are converted, not only relabelled). Then the parts are joined without another
encoding and get the sound of build/<ep>/mix.wav, moov atom in front.
--light also makes <out>_light.mp4, 1280x720 at that quality, to look at on a phone.  --parts makes an excerpt with the sound of
that place.  --keep holds the encoded parts there: a part whose render and patches are older than its encoding is not encoded
again, so parts can be encoded while others are still being rendered (--only encodes and does not join).
--check only counts the frames.
A repaired shot:  node render.mjs --ep <ep> --q part=half2 --from 17.36667 --to 18.5 --out patches/half2_521.mp4
(one render at a time in one tree: two of them take each other's part files)
"""
import json, subprocess, sys, tempfile
from pathlib import Path
FPS = 30; HERE = Path(__file__).resolve().parent.parent
TAG = ['-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']


def run(*a): subprocess.run([str(x) for x in a], check=True)


def frames(p):
    q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    return int(q.stdout.strip().split(',')[0])


# stitchable: the headers are the same in every part, so the parts can be joined as they are
def x264(crf, preset, top): return ['-c:v', 'libx264', '-preset', preset, '-crf', crf, '-maxrate', f'{top}k', '-bufsize', f'{top * 2}k', '-profile:v', 'high', '-bf', '2', '-g', 2 * FPS, '-flags', '+cgop', '-x264-params', 'stitchable=1', '-r', FPS, *TAG]


# one part with its repaired shots -> out (and light): everything in one pass, the source is touched once
def encode(src, patches, out, light, crf, lcrf, preset):
    ins = ['-i', src]; g = []; cur = '0:v'
    for i, q in enumerate(patches):
        ins += ['-i', q]; g += [f'[{i + 1}:v]setpts=PTS-STARTPTS+{int(q.stem.split("_")[-1])}/({FPS}*TB)[p{i}]', f'[{cur}][p{i}]overlay=eof_action=pass:repeatlast=0[v{i}]']; cur = f'v{i}'
    g.append(f'[{cur}]colormatrix=bt601:bt709,format=yuv420p' + (',split[a][b];[b]scale=1280:720:flags=lanczos[c]' if light else '[a]'))
    tmp = out.with_suffix('.tmp.mp4'); two = ['-map', '[c]', *x264(lcrf, preset, 9000), light.with_suffix('.tmp.mp4')] if light else []
    run('ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(g), '-map', '[a]', *x264(crf, preset, 24000), tmp, *two); tmp.replace(out)
    if light: light.with_suffix('.tmp.mp4').replace(light)


def main():
    a = sys.argv[1:]; ep = a[0]; B = HERE / 'build' / ep; opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    src = Path(opt('--src', B)); film = json.loads((B / 'film.json').read_text()); lcrf = opt('--light'); P = {}
    for s in film['shots']: q = P.setdefault(s['part'], [s['t0'], s['t1']]); q[1] = max(q[1], s['t1'])
    names = opt('--parts').split(',') if opt('--parts') else list(P); t0, t1 = P[names[0]][0], P[names[-1]][1]; bad = 0; jobs = []
    hold = Path(opt('--keep') or tempfile.mkdtemp(prefix='join_')); hold.mkdir(parents=True, exist_ok=True)
    for p in names:
        f = src / f'f_{p}.mp4'; want = round(P[p][1] * FPS) - round(P[p][0] * FPS)
        if not f.exists(): print(f'{p}: no render'); bad += 1; continue
        n = frames(f); L = [q for q in (B / 'patches').glob(f'{p}_*.mp4') if q.stem.rsplit('_', 1)[0] == p]; L.sort(key=lambda q: int(q.stem.split('_')[-1])); bad += n != want
        print(f'{p}: {n} frames' + ('' if n == want else f', the film wants {want}') + ''.join(f'; repaired {q.stem.split("_")[-1]}+{frames(q)}' for q in L), flush=True); jobs.append((p, f, L, want))
    if bad: sys.exit(f'{bad} part(s) are not ready')
    if '--check' in a: return
    for p, f, L, want in jobs:
        o, l = hold / f'{p}.mp4', hold / f'{p}_light.mp4' if lcrf else None; new = max(q.stat().st_mtime for q in [f, *L])
        if all(q is None or (q.exists() and q.stat().st_mtime > new) for q in (o, l)): continue
        encode(f, L, o, l, opt('--crf', '20'), lcrf, opt('--preset', 'medium')); n = frames(o); print(f'{p}: encoded, {n} frames, {o.stat().st_size / 1e6:.0f} MB', flush=True)
        if n != want: sys.exit(f'{p}: {want} frames wanted')
    if '--only' in a: return
    out = Path(opt('--out', B / 'film.mp4'))
    for tail, to in [('', out)] + ([('_light', out.with_name(out.stem + '_light.mp4'))] if lcrf else []):
        lst = hold / f'list{tail}.txt'; lst.write_text(''.join(f"file '{(hold / (p + tail + '.mp4')).resolve()}'\n" for p in names))
        run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-ss', f'{t0:.5f}', '-t', f'{t1 - t0:.5f}', '-i', B / 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k' if tail else '256k', '-movflags', '+faststart', to)
        print(f'{to}: {frames(to)} frames, {(t1 - t0):.2f} s, {to.stat().st_size / 1e6:.0f} MB', flush=True)


if __name__ == '__main__': main()
