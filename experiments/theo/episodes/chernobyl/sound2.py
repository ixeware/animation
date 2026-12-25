#!/usr/bin/env python3
"""The sound of episode 4, chapters II "Tails" and III "The wall", on one clock (0 = the first frame of chapter II).

    node render.mjs --ep chernobyl --fps 60 --q part=tails.wall --cues && cp build/chernobyl/cues.json build/chernobyl/cues_2-3.json
    python3 episodes/chernobyl/sound2.py [voice] [sfx] [music] [--table]     -> build/chernobyl/mix_2-3.wav (+ _voice, _sfx, _music); names: make only these stems again

What it is built on:
  - Four people behind one door are one bass line; each of them plays it on another instrument: a card table, a clock, an ear at the wall, an anvil.
  - The coin rings the note it rang when the lid flew (chapter I).
  - The radio plays a waltz. His fists fall into its beat, nobody asked them to. The same tune is in his sister's music box.
  - Two knocks are always the same two, PAIR apart; only what he knocks on changes: steel, wallpaper, concrete.
  - The counter is his: at ten percent it clicks once in two seconds, and everything else makes room for that click.
  - The roof: no music, no joke, the wind and their breath. Then a choir for those who built it.
"""
import json, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(HERE / 'tools'))
import sound as S, mk_sfx as X, mk_lib as L, mk_music as M, mk_zone as Z
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, norm, ns, pan, reverb, rng, saw, stereo
from mk_desk import Desk

B = HERE / 'build' / 'chernobyl'; D = Desk(B / 'cues_2-3.json', Path(__file__).parent / 'timings.json', B)
SH, END, VO, LINES, DUR, N, word = D.SH, D.END, D.VO, D.L, D.DUR, D.N, D.word; C2, C3 = D.part('run', 'back2door'), D.part('nine1', 'out4')
PAIR, BEAT = 0.37, 60 / 168                                                    # between his two knocks; a beat of the waltz: the picture nods and knocks on multiples of it
lay, room = L.lay, lambda x, m=0.14, s=1.2: reverb(x, s, m)
def far(x, f=420, k=2): x = stereo(np.asarray(x, float)); return np.stack([lp(lp(x[:, c], f), f) if k > 1 else lp(x[:, c], f) for c in range(2)], 1)      # through a wall
def tin(x, a=340, z=3400): x = stereo(np.asarray(x, float)); return np.tanh(2.2 * norm(np.stack([bp(x[:, c], a, z) for c in range(2)], 1))) / np.tanh(2.2)      # through a small speaker


