#!/usr/bin/env python3
"""The sound of episode 4, chapters IV "Three days" and V "Too thin to be a ghost", on one clock (0 = the first frame of chapter IV).

    node render.mjs --ep chernobyl --fps 60 --q part=days.ghost --cues && cp build/chernobyl/cues.json build/chernobyl/cues_4-5.json
    python3 episodes/chernobyl/sound3.py [voice] [sfx] [music] [--table]     -> build/chernobyl/mix_4-5.wav (+ _voice, _sfx, _music); names: make only these stems again

What it is built on:
  - He runs home to his sister, so the running tune is her waltz (chapter II) made into a march. Every row of windows that goes out takes one instrument with it.
  - The two knocks are the same two, PAIR apart. Nobody answers: a heart, and then something that is not his sister.
  - He falls through seven flats: one gallop, and every floor puts it half a tone lower.
  - The wolf sits down: Lyuba's tune (LYUBA). The old woman: Nadia's tune (NADIA), an accordion. Both come back in later chapters.
  - The gate: the siren is as long as he stands in it. No music under it.
  - The window is a theatre of shadows: wood on wood, one plucked string.
  - What the Zone takes is taken from the music too: with the taste goes the sound of the crunch, with the colour every note above the belt.
"""
import json, sys
from pathlib import Path
import numpy as np

HERE = next(p for p in (Path(__file__).resolve().parents[2], Path.cwd()) if (p / 'tools' / 'mk_lib.py').exists()); sys.path.insert(0, str(HERE / 'tools'))
import sound as S, mk_sfx as X, mk_lib as L, mk_music as M, mk_zone as Z
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, norm, ns, pan, reverb, rng, saw, stereo
from mk_desk import Desk

B = HERE / 'build' / 'chernobyl'; D = Desk(B / 'cues_4-5.json', HERE / 'episodes' / 'chernobyl' / 'timings.json', B)
SH, END, VO, LINES, DUR, N, word = D.SH, D.END, D.VO, D.L, D.DUR, D.N, D.word; C4, C5 = D.part('run1', 'lens4'), D.part('zone', 'creep')
PAIR = 0.37                                                                    # between his two knocks, always
lay, env, room = L.lay, L.env, lambda x, m=0.14, s=1.2: reverb(x, s, m)
def far(x, f=420, k=2): x = stereo(np.asarray(x, float)); return np.stack([lp(lp(x[:, c], f), f) if k > 1 else lp(x[:, c], f) for c in range(2)], 1)      # through a wall
def tin(x, a=340, z=3400): x = stereo(np.asarray(x, float)); return np.tanh(2.2 * norm(np.stack([bp(x[:, c], a, z) for c in range(2)], 1))) / np.tanh(2.2)      # through a small speaker


# ---- things of these two chapters ---------------------------------------------------------------------------------------------------------------------------------
def paper(s=1): return room(lay(0.6, (0, L.knock(250, 0.16, 0.026, s), 1), (0, X.punch(0.4, s, 1.25, 0.3), 0.45), (0.0, bp(noise(0.06, s), 600, 2600) * decay(0.06, 0.008), 0.3)), 0.12, 0.6)      # his fist on wallpaper, as in chapter II
def dark(i, last=False): return room(lay(1.5 if last else 0.9, (0, L.clunk(150 - 9 * i, 0.6, i), 1), (0.012, L.clunk(105 - 5 * i, 0.4, i + 3), 0.7), (0, X.punch(0.8, i + 1, 0.8 - 0.04 * i, 0.4), 0.8), (0.02, L.powerdown(1.2 if last else 0.5, i), 0.55)), 0.3, 1.9)      # a row of windows goes out
def rumble(d, f=48, s=1): return lay(d + 0.1, (0, L.growl(d, f, s, 1.1), 1), (0, L.growl(d, f * 1.52, s + 3, 1.2), 0.45), (0, lp(noise(d, s), 160) * env(d, 0.15, 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 26 * T(d))), 0.5))      # a throat as wide as a barrel
def snarl(d=0.4, s=1, f=78): return lay(d + 0.1, (0, L.growl(d, f, s, 1.5), 1), (0, bp(noise(d, s), 900, 4600) * env(d, 0.03, 0.12) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 31 * T(d)))), 0.45), (d * 0.75, L.knock(980, 0.06, 0.008, s), 0.5))
def yelp(s=1, f=520, d=0.26): return lay(d + 0.1, (0, L.vox(d, ((0, f), (0.22, f * 1.9), (1, f * 0.8)), 'a', 'e', None, 0.15, 0.1, 0.0, s, 0.012, 0.1, 1.4), 1))
def hrm(s=1, up=1.7, f=118, d=0.42): return lay(d + 0.1, (0, L.vox(d, ((0, f), (0.45, f * 0.92), (1, f * up)), 'u', 'o', None, 0.3, 0.35, 0.0, s, 0.05, 0.12), 1))      # a big animal has a question
def jaws(s=1): return room(lay(0.9, (0, L.knock(640, 0.1, 0.012, s), 1), (0, X.punch(0.7, s, 0.9, 0.6), 0.9), (0.004, L.clang(392, 0.6, 0.1, s), 0.4), (0.03, L.knock(520, 0.08, 0.01, s + 1), 0.5), (0, X.cloth(0.2, s), 0.3)), 0.12, 0.8)      # teeth on something that does not give
def claws(n=4, dt=0.075, s=1, m=0.12): r = rng(s); return room(L.rep(lambda i: lay(0.16, (0, L.knock(1500 + 130 * (i % 4), 0.04, 0.004, s + i), 0.7), (0.004, L.knock(210, 0.12, 0.02, s + i), 0.8), (0.02, L.clink(2500 + 90 * i, 0.05, 0.008), 0.3)), [i * dt + r.uniform(0, 0.012) for i in range(n)], n * dt + 0.4), m, 1.0)      # four paws on concrete
def pads(n=4, dt=0.11, s=1): return L.rep(lambda i: lay(0.2, (0, S.pat(s + i), 0.8), (0, L.knock(130, 0.14, 0.02, s + i), 0.6)), [i * dt for i in range(n)], n * dt + 0.3)
def flat(i, s=1): return Z.thick(lay(1.5, (0, L.wall(1.3, s + i, 0.55, 0.35), 1), (0, X.punch(1.0, s + i, 0.62), 0.8), (0.03, L.grit(0.9, 60, (260, 2600), s + i, 1.4), 0.5)), 3.0)      # a floor gives way
def whee(d=0.6, up=True, s=1): f = np.interp(np.linspace(0, 1, ns(d)), [0, 0.35, 1], [520, 1500, 640] if up else [1500, 1200, 420]); p = 2 * np.pi * np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * 11 * T(d)))) / SR; return (np.sin(p) + 0.25 * np.sin(2 * p) + 0.04 * noise(d, s)) * env(d, 0.02, 0.06)      # a slide whistle
def cask(i=0, s=1): f = (98, 110, 123, 131, 147)[i % 5]; return room(lay(1.0, (0, L.knock(f, 0.5, 0.11, s + i), 1), (0, X.punch(0.7, s + i, 0.9, 0.3), 0.7), (0.0, L.knock(f * 2.7, 0.2, 0.03, s + i), 0.5), (0.11, L.knock(f * 1.5, 0.2, 0.03, s + i + 1), 0.3), (0.01, L.creak(0.18, s + i, 40, 70), 0.25)), 0.16, 1.0)      # an empty barrel gets a guest
def gong(s=1): return reverb(lay(3.2, (0, X.punch(0.8, s, 1.1, 0.7), 0.8), (0, L.bell(150, 3.0, ((1, 0.7, 1.2), (2, 1, 1), (2.99, 0.7, 0.8), (4.23, 0.55, 0.6), (5.71, 0.4, 0.4), (8.2, 0.2, 0.25)), 0.75), 1), (0, L.clunk(300, 0.8, s), 0.5)), 1.6, 0.2)      # a frying pan meets a gas mask; it rings on the tonic
def hoot(s=1): return reverb(lay(1.5, (0, L.vox(0.26, ((0, 395), (1, 360)), 'u', s=s, breath=0.15, vib=0, a=0.04, r=0.1), 0.7), (0.42, L.vox(0.62, ((0, 405), (0.2, 420), (1, 340)), 'u', s=s, breath=0.15, vib=0.012, a=0.05, r=0.25), 1)), 2.2, 0.4)
def rip(d=0.3, s=1): t = T(d); return lay(d + 0.05, (0, bp(noise(d, s), 700, 6500) * (0.35 + 0.65 * (np.sin(2 * np.pi * np.cumsum(np.linspace(38, 90, len(t))) / SR) > 0)) * env(d, 0.01, 0.05), 1))
def axe(s=1, big=1.0): return room(lay(1.3, (0, X.punch(1.0 * big, s, 0.8, 0.9), 1), (0, X.crack(s, 620), 0.8), (0.004, L.blade(2350, 1.0, s), 0.3), (0, L.knock(170, 0.3, 0.05, s), 0.9), (0.02, L.boing(236, 0.6, s, 29), 0.28), (0.02, L.grit(0.4, 14, (900, 4200), s), 0.2)), 0.12, 0.9)      # it stands in the wood and trembles
def spade(s=1): return lay(0.6, (0, X.punch(0.6, s, 0.95, 0.4), 1), (0, L.clang(640 + 20 * s, 0.4, 0.06, s), 0.35), (0.0, bp(noise(0.16, s), 260, 1900) * decay(0.16, 0.035), 0.8), (0.1, L.grit(0.35, 18, (260, 1500), s, 1.2), 0.5))      # a hoe goes into the ground that would kill her
def bite(s=1, big=1.0): return Z.thick(lay(0.75, (0, Z.crunch(big, s), 1), (0.01, L.grit(0.2, 14, (1200, 5200), s, 1.4), 0.35)), 3.5)
def salt(n=5, s=1): return L.rep(lambda i: lay(0.12, (0, L.hiss(0.1, (3200, 10500), 0.012, 0.05, s + i), 1), (0, L.knock(900, 0.03, 0.005, s + i), 0.25)), [0.105 * i for i in range(n)], n * 0.105 + 0.2)
def fur(d=0.55, s=1): t = T(d); return bp(noise(d, s), 500, 5200) * (0.25 + 0.75 * np.abs(np.sin(2 * np.pi * 9.5 * t))) * env(d, 0.05, 0.15)      # a wet dog, but dry
def jar(f=1250, d=0.6, s=1): return lay(d, (0, L.bell(f, d, ((1, 1, 1), (2.32, 0.5, 0.6), (4.25, 0.25, 0.4)), 0.12), 1), (0, L.knock(f * 0.32, 0.1, 0.014, s), 0.5))      # glass with something in it
def rattle(d, s=1, r0=16, r1=42):                                              # glass that would like to be somewhere else
    out = []; t = 0.0; k = 0
    while t < d: u = t / d; out.append((t, jar(980 + 170 * (k % 5), 0.16, s + k), 0.35 + 0.65 * u, 0.3 * (-1) ** k)); t += 1 / (r0 + (r1 - r0) * u); k += 1
    return lay(d + 0.2, *out)
def lidtin(f=1050, d=0.5, tau=0.09, s=1): return lay(d, (0, L.bell(f, d, ((1, 1, 1), (1.59, 0.8, 0.8), (2.41, 0.6, 0.6), (3.6, 0.35, 0.4)), tau), 1), (0, bp(noise(0.02, s), 2200, 9000) * decay(0.02, 0.003), 0.5))
def wobble(d=0.95, s=1):                                                       # a tin lid on a table: round and round, lower and faster
    out = []; t = 0.0; gap = 0.105; k = 0
    while t < d: out.append((t, lidtin(860 + 25 * (k % 3), 0.2, 0.05, s + k), 1.0 - 0.75 * t / d, 0.2 * np.sin(k))); gap = max(0.021, gap * 0.91); t += gap; k += 1
    return lay(d + 0.25, *out)
