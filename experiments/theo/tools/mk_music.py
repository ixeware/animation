#!/usr/bin/env python3
"""The band of the drawn episodes: instruments and moods for a score that is laid on the times of the film.

    import mk_music as M; M.tune(240)                 # what is written as D4 sounds at 240 Hz: the whole film stands in the key of the mains hum
    B = M.Band(a, z)                                  # one stretch of film with its own buffer; every time given to it is a time of the film
    B.battle(a, z, 160, M.EPIC, melody=M.THEME4)      # a mood; B.hit(t), B.rise(a, t), B.cut(t) for the blows inside it
    out = B.done(rms=-25, room=(1.5, .16))            # (samples, 2), as loud as asked

Moods: dread, air, trem, sly, pulse, battle, metal, montage, lofi, march, waltz, western, heist, chase, clockwork, box, felt, choir, strings, low.
All notes are written in D minor (62 = D4). Nothing is sampled: numpy and scipy only.
"""
import sys
from pathlib import Path
import numpy as np
from scipy import signal
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sound as S
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, ns, pan, reverb, rng, saw, sq, stereo


def tune(d4=240.0): S.mtof = lambda n: d4 * 2 ** ((n - 62) / 12); S.__dict__.get('_SP', {}).clear(); _P.clear(); _N.clear()
f_ = lambda n: S.mtof(n)
_P, _N = {}, {}
def memo(fn):
    def g(*a, **k):
        key = (fn.__name__, a, tuple(sorted(k.items())))
        if key not in _N: _N[key] = fn(*a, **k)
        return _N[key]
    return g

# ---- the tune of the film: a lullaby. A fourth up, then steps down; in brass the same notes are a call ---------------------------------------------
A3 = [(69, 2), (74, 1), (72, 2), (70, 1), (69, 2), (65, 1), (69, 3)]; B3 = [(67, 2), (70, 1), (69, 2), (65, 1), (64, 2), (62, 1), (64, 3)]
C3 = [(69, 2), (74, 1), (72, 2), (70, 1), (69, 2), (65, 1), (70, 3)]; D3 = [(67, 2), (64, 1), (65, 2), (61, 1), (62, 3), (62, 3)]
LULLABY = A3 + B3 + C3 + D3                                                                                   # sixteen bars of three
THEME4 = [(69, 1), (74, 2), (72, .5), (70, .5), (69, 3), (65, 1), (67, 1), (70, 2), (69, .5), (67, .5), (69, 4), (69, 1), (74, 2), (76, .5), (77, .5), (76, 3), (72, 1), (74, 1.5), (72, .5), (70, 1), (67, 1), (69, 4)]   # eight bars of four
up = lambda mel, k: [(n + k if n else n, d) for n, d in mel]
MAJ = {65: 66, 70: 71, 72: 73, 77: 78, 60: 61, 58: 59, 53: 54, 82: 83, 84: 85, 89: 90}
major = lambda mel: [(MAJ.get(n, n), d) for n, d in mel]
beats = lambda mel: sum(d for _, d in mel)

# ---- chords: (root, kind). A voicing sits around the middle of the keyboard ----------------------------------------------------------------------------
KIND = {'m': (0, 3, 7), 'M': (0, 4, 7), '5': (0, 7, 12), 'd': (0, 3, 6), 's': (0, 5, 7), 'm7': (0, 3, 7, 10), 'M7': (0, 4, 7, 11), '7': (0, 4, 7, 10), 'a': (0, 4, 8), '9': (0, 3, 7, 14)}
def voicing(r, k, lo=55): out = sorted({lo + (r + i - lo) % 12 for i in KIND[k]}); return tuple(out)
EPIC = [(38, 'm'), (34, 'M'), (41, 'M'), (36, 'M')]; GRIM = [(38, 'm'), (34, 'M'), (31, 'm'), (33, 'M')]; TIGHT = [(38, 'm'), (38, 'm'), (39, 'M'), (37, 'd')]; WALK = [(38, 'm'), (36, 'M'), (34, 'M'), (33, 'M')]
SOFT = [(38, 'm7'), (34, 'M7'), (41, 'M'), (36, 'M')]; BRIGHT = [(38, 'M'), (33, 'M'), (35, 'm'), (31, 'M')]; HOPE = [(34, 'M'), (36, 'M'), (38, 'm'), (41, 'M')]; ONE = [(38, 'm')]; WAIT = [(38, 'm'), (31, 'm')]; WON = [(34, 'M'), (36, 'M'), (38, 'M'), (38, 'M')]
THIRD = {'m': 3, 'M': 4, 'm7': 3, 'M7': 4, '7': 4, 'd': 3, '5': 7, 's': 5, 'a': 4, '9': 3}


# ---- instruments -------------------------------------------------------------------------------------------------------------------------------------
@memo
def felt(n, d=2.4):                                                          # a piano with felt on the strings
    f = f_(n); t = T(d); x = np.zeros(len(t))
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 5200: break
        x += (1, .55, .32, .2, .12, .08, .05, .03)[k - 1] * (np.sin(2 * np.pi * fk * t) + 0.6 * np.sin(2 * np.pi * fk * 1.0012 * t + k)) * np.exp(-t / (1.9 * (220 / f) ** 0.35 / (1 + 0.45 * (k - 1))))
    x *= np.minimum(1, t / 0.005); h = lp(noise(0.03, 700 + n), 900) * decay(0.03, 0.006) * 0.5; x[:len(h)] += h; return fade(lp(x, 2600), 0, 0.12)
