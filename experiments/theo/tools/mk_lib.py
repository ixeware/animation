"""A sound for every name: the pictures of a film made with engine/mk drop cues by name ('door_bell', 'whoosh_big', 'pen_cross'),
and this library knows what each of them sounds like and how loud it stands in the film. Everything is synthesized (sound.py, mk_sfx.py).

    import mk_lib as L
    x, db = L.make('whoosh_big', seed=3)        x: mono or stereo samples, db: the level of its peak in the film before mastering
    python3 tools/mk_lib.py build/asleep/cues.json      which names of a film are not known yet
"""
import re, sys
import numpy as np
from scipy import signal
import sound as S, mk_sfx as X
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, norm, ns, pan, reverb, rng, saw, sq, stereo, sweep

# ---- tools ----------------------------------------------------------------------------------------------------------------------------
def lay(d, *L):                                                              # (when, sound, gain, place left..right): each sound at peak 1 before its gain
    o = np.zeros((ns(d), 2))
    for q in L:
        t, x, g, p = (tuple(q) + (1.0, None))[:4] if len(q) < 4 else q; x = norm(np.asarray(x, float)); x = pan(x if x.ndim == 1 else x.mean(1), p) if p is not None else stereo(x); i = ns(max(0, t)); n = min(len(x), len(o) - i)
        if n > 0: o[i:i + n] += x[:n] * g
    return o
def curve(d, pts): return np.interp(np.linspace(0, 1, ns(d)), [p[0] for p in pts], [p[1] for p in pts])
def env(d, a=0.01, r=0.1): t = T(d); return np.clip(t / max(a, 1e-4), 0, 1) * np.clip((d - t) / max(r, 1e-4), 0, 1)
def room(x, size=0.7, mix=0.18): return reverb(x, size, mix)
def hall(x, size=1.8, mix=0.26): return reverb(x, size, mix)
def bell(f, d=1.0, parts=((1, 1, 1), (2.76, 0.5, 0.5), (5.4, 0.3, 0.3), (8.9, 0.14, 0.18)), tau=0.35): t = T(d); return X.soft(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (tau * u)) for m, a, u in parts), 0.0006)
def clink(f=3200, d=0.22, tau=0.05): return bell(f, d, ((1, 1, 1), (1.47, 0.7, 0.8), (2.31, 0.5, 0.5), (3.9, 0.2, 0.3)), tau)
def clang(f=420, d=1.4, tau=0.4, s=1): return X.soft(bell(f, d, ((1, 1, 1), (1.47, 0.8, 0.8), (2.09, 0.7, 0.7), (2.56, 0.6, 0.55), (3.42, 0.4, 0.4), (4.1, 0.3, 0.3), (6.3, 0.16, 0.15)), tau) + bp(noise(d, s), 1200, 7000) * decay(d, 0.008) * 1.6, 0.0004)
def knock(f=220, d=0.18, tau=0.03, s=1): return X.soft(np.sin(glide(f * 1.25, f, d, 0.4)) * decay(d, tau) + 0.5 * np.sin(2 * np.pi * f * 2.42 * T(d)) * decay(d, tau * 0.5) + bp(noise(d, s), 500, 3200) * decay(d, 0.005) * 1.1, 0.0004)
def clunk(f=150, metal=0.4, s=1): d = 0.35; return X.soft(np.sin(glide(f * 1.6, f * 0.7, d, 0.35)) * decay(d, 0.05) * 1.2 + bp(noise(d, s), 350, 2600) * decay(d, 0.014) * 1.2 + metal * clink(f * 5.1, d, 0.06), 0.0005)
def many(d, n, fn, s=1, shape=1.0, g=(0.3, 1.0), width=0.8, fall=None):      # n little sounds strewn over d seconds; shape > 1: most of them early
    r = rng(s); o = np.zeros((ns(d), 2)); L = [norm(fn(s * 31 + i)) for i in range(min(n, 9))]
    for i in range(n):
        t = (d - 0.05) * r.random() ** shape; x = L[i % len(L)]; k = r.uniform(*g) * (np.exp(-t / fall) if fall else 1); i0 = ns(t); m = min(len(x), len(o) - i0); o[i0:i0 + m] += pan(x[:m], r.uniform(-width, width)) * k
    return o
def grit(d=0.8, n=40, f=(400, 3000), s=1, shape=1.7, fall=None):              # little stones, crumbs, splinters
    def one(q): r = rng(q); dd = r.uniform(0.008, 0.035); a = r.uniform(*f); return bp(r.standard_normal(ns(dd)), a, min(a * 2.2, 15000)) * decay(dd, dd / 4)
    return many(d, n, one, s, shape, fall=fall or d * 0.5)
def crackle(d=0.5, rate=130, f=(900, 6500), s=1, e=None): n = int(d * rate); y = grit(d, n, f, s, 1.0, 99); return y * (np.hanning(ns(d)) if e is None else e)[:, None]
def hiss(d=0.6, f=(2600, 9000), a=0.02, r=0.4, s=1): return bp(noise(d, s), *f) * env(d, a, r)
def breathy(d, f0, f1, s=1, a=0.35): u = np.linspace(0, 1, ns(d)); e = np.where(u < a, u / a, 1 - (u - a) / (1 - a)); return sweep(noise(d, s), f0, f1, 1.7) * np.clip(e, 0, 1) ** 1.3
def ph(d, pts, vib=0.0, rate=5.6): return 2 * np.pi * np.cumsum(curve(d, pts) * (1 + vib * np.sin(2 * np.pi * rate * T(d)))) / SR
VOW = {'a': ((720, 1), (1150, 0.6), (2600, 0.16)), 'o': ((450, 1), (820, 0.5), (2500, 0.06)), 'u': ((330, 1), (740, 0.3), (2300, 0.03)), 'm': ((260, 1), (1000, 0.1), (2200, 0.05)), 'e': ((520, 1), (1750, 0.5), (2500, 0.2)), 'i': ((310, 1), (2200, 0.45), (3000, 0.25)), 'w': ((950, 1), (1500, 0.7), (3000, 0.3))}
def vox(d, pts, v0='a', v1=None, k=None, breath=0.1, rough=0.0, vib=0.01, s=1, a=0.04, r=0.12, size=1.0):
    """One throat: a tone that follows pts ((0..1, Hz), ...), through the vowel v0 (and on to v1 along k)."""
    n = ns(d); q = rng(s); jit = lp(q.standard_normal(n), 9) * 0.6; p = 2 * np.pi * np.cumsum(curve(d, pts) * (1 + jit + vib * np.sin(2 * np.pi * 5.6 * T(d)))) / SR; src = saw(p) * (1 - rough * 0.5 * (1 + np.sign(np.sin(p * 0.5)))) + breath * q.standard_normal(n)
    f = lambda v: sum(g * bp(src, h * size * 0.87, h * size * 1.15) for h, g in VOW[v]); y = f(v0)
    if v1: w = curve(d, k or ((0, 0), (1, 1))); y = y * (1 - w) + f(v1) * w
    return y * env(d, a, r)
def crowd(d=1.0, s=113, n=16, f=(120, 300), v='a', up=0.0, a=0.05): q = VOW[v]; return X.ooh(d, s, n, f, up, (q[0][0], q[1][0]))
def rep(fn, times, d, g=None): return lay(d, *[(t, fn(i), 1.0 if g is None else g[i % len(g)], 0.18 * (-1) ** i) for i, t in enumerate(times)])
def every(dt, n, t0=0.0, sway=0.0): return [t0 + i * dt * (1 + sway * (i % 2)) for i in range(n)]

# ---- feet -------------------------------------------------------------------------------------------------------------------------------
def foot(kind='soft', s=1):
    if kind == 'shoe': return lay(0.2, (0, knock(130, 0.16, 0.025, s), 0.9), (0.012, bp(noise(0.05, s), 900, 4200) * decay(0.05, 0.006), 0.5))
    if kind == 'boot': return lay(0.3, (0, knock(105, 0.2, 0.04, s), 1), (0.01, bp(noise(0.08, s), 700, 3600) * decay(0.08, 0.01), 0.5), (0.03, clink(4100, 0.2, 0.05), 0.12))
    if kind == 'bare': return lay(0.16, (0, bp(noise(0.12, s), 260, 1700) * decay(0.12, 0.013), 1), (0, np.sin(glide(120, 80, 0.14)) * decay(0.14, 0.03), 0.55))
    if kind == 'slip': return lay(0.3, (0, bp(noise(0.12, s), 220, 1300) * decay(0.12, 0.016), 0.9), (0.05, bp(noise(0.2, s + 1), 1400, 5200) * np.hanning(ns(0.2)) ** 2, 0.22))
    if kind == 'wood': return lay(0.25, (0, knock(180, 0.2, 0.035, s), 1), (0, bp(noise(0.08, s), 300, 1600) * decay(0.08, 0.012), 0.7))
    if kind == 'heel': return lay(0.2, (0, knock(420, 0.14, 0.02, s), 1), (0.05, knock(300, 0.12, 0.016, s + 3), 0.35))
    if kind == 'metal': return lay(0.5, (0, foot('bare', s), 0.7), (0, clang(310, 0.5, 0.12, s), 0.4))
    if kind == 'giant': return lay(1.5, (0, X.punch(1.7, s, 0.5, 0.35), 1), (0, X.boom2(1.4, s + 5, 0.8, 0.25), 0.7), (0.05, grit(1.1, 24, (300, 1800), s), 0.18))
    if kind == 'far': return lp(foot('shoe', s).mean(1), 900)
    return lay(0.16, (0, S.step(s), 1))
def walk(kind, n=4, dt=0.42, d=None, g=None, s=1): return rep(lambda i: foot(kind, s + i), every(dt, n), d or n * dt + 0.8, g)