def boomjar(s=1): return room(Z.thick(lay(2.0, (0, X.punch(1.3, s, 0.72, 1.0), 1), (0, X.boom2(1.6, s, 0.8, 0.9), 0.7), (0.0, L.shatter(1.3, s, 70, 1.2), 0.9), (0.02, L.splash(0.9, s, 1.1), 0.7), (0, X.pop(210, s), 0.6)), 3.2), 0.16, 1.2)
def duckie(s=1, down=False): d = 0.3; f = np.interp(np.linspace(0, 1, ns(d)), [0, 0.3, 1], [1500, 980, 820] if down else [820, 1420, 1180]); p = 2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 34 * T(d)))) / SR; return bp(np.tanh(2 * np.sin(p) + 0.6 * np.sin(3 * p)), 500, 6000) * env(d, 0.012, 0.07)      # rubber, yellow
def cluster(s=1): return room(lay(2.2, *[(0.004 * i, M.felt(n, 2.0), 0.6 + 0.4 * (i % 2)) for i, n in enumerate((26, 33, 38, 39, 45, 50, 51, 56, 62, 63, 69))], (0, X.punch(0.8, s, 0.8), 0.8), (0.02, X.woodcrash(0.9, s, 16, 0.4), 0.4)), 0.2, 1.6)      # nobody has tuned it for a year
def siren(d, s=1): return Z.thick(lay(d + 0.05, (0, Z.klaxon(d, s)[:ns(d + 0.05)], 1), (0, np.stack([bp(saw(2 * np.pi * np.cumsum(620 + 240 * np.sin(2 * np.pi * 1.35 * T(d) - 1.2)) / SR), 420, 3200)] * 2, 1) * env(d, 0.01, 0.02)[:, None], 0.8)), 1.8)
def bus(d=2.2): t = T(d); f = np.interp(t / d, [0, 0.12, 0.3, 0.34, 0.6, 0.64, 1], [30, 34, 58, 42, 66, 50, 60]); p = 2 * np.pi * np.cumsum(f) / SR; x = np.tanh(2 * (saw(p) + 0.6 * saw(2.01 * p))); return lay(d + 0.1, (0, (lp(x, 620) + 0.4 * bp(x, 600, 2200) + 1.1 * lp(noise(d, 5), 170)) * env(d, 0.05, 0.5) * np.interp(t / d, [0, 0.4, 1], [1, 0.8, 0.12]), 1), (0.0, L.hiss(0.35, (2200, 9000), 0.01, 0.25, 3), 0.35))      # an old diesel goes through its gears without him
def finger(d=0.5, s=1): t = T(d); f = np.interp(t / d, [0, 0.4, 1], [1180, 1560, 1290]) * (1 + 0.02 * np.sin(2 * np.pi * 19 * t)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * bp(noise(d, s), 900, 4200)) * env(d, 0.05, 0.08) * (0.7 + 0.3 * np.sin(2 * np.pi * 43 * t))      # on the glass of your screen