@memo
def box(n, d=1.8): f = f_(n); t = T(d); x = (np.sin(2 * np.pi * f * t + 0.9 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.08)) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / 0.05)) * np.exp(-t / 0.5) * np.minimum(1, t / 0.003); return fade(x, 0, 0.1)      # a music box
@memo
def epiano(n, d=1.4): f = f_(n); t = T(d); x = np.sin(2 * np.pi * f * t + 1.5 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.25)) + 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.12) + 0.12 * np.sin(2 * np.pi * 7 * f * t) * np.exp(-t / 0.03); return fade(x * np.exp(-t / 0.9) * np.minimum(1, t / 0.006) * (1 + 0.12 * np.sin(2 * np.pi * 4.6 * t)), 0, 0.15)
@memo
def pizz(n, d=0.5, seed=1): return S.pluck(f_(n), d, seed, 0.3) * decay(d, 0.1 if n > 50 else 0.16)
@memo
def upright(n, d=0.6): f = f_(n); t = T(d); x = (np.sin(2 * np.pi * f * t) + 0.55 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)) * np.exp(-t / 0.22) * np.minimum(1, t / 0.006); k = bp(noise(0.02, 31), 700, 3000) * decay(0.02, 0.004) * 0.12; x[:len(k)] += k; return fade(x, 0, 0.05)       # a double bass, plucked
@memo
def twang(n, d=1.6, seed=3): x = S.pluck(f_(n), d, seed, 0.75); t = T(d); y = x * (1 + 0.45 * np.sin(2 * np.pi * 5.6 * t)); return np.tanh(1.6 * lp(y, 3200)) * decay(d, 0.6)       # an electric guitar with a slow tremolo
@memo
def chug(n, d=0.16, tau=0.055, f=3400): t = T(d); x = sum(saw(2 * np.pi * f_(k) * t * (1 + e)) for k in (n, n + 7, n + 12) for e in (-0.003, 0.003)); y = np.tanh(3.2 * lp(x, 2400)) * decay(d, tau) * np.minimum(1, t / 0.003); return hp(lp(y, f), 80)      # a palm-muted fifth
def power(n, d, f=3000): t = T(d); x = sum(saw(2 * np.pi * f_(k) * t * (1 + e)) for k in (n, n + 7, n + 12) for e in (-0.004, 0.0, 0.004)); return fade(hp(lp(np.tanh(2.6 * lp(x, 2600)), f), 80), 0.004, 0.06)
@memo
def tuba(n, d=0.26): t = T(d); return lp((saw(2 * np.pi * f_(n) * t) + 0.6 * sq(2 * np.pi * f_(n) * t)) * decay(d, 0.12) * np.minimum(1, t / 0.012), 620)
@memo
def timp(n, d=1.1): f = f_(n); t = T(d); x = np.sin(2 * np.pi * (f * t + 0.6 * (1 - np.exp(-t / 0.03)))) + 0.5 * np.sin(2 * np.pi * 1.5 * f * t) * np.exp(-t / 0.2) + 0.3 * np.sin(2 * np.pi * 1.98 * f * t) * np.exp(-t / 0.15); y = x * np.exp(-t / 0.42) * np.minimum(1, t / 0.002); k = lp(noise(0.03, 41), 1500) * decay(0.03, 0.007); y[:len(k)] += k * 0.6; return y
@memo
def eight08(n, d=0.9): f = f_(n); t = T(d); return np.tanh(1.8 * np.sin(2 * np.pi * (f * t + 1.4 * (1 - np.exp(-t / 0.025)))) * np.exp(-t / 0.5)) * np.minimum(1, t / 0.002)
@memo
def lead(n, d=0.3, f=2400): t = T(d); return lp((saw(2 * np.pi * f_(n) * t) + saw(2 * np.pi * f_(n) * 1.007 * t)) * decay(d, 0.11) * np.minimum(1, t / 0.004), f)       # a plucked synthesizer
@memo
def flute(n, d, seed=5): t = T(d); v = 1 + 0.006 * np.sin(2 * np.pi * 5.1 * t) * np.clip(t / 0.3, 0, 1); ph = 2 * np.pi * np.cumsum(f_(n) * v * (1 - 0.03 * np.exp(-t / 0.05))) / SR; x = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph); br = bp(noise(d, seed), f_(n) * 0.9, min(f_(n) * 4, 9000)) * (0.1 + 0.35 * np.exp(-t / 0.05)); return fade(x + br, 0.03, min(0.12, d / 3))      # bamboo: more air than tone at the start
@memo
def whistler(n, d, n0=None): t = T(d); f1 = f_(n); f0 = f_(n0) if n0 else f1 * 0.97; f = f1 + (f0 - f1) * np.exp(-t / 0.035); ph = 2 * np.pi * np.cumsum(f * (1 + 0.007 * np.sin(2 * np.pi * 5.4 * t) * np.clip(t / 0.35, 0, 1))) / SR; return fade(np.sin(ph) + 0.05 * np.sin(2 * ph) + 0.05 * bp(noise(d, 77), f1 * 0.8, f1 * 1.3), 0.03, min(0.1, d / 3))
@memo
def cello(n, d, f=1500): t = T(d); v = 1 + 0.005 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.15) / 0.3, 0, 1); ph = 2 * np.pi * np.cumsum(f_(n) * v) / SR; x = saw(ph) + 0.4 * saw(ph * 1.0 + 0.7); y = lp(x, f) + 0.5 * bp(x, 380, 620); return fade(y, min(0.09, d / 3), min(0.14, d / 3))
def kick(): return S.drumkit()[0]
@memo
def kit(name, seed=1):
    k, s, h = S.drumkit()
    if name == 'kick': return k
    if name == 'snare': return s
    if name == 'hat': return h
    if name == 'open': return hp(noise(0.22, 225), 6800) * decay(0.22, 0.07)
    if name == 'clap': x = bp(noise(0.2, 231), 900, 4200); e = sum(np.where(T(0.2) >= o, np.exp(-(T(0.2) - o) / 0.007), 0) for o in (0, 0.011, 0.023)) + np.where(T(0.2) >= 0.03, np.exp(-(T(0.2) - 0.03) / 0.045), 0) * 0.8; return x * e
    if name == 'rim': return (np.sin(2 * np.pi * 820 * T(0.05)) * decay(0.05, 0.008) + bp(noise(0.05, 233), 1500, 5000) * decay(0.05, 0.004) * 0.5)
    if name == 'snap': return bp(noise(0.12, 237), 1500, 3600) * decay(0.12, 0.014) + 0.4 * np.sin(2 * np.pi * 1900 * T(0.12)) * decay(0.12, 0.01)
    if name == 'shaker': return bp(noise(0.07, 239 + seed), 5000, 11000) * np.hanning(ns(0.07))
    if name == 'brush': return bp(noise(0.2, 241 + seed), 1800, 8000) * np.hanning(ns(0.2)) ** 2
    if name == 'tom': return np.sin(glide(170, 88, 0.3, 0.5)) * decay(0.3, 0.09) + lp(noise(0.3, 243), 700) * decay(0.3, 0.02) * 0.4
    if name == 'wood': return np.sin(2 * np.pi * 980 * T(0.06)) * decay(0.06, 0.012) + 0.5 * np.sin(2 * np.pi * 1530 * T(0.06)) * decay(0.06, 0.008)
    if name == 'march': return bp(noise(0.12, 247 + seed), 1500, 7500) * decay(0.12, 0.028) + 0.5 * np.sin(glide(260, 200, 0.12)) * decay(0.12, 0.02)
    raise KeyError(name)