# ---- people ------------------------------------------------------------------------------------------------------------------------------
def snore(d=2.0, s=1, k=1.0, small=False):                                   # in: a rattle in the nose; out: a long soft whistle
    a = d * 0.46; n = ns(a); t = T(a); u = t / a; f = 34 + 9 * u; p = np.cumsum(f) / SR; imp = np.zeros(n); q = np.flatnonzero(np.diff(np.floor(p)) > 0); imp[q] = rng(s).uniform(0.6, 1, len(q)); src = lp(imp, 3000) * 7 + 0.05 * noise(a, s); ins = (bp(src, 330, 560) + 0.7 * bp(src, 900, 1400) + 0.18 * bp(src, 2200, 3000)) * np.sin(np.pi * np.clip(u * 1.04, 0, 1)) ** 0.7
    b = d * 0.42; v = T(b) / b; out = bp(noise(b, s + 1), 500, 1900) * np.sin(np.pi * v ** 0.6) ** 1.3 + 0.9 * np.sin(glide(1080 if small else 860, 690 if small else 560, b)) * np.sin(np.pi * v ** 0.7) ** 2 * 0.35
    return lay(d, (0, ins, 0.55 if small else 1.0 * k), (d * 0.53, out, 0.42 if small else 0.5))
def yawn(d=1.5, s=1, f=150): return lay(d + 0.2, (0, vox(d, ((0, f * 0.95), (0.25, f * 1.6), (0.6, f * 1.35), (1, f * 0.7)), 'u', 'a', ((0, 0), (0.25, 1), (0.6, 0.9), (1, 0)), 0.3, 0, 0.004, s, 0.25, 0.4), 0.8), (0, breathy(d, 700, 1800, s, 0.4), 0.3))
def gasp(d=0.34, s=1): return lay(d + 0.1, (0, sweep(noise(d, s), 900, 3800, 1.8) * np.linspace(0, 1, ns(d)) ** 1.5 * env(d, 0.01, 0.03), 1), (0.05, vox(d * 0.7, ((0, 230), (1, 330)), 'a', s=s, breath=0.6, a=0.06, r=0.04), 0.25))
def breath(d=0.8, inn=True, s=1): return breathy(d, 700 if inn else 1700, 2300 if inn else 600, s, 0.6 if inn else 0.25)
def oof(s=1, f=170): return lay(0.4, (0, vox(0.26, ((0, f * 1.3), (1, f * 0.62)), 'u', 'o', None, 0.4, 0.2, 0, s, 0.008, 0.14), 1), (0, breathy(0.3, 1500, 500, s, 0.1), 0.35))
def yell(d=1.2, f=((0, 300), (0.2, 430), (1, 210)), v='a', s=1, rough=0.25): return lay(d + 0.1, (0, vox(d, f, v, None, None, 0.2, rough, 0.02, s, 0.03, 0.25), 1))
def growl(d=1.0, f=62, s=1, up=1.0): t = T(d); return vox(d, ((0, f * 0.8), (0.4, f * 1.15 * up), (1, f * 0.7)), 'o', 'a', ((0, 0), (0.5, 0.7), (1, 0)), 0.7, 0.6, 0, s, 0.12, 0.3) * (0.72 + 0.28 * np.sign(np.sin(2 * np.pi * 27 * t)))
def howl(d=2.0, s=1): x = vox(d, ((0, 290), (0.16, 560), (0.6, 610), (1, 330)), 'u', 'o', ((0, 0), (0.4, 0.6), (1, 0)), 0.05, 0, 0.012, s, 0.12, 0.5); return hall(x, 2.4, 0.4)
def mew(s=1): return lay(0.6, (0, vox(0.5, ((0, 520), (0.35, 880), (1, 610)), 'i', 'a', ((0, 0), (0.45, 1), (1, 0.4)), 0.06, 0, 0.01, s, 0.03, 0.16, 1.5), 1))
def chirp(s=1): r = rng(s); f = r.uniform(3000, 4300); d = r.uniform(0.05, 0.09); return np.sin(glide(f, f * r.uniform(1.12, 1.4), d, 0.6)) * np.hanning(ns(d))
def birds(d=1.2, s=1):                                                       # two birds in the morning, a phrase each
    r = rng(s); L = []
    for side in (-0.55, 0.5):
        t = r.uniform(0.0, 0.25); f = r.integers(1, 999)
        while t < d - 0.15:
            for k in range(int(r.integers(2, 5))): L.append((t + k * 0.085, chirp(int(f) + k % 3), r.uniform(0.5, 1), side + r.uniform(-0.1, 0.1)))
            t += r.uniform(0.45, 0.9)
    return room(lay(d + 0.2, *L), 0.9, 0.2)

# ---- iron, chains, glass, stone ----------------------------------------------------------------------------------------------------------
def chain(d=0.8, rate=26, s=1, e=None, f=(1700, 5200)): r = rng(s); n = int(d * rate); y = many(d, n, lambda q: clink(rng(q).uniform(*f), 0.12, 0.022), s, 1.0, (0.35, 1)); return y * (np.ones(ns(d)) if e is None else e)[:, None]
def spin_air(d=0.9, rate=2.6, f=(260, 1500), s=1): t = T(d); w = 0.5 + 0.5 * np.sin(2 * np.pi * rate * t - 1.2); return pan((bp(noise(d, s), *f) * 0.9 + lp(noise(d, s + 1), 220) * 1.5) * w ** 2.2, 0) * np.stack([1 - 0.6 * w, 0.4 + 0.6 * w], 1) * env(d, 0.05, 0.1)[:, None]
def shatter(d=1.3, s=1, n=60, big=1.0): return lay(d + 0.1, (0, hp(noise(0.25, s), 2600) * decay(0.25, 0.045), 0.9), (0, bp(noise(0.3, s + 1), 700, 3000) * decay(0.3, 0.03), 0.5 * big), (0.01, many(d, n, lambda q: clink(rng(q).uniform(2400, 7600), 0.16, 0.03), s, 2.0, fall=d * 0.4), 1.0))
def tinkle(d=1.2, n=26, s=1, f=(2600, 7600)): return many(d, n, lambda q: clink(rng(q).uniform(*f), 0.2, 0.05), s, 1.1, (0.2, 1), fall=d)
def smash(d=1.4, s=1, big=1.0, f=(250, 2200)): return lay(d + 0.1, (0, X.punch(1.2 * big, s, 0.72, 0.8), 1), (0, X.boom2(d, s + 3, 0.8 * big, 0.7), 0.6), (0.02, grit(d, int(70 * big), f, s, 2.0), 0.5))
def wall(d=2.2, s=1, big=1.0, wood=0.5): return lay(d + 0.1, (0, X.boom2(d, s, 1.1 * big, 0.9), 1), (0, X.punch(1.7, s + 1, 0.65), 0.9), (0.03, X.woodcrash(min(d, 1.7), s + 2, 44, 0.6), wood), (0.05, grit(d, 90, (220, 1800), s, 1.8), 0.4))
def blast(d=2.8, s=1, big=1.0): return lay(d + 0.1, (0, X.punch(1.6, s, 0.85), 1), (0, X.boom2(d, s + 7, big, 1.0), 0.95), (0.0, hp(noise(0.12, s), 3000) * decay(0.12, 0.016), 0.35))
def blade(f=2500, d=1.2, s=1, draw=False): x = lay(d + 0.1, (0.02 if draw else 0, bell(f, d, ((1, 1, 1), (1.51, 0.6, 0.8), (2.34, 0.5, 0.6), (3.3, 0.3, 0.4)), 0.32), 0.8), (0, sweep(noise(0.3 if draw else 0.12, s), 2200, 8000, 1.5) * (np.linspace(0, 1, ns(0.3)) ** 0.7 if draw else decay(0.12, 0.02)), 0.6)); return room(x, 1.1, 0.2)
def boing(f=170, d=0.7, s=1, w=26): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.55 * np.exp(-t / (d * 0.3)) * np.sin(2 * np.pi * w * t) + 0.5 * t / d)) / SR) * np.exp(-t / (d * 0.32)) + 0.3 * saw(2 * np.pi * np.cumsum(f * (1 + 0.55 * np.exp(-t / (d * 0.3)) * np.sin(2 * np.pi * w * t) + 0.5 * t / d)) / SR) * np.exp(-t / (d * 0.2))
def rope(d=0.8, s=1, f0=60, f1=110): return X.leather(d, s) * 0.8 + 0.2 * X.groan(d, s, f0 * 0.4, f1 * 0.4)[:ns(d)]
def twang(f=98, d=0.9, s=1): return S.pluck(f, d, s, 0.7) * decay(d, 0.3)

