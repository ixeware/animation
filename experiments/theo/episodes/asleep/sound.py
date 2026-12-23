#!/usr/bin/env python3
"""The sound of episode 3, laid on the cues of the picture.

    node render.mjs --ep asleep --cues && cp build/asleep/cues.json build/asleep/film.json      the list of all cues of the whole film
    python3 episodes/asleep/sound.py voice sfx air       these stems (build/asleep/stem_<name>.npy, float32, the whole film)
    python3 episodes/asleep/sound.py music [piece ...]   the score, or only these pieces of it (build/asleep/music/<piece>.npy); pieces are in score*.py
    python3 episodes/asleep/sound.py mix                 everything together at -14 LUFS -> build/asleep/mix.wav
    python3 episodes/asleep/sound.py master              only the last step of it: the gain and the limiter (true peaks under -1.3 dB)
    python3 episodes/asleep/sound.py bit 120 150         only this stretch, at the gain of the last whole mix -> build/asleep/bit.wav

The scheme: the hum of the mains (60, 120, 240, 360 Hz) runs under every scene to the power cut of chapter XII and the music stands in its key; a blow = air + a body
+ a sub that falls; the buzzer of the dryer cuts everything to zero, always with the same sound; where the script asks for silence, there is none of anything.
"""
import json, subprocess, sys, time
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent)); from times import *
sys.path.insert(0, str(HERE / 'tools'))
import sound as S, mk_sfx as X, mk_lib as L
from sound import SR, T, bp, db, fade, hp, lp, noise, ns, pan, reverb, rng, stereo
N = ns(DUR); (B / 'music').mkdir(exist_ok=True); CH = 60 * SR                  # long work goes minute by minute
def stem(name, new=False): p = B / f'stem_{name}.npy'; return np.lib.format.open_memmap(p, mode='w+', dtype=np.float32, shape=(N, 2)) if new else np.load(p, mmap_mode='r')
def lay(b, x, t, g=1.0):
    x = stereo(np.asarray(x)); i = ns(t)
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(b) - i)
    if n > 0: b[i:i + n] += (x[:n] * g).astype(np.float32)
def cutoff(b, t, f=0.008, to=0.0, tail=9.0): i = ns(t); k = ns(f); j = min(len(b), i + ns(tail)); b[i:i + k] *= np.linspace(1, to, k, dtype=np.float32)[:, None]; b[i + k:j] *= np.float32(to)        # ends everything that still rings

# ---- when nothing may sound: (from, to, what is left of the air, what is left of the hum) ---------------------------------------------------------------
BUZZ = [c['t'] for c in CUES if c['name'] == 'buzzer']
ALLCUT = BUZZ + [c['t'] for c in CUES if c['name'] in ('silence_all', 'dead_air', 'mute') or c['name'] == 'silence' and c['t'] > 480]

# ---- voices ---------------------------------------------------------------------------------------------------------------------------------------------
def speech(x): a = np.abs(x); return S.rms(x[a > np.max(a) * 0.06])
def squeeze(x, k): p = np.max(np.abs(x)); return np.tanh(x / p * k) / np.tanh(k) * p
LV = dict(nar=-19.0, june=-19.5, noon=-19.3, theo=-19.5, theo6=-20.5); SQ = dict(nar=1.6, june=1.8, noon=1.8, theo=2.0, theo6=1.8)
HALL = dict(arena=(1.7, .2), ring=(1.7, .2), hall=(1.4, .18), laundry=(.6, .12), home=(.45, .1), attic=(.5, .1), street=(.9, .08), night=(.9, .1), void=(.8, .1))
WHISPER = {'a197': (0.86, -21.0)}                                              # his last two words: slower and closer
def voice():
    out = stem('voice', True)
    for i, t in VO.items():
        by = TEXT[i]['by']; x = S.read(B / 'voice' / f'{i}.wav'); lv = LV[by]
        if i in WHISPER:
            k, lv = WHISPER[i]; p = B / 'slow.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(B / 'voice' / f'{i}.wav'), '-af', f'rubberband=tempo={k}', str(p)], check=True); x = S.read(p); p.unlink()
        x = hp(x, 75); x = S.shelf(x, 6500, -3.0 if by == 'nar' else -2.0); x = squeeze(x, SQ[by]); x = x * db(lv) / speech(x)
        if by != 'nar': sz, m = HALL[place(t)]; x = reverb(x, sz, m * (0.6 if i in WHISPER else 1))
        lay(out, x, t)
    out.flush()