# many voices or many bows on one note: every overtone is a narrow band of noise, as wide as people are out of tune. One loop of 5.5 s for a note
FORM = {'a': ((700, 130, 1), (1150, 160, .55), (2700, 300, .22)), 'o': ((430, 110, 1), (820, 130, .4), (2600, 300, .07)), 'm': ((270, 110, 1), (1050, 250, .05), (2300, 400, .02)), 'u': ((330, 90, 1), (760, 150, .18), (2500, 300, .03))}
def ens(n, kind='a', cents=16):
    key = (round(n, 3), kind, cents)
    if key in _P: return _P[key]
    N = 2 ** 18; fr = np.fft.rfftfreq(N, 1 / SR); f = f_(n); mag = np.zeros(len(fr)); r = rng(int(n * 7) + len(kind) * 100 + ord(kind[0]))
    for k in range(1, int(9000 / f) + 1):
        fk = f * k; bw = max(0.35, fk * (2 ** (cents / 1200) - 1))
        if kind in FORM: a = sum(g / (1 + ((fk - c) / w) ** 2) for c, w, g in FORM[kind]) / k ** 0.35 + 0.004 / k
        elif kind == 'strings': a = 1 / k ** 1.15 * (1 / (1 + (fk / 3800) ** 4)) * (1 + 0.6 / (1 + ((fk - 480) / 200) ** 2))
        elif kind == 'dark': a = 1 / k ** 1.3 / (1 + (fk / 900) ** 3)
        elif kind == 'brass': a = 1 / k ** 0.8 / (1 + (fk / 1900) ** 4)
        else: raise KeyError(kind)
        i0, i1 = np.searchsorted(fr, (fk - 4 * bw, fk + 4 * bw)); mag[i0:i1 + 1] += a / np.sqrt(bw) * np.exp(-0.5 * ((fr[i0:i1 + 1] - fk) / bw) ** 2)
    x = np.stack([np.fft.irfft(mag * np.exp(2j * np.pi * r.random(len(fr))), N) for _ in range(2)], 1); x /= S.rms(x); _P[key] = x.astype(np.float32); return _P[key]
def held(n, kind, d, fi=0.12, fo=0.2, cents=16, at=0):                        # d seconds of it, from a place in the loop
    x = ens(n, kind, cents); i = np.arange(ns(d)) + int(at * 7919) % len(x); return fade(x[i % len(x)].astype(float), min(fi, d / 3), min(fo, d / 3))
def hummer(mel, beat, seed=1, low=False, vib=0.006, open_=0.0):              # one person humming a tune with the mouth closed; (note or None, beats)
    r = rng(900 + seed); d = beats(mel) * beat; n = ns(d); f = np.zeros(n); e = np.zeros(n); i = 0; last = None; det = 2 ** (r.normal(0, 9) / 1200) if seed > 1 else 1.0
    for k, (m, b) in enumerate(mel):
        j = min(n, i + ns(b * beat)); f1 = f_((m or last or 62) - (12 if low else 0)) * det; f0 = f_((last or m or 62) - (12 if low else 0)) * det; t = np.arange(j - i) / SR; f[i:j] = f1 + (f0 - f1) * np.exp(-t / 0.045)
        if m: e[i:j] = np.minimum(1, 0.55 + t / 0.12) * np.minimum(1, np.maximum(0.45, (j - i - np.arange(j - i)) / ns(0.1))); last = m
        i = j
    t = np.arange(n) / SR; kn = np.arange(0, d + 1, 0.4); dr = np.interp(t, kn, r.normal(0, 0.0022, len(kn))); v = vib * np.sin(2 * np.pi * (4.7 + 0.8 * r.random()) * t + r.random() * 6) * np.clip(np.sin(2 * np.pi * 0.21 * t + seed) * 0.5 + 0.6, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * (1 + v + dr)) / SR; x = np.zeros(n); fm = float(np.median(f)); sh = 0.86 + 0.28 * r.random()
    for k in range(1, 15):
        fk = fm * k; a = 1 / (1 + ((fk - 270 * sh) / 140) ** 2) + (0.05 + 0.5 * open_) / (1 + ((fk - 900 * sh) / 200) ** 2) + (0.02 + 0.12 * open_) / (1 + ((fk - 2400 * sh) / 350) ** 2)
        x += a / k ** 0.3 * np.sin(k * ph + 0.3 * k)
    br = bp(noise(d, 950 + seed)[:n], 300, 2600) * 0.018; e = signal.sosfiltfilt(S.sos('low', 9), e); return fade((x + br) * np.clip(e, 0, 1), 0.05, 0.15)


@memo
def accordion(n, d, f=3600):                                                 # two reeds that do not quite agree: a street in Paris
    t = T(d); x = 0
    for c, g in ((0, 1), (13, .8), (-11, .6)): p = 2 * np.pi * f_(n) * 2 ** (c / 1200) * t; x = x + g * (0.6 * saw(p) + 0.5 * sq(p, 0.35))
    return fade(lp(hp(x, 160), f), min(0.025, d / 4), min(0.06, d / 3))
SING = {'a': ((680, 90, 1), (1080, 110, .6), (2750, 260, .55)), 'o': ((450, 80, 1), (800, 100, .6), (2700, 250, .4)), 'e': ((500, 80, 1), (1750, 160, .45), (2750, 260, .5)), 'i': ((300, 70, 1), (2150, 200, .4), (2900, 260, .45)), 'n': ((290, 60, 1), (1020, 60, .55), (2350, 120, .18)), 'u': ((330, 70, 1), (700, 90, .35), (2600, 240, .2))}
def singer(mel, beat, seed=1, vib=0.022, size=1.0, soft=False):               # an opera singer: (note, beats, vowel); one line, one breath
    d = sum(m[1] for m in mel) * beat; n = ns(d); f = np.zeros(n); e = np.zeros(n); w = {}; i = 0; last = None
    for m in mel:
        j = min(n, i + ns(m[1] * beat)); k = np.arange(j - i) / SR; f1 = f_(m[0] or last or 62); f0 = f_(last or (m[0] or 62) - 1); f[i:j] = f1 + (f0 - f1) * np.exp(-k / 0.05)
        if m[0]: e[i:j] = np.minimum(1, 0.6 + k / 0.15) * np.minimum(1, np.maximum(0.5, (j - i - np.arange(j - i)) / ns(0.08))); last = m[0]; w.setdefault(m[2], np.zeros(n))[i:j] = 1
        i = j
    t = np.arange(n) / SR; v = vib * np.sin(2 * np.pi * 5.7 * t + seed) * np.clip(signal.sosfiltfilt(S.sos('low', 4), e) * 1.2 - 0.1, 0, 1); ph = 2 * np.pi * np.cumsum(f * (1 + v)) / SR; src = lp(saw(ph), 5200) + 0.02 * noise(d, seed)[:n]; y = np.zeros(n)
    for q, m in w.items(): m = signal.sosfiltfilt(S.sos('low', 10), m); y += m * sum(g * bp(src, c * size - b, c * size + b) for c, b, g in SING[q])
    return fade(y * np.clip(signal.sosfiltfilt(S.sos('low', 12), e), 0, 1), 0.03, 0.12) * (0.5 if soft else 1)
