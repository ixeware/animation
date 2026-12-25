#!/usr/bin/env python3
"""Last step: picture + sound -> the file to hand over.

    python3 tools/finish.py ep01_save_point [--out file.mp4] [--kbps 8000] [--no-fade] [--unchecked]

Takes build/<ep>/video.mp4 (render.mjs) and build/<ep>/mix.wav (tools/sound.py), lays re-rendered shots over the picture,
fades the last third of a second to black (the file is an excerpt; the film itself goes on) and encodes H.264 in two passes
with AAC sound: 1920x1080, bt709, moov atom in front, at the rate of the render (30 fps; 60 after render.mjs --fps 60).

Re-rendered shots: a file build/<ep>/patches/<first frame>.mp4, made with
    node render.mjs --ep <ep> --from <s> --to <s> --out patches/0375.mp4
replaces the frames from that number on. It saves a full render when one shot changes; a full render makes them obsolete,
so finish.py refuses patches that are older than video.mp4.

A final file is made only from renders whose frames were checked and signed off (render.mjs writes that into
<video>.json; see README, "Проверка кадров"). --unchecked makes a draft from anything, named draft.mp4.
"""
import json, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent


def frames(p):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    return int(out.stdout.strip().split(',')[0])


def rate(p):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    a, b = out.stdout.strip().split(',')[0].split('/'); return round(int(a) / int(b))


def checked(p):
    try: return json.loads(Path(str(p) + '.json').read_text()).get('checked') is True
    except (OSError, ValueError): return False


def main():
    a = sys.argv[1:]; ep = a[0]; build = HERE / 'build' / ep
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    kbps = int(opt('--kbps', 8000))
    video, mix = build / 'video.mp4', build / 'mix.wav'
    FPS = rate(video); n = frames(video); dur = n / FPS
    patches = sorted((build / 'patches').glob('*.mp4')) if (build / 'patches').is_dir() else []
    stale = [p.name for p in patches if p.stat().st_mtime < video.stat().st_mtime]
    if stale: sys.exit(f'patches older than video.mp4 (delete them or render them again): {", ".join(stale)}')
    draft = [p.name for p in [video, *patches] if not checked(p)]
    if draft and '--unchecked' not in a:
        sys.exit(f'not making a final file: {", ".join(draft)} rendered without a signed-off frame check.\n'
                 f'  node render.mjs --ep {ep} --check, look at build/{ep}/check, --check-ok, render again   (or --unchecked for a draft)')
    out = Path(opt('--out', build / ('draft.mp4' if draft else 'final.mp4')))
    inputs = ['-i', str(video)]; graph = []; cur = '0:v'
    for i, p in enumerate(patches):
        f0 = int(p.stem); k = frames(p); inputs += ['-i', str(p)]
        graph.append(f'[{i + 1}:v]setpts=PTS+{f0}/({FPS}*TB)[p{i}]'); graph.append(f'[{cur}][p{i}]overlay=eof_action=pass:repeatlast=0[v{i}]'); cur = f'v{i}'
        print(f'patch {p.name}: frames {f0}..{f0 + k - 1} ({f0 / FPS:.2f}-{(f0 + k) / FPS:.2f} s)')
    tail = ['colormatrix=bt601:bt709'] + ([] if '--no-fade' in a else [f'fade=t=out:st={dur - 0.3:.4f}:d=0.3'])      # the render is bt601: converted, not only labelled, or orange turns red
    graph.append(f'[{cur}]' + ','.join(tail + ['format=yuv420p']) + '[v]')
    ai = len(patches) + 1
    common = ['-filter_complex', ';'.join(graph), '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-b:v', f'{kbps}k', '-maxrate', f'{int(kbps * 1.5)}k', '-bufsize', f'{kbps * 2}k',
              '-profile:v', 'high', '-bf', '2', '-g', str(FPS), '-r', str(FPS), '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']
    with tempfile.TemporaryDirectory() as tmp:
        log = str(Path(tmp) / 'p')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, *common, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', '/dev/null'], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-i', str(mix), *common, '-pass', '2', '-passlogfile', log, '-map', f'{ai}:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
                        '-t', f'{dur:.4f}', '-movflags', '+faststart', str(out)], check=True)
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size,bit_rate', '-of', 'json', str(out)], capture_output=True, text=True).stdout)['format']
    print(f"{out}: {float(info['duration']):.2f} s, {int(info['size']) / 1e6:.1f} MB, {int(info['bit_rate']) / 1e6:.2f} Mbit/s, {frames(out)} frames")


if __name__ == '__main__':
    main()
