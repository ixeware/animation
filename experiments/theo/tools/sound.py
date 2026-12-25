#!/usr/bin/env python3
"""Sound of an episode, made from its cue list. Every effect and all the music are synthesized here with numpy and
scipy: nothing is sampled or downloaded, so there is nothing to license.

    python3 tools/sound.py ep01_save_point            -> build/<ep>/mix.wav (48 kHz stereo: voice + effects + music)
    python3 tools/sound.py ep01_save_point --stems    -> also voice.wav, sfx.wav, music.wav next to it

Input: build/<ep>/cues.json (written by render.mjs, `--cues` writes only that file) and build/<ep>/narration.wav.
A cue is {t, sfx, ...}: `t` seconds, `sfx` the name of a function in SFX below, the rest are its arguments
(`gain`, `dur`, or `to` = absolute end time for beds). `music` cues pick a piece by `id`.
"""
import json, sys, wave
from pathlib import Path
import numpy as np
from scipy import signal

SR = 48000
HERE = Path(__file__).resolve().parent.parent


# ---- building blocks -------------------------------------------------------------------------------------------------
def ns(dur): return int(round(dur * SR))                            # seconds -> samples, the one rounding used everywhere
def T(dur): return np.arange(ns(dur)) / SR
def rng(seed): return np.random.default_rng(seed)
def noise(dur, seed=1): return rng(seed).standard_normal(ns(dur))
def db(x): return 10 ** (x / 20)
def sos(kind, fc, order=2): return signal.butter(order, np.asarray(fc) / (SR / 2), kind, output='sos')
def lp(x, fc, order=2): return signal.sosfilt(sos('low', fc, order), x)
def hp(x, fc, order=2): return signal.sosfilt(sos('high', fc, order), x)
def bp(x, f1, f2, order=2): return signal.sosfilt(sos('band', [f1, f2], order), x)
def shelf(x, f0, gain, S=0.7):                                             # high shelf (RBJ cookbook): `gain` dB above f0
    A = 10 ** (gain / 40); w = 2 * np.pi * f0 / SR; c = np.cos(w); al = np.sin(w) / 2 * np.sqrt((A + 1 / A) * (1 / S - 1) + 2); q = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) + (A - 1) * c + q), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - q)]; a = [(A + 1) - (A - 1) * c + q, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - q]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def norm(x, peak=1.0): m = np.max(np.abs(x)); return x * (peak / m) if m > 0 else x
def fade(x, fi=0.01, fo=0.01):
    x = x.copy(); n = len(x); a = min(n, ns(fi)); b = min(n, ns(fo))
    sh = (-1, 1) if x.ndim == 2 else (-1,)
    if a: x[:a] *= np.linspace(0, 1, a).reshape(sh)
    if b: x[n - b:] *= np.linspace(1, 0, b).reshape(sh)
    return x
def decay(dur, tau): return np.exp(-T(dur) / tau)
def glide(f0, f1, dur, curve=1.0):
    u = np.linspace(0, 1, ns(dur)) ** curve
    return 2 * np.pi * np.cumsum(f0 + (f1 - f0) * u) / SR                  # phase of a tone gliding f0 -> f1
def saw(ph): return 2 * ((ph / (2 * np.pi)) % 1) - 1
def sq(ph, duty=0.5): return np.where(((ph / (2 * np.pi)) % 1) < duty, 1.0, -1.0)
def tri(ph): return 2 * np.abs(saw(ph)) - 1
def pan(x, p=0.0):                                                          # mono -> stereo, p -1 (left) .. 1 (right)
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def stereo(x): return x if x.ndim == 2 else pan(x, 0)
def sweep(x, f0, f1, q=1.2, steps=8):                                       # band-pass whose centre moves f0 -> f1
    n = len(x); out = np.zeros(n); edges = np.linspace(0, n, steps + 1).astype(int); w = np.zeros(n)
    for i in range(steps):
        fc = f0 * (f1 / f0) ** ((i + 0.5) / steps); y = bp(x, fc / q, min(fc * q, SR * 0.45))
        win = np.zeros(n); a, b = edges[i], edges[i + 1]; ov = max(1, (b - a) // 2)
        lo, hi = max(0, a - ov), min(n, b + ov); win[lo:hi] = np.hanning(hi - lo); out += y * win; w += win
    return out / np.maximum(w, 1e-3)
_IR = {}
def reverb(x, size=1.2, mix=0.3, seed=7):                                   # a plain hall: noise that dies away
    key = (size, seed)
    if key not in _IR:
        n = ns(size); ir = rng(seed).standard_normal((n, 2)) * np.exp(-np.arange(n) / (size * SR / 6.9))[:, None]
        ir = np.stack([lp(hp(ir[:, k], 180), 6500) for k in range(2)], 1); _IR[key] = ir / np.sqrt(np.sum(ir ** 2, 0))
    x = stereo(x); wet = np.stack([signal.fftconvolve(x[:, k], _IR[key][:, k]) for k in range(2)], 1)
    dry = np.vstack([x, np.zeros((len(wet) - len(x), 2))]); return dry * (1 - mix) + wet * mix
def pluck(f, dur, seed=1, bright=0.5):                                      # Karplus-Strong string
    n = int(SR / f); x = np.zeros(ns(dur)); x[:n] = lp(rng(seed).uniform(-1, 1, n), 2000 + 9000 * bright)
    a = np.zeros(n + 2); a[0] = 1; a[n] = -0.498; a[n + 1] = -0.498
    return signal.lfilter([1], a, x)
def bed(dur, fi=0.25, fo=0.25): return lambda x: fade(x[:ns(dur)], min(fi, dur / 3), min(fo, dur / 3))


# ---- effects: each returns mono or stereo at unit-ish level; `G` below sets how loud it plays -------------------------------
def rain(dur, seed=3, **_):
    a, b = noise(dur, seed), noise(dur, seed + 1)
    body = np.stack([bp(a, 700, 7000), bp(b, 700, 7000)], 1) * 0.5
    r = rng(seed + 2); drops = np.zeros((len(a), 2))
    for _ in range(int(dur * 16)):                                         # single drops on the awning and the road
        i = r.integers(0, len(a) - 600); f = r.uniform(1800, 5200); d = np.sin(2 * np.pi * f * T(0.012)) * decay(0.012, 0.003) * r.uniform(0.2, 0.9)
        drops[i:i + len(d)] += pan(d, r.uniform(-0.9, 0.9))
    sw = 1 + 0.18 * np.sin(2 * np.pi * 0.13 * T(dur))[:len(a)] + 0.1 * lp(noise(dur, seed + 5), 0.7)[:len(a)] * 3
    return bed(dur, 0.4, 0.05)((body + drops * 1.2) * sw[:, None])
def heart(**_):                                                            # lub-dub; the 200-400 Hz knock keeps it alive on a phone
    def one(f, g):
        x = np.sin(glide(f, f * 0.5, 0.17)) * decay(0.17, 0.05) + 0.5 * np.sin(glide(f * 2.6, f * 1.6, 0.17)) * decay(0.17, 0.022)
        return (x + bp(noise(0.17, 4), 120, 420) * decay(0.17, 0.018) * 0.5) * g
    x = np.zeros(ns(0.42)); a = one(96, 1.0); b = one(82, 0.72); x[:len(a)] += a; o = ns(0.17); x[o:o + len(b)] += b
    return lp(x, 520)
def van(dur, close=0, seed=5, **_):
    u = np.linspace(0, 1, ns(dur)); f = 46 + 26 * u ** 1.5 + (14 * u if close else 0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    eng = (saw(ph) + 0.6 * saw(ph * 2.01) + 0.4 * sq(ph * 0.5)) * (1 + 0.35 * np.sin(ph * 0.25))
    eng = lp(eng, 420 + 500 * close) + 0.5 * lp(eng, 110)
    tyre = bp(noise(dur, seed), 500, 3800) * (0.35 + 0.65 * u ** 2)
    env = (0.12 + 0.88 * u ** (2.2 if not close else 1.4))
    return fade((eng * 0.5 + tyre * 0.55) * env, 0.08, 0.02)
def horn(**_):
    d = 0.86; ph1 = glide(277, 268, d, 2.5); ph2 = glide(349, 338, d, 2.5); vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * T(d))
    x = saw(ph1 * vib) + saw(ph2 * vib) + 0.5 * sq(ph1 * 2)
    x = lp(x, 2600) + 0.4 * bp(x, 700, 1500)
    env = np.minimum(1, T(d) / 0.025) * np.minimum(1, (d - T(d)) / 0.2)
    return reverb(norm(x * env), 0.9, 0.22)
def splash(seed=11, **_):
    x = bp(noise(0.55, seed), 1200, 9000) * decay(0.55, 0.11) * np.minimum(1, T(0.55) / 0.004)
    x += np.pad(np.sin(glide(210, 85, 0.1)) * decay(0.1, 0.03), (0, len(x) - ns(0.1))) * 1.4
    r = rng(seed); out = pan(x, 0.1)
    for _ in range(14):
        i = int(r.uniform(0.05, 0.45) * SR); d = np.sin(glide(r.uniform(900, 1600), r.uniform(2200, 3600), 0.03)) * decay(0.03, 0.008) * r.uniform(0.15, 0.5)
        out[i:i + len(d)] += pan(d, r.uniform(-0.8, 0.8))
    return out
def paper(seed=13, **_):
    n = noise(0.24, seed); env = np.abs(lp(noise(0.24, seed + 1), 60)) * 14 * np.hanning(len(n))
    return hp(n, 2600) * np.minimum(env, 1.5)
def click(**_):
    x = hp(noise(0.006, 3), 2500) * decay(0.006, 0.0015)
    th = np.sin(2 * np.pi * 150 * T(0.07)) * decay(0.07, 0.018)
    out = np.zeros(len(th)); out[:len(x)] += x; return out + th * 0.9
def odometer(**_):
    out = np.zeros(ns(1.1))
    for t0, f, g in [(0, 1900, 1.0), (0.085, 1250, 0.8)]:                 # the wheel turns: tick, clack
        d = (np.sin(2 * np.pi * f * T(0.05)) + 0.6 * np.sin(2 * np.pi * f * 0.47 * T(0.05))) * decay(0.05, 0.009) * g
        i = ns(t0); out[i:i + len(d)] += d; c = click(); out[i:i + len(c)] += c * 0.7
    bell = (np.sin(2 * np.pi * 1318.5 * T(1.0)) + 0.4 * np.sin(2 * np.pi * 2637 * T(1.0)) + 0.2 * np.sin(2 * np.pi * 3955 * T(1.0))) * decay(1.0, 0.22)
    i = ns(0.1); out[i:i + len(bell)] += bell[:len(out) - i] * 0.33
    return reverb(out, 0.8, 0.18)
def drops(seed=17, **_):
    r = rng(seed); out = np.zeros((ns(0.8), 2))
    for k in range(6):
        i = int((0.02 + k * 0.11 + r.uniform(0, 0.05)) * SR); f = r.uniform(520, 900)
        d = np.sin(glide(f, f * 2.3, 0.07, 0.6)) * decay(0.07, 0.02) * r.uniform(0.5, 1)
        out[i:i + len(d)] += pan(d, r.uniform(-0.6, 0.6))
    return reverb(out, 0.5, 0.2)
def foil(seed=19, **_):
    r = rng(seed); out = np.zeros(ns(0.42))
    for _ in range(18):
        i = int(r.uniform(0, 0.36) * SR); d = hp(r.standard_normal(int(r.uniform(0.003, 0.012) * SR)), 5200) * r.uniform(0.3, 1)
        out[i:i + len(d)] += d * np.hanning(len(d))
    return out
def lock(**_):
    out = np.zeros(ns(0.3))
    for t0, f, d in [(0, 1760, 0.045), (0.09, 2217, 0.085)]:
        x = lp(sq(2 * np.pi * f * T(d)), 6000) * fade(np.ones(ns(d)), 0.003, 0.012); i = ns(t0); out[i:i + len(x)] += x
    return out * 0.6
def whoosh(seed=23, dur=0.5, f0=350, f1=2600, **_):
    return sweep(noise(dur, seed), f0, f1, 1.5) * np.hanning(ns(dur)) ** 1.5
def riser(dur, seed=29, **_):
    u = np.linspace(0, 1, ns(dur))
    air = sweep(noise(dur, seed), 400, 5200, 1.6) * u ** 2.4
    tone = (np.sin(glide(146.8, 233, dur, 2)) + np.sin(glide(147.6, 311, dur, 2)) + 0.5 * np.sin(glide(293.6, 622, dur, 2))) * u ** 1.6 * (1 + 0.3 * np.sin(2 * np.pi * (4 + 9 * u) * T(dur)[:len(u)]))
    return fade(air * 0.8 + lp(tone, 1800) * 0.33, 0.05, 0.012)
def ghosts(dur, seed=31, **_):
    r = rng(seed); out = np.zeros((ns(dur) + SR, 2)); t0 = 0.0
    while t0 < dur - 0.25:
        d = r.uniform(0.32, 0.5); w = whoosh(seed + int(t0 * 100), d, r.uniform(700, 1100), r.uniform(3200, 5200)); p = np.linspace(-0.8, 0.8, len(w)) * r.choice([1, -1])
        a = (p + 1) * np.pi / 4; i = ns(t0); out[i:i + len(w)] += np.stack([w * np.cos(a), w * np.sin(a)], 1) * r.uniform(0.5, 1); t0 += r.uniform(0.16, 0.3)
    return out[:ns(dur)]
def thud(**_):
    x = np.sin(glide(92, 46, 0.26)) * decay(0.26, 0.07) + 0.45 * np.sin(glide(210, 120, 0.26)) * decay(0.26, 0.03); c = bp(noise(0.03, 2), 250, 1800) * decay(0.03, 0.006) * 0.5; x[:len(c)] += c; return lp(x, 1400)
    x = np.sin(glide(82, 42, 0.26)) * decay(0.26, 0.07); c = hp(noise(0.012, 2), 900) * decay(0.012, 0.003) * 0.4; x[:len(c)] += c; return lp(x, 900)
def boom(**_):
    d = 1.8; x = np.sin(glide(62, 32, d, 0.5)) * decay(d, 0.42) + lp(noise(d, 37), 140) * decay(d, 0.3) * 0.8
    x += bp(noise(d, 38), 150, 700) * decay(d, 0.14) * 0.9 + 0.5 * np.sin(glide(180, 90, d, 0.5)) * decay(d, 0.16)      # the part a phone can play
    x[:ns(0.02)] *= np.linspace(0, 1, ns(0.02)); return reverb(norm(x), 1.6, 0.25)
def inhale(dur, seed=41, **_):
    u = np.linspace(0, 1, ns(dur)); return fade(sweep(noise(dur, seed), 600, 3400, 1.8) * u ** 1.7, 0.02, 0.008)
def impact(seed=43, **_):                                                  # the scream itself is the narrator's line; this is the hit under it
    d = 1.0; crash = hp(noise(d, seed), 1400) * decay(d, 0.08) + bp(noise(d, seed + 1), 180, 1600) * decay(d, 0.15)
    sub = np.sin(glide(110, 34, d, 0.4)) * decay(d, 0.28) + 0.5 * np.sin(glide(220, 70, d, 0.4)) * decay(d, 0.12)
    return reverb(norm(crash) * 0.8 + norm(sub), 1.2, 0.22)[:ns(1.7)]
def freeze(**_):
    d = 1.0; ring = (np.sin(2 * np.pi * 3136 * T(d)) + 0.6 * np.sin(2 * np.pi * 3150 * T(d))) * decay(d, 0.3)
    hit = click(); ring[:len(hit)] += hit * 2.5; return reverb(ring * 0.25, 1.2, 0.35)
def rewind(dur, seed=47, **_):
    u = np.linspace(0, 1, ns(dur)); rate = 14 + 60 * u ** 1.3
    gurgle = 0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(rate) / SR)
    x = sweep(noise(dur, seed), 700, 4200, 1.5) * gurgle + 0.25 * lp(saw(glide(180, 820, dur, 1.4)), 3000)
    return fade(x * (0.5 + 0.5 * u), 0.04, 0.02)
