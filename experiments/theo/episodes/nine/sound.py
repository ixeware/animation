#!/usr/bin/env python3
"""The sound of "Nine", laid on the cues of the picture (build/nine/cues.json, `node render.mjs --ep nine --cues`).

    python3 episodes/nine/sound.py                 -> build/nine/mix.wav (+ voice.wav, sfx.wav, music.wav)
    python3 episodes/nine/sound.py sfx music       -> makes only these stems again, then mixes (the others are taken from the last run)

The scheme: a blow = air + a body + a sub that falls; thin music under the voice; before the great blow everything is cut to ticks,
the air runs in, a hole of nothing, the bang; after it a ring in the ears and nothing at all until he speaks.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal

HERE = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(HERE / 'tools'))
import sound as S, mk_sfx as X
from sound import SR, T, db, decay, fade, glide, hp, lp, bp, mtof, noise, norm, ns, pan, reverb, rng, saw, stereo

B = HERE / 'build' / 'nine'; INFO = json.loads((B / 'cues.json').read_text()); DUR = INFO['duration']; N = ns(DUR)
SH = {s['name']: s['t0'] for s in INFO['shots']}; END = {s['name']: s['t1'] for s in INFO['shots']}; LINES = json.loads((HERE / 'episodes/nine/timings.json').read_text())['lines']
CUE = {}; VO = {}
for c in INFO['cues']: (VO.__setitem__(c['id'], c['t']) if c['name'] == 'voice' else CUE.setdefault(c['name'], []).append(c['t']))
word = lambda i, k: VO[i] + LINES[i]['words'][k][1]                        # when a word begins, in the film


class Track:                                                                # sounds are laid in the order of time; cut() ends all that still rings
    def __init__(self): self.b = np.zeros((N + SR * 4, 2)); self.last = 0.0
    def put(self, x, t, level=None, rms=None, p=None, g=1.0):
        x = np.asarray(x, dtype=float)
        if p is not None: x = pan(x if x.ndim == 1 else x.mean(1), p)
        x = stereo(x)
        if level is not None: x = norm(x, db(level))
        if rms is not None: x = x * (db(rms) / S.rms(x))
        i = ns(max(0, t)); n = min(len(x), len(self.b) - i); self.b[i:i + n] += x[:n] * g; return self
    def cut(self, t, f=0.03, to=0.0): i = ns(t); k = ns(f); self.b[i:i + k] *= np.linspace(1, to, k)[:, None]; self.b[i + k:] *= to; return self


# ---- the voices -------------------------------------------------------------------------------------------------------------------------
def load(p, af=None): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), *(['-af', af] if af else []), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def lower(st): k = 2 ** (-st / 12); return f'aresample={SR},asetrate={int(SR * k)},aresample={SR},atempo={1 / k:.5f}'
def speech(x): a = np.abs(x); return S.rms(x[a > np.max(a) * 0.06])
def squeeze(x, k): p = np.max(np.abs(x)); return np.tanh(x / p * k) / np.tanh(k) * p
def voice():
    out = np.zeros((N + SR * 4, 2))
    for i, t in VO.items():
        big = i[0] == 'g'; x = load(B / 'voice' / f'{i}.wav', lower(3.2) if big else None); x = hp(x, 75); x = S.shelf(x, 6500, -3.0); x = squeeze(x, 1.6 if i[0] == 'n' else 2.2); x = x * (db({'n': -19, 'g': -16.5, 'c': -19.5}[i[0]] - (1.5 if i == 'g02' else 0)) / speech(x))
        y = stereo(x) if i[0] == 'n' else reverb(x, 1.3, 0.2 if big else 0.26); n0 = ns(t); out[n0:n0 + len(y)] += y[:len(out) - n0]
    # his cry, thrown with the first blow and broken off by it
    x = load(B / 'voice' / 'g03.wav', lower(3.2)); x = squeeze(hp(x, 75), 2.4)[ns(0.1):ns(0.1) + ns(CUE['hit'][0] + 0.02)]; x = fade(x * db(-13.5) / speech(x), 0.015, 0.025); y = reverb(x, 1.2, 0.18); out[:len(y)] += y; return out[:N]


# ---- effects ------------------------------------------------------------------------------------------------------------------------------
def sfx():
    K = Track(); hall = lambda x, m=0.16: reverb(x, 1.1, m); r = rng(5)
    # the first blow: a room that roars, an arm, the hit, the ears
    h0 = CUE['hit'][0]; K.put(S.cheer(h0 + 0.3), 0, rms=-24).put(X.swing(h0 + 0.02, 31, 300, 3600, 0.9), 0, -9).cut(h0, 0.012)
    K.put(X.punch(1.5, 3, 0.9), h0, -1.5).put(X.boom2(2.4, 11, 1.0, 0.9), h0, -5).put(X.ringing(1.5, 2300), h0 + 0.12, -31).put(hall(X.ooh(1.0, 113)), h0 + 0.34, -21).put(X.swing(0.7, 35, 1400, 240, 0.5), SH['cheek'], -17); K.put(S.heart(), h0 + 0.95, -17)
    # the truck on paper
    t = CUE['paper'][0]; K.cut(t, 0.02, 0.12).put(S.paper(), t, -16).put(X.punch(0.8, 6, 1.1), t + 0.02, -8).put(X.groan(0.3, 47, 40, 90), t + 0.03, -17).put(S.crash(), t + 0.03, -13).put(X.pop(820), t + 0.18, -19); [K.put(X.pop(500 + 60 * i, 80 + i), t + 0.3 + 0.05 * i, -27) for i in range(4)]
    # the air behind him tears up the floor
    t = SH['wave']; K.cut(t, 0.02, 0.1).put(X.boom2(1.9, 17, 0.9, 0.5), t, -8).put(X.woodcrash(1.5, 43, 40, 0.6), t + 0.03, -11).put(X.swing(0.8, 39, 2600, 300, 0.8), t, -16).put(hall(X.ooh(1.1, 115, up=0.2)), t + 0.25, -22).put(S.steam(1.3), t + 0.35, -30)
    # hands in pockets; the fist is still there
    t = SH['pocket']; K.cut(t, 0.06, 0.15).put(X.swing(0.24, 40, 900, 2600, 0.1), t - 0.04, -23).put(X.cloth(0.3), t + 0.16, -24).put(X.cloth(0.22, 60), t + 0.62, -27).put(X.swing(0.34, 44, 480, 2300, 0.35), t + 0.34, -18); t = SH['bored']; K.put(S.murmur(SH['near'] - t), t, rms=-41).put(X.swing(0.25, 41, 700, 2200, 0.1), t - 0.05, -25).put(X.leather(0.5), t + 0.12, -27).put(X.pop(420, 9), t + 0.45, -25).put(X.leather(0.4, 58), t + 0.95, -29)
    t = SH['gsees']; K.put(X.swing(0.24, 42, 700, 2400, 0.1), t - 0.05, -23).put(X.gulp(), t + 0.1, -13).put(X.drip(), t + 0.36, -24, p=-0.3).put(X.drip(80), t + 0.6, -26, p=0.3)
    # into the eye
    t = SH['near']; K.put(X.swing(0.62, 43, 260, 3000, 0.7), t, -17); t = SH['eye']; K.put(S.fwump(), t + 0.05, -24); n = len(CUE['echo'])
    for i, e in enumerate(CUE['echo']): K.put(reverb(lp(X.punch(0.6, 160 + i, 0.8), 900 + 120 * i), 0.7, 0.25), e, -20 + 6 * i / n, p=(-0.35 if i % 2 else 0.35))      # what the eye remembers: the blows behind a wall
    t = CUE['ignite'][0]; K.put(X.shimmer(1.5, 74), t, -16).put(S.flame(0.9), t, -24).put(X.suck(SH['piles'] - t - 0.22), t + 0.22, -13)
    # it piles up: every arrow that sticks is a step higher
    t = SH['piles']; K.cut(t, 0.02, 0.12).put(S.paper(17), t, -16); q = rng(31)
    for i in range(22): K.put(X.pop(360 * 2 ** (i / 13), 90 + i), t + 0.255 + i * 0.072, -17.5 - 2.5 * (i % 2), p=(-0.5 if i % 2 == 0 else 0.5)); K.put(X.swing(0.14, 120 + i, 900, 3000, 0.2), t + 0.13 + i * 0.072, -28)
    a = word('n05', 4); K.put(X.quake(SH['many1'] - a), a, -15).put(X.suck(0.6), SH['many1'] - 0.6, -11).cut(SH['many1'], 0.015)
    # six blows, each a little lower and heavier
    for i, t in enumerate(CUE['hit2'][:6]): K.put(X.swing(0.13, 50 + i, 800, 3800, 0.4), t - 0.09, -14).put(X.punch(1.05 + 0.07 * i, 60 + i, 1.16 - 0.05 * i), t, -5, p=(-0.22, 0.18, 0.0, 0.2, -0.15, 0.0)[i])
    K.put(X.ooh(0.9, 131, up=0.3), CUE['hit2'][1], -23); t = CUE['slam'][0]; K.cut(t, 0.012).put(X.slam(), t, -1.5).put(X.boom2(1.8, 23, 1.0, 0.7), t, -7); t = SH['why']; K.put(X.suck(0.3), t - 0.3, -13).cut(t, 0.02)
    # a champion and his rail
    t = SH['card']; K.put(X.swing(0.26, 44, 500, 2600, 0.4), t - 0.06, -17).put(S.cheer(SH['fun'] - t), t, rms=-34).put(X.flap(), t + 0.4, -19); t = CUE['creak'][0]; K.put(X.groan(0.52, 47, 22, 78), t, -12).put(X.ping(1870), t + 0.48, -14).put(X.punch(0.7, 9, 1.3), t + 0.47, -10).put(S.cheer(1.2, 119), t + 0.45, rms=-31).put(X.ping(3100, 0.7), SH['grin'] + 0.2, -23)
    t = SH['fun']; K.cut(t, 0.02).put(X.swing(0.2, 45, 2400, 500, 0.2), t - 0.05, -22); [K.put(X.pant(0.27, 83 + k), t + 0.2 + 0.571 * k, -20 - (2 if 0 < k < 3 else 0)).put(X.pant(0.22, 93 + k, False), t + 0.48 + 0.571 * k, -25) for k in range(3)]; K.put(X.drip(81), t + 1.2, -21).put(S.heart(), t + 0.05, -18).put(S.heart(), t + 0.75, -18)
    # ribs, jaw, temple
    for i, t in enumerate(CUE['hit2'][6:9]): K.put(X.swing(0.15, 55 + i, 700, 3600, 0.5), t - 0.1, -13).put(hall(X.punch(1.15 + 0.12 * i, 70 + i, 1.02 - 0.07 * i), 0.1), t, -3.5 + 0.5 * i).put(hall(X.ooh(0.6, 140 + i, up=-0.1)), t + 0.1, -20)
    # time stops
    t = CUE['freeze'][0]; K.cut(t, 0.02, 0.2).put(X.timestop(), t, -7).put(S.glass(1.2, 5), t + 0.25, -31); t = SH['stopit']; K.cut(t, 0.03).put(S.murmur(SH['losing'] - t, 119), t, rms=-34).put(X.ooh(1.5, 151, up=0.4), t, -25); t, h = CUE['low'][0], CUE['hammer'][0]; K.cut(t, 0.05, 0.4).put(X.leather(0.6, 64), t + 0.1, -21).put(X.groan(0.5, 49, 26, 44), t + 0.25, -24).put(X.swing(0.22, 57, 300, 3000, 0.7), h - 0.19, -11).cut(h, 0.01).put(X.punch(1.6, 77, 0.7), h, -3.5).put(X.boom2(1.6, 45, 0.9, 0.6), h, -9).put(hall(X.ooh(0.8, 147, up=-0.15)), h + 0.08, -23)
    t = SH['saving']; K.cut(t + 0.1, 0.25, 0.3).put(S.sub(1.6, 66, 24), t, -15).put(X.wind(SH['lift'] - t, 91, 300), t, rms=-40).put(S.heart(), t + 0.75, -17).put(S.heart(), t + 1.55, -16)
    t = CUE['ignite'][1]; K.put(X.suck(0.32), t - 0.32, -20).put(X.shimmer(1.9, 69), t, -16).put(S.flame(1.1, 231), t, -24).put(S.sub(1.0, 52, 34), t, -11)
    # it comes up out of the floor
    a, z = CUE['rumble'][0], CUE['mute'][0]; w = CUE['fist'][0]; K.put(X.quake(z - a) * np.linspace(0.45, 1, ns(z - a))[:, None], a, -14.5).put(S.flame(z - a, 235), a + 0.3, rms=-34).put(X.cloth(0.4, 63), a + 0.3, -23); [K.put(S.heart(), a + 0.5 + 0.86 * k, -16 + k * 0.4) for k in range(6)]
    K.put(X.knuckles(), w, -10).put(X.leather(0.5, 59), w + 0.1, -20).put(S.shing(2100), w + 0.18, -21).put(S.sub(0.7, 60, 30), w + 0.12, -9)
    t = CUE['stomp'][0]; K.put(X.punch(1.7, 81, 0.62), t, -3).put(X.woodcrash(1.0, 47, 30, 0.7), t, -7).put(X.boom2(1.4, 27, 0.9, 0.5), t, -9); t = CUE['dash'][0]; K.put(X.swing(z - t + 0.05, 46, 300, 4600, 1.0), t, -7).put(X.suck(z - t), t, -9).cut(z, 0.01)
    # an inch: nothing but a clock, and his arm
    k = 0
    while z + 0.12 + 0.25 * k < CUE['crunch'][0] - 0.05: K.put(S.tick(), z + 0.12 + 0.25 * k, -25); k += 1
    K.put(X.ringing(1.5, 3100), z, -40).put(S.heart(), z + 0.62, -20); t = CUE['crunch'][0]; c = CUE['cutout'][0]; K.put(X.leather(0.42, 61), t, -14).put(X.knuckles(55), t + 0.02, -17).put(X.groan(0.4, 48, 30, 80), t + 0.04, -20).put(X.suck(c - t), t, -4).cut(c, 0.006).put(X.ping(4186, 0.16), c, -27)
    # the first withdrawal
    b = CUE['boom'][0]; K.cut(b, 0.004).put(X.boom2(4.4, 29, 1.5, 1.15), b, -2).put(X.punch(1.9, 87, 0.78), b, -2).put(X.woodcrash(2.0, 49, 60, 0.6), b + 0.04, -8).put(X.scream(1.1, 127), b + 0.35, -21)
    t = CUE['pass'][0]; K.put(X.flyby(0.66, 33, 0.36), t - 0.12, -5).put(X.scream(1.0, 129), t + 0.02, -19).put(S.paper(21), t + 0.2, -25).put(S.paper(22), t + 0.34, -27)
    t = CUE['wall'][0]; K.cut(t, 0.03, 0.4).put(X.woodcrash(1.7, 51, 70, 1.1, 1.0), t, -4).put(X.boom2(1.9, 31, 1.0, 1.0), t, -7); t = CUE['burst'][0]; K.cut(t - 0.1, 0.05, 0.3).put(X.woodcrash(1.3, 53, 56, 1.1, 0.5), t, -4.5).put(X.boom2(1.6, 37, 1.0, 1.2), t, -8).put(X.flyby(0.5, 34, 0.72, 1100), SH['roofs'] - 0.4, -8)
    a, z = CUE['fly'][0], SH['sky']; K.cut(a, 0.05, 0.3).put(X.rush(z - a + 0.25), a, -14).put(X.flyby(0.5, 35, 0.4, 1300), a, -11).put(X.woodcrash(0.9, 57, 34, 0.7), a + 0.38, -8).put(S.clatter(), a + 0.42, -14).put(S.clatter(193), a + 0.6, -19)
    t = CUE['sky'][0]; K.put(X.wind(1.6, 92, 420), z, rms=-33).put(S.shing(2637, 215), t - 0.04, -10).put(reverb(lp(X.boom2(2.2, 41, 1.2, 0.4).mean(1), 900), 2.2, 0.4), t + 0.06, -7)
    # nobody says a word
    t = CUE['silence'][0]; K.cut(t, 0.12).put(X.ringing(1.9, 1420), t + 0.05, -23).put(X.wind(SH['board'] - t, 93, 380), t, rms=-45).put(S.creak(), t + 0.62, -29, p=0.5).put(X.crack(43, 1200), t + 1.12, -29, p=0.6).put(X.crack(44, 1500), t + 1.3, -34, p=0.4)
    t = CUE['tok'][0]; K.put(X.pop(610, 74), t, -10, p=0.05).put(X.crack(46, 1900), t + 0.01, -22, p=0.05).put(X.crack(47, 1300), t + 0.62, -25, p=0.35).put(X.pop(420, 75), t + 0.63, -24, p=0.35)      # a splinter on a head, then on the floor
    t = SH['board']; K.put(X.chalk(0.17), t + 0.12, -14, p=-0.1).put(X.flap(), t + 0.6, -9).put(S.steam(0.5), t + 0.66, -34)
    # the hole in the sky
    t = SH['togo']; K.put(X.swing(0.3, 47, 500, 2400, 0.4), t - 0.06, -20).put(X.wind(END['reveal'] - t, 94, 470, 0.7), t, rms=-34).put(X.shimmer(1.6, 74), CUE['ignite'][2], -14); t = CUE['finale'][0]; K.put(S.sub(2.0, 58, 26), t, -8).put(X.swing(1.6, 48, 240, 1700, 0.9), t, -15).put(X.ooh(2.6, 161, 26, up=0.25), t + 0.9, -25)
    t = CUE['birds'][0]; K.put(X.wings(2.4, 163), t, -22, p=0.1)      # pigeons leave the roof
    t = END['reveal']; K.cut(t, 0.02).put(X.slam(25), t, -2).put(reverb(X.boom2(1.5, 43, 1.2, 0.5), 1.6, 0.3), t, -6); return K.b[:N]


# ---- music -------------------------------------------------------------------------------------------------------------------------------------
def music():
    M = Track(); b = M.b; add = S.add; tt = T(DUR + 4)
    win = lambda a, z, fi=0.05, fo=0.3: np.clip((tt - a) / fi, 0, 1) * np.clip((z - tt) / fo, 0, 1)
    low = lp(saw(2 * np.pi * mtof(26) * tt) + saw(2 * np.pi * mtof(38) * tt * 1.003), 240); air = lp(sum(saw(2 * np.pi * mtof(n) * tt * (1 + d)) for n in (57, 62, 64) for d in (-0.003, 0.003)), 620)
    stab = lambda t, ch, g=0.1, d=0.35, tau=0.13, f=1900: add(b, S.sawchord(ch, d, tau, f), t, g)
    # 1. the first blow, then a thin line under the voice
    h = CUE['hit'][0]; add(b, S.revcym(h), 0, 0.5); S.roll(b, 0, h, 0.2, 0.6, 400); M.cut(h, 0.01); S.bighit(b, h, 1.25, 0); add(b, low * win(h, SH['truck'], 0.02, 0.4) * 0.09, 0); add(b, air * win(h + 0.4, SH['truck'], 0.6, 0.2) * 0.03, 0)
    # 2. the truck and the wave: a dry pulse
    a, z = SH['truck'], SH['pocket']; p = 60 / 138; S.bassline(b, a, z, p, [38, 38, 41], 0.3); S.drums(b, a, z, p, 3, 0.55, (0, 1.5, 2.5), (2,), 0.35); stab(SH['wave'], (50, 53, 57), 0.09); M.cut(z, 0.05)
    # 3. pockets: a sly walk on plucked strings, three notes louder than the rest
    a, z = SH['pocket'] + 0.04, SH['gsees'] - 0.1; p = 60 / 138
    for i in range(int((z - a) / (p / 2))): n = (50, 57, 62, 57, 53, 57, 65, 57)[i % 8]; add(b, pan(S.pluck(mtof(n), 0.35, 30 + i, 0.3) * decay(0.35, 0.085), 0.3 * (-1) ** i), a + i * p / 2, 0.17 if i % 2 else 0.22)
    for i in range(int((z - a) / p)): add(b, S.pluck(mtof((38, 38, 41, 36)[i % 4]), 0.5, 60 + i, 0.2) * decay(0.5, 0.14), a + i * p, 0.34 if i % 2 == 0 else 0.22)
    for i, (k, n) in enumerate([(5, 62), (6, 65), (9, 57)]): add(b, pan(S.pluck(mtof(n), 0.6, 5 + i, 0.4) * decay(0.6, 0.16), 0.2 * (i - 1)), word('n03', k), 0.5)
    add(b, S.pluck(mtof(50), 0.7, 9, 0.3) * decay(0.7, 0.2), word('n03', 9) + 0.0, 0.4)
    # 4. he understands; into the eye
    a, z = SH['gsees'], SH['piles']; trem = lp(sum(saw(2 * np.pi * mtof(n) * tt) for n in (62, 65)), 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * tt)); add(b, trem * win(a, SH['near'] + 0.2, 0.15, 0.3) * 0.022, 0); add(b, low * win(a + 0.2, z, 0.8, 0.05) * 0.1, 0); add(b, air * win(SH['near'], z, 0.9, 0.05) * 0.035, 0)
    g = CUE['ignite'][0]; add(b, S.voices(tt, (50, 57, 62, 64, 69)) * win(g, z, 0.12, 0.05) * 0.05, 0); S.hold(b, (50, 57, 62, 69), g, z, 0.05, 1900, 0.2, 0.03); S.rise(b, g, z, 0.35)
    # 5. it piles up: sixteenths that climb
    a, z = SH['piles'], SH['many1']; s = (z - a) / 32; S.ostinato(b, a, z, [S.DM, S.DM, S.BB, S.AA], s, 0.115, per=8, rise_=S.ramp(a, z, 0.45, 1.35), seed=1)
    for k in range(8): add(b, S.taiko(0.45 + 0.09 * k, 20 + k), a + 4 * s * k, 0.8)
    m = word('n05', 4); S.ostinato(b, m, z, [(62, 3), (65, 3)], s, 0.06, per=8, rise_=S.ramp(m, z, 0.3, 1.4), f=3600, seed=3); S.roll(b, m, z, 0.08, 0.6, 410); S.rise(b, m, z, 0.5); M.cut(z, 0.01)
    # 6. the volley: a drum and a step up on every blow; nine thousand
    for i, t in enumerate(CUE['hit2'][:6]): n = (38, 40, 41, 43, 45, 46)[i]; add(b, S.taiko(1.0 + 0.08 * i, 40 + i), t, 0.95); stab(t, (n + 12, n + 15, n + 19), 0.1, 0.22, 0.09, 2300); add(b, S.snare(40 + i), t + 0.1, 0.35)
    t, z = CUE['slam'][0], SH['why']; M.cut(t, 0.01); S.bighit(b, t, 1.6, 2, (38, 50, 57, 62, 65)); S.hold(b, (38, 50, 57, 62, 65), t, z, 0.06, 1700, 0.01, 0.05); add(b, S.voices(tt, (50, 57, 62, 65)) * win(t, z, 0.05, 0.05) * 0.05, 0); M.cut(z, 0.02)
    # 7. why won't you fall: a stab for every word
    ws = LINES['g01']['words']
    for i, w in enumerate(ws): t = VO['g01'] + w[1]; add(b, S.taiko(0.7 + 0.2 * i, 60 + i), t, 0.75); stab(t, [(50, 53, 57), (50, 53, 57), (51, 55, 58), (50, 56, 62)][i], 0.05 + 0.02 * i)
    t = VO['g01'] + ws[3][1]; add(b, trem * win(t, SH['card'], 0.05, 0.1) * 0.03, 0); add(b, low * win(SH['why'], SH['card'], 0.05, 0.1) * 0.08, 0); M.cut(SH['card'], 0.03)
    # 8. the strongman's march: a tuba, horns off the beat, a drum; it runs down like a gramophone when the fun is over
    a, z = SH['card'], SH['fun']; q = np.zeros((ns(z - a + 0.7), 2)); p = 60 / 126; i = 0
    while i * p < z - a + 0.6:
        t = i * p; n = (38, 33, 38, 33, 41, 36, 38, 33)[i % 8]; d = 0.26; add(q, lp((saw(2 * np.pi * mtof(n) * T(d)) + 0.6 * S.sq(2 * np.pi * mtof(n) * T(d))) * decay(d, 0.12) * np.minimum(1, T(d) / 0.012), 620), t, 0.42); add(q, S.sawchord(((62, 65, 69), (61, 64, 69))[(i % 8) in (1, 3, 5, 7)], 0.14, 0.05, 2600), t + p / 2, 0.085)
        add(q, S.taiko(0.5, 70 + i), t, 0.55); add(q, S.snare(70 + i), t + p / 2, 0.26); add(q, S.snare(80 + i), t + p * 0.75, 0.12); i += 1
    for k, (n, d) in enumerate([(74, 1), (77, 0.5), (76, 0.5), (74, 1), (69, 1), (74, 0.5), (76, 0.5), (77, 1), (81, 1)]): add(q, S.horn(n - 12, d * p * 0.92, 2300, 0.02, 0.05), sum(x[1] for x in [(0, 1), (0, 0.5), (0, 0.5), (0, 1), (0, 1), (0, 0.5), (0, 0.5), (0, 1), (0, 1)][:k]) * p, 0.075)
    n1 = ns(z - a); u = np.linspace(0, 1, ns(0.42)); idx = n1 + np.cumsum(1 - u ** 0.8); run = np.stack([np.interp(idx, np.arange(len(q)), q[:, k]) for k in range(2)], 1) * (1 - u[:, None] ** 3); add(b, q[:n1], a, 0.9); add(b, run, z, 0.65); t = CUE['creak'][0]; S.hold(b, (57, 58, 63), t, t + 0.48, 0.05, 2000, 0.2, 0.02); add(b, S.cym(1.2, 262), t + 0.47, 0.3)
    # 9. ribs, jaw, temple
    for i, t in enumerate(CUE['hit2'][6:9]): n = (38, 41, 44)[i]; add(b, S.taiko(1.25, 90 + i), t, 1.0); stab(t, (n, n + 12, n + 15, n + 19), 0.09, 0.45, 0.17, 2100); [add(b, S.snare(95 + k), t + 0.1 * k, 0.12 + 0.03 * k) for k in range(1, 6)]
    t, z = CUE['freeze'][0], SH['stopit']; M.cut(t, 0.02, 0.1); add(b, low * win(t, z, 0.1, 0.1) * 0.12, 0); add(b, S.voices(tt, (62, 63, 69), 3.0) * win(t + 0.1, z, 0.5, 0.1) * 0.03, 0)
    # 10. the woman; the head that hangs
    a, z = SH['stopit'], SH['losing']; tr2 = lp(sum(saw(2 * np.pi * mtof(n) * tt) for n in (65, 68, 74)), 2600) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 13 * tt))); add(b, tr2 * win(a, z, 0.05, 0.05) * 0.028, 0); [add(b, S.taiko(0.8, 110 + k), a + 0.27 * k, 0.5) for k in range(6)]; M.cut(z, 0.04)
    g, z, h = CUE['ignite'][1], SH['lift'], CUE['hammer'][0]; add(b, trem * win(SH['losing'], h, 0.3, 0.02) * 0.02, 0); S.roll(b, SH['losing'] + 0.15, h, 0.05, 0.5, 460); S.bighit(b, h, 0.95, 9, (38, 45, 50, 57)); M.cut(h + 0.12, 0.7, 0.12); add(b, low * win(h + 0.1, g, 0.3, 0.2) * 0.12, 0); S.hold(b, (62, 65), h + 0.5, g, 0.012, 1100, 0.8, 0.3); add(b, S.voices(tt, (50, 57, 62, 66, 69), 4.6) * win(g, z + 0.6, 0.25, 0.6) * 0.05, 0); S.hold(b, (38, 50, 57, 62, 66), g, z + 0.4, 0.045, 1700, 0.25, 0.4)
    # 11. it comes up: low strings climb by halves, the drum closes in, a choir
    a, z, st = SH['lift'], CUE['mute'][0], CUE['stomp'][0]; s = 0.107; L = [(38, 3), (38, 3), (39, 4), (41, 3), (43, 3), (45, 4), (46, 4), (49, 3)]; per = max(4, int(round((z - a) / s / 8))); S.ostinato(b, a, z, L, s, 0.15, per=per, rise_=S.ramp(a, z, 0.35, 1.25), f=2000, seed=7); S.ostinato(b, SH['withdraw'], z, [(n + 12, q3) for n, q3 in L[4:]], s, 0.08, per=per, rise_=S.ramp(SH['withdraw'], z, 0.4, 1.3), f=3400, seed=8)
    t = a + 0.05; k = 0
    while t < z - 0.05: u = (t - a) / (z - a); add(b, S.taiko(0.6 + 0.75 * u, 130 + k), t, 0.85); t += 8 * s if u < 0.42 else 4 * s if u < 0.8 else 2 * s; k += 1
    add(b, S.voices(tt, (50, 57, 62, 65)) * win(a + 1, z, 1.5, 0.01) * np.clip((tt - a) / (z - a), 0, 1) ** 1.3 * 0.06, 0); add(b, low * win(a, z, 0.8, 0.01) * 0.12, 0); w = CUE['fist'][0]; S.bighit(b, w, 0.8, 4, (38, 50, 57, 61)); S.bighit(b, st, 1.0, 5, (38, 50, 58, 61)); S.roll(b, st, z, 0.15, 0.75, 430); S.rise(b, st, z, 0.7); M.cut(z, 0.01)
    # 12. (an inch: no music) (the bang: no music) the flight: everything at once
    a, z = CUE['pass'][0], SH['sky']; p = 60 / 164; R = [38, 34, 41, 36]; S.drums(b, a, z, p, 11, 1.0); S.bassline(b, a, z, p, R, 0.36); S.ostinato(b, a, z, [(50, 3), (46, 4), (53, 4), (48, 4)], p / 4, 0.1, seed=5); CH = [(50, 57, 62, 65), (46, 53, 58, 62), (53, 57, 60, 65), (48, 55, 60, 64)]
    for k in range(4):
        t = a + k * 4 * p
        if t < z: S.hold(b, CH[k], t, min(z, t + 4 * p), 0.045, 1900, 0.02, 0.05); add(b, S.voices(tt, CH[k]) * win(t, min(z, t + 4 * p), 0.04, 0.05) * 0.035, 0)
    for k, (n, t0, d) in enumerate([(62, 0, 1.5), (65, 1.5, 0.5), (69, 2, 2), (70, 4, 1.5), (69, 5.5, 0.5), (65, 6, 1), (67, 7, 1), (69, 8, 1.5), (72, 9.5, 0.5), (76, 10, 1.6)]):
        t = a + t0 * p
        if t < z - 0.05: add(b, S.horn(n, min(d * p, z - t), 2500, 0.03, 0.08) + 0.6 * S.horn(n - 12, min(d * p, z - t), 1800, 0.03, 0.08), t, 0.085)
    S.bighit(b, CUE['wall'][0], 1.2, 6); S.bighit(b, CUE['burst'][0], 1.2, 7); S.rise(b, z - 0.8, z + 0.3, 0.5); t = CUE['sky'][0]; M.cut(z + 0.02, 0.25, 0.0); z2 = CUE['silence'][0]
    S.bighit(b, t, 1.5, 8, (50, 57, 62, 66, 69)); S.hold(b, (38, 50, 57, 62, 66, 69), t, z2 + 0.05, 0.05, 2000, 0.02, 0.9); add(b, S.voices(tt, (50, 57, 62, 66, 69, 74), 5.0) * win(t, z2, 0.08, 1.0) * 0.06, 0); M.cut(z2, 0.15)
    # 13. to go: one low note, then the light grows
    t = SH['board'] + 0.62; add(b, np.sin(2 * np.pi * mtof(38) * T(1.6)) * decay(1.6, 0.5) + 0.4 * np.sin(2 * np.pi * mtof(50) * T(1.6)) * decay(1.6, 0.3), t, 0.4); a, f, z = SH['togo'], CUE['finale'][0], END['reveal']
    S.hold(b, (46, 53, 58, 60), a, f, 0.04, 1500, 0.9, 0.02); add(b, S.voices(tt, (58, 62, 65)) * win(a, f, 1.0, 0.03) * 0.04, 0); add(b, S.revcym(f - a), a, 0.45); S.roll(b, a + 0.3, f, 0.06, 0.5, 450)
    # 14. the finale: Bb, C, D; horns climb over drums and a choir
    p = (z - f) / 8; SEQ = [((34, 46, 53, 58, 62, 65), 0, 2), ((36, 48, 55, 60, 64, 67), 2, 2), ((38, 50, 57, 62, 66, 69), 4, 4)]
    for ch, t0, d in SEQ: t = f + t0 * p; S.bighit(b, t, 1.35, 10 + t0, ch[1:]); S.hold(b, ch, t, t + d * p + 0.05, 0.062, 2300, 0.02, 0.12); add(b, S.voices(tt, tuple(n + (12 if n < 60 else 0) for n in ch[1:]), 5.0) * win(t, t + d * p + 0.05, 0.08, 0.15) * 0.075, 0)
    for n, t0, d in [(70, 0, 1), (74, 1, 1), (72, 2, 1), (76, 3, 1), (74, 4, 0.75), (76, 4.75, 0.25), (78, 5, 1), (81, 6, 2)]: x = S.horn(n, d * p, 3000, 0.03, 0.1) + 0.8 * S.horn(n - 12, d * p, 2200, 0.03, 0.1); add(b, x, f + t0 * p, 0.12)
    for k in range(16): add(b, S.taiko((1.1 if k % 2 == 0 else 0.6) + 0.02 * k, 170 + k), f + k * p / 2, 0.8)
    S.ostinato(b, f, z, [(58, 4), (60, 4), (62, 4), (62, 4)], p / 4, 0.075, per=8, f=3800, seed=9); S.roll(b, z - 2 * p, z, 0.1, 0.65, 470); S.rise(b, z - 2 * p, z, 0.4); M.cut(z, 0.03, 0.0); S.bighit(b, z, 1.7, 14, (26, 38, 50, 57, 62, 66)); add(b, S.sub(2.0, 52, 22), z, 0.6)
    y = reverb(b[:N], 1.5, 0.17)[:N]
    for t in (CUE['mute'][0], CUE['silence'][0]): i = ns(t); k = ns(0.05); j = ns({CUE['mute'][0]: CUE['pass'][0] - 0.02, CUE['silence'][0]: SH['board'] + 0.6}[t]); y[i:i + k] *= np.linspace(1, 0, k)[:, None]; y[i + k:j] = 0      # where there is nothing, there is no hall either
    return y


def ride():                                                                 # the hand on the music's fader: dB at moments of the film, straight lines between them
    P = [(0, 0), (SH['truck'], 0), (SH['truck'] + 0.05, 7), (SH['pocket'], 7), (SH['pocket'] + 0.05, 9), (SH['gsees'], 9), (SH['gsees'] + 0.1, 11), (SH['eye'], 11), (SH['piles'], 6), (SH['many1'] - 0.1, 5), (SH['many1'], 1), (SH['why'], 1), (SH['why'] + 0.05, 4), (SH['card'], 4), (SH['card'] + 0.05, 8), (SH['fun'] + 0.5, 8), (SH['ribs'], 1), (SH['bullet'], 1), (SH['stopit'], 5), (SH['losing'], 5), (CUE['ignite'][1], 3), (SH['lift'], 5), (CUE['stomp'][0], 2), (SH['duck'] - 0.1, 2), (SH['duck'], 5), (SH['sky'], 5), (SH['sky'] + 0.3, 1), (SH['board'], 3), (SH['reveal'], 0), (DUR, 0)]
    return db(np.interp(np.arange(N) / SR, [a for a, _ in P], [g for _, g in P]))
def main():
    want = [a for a in sys.argv[1:] if a in ('voice', 'sfx', 'music')] or ['voice', 'sfx', 'music']; P = {}
    for n, f in (('voice', voice), ('sfx', sfx), ('music', music)):
        p = B / f'stem_{n}.npy'
        if n in want or not p.exists(): np.save(p, f().astype(np.float32))
        if '--only' not in sys.argv: P[n] = np.load(p).astype(float)
    if '--only' in sys.argv: return
    duck = S.envelope(P['voice'].mean(1))[:, None]; mu = P['music'] * (db(-25.5) / S.rms(P['music'])) * ride()[:, None] * (1 - 0.45 * duck); fx = P['sfx'] * (1 - 0.3 * duck); bus = fx + mu; mid = signal.sosfiltfilt(S.sos('band', [280, 4200], 1), bus, axis=0); bus = bus - 0.5 * duck * mid; bus = np.stack([hp(bus[:, k], 26) for k in range(2)], 1); pre = P['voice'] + bus; k = ns(0.25); pre[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    mix = S.master(pre, -14.0); S.write(B / 'mix.wav', mix); g = db(-14.0 - S.lufs(pre))
    for n, x in (('voice', P['voice']), ('sfx', fx), ('music', mu)): S.write(B / f'{n}.wav', (x if n == 'voice' else x - 0.5 * duck * signal.sosfiltfilt(S.sos('band', [280, 4200], 1), x, axis=0)) * g)
    q = lambda x: 20 * np.log10(S.rms(x)); print(f'{DUR:.2f} s: {S.lufs(mix):.1f} LUFS, true peak {S.true_peak(mix):.1f}, gain {20 * np.log10(g):+.1f} dB; before it: voice {q(P["voice"]):.1f}, sfx {q(fx):.1f}, music {q(mu):.1f} dBFS; limited {100 * np.mean(np.max(np.abs(pre * g), 1) > db(-1.3)):.2f} %')


if __name__ == '__main__': main()
