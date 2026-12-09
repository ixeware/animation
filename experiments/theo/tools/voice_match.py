#!/usr/bin/env python3
"""Rank ElevenLabs voices by how close they sound to a reference narrator.

  voice_match.py embed  <audio dir> <out.npz>            speaker embedding of every audio file in a folder
  voice_match.py ref    <ref.wav> <out.npz> [--seg 20]   embeddings of consecutive segments of a long recording
  voice_match.py rank   <ref.npz> <previews.npz> <voices.json> <shared_voices.json> [--top 30]

Embeddings: Resemblyzer (a speaker-verification network, 256 numbers per voice); similarity = cosine.
The reference usually has music under the voice, which lowers every score a little; the ranking is what matters.
Needs: pip install torch librosa scipy; pip install --no-deps resemblyzer   (files are only read, never executed)
"""
import argparse, json, os, subprocess, sys, types
import numpy as np

# resemblyzer imports webrtcvad for silence trimming; a stand-in keeps it importable without a C compiler
if 'webrtcvad' not in sys.modules:
    try:
        import webrtcvad  # noqa
    except Exception:
        m = types.ModuleType('webrtcvad')
        class Vad:
            def __init__(self, mode=3): pass
            def is_speech(self, buf, sample_rate): return True
        m.Vad = Vad; sys.modules['webrtcvad'] = m

SR = 16000


def load(path, start=None, dur=None):
    cmd = ['ffmpeg', '-v', 'error']
    if start is not None: cmd += ['-ss', str(start)]
    if dur is not None: cmd += ['-t', str(dur)]
    cmd += ['-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']
    pcm = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


def trim_energy(x, top_db=32):
    """drop long silences by energy (stands in for the VAD)"""
    n = int(0.03 * SR); k = len(x) // n
    if k < 4: return x
    fr = x[:k * n].reshape(k, n); e = 10 * np.log10(np.mean(fr ** 2, axis=1) + 1e-10)
    keep = e > (np.max(e) - top_db)
    return fr[keep].reshape(-1) if keep.sum() > 10 else x


def f0_stats(x):
    import librosa
    x = x[: SR * 40]
    f0 = librosa.yin(x, fmin=60, fmax=350, sr=SR, frame_length=1024, hop_length=256)
    n = 1 + (len(x) - 1024) // 256 if len(x) >= 1024 else 0
    rms = librosa.feature.rms(y=x, frame_length=1024, hop_length=256, center=True)[0][: len(f0)]
    v = (rms > np.percentile(rms, 55)) & (f0 > 62) & (f0 < 340)
    if v.sum() < 20: return 0.0, 0.0
    f = f0[v]
    return float(np.median(f)), float(np.percentile(f, 90) - np.percentile(f, 10))


def encoder():
    from resemblyzer import VoiceEncoder
    return VoiceEncoder('cpu', verbose=False)


def embed_wav(enc, x):
    x = trim_energy(x)
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    return enc.embed_utterance(x)


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    a = sub.add_parser('embed'); a.add_argument('dir'); a.add_argument('out')
    a = sub.add_parser('ref'); a.add_argument('wav'); a.add_argument('out'); a.add_argument('--seg', type=float, default=20); a.add_argument('--skip', type=float, default=0)
    a = sub.add_parser('rank'); a.add_argument('ref'); a.add_argument('prev'); a.add_argument('voices'); a.add_argument('shared'); a.add_argument('--top', type=int, default=30); a.add_argument('--out')
    o = ap.parse_args()
    if o.cmd == 'embed':
        enc = encoder(); ids, embs, f0s = [], [], []
        files = sorted(f for f in os.listdir(o.dir) if f.lower().endswith(('.mp3', '.wav', '.m4a')))
        for i, f in enumerate(files):
            try:
                x = load(os.path.join(o.dir, f))
                if len(x) < SR * 1.5: continue
                embs.append(embed_wav(enc, x)); ids.append(os.path.splitext(f)[0]); f0s.append(f0_stats(x))
            except Exception as e:
                print('skip', f, str(e)[:80])
            if i % 50 == 0: print(i, '/', len(files), flush=True)
        np.savez(o.out, ids=np.array(ids), emb=np.array(embs), f0=np.array(f0s))
        print('embedded', len(ids))
    elif o.cmd == 'ref':
        enc = encoder(); x = load(o.wav); embs, f0s, ts = [], [], []
        n = int(o.seg * SR)
        for s in range(int(o.skip * SR), len(x) - n, n):
            seg = x[s:s + n]
            if np.sqrt(np.mean(seg ** 2)) < 0.01: continue
            embs.append(embed_wav(enc, seg)); f0s.append(f0_stats(seg)); ts.append(s / SR)
        np.savez(o.out, emb=np.array(embs), f0=np.array(f0s), t=np.array(ts))
        E = np.array(embs); c = E.mean(0); c /= np.linalg.norm(c)
        sims = E @ c
        print('segments', len(E), 'similarity to own centroid: mean %.3f min %.3f' % (sims.mean(), sims.min()), 'median F0 %.0f Hz' % np.median([f[0] for f in f0s if f[0] > 0]))
    else:
        R = np.load(o.ref); P = np.load(o.prev)
        c = R['emb'].mean(0); c /= np.linalg.norm(c)
        sim = P['emb'] @ c
        segsim = P['emb'] @ R['emb'].T          # candidate x segment
        meta = {}
        arr = lambda d: d if isinstance(d, list) else d.get('voices', [])
        for v in arr(json.load(open(o.voices))):
            lb = v.get('labels') or {}
            meta[v['voice_id']] = dict(name=v.get('name'), src='account/' + str(v.get('category')), gender=lb.get('gender'), age=lb.get('age'), accent=lb.get('accent'), desc=lb.get('descriptive') or lb.get('description'), use=lb.get('use_case'), uses=None)
        for v in arr(json.load(open(o.shared))):
            meta.setdefault(v['voice_id'], dict(name=v.get('name'), src='library/' + str(v.get('category')), gender=v.get('gender'), age=v.get('age'), accent=v.get('accent'), desc=v.get('descriptive'), use=v.get('use_case'), uses=v.get('usage_character_count_1y'), free=v.get('free_users_allowed'), cloned=v.get('cloned_by_count'), lang=v.get('language')))
        rf0 = float(np.median([f[0] for f in R['f0'] if f[0] > 0]))
        order = np.argsort(-sim)
        rows = []
        for i in order[: o.top]:
            vid = str(P['ids'][i]); m = meta.get(vid, {})
            rows.append(dict(voice_id=vid, sim=round(float(sim[i]), 4), seg_median=round(float(np.median(segsim[i])), 4), f0=round(float(P['f0'][i][0])), **m))
        print('reference: %d segments, median F0 %.0f Hz' % (len(R['emb']), rf0))
        for k, r in enumerate(rows):
            print('%2d %.3f (seg %.3f) F0 %3d  %-28s %-22s %s/%s/%s  %s | %s | uses %s' % (k + 1, r['sim'], r['seg_median'], r['f0'], (r.get('name') or '?')[:28], r['voice_id'], r.get('gender'), r.get('age'), r.get('accent'), r.get('desc'), r.get('use'), r.get('uses')))
        if o.out: json.dump(dict(ref_f0=rf0, rows=rows), open(o.out, 'w'), indent=1)


if __name__ == '__main__':
    main()