def room(dur, seed=53, **_):
    rum = lp(noise(dur, seed), 110) * 3.2; t = T(dur)
    tumble = np.sin(2 * np.pi * 64 * t) * np.maximum(0, np.sin(2 * np.pi * 1.15 * t)) ** 6 * 0.55 + np.sin(2 * np.pi * 81 * t) * np.maximum(0, np.sin(2 * np.pi * 0.93 * t + 1)) ** 6 * 0.4
    buzz = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) + 0.3 * np.sin(2 * np.pi * 360 * t)) * 0.07
    air = bp(noise(dur, seed + 1), 300, 2600) * 0.1
    x = rum + tumble + buzz
    return bed(dur, 0.25, 0.12)(np.stack([x + air, x + bp(noise(dur, seed + 2), 300, 2600) * 0.1], 1))
def tap(**_):
    w = whoosh(3, 0.12, 900, 3800) * 0.5; tk = (np.sin(2 * np.pi * 2400 * T(0.03)) * decay(0.03, 0.004) + np.sin(2 * np.pi * 310 * T(0.03)) * decay(0.03, 0.012)) * 0.9
    out = np.zeros(ns(0.2)); out[:len(w)] += w; i = ns(0.11); out[i:i + len(tk)] += tk; return out
def neon(dur, seed=59, **_):
    t = T(dur); z = bp(sq(2 * np.pi * 120 * t, 0.2), 1800, 5200) * 0.6 + np.sin(2 * np.pi * 120 * t) * 0.5
    fl = np.where(lp(noise(dur, seed), 6)[:len(t)] * 8 > 0.9, 0.35, 1.0); return bed(dur, 0.05, 0.05)(z * fl)
def thunder(seed=61, **_):
    d = 2.6; roll = 1 + 0.6 * lp(noise(d, seed + 1), 5) * 4; x = lp(noise(d, seed), 150) * decay(d, 0.8) * roll + bp(noise(d, seed + 2), 150, 900) * decay(d, 0.45) * roll * 0.45
    x[:ns(0.05)] *= np.linspace(0, 1, ns(0.05)); return reverb(norm(x), 1.6, 0.4)
def fwump(seed=67, **_): return lp(noise(0.16, seed), 700) * decay(0.16, 0.035) * 2.2 + np.sin(glide(120, 70, 0.16)) * decay(0.16, 0.04) * 0.6
def pat(seed=71, **_): return lp(noise(0.1, seed), 520) * decay(0.1, 0.02) * 2.0
def lint(seed=73, **_):
    x = bp(noise(0.3, seed), 900, 4200) * np.hanning(ns(0.3)) ** 2; p = np.sin(glide(420, 760, 0.03)) * decay(0.03, 0.008); x[:len(p)] += p * 0.7; return x
def snore(seed=79, **_):
    d = 1.0; t = T(d); rattle = 0.5 + 0.5 * saw(2 * np.pi * 27 * t + np.sin(2 * np.pi * 2 * t)); x = bp(noise(d, seed), 90, 620) * rattle * 1.6 + np.sin(2 * np.pi * 88 * t) * rattle * 0.5
    return x * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 1.4
def whistle(seed=83, **_):
    d = 0.85; t = T(d); ph = glide(1180, 760, d, 0.7) + 0.9 * np.sin(2 * np.pi * 6 * t); x = np.sin(ph) + 0.12 * bp(noise(d, seed), 900, 2400)
    return reverb(x * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.8 * 0.6, 0.6, 0.2)
def ref(seed=84, **_):
    """A referee's pea whistle: one short blast, the pea rattling in it."""
    d = 0.55; t = T(d); pea = 1 + 0.5 * np.sin(2 * np.pi * 43 * t + 0.6 * np.sin(2 * np.pi * 7 * t)); ph = 2 * np.pi * (2850 * t + 14 * np.cumsum(pea - 1) / SR)
    x = (np.sin(ph) + 0.35 * np.sin(2.02 * ph) + 0.25 * bp(noise(d, seed), 2400, 5200)) * pea * np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.06)
    return reverb(x * 0.5, 1.1, 0.22)
def pad(dur, note=45, **_):
    f = 440 * 2 ** ((note - 69) / 12); t = T(dur); x = sum(saw(2 * np.pi * f * k * t * (1 + d)) for k in (1, 2) for d in (-0.004, 0.003, 0.0)) + 2 * np.sin(2 * np.pi * f * 1.5 * t)
    return bed(dur, 1.2, 0.5)(lp(x, 420) * (1 + 0.15 * np.sin(2 * np.pi * 0.21 * t)) * 0.2)
def tick(**_): return np.concatenate([hp(noise(0.004, 5), 3000) * decay(0.004, 0.001), np.sin(2 * np.pi * 1250 * T(0.02)) * decay(0.02, 0.004) * 0.6])
def night(dur, seed=89, **_):
    a = lp(noise(dur, seed), 900) * 0.5 * (1 + 0.5 * lp(noise(dur, seed + 1), 3) * 3); b = lp(noise(dur, seed + 2), 900) * 0.5 * (1 + 0.5 * lp(noise(dur, seed + 3), 3) * 3)
    hum = np.sin(2 * np.pi * 60 * T(dur)) * 0.12
    return bed(dur, 0.2, 0.05)(np.stack([a + hum, b + hum], 1))
def chip(dur, **_):                                                        # the game on the TV: a paused-screen jingle, through a small speaker
    step = 60 / 150 / 2; seq = [72, 76, 79, 84, 79, 76, 74, 77, 81, 86, 81, 77, 71, 74, 79, 83, 79, 74, 72, 76, 79, 76, 72, 67]
    bass = [48, 48, 53, 53, 43, 43, 48, 48]; n = ns(dur); x = np.zeros(n + SR)
    for i in range(int(dur / step) + 1):
        f = 440 * 2 ** ((seq[i % len(seq)] - 69) / 12); d = sq(2 * np.pi * f * T(step * 0.9), 0.25) * fade(np.ones(ns(step * 0.9)), 0.002, 0.03) * 0.5
        j = ns(i * step); x[j:j + len(d)] += d
        if i % 3 == 0:
            fb = 440 * 2 ** ((bass[(i // 3) % len(bass)] - 69) / 12); b = tri(2 * np.pi * fb * T(step * 2.6)) * fade(np.ones(ns(step * 2.6)), 0.003, 0.05) * 0.6; x[j:j + len(b)] += b
    return bed(dur, 0.03, 0.03)(bp(x[:n], 350, 3400))
def ding(**_):                                                             # the bell of a dryer that has finished
    d = 2.4; t = T(d); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau) for f, a, tau in [(2093, 1, 0.55), (4186.5, 0.42, 0.3), (6272, 0.2, 0.16), (2101, 0.5, 0.5), (1046.5, 0.25, 0.7)])
    st = hp(noise(0.004, 9), 3000) * decay(0.004, 0.001); x[:len(st)] += st * 1.5
    return reverb(norm(x), 1.6, 0.3)
def drumhum(dur, seed=97, **_):
    t = T(dur); low = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110.4 * t) + 0.25 * np.sin(2 * np.pi * 165 * t)) * (1 + 0.25 * np.sin(2 * np.pi * 0.8 * t))
    turn = bp(noise(dur, seed), 180, 700) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.8 * t)) * 1.3
    air = sum(np.sin(2 * np.pi * f * t + i) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.17 + 0.05 * i) * t + i)) for i, f in enumerate([880, 1318.5, 1760, 2349])) * 0.05
    return bed(dur, 0.5, 1.2)(np.stack([low * 0.5 + turn * 0.3 + air, low * 0.5 + bp(noise(dur, seed + 1), 180, 700) * 0.3 + air], 1))
def blip(**_): return np.sin(glide(880, 1568, 0.06, 0.6)) * fade(np.ones(ns(0.06)), 0.003, 0.03) * 0.6
def creak(seed=101, **_):
    d = 0.42; f = 310 + 230 * np.linspace(0, 1, ns(d)) ** 0.7 + 40 * lp(noise(d, seed), 25) * 5; x = bp(saw(2 * np.pi * np.cumsum(f) / SR), 500, 2600)
    return x * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 0.6 * (0.6 + 0.4 * sq(2 * np.pi * 34 * T(d)))
def steam(dur=1.2, seed=103, **_): u = np.linspace(0, 1, ns(dur)); return hp(noise(dur, seed), 3800) * np.minimum(u / 0.08, 1) * (1 - u) ** 1.6
def key(v=0, **_):                                                         # a typewriter key hitting the platen
    r = rng(200 + int(v)); f = 1750 * (1 + 0.07 * (int(v) - 2)); d = 0.045
    x = (np.sin(2 * np.pi * f * T(d)) * 0.7 + np.sin(2 * np.pi * 430 * T(d)) * 0.6) * decay(d, 0.007 + 0.002 * r.random()); c = hp(r.standard_normal(ns(0.004)), 2200) * decay(0.004, 0.001); x[:len(c)] += c * 1.3
    return x
def pluck2(**_):                                                           # "hm?": two muted strings going up
    a = pluck(246.9, 0.3, 3, 0.25) * decay(0.3, 0.07); b = pluck(329.6, 0.5, 4, 0.3) * decay(0.5, 0.12); out = np.zeros(ns(0.7)); out[:len(a)] += a; i = ns(0.15); out[i:i + len(b)] += b
    return reverb(norm(out), 0.6, 0.15)
def switch(**_):
    out = np.zeros(ns(0.12))
    for t0, f, g in [(0, 2600, 1), (0.012, 1100, 0.8)]:
        d = (np.sin(2 * np.pi * f * T(0.03)) + 0.5 * np.sin(2 * np.pi * f * 0.53 * T(0.03))) * decay(0.03, 0.005) * g; c = hp(noise(0.003, 7), 2000) * decay(0.003, 0.001); i = ns(t0); out[i:i + len(d)] += d; out[i:i + len(c)] += c
    return reverb(out, 0.5, 0.12)
def dark(dur, **_): t = T(dur); return bed(dur, 0.5, 0.25)((np.sin(2 * np.pi * 41.2 * t) + 0.4 * np.sin(2 * np.pi * 61.7 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.4 * t)) + 0.16 * np.sin(2 * np.pi * 123.5 * t) + 0.1 * np.sin(2 * np.pi * 164.8 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.27 * t))) * 0.6)
def step(seed=107, **_): return lp(noise(0.14, seed), 600) * decay(0.14, 0.03) * 2.2 + np.sin(glide(130, 80, 0.14)) * decay(0.14, 0.035) * 0.7
def hum7(dur=0.8, **_):
    t = T(dur + 1.2); e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    x = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110.4 * t)) * e + (np.sin(2 * np.pi * 1046.5 * t) + 0.4 * np.sin(2 * np.pi * 2093 * t)) * np.exp(-np.maximum(t - dur * 0.5, 0) / 0.5) * (t > dur * 0.5) * 0.12
    return reverb(x, 1.6, 0.3)

# ---- school: crowds, a bell, the yard, and the two sounds of the ticket ---------------------------------------------------------
def murmur(dur, seed=109, **_):                                             # a lunch room: many tables talking at once, forks, trays
    r = rng(seed); n = ns(dur); t = T(dur); out = np.zeros((n, 2))
    for k in range(14):                                                   # each table: noise through one vowel, in syllables, louder and quieter
        f = r.uniform(280, 900); x = bp(r.standard_normal(n), f * 0.8, f * 1.9)
        syl = np.maximum(0, np.sin(2 * np.pi * r.uniform(2.6, 4.8) * t + r.uniform(0, 6.28))) ** r.uniform(1.5, 4) * (0.45 + 0.55 * np.sin(2 * np.pi * r.uniform(0.11, 0.4) * t + r.uniform(0, 6.28)) ** 2)
        out += pan(x * syl, r.uniform(-0.8, 0.8))
    out += pan(lp(r.standard_normal(n), 300) * 0.35, 0)                    # the room itself
    for _ in range(int(dur * 1.6)):
        i = int(r.integers(0, max(1, n - ns(0.2)))); f = r.uniform(2400, 5200); d = 0.12
        ping = (np.sin(2 * np.pi * f * T(d)) + 0.5 * np.sin(2 * np.pi * f * 1.52 * T(d))) * decay(d, 0.025); seg = pan(ping * r.uniform(0.05, 0.16), r.uniform(-0.9, 0.9)); m = min(len(seg), n - i); out[i:i + m] += seg[:m]
    return bed(dur, 0.3, 0.2)(out)
def cheer(dur, seed=113, **_):                                              # a gym full of people on their feet: a roar, hands, a few whistles
    r = rng(seed); n = ns(dur); t = T(dur); sw = 1 + 0.3 * np.sin(2 * np.pi * 0.7 * t + 1) + 0.2 * np.sin(2 * np.pi * 1.9 * t + 2)
    out = np.stack([bp(r.standard_normal(n), 420, 2400) for _ in range(2)], 1) * sw[:, None]
    for k in range(2):                                                    # clapping: thousands of short bursts
        imp = (r.uniform(0, 1, n) < 110 / SR) * r.uniform(0.4, 1, n); kern = bp(r.standard_normal(ns(0.012)), 900, 4200) * decay(0.012, 0.003); out[:, k] += signal.fftconvolve(imp, kern)[:n] * 1.6
    for _ in range(int(dur * 0.9)):
        d = r.uniform(0.3, 0.6); f = r.uniform(1700, 2300); i = int(r.integers(0, max(1, n - ns(d)))); w = np.sin(glide(f, f * 1.35, d) + 0.5 * np.sin(2 * np.pi * 7 * T(d))) * np.hanning(ns(d)); out[i:i + len(w)] += pan(w * 0.1, r.uniform(-0.7, 0.7))[:n - i]
    return out * (np.minimum(1, t / 0.18) * np.minimum(1, (dur - t) / max(0.2, 0.4 * dur)))[:, None]