# ---- effects, chapter IV ------------------------------------------------------------------------------------------------------------------------------------------
def sfx_days(K):
    c = C4; put = K.put
    # he runs the whole way home
    for i, a in enumerate(c['run forest']): put(L.walk('soft', 9, 0.155, None, None, 3 + 9 * i), a, -11).put(L.grit(1.3, 26, (700, 4200), 5 + i, 1.0), a, -24)
    put(Z.crickets(3.9, 3), 0, rms=-42).put(X.wind(4.0, 5, 480), 0, rms=-40); [put(X.pant(0.26, 85 + 2 * i, i % 2 == 0), 0.2 + 0.31 * i, -23, 0.1) for i in range(8)]; [put(X.flyby(0.42, 7 + i, 0.5, 700), a, -17, p) for i, (a, p) in enumerate(((0.35, -0.5), (0.85, 0.5), (1.5, -0.4), (2.0, 0.5)))]
    t = c['leap'][0]; put(X.swing(0.62, 5, 300, 2300, 0.8), t, -12).put(L.foot('soft', 7), t - 0.04, -8).put(X.cloth(0.5, 7), t + 0.15, -20); t = c['wire'][0]; put(lay(1.1, (0, L.twang(196, 1.0, 3), 0.6), (0.02, L.clink(1450, 0.7, 0.16), 0.5), (0.05, L.chain(0.4, 24, 5), 0.35)), t + 0.34, -18, 0.2)
    put(lay(0.5, (0, L.foot('shoe', 5), 1), (0.02, L.grit(0.3, 16, (500, 3000), 7), 0.4)), 3.86, -9)
    # his street, warm for two and a half seconds
    t = c['steps run'][0]; put(L.walk('shoe', 9, 0.17, None, None, 13), t, -12).put(L.crowd(2.5, 7, 9, (170, 330), 'a'), t, rms=-45).put(X.pant(0.3, 91), t + 0.7, -23); put(X.shimmer(1.2, 74), c['town warm'][0], -22)
    put(lay(0.6, (0, L.breath(0.55, False, 5), 1), (0.06, L.vox(0.34, ((0, 250), (1, 190)), 'a', s=5, breath=0.7, a=0.04, r=0.2), 0.5)), c['relief'][0] + 0.1, -21)
    for i, a in enumerate(c['lights clap']): put(dark(i), a, -8 + 0.35 * i, 0.55 * (-1) ** i)
    t = c['lights last'][0]; K.cut(t, 0.02, 0.25).put(dark(11, True), t, -3.5).put(Z.thick(X.boom2(1.6, 7, 0.8, 0.3), 2), t, -9); put(X.wind(1.4, 11, 360, 0.7), c['wind empty'][0], rms=-33)
    # a year ago: buses, sun, a tag on every bag
    t, z = c['crowd day'][0], c['night slam'][0]; K.cut(t, 0.03, 0.0).put(S.revcym(0.3), t - 0.3, -20).put(L.crowd(z - t, 9, 22, (150, 380), 'a'), t, rms=-34).put(S.murmur(z - t), t, rms=-35).put(L.birds(1.4, 5), t + 0.15, -29, 0.6).put(L.motor(z - t, 34, 3, 0, 9), c['bus idle'][0], -23, 0.3)
    put(X.shimmer(0.7, 74), c['flash back'][0], -24).put(lay(0.35, (0, L.sheet(0.18, 5), 1), (0.12, L.pslap(3), 0.7), (0.0, L.twang(330, 0.25, 5), 0.2)), c['tag'][0], -14, 0.1).put(L.stamp(5, 0.8), c['tag'][0] + 0.3, -13, 0.1)
    K.cut(z - 0.01, 0.012, 0.0).put(Z.thick(room(X.punch(1.2, 9, 0.5, 0.4), 0.35, 2.4), 2), z, -6.5).put(X.wind(1.8, 13, 340, 0.7), z, rms=-37); [put(L.foot('shoe', 21 + i), c['steps soft'][0] + 0.5 * i, -21 - i, 0.1) for i in range(4)]
    # the wheel nobody has ridden
    t = SH['wheel1']; put(X.wind(3.6, 15, 420, 0.8), t, rms=-38); [put(Z.creak(1.6, 21 + 2 * i, 5, 8, 0.75), a, -21 + 2 * i, -0.2) for i, a in enumerate(c['wheel creak'])]; put(lay(0.8, (0, X.cloth(0.6, 5), 1), (0.12, X.cloth(0.4, 7), 0.7)), c['ribbon'][0], -19, 0.25)
    # his room
    t = SH['room1']; K.cut(t, 0.05, 0.0).put(S.air(8.7), t, rms=-49).put(L.creak(0.5, 5, 22, 34), t + 0.5, -31, -0.4).put(L.foot('wood', 5), t + 0.12, -22).put(L.foot('wood', 7), t + 0.62, -24).put(lay(0.7, (0, S.pat(5), 0.8), (0.04, L.sheet(0.5, 5, (900, 4200)), 0.7)), c['hand wall'][0] + 0.5, -21, 0.2)
    for i, k in enumerate(('crayon one', 'crayon two', 'crayon three')): put(L.lines('pencil', [(0.05 * j, 0.045) for j in range((5, 3, 4)[i])], 3 + i), c[k][0], -21, 0.2).put(X.shimmer(0.5, 74 + 5 * i), c[k][0], -26, 0.2)
    K.cut(SH['knock1'], 0.05, 0.4); [put(paper(3 + i), a, -5.5 - i, 0.05) for i, a in enumerate(c['knock wall'])]
    t = c['heart slow'][0]; K.cut(SH['knock2'] + 0.05, 0.2, 0.15); [put(S.heart(), t + 0.9 * i, -14 + i) for i in range(3)]; [put(S.shing(2300 + 500 * i), a, -21 + 2 * i, -0.35) for i, a in enumerate(c['eyes glint'])]; put(rumble(1.1, 40, 5), c['eyes glint'][0] + 0.05, -25, -0.3)
    put(room(rumble(0.95, 46, 3), 0.2, 1.4), c['growl'][0], -8, -0.1)
    # one pair of eyes, another, another
    [put(lay(0.5, (0, X.pop(300 + 60 * i, 5 + i), 1), (0, L.bell(600 * 2 ** (i / 12 * 1.5), 0.45, tau=0.12), 0.45)), a, -15 + 0.4 * i, 0.7 * np.sin(i * 2.4)) for i, a in enumerate(c['eyes one'])]; put(room(rumble(1.3, 42, 9), 0.2, 1.4), c['growl'][1], -13)
    t = SH['seven']; K.cut(t, 0.03, 0.0).put(X.wind(3.4, 17, 460), t, rms=-41).put(L.many(2.2, 46, lambda q: lay(0.14, (0, S.pat(q), 0.8), (0, L.knock(150, 0.1, 0.018, q), 0.6)).mean(1), 5, 1.0), c['paws many'][0], -17); [put(X.pop(520 + 90 * i, 5 + i), a, -15, 0.1) for i, a in enumerate(c['pop'][:4])]; put(L.howl(2.2, 5), t + 0.55, -26, -0.6)
    # nine of them in the kitchen
    t = c['fridge open'][0]; K.cut(SH['nine'], 0.03, 0.0).put(L.drip(5), SH['nine'] + 0.06, -26, 0.4).put(lay(0.8, (0, L.clunk(230, 0.35, 5), 0.8), (0.03, L.sheet(0.18, 7, (500, 2600)), 0.5), (0.1, L.many(0.4, 9, lambda q: L.clink(2100 + 60 * (q % 7), 0.1, 0.03), 5), 0.6), (0.12, Z.creak(0.5, 5, 14, 24, 0.9)[:, 0], 0.25)), t, -14, -0.3).put(Z.hum(1.9), t, -36, -0.3)
    [put(lay(0.12, (0, X.pop(440 * 2 ** (i / 12), 5 + i), 1), (0, S.tick(), 0.3)), c['count nine'][0] + 0.1 * i, -16, 0.6 * np.sin(i * 1.9)) for i in range(9)]
    t = c['heads turn'][0]; put(lay(0.6, (0, X.leather(0.3, 5), 0.8), (0.0, fur(0.3, 5), 0.9), (0.02, X.swing(0.26, 7, 300, 1300, 0.5), 0.8)), t, -13); [put(X.pop(1500 + 60 * i, 3 + i), t + 0.3 + 0.016 * i, -27, 0.5 * (-1) ** i) for i in range(9)]; put(L.drip(9), t + 0.42, -20, 0.3)
    # ninety percent
    t = SH['ninety1']; K.cut(t, 0.03, 0.15).put(X.chalk(0.5), c['chalk line'][0], -16, 0.2); [put(X.pop(560 + 140 * i, 9 + i), a, -15, 0.2 * (-1) ** i) for i, a in enumerate(c['pop'][4:6])]; put(rumble(2.4, 38, 11), t + 0.2, -26)
    [put(X.chalk(0.06), c['chalk dash'][0] + 0.07 * i, -17, -0.2 + 0.05 * i) for i in range(8)]; put(lay(0.5, (0, L.bubble(0.3, 9, 5), 0.8), (0.2, L.drip(7), 1)), c['drool'][0], -15, 0.1)
    for i, a in enumerate(c['snarl'] + c['snarl big']): K.cut(a, 0.01, 0.1).put(room(snarl(0.3, 5 + 3 * i, 74 + 9 * i), 0.1, 0.8), a, -6 + i, (-0.3, 0.3, 0.0)[i]).put(L.knock(1150, 0.06, 0.008, i), a + 0.2, -10)
    # the kitchen: every one of them gets something else
    W = c['wolf leap']; t, s0, s1, z = W[0], c['slow in'][0], c['slow out'][0], c['fridge slam'][0]; K.cut(SH['cold'], 0.02, 0.0).put(Z.crickets(0.2, 5), SH['cold'], -44).put(snarl(0.5, 21, 80), t - 0.06, -8, -0.4).put(X.swing(0.4, 21, 300, 2200, 1.0), t, -9, -0.3)
    K.cut(s0, 0.03, 0.12).put(L.tape(0.45, 1.0, 0.25, 5), s0 - 0.02, -14).put(S.heart(), s0 + 0.08, -8).put(far(lay(0.9, (0, Z.creak(0.6, 9, 7, 11, 0.4)[:, 0], 1), (0.1, L.many(0.4, 7, lambda q: L.clink(900 + 40 * (q % 7), 0.3, 0.09), 5), 0.6)), 1400, 1), c['fridge open'][1], -13).put(X.suck(z - s1 + 0.02, 5), s1, -11)
    K.cut(z - 0.045, 0.012, 0.0).put(Z.thick(lay(1.3, (0, L.door(1.3, 5, 0.6), 1), (0, X.punch(1.2, 21, 0.6), 0.9), (0.02, L.many(0.5, 16, lambda q: L.clink(1900 + 80 * (q % 7), 0.14, 0.04), 7), 0.5)), 3), z, -2.5, -0.15); t = c['fridge hum'][0]; put(Z.hum(0.7), t, -26, -0.2); [put(far(L.door(0.6, 7 + i), 900, 1), t + 0.12 + 0.17 * i, -13 - i, -0.2) for i in range(3)]; put(far(yelp(5, 420), 1500, 1), t + 0.2, -19, -0.2)
    t, b, d2 = W[1], c['bonk'][0], c['thud two'][0]; K.cut(SH['lace'], 0.02, 0.1); [put(snarl(0.42, 23 + 2 * i, 76 + 8 * i), t + 0.04 * i, -9, (-0.6, 0.6)[i]).put(X.swing(0.36, 23 + i, 300, 2400, 0.8), t + 0.05, -10, (-0.5, 0.5)[i]) for i in range(2)]; put(X.cloth(0.2, 21), b - 0.24, -17).put(L.creak(0.12, 9, 60, 90), b - 0.14, -20)
    K.cut(b - 0.035, 0.01, 0.0).put(Z.thick(lay(0.9, (0, S.bonk(), 1), (0, X.punch(0.8, 23, 0.95), 0.9), (0, L.knock(430, 0.14, 0.02, 5), 0.8), (0.02, L.boing(210, 0.6, 5), 0.3)), 2.5), b, -3).put(yelp(7, 470, 0.2), b + 0.05, -15, -0.3).put(yelp(9, 560, 0.2), b + 0.09, -16, 0.3); put(lay(0.9, (0, X.punch(0.9, 25, 0.7, 0.3), 1), (0.15, X.punch(0.8, 27, 0.78, 0.3), 0.9), (0, X.cloth(0.3, 23), 0.3)), d2, -7)
    p, f, k = c['pile thud'][0], c['fist close'][0], c['crack run'][0]; K.cut(SH['pile'], 0.02, 0.2); [put(snarl(0.4, 27 + 3 * i, 70 + 7 * i), SH['pile'] + 0.04 + 0.05 * i, -10, (-0.7, 0.7, -0.4, 0.4, 0.0)[i]) for i in range(5)]; [put(X.swing(0.4, 27 + i, 260, 2000, 1.0), a - 0.04, -11, 0.5 * (-1) ** i) for i, a in enumerate(W[2:])]
    put(Z.thick(lay(1.1, (0, X.punch(1.4, 29, 0.55, 0.5), 1), (0.07, X.punch(1.1, 31, 0.6, 0.4), 0.8), (0.13, X.punch(1.0, 33, 0.66, 0.4), 0.7), (0, fur(0.4, 9), 0.5), (0.02, X.woodcrash(0.9, 5, 12, 0.6), 0.4)), 2.6), p, -4.5).put(rumble(0.6, 44, 13), p + 0.1, -17)
    K.cut(f - 0.04, 0.04, 0.0).put(lay(0.5, (0, X.knuckles(5), 1), (0, X.leather(0.3, 9), 0.7)), f, -11).put(Z.aura(0.5, 5, 75), f, -22); put(lay(0.5, (0, L.grit(0.34, 40, (500, 4200), 9, 0.9), 0.9), *[(0.045 * i, X.crack(5 + i, 900 + 110 * i), 0.5 + 0.06 * i) for i in range(7)]), k, -9)
    # down
    q = c['floor breaks'][0]; K.cut(q - 0.05, 0.02, 0.05).put(Z.thick(lay(2.2, (0, L.wall(2.0, 5, 1.0, 0.3), 1), (0, X.punch(1.8, 35, 0.5), 1), (0.01, L.grit(1.5, 110, (240, 3200), 11, 1.4), 0.6)), 3.6, 0.8), q, -1.5)
    F = c['floor falls']; H = sorted(c['land tile'] + c['land wood']); LANDS = [(a, 'tile' if a in c['land tile'] else 'wood') for a in H]
    for i, a in enumerate(F): put(X.swing(0.42, 41 + i, 1500, 260, 1.0), a, -12 - (i == 0), 0.2 * (-1) ** i).put(L.grit(0.7, 34, (300, 2600), 13 + i, 1.0), a + 0.02, -17); (put(flat(i, 5), a, -8.5) if i else None)
    for i, (a, m) in enumerate(LANDS): K.cut(a - 0.03, 0.012, 0.3).put(Z.thick(lay(1.0, (0, X.punch(1.1, 41 + i, 0.72, 0.6), 1), (0, L.knock(150, 0.3, 0.05, i), 0.7), (0.01, L.shatter(0.6, 9 + i, 30, 0.7) if m == 'tile' else X.woodcrash(0.8, 9 + i, 15, 0.5), 0.5)), 2.6), a, -5.5)
    put(L.splash(1.0, 5, 1.2), c['splash'][0], -9, 0.2).put(L.hiss(0.6, (1700, 8500), 0.02, 0.2, 11), c['shower'][0], -17, 0.3); [put(duckie(3 + i, i == 1), a, -12, (0.3, -0.2)[i]) for i, a in enumerate(c['duck squeak'])]
    put(cluster(3), c['piano chord'][0], -6.5, -0.15); [put(lay(0.9, (0, S.fwump(5 + i), 1), (0.02, L.boing(118 + 14 * i, 0.7, 5 + i, 14), 0.5), (0, X.punch(0.6, 45 + i, 0.8, 0.2), 0.7)), a, -9, 0.1) for i, a in enumerate(c['sofa'])]; put(lay(0.5, (0, X.swing(0.3, 47, 300, 1500, 0.9), 1), (0.06, X.cloth(0.4, 47), 0.8)), c['carpet'][0], -12, -0.3)
    put(Z.creak(0.3, 11, 22, 48, 0.9), c['doors creak'][0], -15, 0.2).put(room(lay(0.9, (0, L.door(1.0, 9), 1), (0.03, L.door(0.8, 11), 0.7), (0.05, L.many(0.3, 9, lambda q: L.clink(1700 + 90 * (q % 5), 0.2, 0.05), 5), 0.3)), 0.1, 0.7), c['wardrobe slam'][0], -7); [put(lay(0.4, (0, L.knock(120, 0.25, 0.045, 5 + i), 1), (0, X.punch(0.5, 49 + i, 0.9, 0.3), 0.6)), c['wardrobe hop'][0] + 0.075 * i, -13, 0.1 * (-1) ** i) for i in range(2)]
    # the bed is still good: up again, slowly, among the toys
    t, u, v = c['bed boing'][0], c['slow toys'][0], c['ball bite'][0]; K.cut(t - 0.03, 0.02, 0.2).put(lay(1.3, (0, L.boing(98, 1.2, 5, 9), 1), (0, S.fwump(9), 0.8), (0.02, L.many(0.5, 12, lambda q: L.boing(300 + 20 * (q % 7), 0.2, q), 5), 0.3)), t, -6.5); K.cut(u, 0.05, 0.25).put(L.tape(0.3, 1.0, 0.3, 7), u - 0.05, -17).put(X.shimmer(0.7, 78), u, -18)
    [put(yy, a, lv, 0.25) for a, lv, yy in ((v, -10, lay(0.4, (0, L.knock(620, 0.07, 0.01, 7), 1), (0.01, duckie(7), 0.8))), (c['ball bite'][1], -13, lay(0.6, (0, duckie(9, True), 0.7), (0.05, L.hiss(0.4, (1500, 7000), 0.02, 0.3, 13), 0.5))))]
    t = c['tv on'][0]; put(lay(0.5, (0, L.clunk(320, 0.5, 5), 0.8), (0.02, L.beep(7800, 0.3) * 0.2 + L.hiss(0.3, (1200, 8000), 0.01, 0.1, 15), 0.6)), t, -15, 0.2).put(tin(L.crowd(0.6, 21, 9, (150, 330), 'a'), 500, 3000), t + 0.06, -21, 0.2); put(L.creak(0.4, 13, 34, 70), c['floor creak'][0], -9)
    put(room(lay(1.5, (0, L.shatter(1.2, 21, 60, 0.7), 1), (0, L.chain(0.4, 34, 7), 0.6), (0.05, L.tinkle(1.2, 22, 7), 0.6)), 0.16, 1.2), c['chandelier'][0], -9, -0.1)
    a = c['land hero'][0]; K.cut(a - 0.06, 0.03, 0.0).put(Z.thick(room(lay(2.4, (0, X.punch(1.9, 51, 0.45), 1), (0, X.boom2(2.0, 21, 1.0, 0.8), 0.9), (0.01, L.grit(1.3, 60, (240, 2600), 21, 1.5), 0.4), (0, L.clang(98, 1.6, 0.4, 5), 0.25)), 0.2, 1.8), 3.2, 0.8), a, -1.5)
    w, z = c['whistle down'][0], c['fridge crash'][0]; put(L.whistle(z - w, ((0, 1900), (1, 620)), 5, 0.004), w, -13, 0.2).cut(z - 0.03, 0.012, 0.05).put(Z.thick(lay(1.6, (0, X.punch(1.5, 53, 0.52), 1), (0, L.clang(112, 1.5, 0.35, 7), 0.8), (0.01, L.clang(271, 0.9, 0.16, 9), 0.5), (0.03, L.many(0.8, 26, lambda q: L.clink(1700 + 90 * (q % 9), 0.2, 0.05), 9), 0.5), (0.04, L.grit(0.8, 36, (300, 2400), 23), 0.3)), 3), z, -3, 0.15).put(L.bell(1800, 1.1, tau=0.4), c['fridge ding'][0], -14, 0.15)
    t, z = c['pram'][0], c['front door'][0]; put(L.rep(lambda i: X.ping(1500 + 160 * (i % 2), 0.1)[:ns(0.1)] * np.hanning(ns(0.1)), [0.115 * i for i in range(6)], 0.9), t, -19, -0.3).put(L.motor(0.7, 60, 5, 0, 17), t, -26, -0.3); put(room(lay(1.1, (0, X.groan(0.14, 23, 40, 80), 0.5), (0.12, L.door(1.3, 13), 1), (0.13, X.punch(1.1, 55, 0.6, 0.3), 0.8), (0.16, L.grit(0.5, 22, (300, 2000), 25), 0.3)), 0.12, 1.0), z, -7, 0.3)
    # back up through all of it: somebody is still upstairs
    t = c['whoosh up'][0]; K.cut(SH['lift'], 0.04, 0.2).put(X.swing(1.7, 55, 240, 3600, 0.9), t, -9); [put(X.swing(0.24, 57 + i, 500, 2600, 0.6), t + 0.16 + 0.21 * i, -17, 0.4 * (-1) ** i) for i in range(6)]; put(cluster(5), c['piano chord'][1], -20, -0.2); a = c['far growl'][0]; K.cut(a - 0.05, 0.05, 0.1).put(reverb(rumble(0.5, 44, 17), 2.6, 0.5), a, -11)
    # the big one
    t = c['morning'][0]; K.cut(SH['stairs'], 0.05, 0.0).put(L.birds(1.4, 9), t, -34, 0.6).put(S.air(12.0), t, rms=-48); [put(claws(4, 0.08, 5 + 4 * i), a, -13 + 1.5 * i, -0.4 + 0.15 * i) for i, a in enumerate(c['claws'][:3])]; put(rumble(1.9, 40, 21), c['growl'][2] - 0.4, -15, -0.2)
    for i, a in enumerate(c['bite']): K.cut(a - 0.05, 0.015, 0.0).put(X.swing(0.16, 61 + i, 700, 3000, 0.5), a - 0.16, -15).put(jaws(5 + i), a, -4.5 - 2 * i)
    put(Z.aura(1.2, 9, 75), c['glow hum'][0], -21).put(Z.click(5), c['glow hum'][0] + 0.25, -15, 0.1); [put(lay(0.3, (0, L.knock(560, 0.07, 0.01, 7 + i), 0.8), (0.07, L.knock(500, 0.07, 0.01, 9 + i), 0.6), (0, X.leather(0.2, 11 + i), 0.5)), a, -15, -0.1) for i, a in enumerate(c['gnaw'])]; put(hrm(5, 1.9), c['huh'][0], -10, -0.15); put(claws(3, 0.12, 25), c['claws'][3], -18, -0.2).put(claws(4, 0.09, 27), c['claws'][4], -15, 0.55).put(hrm(7, 0.7, 128, 0.5), c['huh'][1], -11, -0.15)
    # she sits down
    put(lay(0.6, (0, S.fwump(11), 1), (0, X.punch(0.5, 57, 0.75, 0.2), 0.7), (0.03, fur(0.3, 13), 0.3)), c['thump soft'][0], -11).put(fur(0.7, 15) * 0.7, c['fur stroke'][0], -21).put(X.pop(700, 13), c['pop'][6], -16, 0.1).pops(c['pop'][6] + 0.05, 4, 0.05, -21, 620, 70, 0.1, 21)
    [put(lay(0.5, (0, L.knock(135, 0.2, 0.035, 5 + i), 1), (0, L.clang(176, 0.4, 0.07, i), 0.35), (0, X.swing(0.14, 65 + i, 400, 1500, 0.4), 0.3)), a, -10 - i, 0.25) for i, a in enumerate(c['tail knock'])]
    # to the gate, in the morning
    t = c['birds'][0]; K.cut(SH['road'], 0.2, 0.2).put(L.birds(1.7, 13), t, -25, 0.5).put(L.birds(1.7, 17), t + 1.6, -27, -0.5).put(X.wind(4.0, 19, 520), t, rms=-45); [put(L.foot('shoe', 31 + i), a, -18, -0.1).put(claws(2, 0.1, 31 + i, 0.05), a + 0.2, -23, 0.3) for i, a in enumerate([x for x in c['steps soft'] if x >= SH['road']])]
    t = c['counter ticks'][0]; put(Z.geiger(SH['scream'] - t, lambda u: 3 + 9 * u, 51), t, -15, 0.1); a = c['step stone'][0]; K.cut(a - 0.09, 0.05, 0.0).put(lay(0.4, (0, L.foot('shoe', 41), 1), (0.01, L.grit(0.2, 8, (700, 3200), 27), 0.3)), a, -10)
    # it starts to scream; it is not the wolf
    a, z = c['siren on'][0], c['siren off'][0]; x = siren(z - a, 5); tw = VO['a056'] + D.L['a056']['words'][-1][2]; g = np.interp(a + np.arange(len(x)) / SR, [a, tw - 0.03, tw + 0.02, VO['a057'] - 0.08, VO['a057'] + 0.04, z], [0.3, 0.3, 1, 1, 0.42, 0.42])[:, None]; K.cut(a, 0.01, 0.0).put(L.relay(5, 0.6), a, -14).put(x * g, a, -5.5).put(Z.geiger(z - a, 85, 53, 0.4), a, -13)
    put(lay(0.7, (0, L.ticks(12, 0.022, 5, 0.03), 1), (0, L.sheet(0.3, 13, (900, 5200)), 0.6), (0.28, L.knock(300, 0.15, 0.02, 5), 0.8)), c['blind'][0], -11, 0.3).put(L.gasp(0.3, 5), SH['guard'] + 0.06, -16, 0.2); K.cut(z, 0.02, 0.0).put(lay(0.8, (0, L.clunk(130, 0.6, 9), 1), (0.01, L.powerdown(0.5, 5), 0.6)), z, -13).put(L.birds(1.2, 21), z + 0.5, -33, 0.6)
    put(lay(1.2, (0, L.bell(1200, 1.0, tau=0.35), 1), (0.11, L.bell(1800, 1.0, tau=0.35), 0.8)), c['ding green'][0], -14, 0.2).put(claws(4, 0.13, 41, 0.05), SH['pass'] + 0.35, -21, 0.0).put(lay(0.6, (0, S.fwump(13), 1), (0.03, fur(0.3, 17), 0.4)), c['thump soft'][1], -17, 0.3)
    a, z, a2, z2 = SH['step'], c['siren off'][1], c['siren on'][1], c['siren off'][2]
    for i, (u, v) in enumerate(((a, z), (a2, z2))): K.cut(u, 0.012, 0.15).put(siren(v - u, 7 + i), u, -9 + 2 * i).put(Z.geiger(v - u, 90, 55 + i, 0.3), u, -15).cut(v, 0.02, 0.0).put(lay(0.6, (0, L.clunk(130, 0.6, 9), 1), (0.01, L.powerdown(0.35, 5), 0.5)), v, -14).put(X.wind(1.4, 23 + i, 520), v, rms=-44)
    put(L.foot('shoe', 43), z - 0.07, -13).put(L.foot('shoe', 45), a2 - 0.05, -13)
    # the bus goes; two specks stay on your screen
    put(bus(2.3), c['bus leaves'][0], -13, 0.25); t = c['film rattle'][0]; put(L.cam_whirr(END['lens2'] - t, 9, 18), t, -20).put(L.crackle(END['lens4'] - t, 9, (1200, 6200), 33, np.ones(ns(END['lens4'] - t))), t, -25); put(finger(0.46, 5), c['glass squeak'][0], -15, 0.05).put(finger(0.3, 7), c['glass squeak'][0] + 0.52, -17, -0.05)
    t, z = c['film rattle'][1], END['lens4']; K.cut(SH['lens3'], 0.03, 0.25).put(L.cam_whirr(z - t, 11, 24) * np.linspace(1, 0.5, ns(z - t))[:, None], t, -20).put(Z.geiger(z - c['counter ticks'][1], lambda u: 4 + 70 * u ** 2, 57, 0.4), c['counter ticks'][1], -11); a = c['white rise'][0]; put(L.hiss(z - a, (1500, 11000), z - a - 0.02, 0.01, 17), a, -13).put(X.shimmer(z - a, 74)[:ns(z - a)], a, -17); K.cut(z - 0.03, 0.028, 0.0)


