"""Sounds of the drawn look (films made with engine/mk): blows with weight, big explosions, wood, metal, wind, a crowd that gasps.
Everything is synthesized, as in sound.py, whose building blocks are used here. Each function returns mono or stereo at unit-ish level.

    import mk_sfx as X;  X.punch(big=1.2, seed=3);  X.boom2(3.0);  X.woodcrash(1.4)
"""
import numpy as np
from scipy import signal
import sound as S
from sound import SR, T, bp, decay, fade, glide, hp, lp, mtof, noise, norm, ns, pan, reverb, rng, saw, sq, stereo, sweep


def sat(x, k=2.0): return np.tanh(x * k) / np.tanh(k)                        # soft clipping: louder and thicker, never over 1
def put(buf, x, t0, g=1.0):                                                 # mono into mono, stereo into stereo
    i = ns(t0)
    if i >= len(buf): return buf
    n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * g; return buf
def soft(x, a=0.0006): n = ns(a); x[:n] *= np.linspace(0, 1, n); return x


# ---- blows -----------------------------------------------------------------------------------------------------------------------
def punch(big=1.0, seed=1, pitch=1.0, crack=1.0, **_):
    """A fist that lands: a click, a smack, the flesh behind it, a body that drops an octave and a half, and air pushed out under it."""
    d = 0.9; t = T(d)
    body = np.sin(glide(185 * pitch, 50 * pitch, d, 0.22)) * np.exp(-t / 0.095)
    flesh = bp(noise(d, seed + 2), 170, 820) * np.exp(-t / 0.05) * 1.5
    smack = bp(noise(d, seed), 800, 4200) * np.exp(-t / 0.02) * 1.5 * crack
    click = hp(noise(d, seed + 1), 4500) * np.exp(-t / 0.005) * crack
    x = sat(body * 1.25 + flesh + smack + click, 1.7) * 0.8
    x += np.sin(glide(72, 33, d, 0.55)) * np.exp(-t / (0.13 + 0.12 * big)) * 0.95 * big
    return soft(x)

def boom2(d=3.4, seed=11, big=1.0, sharp=1.0, **_):
    """An explosion that is felt: a crack, a sub that falls from 62 to 24 Hz, a wide body of noise that darkens, grit raining after it."""
    t = T(d); out = np.zeros((len(t), 2))
    sub = np.sin(glide(64, 23, d, 0.45)) * np.exp(-t / (d * 0.3)) + 0.55 * np.sin(glide(118, 40, d, 0.35)) * np.exp(-t / (d * 0.12))
    core = sat(sub * 1.5 * big, 1.5)
    for k in range(2):
        q = noise(d, seed + 10 * k)
        dark = lp(q, 170) * np.exp(-t / (d * 0.34)) * 2.6; mid = bp(q, 140, 900) * np.exp(-t / (d * 0.13)) * 1.7; air = bp(q, 900, 5200) * np.exp(-t / (d * 0.045)) * 1.3 * sharp
        snap = hp(q, 3000) * np.exp(-t / 0.012) * 1.6 * sharp
        out[:, k] = core * 1.1 + sat(dark + mid + air + snap, 1.5) * 0.9
    r = rng(seed + 5)
    for _k in range(int(d * 26)):                                           # stones and splinters coming down
        t0 = 0.12 + (d - 0.4) * r.random() ** 1.7; dd = r.uniform(0.01, 0.05); f = r.uniform(300, 2600); y = bp(r.standard_normal(ns(dd)), f, f * 2.2) * decay(dd, dd / 4) * r.uniform(0.05, 0.32) * np.exp(-t0 / (d * 0.5)); put(out, pan(y, r.uniform(-0.8, 0.8)), t0)
    return out * np.minimum(1, t / 0.0008)[:, None]

def slam(seed=21, **_):                                                     # a word that lands on the picture: a drum the size of a room and a sheet of iron
    d = 1.6; t = T(d); x = punch(1.4, seed, 0.75, 0.7); y = np.zeros(len(t)); put(y, x, 0)
    iron = sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / u) for f, a, u, p in ((196, 0.5, 0.35, 0), (311, 0.4, 0.28, 1), (523, 0.3, 0.2, 2), (831, 0.2, 0.14, 3), (1327, 0.13, 0.1, 4)))
    return reverb(y + iron * 0.35 + lp(noise(d, seed + 3), 240) * np.exp(-t / 0.3) * 1.2, 1.4, 0.22)

def swing(d=0.3, seed=31, f0=420, f1=3000, low=0.6, **_):                    # an arm through the air: the noise climbs, a low push under it
    u = np.linspace(0, 1, ns(d)); x = sweep(noise(d, seed), f0, f1, 1.3) * np.hanning(ns(d)) ** 1.2 * (0.4 + 0.6 * u)
    return x + low * lp(noise(d, seed + 1), 260) * np.hanning(ns(d)) ** 1.5 * 1.6

