#!/usr/bin/env python3
"""Raw takes of tools/el_tts.py -> the voice of a film: words by forced alignment, the better take of each line, the pace, timings.json.

    python voice_takes.py <episode> <folder or zip with takes> [more folders ...] [--tempo 1.1] [--list]

  needs numpy and pocketsphinx (its small English model comes with the package, nothing is sent anywhere) and ffmpeg with rubberband.
  - The times that ElevenLabs returns run up to 0.3 s late and keep pauses inside words, so every take is aligned again.
  - Of the takes of one line the livelier one without odd holes wins; episodes/<ep>/voice/picks.json overrides it:
    { "voices": { "june": "june_carol" }, "takes": { "a184": "a184_nar_1" }, "tempo": { "nar": 1.1 }, "pace": { "a003": 1.15 }, "say": { "word": "P AH0 ..." } }
  - Result: build/<ep>/voice/<line>.wav (48 kHz, the pace already applied) and episodes/<ep>/timings.json:
    lines: { id: { take, dur, words: [[word, from, to], ...] } }, seconds from the start of the wav.
"""
import base64, glob, io, json, os, re, subprocess, sys, wave, zipfile
from multiprocessing import Pool
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); HEAD, TAIL = 0.02, 0.16      # silence kept before the first word and after the last one
EXTRA = {'fencer': 'F EH N S ER', 'bullwhip': 'B UH L W IH P', 'clothespins': 'K L OW Z P IH N Z', 'crouches': 'K R AW CH AH Z', 'undoes': 'AH N D AH Z'}


def tokens(text): return re.sub(r'\[[^\]]*\]', ' ', text).replace('’', "'").split()
def bare(w): return re.sub(r"[^a-z0-9'-]", '', w.lower()).strip("'-")
def ff(args, data=None): return subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], input=data, check=True, stdout=subprocess.PIPE).stdout


