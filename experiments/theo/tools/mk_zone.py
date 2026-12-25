#!/usr/bin/env python3
"""The sounds of the Zone (episode 4): a Geiger counter that is also the drum kit, a row of tanks, an iron wheel, a bite that is louder than all of it,
a power plant at night and the lid of its reactor.

    import mk_zone as Z;  Z.geiger(1.2, 30)  Z.salvo(0.5, 9)  Z.crunch()  Z.lid_lands()      # samples at 48 kHz, mono or (n, 2); the caller sets the level

The mains of the plant hum at 50 Hz. With mk_music.tune(300) the score stands in the same key (150 and 300 Hz are its D3 and D4).
Listen to one: python3 tools/mk_zone.py lid_lands out.wav        All of them with their numbers: python3 tools/mk_zone.py
"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sound as S, mk_sfx as X, mk_lib as L
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, norm, ns, pan, reverb, rng, saw, sq, stereo, sweep

def thick(x, k=3.0, low=1.0):                                                  # pressed into itself: no higher than before and twice as loud, the lowest octave turned down to `low`; what a small speaker needs of a blast
    x = norm(stereo(np.asarray(x, float))); lo = np.stack([lp(x[:, c], 110) for c in range(2)], 1); return X.sat(norm(hp(lo.T, 36).T * low + x - lo), k)
lay, env, clang, clunk, knock, clink, grit, many = L.lay, L.env, L.clang, L.clunk, L.knock, L.clink, L.grit, L.many


# ---- the counter: every click is one particle. Many of them are a snare, one of them is a hat -----------------------------------------------------------------
def click(s=1): d = 0.03; t = T(d); f = rng(s).uniform(1750, 2100); return X.soft(bp(noise(d, s), 1500, 7500) * decay(d, 0.0009) * 1.6 + np.sin(2 * np.pi * f * t) * decay(d, 0.0035) * 0.55 + np.sin(2 * np.pi * f * 0.31 * t) * decay(d, 0.006) * 0.35, 0.0001)
def geiger(d=1.0, rate=20, s=1, width=0.25):                                  # rate: clicks a second, or a function of 0..1
    r = rng(s); C = [click(s + i) for i in range(12)]; out = np.zeros((ns(d) + ns(0.04), 2)); f = rate if callable(rate) else (lambda u: rate); t = 0.0
    while True:
        t += r.exponential(1 / max(0.5, f(min(1.0, t / d))))
        if t >= d: return out
        X.put(out, pan(C[r.integers(12)], r.uniform(-width, width)), t, r.uniform(0.55, 1))
def burst(d=0.09, n=18, s=1): return many(d, n, lambda q: click(q), s, 1.8, (0.5, 1), 0.5, d * 1.4)      # the snare of the kit
def gkick(n=1): return lay(0.5, (0, np.sin(glide(150, 48, 0.4, 0.3)) * decay(0.4, 0.1), 1), (0, click(n), 0.5), (0, bp(noise(0.05, n), 200, 900) * decay(0.05, 0.01), 0.4))
def beat(d, p, s=1, kicks=(0, 3, 6, 11), snares=(4, 12), hats=1.0):           # one bar of sixteenths of p seconds, again and again
    r = rng(s); out = np.zeros((ns(d) + ns(0.6), 2)); i = 0
    while i * p < d - 0.02:
        k = i % 16
        if k in kicks: X.put(out, stereo(gkick(s + i)), i * p, 0.95)
        if k in snares: X.put(out, stereo(burst(0.1, 20, s + i)), i * p, 0.8)
        for j in range(1 + (r.random() < 0.35)): X.put(out, pan(click(s + 3 * i + j), 0.3 * (-1) ** i), i * p + j * p / 2, hats * (0.5 if k % 2 else 0.75) * r.uniform(0.7, 1))
        i += 1
    return out


# ---- the mouth ----------------------------------------------------------------------------------------------------------------------------------------------
def crunch(big=1.0, s=1):                                                     # a bite: the skin gives way, a hundred cells after it, the jaw under them, the juice last
    d = 0.75; r = rng(s); L_ = [(0, bp(noise(0.08, s), 650, 3800) * decay(0.08, 0.011), 1), (0, np.sin(glide(210, 85, 0.2, 0.4)) * decay(0.2, 0.045), 0.95 * big), (0, X.crack(s + 3, 520), 0.8), (0.018, X.crack(s + 5, 880), 0.75), (0.004, hp(noise(0.05, s + 1), 3200) * decay(0.05, 0.006), 0.5)]; t = 0.02
    for i in range(int(26 * big)): t += r.exponential(0.0085) * (1 + i / 14); L_.append((t, bp(r.standard_normal(ns(0.03)), *(lambda f: (f, f * 2.4))(r.uniform(420, 2100))) * decay(0.03, r.uniform(0.003, 0.008)), r.uniform(0.35, 0.95) * np.exp(-t / 0.2), r.uniform(-0.3, 0.3)))
    return lay(d, *L_, (0.05, bp(noise(0.3, s + 2), 260, 1100) * np.hanning(ns(0.3)) ** 1.4 * np.abs(lp(noise(0.3, s + 4), 40)) * 9, 0.32))
def chew(s=1): return lay(0.3, (0, crunch(0.45, s), 1), (0.09, bp(noise(0.16, s + 9), 300, 1500) * np.hanning(ns(0.16)) ** 2, 0.25))      # the same with the mouth closed
def stomach(d=0.85, s=1):                                                     # a growl from below the belt: a voice without a throat, bubbles in it
    t = T(d); f = 74 + 26 * np.sin(2 * np.pi * 2.1 * t + 1) + 9 * np.sin(2 * np.pi * 9 * t); p = 2 * np.pi * np.cumsum(f) / SR; x = np.tanh(2.2 * (saw(p) + 0.6 * saw(1.51 * p))) * (0.55 + 0.45 * np.sin(2 * np.pi * (15 + 9 * t / d) * t)); y = bp(x, 130, 420) + 0.7 * bp(x, 520, 1100) + 0.2 * bp(x, 1500, 2600)
    return lay(d + 0.1, (0, y * env(d, 0.09, 0.28), 1), (0.12, L.bubble(d - 0.25, 15, s), 0.35))


# ---- tanks ------------------------------------------------------------------------------------------------------------------------------------------------
def cannon(s=1, far=0.0): x = lay(1.9, (0, hp(noise(0.06, s), 2200) * decay(0.06, 0.006), 0.8 * (1 - far)), (0, X.punch(1.4, s, 0.62, 1.1), 1), (0.004, X.boom2(1.7, s + 4, 0.9, 0.8 - 0.5 * far), 0.9), (0.05, bp(noise(1.2, s + 8), 180, 950) * decay(1.2, 0.26), 0.3)); return lp(x[:, 0], 1500)[:, None] * [1, 1] if far > 0.6 else x
def salvo(d=0.3, n=9, s=1, far=0.0): r = rng(s); return lay(d + 2.0, *[(d * (i + 0.6 * r.random()) / n, cannon(s + 3 * i, far), r.uniform(0.6, 1.0), 0.75 * np.sin(i * 2.4)) for i in range(n)])      # a row that does not fire quite together
def servo(d=0.45, f0=310, f1=430, s=1): t = T(d); p = 2 * np.pi * np.cumsum(np.interp(t / d, [0, 0.2, 0.85, 1], [f0 * 0.6, f0, f1, f1 * 0.7])) / SR; return (bp(saw(p) + 0.5 * saw(2.01 * p), 280, 2600) * 0.6 + 0.35 * np.sin(3.02 * p) + 0.5 * lp(noise(d, s), 320)) * env(d, 0.04, 0.05)      # the drive of a turret
def tracks(d=0.7, s=1, f=34):                                                 # a diesel and its chains
    t = T(d); p = 2 * np.pi * np.cumsum(f * (1 + 0.5 * np.minimum(1, t / (0.4 * d)))) / SR; x = np.tanh(2.5 * (saw(p) + 0.7 * saw(2.02 * p + 1))) * (0.7 + 0.3 * np.sin(2 * np.pi * 17 * t)); y = lp(x, 420) + 0.5 * bp(x, 500, 1900) + 1.2 * lp(noise(d, s), 160)
    return lay(d + 0.1, (0, y * env(d, 0.05, 0.12), 1), *[(i * 0.047, clink(1500 + 420 * (i % 3), 0.09, 0.02) + 0.6 * knock(420, 0.09, 0.012, s + i), 0.26 + 0.1 * (i % 2), 0.4 * (-1) ** i) for i in range(int(d / 0.047))])
def ricochet(s=1, d=0.55): r = rng(s); t = T(d); f = r.uniform(2300, 3300) * np.exp(-t * r.uniform(1.5, 2.4)); x = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * bp(noise(d, s), 1500, 5000)) * (0.6 + 0.4 * np.sin(2 * np.pi * r.uniform(28, 44) * t)) * np.exp(-t / 0.15); return lay(d + 0.05, (0, clink(f[0] * 0.8, 0.2, 0.04), 0.9), (0, bp(noise(0.02, s), 1500, 8000) * decay(0.02, 0.002), 0.8), (0.004, x, 1))


# ---- the wheel ---------------------------------------------------------------------------------------------------------------------------------------------
def creak(d=1.2, s=1, f0=14, f1=34, pitch=0.6): x = X.groan(d, s, f0, f1); x = np.interp(np.arange(ns(d)) * pitch, np.arange(len(x)), x if x.ndim == 1 else x.mean(1)); return reverb(x * env(d, 0.05, 0.2) + 0.25 * clang(118, d, d * 0.4, s)[:ns(d)] * env(d, 0.2, 0.3), 1.6, 0.28)      # twenty-six metres of iron
def wheel_slam(s=1): return lay(2.6, (0, X.boom2(2.4, s, 1.1, 0.9), 1), (0, X.punch(1.8, s, 0.55), 0.9), (0, clang(74, 2.4, 0.7, s), 0.7), (0.01, clang(139, 2.0, 0.5, s + 1), 0.55), (0.03, clang(233, 1.4, 0.35, s + 2), 0.35), (0.05, grit(1.8, 90, (240, 2000), s, 1.6), 0.4), (0.08, L.chain(0.9, 30, s, None, (900, 2600)), 0.22))
def grinder(d=0.7, s=1):                                                      # its rim runs, steel comes to it and is ground
    t = T(d); n = noise(d, s); w = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 31 * t)); x = bp(n, 900, 2600) * w * 1.1 + bp(n, 3000, 8000) * (0.5 + 0.5 * np.sin(2 * np.pi * 62 * t)) * 0.7 + 0.5 * np.tanh(3 * (np.sin(2 * np.pi * 412 * t) + np.sin(2 * np.pi * 667 * t) + np.sin(2 * np.pi * 1090 * t))) * w + 0.9 * lp(n, 240)
    return lay(d + 0.05, (0, x * env(d, 0.03, 0.08), 1), (0, L.crackle(d, 90, (2500, 9000), s + 2), 0.35))


# ---- what he has in him ------------------------------------------------------------------------------------------------------------------------------------
def aura(d=1.0, s=1, f=75): t = T(d); return np.stack([lp(sum(saw(2 * np.pi * f * k * t * (1 + e)) * g for k, g in ((1, 0.5), (2, 0.35), (4, 0.2)) for e in (-0.004, 0.005 + 0.001 * c)), 1500) * (0.75 + 0.25 * np.sin(2 * np.pi * 5.5 * t + c)) + 0.12 * bp(noise(d, s + c), 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t)) for c in range(2)], 1) * env(d, 0.05, 0.15)[:, None]
def fill(d=0.9, s=1): return lay(d + 0.1, (0, np.sin(glide(190, 760, d, 1.1)) * env(d, 0.05, 0.08), 0.5), (0, L.bubble(d, 26, s), 0.6), (0, bp(noise(d, s), 500, 2600) * env(d, 0.1, 0.1), 0.2))      # a gauge that fills up
def pop_counter(s=1): return lay(1.1, (0, X.pop(980, s), 1), (0, X.punch(0.6, s, 1.5), 0.7), (0.004, S.zap(0.4, s), 0.6), (0.01, L.shatter(0.8, s, 22), 0.55), (0.09, L.boing(310, 0.6, s, 21), 0.5))


# ---- a power plant at night --------------------------------------------------------------------------------------------------------------------------------
def hum(d=2.0, k=((50, 1), (100, 0.9), (150, 0.35), (200, 0.4), (300, 0.22), (400, 0.1), (600, 0.09), (900, 0.035))): t = T(d); return np.stack([sum(g * np.sin(2 * np.pi * f * t + i * 1.7 + c * 0.6) for i, (f, g) in enumerate(k)) * (0.94 + 0.06 * np.sin(2 * np.pi * 0.31 * t + c)) for c in range(2)], 1)
def crickets(d=1.5, s=1): t = T(d); r = rng(s); return np.stack([sum(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 27 * t + p) > 0.1) * (np.sin(2 * np.pi * g * t + q) > -0.15) * a for f, g, a, p, q in [(r.uniform(3900, 4700), r.uniform(1.7, 2.7), r.uniform(0.4, 1), r.uniform(0, 6), r.uniform(0, 6)) for _ in range(4)]) for _ in range(2)], 1)
def cubes(d=0.85, n=58, s=1): r = rng(s); return lay(d + 0.4, *[(d * r.random(), lay(0.3, (0, knock(r.uniform(150, 330), 0.2, 0.03, s + i), 1), (0, clang(r.uniform(380, 900), 0.28, 0.05, s + i), 0.4)), r.uniform(0.3, 1.0), r.uniform(-0.8, 0.8)) for i in range(n)], (0, X.quake(d + 0.2, s), 0.5))      # 350 kilos each, hopping
def button(s=1): return reverb(lay(0.7, (0, clunk(96, 0.35, s), 1), (0, X.punch(0.7, s, 1.1, 0.5), 0.7), (0.0, knock(330, 0.1, 0.014, s), 0.7), (0.085, clunk(168, 0.7, s + 1), 0.55)), 0.9, 0.2)
def spring_needle(d=0.5, s=1): return lay(d + 0.4, (0, X.swing(0.24, s, 500, 3600, 0.3), 0.7), (0.0, L.boing(240, d + 0.2, s, 34), 0.45), (0.0, L.ticks(9, 0.022, s, 0.09), 0.5))
def klaxon(d=0.5, s=1): t = T(d); f = np.where((t % 0.5) < 0.25, 466.0, 392.0); p = 2 * np.pi * np.cumsum(f) / SR; x = np.tanh(3 * (saw(p) + 0.7 * saw(1.007 * p) + 0.4 * sq(0.5 * p))); return reverb((bp(x, 340, 1400) + 0.6 * bp(x, 1500, 3400)) * env(d, 0.004, 0.02), 1.4, 0.24)
def panels(d=0.4, s=1): return lay(d + 0.3, (0, X.groan(d, s, 30, 95), 0.8), (0, sweep(noise(d, s), 160, 900, 1.2) * np.linspace(0, 1, ns(d)) ** 1.6, 0.7), *[(d * (i / 9) ** 0.7, clang(260 + 57 * (i * 5 % 7), 0.4, 0.07, s + i), 0.3 + 0.05 * i, 0.6 * (-1) ** i) for i in range(9)])      # sheets of a wall that bulges
def explosion(d=3.6, s=1, big=1.2):                                           # not a crack: a door of air, then fire, then a building that comes down in pieces
    return lay(d + 0.2, (0, X.boom2(d, s, big, 0.9), 1), (0, X.punch(2.0, s + 1, 0.6, 1.0), 0.9), (0.02, S.flame(min(2.2, d), s), 0.55), (0.07, X.boom2(d * 0.8, s + 31, big * 0.9, 0.5), 0.6), (0.12, X.woodcrash(1.6, s + 2, 34, 0.5), 0.3), (0.25, grit(d - 0.4, 150, (200, 1900), s, 1.3), 0.42), (0.3, L.tinkle(d - 0.6, 40, s, (1800, 5200)), 0.14), (0, bp(noise(1.8, s + 5), 230, 1300) * decay(1.8, 0.28), 0.85), (0, hp(noise(0.5, s + 6), 2500) * decay(0.5, 0.07), 0.45))


# ---- a thousand tons that flip like a coin --------------------------------------------------------------------------------------------------------------------
LID = ((1, 1, 1), (1.52, 0.75, 0.9), (2.31, 0.65, 0.8), (3.07, 0.55, 0.62), (4.18, 0.5, 0.5), (5.43, 0.4, 0.4), (6.9, 0.3, 0.3), (9.7, 0.16, 0.2))
def lid_bell(d=3.0, f=61, s=1, tau=1.1): t = T(d); return X.soft(sum(a * np.sin(2 * np.pi * f * m * t * (1 + 0.0008 * (i % 2)) + i) * np.exp(-t / (tau * u)) for i, (m, a, u) in enumerate(LID)), 0.001)
def lid_turns(d=2.9, turn=1.5, s=1):                                          # a wing of concrete that turns over: a push of air for every half turn, a hum of its own
    t = T(d); w = 0.5 + 0.5 * np.cos(2 * np.pi * t / turn); air = lp(noise(d, s), 210) * 3.2 * (0.25 + w ** 2) + bp(noise(d, s + 1), 260, 1300) * 0.9 * (0.12 + w ** 3); h = sum(a * np.sin(2 * np.pi * 61 * m * t * (1 + 0.004 * np.sin(2 * np.pi * t / turn))) for m, a, _ in LID[:6]) * (0.3 + 0.7 * (1 - w)) * 0.34
    return np.stack([air * (0.75 + 0.25 * np.sin(2 * np.pi * t / turn)) + h, air * (0.75 - 0.25 * np.sin(2 * np.pi * t / turn)) + h], 1) * env(d, 0.25, 0.3)[:, None]
def lid_lands(s=1): return reverb(lay(4.6, (0, lid_bell(4.4, 61, s, 1.25), 1), (0, clang(214, 3.0, 0.9, s), 0.5), (0, X.boom2(3.0, s, 1.2, 0.7), 1), (0, X.punch(2.0, s, 0.5), 0.9), (0.05, grit(2.2, 110, (220, 1900), s, 1.5), 0.4), (0.03, X.woodcrash(1.4, s + 1, 26, 0.5), 0.3)), 2.2, 0.25)
def lid_settles(d=1.6, s=1):                                                  # the coin on its edge: it knocks slower than a coin and speeds up like one
    L_ = []; t = 0.0; gap = 0.21; i = 0
    while t < d: L_.append((t, lay(0.7, (0, lid_bell(0.65, 142 + 5 * (i % 3), s + i, 0.2), 1), (0, bp(noise(0.05, s + i), 500, 2600) * decay(0.05, 0.007), 0.5)), 0.95 - 0.5 * t / d, 0.25 * np.sin(i))); gap = max(0.04, gap * 0.86); t += gap; i += 1
    return reverb(lay(d + 0.8, *L_), 1.8, 0.24)
def column(d=1.6, s=1):                                                       # air that glows: a hum, glass on top, something that streams upwards for ever
    t = T(d); u = t / d; g = sum(a * np.sin(2 * np.pi * f * t * (1 + 0.0015 * np.sin(2 * np.pi * (4 + i) * t))) for i, (f, a) in enumerate(((300, 0.5), (450, 0.4), (600, 0.35), (900, 0.3), (1350, 0.2), (1800, 0.14), (2700, 0.08)))); air = sum(sweep(noise(d, s + k), 500 + 300 * k, 5200, 1.2) * (0.5 + 0.5 * np.sin(2 * np.pi * (2.3 * u + k / 3))) for k in range(3))
    return reverb(lay(d + 0.1, (0, lp(saw(2 * np.pi * 50 * t) + saw(2 * np.pi * 100.4 * t), 900) * env(d, 0.05, 0.3), 0.6), (0, g * env(d, 0.12, 0.4), 0.55), (0, air * env(d, 0.05, 0.4), 0.4)), 1.8, 0.3)


# ---- people who run ----------------------------------------------------------------------------------------------------------------------------------------
def shout(s=1, d=0.45, f=(170, 300)): r = rng(s); f0 = r.uniform(*f); v = 'aoea'[s % 4]; return lay(d + 0.1, (0, L.vox(d, ((0, f0 * 1.05), (0.25, f0 * r.uniform(1.25, 1.5)), (1, f0 * 0.85)), v, 'a', None, 0.22, 0.3, 0.015, s, 0.03, 0.16), 1))
def panic(d=1.0, n=9, s=1): r = rng(s); return reverb(lay(d + 0.4, *[(d * 0.85 * (i + r.random()) / n, shout(s + 7 * i, r.uniform(0.25, 0.5), (150, 340)), r.uniform(0.4, 1), r.uniform(-0.8, 0.8)) for i in range(n)]), 1.1, 0.24)
def feet(d=1.0, n=26, s=1, kind='shoe'): r = rng(s); return lay(d + 0.4, *[(d * (i + r.random()) / n, L.foot(kind, s + i), r.uniform(0.35, 1), r.uniform(-0.75, 0.75)) for i in range(n)])
def fire(d=2.0, s=1): return lay(d, (0, S.flame(d, s), 0.7), (0, L.crackle(d, 34, (700, 5200), s + 1), 0.6), (0, lp(noise(d, s + 2), 170) * env(d, 0.2, 0.2), 0.7))


ALL = dict(geiger=geiger, burst=burst, beat=lambda: beat(2, 0.12), crunch=crunch, chew=chew, stomach=stomach, cannon=cannon, salvo=salvo, servo=servo, tracks=tracks, ricochet=ricochet, creak=creak, wheel_slam=wheel_slam, grinder=grinder, aura=aura, fill=fill, pop_counter=pop_counter, hum=hum, crickets=crickets, cubes=cubes, button=button, spring_needle=spring_needle, klaxon=klaxon, panels=panels, explosion=explosion, lid_bell=lid_bell, lid_turns=lid_turns, lid_lands=lid_lands, lid_settles=lid_settles, column=column, shout=shout, panic=panic, feet=feet, fire=fire)
if __name__ == '__main__':
    if len(sys.argv) > 2: S.write(sys.argv[2], norm(stereo(np.asarray(ALL[sys.argv[1]]())), db(-3))); sys.exit()
    bands = ((28, 90), (90, 250), (250, 1000), (1000, 4000), (4000, 12000)); print(f'{"":14s} seconds   share of the bands, dB: ' + '  '.join(f'{a}-{b}' for a, b in bands))
    for k, f in ALL.items(): y = np.asarray(f(), float); assert np.isfinite(y).all() and np.max(np.abs(y)) > 0, k; m = y if y.ndim == 1 else y.mean(1); print(f'{k:14s} {len(y) / SR:6.2f}   ' + ' '.join(f'{20 * np.log10(S.rms(bp(m, a, b)) / S.rms(m) + 1e-9):6.1f}' for a, b in bands) + f'   crest {20 * np.log10(np.max(np.abs(m)) / S.rms(m)):5.1f}')
