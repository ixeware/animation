"""Sound for the 10-second demo, synthesized from scratch (no samples, no third-party audio).

Music bed (kick, bass, hats, toms, riser, braam), crowd murmur and an "ooh", whooshes, sneaker squeaks,
the glare "shing", the impact (boom, rubber pop, wood crack, debris), tinnitus ring, heartbeat, surprise blip,
paper flutter. Times follow SHOTS in src/main.js.

    python3 audio/soundtrack.py build/sfx.wav
"""
import sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 48000
DUR = 10.0
N = int(SR * DUR)
rng = np.random.default_rng(11)
T_HIT = 5.32

dry = np.zeros((2, N))
wet = np.zeros((2, N))      # reverb send (gym)


def t_(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def env(d, a, tau):
    t = t_(d)
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / tau)


def osc(freq, d, kind='sin', phase=0.0):
    """freq: number or array (per-sample Hz)."""
    n = int(d * SR)
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,)) if np.ndim(freq) == 0 else np.asarray(freq)[:n]
    ph = np.cumsum(f) / SR + phase
    if kind == 'sin': return np.sin(2 * np.pi * ph)
    if kind == 'saw': return 2 * (ph % 1) - 1
    if kind == 'sqr': return np.sign(np.sin(2 * np.pi * ph))
    raise ValueError(kind)


def svf(x, fc, q=0.7):
    """time-varying state-variable band-pass; fc: array of Hz per sample"""
    out = np.empty_like(x); low = band = 0.0
    fcs = 2 * np.sin(np.pi * np.minimum(np.asarray(fc), SR / 6) / SR)
    damp = 1 / q
    for i in range(len(x)):
        f = fcs[i]
        low += f * band
        high = x[i] - low - damp * band
        band += f * high
        out[i] = band
    return out


def place(x, t0, g=1.0, pan=0.0, send=0.0):
    s = int(round(t0 * SR))
    if s >= N: return
    x = x[:N - s] * g
    a = (pan + 1) * np.pi / 4
    gl, gr = np.cos(a), np.sin(a)
    dry[0, s:s + len(x)] += x * gl; dry[1, s:s + len(x)] += x * gr
    if send:
        wet[0, s:s + len(x)] += x * gl * send; wet[1, s:s + len(x)] += x * gr * send


def norm(x, peak=1.0):
    m = np.abs(x).max()
    return x / m * peak if m > 0 else x


# ------------------------------------------------------------------------------------------------ sound designs
def whoosh_pass(d, peak, f0=250, f1=2200, fall=0.5):
    """object flying at and past the listener: rising band, swell to `peak`, doppler drop after"""
    t = t_(d)
    up = np.clip(t / peak, 0, 1)
    after = np.clip((t - peak) / (d - peak), 0, 1)
    fc = f0 + (f1 - f0) * up ** 2.2 - (f1 - f0) * fall * after
    x = svf(noise(d), fc, 1.4) + 0.5 * svf(noise(d), fc * 0.5, 1.0)
    e = np.where(t < peak, 0.15 + 0.85 * up ** 2, np.exp(-(t - peak) / 0.09))
    return norm(x * e)


def whoosh(d=0.45, f0=1400, f1=300, q=1.2):
    t = t_(d)
    fc = f0 * (f1 / f0) ** (t / d)
    x = svf(noise(d), fc, q)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5 * np.exp(-t / (d * 0.6))
    return norm(x * e)


def kick(d=0.45, f0=150, f1=45):
    t = t_(d)
    f = f1 + (f0 - f1) * np.exp(-t * 28)
    x = np.tanh(2.2 * osc(f, d) * env(d, 0.002, 0.16))
    x[:240] += lp(noise(240 / SR), 4000) * np.exp(-np.arange(240) / 40) * 0.6
    return norm(x)


def tom(d=0.7, f0=110, f1=62):
    t = t_(d)
    f = f1 + (f0 - f1) * np.exp(-t * 14)
    x = osc(f, d) * env(d, 0.003, 0.24) + lp(noise(d), 1200) * env(d, 0.001, 0.03) * 0.5
    return norm(np.tanh(1.6 * x))


