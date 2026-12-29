#!/usr/bin/env python3
"""Takes that hold a whole paragraph -> one take per line, ready for tools/voice_takes.py.

    python voice_paragraphs.py <episode> <folder or zip with paragraph takes> <new folder> [--tag nar]

  Short lines recorded one by one come out shrill and slow, so a narrator is recorded in paragraphs with a calm sentence in front.
  This cuts such a take back into the lines of episodes/<ep>/script.json: words by forced alignment, the cut in the middle of the
  silence between two lines. Sentences that are no line of the script (the lead-in) are left out. `say` in picks.json gives the
  spoken form of a token the dictionary does not know ("1986": "N AY N T IY N EY T IY S IH K S").
"""
import base64, io, json, os, re, sys, wave
import numpy as np
from voice_takes import ROOT, align, bare, ff, loudness, start, takes, tokens


def spoken(words, plain):
    """a line of the script as it was read out: tokens that were spelled in full for the recording ("1986")"""
    return [w for t in words for w in (plain.get(t, t)).split()]


def main():
    ep, src, out = sys.argv[1:4]; tag = sys.argv[sys.argv.index('--tag') + 1] if '--tag' in sys.argv else 'nar'; os.makedirs(out, exist_ok=True)
    D = os.path.join(ROOT, 'episodes', ep); S = json.load(open(os.path.join(D, 'script.json'), encoding='utf-8')); p = os.path.join(D, 'voice', 'picks.json')
    PK = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}; start(PK.get('say') or {}); plain = PK.get('read') or {}
    L = [(l['id'], [bare(w) for w in spoken(tokens(l['text']), plain)]) for l in S['lines']]
    for n, (name, raw) in enumerate(sorted(takes(src).items()), 1):
        d = json.loads(raw); mp3 = base64.b64decode(d['audio_base64']); words = tokens(d['_meta']['text']); r = align((name, words, mp3))
        if not r['ok']: print(name, 'does not match its text'); continue
        x = np.frombuffer(ff(['-i', 'pipe:0', '-ac', '1', '-ar', '48000', '-f', 's16le', 'pipe:1'], mp3), np.int16); q = np.frombuffer(ff(['-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'], mp3), np.int16)
        db = loudness(q); W = r['words']; b = [bare(w[0]) for w in W]; i, got = 0, []

        def gap(a, z):
            """the quietest place between two words, a..z in seconds"""
            k0, k1 = int(max(0, a - 0.05) / 0.005), int((z + 0.05) / 0.005); s = np.convolve(db[k0:k1], np.ones(9) / 9, 'same') if k1 - k0 > 12 else db[k0:k1]
            low = np.where(s < s.min() + 3)[0]; return (k0 + low[len(low) // 2]) * 0.005 + 0.01
        m = re.search(r'(\d+)-(\d+)', name); near = [(k, t) for k, t in L if not m or int(m[1]) <= int(re.sub(r'\D', '', k)) <= int(m[2])]      # nar_45-51_s1: only the lines of this paragraph (a short one may stand in the script twice)
        while i < len(b):
            hit = max(((k, t) for k, t in near if b[i:i + len(t)] == t and k not in [g[0] for g in got]), key=lambda q: len(q[1]), default=None)      # the longest: "You knock." is also the beginning of another line
            if not hit: i += 1; continue
            j = i + len(hit[1]); a = gap(W[i - 1][2], W[i][1]) if i else max(0, W[0][1] - 0.2); z = gap(W[j - 1][2], W[j][1]) if j < len(W) else len(x) / 48000
            got.append((hit[0], a, z)); i = j
        for k, a, z in got:
            f = io.BytesIO(); w = wave.open(f, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframes(x[int(a * 48000):int(z * 48000)].tobytes()); w.close()
            json.dump(dict(audio_base64=base64.b64encode(f.getvalue()).decode(), _meta=dict(of=name, at=[round(a, 3), round(z, 3)])), open(os.path.join(out, '%s_%s_%d.json' % (k, tag, n)), 'w'))
        print(name, len(got), 'lines', ' '.join('%s %.2f' % (k, z - a) for k, a, z in got))


if __name__ == '__main__': main()