# ---- machines, current ---------------------------------------------------------------------------------------------------------------------
def mains(d=1.0, k=(1, 0.7, 0.25, 0.8, 0.1, 0.55, 0.05, 0.3), buzz=0.4, s=1): t = T(d); x = sum(a * np.sin(2 * np.pi * 60 * (i + 1) * t + i) for i, a in enumerate(k)); return x + buzz * bp(np.tanh(6 * np.sin(2 * np.pi * 120 * t)), 700, 4200)
def powerdown(d=1.1, s=1, big=1.0): n = ns(d); f = 120 * np.linspace(1, 0.12, n) ** 1.3; p = 2 * np.pi * np.cumsum(f) / SR; return lay(d + 0.1, (0, clunk(90, 0.5, s), 0.8 * big), (0.01, lp(saw(p) + 0.6 * saw(2 * p), 1100) * np.linspace(1, 0, n) ** 1.1, 0.8))
def powerup(d=0.9, s=1): n = ns(d); f = 120 * np.linspace(0.15, 1, n) ** 0.7; p = 2 * np.pi * np.cumsum(f) / SR; return lay(d + 0.1, (0, clunk(110, 0.6, s), 0.8), (0.03, lp(saw(p) + 0.6 * saw(2 * p), 1400) * np.linspace(0.1, 1, n) * env(d, 0.05, 0.15), 0.6))
def relay(s=1, big=1.0): return room(lay(0.8, (0, clunk(120 / big, 0.6, s), 1), (0.055, clunk(95 / big, 0.3, s + 1), 0.6), (0, X.punch(0.7 * big, s, 0.7, 0.3), 0.5)), 1.2, 0.25)
def lampbreak(s=1): return lay(1.4, (0, X.pop(900, s), 1), (0, X.punch(0.6, s, 1.4), 0.6), (0.005, shatter(1.0, s, 30), 0.7), (0.02, S.zap(0.35, s), 0.5))
def flicker(d=0.6, s=1): r = rng(s); t = T(d); g = (lp(r.standard_normal(len(t)), 14) > 0).astype(float); return mains(d, buzz=1.2) * lp(g, 300) + many(d, 7, lambda q: X.pop(1800, q), s).mean(1) * 0.8
BUZZ = None
def buzzer(d=0.75):                                                          # the dryer that has finished, and the horns of the arena: one sound for the whole film
    global BUZZ
    t = T(d); x = np.tanh(5 * (saw(2 * np.pi * 120 * t) + 0.7 * saw(2 * np.pi * 121.3 * t) + 0.5 * sq(2 * np.pi * 240 * t))) * (0.75 + 0.25 * np.sign(np.sin(2 * np.pi * 60 * t))); y = 0.9 * bp(x, 330, 900) + 1.0 * bp(x, 1000, 2300) + 0.5 * bp(x, 2600, 4600) + 0.8 * lp(x, 260); return room(fade(y, 0.002, 0.012), 0.5, 0.1)
def motor(d=1.5, f=48, s=1, grow=0.0, wob=7.0): t = T(d); u = t / d; p = 2 * np.pi * np.cumsum(f * (1 + grow * u)) / SR; return (lp(saw(p) + 0.5 * saw(2.01 * p), 420) * (0.8 + 0.2 * np.sin(2 * np.pi * wob * t)) + lp(noise(d, s), 260) * 2.0 + 0.5 * bp(noise(d, s + 1), 500, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * wob * 0.5 * t))) * env(d, 0.12, 0.2)
def tumble(d=1.5, rate=1.7, s=1, f=70): return lay(d, (0, motor(d, 50, s), 0.4), *[(i / rate + 0.05, X.punch(0.6, s + i, 0.6, 0.15), 0.8 + 0.2 * (i % 2)) for i in range(int(d * rate))])
def whistle(d=0.9, pts=((0, 1700), (1, 1700)), s=1, vib=0.006): return (np.sin(ph(d, pts, vib)) + 0.05 * bp(noise(d, s), 1200, 4000)) * env(d, 0.03, 0.1)
def beep(f=1000, d=0.09): return np.sin(2 * np.pi * f * T(d)) * env(d, 0.003, 0.01)
def tape(d=0.6, f0=1.0, f1=0.05, s=1): n = ns(d); u = np.linspace(0, 1, n); p = 2 * np.pi * np.cumsum(330 * (f0 + (f1 - f0) * u ** 0.8)) / SR; return (lp(saw(p) + 0.6 * saw(1.5 * p), 1800) * 0.7 + bp(noise(d, s), 400, 2600) * 0.3) * np.linspace(1, 0.2, n) * env(d, 0.003, 0.05)
def shutter(s=1, flash=True): x = [(0, bp(noise(0.02, s), 1800, 8000) * decay(0.02, 0.003), 1), (0.045, bp(noise(0.03, s + 1), 1200, 6000) * decay(0.03, 0.005), 0.8), (0, knock(300, 0.08, 0.012, s), 0.5)]; return lay(0.9, *x, *([(0.02, np.sin(glide(2400, 7200, 0.7, 0.6)) * env(0.7, 0.02, 0.5), 0.05), (0, S.fwump(s), 0.6)] if flash else []))
def cam_whirr(d=1.0, s=1, rate=24): return lay(d, (0, motor(d, 90, s, 0, rate), 0.3), *[(i / rate, bp(noise(0.012, s + i % 5), 1500, 6000) * decay(0.012, 0.002), 0.6 + 0.3 * (i % 2)) for i in range(int(d * rate))])

# ---- paper, pens --------------------------------------------------------------------------------------------------------------------------------
def sheet(d=0.45, s=1, f=(1200, 7000)): n = ns(d); e = np.abs(lp(noise(d, s + 1), 30)) * 14; return bp(noise(d, s), *f) * e * np.hanning(n) ** 0.7
def crumple(d=0.7, s=1): return lay(d + 0.05, (0, crackle(d, 260, (900, 6000), s), 1), (0, sheet(d, s + 2), 0.5))
def pslap(s=1): return lay(0.4, (0, bp(noise(0.12, s), 500, 5200) * decay(0.12, 0.014), 1), (0, knock(170, 0.14, 0.03, s), 0.7), (0.02, sheet(0.25, s), 0.25))
def stroke(d=0.14, s=1, kind='pen'):                                          # one line of a felt pen, a pencil, a marker
    n = ns(d); u = np.linspace(0, 1, n); e = np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** 0.5; lo, hi, sq_ = {'pen': (1500, 5200, 0.10), 'pencil': (2600, 9000, 0.0), 'marker': (900, 3600, 0.22), 'brush': (500, 3000, 0.0)}[kind]; r = rng(s)
    x = bp(noise(d, s), lo, hi) * (0.65 + 0.35 * np.abs(lp(noise(d, s + 1), 60)) * 12)
    if sq_: x = x + sq_ * np.sin(ph(d, ((0, 900 * r.uniform(0.9, 1.3)), (1, 1500 * r.uniform(0.9, 1.2))))) * (lp(noise(d, s + 2), 40) > 0)
    return x * e
def lines(kind, L, s=1): return lay(max(t + d for t, d in L) + 0.08, *[(t, stroke(d, s + i, kind), 0.8 + 0.2 * (i % 2)) for i, (t, d) in enumerate(L)])
def write(kind='pen', n=9, dt=0.085, s=1): r = rng(s); return lines(kind, [(i * dt + r.uniform(0, 0.02), dt * r.uniform(0.6, 1.1)) for i in range(n)], s)
def stamp(s=1, big=1.0): return lay(0.5, (0, knock(95 / big, 0.3, 0.05, s), 1), (0, bp(noise(0.1, s), 300, 2600) * decay(0.1, 0.012), 0.8), (0.05, sheet(0.2, s), 0.2))

# ---- time, money, water, doors ----------------------------------------------------------------------------------------------------------------------
def tick(s=1, low=1.0): return lay(0.09, (0, S.tick(), 1), (0, knock(700 * low, 0.05, 0.007, s), 0.5))
def tock(s=1): return lay(0.14, (0, knock(380, 0.12, 0.018, s), 1), (0, S.tick(), 0.35))
def bigtick(s=1): return room(lay(0.5, (0, clunk(140, 0.5, s), 1), (0.0, knock(520, 0.12, 0.02, s), 0.6)), 1.0, 0.22)
def ticks(n, dt, s=1, up=0.0): return lay(n * dt + 0.15, *[(i * dt, tick(s, 1 + up * i), 0.85 + 0.15 * ((i + 1) % 2), 0.15 * (-1) ** i) for i in range(n)])
def coin(s=1, f=None): f = f or rng(s).uniform(3300, 3900); return lay(0.8, (0, bell(f, 0.7, ((1, 1, 1), (1.34, 0.8, 0.8), (2.17, 0.5, 0.5), (3.1, 0.25, 0.3)), 0.22), 1), (0, bp(noise(0.01, s), 3000, 9000), 0.4))
def spin(d=1.1, s=1):                                                         # a coin that turns on a table and lies down
    r = rng(s); L = []; t = 0; gap = 0.085
    while t < d: L.append((t, clink(3500 + 200 * r.random(), 0.07, 0.02), 0.5 + 0.5 * (t / d), 0.1 * np.sin(9 * t))); gap = max(0.014, 0.085 * (1 - t / d) ** 0.8); t += gap
    return lay(d + 0.3, *L, (d, clink(2900, 0.2, 0.03), 0.7))
def slot(s=1): return lay(0.9, (0, clink(3400, 0.12, 0.02), 0.6), (0.05, chain(0.22, 34, s, None, (2400, 4600)), 0.45), (0.27, clunk(190, 0.6, s), 1), (0.33, clunk(130, 0.2, s + 1), 0.5))
def drip(s=1): return room(lay(0.3, (0, X.drip(s), 1), (0.0, bp(noise(0.01, s), 1500, 6000), 0.2)), 0.8, 0.3)
def splash(d=0.9, s=1, big=1.0): return lay(d + 0.1, (0, bp(noise(d, s), 500, 5200) * decay(d, 0.16 * big), 1), (0, lp(noise(d, s + 1), 300) * decay(d, 0.09), 0.9 * big), (0.05, many(d, int(24 * big), lambda q: X.drip(q), s, 1.6), 0.35))
def bubble(d=0.8, n=18, s=1): return many(d, n, lambda q: np.sin(glide(rng(q).uniform(240, 620), rng(q).uniform(700, 1500), 0.05, 0.7)) * decay(0.05, 0.016), s, 1.0)
def pour(d=0.8, s=1): t = T(d); return lay(d + 0.1, (0, bp(noise(d, s), 700, 4200) * env(d, 0.06, 0.1) * (0.8 + 0.2 * np.sin(2 * np.pi * 13 * t)), 0.5), (0.02, bubble(d - 0.05, 26, s), 0.7))
def shopbell(s=1): r = rng(s); return room(lay(1.4, *[(t, bell(f, 1.1, ((1, 1, 1), (2.4, 0.5, 0.6), (4.1, 0.3, 0.3)), 0.4), g) for t, f, g in ((0, 2090, 1), (0.09, 2640, 0.6), (0.2, 2090, 0.55), (0.33, 2640, 0.35), (0.47, 2090, 0.2))]), 0.8, 0.2)
def door(big=1.0, s=1, metal=0.0, hinge=0.0): L = [(0, X.punch(0.9 * big, s, 0.62 / big ** 0.3, 0.5), 1), (0, knock(110 / big, 0.3, 0.06, s), 0.8), (0.012, clunk(170, 0.4 + metal, s), 0.4)]; L += [(0.02, clang(230, 1.0, 0.25, s), metal)] if metal else []; return room(lay(1.3, *L), 0.9, 0.2)
def creak(d=0.6, s=1, f0=26, f1=52): return X.groan(d, s, f0, f1) * 0.7 + 0.3 * S.fade(bp(X.leather(d, s + 1), 600, 2600), 0.03, 0.05)
def latch(s=1, soft=1.0): return lay(0.3, (0, clunk(260, 0.5, s), 1), (0.06, clunk(210, 0.2, s + 1), 0.5 * soft))