def hat(d=0.06):
    return norm(hp(noise(d), 7000, 4) * env(d, 0.0005, 0.012))


def bass_note(freq, d):
    t = t_(d)
    x = osc(freq, d, 'saw') + 0.6 * osc(freq * 0.5, d, 'sin')
    x = lp(x, 650, 3)
    e = np.minimum(1, t / 0.005) * np.minimum(1, (d - t) / 0.02).clip(0, 1) * np.exp(-t / 0.35)
    return x * e


def sub_drop(d=1.6, f0=95, f1=36, tau=0.6):
    t = t_(d)
    f = f1 + (f0 - f1) * np.exp(-t * 5)
    return norm(np.tanh(1.8 * osc(f, d) * env(d, 0.004, tau)))


def shing(d=1.1):
    t = t_(d)
    x = sum(a * osc(f * (1 + 0.002 * np.sin(2 * np.pi * 6 * t)), d) * np.exp(-t / tau)
            for f, a, tau in [(2093, 0.6, 0.5), (3322, 0.45, 0.35), (4890, 0.35, 0.25), (7040, 0.25, 0.15), (9400, 0.15, 0.09)])
    x += hp(noise(d), 6000) * env(d, 0.001, 0.05) * 0.4
    return norm(x * np.minimum(1, t / 0.002))


def squeak(d=0.14, f=2300):
    t = t_(d)
    fr = f * (1 + 0.12 * np.sin(2 * np.pi * 38 * t) + 0.15 * t / d)
    x = osc(fr, d) + 0.35 * osc(fr * 2, d) + 0.15 * osc(fr * 3, d)
    e = np.sin(np.pi * t / d) ** 0.6
    return norm(x * e)


def rubber_creak(d=0.32):
    t = t_(d)
    f = 160 + 60 * np.sin(2 * np.pi * 9 * t) + rng.standard_normal(len(t)).cumsum() * 0.3
    x = bp(osc(f, d, 'saw'), 200, 2200) * (0.6 + 0.4 * (np.sin(2 * np.pi * 31 * t) > 0))
    return norm(x * np.sin(np.pi * t / d) ** 0.8)


def pop(d=0.35):
    """rubber ball bursting: hard broadband crack + a low thwop"""
    t = t_(d)
    crack = hp(noise(d), 900, 2) * env(d, 0.0003, 0.012)
    thwop = osc(60 + 140 * np.exp(-t * 30), d) * env(d, 0.001, 0.06)
    return norm(np.tanh(2.5 * (crack * 1.2 + thwop)))


def wood_crack(d=0.6):
    out = np.zeros(int(d * SR))
    tt = 0.0
    while tt < d * 0.55:
        tt += rng.exponential(0.012) * (1 + tt * 8)
        s = int(tt * SR); n = int(0.03 * SR)
        if s + n >= len(out): break
        f = rng.uniform(700, 3200)
        k = osc(f, 0.03) * env(0.03, 0.0002, rng.uniform(0.003, 0.01)) + hp(noise(0.03), 1500) * env(0.03, 0.0002, 0.002)
        out[s:s + n] += k * rng.uniform(0.4, 1.0) * np.exp(-tt * 3)
    crunch = bp(noise(d), 250, 2500) * env(d, 0.001, 0.09) * (0.5 + 0.5 * (rng.random(int(d * SR)) > 0.6))
    return norm(out + crunch * 0.8)


def knock(f, tau=0.03):
    d = tau * 6
    t = t_(d)
    x = osc(f, d) * env(d, 0.0005, tau) + 0.5 * osc(f * 2.3, d) * env(d, 0.0005, tau * 0.6)
    x += bp(noise(d), 600, 4000) * env(d, 0.0003, 0.004) * 0.8
    return x