def laughs(dur, seed=127, **_):                                             # a room laughing at one person
    r = rng(seed); n = ns(dur); t = T(dur); out = np.zeros((n, 2))
    for k in range(34):
        f0 = r.uniform(150, 430); per = r.uniform(1.1, 2.2); off = r.uniform(0, per); u = ((t + off) % per) / per
        ha = np.maximum(0, np.sin(2 * np.pi * r.uniform(4.2, 6.4) * t + r.uniform(0, 6.28))) ** 2.2       # ha-ha-ha
        src = saw(2 * np.pi * np.cumsum(f0 * (1 + 0.12 * ha - 0.1 * u)) / SR)
        v = bp(src, 600, 1500) + 0.5 * bp(src, 1500, 3200) + 0.25 * bp(r.standard_normal(n), 1800, 5200)
        out += pan(v * ha * np.exp(-(u / 0.55) ** 2) * r.uniform(0.5, 1), r.uniform(-0.9, 0.9))          # in fits that die away and start again
    out += np.stack([bp(r.standard_normal(n), 500, 2600) for _ in range(2)], 1) * (0.6 + 0.4 * np.sin(2 * np.pi * 5.2 * t))[:, None] ** 2 * 2.0
    return bed(dur, 0.1, 0.3)(out)
def birds(dur, seed=131, **_):                                              # a school yard in the morning
    r = rng(seed); n = ns(dur); out = pan(bp(r.standard_normal(n), 200, 1800) * 0.02, 0); t0 = r.uniform(0, 0.3)
    while t0 < dur - 0.3:
        f = r.uniform(2600, 4600); p = r.uniform(-0.8, 0.8); g = r.uniform(0.3, 1); tc = t0
        for j in range(int(r.integers(2, 6))):
            d = r.uniform(0.05, 0.11); x = np.sin(glide(f * r.uniform(0.9, 1.1), f * r.uniform(1.15, 1.5), d, 0.7)) * np.hanning(ns(d)); i = ns(tc); m = min(len(x), n - i)
            if m > 0: out[i:i + m] += pan(x * g, p)[:m]
            tc += d + r.uniform(0.03, 0.07)
        t0 = tc + r.uniform(0.3, 1.0)
    return bed(dur, 0.2, 0.2)(out)
def air(dur, seed=193, **_): return bed(dur, 0.15, 0.15)(np.stack([lp(noise(dur, seed + k), 500) + 0.03 * np.sin(2 * np.pi * 120 * T(dur)) for k in range(2)], 1))   # a big room holding its breath
def bell(dur=1.5, **_):                                                     # the school bell: a clapper on a steel gong
    t = T(dur); strike = lp((np.sin(2 * np.pi * 27 * t) > 0.2).astype(float), 400)
    ring = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((2140, 1), (3290, 0.7), (4470, 0.5), (5930, 0.3))) * (0.55 + 0.45 * strike)
    return reverb(fade(ring, 0.004, 0.25), 1.2, 0.2)
def save(**_):                                                             # SAVE: three glass notes going up, the air drawn in before them
    x = np.zeros(ns(1.1))
    for n_, t0, g in ((76, 0.0, 0.8), (83, 0.07, 0.8), (88, 0.14, 1.0)): y = bellnote(n_, 0.9); i = ns(t0); m = min(len(y), len(x) - i); x[i:i + m] += y[:m] * g
    w = whoosh(151, 0.22, 900, 5200) * 0.35; x[:len(w)] += w
    return reverb(x, 1.6, 0.3)
def load(**_):                                                             # LOAD: the tape runs back, and the world snaps to
    a = rewind(0.3, 157) * 0.7; d = 0.3; snap = np.sin(glide(140, 38, d, 0.5)) * decay(d, 0.08) + hp(noise(d, 158), 2500) * decay(d, 0.012) * 0.6
    return reverb(np.concatenate([a, snap]), 1.2, 0.15)
def bonk(**_):                                                             # a rubber ball off a head
    d = 0.32; return np.sin(glide(310, 150, d, 0.35)) * decay(d, 0.06) + 0.5 * np.sin(glide(620, 280, d, 0.35)) * decay(d, 0.03) + bp(noise(d, 163), 300, 1500) * decay(d, 0.012) * 0.6
def slap(**_): d = 0.18; return bp(noise(d, 167), 900, 5000) * decay(d, 0.018) + 0.5 * bp(noise(d, 168), 250, 900) * decay(d, 0.03) + 0.4 * np.sin(glide(190, 90, d)) * decay(d, 0.03)
def gasp(dur=0.5, seed=173, **_):                                          # a room breathing in
    r = rng(seed); out = np.zeros((ns(dur + 0.2), 2))
    for k in range(9): x = inhale(dur * r.uniform(0.7, 1.0), seed + k); i = ns(r.uniform(0, 0.12)); out[i:i + len(x)] += pan(x * r.uniform(0.5, 1), r.uniform(-0.8, 0.8))
    return out
def squeak(**_):                                                           # a sneaker turning on a gym floor
    d = 0.13; x = np.sin(glide(2300, 3100, d, 0.5) + 0.5 * np.sin(2 * np.pi * 95 * T(d))) * np.hanning(ns(d)) ** 0.6
    return np.concatenate([x, np.zeros(ns(0.05)), x[:ns(0.08)] * 0.6])
def swish(seed=181, **_): d = 0.3; return sweep(noise(d, seed), 5200, 1600, 1.4) * np.hanning(ns(d)) ** 0.8          # nothing but net
def shing(f=2400, seed=211, **_):                                          # a stare in an anime: a bright metal ring
    d = 1.2; t = T(d)
    x = sum(np.sin(2 * np.pi * f * k * t * (1 + 0.0015 * np.sin(2 * np.pi * 6 * t))) * np.exp(-t * k / 0.5) / k for k in (1, 1.51, 2.02, 2.76))
    x += hp(noise(d, seed), 5000) * decay(d, 0.02) * 0.6; x[:ns(0.004)] *= np.linspace(0, 1, ns(0.004))
    return reverb(norm(x), 1.4, 0.3)
def zap(dur=0.6, seed=223, **_):                                           # an aura or a bolt: crackle on a low electric buzz
    r = rng(seed); n = ns(dur); x = np.zeros(n)
    for _ in range(int(dur * 45)):
        L = ns(r.uniform(0.004, 0.025)); i = int(r.integers(0, max(1, n - L))); x[i:i + L] += hp(r.standard_normal(L), 2500) * r.uniform(0.3, 1.0)
    buzz = sq(2 * np.pi * 120 * T(dur)) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * T(dur)))
    return fade(norm(x) * 0.9 + lp(buzz, 1800) * 0.12, 0.01, 0.06)
def clatter(seed=191, **_):                                                # trays and forks jumping on a table
    r = rng(seed); d = 0.55; x = np.zeros(ns(d))
    for k in range(9):
        f = r.uniform(1700, 5200); dd = r.uniform(0.05, 0.16); y = sum(a * np.sin(2 * np.pi * f * m * T(dd)) for m, a in ((1, 1), (1.47, 0.6), (2.09, 0.35))) * decay(dd, dd / 5)
        i = ns(r.uniform(0, 0.3) ** 1.5); m = min(len(y), len(x) - i); x[i:i + m] += y[:m] * r.uniform(0.3, 1)
    c = bp(noise(0.05, seed), 300, 2500) * decay(0.05, 0.01); x[:len(c)] += c * 0.8; return x

def win8(**_):                                                             # a game is won: four square notes up and a held one
    out = np.zeros(ns(0.95))
    for i, n in enumerate([72, 76, 79, 84, 88]):
        d = 0.09 if i < 4 else 0.5; x = sq(2 * np.pi * mtof(n) * T(d), 0.5) * fade(np.ones(ns(d)), 0.002, 0.04 if i < 4 else 0.32); j = ns(i * 0.075); out[j:j + len(x)] += x * 0.5
    return lp(out, 7000)
def die8(**_):                                                             # a game is lost: a square note falls into noise
    x = sq(glide(520, 90, 0.16, 0.7), 0.5) * decay(0.16, 0.07) * 0.6; n = lp(noise(0.08, 61), 1800) * decay(0.08, 0.03) * 0.5; x[:len(n)] += n
    return lp(x, 6000)
def levelup(**_):                                                          # a level is reached: bells run up a major chord and ring over it
    out = np.zeros(ns(2.3))
    for i, n in enumerate([67, 72, 76, 79, 84]):
        b = bellnote(n, 1.5) * (0.7 if i < 4 else 1.0); j = ns(i * 0.07); out[j:j + len(b)] += b
    t = T(1.3)
    for n in (48, 60, 64, 67, 72):
        c = lp(saw(2 * np.pi * mtof(n) * t), 2400) * np.exp(-t / 0.4) * np.minimum(1, t / 0.01); j = ns(0.28); out[j:j + len(c)] += c * 0.15
    return reverb(norm(out), 1.3, 0.25)
def buzz(**_):                                                             # wrong: a flat double buzz
    out = np.zeros(ns(0.5))
    for t0 in (0, 0.2):
        x = lp(sq(2 * np.pi * 110 * T(0.16), 0.5) + 0.5 * sq(2 * np.pi * 116.5 * T(0.16), 0.5), 1400) * fade(np.ones(ns(0.16)), 0.004, 0.03); j = ns(t0); out[j:j + len(x)] += x
    return out
def chime(**_):                                                            # right: two bells, the second higher
    out = np.zeros(ns(1.4))
    for i, n in enumerate([84, 91]):
        b = bellnote(n, 1.1); j = ns(i * 0.11); out[j:j + len(b)] += b * (0.8 + 0.2 * i)
    return reverb(norm(out), 0.9, 0.2)
def skid(dur=1.2, seed=227, **_):                                           # shoes and a bumper ploughing asphalt: grit over a low grind, dying as it slows
    u = np.linspace(0, 1, ns(dur)); env = np.minimum(u / 0.03, 1) * (1 - u) ** 1.3
    grit = bp(noise(dur, seed), 700, 4200) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * T(dur)) ** 2)
    grind = lp(noise(dur, seed + 1), 260) * 2.2 + 0.5 * saw(glide(95, 48, dur))
    return (grit * 0.7 + lp(grind, 500) * 0.9) * env
def scribble(dur=0.8, **_):                                                # a pencil in a hurry
    t = T(dur); x = bp(noise(dur, 71), 1800, 6500) * (0.2 + 0.8 * np.abs(np.sin(2 * np.pi * 7.5 * t + 1.3 * np.sin(2 * np.pi * 1.7 * t)))) ** 2
    return fade(x, 0.01, 0.05)

# ---- the superhero academy (dummy episode) ---------------------------------------------------------------------------------
def flame(dur=1.5, seed=229, **_):                                          # a gout of fire: a fluttering low roar, crackle on top
    t = T(dur); u = t / dur; r = rng(seed)
    roar = lp(noise(dur, seed), 420) * 2.2 + bp(noise(dur, seed + 1), 300, 1800) * 0.5
    flut = 1 + 0.35 * np.sin(2 * np.pi * 13 * t + 2 * np.sin(2 * np.pi * 3.1 * t))
    crack = np.zeros(ns(dur)); c1 = hp(noise(0.01, seed + 2), 2500) * decay(0.01, 0.0015)
    for _k in range(int(dur * 40)): i = int(r.integers(0, max(1, ns(dur) - len(c1)))); crack[i:i + len(c1)] += c1 * r.uniform(0.3, 1.2)
    return (roar * flut + crack * 0.6) * np.minimum(1, u / 0.04) * (1 - u) ** 0.7
def beam(dur=1.2, seed=233, **_):                                           # a beam of light: a whine with vibrato over a low electric hum
    t = T(dur); hum = lp(saw(2 * np.pi * 55 * t) * 0.5 + saw(2 * np.pi * 110.7 * t) * 0.3, 1200)
    whine = np.sin(2 * np.pi * (1800 * t - 300 / (2 * np.pi * 7) * np.cos(2 * np.pi * 7 * t))) * 0.22
    hiss = bp(noise(dur, seed), 2000, 7000) * 0.3
    return (hum * (1 + 1.5 * np.exp(-t / 0.05)) + whine + hiss) * np.minimum(1, t / 0.01) * np.clip((dur - t) / 0.15, 0, 1)
def glass(dur=1.2, seed=239, **_):                                          # new glass cooling: ticks and tinkles, thinning out
    x = np.zeros(ns(dur) + ns(0.2)); r = rng(seed); tk = hp(noise(0.006, seed), 4000) * decay(0.006, 0.001)
    for _k in range(int(dur * 70)):
        i = ns(dur * r.random() ** 1.6)
        y = np.sin(2 * np.pi * r.uniform(3000, 7000) * T(0.12)) * decay(0.12, 0.025) * 0.5 if r.random() < 0.25 else tk
        x[i:i + len(y)] += y * r.uniform(0.3, 1)
    return x[:ns(dur)]
def crash(seed=241, **_):                                                   # a bus hits the ground: a deep thump, torn metal ringing, grit
    d = 2.2; t = T(d)
    thump = np.sin(glide(90, 38, d, 0.4)) * decay(d, 0.35) * 1.2
    metal = sum(np.sin(2 * np.pi * f * t + ph) * decay(d, tau) for f, ph, tau in ((187, 0, 0.5), (409, 1, 0.35), (733, 2, 0.25), (1117, 3, 0.2), (1693, 4, 0.12))) * 0.35
    grit = lp(noise(d, seed), 2500) * decay(d, 0.25) * 0.9 + hp(noise(d, seed + 1), 3000) * decay(d, 0.06) * 0.6
    return (thump + metal + grit) * np.minimum(1, t / 0.002)
def ring(n=1, **_):                                                         # the boxing bell: one bright strike (or n), ringing long
    d = 1.6; t = T(d)
    one = sum(a * np.sin(2 * np.pi * 1180 * k * t) * decay(d, tau) for k, a, tau in ((1, 1, 0.9), (2.32, 0.5, 0.5), (4.25, 0.3, 0.25), (6.8, 0.2, 0.12)))
    one = one * np.minimum(1, t / 0.001) + hp(noise(d, 251), 2000) * decay(d, 0.004) * 0.6
    x = np.zeros(ns(d + 0.3 * (n - 1)))
    for k in range(n): i = ns(0.3 * k); x[i:i + len(one)] += one
    return x

def rotor(dur, seed=337, **_):                                              # a helicopter we are climbing to: blade slap at 6.2 Hz over a turbine whine, growing
    t = T(dur); ph = (t * 6.2) % 1
    slap = np.exp(-ph / 0.07) * lp(noise(dur, seed), 700) * 2.4 + np.sin(2 * np.pi * 58 * t) * np.exp(-ph / 0.09) * 0.8
    x = (slap + bp(noise(dur, seed + 1), 2600, 4200) * 0.06 + np.sin(2 * np.pi * 3150 * t) * 0.01 + lp(noise(dur, seed + 2), 120) * 1.5) * (0.2 + 0.8 * np.clip(t / dur, 0, 1) ** 1.5)
    return bed(dur, 0.4, 0.05)(np.stack([x, np.roll(x, 240)], 1))
def mop(seed=341, **_):                                                     # a wet mop dragged one stroke across the tiles
    d = 0.6; return bp(noise(d, seed), 220, 1300) * np.hanning(ns(d)) ** 1.3
def coin(seed=347, **_):                                                    # a token flicked off a thumb: a click and a bright ring
    d = 0.6; t = T(d); x = sum(a * np.sin(2 * np.pi * f * t) * decay(d, tau) for f, a, tau in ((3150, 1, 0.22), (4870, 0.6, 0.14), (6930, 0.35, 0.08), (2210, 0.4, 0.3)))
    c = hp(noise(0.006, seed), 3000) * decay(0.006, 0.0015) * 0.8; x[:len(c)] += c; return x * np.minimum(1, t / 0.0015)

