#!/usr/bin/env python3
"""Sound for the demo, synthesised from scratch (numpy only, no samples, no voice): whooshes, the slap and the pop of
the ball, debris, sneaker squeaks, a heartbeat, a few tonal stings and a gym reverb.
    python3 audio.py            -> build/audio.wav (48 kHz stereo), timed by build/cues.json when it exists
    python3 audio.py --mux v.mp4 out.mp4   -> also muxes it with the picture at about -16 LUFS
"""
import json, os, subprocess, sys
import wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, 'build')
DUR = 10.0
N = int(DUR * SR)
_seed = [100]


def rng():
    _seed[0] += 1
    return np.random.default_rng(_seed[0])


def tt(d):
    return np.arange(int(d * SR)) / SR


def band(x, lo, hi, order=3):
    """zero-phase band-pass in the frequency domain"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = np.ones_like(f)
    if lo: H *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** (2 * order))
    if hi: H *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(X * H, len(x))


def sweep(d, fc, q=2.2, seed=None):
    """noise through a band-pass whose centre follows fc(t) (seconds -> Hz): whooshes and risers"""
    n = int(d * SR)
    x = (np.random.default_rng(seed) if seed is not None else rng()).standard_normal(n + 2048)
    M, hop = 1024, 256
    win = np.hanning(M)
    f = np.fft.rfftfreq(M, 1 / SR)
    out = np.zeros(len(x))
    for i in range(0, len(x) - M, hop):
        c = fc(min((i + M / 2) / SR, d))
        H = np.exp(-0.5 * ((f - c) / (c / q)) ** 2)
        out[i:i + M] += np.fft.irfft(np.fft.rfft(x[i:i + M] * win) * H, M) * win
    return out[:n] / 1.5


def norm(x, peak=1.0):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


def fade(x, a=0.005, b=0.02):
    n = len(x); e = np.ones(n)
    na, nb = min(n, int(a * SR)), min(n, int(b * SR))
    if na: e[:na] *= np.linspace(0, 1, na)
    if nb: e[-nb:] *= np.linspace(1, 0, nb)
    return x * e


def thump(f0, f1, d, drop=0.05, click=0.0, harm=0.6):
    """a drum-like hit: a sine that falls from f0 to f1, with overtones so it still reads on a phone speaker"""
    t = tt(d)
    f = f1 + (f0 - f1) * np.exp(-t / drop)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = (np.sin(ph) + harm * np.sin(2 * ph) * np.exp(-t / (d * 0.18)) + harm * 0.6 * np.sin(3 * ph) * np.exp(-t / (d * 0.1))) * np.exp(-t / (d * 0.3))
    y = np.tanh(y * 1.4)
    if click: y += click * band(rng().standard_normal(len(t)), 800, 6000) * np.exp(-t / 0.006)
    return fade(y, 0.001, 0.03)


def burst(d, lo, hi, decay):
    t = tt(d)
    return fade(band(rng().standard_normal(len(t)), lo, hi) * np.exp(-t / decay), 0.0005, 0.01)


def squeak(d=0.13, f0=2100, f1=3300, seed=None):
    """sneaker on a varnished floor: a short chirp with rough harmonics"""
    t = tt(d)
    r = np.random.default_rng(seed) if seed is not None else rng()
    f = f0 + (f1 - f0) * (t / d) ** 0.6 + 60 * np.sin(2 * np.pi * 70 * t) + 30 * r.standard_normal(len(t)).cumsum() / 40
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
    y *= np.sin(np.pi * t / d) ** 0.7
    return band(y, 1200, 9000)


def bell(d, f, parts=((1, 1), (2.76, 0.5), (5.4, 0.3), (8.9, 0.15)), decay=0.35):
    t = tt(d)
    y = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (decay / (1 + i * 0.6))) for i, (k, a) in enumerate(parts))
    return fade(y, 0.001, 0.05)


def tone(d, freqs, vib=0.0, vibf=5.5):
    t = tt(d); y = 0
    for i, f in enumerate(freqs):
        ph = 2 * np.pi * f * t + vib * np.sin(2 * np.pi * (vibf + i * 0.37) * t)
        y = y + sum(np.sin(ph * h) / h for h in (1, 2, 3, 4, 5))
    return y / max(1, len(freqs))


class Mix:
    def __init__(self):
        self.dry = np.zeros((N, 2)); self.wet = np.zeros((N, 2))

    def add(self, t, x, gain=1.0, pan=0.0, rev=0.25):
        """pan -1 (left) .. 1 (right); rev = share sent to the gym reverb"""
        i = int(t * SR)
        if i >= N: return
        if i < 0: x = x[-i:]; i = 0
        x = x[:N - i] * gain
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        st = np.stack([x * l, x * r], 1) * np.sqrt(2) * 0.7
        self.dry[i:i + len(x)] += st
        self.wet[i:i + len(x)] += st * rev

    def render(self):
        t = tt(1.6)
        out = self.dry.copy()
        for ch in (0, 1):
            ir = np.random.default_rng(900 + ch).standard_normal(len(t)) * np.exp(-t / 0.33)
            ir = band(ir, 250, 5200)
            for ms, a in ((19, 0.5), (37, 0.4), (61, 0.3), (89, 0.2)): ir[int((ms + ch * 4) * SR / 1000)] += a * 18
            ir /= np.sqrt(np.sum(ir ** 2))
            L = N + len(ir)
            out[:, ch] += np.fft.irfft(np.fft.rfft(self.wet[:, ch], L) * np.fft.rfft(ir, L), L)[:N] * 0.9
        return out


def main():
    cues = {}
    p = os.path.join(BUILD, 'cues.json')
    if os.path.exists(p):
        for c in json.load(open(p)).get('cues', []): cues[c['n']] = c['t']
    c = lambda name, default: cues.get(name, default)
    T_LENS, T_GLINT, T_SQK, T_STOMP, T_THROW = c('lens_hit', 1.0), c('glint', 2.0), c('squeak1', 2.7), c('stomp', 2.86), c('throw', 3.0)
    T_FACE, T_APP, T_HIT, T_BURST = c('face', 4.0), c('approach', 5.0), c('contact', 5.2), c('burst', 5.3)
    T_PAT, T_FEAR, T_STEP, T_TK, T_LAND = c('pat', 6.9), c('fear', 7.24), c('stepback', 7.5), c('ticket_up', 8.0), c('ticket_land', 9.1)
    m = Mix()

    # room: a big quiet gym, kids murmuring on the bleachers (ducked in the tense moments)
    room = band(rng().standard_normal(N), 90, 900) * 0.5 + band(rng().standard_normal(N), 300, 2400) * 0.25
    t = tt(DUR)
    mur = 0.75 + 0.25 * np.sin(2 * np.pi * 0.31 * t + 1) * np.sin(2 * np.pi * 0.17 * t)
    duck = np.ones(N)
    for a, b, lv in ((T_FACE - 0.05, T_BURST, 0.25), (T_BURST, T_TK, 0.5), (T_TK, DUR, 0.35)):
        duck[int(a * SR):int(b * SR)] = lv
    k = np.hanning(int(0.12 * SR)); duck = np.convolve(duck, k / k.sum(), 'same')
    m.add(0, fade(norm(room) * mur * duck, 0.05, 0.4), 0.05, 0, 0.0)

    # 1. the ball rushes at the lens, then smacks it
    w = sweep(T_LENS, lambda s: 260 + 2300 * (s / T_LENS) ** 2.2, 2.0)
    e = tt(T_LENS)
    w = norm(w) * (0.3 + 0.7 * (e / T_LENS) ** 2.2) * (1 + 0.35 * np.sin(2 * np.pi * 13 * e))
    m.add(0, fade(w, 0.004, 0.004), 0.55, 0, 0.15)
    op = sweep(0.22, lambda s: 3600 - 2600 * min(s / 0.2, 1), 1.5)                      # the arm that threw it, off screen
    m.add(0, fade(norm(op) * np.exp(-tt(0.22) / 0.07), 0.002, 0.02), 0.6, -0.4, 0.4)
    lo = norm(band(rng().standard_normal(len(e)), 70, 240))
    m.add(0, fade(lo * (0.35 + 0.65 * (e / T_LENS) ** 2), 0.01, 0.004), 0.3, 0, 0.1)
    m.add(T_LENS - 0.005, norm(thump(170, 48, 0.5, 0.045, 0.9)), 0.95, 0, 0.3)
    m.add(T_LENS - 0.005, norm(burst(0.09, 500, 5000, 0.018)), 0.5, 0, 0.35)

    # 2. the wind-up: rubber creaks in his fist, a low held note, a glint on his teeth
    dr = norm(band(tone(T_STOMP - T_LENS, [55, 55.4, 82.5], 0.2), 40, 900))
    e = tt(T_STOMP - T_LENS)
    m.add(T_LENS, fade(dr * (0.25 + 0.75 * (e / e[-1]) ** 1.5), 0.25, 0.08), 0.2, 0, 0.1)
    r = rng()
    for i in range(16):                                    # stick-slip creak, speeding up
        tc = T_LENS + 0.35 + 0.7 * (i / 16) ** 0.75
        m.add(tc, norm(burst(0.03, 700 + 60 * i, 2600 + 90 * i, 0.006)) * (0.5 + 0.5 * r.random()), 0.11, -0.25, 0.15)
    m.add(T_GLINT, norm(bell(0.6, 3100, decay=0.22)), 0.13, 0.1, 0.4)

    # 3. the throw: squeak, stomp, whip of the arm, the ball whistling away
    m.add(T_SQK, norm(squeak(0.12, 2000, 3100, 3)), 0.2, -0.3, 0.6)
    m.add(T_STOMP, norm(thump(120, 52, 0.35, 0.035, 0.7)), 0.7, -0.3, 0.5)
    m.add(T_STOMP + 0.02, norm(squeak(0.09, 2500, 3500, 5)), 0.14, -0.3, 0.6)
    wh = sweep(0.32, lambda s: 500 + 4200 * np.sin(np.pi * min(s / 0.3, 1)) ** 1.5, 1.6)
    m.add(T_THROW - 0.09, fade(norm(wh) * np.sin(np.pi * tt(0.32) / 0.32) ** 1.2, 0.005, 0.02), 0.75, -0.25, 0.3)
    d = T_FACE - T_THROW
    fl = sweep(d, lambda s: 900 + 1500 * (s / d) ** 1.4, 5.0)
    e = tt(d)
    m.add(T_THROW, fade(norm(fl) * (0.25 + 0.75 * (e / d) ** 1.8) * (1 + 0.3 * np.sin(2 * np.pi * 17 * e)), 0.03, 0.01), 0.42, 0.15, 0.2)

    # 4. his face: the room drops away, a heartbeat, air building
    for i, (dt, g) in enumerate(((0.1, 1.0), (0.3, 0.7), (0.62, 1.0), (0.8, 0.75))):
        m.add(T_FACE + dt, norm(thump(96 - 8 * (i % 2), 52, 0.3, 0.03, 0, 0.9)), 0.5 * g, 0, 0.05)
    d = T_HIT - T_FACE - 0.02
    e = tt(d)
    ri = sweep(d, lambda s: 300 + 5200 * (s / d) ** 3, 2.4)
    m.add(T_FACE, fade(norm(ri) * (e / d) ** 2.4, 0.05, 0.003), 0.6, 0, 0.2)
    gl = np.sin(2 * np.pi * np.cumsum(220 + 1100 * (e / d) ** 2.5) / SR) * (e / d) ** 3
    m.add(T_FACE, fade(gl, 0.05, 0.003), 0.1, 0, 0.2)

    # 5. contact, one beat of nothing, then the ball lets go
    m.add(T_HIT - 0.004, norm(burst(0.07, 900, 7000, 0.012)), 1.0, 0.2, 0.1)           # palm slap
    m.add(T_HIT - 0.004, norm(thump(210, 70, 0.16, 0.02)), 0.8, 0.2, 0.1)
    m.add(T_HIT + 0.01, norm(bell(0.14, 5200, decay=0.1)), 0.05, 0.2, 0.0)
    m.add(T_BURST - 0.004, norm(burst(0.3, 150, 9000, 0.03)), 1.0, 0.2, 0.55)          # the pop
    m.add(T_BURST - 0.004, norm(thump(120, 42, 1.3, 0.09, 0, 0.9)), 1.0, 0, 0.3)       # boom in the floor
    m.add(T_BURST - 0.004, norm(thump(260, 85, 0.5, 0.05, 0, 0.8)), 0.6, 0.1, 0.4)
    m.add(T_BURST, norm(burst(0.5, 60, 300, 0.16)), 0.55, 0, 0.3)
    r = rng()
    for i in range(6):                                                                 # boards cracking
        m.add(T_BURST + 0.012 + 0.03 * i + 0.02 * r.random(), norm(burst(0.06, 250, 3800, 0.008)) * (1 - i * 0.12), 0.55, 0.25, 0.5)
    gasp = band(rng().standard_normal(int(0.9 * SR)), 500, 3400)
    gasp = sum(band(gasp, f0 * 0.8, f0 * 1.25) * a for f0, a in ((750, 1), (1250, 0.7), (2700, 0.35)))
    e = tt(0.9)
    m.add(T_BURST + 0.12, norm(gasp) * np.minimum(e / 0.1, 1) * np.exp(-e / 0.28), 0.16, -0.4, 0.8)   # bleachers gasp
    for i in range(46):                                                                # scraps and chips raining down
        td = T_BURST + 0.12 + 1.5 * r.random() ** 1.5
        hi = r.random() < 0.4
        x = burst(0.035, 2200, 9000, 0.004) if hi else burst(0.07, 160, 1100, 0.012)
        m.add(td, norm(x), (0.07 if hi else 0.16) * (0.4 + 0.6 * r.random()), r.uniform(-0.3, 0.8), 0.5)
    hs = band(rng().standard_normal(int(1.3 * SR)), 2500, 10000)
    e = tt(1.3)
    m.add(T_BURST + 0.02, hs * np.exp(-e / 0.4) * np.minimum(e / 0.05, 1), 0.04, 0.2, 0.3)             # dust

    # 6. Brick: a scrap lands in his palm; then he understands
    m.add(T_PAT, norm(burst(0.08, 180, 1500, 0.014)), 0.3, -0.2, 0.4)
    d = T_TK - T_FEAR
    e = tt(d)
    st = tone(d, [932.3, 987.8, 1396.9], 0.9, 6.2) * np.minimum(e / 0.05, 1) * (0.55 + 0.45 * np.sin(2 * np.pi * 9 * e) ** 2)
    m.add(T_FEAR, fade(norm(band(st, 500, 7000)), 0.01, 0.12), 0.1, -0.2, 0.5)
    m.add(T_FEAR, norm(thump(60, 30, 0.9, 0.12)), 0.5, 0, 0.3)
    for i, dt in enumerate((0.1, 0.3, 0.47, 0.62)):
        if T_FEAR + dt < T_TK: m.add(T_FEAR + dt, norm(thump(80, 44, 0.22, 0.025)), 0.34, -0.2, 0.05)
    m.add(T_STEP, norm(squeak(0.16, 2300, 2900, 9)), 0.2, -0.3, 0.6)

    # 7. the ticket: paper, a swell, one low note with a small bell on top when it lands
    pp = band(rng().standard_normal(int(0.4 * SR)), 2500, 11000)
    e = tt(0.4)
    gr = np.abs(np.sin(2 * np.pi * 23 * e + 3 * np.sin(2 * np.pi * 7 * e))) ** 3
    m.add(T_TK + 0.12, norm(pp * gr * np.sin(np.pi * e / 0.4)), 0.14, 0.2, 0.2)
    d = T_LAND - T_TK - 0.1
    e = tt(d)
    sw = sweep(d, lambda s: 200 + 1800 * (s / d) ** 2, 1.5)
    m.add(T_TK + 0.1, fade(norm(sw) * (e / d) ** 2.2, 0.05, 0.004), 0.3, 0, 0.3)
    m.add(T_LAND - 0.005, norm(thump(110, 55, 1.5, 0.08, 0.3, 0.9)), 0.95, 0, 0.35)
    e = tt(DUR - T_LAND)
    fin = tone(len(e) / SR, [73.4, 110, 146.8, 220.2], 0.25) * np.exp(-e / 0.7)
    m.add(T_LAND, fade(norm(band(fin, 50, 2500)), 0.004, 0.25), 0.3, 0, 0.4)
    m.add(T_LAND, norm(bell(0.9, 1174.7, decay=0.5)), 0.16, 0.1, 0.5)
    m.add(T_LAND, norm(bell(0.9, 1760, decay=0.4)), 0.07, -0.1, 0.5)

    out = m.render()
    # the booms live at 40-60 Hz, which a phone or a laptop cannot play: add their 2nd and 3rd harmonics (80-300 Hz) so the
    # hits keep their weight on small speakers, and drop what is below 35 Hz, which nothing here reproduces anyway
    for ch in (0, 1):
        low = band(out[:, ch], 0, 105, 4)
        k = 2.5 / (np.max(np.abs(low)) + 1e-9)
        sh = np.tanh(low * k)
        sh = sh + 0.6 * (np.abs(sh) - np.mean(np.abs(sh)))
        sub = band(out[:, ch], 0, 62, 4)
        out[:, ch] = band(out[:, ch] - 0.4 * sub, 35, 0, 2) + band(sh, 75, 320, 3) * (1.25 / k)
    out = np.tanh(out * 1.6) / np.tanh(1.6)                       # gentle saturation instead of hard clipping
    e = np.ones(N); nf = int(0.06 * SR); e[-nf:] = np.linspace(1, 0, nf)
    out *= e[:, None]
    out *= 0.89 / np.max(np.abs(out))
    os.makedirs(BUILD, exist_ok=True)
    wav = os.path.join(BUILD, 'audio.wav')
    with wave.open(wav, 'wb') as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
    print('audio ->', wav, 'peak', round(float(np.max(np.abs(out))), 3))

    if '--mux' in sys.argv:
        i = sys.argv.index('--mux'); vid, dst = sys.argv[i + 1], sys.argv[i + 2]
        pr = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
        I = [l for l in pr.stderr.splitlines() if l.strip().startswith('I:')]
        lufs = float(I[-1].split()[1]) if I else -16.0
        gain = min(-16.0 - lufs, 20 * np.log10(0.89 / np.max(np.abs(out))) + 6)
        print(f'measured {lufs} LUFS, gain {gain:+.1f} dB')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-af', f'volume={gain:.2f}dB,alimiter=limit=0.89:level=false', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', dst], check=True)
        print('mux ->', dst)


if __name__ == '__main__':
    main()