def ooh(d=1.6, n=26):
    """crowd 'ooh': many glottal voices through 'oo/oh' formants, sliding down"""
    t = t_(d)
    out = np.zeros(len(t))
    for _ in range(n):
        p = rng.uniform(110, 280)
        start = rng.uniform(0, 0.15)
        f = p * (1.08 - 0.12 * t / d) * (1 + 0.012 * np.sin(2 * np.pi * rng.uniform(4, 6) * t + rng.uniform(0, 6)))
        v = osc(f, d, 'saw')
        v = bp(v, 280, 420) * 1.0 + bp(v, 700, 950) * 0.6 + bp(v, 2300, 2900) * 0.08
        e = np.clip((t - start) / 0.25, 0, 1) * np.exp(-np.clip(t - start - 0.3, 0, None) / 0.6)
        out += v * e * rng.uniform(0.5, 1.0)
    return norm(lp(out, 3500))


def murmur(d, voices=18):
    """indistinct crowd talk: syllable-modulated formant noise"""
    t = t_(d)
    out = np.zeros(len(t))
    for _ in range(voices):
        fc = rng.uniform(400, 1400)
        syl = (np.sin(2 * np.pi * rng.uniform(2.5, 5.5) * t + rng.uniform(0, 6)) * 0.5 + 0.5) ** 2
        gate = (np.sin(2 * np.pi * rng.uniform(0.2, 0.5) * t + rng.uniform(0, 6)) > -0.2).astype(float)
        out += bp(noise(d), fc * 0.7, fc * 1.4) * syl * lp(gate, 4)
    return norm(lp(out, 2600))


def heartbeat_one():
    out = np.zeros(int(0.6 * SR))
    for off, a in ((0, 1.0), (0.2, 0.65)):
        tt = t_(0.3)
        b = osc(48 + 30 * np.exp(-tt * 30), 0.3) * env(0.3, 0.004, 0.08) * a
        s = int(off * SR); out[s:s + len(b)] += b
    return norm(lp(np.tanh(1.5 * out), 260))


def blip2():
    """anime 'surprise' blip: two quick bell-ish notes going up"""
    out = np.zeros(int(0.5 * SR))
    for k, f in enumerate((1318.5, 1975.5)):
        d = 0.3; tt = t_(d)
        b = (osc(f, d) + 0.3 * osc(f * 2.01, d)) * env(d, 0.002, 0.07)
        s = int(k * 0.075 * SR); out[s:s + len(b)] += b
    return norm(out)


def gulp(d=0.16):
    t = t_(d)
    f = 260 - 120 * np.sin(np.pi * t / d)
    return norm(osc(f, d) * np.sin(np.pi * t / d) ** 2 + lp(noise(d), 900) * env(d, 0.001, 0.01) * 0.3)


def paper_flutter(d=0.95):
    t = t_(d)
    am = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (15 - 5 * t / d) * t))
    x = bp(noise(d), 1800, 7000) * lp(am, 60) * (1 - t / d) ** 0.7
    return norm(x)


def paper_tap(d=0.08):
    return norm(lp(noise(d), 2600) * env(d, 0.0005, 0.012))


def bell(f, d=1.4):
    t = t_(d)
    x = osc(f, d) * np.exp(-t / 0.7) + 0.4 * osc(f * 2.76, d) * np.exp(-t / 0.25) + 0.15 * osc(f * 5.4, d) * np.exp(-t / 0.1)
    return x * np.minimum(1, t / 0.002)


def braam(d=1.4, root=73.42):
    t = t_(d)
    x = np.zeros(len(t))
    for mul in (1.0, 1.5, 2.0):
        for det in (-0.4, 0.0, 0.45):
            x += osc(root * mul * (1 + det / 100), d, 'saw') * (1.0 if mul < 2 else 0.5)
    cut = 250 + 1500 * np.exp(-t / 0.35)
    y = np.zeros_like(x); step = int(0.01 * SR)
    for s in range(0, len(x), step):                 # sweep the low-pass down in blocks
        y[s:s + step] = lp(x[max(0, s - 2000):s + step], cut[s], 2)[-len(x[s:s + step]):]
    e = np.minimum(1, t / 0.04) * np.exp(-t / 0.9)
    return norm(np.tanh(1.4 * y) * e)