SFX = dict(rain=rain, heart=heart, van=van, horn=horn, splash=splash, paper=paper, click=click, odometer=odometer, drops=drops, foil=foil, lock=lock, whoosh=whoosh, riser=riser,
           ghosts=ghosts, thud=thud, boom=boom, inhale=inhale, impact=impact, freeze=freeze, rewind=rewind, room=room, tap=tap, neon=neon, thunder=thunder, fwump=fwump, pat=pat, lint=lint,
           snore=snore, whistle=whistle, pad=pad, tick=tick, night=night, chip=chip, ding=ding, drumhum=drumhum, blip=blip, creak=creak, steam=steam, key=key, pluck=pluck2, switch=switch,
           dark=dark, step=step, hum7=hum7, murmur=murmur, cheer=cheer, laughs=laughs, birds=birds, air=air, bell=bell, save=save, load=load, bonk=bonk, slap=slap,
           gasp=gasp, squeak=squeak, swish=swish, clatter=clatter, shing=shing, zap=zap,
           win8=win8, die8=die8, levelup=levelup, buzz=buzz, chime=chime, scribble=scribble, ref=ref, skid=skid,
           flame=flame, beam=beam, glass=glass, crash=crash, ring=ring, rotor=rotor, mop=mop, coin=coin)
# How loud each effect plays before the master gain: peak in dBFS for short sounds, RMS for beds.
# The yardstick is the voice: about -23.5 dBFS RMS while speaking, peaks (99.9 %) near -9.5. Anything that sounds under a
# line stays under those peaks; the balance was set against the first two minutes of two Miko videos (see README).
G = dict(rain=('rms', -40), room=('rms', -40), night=('rms', -46), neon=('rms', -42), pad=('rms', -38), drumhum=('rms', -38), chip=('rms', -36), dark=('rms', -32),
         heart=-15, van=-16, horn=-17, splash=-14, paper=-23, click=-15, odometer=-14, drops=-18, foil=-23, lock=-22, whoosh=-20, riser=-17, ghosts=-20, thud=-14, boom=-12, inhale=-17,
         impact=-10, freeze=-15, rewind=-18, tap=-21, thunder=-18, fwump=-18, pat=-22, lint=-23, snore=-19, whistle=-24, tick=-30, ding=-13, blip=-23, creak=-23, steam=-25, key=-24,
         pluck=-17, switch=-12, step=-19, hum7=-15,
         murmur=('rms', -36), cheer=('rms', -31), laughs=('rms', -31), birds=('rms', -40), air=('rms', -48), bell=-17, save=-13, load=-12, bonk=-13, slap=-13, gasp=-19, squeak=-24, swish=-18, clatter=-18, shing=-19, zap=-22,
         win8=-22, die8=-24, levelup=-13, buzz=-21, chime=-15, scribble=-27, ref=-22, skid=-15,
         flame=-13, beam=-16, glass=-21, crash=-9, ring=-14, rotor=('rms', -34), mop=-30, coin=-22)
BEDS = {'rotor', 'rain', 'room', 'night', 'neon', 'pad', 'drumhum', 'chip', 'dark', 'murmur', 'cheer', 'laughs', 'birds', 'air'}


# ---- music --------------------------------------------------------------------------------------------------------------
def mtof(n): return 440 * 2 ** ((n - 69) / 12)
def add(buf, x, t0, g=1.0):
    x = stereo(x); i = int(round(t0 * SR))
    if i >= len(buf): return
    n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * g

def music_hook(dur):
    """Cold open: a clock, a pulse on D, low strings; it thins out when he stops running."""
    buf = np.zeros((ns(dur) + SR, 2)); beat = 0.6
    woods = [np.sin(2 * np.pi * f * T(0.05)) * decay(0.05, 0.008) for f in (1480, 1175)]
    nb = int(dur / beat) + 1
    for i in range(nb * 2):                                               # tick ... tock on the half beats
        t0 = i * beat / 2
        if t0 > dur: break
        if i % 2 == 0 or t0 > 9.8: add(buf, woods[(i // 2) % 2], t0, 0.5 if i % 2 == 0 else 0.22)
    for i in range(nb * 2):                                               # the pulse comes in with the van
        t0 = i * beat / 2
        if t0 < 1.6 or t0 > 16.6: continue
        n = 38 if (i // 8) % 4 != 3 else 36
        x = (np.sin(2 * np.pi * mtof(n) * T(0.26)) + 0.6 * tri(2 * np.pi * mtof(n + 12) * T(0.26)) + 0.25 * saw(2 * np.pi * mtof(n + 24) * T(0.26))) * decay(0.26, 0.09) * np.minimum(1, T(0.26) / 0.004)
        add(buf, lp(x, 520), t0, 0.9 if i % 2 == 0 else 0.55)
    t = T(dur); swell = np.clip(t / 12, 0, 1) ** 1.5 * np.clip((16.9 - t) / 0.5, 0, 1)
    strings = sum(saw(2 * np.pi * mtof(n) * t * (1 + d)) for n in (38, 45, 50, 53) for d in (-0.004, 0.004))
    add(buf, lp(strings, 700) * swell * 0.035, 0)
    for i in range(int((16.6 - 9.8) / (beat / 4))):                       # a nervous figure on top, from "your best friend"
        t0 = 9.8 + i * beat / 4; n = [62, 65, 69, 72, 69, 65][i % 6]
        add(buf, pan(pluck(mtof(n), 0.25, i, 0.35) * decay(0.25, 0.06), 0.5 * np.sin(i)), t0, 0.16 * min(1, (i + 4) / 24))
    hi = (np.sin(2 * np.pi * mtof(81) * t) + np.sin(2 * np.pi * mtof(81) * 1.003 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * np.clip((t - 16.6) / 0.4, 0, 1) * np.clip((dur - 0.4 - t) / 0.3, 0, 1)
    add(buf, hi * 0.06, 0)                                                # what is left when he stops: one thin high line
    return reverb(buf[:ns(dur)], 1.6, 0.18)[:ns(dur)]

def taiko(big=1.0, seed=0):
    d = 0.5; x = np.sin(glide(100, 46, d, 0.5)) * decay(d, 0.16) + lp(noise(d, 300 + seed), 500) * decay(d, 0.03) * 0.8 + bp(noise(d, 400 + seed), 800, 3000) * decay(d, 0.008) * 0.3
    x[:ns(0.003)] *= np.linspace(0, 1, ns(0.003)); return x * big

def music_clash(dur):
    """The flight to the clash: drums at 160 bpm and a driving bass in D minor under strings that swell; the drums stop for
    the stare-down (2.85-3.95 s), a drum fill runs into the slow motion, a high tremolo holds it, everything stops at the hit (6.33 s)."""
    buf = np.zeros((ns(dur) + SR, 2)); b = 0.375; t = T(dur); stare = lambda t0: 2.85 <= t0 < 3.95
    for bar in range(int(dur / (4 * b)) + 1):
        for k, bt in enumerate([0, 1.5, 2, 3, 3.5]):
            t0 = (bar * 4 + bt) * b
            if t0 < min(dur, 5.1) and not stare(t0): add(buf, pan(taiko(1.0 if bt in (0, 2) else 0.55, bar * 8 + k), 0.25 * np.sin(bar * 3 + k)), t0, 0.9)
    for i in range(12):                                                    # the fill into the slow motion
        t0 = 5.1 + i * b / 4
        if t0 < min(dur, 5.85): add(buf, taiko(0.35 + 0.65 * i / 11, 90 + i), t0, 0.7)
    seq = [38, 38, 50, 38, 41, 38, 48, 43]
    for i in range(int(dur / (b / 2)) + 1):                                # the bass in eighths; every other bar a tone lower
        t0 = i * b / 2
        if t0 >= min(dur, 5.85) or stare(t0): continue
        n = seq[i % 8] - (2 if (i // 16) % 2 else 0); d = 0.17
        x = (saw(2 * np.pi * mtof(n) * T(d)) + 0.5 * saw(2 * np.pi * mtof(n) * 1.006 * T(d))) * decay(d, 0.08) * np.minimum(1, T(d) / 0.003)
        add(buf, lp(x, 900), t0, 0.35)
    for bar in range(int(dur / (4 * b)) + 1):                              # brass stabs on the bar lines
        t0 = bar * 4 * b
        if t0 >= min(dur, 5.85) or stare(t0): continue
        d = 0.3; x = sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in (50, 53, 57) for dd in (-0.004, 0.004)) * decay(d, 0.12) * np.minimum(1, T(d) / 0.01)
        add(buf, lp(x, 1600), t0, 0.06)
    on = (t < 6.33).astype(float)
    ch = sum(saw(2 * np.pi * mtof(n) * t * (1 + dd)) for n in (50, 53, 57, 62) for dd in (-0.003, 0.003))
    add(buf, lp(ch, 1300) * (0.25 + 0.75 * np.clip(t / 6.0, 0, 1) ** 1.3) * 0.045 * on, 0)
    drone = np.sin(2 * np.pi * mtof(26) * t) + 0.5 * np.sin(2 * np.pi * mtof(38) * t * 1.002)          # under the stare-down
    add(buf, drone * np.clip((t - 2.8) / 0.1, 0, 1) * np.clip((4.0 - t) / 0.1, 0, 1) * 0.25, 0)
    trem = sum(saw(2 * np.pi * mtof(n) * t) for n in (74, 81)) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 12 * t))) * np.clip((t - 5.85) / 0.15, 0, 1) * on
    add(buf, lp(trem, 3000) * 0.04, 0)
    return reverb(buf[:ns(dur)], 1.5, 0.2)[:ns(dur)]

def music_after(dur):
    """After the blast: a low held chord and a wordless choir; one drum and a stab on his grin, 0.65 s before the end."""
    buf = np.zeros((ns(dur) + SR, 2)); t = T(dur); env = np.clip(t / 0.6, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    choir = sum(np.sin(2 * np.pi * mtof(n) * t * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t + n))) + 0.3 * np.sin(4 * np.pi * mtof(n) * t) for n in (50, 57, 62, 65, 69))
    add(buf, choir * env * 0.05, 0); add(buf, lp(saw(2 * np.pi * mtof(26) * t) + saw(2 * np.pi * mtof(38) * t * 1.002), 300) * env * 0.12, 0)
    g = max(0.0, dur - 0.65); add(buf, taiko(1.0, 7), g, 1.0)
    d = 0.6; x = sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in (50, 57, 62, 65) for dd in (-0.004, 0.004)) * decay(d, 0.25) * np.minimum(1, T(d) / 0.01)
    add(buf, lp(x, 2000), g, 0.08)
    return reverb(buf[:ns(dur)], 1.6, 0.25)[:ns(dur)]

def epiano(n, d):
    f = mtof(n); t = T(d); x = np.sin(2 * np.pi * f * t + 1.6 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.25)) + 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.12)
    return x * np.exp(-t / 0.9) * np.minimum(1, t / 0.006) * (1 + 0.12 * np.sin(2 * np.pi * 4.6 * t))
def music_lofi(dur):
    """Ordinary life: a slow loop on an electric piano, with dust on it. It stops like a tape when night comes."""
    buf = np.zeros((ns(dur) + 2 * SR, 2)); beat = 0.75; bar = 4 * beat
    chords = [(38, [53, 57, 60, 64]), (43, [53, 57, 59, 64]), (36, [52, 55, 59, 62]), (45, [55, 57, 61, 65])]     # Dm9, G13, Cmaj9, A7b13: bass, voicing
    r = rng(5)
    for b in range(int(dur / bar) + 1):
        root, ch = chords[b % 4]
        for off, g in [(0, 1.0), (1.5 * beat, 0.7), (3 * beat, 0.5)]:
            for k, n in enumerate(ch): add(buf, pan(epiano(n, 1.6), -0.3 + 0.2 * k), b * bar + off + 0.012 * k, 0.11 * g)
        for off in (0, 2.5 * beat):
            tb = T(0.9); bass = (np.sin(2 * np.pi * mtof(root) * tb) + 0.35 * np.sin(2 * np.pi * mtof(root + 12) * tb)) * decay(0.9, 0.35) * np.minimum(1, tb / 0.01); add(buf, bass, b * bar + off, 0.3)
        for q in range(8):
            t0 = b * bar + q * beat / 2 + (0.035 if q % 2 else 0)        # swung eighths
            add(buf, pan(hp(r.standard_normal(ns(0.03)), 7000) * decay(0.03, 0.006), 0.25), t0, 0.07 if q % 2 else 0.11)
            if q in (0, 5): add(buf, np.sin(glide(110, 45, 0.18)) * decay(0.18, 0.05), t0, 0.5)
            if q in (2, 6): add(buf, bp(r.standard_normal(ns(0.12)), 900, 3200) * decay(0.12, 0.03), t0, 0.16)
    x = buf[:ns(dur)]
    x = np.stack([lp(x[:, k], 3600) for k in range(2)], 1)
    cr = rng(9); dust = np.zeros(len(x)); idx = cr.integers(0, len(x), int(dur * 22)); dust[idx] = cr.uniform(-1, 1, len(idx)); x += pan(hp(lp(dust, 5000), 1200) * 0.06 + lp(cr.standard_normal(len(x)), 2500) * 0.004, 0)
    # tape stop on the last third of a second
    n = ns(0.36); tail = x[-n:]; pos = np.cumsum(np.linspace(1, 0.08, n)); pos = pos[pos < n - 1]
    st = np.stack([np.interp(pos, np.arange(n), tail[:, k]) for k in range(2)], 1) * np.linspace(1, 0, len(pos))[:, None] ** 0.7
    x = np.vstack([x[:-n], st, np.zeros((n - len(st), 2))])
    return fade(x, 0.02, 0.005)

def bellnote(n, d=1.6):
    f = mtof(n); t = T(d); return (np.sin(2 * np.pi * f * t + 0.9 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.08)) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t / 0.45) * np.minimum(1, t / 0.003)