# ---- effects, chapter V -------------------------------------------------------------------------------------------------------------------------------------------
def ki(s=1, f=880): return lay(0.5, (0, L.knock(f, 0.16, 0.022, s), 1), (0, L.knock(f * 1.52, 0.1, 0.012, s + 1), 0.5))      # two pieces of hard wood: the theatre begins
def sfx_ghost(K):
    c = C5; put = K.put
    # one window
    t = SH['zone']; put(Z.crickets(9.8, 21), t, rms=-41).put(X.wind(9.8, 31, 400, 0.6), t, rms=-43).put(hoot(5), c['owl'][0], -22, -0.6); P = c['shadow pluck']
    for i, a in enumerate(P): put(room(ki(5 + i, 880 - 60 * i), 0.22, 1.4), a, -13 + i * 0.5, 0.35 * (-1) ** i)
    # an old woman with an axe is winning
    t = c['axe rise'][0]; put(X.swing(0.8, 71, 260, 2600, 0.8), t, -15).put(L.blade(2100, 1.2, 5, True), t + 0.62, -17, 0.1)
    for i, a in enumerate(c['axe torch']): K.cut(a - 0.05, 0.02, 0.35).put(X.swing(0.2, 73 + i, 600, 3200, 0.6), a - 0.2, -13).put(axe(5 + i, 0.9), a, -7.5, (-0.35, 0.0, 0.35)[i]).put(L.hiss(0.5, (700, 5200), 0.01, 0.42, 21 + i), a + 0.03, -19, (-0.35, 0.0, 0.35)[i]).put(room(Z.shout(5 + 3 * i, 0.3, (150, 260)), 0.1, 0.8), a + 0.08, -17, (-0.5, 0.2, 0.5)[i])
    t = c['far fight'][0]; K.cut(SH['shrug'], 0.03, 0.3); [put(far(axe(9 + i), 800, 1), t + u, -17 - i, 0.4) for i, u in enumerate((0.1, 0.66, 0.98))]; [put(far(Z.shout(21 + i, 0.35, (150, 260)), 1100, 1), t + 0.3 + 0.38 * i, -21, 0.4) for i in range(3)]; put(X.cloth(0.3, 71), c['shrug'][0], -17)
    # one more shadow
    t = c['door creak'][0]; K.cut(SH['join'], 0.03, 0.1).put(Z.creak(0.6, 31, 14, 26, 0.6), t, -14, 0.5); put(X.swing(0.28, 77, 300, 1400, 0.4), c['shadow turn'][0], -17); a = c['hello pluck'][0]; put(X.pop(900, 21), a, -20, 0.3)
    s, b, p, q = c['swing'][0], c['pan bong'][0], c['peel'][0], c['blink pluck'][0]; K.cut(SH['pan'], 0.02, 0.1).put(X.swing(b - s + 0.05, 79, 300, 3400, 1.0), s, -9).cut(b - 0.035, 0.012, 0.0).put(gong(5), b, -2.5).put(Z.shout(31, 0.16, (170, 200)), b - 0.12, -17, 0.2)
    put(lay(0.45, (0, np.sin(glide(780, 240, 0.4, 0.8)) * env(0.4, 0.03, 0.08), 0.5), (0, bp(noise(0.4, 5), 500, 3200) * env(0.4, 0.03, 0.1), 0.4)), p, -17, 0.15).put(L.oof(5, 150), p + 0.34, -15, 0.2)
    # the house throws them out, one after another; each lands in his own barrel
    H = c['whee']; G = c['barrel']; [put(L.door(1.0, 21 + i), a, -10, -0.4) for i, a in enumerate(c['door slam'])]
    for i, (a, z) in enumerate(((H[0], G[0]), (H[0] + 0.52, G[1]), (H[0] + 1.32, G[2]))): put(whee(z - a - 0.02, True, 5 + i), a, -15, 0.1 * i); put(cask(i, 5), z, -7.5, 0.15 * i)
    put(rip(0.34, 5), c['cloth rip'][0], -13, 0.1).put(lay(0.4, (0, X.pop(260, 23), 1), (0, L.knock(210, 0.2, 0.03, 5), 0.6), (0.03, X.cloth(0.25, 73), 0.4)), c['chimney pop'][0], -10, -0.2)
    a, z = H[1], c['barrel two'][0]; [put(whee(z - a - 0.02, True, 11 + i) * 0.8, a + 0.04 * i, -16, 0.3 * i) for i in range(2)]; put(cask(3, 9), z, -7, 0.3).put(cask(4, 11), z + 0.09, -8, 0.45); a, z = c['tiptoe'][0], c['barrel small'][0]; put(pads(12, (z - a - 0.32) / 12, 5), a, -23, 0.3).put(X.swing(0.24, 81, 500, 1900, 0.4), z - 0.22, -18, 0.4).put(cask(1, 21) * 0.7, z, -11, 0.45).put(room(L.knock(410, 0.2, 0.028, 7), 0.1, 0.7), c['lid tock'][0], -10, 0.45)
    t = c['wolf pads'][0]; K.cut(SH['heads'], 0.05, 0.25).put(pads(6, 0.2, 9), t, -19, -0.3).put(rumble(0.5, 44, 25), t + 0.05, -21, -0.3); [put(lay(0.3, (0, np.sin(glide(700 - 60 * i, 330 - 28 * i, 0.09, 0.7)) * env(0.09, 0.004, 0.04), 1), (0.07, L.knock(300 - 14 * i, 0.12, 0.02, 5 + i), 0.8)), a, -13, -0.5 + 0.2 * i) for i, a in enumerate(c['duck down'])]
    # inside: a stove, a clock, somebody who looks at you
    t, z = c['kitchen warm'][0], SH['warn']; K.cut(SH['poke'], 0.05, 0.0).put(Z.fire(z - t, 31), t, rms=-43, p=-0.5).put(L.ticks(int((z - t) / 0.5), 0.5, 5), t + 0.1, -30, 0.6).put(L.bubble(z - t, 26, 31), t, -36, -0.5)
    put(lay(0.3, (0, X.pop(480, 25), 1), (0, X.cloth(0.12, 75), 0.4)), c['poke'][0], -14).put(L.creak(0.24, 21, 60, 92), c['squint'][0] + 0.12, -23)
    for i, (k, lv) in enumerate((('chair', -15), ('chair wolf', -12))): a = c[k][0]; put(lay(0.8, (0, bp(L.creak(0.24, 23 + i, 44, 60), 240, 2800), 0.8), (0.24, L.knock(150 - 30 * i, 0.2, 0.035, 5 + i), 0.9), (0.26, L.creak(0.3, 25 + i, 30 - 8 * i, 22 - 6 * i), 0.6)), a, lv, 0.4 - 0.9 * i)
    put(claws(3, 0.1, 51, 0.05), c['chair wolf'][0] - 0.1, -20, -0.4).put(lay(0.6, (0, L.clink(1750, 0.5, 0.09), 1), (0.05, L.clink(1690, 0.3, 0.06), 0.4), (0, L.knock(420, 0.1, 0.014, 5), 0.5)), c['plate'][0], -16, 0.1)
    a = c['axe chop'][0]; K.cut(a - 0.05, 0.015, 0.1).put(X.swing(0.3, 83, 400, 2600, 1.0), a - 0.3, -11).put(axe(15, 1.2), a, -3.5, 0.05).put(L.many(0.4, 9, lambda q: L.clink(1500 + 90 * (q % 7), 0.16, 0.04), 31), a + 0.02, -20)
    # the ground that would kill her
    t = c['garden'][0]; K.cut(SH['warn'], 0.03, 0.0).put(L.birds(1.7, 23), t + 0.2, -31, 0.5).put(X.wind(4.9, 37, 480), t, rms=-42); [put(spade(1 + i), a, -9, -0.1) for i, a in enumerate(c['hoe'])]; put(lay(0.8, (0, L.knock(170, 0.3, 0.05, 9), 1), (0, X.punch(0.8, 71, 0.7, 0.4), 0.9), (0.03, L.boing(150, 0.4, 7, 22), 0.25)), c['sign thud'][0], -8, 0.2)
    [put(X.chalk(0.16), c['chalk three'][0] + 0.2 * i, -16, 0.2) for i in range(3)]; put(X.swing(0.2, 85, 600, 2200, 0.2), c['point'][0], -20)
    for i, a in enumerate(c['mound'] + c['mound last']): put(lay(0.5, (0, X.punch(0.6, 73 + i, 0.75, 0.2), 1), (0.0, L.grit(0.36, 26, (240, 1600), 41 + i, 1.2), 0.6)), a, -11 + i * 1.0, -0.3 + 0.3 * i)
    # best in the world
    t = c['fork'][0]; K.cut(SH['pickle'], 0.04, 0.0).put(Z.fire(6.9, 33), SH['pickle'], rms=-43, p=-0.5).put(L.ticks(13, 0.5, 7), SH['pickle'] + 0.1, -29, 0.6).put(lay(0.7, (0, L.bell(2350, 0.6, ((1, 1, 1), (1.02, 0.8, 1), (2.7, 0.3, 0.4)), 0.14), 1), (0, Z.crunch(0.3, 5), 0.4)), t, -18, 0.1)
    a = c['crunch'][0]; K.cut(a - 0.06, 0.02, 0.0).put(bite(41, 1.1), a, -2.5); put(L.tock(5), c['waiting'][0] + 0.02, -17, 0.5).put(L.tock(7), c['waiting'][0] + 0.52, -18, 0.5).put(L.tock(9), c['waiting'][0] + 1.0, -18, 0.5); [put(lay(0.4, (0, X.swing(0.2, 87 + i, 400, 1500, 0.4), 0.7), (0.14, L.knock(150, 0.16, 0.026, 5 + i), 1)), a, -14 - i, -0.5) for i, a in enumerate(c['tail wag'])]
    [put(Z.chew(51 + i), c['chew'][0] + 0.17 * i, -13 - i) for i in range(3)]; put(salt(5, 5), c['salt'][0], -14, -0.25); a, z = c['crunch salt'][0], c['nothing'][0]; put(bite(43, 0.9), a, -5).cut(z, 0.05, 0.0).put(L.ticks(1, 0.5, 9), z + 0.2, -24, 0.6)
    a, b = c['thumb'][0], c['joy'][0]; put(lay(0.3, (0, X.pop(640, 27), 1), (0, X.cloth(0.14, 77), 0.4)), a, -14, -0.2).put(lay(0.5, (0, S.pat(21), 0.8), (0.12, S.pat(23), 0.8)), b, -15, 0.3)
    a, z = c['crunch'][1], c['sour'][0]; K.cut(SH['sour'], 0.03, 0.2).put(bite(45, 0.8), a, -8, -0.1).put(lay(0.5, (0, np.sin(glide(430, 1500, 0.42, 1.6)) * env(0.42, 0.05, 0.05), 0.7), (0, X.leather(0.4, 21), 0.6)), z, -17, 0.0).put(fur(0.62, 21), c['fur shake'][0], -11, -0.3).put(hrm(11, 0.55, 160, 0.4), c['fur shake'][0] + 0.02, -17, -0.3)
    # it gives, it takes
    t = c['crumple'][0]; K.cut(SH['scale1'], 0.04, 0.0).put(L.crumple(0.4, 5), t, -19, 0.2).put(Z.hum(5.0), SH['scale1'], -40); a, z = c['pan clang'][0], c['pan soft'][0]; put(Z.thick(lay(1.6, (0, L.clang(131, 1.5, 0.35, 5), 1), (0, X.punch(1.1, 81, 0.62, 0.5), 0.9), (0.02, L.chain(0.6, 26, 9), 0.4), (0.05, Z.creak(0.7, 33, 12, 20, 0.7)[:, 0], 0.3)), 2), a, -5.5, -0.35)
    put(lay(1.0, (0, L.clang(262, 0.9, 0.16, 7), 0.6), (0.0, L.breath(0.5, False, 21), 0.8), (0.02, L.chain(0.3, 20, 11), 0.25)), z, -15, 0.35); put(lay(0.5, (0, X.knuckles(9), 1), (0, X.leather(0.3, 23), 0.8)), c['fist close'][0], -12); K.pops(c['level ding'][0], 3, 0.05, -18, 620, 110, 0.0, 31)
    a, z = c['nuts'][0], c['shells'][0]; put(lay(0.5, *[(0.055 * i, X.crack(21 + i, 760 + 120 * (i % 3)), 0.7 + 0.3 * (i % 2)) for i in range(4)], (0, L.knock(260, 0.12, 0.02, 5), 0.6)), a, -7).put(L.many(0.5, 15, lambda q: L.knock(900 + 60 * (q % 9), 0.05, 0.007, q), 33, 1.4), z, -15, 0.1)
    # the taste of food; then the colour of it
    a = c['colour drain'][0]; K.cut(a, 0.3, 0.12).put(lay(1.3, (0, np.sin(glide(660, 82, 1.1, 0.7)) * env(1.1, 0.05, 0.3), 0.7), (0, X.swing(1.0, 89, 2200, 240, 0.9), 0.6)), a, -17.5)
    # a hundred: in the window stands somebody without a gauge
    t, g, z, q = SH['hundred'], c['glass hum'][0], c['curtain'][0], c['silence'][0]; K.cut(t, 0.05, 0.0).put(X.wind(q - t, 41, 380), t, rms=-42).put(Z.aura(z - g + 0.2, 21, 150) * np.linspace(0.1, 1, ns(z - g + 0.2))[:, None], g, -15).put(Z.column(z - g, 31), g, -17)
    K.cut(z + 0.1, 0.12, 0.12).put(lay(0.6, (0, L.many(0.28, 11, lambda q: L.clink(2300 + 70 * (q % 9), 0.1, 0.02), 35), 0.9), (0, X.cloth(0.36, 79), 0.9), (0.24, S.fwump(21), 0.5)), z, -9, 0.0)
    # into the jar, quickly
    K.cut(SH['cukes'], 0.03, 0.0); a = c['pack one'][0]; [put(lay(0.3, (0, X.pop(280 + 40 * i, 41 + i), 0.8), (0.01, jar(1150 + 60 * i, 0.24, i), 0.6), (0, Z.crunch(0.2, 61 + i), 0.3)), a + 0.075 * i, -11 - i % 2, 0.1 * (-1) ** i) for i in range(3)]; a = c['pack two'][0]; put(lay(0.4, (0, L.sheet(0.2, 23, (1800, 9000)), 1), (0.08, X.pop(520, 51), 0.6), (0.14, X.pop(620, 53), 0.6)), a, -13)
    a = c['pack three'][0]; put(lay(0.6, (0, L.pour(0.42, 5), 1), (0.05, np.sin(glide(300, 820, 0.36, 1.3)) * env(0.36, 0.03, 0.06), 0.3)), a, -12); a = c['lid clack'][0]; put(lay(0.5, (0, lidtin(980, 0.4, 0.07, 5), 1), (0, jar(1100, 0.3, 5), 0.6), (0, L.knock(300, 0.12, 0.02, 5), 0.6)), a, -9)
    t = SH['tap']; put(Z.fire(6.0, 35), t, rms=-44, p=-0.5).put(L.ticks(8, 0.5, 11), t + 0.05, -30, 0.6); [put(lay(0.3, (0, lidtin(1240, 0.24, 0.04, 7 + i), 0.8), (0, L.knock(520, 0.07, 0.01, 7 + i), 0.8)), a, -13 - i) for i, a in enumerate(c['lid tap'])]
    for i, (a, b) in enumerate(zip(c['lid turn'], c['lid click'])): put(lay(0.3, (0, bp(L.creak(0.15, 31 + i, 70, 120), 700, 5200), 1), (0, bp(noise(0.14, 5 + i), 1800, 6500) * env(0.14, 0.01, 0.03), 0.4)), a, -14, 0.4 - 0.8 * i).put(lay(0.5, (0, lidtin(1480 - 160 * i, 0.4, 0.06, 9 + i), 0.8), (0, L.clunk(330, 0.5, 9 + i), 1)), b, -8.5, 0.35 - 0.7 * i)
    # three of them listen
    t = c['ears'][0]; K.cut(SH['ears'], 0.03, 0.0).put(S.air(0.7), SH['ears'], rms=-50).put(room(L.bell(2400, 0.7, tau=0.2), 0.3, 1.6), t + 0.22, -16, 0.1)
    t = c['years'][0]; K.cut(SH['years'], 0.03, 0.0); [put(lay(0.16, (0, L.sheet(0.11, 41 + i, (900, 7000)), 1), (0.02, S.tick(), 0.5)), t + 0.092 * i, -15, 0.35 * (-1) ** i) for i in range(10)]; put(X.swing(0.9, 91, 260, 2400, 0.6), t, -17)
    # one of them does not keep
    t, a, z = c['cellar'][0], c['jar rattle'][0], c['jar boom'][0]; K.cut(SH['cellar'], 0.03, 0.0).put(Z.hum(z - t), t, -33).put(L.drip(21), t + 0.22, -22, -0.5).put(L.drip(23), t + 0.5, -26, 0.4).put(rattle(z - a, 5), a, -11, 0.15).put(L.hiss(z - a, (2400, 9000), z - a - 0.02, 0.01, 41), a, -17, 0.15).put(X.quake(z - a, 41), a, -17)
    K.cut(z - 0.05, 0.015, 0.0).put(boomjar(5), z, -1.5); a = c['hatch bang'][0]; put(Z.thick(lay(1.2, (0, L.door(1.2, 31), 1), (0, X.punch(1.2, 91, 0.6, 0.6), 0.9), (0.01, X.woodcrash(0.8, 31, 13, 0.4), 0.5), (0, L.splash(0.8, 31, 0.8), 0.4)), 2.6), a, -4, 0.2).put(yelp(11, 600, 0.3), c['wolf yelp'][0], -9, -0.35).put(claws(5, 0.05, 61), c['wolf yelp'][0] + 0.16, -16, -0.4)
    a, b, w = c['hatch slam'][0], c['lid lands'][0], c['lid spin'][0]; K.cut(a - 0.02, 0.012, 0.3).put(L.door(1.1, 33), a, -8, 0.25).put(lay(0.6, (0, lidtin(860, 0.5, 0.1, 21), 1), (0, L.knock(330, 0.1, 0.014, 21), 0.6)), b, -10, 0.05).put(wobble(1.0, 5), w, -12, 0.05); put(Z.fire(4.0, 37), a, rms=-45, p=-0.5)
    a = c['lid pick'][0]; put(lay(0.4, (0, lidtin(900, 0.36, 0.05, 23), 0.8), (0, bp(noise(0.12, 23), 1500, 6000) * env(0.12, 0.02, 0.05), 0.4)), a, -16); a = c['photo slip'][0]; put(lay(0.5, (0, L.creak(0.12, 41, 60, 34), 0.9), (0.12, L.knock(520, 0.08, 0.012, 23), 0.8), (0.2, L.knock(480, 0.06, 0.01, 25), 0.35)), a, -13, 0.3)
    # his trousers
    a, b = c['cloth fly'][0], c['cloth land'][0]; put(lay(0.3, (0, X.swing(0.24, 93, 350, 1700, 0.8), 1), (0, X.cloth(0.24, 81), 0.8)), a, -11, 0.2).cut(b - 0.02, 0.012, 0.3).put(lay(0.4, (0, S.fwump(31), 1), (0, X.cloth(0.2, 83), 0.6), (0, X.punch(0.4, 93, 0.9, 0.2), 0.5)), b, -8); [put(X.pop(1500 + 80 * i, 61 + i), c['blink pluck'][1] + 0.11 * i, -23) for i in range(2)]
    # two of ten: it does not stop at the wrist
    t = c['gauge flicker'][0]; K.cut(SH['creep'], 0.03, 0.0).put(Z.hum(1.5), SH['creep'], -35).put(L.flicker(0.34, 5), t, -17, 0.1); a = c['gauge click'][0]; put(lay(0.4, (0, L.clunk(260, 0.7, 41), 1), (0.0, Z.click(21), 0.8), (0.02, L.bell(1500, 0.3, tau=0.06), 0.3)), a, -8, 0.05); b, w = c['glow creep'][0], c['cuff'][0]
    put(Z.aura(DUR - b, 41, 75) * np.linspace(0.25, 1, ns(DUR - b))[:, None], b, -13).put(L.crackle(w - b, 46, (900, 6000), 51, np.linspace(0.2, 1, ns(w - b))), b, -17).put(Z.geiger(DUR - b, lambda u: 6 + 26 * u, 61, 0.35), b, -13); put(lay(0.3, (0, S.pat(31), 1), (0, X.cloth(0.2, 85), 0.7)), w, -11).cut(w + 0.02, 0.06, 0.55); K.cut(DUR - 0.05, 0.045, 0.0)