# ---- the names ------------------------------------------------------------------------------------------------------------------------------
# name: (level of the peak in dB, the sound for a seed). Names that belong to the music, to the hum or to the silence are listed below and make no sound here.
sw = lambda d, a, b, low=0.6: (lambda s: X.swing(d, s, a, b, low))
F = {}
def reg(level, fn, *names):
    for n in names: F[n] = (level, fn)
# air
reg(-14, sw(0.34, 420, 3200), 'whoosh', 'whoosh_body'); reg(-9, sw(0.62, 220, 2600, 1.1), 'whoosh_big', 'whoosh_heavy'); reg(-15, sw(0.34, 500, 2600, 0.5), 'air', 'kick_air', 'kick_wind', 'whiff', 'glove_whoosh', 'swing_fast', 'sweep_wind', 'fist_wind', 'fist_over', 'body_whoosh', 'coat_whoosh')
reg(-8, sw(1.0, 200, 2600, 1.2), 'air_big', 'fist_fall', 'fist_roar', 'truck_air', 'giant_kick', 'wave', 'stand_gust', 'crowd_gust'); reg(-19, sw(0.22, 900, 3400, 0.1), 'whoosh_small', 'swipe', 'flick', 'throw_small', 'finger_flick', 'snatch', 'finger_up', 'finger_rise', 'throw'); reg(-21, sw(0.4, 500, 1900, 0.3), 'whoosh_soft', 'swish', 'dolly_low', 'needle')
reg(-12, sw(0.45, 2800, 260, 0.9), 'whoosh_down', 'sweep', 'slide'); reg(-13, sw(0.5, 240, 4200, 0.7), 'whoosh_up', 'post_swing', 'windup', 'wind_up', 'whip_pan', 'whip', 'zoom'); reg(-12, sw(1.2, 220, 1900, 1.0), 'whoosh_long', 'throw_heavy', 'whoosh_slow', 'slow_air', 'slow'); reg(-15, sw(0.3, 1200, 5200, 0.2), 'whoosh_day', 'pan_whoosh', 'dash')
reg(-13, lambda s: lay(0.7, (0, X.swing(0.3, s, 500, 3000), 1, -0.5), (0.16, X.swing(0.3, s + 1, 600, 3400), 1, 0.5)), 'whoosh_double', 'dash_double', 'run_double', 'run_two')
reg(-13, lambda s: spin_air(0.9, 2.4, (300, 1700), s), 'whoosh_round'); reg(-13, lambda s: lay(0.6, (0, X.swing(0.45, s, 500, 2600), 1), (0.05, X.cloth(0.45, s), 0.5)), 'whoosh_cloth', 'cloth_whip', 'cloth_jerk', 'towel_swish', 'towel_grab', 'carpet_roll')
reg(-10, lambda s: lay(0.9, (0, X.swing(0.6, s, 180, 1700, 1.3), 1), (0.1, bell(150, 0.8, tau=0.3) , 0.25), (0.05, chain(0.6, 30, s), 0.2)), 'whoosh_iron'); reg(-12, lambda s: X.suck(0.5, s), 'air_gather', 'air_suck', 'suck_in', 'dust_gather'); reg(-11, lambda s: X.swing(0.8, s, 1900, 240, 1.2), 'air_out', 'air_hush')
reg(-4, lambda s: lay(1.7, (0, X.boom2(1.5, s, 0.8, 0.5), 1), (0, X.swing(0.8, s, 2600, 300, 1.0), 0.8)), 'air_cannon', 'impact_air'); reg(-13, lambda s: X.rush(1.1, s), 'air_rush'); reg(-15, lambda s: lay(1.0, (0, whistle(0.9, ((0, 700), (0.5, 1500), (1, 1200)), s), 0.6), (0, X.swing(0.9, s, 400, 1800, 0.4), 0.8)), 'air_whistle')
reg(-14, lambda s: lay(1.3, (0, whistle(1.2, ((0, 2300), (1, 620)), s, 0.0), 0.7), (0, X.rush(1.2, s), 0.6)), 'fall_whistle', 'comet_whistle'); reg(-6, lambda s: lay(1.2, (0, X.flyby(1.0, s, 0.6, 700), 1), (0, S.flame(1.0, s), 0.5), (0.1, X.boom2(1.0, s, 0.5, 0.3), 0.4)), 'meteor'); reg(-5, lambda s: X.boom2(1.5, s, 0.9, 1.4), 'sonic_boom')
reg(-20, lambda s: X.wind(1.8, s, 420), 'wind_low', 'wind_soft', 'wind_street', 'duel_wind', 'night_wind', 'wind_in', 'wind_draught', 'wind_arena'); reg(-18, lambda s: X.wind(1.8, s, 760, 0.7), 'wind_high', 'wind_tunnel')
# blows
reg(-1.5, lambda s: blast(2.7, s, 1.0), 'impact_huge', 'first_hit', 'ninth_hit', 'BIG_punch'); reg(-3, lambda s: lay(1.6, (0, X.punch(1.3, s, 0.95), 1), (0, X.boom2(1.3, s, 0.6, 0.8), 0.6)), 'impact', 'uppercut_boom', 'kick_boom', 'headbutt', 'hammer_up', 'slam', 'tackle')
reg(-4, lambda s: lay(1.4, (0, X.punch(1.2, s, 0.8, 0.5), 1), (0, X.boom2(1.2, s, 0.7, 0.3), 0.6)), 'palm_boom', 'floor_boom', 'impact_belly', 'catch_huge'); reg(-7, lambda s: X.punch(1.0, s, 1.0), 'hit_body', 'hit_belly', 'kick', 'stop_hit', 'punch_in', 'impact_soft'); reg(-9, lambda s: hall(X.punch(0.9, s, 0.9), 1.2, 0.3), 'hit_old', 'low_hit')
reg(-13, lambda s: X.punch(0.6, s, 0.8, 0.3), 'thud', 'thump', 'thud_soft', 'floor_thud', 'thump_short', 'drum_thud'); reg(-17, lambda s: lay(0.4, (0, S.fwump(s), 1), (0, knock(90, 0.3, 0.05, s), 0.6)), 'thump_soft', 'land_soft', 'body_fall_soft', 'thup', 'drop'); reg(-6, lambda s: lay(1.3, (0, X.punch(1.4, s, 0.62, 0.5), 1), (0, X.boom2(1.2, s, 0.6, 0.3), 0.6)), 'thud_big', 'stomp', 'body_fall_big', 'mattress_fall', 'truck_slam')
reg(-9, lambda s: lay(0.9, (0, X.punch(1.0, s, 0.7, 0.4), 1), (0.09, X.punch(0.6, s + 1, 0.8, 0.3), 0.5), (0.02, X.cloth(0.3, s), 0.2)), 'body_fall', 'body_plank', 'road_slide'); reg(-11, lambda s: S.slap() if s % 2 else lay(0.25, (0, S.slap(), 1), (0, X.punch(0.4, s, 1.4), 0.4)), 'slap', 'slap_floor', 'soft_slap'); reg(-12, lambda s: lay(0.4, (0, S.slap(), 1), (0, bp(noise(0.2, s), 400, 2600) * decay(0.2, 0.04), 0.7)), 'slap_wet', 'splat')
reg(-9, lambda s: lay(0.6, (0, X.punch(0.8, s, 1.1), 1), (0.17, X.punch(0.9, s + 1, 0.95), 1)), 'two_thuds'); reg(-5, lambda s: lay(1.6, (0, X.punch(1.6, s, 0.5, 0.4), 1), (0, X.boom2(1.4, s, 0.8, 0.2), 0.7), (0.06, X.woodcrash(0.8, s, 14, 0.2), 0.18)), 'knock_house', 'giant_step', 'step_giant', 'steps_giant', 'slam_giant', 'tree_fall', 'timber', 'house_jump')
reg(-2, lambda s: wall(2.3, s, 1.0, 0.45), 'wall_burst', 'wall_1', 'wall_3', 'wall_5', 'wall_out', 'roof'); reg(-3, lambda s: wall(2.0, s, 0.8, 0.8), 'wall_2', 'wall_4', 'roof_off', 'crash_wood', 'wood_burst', 'burst'); reg(-4, lambda s: smash(1.4, s), 'floor_smash', 'tiles_smash', 'tile_burst', 'asphalt_crack', 'iron_shatter', 'wall_folds')
reg(-7, lambda s: smash(1.6, s, 0.7, (300, 1500)), 'pavement_rip', 'plough_stone', 'pipes_rip', 'stone_crack', 'ceiling_crack'); reg(-6, lambda s: lay(2.0, *[(0.0 + 0.09 * i, X.punch(0.9, s + i, 0.8 + 0.05 * i, 0.5), 1 - 0.07 * i, 0.4 * (-1) ** i) for i in range(7)], (0.1, X.woodcrash(1.5, s, 20, 0.4), 0.3)), 'crash_bodies', 'pile_on', 'fall_wave')
reg(-9, lambda s: lay(1.0, *[(0.055 * i, X.punch(0.5, s + i, 1.2 + 0.05 * (i % 3)), 0.8 + 0.2 * (i % 2), 0.3 * (-1) ** i) for i in range(14)]), 'flurry', 'foil_flurry'); reg(-8, lambda s: lay(0.8, (0, X.punch(0.8, s, 0.9), 0.9), (0.02, sat_(boing(92, 0.7, s, 14)), 0.6)), 'jelly', 'boing_big', 'belly_gong')
def sat_(x): return np.tanh(2 * x)
reg(-13, lambda s: boing(170 + 20 * (s % 4), 0.6, s), 'boing', 'spring', 'boing_soft'); reg(-12, lambda s: lay(0.4, (0, S.bonk(), 1), (0, X.punch(0.4, s, 1.3), 0.4)), 'bonk', 'chin_tok', 'skull_tok', 'coconut', 'stone_tok', 'head_step', 'poke'); reg(-14, lambda s: lay(0.3, (0, X.punch(0.5, s, 1.2, 0.5), 1), (0, S.fwump(s), 0.6)), 'catch', 'catch_soft', 'catch_cloth', 'punch_soft', 'grab', 'grab_fur', 'hand_clap_heavy', 'tap_wood', 'bounce', 'ball_bounce')
reg(-10, lambda s: lay(1.5, *[(t, X.punch(0.7, s + i, 0.95), 1 - 0.08 * i) for i, t in enumerate((0, 0.13, 0.31, 0.46, 0.6))]), 'tumble')
# bones, joints
reg(-5, lambda s: lay(0.9, (0, X.crack(s, 700), 1), (0.012, X.crack(s + 1, 1300), 0.8), (0.03, X.knuckles(s), 0.5), (0, X.punch(0.8, s, 0.8), 0.7)), 'bone_crack', 'jaw_crack'); reg(-11, lambda s: lay(0.4, (0, X.crack(s, 900), 1), (0.03, X.knuckles(s), 0.5)), 'bone1', 'bone2'); reg(-14, lambda s: X.knuckles(s), 'knuckles', 'clench', 'iron_knuckles', 'neck_creak', 'knees_creak'); reg(-21, lambda s: X.leather(0.5, s), 'joint_creak', 'leather_creak', 'fist_leather', 'leather_pull', 'leather_uncoil', 'smile_creak', 'skin')
# feet
reg(-20, lambda s: walk('soft', 4, 0.42, s=s), 'steps_soft', 'steps_slow', 'steps_calm', 'steps_leave', 'steps'); reg(-17, lambda s: walk('shoe', 4, 0.4, s=s), 'steps_shoes', 'steps_heavy', 'eleven_steps'); reg(-20, lambda s: walk('bare', 4, 0.44, s=s), 'bare_steps', 'steps_bare', 'bare_steps_tile', 'feet_soft'); reg(-20, lambda s: foot('bare', s), 'bare_step', 'step_soft'); reg(-17, lambda s: foot('wood', s), 'step', 'step_stop', 'foot_drum'); reg(-17, lambda s: foot('metal', s), 'bare_step_metal')
reg(-19, lambda s: walk('slip', 3, 0.34, s=s), 'slippers', 'slippers_run'); reg(-22, lambda s: foot('slip', s), 'slipper_slide'); reg(-14, lambda s: walk('shoe', 7, 0.16, s=s), 'steps_run', 'steps_fast', 'charge_steps'); reg(-16, lambda s: walk('shoe', 16, 0.085, s=s), 'steps_many', 'steps_pencil', 'steps_two', 'steps_small'); reg(-7, lambda s: walk('giant', 2, 0.62, s=s), 'steps_big', 'steps_huge'); reg(-15, lambda s: walk('heel', 3, 0.3, s=s), 'heels_wood'); reg(-13, lambda s: lay(1.0, (0, foot('boot', s), 1), (0.42, foot('boot', s + 1), 0.9)), 'boot_spur')
reg(-15, lambda s: lay(1.0, *[(0.0 + 0.105 * i + 0.03 * (i % 2), foot('wood', s + i), 0.7 + 0.3 * (i % 4 == 0), 0.3 * (-1) ** i) for i in range(8)]), 'gallop', 'foot_drum_run'); reg(-15, lambda s: lay(0.5, (0, foot('shoe', s), 0.8), (0.05, bp(noise(0.35, s), 800, 3000) * decay(0.35, 0.09), 0.6)), 'lunge_foot', 'jump', 'heel_grind', 'thrust'); reg(-14, lambda s: S.skid(0.8, s), 'skid', 'skid_tiles', 'heels_drag')
# cloth, leather, rope, whip
reg(-24, lambda s: X.cloth(0.4, s), 'cloth', 'cloth_small', 'cloth_soft', 'cloth_slide', 'cloth_settle', 'sheet_slide', 'dress_rustle', 'robe_rustle', 'brush', 'cloth_wind'); reg(-17, lambda s: lay(0.8, (0, X.cloth(0.6, s), 1), (0.1, S.fwump(s), 0.7)), 'cloth_big', 'cloth_heavy', 'cloth_fall', 'cloth_land', 'robe', 'robe_flap', 'cloth_bow', 'bow_cloth', 'pillow', 'cushion')
reg(-16, lambda s: lay(0.35, (0, X.cloth(0.2, s), 0.8), (0.05, S.fwump(s), 1)), 'cloth_flap', 'cloth_flap_slow', 'fold_flap'); reg(-6, lambda s: lay(0.6, (0, hp(noise(0.05, s), 1800) * decay(0.05, 0.004), 1), (0, bp(noise(0.2, s), 500, 3000) * decay(0.2, 0.025), 0.9), (0, X.punch(0.6, s, 1.3), 0.6)), 'towel_crack', 'whip_crack'); reg(-15, lambda s: spin_air(0.9, 1.6, (500, 3200), s), 'whip_slow'); reg(-16, lambda s: rope(0.7, s), 'rope_creak', 'ropes_creak', 'cable_creak', 'strain', 'strain_low', 'wood_strain', 'metal_strain', 'iron_strain'); reg(-10, lambda s: lay(1.0, (0, twang(82, 0.9, s), 1), (0, X.punch(0.6, s, 1.0), 0.6)), 'rope_twang', 'cord_twang', 'whip_caught', 'ropes_snap')
reg(-20, lambda s: lay(0.7, *[(0.05 * i, stroke(0.06, s + i, 'brush'), 1) for i in range(11)]), 'lace_fast', 'cord_run'); reg(-18, lambda s: rope(0.4, s, 90, 130), 'lace_pull')
# wood
reg(-15, lambda s: creak(0.7, s), 'creak', 'creak_up', 'creak_tower', 'wood_creak', 'frame_creak', 'bed_creak', 'boards_creak', 'tree_creak', 'boards_groan', 'gate', 'peg_strain'); reg(-14, lambda s: knock(240, 0.2, 0.03, s), 'wood_click', 'wood_flip', 'hand_wood', 'peg_drop', 'tap', 'knock_glass', 'finger_tap', 'tray_falls'); reg(-12, lambda s: X.crack(s, 1100), 'peg_snap', 'last_board', 'door_crack', 'snap'); reg(-18, lambda s: many(0.5, 9, lambda q: X.crack(q, 1700), s, 1.2), 'claws_wood', 'debris_small'); reg(-14, lambda s: X.flap(), 'flip_board', 'board_flip'); reg(-15, lambda s: lay(1.4, (0, bell(196, 1.3, ((1, 1, 1), (2.8, 0.3, 0.4)), 0.4), 1)), 'wood_ring')
# iron, blades, chains
reg(-9, lambda s: clang(420, 1.2, 0.35, s), 'clang', 'iron_hit', 'iron', 'iron_clank', 'pop_metal'); reg(-6, lambda s: lay(1.8, (0, clang(170, 1.7, 0.5, s), 1), (0, X.punch(1.2, s, 0.7), 0.9)), 'metal_boom', 'tank_bong', 'metal_crush', 'bong'); reg(-10, lambda s: X.groan(1.0, s), 'metal_bend_slow', 'iron_creak', 'steel_grind', 'iron_fly_', 'hook_twist'); reg(-12, lambda s: lay(0.4, (0, clunk(150, 0.9, s), 1)), 'iron_clamp', 'clamp', 'dial_click', 'watch_click', 'latch', 'buckle_click', 'gear_clunk', 'wheel_clicks', 'click', 'button_click', 'plug', 'torch_click')
reg(-20, lambda s: clunk(260, 0.6, s), 'iron_tick', 'latch_soft', 'button_dead', 'soft_press', 'wire_tick', 'hammer_tap', 'pedal_flap', 'lock_silent'); reg(-12, lambda s: lay(0.8, (0, X.swing(0.6, s, 300, 1800, 0.9), 1), (0, clink(820, 0.6, 0.2), 0.15)), 'iron_fly'); reg(-13, lambda s: blade(2300, 1.1, s, True), 'blade_ring', 'sword_draw', 'blade_shing', 'sheath_click'); reg(-9, lambda s: lay(1.0, (0, blade(2600, 0.9, s), 1), (0, clang(900, 0.5, 0.1, s), 0.6)), 'clash', 'blade_twin', 'sword_down', 'fingers_stop'); reg(-8, lambda s: lay(1.2, (0, blade(2500, 1.1, s), 1), (0.03, blade(2950, 1.0, s + 1), 0.8), (0, X.punch(0.6, s, 1.3), 0.5)), 'blades_clash')
reg(-17, lambda s: lay(0.9, (0, bell(1480, 0.8, ((1, 1, 1), (1.02, 0.8, 1), (2.7, 0.3, 0.4)), 0.3) * (0.6 + 0.4 * np.sin(2 * np.pi * 21 * T(0.8))), 1)), 'blade_quiver', 'fork_ring', 'wire_sing', 'glass_ring', 'hoop_ping'); reg(-6, lambda s: lay(1.1, (0.0, sweep(noise(0.16, s), 1500, 9000, 1.5) * decay(0.16, 0.05), 1), (0.03, blade(2900, 1.0, s), 0.6), (0.01, X.punch(0.5, s, 1.2), 0.4)), 'katana_slash', 'iai', 'slash2')
reg(-16, lambda s: rep(lambda i: clink((1900, 2150, 2420)[i], 0.7, 0.2), (0, 0.13, 0.26), 1.1), 'three_pings', 'hangers_jingle'); reg(-17, lambda s: clink(1900, 0.7, 0.22), 'hanger_ting', 'tink'); reg(-14, lambda s: lay(1.0, (0, chain(0.9, 34, s), 0.7), (0, spin_air(0.9, 2.9, (240, 1300), s), 1)), 'chain_whirl'); reg(-13, lambda s: chain(0.7, 60, s), 'chain_run', 'chain_tinkle'); reg(-10, lambda s: lay(0.8, (0, clang(520, 0.7, 0.15, s), 1), (0, chain(0.3, 50, s), 0.6)), 'chain_taut', 'yanked')
# stone, glass, things that fall
reg(-15, lambda s: grit(0.9, 26, (300, 2200), s), 'stone', 'stone_drop', 'dust_settle', 'stone_fall_'); reg(-7, lambda s: lay(1.3, (0, X.punch(1.4, s, 0.55, 0.6), 1), (0.03, grit(0.9, 26, (250, 1500), s), 0.5)), 'stone_fall'); reg(-5, lambda s: lay(2.0, (0, shatter(1.7, s, 120), 1), (0, X.punch(0.9, s, 1.0), 0.5), (0.1, shatter(1.5, s + 1, 60), 0.4)), 'windows_burst', 'glass_punch', 'lamp_smash'); reg(-17, lambda s: tinkle(1.8, 36, s), 'glass_rain_slow', 'glass_tremble'); reg(-14, lambda s: lay(0.8, (0, shatter(0.7, s, 18), 1)), 'crash_glass_far', 'glass_crack'); reg(-13, lambda s: lay(0.5, (0, clink(2300, 0.4, 0.09), 1), (0, knock(300, 0.2, 0.03, s), 0.5)), 'glass_tick', 'glass_bump', 'cup_down', 'cup_set', 'cup_saucer', 'cup_stop')
reg(-20, lambda s: many(0.6, 12, lambda q: clink(2100 + 60 * (q % 7), 0.1, 0.03), s, 1.0), 'cup_rattle', 'rattle'); reg(-20, lambda s: lay(0.4, (0, bp(noise(0.3, s), 1400, 5200) * np.hanning(ns(0.3)), 1), (0.24, clink(2300, 0.14, 0.03), 0.4)), 'cup_slide'); reg(-10, lambda s: lay(1.6, *[(0.07 * i + 0.04 * (i % 3), clang(700 + 90 * (i % 5), 0.3, 0.06, s + i), 0.5 + 0.5 * (i % 2), 0.6 * np.sin(i * 2.1)) for i in range(18)]), 'cans_avalanche', 'bolts'); reg(-16, lambda s: rep(lambda i: clang(900 - 12 * i, 0.2, 0.04, s + i), np.cumsum([0.0, 0.09, 0.09, 0.1, 0.1, 0.12, 0.14]), 1.0, (1, 0.8, 0.9, 0.7, 0.7, 0.5, 0.4)), 'can_roll'); reg(-15, lambda s: clang(860, 0.3, 0.06, s), 'can_tap', 'can_stop', 'can_lift', 'hubcap'); reg(-9, lambda s: lay(0.6, (0, clang(620, 0.4, 0.1, s), 1), (0, X.punch(0.6, s, 0.9), 0.8)), 'can_drop')
reg(-13, lambda s: lay(0.6, (0, clink(1500, 0.1, 0.02), 1), (0.02, hiss(0.4, (3000, 11000), 0.004, 0.3, s), 0.9)), 'can_open')
# machines, doors, steam, current
reg(-9, lambda s: door(1.2, s), 'door_slam', 'door_bang', 'door_kick'); reg(-12, lambda s: door(0.8, s), 'door_shut'); reg(-22, lambda s: door(0.5, s), 'door_soft'); reg(-8, lambda s: door(1.4, s, 0.7), 'door_heavy'); reg(-13, lambda s: door(0.7, s, 0.4), 'dryer_door', 'drawer'); reg(-16, lambda s: creak(0.8, s, 20, 44), 'door_creak'); reg(-16, lambda s: shopbell(s), 'door_bell')
reg(-17, lambda s: lay(1.6, (0, powerup(0.6, s), 1), (0.3, tumble(1.3, 1.7, s), 0.7)), 'dryer_start', 'dryer_on', 'washer_start'); reg(-15, lambda s: tumble(1.6, 1.5, s), 'drum_slow', 'drum_heavy', 'drum_roll_', 'drum_beat_slow', 'drum_beat'); reg(-13, lambda s: lay(1.6, (0, motor(1.5, 52, s, 0.9), 0.7), (0, tumble(1.5, 2.6, s, 80), 0.7)), 'drum_up', 'machine_up', 'washer_spin', 'washer_run'); reg(-11, lambda s: lay(1.5, (0, motor(1.4, 96, s, 0.1, 13), 0.8), (0, X.quake(1.4, s), 0.6)), 'drum_full', 'machine_dance', 'house_rattle', 'hall_rattle', 'stand_rumble', 'rumble'); reg(-18, lambda s: motor(1.6, 44, s), 'machine_low'); reg(-12, lambda s: lay(1.3, (0, motor(1.1, 70, s, -0.85), 1), (1.0, clunk(90, 0.5, s), 0.7)), 'machine_stop', 'dryer_stop')
reg(-15, lambda s: hiss(0.9, (2600, 10000), 0.02, 0.7, s), 'steam', 'steam_burst', 'steam_puff', 'iron_hiss', 'pressure_rise'); reg(-17, lambda s: lay(0.8, (0, hiss(0.7, (2200, 9000), 0.01, 0.5, s), 0.7), (0, crackle(0.7, 90, (2000, 8000), s), 0.7)), 'sizzle', 'fizz', 'heat_rise'); reg(-18, lambda s: lay(1.2, (0, whistle(1.1, ((0, 1300), (0.4, 2300), (1, 2500)), s, 0.012), 0.8), (0, hiss(1.1, (3000, 9000), 0.2, 0.3, s), 0.5)), 'kettle_whistle')
reg(-15, lambda s: lay(0.7, (0, clunk(180, 0.5, s), 1), *[(0.12 + 0.045 * i, tick(s + i), 0.35) for i in range(9)]), 'dial_wind'); reg(-16, lambda s: lay(0.9, (0, bell(1760, 0.8, tau=0.35), 1)), 'ding'); reg(-7, lambda s: relay(s), 'switch_big', 'lamp_on', 'lights_on'); reg(-8, lambda s: powerdown(1.2, s), 'power_down', 'power_off', 'blackout', 'hum_off_'); reg(-9, lambda s: lay(1.6, *[(0.15 * i, relay(s + i, 1.0 + 0.06 * i), 1 - 0.05 * i, 0.5 * (-1) ** i) for i in range(9)]), 'clunks9'); reg(-9, lambda s: lampbreak(s), 'lamp_burst'); reg(-16, lambda s: lay(0.6, (0, X.pop(1500, s), 1), (0, shatter(0.4, s, 8), 0.6)), 'bulb_pop'); reg(-18, lambda s: flicker(0.8, s), 'lamp_flicker'); reg(-14, lambda s: S.zap(0.5, s), 'zap', 'nerve_twitch'); reg(-15, lambda s: rep(lambda i: relay(s + i, 0.7), every(0.12, 5), 1.4), 'lamps_row')
reg(-18, lambda s: beep(1400, 0.12), 'phone_rec', 'buzz_small'); reg(-22, lambda s: lay(1.2, *[(0.4 * i, beep(950, 0.16), 1) for i in range(3)]), 'phone'); reg(-20, lambda s: cam_whirr(1.1, s), 'projector', 'video_loop'); reg(-14, lambda s: shutter(s), 'photo_click', 'photo_flash', 'camera_flash', 'shutter', 'photo_stop'); reg(-10, lambda s: tape(0.55, 1.0, 0.04, s), 'tape_stop', 'deflate_'); reg(-12, lambda s: lay(1.7, (0, tape(1.6, 1.6, 2.6, s) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * T(1.6))), 0.8), (0, cam_whirr(1.6, s, 40), 0.4)), 'tape_ff')
# motor vehicles
reg(-14, lambda s: motor(1.4, 34, s, 0.2, 9), 'truck_roll', 'truck_inside', 'truck_far', 'washer_far'); reg(-7, lambda s: X.flyby(0.9, s, 0.45, 420), 'truck_pass'); reg(-9, lambda s: lay(0.9, (0, sum(saw(2 * np.pi * f * T(0.8)) for f in (220, 277, 330)) * env(0.8, 0.02, 0.1), 1)), 'truck_horn'); reg(-10, lambda s: lay(0.9, (0, sweep(noise(0.8, s), 3400, 1700, 1.2) * env(0.8, 0.02, 0.3), 0.6), (0, vox(0.8, ((0, 1900), (1, 1350)), 'i', s=s, rough=0.3), 0.6)), 'brake_scream'); reg(-8, lambda s: lay(1.3, (0, X.groan(1.0, s, 18, 40), 0.8), (0, motor(1.2, 40, s, 1.2), 0.7)), 'truck_lift'); reg(-22, lambda s: lay(1.2, (0, whistle(1.1, ((0, 620), (0.5, 940), (1, 620)), s, 0.0), 1)), 'siren_low', 'alarm_small'); reg(-16, lambda s: rep(lambda i: X.pop(300, s + i), every(0.13, 6), 1.0), 'casters_roll', 'casters_start', 'caster_bump', 'carpet_bump')
# water
reg(-19, drip, 'drip', 'drop_small'); reg(-12, lambda s: lay(0.5, (0, drip(s), 1), (0, X.punch(0.5, s, 0.8, 0.2), 0.7)), 'drop_big'); reg(-14, lambda s: lay(0.4, (0, np.sin(glide(420, 980, 0.08, 0.6)) * decay(0.08, 0.03), 1), (0, S.fwump(s), 0.5)), 'plop', 'sugar', 'boop'); reg(-10, lambda s: splash(1.0, s), 'splash', 'water_wall', 'tank_burst_'); reg(-5, lambda s: lay(2.0, (0, splash(1.8, s, 1.6), 1), (0, wall(1.6, s, 0.9, 0.7), 0.8)), 'tank_burst'); reg(-16, lambda s: pour(0.9, s), 'pour', 'soda_slosh', 'water_in', 'water_ring', 'coins_stir_'); reg(-18, lambda s: lp(bubble(1.2, 26, s).mean(1), 900), 'underwater')
# money
reg(-16, lambda s: lay(0.7, (0, clink(3000, 0.05, 0.01), 0.7), (0.0, coin(s), 1)), 'coin', 'coin_flip', 'coin_up', 'coin_air', 'coin_ring', 'coin_glint', 'glint', 'gold_glint'); reg(-13, slot, 'coin_slot'); reg(-17, lambda s: spin(1.0, s), 'coin_spin', 'coin_slow'); reg(-16, lambda s: lay(0.5, (0, clink(3100, 0.3, 0.06), 1), (0, S.slap(), 0.2)), 'coin_flat', 'coin_palm'); reg(-14, lambda s: lay(0.8, (0, clink(2900, 0.5, 0.12), 1), (0.05, clink(3600, 0.4, 0.08), 0.6), (0.13, clink(3200, 0.3, 0.06), 0.4)), 'coin_jar', 'coin_bag'); reg(-18, lambda s: chain(0.7, 26, s, None, (2500, 4400)), 'coins_rummage', 'coins_stir', 'hand_in_jar')
# paper, pens, cards
reg(-19, lambda s: sheet(0.5, s), 'paper', 'paper_out', 'paper_in', 'paper_turn', 'paper_small', 'paper_touch', 'pages', 'page'); reg(-13, pslap, 'paper_slap', 'paper_land', 'paper_fall', 'slap_paper'); reg(-15, lambda s: crumple(0.7, s), 'paper_crumple', 'bag_shake'); reg(-15, lambda s: lay(1.3, *[(0.06 * i, sheet(0.3, s + i), 0.6 + 0.4 * (i % 2), 0.6 * np.sin(i)) for i in range(16)]), 'paper_rush', 'paper_rain', 'flip', 'cards5', 'fan_out'); reg(-9, lambda s: lay(0.7, (0, pslap(s), 1), (0, X.punch(0.8, s, 0.9), 0.9)), 'fist_paper')
reg(-15, lambda s: lay(0.45, (0, stroke(0.12, s, 'marker'), 1), (0.16, stroke(0.13, s + 1, 'marker'), 1)), 'pen_cross', 'cross'); reg(-15, lambda s: lay(0.5, (0, stroke(0.42, s, 'marker'), 1)), 'pen_circle', 'pen_line', 'marker', 'scratch'); reg(-16, lambda s: write('pen', 8, 0.09, s), 'pen', 'pen_write', 'pen_scratch', 'pen_mark'); reg(-20, lambda s: write('pencil', 6, 0.1, s), 'pencil', 'pencil_dot'); reg(-11, lambda s: lay(0.4, (0, stroke(0.12, s, 'marker'), 1), (0.02, knock(260, 0.2, 0.03, s), 0.9)), 'marker_hit', 'chalk_hit'); reg(-17, lambda s: rep(lambda i: stroke(0.06, s + i, 'pen'), every(0.085, 9), 1.0), 'pen_ticks')
reg(-15, lambda s: X.chalk(0.2, s), 'chalk'); reg(-15, lambda s: rep(lambda i: X.chalk(0.06, s + i), every(0.075, 11), 1.1), 'chalk_eleven'); reg(-10, stamp, 'stamp', 'stamps', 'age_stamp', 'stamp_run'); reg(-13, lambda s: lay(0.5, (0, pslap(s), 1), (0, knock(120, 0.2, 0.04, s), 0.8)), 'card', 'title_card', 'sign', 'cardboard', 'phone_card'); reg(-4, lambda s: lay(1.6, (0, X.slam(21 + s), 1), (0.0, pslap(s), 0.35), (0.02, X.swing(0.2, s, 2600, 500, 0.3), 0.2)), 'card_slam'); reg(-17, lambda s: lay(1.2, *[(0.035 * i, tick(s + i, 1.4), 0.6 + 0.3 * (i % 2)) for i in range(32)]), 'counter_run', 'bar_grow')
# time
reg(-23, lambda s: tick(s), 'tick', 'clock_tick', 'finger_tick', 'tick_last', 'tick_slow'); reg(-20, lambda s: ticks(8, 0.25, s), 'ticking', 'clock_ticks', 'ticks4', 'ticks3', 'ticks5'); reg(-19, lambda s: ticks(12, 0.09, s, 0.02), 'ticks10', 'ticks11', 'ticks12', 'hops10', 'ticks_fast', 'ticks_run'); reg(-12, bigtick, 'clock_jump', 'clock_stop'); reg(-17, lambda s: lay(1.3, *[(1.2 * (1 - (1 - i / 26) ** 1.6), tick(s + i, 1 + 0.02 * i), 0.7) for i in range(26)]), 'clock_run', 'clock_race', 'clock_whir', 'watch_spin', 'clock_back')
reg(-10, lambda s: hall(bell(262, 2.2, ((0.5, 0.6, 1.4), (1, 1, 1), (1.19, 0.5, 0.8), (1.5, 0.4, 0.7), (2, 0.6, 0.6), (2.6, 0.3, 0.4), (4.1, 0.2, 0.2)), 0.8), 2.2, 0.35), 'clock_bell', 'bell_low', 'bell12', 'bell_dong'); reg(-10, lambda s: lay(1.8, (0, smash(1.2, s, 0.6), 0.7), (0.02, shatter(1.3, s, 40), 0.6), (0.05, bell(210, 1.6, tau=0.6), 0.7)), 'clock_smash_far')
# little drawn effects
reg(-17, lambda s: X.pop(620 + 45 * (s % 7), s), 'pop', 'blink_small_', 'finger_pop'); reg(-18, lambda s: rep(lambda i: X.pop(520 + 55 * i, s + i), every(0.07, 8), 0.9), 'pop_row'); reg(-24, lambda s: X.pop(1500, s), 'blink_small', 'lids', 'lids_flutter', 'lids_shut'); reg(-19, lambda s: lay(0.4, (0, X.pop(1200, s), 0.6), (0, S.shing(3000, s)[:ns(0.4)] * decay(0.4, 0.1)[:, None], 0.6)), 'eyes', 'eyes_move', 'eyes_snap', 'eye_open', 'eye_light'); reg(-13, lambda s: lay(0.9, (0, S.shing(2300, s), 1), (0, X.punch(0.4, s, 1.0, 0.3), 0.5)), 'blink_sting', 'sting', 'realize')
reg(-13, lambda s: lay(1.3, (0, S.sub(1.2, 40, 74), 1), (0, X.quake(1.1, s), 0.4)), 'grow', 'rise_long'); reg(-15, lambda s: lay(0.8, (0, np.sin(glide(520, 130, 0.6, 0.7)) * env(0.6, 0.02, 0.2), 1), (0, X.swing(0.6, s, 1500, 300, 0.4), 0.6)), 'shrink', 'deflate', 'puff', 'vanish'); reg(-13, lambda s: lay(0.7, (0, S.sub(0.6, 70, 38), 1), (0, S.fwump(s), 0.7)), 'shadow_low', 'shadow_falls', 'shadow_on'); reg(-11, lambda s: lay(0.9, (0, bell(330, 0.8, tau=0.35), 0.6), (0, X.punch(0.7, s, 0.8, 0.3), 1), (0, relay(s, 0.8), 0.5)), 'numeral_on')
reg(-14, lambda s: lay(0.45, (0, bp(noise(0.4, s), 1800, 7000) * np.hanning(ns(0.4)), 0.7), (0, np.sin(glide(900, 2600, 0.4)) * np.hanning(ns(0.4)), 0.35)), 'scan'); reg(-11, lambda s: S.buzz() * 0.5, 'scan_fail'); reg(-9, lambda s: lay(0.7, (0, X.punch(0.5, s, 0.9, 0.5), 1), (0, bell(2200 + 120 * (s % 5), 0.6, tau=0.12), 0.35)), 'pain', 'ouch', 'twitch'); reg(-8, lambda s: lay(1.6, (0, X.timestop(), 1)), 'time_stop', 'time_slow', 'slowmo', 'slowmo_in', 'slowmo_glove', 'colour_drain'); reg(-10, lambda s: lay(1.5, (0, X.boom2(1.2, s, 0.5, 0.3), 0.7), (0, reverb(X.swing(0.6, s, 3000, 400, 0.3), 1.6, 0.4), 0.7)), 'memory', 'memory_hit', 'xray', 'photo_big'); reg(-11, lambda s: X.shimmer(1.3, 74, s), 'light_rush', 'warm_shimmer', 'sun_moves')
reg(-12, lambda s: lay(0.9, (0, X.suck(0.8, s), 1)), 'riser_', 'fist_draw'); reg(-13, lambda s: lay(1.0, *[(0.06 * i, X.pop(420 * 2 ** (i / 12), s + i), 0.8) for i in range(12)]), 'steps_up')
# people
reg(-17, lambda s: snore(1.9, s), 'snore'); reg(-22, lambda s: snore(1.8, s, 1, True), 'snore_small', 'snore_soft'); reg(-17, lambda s: yawn(1.3, s), 'yawn'); reg(-22, lambda s: yawn(0.8, s, 300), 'yawn_small'); reg(-12, lambda s: gasp(0.34, s), 'gasp', 'gasp_small', 'gasp_deep'); reg(-20, lambda s: breath(0.8, True, s), 'breath', 'breath_in', 'inhale', 'proud_breath'); reg(-21, lambda s: breath(0.8, False, s), 'breath_out', 'breath_soft', 'breath_man', 'hush', 'shh', 'flour_hush', 'blow', 'hands_mouth'); reg(-14, lambda s: X.gulp(), 'gulp', 'sip'); reg(-13, lambda s: oof(s), 'oof', 'ow', 'hup', 'pff', 'cough'); reg(-13, lambda s: lay(0.7, (0, gasp(0.25, s), 0.6), (0.26, bp(noise(0.3, s), 900, 7000) * decay(0.3, 0.06), 1), (0.26, vox(0.2, ((0, 330), (1, 200)), 'i', s=s), 0.6)), 'sneeze', 'achoo'); reg(-21, lambda s: rep(lambda i: breathy(0.14, 1200, 3200, s + i, 0.7), (0, 0.19), 0.6), 'sniff')
reg(-17, lambda s: rep(lambda i: vox(0.11, ((0, 240 - 8 * i), (1, 190)), 'a', s=s + i, breath=0.5), every(0.13, 5), 1.0), 'snicker', 'laugh_soft'); reg(-16, lambda s: rep(lambda i: X.pant(0.3, s + i), every(0.5, 3), 1.7), 'pant'); reg(-9, lambda s: hall(yell(1.3, s=s), 1.4, 0.25), 'sumo_yell', 'long_yell', 'driver_scream', 'running_scream'); reg(-17, lambda s: hall(yell(1.0, ((0, 520), (0.2, 700), (1, 380)), s=s), 2.0, 0.5), 'far_scream'); reg(-11, lambda s: growl(1.1, 58, s), 'growl', 'roar_short'); reg(-7, lambda s: lay(1.4, (0, growl(1.3, 74, s, 1.6), 1), (0, bp(noise(1.2, s), 300, 1700) * env(1.2, 0.1, 0.5), 0.35)), 'roar'); reg(-13, lambda s: howl(1.9, s), 'howl'); reg(-15, lambda s: vox(0.24, ((0, 420), (1, 640)), 'u', 'a', s=s), 'dog_huh'); reg(-14, mew, 'cat_meow'); reg(-22, lambda s: birds(1.6, s), 'birds'); reg(-24, lambda s: rep(lambda i: np.sin(2 * np.pi * 4300 * T(0.05)) * np.sin(2 * np.pi * 31 * T(0.05)), (0, 0.06, 0.12, 0.6, 0.66, 0.72), 1.0), 'cricket', 'crickets'); reg(-13, lambda s: S.heart(), 'heart', 'heart_1', 'heart_slow'); reg(-12, lambda s: rep(lambda i: S.heart(), every(0.42, 4), 1.9), 'heart_fast'); reg(-14, lambda s: bell(1000, 0.9, ((1, 1, 1),), 0.5), 'flatline')
reg(-10, lambda s: lay(0.5, (0, S.slap(), 1), (0.0, reverb(S.slap(), 1.4, 0.4), 0.5)), 'one_clap'); reg(-22, lambda s: X.pop(900, s), 'pat', 'feather_touch'); reg(-15, lambda s: X.wings(2.0, 163 + s), 'wings'); reg(-13, lambda s: rep(lambda i: crowd(0.3, s + i, 10, (180, 330), 'o'), every(0.36, 3), 1.4), 'organ_steps_')
reg(-9, lambda s: lay(1.5, (0, relay(s), 0.8), (0.02, powerdown(1.3, s), 1), (0.0, S.fwump(s), 0.5)), 'lights_out'); reg(-16, lambda s: lay(0.7, (0, bp(noise(0.6, s), 300, 2200) * np.abs(lp(noise(0.6, s + 1), 40)) * 12 * env(0.6, 0.03, 0.15), 1), (0.05, X.groan(0.5, s, 30, 44), 0.35)), 'chair_scrape', 'chair_scrape_short'); reg(-20, lambda s: lay(0.7, (0, S.fwump(s), 1), (0.05, creak(0.5, s), 0.4)), 'chair_sit', 'loaf_set', 'roll_soft', 'mop_nod')
reg(-15, lambda s: lay(0.4, (0, crackle(0.2, 200, (1200, 6000), s, decay(0.2, 0.05)), 1), (0, knock(300, 0.2, 0.02, s), 0.4)), 'crunch'); reg(-15, lambda s: S.sub(1.6, 44, 36), 'drone_low'); reg(-16, lambda s: lay(0.5, (0, S.slap(), 0.7), (0, clang(380, 0.4, 0.1, s), 0.5)), 'hand_on_iron', 'kick_metal'); reg(-24, lambda s: X.cloth(0.35, s), 'hand_open', 'hands_dust', 'heads_turn', 'arms_whirl', 'wipe_cloth', 'no_blink_'); reg(-23, lambda s: S.pat(70 + s), 'palm_soft'); reg(-17, lambda s: rep(lambda i: X.pop(240, s + i), every(0.07, 9), 0.9), 'knees_rattle', 'knees_shake'); reg(-13, lambda s: lay(0.9, (0, X.punch(0.7, s, 0.7, 0.3), 1), (0.13, X.punch(0.6, s + 1, 0.75, 0.3), 0.8)), 'knees_go', 'knees_stone')
reg(-17, lambda s: S.shing(2100, s), 'no_blink'); reg(-14, lambda s: spin_air(0.8, 3.4, (400, 2400), s), 'spin'); reg(-14, lambda s: rep(lambda i: relay(s + i, 0.6), every(0.11, 4), 1.2), 'windows_wake'); reg(-13, lambda s: lay(1.6, *[(0.16 * i, X.swing(0.26, s + i, 500 + 90 * i, 2600 + 200 * i, 0.3), 0.6 + 0.04 * i, 0.4 * (-1) ** i) for i in range(9)]), 'years')
# crowds: by their loudness, not by a peak
CR = {}
def cr(level, fn, *names):
    for n in names: CR[n] = (level, fn)