# ---- things of these two chapters ---------------------------------------------------------------------------------------------------------------------------------
def steel(s=1, hard=1.0): return room(lay(1.2, (0, L.knock(138, 0.3, 0.05, s), 1), (0, X.punch(0.8, s, 0.9, 0.5), 0.7 * hard), (0, L.clang(88, 1.1, 0.3, s), 0.5), (0.004, L.clang(203, 0.7, 0.12, s + 1), 0.3)), 0.22, 1.5)      # a fist on a door as thick as an arm is long
def paper(s=1, small=1.0): return room(lay(0.6, (0, L.knock(250 * small, 0.16, 0.026, s), 1), (0, X.punch(0.4, s, 1.25 * small, 0.3), 0.45), (0.0, bp(noise(0.06, s), 600, 2600) * decay(0.06, 0.008), 0.3)), 0.12, 0.6)      # on wallpaper
def concrete(s=1): return room(lay(1.0, (0, L.knock(172, 0.24, 0.036, s), 1), (0, X.punch(0.7, s, 0.62, 0.6), 0.8), (0.01, L.grit(0.3, 9, (400, 2600), s), 0.22)), 0.2, 1.1)
def two(mat, *a, s=1): return lay(PAIR + 1.7, (0, mat(s, *a), 1), (PAIR, mat(s + 1, *a), 0.88))      # good night: always the same two
def bolt(i=0, big=1.0): return lay(1.0, (0, L.clunk(84 + 11 * (i % 3), 0.9, i), 1), (0, L.clang(176 + 27 * (i % 4), 0.8, 0.15, i), 0.55), (0.012, X.punch(0.6 * big, i, 0.68, 0.8), 0.8))      # a bar of steel shoots home
def vault(s=1): return room(lay(3.4, (0, X.boom2(2.6, s, 1.2, 0.9), 1), (0, X.punch(2.0, s, 0.5), 1), (0, L.clang(66, 3.0, 0.9, s), 0.7), (0.004, L.clang(131, 2.4, 0.6, s + 1), 0.5), (0.02, L.clang(219, 1.6, 0.35, s + 2), 0.3), (0.03, L.grit(1.4, 40, (260, 1800), s, 1.6), 0.18)), 0.2, 2.4)      # the last steel door
def whirl(d=1.4, f=3400, r0=26, r1=15): t = T(d); p = 2 * np.pi * np.cumsum(np.linspace(r0, r1, len(t))) / SR; w = 0.5 + 0.5 * np.sin(p); return np.stack([(np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 1.34 * f * t)) * (0.25 + 0.75 * w ** 3) * np.exp(-t / 1.3) + 0.5 * bp(noise(d, 3 + c), 700, 5200) * w ** 4 for c in range(2)], 1) * fade(np.ones(len(t)), 0.02, 0.1)[:, None]      # a coin that turns in the air
def effort(d=0.8, s=1, f=128): return L.vox(d, ((0, f), (0.55, f * 1.32), (1, f * 1.18)), 'e', 'o', None, 0.35, 0.5, 0.004, s, 0.05, 0.12)      # behind closed teeth
def growing(d=1.4, s=1, n=80): r = rng(s); return lay(d + 0.2, (0, X.leather(d, s), 0.6), (0, L.crackle(d, 60, (500, 3200), s), 0.35), *[(d * (i / n) ** 0.8, X.pop(r.uniform(240, 760), s + i), r.uniform(0.2, 0.7), r.uniform(-0.8, 0.8)) for i in range(n)])      # a day of growing in a second
def rustle(d=0.6, s=1, n=26): r = rng(s); return lay(d + 0.15, (0, L.crumple(d, s), 0.55), *[(d * r.random(), X.pop(r.uniform(320, 900), s + i), r.uniform(0.15, 0.5), r.uniform(-0.8, 0.8)) for i in range(n)])      # all the little heads
def glitch(d=0.14, s=1): r = rng(s); t = T(d); n = max(2, int(d * 70)); g = np.repeat(r.random(n) > 0.42, len(t) // n + 1)[:len(t)].astype(float); h = np.repeat(r.uniform(180, 2400, n), len(t) // n + 1)[:len(t)]; return np.tanh(3 * (np.sign(np.sin(2 * np.pi * np.cumsum(h) / SR)) * 0.5 + bp(noise(d, s), 900, 6500))) * g      # a picture that falls to pieces
def hoot(s=1): return reverb(lay(1.5, (0, L.vox(0.26, ((0, 395), (1, 360)), 'u', s=s, breath=0.15, vib=0, a=0.04, r=0.1), 0.7), (0.42, L.vox(0.62, ((0, 405), (0.2, 420), (1, 340)), 'u', s=s, breath=0.15, vib=0.012, a=0.05, r=0.25), 1)), 2.2, 0.4)      # an owl, one yard further
def trumpet(s=1): t = T(0.75); f = np.interp(t / 0.75, [0, 0.12, 0.5, 1], [330, 620, 690, 470]) * (1 + 0.02 * np.sin(2 * np.pi * 23 * t)); p = 2 * np.pi * np.cumsum(f) / SR; return room(bp(np.tanh(2.5 * (saw(p) + 0.4 * saw(2.01 * p))), 420, 3600) * L.env(0.75, 0.05, 0.22), 0.2, 1.0)      # a chalk elephant


# ---- effects, chapter II ------------------------------------------------------------------------------------------------------------------------------------------
def name(K, t, n, f=400, p=0.0, s=1): K.pops(t, n, 0.03, -18, f, 45, p, 30 + 10 * s).put(room(X.punch(0.9, 41 + s, 0.62, 0.4), 0.25, 1.6), t + 0.03 * n + 0.06, -13, p)      # a name lands
def bars(K, t, p=0.0, s=1): [K.put(bolt(3 * s + i), t + 0.085 * i, -7 - 0.8 * (i == 1), p) for i in range(3)]      # his three bolts
def sfx_tails(K):
    c = C2
    # he runs, the corridor comes after him
    t = SH['run']; K.put(L.walk('shoe', 9, 0.165, None, None, 3), t, -10).put(X.quake(2.6, 5), t, -14).put(Z.klaxon(2.5, 3), t, -29, 0.4).put(Z.fire(1.7, 3), t, rms=-34).put(X.pant(0.3, 85), t + 0.3, -21).put(X.pant(0.3, 87), t + 0.75, -21)
    [K.put(Z.thick(L.wall(2.0, 3 + i, (0.9, 0.8, 1.0)[i], 0.05), 3.4), a, (-5, -4, -6)[i], (-0.35, 0.3, 0.4)[i]) for i, a in enumerate(c['crash'][:3])]; K.put(X.swing(0.4, 5, 500, 2600, 0.5), c['jump'][0], -15).put(L.foot('shoe', 9), c['jump'][0] + 0.38, -11)
    t = SH['door']; K.cut(t, 0.03, 0.35).put(X.flyby(0.5, 7, 0.4, 900), t - 0.1, -13).put(Z.creak(1.0, 5, 12, 30, 0.45), t + 0.1, -13, 0.1).put(L.walk('shoe', 6, 0.155, None, None, 13), t + 0.05, -12)
    # twelve bolts, ready
    t = SH['bolts0']; K.cut(t, 0.03, 0.12).put(lay(0.8, *[(0.03 * i, L.clunk(150 + 12 * (i % 4), 0.7, i), 0.6 + 0.4 * (i % 3 == 0), 0.5 * np.sin(i * 1.7)) for i in range(12)]), c['bolts'][0], -13).put(Z.creak(0.7, 7, 10, 16, 0.4), t, -17)
    # Lucky: the ceiling comes down next to him, there is no dust on him
    t = SH['lucky1']; K.cut(t, 0.02, 0.1); name(K, c['name'][0], 5, 420, 0.25, 1); bars(K, c['three bars'][0], 0.3, 1); K.put(X.swing(0.3, 9, 1400, 300, 0.8), c['slab'][0] - 0.2, -16, 0.4).put(Z.thick(L.wall(1.6, 11, 0.7, 0.05), 3), c['slab'][0], -7, 0.4).put(L.grit(0.7, 26, (400, 2600), 5), c['slab'][0] + 0.25, -21, 0.4)
    K.cut(SH['lucky2'], 0.05, 0.3); [K.put(L.clink(2500 + 170 * (i % 4), 0.14, 0.03), c['knuckles'][0] + 0.17 * i, -21 - (i % 2), -0.2 + 0.09 * i) for i in range(9)]; t = c['chalk pop'][0]; K.pops(t, 6, 0.04, -18, 460, 50, 0.35, 61)
    # the Doctor: two watches that do not agree
    t = SH['doctor1']; K.cut(t, 0.02, 0.1); name(K, c['name'][1], 6, 440, 0.2, 2); bars(K, c['three bars'][1], 0.35, 2); K.put(L.ticks(9, 0.25, 3), c['ticks'][0], -20, -0.45).put(L.ticks(9, 0.25, 7, 0.0), c['ticks'][0] + 0.09, -21, 0.45)
    t = c['chalk clock'][0]; K.put(X.chalk(0.34), t, -18, 0.4).put(L.ticks(10, 0.045, 5, 0.02), t + 0.05, -21, 0.4).put(S.shing(2700), c['glint'][0], -20).put(L.lay(0.2, (0, L.clunk(420, 0.4, 3), 1), (0.05, L.clunk(520, 0.3, 4), 0.7)), c['pen click'][0], -15, -0.2)
    # the Colonel: two hearts through a wall
    t = SH['colonel1']; K.cut(t, 0.02, 0.0); name(K, c['name'][2], 7, 330, -0.2, 3); [K.put(room(S.heart(), 0.3, 1.0), a, -8 - i) for i, a in enumerate(c['heartbeat'])]; K.put(L.beep(1240, 0.5) * np.hanning(ns(0.5)), c['heartbeat'][0], -34)
    K.put(X.leather(0.26, 7), c['head turn'][0], -21, -0.3); t = c['burst in'][0]; K.put(L.door(1.3, 3, 0.7), t, -7, 0.1).put(L.walk('shoe', 4, 0.16, None, None, 23), t + 0.05, -14, 0.1).put(X.quake(0.6, 9), t, -19)
    # Latch: his hand on it, then the whole door
    t = SH['latch1']; K.cut(t, 0.02, 0.1); name(K, c['name'][3], 5, 300, -0.3, 4); bars(K, c['three bars'][2], -0.2, 4); K.put(room(lay(1.4, (0, S.pat(), 0.6), (0, X.punch(0.9, 5, 0.6), 1), (0, L.clang(88, 1.3, 0.4, 3), 0.7)), 0.2, 1.4), c['palm on steel'][0], -9, -0.2)
    t, z = c['door swings'][0], c['door shut'][0]; K.put(Z.creak(z - t + 0.1, 9, 14, 34, 0.5), t, -13, 0.1).put(X.swing(z - t, 11, 200, 1100, 1.3), t, -14).cut(z - 0.02, 0.01).put(vault(3), z, -5).put(X.chalk(0.24), c['chalk'][0], -18, 0.3).pops(c['letters'][0], 8, 0.028, -18, 360, 40, 0.3, 71).put(L.stamp(3), c['letters'][0] + 0.26, -13, 0.3)
    # one valve
    t, z = SH['valve1'], SH['coin1']; K.cut(t, 0.03, 0.0).put(S.steam(1.7, 5), t, -17, -0.3).put(S.steam(1.3, 7), t + 0.35, -19, 0.4).put(Z.fire(1.75, 9), t, rms=-34).put(X.groan(1.6, 11, 9, 17), t, -20).put(X.chalk(0.36), c['chalk'][1], -17)
    t = SH['valve2']; K.cut(t, 0.03, 0.0).put(Z.column(z - t, 5), t, -25, 0.45).put(X.wind(z - t, 7, 420), t, rms=-41).put(Z.crickets(1.2, 3), t, rms=-46); [K.put(X.chalk(0.12), c['chalk cross'][0] + 0.12 * i, -17, 0.5) for i in range(2)]; K.put(X.chalk(0.9), c['chalk'][2], -21, 0.2).pops(c['letters'][1], 1, 0.03, -15, 420, 0, -0.3, 81)
    t = c['chalk boom'][0]; K.put(far(X.boom2(1.6, 13, 1.0, 0.5), 700, 1), t, -9, -0.3); [K.put(X.chalk(0.07), t + 0.035 * i, -17, -0.3 + 0.04 * i) for i in range(7)]
    # Lucky takes out a coin. The room holds its breath
    t = SH['coin1']; K.cut(t, 0.04, 0.0).put(L.mains(4.1, buzz=0.2), t, rms=-47).put(X.cloth(0.42, 13), c['cloth'][0], -20).put(S.shing(3000), c['coin glint'][0], -21, 0.1).put(L.coin(5, 3400) * 0.5, c['coin glint'][0], -27); [K.put(L.clink(2600 + 130 * i, 0.12, 0.025), SH['coin2'] + 0.25 + 0.52 * i, -29) for i in range(3)]
    t = SH['coin3']; K.put(S.heart(), t + 0.12, -15).put(S.heart(), t + 0.7, -13)
    t, z = c['coin ring'][0], c['slap'][0]; K.put(X.swing(0.3, 15, 900, 3600, 0.1), t - 0.06, -19).put(room(L.coin(5, 3400), 0.3, 2.0), t, -8.5).put(whirl(z - t), c['whirr'][0], -15).put(S.heart(), t + 0.62, -17).cut(z - 0.05, 0.02).put(lay(0.5, (0, S.slap(), 1), (0, X.punch(0.5, 5, 0.9), 0.7)), z, -5).put(S.shing(2200), c['coin glint'][1], -22)
    K.put(L.mains(2.2, buzz=0.2), z + 0.1, rms=-46).put(L.breath(0.7, False, 5), SH['sorry'] + 0.95, -27)
    # back in, into the red light
    t = c['run'][1]; K.cut(t, 0.02, 0.0).put(L.walk('shoe', 5, 0.15, None, None, 33), t, -9).put(X.flyby(0.6, 17, 0.5, 700), t, -12).put(X.quake(0.8, 13), t, -17).put(Z.thick(L.wall(1.4, 21, 0.6, 0.05), 3), t + 0.3, -9, 0.5)
    t, g = c['hiss'][1], c['sear'][0]; K.put(S.steam(1.9, 9), t, -15, -0.3).put(Z.fire(g - t + 0.4, 13), t, rms=-29).put(np.sin(2 * np.pi * 622 * T(g - t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * T(g - t))) * np.linspace(0, 1, ns(g - t)), t, -31).cut(SH['look'], 0.05, 0.3).put(S.heart(), SH['look'] + 0.08, -11).put(S.heart(), SH['look'] + 0.44, -10)
    K.put(X.swing(0.2, 19, 700, 3000, 0.3), g - 0.16, -15).cut(g - 0.02, 0.01, 0.2).put(lay(2.8, (0, L.hiss(2.5, (1700, 9500), 0.004, 0.5, 5), 1), (0, L.crackle(2.4, 120, (1400, 7000), 7), 0.7), (0, X.punch(0.7, 7, 0.9), 0.8), (0.05, S.steam(1.4, 13), 0.7)), g, -6).put(effort(0.6, 3, 150), g + 0.03, -17)
    t, i, z = c['strain'][0], c['iron turns'][0], c['clank'][0]; K.put(X.leather(0.9, 11), t, -17).put(effort(0.8, 5, 120), t + 0.05, -15).put(Z.creak(1.3, 13, 9, 24, 0.55), t, -13).put(Z.creak(z - i + 0.1, 15, 20, 62, 0.8), i, -8).put(effort(0.5, 7, 140), i, -17).cut(z - 0.02, 0.012, 0.0).put(room(lay(1.8, (0, L.clunk(82, 0.9, 3), 1), (0, X.punch(1.2, 9, 0.6), 0.9), (0, L.clang(147, 1.6, 0.4, 5), 0.6), (0.09, L.clunk(120, 0.5, 5), 0.5)), 0.22, 1.8), z, -3.5).put(S.steam(0.9, 15) * np.linspace(1, 0, ns(0.9)) ** 2, z + 0.05, -20)
    # nothing on his hands. Almost nothing
    t = SH['palms']; K.cut(t + 0.1, 0.5, 0.12).put(X.cloth(0.2, 17), c['cloth'][1], -18).put(L.drip(5), t + 0.35, -20, 0.5).put(X.shimmer(1.0, 74), c['shimmer'][0], -15).put(Z.aura(0.8, 5, 75), c['shimmer'][0], -21).put(Z.click(7), c['shimmer'][0] + 0.18, -13, 0.15)
    # the door
    t, z = SH['back'], c['door shut'][1]; K.cut(t, 0.03, 0.0).put(L.walk('shoe', 6, 0.15, None, None, 43), t, -9).put(Z.klaxon(1.0, 7), t, -27, 0.3).put(X.quake(1.0, 15), t, -15).put(Z.creak(z - c['door swings'][1], 17, 16, 52, 0.5), c['door swings'][1], -10).put(X.pant(0.28, 89), t + 0.4, -20).put(L.wall(1.2, 25, 0.6, 0.05), t + 0.35, -13, -0.5).cut(z - 0.075, 0.015).put(Z.thick(vault(5), 4.5, 0.6), z, -0.8).put(L.grit(1.0, 30, (300, 2200), 17, 1.2), z + 0.2, -20)
    t = c['twelve bars'][0]; K.cut(SH['locks'], 0.05, 0.25); u = t
    for i in range(12): K.put(bolt(i, 1.0 if i < 11 else 1.8), u, (-10 + 0.35 * i) if i < 11 else -3.5, 0.55 * np.sin(i * 2.6) if i < 11 else 0.0); u += 0.062 if i < 10 else 0.075
    # you knock
    K.cut(SH['knock1'], 0.03, 0.15); [K.put(steel(3 + i), a, -5.5 - 0.7 * i, 0.1) for i, a in enumerate(c['knock'][:3])]; K.put(X.cloth(0.3, 19), c['cloth'][2], -23).put(X.pant(0.4, 91), SH['knock2'] + 0.25, -26)
    [K.put(steel(7 + i), a, -10.5 - (i % 2), 0.55) for i, a in enumerate(c['knock'][3:])]; K.put(X.leather(0.22, 13), c['head turn'][1], -25, -0.5)
    [K.put(far(steel(11 + i), 260), a, -14 - (i % 2), 0.2) for i, a in enumerate(c['knock far'])]; t = c['radio louder'][0]; K.put(lay(0.3, (0, L.tick(3, 1.4), 1), (0.05, L.tick(5, 1.5), 0.8), (0.1, L.tick(7, 1.6), 0.9)), t - 0.06, -17, -0.1).put(L.hiss(0.4, (1500, 6000), 0.1, 0.2, 3), t - 0.05, -33)
    [K.put(L.tick(3 + i % 2, 0.9), a, -14, 0.05) for i, a in enumerate(c['tick'])]; [K.put(L.stroke(0.2, 5 + i, 'pen'), a, -16, 0.1) for i, a in enumerate(c['pen'])]; K.put(L.stroke(0.3, 11, 'pen'), c['pen'][-1] + 0.28, -18, 0.1)
    [K.put(steel(13 + i % 4, 0.7), c['fists'][0] + 0.18 * i, -11 - 1.5 * (i % 2), 0.5) for i in range(9)]; t = c['crash'][3]; K.put(Z.thick(L.wall(1.8, 31, 0.9, 0.05), 3.2), t, -6.5, 0.55).put(X.quake(1.2, 17), t, -18, 0.4)
    t = SH['stillk']; K.cut(t, 0.03, 0.15); k = int(np.ceil(t / BEAT - 1e-6))
    while k * BEAT < t + 1.7: K.put(steel(21 + k % 3, 1.0 if k % 3 == 0 else 0.7), k * BEAT, -6.5 if k % 3 == 0 else -10, 0.05); k += 1
    # do the math
    K.cut(SH['math1'], 0.03, 0.0).put(L.mains(4.1, buzz=0.2), SH['math1'], rms=-48); [K.put(room(L.stamp(5 + i), 0.12, 0.8), a, -11 - i, (-0.35, 0.4)[i]) for i, a in enumerate(c['letters'][2:4])]; K.put(L.cam_whirr(1.05, 5, 17), c['tape runs'][0], -21, 0.15).put(L.beep(1400, 0.06), c['tape runs'][0], -30, 0.15)
    # two hours
    t = c['time runs'][0]; K.cut(SH['hours'], 0.05, 0.0).put(L.ticks(22, 0.075, 5, 0.004), t, -21, 0.2).put(X.wind(1.9, 21, 380), t, rms=-40).put(L.drip(7), t + 0.9, -27, -0.5); K.put(X.cloth(0.62, 23), c['cloth slides'][0], -17).put(S.fwump(5), c['sits down'][0], -13).put(X.pant(0.6, 93), c['sits down'][0] + 0.2, -26)
    t = SH['slump']; K.put(S.air(4.1), t, rms=-47).put(L.drip(9), t + 1.0, -28, 0.6).put(two(steel, 0.5, s=5), c['two knocks'][0], -6.5, 0.05); t = c['palm on steel'][1]; K.put(room(lay(1.4, (0, S.pat(5), 1), (0, L.clang(88, 1.3, 0.4, 5), 0.4)), 0.25, 1.4), t, -17)
    # the other side of another wall, one evening earlier
    t = SH['palm2']; K.cut(t, 0.03, 0.0).put(lay(0.4, (0, S.pat(7), 1), (0, L.knock(260, 0.12, 0.02, 3), 0.4)), c['palm on paper'][0], -17).put(Z.crickets(9.2, 9), t, rms=-50).put(L.birds(1.4, 7), t + 0.6, -36, 0.7).put(two(paper, s=3), c['two knocks wall'][0], -9, 0.1).pops(c['letters soft'][0], 4, 0.07, -25, 620, 30, 0.2, 91)
    K.put(two(paper, s=3), c['two knocks wall'][1], -10, 0.3).put(two(paper, 1.45, s=7), c['small knocks'][0], -14, -0.35).put(X.cloth(0.4, 29), SH['bandage'] + 0.05, -27)
    t = c['plaster'][0]; K.put(lay(0.5, (0, L.sheet(0.24, 5, (1800, 8000)), 1), (0.2, S.pat(9), 0.7)), t, -17, 0.1).put(L.write('pen', 7, 0.115, 5), c['pen small'][0], -20, 0.1).put(L.creak(0.4, 7, 30, 44), SH['circle'] + 0.95, -30, -0.4).put(X.cloth(0.25, 31), c['pinky'][0] - 0.1, -26).put(L.bell(2093, 0.9, tau=0.3), c['pinky'][0] + 0.06, -25)
    t = SH['wheel']; K.cut(t, 0.12, 0.3).put(X.wind(2.4, 23, 460), t, rms=-41).put(Z.creak(2.0, 21, 5, 8, 0.8), c['wheel turns'][0], -27, 0.2).put(L.birds(1.6, 11), t + 0.3, -31, -0.5).put(X.shimmer(1.6, 74), t + 0.1, -25)
    t = SH['back2door']; K.cut(t, 0.02, 0.0).put(Z.hum(1.8), t, -31).put(L.drip(11), t + 0.12, -26, -0.5).put(S.pat(11), c['touch'][0], -17).put(X.cloth(0.3, 33), c['touch'][0] - 0.22, -27).put(Z.click(3), t + 1.35, -19, 0.1); K.cut(END['back2door'] - 0.03, 0.025, 0.0)


# ---- effects, chapter III -----------------------------------------------------------------------------------------------------------------------------------------
def sfx_wall(K):
    c = C3
    # day nine
    t, z = SH['nine1'], SH['bite']; K.put(L.crackle(4.0, 16, (700, 4200), 5), t, -33, 0.4).put(Z.hum(4.0), t, -38).put(L.drip(3), t + 0.75, -25, -0.6).put(L.drip(5), t + 2.0, -28, 0.6)
    K.put(lay(0.8, (0, X.chalk(0.5), 0.8), (0, L.grit(0.5, 46, (900, 5200), 5, 1.0), 0.5), (0, L.knock(520, 0.05, 0.008, 3), 0.3)), c['scratch'][0], -9, -0.15).put(X.chalk(0.2), c['chalk'][0], -17).put(X.chalk(0.16), c['chalk'][0] + 0.24, -19)
    K.put(X.pop(820, 3), c['eyes open'][0], -21).put(X.pop(940, 5), c['eyes open'][0] + 0.05, -23); t = c['belly'][0]; K.put(Z.thick(Z.stomach(0.72, 5), 2), t, -4.5).put(L.grit(0.8, 20, (500, 3000), 7, 1.2, 1), c['pebbles'][0] + 0.12, -17, 0.3).put(X.quake(0.6, 19), t, -19)
    # it grows
    t = c['grow'][0]; K.cut(SH['fungus1'], 0.04, 0.1).put(growing(1.5, 5, 70), t, -15).put(growing(1.6, 9, 46), SH['fungus2'], -20, -0.3).put(L.stamp(7, 1.2), c['stamp'][0], -8, 0.1)
    t = SH['fungus3']; K.put(X.leather(3.0, 17), t, -27).put(growing(2.6, 13, 34), t, -25, -0.4).put(rustle(0.9, 5), c['rustle'][0], -17, -0.2).put(Z.fire(3.0, 15), t, rms=-41); [K.put(X.chalk(0.34), a, -18, (-0.45, 0.25)[i]) for i, a in enumerate(c['chalk'][1:3])]
    [K.put(X.swing(0.28, 51 + i, 900, 3000, 0.9), a - 0.27, -24, 0.3 * (-1) ** i).put(lay(0.3, (0, X.pop(300 + 45 * (i % 4), 5 + i), 1), (0.035, X.pop(520 + 70 * (i % 4), 9 + i), 0.6)), a, -16, 0.25 * (-1) ** i) for i, a in enumerate(c['swallow'])]      # it swallows
    K.cut(SH['fungus4'], 0.03, 0.2).put(rustle(0.45, 9, 44), c['turn to him'][0] - 0.04, -10).put(X.swing(0.3, 23, 500, 2100, 0.2), c['turn to him'][0], -20).cut(c['turn to him'][0] + 0.55, 0.1, 0.05)
    # you eat the wall
    K.cut(SH['bite'], 0.02, 0.0)
    for i, a in enumerate(c['crunch']): K.put(Z.thick(lay(0.7, (0, Z.crunch(1.0 - 0.25 * i, 21 + i), 1), (0, L.knock(310, 0.12, 0.02, 5 + i), 0.6), (0.01, L.grit(0.3, 24, (700, 4200), 9 + i, 1.2), 0.5)), 5), a, -2.5 - 3.5 * i)
    [K.put(lay(0.4, (0, Z.chew(31 + i), 1), (0.02, L.grit(0.16, 12, (900, 4600), 31 + i, 1.0), 0.35)), a, -11 - i, 0.06 * (-1) ** i) for i, a in enumerate(c['chew'][:3])]; K.put(L.grit(0.6, 9, (900, 4200), 41, 1.0, 1), c['crunch'][0] + 0.2, -24, 0.2)
    # the dent
    t = c['steel hum'][0]; K.put(L.clang(88, 2.6, 1.1, 5), t, -15).put(X.cloth(0.32, 35), c['cloth'][0], -21).put(X.leather(0.3, 19), c['cloth'][0] + 0.55, -26).put(room(lay(0.6, (0, L.clunk(150, 0.7, 7), 1), (0, L.clang(352, 0.5, 0.1, 5), 0.35)), 0.18, 1.0), c['fits'][0], -10, 0.1)
    [K.put(X.pop(1500, 5 + i), c['blink'][0] + 0.11 * i, -25) for i in range(2)]; K.put(X.cloth(0.24, 37), c['cloth'][1], -24)
    # the gauge: it wakes, it turns away from the room, it means him
    t = c['geiger wakes'][0]; K.cut(SH['gauge1'], 0.03, 0.2).put(lay(0.4, (0, L.clunk(300, 0.5, 3), 0.7), (0.03, np.sin(glide(520, 1180, 0.24, 0.8)) * L.env(0.24, 0.02, 0.06), 0.5)), t - 0.05, -19).put(Z.geiger(END['gauge1'] - t, lambda u: 3 + 15 * u, 41, 0.2), t + 0.04, -11)
    a, z = c['geiger away'][0], c['geiger near'][0]; K.cut(SH['gauge2'], 0.02, 0.0).put(Z.geiger(z - a + 0.2, lambda u: 5 - 3 * u, 43), SH['gauge2'] + 0.05, -14, 0.5); [K.put(X.swing(0.3, 25 + i, 380, 1500 + 500 * i, 0.3), b - 0.04, -18, (0.4, -0.2)[i]).put(Z.spring_needle(0.3, 5 + i), b, -19) for i, b in enumerate(c['whoop'][:2])]
    K.put(Z.geiger(SH['gauge3'] - z, lambda u: 14 + 40 * u, 45), z, -11).put(Z.geiger(END['gauge3'] - SH['gauge3'], lambda u: 34 + 70 * u, 47, 0.1), SH['gauge3'], -10); t = c['note low'][0]; K.put(L.beep(1900, 0.09), t - 0.16, -27).cut(END['gauge3'] - 0.02, 0.015, 0.0)
    # they send a robot
    t, z = c['winch'][0], c['robot lands'][0]; K.put(L.motor(z - t, 62, 3, 0.1, 11), t, -17).put(L.chain(z - t, 30, 5, None, (1100, 3600)), t, -21).put(lay(1.0, (0, X.punch(0.8, 11, 0.85), 1), (0, L.clunk(170, 0.8, 5), 0.8), (0.07, L.clunk(230, 0.6, 7), 0.5)), z, -7).put(L.grit(0.5, 18, (500, 3000), 19), z + 0.03, -21).put(L.relay(3, 0.6), c['lamp on'][0], -15, 0.1)
    [K.put(Z.servo(0.24, 360 + 70 * i, 470 + 60 * i, 5 + i), b, -18, 0.1) for i, b in enumerate(c['servo'][:2])]; K.put(Z.tracks(0.52, 21, 58), c['tracks'][0], -18)
    # through its own microphone
    t, e, f = SH['robot2'], c['eyes meet'][0], c['freeze'][0]; H = Track_(f - t); H.put(L.hiss(f - t, (900, 7000), 0.05, 0.02, 5), 0, rms=-30).put(L.beep(100, f - t) + 0.5 * L.beep(300, f - t), 0, rms=-34); q = lambda x, a, lv, p=None: H.put(x, a - t, lv, p)
    [q(glitch(0.12, 3 + i), b, -12) for i, b in enumerate(c['glitch'][:3])]; q(Z.tracks(SH['robot3'] - c['tracks'][1], 23, 52), c['tracks'][1], -14); q(L.hiss(0.6, (1200, 5200), 0.02, 0.4, 7) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 13 * T(0.6)))), c['radio hiss'][0], -19); q(Z.tracks(1.1, 25, 46), SH['robot3'] + 0.05, -16)
    q(Z.servo(0.22, 420, 560, 9), c['servo'][2], -14); q(Z.chew(41), c['chew'][3], -7); q(L.beep(2100, 0.05), e, -14); q(L.beep(2100, 0.05), e + 0.09, -14); q(Z.servo(0.34, 520, 830, 11), c['servo'][3], -11)
    a, b = c['whoosh'][0], c['grab'][0]; q(X.swing(0.34, 27, 400, 3400, 0.9), a - 0.04, -5); q(lay(0.9, (0, X.punch(0.9, 13, 0.9), 1), (0, L.clunk(190, 0.9, 9), 0.9), (0.03, L.clang(310, 0.6, 0.12, 7), 0.5)), b, -1); q(glitch(0.36, 13), c['glitch long'][0], -8)
    a = c['tracks spin'][0]; q(Z.tracks(f - a, 27, 88), a, -9); q(L.rep(lambda i: Z.servo(0.2, 520 + 60 * i, 760 + 70 * i, 13 + i), [0, 0.24, 0.46, 0.66], 1.0), c['servo'][4] - 0.1, -11); q(X.groan(0.9, 21, 26, 70), a + 0.2, -12); q(glitch(0.2, 15), c['glitch'][3], -7); q(glitch(0.1, 17), f - 0.12, -7)
    K.cut(t, 0.015, 0.0).put(tin(H.b[:ns(f - t)], 300, 4200) * db(-8.5), t); K.put(L.stamp(9, 1.2), c['stamp'][1], -8, -0.1).put(L.shutter(3), f, -8).put(L.beep(1000, SH['photo1'] - c['signal lost'][0]), c['signal lost'][0], -23)
    # Lucky looks at the last picture. For the first time the coin stops
    t = SH['photo1']; K.cut(t, 0.01, 0.0).put(L.mains(4.7, buzz=0.15), t, rms=-49).put(L.sheet(0.4, 7), c['paper'][0], -19, 0.1); [K.put(L.clink(2500 + 170 * (i % 4), 0.14, 0.03), c['knuckles'][0] + 0.16 * i, -20 - (i % 2), -0.35 + 0.06 * i) for i in range(10) if c['knuckles'][0] + 0.16 * i < c['coin stops'][0] - 0.05]
    K.put(X.swing(0.5, 29, 260, 1300, 0.3), c['whoosh soft'][0], -23).put(L.clink(1900, 0.3, 0.07), c['coin stops'][0], -16, 0.1).put(L.sheet(0.3, 9), c['paper'][1], -18).put(lay(0.6, (0, L.pslap(5), 1), (0, X.punch(0.6, 15, 0.8), 0.7)), c['slap'][0], -5.5)
    t = c['receiver'][0]; K.put(lay(0.5, (0, L.clunk(420, 0.4, 5), 1), (0.03, L.clink(1480, 0.4, 0.12), 0.35), (0.12, L.clunk(340, 0.3, 7), 0.6)), t, -12, 0.2).put(bp(L.beep(425, 0.75) + 0.3 * L.beep(850, 0.75), 300, 3400), c['dial tone'][0], -29, 0.2).put(L.cam_whirr(0.62, 7, 17), c['tape runs'][0], -21, 0.3).put(L.beep(1400, 0.06), c['tape runs'][0], -29, 0.3)
    # the roof
    t = SH['roof']; z = SH['inside']; K.cut(t, 0.015, 0.0).put(X.wind(2.6, 31, 520, 0.8), t, rms=-27); K.put(lay(0.8, (0, bp(noise(0.5, 21), 700, 5200) * np.hanning(ns(0.5)) ** 0.7, 1), (0, L.grit(0.5, 60, (600, 4200), 23, 1.0), 0.8), (0.46, L.clang(620, 0.3, 0.05, 9), 0.4)), c['shovel scrape'][0], -10, -0.35)
    [K.put(np.stack([bp(L.breathy(0.62, 800, 1900, 5 + i, 0.55), 300, 2400)] * 2, 1), b, -17, -0.3) for i, b in enumerate(c['mask breath'])]; K.put(X.swing(0.34, 33, 300, 1500, 0.6), c['heave'][0] + 0.1, -16, -0.1).put(X.cloth(0.4, 39), c['heave'][0], -20, -0.3); t = c['stone falls far'][0]; K.put(far(lay(1.4, (0, X.punch(1.1, 17, 0.6), 1), (0.05, L.grit(1.0, 30, (300, 1800), 25, 1.4), 0.4)), 900, 1), t, -17, 0.4)
    # they build
    t = SH['tomb']; K.cut(t, 0.25, 0.25).put(X.wind(1.9, 33, 380), t, rms=-41).put(L.motor(1.9, 38, 5, 0, 6), t, rms=-41); [K.put(reverb(Z.creak(0.9, 23 + i, 8, 15, 0.7), 2.0, 0.3), b, -23, 0.5 * (-1) ** i) for i, b in enumerate(c['crane'])]; K.put(S.zap(0.5, 5), c['welding'][0], -29, -0.4); [K.put(reverb(far(L.clang(196 + 30 * (i % 3), 0.8, 0.12, i), 1500, 1), 2.2, 0.35), t + 0.35 + 0.31 * i, -27 - 2 * (i % 2), 0.6 * np.sin(i * 2.2)) for i in range(5)]
    # inside: he hears them, and thinks nothing of it
    t = SH['inside']; K.cut(t, 0.03, 0.0).put(Z.hum(6.4), t, -39).put(L.drip(13), t + 0.7, -27, 0.5)
    for i, b in enumerate(c['hammer far']): [K.put(reverb(far(L.clang(172, 1.0, 0.2, 5), 520), 2.4, 0.4), b + 0.27 * k, -15 - 3 * k - i, 0.3) for k in range(3)]
    K.put(L.vox(0.3, ((0, 190), (1, 290)), 'm' if 'm' in L.VOW else 'u', s=5, breath=0.2, a=0.05, r=0.1), c['whoop'][2], -23, -0.1)
    # the last piece of sky
    a, z = c['plate slides'][0], c['plate shut'][0]; d = z - a; e = np.linspace(0.35, 1, ns(d))[:, None]; K.put(stereo(lay(d, (0, Z.creak(d, 25, 6, 15, 0.42)[:ns(d)], 0.8), (0, L.grit(d, 150, (180, 1300), 27, 1.0), 0.8), (0, X.quake(d, 23), 0.5)))[:ns(d)] * e, a, -9).put(X.wind(d, 35, 560) * np.linspace(1, 0.1, ns(d))[:, None], a, rms=-36)
    K.cut(z - 0.07, 0.015).put(Z.thick(reverb(lay(3.2, (0, X.boom2(2.6, 15, 1.2, 0.8), 1), (0, X.punch(1.9, 19, 0.45), 1), (0, Z.lid_bell(2.8, 61, 7, 1.0), 0.5), (0.02, L.grit(1.6, 50, (240, 1600), 29, 1.6), 0.25)), 2.6, 0.25), 4, 0.6), z, -1.5)
    t = c['dark falls'][0]; K.cut(t + 0.35, 0.5, 0.12).put(L.breath(0.8, True, 7), c['breath'][0] - 0.1, -22).pops(c['chalk pop'][0], 8, 0.035, -17, 330, 26, 0.0, 101).put(room(X.punch(1.1, 21, 0.5, 0.3), 0.3, 2.0), c['chalk pop'][0] + 0.32, -12)
    # the Elephant's Foot: three minutes, and he yawns
    t = SH['foot1']; K.cut(t, 0.03, 0.0).put(X.quake(1.9, 25), t, -16).put(Z.fire(7.5, 21), t, rms=-39).put(L.crackle(1.6, 40, (500, 3200), 31), c['embers'][0], -25, 0.2).put(L.bubble(1.6, 9, 5) * 0.8, t + 0.3, -25, 0.1); [K.put(X.chalk(0.13 + 0.05 * (i % 3)), c['chalk'][3] + 0.125 * i, -17 - (i % 2), 0.5 * np.sin(i * 1.4)) for i in range(7)]
    t = c['stomp'][0]; K.cut(t - 0.03, 0.02, 0.3).put(Z.thick(L.foot('giant', 5), 2.5), t, -3.5).put(trumpet(3), t + 0.12, -19, -0.4)
    a, z = c['clock runs'][0], c['clock rings'][0]; K.put(X.chalk(0.3), c['chalk clock'][0], -18, 0.4); u, k = a, 0
    while u < z - 0.02: K.put(L.tick(3 + k % 2, 1.0 + 0.4 * (u - a) / (z - a)), u, -18, 0.4); u += 0.13 - 0.085 * (u - a) / (z - a); k += 1
    K.put(L.yawn(1.25, 5, 165), c['yawn'][0], -12, -0.2).put(room(L.rep(lambda i: L.bell(1760, 0.3, tau=0.12), [0.052 * i for i in range(9)], 0.9), 0.1, 0.8), z, -14, 0.4); K.cut(SH['foot4'], 0.05, 0.4); [K.put(X.chalk(0.2), c['chalk'][4] + 0.2 * i, -20, 0.3) for i in range(3)]; K.put(L.snore(1.5, 5), c['snore'][0], -14, 0.1)
    # the lid
    t = c['steel groan'][0]; K.cut(SH['lid1'], 0.03, 0.0).put(Z.creak(1.8, 27, 5, 12, 0.4), t, -11).put(Z.lid_bell(2.4, 61, 9, 0.9), t, -17).pops(c['chalk pop'][1], 9, 0.03, -17, 300, 30, 0.2, 111).put(room(X.punch(1.2, 23, 0.5, 0.4), 0.25, 1.8), c['chalk pop'][1] + 0.33, -11)
    own = (lay(0.3, (0, S.slap(), 1), (0, S.pat(3), 0.6)), lay(0.4, (0, X.cloth(0.2, 41), 0.6), (0, L.knock(120, 0.2, 0.03, 3), 1)), lay(0.7, (0, S.slap(), 0.7), (0.02, effort(0.42, 9, 145), 0.8)), lay(0.4, (0, S.bonk(), 1), (0, L.knock(380, 0.1, 0.015, 5), 0.6)))      # what he pushes with; the rest is the same four times: a blow, the lid's own note, the same dust
    for i, n in enumerate(('push palm', 'push shoulder', 'push both', 'push head')): a = c[n][0]; K.cut(a - 0.06, 0.02, 0.1).put(X.swing(0.18, 35 + i, 500, 1800, 0.3), a - 0.17, -21).put(lay(1.1, (0, X.punch(1.2, 25, 0.55, 0.5), 1), (0, Z.lid_bell(1.0, 61, 11, 0.5), 0.6), (0.03, L.grit(0.45, 24, (500, 3200), 33, 1.4), 0.25)), a, -5).put(own[i], a, -11 - (i == 1), 0.1)
    t = SH['stays']; K.cut(t, 0.05, 0.1).put(S.fwump(7), c['sits down'][0], -16).put(X.pant(0.6, 95), t + 0.3, -26).put(lay(0.3, (0, L.knock(720, 0.09, 0.011, 7), 1), (0, S.bonk(), 0.35)), c['pebble tok'][0], -8).put(L.grit(0.3, 5, (900, 3600), 37, 1.0), c['pebbles'][1], -24, 0.3)
    # ten percent: he fills up; one click in two seconds has the room to itself
    t = SH['april']; K.cut(t, 0.03, 0.0).put(Z.hum(6.6), t, -37); [K.put(X.chalk(0.16), c['chalk'][-1] + 0.13 * i, -18, 0.3 * (-1) ** i) for i in range(5)]; K.pops(c['chalk pop'][2], 5, 0.04, -17, 420, 40, -0.4, 121); t = c['fill'][0]; K.put(Z.fill(1.0, 7), t, -14).pops(t + 0.12, 3, 0.05, -17, 520, 90, 0.4, 131).put(Z.aura(5.6, 7, 75) * np.linspace(0.3, 1, ns(5.6))[:, None], t, -27)
    K.put(lay(0.9, (0, L.pour(0.6, 5), 0.6), (0.1, L.bubble(0.7, 14, 7), 0.8)), c['slosh'][0], -19, 0.1).put(X.swing(0.5, 37, 300, 1600, 0.3), c['whoosh soft'][1], -22).put(X.shimmer(2.0, 74), c['vein sings'][0], -21); [K.put(room(lay(0.2, (0, Z.click(11), 1), (0, L.knock(900, 0.04, 0.006, 3), 0.3)), 0.12, 0.9), a, -8.5, 0.05) for a in c['geiger one']]
    t = c['match out'][0]; K.cut(t, 0.03, 0.12).put(lay(0.5, (0, L.hiss(0.36, (900, 6000), 0.01, 0.3, 9), 1), (0, np.sin(glide(880, 210, 0.3, 0.6)) * L.env(0.3, 0.01, 0.2), 0.4)), t, -16); K.cut(SH['knock3'] - 0.05, 0.04, 0.0)
    # one more time
    t = c['knock wall'][0]; K.put(Z.hum(2.1), SH['knock3'], -37).put(two(concrete, s=5), t, -4.5, 0.2).put(lay(1.0, (0, L.grit(0.8, 44, (180, 1500), 41, 1.0), 1), (0, X.groan(0.8, 31, 10, 18), 0.6)), c['stone moves'][0], -12, 0.4).put(X.shimmer(0.9, 74), c['stone moves'][0] + 0.05, -25, 0.4)
    # outside
    a, z = SH['out1'], c['cork'][0]; K.cut(a, 0.03, 0.0).put(X.wind(DUR - a, 39, 400, 0.6), a, rms=-42).put(Z.crickets(z - a, 15), a, rms=-37).put(far(two(concrete, s=5), 420), c['knock muffled'][0], -15, -0.1)
    t, b = c['stone moves'][1], c['block lands'][0]; K.put(lay(0.4, (0, L.grit(0.24, 26, (200, 1700), 43, 1.0), 1), (0, X.groan(0.24, 33, 20, 50), 0.6)), t, -10).cut(z, 0.01, 0.12).put(lay(0.5, (0, np.sin(glide(170, 640, 0.07, 0.6)) * L.env(0.07, 0.002, 0.02), 1), (0.045, X.pop(300, 9), 0.9), (0.05, X.punch(0.6, 27, 0.9), 0.5)), z, -5).put(Z.thick(lay(1.6, (0, X.punch(1.6, 29, 0.45), 1), (0, X.boom2(1.2, 17, 0.7, 0.3), 0.6), (0.04, L.grit(0.8, 34, (240, 2000), 45, 1.5), 0.3)), 3), b, -5, 0.35)
    t = SH['out3']; K.cut(t, 0.25, 0.3).put(X.cloth(0.5, 43), c['cloth'][2], -22).put(L.foot('slip', 5), c['step grass'][0], -19, 0.1).put(L.foot('slip', 7), c['step grass'][0] + 0.34, -21, 0.05).put(L.breath(0.95, True, 9), c['night breath'][0], -17).put(hoot(3), c['owl'][0], -25, 0.7)
    t, z = c['stone moves'][2], c['stone home'][0]; K.put(lay(z - t + 0.1, (0, L.grit(z - t, 50, (180, 1500), 47, 1.0), 1), (0, X.groan(z - t, 35, 12, 24), 0.5)), t, -13, -0.1).put(room(lay(0.9, (0, X.punch(1.0, 31, 0.55, 0.4), 1), (0, L.knock(120, 0.2, 0.04, 9), 0.7)), 0.15, 1.2), z, -8, -0.1); [K.put(lay(0.3, (0, S.pat(13), 1), (0, L.knock(300, 0.08, 0.012, 11), 0.35)), a, -14, -0.1) for a in c['pat']]
    K.put(L.foot('slip', 9), c['step grass'][1], -21).put(L.foot('slip', 11), c['step grass'][1] + 0.18, -23).put(Z.crickets(DUR - c['crickets'][0], 17), c['crickets'][0], rms=-36)