def flyby(d=0.7, seed=33, at=0.45, f=900, **_):                              # something big goes past: loud in the middle, the pitch falls as it leaves
    n = ns(d); u = np.linspace(0, 1, n); e = np.exp(-((u - at) / 0.16) ** 2); fc = f * (1.5 - 0.9 / (1 + np.exp(-(u - at) * 26)))
    q = noise(d, seed); lo, hi = bp(q, f * 0.45, f * 1.0), bp(q, f * 1.0, f * 2.6); w = np.clip((fc - f * 0.6) / (0.9 * f), 0, 1)
    x = (lo * (1 - w) + hi * w) * e + lp(q, 200) * e * 1.4 + 0.25 * np.sin(2 * np.pi * np.cumsum(fc * 0.32) / SR) * e
    a = (np.clip((u - at) * 3.2, -0.95, 0.95) + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)

def suck(d=0.45, seed=37, **_):                                             # the air runs in before the bang: noise and a tone swelling to a stop
    n = ns(d); u = np.linspace(0, 1, n); x = sweep(noise(d, seed), 260, 7000, 1.5) * u ** 2.6 * 1.4 + 0.35 * np.sin(glide(60, 420, d, 2.2)) * u ** 2; return fade(x, 0.005, 0.003)


# ---- wood, iron, cloth, chalk ----------------------------------------------------------------------------------------------------
def crack(seed=41, f=900, **_):                                              # one board that breaks
    d = 0.16; r = rng(seed); x = np.zeros(ns(d))
    for i in range(5): dd = r.uniform(0.008, 0.03); y = bp(r.standard_normal(ns(dd)), f * r.uniform(0.6, 1.2), f * r.uniform(2.5, 5)) * decay(dd, dd / 5); put(x, y, r.uniform(0, 0.06) * i / 4, r.uniform(0.5, 1))
    t = T(d); return sat(x * 1.6 + sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t / 0.018) * g for m, g in ((0.42, 0.8), (1.0, 0.5), (1.73, 0.3))) * 0.8, 1.5)

def woodcrash(d=1.6, seed=43, n=46, low=1.0, glassy=0.0, **_):               # a wall of boards goes: a thump, cracks thick at first, planks falling after
    r = rng(seed); t = T(d); out = np.zeros((len(t), 2)); out += pan(sat(np.sin(glide(120, 42, d, 0.3)) * np.exp(-t / 0.16) * 1.4 + bp(noise(d, seed), 200, 1500) * np.exp(-t / 0.09) * 1.6, 1.5) * low, 0)
    for i in range(n):
        t0 = (d - 0.25) * r.random() ** 2.4; put(out, pan(crack(seed * 7 + i, r.uniform(420, 1500)), r.uniform(-0.85, 0.85)), t0, r.uniform(0.25, 0.85) * np.exp(-t0 / (d * 0.55)))
    if glassy: g = S.glass(min(d, 1.4), seed + 3); put(out, pan(g, 0.25), 0.02, 0.8 * glassy); put(out, pan(hp(noise(0.3, seed + 4), 4200) * decay(0.3, 0.06), -0.2), 0.0, 0.7 * glassy)
    return out * np.minimum(1, t / 0.001)[:, None]

def groan(d=1.1, seed=47, f0=24, f1=62, **_):                                # iron that bends: it sticks and slips, faster and faster, through its own ring
    n = ns(d); u = np.linspace(0, 1, n); rate = f0 + (f1 - f0) * u ** 1.4 + 6 * np.sin(2 * np.pi * 2.3 * u); ph = np.cumsum(rate) / SR; r = rng(seed)
    imp = np.zeros(n); k = np.flatnonzero(np.diff(np.floor(ph)) > 0); imp[k] = r.uniform(0.5, 1, len(k)); x = np.zeros(n)
    for f, q, g in ((236, 26, 1.0), (411, 30, 0.9), (873, 34, 0.6), (1310, 36, 0.5), (2240, 40, 0.3), (3170, 44, 0.16)):
        b, a = signal.iirpeak(f, q, fs=SR); x += signal.lfilter(b, a, imp) * g * 18
    x = sat(x * (0.35 + 0.65 * u), 1.4) + 0.3 * lp(saw(2 * np.pi * np.cumsum(rate * 2) / SR), 700) * (0.3 + 0.7 * u); return fade(norm(x), 0.05, 0.03)

def ping(f=1870, d=1.3, **_):                                                # iron let go: a clean ring with a slow beat in it
    t = T(d); return soft(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / u) for m, a, u in ((1, 1, 0.4), (1.004, 0.7, 0.4), (2.41, 0.4, 0.18), (4.1, 0.2, 0.08))), 0.001)

