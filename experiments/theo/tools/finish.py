#!/usr/bin/env python3
"""Last step: picture + sound -> the file to hand over.

    python3 tools/finish.py ep01_save_point [--out file.mp4] [--kbps 8000] [--no-fade] [--unchecked] [--sound] [--video build/<ep>/p2.mp4 --mix build/<ep>/mix_2.wav]

Takes build/<ep>/video.mp4 (render.mjs) and build/<ep>/mix.wav (tools/sound.py), lays re-rendered shots over the picture,
fades the last third of a second to black (the file is an excerpt; the film itself goes on) and encodes H.264 in two passes
with AAC sound: 1920x1080, bt709, moov atom in front, at the rate of the render (30 fps; 60 after render.mjs --fps 60).
--sound: only mix.wav is new, the picture is copied out of the finished file (seconds instead of minutes).
--video, --mix: a part of a long film instead of the whole; finished parts are put in a row by tools/chain.py without coding their pictures again.

Re-rendered shots: a file build/<ep>/patches/<first frame>.mp4, made with
    node render.mjs --ep <ep> --from <s> --to <s> --out patches/0375.mp4
replaces the frames from that number on. It saves a full render when one shot changes; a full render makes them obsolete,
so finish.py refuses patches that are older than video.mp4.
A part of a long film (--video) takes its re-rendered shots from the folder named with --patches.

A final file is made only from renders whose frames were checked and signed off (render.mjs writes that into
<video>.json; see README, "Проверка кадров"). --unchecked makes a draft from anything, named draft.mp4.
"""
import json, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
from scipy import ndimage, signal

HERE = Path(__file__).resolve().parent.parent
CEILING = -1.0                                                                  # dB, the true peak of the finished file


def frames(p):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    return int(out.stdout.strip().split(',')[0])


def rate(p):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True)
    a, b = out.stdout.strip().split(',')[0].split('/'); return round(int(a) / int(b))