@memo
def koto(n, d=1.2): x = S.pluck(f_(n), d, 11, 0.9); t = T(d); return lp(x, 5200) * np.exp(-t / 0.35) + 0.2 * np.sin(2 * np.pi * f_(n) * t) * np.exp(-t / 0.12)
@memo
def harpsi(n, d=0.7): f = f_(n); t = T(d); return lp(sum(np.sin(2 * np.pi * f * k * t) / k ** 0.6 * np.exp(-t * (2 + 0.5 * k)) for k in range(1, 14) if f * k < 11000), 7000) * np.minimum(1, t / 0.001)
@memo
def ki(s=1): return np.sin(2 * np.pi * 1650 * T(0.12)) * decay(0.12, 0.012) + 0.6 * np.sin(2 * np.pi * 2480 * T(0.12)) * decay(0.12, 0.008) + bp(noise(0.12, 60 + s), 1500, 6000) * decay(0.12, 0.004) * 0.5      # two sticks of wood clapped together
@memo
def organ(n, d, draw=(1, .7, .5, .35, .2, .12)): t = T(d); return fade(sum(g * np.sin(2 * np.pi * f_(n) * k * t * (1 + 0.0006 * np.sin(2 * np.pi * 6.1 * t))) for g, k in zip(draw, (0.5, 1, 1.5, 2, 3, 4))), min(0.02, d / 4), min(0.05, d / 3))