def sfx(): K = D.track(); sfx_days(K); K.cut(SH['zone'], 0.004, 0.0); sfx_ghost(K); return K.b[:N]


# ---- music --------------------------------------------------------------------------------------------------------------------------------------------------------
CALL = [(62, 1), (69, 1.5), (70, .5), (69, 1), (65, 1), (67, .5), (69, .5), (62, 2), (70, 1), (74, 1.5), (72, .5), (70, 1), (69, 1), (67, .5), (65, .5), (69, 2)]      # the tune of the Zone (chapter 0)
WALTZ = [(74, 1.5), (76, .5), (77, 1), (81, 2), (77, 1), (79, 1.5), (77, .5), (76, 1), (74, 2), (69, 1), (70, 1.5), (72, .5), (74, 1), (77, 2), (74, 1), (76, 1.5), (74, .5), (73, 1), (69, 3)]      # his sister's (chapter II)
HOME = [(74, 1.5), (76, .5), (78, 2), (81, 3), (78, 1), (79, 1.5), (78, .5), (76, 2), (74, 3), (69, 1), (71, 1.5), (73, .5), (74, 2), (78, 4)]      # the same with four beats to the bar: somebody runs to it
LYUBA = [(66, 1), (69, 1), (74, 1.5), (73, .5), (71, 1), (67, 1), (69, 2)]      # short for love
NADIA = [(69, 1), (74, 1), (77, 1), (76, 2), (74, 1), (73, 1), (74, 1), (76, 1), (74, 3), (70, 1), (74, 1), (79, 1), (77, 2), (76, 1), (76, 1), (74, 1), (73, 1), (74, 3)]      # an old woman with an axe
NPROG = ((38, 'm'), (33, '7'), (33, '7'), (38, 'm'), (31, 'm'), (38, 'm'), (33, '7'), (38, 'm'))
def glass(n, d, a=0.12): f = M.f_(n); t = T(d); v = 1 + 0.003 * np.sin(2 * np.pi * 4.3 * t); p = 2 * np.pi * np.cumsum(f * v) / SR; return (np.sin(p) + 0.18 * np.sin(2 * p) + 0.08 * np.sin(3.01 * p)) * np.minimum(1, t / a) * np.clip((d - t) / min(0.35, d / 2), 0, 1)      # a finger on the rim of a glass
def drain(y, d=1.0, to=0.42, f1=420):                                          # the colour runs out of a piece of music: slower, lower, duller, and it stays so
    n = len(y); u = np.clip(np.arange(n) / ns(d), 0, 1); pos = np.cumsum(1 + (to - 1) * u ** 0.7); pos = pos[pos < n - 1]; x = np.stack([np.interp(pos, np.arange(n), y[:, k]) for k in range(2)], 1)
    dull = np.stack([lp(lp(x[:, k], f1), f1) for k in range(2)], 1); w = np.clip(np.arange(len(x)) / ns(d * 0.8), 0, 1)[:, None]; return x * (1 - w) + 1.6 * dull * w


