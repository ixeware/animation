#!/usr/bin/env python3
"""The sound of episode 4, chapters 0 and I, laid on the cues of the picture (build/chernobyl/cues.json, `node render.mjs --ep chernobyl --fps 60 --cues`).

    python3 episodes/chernobyl/sound.py [voice] [sfx] [music]     -> build/chernobyl/mix.wav (+ voice.wav, sfx.wav, music.wav); names: make only these stems again

What it is built on:
  - Forty tanks are loud, one bite is louder: the salvo goes behind a wall when he opens his mouth, the crunch has the air to itself.
  - The drums of the Zone are a Geiger counter (mk_zone.beat). It stands alone at the end of the night and runs.
  - The plant hums at 50 Hz and the clock over the desk ticks once a second, on the grid of the music, until the button. Then half a second of nothing.
  - The lid is one bell from the blow to the last knock: it turns, lands, settles like a coin.
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy import signal

HERE = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(HERE / 'tools'))
import sound as S, mk_sfx as X, mk_lib as L, mk_music as M, mk_zone as Z
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, norm, ns, pan, reverb, rng, saw, stereo

B = HERE / 'build' / 'chernobyl'; INFO = json.loads((B / 'cues.json').read_text()); DUR = INFO['duration']; N = ns(DUR)
LINES = json.loads((Path(__file__).parent / 'timings.json').read_text())['lines']
SH = {s['name']: s['t0'] for s in INFO['shots']}; END = {s['name']: s['t1'] for s in INFO['shots']}; CUE, VO = {}, {}
for c in sorted(INFO['cues'], key=lambda c: c['t']): (VO.__setitem__(c['id'], c['t']) if c['name'] == 'voice' else CUE.setdefault(c['name'], []).append(c['t']))
LEAD = 0.034                                                                   # what a take has in front of its first word
def word(i, k): return VO[i] + LINES[i]['words'][k][1]                         # when a word begins, in the film


class Track:
    def __init__(self): self.b = np.zeros((N + SR * 6, 2))
    def put(self, x, t, level=None, p=None, rms=None):
        x = np.asarray(x, float); x = pan(x if x.ndim == 1 else x.mean(1), p) if p is not None else stereo(x)
        if level is not None: x = norm(x, db(level))
        if rms is not None: x = x * (db(rms) / S.rms(x))
        i = ns(max(0, t)); n = min(len(x), len(self.b) - i); self.b[i:i + n] += x[:n]; return self
    def cut(self, t, f=0.02, to=0.0): i = ns(t); k = ns(f); self.b[i:i + k] *= np.linspace(1, to, k)[:, None]; self.b[i + k:] *= to; return self      # ends what still rings
    def pops(self, t, n, dt=0.03, level=-19, f=520, up=45, p=0.0, seed=1): [self.put(X.pop(f + up * i, seed + i), t + dt * i, level - 1.5 * (i % 2), p + 0.05 * (i - n / 2)) for i in range(n)]; return self      # a pop for every letter
room = lambda x, m=0.14, s=1.2: reverb(x, s, m)


# ---- the voice ---------------------------------------------------------------------------------------------------------------------------------------------------
def speech(x): a = np.abs(x); return S.rms(x[a > np.max(a) * 0.06])
def voice():
    import subprocess
    out = np.zeros((N + SR * 4, 2)); af = 'highpass=f=70,acompressor=threshold=0.045:ratio=2.6:attack=6:release=110:knee=4'
    for i, t in VO.items():
        x = S.read(B / 'voice' / f'{i}.wav'); x = x if x.ndim == 1 else x.mean(1); x = x * db(-23.5) / speech(x)
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout, '<f4').astype(float)
        p = np.max(np.abs(x)); x = np.tanh(x / p * 1.5) / np.tanh(1.5) * p; x = x * db(-18.5) / speech(x); j = ns(t - LEAD); y = stereo(x); out[j:j + len(y)] += y[:len(out) - j]
    return out[:N]


# ---- effects, chapter 0: breakfast -------------------------------------------------------------------------------------------------------------------------------
def sfx_hook(K):
    # the first frame is already falling to pieces: iron over his head, chunks of it on the ground, what he has in him
    t = CUE['pull'][0]; K.put(Z.creak(1.5, 3, 15, 40), 0, -8.5, -0.35).put(X.punch(1.2, 5, 0.6), 0, -9).put(Z.aura(1.2, 2), 0, -21).put(Z.geiger(1.5, lambda u: 26 * (1 - u) + 3, 4), 0, -20)
    [K.put(L.clink(900 + 260 * (i % 4), 0.3, 0.06) + 0.8 * L.knock(260 - 20 * i, 0.3, 0.03, i), 0.06 + 0.11 * i + 0.03 * (i % 2), -17 - i, -0.6 + 0.12 * i) for i in range(6)]
    K.put(X.swing(1.05, 7, 2600, 200, 1.0), t, -13).put(X.wind(1.6, 91, 460), t + 0.3, rms=-36); b = CUE['barrels'][0]; K.put(Z.servo(0.34, 250, 330, 5), b - 0.04, -19, 0.4).put(Z.servo(0.3, 280, 390, 6), b, -20, -0.5); [K.put(L.clunk(120 + 14 * (i % 3), 0.55, i), b + 0.02 + 0.031 * i, -16 - 0.3 * i, -0.8 + 0.2 * i) for i in range(9)]
    # from above: forty lines run at him, a tick for each of them, every tick a little higher
    t = CUE['lines'][0]; K.cut(SH['ring'], 0.02, 0.15).put(X.swing(0.34, 9, 420, 3600, 0.7), SH['ring'] - 0.07, -15); [K.put(L.beep(620 + 34 * i, 0.03) + 0.4 * Z.click(i), t + 0.42 * (i / 40) ** 0.8, -30, 0.7 * np.sin(i * 2.4)) for i in range(40)]; K.pops(SH['ring'] + 0.12, 7, 0.03, -18, 480, 50, 0.3, 11)
    # breakfast: a morning, a cucumber, nothing else
    t = SH['breakfast']; K.cut(t, 0.015).put(L.birds(1.1, 5), t, -24, 0.5); [K.put(Z.chew(3 + i), t + 0.05 + 0.37 * i, -10 - i, 0.05 * (-1) ** i) for i in range(3)]
    # the officer: a turret looks for him
    t = SH['aim']; K.cut(t, 0.015).put(Z.tracks(1.2, 7, 26), t, rms=-29).put(X.swing(0.2, 13, 500, 2400, 0.5), t - 0.05, -17).put(Z.servo(0.26, 300, 420, 7), CUE['servo'][0], -13, -0.2).put(room(L.lay(0.9, (0, L.clunk(92, 0.7, 3), 1), (0, X.punch(0.8, 9, 0.8), 0.7), (0.09, L.clunk(140, 0.4, 4), 0.5))), CUE['clank'][0], -8, -0.2).put(X.cloth(0.25, 8), t + 0.75, -24)
    # that is a wheel, and it is in his hand
    t = SH['wheel']; K.cut(t, 0.02, 0.0).put(X.swing(0.5, 15, 200, 1600, 1.2), t - 0.12, -13).put(Z.creak(1.5, 9, 13, 30, 0.55), t, -10, 0.1).put(Z.creak(1.2, 11, 18, 26, 0.75), CUE['creak'][1], -14, -0.3).put(X.wind(1.2, 93, 420, 0.7), t, rms=-33).put(S.sub(1.0, 58, 40), t, -11)
    # and that is a finger
    t = SH['finger']; q = CUE['pulse'][0]; c = CUE['chalk'][0]; K.cut(t, 0.03, 0.12).put(Z.aura(1.3, 5, 75), t + 0.05, -20).put(L.lay(0.9, (0, S.sub(0.8, 70, 44), 1), (0, np.sin(glide(520, 300, 0.4, 0.5)) * decay(0.4, 0.1), 0.35)), q, -11).put(X.shimmer(1.1, 74), q, -20); [K.put(X.chalk(0.12 + 0.03 * (i % 2)), c + 0.13 * i, -17 - 1.5 * (i % 2), 0.3 + 0.05 * i) for i in range(5)]; K.put(Z.creak(0.7, 13, 16, 24, 0.6), t + 0.5, -20, 0.2)
    # a hand goes down; one eye, without a sound but his blood and two particles
    t = CUE['shout'][0]; K.cut(SH['order'], 0.02, 0.0).put(X.swing(0.2, 17, 700, 2600, 0.3), SH['order'] - 0.03, -17).put(room(Z.shout(5, 0.42, (230, 260)), 0.3, 1.0), t, -10, 0.1).put(X.swing(0.18, 19, 900, 3000, 0.2), t + 0.05, -18)
    t = CUE['hush'][0]; K.cut(t, 0.012).put(S.heart(), t + 0.05, -13).put(Z.click(3), t + 0.17, -20, 0.2).put(Z.click(5), t + 0.24, -23, 0.25).put(Z.click(9), t + 0.4, -21, -0.15).put(L.beep(3100, 0.4) * np.hanning(ns(0.4)), t + 0.05, -40)
    # twenty-six metres of iron come down in a quarter of a second
    a, z = CUE['flick'][0], CUE['slam'][0]; K.cut(a, 0.01).put(X.swing(z - a + 0.03, 21, 240, 2600, 1.6), a, -4).put(Z.creak(0.5, 15, 60, 120, 1.2), a, -10).cut(z, 0.004).put(Z.wheel_slam(3), z, -3).put(norm(bp(noise(0.6, 31), 260, 1050)) * decay(0.6, 0.09), z, -6)
    # they fire; the rim runs; steel comes to it and is ground
    v = CUE['volley']; K.put(Z.salvo(0.26, 10, 3), v[0], -9); r = CUE['rim'][0]; K.put(Z.grinder(SH['back'] - r, 5), r, -12).put(Z.creak(0.9, 17, 70, 150, 1.4), r, -17); K.put(Z.salvo(0.22, 7, 41, 0.3), v[1], -11.5).put(Z.salvo(0.2, 6, 61, 0.3), v[2], -10.5)
    [K.put(L.lay(0.6, (0, L.clang(480 + 97 * (i * 5 % 7), 0.5, 0.08, i), 1), (0, X.punch(0.5, i, 1.3), 0.8)), CUE['grind'][0] + 0.075 * i, -9 - 1.2 * (i % 3), 0.7 * np.sin(i * 1.9)) for i in range(8)]
    t = CUE['ricochet'][0]; K.cut(SH['back'], 0.02, 0.35); [K.put(Z.ricochet(11 + i), t + 0.07 * i, -13 - 2 * (i % 2), 0.8 * (-1) ** i) for i in range(4)]; K.put(Z.salvo(0.3, 5, 81, 0.5), SH['back'] + 0.02, -9)
    t = CUE['boom'][0]; K.put(L.lay(2.0, (0, X.boom2(1.8, 27, 1.0, 1.0), 1), (0, X.punch(1.5, 29, 0.8), 0.8), (0, L.clang(196, 1.6, 0.4, 5), 0.6), (0.02, norm(bp(noise(0.5, 33), 260, 1050)) * decay(0.5, 0.075), 0.6)), t, -5, 0.15).put(Z.panic(0.4, 4, 9), CUE['crew'][0], -20, 0.1).put(X.swing(0.5, 23, 300, 2200, 1.0), t + 0.05, -14)
    # he opens his mouth: the war goes behind a wall, slower and slower
    t, c = CUE['under fire'][0], CUE['crunch'][0]; K.cut(t, 0.03, 0.0); w = np.zeros((ns(c - t + 0.6), 2)); q = rng(17); [X.put(w, Z.cannon(90 + i, 0.8), 0.02 + 0.17 * i + 0.05 * q.random(), q.uniform(0.6, 1)) for i in range(7)]; w = np.stack([lp(w[:, k], 340) for k in range(2)], 1) * np.interp(np.arange(len(w)) / SR, [0, c - t - 0.35, c - t - 0.06, c - t], [1, 0.8, 0.12, 0])[:, None]
    K.put(w, t, -9).put(X.ringing(c - t, 1900) * np.linspace(1, 0.2, ns(c - t)), t, -36).put(X.leather(0.5, 21), c - 0.55, -22).put(L.breathy(0.32, 700, 2200, 5, 0.7), c - 0.4, -26).cut(c - 0.05, 0.012)
    K.put(Z.thick(Z.crunch(1.25, 5), 7), c, -0.3).put(Z.thick(Z.crunch(1.1, 9), 6), c + 0.016, -2.5, 0.35).put(Z.thick(Z.crunch(0.9, 13), 6), c + 0.055, -4, -0.35).put(S.sub(0.4, 90, 46), c, -10).put(Z.chew(21), c + 0.4, -13, 0.08)
    # what he is made of
    t = CUE['gauge'][0]; K.put(Z.fill(0.9, 5), t, -15).put(Z.aura(1.0, 9), t, -22).pops(CUE['letters'][0], 3, 0.045, -14, 420, 110, 0.1, 31)
    t, z = CUE['geiger'][0], CUE['burst'][0]; K.cut(t, 0.02, 0.1).put(Z.geiger(z - t, lambda u: 90 + 260 * u, 21), t, -9).put(L.beep(1900, z - t), t, -26).cut(z, 0.006).put(Z.pop_counter(3), z, -4)
    t = CUE['charge'][0]; K.cut(t, 0.02, 0.15).put(L.lay(1.4, (0, X.boom2(1.2, 31, 0.8, 0.4), 1), (0, S.zap(0.5, 7), 0.4), (0, X.swing(0.5, 25, 300, 4200, 0.8), 0.5)), t, -5).put(Z.aura(0.6, 11, 75), t, -13).put(X.shimmer(0.9, 74), t, -15)
    # the other ten percent
    t = CUE['drip'][0]; K.cut(SH['ten'], 0.02).put(X.wind(1.9, 95, 420), SH['ten'], rms=-42).put(L.drip(3), t, -11, 0.1).put(L.crumple(0.3, 5), t + 0.35, -27, 0.4); t = CUE['growl'][0]; K.put(Z.stomach(0.62, 3), t - 0.16, -7.5).put(L.clink(2600, 0.2, 0.05), t - 0.5, -27, -0.4)
    # forty of them, one step back
    t = CUE['forty back'][0]; K.cut(SH['stepback'], 0.02, 0.1).put(Z.tracks(0.58, 11, 38), t, -7).put(Z.tracks(0.55, 13, 47), t + 0.03, -11, -0.6).put(Z.tracks(0.55, 15, 43), t + 0.05, -11, 0.6).put(X.groan(0.4, 57, 30, 80), t + 0.12, -15).put(L.clunk(90, 0.5, 9), t + 0.5, -9)
    # ten years run back through the wheel, and he falls into its hub
    t, f, z = CUE['rewind'][0], CUE['fall'][0], SH['lid']; K.cut(t, 0.03, 0.0).put(L.tape(1.5, 2.6, 0.5, 3), t, -19); d = z - t; k = 0; u = 0.0
    while u < d - 0.12: K.put(L.tick(3 + k % 4, 1.4 - 0.5 * u / d), t + u, -20 - 3 * (k % 2), 0.3 * (-1) ** k); u += 0.062 + 0.05 * (u / d); k += 1
    K.put(Z.creak(2.0, 19, 40, 12, 0.8), t, -19).put(X.swing(z - f + 0.05, 27, 180, 1500, 1.8), f, -11).put(X.suck(z - f), f, -11).cut(z, 0.012)


# ---- effects, chapter I: 1:23 ------------------------------------------------------------------------------------------------------------------------------------
def sfx_night(K):
    t, off, z = SH['lid'], CUE['power down'][0], SH['hush']; h = Z.hum(z - t) * np.interp(np.arange(ns(z - t)) / SR + t, [t, t + 0.4, SH['block'], SH['block'] + 0.02, SH['cubes'] - 0.02, SH['cubes'], off, off + 0.8, CUE['needle'][0], z], [0.2, 1, 1, 0.35, 0.35, 1.2, 1.2, 0.25, 0.4, 1.4])[:, None]; K.put(h, t, -21)
    K.put(room(X.punch(1.5, 41, 0.55, 0.3), 0.4, 2.4), t, -7).put(X.swing(0.9, 29, 1500, 200, 0.6), t, -20)
    for k in range(8): K.put(room(L.tick(5, 0.8) if k != 5 else L.bigtick(3), 0.25, 1.6), t + k, (-23, -24, -25, -25, -23, -13, -24, -20)[k], 0.2)      # the clock over the desk: a second is a second; the sixth is 1:23:05
    # his cap
    t, u = CUE['cap'][0], CUE['cap up'][0]; K.put(S.fwump(5), t + 0.02, -13).put(X.cloth(0.22, 11), t, -22).put(X.pop(300, 7), t + 0.05, -18).put(X.cloth(0.25, 13), u, -20).put(X.swing(0.2, 31, 700, 1900, 0.1), u, -22).put(X.pop(640, 9), u + 0.16, -19)
    t = CUE['whoosh'][1]; K.put(X.swing(0.4, 33, 400, 1800, 0.5), t - 0.1, -18); K.pops(CUE['letters'][1], 7, 0.03, -18, 380, 40, -0.3, 41); K.pops(CUE['letters'][1] + 0.3, 4, 0.045, -16, 330, 50, -0.3, 51).put(room(X.punch(1.0, 43, 0.6, 0.4), 0.3, 2.0), CUE['letters'][1] + 0.46, -12, -0.2)
    # the desk; the clock; the plant from outside
    K.put(L.relay(3, 0.7), CUE['room'][0], -20, -0.3).put(X.swing(0.7, 35, 240, 1700, 0.7), CUE['zoom'][0], -17); t = SH['block']; K.put(Z.crickets(SH['cubes'] - t, 5), t, rms=-38).put(X.wind(1.2, 97, 380), t, rms=-41)
    # inside, blocks of 350 kilos begin to hop; the rail under his hands; then a finger
    t = CUE['cubes'][0]; K.put(Z.cubes(0.86, 62, 3), t, -9); t = CUE['rattle'][0]; K.cut(t, 0.03, 0.25).put(L.chain(0.62, 44, 5, None, (700, 2300)), t, -15, -0.1).put(X.quake(0.65, 105), t, -17).put(X.drip(83), t + 0.28, -23, 0.2)
    K.cut(SH['desk'], 0.05, 0.12).put(X.cloth(0.4, 17), SH['desk'] + 0.2, -25); t = CUE['button'][0]; K.cut(t - 0.03, 0.02, 0.1).put(Z.button(3), t, -2).put(room(L.lay(1.4, (0, X.punch(1.3, 71, 0.7, 0.6), 1), (0, L.clang(131, 1.2, 0.3, 17), 0.3)), 0.25, 1.6), t, -5).put(X.leather(0.3, 23), t - 0.16, -24)
    # everything goes down, everybody breathes out
    t = off; K.put(L.powerdown(1.0, 3), t, -13); [K.put(L.tick(7 + i % 3, 1.1 - 0.05 * i), t + 0.1 + 0.055 * i, -22 - 2 * (i % 2), 0.6 * np.sin(i * 2.1)) for i in range(13)]; K.put(L.breathy(0.7, 1500, 500, 9, 0.2), t + 0.25, -27, 0.3)
    # one needle does not
    t = CUE['needle'][0]; [K.put(L.tick(11 + i, 1.5), t - 0.24 + 0.05 * i, -22) for i in range(5)]; K.put(Z.spring_needle(0.5, 3), t, -10).put(X.quake(SH['hush'] - t, 107), t, -14); K.put(X.crack(47, 2600), CUE['crack'][0], -8, 0.1).put(L.shatter(0.7, 9, 20, 0.6), CUE['crack'][0] + 0.01, -14, 0.1)
    t = CUE['alarm'][0]; K.put(Z.klaxon(z - t, 3), t, -12).put(Z.panic(0.4, 3, 17), t + 0.1, -21, -0.3); f = SH['faces']; [K.put(L.gasp(0.3, 5 + i), f + 0.02 + 0.05 * i, -13 - 2 * i, (0.0, 0.35, 0.55)[i]) for i in range(3)]
    # half a second of nothing. A tone in the ear, one stone that turns in the air; then one eye, and only his blood
    d = CUE['floor'][0] - z; K.cut(z, 0.006).put(L.beep(5200, d) * np.hanning(ns(d)), z + 0.03, -44); p = SH['pupil']; K.put(S.heart(), p + 0.05, -14).put(X.quake(CUE['floor'][0] - p, 113) * np.linspace(0, 1, ns(CUE['floor'][0] - p))[:, None] ** 2, p, -23)
    # the floor goes up; a building goes out; the lid is over it
    f, b = CUE['floor'][0], CUE['blast'][0]; K.cut(f - 0.075, 0.02).put(X.suck(b - f), f, -12).put(Z.thick(Z.explosion(3.2, 3, 1.1), 4, 0.35), b, -1.5).put(Z.lid_bell(2.4, 61, 5, 0.7), b, -9).put(S.steam(1.2, 5), b + 0.02, -17).put(X.pop(420, 13), b + 0.1, -22)
    a, t = CUE['swell'][0], CUE['burst out'][0]; K.cut(a, 0.03, 0.18).put(Z.panels(t - a, 5), a, -8).put(X.suck(t - a), a, -9).cut(t - 0.05, 0.01).put(Z.thick(Z.explosion(4.2, 13, 1.5), 6, 0.3), t, 0).put(L.shatter(1.6, 11, 60), t + 0.03, -14).put(L.wall(2.4, 15, 1.0, 0.05), t + 0.05, -13)
    t = CUE['lid up'][0]; K.cut(t, 0.05, 0.45).put(X.flyby(0.8, 37, 0.42, 420), t, -4).put(Z.lid_turns(0.9, 0.9, 3), t, -9).put(S.flame(0.9, 239), t, -15)
    # the longest coin toss there is
    t, z = CUE['slow'][0], CUE['jam'][0]; K.cut(t, 0.12, 0.1).put(X.timestop(), t - 0.05, -13).put(Z.lid_turns(z - t + 0.05, 1.46, 5), t, -9.5).put(X.wind(z - t, 99, 300), t, rms=-34).put(L.grit(3.6, 26, (300, 1500), 7, 1.0, 9), t + 0.4, -27); K.pops(CUE['letters'][2], 5, 0.045, -17, 360, 40, 0.3, 61).put(room(X.punch(1.4, 45, 0.55, 0.5), 0.25, 1.8), word('a009', 8) + 0.02, -6, 0.2)
    c = CUE['chalk'][1]; [K.put(X.chalk(0.14), c + 0.12 * i, -19 - 1.5 * (i % 2), -0.45) for i in range(4)]; K.put(L.coin(3, 3400), CUE['ting'][0], -21, -0.35).put(room(L.coin(5, 3400), 0.3, 2.0), VO['a009'] + LINES['a009']['dur'] - 0.03, -11, -0.35)
    t = z; K.put(X.swing(0.5, 39, 1500, 180, 1.8), t - 0.47, -7).cut(t - 0.07, 0.012).put(Z.thick(Z.lid_lands(3), 5, 0.35), t, -0.5).put(Z.lid_settles(1.35, 3), CUE['coin ring'][0] + 0.26, -9.5)
    # the air above it
    t = CUE['column'][0]; K.cut(SH['column'], 0.4, 0.25).put(Z.fire(0.9, 3), SH['column'], -25).put(X.suck(0.34), t - 0.34, -15).put(Z.column(END['blue'] - t + 0.1, 3), t, -10).put(L.lay(1.6, (0, X.boom2(1.5, 47, 0.8, 0.3), 1), (0, X.swing(0.9, 41, 260, 4600, 1.0), 0.6)), t, -6); K.put(Z.panic(0.5, 4, 27) * 0.7, CUE['shouts'][0], -19, 0.4)
    # everybody runs; one pair of shoes does not
    t, s = CUE['crowd'][0], CUE['skid'][0]; K.cut(t, 0.02, 0.0).put(Z.klaxon(s - t, 5), t, -24, 0.5).put(Z.feet(s - t + 0.1, 46, 3), t, -9).put(Z.panic(s - t, 9, 31), t, -12).put(X.quake(s - t, 109), t, -17); K.cut(s, 0.05, 0.12).put(S.squeak(), s, -8).put(X.swing(0.3, 43, 1800, 500, 0.2), s, -18)
    t = CUE['steps'][0]; K.put(L.walk('shoe', 9, 0.155, None, None, 5), t, -8, 0.0).put(Z.feet(1.2, 24, 9), t, -17).put(Z.panic(1.0, 5, 41), t + 0.1, -21); [K.put(X.flyby(0.4, 45 + i, 0.4, 900), t + 0.1 + 0.33 * i, -17, 0.8 * (-1) ** i) for i in range(3)]
    # a man under a beam
    t, g, u, z = SH['beam'], CUE['grab'][0], CUE['beam lifts'][0], SH['carry1']; K.cut(t, 0.03, 0.0).put(Z.fire(z - t + 1.4, 5), t, rms=-32).put(L.oof(3, 150), t + 0.12, -21, -0.2).put(X.swing(0.2, 47, 700, 2400, 0.2), g - 0.1, -19).put(room(L.lay(0.7, (0, X.punch(0.7, 49, 0.9), 1), (0, L.clang(240, 0.6, 0.12, 7), 0.6))), g, -12)
    K.put(X.groan(0.75, 59, 22, 70), u, -11).put(Z.creak(0.9, 21, 24, 50, 0.9), u, -14).put(L.grit(0.8, 40, (260, 1900), 11), u + 0.05, -14).put(X.quake(0.8, 111), u, -17)
    # three carries. Every one of them is louder and lighter than the last
    t = CUE['carry'][0]; K.put(X.swing(0.3, 49, 400, 2200, 0.8), t - 0.05, -13).put(L.walk('boot', 7, 0.2, None, None, 11), t + 0.05, -12); [K.put(X.pant(0.26, 85 + i), t + 0.1 + 0.4 * i, -23) for i in range(4)]
    t = CUE['reels'][0]; K.cut(t, 0.02, 0.0).put(L.clunk(230, 0.5, 13), t, -11).put(L.cam_whirr(0.72, 5, 17), t, -21).put(L.vox(0.6, ((0, 300), (0.3, 340), (0.5, 270), (0.8, 330), (1, 260)), 'e', 'a', None, 0.2, 0.1, 0.01, 3) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 6 * T(0.6)))), t + 0.06, -27, 0.3)
    g, p = CUE['grab'][1], CUE['unplug'][0]; t = SH['operator']; K.cut(t, 0.02, 0.1).put(L.flicker(0.5, 5), t, -26).put(X.swing(0.24, 51, 500, 2400, 0.4), g - 0.12, -17).put(L.creak(0.3, 5, 40, 90), g, -17).put(L.gasp(0.3, 5), g + 0.02, -17).put(room(L.lay(0.4, (0, X.pop(520, 15), 1), (0, L.clunk(260, 0.6, 15), 0.6))), p, -9, -0.2).put(S.zap(0.25, 9), p, -21, -0.2)
    t = CUE['carry'][1]; K.cut(t, 0.03, 0.2).put(X.swing(0.3, 53, 500, 2600, 0.7), t - 0.05, -14).put(L.walk('shoe', 7, 0.18, None, None, 21), t + 0.04, -11).put(L.rep(lambda i: L.creak(0.16, 9 + i, 60, 90), [0.1, 0.46, 0.82], 1.1), t, -21).put(X.wind(1.3, 101, 500), t, rms=-34)
    # the boy
    t = CUE['shake'][0]; K.cut(t, 0.05, 0.0).put(L.lay(1.2, *[(0.062 * i, L.knock(900 + 60 * (i % 3), 0.05, 0.006, i), 0.5 + 0.5 * (i % 2)) for i in range(18)]), t, -25, 0.1).put(X.cloth(1.2, 19) * (0.6 + 0.4 * np.sin(2 * np.pi * 15 * T(1.2))), t, -28, 0.1).put(Z.fire(2.6, 7), t, rms=-39); s = CUE['steps'][1]; K.put(room(L.walk('shoe', 4, 0.21, None, (0.5, 0.65, 0.85, 1), 31), 0.25, 1.4), s, -15, -0.3)
    t = CUE['slide'][0]; K.put(S.skid(0.55, 5), t, -13, -0.2).put(X.cloth(0.4, 23), t + 0.05, -20).put(S.steam(0.5, 7), t + 0.1, -27).put(X.cloth(0.3, 25), t + 0.62, -25, 0.1)
    t = CUE['carry'][2]; K.cut(t, 0.02, 0.1).put(X.swing(0.35, 55, 400, 3200, 0.8), t - 0.05, -11).put(L.walk('shoe', 9, 0.15, None, None, 41), t + 0.04, -10).put(L.grit(1.0, 24, (400, 2400), 13), t + 0.1, -20).put(X.flyby(0.5, 57, 0.6, 800), t + 0.95, -13)
    # outside; and what the badge says
    t, z = SH['out'], DUR; K.cut(t, 0.06, 0.0).put(Z.column(1.3, 7), t, -26, 0.4).put(X.wind(z - t, 103, 360), t, rms=-38).put(X.pant(0.5, 91), t + 0.15, -22).put(X.pant(0.45, 93), t + 0.75, -25).put(Z.crickets(1.1, 7), t, rms=-46); t = CUE['badge'][0]; K.put(X.swing(0.3, 59, 500, 1900, 0.4), t - 0.12, -19).put(X.cloth(0.2, 27), t, -26)
    w = CUE['wipe'][0]; K.put(L.lay(0.5, (0, X.cloth(0.44, 29), 1), (0.03, L.grit(0.34, 30, (900, 4600), 15, 1.0), 0.4)), w - 0.03, -9, 0.05)      # three fingers over plastic, with what lay on it
    s = SH['badge'] - 0.1; K.put(Z.geiger(z - s, lambda u: 5 + 9 * u + 240 * max(0, (u - 0.42) / 0.58) ** 2.2, 33, 0.15), s, -7.5)
def sfx(): K = Track(); sfx_hook(K); sfx_night(K); K.cut(DUR - 0.03, 0.02); return K.b[:N]


# ---- music ---------------------------------------------------------------------------------------------------------------------------------------------------------
CALL = [(62, 1), (69, 1.5), (70, .5), (69, 1), (65, 1), (67, .5), (69, .5), (62, 2), (70, 1), (74, 1.5), (72, .5), (70, 1), (69, 1), (67, .5), (65, .5), (69, 2), (74, 1), (76, .5), (77, .5), (76, 1), (81, 1)]      # the tune of the Zone: a fifth up, half a step and back. Five bars
WAY = [(38, 'm'), (34, 'M'), (31, 'm'), (41, 'M'), (38, 'm')]
def quiet(b, t, to=0.0, f=0.02): i, k = ns(t), ns(f); b[i:i + k] *= np.linspace(1, to, k)[:, None]; b[i + k:] *= to
def music_hook():
    Q = M.Band(0, SH['lid'] + 0.6); b = Q.b
    # forty tanks: low strings, a drum that comes nearer
    r, z = SH['ring'], SH['breakfast']; Q.hit(0, 1.2, (38, 50, 57, 62), 1); S.ostinato(b, 0, r, [(38, 3)], r / 12, 0.17, per=8, rise_=S.ramp(0, r, 0.6, 1.3), f=1900, seed=2); Q.trem(0.3, z, 0.03, (62, 63), 12); [Q.add(S.taiko(0.6 + 0.1 * k, 20 + k), r / 3 * k, 0.7) for k in range(1, 3)]; Q.add(Z.beat(r - 0.25, r / 12, 3, (0, 4, 8, 12), (6, 14)), 0.25, 0.35); Q.roll(r - 0.5, r, 0.06, 0.4)
    Q.hit(r, 1.0, (39, 51, 58, 63), 2); [Q.add(S.taiko(0.7 + 0.1 * k, 30 + k), r + k * (z - r) / 4, 0.6) for k in range(1, 4)]; Q.stab(r + (z - r) / 2, (51, 55, 58), 0.1, 0.3, 0.12, 2300); Q.cut(z, 0.012)
    # breakfast: one bar of a waltz out of a kitchen radio
    a, z = SH['breakfast'], SH['aim']; p = (z - a) / 3; Q.add(M.upright(38), a, 0.6); [Q.add(M.accordion(n, 0.17), a + j * p, 0.06, -0.25) for j in (1, 2) for n in (62, 66, 69)]; Q.tune(a, [(74, .5), (78, .5), (81, 1), (78, .5), (76, .5)], p, 'accordion', 0.11, z, 0.88, 0, 0.15); [Q.add(M.kit('brush', j), a + j * p, 0.1) for j in (1, 2)]; Q.cut(z, 0.012)
    # the turret
    a, z = SH['aim'], SH['wheel']; Q.hit(a, 0.8, (38, 50, 53, 57), 3); S.ostinato(b, a, z, [(38, 3), (39, 4)], (z - a) / 8, 0.17, per=4, f=2100, seed=4); Q.trem(a, z, 0.03, (62, 63), 13); Q.roll(z - 0.5, z, 0.05, 0.35); Q.cut(z, 0.012)
    # the wheel: a chord that is too big; the finger: one note
    a, z, f = SH['wheel'], SH['finger'], SH['order']; Q.hit(a, 0.9, (34, 46, 53, 58, 62), 4); Q.ens((58, 62, 65, 70), a, z + 0.02, 0.06, 'a', 0.04, 0.06).ens((46, 53, 58), a, z + 0.02, 0.05, 'strings', 0.04, 0.06); Q.cut(z, 0.02)
    q = CUE['pulse'][0]; Q.low(z, f, 0.09, 0.2, 0.05); Q.add(M.box(74), q, 0.3, 0.2); [Q.add(M.pizz(n, 0.5, 3 + i), t, 0.5, 0.1).add(M.box(n + 12), t, 0.12, 0.2) for i, (n, t) in enumerate(((69, word('a002', 5)), (74, word('a002', 6))))]; Q.trem(word('a002', 6) + 0.1, f, 0.03, (62, 63), 13, up=1.6); h = SH['eye']; Q.roll(f, h, 0.1, 0.5); Q.stab(f, (50, 53, 57), 0.09); Q.stab(CUE['shout'][0], (51, 55, 58), 0.1); Q.cut(h, 0.01)
    a, s = SH['swat'], CUE['slam'][0]; Q.swell(s, s - a, 0.5); Q.hit(s, 1.1, (26, 38, 50, 57, 62), 6); Q.cut(SH['volley'] - 0.02, 0.02, 0.25)
    # the salvo: the tune of the Zone for the first time, all of it; at the bite it goes behind the wall with the war
    a, c, w = SH['volley'], CUE['crunch'][0], SH['bite']; W = M.Band(a, c + 1.0); W.battle(a, a + 4.2, 60 / 0.35, WAY, CALL, 1.0, fill=False, choir=0.06, mel=0.1, seed=21); y = W.b; i = ns(w - a); k = ns(0.06); far = np.stack([lp(y[:, j], 420) for j in range(2)], 1) * 1.1; g = np.clip((np.arange(len(y)) - i) / k, 0, 1)[:, None]; y = y * (1 - g) + far * g * np.interp(np.arange(len(y)) / SR + a, [w, c - 0.4, c - 0.08], [1, 0.8, 0.0])[:, None]; Q.add(y, a, 1.0)
    # ninety percent: the counter plays
    a, z, h = SH['gauge'], SH['dosimeter'], CUE['burst'][0]; p = (z - a) / 8; Q.add(Z.beat(h - a, p, 7, (0, 3, 6, 8), (4,)), a, 0.75); [Q.add(M.eight08(n, 0.4), a + k * p, 0.42) for k, n in ((0, 38), (3, 38), (6, 41), (8, 43), (9, 43), (10, 45))]; [Q.add(M.lead((62, 65, 69, 74, 77, 74, 69, 65)[k % 8], 0.2, 2600), a + k * p, 0.1 + 0.006 * k, 0.4 * (-1) ** k) for k in range(int((h - a) / p))]; Q.rise(z - 0.1, h, 0.4); Q.cut(h, 0.01)
    t, z = SH['hero'], SH['ten']; Q.hit(t, 1.3, (38, 50, 57, 62, 66), 7); Q.ens((62, 66, 69, 74), t, z, 0.07, 'a', 0.03, 0.03).ens((38, 50, 57), t, z, 0.06, 'brass', 0.03, 0.03); Q.cut(z, 0.015)
    # the other ten: two fingers on a string
    for n, t, g in ((62, word('a004', 4), 0.5), (65, word('a004', 6), 0.55), (62, word('a004', 7), 0.45), (69, word('a004', 9), 0.5), (61, word('a004', 10), 0.6)): Q.add(M.pizz(n, 0.5, 11), t, g, 0.1).add(M.upright(n - 24), t, 0.4 * g)
    Q.cut(CUE['growl'][0] - 0.2, 0.05)
    # one step back, three notes down
    t = CUE['forty back'][0]; [Q.add(M.tuba(n, 0.24), t + 0.15 * k, 0.55).stab(t + 0.15 * k, (n + 12, n + 15, n + 19), 0.08, 0.2, 0.07, 2200) for k, n in enumerate((46, 45, 38))]; Q.cut(SH['hub'], 0.02)
    # and all that has been, backwards
    a, z = SH['hub'], SH['lid']; back = W.b[ns(0.1):ns(0.1 + z - a)][::-1]; back = np.stack([bp(back[:, j], 160, 2400) for j in range(2)], 1); Q.add(back * np.interp(np.arange(len(back)) / len(back), [0, 0.1, 0.7, 1], [0.2, 0.6, 0.45, 0.1])[:, None], a, 0.7); Q.rise(CUE['fall'][0], z, 0.55); Q.trem(CUE['fall'][0], z, 0.03, (62, 63), 14, up=2.0); Q.cut(z, 0.012)
    return Q.done(rms=-24, room=(1.2, 0.13))
def music_night():
    A = SH['lid']; R = M.Band(A, DUR + 0.2); b = R.b
    # the night shift: a felt piano on the seconds of the clock
    z = SH['desk']; bars = ((38, (62, 69, 74, 69)), (34, (58, 65, 70, 74)), (41, (57, 65, 72, 65)), (39, (58, 63, 70, 63)))
    for k, (lo, ns_) in enumerate(bars):
        t = A + 2 * k; R.add(M.felt(lo), t, 0.34).add(M.felt(lo + 12), t, 0.2, -0.2)
        for j, n in enumerate(ns_): R.add(M.felt(n), t + j / 2, 0.2 if j else 0.25, 0.25 * np.sin(j * 2.0 + k))
    R.air(A, z, 0.022, (57, 62, 65), 640, 0.6, 0.05); R.ens((50, 57), A, SH['block'], 0.03, 'dark', 0.8, 0.4); R.add(M.timp(38), CUE['letters'][1] + 0.46, 0.5)
    a = SH['block']; R.trem(a, z, 0.016, (69, 70), 9, up=2.4); R.ens((74, 75), a, z, 0.014, 'strings', 1.0, 0.04, 8); [R.add(S.taiko(0.4 + 0.06 * k, 340 + k), a + 0.35 + 0.5 * k, 0.28 + 0.05 * k) for k in range(5)]; c = SH['cubes']; S.ostinato(b, c - A, z - A, [(38, 3), (39, 4)], 0.125, 0.12, per=6, rise_=S.ramp(c - A, z - A, 0.5, 1.4), f=2000, seed=6); R.cut(z, 0.05, 0.12)
    # a finger; nothing; then the three softest chords of the night: it is off
    t = CUE['button'][0]; R.ens((74, 81), z, t - 0.03, 0.026, 'strings', 0.3, 0.02, 8); R.cut(t - 0.04, 0.02)
    for k, (v, w) in enumerate((((41, 53, 60, 65, 69), 5), ((46, 58, 62, 65), 6), ((41, 53, 57, 60, 65), 7))): R.add(sum(M.felt(n) for n in v), word('a007', w), 0.15 + 0.02 * k)
    R.air(word('a007', 5), SH['dial'], 0.018, (57, 60, 65), 700, 0.4, 0.1); R.cut(SH['dial'], 0.12, 0.0)
    # no, it is not
    a, n, z = SH['dial'], CUE['needle'][0], SH['hush']; R.trem(a, z, 0.026, (62, 63), 12, up=2.2); R.low(a, z, 0.12, 0.2, 0.01); R.hit(n, 0.7, (39, 51, 57, 63), 8); S.ostinato(b, n - A, z - A, [(50, 3), (51, 4)], 0.0625 * 1.52, 0.13, per=4, rise_=S.ramp(n - A, z - A, 0.6, 1.5), f=3200, seed=7); R.rise(n, z, 0.6); R.roll(n + 0.2, z, 0.08, 0.6); al = CUE['alarm'][0]; [R.stab(al + 0.25 * k, (51, 57, 63), 0.1, 0.2, 0.08, 2600) for k in range(2)]; R.cut(z, 0.008)
    # (half a second: no music) one blow, a breath, the blow
    bl, sw, bo, u, s = CUE['blast'][0], CUE['swell'][0], CUE['burst out'][0], CUE['lid up'][0], CUE['slow'][0]; R.hit(bl, 0.7, (38, 50, 57, 62), 9); R.cut(sw, 0.05, 0.2); R.ens((62, 63, 69, 70), sw, bo - 0.03, 0.06, 'strings', 0.25, 0.01); R.cut(bo - 0.05, 0.01); R.hit(bo, 0.8, (38, 50, 57, 62, 65), 10); R.hit(u, 1.0, (34, 46, 53, 58, 65), 11); R.timproll(u, s, 38, 0.2, 0.7); R.cut(s, 0.1, 0.12)
    # slow: a choir under a thousand tons
    z = CUE['jam'][0]; T4 = (s, CUE['letters'][2], word('a009', 9), CUE['ting'][0], z)
    for k, v in enumerate(((50, 57, 62, 65, 69), (46, 58, 62, 65, 70), (43, 55, 62, 67, 74), (45, 57, 61, 69, 76))): R.ens(v[1:], T4[k], T4[k + 1] + 0.08, 0.055 + 0.008 * k, 'a', 0.25, 0.2).ens((v[0] - 12, v[0]), T4[k], T4[k + 1] + 0.05, 0.05, 'dark', 0.15, 0.2); R.add(M.timp(v[0] - 12 if v[0] > 48 else v[0]), T4[k], 0.6)
    R.swell(z - 0.06, 1.0, 0.3); R.cut(z - 0.07, 0.012); R.hit(z, 0.7, (38, 45, 50, 57), 12)
    # it glows: open fifths, glass
    a, c, z = SH['column'], CUE['column'][0], SH['crowd']; R.cut(a, 0.5, 0.3); R.air(a, c, 0.024, (62, 69), 700, 0.3, 0.1); R.ens((62, 69, 76, 81), c, z + 0.03, 0.075, 'a', 0.12, 0.05).ens((38, 50, 57), c, z + 0.03, 0.05, 'strings', 0.1, 0.05); [R.add(M.box((74, 81, 86, 88, 93, 88, 86, 81)[k % 8]), c + 0.075 * k, 0.12, 0.5 * np.sin(k * 1.3)) for k in range(int((z - c) / 0.075))]; R.cut(z, 0.015)
    # everybody runs, the drum is their feet; a pair of shoes stops it
    k = CUE['skid'][0]; R.chase(z, z + 1.4 * 2, 60 / 0.35, 1.0, seed=9); R.cut(k, 0.02); t = word('a011', 3); R.add(M.pizz(50, 0.5, 5), VO['a011'], 0.5).add(M.pizz(51, 0.5, 6), t, 0.6)
    # the wrong way: the tune again, and now it goes somewhere
    a, z = CUE['steps'][0], SH['boy']; R.battle(a, z, 60 / ((z - a) / 20), WAY, CALL, 1.0, fill=False, choir=0.05, mel=0.1, oss=0.11, seed=31); R.add(Z.beat(z - a, (z - a) / 80, 11), a, 0.4); [R.hit(SH[n], 0.7, (38, 50, 57, 62), 13 + i) for i, n in enumerate(('carry1', 'carry2'))]; R.cut(z, 0.05, 0.0)
    # the boy: piano, one bow
    a, z = SH['boy'], SH['suitcase']; v = ((34, 58, 62, 65), (41, 57, 60, 65), (31, 55, 58, 62)); d = (z - a) / 3; [R.add(sum(M.felt(n) for n in q), a + d * i, 0.16) for i, q in enumerate(v)]; R.tune(a, [(74, 1), (72, .5), (70, .5), (69, 1)], d, 'cello', 0.07, z, p=0.1); R.trem(a, z, 0.008, (81,), 15); R.cut(z, 0.02, 0.0)
    # the third one is quick
    a, z = SH['suitcase'], SH['out']; R.battle(a, z, 60 / ((z - a) / 4), [(34, 'M')], [(74, 1), (76, .5), (77, .5), (76, 1), (81, 1)], 1.0, fill=False, choir=0.06, mel=0.1, seed=41); R.cut(z, 0.03, 0.0)
    # eighty-three minutes: one chord that does not end well, then only the counter; everything that was runs into the last frame and stops
    a, m, e = SH['out'], SH['badge'], DUR - 0.03; R.hit(a, 0.6, (34, 46, 53, 58, 62), 17); R.ens((58, 62, 65, 69), a, m + 0.5, 0.05, 'strings', 0.05, 0.6).ens((34, 46), a, m + 0.5, 0.05, 'dark', 0.05, 0.6); R.low(m, e, 0.13, 0.4, 0.01); R.add(M.felt(38), CUE['badge'][0], 0.4).add(M.felt(50), CUE['badge'][0], 0.25); t = VO['a015'] + LINES['a015']['dur'] + 0.05; R.trem(t, e, 0.03, (62, 63), 13, up=3.0, fo=0.01); R.ens((74, 75), t, e, 0.03, 'strings', 0.8, 0.01, 8); R.swell(e, e - t, 0.5); R.rise(t, e, 0.45); R.cut(e, 0.006)
    return R.done(rms=-24, room=(1.7, 0.17))
HOLES = lambda: ((SH['eye'] + 0.03, SH['swat']), (CUE['crunch'][0] - 0.05, SH['gauge']), (SH['hush'] + 0.02, CUE['blast'][0]), (CUE['burst out'][0] - 0.04, CUE['burst out'][0]), (CUE['jam'][0] - 0.06, CUE['jam'][0]))      # where there is nothing, there is no hall either
def music():
    M.tune(300.0); y = np.zeros((N + SR * 6, 2))
    for t, x in ((0, music_hook()), (SH['lid'], music_night())): i = ns(t); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]
    for a, z in HOLES(): i, k, j = ns(a), ns(0.02), ns(z); y[i:i + k] *= np.linspace(1, 0, k)[:, None]; y[i + k:j] = 0
    return y[:N]


# ---- the desk ------------------------------------------------------------------------------------------------------------------------------------------------------
def ride():                                                                    # the hand on the music's fader: dB, straight lines between the moments
    s = SH; P = [(0, 0), (0.45, 0), (0.6, -3), (s['ring'], -3), (s['ring'] + 0.05, 1), (s['breakfast'], 1), (s['breakfast'] + 0.02, 3), (s['aim'], 3), (s['aim'] + 0.02, 7), (s['wheel'] - 0.02, 7), (s['wheel'], -3), (s['finger'], -2), (s['finger'] + 0.05, 2), (s['order'], 2), (s['volley'], 3), (s['back'], 3.5), (s['bite'], 4), (s['gauge'], 1), (s['ten'], 1), (s['ten'] + 0.02, 5), (s['stepback'], 5), (s['stepback'] + 0.02, 11), (s['hub'], 11), (s['hub'] + 0.05, 9), (s['lid'] - 0.3, 9), (s['lid'] - 0.02, 1),
        (s['lid'], 0), (s['desk'], 1), (s['press'], 2), (s['down'], 0), (s['dial'], 0), (s['dial'] + 0.2, 2), (s['hush'], 3), (s['drop'], 0), (s['flip'], 0), (s['flip'] + 0.3, 3), (s['jam'], 5), (s['jam'] + 0.1, 0), (s['column'], 3), (s['blue'], 1), (s['crowd'], 5), (s['wrong'], 6), (CUE['steps'][0], 5), (s['beam'], 4), (s['carry1'], 5), (s['boy'], 5), (s['boy'] + 0.1, 3), (s['suitcase'] - 0.02, 3), (s['suitcase'] + 0.02, 4), (s['out'], 3), (s['badge'], 5), (s['badge'] + 1.2, 5), (DUR - 0.6, 9), (DUR, 11)]
    return db(np.interp(np.arange(N) / SR, [a for a, _ in P], [g for _, g in P]))[:, None]
def main():
    want = [a for a in sys.argv[1:] if a in ('voice', 'sfx', 'music')] or ['voice', 'sfx', 'music']; P = {}
    for n, f in (('voice', voice), ('sfx', sfx), ('music', music)):
        p = B / f'stem_{n}.npy'
        if n in want or not p.exists() or np.load(p, mmap_mode='r').shape[0] != N: np.save(p, f().astype(np.float32))
        P[n] = np.load(p).astype(float)
    v = P['voice']; duck = S.envelope(v.mean(1))[:, None]; mid = S.sos('band', [280, 4200], 1); mids = lambda x: signal.sosfiltfilt(mid, x, axis=0); mu = P['music'] * ride() * (1 - 0.46 * duck); fx = P['sfx'] * (1 - 0.32 * duck); fx, mu = (x - 0.5 * duck * mids(x) for x in (fx, mu)); fx, mu = (np.stack([hp(x[:, k], 26) for k in range(2)], 1) for x in (fx, mu))
    q = lambda x: 20 * np.log10(S.rms(x) + 1e-9); f = S.sos('band', [300, 4000]); heard = lambda x: signal.sosfilt(f, x, axis=0); WORDS = [(VO[i] + a, VO[i] + z, i, w) for i in sorted(VO, key=VO.get) for w, a, z in LINES[i]['words']]; vm = heard(v); tt = np.arange(N) / SR
    # the guard: where a word would drown, everything else gives way for as long as it lasts, and only in the band where words live
    for _ in range(2):
        rest = heard(fx + mu); g = np.zeros(N)
        for a, z, i, w in WORDS:
            s = slice(ns(a), ns(z)); r = q(vm[s]) - q(rest[s])
            if r < 4: m = slice(ns(a - 0.12), ns(z + 0.16)); g[m] = np.minimum(g[m], np.interp(tt[m], [a - 0.08, a - 0.01, z, z + 0.12], [0, max(-9, r - 4), max(-9, r - 4), 0]))
        g = db(g)[:, None] - 1; fx, mu = fx + g * mids(fx), mu + g * mids(mu)
    pre = v + fx + mu; k = ns(0.012); pre[-k:] *= np.linspace(1, 0, k)[:, None]; mix = S.master_true(pre, -14.0); S.write(B / 'mix.wav', mix); g = db(-14.0 - S.lufs(pre))
    for n, x in (('voice', v), ('sfx', fx), ('music', mu)): S.write(B / f'{n}.wav', x * g)
    print(f'{DUR:.2f} s: {S.lufs(mix):.1f} LUFS, true peak {S.true_peak(mix):.1f}, gain {20 * np.log10(g):+.1f} dB; before it: voice {q(v):.1f}, sfx {q(fx):.1f}, music {q(mu):.1f}; limited {100 * np.mean(np.max(np.abs(pre * g), 1) > db(-1.3)):.2f} %')
    b_, m_ = heard(fx), heard(mu); low = [(q(vm[s]) - q(b_[s] + m_[s]), i, w, a, q(b_[s]) - q(m_[s])) for a, z, i, w in WORDS for s in (slice(ns(a), ns(z)),)]; print(f'{len(low)} words over the rest: middle {np.median([l[0] for l in low]):.1f} dB; less than 3 dB:', ', '.join(f'{i} {w} {t:.2f}s {r:+.1f} ({"sfx" if d > 0 else "music"})' for r, i, w, t, d in low if r < 3) or 'none')
    if '--table' in sys.argv:
        h = ns(0.5); print('   s   voice   sfx music |  mix')
        for i in range(0, N - h, h): s = slice(i, i + h); print(f'{i / SR:5.1f} {q(v[s] * g):6.1f} {q(fx[s] * g):6.1f} {q(mu[s] * g):6.1f} | {q(mix[s]):6.1f} ' + '#' * int(max(0, q(mix[s]) + 46)), next((n for n, t in SH.items() if i / SR <= t < (i + h) / SR), ''))


if __name__ == '__main__': main()