# ---- effects: every cue of the film by its name; a few of them moved, louder, softer or left out -----------------------------------------------------------
FIX = {}                                                                      # (part, name) or (part, name, k): dict(g=dB, dt=s, drop=True, seed=n)
def fix(p, names, **k): [FIX.__setitem__((p,) + tuple(n.split('#')) if '#' in n else (p, n), k) for n in names.split()]
MORE = []                                                                     # (time, name or sound function, level in dB, seed): what the pictures have no cue for
import fixes
fixes.load(sys.modules[__name__])
SMALL = {'step', 'steps', 'foot', 'bare', 'slip', 'cloth', 'paper', 'pop', 'coin', 'drip', 'pen', 'tick', 'wood', 'creak'}
def sfx():
    out = stem('sfx', True); count = {}; ev = []
    for c in CUES:
        p = part(c['t']); k = count[(p, c['name'])] = count.get((p, c['name']), -1) + 1; f = {**FIX.get((p, c['name']), {}), **FIX.get((p, c['name'], str(k)), {})}
        if not f.get('drop'): ev.append((c['t'] + f.get('dt', 0), c['name'], f.get('g', 0), f.get('seed', k + 1), f.get('as')))
    ev += [(t, n, g, s, None) for t, n, g, s in MORE]; ev.sort(key=lambda e: e[0]); cuts = sorted(ALLCUT); j = 0; r = rng(4)
    for t, n, g, s, alias in ev:
        while j < len(cuts) and cuts[j] <= t + 1e-6: cutoff(out, cuts[j]); j += 1
        q = L.make(alias or n, s)
        if q is None: continue
        x, lv, kind = q; x = np.asarray(x, float); sz, m = HALL[place(min(t, DUR - 0.01)) or 'void']; k = db(lv + g) / (np.max(np.abs(x)) if kind == 'peak' else S.rms(x) + 1e-9)
        if n.split('_')[0] in SMALL: x = pan(x if x.ndim == 1 else x.mean(1), r.uniform(-0.25, 0.25))
        lay(out, reverb(x, sz, m * 0.75), t, k)
    for t in cuts[j:]: cutoff(out, t)
    bz = L.buzzer(); [lay(out, reverb(bz, *HALL[place(t)]), t, db(-5) / np.max(np.abs(bz))) for t in BUZZ]; out.flush()