def gallop(R, a, z, k=0, p=0.29, g=1.0):                                       # flat after flat: the same two bars, k half tones lower
    run = (81, 80, 81, 80, 79, 78, 77, 76, 77, 74, 77, 74, 72, 70, 69, 67); t = a; i = 0
    while t < z - 0.05:
        if i % 2 == 0: R.add(M.tuba((38, 33, 38, 31)[i // 2 % 4] - k, 0.2), t, 0.5 * g).add(M.upright((38, 33, 38, 31)[i // 2 % 4] - k), t, 0.3 * g).add(M.kit('kick'), t, 0.5 * g)
        else: R.add(S.sawchord(tuple(n - k for n in ((62, 65, 69), (61, 64, 69))[i // 4 % 2]), 0.12, 0.045, 2800), t, 0.085 * g).add(S.snare(70 + i % 5), t, 0.26 * g)
        for j in (0, 1):
            if t + j * p / 4 < z - 0.04: n = run[(2 * i + j) % 16] - k; R.add(M.accordion(n, round(p / 4 + 0.01, 3)), t + j * p / 4, 0.045 * g, -0.2).add(M.box(n + 12, 0.4), t + j * p / 4, 0.06 * g, 0.25)
        t += p / 2; i += 1


def music_days():
    A, E_ = 0, END['lens4']; R = M.Band(A, E_ + 0.05); c = C4
    # home: his sister's tune, running. Every row of windows that goes out takes an instrument with it
    CL = c['lights clap']; last = c['lights last'][0]; p = last / 21; prog = ((38, 'M'), (35, 'm'), (31, 'M'), (33, 'M'), (38, 'M'), (31, 'M')); bars = [(4 * p * i, prog[i]) for i in range(6) if 4 * p * i < last]
    def part(fn, stop): Q = M.Band(0, last + 1.5); fn(Q); Q.cut(stop, 0.02); R.b[:len(Q.b)] += Q.b[:len(R.b)]
    part(lambda Q: [Q.add(M.flute(n, 0.16), (8 + i * 0.5) * p, 0.05, 0.4) for i, n in enumerate((86, 85, 86, 81, 83, 81, 78, 81, 86, 88, 90, 88))], CL[0])
    part(lambda Q: [Q.add(M.kit('hat'), i * p / 2, 0.09 if i % 2 else 0.06, -0.3) for i in range(42)], CL[1])
    part(lambda Q: [Q.add(M.kit('snare'), i * p, 0.24).add(M.kit('clap'), i * p, 0.16) for i in range(1, 21, 2)], CL[2])
    part(lambda Q: [Q.add(M.lead((v + tuple(n + 12 for n in v))[(0, 2, 1, 3, 2, 4, 3, 5)[j % 8]], 0.18, 2600), t + j * p / 4, 0.055, 0.4 * np.sin(j * 1.3)) for t, (r, k) in bars for v in (M.voicing(r, k, 57),) for j in range(16)], CL[3])
    part(lambda Q: Q.tune(0.0, HOME, p, 'horn', 0.085, last, 0.97), CL[4])
    part(lambda Q: [Q.ens(tuple(n + 12 for n in M.voicing(r, k, 57)), t, min(last, t + 4 * p) + 0.05, 0.03, 'strings', 0.06, 0.08) for t, (r, k) in bars], CL[5])
    part(lambda Q: [Q.add(M.kit('kick'), i * p, 0.62) for i in range(21)], CL[6])
    part(lambda Q: [Q.add(M.upright(r + (12 if i % 2 else 0)), t + i * p / 2, 0.34) for t, (r, k) in bars for i in range(8)], CL[7])
    part(lambda Q: [Q.add(M.pizz(M.voicing(r, k, 50)[i % 3], 0.4, 31 + i), t + i * p, 0.3) for t, (r, k) in bars for i in range(4)], last)
    R.swell(SH['town1'], 0.9, 0.2).cym(SH['town1'], 0.14, 1.4)
    # a year ago a loudspeaker played for the buses
    a, z = c['crowd day'][0], c['night slam'][0]; W = M.Band(a, z); W.musette(a, z, 178, 1.0, WALTZ[:8]); R.add(tin(W.b[:ns(z - a)], 420, 3600), a, 0.17); R.cut(z - 0.02, 0.02); R.low(z + 0.1, SH['wheel1'] + 0.3, 0.05, 0.4, 0.4)
    # the wheel, and her box; the crayon has the last word
    t = SH['wheel1'] + 0.1; R.tune(t, WALTZ[:8], 0.4, 'box', 0.19, SH['room1'], p=0.15); R.air(t, SH['room1'], 0.02, (50, 57, 65), 520, 0.6, 0.3)
    a, z = SH['room1'], SH['knock1']; R.tune(a + 0.12, M.major(WALTZ[8:13]), 0.38, 'box', 0.17, z, p=0.15); R.ens((50, 57, 62, 66), a, SH['room2'] + 0.05, 0.022, 'dark', 0.6, 0.2).ens((43, 55, 59, 62), SH['room2'], z, 0.026, 'dark', 0.2, 0.2)
    for i, k in enumerate(('crayon one', 'crayon two', 'crayon three')): R.add(M.box((78, 81, 86)[i]), c[k][0], 0.2, 0.2).add(M.felt((66, 69, 74)[i]), c[k][0], 0.14)
    R.cut(z - 0.25, 0.3)
    # nobody answers
    g = c['growl'][0]; R.ens((38, 39), c['eyes glint'][0] - 0.3, g, 0.05, 'dark', 1.2, 0.03).ens((74, 75), c['eyes glint'][0], g, 0.014, 'strings', 1.0, 0.03, 8); R.cut(g - 0.03, 0.03)
    for i, a in enumerate(c['eyes one']): R.add(M.pizz((50, 53, 56, 59, 62, 65, 68, 71, 74)[i], 0.4, 31 + i), a, 0.42, 0.6 * np.sin(i * 2.4))
    R.trem(c['eyes one'][2], SH['seven'], 0.03, (62, 63, 68), 13, up=2.0).cut(SH['seven'] - 0.015, 0.012)
    R.sly(SH['seven'], c['heads turn'][0], 144, 1.0, (38, 38, 41, 43), (50, 57, 56, 57, 53, 57, 55, 53)); R.cut(c['heads turn'][0] - 0.02, 0.02)
    # they have come for the ninety
    a, m = SH['ninety1'], c['snarl'] + c['snarl big']; R.low(a, m[0], 0.09, 0.3, 0.05).trem(a + 0.3, m[0], 0.02, (62, 65), 11, up=2.4); [R.add(M.timp(38), a + 0.46 * i, 0.32 + 0.05 * i) for i in range(6)]; R.cut(m[0] - 0.02, 0.015)
    [R.hit(b, 0.7 + 0.2 * i, ((38, 50, 56), (39, 51, 57), (41, 53, 59, 62))[i], 31 + i).cut(b + 0.25, 0.02, 0.1) for i, b in enumerate(m)]
    # nine wolves, one trainee
    t, s0, s1, z, b, q, f, k, x = c['wolf leap'][0], c['slow in'][0], c['slow out'][0], c['fridge slam'][0], c['bonk'][0], c['pile thud'][0], c['fist close'][0], c['crack run'][0], c['floor breaks'][0]
    R.cut(SH['cold'], 0.01, 0.0); [R.add(S.taiko(0.8 + 0.1 * i, 60 + i), SH['cold'] + 0.02 + 0.105 * i, 0.7) for i in range(4)]; R.cut(s0, 0.02, 0.0); R.add(X.ringing(0.5, 1200) * 0.4, s0 + 0.03, 0.06).rise(s1 - 0.1, z - 0.05, 0.55).cut(z - 0.045, 0.01)
    R.hit(z, 1.1, (38, 50, 57, 62, 65), 33).metal(z, q, 190, 1.15, top=[(74, 1), (77, 1), (76, .5), (74, .5), (81, 1), (80, 1), (77, 1), (74, 2)])
    for u in (b, c['thud two'][0]): i, j = ns(u - 0.035), ns(u); R.b[i:j] *= 0.0      # a hole before each blow, two frames wide
    R.cut(q - 0.04, 0.01).hit(q, 1.0, (26, 38, 45, 50), 35).cut(f - 0.05, 0.04, 0.0); R.add(M.eight08(26, 0.6), f, 0.5).trem(k, x, 0.05, (62, 63, 69), 17, up=2.6).roll(k, x, 0.1, 0.7).rise(k, x - 0.02, 0.7).cut(x - 0.05, 0.012); R.hit(x, 1.3, (26, 38, 45, 50, 57), 37)
    # seven flats, one gallop; every floor puts it half a tone lower
    F = c['floor falls']; H = c['land hero'][0]; bed, slow, on = c['bed boing'][0], c['slow toys'][0], F[5]
    for i, (a, z) in enumerate(((F[0], F[1]), (F[1], F[2]), (F[2], F[3]), (F[3], F[4]), (F[4], bed))): R.cut(a - 0.02, 0.015, 0.0); gallop(R, a, z, i)
    R.cut(bed, 0.03, 0.15); y = [(n, d) for n, d in M.major(WALTZ[:6])]; R.tune(bed + 0.18, y, 0.17, 'box', 0.24, on - 0.35, p=0.1).ens((62, 66, 69, 74), slow - 0.15, on - 0.3, 0.035, 'strings', 0.2, 0.15); R.cut(on - 0.25, 0.1, 0.0)
    for i, (a, z) in enumerate(((on, F[6]), (F[6], H - 0.07))): gallop(R, a, z, 5 + i, 0.29 - 0.03 * i)
    R.cut(H - 0.07, 0.03, 0.0); R.hit(H, 1.2, (26, 38, 45, 50, 54), 39).cut(H + 0.75, 0.3, 0.15)
    R.add(M.pizz(74, 0.4, 5), c['fridge ding'][0] + 0.02, 0.3).add(M.pizz(68, 0.4, 6), c['fridge ding'][0] + 0.2, 0.3).add(M.tuba(32, 0.3), c['front door'][0] + 0.16, 0.6)
    # all the way up again; somebody is still upstairs
    a, z = c['whoosh up'][0], c['far growl'][0]; R.cut(a - 0.05, 0.05, 0.0); n = 15; [R.add(S.pluck(M.f_(38 + (0, 3, 7, 12, 15, 19, 24, 27, 31, 36, 39, 43, 48, 51, 55)[i]), 1.0, 3 + i, 0.5) * decay(1.0, 0.35), a + (z - a - 0.1) * (i / n) ** 0.8, 0.3, 0.6 * np.sin(i)) for i in range(n)]
    R.rise(a, z - 0.04, 0.4).cut(z - 0.04, 0.03, 0.0); b = c['bite'][0]; R.low(z, b, 0.08, 0.4, 0.03).trem(SH['stairs'], b, 0.018, (74, 75), 9, up=3.0); [R.add(M.timp(38), u, 0.36 + 0.08 * i) for i, u in enumerate(c['claws'][:3])]; R.cut(b - 0.05, 0.02)
    u = c['huh'][0]; R.add(M.pizz(50, 0.5, 5), u + 0.5, 0.5).add(M.pizz(56, 0.5, 6), u + 0.72, 0.5); u, b = SH['chomp2'], c['bite'][1]; [R.add(M.pizz(n, 0.3, 21 + i), u + 0.06 + 0.13 * i, 0.32 + 0.02 * i, 0.2 * (-1) ** i) for i, n in enumerate((50, 51, 53, 54, 56, 57, 59))]; R.cut(b - 0.05, 0.02); R.add(M.tuba(38, 0.3), c['huh'][1] + 0.62, 0.5).add(M.pizz(50, 0.4, 7), c['huh'][1] + 0.62, 0.4)
    # Lyuba
    a, z = c['thump soft'][0], SH['road']; p = (z - a) / 8; R.tune(a, LYUBA, p, 'felt', 0.3); [R.add(M.felt(n), a + 2 * i * p, 0.2) for i, n in enumerate((50, 47, 43, 45))]; [R.add(M.felt(n), a + (2 * i + 1) * p, 0.13, 0.2) for i, n in enumerate((57, 54, 55, 57))]
    for i, v in enumerate(((50, 57, 66), (47, 59, 66), (43, 59, 67), (45, 57, 64))): R.ens(v, a + 2 * i * p, a + 2 * (i + 1) * p + 0.12, 0.02 + 0.012 * i, 'strings', 0.3, 0.25)
    R.tune(a + 2 * p, LYUBA[2:], p, 'cello', 0.05, None, 0.98, -1)
    # her tune goes for a walk and does not get to the end of it
    a, z = SH['road'] + 0.05, c['step stone'][0] - 0.1; p = 0.4; R.tune(a, LYUBA + LYUBA[:2], p, 'whistle', 0.085, z, 0.92, 1, 0.15); [R.add(M.upright((38, 45, 35, 42, 31, 38, 33, 45)[i % 8]), a + i * p, 0.34).add(M.pizz((62, 66, 69, 66)[i % 4], 0.3, 31), a + (i + 0.5) * p, 0.16, 0.25).add(M.kit('brush', i % 3), a + (i + 0.5) * p, 0.05, -0.2) for i in range(int((z - a) / p) + 1) if a + i * p < z]; R.cut(z, 0.05, 0.0)
    # (the siren: nothing)  it stops when he steps back: two notes that ask, one that answers
    t = c['siren off'][1]; R.add(M.pizz(62, 0.5, 5), t + 0.36, 0.42).add(M.pizz(68, 0.5, 6), t + 0.6, 0.45); t = c['siren off'][2]; R.add(M.felt(38), t + 0.12, 0.5).add(M.felt(26), t + 0.12, 0.35)
    a = c['bus leaves'][0]; R.tune(a, [(62, 1), (57, 1), (53, 1)], 0.42, 'cello', 0.09, None, 0.98).low(a, SH['lens1'] + 0.3, 0.05, 0.5, 0.4)
    # that is you: the tune of the Zone on the glass between you and him
    a, z = SH['lens1'], END['lens4']; p = (z - a) / 9; t = a
    for n, d in CALL[:9]: R.add(glass(n + 12, d * p + 0.3), t, 0.075, 0.25).add(glass(n, d * p + 0.3), t, 0.05, -0.25); t += d * p
    R.low(a + 0.4, z, 0.06, 1.5, 0.02).ens((50, 57), a + 1, z, 0.03, 'dark', 1.5, 0.02).ens((81, 82), SH['lens3'], z, 0.02, 'strings', 1.8, 0.02, 8).swell(z, 1.4, 0.8); R.cut(z - 0.03, 0.025, 0.0)
    return R.done(rms=-24, room=(1.6, 0.16))


def music_ghost():
    A = SH['zone']; R = M.Band(A, DUR + 0.1); c = C5; P = c['shadow pluck']
    # a theatre of shadows: a string for everybody who steps into the light
    for i, a in enumerate(P): R.add(M.koto((62, 57, 58, 57, 62, 63)[i % 6], 1.2), a, 0.5, 0.35 * (-1) ** i)
    R.air(A + 0.4, P[1], 0.012, (50, 57, 63), 480, 0.8, 0.4); X_ = c['axe torch']; R.sumo(P[-1] + 0.35, X_[0] - 0.05, 0.75).trem(c['axe rise'][0], X_[0] - 0.04, 0.028, (62, 63, 69), 14, up=2.2).cut(X_[0] - 0.035, 0.012)
    def fight(Q, a, z, g=1.0):
        p = 0.24; i = 0
        while a + i * p < z - 0.04: Q.add(S.taiko((1.0, 0.45, 0.6, 0.5)[i % 4], 300 + i % 9), a + i * p, 0.8 * g).add(M.ki(i % 4), a + (i + 0.5) * p, 0.16 * g, 0.3 * (-1) ** i).add(M.koto((62, 63, 69, 68, 70, 69, 63, 62)[i % 8], 0.5), a + i * p, 0.3 * g, 0.25); i += 1
    for i, (a, z) in enumerate(((X_[0], X_[1]), (X_[1], X_[2]), (X_[2], SH['shrug']))): R.hit(a, 0.55, (38, 50, 57), 51 + i); fight(R, a + 0.04, z - 0.035); R.cut(z - 0.035, 0.012, 0.0)
    a, z = SH['shrug'], c['shrug'][0] + 0.35; Q = M.Band(a, z + 0.3); fight(Q, a, z + 0.25, 1.0); R.add(far(Q.b[:ns(z + 0.25 - a)], 460), a, 0.55); R.add(M.pizz(50, 0.5, 5), c['shrug'][0], 0.5).add(M.pizz(57, 0.5, 6), c['shrug'][0] + 0.22, 0.45)
    R.cut(SH['join'] - 0.03, 0.03); a = c['hello pluck'][0]; R.trem(SH['join'] + 0.1, c['shadow turn'][0], 0.016, (74, 75), 9, up=1.8); R.add(M.koto(74), a, 0.55, 0.3).add(M.koto(81), a + 0.13, 0.5, 0.3); b = c['pan bong'][0]; R.rise(c['swing'][0] - 0.1, b - 0.05, 0.5).cut(b - 0.04, 0.012)
    R.add(M.pizz(74, 0.4, 7), c['blink pluck'][0], 0.4, 0.2).add(M.pizz(80, 0.4, 8), c['blink pluck'][0] + 0.16, 0.42, 0.2)
    # the house throws them out
    a, z = c['barrel'][0] - 0.8, c['tiptoe'][0]; R.circus(a + 0.05, z, 176, 1.0); R.cut(z - 0.03, 0.025, 0.0); w = c['barrel small'][0] - 0.32 - z; [R.add(M.pizz(n, 0.3, 41 + i % 5), z + w * i / 12, 0.34, 0.3) for i, n in enumerate((50, 53, 51, 54, 53, 56, 54, 57, 56, 59, 57, 60))]; R.add(M.pizz(38, 0.6, 5), c['lid tock'][0] + 0.02, 0.6)
    [R.add(M.pizz(n, 0.4, 51 + i), a, 0.46, -0.5 + 0.2 * i).add(M.upright(n - 12), a, 0.2) for i, (n, a) in enumerate(zip((69, 67, 65, 64, 62, 57), c['duck down']))]
    # Nadia's kitchen; the axe has the last word
    a, z = SH['poke'], c['axe chop'][0]; R.cut(a - 0.02, 0.02, 0.0).musette(a, z, 168, 0.95, NADIA, NPROG, 0.055); R.cut(z - 0.05, 0.015); R.stab(z + 0.04, (38, 50, 57, 62, 65), 0.1, 0.5, 0.2, 2200).add(M.accordion(62, 0.5), z + 0.04, 0.05).add(M.accordion(65, 0.5), z + 0.04, 0.05)
    # the ground that would kill her stands in line
    h = c['hoe']; R.cut(SH['warn'], 0.02, 0.0); [R.add(M.timp(38), a, 0.6).add(S.taiko(0.9, 9), a, 0.7) for a in h]; z = c['sign thud'][0]; R.ens((38, 45, 50, 53), SH['warn'] + 0.05, z, 0.05, 'dark', 0.4, 0.05).trem(h[1], z, 0.02, (74, 75), 11, up=2.0).cut(z - 0.02, 0.015); R.hit(z, 0.6, (26, 38, 45, 53), 55)
    a, m = SH['queue'], c['mound'] + c['mound last']; p = (m[0] - a) / 6; R.cut(a - 0.02, 0.02, 0.0); [R.add(M.tuba((38, 33, 38, 33, 41, 33)[i], 0.24), a + i * p, 0.5).add(S.snare(70 + i), a + (i + 0.5) * p, 0.26).add(S.sawchord(((62, 65, 69), (61, 64, 69))[i // 2 % 2], 0.12, 0.05, 2600), a + (i + 0.5) * p, 0.085).add(S.taiko(0.5, 70 + i), a + i * p, 0.5) for i in range(6)]
    R.tune(a, [(69, .5), (74, .5), (77, 1), (76, .75), (74, .25), (73, .5), (76, .5), (74, 2)], p, 'horn', 0.08, m[0], 0.9); R.cut(m[0] - 0.02, 0.02, 0.0); [R.add(M.tuba(n, 0.3), a, 0.55 + 0.1 * i).add(M.timp(n), a, 0.4) for i, (n, a) in enumerate(zip((38, 37, 26), m))]
    # best in the world: a chord holds its breath, a crunch, and nothing at all
    a, z = SH['pickle'], c['crunch'][0]; R.cut(a - 0.02, 0.02, 0.0); [R.add(M.accordion(n, round(z - a - 0.12, 3)) * np.linspace(0.3, 1, ns(round(z - a - 0.12, 3))), a + 0.05, 0.035, -0.2 + 0.1 * i) for i, n in enumerate((57, 61, 64, 67))]; R.trem(a + 0.3, z - 0.06, 0.014, (81, 85), 12, up=2.0).cut(z - 0.07, 0.02)
    R.add(lp(M.accordion(50, 0.7), 500), c['nothing'][0] + 0.12, 0.09); a, z = c['joy'][0], c['sour'][0]; R.cut(a - 0.02, 0.02, 0.0); [R.add(M.accordion(n, 0.13), a + 0.075 * i, 0.06, -0.1) for i, n in enumerate((69, 74, 78, 81, 86, 81, 86))]; [R.add(M.tuba(n, 0.2), a + 0.15 * i, 0.45) for i, n in enumerate((38, 33, 38, 33))]
    x = M.accordion(74, 0.6) + 0.7 * M.accordion(80, 0.6); R.cut(z - 0.03, 0.02, 0.0); R.add(np.interp(np.cumsum(np.linspace(1, 0.5, len(x))), np.arange(len(x)), x) * np.linspace(1, 0, len(x)), z, 0.045)
    # what it gives
    a, g = SH['scale1'], c['pan clang'][0]; R.cut(a, 0.03, 0.0); t = a + 0.1; p = 0.42
    for n, d in CALL[:7]: R.add(M.box(n + 12), t, 0.15, 0.2).add(glass(n + 12, d * p + 0.3), t, 0.05, -0.2); t += d * p
    R.add(M.timp(38), g, 0.8).ens((38, 50, 57, 62), g, c['pan soft'][0], 0.045, 'brass', 0.03, 0.4); b = c['pan soft'][0]; R.ens((55, 58, 62, 67), b, SH['fist'] + 0.05, 0.035, 'strings', 0.15, 0.2).add(M.box(79), b + 0.05, 0.16, 0.3).add(M.box(74), b + 0.32, 0.14, 0.3)
    a, z, q = c['level ding'][0], c['colour drain'][0], SH['hundred']; R.cut(SH['fist'], 0.05, 0.1); Q = M.Band(a, q + 1.2); Q.montage(a, a + 4 * 4 * 0.42, 143, ((38, 'M'), (35, 'm'), (31, 'M'), (33, 'M')), 0.85, 0.06, [(74, 1), (78, 1), (81, 1.5), (78, .5), (79, 1), (78, 1), (76, 2), (74, 2), (71, 2)], True, 1, 'horn', 0.09); i = ns(z - a); y = Q.b[:ns(q - a) + 9600].copy(); y[i:] = 0; w = drain(Q.b[i:], 1.0)[:ns(q - z)]; y[i:i + len(w)] = w; R.add(y[:ns(q - a)], a, 1.0)
    # a hundred. You try not to think about it
    R.cut(q, 0.04, 0.0); a, z = c['glass hum'][0], c['curtain'][0]; R.ens((50, 62, 69), a - 0.3, z + 0.1, 0.03, 'a', 0.6, 0.05).ens((74, 81), a, z + 0.1, 0.035, 'a', 0.7, 0.05); [R.add(glass(n, z - a - 0.1 * i + 0.2, 0.3), a + 0.1 * i, 0.09, 0.3 * (-1) ** i) for i, n in enumerate((74, 81, 86))]; R.trem(a, z, 0.02, (86, 87), 8, up=2.6); y = far(R.b[ns(z - A):ns(z - A + 0.3)], 300); i = ns(z - A); R.b[i:i + len(y)] = y; R.cut(z + 0.12, 0.15, 0.0)
    # cucumbers, dill, brine, a lid
    T4 = [SH[k] for k in ('cukes', 'dill', 'brine', 'capit', 'tap')]
    for i, (a, z) in enumerate(zip(T4, T4[1:])): v = ((62, 65, 69), (64, 67, 73), (65, 69, 74), (69, 73, 76))[i]; [R.add(M.harpsi(v[j % 3] + 12 * (j // 3), 0.3), a + (z - a) / 6 * j, 0.13, 0.4 * (-1) ** j) for j in range(6)]; R.add(M.tuba((38, 33, 38, 33)[i], 0.2), a, 0.55).add(M.kit('kick'), a, 0.4).add(S.snare(70 + i), a + (z - a) / 2, 0.22)
    a, z = SH['tap'], c['lid turn'][0]; R.cut(a, 0.03, 0.0); p = (z - a) / 8; [R.add(M.upright((38, None, 45, 38, 33, None, 40, 37)[i] or 26), a + i * p, 0.4 if (38, None, 45, 38, 33, None, 40, 37)[i] else 0.0).add(M.kit('rim'), a + (i + 0.5) * p, 0.07) for i in range(8)]
    for i, b in enumerate(c['lid click']): R.cut(b - 0.02, 0.012, 0.2); R.stab(b, ((62, 65, 69, 74), (61, 64, 69, 73))[i], 0.11, 0.3, 0.1, 2600).add(M.pizz((50, 57)[i], 0.4, 9), b, 0.4)
    R.cut(SH['ears'] - 0.01, 0.01, 0.0); a = c['years'][0]; [R.add(S.pluck(M.f_(n), 1.0, 3 + i, 0.5) * decay(1.0, 0.4), a + 0.092 * i, 0.26, 0.6 * np.sin(i)) for i, n in enumerate((62, 65, 69, 74, 77, 81, 86, 89, 93, 98))]; R.swell(SH['cellar'], 0.7, 0.35)
    # one does not keep. "My husband closed that one."
    a, r, z = SH['cellar'], c['jar rattle'][0], c['jar boom'][0]; R.cut(a, 0.02, 0.0).low(a, z, 0.09, 0.2, 0.03).trem(r - 0.3, z - 0.05, 0.03, (74, 75, 80), 15, up=3.2); R.add(M.timp(38), a + 0.05, 0.4).roll(r, z - 0.05, 0.05, 0.4).cut(z - 0.05, 0.015, 0.0)
    t = word('a070', len(LINES['a070']['words']) - 1) + 0.42; R.add(M.accordion(62, 0.34), t, 0.05).add(M.accordion(65, 0.34), t, 0.05).add(M.accordion(57, 0.34), t, 0.05); t += 0.36; [R.add(M.accordion(n, 0.6) * np.linspace(1, 0.2, ns(0.6)), t, 0.05) for n in (61, 64, 57)]; a = c['cloth land'][0]; R.cut(a - 0.03, 0.02, 0.0); R.add(M.tuba(38, 0.3), a, 0.6)
    b = c['blink pluck'][1]; R.add(M.pizz(74, 0.3, 7), b, 0.34).add(M.pizz(80, 0.3, 8), b + 0.11, 0.36)
    # and it creeps
    a, g = SH['creep'], c['glow creep'][0]; R.cut(a, 0.02, 0.0).low(a, DUR, 0.09, 0.3, 0.02).ens((38, 39), g, DUR, 0.05, 'dark', 0.5, 0.02); [R.add(glass(n, 0.8), g + 0.22 * i, 0.09, 0.3 * (-1) ** i) for i, n in enumerate((74, 81, 82, 81))]; R.trem(g, DUR, 0.022, (74, 75), 12, up=2.6); R.cut(DUR - 0.05, 0.045, 0.0)
    return R.done(rms=-24, room=(1.5, 0.15))


def music():
    M.tune(300.0); y = np.zeros((N + SR * 6, 2))
    for t, x in ((0, music_days()[:ns(END['lens4'])]), (SH['zone'], music_ghost())): i = ns(t); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]
    # where there is nothing, there is no hall either
    for a, z in ((C4['lights last'][0] + 0.9, SH['evac1']), (C4['night slam'][0] - 0.03, C4['night slam'][0]), (SH['knock1'], SH['knock2'] + 0.8), (C4['slow in'][0] + 0.45, C4['slow in'][0] + 0.46), (C4['fist close'][0] - 0.02, C4['fist close'][0]), (C4['bite'][0] - 0.03, C4['huh'][0]), (C4['siren on'][0], SH['step']), (C5['pan bong'][0] - 0.03, C5['blink pluck'][0]), (C5['axe chop'][0] - 0.04, C5['axe chop'][0]),
                 (C5['crunch'][0] - 0.05, C5['nothing'][0]), (C5['curtain'][0] + 0.3, SH['cukes']), (SH['ears'], C5['years'][0]), (C5['jar boom'][0] - 0.03, C5['lid pick'][0])): i, k, j = ns(a), ns(0.02), ns(z); y[i:i + k] *= np.linspace(1, 0, k)[:, None]; y[i + k:j] = 0
    return y[:N]


# ---- the desk -----------------------------------------------------------------------------------------------------------------------------------------------------
RIDE = {}
def ride():                                                                    # the hand on the music's fader: dB for every shot, moved on the cut
    P = [(0, RIDE.get(next(iter(SH)), 0))]
    for (a, t0), (b, t1) in zip(list(SH.items()), list(SH.items())[1:]): P += [(t1 - 0.03, RIDE.get(a, 0)), (t1 + 0.03, RIDE.get(b, 0))]
    return db(np.interp(np.arange(N) / SR, [t for t, _ in P], [g for _, g in P]))[:, None]
def main():
    want = [a for a in sys.argv[1:] if a in ('voice', 'sfx', 'music')] or ['voice', 'sfx', 'music']; P = {}; hut = lambda x: reverb(x, 0.45, 0.06); inside = ('a063a', 'a063b', 'a064', 'a068b', 'a070')
    for n, f in (('voice', lambda: D.voice(touch={k: hut for k in inside})), ('sfx', sfx), ('music', music)):
        p = B / f'stem3_{n}.npy'
        if n in want or not p.exists() or np.load(p, mmap_mode='r').shape[0] != N: np.save(p, f().astype(np.float32))
        P[n] = np.load(p).astype(float)
    D.mix(P, ride(), 'mix_4-5.wav', '--table' in sys.argv)


if __name__ == '__main__': main()