def knuckles(seed=53, **_):                                                 # a hand that closes: four small joints
    r = rng(seed); x = np.zeros(ns(0.34))
    for i in range(5): dd = 0.012; y = bp(r.standard_normal(ns(dd)), 1300, 5200) * decay(dd, 0.0024) + np.sin(2 * np.pi * r.uniform(480, 760) * T(dd)) * decay(dd, 0.004); put(x, y, 0.045 * i + r.uniform(0, 0.02), r.uniform(0.5, 1))
    return x
def leather(d=0.4, seed=57, **_):                                           # skin and bandage under load, creaking
    n = ns(d); u = np.linspace(0, 1, n); r = rng(seed); ph = np.cumsum(70 + 60 * u + 25 * np.sin(2 * np.pi * 3 * u)) / SR; imp = np.zeros(n); k = np.flatnonzero(np.diff(np.floor(ph)) > 0); imp[k] = r.uniform(0.3, 1, len(k)); return fade(norm(bp(imp, 500, 2600)) * (0.3 + 0.7 * u), 0.02, 0.05)
def cloth(d=0.3, seed=59, **_): return bp(noise(d, seed), 900, 5200) * np.abs(lp(noise(d, seed + 1), 24)) * 9 * np.hanning(ns(d))
def chalk(d=0.24, seed=61, **_):                                            # a stroke of chalk on slate
    t = T(d); return (bp(noise(d, seed), 2200, 7800) * (0.55 + 0.45 * np.sin(2 * np.pi * 73 * t)) + 0.16 * np.sin(2 * np.pi * 3150 * t + 3 * np.sin(2 * np.pi * 41 * t))) * np.minimum(1, t / 0.008) * np.minimum(1, (d - t) / 0.03)
def flap(**_):                                                              # a board turned over
    x = np.zeros(ns(0.4)); put(x, crack(67, 640), 0); put(x, S.thud(), 0.012, 0.9); return x
def gulp(**_):
    x = np.zeros(ns(0.32)); a = np.sin(glide(320, 130, 0.075, 0.7)) * np.hanning(ns(0.075)); b = np.sin(glide(150, 390, 0.07, 0.8)) * np.hanning(ns(0.07)); put(x, a, 0.0, 0.9); put(x, b, 0.11, 1.0); put(x, bp(noise(0.03, 71), 700, 2600) * decay(0.03, 0.006), 0.172, 0.25); return lp(x, 1900)
def pop(f=700, seed=73, **_): return soft(np.sin(glide(f, f * 0.45, 0.09, 0.5)) * decay(0.09, 0.022) + bp(noise(0.09, seed), 900, 4200) * decay(0.09, 0.007) * 0.8)       # an arrow that sticks
def wings(d=2.2, seed=163, n=14, **_):                                       # a flock that takes off: soft claps of feathers, each bird at its own beat, farther and farther
    r = rng(seed); y = np.zeros((ns(d + 0.2), 2))
    for i in range(n):
        t = 0.9 * r.random() ** 2; f = r.uniform(9, 13); p = r.uniform(-0.8, 0.8); g = r.uniform(0.4, 1.0); lo = r.uniform(420, 900)
        while t < d:
            m = ns(0.05); b = bp(noise(0.05, seed + int(t * 997) + i * 31), lo, lo * 5) * np.hanning(m) ** 2 * g * max(0.0, 1 - t / d) ** 1.4
            k = ns(t); y[k:k + m] += pan(b, p)[: len(y) - k]; t += (1 / f) * r.uniform(0.9, 1.1)
    return norm(y)
def drip(seed=79, **_): return np.sin(glide(900, 2100, 0.06, 0.5)) * decay(0.06, 0.016)
def pant(d=0.5, seed=83, out=True, **_): u = np.linspace(0, 1, ns(d)); return bp(noise(d, seed), 420 if out else 900, 2300 if out else 3800) * np.sin(np.pi * u) ** 1.4 * (1.0 if out else 0.6)


# ---- air, dread, light ---------------------------------------------------------------------------------------------------------------
def wind(d, seed=89, f=520, gust=0.5, **_):                                  # wind high over a town
    t = T(d); out = np.stack([bp(noise(d, seed + k), f * 0.5, f * 2.2) * (1 + gust * np.sin(2 * np.pi * (0.33 + 0.1 * k) * t + k) + 0.3 * lp(noise(d, seed + 7 + k), 1.5) * 20) for k in range(2)], 1)
    return S.bed(d, 0.3, 0.3)(out)