def riser(d, f0=300, f1=3000):
    t = t_(d)
    fc = f0 * (f1 / f0) ** (t / d)
    x = svf(noise(d), fc, 2.0) + 0.3 * osc(fc * 0.25, d)
    return norm(x * (t / d) ** 2.2)


def drone(d, freqs):
    t = t_(d)
    x = sum(lp(osc(f, d, 'saw'), 420, 2) * 0.5 + osc(f, d) for f in freqs)
    x *= 0.75 + 0.25 * np.sin(2 * np.pi * 2.3 * t)
    return norm(x * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.3).clip(0, 1))


# ------------------------------------------------------------------------------------------------ timeline
BEAT = 60 / 140

# crowd: murmur under shots 1-4, silent at the impact, "ooh" after, quieter murmur to the end
mur = murmur(DUR)
mg = np.ones(N) * 0.14
tt = np.arange(N) / SR
mg *= np.where(tt < T_HIT - 0.25, 1, np.where(tt < 6.3, 0.0, np.clip((tt - 6.3) / 0.8, 0, 1) * 0.55))
place(mur * mg, 0.0, 1.0, 0.0, 0.25)
place(ooh(1.7), 5.85, 0.18, -0.1, 0.5)

# shot 1: the ball flies at the camera and past it
place(whoosh_pass(1.05, 0.9), 0.0, 1.0, 0.15, 0.3)
place(sub_drop(1.0, 90, 38, 0.3), 0.0, 0.3)
place(tom(), 0.0, 0.3, 0.0, 0.35)
place(lp(noise(1.0), 220) * np.clip(t_(1.0) / 0.9, 0, 1) ** 2, 0.0, 0.5, 0.0)          # rumble of the ball coming in
place(whoosh(0.3, 2500, 600, 1.0), 0.93, 0.22, -0.4, 0.2)

# music: drive from the first cut to the impact
cuts = [1.0, 2.45, 3.95]
for c in cuts: place(tom(), c, 0.4, 0.0, 0.35)
place(sub_drop(1.2, 80, 38, 0.4), 1.0, 0.25)
k_times = [1.0 + i * BEAT for i in range(int((4.4 - 1.0) / BEAT) + 1)] + [4.43 + i * BEAT / 2 for i in range(2)]
k_times += [4.43 + BEAT + i * BEAT / 4 for i in range(3)]
kk = kick()
for kt in k_times:
    if kt < 5.05: place(kk, kt, 0.32)
# bass: 8ths, D - Bb - A, ducked after each kick
notes = [(1.0, 2.45, 73.42), (2.45, 3.95, 58.27), (3.95, 5.08, 55.0)]
bass = np.zeros(N)
for a, b, f in notes:
    x = a
    while x < b - 0.01:
        d = min(BEAT / 2, b - x)
        v = bass_note(f if int(round((x - a) / (BEAT / 2))) % 4 != 3 else f * 2, d)
        s = int(x * SR); bass[s:s + len(v)] += v
        x += BEAT / 2
duck = np.ones(N)
for kt in k_times:
    s = int(kt * SR); n = int(0.12 * SR)
    if s < N: duck[s:s + n] = np.minimum(duck[s:s + n], 0.35 + 0.65 * np.arange(len(duck[s:s + n])) / n)
place(bass * duck, 0.0, 0.18, 0.0, 0.1)
hh = hat()
x = 2.45
while x < 5.05:
    place(hh, x, 0.07 if int(round((x - 2.45) / (BEAT / 4))) % 2 else 0.12, 0.35)
    x += BEAT / 4