def loudness(x, sr=16000, win=0.02, hop=0.005):
    n, h = int(sr * win), int(sr * hop); k = max(1, (len(x) - n) // h + 1); i = np.arange(n)[None] + h * np.arange(k)[:, None]
    return 20 * np.log10(np.sqrt((x[np.minimum(i, len(x) - 1)].astype(np.float32) ** 2).mean(1)) + 1)


def pitch(x, sr=16000):
    """a rough pitch track (autocorrelation), enough to compare two takes of one voice"""
    n, r = 640, []
    for i in range(0, len(x) - n, 160):
        s = x[i:i + n].astype(np.float32); s -= s.mean()
        if (s * s).sum() < n * 250 ** 2: continue
        f = np.fft.rfft(s * np.hanning(n), 2048); a = np.fft.irfft(f * f.conj()); a = a / a[0]; lo, hi = sr // 400, sr // 60; j = lo + int(a[lo:hi].argmax())
        if a[j] > 0.5: r.append(sr / j)
    return np.array(r) if len(r) > 5 else np.array([1.0] * 6)


def align(job):
    """name, words of the line, mp3 -> where each word is, how the take sounds in numbers"""
    name, words, mp3 = job; x = np.frombuffer(ff(['-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'], mp3), np.int16); d = align.d
    parts = [[bare(w)] if d.lookup_word(bare(w)) else [q for q in bare(w).split('-') if q] for w in words]; flat = [q for p in parts for q in p]; pad = np.zeros(1600, np.int16)
    d.set_align_text(' '.join(flat)); d.start_utt(); d.process_raw(np.concatenate([pad, x, pad]).tobytes(), full_utt=True); d.end_utt()
    seg = [(re.sub(r'\(\d+\)$', '', s.word), s.start_frame / 100 - 0.1, (s.end_frame + 1) / 100 - 0.1) for s in d.seg() if s.word[0] not in '<[']
    if [s[0] for s in seg] != flat: return dict(name=name, ok=False)
    db = loudness(x); top = np.percentile(db, 95); on = np.where(db > top - 32)[0]; a, b = on[0] * 0.005, on[-1] * 0.005 + 0.02; W, k = [], 0
    for w, p in zip(words, parts): W.append([w, seg[k][1], seg[k + len(p) - 1][2]]); k += len(p)
    W[0][1], W[-1][2] = min(W[0][1], a) if W[0][1] < a + 0.12 else a, b
    run = hole = 0
    for v in db[int(a / 0.005):int(b / 0.005)] < top - 34: run = run + 1 if v else 0; hole = max(hole, run)
    f = pitch(x); m = float(np.median(f)); st = 12 * np.log2(f / m)
    return dict(name=name, ok=True, a=round(a, 3), b=round(b, 3), words=[[w, round(p, 3), round(q, 3)] for w, p, q in W], pitch=round(m, 1), range=round(float(np.percentile(st, 90) - np.percentile(st, 10)), 1), hole=round(hole * 0.005, 2), peak=round(float(np.abs(x).max() / 32768), 2))


def start(say):
    from pocketsphinx import Decoder
    align.d = Decoder(samprate=16000, loglevel='FATAL')
    for k, v in {**EXTRA, **say}.items(): align.d.add_word(k, v, True)


def takes(src):
    """every take of a folder or a zip: name -> its json"""
    if os.path.isdir(src): return {os.path.basename(f)[:-5]: open(f, 'rb').read() for f in glob.glob(os.path.join(src, '*.json')) if not os.path.basename(f).startswith('_')}
    with zipfile.ZipFile(src) as z: return {os.path.basename(n)[:-5]: z.read(n) for n in z.namelist() if n.endswith('.json') and not os.path.basename(n).startswith('_')}


def main():
    ep, args = sys.argv[1], sys.argv[2:]; D, OUT = os.path.join(ROOT, 'episodes', ep), os.path.join(ROOT, 'build', ep, 'voice'); os.makedirs(OUT, exist_ok=True)
    tempo = float(args[args.index('--tempo') + 1]) if '--tempo' in args else 1.0; src = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or args[i - 1] != '--tempo')]
    S = json.load(open(os.path.join(D, 'script.json'), encoding='utf-8')); L = {l['id']: l for l in S['lines']}; p = os.path.join(D, 'voice', 'picks.json'); PK = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    raw = {}; [raw.update(takes(s)) for s in src]; cache = os.path.join(OUT, 'align.json'); old = {r['name']: r for r in json.load(open(cache))} if os.path.exists(cache) else {}
    audio = {n: base64.b64decode(json.loads(b)['audio_base64']) for n, b in raw.items() if n.split('_')[0] in L}
    todo = [(n, tokens(L[n.split('_')[0]]['text']), a) for n, a in sorted(audio.items()) if n not in old]
    if todo:
        with Pool(min(4, os.cpu_count()), start, (PK.get('say') or {},)) as P: old.update({r['name']: r for r in P.imap_unordered(align, todo, 8)})
        json.dump(sorted(old.values(), key=lambda r: r['name']), open(cache, 'w'))
    R = [old[n] for n in audio]; bad = [r['name'] for r in R if not r['ok']]; R = [r for r in R if r['ok']]; print(len(audio), 'takes,', len(todo), 'aligned now, without a match:', bad or 'none')
    syl = lambda t: sum(max(1, len(re.findall('[aeiouy]+', w.lower()))) for w in tokens(t)); by = {}
    for r in R:
        i, tag, _ = r['name'].split('_', 1)[0], r['name'].split('_', 1)[1].rsplit('_', 1)[0], 0; who = L[i]['by']; want = (PK.get('voices') or {}).get(who, who if who == 'nar' else None); r['tag'], r['rate'] = tag, syl(L[i]['text']) / max(0.25, r['b'] - r['a'] - max(0, r['hole'] - 0.2))
        if want in (None, tag): by.setdefault(i, []).append(r)
    med = {t: (np.median([r['pitch'] for r in R if r['tag'] == t]), np.median([r['rate'] for r in R if r['tag'] == t])) for t in {r['tag'] for r in R}}
    cost = lambda r: 0.4 * abs(12 * np.log2(max(60, r['pitch']) / med[r['tag']][0])) - 0.1 * min(14, r['range']) + 1.5 * max(0, r['hole'] - 0.42) + 0.35 * max(0, 0.98 * med[r['tag']][1] - r['rate']) + 2 * (r['peak'] > 0.98)
    out, total = {}, 0
    for l in S['lines']:
        c = by.get(l['id'])
        if not c: continue
        r = next((x for x in c if x['name'] == (PK.get('takes') or {}).get(l['id'])), None) or min(c, key=cost); base = (PK.get('tempo') or {}).get(l['by'], tempo if l['by'] == 'nar' else 1.0)
        k = float(np.clip(base * (med[r['tag']][1] / r['rate']) ** 0.35, base - 0.05, base + 0.05)) if base > 1 and l['by'] == 'nar' and len(r['words']) > 3 else base      # slow lines a little more, quick ones a little less
        k = (PK.get('pace') or {}).get(l['id'], k)      # one line on its own: short punchy ones want 1.12-1.18
        a = max(0, r['a'] - HEAD); z = (r['b'] - a) / k; f = os.path.join(OUT, l['id'] + '.wav')
        ff(['-i', 'pipe:0', '-af', f"atrim={a}:{r['b'] + TAIL * k},asetpts=PTS-STARTPTS,aresample=48000" + (f',rubberband=tempo={k:.4f}:transients=smooth:formant=preserved' if abs(k - 1) > 0.004 else '') + f",afade=t=in:d=0.01,afade=t=out:st={z + TAIL - 0.09:.3f}:d=0.09", '-ac', '1', '-c:a', 'pcm_s16le', f], audio[r['name']])
        out[l['id']] = dict(take=r['name'], tempo=round(k, 3), dur=round(z, 3), words=[[w, round(max(0, p - a) / k, 3), round((q - a) / k, 3)] for w, p, q in r['words']]); total += z
    json.dump(dict(lines=out), open(os.path.join(D, 'timings.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); no = [l['id'] for l in S['lines'] if l['id'] not in out]
    film = sum((out[l['id']]['dur'] if l['id'] in out else 1.2) + (l.get('quiet_after') or 0) + 0.3 for l in S['lines']); print('%d lines, %.1f s of voice, the film about %d:%02d; no take yet: %s' % (len(out), total, film // 60, film % 60, ' '.join(no) or 'none'))
    if '--list' in args: [print('  %-26s x%.2f %6.2f s  %s' % (o['take'], o['tempo'], o['dur'], L[i]['text'][:90])) for i, o in out.items()]


if __name__ == '__main__': main()