def rush(d, seed=97, **_):                                                   # the wind in the ears of somebody who was thrown
    t = T(d); out = np.stack([bp(noise(d, seed + k), 300, 3400) + 0.7 * lp(noise(d, seed + 3 + k), 160) * 1.5 for k in range(2)], 1); return S.bed(d, 0.06, 0.3)(out * (0.8 + 0.2 * np.sin(2 * np.pi * 7.3 * t))[:, None])
def quake(d, seed=101, **_):                                                 # the floor hums, then shakes: a rumble that grows, boards rattling on it
    n = ns(d); u = np.linspace(0, 1, n); t = T(d); r = rng(seed); x = lp(noise(d, seed), 90) * 4.2 + 0.7 * np.sin(2 * np.pi * 33 * t + 1.5 * np.sin(2 * np.pi * 0.7 * t)) + 0.35 * np.sin(2 * np.pi * 49.5 * t); x = sat(x * (0.25 + 1.2 * u ** 1.5), 1.2); out = np.stack([x, x], 1)
    for _k in range(int(d * 22)):
        t0 = d * r.random() ** 0.6; y = crack(seed + _k, r.uniform(300, 900)) if r.random() < 0.3 else bp(r.standard_normal(ns(0.02)), 500, 2600) * decay(0.02, 0.004); put(out, pan(y, r.uniform(-0.8, 0.8)), t0, r.uniform(0.03, 0.16) * (0.2 + t0 / d))
    return out * np.minimum(1, t / 0.4)[:, None]
def shimmer(d=1.4, n=74, seed=103, **_):                                     # a light that wakes: glass notes over a warm swell
    t = T(d); u = t / d; x = sum(np.sin(2 * np.pi * mtof(n + k) * t * (1 + 0.002 * np.sin(2 * np.pi * 5 * t + k))) * np.exp(-t / (d * 0.4)) * g for k, g in ((0, 1), (7, 0.7), (12, 0.6), (19, 0.35)))
    x += 1.6 * np.sin(2 * np.pi * mtof(n - 36) * t) * np.sin(np.pi * np.minimum(1, u * 1.2)) ** 1.5 + hp(noise(d, seed), 5200) * np.exp(-t / 0.05) * 0.5; return reverb(soft(norm(x), 0.006), 1.6, 0.35)
def ringing(d=1.4, f=1420, **_): t = T(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 1.0035 * t) + 0.12 * np.sin(2 * np.pi * f * 2 * t)) * np.minimum(1, t / 0.12) * np.exp(-t / (d * 0.42)) * np.clip((d - t) / 0.2, 0, 1)      # what is left in the ears
def timestop(**_):                                                          # time stops: everything runs down, a bell of ice hangs in the air
    d = 1.5; t = T(d); down = lp(saw(glide(340, 26, 0.55, 0.5)), 1500) * np.linspace(1, 0, ns(0.55)) ** 0.7; x = np.zeros(len(t)); put(x, down, 0, 0.8); put(x, sweep(noise(0.6, 107), 5200, 260, 1.4) * np.linspace(1, 0, ns(0.6)), 0, 1.1); put(x, np.sin(glide(70, 30, 1.2, 0.6)) * decay(1.2, 0.4), 0.03, 0.8)
    ice = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / u) * g for f, u, g in ((2637, 0.6, 0.28), (3951, 0.45, 0.2), (5274, 0.3, 0.12))); return reverb(x + ice, 2.0, 0.4)


# ---- people --------------------------------------------------------------------------------------------------------------------------------
def ooh(d=0.7, seed=113, n=16, f=(150, 330), up=0.0, v=(520, 980), **_):       # a crowd that feels the blow: many throats on one vowel, falling
    r = rng(seed); t = T(d); u = t / d; out = np.zeros((len(t), 2))
    for i in range(n):
        f0 = r.uniform(*f) * (1.7 if r.random() < 0.4 else 1.0); s = r.uniform(0, 0.09); e = np.clip((t - s) / 0.05, 0, 1) * np.clip((d - t) / (d * 0.55), 0, 1) ** 1.3; ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.12 * up * u - 0.16 * (1 - up) * u + 0.012 * np.sin(2 * np.pi * r.uniform(4, 7) * t + i))) / SR; src = saw(ph) + 0.5 * r.standard_normal(len(t)) * 0.4
        k = r.uniform(0.9, 1.12); y = bp(src, v[0] * k * 0.75, v[0] * k * 1.25) + 0.7 * bp(src, v[1] * k * 0.85, v[1] * k * 1.15) + 0.1 * bp(src, 2300, 3300); out += pan(y * e * r.uniform(0.4, 1), r.uniform(-0.9, 0.9))
    return out
def scream(d=1.2, seed=127, n=12, **_): return ooh(d, seed, n, (330, 620), 0.6, (820, 1250)) + 0.4 * np.stack([bp(noise(d, seed + k), 900, 3200) * np.exp(-T(d) / (d * 0.4)) for k in range(2)], 1)
