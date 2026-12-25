#!/usr/bin/env python3
"""A long episode is rendered part by part; this puts the parts together and gives them their sound.

    python3 tools/join.py asleep --src <folder with f_<part>.mp4> [--parts half2,half3] [--crf 20] [--light 25] [--out film.mp4] [--keep <folder>] [--fit 505] [--check] [--compare film.mp4]

Reads build/<ep>/film.json (the shots of the whole film with their parts), takes f_<part>.mp4 of every part in the order of
the film, lays over them the repaired shots build/<ep>/patches/<part>_<first frame of the patch in its part>.mp4, checks that
every part has as many frames as the film wants, and encodes every part once: H.264 at constant quality, 1920x1080, at the rate
of the renders (30, or 60 after render.mjs --fps 60),
bt709 (the renders are bt601, so the colours are converted, not only relabelled). Then the parts are joined without another
encoding and get the sound of build/<ep>/mix.wav, moov atom in front.
--light also makes <out>_light.mp4, 1280x720 at that quality, to look at on a phone.  --parts makes an excerpt with the sound of
that place.  --keep holds the encoded parts there: a part whose render and patches are older than its encoding is not encoded
again, so parts can be encoded while others are still being rendered (--only encodes and does not join).
If only patches are newer than the encoding, just the groups of pictures under them are encoded again and spliced in, the rest is
copied bit by bit: a dozen repaired shots cost a minute, not the whole part.
--fit 505 also makes <out>_1080p.mp4, the whole film in two passes and at most so many megabytes: the project's folder takes
no file above 500 MiB.  --check only counts the frames.
--compare <the whole film> looks at every frame of the finished file beside its render with the repaired shots over it: a frame
that is stale, shifted or lost is reported with its place.  About 6 minutes for 20 minutes of film, --parts takes only some.
A change after delivery: --src may also be the folder of the encoded parts (<part>.mp4, delivered as master/). A part without
patches goes into the film as it is, a part with patches is encoded anew; what is bt709 already is not converted twice.
Repaired shots:  node render.mjs --ep <ep> --q part=half2 --unchecked --patch 521-555,983-1057   (frames of the part)
(one render at a time in one tree: two of them take each other's part files)
"""
import json, os, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
FPS = 30; HERE = Path(__file__).resolve().parent.parent; NOW = time.time()
SMALL = 'scale=1280:720:flags=lanczos'
TAG = ['-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']


def run(*a): subprocess.run([str(x) for x in a], check=True)


def frames(p):
    q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    return int(q.stdout.strip().split(',')[0])


def rate(p):
    q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    a, b = q.stdout.strip().split(',')[0].split('/'); return round(int(a) / int(b))


def right(p):                                                                  # encoded here before: its colours are bt709 already
    return subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_space', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True).stdout.strip(' ,\n') == 'bt709'


# stitchable: the headers are the same in every part, so the parts can be joined as they are
def x264(crf, preset, top): return ['-c:v', 'libx264', '-preset', preset, '-crf', crf, '-maxrate', f'{top}k', '-bufsize', f'{top * 2}k', '-profile:v', 'high', '-bf', '2', '-g', 2 * FPS, '-flags', '+cgop', '-x264-params', 'stitchable=1', '-r', FPS, *TAG]


# the picture of one part (or of its frames a-b) with the repaired shots laid over it: inputs and filters, the last one is called [in…]
def picture(src, patches, span=None):
    to = 'colormatrix=bt601:bt709,'; a, b = span or (0, 1 << 30); start = lambda q: int(q.stem.split('_')[-1]); at = lambda f: ['-ss', f'{(f - 0.5) / FPS:.6f}'] if f > 0 else []
    L = [q for q in patches if start(q) < b and start(q) + frames(q) > a]; own = [right(q) for q in [src, *L]]; mixed = any(own); c = lambda i: to if mixed and not own[i] else ''
    ins = [*at(a), '-i', src]; g = [f'[0:v]{c(0)}setpts=PTS-STARTPTS[in]']; cur = 'in'
    for i, q in enumerate(L):
        ins += [*at(a - start(q)), '-i', q]; g += [f'[{i + 1}:v]{c(i + 1)}setpts=PTS-STARTPTS+{max(0, start(q) - a)}/({FPS}*TB)[p{i}]', f'[{cur}][p{i}]overlay=eof_action=pass:repeatlast=0[v{i}]']; cur = f'v{i}'
    return ins, g, f'[{cur}]{"" if mixed else to}format=yuv420p'


