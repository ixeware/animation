#!/usr/bin/env python3
"""English subtitles of a finished episode, for the upload:  python3 tools/captions.py asleep <out.srt>
The words and their times come from episodes/<ep>/timings.json, the start of every line from build/<ep>/film.json (cues named 'voice')."""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent; ep, out = sys.argv[1:3]; T = json.loads((HERE / 'episodes' / ep / 'timings.json').read_text())['lines']; F = json.loads((HERE / 'build' / ep / 'film.json').read_text())
TEXT = {q['id']: q for q in json.loads((HERE / 'episodes' / ep / 'script.json').read_text())['lines']}; stamp = lambda t: (lambda m: '%02d:%02d:%02d,%03d' % (m // 3600000, m // 60000 % 60, m // 1000 % 60, m % 1000))(round(t * 1000)); caps = []
for c in F['cues']:
    if c['name'] != 'voice': continue
    w = T[c['id']]['words']; said = re.sub(r'\[[^\]]*\]', '', TEXT[c['id']]['text']).split()
    words = said if len(said) == len(w) else [q[0] for q in w]; cur = []
    for k, (word, q) in enumerate(zip(words, w)):
        cur.append((word, c['t'] + q[1], c['t'] + q[2])); n = len(' '.join(x[0] for x in cur)); nxt = len(words[k + 1]) if k + 1 < len(words) else 99
        if (word[-1] in '.?!…"' and n > 18) or n + 1 + nxt > 78 or (word[-1] in ',:' and n > 44) or k == len(w) - 1: caps.append((cur[0][1], cur[-1][2], ' '.join(x[0] for x in cur))); cur = []
fin = []
for i, (a, z, t) in enumerate(caps):
    z = min(max(z + 0.25, a + 0.9), caps[i + 1][0] - 0.04 if i + 1 < len(caps) else z + 2)
    if len(t) > 42: m = min((k for k, ch in enumerate(t) if ch == ' '), key=lambda k: abs(k - len(t) / 2)); t = t[:m] + '\n' + t[m + 1:]
    fin.append(f'{i + 1}\n{stamp(a)} --> {stamp(z)}\n{t}\n')
Path(out).write_text('\n'.join(fin)); print(len(fin), 'subtitles ->', out)
