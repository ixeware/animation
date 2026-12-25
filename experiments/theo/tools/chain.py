#!/usr/bin/env python3
"""Finished parts of a film in a row: the pictures are copied as they are, the sound of all of them is coded once.

    python3 tools/chain.py <out.mp4> <part1.mp4> <mix1.wav> <part2.mp4> <mix2.wav> ...

The parts come from tools/finish.py (the same size, rate and settings); a part the author has accepted stays the same to the bit. A mix is cut or filled up to the length of its picture.
"""
import subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from finish import coded_sound, frames, rate, tell


def main():
    out, parts = Path(sys.argv[1]), [(Path(v), Path(m)) for v, m in zip(sys.argv[2::2], sys.argv[3::2])]; fps = {rate(v) for v, _ in parts}
    assert len(fps) == 1, f'different rates: {fps}'
    fps = fps.pop(); sound, at = [], 0.0
    for v, m in parts:
        n = frames(v); want = round(n / fps * 48000)
        with wave.open(str(m)) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2)
        print(f'{at:8.2f} s  {v.name}: {n} frames, its sound is {(len(x) - want) / 48:+.1f} ms longer'); at += n / fps; sound.append(np.pad(x[:want], ((0, max(0, want - len(x))), (0, 0))))
    with tempfile.TemporaryDirectory() as tmp:
        t = Path(tmp); (t / 'list.txt').write_text(''.join(f"file '{v.resolve()}'\n" for v, _ in parts))
        with wave.open(str(t / 'mix.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(np.concatenate(sound).astype('<i2').tobytes())
        coded_sound(t / 'mix.wav', t / 'sound.m4a')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(t / 'list.txt'), '-i', str(t / 'sound.m4a'), '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', f'{at:.4f}', '-movflags', '+faststart', str(out)], check=True)
    assert frames(out) == sum(frames(v) for v, _ in parts), 'frames lost'
    tell(out)


if __name__ == '__main__':
    main()