def true_peaks(x, hop=480, big=480000, pad=480):
    """The true peak (four times oversampled) of every hundredth of a second."""
    out = np.zeros(-(-len(x) // hop))
    for i in range(0, len(x), big):
        a = max(0, i - pad); y = np.abs(signal.resample_poly(x[a:i + big + pad], 4, 1, axis=0)).max(1)[(i - a) * 4:][:min(big, len(x) - i) * 4]
        y = np.pad(y, (0, -len(y) % (hop * 4))).reshape(-1, hop * 4).max(1); out[i // hop:i // hop + len(y)] = y
    return out


def coded_sound(mix, m4a, kbps=256, hop=480):
    """AAC throws the tops of a limited mix over the ceiling: the explosion of episode 4 was -1.1 dB in the wav and +1.4 dB in the file.
    So the sound is coded, what comes out is measured, and only the hundredths of a second that went over are turned down."""
    with wave.open(str(mix)) as w:
        assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (48000, 2, 2), f'{mix}: 48 kHz, stereo, 16 bit expected'
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float32)
    raw = ['-f', 's16le', '-ar', '48000', '-ac', '2']; top = 10 ** (CEILING / 20); cut = np.ones(-(-len(x) // hop))
    for _ in range(8):
        soft = ndimage.uniform_filter1d(ndimage.minimum_filter1d(cut, 7), 5); g = np.interp(np.arange(len(x)) / hop - 0.5, np.arange(len(cut)), soft)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *raw, '-i', '-', '-c:a', 'aac', '-b:a', f'{kbps}k', str(m4a)], input=(x * g[:, None]).round().astype('<i2').tobytes(), check=True)
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(m4a), '-f', 'f32le', '-ac', '2', '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2)
        p = true_peaks(y)[:len(cut)]
        if p.max() <= top: break
        hot = np.flatnonzero(p > top); cut[hot] *= top / p[hot] * 0.98
    print(f'sound: true peak {20 * np.log10(p.max()):.1f} dB after coding, {int((cut < 1).sum())} hundredths of a second turned down by up to {-20 * np.log10(cut.min()):.1f} dB')


def checked(p):
    try: return json.loads(Path(str(p) + '.json').read_text()).get('checked') is True
    except (OSError, ValueError): return False


def main():
    a = sys.argv[1:]; ep = a[0]; build = HERE / 'build' / ep
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    kbps = int(opt('--kbps', 8000))
    video, mix = Path(opt('--video', build / 'video.mp4')), Path(opt('--mix', build / 'mix.wav'))
    FPS = rate(video); n = frames(video); dur = n / FPS
    own = opt('--patches')                                                      # --patches <folder>: the re-rendered shots of a part of a long film, numbered in the part's own frames
    patches = sorted(Path(own).glob('*.mp4')) if own else sorted((build / 'patches').glob('*.mp4')) if (build / 'patches').is_dir() and '--video' not in a else []
    if own and not patches: sys.exit(f'no re-rendered shots in {own}')
    stale = [] if own else [p.name for p in patches if p.stat().st_mtime < video.stat().st_mtime]
    if stale: sys.exit(f'patches older than video.mp4 (delete them or render them again): {", ".join(stale)}')
    draft = [p.name for p in [video, *patches] if not checked(p)]
    if draft and '--unchecked' not in a:
        sys.exit(f'not making a final file: {", ".join(draft)} rendered without a signed-off frame check.\n'
                 f'  node render.mjs --ep {ep} --check, look at build/{ep}/check, --check-ok, render again   (or --unchecked for a draft)')
    out = Path(opt('--out', build / ('draft.mp4' if draft else 'final.mp4')))
    if '--sound' in a:
        if not out.exists() or frames(out) != n or out.stat().st_mtime < video.stat().st_mtime: sys.exit(f'{out} does not hold the picture of {video.name}: run without --sound')
        with tempfile.TemporaryDirectory() as tmp:
            m4a, new = Path(tmp) / 'sound.m4a', out.with_suffix('.new.mp4'); coded_sound(mix, m4a)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out), '-i', str(m4a), '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', f'{dur:.4f}', '-movflags', '+faststart', str(new)], check=True)
            new.replace(out)
        return tell(out)
    inputs = ['-i', str(video)]; graph = []; cur = '0:v'
    for i, p in enumerate(patches):
        f0 = int(p.stem); k = frames(p); inputs += ['-i', str(p)]
        graph.append(f'[{i + 1}:v]setpts=PTS+{f0}/({FPS}*TB)[p{i}]'); graph.append(f'[{cur}][p{i}]overlay=eof_action=pass:repeatlast=0[v{i}]'); cur = f'v{i}'
        print(f'patch {p.name}: frames {f0}..{f0 + k - 1} ({f0 / FPS:.2f}-{(f0 + k) / FPS:.2f} s)')
    tail = ['colormatrix=bt601:bt709'] + ([] if '--no-fade' in a else [f'fade=t=out:st={dur - 0.3:.4f}:d=0.3'])      # the render is bt601: converted, not only labelled, or orange turns red
    graph.append(f'[{cur}]' + ','.join(tail + ['format=yuv420p']) + '[v]')
    ai = len(patches) + 1                                                       # the coded sound comes after the pictures
    common = ['-filter_complex', ';'.join(graph), '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-b:v', f'{kbps}k', '-maxrate', f'{int(kbps * 1.5)}k', '-bufsize', f'{kbps * 2}k',
              '-profile:v', 'high', '-bf', '2', '-g', str(FPS), '-r', str(FPS), '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']
    with tempfile.TemporaryDirectory() as tmp:
        log, m4a = str(Path(tmp) / 'p'), Path(tmp) / 'sound.m4a'; coded_sound(mix, m4a)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, *common, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', '/dev/null'], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-i', str(m4a), *common, '-pass', '2', '-passlogfile', log, '-map', f'{ai}:a', '-c:a', 'copy',
                        '-t', f'{dur:.4f}', '-movflags', '+faststart', str(out)], check=True)
    tell(out)


def tell(out):
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size,bit_rate', '-of', 'json', str(out)], capture_output=True, text=True).stdout)['format']
    print(f"{out}: {float(info['duration']):.2f} s, {int(info['size']) / 1e6:.1f} MB, {int(info['bit_rate']) / 1e6:.2f} Mbit/s, {frames(out)} frames")


if __name__ == '__main__':
    main()