def music_mystery(dur):
    """The ticket: a music box turning over D minor, on a warm low pad."""
    buf = np.zeros((ns(dur) + 3 * SR, 2)); st = 60 / 72 / 2
    arp = [[62, 69, 77, 76, 74, 69, 77, 69], [58, 65, 74, 72, 70, 65, 74, 65], [55, 62, 70, 69, 67, 62, 70, 62], [57, 64, 73, 76, 73, 69, 64, 61]]
    for i in range(int(dur / st)):
        n = arp[(i // 8) % 4][i % 8]; add(buf, pan(bellnote(n), 0.4 * np.sin(i * 1.3)), i * st, 0.16 if i % 8 else 0.22)
    t = T(dur)
    for b in range(int(dur / (8 * st)) + 1):
        root = [38, 34, 31, 33][b % 4]; d = min(8 * st + 0.6, dur - b * 8 * st)
        if d <= 0.2: break
        tt = T(d); p = sum(saw(2 * np.pi * mtof(root + k) * tt * (1 + e)) for k in (0, 7, 12) for e in (-0.003, 0.003))
        add(buf, fade(lp(p, 380), 0.5, 0.5) * 0.028, b * 8 * st)
    return fade(reverb(buf[:ns(dur)], 1.6, 0.3)[:ns(dur)], 0.3, 0.12)
def drumkit():
    kick = np.sin(glide(120, 42, 0.22, 0.5)) * decay(0.22, 0.06); snare = bp(noise(0.16, 211), 900, 5200) * decay(0.16, 0.035) + 0.5 * np.sin(glide(240, 170, 0.16)) * decay(0.16, 0.03)
    return kick, snare, hp(noise(0.04, 223), 7500) * decay(0.04, 0.008)
def music_pep(dur):
    """Cold open: a pep-band groove in D minor - drums, a bouncing bass, brass stabs, then a tune; it lands on one held chord 2.6 s before its end."""
    beat = 60 / 126; bar = 4 * beat; end = max(bar, dur - 2.6); buf = np.zeros((ns(dur) + 2 * SR, 2)); kick, snare, hat = drumkit()
    prog = [(38, [62, 65, 69]), (34, [62, 65, 70]), (41, [60, 65, 69]), (36, [60, 64, 67])]                    # Dm, Bb, F, C
    tune = [[74, 77, 81, 77], [74, 77, 82, 77], [72, 77, 81, 84], [72, 76, 79, 76]]
    def brass(n, d): t = T(d); return lp(saw(2 * np.pi * mtof(n) * t) + saw(2 * np.pi * mtof(n) * 1.004 * t), 2400) * np.minimum(1, t / 0.012) * np.exp(-t / (d * 0.6))
    for b in range(int(end / bar) + 1):
        t0 = b * bar; root, ch = prog[b % 4]; full = b >= 2
        for q in range(8):                                                # eighths
            tq = t0 + q * beat / 2
            if tq >= end - 0.01: break
            add(buf, pan(hat, 0.3), tq, 0.1 if q % 2 else 0.06)
            if full and q in (0, 3, 4): add(buf, kick, tq, 0.9)
            if full and q in (2, 6): add(buf, snare, tq, 0.42)
            n = root + (12 if q in (3, 6) else 0) + (7 if q == 7 else 0); tb = T(0.2)
            add(buf, lp((sq(2 * np.pi * mtof(n) * tb, 0.4) * 0.5 + np.sin(2 * np.pi * mtof(n) * tb)) * decay(0.2, 0.08) * np.minimum(1, tb / 0.004), 600), tq, 0.34)
        if b >= 4:                                                        # the band comes in
            for off in ((1.5, 3.5) if b % 2 == 0 else (0.5, 1.5, 3)):
                if t0 + off * beat < end - 0.01:
                    for k, n in enumerate(ch): add(buf, pan(brass(n, 0.16), -0.3 + 0.3 * k), t0 + off * beat, 0.07)
        if b >= 8:                                                        # and a tune over it
            for k, n in enumerate(tune[b % 4]):
                if t0 + k * beat < end - 0.01: add(buf, pan(pluck(mtof(n), 0.4, b * 4 + k, 0.6) * decay(0.4, 0.15), 0.25), t0 + k * beat, 0.22)
    for k, n in enumerate([38, 50, 62, 65, 69, 74]): add(buf, pan(brass(n, 2.2), -0.4 + 0.16 * k), end, 0.09)      # the landing
    add(buf, kick, end, 1.0); add(buf, snare, end, 0.5)
    return fade(reverb(buf[:ns(dur)], 1.2, 0.16)[:ns(dur)], 0.01, 0.4)
def music_pizz(dur):
    """Lunch: plucked strings tiptoeing round C major, a tuba under them, a wood block on the off beat. It is cut off, not faded."""
    beat = 60 / 108; bar = 4 * beat; buf = np.zeros((ns(dur) + 2 * SR, 2))
    prog = [(36, [60, 64, 67]), (33, [60, 64, 69]), (38, [62, 65, 69]), (31, [59, 62, 67])]                    # C, Am, Dm, G
    tune = [[72, 76, 79, 76, 84, 79, 76, 79], [72, 76, 81, 76, 84, 81, 76, 72], [74, 77, 81, 77, 86, 81, 77, 74], [74, 79, 83, 79, 86, 83, 79, 77]]
    block = np.sin(2 * np.pi * 1320 * T(0.04)) * decay(0.04, 0.007)
    for b in range(int(dur / bar) + 1):
        t0 = b * bar; root, ch = prog[b % 4]
        for q in (0, 2):                                                  # oom
            tb = T(0.5); n = root + (7 if q else 0); add(buf, lp((np.sin(2 * np.pi * mtof(n) * tb) + 0.4 * tri(2 * np.pi * mtof(n + 12) * tb)) * decay(0.5, 0.16) * np.minimum(1, tb / 0.012), 500), t0 + q * beat, 0.5)
        for q in (1, 3):                                                  # pah
            for k, n in enumerate(ch): add(buf, pan(pluck(mtof(n), 0.3, b * 8 + q + k, 0.45) * decay(0.3, 0.07), -0.4 + 0.3 * k), t0 + q * beat + 0.006 * k, 0.2)
            add(buf, pan(block, 0.5), t0 + q * beat, 0.1)
        if b >= 1:
            for k, n in enumerate(tune[b % 4]):                            # the tune in swung eighths, with a rest where it breathes
                if k in (3, 7) and b % 2 == 1: continue
                add(buf, pan(pluck(mtof(n), 0.35, b * 16 + k, 0.7) * decay(0.35, 0.1), -0.2), t0 + k * beat / 2 + (0.02 if k % 2 else 0), 0.3)
    return fade(reverb(buf[:ns(dur)], 1.2, 0.14)[:ns(dur)], 0.01, 0.06)
def music_chip(dur):
    """A game on a screen: a square-wave arpeggio over a triangle bass, a noise hat and a kick, 150 bpm, A minor. Cut off with the screen."""
    st = 60 / 150 / 4; buf = np.zeros((ns(dur) + SR, 2))
    lead = [69, 72, 76, 81, 76, 72, 69, 72, 65, 69, 72, 77, 72, 69, 65, 69, 67, 71, 74, 79, 74, 71, 67, 71, 64, 68, 71, 76, 71, 68, 64, 68]      # Am, F, G, E
    bass = [45, 41, 43, 40]
    for i in range(int(dur / st) + 1):
        d = sq(2 * np.pi * mtof(lead[i % 32]) * T(st * 0.92), 0.25) * fade(np.ones(ns(st * 0.92)), 0.002, 0.02)
        add(buf, pan(d, 0.25 if i % 2 else -0.25), i * st, 0.15)
        if i % 2 == 0:
            tb = T(st * 1.8); add(buf, tri(2 * np.pi * mtof(bass[(i // 8) % 4] + (12 if (i // 2) % 2 else 0)) * tb) * fade(np.ones(len(tb)), 0.003, 0.03), i * st, 0.3)
        if i % 4 == 2: add(buf, hp(noise(0.03, 300 + i), 6000) * decay(0.03, 0.008), i * st, 0.1)
        if i % 8 == 0: add(buf, np.sin(glide(180, 50, 0.09, 0.5)) * decay(0.09, 0.03), i * st, 0.3)
    n = ns(dur); return fade(np.stack([lp(buf[:n, 0], 9000), lp(buf[:n, 1], 9000)], 1), 0.005, 0.03)

def cym(d=1.4, seed=257):                                                    # a crash cymbal
    return (hp(noise(d, seed), 5000) * 0.8 + bp(noise(d, seed + 1), 2500, 6000) * 0.5) * decay(d, 0.45) * np.minimum(1, T(d) / 0.002)

def music_thousand(dur, m):
    """Cold open of the dummy episode, on the film's marks (seconds from its start): a drone and a choir under the thousand;
    drums, bass and brass from the fire to the live shot; near silence while he stands there; a clock through the Room;
    plucked chalk; a hit on 720,000; a pulse on the aim; a riser on his hands; everything for ROUND 720,001; dead stop at the cut."""
    buf = np.zeros((ns(dur) + SR, 2)); t = T(dur); b = 60 / 132
    fire, live, still, room, chalk, big, aim, hands, rnd = (m[k] for k in ('fire', 'live', 'still', 'room', 'chalk', 'big', 'aim', 'hands', 'round'))
    win = lambda a, z, fi=0.05, fo=0.3: np.clip((t - a) / fi, 0, 1) * np.clip((z - t) / fo, 0, 1)
    CH = [(50, 53, 57), (46, 50, 53), (48, 52, 55), (50, 53, 57)]; ROOT = [38, 34, 36, 38]
    def chord(ns_, d, tau, f=1600): return lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in ns_ for dd in (-0.004, 0.004)) * decay(d, tau) * np.minimum(1, T(d) / 0.01), f)
    def groove(a, z, seed=0):                                              # drums, bass in eighths and brass on the bar lines, Dm Bb C Dm
        nb = int((z - a) / (4 * b)) + 1
        for bar in range(nb):
            for k, bt in enumerate([0, 1.5, 2, 3, 3.5]):
                t0 = a + (bar * 4 + bt) * b
                if t0 < z - 0.03: add(buf, pan(taiko(1.0 if bt in (0, 2) else 0.55, seed + bar * 8 + k), 0.25 * np.sin(bar * 3 + k)), t0, 0.9)
            t0 = a + bar * 4 * b
            if t0 < z - 0.03: add(buf, chord(CH[bar % 4], 0.3, 0.12), t0, 0.07)
            for i, o in enumerate([0, 0, 12, 0, 7, 0, 12, 7]):
                t1 = a + (bar * 4 + i * 0.5) * b
                if t1 >= z - 0.03: break
                n = ROOT[bar % 4] + o; d = 0.17
                add(buf, lp((saw(2 * np.pi * mtof(n) * T(d)) + 0.5 * saw(2 * np.pi * mtof(n) * 1.006 * T(d))) * decay(d, 0.08) * np.minimum(1, T(d) / 0.003), 900), t1, 0.35)
        for bar in range(nb):                                              # strings under it, one chord a bar
            t0 = a + bar * 4 * b; d = min(4 * b, z - t0)
            if d > 0.05: add(buf, lp(sum(saw(2 * np.pi * mtof(n + 12) * T(d) * (1 + dd)) for n in CH[bar % 4] for dd in (-0.003, 0.003)), 1300) * fade(np.ones(ns(d)), 0.05, 0.05) * 0.035, t0)
    def hit(t0, big=1.0, seed=0):
        add(buf, taiko(1.3 * big, 50 + seed), t0, 1.0); add(buf, cym(1.4, 260 + seed), t0, 0.35 * big); add(buf, chord((50, 57, 62, 65), 0.9, 0.35, 2200), t0, 0.08 * big)
    # 1. the thousand: a low drone and a choir swelling to the fire, a drum on "one" and a softer one on "you"
    drone = lp(saw(2 * np.pi * mtof(26) * t) + saw(2 * np.pi * mtof(38) * t * 1.003), 260)
    choir = sum(np.sin(2 * np.pi * mtof(n) * t * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t + n))) + 0.3 * np.sin(4 * np.pi * mtof(n) * t) for n in (50, 57, 62, 65))
    add(buf, drone * win(0, fire + 0.15, 0.3, 0.15) * 0.10, 0)
    add(buf, choir * win(0, fire + 0.1, 0.5, 0.1) * np.clip(t / max(fire, 0.1), 0, 1) ** 1.5 * 0.05, 0)
    if 'one' in m: add(buf, taiko(1.2, 3), m['one'], 1.0)
    if 'you' in m: add(buf, taiko(0.6, 4), m['you'], 0.8)
    # 2. the three blows
    groove(fire, live, 10); hit(fire, 1.0, 1)
    for k in ('bus', 'board'):
        if k in m: hit(m[k], 1.2, len(k))
    # 3. live: the last chord rings out; 4. he is standing there: one thin high line and a slow low pulse
    add(buf, chord((50, 57, 62, 65, 69), still - live + 1.0, 1.2, 2000), live, 0.07)
    hi = (np.sin(2 * np.pi * mtof(81) * t) + np.sin(2 * np.pi * mtof(81) * 1.003 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))
    add(buf, hi * win(still, room, 0.4, 0.2) * 0.04, 0)
    for i in range(int((room - still) / (2 * b))):
        t0 = still + 0.3 + i * 2 * b
        if t0 < room - 0.2: add(buf, np.sin(glide(70, 45, 0.3)) * decay(0.3, 0.08), t0, 0.35)
    # 5. the Room: a clock and a kick on every beat, a bass pulse
    wood = np.sin(2 * np.pi * 1480 * T(0.05)) * decay(0.05, 0.008)
    for i in range(int((chalk - room) / (b / 2)) + 1):
        t0 = room + i * b / 2
        if t0 >= chalk - 0.05: break
        add(buf, wood, t0, 0.35 if i % 2 == 0 else 0.15)
        if i % 2 == 0: add(buf, taiko(0.45, 120 + i), t0, 0.7); add(buf, lp(saw(2 * np.pi * mtof(38) * T(0.15)) * decay(0.15, 0.06), 600), t0, 0.3)
    # 6. chalk: plucks on Dm, a riser into 720,000; 7. the hit, and a low tail
    for i in range(int((big - chalk) / (b / 2))):
        t0 = chalk + i * b / 2; n = [62, 65, 69, 74, 69, 65][i % 6]
        if t0 < big - 0.1: add(buf, pan(pluck(mtof(n), 0.3, i, 0.35) * decay(0.3, 0.08), 0.5 * np.sin(i)), t0, 0.14 * min(1, (i + 4) / 20))
    rz = min(1.5, big - chalk); u = np.linspace(0, 1, ns(rz))
    add(buf, sweep(noise(rz, 300), 300, 5000) * u ** 2 * 0.6, big - rz)
    hit(big, 1.1, 7)
    add(buf, drone * win(big, aim, 0.05, 0.4) * 0.07, 0)
    # 8. the aim: drone, a heartbeat and a slow tremolo on A
    add(buf, drone * win(aim, hands + 0.3, 0.3, 0.3) * 0.08, 0)
    trem = lp(sum(saw(2 * np.pi * mtof(n) * t) for n in (57, 69)), 2000) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 10 * t)))
    add(buf, trem * win(aim, hands, 0.6, 0.1) * np.clip((t - aim) / max(hands - aim, 0.1), 0, 1) * 0.03, 0)
    for i in range(int((hands - aim) / 0.9) + 1):
        t0 = aim + 0.2 + i * 0.9
        if t0 < hands - 0.1: add(buf, np.sin(glide(80, 50, 0.25)) * decay(0.25, 0.07), t0, 0.5); add(buf, np.sin(glide(70, 45, 0.25)) * decay(0.25, 0.07), t0 + 0.24, 0.35)
    # 9. his hands: a snare roll that speeds up and a rising tone into the round
    rz = rnd - hands; ti = 0.0; k = 0
    while ti < rz - 0.02:
        u0 = ti / rz; add(buf, bp(noise(0.05, 400 + k), 1500, 6000) * decay(0.05, 0.012), hands + ti, 0.15 + 0.6 * u0 ** 2); ti += 0.16 - 0.12 * u0; k += 1
    add(buf, lp(saw(glide(mtof(45), mtof(57), rz, 1.0)), 1500) * np.linspace(0, 1, ns(rz)) ** 2 * 0.08, hands)
    # 10. ROUND 720,001: everything, a hit on the title, stop dead at the cut
    groove(rnd, dur, 60); hit(rnd, 1.2, 11)
    add(buf, choir * win(rnd, dur, 0.3, 0.01) * 0.06, 0)
    if 'one2' in m: hit(m['one2'], 1.3, 13)
    out = reverb(buf[:ns(dur)], 1.5, 0.2)[:ns(dur)]
    return out * np.clip((dur - t) / 0.01, 0, 1)[:, None]