cr(-23, lambda s: hall(S.cheer(2.6, s), 1.6, 0.25), 'crowd_cheer', 'crowd_up', 'applause'); cr(-20, lambda s: hall(lay(2.6, (0, S.cheer(2.5, s), 1), (0, crowd(1.6, s, 24, (150, 420), 'a', 0.4), 0.8)), 1.6, 0.25), 'crowd_roar', 'crowd_near'); cr(-30, lambda s: hall(S.cheer(2.4, s), 2.2, 0.5), 'cheer_far', 'crowd_old', 'crowd_small'); cr(-27, lambda s: S.murmur(2.2, s), 'crowd_murmur', 'crowd_breath'); cr(-24, lambda s: S.laughs(1.6, s), 'crowd_laugh'); cr(-23, lambda s: hall(crowd(0.42, s, 26, (130, 330), ('a', 'e', 'i', 'o')[s % 4], 0.1, 0.02), 1.4, 0.22), 'crowd_count', 'count_seven', 'count_eight', 'count_nine'); cr(-26, lambda s: rep(lambda i: hiss(0.5, (2400, 8000), 0.05, 0.3, s + i), (0, 0.05, 0.09, 0.16), 0.8), 'shh_many')
# music, hum, silence: other hands
MUSIC = set('baritone brass_hit brick_theme brick_rises dawn_chord drum_roll gold_note high_c high_note low_rise lullaby lullaby_stop march music_hangs nasal_note note_low note_soft opera_note organ_steps scale_seven scale_up stabs11 string_low swell title under_hits waltz warm_note western_wind whistle whistle_tune riser'.split())
HUM = set('hum hum_bear hum_belly hum_bulb hum_close hum_dies hum_drop hum_dryer hum_head hum_in hum_jaw hum_lamps hum_loud hum_low hum_near hum_off hum_on hum_one hum_return hum_rise hum_soda hum_stadium hum_street hum_swell hum_thin hum_thread hum_three hum_up hum_wires'.split())
QUIET = set('buzzer crowd_stop dead_air mute mute_hold night_quiet night_street quiet room_day room_low room_night room_tone silence silence_all silence_end silence_ring'.split())
def known(name): return name in F or name in CR or name in MUSIC or name in HUM or name in QUIET
_C = {}
def make(name, seed=1):
    """(samples, level, 'peak' or 'rms'); None for names that belong to the music, the hum or the silence"""
    if name not in F and name not in CR: return None
    seed = int(seed) % 6 + 1; k = (name, seed)
    if k not in _C:
        lv, fn = F.get(name) or CR[name]; x = np.asarray(fn(seed), float)
        if name in F and lv >= -11: x = driven(x, 2.8 if lv >= -7 else 2.0); lv += 2.0 if lv >= -5 else 1.0 if lv >= -7 else 0.0       # a blow is pressed: louder at the same peak, and its lowest part can be heard on a television
        _C[k] = (x.astype(np.float32), lv, 'peak' if name in F else 'rms')
    return _C[k]
def driven(x, k): p = np.max(np.abs(x)) + 1e-12; return np.tanh(x / p * k) / np.tanh(k) * p


if __name__ == '__main__':
    import json, time
    from collections import Counter
    C = Counter(c['name'] for c in json.load(open(sys.argv[1]))['cues'] if c['name'] != 'voice'); miss = [n for n in C if not known(n)]; print(len(C), 'names,', len(miss), 'unknown:', ' '.join(sorted(miss)))
    if '--try' in sys.argv:
        for n in sorted(C):
            t = time.time(); r = make(n, 3)
            if r is None: continue
            x = r[0]; bad = not np.isfinite(x).all() or np.max(np.abs(x)) < 1e-4
            if bad or time.time() - t > 0.6: print(n, x.shape, 'BAD' if bad else '', round(time.time() - t, 2))