# one part with its repaired shots -> out (and light): everything in one pass, the source is touched once
def encode(src, patches, out, light, crf, lcrf, preset):
    ins, g, last = picture(src, patches); g.append(last + (f',split[a][b];[b]{SMALL}[c]' if light else '[a]'))
    tmp = out.with_suffix('.tmp.mp4'); two = ['-map', '[c]', *x264(lcrf, preset, 9000), light.with_suffix('.tmp.mp4')] if light else []
    run('ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(g), '-map', '[a]', *x264(crf, preset, 24000), tmp, *two)
    for q in [out] + ([light] if light else []): q.with_suffix('.tmp.mp4').replace(q); os.utime(q, (NOW, NOW))    # as old as the list of patches: one made meanwhile is newer


# frames where a closed group of pictures starts: an encoded part can be cut there without another encoding
def keys(p):
    q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time,flags', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True).stdout.split()
    return sorted(round(float(l.split(',')[0]) * FPS) for l in q if 'K' in l.split(',')[1])


# an encoded part got new patches: only the groups of pictures under them are encoded again, the rest is copied
def splice(src, patches, out, small, args, want):
    K = [*keys(out), want]; R = []
    for a, n in sorted((int(q.stem.split('_')[-1]), frames(q)) for q in patches if q.stat().st_mtime > out.stat().st_mtime):
        a, b = max(k for k in K if k <= a), min(k for k in K if k >= min(a + n, want))
        if R and a <= R[-1][1]: R[-1][1] = max(b, R[-1][1])
        else: R.append([a, b])
    cuts = sorted({x for r in R for x in r} - {0, want}); edges = [0, *cuts, want]
    with tempfile.TemporaryDirectory(prefix='splice_', dir=out.parent) as d:
        L = [Path(d) / f'k{i:03d}.mp4' for i in range(len(edges) - 1)]
        if cuts: run('ffmpeg', '-v', 'error', '-y', '-i', out, '-an', '-c', 'copy', '-f', 'segment', '-segment_frames', ','.join(map(str, cuts)), '-reset_timestamps', '1', f'{d}/k%03d.mp4')
        for f, a, b in zip(L, edges, edges[1:]):
            if [a, b] in R: ins, g, last = picture(src, patches, (a, b)); run('ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join([*g, last + (f',{SMALL}' if small else '') + '[a]']), '-map', '[a]', *args, '-frames:v', b - a, f)
            if frames(f) != b - a: sys.exit(f'{out.name}: {frames(f)} frames instead of {a}-{b}')
        (Path(d) / 'list.txt').write_text(''.join(f"file '{f}'\n" for f in L)); tmp = out.with_suffix('.tmp.mp4')
        run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', Path(d) / 'list.txt', '-c', 'copy', tmp)
        if frames(tmp) != want: sys.exit(f'{out.name}: {frames(tmp)} frames, {want} wanted')
        tmp.replace(out); os.utime(out, (NOW, NOW))
    print(f'{out.name}: encoded again {", ".join(f"{a}-{b}" for a, b in R)}', flush=True)


# the whole film as one file of at most so many megabytes (sound at 256k: below that AAC overshoots full scale)
def squeeze(film, mix, t0, dur, mb, out):
    kb = int(mb * 8000 / dur) - 264; log = Path(tempfile.mkdtemp(prefix='join_')) / 'two'
    v = ['-map', '0:v', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-profile:v', 'high', '-b:v', f'{kb}k', '-maxrate', '12000k', '-bufsize', '24000k', '-g', 5 * FPS, '-x264-params', 'aq-mode=3:aq-strength=0.8', '-pix_fmt', 'yuv420p', *TAG, '-passlogfile', log]
    run('ffmpeg', '-v', 'error', '-y', '-i', film, *v, '-pass', '1', '-f', 'mp4', '/dev/null')
    run('ffmpeg', '-v', 'error', '-y', '-i', film, '-ss', f'{t0:.5f}', '-t', f'{dur:.5f}', '-i', mix, *v, '-pass', '2', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out)


# frames a-b of a part in the finished film (the part starts at its frame `at`) beside the render: in every frame the square of
# 16 pixels that differs most. Compression alone stays under 15 of 255, a wrong frame or an old shot is far above
def compare(film, at, src, patches, a, b):
    import numpy as np
    w, h = 480, 268; small = f'scale={w}:270:flags=area,crop={w}:{h}:0:0,format=gray'
    def look(*q): r = subprocess.run([str(x) for x in ['ffmpeg', '-v', 'error', '-threads', '1', *q, '-frames:v', b - a, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']], capture_output=True, check=True); return np.frombuffer(r.stdout, np.uint8).reshape(-1, h, w)
    ins, g, last = picture(src, patches, (a, b)); f = at + a
    x = look(*ins, '-filter_complex', ';'.join([*g, f'{last},{small}[o]']), '-map', '[o]')
    y = look(*(['-ss', f'{(f - 0.5) / FPS:.6f}'] if f else []), '-i', film, '-vf', f'setpts=PTS-STARTPTS,{small}')
    if len(x) != len(y) or len(x) != b - a: return [(a, 255, 0, 0)]
    bad = []
    for i in range(b - a):
        d = np.abs(x[i].astype(np.int16) - y[i]).reshape(h // 4, 4, w // 4, 4).mean((1, 3)); k = int(d.argmax())
        if d.max() > 20: bad.append((a + i, round(float(d.max())), k % (w // 4) * 16, k // (w // 4) * 16))
    return bad


def main():
    global FPS; a = sys.argv[1:]; ep = a[0]; B = HERE / 'build' / ep; opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    src = Path(opt('--src', B)); film = json.loads((B / 'film.json').read_text()); lcrf = opt('--light'); P = {}
    for s in film['shots']: q = P.setdefault(s['part'], [s['t0'], s['t1']]); q[1] = max(q[1], s['t1'])
    names = opt('--parts').split(',') if opt('--parts') else list(P); t0, t1 = P[names[0]][0], P[names[-1]][1]; bad = 0; jobs = []
    hold = Path(opt('--keep') or tempfile.mkdtemp(prefix='join_')); hold.mkdir(parents=True, exist_ok=True)
    if hold.resolve() == src.resolve(): sys.exit('--keep has to be another folder than --src')
    R = {rate(q) for p in names for q in (src / f'f_{p}.mp4', src / f'{p}.mp4') if q.exists()}
    if len(R) > 1: sys.exit(f'the parts have different rates: {sorted(R)}')
    if R: FPS = R.pop()
    for p in names:
        f = next((q for q in (src / f'f_{p}.mp4', src / f'{p}.mp4') if q.exists()), src / f'f_{p}.mp4'); want = round(P[p][1] * FPS) - round(P[p][0] * FPS)
        if not f.exists(): print(f'{p}: no render'); bad += 1; continue
        n = frames(f); L = [q for q in (B / 'patches').glob(f'{p}_*.mp4') if q.stem.rsplit('_', 1)[0] == p]; L.sort(key=lambda q: int(q.stem.split('_')[-1])); bad += n != want
        print(f'{p}: {n} frames' + ('' if n == want else f', the film wants {want}') + ''.join(f'; repaired {q.stem.split("_")[-1]}+{frames(q)}' for q in L), flush=True); jobs.append((p, f, L, want))
    if bad: sys.exit(f'{bad} part(s) are not ready')
    if '--check' in a: return
    if opt('--compare'):
        T = [(p, f, L, i, min(i + 240, want)) for p, f, L, want in jobs for i in range(0, want, 240)]; wrong = 0
        with ThreadPoolExecutor(4) as pool:
            for (p, *_), r in zip(T, pool.map(lambda t: compare(opt('--compare'), round(P[t[0]][0] * FPS), *t[1:]), T)):
                for f, d, x, y in r: print(f'{p}: frame {f} ({P[p][0] + f / FPS:.2f} s) differs from the render by {d} at {x},{y}', flush=True)
                wrong += len(r)
        sys.exit(f'{wrong} frame(s) differ') if wrong else print(f'{sum(j[3] for j in jobs)} frames are the same as in the render'); return
    full = {}
    for p, f, L, want in jobs:
        o, l = hold / f'{p}.mp4', hold / f'{p}_light.mp4' if lcrf else None; new = max(q.stat().st_mtime for q in [f, *L]); full[p] = o
        if not L and right(f):                                                 # nothing to change in it: only a light copy, if one is wanted
            full[p] = f
            if l and not (l.exists() and l.stat().st_mtime > new): run('ffmpeg', '-v', 'error', '-y', '-i', f, '-an', '-vf', 'scale=1280:720:flags=lanczos,format=yuv420p', *x264(lcrf, opt('--preset', 'medium'), 9000), l.with_suffix('.tmp.mp4')); l.with_suffix('.tmp.mp4').replace(l)
            continue
        if all(q is None or (q.exists() and q.stat().st_mtime > new) for q in (o, l)): continue
        if all(q is None or (q.exists() and q.stat().st_mtime > f.stat().st_mtime) for q in (o, l)):              # the render is the same, only patches are new
            for q, small, args in [(o, False, x264(opt('--crf', '20'), opt('--preset', 'medium'), 24000)), (l, True, x264(lcrf, opt('--preset', 'medium'), 9000))]:
                if q and q.stat().st_mtime <= new: splice(f, L, q, small, args, want)
            continue
        encode(f, L, o, l, opt('--crf', '20'), lcrf, opt('--preset', 'medium')); n = frames(o); print(f'{p}: encoded, {n} frames, {o.stat().st_size / 1e6:.0f} MB', flush=True)
        if n != want: sys.exit(f'{p}: {want} frames wanted')
    if '--only' in a: return
    out = Path(opt('--out', B / 'film.mp4'))
    for tail, to in [('', out)] + ([('_light', out.with_name(out.stem + '_light.mp4'))] if lcrf else []):
        lst = hold / f'list{tail}.txt'; lst.write_text(''.join(f"file '{(hold / (p + tail + '.mp4') if tail else full[p]).resolve()}'\n" for p in names))
        run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-ss', f'{t0:.5f}', '-t', f'{t1 - t0:.5f}', '-i', B / 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', to)
        print(f'{to}: {frames(to)} frames, {(t1 - t0):.2f} s, {to.stat().st_size / 1e6:.0f} MB', flush=True)
    if opt('--fit'): to = out.with_name(out.stem + '_1080p.mp4'); squeeze(out, B / 'mix.wav', t0, t1 - t0, float(opt('--fit')), to); print(f'{to}: {frames(to)} frames, {to.stat().st_size / 1e6:.0f} MB', flush=True)


if __name__ == '__main__': main()