# ---- the band -----------------------------------------------------------------------------------------------------------------------------------------
class Band:
    def __init__(self, a, z, tail=4.0): self.a, self.z = a, z; self.n = ns(z - a); self.b = np.zeros((ns(z - a + tail), 2)); self.rides = [(a, 0.0)]
    # the plain ways to put things down
    def add(self, x, t, g=1.0, p=None):
        x = np.asarray(x); i = ns(t - self.a)
        if p is not None: x = pan(x if x.ndim == 1 else x.mean(1), p)
        elif x.ndim == 1: x = np.stack([x, x], 1) * 0.70711
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), len(self.b) - i)
        if m > 0: self.b[i:i + m] += x[:m] * g
        return self
    def cut(self, t, f=0.03, to=0.0): i = max(0, ns(t - self.a)); k = ns(f); self.b[i:i + k] *= np.linspace(1, to, len(self.b[i:i + k]))[:, None]; self.b[i + k:] *= to; return self
    def ride(self, *pts): self.rides += list(pts); return self                # (time, dB): the hand on the fader inside this stretch
    def done(self, rms=-26.0, room=(1.5, 0.16), bright=15000, live=None):
        y = reverb(self.b, *room)[:len(self.b)] if room else self.b; y = np.stack([lp(hp(y[:, k], 28), bright) for k in range(2)], 1)
        P = sorted(self.rides); tt = self.a + np.arange(len(y)) / SR; g = db(np.interp(tt, [p for p, _ in P], [q for _, q in P])) if len(P) > 1 else 1.0
        w = y[ns(live[0] - self.a):ns(live[1] - self.a)] if live else y[:self.n]; b = ns(0.1); q = np.array([np.mean(w[i:i + b] ** 2) for i in range(0, max(1, len(w) - b), b)]) + 1e-14; q = q[q > np.max(q) * 1e-3]; k = db(rms) / np.sqrt(np.mean(q))
        y = y * k * (g[:, None] if len(P) > 1 else 1.0); return y.astype(np.float32)
    def grid(self, a, z, bpm, per=4): bars = max(1, int(round((z - a) / (per * 60 / bpm)))); return (z - a) / (per * bars), bars       # a beat that fits a whole number of bars
    # blows and joins
    def hit(self, t, big=1.0, notes=(50, 57, 62, 65), seed=0): b = np.zeros((ns(2.4), 2)); S.bighit(b, 0, big, seed, notes); return self.add(b, t)
    def stab(self, t, notes, g=0.1, d=0.35, tau=0.13, f=1900): return self.add(S.sawchord(notes, d, tau, f), t, g)
    def boom(self, t, g=1.0, n=38): return self.add(timp(n), t, 0.5 * g).add(S.taiko(1.1, 9), t, 0.6 * g).add(S.sub(1.2, 62, 30), t, 0.4 * g)
    def rise(self, a, z, g=0.5): b = np.zeros((ns(z - a) + 480, 2)); S.rise(b, 0, z - a, g); return self.add(b, a)
    def roll(self, a, z, g0=0.08, g1=0.55, seed=400): b = np.zeros((ns(z - a) + 4800, 2)); S.roll(b, 0, z - a, g0, g1, seed); return self.add(b, a)
    def timproll(self, a, z, n=38, g0=0.1, g1=0.7):
        t = a; k = 0
        while t < z - 0.03: u = (t - a) / (z - a); self.add(timp(n), t, g0 + (g1 - g0) * u ** 1.5, 0.12 * (-1) ** k); t += 0.075; k += 1
        return self
    def swell(self, t, d=1.0, g=0.45): return self.add(S.revcym(d), t - d, g)
    def cym(self, t, g=0.35, d=1.6, seed=257): return self.add(S.cym(d, seed), t, g)
    # one voice of the score: a tune, its instrument
    def tune(self, a, mel, beat, inst='horn', g=0.09, z=None, leg=0.95, oct=0, p=0.0, f=2400, kind=None):
        t = a; last = None
        for n, d in mel:
            L = d * beat
            if n and (z is None or t < z - 0.05):
                m = n + 12 * oct; e = L * leg if z is None else min(L * leg, z - t)
                if inst == 'horn': self.add(S.horn(m, e, f, 0.03, 0.08) + 0.7 * S.horn(m - 12, e, f * 0.72, 0.03, 0.08), t, g, p)
                elif inst == 'low': self.add(S.horn(m, e, f, 0.03, 0.08), t, g, p)
                elif inst == 'ens': self.add(held(m, kind or 'strings', e + 0.12, 0.09, 0.18, at=t), t - 0.03, g)
                elif inst == 'cello': self.add(cello(m, round(e, 3)), t, g, p)
                elif inst == 'flute': self.add(flute(m, round(e, 3)), t, g, p)
                elif inst == 'whistle': self.add(whistler(m, round(e, 3), (last + 12 * oct) if last else None), t, g, p)
                elif inst == 'lead': self.add(lead(m, round(min(0.6, e + 0.1), 3)), t, g, p)
                elif inst in ('accordion', 'organ'): self.add({'accordion': accordion, 'organ': organ}[inst](m, round(e, 3)), t, g, p)
                else: self.add({'box': box, 'felt': felt, 'epiano': epiano, 'pizz': pizz, 'twang': twang, 'koto': koto, 'harpsi': harpsi, 'upright': upright, 'tuba': tuba}[inst](m), t, g, p)
                last = n
            t += L
        return self
    def hum(self, a, mel, beat, g=0.2, seed=1, low=False, p=0.0, open_=0.0): return self.add(hummer(mel, beat, seed, low, open_=open_), a, g, p)
    # held things
    def ens(self, notes, a, z, g=0.05, kind='strings', fi=0.3, fo=0.4, cents=16):
        for k, n in enumerate(notes): self.add(held(n, kind, z - a, fi, fo, cents, at=a + k * 1.7), a, g)
        return self
    def low(self, a, z, g=0.1, fi=0.4, fo=0.4, n=38): t = T(z - a); return self.add(lp(saw(2 * np.pi * f_(n - 12) * t) + saw(2 * np.pi * f_(n) * t * 1.003) + 0.5 * saw(2 * np.pi * f_(n + 12) * t * 0.998), 300) * fade(np.ones(len(t)), min(fi, (z - a) / 3), min(fo, (z - a) / 3)), a, g)
    def air(self, a, z, g=0.03, notes=(57, 62, 64), f=620, fi=0.6, fo=0.4): t = T(z - a); return self.add(lp(sum(saw(2 * np.pi * f_(n) * t * (1 + d)) for n in notes for d in (-0.003, 0.003)), f) * fade(np.ones(len(t)), min(fi, (z - a) / 3), min(fo, (z - a) / 3)), a, g)
    def trem(self, a, z, g=0.022, notes=(62, 65), rate=11, f=1800, fi=0.15, fo=0.2, up=1.0): t = T(z - a); return self.add(lp(sum(saw(2 * np.pi * f_(n) * t * (1 + e)) for n in notes for e in (-0.002, 0.002)), f) * (0.6 + 0.4 * np.sin(2 * np.pi * rate * t)) * np.linspace(1, up, len(t)) * fade(np.ones(len(t)), min(fi, (z - a) / 3), min(fo, (z - a) / 3)), a, g * 0.7)
    def swellch(self, notes, a, z, g=0.05, f=1900): b = np.zeros((ns(z - a) + 9600, 2)); S.hold(b, notes, 0, z - a, 1.0, f, (z - a) * 0.8, 0.04); return self.add(b, a, g)
    # moods
    def dread(self, a, z, g=1.0, beat=None):                                  # a floor that is too low and one line that does not move
        self.low(a, z, 0.11 * g, 0.8, 0.4).ens((57, 58), a, z, 0.05 * g, 'dark', 1.0, 0.5).ens((74,), a + min(1.5, (z - a) / 3), z, 0.018 * g, 'strings', 1.5, 0.3, 8)
        if beat:
            t = a + beat; k = 0
            while t < z - 0.3: self.add(timp(38), t, 0.34 * g).add(S.taiko(0.7, 300 + k), t, 0.3 * g); t += beat; k += 1
        return self
    def ticking(self, a, z, step=0.25, g=1.0, close=None):                    # a clock; it closes in when `close` is given (the last step)
        t = a; k = 0
        while t < z - 0.02: u = (t - a) / (z - a); self.add(kit('wood'), t, (0.12 if k % 4 == 0 else 0.07) * g, 0.25 * (-1) ** k); t += step if close is None else step + (close - step) * u; k += 1
        return self
    def sly(self, a, z, bpm=138, g=1.0, roots=(38, 38, 41, 36), mel=(50, 57, 62, 57, 53, 57, 65, 57), snaps=True, brush=True):
        p, bars = self.grid(a, z, bpm)
        for i in range(bars * 8):
            t = a + i * p / 2; n = mel[i % len(mel)] + (roots[(i // 8) % len(roots)] - 38 if len(mel) == 8 and i // 8 % 2 else 0); self.add(pizz(n, 0.35, 30 + i % 6), t, (0.17 if i % 2 else 0.22) * g, 0.3 * (-1) ** i)
        for i in range(bars * 4):
            t = a + i * p; self.add(upright(roots[(i // 2) % len(roots)] + (7 if i % 2 else 0)), t, (0.3 if i % 2 == 0 else 0.2) * g)
            if snaps and i % 2: self.add(kit('snap'), t, 0.16 * g, 0.2)
            if brush: self.add(kit('brush', i % 3), t + p * 0.45, 0.035 * g, -0.2)
        return self
    def pulse(self, a, z, bpm=138, g=1.0, roots=(38, 38, 41), beats_=(0, 1.5, 2.5), snares=(2,), oss=False, per=4):
        p, bars = self.grid(a, z, bpm, per); b = np.zeros((ns(z - a) + 24000, 2)); S.bassline(b, 0, z - a, p, list(roots), 0.3); S.drums(b, 0, z - a, p, int(a), 0.55, beats_, snares, 0.35)
        if oss: S.ostinato(b, 0, z - a, [(r + 12, 3) for r in roots], p / 4, 0.06, seed=int(a))
        return self.add(b, a, g)
    def battle(self, a, z, bpm=164, prog=EPIC, melody=None, g=1.0, drums=(0, 1.5, 2, 3, 3.5), snares=(1, 3), bass=0.36, oss=0.1, brass=0.045, choir=0.05, mel=0.085, chugs=0.0, half=1, seed=11, fill=True, first=True, moct=0, bars_per=1, f=2600):
        """Everything at once. One chord of `prog` for `bars_per` bars; the beat is fitted so that the last bar ends exactly at z"""
        p, bars = self.grid(a, z, bpm); b = np.zeros((ns(z - a) + 48000, 2)); D = z - a; R = [prog[(i // bars_per) % len(prog)] for i in range(bars)]
        if drums: S.drums(b, 0, D, p, seed, 1.0, drums, snares)
        if bass: S.bassline(b, 0, D, p, [r for r, _ in R], bass)
        self.add(b, a, g)
        if oss:
            b = np.zeros((ns(D) + 24000, 2)); S.ostinato(b, 0, D, [((r - 38) % 12 + 50 - (12 if (r - 38) % 12 > 6 else 0), THIRD[k]) for r, k in R], p / 4, oss, per=16, seed=seed, f=f); self.add(b, a, g)
        for i, (r, k) in enumerate(R):
            t = a + 4 * p * i; e = min(z, t + 4 * p); v = voicing(r, k, 53)
            if brass: self.ens(v, t, e + 0.05, brass * 0.9 * g, 'brass', 0.03, 0.08, 9)
            if choir: self.ens(tuple(n + (12 if n < 60 else 0) for n in v), t, e + 0.1, choir * 0.5 * g, 'a', 0.05, 0.1)
            if chugs:
                for j in range(8):
                    if t + j * p / 2 < z - 0.05: self.add(chug(r + (12 if r < 34 else 0), 0.16, 0.05 if j % 2 else 0.09), t + j * p / 2, chugs * (1.0 if j in (0, 3, 6) else 0.7) * g)
        if melody: self.tune(a, melody, p * half, 'horn', mel * g, z, oct=moct)
        if first: self.hit(a, 1.1, (38, 50, 57, 62, 65), seed)
        if fill and bars > 1: self.roll(z - 2 * p, z, 0.06, 0.5 * g, 430 + seed); [self.add(S.taiko(0.7 + 0.1 * j, 60 + j), z - p + j * p / 4, 0.6 * g) for j in range(4)]
        return self
    def metal(self, a, z, bpm=150, g=1.0, riff=(38, 38, 38, 41, 38, 38, 43, 41, 38, 38, 38, 41, 44, 43, 41, 36), seed=3, top=None):      # guitars, a double kick
        p, bars = self.grid(a, z, bpm)
        for i in range(bars * 8):
            t = a + i * p / 2; n = riff[i % len(riff)]; op = n != 38; self.add(chug(n, 0.3 if op else 0.17, 0.16 if op else 0.05), t, 0.085 * g, -0.45).add(chug(n, 0.3 if op else 0.17, 0.15 if op else 0.055, 3100), t + 0.006, 0.085 * g, 0.45); self.add(eight08(n, 0.3), t, 0.1 * g)
            for j in (0, 1): self.add(kit('kick'), t + j * p / 4, (0.42 if j == 0 else 0.25) * g)
            if i % 4 == 2: self.add(S.snare(seed + i % 5), t, 0.5 * g).add(kit('clap'), t, 0.12 * g)
            self.add(kit('hat'), t, 0.1 * g, 0.3)
        self.cym(a, 0.3 * g)
        if top: self.tune(a, top, p, 'horn', 0.05 * g, z)
        return self
    def montage(self, a, z, bpm=122, prog=HOPE, g=1.0, arp=0.05, melody=None, drums=True, bars_per=1, minst='lead', mg=0.12):       # a training montage: four on the floor, octaves in the bass, a synthesizer that climbs
        p, bars = self.grid(a, z, bpm)
        for i in range(bars):
            r, k = prog[(i // bars_per) % len(prog)]; t = a + 4 * p * i; v = voicing(r, k, 57); self.ens(v, t, min(z, t + 4 * p) + 0.05, 0.028 * g, 'strings', 0.05, 0.1)
            for j in range(8): self.add(lead(r + (12 if j % 2 else 0), 0.2, 900), t + j * p / 2, 0.22 * g)
            for j in range(16): self.add(lead((v + tuple(n + 12 for n in v))[(0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 1)[j]], 0.16, 2600), t + j * p / 4, arp * (1 if j % 4 == 0 else 0.7) * g, 0.4 * np.sin(j * 1.3))
            if drums:
                for j in range(4): self.add(kit('kick'), t + j * p, 0.6 * g).add(kit('open'), t + (j + 0.5) * p, 0.06 * g, 0.2)
                for j in (1, 3): self.add(kit('clap'), t + j * p, 0.28 * g).add(kit('snare'), t + j * p, 0.2 * g)
                for j in range(16): self.add(kit('hat'), t + j * p / 4, 0.05 * g, -0.2)
        if melody: self.tune(a, melody, p, minst, mg * g, z)
        return self
    def lofi(self, a, z, bpm=78, prog=SOFT, g=1.0, drums=True, mel=None, bars_per=1):             # a laundromat at night: electric piano, a lazy drum, a dusty record
        p, bars = self.grid(a, z, bpm); sw_ = 0.12
        for i in range(bars):
            r, k = prog[(i // bars_per) % len(prog)]; t = a + 4 * p * i; v = voicing(r, k, 57)
            for j, n in enumerate(v): self.add(epiano(n), t + 0.012 * j, 0.1 * g, 0.2 * (j - 1)); self.add(epiano(n), t + 2.5 * p + 0.01 * j, 0.06 * g, 0.2 * (j - 1))
            for bt, o in ((0, 0), (1.5, 0), (2.5, 7), (3.5, 12)): self.add(upright(r + (12 if r < 33 else 0) + o), t + bt * p, 0.26 * g)
            if drums:
                for bt in (0, 1.6, 2.5): self.add(lp(kit('kick'), 1800), t + bt * p, 0.42 * g)
                for bt in (1, 3): self.add(lp(kit('snare'), 5200), t + bt * p + 0.012, 0.2 * g).add(kit('rim'), t + bt * p + 0.012, 0.08 * g)
                for j in range(8): self.add(lp(kit('hat'), 9000), t + (j * 0.5 + (sw_ if j % 2 else 0)) * p, (0.075 if j % 2 else 0.05) * g, 0.25)
        d = z - a; q = rng(int(a) + 5); c = np.zeros(ns(d)); c[q.integers(0, len(c), int(d * 14))] = q.normal(0, 1, int(d * 14)); self.add(fade(bp(c, 900, 6000), 0.2, 0.2) * 0.5 + bp(noise(d, 71), 300, 3000) * 0.0012, a, 0.12 * g)
        if mel: self.tune(a, mel, p, 'epiano', 0.12 * g, z, oct=0)
        return self
    def musette(self, a, z, bpm=186, g=1.0, mel=None, prog=((38, 'm'), (38, 'm'), (31, 'm'), (31, 'm'), (33, '7'), (33, '7'), (38, 'm'), (38, 'm')), mg=0.05):      # a waltz for an accordion
        p, bars = self.grid(a, z, bpm, 3)
        for i in range(bars):
            r, k = prog[i % len(prog)]; t = a + 3 * p * i; v = voicing(r, k, 57); self.add(upright((r + 12 if r < 33 else r) + (7 if i % 2 else 0)), t, 0.34 * g)
            for j in (1, 2): [self.add(accordion(n, 0.16), t + j * p, 0.022 * g, -0.3) for n in v]; self.add(kit('brush', j), t + j * p, 0.05 * g)
        self.tune(a, mel or [(69, 1), (74, 1), (77, 1), (76, 2), (74, 1), (70, 1), (74, 1), (79, 1), (77, 2), (76, 1), (76, 1), (73, 1), (69, 1), (67, 1), (69, 1), (73, 1), (74, 3), (74, 3)], p, 'accordion', mg * g, z, p=0.2, leg=0.9); return self
    def circus(self, a, z, bpm=168, g=1.0):                                   # a ring, a gallop in half tones, everybody smiling
        p, bars = self.grid(a, z, bpm, 2); run = (81, 80, 81, 80, 79, 78, 77, 76, 77, 74, 77, 74, 72, 70, 69, 67)
        for i in range(bars * 2):
            t = a + i * p; self.add(tuba((38, 33, 38, 33, 43, 38, 33, 33)[i % 8]), t, 0.4 * g).add(S.sawchord(((62, 65, 69), (61, 64, 69), (62, 67, 70), (61, 67, 69))[i // 2 % 4], 0.12, 0.045, 2800), t + p / 2, 0.075 * g).add(S.snare(70 + i % 5), t + p / 2, 0.2 * g)
            for j in range(4): n = run[(i * 4 + j) % 16]; self.add(box(n, 0.5), t + j * p / 4, 0.1 * g, 0.2).add(accordion(n - 12, round(p / 4, 3)), t + j * p / 4, 0.03 * g, -0.2)
            if i % 4 == 0: self.cym(t, 0.1 * g, 0.7)
        return self
    def sumo(self, a, z, g=1.0, quick=0.09):                                  # sticks of wood that close in, and one big drum
        t = a; k = 0; d = 0.42
        while t < z - 0.03: self.add(ki(k % 4), t, 0.2 * g, 0.2).add(S.taiko(0.5 + 0.5 * (t - a) / (z - a), 310 + k % 9), t, 0.7 * g if k % 2 == 0 else 0.35 * g); t += d; d = max(quick, d * 0.9); k += 1
        return self
    def march(self, a, z, bpm=126, g=1.0, mel=None, snare=True, mg=0.075):                        # a strongman's march
        p, bars = self.grid(a, z, bpm)
        for i in range(bars * 4):
            t = a + i * p; self.add(tuba((38, 33, 38, 33, 41, 36, 38, 33)[i % 8]), t, 0.42 * g).add(S.sawchord(((62, 65, 69), (61, 64, 69))[i % 2], 0.14, 0.05, 2600), t + p / 2, 0.085 * g).add(S.taiko(0.5, 70 + i % 9), t, 0.55 * g)
            if snare: self.add(S.snare(70 + i % 7), t + p / 2, 0.26 * g).add(S.snare(80 + i % 7), t + p * 0.75, 0.12 * g)
        if mel: self.tune(a, mel, p, 'horn', mg * g, z, oct=-1)
        return self
    def waltz(self, a, z, bpm=168, prog=((38, 'm'), (31, 'm'), (33, 'M'), (38, 'm')), g=1.0, mel=LULLABY, inst='ens', mg=0.09, oct=0, kind='strings'):
        p, bars = self.grid(a, z, bpm, 3)
        for i in range(bars):
            r, k = prog[i % len(prog)]; t = a + 3 * p * i; v = voicing(r, k, 57); self.add(upright(r + (12 if r < 33 else 0)), t, 0.34 * g)
            for j in (1, 2): [self.add(pizz(n, 0.35, 40 + j), t + j * p, 0.12 * g, 0.2 * (m - 1)) for m, n in enumerate(v)]; self.add(kit('brush', j), t + j * p - 0.04, 0.04 * g)
        if mel: self.tune(a, mel, p, inst, mg * g, z, oct=oct, kind=kind)
        return self
    def western(self, a, z, g=1.0, bpm=72):                                   # noon on an empty street: a guitar that trembles, a whistle, a bell far away
        p, bars = self.grid(a, z, bpm)
        for i in range(bars):
            t = a + 4 * p * i
            for j, n in enumerate((38, 45, 50, 53, 50, 45, 50, 45)): self.add(twang(n + (0, -2, -4, -5)[i % 4], 1.6), t + j * p / 2, 0.16 * g if j else 0.24 * g, 0.25 * np.sin(j))
        self.tune(a + 2 * p, [(69, 1), (74, 3), (72, .5), (70, .5), (69, 4), (67, 1), (65, 1), (69, 2)], p, 'whistle', 0.05 * g, z, oct=1); return self
    def heist(self, a, z, bpm=112, g=1.0, roots=(38, 38, 41, 43), stabs=True, vib=True):          # a plan is being made: a bass riff, snaps, a vibraphone, brass that answers
        p, bars = self.grid(a, z, bpm)
        for i in range(bars):
            r = roots[i % len(roots)]; t = a + 4 * p * i
            for bt, o, q in ((0, 0, 1), (.75, 0, .7), (1.5, 3, .9), (2, 5, .9), (2.75, 6, .8), (3.25, 5, .8), (3.75, 3, .7)): self.add(upright(r + o), t + bt * p, 0.32 * q * g)
            for bt in (1, 3): self.add(kit('snap'), t + bt * p, 0.2 * g, 0.2)
            for j in range(8): self.add(kit('hat'), t + (j / 2 + (0.08 if j % 2 else 0)) * p, (0.07 if j % 2 == 0 else 0.045) * g, -0.25)
            for bt in (0, 2.5): self.add(lp(kit('kick'), 1500), t + bt * p, 0.32 * g)
            if vib: [self.add(epiano(r + 24 + o, 1.0), t + bt * p, 0.05 * g, 0.35) for bt, o in ((0.5, 3), (1.25, 7), (2.5, 10), (3.5, 12))]
            if stabs and i % 2: self.stab(t + 2.5 * p, (r + 24, r + 27, r + 31, r + 34), 0.05 * g, 0.2, 0.07, 2600).stab(t + 3.25 * p, (r + 24, r + 27, r + 31, r + 34), 0.04 * g, 0.14, 0.05, 2600)
        return self
    def chase(self, a, z, bpm=172, g=1.0, prog=TIGHT, top=True, seed=5):       # somebody runs: sixteenths, a snare on the off-beats, low brass
        p, bars = self.grid(a, z, bpm); b = np.zeros((ns(z - a) + 24000, 2)); S.ostinato(b, 0, z - a, [((r - 38) % 12 + 50 - (12 if (r - 38) % 12 > 6 else 0), THIRD[k]) for r, k in (prog[i % len(prog)] for i in range(bars))], p / 4, 0.11, per=16, seed=seed, f=3000); S.bassline(b, 0, z - a, p, [prog[i % len(prog)][0] for i in range(bars)], 0.3, (0, 0, 0, 12, 0, 0, 12, 7)); self.add(b, a, g)
        for i in range(bars * 4): t = a + i * p; self.add(S.taiko(0.8 if i % 4 == 0 else 0.45, 200 + i % 9), t, 0.7 * g).add(S.snare(210 + i % 7), t + p / 2, (0.3 if i % 2 else 0.18) * g).add(kit('hat'), t + p / 4, 0.07 * g, 0.3).add(kit('hat'), t + 3 * p / 4, 0.07 * g, -0.3)
        if top:
            for i in range(bars): r, k = prog[i % len(prog)]; self.stab(a + 4 * p * i, (r + 12, r + 19, r + 24, r + 24 + THIRD[k]), 0.08 * g, 0.5, 0.2, 2000)
        return self
    def ninja(self, a, z, bpm=150, g=1.0, seed=7):                            # bamboo, wood and skin
        p, bars = self.grid(a, z, bpm)
        for i in range(bars * 4):
            t = a + i * p; self.add(S.taiko((1.0, 0.4, 0.6, 0.5)[i % 4], 300 + i % 9), t, 0.8 * g)
            for o in ((0.5,), (0.25, 0.75), (0.5, 0.75), (0.33, 0.66))[i % 4]: self.add(kit('wood'), t + o * p, 0.13 * g, 0.35 * (-1) ** i)
            self.add(pizz((62, 63, 67, 69, 70, 69, 67, 63)[(i * 3 + i // 8) % 8], 0.4, 50), t + (p / 2 if i % 2 else 0), 0.2 * g, 0.2)
        self.tune(a, [(None, 1), (74, 1.5), (75, .5), (74, .5), (70, .5), (69, 2), (None, 2), (69, 1), (70, .5), (67, .5), (63, 1), (62, 3)] * 4, p, 'flute', 0.075 * g, z); return self
    def clockwork(self, a, z, bpm=132, g=1.0, chord=(62, 65, 69, 74), per=7):  # an inventive head: plucked sevenths over a tick
        p, bars = self.grid(a, z, bpm, per / 2)
        for i in range(bars * per): t = a + i * p / 2; self.add(pizz((chord + (chord[1] + 12, chord[2], chord[1]))[i % 7 % len(chord + (0, 0, 0))], 0.35, 60 + i % 5), t, (0.2 if i % per == 0 else 0.13) * g, 0.35 * np.sin(i * 2.4)).add(kit('rim'), t, 0.05 * g if i % 2 else 0.03 * g)
        for i in range(bars): self.add(upright(38 if i % 2 == 0 else 34), a + i * per * p / 2, 0.3 * g)
        return self
    def lullaby(self, a, z, beat=0.6, inst='box', g=0.2, mel=LULLABY, under=True, oct=1, ug=1.0):  # the tune of the film, small
        self.tune(a, mel, beat, inst, g, z, oct=oct); t = a; i = 0
        while under and t < z - 0.3:
            r, k = ((38, 'm'), (34, 'M'), (38, 'm'), (41, 'M'), (31, 'm'), (38, 'm'), (33, 's'), (33, 'M'), (38, 'm'), (34, 'M'), (38, 'm'), (34, 'M'), (31, 'm'), (33, 'M'), (38, 'm'), (38, 'm'))[i % 16]; self.ens(voicing(r, k, 50), t, min(z, t + 3 * beat) + 0.15, 0.022 * ug, 'dark', 0.2, 0.25); i += 1; t += 3 * beat
        return self
    def chords(self, a, z, prog, beat, inst='felt', g=0.12, per=4, arp=0.0, lo=57, bass=True):    # one chord a bar, broken or not
        t = a; i = 0
        while t < z - 0.2:
            r, k = prog[i % len(prog)]; v = voicing(r, k, lo); fn = {'felt': felt, 'epiano': epiano, 'box': box}[inst]
            for j, n in enumerate(v): self.add(fn(n), t + j * arp * beat, g, 0.2 * (j - 1))
            if bass: self.add(fn(r + 12 if r < 38 else r), t, g * 1.2)
            t += per * beat; i += 1
        return self


if __name__ == '__main__':                                                    # every mood for eight seconds, with its numbers: loudness by bands against the approved score
    import time
    tune(240); rows = []; bands = ((28, 90), (90, 250), (250, 1000), (1000, 4000), (4000, 12000))
    def show(name, y): t = y.mean(1); print(f'{name:10s}', ' '.join(f'{20 * np.log10(S.rms(bp(t, a, b)) / S.rms(t) + 1e-9):6.1f}' for a, b in bands), f' crest {20 * np.log10(np.max(np.abs(y)) / S.rms(y)):5.1f}')
    for p in sys.argv[1:]: show(Path(p).stem, stereo(S.read(p)))
    for name in ('dread', 'sly', 'pulse', 'battle', 'metal', 'montage', 'lofi', 'march', 'waltz', 'western', 'heist', 'chase', 'ninja', 'clockwork', 'lullaby'):
        t0 = time.time(); B = Band(10, 18); getattr(B, name)(10, 18); y = B.done(); show(name, y[:ns(8)]); assert np.isfinite(y).all(), name
        if time.time() - t0 > 3: print('   ', round(time.time() - t0, 1), 's')