# ---- the dummy finale (chapters X and XI), rewritten 2026-12-17: the old one had long quiet stretches and the user nearly fell asleep,
# so this music never lets go. Shared pieces: spiccato strings, snare, sub drop, reversed cymbal, low brass, drums and bass per bar.
_SPIC = {}
def spic(n, d=0.13, tau=0.045, f=2600):                                     # strings playing one short note (spiccato), cached
    k = (n, d, tau, f)
    if k not in _SPIC:
        tt = T(d); _SPIC[k] = lp(sum(saw(2 * np.pi * mtof(n) * tt * (1 + dd)) for dd in (-0.005, 0.0, 0.005)) * decay(d, tau) * np.minimum(1, tt / 0.004), f)
    return _SPIC[k]
def snare(seed=0, d=0.16): return bp(noise(d, 500 + seed), 1200, 7000) * decay(d, 0.035) + np.sin(2 * np.pi * 190 * T(d)) * decay(d, 0.02) * 0.6
def sub(d=1.2, f0=58, f1=28): return np.sin(glide(f0, f1, d, 0.7)) * decay(d, d / 3) * np.minimum(1, T(d) / 0.004)
def revcym(d=1.0, seed=263): x = cym(d, seed)[::-1]; return x * np.linspace(0, 1, len(x)) ** 1.5
def horn(n, d, f=1500, fi=0.06, fo=0.15):                                   # brass holding one note
    tt = T(d); x = sum(saw(2 * np.pi * mtof(n) * tt * (1 + dd)) for dd in (-0.004, 0.004)) + 0.4 * sq(2 * np.pi * mtof(n) * tt)
    return lp(x, f) * fade(np.ones(ns(d)), min(fi, d / 3), min(fo, d / 3))
def sawchord(notes, d, tau, f=1600): return lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in notes for dd in (-0.004, 0.004)) * decay(d, tau) * np.minimum(1, T(d) / 0.01), f)
def hold(buf, notes, a, z, g, f=1300, fi=0.2, fo=0.3):                       # strings or brass held from a to z
    d = z - a
    if d > 0.05: add(buf, lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in notes for dd in (-0.003, 0.003)), f) * fade(np.ones(ns(d)), fi, fo), a, g)
def bighit(buf, t0, big=1.0, seed=0, notes=(50, 57, 62, 65)):              # taiko, crash, a brass chord and a sub drop
    add(buf, taiko(1.3 * big, 50 + seed), t0, 1.0); add(buf, cym(1.4, 260 + seed), t0, 0.35 * big)
    add(buf, sawchord(notes, 0.9, 0.35, 2200), t0, 0.08 * big); add(buf, sub(1.0), t0, 0.3 * big)
def rise(buf, a, z, g=0.6, n0=38, n1=62):                                   # noise sweeping up with a gliding saw
    rz = z - a
    if rz <= 0.05: return
    u = np.linspace(0, 1, ns(rz)); add(buf, sweep(noise(rz, int(a * 10) + 300), 300, 6000) * u ** 2 * g, a)
    add(buf, lp(saw(glide(mtof(n0), mtof(n1), rz, 1.0)), 1800) * u ** 2 * 0.07, a)
def roll(buf, a, z, g0=0.12, g1=0.6, seed=400):                             # a snare roll that speeds up
    rz = z - a; ti = 0.0; k = 0
    while ti < rz - 0.02:
        u0 = ti / rz; add(buf, bp(noise(0.05, seed + k), 1500, 6000) * decay(0.05, 0.012), a + ti, g0 + (g1 - g0) * u0 ** 2); ti += 0.16 - 0.12 * u0; k += 1