# ---- the air of the places, and the hum --------------------------------------------------------------------------------------------------------------------
def lines_(P, t): P = sorted(P); return np.interp(t, [p for p, _ in P], [g for _, g in P])
def loop(x, n, f=0.4):                                                        # a texture made endless: the end melts into the beginning
    k = ns(f); w = np.linspace(0, 1, k)[:, None]; y = x[:-k].copy(); y[:k] = y[:k] * np.sqrt(w) + x[-k:] * np.sqrt(1 - w); return np.tile(y, (n // len(y) + 1, 1))[:n]
def airs():
    d = 22
    crowd = lp(stereo(S.murmur(d, 109))[:, 0], 5200); crowd2 = lp(stereo(S.murmur(d, 117))[:, 0], 5200); arena = np.stack([crowd, crowd2], 1); arena = reverb(arena, 2.0, 0.5)[:ns(d)]
    hall_ = reverb(np.stack([lp(stereo(S.murmur(d, 121))[:, 0], 2600), lp(stereo(S.murmur(d, 123))[:, 0], 2600)], 1), 1.6, 0.5)[:ns(d)]
    drums = sum(np.roll(stereo(np.tile(L.tumble(4.0, 1.45 + 0.13 * k, 3 + k), 6 if stereo(L.tumble(4.0, 1.45, 3)).ndim == 1 else (6, 1)))[:ns(d)], ns(0.37 * k), 0) * (1, .7, .5)[k] for k in range(3)); laundry = np.stack([lp(drums[:, k], 1400) for k in range(2)], 1); laundry = laundry / S.rms(laundry) + 0.5 * np.stack([bp(noise(d, 60 + k), 120, 900) for k in range(2)], 1) / S.rms(bp(noise(4, 60), 120, 900))
    wind = np.stack([lp(noise(d, 70 + k), 420) * (0.7 + 0.3 * np.sin(2 * np.pi * (0.11 + 0.03 * k) * T(d) + k)) for k in range(2)], 1); wind /= S.rms(wind)
    cr = np.sin(2 * np.pi * 4300 * T(d)) * np.clip(np.sin(2 * np.pi * 31 * T(d)), 0, 1) * (np.sin(2 * np.pi * 0.8 * T(d)) > 0.1) + 0.6 * np.sin(2 * np.pi * 3900 * T(d)) * np.clip(np.sin(2 * np.pi * 27 * T(d)), 0, 1) * (np.sin(2 * np.pi * 0.63 * T(d) + 2) > 0.2); night = wind * 0.8 + pan(lp(cr, 6000) / S.rms(cr) * 0.35, 0.3)
    far = np.stack([lp(noise(d, 80 + k), 260) for k in range(2)], 1); far /= S.rms(far); street = far + 0.35 * wind
    room_ = np.stack([lp(noise(d, 90 + k), 300) for k in range(2)], 1); room_ /= S.rms(room_)
    return {k: (v / S.rms(v)).astype(np.float32) for k, v in dict(arena=arena, ring=arena, hall=hall_, laundry=laundry, street=street, night=night, home=room_, attic=room_, void=room_).items()}
AIR = dict(arena=-37, ring=-37, hall=-41, laundry=-43, street=-46, night=-45, home=-52, attic=-51, void=-60)
HUM = dict(arena=-53, ring=-53, hall=-51, laundry=-44, street=-50, night=-48, home=-51, attic=-51, void=-55)
def runs(key):                                                                # stretches of film with one place
    out = []
    for s in SHOTS:
        k = key(s)
        if out and out[-1][2] == k: out[-1][1] = s['t1']
        else: out.append([s['t0'], s['t1'], k])
    return out
def air():
    out = stem('air', True); A = airs()
    for a, z, w in runs(lambda s: s['w']):
        x = A[w]; i, j = ns(max(0, a - 0.06)), min(N, ns(z + 0.06)); y = x[(np.arange(j - i) + i) % len(x)]; out[i:j] += fade(y, 0.12, 0.12) * np.float32(db(AIR[w]))
    P = fixes.AIR(sys.modules[__name__]); step = 480; g = np.repeat(db(lines_(P, np.arange(0, N, step) / SR)), step)[:N].astype(np.float32)
    for i in range(0, N, CH): out[i:i + CH] *= g[i:i + CH, None]
    for t in BUZZ: cutoff(out, t, tail=0.6)
    out.flush()
def hum():
    out = stem('hum', True); base = [(0, HUM[SHOTS[0]['w']])]
    for a, z, w in runs(lambda s: s['w']): base += [(a + 0.01, HUM[w]), (z - 0.01, HUM[w])]
    tt = np.arange(0, N, 480) / SR; lv = lines_(base, tt); th = np.full(len(tt), 0.66)      # th: how many of the overtones are there, 0..1
    for seg in fixes.HUM(sys.modules[__name__]): m = (tt >= seg[0][0]) & (tt < seg[-1][0]); lv[m] = lines_([q[:2] for q in seg], tt[m]); th[m] = lines_([(q[0], q[2]) for q in seg if len(q) > 2] or [(0, 0.66)], tt[m])
    lv = uniform_filter1d(lv, 5)
    r = rng(8)
    for i in range(0, N, CH):
        n = min(CH, N - i); t = (np.arange(n) + i) / SR; g = np.interp(t, tt, db(lv)); q = np.interp(t, tt, th); am = 1 + 0.06 * np.sin(2 * np.pi * 0.37 * t) + 0.04 * np.sin(2 * np.pi * 7.5 * t)
        part_ = lambda k, a: a * np.sin(2 * np.pi * 60 * k * t + k * 0.7)
        x = part_(1, .5) + part_(2, 1.0) + np.clip(q * 3, 0, 1) * (part_(4, .55) + part_(3, .16)) + np.clip(q * 3 - 1, 0, 1) * (part_(6, .3) + part_(8, .16)) + np.clip(q * 3 - 2, 0, 1) * (part_(10, .08) + part_(12, .05) + part_(20, .03)); x = x * am / 0.95; w = 0.04 * np.sin(2 * np.pi * 240 * t + 1.1) * q
        out[i:i + n] = np.stack([(x + w) * g, (x - w) * g], 1).astype(np.float32)
    for t in BUZZ: cutoff(out, t, 0.004, tail=fixes.AFTER.get(round(t), 0.8))
    out.flush()

# ---- the score ------------------------------------------------------------------------------------------------------------------------------------------------
def piece(name):
    import mk_music as M, score; M.tune(240); t0 = time.time(); a, x = score.PIECES[name](); np.save(B / 'music' / f'{name}.npy', x.astype(np.float32)); (B / 'music' / f'{name}.json').write_text(json.dumps(dict(a=a, n=len(x)))); return name, a, len(x) / SR, 20 * np.log10(S.rms(x)), time.time() - t0
def music(names):
    import score; names = names or list(score.PIECES)
    with Pool(2) as P:
        for r in P.imap_unordered(piece, names): print('%-14s from %7.2f, %5.1f s, %6.1f dB, made in %.1f s' % r)
def score_bus(i, n):                                                          # the music between two samples, all pieces added
    import score; out = np.zeros((n, 2), np.float32)
    for name in score.PIECES:
        p = B / 'music' / f'{name}.json'
        if not p.exists(): continue
        q = json.loads(p.read_text()); k = ns(q['a']); a, z = max(i, k), min(i + n, k + q['n'])
        if a < z:
            x = np.array(np.load(B / 'music' / f'{name}.npy', mmap_mode='r')[a - k:z - k]); h = fixes.HARD.get(name)
            if h: j = ns(h) - a; f = ns(0.006); u = np.clip((np.arange(len(x)) - j) / f, 0, 1).astype(np.float32); x *= (1 - u)[:, None]      # here even the hall falls silent
            out[a - i:z - i] += x
    return out

# ---- the mix -----------------------------------------------------------------------------------------------------------------------------------------------------
def envelope(x, att=0.03, rel=0.35):                                          # how loud the voice is, 0..1, with a slow release; 1 ms steps
    h = 48; n = len(x) // h * h; e = np.sqrt(np.mean(x[:n].reshape(-1, h) ** 2, 1)); e = np.clip(e / db(-20.5), 0, 1); y = 0.0; ka, kr = np.exp(-h / (att * SR)), np.exp(-h / (rel * SR)); o = np.empty_like(e)
    for i, v in enumerate(e): y = v + (y - v) * (ka if v > y else kr); o[i] = y
    return np.interp(np.arange(len(x)), np.arange(len(o)) * h, o).astype(np.float32)
MUSIC = -4.0                                                                   # one fader for the whole score, dB
REF = 6.5                                                                      # about what the whole film is raised by at the end: levels below are meant as they are heard, in LUFS
def tame(x, d, quiet, spoken, ratio):                                          # what is louder than a ceiling is pressed; under a voice the ceiling is lower.  Measured in the approved minute: blows no louder than -8 LUFS over a second, -13 under a voice
    h = 480; m = len(x) // h; y = kweight(x); e = uniform_filter1d(np.sum(y[:m * h].reshape(m, h, 2) ** 2, (1, 2)) / h, 40); l = -0.691 + 10 * np.log10(e + 1e-12) + REF; over = np.maximum(0, l - (quiet + (spoken - quiet) * d[:m * h:h, 0])); g = uniform_filter1d(-over * (1 - 1 / ratio), 9)
    return x * db(np.interp(np.arange(len(x)), np.arange(m) * h + h / 2, g))[:, None]
def bus(i, n):                                                                 # voice, and everything else under it
    pad_ = ns(1.0); a = max(0, i - pad_); z = min(N, i + n + pad_); v = np.array(stem('voice')[a:z], float); d = envelope(v.mean(1))[:, None]; fx = np.array(stem('sfx')[a:z], float) * (1 - 0.3 * d); ar = np.array(stem('air')[a:z], float) * (1 - 0.35 * d) + np.array(stem('hum')[a:z], float); mu = score_bus(a, z - a).astype(float) * db(MUSIC) * (1 - 0.42 * d)
    fx = tame(fx, d, -12.0, -17.0, 2.2); mu = tame(mu, d, -14.0, -24.0, 2.0); e = np.zeros(z - a); t = np.arange(z - a)
    for k, g in fixes.DUCK.items():                                            # lines that were hard to make out: everything else steps back by hand
        i0, i1 = ns(V(k) - 0.12) - a, ns(VE(k) + 0.1) - a
        if i1 > 0 and i0 < z - a: e += g * np.clip(np.minimum((t - i0) / ns(0.12), (i1 - t) / ns(0.2)), 0, 1)
    if np.any(e): u = db(e)[:, None]; fx, mu, ar = fx * u, mu * u, ar * u
    st = {}; bq = S.sos('band', [280, 4200], 1); hq = S.sos('high', 24)          # under a voice everything steps back, and the middle of it, where the words are, twice
    for k, x, m in (('sfx', fx, 0.4), ('music', mu, 0.52), ('air', ar, 0.45)): x = x - m * d * signal.sosfiltfilt(bq, x, axis=0); st[k] = signal.sosfiltfilt(hq, x, axis=0)[i - a:i - a + n]
    st['voice'] = v[i - a:i - a + n]; return sum(st.values()), st
def true(x): return np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)             # the peaks between the samples too: a phone and an encoder see those
def limit(x, ceil=db(-1.4), look=0.004): peak = true(x); n = ns(look); need = np.minimum(1, ceil / np.maximum(maximum_filter1d(peak, 2 * n + 1), 1e-9)); g = uniform_filter1d(need, n); return x * np.minimum(g, need)[:, None]
def kweight(x): y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0); return signal.lfilter([1.0, -2.0, 1.0], [1, -1.99004745483398, 0.99007225036621], y, axis=0)
def loud(blocks): z = np.asarray(blocks); l = -0.691 + 10 * np.log10(z + 1e-12); z = z[l > -70]; rel = -0.691 + 10 * np.log10(np.mean(z)) - 10; z = z[-0.691 + 10 * np.log10(z + 1e-12) > rel]; return float(-0.691 + 10 * np.log10(np.mean(z)))
def steps(x): y = kweight(x); h = ns(0.1); m = len(y) // h; e = np.sum(np.mean(y[:m * h].reshape(m, h, 2) ** 2, 1), 1); return e                      # energy of every 0.1 s
def blocks(e): return np.convolve(e, np.ones(4) / 4, 'valid')
def chunk(i): n = min(CH, N - i); x, st = bus(i, n); np.load(B / 'pre.npy', mmap_mode='r+')[i:i + n] = x.astype(np.float32); return {k: steps(v) if n > SR else np.zeros(1) for k, v in st.items()}
def mix():
    pre = np.lib.format.open_memmap(B / 'pre.npy', mode='w+', dtype=np.float32, shape=(N, 2)); lev = {}
    with Pool(2) as P:
        for q in P.imap(chunk, range(0, N, CH)): [lev.setdefault(k, []).append(v) for k, v in q.items()]
    np.save(B / 'levels.npy', {k: np.concatenate(v) for k, v in lev.items()}, allow_pickle=True); k = ns(0.3); pre = np.load(B / 'pre.npy', mmap_mode='r+'); pre[-k:] *= np.linspace(1, 0, k, dtype=np.float32)[:, None]; pre.flush(); master()
