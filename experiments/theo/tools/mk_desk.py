#!/usr/bin/env python3
"""The desk of a drawn episode: the clock of the film with its words, the voice, and the way voice, effects and music are put together.

    D = Desk(build / 'cues.json', episode / 'timings.json', build)          # D.SH / D.END: shots, D.VO: lines, D.word('a017', 4): when a word begins
    C = D.part('run', 'back2door')                                          # the cues between two shots, name -> times: every chapter counts its own
    K = D.track(); K.put(x, t, -12, 0.3).named('ticks10', t).cut(t)         # effects: a peak level in dB, a place left..right
    D.mix({'voice': v, 'sfx': fx, 'music': mu}, ride, 'mix.wav')            # the voice pushes the rest down, a guard for single words, -14 LUFS, -1 dBTP

The cues come from `node render.mjs --ep <ep> --fps 60 --cues` (with --q part=... for single chapters). Used by the sound script of an episode; first in episode 4, chapters II and III.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
sys.path.insert(0, str(Path(__file__).resolve().parent))
import sound as S, mk_sfx as X, mk_lib as L
from sound import SR, db, hp, norm, ns, pan, reverb, stereo

LEAD = 0.034                                                                   # what a take has in front of its first word
CHAIN = 'highpass=f=70,acompressor=threshold=0.045:ratio=2.6:attack=6:release=110:knee=4'
q_ = lambda x: 20 * np.log10(S.rms(x) + 1e-9)
def speech(x): a = np.abs(x); return S.rms(x[a > np.max(a) * 0.06])             # how loud somebody speaks, the pauses left out


class Track:
    def __init__(self, n): self.b = np.zeros((n + SR * 6, 2))
    def put(self, x, t, level=None, p=None, rms=None):
        x = np.asarray(x, float); x = pan(x if x.ndim == 1 else x.mean(1), p) if p is not None else stereo(x)
        if level is not None: x = norm(x, db(level))
        if rms is not None: x = x * (db(rms) / S.rms(x))
        i = ns(max(0, t)); n = min(len(x), len(self.b) - i); self.b[i:i + n] += x[:n]; return self
    def named(self, name, t, more=0.0, p=None, seed=1):                        # a sound of the library (mk_lib) by its name, at the loudness it was given there
        x, lv, how = L.make(name, seed); return self.put(x, t, p=p, **({'level': lv + more} if how == 'peak' else {'rms': lv + more}))
    def cut(self, t, f=0.02, to=0.0): i = ns(t); k = ns(f); self.b[i:i + k] *= np.linspace(1, to, k)[:, None]; self.b[i + k:] *= to; return self      # ends what still rings
    def pops(self, t, n, dt=0.03, level=-19, f=520, up=45, p=0.0, seed=1): [self.put(X.pop(f + up * i, seed + i), t + dt * i, level - 1.5 * (i % 2), p + 0.05 * (i - n / 2)) for i in range(n)]; return self      # a pop for every letter


class Desk:
    def __init__(self, cues, timings, build):
        self.info = json.loads(Path(cues).read_text()); self.L = json.loads(Path(timings).read_text())['lines']; self.B = Path(build); self.DUR = self.info['duration']; self.N = ns(self.DUR)
        self.SH = {s['name']: s['t0'] for s in self.info['shots']}; self.END = {s['name']: s['t1'] for s in self.info['shots']}; self.VO = {c['id']: c['t'] for c in self.info['cues'] if c['name'] == 'voice'}
    def word(self, i, k): return self.VO[i] + self.L[i]['words'][k][1]
    def part(self, a, z):
        C = {}; a, z = self.SH[a], self.END[z]
        for c in sorted(self.info['cues'], key=lambda c: c['t']):
            if c['name'] != 'voice' and a - 1e-6 <= c['t'] < z - 1e-6: C.setdefault(c['name'], []).append(c['t'])
        return C
    def track(self): return Track(self.N)
    def voice(self, level=-18.5, touch=None):                                  # every line at one loudness; touch: {line: what the place does to it}
        out = np.zeros((self.N + SR * 4, 2))
        for i, t in self.VO.items():
            x = S.read(self.B / 'voice' / f'{i}.wav'); x = x if x.ndim == 1 else x.mean(1); x = x * db(-23.5) / speech(x)
            x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', CHAIN, '-f', 'f32le', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout, '<f4').astype(float)
            p = np.max(np.abs(x)); x = np.tanh(x / p * 1.5) / np.tanh(1.5) * p; x = x * db(level) / speech(x); j = ns(t - LEAD); y = stereo(x) if not (touch and i in touch) else stereo(touch[i](x)); out[j:j + len(y)] += y[:len(out) - j]
        return out[:self.N]
    def mix(self, P, ride, name='mix.wav', table=False, target=-14.0, least=4.0):
        N, VO, B = self.N, self.VO, self.B; v = P['voice']; duck = S.envelope(v.mean(1))[:, None]; mid = S.sos('band', [280, 4200], 1); mids = lambda x: signal.sosfiltfilt(mid, x, axis=0)
        mu = P['music'] * ride * (1 - 0.46 * duck); fx = P['sfx'] * (1 - 0.32 * duck); fx, mu = (x - 0.5 * duck * mids(x) for x in (fx, mu)); fx, mu = (np.stack([hp(x[:, k], 26) for k in range(2)], 1) for x in (fx, mu))
        f = S.sos('band', [300, 4000]); heard = lambda x: signal.sosfilt(f, x, axis=0); WORDS = [(VO[i] + a, VO[i] + z, i, w) for i in sorted(VO, key=VO.get) for w, a, z in self.L[i]['words']]; vm = heard(v); tt = np.arange(N) / SR
        # the guard: where a word would drown, everything else gives way for as long as it lasts, and only in the band where words live
        for _ in range(2):
            rest = heard(fx + mu); g = np.zeros(N)
            for a, z, i, w in WORDS:
                s = slice(ns(a), ns(z)); r = q_(vm[s]) - q_(rest[s])
                if r < least: m = slice(ns(max(0, a - 0.12)), ns(z + 0.16)); g[m] = np.minimum(g[m], np.interp(tt[m], [a - 0.08, a - 0.01, z, z + 0.12], [0, max(-9, r - least), max(-9, r - least), 0]))
            g = db(g)[:, None] - 1; fx, mu = fx + g * mids(fx), mu + g * mids(mu)
        pre = v + fx + mu; k = ns(0.012); pre[-k:] *= np.linspace(1, 0, k)[:, None]; mix = S.master_true(pre, target); S.write(B / name, mix); g = db(target - S.lufs(pre)); stem = Path(name).stem
        for n, x in (('voice', v), ('sfx', fx), ('music', mu)): S.write(B / f'{stem}_{n}.wav', x * g)
        print(f'{self.DUR:.2f} s: {S.lufs(mix):.1f} LUFS, true peak {S.true_peak(mix):.1f}, gain {20 * np.log10(g):+.1f} dB; before it: voice {q_(v):.1f}, sfx {q_(fx):.1f}, music {q_(mu):.1f}; limited {100 * np.mean(np.max(np.abs(pre * g), 1) > db(-1.3)):.2f} %')
        b_, m_ = heard(fx), heard(mu); low = [(q_(vm[s]) - q_(b_[s] + m_[s]), i, w, a, q_(b_[s]) - q_(m_[s])) for a, z, i, w in WORDS for s in (slice(ns(a), ns(z)),)]
        print(f'{len(low)} words over the rest: middle {np.median([l[0] for l in low]):.1f} dB; less than 3 dB:', ', '.join(f'{i} {w} {t:.2f}s {r:+.1f} ({"sfx" if d > 0 else "music"})' for r, i, w, t, d in low if r < 3) or 'none')
        if table:
            h = ns(0.5); print('   s   voice   sfx music |  mix')
            for i in range(0, N - h, h): s = slice(i, i + h); print(f'{i / SR:5.1f} {q_(v[s] * g):6.1f} {q_(fx[s] * g):6.1f} {q_(mu[s] * g):6.1f} | {q_(mix[s]):6.1f} ' + '#' * int(max(0, q_(mix[s]) + 46)), next((n for n, t in self.SH.items() if i / SR <= t < (i + h) / SR), ''))
        return mix