class Track_:                                                                  # a small track of its own: what the robot hears
    def __init__(self, d): self.b = np.zeros((ns(d) + SR * 2, 2))
    def put(self, x, t, level=None, p=None, rms=None):
        x = np.asarray(x, float); x = pan(x if x.ndim == 1 else x.mean(1), p) if p is not None else stereo(x)
        if level is not None: x = norm(x, db(level))
        if rms is not None: x = x * (db(rms) / S.rms(x))
        i = ns(max(0, t)); n = min(len(x), len(self.b) - i); self.b[i:i + n] += x[:n]; return self


def sfx(): K = D.track(); sfx_tails(K); sfx_wall(K); K.cut(DUR - 0.06, 0.05); return K.b[:N]


# ---- music --------------------------------------------------------------------------------------------------------------------------------------------------------
CALL = [(62, 1), (69, 1.5), (70, .5), (69, 1), (65, 1), (67, .5), (69, .5), (62, 2), (70, 1), (74, 1.5), (72, .5), (70, 1), (69, 1), (67, .5), (65, .5), (69, 2)]      # the tune of the Zone (chapter 0)
WAY = [(38, 'm'), (34, 'M'), (31, 'm'), (41, 'M')]
# the waltz: sixteen bars. On the radio it is a dance, in the music box it is hers
WALTZ = [(74, 1.5), (76, .5), (77, 1), (81, 2), (77, 1), (79, 1.5), (77, .5), (76, 1), (74, 2), (69, 1), (70, 1.5), (72, .5), (74, 1), (77, 2), (74, 1), (76, 1.5), (74, .5), (73, 1), (69, 3),
         (74, 1.5), (76, .5), (77, 1), (81, 2), (82, 1), (82, 1.5), (81, .5), (79, 1), (77, 2), (74, 1), (76, 1), (73, 1), (76, 1), (79, 1), (76, 1), (73, 1), (74, 3), (74, 2), (None, 1)]
