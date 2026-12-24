#!/usr/bin/env python3
"""The sound of "Five tons", laid on the cues of the picture (build/breath/cues.json, `node render.mjs --ep breath --fps 60 --cues`).

    python3 episodes/breath/sound.py [--voice <folder with the takes>]     -> build/breath/mix.wav (+ voice.wav, sfx.wav, music.wav)

Built the way Miko's films are (measured, style guide, section 13): music almost all the time and a new cue with every scene, cuts on the beat, everything
drawn comes with a small sound of its own; before the blow the bed goes, 70 ms of nothing, then the blow in layers: a sub, a crunch in the middle, a tail of
air. The voice stands 10 dB over the bed.
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy import signal

HERE = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(HERE / 'tools'))
import sound as S, mk_sfx as X, mk_lib as L, mk_music as M
from sound import SR, T, bp, db, decay, fade, glide, hp, lp, noise, norm, ns, pan, reverb, saw, stereo

B = HERE / 'build' / 'breath'; INFO = json.loads((B / 'cues.json').read_text()); DUR = INFO['duration']; N = ns(DUR)
SH = {s['name']: s['t0'] for s in INFO['shots']}; CUE, VO = {}, {}
for c in INFO['cues']: (VO.__setitem__(c['id'], c['t']) if c['name'] == 'voice' else CUE.setdefault(c['name'], []).append(c['t']))
TAKES = Path(sys.argv[sys.argv.index('--voice') + 1]) if '--voice' in sys.argv else Path('/mnt/project-files/demo/breath/voice')
BEAT = 22 / 60; HIT = CUE['impact'][0]; FALL = CUE['fall'][0]


class Track:
    def __init__(self): self.b = np.zeros((N + SR * 4, 2))
    def put(self, x, t, level=None, p=None, rms=None):
        x = np.asarray(x, float); x = pan(x if x.ndim == 1 else x.mean(1), p) if p is not None else stereo(x)
        if level is not None: x = norm(x, db(level))
        if rms is not None: x = x * (db(rms) / S.rms(x))
        i = ns(max(0, t)); n = min(len(x), len(self.b) - i); self.b[i:i + n] += x[:n]; return self
    def cut(self, t, f=0.03, to=0.0): i = ns(t); k = ns(f); self.b[i:i + k] *= np.linspace(1, to, k)[:, None]; self.b[i + k:] *= to; return self


# ---- the voice: the first two lines in one breath, the third with room round it ---------------------------------------------------------------------------
def wav(name):
    import wave
    with wave.open(str(TAKES / f'{name}.wav')) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768; return x.reshape(-1, w.getnchannels()).mean(1), w.getframerate()
def voice():
    out = np.zeros((N + SR * 4, 2)); a, r = wav('all_tight_a'); b, r2 = wav('3_ball_a'); a = a[:int(2.86 * r)]; a[-int(0.02 * r):] *= np.linspace(1, 0, int(0.02 * r))
    for x, r0, t in ((a, r, VO['steel']), (b, r2, VO['ball'])):
        if r0 != SR: x = signal.resample_poly(x, SR, r0)
        x = hp(x, 75); x = S.shelf(x, 5200, 1.5); p = np.max(np.abs(x)); x = np.tanh(x / p * 1.8) / np.tanh(1.8) * p; q = np.abs(x); x = x * (db(-18.5) / S.rms(x[q > np.max(q) * 0.06])); i = ns(t); out[i:i + len(x)] += stereo(x)[:len(out) - i]
    return out[:N]


# ---- effects -------------------------------------------------------------------------------------------------------------------------------------------------
def sfx():
    K = Track(); room = lambda x, m=0.14, s=1.2: reverb(x, s, m)
    # the ball falls into its chain: air, links, a clang that rings on
    j = CUE['jerk'][0]; K.put(X.swing(0.24, 21, 2600, 320, 0.8), 0, -12, 0.3).put(L.chain(0.22, 60, 3), 0.0, -17, 0.3).put(room(L.lay(1.8, (0, L.clang(168, 1.7, 0.5, 2), 1), (0, X.punch(1.1, 4, 0.7), 1), (0.03, L.chain(0.7, 30, 5), 0.35)), 0.2), j, -7, 0.25).put(L.creak(0.6, 4, 30, 54), j + 0.32, -24, 0.3)
    # drawn things: a pop for every letter, chalk for the elephant
    K.put(X.pop(520, 3), 0.012, -15, -0.2); [K.put(X.pop(560 + 70 * i, 5 + i), CUE['letters'][0] + 0.034 * i, -17, -0.1 + 0.08 * i) for i in range(4)]; [K.put(X.pop(640 + 55 * i, 15 + i), CUE['letters'][1] + 0.03 * i, -17, 0.1 + 0.08 * i) for i in range(5)]
    c = CUE['chalk'][0]; [K.put(X.chalk(0.13), c + 0.13 * i, -20 - 2 * (i % 2), -0.45 + 0.1 * i) for i in range(4)]; K.put(L.creak(0.5, 6, 24, 40), 0.98, -25, -0.4)
    # the way down: air that rushes by, the tube that grows, a deep roar
    w = CUE['whoosh'][0]; K.put(X.swing(0.32, 23, 300, 3200, 0.6), w - 0.2, -14).put(X.rush(0.9, 7), w, -14).put(X.flyby(0.9, 9, 0.62, 520), w - 0.05, -9).put(np.sin(glide(240, 620, 0.26, 0.8)) * np.hanning(ns(0.26)), w, -24, 0.1).put(L.chain(0.7, 26, 9), w, -25, -0.3)
    # it comes: a whine that climbs through three shots; his head; a hush in the close-up, where only the heart is left
    h = SH['iris']; a, z = CUE['whine'][0] - 0.75, h; d = z - a; u = np.linspace(0, 1, ns(d)); f = 900 * 2 ** (u * 0.95); ph = 2 * np.pi * np.cumsum(f) / SR; K.put((np.sin(ph) + 0.35 * np.sin(2.01 * ph) + 0.4 * bp(noise(d, 5), 1200, 5200)) * u ** 2.2, a, -20)
    t = SH['hears']; K.put(X.swing(0.2, 25, 700, 2600, 0.2), CUE['turn'][0] - 0.02, -19).put(X.cloth(0.25, 7), t + 0.12, -24).put(X.pop(1500, 8), t + 0.05, -28)
    t = SH['eyes']; K.put(X.swing(0.3, 27, 240, 1500, 0.9), t - 0.05, -16).put(S.sub(0.36, 40, 74), t, -14); K.cut(h, 0.02)
    # one eye: the world is gone, only his heart, a thin tone and a breath of air that is drawn in
    e = HIT - 0.072; K.put(S.heart(), h + 0.03, -16).put(S.heart(), h + 0.27, -18).put(lp(np.sin(ph[-ns(0.4):] * 0.5), 900) * np.hanning(ns(0.4)), h + 0.02, -30).put(X.pop(1500, 41), h + 0.22, -30).put(X.suck(0.3, 43), e - 0.3, -23); K.cut(e, 0.012)
    # nothing for four frames; the blow
    K.put(L.blast(2.6, 5, 1.0), HIT, -1.0).put(S.sub(1.1, 78, 24), HIT, -4).put(norm(bp(noise(0.5, 31), 260, 1050)) * decay(0.5, 0.075), HIT, -5).put(room(L.clang(122, 2.2, 0.7, 7), 0.3, 1.8), HIT, -9, -0.15).put(hp(noise(0.2, 33), 2600) * decay(0.2, 0.02), HIT, -8)
    K.put(L.wall(1.9, 11, 0.8, 0.05), HIT + 0.03, -7).put(X.rush(0.9, 13), HIT + 0.05, -14).put(L.grit(1.2, 60, (260, 1900), 9, 1.3), HIT + 0.22, -14).put(X.ringing(1.2, 2500), HIT + 0.1, -33)
    # the force runs through him into the ground
    f0 = CUE['force'][0]; d = 0.42; K.put(np.sin(glide(520, 70, d, 0.6)) * np.hanning(ns(d)) ** 0.6, f0, -15).put(X.swing(0.4, 29, 1800, 240, 0.8), f0, -17).put(X.pop(360, 11), f0 + 0.38, -17, -0.4).put(X.pop(420, 12), f0 + 0.42, -17, 0.4).put(X.punch(0.6, 15, 0.6), f0 + 0.38, -12)
    # steel gives way, three times, each time worse; then all of it
    for i, t in enumerate(CUE['crack']):
        K.put(X.crack(21 + i, 620 + 120 * i), t, -6 - 2 * (i < 2), -0.25).put(X.crack(31 + i, 1500), t + 0.03, -11, -0.35).put(L.clang(300 - 40 * i, 0.9, 0.22, 11 + i), t, -14, -0.3).put(X.groan(0.5, 47 + i, 26, 62), t + 0.02, -17); [K.put(X.crack(41 + 7 * i + k, 1100 + 260 * k), t + 0.05 + 0.041 * k + 0.012 * (k % 3), -16 - k, -0.4 + 0.12 * k) for k in range(3 + 2 * i)]
        [K.put(L.clink(2100 + 310 * k, 0.12, 0.03), t + 0.1 + 0.055 * k + 0.03 * (k % 2), -24 - k, 0.35 - 0.15 * k) for k in range(2 + i)]      # chips
    K.put(X.chalk(0.26), SH['breaks'] + 0.3, -20, -0.3).put(X.pop(1500, 31), SH['breaks'] + 2 * BEAT + 0.24, -25, 0.1); K.cut(FALL - 0.07, 0.015)      # he blinks into the camera
    K.put(L.smash(1.3, 17, 0.8, (300, 2400)), FALL, -3.5, -0.2).put(L.clang(205, 1.6, 0.4, 19), FALL, -8, -0.25).put(L.clang(331, 1.2, 0.3, 21), FALL + 0.05, -12, -0.4).put(L.chain(0.8, 34, 13), FALL + 0.02, -15, -0.2)
    [K.put(L.clink((1650, 2050, 2480, 1820, 2720, 2260)[i % 6], 0.35, 0.09), FALL + 0.08 + 0.034 * i + 0.02 * (i % 3), -17 - 0.6 * i, -0.6 + 0.11 * i) for i in range(12)]      # the bolts
    t = CUE['land'][0] - 0.03
    for i, (dt, fr, lv) in enumerate(((0, 92, -4.5), (0.075, 128, -7), (0.16, 110, -8), (0.25, 170, -13), (0.38, 230, -18))): K.put(room(L.lay(1.2, (0, X.punch(1.2, 51 + i, 0.62), 1), (0, L.clang(fr * 1.7, 1.1, 0.26, 23 + i), 0.5), (0.01, L.grit(0.5, 14, (300, 1800), 25 + i), 0.3)), 0.12), t + dt, lv, -0.35 + 0.12 * i)
    K.put(X.pop(1500, 33), FALL + 0.54, -26).put(X.pop(1500, 35), FALL + 0.88, -25)
    return K.b[:N]


# ---- music: drums that run at him; a hole; a low wait with single plucks; a hole; two notes and a full stop --------------------------------------------------
def music():
    M.tune(293.66); Q = M.Band(0, DUR); b = Q.b; p = BEAT; z = SH['iris']
    S.drums(b, 0, z, p, 3, 1.0, (0, 1.5, 2, 3, 3.5), (1, 3)); S.bassline(b, 0, z, p, [38, 38, 41], 0.36); S.ostinato(b, 0, z, [(50, 3), (50, 3), (51, 4), (53, 3)], p / 4, 0.1, per=8, rise_=S.ramp(0, z, 0.7, 1.35), f=3000, seed=5)
    Q.hit(0, 1.0, (38, 50, 57, 62)); [Q.stab(k * p, (50, 53, 57) if k < 4 else (51, 55, 58), 0.07 + 0.008 * k, 0.24, 0.1, 2300) for k in (1.5, 3, 4, 5.5)]; Q.hit(4 * p, 0.9, (39, 51, 58, 63), 2); Q.roll(5 * p, z, 0.1, 0.6); Q.trem(6 * p, z, 0.03, (62, 63), 15); Q.rise(4 * p, z, 0.5); Q.cut(z, 0.02, 0.0)
    Q.hit(HIT, 1.7, (26, 38, 50, 57, 62), 6); Q.boom(HIT, 1.0); Q.low(HIT, SH['breaks'] + 0.3, 0.1, 0.02, 0.5)
    a = SH['breaks'] - 0.0; g = HIT + 3 * p
    for k, (n, v) in enumerate(((38, 1), (None, 0), (45, 0.7), (None, 0), (39, 1), (None, 0), (46, 0.7), (None, 0))):      # eighths from the eleventh beat to the fall
        t = g + k * p / 2
        if n and t < FALL - 0.1: Q.add(M.upright(n), t, 0.5 * v).add(M.pizz(n + 24, 0.5, 3 + k), t, 0.3 * v, 0.2)
        if t < FALL - 0.1: Q.add(M.kit('hat'), t, 0.09, 0.3).add(M.kit('rim'), t + p / 4, 0.05, -0.3)
    Q.air(g, FALL - 0.08, 0.03, (57, 62, 63), 700, 0.4, 0.02); Q.trem(g + 2 * p, FALL - 0.08, 0.026, (74, 75), 13, 3000, 0.5, 0.01); Q.rise(g + 2 * p, FALL - 0.08, 0.35); Q.cut(FALL - 0.08, 0.015, 0.0)
    Q.hit(FALL, 1.2, (38, 50, 57, 62, 65), 8); Q.cut(FALL + 0.5, 0.25, 0.25); e = FALL + 2 * p; [Q.add(M.pizz(n, 0.6, 21 + i), e + i * p / 2, 0.85).add(M.upright(n - 24), e + i * p / 2, 0.75) for i, n in enumerate((69, 62))]; Q.add(M.kit('kick'), e + p / 2, 0.9).stab(e + p / 2, (50, 57, 62), 0.09, 0.3, 0.12, 2200)
    y = Q.done(rms=-24, room=(1.3, 0.14))[:N]
    for a, z in ((SH['iris'] + 0.02, HIT), (FALL - 0.065, FALL)): i, k, j = ns(a), ns(0.01), ns(z); y[i:i + k] *= np.linspace(1, 0, k)[:, None]; y[i + k:j] = 0      # where there is nothing, there is no hall either
    return y


def main():
    v, fx, mu = voice(), sfx(), music(); duck = S.envelope(v.mean(1))[:, None]; tt = np.arange(N) / SR; ride = db(np.interp(tt, [0, SH['iris'] - 0.2, SH['iris'], HIT, SH['breaks'], FALL, FALL + 0.6, DUR], [1.5, 1.5, 6, 2, 6.5, 6, 5, 6]))[:, None]
    n1, n2 = VO['ball'], VO['ball'] + 1.857      # "And" and "is": two small words in the tail of a big noise
    low = db(np.interp(tt, [n1 - 0.06, n1 + 0.01, n1 + 0.16, n1 + 0.3, n2 - 0.05, n2, n2 + 0.17, n2 + 0.22], [0, -4.5, -4.5, 0, 0, -6, -6, 0]))[:, None]
    mu = mu * ride * (1 - 0.42 * duck); fx = fx * low * (1 - 0.32 * duck); bus = fx + mu; bus = bus - 0.5 * duck * signal.sosfiltfilt(S.sos('band', [280, 4200], 1), bus, axis=0); bus = np.stack([hp(bus[:, k], 26) for k in range(2)], 1); pre = v + bus; k = ns(0.12); pre[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.3
    mix = S.master(pre, -14.0); S.write(B / 'mix.wav', mix); g = db(-14.0 - S.lufs(pre)); q = lambda x: 20 * np.log10(S.rms(x) + 1e-9)
    for n, x in (('voice', v), ('sfx', fx), ('music', mu)): S.write(B / f'{n}.wav', x * g)
    print(f'{DUR:.2f} s: {S.lufs(mix):.1f} LUFS, true peak {S.true_peak(mix):.1f}, gain {20 * np.log10(g):+.1f} dB; before it: voice {q(v):.1f}, sfx {q(fx):.1f}, music {q(mu):.1f}; limited {100 * np.mean(np.max(np.abs(pre * g), 1) > db(-1.3)):.2f} %')


if __name__ == '__main__': main()