def master():                                                                  # the last step alone, from pre.npy: the gain, the limiter, the file
    pre = np.load(B / 'pre.npy', mmap_mode='r'); g = -14 - loud(blocks(np.concatenate([steps(np.array(pre[i:i + CH], float)) for i in range(0, N, CH)])))
    for _ in range(4):                                                         # one gain for the whole film, then the limiter, until the number holds
        e = []; tp = 0
        for i in range(0, N, CH):
            a = max(0, i - 4800); x = limit(np.array(pre[a:i + CH + 4800], float) * db(g))[i - a:i - a + CH]; e.append(steps(x)); tp = max(tp, float(true(x).max()))
        now = loud(blocks(np.concatenate(e)))
        if abs(now + 14) < 0.05: break
        g += -14 - now
    (B / 'gain.json').write_text(json.dumps(dict(gain=g))); w = __import__('wave').open(str(B / 'mix.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); over = 0
    for i in range(0, N, CH): a = max(0, i - 4800); y = np.array(pre[a:i + CH + 4800], float) * db(g); x = limit(y)[i - a:i - a + CH]; over += int(np.sum(np.max(np.abs(y[i - a:i - a + CH]), 1) > db(-1.4))); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    w.close(); print(f'{DUR:.2f} s: {now:.1f} LUFS, true peak {20 * np.log10(tp):.1f} dB, gain {g:+.1f} dB, limited {100 * over / N:.2f} %')
def bit(a, z):                                                                 # a stretch as it stands in the film, with a table of its levels
    p = B / 'gain.json'; g = json.loads(p.read_text())['gain'] if p.exists() else 4.0; i = ns(a); x, st = bus(i, min(N - i, ns(z - a))); y = limit(x * db(g)); S.write(B / 'bit.wav', y); [S.write(B / f'bit_{k}.wav', v * db(g)) for k, v in st.items()]
    if '-q' in sys.argv: return
    q = lambda v: 20 * np.log10(S.rms(v) + 1e-9); md = {k: signal.sosfilt(S.sos('band', [300, 4000]), v, axis=0) for k, v in st.items()}; print('second   voice    sfx  music    air | 300-4000 Hz: voice, sfx, music |  mix   peak')
    for s in range(int(z - a)): m = slice(s * SR, (s + 1) * SR); print(f'{a + s:7.1f} ' + ' '.join(f'{q(st[k][m] * db(g)):6.1f}' for k in ('voice', 'sfx', 'music', 'air')) + ' | ' + ' '.join(f'{q(md[k][m] * db(g)):6.1f}' for k in ('voice', 'sfx', 'music')) + f' | {q(y[m]):5.1f} {20 * np.log10(np.max(np.abs(y[m])) + 1e-9):6.1f}')
def main():
    a = sys.argv[1:] or ['voice', 'sfx', 'air', 'hum', 'music', 'mix']
    if 'bit' in a: return bit(float(a[1]), float(a[2]))
    if a[0] == 'music': return music(a[1:])
    for n in a: t = time.time(); (dict(voice=voice, sfx=sfx, air=air, hum=hum, music=lambda: music([]), mix=mix, master=master)[n])(); print(n, round(time.time() - t, 1), 's')


if __name__ == '__main__': main()