STEPS = ((38, 'm'), (38, 'm'), (31, 'm'), (38, 'm'), (34, 'M'), (41, 'M'), (33, '7'), (33, '7'), (38, 'm'), (38, '7'), (31, 'm'), (38, 'm'), (33, '7'), (33, '7'), (38, 'm'), (38, 'm'))
RIFF = (38, None, 38, 41, 43, 44, 43, 41)                                      # what the four of them have in common
def glass(n, d, a=0.12): f = M.f_(n); t = T(d); v = 1 + 0.003 * np.sin(2 * np.pi * 4.3 * t); p = 2 * np.pi * np.cumsum(f * v) / SR; return (np.sin(p) + 0.18 * np.sin(2 * p) + 0.08 * np.sin(3.01 * p)) * np.minimum(1, t / a) * np.clip((d - t) / min(0.35, d / 2), 0, 1)      # a finger on the rim of a glass


def music_tails():
    A, Zz = SH['run'], END['back2door']; R = M.Band(A, Zz + 0.1); c = C2
    # out of the corridor
    z = SH['bolts0']; p = z / 8; R.hit(0, 0.9, (38, 50, 57, 62), 1).chase(0, z, 60 / p, 0.9, seed=3); R.add(Z.beat(z, p / 4, 3), 0, 0.3); R.cut(z, 0.02, 0.12); R.hit(z, 0.7, (38, 45, 50, 56), 2); R.timproll(z, SH['lucky1'], 38, 0.12, 0.5); R.cut(SH['lucky1'] - 0.02, 0.02)
    # the four: one riff. A card table
    def riff(a, z, n, play, g=1.0):
        p = (z - a) / n
        for i in range(n):
            m = RIFF[i % 8]
            if m: play(m, a + i * p, p, i, g)
        return p
    a, z = SH['lucky1'], SH['doctor1']; p = riff(a, z, 16, lambda m, t, p, i, g: R.add(M.upright(m), t, 0.42 if i % 4 == 0 else 0.32))
    for i in range(16):
        t = a + i * p; R.add(M.kit('hat'), t + (0.03 if i % 2 else 0), 0.075 if i % 2 else 0.05, -0.25)
        if i % 4 == 2: R.add(M.kit('snap'), t, 0.24, 0.2)
        if i % 8 in (0, 5): R.add(lp(M.kit('kick'), 1500), t, 0.36)
    [R.add(M.epiano(n, 1.0), a + b * p, 0.055, 0.35) for b, n in ((3, 65), (5, 69), (7, 68), (11, 65), (13, 72), (14, 70), (15, 69))]; [R.stab(a + b * p, (62, 65, 68, 72), 0.05, 0.16, 0.06, 2600) for b in (6, 14)]
    # a clock
    a, z = SH['doctor1'], SH['colonel1']; p = riff(a, z, 16, lambda m, t, p, i, g: R.add(M.pizz(m + 12, 0.35, 41), t, 0.26).add(M.harpsi(m + 24, 0.4), t, 0.06, 0.2))
    [R.add(M.kit('rim'), a + i * p / 2, 0.07 if i % 2 else 0.04, 0.4 * (-1) ** i) for i in range(32)]; [R.add(M.harpsi(n, 0.5), a + i * p, 0.075, 0.3 * np.sin(i)) for i, n in enumerate((74, 73, 74, 77, 79, 80, 79, 77, 74, 73, 70, 68, 69, 70, 73, 76))]; [R.add(M.upright(38 if i % 2 == 0 else 33), a + 4 * i * p, 0.26) for i in range(4)]
    # an ear at the wall: the same bass from the next room
    a, z = SH['colonel1'], SH['latch1']; W = M.Band(a, z); q = c['burst in'][0]; p = (z - a) / 12
    for i in range(12):
        m = RIFF[i % 8]
        if m: W.add(M.upright(m), a + i * p, 0.8).add(M.tuba(m, 0.2), a + i * p, 0.3)
    y = far(W.b, 300); R.add(y, a, 0.8); R.trem(a, q, 0.012, (81, 82), 6, up=1.5); R.cut(q - 0.03, 0.02, 0.0); R.stab(q, (50, 56, 62), 0.1, 0.4, 0.14, 2200)
    # an anvil
    a, z = SH['latch1'], c['door shut'][0]; n = 4; p = (z - a) / 4
    for i, m in enumerate((26, 26, 29, 32)): R.add(M.chug(m + 12, 0.34, 0.16), a + i * p, 0.16, -0.4).add(M.chug(m + 12, 0.34, 0.15, 3000), a + i * p + 0.006, 0.16, 0.4).add(M.eight08(m + 12, 0.4), a + i * p, 0.26).add(L.clang(311 + 7 * i, 0.5, 0.09, i), a + i * p, 0.16, 0.25).add(M.kit('kick'), a + i * p, 0.6)
    [R.add(S.snare(70 + i), a + (i + 0.5) * p, 0.26) for i in range(4)]; R.cut(z - 0.02, 0.015); R.hit(z, 0.7, (26, 38, 45, 50), 4); R.low(z + 0.4, SH['valve1'], 0.06, 0.5, 0.05); R.cut(SH['valve1'], 0.03)
    # one valve is open: a floor that is too low, a clock that closes in
    a, z = SH['valve1'], SH['coin1']; k = c['chalk boom'][0]; R.dread(a, k, 0.9, 0.55); R.ticking(a + 0.3, k, 0.27, 1.6, 0.07); R.trem(word('a021', 5), k, 0.02, (62, 63), 12, up=2.4); R.rise(word('a021', 9), k, 0.45); R.cut(k - 0.04, 0.03); R.hit(k, 0.7, (27, 39, 51, 57), 5); R.cut(z - 0.05, 0.05)
    # noon: a guitar that trembles, and the first notes of a waltz, whistled
    a, z = SH['coin1'], SH['toss']; p = (z - a) / 8; [R.add(M.twang(n, 1.6), a + i * p / 2, 0.15 if i % 4 else 0.22, 0.3 * np.sin(i)) for i, n in enumerate((38, 45, 50, 53, 50, 45, 50, 53, 34, 41, 46, 50, 45, 49, 52, 55))]
    R.tune(a + 4 * p + 0.05, [(74, 1.0), (76, .4), (77, .8), (81, 1.8)], p, 'whistle', 0.045, z, p=0.3); R.low(a, z, 0.05, 0.6, 0.1)
    t, z = c['coin ring'][0], c['slap'][0]; R.cut(SH['toss'], 0.1, 0.3); R.trem(t, z, 0.026, (69, 70), 13, up=2.2); R.ens((57, 62, 69, 74), t, z, 0.035, 'strings', 0.5, 0.02); R.timproll(t + 0.1, z, 33, 0.06, 0.42); R.cut(z - 0.07, 0.03)
    # he almost looks sorry: four steps down
    for n, w in ((57, 1), (56, 2), (55, 3), (50, 4)): t = word('a023', w); R.add(M.pizz(n, 0.5, 11), t, 0.42, 0.1).add(M.tuba(n - 12, 0.3), t, 0.24)
    t = word('a023', 0); R.add(M.timp(38), t, 0.55); R.low(t, SH['valverun'], 0.05, 0.4, 0.4)
    # back in: the tune of the Zone, and the counter plays along
    a, l, g, z = SH['valverun'], SH['look'], c['sear'][0], c['clank'][0]; p = (l - a) / 4; R.chase(a, l, 60 / p, 0.95, seed=7); R.add(Z.beat(l - a, p / 4, 7), a, 0.3); R.cut(l, 0.03, 0.1); R.trem(l, g, 0.03, (62, 63), 13, up=2.0); R.rise(l, g, 0.45); R.cut(g - 0.05, 0.015)
    p = (z - g) / 8; R.battle(g, z, 60 / p, WAY[:2], CALL, 1.0, fill=False, choir=0.06, mel=0.105, seed=13); R.add(Z.beat(z - g, p / 4, 9), g, 0.3); R.roll(z - 0.8, z, 0.06, 0.45); R.cut(z - 0.05, 0.015); R.hit(z, 0.9, (34, 46, 53, 58, 65), 6)
    # green: three glasses
    a, z = SH['palms'], SH['back']; R.cut(a + 0.15, 0.4, 0.1); R.air(a, z, 0.02, (57, 62, 69), 640, 0.4, 0.1); [R.add(glass(n, z - a - 0.35 - 0.12 * i), a + 0.45 + 0.12 * i, 0.035, 0.3 * (i - 1)) for i, n in enumerate((74, 81, 86))]
    # the door closes
    a, z = SH['back'], c['door shut'][1]; R.cut(a, 0.02, 0.0); R.chase(a, z, 60 / ((z - a) / 4), 0.95, seed=9); R.rise(a + 0.2, z, 0.5); R.roll(a + 0.3, z, 0.06, 0.5); R.cut(z - 0.075, 0.015); R.hit(z, 1.0, (26, 33, 38, 45), 8); R.low(z + 0.2, SH['locks'], 0.07, 0.3, 0.1)
    t = c['twelve bars'][0]; [R.add(S.taiko(0.45 + 0.05 * i, 340 + i), t + 0.062 * i, 0.4) for i in range(11)]; R.cut(t + 0.62, 0.02); R.hit(t + 0.695, 0.55, (26, 38, 45), 9); R.cut(SH['knock1'] + 0.05, 0.3, 0.0)
    # the radio
    R.add(waltz(), 36 * 3 * BEAT - 2 * BEAT, 1.0)
    # two hours later: a piano, a bow. Two knocks have the air to themselves
    a, k, z = SH['slump'], c['two knocks'][0], SH['palm2']; R.add(M.felt(38), a + 0.1, 0.34).add(M.felt(50), a + 0.1, 0.2); R.tune(a + 0.1, [(69, 1), (70, .6), (69, .6), (65, 1.6)], 0.5, 'cello', 0.05, k, p=0.15); R.add(M.felt(34), SH['twice'], 0.32).add(M.felt(46), SH['twice'], 0.2).add(M.felt(65), SH['twice'], 0.1); R.cut(k - 0.12, 0.1, 0.08)
    t = c['palm on steel'][1]; R.add(sum(M.felt(n) for n in (38, 50, 57, 65)), t, 0.16); R.ens((57, 62, 65), t, z + 0.05, 0.02, 'dark', 0.3, 0.2)
    # her music box: the same waltz, in major, at the pace of somebody who is eight
    a, z = c['music box'][0], SH['wheel']; p = 0.41; mel = M.major(WALTZ[:18]); mel = [(n + 0 if n not in (72,) else 73, d) for n, d in mel]; R.tune(a, mel, p, 'box', 0.27, z + 0.4, oct=0); [R.add(M.box(n + 12, 0.9), a + b * p, 0.05, 0.3) for b, n in ((3, 69), (9, 69), (15, 74))]
    ROOTS = (38, 38, 31, 38, 35, 42, 33, 33); [R.add(M.felt(r + 12), a + 3 * p * i, 0.17, -0.2).add(M.box(v, 1.0), a + 3 * p * i + p, 0.05, -0.3).add(M.box(w, 1.0), a + 3 * p * i + 2 * p, 0.05, -0.3) for i, (r, v, w) in enumerate(zip(ROOTS, (66, 69, 67, 66, 66, 69, 64, 67), (69, 74, 71, 69, 71, 73, 67, 73))) if a + 3 * p * i < z - 0.2]
    b = SH['bandage']; R.ens((50, 57, 62), b, SH['circle'], 0.022, 'dark', 0.6, 0.4).ens((49, 57, 64), SH['circle'], SH['promise'], 0.022, 'dark', 0.4, 0.4).ens((47, 59, 62, 66), SH['promise'], z + 0.05, 0.026, 'dark', 0.4, 0.2)
    # the wheel: everything he promised
    a, z = SH['wheel'], SH['back2door']; R.swell(a + 0.02, 0.6, 0.18); R.ens((62, 66, 69, 74, 78), a, z + 0.02, 0.05, 'strings', 0.1, 0.02).ens((38, 50, 57), a, z + 0.02, 0.05, 'dark', 0.1, 0.02).ens((74, 78, 81), a + 0.3, z + 0.02, 0.03, 'a', 0.4, 0.02); [R.add(M.box((74, 78, 81, 86, 90, 86, 81, 78)[k % 8]), a + 0.14 * k, 0.09, 0.5 * np.sin(k * 0.9)) for k in range(16)]; R.add(M.timp(38), a, 0.4); t = c['chime'][0]; [R.add(M.box(n), t + 0.09 * i, 0.16, 0.2) for i, n in enumerate((81, 86, 93))]
    # and the door again
    R.cut(z, 0.012); R.low(z, Zz, 0.05, 0.1, 0.1); R.add(M.felt(26, 2.4), z + 0.02, 0.3).add(M.box(81, 1.6), c['touch'][0] + 0.02, 0.09, 0.2); R.cut(Zz - 0.02, 0.02)
    return R.done(rms=-24, room=(1.4, 0.13))