def voices(t, notes, rate=5.2): return sum(np.sin(2 * np.pi * mtof(n) * t * (1 + 0.004 * np.sin(2 * np.pi * rate * t + n))) + 0.3 * np.sin(4 * np.pi * mtof(n) * t) for n in notes)
def ostinato(buf, a, z, chords, step, g=0.1, per=16, rise_=None, f=2600, seed=0):
    """Strings in sixteenths: root, fifth, octave, fifth, root, fifth, octave, octave + third; a new chord every `per` notes."""
    acc = (1.0, 0.45, 0.7, 0.45, 0.9, 0.45, 0.7, 0.55); i = 0
    while True:
        t0 = a + i * step
        if t0 >= z - 0.02: break
        r, th = chords[(i // per) % len(chords)]; n = r + (0, 7, 12, 7, 0, 7, 12, 12 + th)[i % 8]
        add(buf, pan(spic(n, f=f), 0.35 * np.sin(i * 1.7 + seed)), t0, g * acc[i % 8] * (1 if rise_ is None else rise_(t0))); i += 1
def drums(buf, a, z, b, seed=0, g=1.0, beats=(0, 1.5, 2, 3, 3.5), snares=(1, 3), sg=0.5):
    """Taiko on a pattern in each bar of 4 beats (big on 1 and 3) and a snare on 2 and 4."""
    for bar in range(int((z - a) / (4 * b)) + 1):
        for k, bt in enumerate(beats):
            t0 = a + (bar * 4 + bt) * b
            if t0 < z - 0.03: add(buf, pan(taiko(1.0 if bt in (0, 2) else 0.55, seed + bar * 8 + k), 0.25 * np.sin(bar * 3 + k)), t0, 0.9 * g)
        for k, bt in enumerate(snares):
            t0 = a + (bar * 4 + bt) * b
            if t0 < z - 0.03: add(buf, pan(snare(seed + bar * 4 + k), 0.15), t0, sg * g)
def bassline(buf, a, z, b, roots, g=0.35, pat=(0, 0, 12, 0, 7, 0, 12, 7)):  # bass in eighths, one root a bar
    for bar in range(int((z - a) / (4 * b)) + 1):
        for i, o in enumerate(pat):
            t1 = a + (bar * 4 + i * 0.5) * b
            if t1 >= z - 0.03: break
            n = roots[bar % len(roots)] + o; d = min(0.17, b * 0.45)
            add(buf, lp((saw(2 * np.pi * mtof(n) * T(d)) + 0.5 * saw(2 * np.pi * mtof(n) * 1.006 * T(d))) * decay(d, 0.08) * np.minimum(1, T(d) / 0.003), 900), t1, g)
def ramp(a, z, g0, g1): return lambda x: g0 + (g1 - g0) * min(1.0, max(0.0, (x - a) / max(z - a, 0.1)))
DM, BB, GM, AA = (50, 3), (46, 4), (43, 3), (45, 4)                         # (root, third) for the ostinato: Dm Bb Gm A
FINALE = [DM, BB, GM, AA]; FROOT = [38, 34, 31, 33]

def music_walk(dur, m):
    """Chapter X of the dummy episode (one against a thousand), on its marks (seconds from its start), at 120 bpm so the march falls on
    his steps: a drum heartbeat and low brass while his hands come out, a stab on "pockets", a roll into the leap; the choir, drums and
    strings on the leap, a hit on the landing and on the mosaic; on "he doesn't run" everything stops but one low note and a reversed
    cymbal; on "he walks" a march on his steps with the brass theme, a hit on each one who falls, slow time on the shoulder; the march
    again; dark low strings on "frightening"; the theme's chords in major for the three seats; the march on sixty, a chord on "the grass";
    a hit and a held drone on the one left (chapter XI starts with a reversed cymbal into Crane's launch)."""
    buf = np.zeros((ns(dur) + SR, 2)); t = T(dur); b = 0.5; s16 = b / 4
    pockets, leap, land, mosaic, run, walk, elbow, heel, slow, shoulder, fall, fright, seats, sixty, grass, one = (m[k] for k in (
        'pockets', 'leap', 'land', 'mosaic', 'run', 'walk', 'elbow', 'heel', 'slow', 'shoulder', 'fall', 'fright', 'seats', 'sixty', 'grass', 'one'))
    win = lambda a, z, fi=0.05, fo=0.3: np.clip((t - a) / fi, 0, 1) * np.clip((z - t) / fo, 0, 1)
    drone = lp(saw(2 * np.pi * mtof(26) * t) + saw(2 * np.pi * mtof(38) * t * 1.003), 260)
    choir = voices(t, (50, 57, 62, 65)); major = voices(t, (50, 57, 62, 66, 69), 5.0)
    TH = [(62, 2), (65, 1), (69, 1), (70, 3), (69, 1), (67, 2), (70, 1), (74, 1), (69, 4)]      # D F A | Bb . . A | G . Bb D | A
    def march(a, z, seed=0, g=1.0):                                        # taiko on every beat, snare on 2 and 4, bass, strings, the theme
        for k in range(int((z - a) / b) + 1):
            t0 = a + k * b
            if t0 >= z - 0.03: break
            add(buf, pan(taiko(1.0 if k % 2 == 0 else 0.62, seed + k), 0.2 * np.sin(k)), t0, 0.9 * g)
            if k % 2 == 1: add(buf, pan(snare(seed + k), 0.15), t0, 0.55 * g)
        bassline(buf, a, z, b, FROOT, 0.33 * g); ostinato(buf, a, z, FINALE, s16, 0.08 * g, seed=seed)
        tt = a
        for n, nb in TH:
            if tt >= z - 0.05: break
            d = min(nb * b, z - tt); add(buf, horn(n - 12, d, 1500), tt, 0.05 * g); add(buf, horn(n, d, 2300), tt, 0.028 * g); tt += nb * b
    # 1. his hands come out: a drum heartbeat growing, low brass swelling, a stab on "pockets", a roll and a riser into the leap
    for k in range(int(leap / 0.85) + 1):
        t0 = 0.15 + k * 0.85
        if t0 < leap - 0.45: add(buf, taiko(0.6 + 0.2 * k, 10 + k), t0, 0.7); add(buf, taiko(0.4 + 0.15 * k, 30 + k), t0 + 0.24, 0.5)
    hold(buf, (38, 45, 50), 0, leap, 0.05, 900, 1.0, 0.05); add(buf, drone * win(0, leap, 0.6, 0.05) * 0.07, 0)
    bighit(buf, pockets, 0.8, 11, (38, 50, 57)); roll(buf, leap - 1.0, leap, 0.1, 0.5, 600); rise(buf, leap - 1.1, leap, 0.5)
    # 2. the leap: everything and the choir, a hit on the landing; 3. every face read: the same drive, a hit on the mosaic
    bighit(buf, leap, 1.3, 12); add(buf, choir * win(leap, run, 0.1, 0.3) * 0.045, 0)
    drums(buf, leap, run, b, 100, 0.9); bassline(buf, leap, run, b, FROOT, 0.33); ostinato(buf, leap, run, FINALE, s16, 0.09, seed=12)
    bighit(buf, land, 1.3, 13); bighit(buf, mosaic, 1.0, 14)
    # 4. "he doesn't run": everything stops but one low note, a reversed cymbal into the march
    bighit(buf, run, 0.8, 15, (38, 50, 57)); hold(buf, (26, 38), run, walk, 0.09, 400, 0.02, 0.05)
    rc = min(1.2, walk - run); add(buf, revcym(rc, 601), walk - rc, 0.5)
    # 5. "he walks": the march on his steps, a hit on each one who falls, slow time on the shoulder
    march(walk, slow, 200); bighit(buf, walk, 1.0, 16); bighit(buf, elbow, 0.9, 17); bighit(buf, heel, 1.0, 18)
    hold(buf, (50, 51, 57), slow, shoulder, 0.045, 1500, 0.3, 0.02); add(buf, sub(1.2), slow, 0.6); add(buf, drone * win(slow, shoulder, 0.1, 0.05) * 0.08, 0)
    rc = min(1.0, shoulder - slow); add(buf, revcym(rc, 611), shoulder - rc, 0.5); bighit(buf, shoulder, 1.2, 19)
    # 6. the march again while they fall; 7. frightening: low strings creeping a semitone, a cluster, the drone
    march(fall, fright, 300); add(buf, choir * win(fall, fright, 0.3, 0.2) * 0.04, 0)
    ostinato(buf, fright, seats, [(38, 3), (39, 3)], s16, 0.08, per=8, f=1500, seed=19)
    hold(buf, (50, 51, 56), fright, seats, 0.03, 1400, 0.3, 0.2); add(buf, drone * win(fright, seats, 0.1, 0.2) * 0.09, 0)
    for k in range(int((seats - fright) / (2 * b)) + 1):
        t0 = fright + 2 * b * k
        if t0 < seats - 0.2: add(buf, taiko(0.9, 650 + k), t0, 0.7)
    # 8. the three seats: the chords in major, the choir, strings and a lighter pulse; a roll into sixty
    MAJ = [(50, 54, 57), (46, 50, 53), (53, 57, 60), (45, 49, 52)]; step = (sixty - seats) / 4
    for i, ch in enumerate(MAJ):
        hold(buf, tuple(n + 12 for n in ch), seats + i * step, seats + (i + 1) * step + 0.15, 0.035, 1500, 0.2, 0.25)
        hold(buf, (ch[0] - 12,), seats + i * step, seats + (i + 1) * step + 0.1, 0.07, 500, 0.05, 0.2)
    add(buf, major * win(seats, sixty, 0.8, 0.2) * 0.05, 0)
    ostinato(buf, seats, sixty, [(50, 4), (46, 4), (53, 4), (45, 4)], s16, 0.075, per=max(4, int(round(step / s16))), seed=20)
    for k in range(int((sixty - seats) / b) + 1):
        t0 = seats + k * b
        if t0 < sixty - 0.1: add(buf, taiko(0.8 if k % 2 == 0 else 0.45, 700 + k), t0, 0.7)
    roll(buf, sixty - 1.0, sixty, 0.1, 0.5, 620)
    # 9. sixty seconds: the march on his steps with everything; a chord on "the grass"
    march(sixty, one, 400, 1.1); bighit(buf, sixty, 1.2, 21); add(buf, choir * win(sixty, one, 0.2, 0.2) * 0.05, 0)
    bighit(buf, grass, 1.1, 22, (50, 57, 62, 66))
    # 10. one left: a hit, a held drone and one high line
    bighit(buf, one, 1.3, 23); add(buf, drone * win(one, dur, 0.05, 0.05) * 0.1, 0)
    hi = (np.sin(2 * np.pi * mtof(81) * t) + np.sin(2 * np.pi * mtof(81) * 1.003 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))
    add(buf, hi * win(one + 0.2, dur, 0.4, 0.05) * 0.03, 0)
    out = reverb(buf[:ns(dur)], 1.5, 0.2)[:ns(dur)]
    return out * np.clip((dur - t) / 0.05, 0, 1)[:, None]

def music_paragon(dur, m):
    """Chapter XI of the dummy episode (Paragon), on the film's marks (seconds from its start), rewritten 2026-12-17 to drive from the
    first frame: a reversed cymbal into Crane's launch and the biggest drum on it; strings in sixteenths, half-time drums and the choir
    climbing into the first blow; the groove with a hit on each blow; slow time on the ribs (sub drops, a swelling cluster); the groove
    again on the scream; strings climbing a semitone every half bar from behind into the caught wrist; strings, choir and drums under
    the memory (plucks counting to 720,000, sad brass on the lesson, a stab on every punch); a roll up the mile and a hit on the boom;
    low strings climbing D Eb E F with a clock and drums through the place and the time; brass rising on the suit; one high note and
    two heartbeats on 82 years (the only breath); everything on the punch; a sub drop and a drum with each bank of lights going out."""
    buf = np.zeros((ns(dur) + SR, 2)); t = T(dur); b = 60 / 140; s16 = b / 4
    first, swing, bite, ribs, scream, behind, catch, past, count, smaller, taught, every, up, boom, place, suit, slow, punch, board, dark = (m[k] for k in (
        'first', 'swing', 'bite', 'ribs', 'scream', 'behind', 'catch', 'past', 'count', 'smaller', 'taught', 'every', 'up', 'boom', 'place', 'suit', 'slow', 'punch', 'board', 'dark'))
    launch = m.get('launch', 0.38)
    win = lambda a, z, fi=0.05, fo=0.3: np.clip((t - a) / fi, 0, 1) * np.clip((z - t) / fo, 0, 1)
    def groove(a, z, seed=0, g=1.0):                                       # drums, bass in eighths, a brass stab on each bar
        drums(buf, a, z, b, seed, g); bassline(buf, a, z, b, FROOT, 0.35 * g)
        for bar in range(int((z - a) / (4 * b)) + 1):
            t0 = a + bar * 4 * b
            if t0 < z - 0.03: add(buf, sawchord(((50, 53, 57), (46, 50, 53), (43, 46, 50), (45, 49, 52))[bar % 4], 0.3, 0.12), t0, 0.07 * g)
    def beat(t0, g=0.5): add(buf, np.sin(glide(80, 50, 0.25)) * decay(0.25, 0.07), t0, g); add(buf, np.sin(glide(70, 45, 0.25)) * decay(0.25, 0.07), t0 + 0.24, g * 0.7)
    climb = [(50 + k, 3) for k in range(16)]
    drone = lp(saw(2 * np.pi * mtof(26) * t) + saw(2 * np.pi * mtof(38) * t * 1.003), 260)
    choir = voices(t, (50, 57, 62, 65)); major = voices(t, (50, 57, 62, 66, 69), 5.0)
    # 0. the launch: a reversed cymbal into it and the biggest drum on it
    if launch > 0.2: add(buf, revcym(launch, 263), 0, 0.5)
    bighit(buf, launch, 1.3, 0)
    # 1. up and gone, the Room, never fought: strings in sixteenths, half-time drums, the choir, all of it climbing into the first blow
    ostinato(buf, launch, first, [DM, DM, BB, AA], s16, 0.09, rise_=ramp(launch, first, 0.45, 1.0), seed=1)
    for k in range(1, 60):
        t0 = launch + 2 * b * k
        if t0 >= first - 0.25: break
        add(buf, taiko(0.7 + 0.5 * (t0 - launch) / (first - launch), 20 + k), t0, 0.85)
    add(buf, drone * win(launch, first + 0.1, 0.3, 0.1) * 0.08, 0)
    add(buf, choir * win(launch + 0.3, first, 1.0, 0.05) * np.clip((t - launch) / max(first - launch, 0.1), 0, 1) * 0.045, 0)
    roll(buf, first - 1.4, first, 0.1, 0.55, 410); rise(buf, first - 1.5, first, 0.5)
    # 2. the blows: the groove with a hit on each
    groove(first, ribs, 10); bighit(buf, first, 1.4, 1); bighit(buf, swing, 0.8, 2); bighit(buf, bite, 1.1, 3)
    ostinato(buf, first, ribs, FINALE, s16, 0.1, seed=2)
    # 3. the ribs in slow time: sub drops on a slow beat, a cluster swelling, a reversed cymbal into the scream
    cl = (50, 51, 57, 62); d = scream - ribs
    if d > 0.1: add(buf, lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in cl for dd in (-0.004, 0.004)), 1500) * np.linspace(0.2, 1, ns(d)) ** 2 * 0.05, ribs); add(buf, drone[:ns(d)] * 0.08, ribs)
    for k, t0 in enumerate(np.arange(ribs, scream - 0.35, 0.72)): add(buf, sub(1.1), t0, 0.6); add(buf, taiko(1.2, 80 + k), t0, 0.7)
    rc = min(1.2, d); add(buf, revcym(rc, 271), scream - rc, 0.45)
    # 4. the scream: the groove again
    groove(scream, behind, 30, 0.9); bighit(buf, scream, 0.9, 4); ostinato(buf, scream, behind, FINALE, s16, 0.1, seed=3)
    # 5. from behind: strings climbing a semitone every half bar, drums, a trill, a roll and a riser; the wrist: a hit
    ostinato(buf, behind, catch, climb, s16, 0.1, per=8, rise_=ramp(behind, catch, 0.7, 1.15), seed=4); drums(buf, behind, catch, b, 40, 0.75)
    tr = lp(saw(2 * np.pi * mtof(81) * t) * (np.sign(np.sin(2 * np.pi * 7 * t)) * 0.5 + 0.5), 3000) + lp(saw(2 * np.pi * mtof(82) * t), 3000) * (0.5 - 0.5 * np.sign(np.sin(2 * np.pi * 7 * t)))
    add(buf, tr * win(behind, catch, 0.2, 0.02) * 0.025, 0)
    roll(buf, catch - 1.2, catch, 0.12, 0.6, 430); rise(buf, catch - 1.2, catch, 0.45); bighit(buf, catch, 1.3, 5)
    # 6. the memory: strings, choir and lighter drums all through; plucks counting to 720,000, a hit on the thousand smaller hands;
    #    sad brass on the lesson; a stab on every punch
    ostinato(buf, catch + 0.05, up, FINALE, s16, 0.075, seed=5); groove(catch, every, 50, 0.55)
    add(buf, choir * win(catch + 0.3, up, 0.8, 0.3) * 0.04, 0); add(buf, drone * win(catch + 0.6, every, 1.0, 0.5) * 0.06, 0)
    for i in range(int((smaller - count) / (b / 2))):
        t0 = count + i * b / 2; n = [62, 65, 69, 74, 69, 65][i % 6]
        if t0 < smaller - 0.1: add(buf, pan(pluck(mtof(n), 0.3, i, 0.35) * decay(0.3, 0.08), 0.5 * np.sin(i)), t0, 0.14 * min(1, (i + 4) / 18))
    hold(buf, (62, 65, 69), count, smaller, 0.025, 1500, 1.5, 0.1); bighit(buf, smaller, 1.0, 6)
    seq = [(50, 53, 57), (46, 50, 53), (41, 45, 48), (45, 49, 52)]; step = (every - taught) / 4
    for i, ch in enumerate(seq): hold(buf, tuple(n + 12 for n in ch), taught + i * step, taught + (i + 1) * step + 0.15, 0.035, 1100, 0.15, 0.25)
    k = 0
    while True:
        t0 = every + 0.4 + 1.25 * k
        if t0 > up - 0.4: break
        add(buf, taiko(1.1, 140 + k), t0, 0.95); add(buf, sawchord((50, 51, 57), 0.4, 0.15, 1800), t0, 0.07); add(buf, sub(0.6), t0, 0.25); k += 1
    # 7. up a mile: a roll, a riser, strings climbing, drums; the boom: a hit and a long sub
    roll(buf, up, boom, 0.12, 0.62, 400); rise(buf, up, boom, 0.6); drums(buf, up, boom, b, 60, 0.8)
    ostinato(buf, up, boom, climb, s16, 0.1, per=8, rise_=ramp(up, boom, 0.8, 1.2), seed=6)
    bighit(buf, boom, 1.5, 7); add(buf, sub(2.0, 50, 22), boom, 0.6); add(buf, drone * win(boom, place + 0.5, 0.05, 0.6) * 0.1, 0)
    # 8. no power, the place, the time: low strings in eighths climbing D Eb E F, a clock, drums on 1 and 3, a tremolo rising above
    ostinato(buf, boom + 0.25, suit, [(38, 3), (38, 3), (39, 3), (39, 3), (40, 3), (40, 3), (41, 4)], b / 2, 0.12, per=8, f=1800, rise_=ramp(boom, suit, 0.6, 1.1), seed=7)
    wood = np.sin(2 * np.pi * 1480 * T(0.05)) * decay(0.05, 0.008)
    for i in range(int((suit - place) / (b / 2))):
        t0 = place + 0.2 + i * b / 2
        if t0 < suit - 0.1: add(buf, wood, t0, 0.22 if i % 2 == 0 else 0.1)
    for k in range(int((suit - boom) / (2 * b)) + 1):
        t0 = boom + 0.25 + 2 * b * (k + 1)
        if t0 < suit - 0.2: add(buf, taiko(0.8 + 0.4 * (t0 - boom) / (suit - boom), 600 + k), t0, 0.8); add(buf, pan(snare(600 + k), 0.15), t0 + b, 0.3 + 0.2 * (t0 - boom) / (suit - boom))
    trem = lp(sum(saw(2 * np.pi * mtof(n) * t) for n in (57, 69)), 2000) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 10 * t)))
    add(buf, trem * win(place, suit, 0.6, 0.1) * np.clip((t - place) / max(suit - place, 0.1), 0, 1) * 0.04, 0)
    add(buf, drone * win(place, slow, 0.5, 0.3) * 0.07, 0)
    # 9. the suit: brass rising in D, strings, drums on every beat, the choir in major, a roll into 82 years
    seq = [(50, 57, 62), (46, 53, 58), (48, 55, 60), (50, 57, 62, 66)]; step = (slow - suit) / 4
    for i, ch in enumerate(seq): hold(buf, tuple(n + 12 for n in ch), suit + i * step, suit + (i + 1) * step + 0.1, 0.03 + 0.008 * i, 1600, 0.08, 0.15)
    ostinato(buf, suit, slow - 0.1, [(50, 4), (46, 4), (48, 4), (50, 4)], s16, 0.1, per=max(4, int(round(step / s16))), seed=8)
    add(buf, major * win(suit + step * 2, slow, 1.0, 0.1) * 0.035, 0)
    for i in range(int((slow - suit) / b)):
        t0 = suit + i * b
        if t0 < slow - 0.1: add(buf, taiko(0.5 + 0.5 * i * b / (slow - suit), 160 + i), t0, 0.85)
    roll(buf, slow - 1.0, slow - 0.05, 0.15, 0.6, 450)
    # 10. 82 years: one high note and two heartbeats, a reversed cymbal into the punch
    hold(buf, (86,), slow, punch - 0.12, 0.02, 4000, 0.2, 0.05); beat(slow + 0.15, 0.6); beat(slow + 0.95, 0.6)
    rc = min(1.0, punch - slow); add(buf, revcym(rc, 281), punch - rc, 0.5)
    # 11. the punch: everything; the choir over his flight, the march, a hit on the board; a drum and a sub drop with each bank of lights
    bighit(buf, punch, 1.6, 8, (50, 57, 62, 66, 69)); add(buf, taiko(1.5, 171), punch + 0.02, 1.0); add(buf, sub(2.5, 55, 20), punch, 0.8)
    add(buf, major * win(punch, dur, 0.05, 1.2) * np.clip(1 - (t - dark) / max(dur - dark, 0.1), 0, 1) ** 1.5 * 0.06, 0)
    seq = [(50, 57, 62, 66), (43, 50, 55, 59), (45, 52, 57, 61), (50, 57, 62, 66)]; step = (board - punch) / 4
    for i, ch in enumerate(seq): hold(buf, tuple(n + 12 for n in ch), punch + i * step, punch + (i + 1) * step + 0.1, 0.04, 1800, 0.05, 0.15)
    groove(punch + 4 * b, board, 70, 0.85); ostinato(buf, punch + 2 * b, board, [(50, 4), (43, 4), (45, 4), (50, 4)], s16, 0.09, per=max(4, int(round(step / s16))), seed=9)
    bighit(buf, board, 1.3, 9, (50, 57, 62, 66))
    hold(buf, (38, 50, 57, 62, 66), board, dur, 0.045, 1500, 0.05, max(0.3, dur - dark))
    for i in range(4):
        t0 = dark + 0.275 * (i + 1)
        if t0 < dur - 0.1: add(buf, sub(0.9, 52, 24), t0, 0.5); add(buf, taiko(0.9, 190 + i), t0, 0.6)
    out = reverb(buf[:ns(dur)], 1.6, 0.22)[:ns(dur)]
    return out * np.clip((dur - t) / 0.3, 0, 1)[:, None]