# shot 2: the ball squeezed in Brick's hand; shot 3: sneaker squeaks and the throw
place(rubber_creak(), 1.35, 0.12, -0.2)
place(squeak(0.12, 2400), 2.62, 0.08, -0.5, 0.3)
place(squeak(0.16, 2050), 3.35, 0.1, -0.45, 0.3)
place(whoosh(0.5, 1800, 350, 1.3), 3.62, 0.45, -0.3, 0.3)
# shot 4: Theo's glare
place(shing(), 3.95, 0.22, 0.1, 0.4)
place(sub_drop(1.3, 70, 34, 0.5), 3.95, 0.35)
# shot 5: slow-motion approach, suck-in, IMPACT
place(riser(0.95, 200, 2600), T_HIT - 0.95, 0.28, 0.0, 0.2)
place(whoosh_pass(0.42, 0.37, 120, 900, 0.2), T_HIT - 0.37, 0.5, -0.2, 0.2)
place(sub_drop(1.8, 115, 32, 0.42), T_HIT, 1.0, 0.0, 0.35)
place(pop(), T_HIT, 0.85, 0.05, 0.6)
place(wood_crack(), T_HIT + 0.012, 0.6, 0.0, 0.5)
place(lp(noise(1.2), 500) * env(1.2, 0.05, 0.35), T_HIT, 0.25, 0.0, 0.4)          # dust rush
for i in range(46):                                                                    # debris rain
    dt = 0.12 + rng.gamma(1.6, 0.22)
    if dt > 1.4: continue
    place(knock(rng.uniform(380, 1500), rng.uniform(0.015, 0.04)), T_HIT + dt, 0.25 * np.exp(-dt * 1.4) * rng.uniform(0.4, 1), rng.uniform(-0.8, 0.8), 0.4)
for dt in (0.55, 0.78, 0.92):
    place(knock(rng.uniform(160, 260), 0.06), T_HIT + dt, 0.22, rng.uniform(-0.5, 0.5), 0.4)
ring = osc(3300, 1.6) * np.exp(-t_(1.6) / 0.6) * np.minimum(1, t_(1.6) / 0.05)
place(ring, T_HIT + 0.05, 0.03, 0.0)
# shot 6: Brick's fear
place(drone(1.6, [73.42, 103.83]), 6.45, 0.11, 0.0, 0.3)
place(heartbeat_one(), 6.58, 0.5)
place(blip2(), 6.98, 0.16, 0.2, 0.3)
place(heartbeat_one(), 7.3, 0.55)
place(gulp(), 7.62, 0.16, 0.0)
# shot 7: the ticket falls and lands; reveal
place(paper_flutter(), 8.0, 0.1, 0.25, 0.2)
place(paper_tap(), 8.93, 0.18, 0.1, 0.2)
for k, f in enumerate((587.33, 440.0, 698.46, 659.26)):
    place(bell(f), 8.08 + k * BEAT, 0.09, (-0.3, 0.3, -0.15, 0.15)[k], 0.5)
place(braam(), 9.5, 0.5, 0.0, 0.35)
place(sub_drop(1.0, 90, 36, 0.45), 9.5, 0.5)
place(bell(293.66, 1.0) * 0.6 + bell(440.0, 1.0) * 0.4, 9.5, 0.1, 0.0, 0.5)

# ------------------------------------------------------------------------------------------------ gym reverb + bus
ir_t = t_(1.5)
ir = np.stack([lp(rng.standard_normal(len(ir_t)), 5000) * np.exp(-ir_t / 0.32) for _ in range(2)])
ir[:, :int(0.018 * SR)] = 0
mix = dry + np.stack([fftconvolve(wet[c], ir[c])[:N] for c in range(2)]) * 0.12
mix = np.tanh(mix * 1.1) / 1.1                    # soft clip the bus
fade = np.minimum(1, (DUR - tt) / 0.2)
mix *= fade
mix = mix / np.abs(mix).max() * 0.9
out = sys.argv[1] if len(sys.argv) > 1 else 'build/sfx.wav'
wavfile.write(out, SR, mix.T.astype(np.float32))
print('wrote', out)