def waltz():
    """The radio from its first bar to the moment he sits down, as every place hears it: through the door, in the room, on the left of a split picture. Two beats of pick-up in front."""
    a = 36 * 3 * BEAT - 2 * BEAT; z = SH['slump'] + 0.5; W = M.Band(0, z - a); p = BEAT
    W.tune(0, [(69, 1), (73, 1)], p, 'accordion', 0.12, None)
    for i, (r, k) in enumerate(STEPS):
        t = (2 + 3 * i) * p; v = M.voicing(r, k, 57); W.add(M.upright((r + 12 if r < 33 else r) + (7 if i % 2 and k != '7' else 0)), t, 0.5)
        for j in (1, 2): [W.add(M.accordion(n, 0.15), t + j * p, 0.05, -0.2) for n in v]; W.add(M.kit('brush', j), t + j * p, 0.09)
    W.tune(2 * p, WALTZ, p, 'accordion', 0.15, None, 0.93); W.tune(2 * p, [(n, d) for n, d in WALTZ], p, 'cello', 0.05, None, 0.9, -1); y = W.b[:ns(z - a)]
    y = y / S.rms(y) * db(-20); radio = tin(y, 300, 3800) * 0.6; radio = radio / S.rms(radio) * db(-20) + 0.5 * y * db(-6) + 0.004 * np.stack([bp(noise(len(y) / SR, 3 + k), 900, 6000)[:len(y)] for k in range(2)], 1); door = far(y, 340); door = door / S.rms(door) * db(-24)
    P = [(38.0, 'door', -4), (SH['split1'], 'left', -3), (SH['radio'], 'room', -5), (C2['radio louder'][0], 'room', 3.5), (SH['watch'], 'room', 0), (SH['split2'], 'left', 1), (SH['stillk'], 'door', 2.5), (SH['math1'], 'room', 2.5), (SH['hours'], 'door', 0), (SH['slump'] - 0.3, 'door', -7), (z, 'door', -40)]
    tt = a + np.arange(len(y)) / SR; out = np.zeros_like(y)
    for (t0, how, lv), (t1, _, lv1) in zip(P, P[1:] + [(z + 1, 'door', -40)]):
        w = np.clip((tt - t0) / 0.02 + 0.5, 0, 1) * np.clip((t1 - tt) / 0.02 + 0.5, 0, 1); ramp = db(np.where(tt > t1 - 0.5, lv + (lv1 - lv) * np.clip((tt - t1 + 0.5) / 0.5, 0, 1), lv)) if how == 'door' and t0 >= SH['hours'] else db(lv); x = {'door': door, 'room': radio, 'left': radio * np.array([[1.0, 0.25]]) + 0.7 * door * np.array([[0.2, 1.0]])}[how]; out += x * (w * ramp)[:, None]
    return out * 1.5