def music_ordered(dur, m):
    """Chapter XII of the dummy episode (What you ordered), the end of the film, on its marks (seconds from its start): a low drone in
    the glass and one deep note after "What you ordered"; strings stepping up Dm Bb F C with a choir and drums closing in on the
    helicopter's pull-back, the biggest hit on the photograph, the choir held through "to the inch"; a shimmer for the oracle and a dark
    stab on who made you; a cold pulse in the Room that stops dead when the door shuts; one low note on his signature; a warm pad for the
    evening and a slow piano from "He taught you"; then the finale: Bb F C Dm with choir and drums, cut to black on a D major hit."""
    buf = np.zeros((ns(dur) + SR, 2)); t = T(dur)
    say, ordered, heli, match, oracle, made, room, shut, sig, eve, taught, he2, name, rounds, rword, how, hit_ = (m[k] for k in (
        'say', 'ordered', 'heli', 'match', 'oracle', 'made', 'room', 'shut', 'sig', 'eve', 'taught', 'he2', 'name', 'rounds', 'rword', 'how', 'hit'))
    win = lambda a, z, fi=0.05, fo=0.3: np.clip((t - a) / fi, 0, 1) * np.clip((z - t) / fo, 0, 1)
    def chord(ns_, d, tau, f=1600): return lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in ns_ for dd in (-0.004, 0.004)) * decay(d, tau) * np.minimum(1, T(d) / 0.01), f)
    def held(ns_, a, z, g0, g1=None, f=1300, fi=0.2, fo=0.3):           # strings held from a to z, the gain going g0 -> g1
        d = z - a
        if d > 0.05: add(buf, lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in ns_ for dd in (-0.003, 0.003)), f) * fade(np.ones(ns(d)), fi, fo) * np.linspace(g0, g0 if g1 is None else g1, ns(d)), a)
    def vox(ns_, a, z, g, fi=0.6, fo=0.6, vib=5.2):                       # a wordless choir
        d = z - a
        if d <= 0.05: return
        tt = T(d); add(buf, sum(np.sin(2 * np.pi * mtof(n) * tt * (1 + 0.004 * np.sin(2 * np.pi * vib * tt + n))) + 0.3 * np.sin(4 * np.pi * mtof(n) * tt) for n in ns_) * fade(np.ones(ns(d)), fi, fo), a, g)
    def hit(t0, big=1.0, seed=0, notes=(38, 50, 57, 62, 65)):
        add(buf, taiko(1.3 * big, 70 + seed), t0, 1.0); add(buf, cym(1.4, 280 + seed), t0, 0.35 * big); add(buf, chord(notes, 0.9, 0.35, 2200), t0, 0.08 * big)
    def riser(a, z, g=0.6):
        rz = z - a
        if rz <= 0.05: return
        u = np.linspace(0, 1, ns(rz)); add(buf, sweep(noise(rz, int(a * 10) + 500), 300, 6000) * u ** 2 * g, a)
        add(buf, lp(saw(glide(mtof(38), mtof(62), rz, 1.0)), 1800) * u ** 2 * 0.07, a)
    def drums(a, z, n, g=0.7, seed=0):                                      # hits closing in: far apart, then faster and harder
        for k in range(n):
            u = k / n; t0 = a + (z - a) * (1 - (1 - u) ** 1.6)
            if t0 < z - 0.08: add(buf, pan(taiko(0.5 + 0.6 * u, seed + k), 0.3 * np.sin(k)), t0, g)
    drone = lp(saw(2 * np.pi * mtof(26) * t) + saw(2 * np.pi * mtof(38) * t * 1.003), 260)
    # 1. the glass: a drone, one thin high line; a deep note after "What you ordered"
    add(buf, drone * win(0, heli + 0.5, 2.0, 0.6) * 0.07, 0)
    hi = (np.sin(2 * np.pi * mtof(81) * t) + np.sin(2 * np.pi * mtof(81) * 1.003 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * t))
    add(buf, hi * win(say, heli, 1.0, 0.3) * 0.018, 0)
    add(buf, taiko(0.9, 71), ordered + 0.55, 0.8); add(buf, chord((26, 38, 45, 50), 2.4, 0.9, 900), ordered + 0.55, 0.09)
    # 2. the pull-back: strings a step up every quarter, a choir, drums closing in, a riser; the photograph: the biggest hit
    D = match - heli
    for i, ch in enumerate([(38, 50, 53, 57, 62), (34, 50, 53, 58, 62), (41, 48, 53, 57, 60), (36, 48, 52, 55, 60)]):
        held(ch, heli + i * D / 4, heli + (i + 1) * D / 4 + 0.05, 0.02 + 0.03 * i, 0.04 + 0.03 * i, 900 + 500 * i, 0.15, 0.05)
    vox((50, 57, 62, 65), heli + D * 0.35, match, 0.03, fi=1.5, fo=0.05)
    drums(heli + D * 0.4, match, 14, 0.7, 80); riser(match - 1.6, match, 0.55)
    hit(match, 1.5, 1, (26, 38, 50, 57, 62, 65))
    vox((50, 57, 62, 65, 69), match, oracle - 0.2, 0.05, fi=0.05, fo=1.2); held((38, 45, 50, 53), match, oracle - 0.2, 0.04, None, 1100, 0.05, 1.2)
    add(buf, drone * win(match, oracle + 0.4, 0.1, 1.0) * 0.06, 0)
    # 3. the oracle: a shimmer high up; who made you: a dark stab
    shim = sum(np.sin(2 * np.pi * mtof(n) * t * (1 + 0.002 * k)) for k, n in enumerate((86, 89, 93))) * (0.55 + 0.45 * np.sin(2 * np.pi * 7.5 * t))
    add(buf, shim * win(oracle - 0.2, made + 0.3, 0.8, 0.2) * 0.01, 0)
    add(buf, taiko(1.2, 90), made, 1.0); add(buf, chord((22, 34, 41, 46, 49), 2.8, 1.0, 1100), made, 0.12)
    # 4. the Room: a cold pulse, a thin clinical tone, a cluster swelling under them; all of it stops dead when the door shuts
    for i in range(int((shut - room) / 0.8) + 1):
        t0 = room + 0.3 + i * 0.8
        if t0 < shut - 0.1: add(buf, np.sin(glide(75, 48, 0.3)) * decay(0.3, 0.08), t0, 0.45)
    tone = (np.sin(2 * np.pi * mtof(88) * t) + np.sin(2 * np.pi * mtof(88) * 1.002 * t)) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t))
    add(buf, tone * win(room + 0.3, shut, 1.5, 0.01) * 0.008, 0)
    d = shut - room
    if d > 0.5: add(buf, lp(sum(saw(2 * np.pi * mtof(n) * T(d) * (1 + dd)) for n in (38, 39, 45, 50) for dd in (-0.004, 0.004)), 900) * np.linspace(0, 1, ns(d)) ** 2 * fade(np.ones(ns(d)), 0.5, 0.005) * 0.05, room)
    held((26, 38), sig, sig + 2.2, 0.06, None, 500, 0.6, 1.2)                # his signature: one low note
    # 5. evening: a warm pad; a slow piano from "He taught you"; the bass steps down under "He does not know your name"
    vox((53, 57, 60, 65), eve + 0.3, rounds + 0.2, 0.012, fi=2.5, fo=0.6, vib=4.5); held((41, 53), eve + 0.5, he2, 0.018, None, 600, 2.0, 0.4)
    for dt, n in ((0.0, 69), (0.62, 67), (1.24, 65), (1.86, 67)): add(buf, pan(epiano(n, 1.6), -0.15), taught + dt, 0.07)
    for i, n in enumerate((69, 72, 70, 69)): add(buf, pan(epiano(n, 1.8), 0.15), he2 + (name - he2) * i / 3, 0.07)
    held((38, 50), he2, name + 0.1, 0.02, None, 600, 0.3, 0.1); held((34, 46), name, rounds + 0.1, 0.022, None, 600, 0.1, 0.1)
    # 6. the finale: Bb F C Dm rising, choir and drums, a hit on "rounds", drums closing in on the last word; cut to black on D major
    fin = [(rounds, (34, 46, 50, 53, 58)), (rword, (41, 45, 48, 53, 57)), (how, (36, 48, 52, 55, 60)), (how + (hit_ - how) * 0.5, (38, 50, 53, 57, 62))]
    for i, (a, ch) in enumerate(fin):
        z = fin[i + 1][0] + 0.05 if i + 1 < len(fin) else hit_
        held(ch, a, z, 0.04 + 0.015 * i, 0.055 + 0.015 * i, 1000 + 400 * i, 0.4 if i == 0 else 0.06, 0.04)
    vox((50, 57, 62, 65, 69), rounds + 0.3, hit_, 0.035, fi=1.5, fo=0.02)
    hit(rword, 1.1, 5, (34, 46, 53, 58, 62)); drums(how, hit_, 12, 0.75, 100); riser(hit_ - 1.8, hit_, 0.6)
    add(buf, taiko(1.8, 99), hit_, 1.0); add(buf, taiko(1.2, 98), hit_ + 0.02, 0.6); add(buf, cym(2.4, 299), hit_, 0.45)
    add(buf, chord((26, 38, 45, 50, 54, 57, 62, 66, 69), dur - hit_ + 0.5, 1.4, 2600), hit_, 0.1); vox((50, 54, 57, 62, 66), hit_, dur, 0.05, fi=0.02, fo=1.6)
    return reverb(buf[:ns(dur)], 1.8, 0.25)[:ns(dur)]

MUSIC = dict(ordered=(music_ordered, -31), paragon=(music_paragon, -28.5), walk=(music_walk, -28), thousand=(music_thousand, -31), clash=(music_clash, -30), after=(music_after, -33), chip8=(music_chip, -31), hook=(music_hook, -33), lofi=(music_lofi, -33.5), mystery=(music_mystery, -33.5), pep=(music_pep, -32), pizz=(music_pizz, -33))      # piece, RMS in dBFS before ducking


# ---- assembly --------------------------------------------------------------------------------------------------------------
def rms(x): return float(np.sqrt(np.mean(np.square(x)) + 1e-12))
def level(x, spec):
    if isinstance(spec, tuple): return x * (db(spec[1]) / rms(x))
    return norm(x, db(spec))
def write(path, x):
    y = np.clip(x, -1, 1); w = wave.open(str(path), 'wb'); w.setnchannels(y.shape[1] if y.ndim == 2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
def read(path):
    w = wave.open(str(path), 'rb'); assert w.getsampwidth() == 2; x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768; ch, sr = w.getnchannels(), w.getframerate(); w.close()
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    return signal.resample_poly(x, SR, sr) if sr != SR else x
def envelope(x, att=0.03, rel=0.35):                                       # how loud the voice is, 0..1, with a slow release
    a = np.abs(signal.sosfilt(sos('low', 12), np.abs(x))) ; a = a / (np.percentile(a, 95) + 1e-9); e = np.clip(a * 1.5, 0, 1)
    out = np.empty_like(e); k_a, k_r = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR)); y = 0.0
    for i in range(0, len(e), 48):                                         # 1 ms steps are plenty
        v = e[i]; y = v + (y - v) * (k_a ** 48 if v > y else k_r ** 48); out[i:i + 48] = y
    return out
def limiter(x, ceil, look=0.004):                                          # look-ahead peak limiter: gain never above what the next 4 ms need
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    peak = np.max(np.abs(x), 1); n = ns(look)
    need = np.minimum(1, ceil / np.maximum(maximum_filter1d(peak, 2 * n + 1), 1e-9)); g = uniform_filter1d(need, n); return x * np.minimum(g, need)[:, None]
def lufs(x):                                                               # integrated loudness, ITU-R BS.1770-4 (K-weighting, gated), 48 kHz
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], stereo(x), axis=0)
    y = signal.lfilter([1.0, -2.0, 1.0], [1, -1.99004745483398, 0.99007225036621], y, axis=0)
    blk, hop = ns(0.4), ns(0.1); z = np.array([np.sum(np.mean(y[i:i + blk] ** 2, 0)) for i in range(0, len(y) - blk + 1, hop)])
    l = -0.691 + 10 * np.log10(z + 1e-12); z = z[l > -70]; rel = -0.691 + 10 * np.log10(np.mean(z)) - 10; z = z[-0.691 + 10 * np.log10(z + 1e-12) > rel]
    return float(-0.691 + 10 * np.log10(np.mean(z)))
def true_peak(x): return float(20 * np.log10(np.max(np.abs(signal.resample_poly(x, 4, 1, axis=0))) + 1e-12))
def master(x, target, tp=-1.0):                                            # one gain for the whole film, then the limiter; repeated until both numbers hold
    ceil = tp - 0.3
    for _ in range(4):
        y = x
        for _ in range(6):
            y = limiter(y * db(target - lufs(y)), db(ceil))
            if abs(lufs(y) - target) < 0.05: break
        over = true_peak(y) - tp
        if over <= 0.02: return y
        ceil -= over + 0.05                                                # inter-sample peaks went over: lower the ceiling and redo
    return y * db(-max(0.0, true_peak(y) - tp))

def true(x): return np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)        # the peaks between the samples too: a phone and an encoder see those
def limit(x, ceil, look=0.004):                                            # the limiter that looks at them
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    peak = true(x); n = ns(look); need = np.minimum(1, ceil / np.maximum(maximum_filter1d(peak, 2 * n + 1), 1e-9)); return x * np.minimum(uniform_filter1d(need, n), need)[:, None]
def master_true(x, target, tp=-1.0):                                       # like master(), for dense blows: that one lowers the ceiling for the whole film when one spot goes over between two samples
    g = target - lufs(x)
    for _ in range(8):
        y = limit(x * db(g), db(tp - 0.15)); d = target - lufs(y)
        if abs(d) < 0.05: break
        g += d
    return y * db(-max(0.0, true_peak(y) - tp))

def main():
    ep = sys.argv[1]; build = HERE / 'build' / ep; info = json.loads((build / 'cues.json').read_text()); dur = info['duration']
    if '--to' in sys.argv: dur = min(dur, float(sys.argv[sys.argv.index('--to') + 1]))      # an excerpt: the first seconds of the film
    t_from = float(sys.argv[sys.argv.index('--from') + 1]) if '--from' in sys.argv else 0.0   # an excerpt from here (mix.wav starts there)
    N = ns(dur - t_from) + 1
    target = float(sys.argv[sys.argv.index('--lufs') + 1]) if '--lufs' in sys.argv else -14.0
    vo = read(build / 'narration.wav')[ns(t_from):]; vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
    vo = shelf(vo, 6500, -3.0)                                             # the TTS voice carries 5 dB more above 6 kHz than the reference mixes: take 3 back
    duck = envelope(vo)
    sfx, beds, mus = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2)); report = []
    def put(buf, x, t0, g=1.0):                                            # add() that also takes a start before the excerpt
        x = stereo(x); i = int(round((t0 - t_from) * SR))
        if i < 0: x = x[-i:]; i = 0
        if i >= len(buf) or len(x) == 0: return
        n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * g
    for c in info['cues']:
        if c['t'] >= dur or c.get('to', c['t'] + 6) <= t_from: continue
        name = c['sfx']; a = {k: v for k, v in c.items() if k not in ('t', 'sfx', 'gain', 'to', 'pan')}
        if 'to' in c: a['dur'] = c['to'] - c['t']
        if name == 'music':
            fn, lv = MUSIC[c['id']]; x = level(fn(a['dur'], c['marks']) if 'marks' in c else fn(a['dur']), ('rms', lv)); put(mus, x, c['t'], c.get('gain', 1)); report.append((c['t'], 'music:' + c['id'], a['dur'])); continue
        x = SFX[name](**a); x = stereo(np.asarray(x, dtype=np.float64)); x = level(x, G[name]) * c.get('gain', 1)
        if 'pan' in c: x = pan(x.mean(1), c['pan'])
        put(beds if name in BEDS else sfx, x, c['t']); report.append((c['t'], name, len(x) / SR))
    d2 = duck[:, None]
    mix_m = mus * (1 - 0.45 * d2); mix_b = beds * (1 - 0.3 * d2)         # the voice pushes music down 5 dB and beds 3 dB
    bus = sfx + mix_b + mix_m; bus = np.stack([hp(bus[:, k], 30) for k in range(2)], 1)      # nothing useful lives under 30 Hz
    voice = np.stack([vo, vo], 1)                                          # dead centre, full level in both channels
    pre = voice + bus
    tail = ns(0.3); pre[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 2  # the excerpt ends here: no click on the last frame
    mix = master(pre, target)
    write(build / 'mix.wav', mix)
    k = db(target - lufs(pre))                                             # the stems get the same gain as the mix, without its limiter
    if '--stems' in sys.argv:
        write(build / 'voice.wav', voice * k); write(build / 'sfx.wav', (sfx + mix_b) * k); write(build / 'music.wav', mix_m * k)
    sp = vo[np.abs(vo) > 0.01]; q = lambda x: 20 * np.log10(rms(x) + 1e-12)
    print(f'{len(report)} cues, {dur:.2f} s -> {build / "mix.wav"}')
    print(f'before the master, dBFS: voice rms {q(sp):.1f} peak {20 * np.log10(np.max(np.abs(vo))):.1f} | sfx rms {q(sfx):.1f} peak {20 * np.log10(np.max(np.abs(sfx)) + 1e-9):.1f} | beds rms {q(mix_b):.1f} | music rms {q(mix_m):.1f}')
    print(f'master: gain {20 * np.log10(k):+.1f} dB -> {lufs(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, limited samples {100 * np.mean(np.max(np.abs(pre * k), 1) > db(-1.3)):.2f} %')

if __name__ == '__main__':
    main()