def music_wall():
    A = SH['nine1']; R = M.Band(A, DUR + 0.2); c = C3
    # day nine: a low string, a finger, and a stomach that has the last word
    for w, n in ((0, 38), (1, 45)): R.add(M.pizz(n, 0.7, 5), word('a033', w), 0.6).add(M.upright(n), word('a033', w), 0.3)
    R.low(A, c['belly'][0], 0.06, 0.6, 0.1); [R.add(M.pizz(n, 0.6, 7), word('a033', w), 0.4) for w, n in ((2, 44), (5, 43), (6, 41), (7, 40), (8, 39))]; R.cut(c['belly'][0] - 0.1, 0.06)
    # a film about nature: a harp, a flute, the most peaceful thing that ever ate a reactor
    a, z = SH['fungus1'], c['turn to him'][0]; p = (z - a) / 18; CH = ((50, 57, 62, 66, 69, 74), (47, 54, 59, 62, 66, 71), (43, 50, 55, 59, 62, 67), (45, 52, 57, 61, 64, 69), (50, 57, 62, 66, 69, 74), (43, 50, 55, 59, 62, 67))
    for i, v in enumerate(CH):
        t = a + 3 * p * i; R.ens(v[1:4], t, min(z, t + 3 * p) + 0.05, 0.028, 'strings', 0.12, 0.15); R.add(M.upright(v[0] - 12), t, 0.3)
        for j in range(6): R.add(S.pluck(M.f_(v[j]), 1.4, 3 + j, 0.45) * decay(1.4, 0.5), t + j * p / 2, 0.16, 0.5 * np.sin(j * 1.1))
    R.tune(a + 0.02, [(78, 1.5), (76, .5), (74, 1), (81, 2), (78, 1), (79, 1), (78, .5), (76, .5), (74, 1), (73, 1.5), (74, .5), (76, 1), (78, 1), (81, 1), (86, 1), (83, 1.5), (81, .5), (79, 1)], p, 'flute', 0.1, z, 0.96, 0, 0.2)
    R.cut(z - 0.02, 0.015); R.add(M.pizz(62, 0.4, 5), z + 0.32, 0.5).add(M.pizz(68, 0.4, 6), z + 0.5, 0.55); R.cut(SH['bite'] - 0.03, 0.03)
    # (you eat the wall: only that)  the dent: somebody looks for who did it
    a, z = SH['dent1'], SH['gauge1']; R.sly(a, z, 140, 0.95, (38, 38, 41, 43), (50, 57, 56, 57, 53, 57, 55, 53)); R.cut(c['fits'][0] - 0.03, 0.02, 0.25); R.cut(z - 0.02, 0.02)
    # the counter wakes up: these are the drums from now on
    a, g, z = c['geiger wakes'][0], SH['gauge3'], END['gauge3']; w = c['note low'][0]; p = (g - a) / 16; R.low(SH['gauge1'], a, 0.05, 0.3, 0.1); R.add(Z.beat(g - a, p, 5, (0, 6, 8, 14), (4, 12)), a, 0.42); [R.add(M.eight08(n, 0.5), a + b * p, 0.4) for b, n in ((0, 38), (6, 38), (8, 41), (14, 37))]; [R.add(M.lead((62, 65, 69, 68)[i % 4], 0.2, 1700), a + (2 * i + 1) * p, 0.07, 0.4 * (-1) ** i) for i in range(8)]
    R.trem(g, w, 0.026, (62, 63), 12, up=2.0); R.rise(g, w, 0.35); R.cut(w - 0.05, 0.02); R.add(M.eight08(26, 1.0), w, 0.75).add(S.horn(38, 0.55, 900, 0.03, 0.2), w, 0.16).add(S.horn(45, 0.55, 900, 0.03, 0.2), w, 0.09); R.cut(z - 0.02, 0.02)
    # a robot with good intentions
    a, z = SH['robot1'], SH['robot2']; p = (z - a) / 12; [R.add(M.lead(n, 0.16, 3000), a + i * p, 0.1, 0.25 * (-1) ** i).add(M.kit('rim'), a + i * p, 0.06) for i, n in enumerate((62, 66, 69, 74, 69, 66, 64, 67, 71, 76, 73, 69))]; [R.add(M.tuba(n, 0.2), a + 3 * i * p, 0.34) for i, n in enumerate((38, 45, 40, 45))]; R.cut(z - 0.01, 0.01)
    # what it sees: a long low nothing, and then somebody
    a, e, w, f = SH['robot2'], c['eyes meet'][0], c['whoosh'][0], c['freeze'][0]; R.low(a, e, 0.09, 0.4, 0.05).ens((57, 58), a, e, 0.03, 'dark', 1.0, 0.05).trem(a + 0.5, e, 0.012, (81, 82), 7, up=2.6); [R.add(M.timp(38), a + 0.7 * i, 0.3) for i in range(5)]; R.cut(e - 0.03, 0.015); R.stab(e, (62, 63, 68, 74), 0.16, 0.6, 0.25, 3600); R.trem(e + 0.05, w, 0.035, (74, 75), 15, up=2.0); R.cut(w - 0.02, 0.015)
    R.hit(c['grab'][0], 0.9, (26, 38, 44, 50), 21); p = 0.1525; [R.add(S.taiko(0.6 + 0.4 * (i % 4 == 0), 360 + i), c['grab'][0] + 0.15 + i * p, 0.6) for i in range(11)]; R.trem(c['grab'][0], f, 0.04, (62, 63, 68), 16, up=1.6); R.rise(c['grab'][0] + 0.3, f, 0.5); R.cut(f - 0.01, 0.008)
    # Lucky's table, slower; it stops with the coin
    a, s, q, r, z = SH['photo1'], c['coin stops'][0], c['slap'][0], SH['phone'], SH['roof']; p = 0.2175
    for i in range(int((s - a) / p)):
        m = RIFF[i % 8]
        if m: R.add(M.upright(m), a + i * p, 0.42)
        R.add(M.kit('hat'), a + i * p, 0.05, -0.25)
        if i % 4 == 2: R.add(M.kit('snap'), a + i * p, 0.2, 0.2)
    R.cut(s, 0.03, 0.0); R.trem(s + 0.1, q, 0.014, (62, 63), 9, up=2.0); R.cut(q - 0.04, 0.02); R.add(M.timp(38), q, 0.8).stab(q, (38, 45, 50), 0.1, 0.5, 0.2, 1500); p = (z - r) / 8
    for i, m in enumerate((38, None, 38, 41, 43, 44, 43, 41)):
        if m: R.add(M.upright(m), r + i * p, 0.42)
        if i % 4 == 2: R.add(M.kit('snap'), r + i * p, 0.2, 0.2)
    R.stab(word('a039', 11), (50, 53, 56, 60), 0.07, 0.3, 0.12, 2400); R.cut(z - 0.02, 0.015)
    # (the roof: nothing)  a choir for thousands of people
    t0 = word('a040', 0); T_ = (t0, word('a040', 4), word('a040', 7), word('a040', 11), SH['sky1'], word('a040', 14), c['plate shut'][0]); V = ((38, 57, 62, 65), (34, 58, 62, 65), (41, 57, 60, 65), (43, 58, 62, 67), (39, 58, 63, 67), (45, 57, 61, 64, 69))
    for k, v in enumerate(V):
        a, z = T_[k], T_[k + 1]; R.ens(v[1:], a, z + 0.1, 0.05 + 0.004 * k, 'a', 0.35 if k == 0 else 0.15, 0.15).ens((v[0], v[0] + 12), a, z + 0.08, 0.05, 'dark', 0.2, 0.15); R.add(M.timp(v[0]), a, 0.34 if k else 0.2)
    R.ens((81, 82), T_[4], T_[6], 0.012, 'strings', 1.6, 0.02, 8); R.tune(T_[0], [(65, T_[1] - T_[0]), (70, T_[2] - T_[1]), (69, T_[3] - T_[2]), (70, T_[4] - T_[3]), (75, T_[5] - T_[4]), (73, T_[6] - T_[5])], 1.0, 'horn', 0.035, None, 0.97); R.cut(T_[6] - 0.07, 0.02)
    # 206 days
    t = c['chalk pop'][0] + 0.32; R.add(M.timp(38), t, 0.6).add(M.felt(38), t, 0.4).add(M.felt(26), t, 0.3); R.low(t, SH['foot1'], 0.04, 0.2, 0.3)
    # an elephant: tuba, what else
    a, z = SH['foot1'], SH['foot3']; p = (z - a) / 12; R.cut(a, 0.03); [R.add(M.tuba(n, 0.3), a + i * p, 0.55 if i % 2 == 0 else 0.34) for i, n in enumerate((38, 45, 33, 45, 38, 45, 33, 44, 38, 45, 26, 33))]; [R.add(S.sawchord(((62, 65, 69), (61, 64, 69))[i // 2 % 2], 0.12, 0.05, 2200), a + (i + 0.5) * p, 0.07) for i in range(12)]
    R.tune(a + p, [(50, 1), (53, .5), (55, .5), (56, 1.5), (55, .5), (53, 1), (50, 1), (49, 1), (50, 1), (53, .5), (56, .5), (57, 1)], p, 'low', 0.13, z, 0.7); R.cut(c['stomp'][0] - 0.04, 0.02, 0.1); R.hit(c['stomp'][0], 0.6, (26, 38, 45), 23); R.cut(z - 0.02, 0.02)
    # three minutes; then his sister's waltz, with somebody snoring under it
    a, z = SH['foot3'], c['clock rings'][0]; p = (z - a) / 12; [R.add(M.pizz(n, 0.3, 21), a + i * p, 0.2 + 0.01 * i, 0.3 * (-1) ** i) for i, n in enumerate((62, 65, 68, 62, 65, 68, 63, 66, 69, 64, 67, 70))]; R.cut(z - 0.02, 0.02); a, z = c['lullaby'][0], SH['lid1']; R.tune(a, M.major(WALTZ[:9]), 0.235, 'box', 0.26, z, oct=0); R.ens((50, 57, 62, 66), a, z, 0.02, 'dark', 0.3, 0.2); R.cut(z - 0.02, 0.02)
    # above his head: the lid is a chord nobody lifts. Four blows, four steps up, and down again
    a, z = SH['lid1'], SH['push1']; R.add(M.timp(38), a + 0.05, 0.6).ens((26, 38), a, z, 0.06, 'dark', 0.2, 0.1).ens((38, 45, 50, 56), a, z, 0.05, 'brass', 0.5, 0.1).trem(a + 0.6, z, 0.012, (74, 75), 8, up=1.6); R.cut(z, 0.03)
    for i, (k, v) in enumerate((('push palm', (50, 57, 62)), ('push shoulder', (51, 58, 63)), ('push both', (53, 60, 65)), ('push head', (56, 62, 68)))): t = c[k][0]; e = t + 0.38; R.add(S.taiko(1.0, 9), t, 0.9).add(M.eight08(38, 0.5), t, 0.4); R.ens(v, t, e, 0.07, 'brass', 0.01, 0.12).ens(tuple(n + 12 for n in v), t, e, 0.05, 'a', 0.01, 0.12); R.add(M.kit('rim'), t - 0.2, 0.12)
    t = c['pebble tok'][0]; R.cut(SH['stays'] + 0.05, 0.1); R.add(M.pizz(45, 0.5, 5), t + 0.3, 0.5).add(M.pizz(38, 0.6, 6), t + 0.5, 0.55)
    # April: it rises in him like water in a glass
    a, f, v, z = SH['april'], c['fill'][0], SH['vein1'], c['match out'][0]; R.air(a, z, 0.02, (57, 62, 69), 700, 0.5, 0.1); [R.add(M.box(n), word('a043', 0) + 0.11 * i, 0.16, 0.2 * i) for i, n in enumerate((74, 81, 86))]; [R.add(M.box((62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88)[i % 12]), f + 0.085 * i, 0.07 + 0.006 * i, 0.5 * np.sin(i)) for i in range(12)]; R.ens((50, 57, 62, 66), f, v, 0.035, 'strings', 0.6, 0.2).ens((62, 69, 74), f + 0.5, v, 0.026, 'a', 0.6, 0.2)
    p = (z - v) / 7; t = v
    for n, d in ((62, 1), (69, 1.5), (70, .5), (69, 1), (65, 1), (67, .5), (69, 1.5)): R.add(glass(n + 12, d * p + 0.3), t, 0.085, 0.2).add(glass(n, d * p + 0.3), t, 0.04, -0.2); t += d * p      # the tune of the Zone, on glass: it is in his hand now
    R.low(v, z, 0.05, 0.5, 0.05); R.cut(z, 0.05, 0.0)
    # the wall opens; almost nothing: whoever wants to hear a tune has to listen
    k = c['knock wall'][0]; R.low(SH['knock3'], k - 0.05, 0.04, 0.3, 0.1); t = c['stone moves'][0]; R.ens((69, 74, 81), t, SH['out1'], 0.03, 'strings', 0.5, 0.02, 8); [R.add(glass(n, 0.8), t + 0.12 * i, 0.03, 0.3) for i, n in enumerate((81, 86))]; R.cut(SH['out1'], 0.02)
    R.air(SH['out1'], c['stone moves'][1], 0.012, (50, 57, 64), 520, 0.6, 0.1); R.add(M.felt(50), SH['out1'] + 0.15, 0.16).add(M.felt(57), SH['out1'] + 0.55, 0.12, 0.2); R.cut(c['stone moves'][1], 0.05)
    t = SH['out3']; [R.add(M.felt(n), t + 0.45 + 0.42 * i, 0.16 - 0.02 * i, 0.2 * (-1) ** i) for i, n in enumerate((62, 69, 76))]; t = SH['out4'] + 1.4; R.add(M.felt(38), t, 0.2).add(M.felt(50), t, 0.12).add(M.box(74, 1.6), t + 0.1, 0.07, 0.2).add(M.box(81, 1.6), t + 0.35, 0.05, -0.2)
    return R.done(rms=-24, room=(1.6, 0.16))


def music():
    M.tune(300.0); y = np.zeros((N + SR * 6, 2))
    for t, x in ((0, music_tails()), (SH['nine1'], music_wall())): i = ns(t); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]
    # where there is nothing, there is no hall either
    for a, z in ((C2['slap'][0] - 0.07, C2['slap'][0]), (C2['door shut'][1] - 0.075, C2['door shut'][1]), (SH['bite'] + 0.02, SH['dent1']), (C3['freeze'][0], SH['photo1']), (SH['roof'] + 0.02, VO['a040']), (C3['plate shut'][0] - 0.07, C3['chalk pop'][0] + 0.3)): i, k, j = ns(a), ns(0.03), ns(z); y[i:i + k] *= np.linspace(1, 0, k)[:, None]; y[i + k:j] = 0
    return y[:N]


# ---- the desk -----------------------------------------------------------------------------------------------------------------------------------------------------
RIDE = dict(doctor1=3, doctor2=4, colonel1=-1, colonel2=-2, coin1=8, coin2=8, coin3=7, toss=3, sorry=6, look=4, palms=6, split1=4, radio=2, watch=2, write=2, split2=2, stillk=3, hours=4, vera=3, wallsplit=2, bandage=1, circle=2, promise=2,
            nine2=5, nine3=5, fungus1=3, fungus2=3, fungus3=4, feed=4, fungus4=4, dent1=2, dent2=2, dent3=8, robot1=7, robot2=2, robot3=2, photo2=2, foot1=5, foot2=4, foot3=12, foot4=2, stays=4, april=4, filling=2, vein1=6, vein2=8, knock3=9, out1=1, out2=3, out3=1)
def ride():                                                                    # the hand on the music's fader: dB for every shot, moved on the cut
    P = [(0, RIDE.get(next(iter(SH)), 0))]
    for (a, t0), (b, t1) in zip(list(SH.items()), list(SH.items())[1:]): P += [(t1 - 0.03, RIDE.get(a, 0)), (t1 + 0.03, RIDE.get(b, 0))]
    return db(np.interp(np.arange(N) / SR, [t for t, _ in P], [g for _, g in P]))[:, None]
def main():
    want = [a for a in sys.argv[1:] if a in ('voice', 'sfx', 'music')] or ['voice', 'sfx', 'music']; P = {}; bunker = lambda x: reverb(x, 0.7, 0.09)
    for n, f in (('voice', lambda: D.voice(touch={'a022b': bunker, 'a029': bunker})), ('sfx', sfx), ('music', music)):
        p = B / f'stem2_{n}.npy'
        if n in want or not p.exists() or np.load(p, mmap_mode='r').shape[0] != N: np.save(p, f().astype(np.float32))
        P[n] = np.load(p).astype(float)
    D.mix(P, ride(), 'mix_2-3.wav', '--table' in sys.argv)


if __name__ == '__main__': main()
