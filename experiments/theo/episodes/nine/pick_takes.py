#!/usr/bin/env python3
"""The takes used in the film -> timings.json (length and words of each line, trimmed to the speech) and build/nine/voice/<id>.wav.

    python3 -I episodes/nine/pick_takes.py <folder with takes.json and <take>.wav>
"""
import json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
PICK = dict(n01='mike_1', n02='mike_2', n03='mike_1', n04='mike_1', n05='mike_2', n06='mike_1', g01='adam_1', n07='mike_2', n08='mike_1', n09='mike_1', n10='mike_1', n11='mike_1', c01='lily_1',
            n12='mike_1', g02='adam_1', n13='mike_2', n14='mike_2', n15='mike_1', g03='adam_1')
def main(src):
    rows = {r['n']: r for r in json.load(open(os.path.join(src, 'takes.json')))}; out = {}; dst = os.path.join(ROOT, 'build/nine/voice'); os.makedirs(dst, exist_ok=True)
    for k, v in PICK.items():
        r = rows[f'{k}_{v}']; tag = 0; words = []
        for w, a, b in r['words']:
            if w.startswith('['): tag = 1
            if not tag: words.append([w, round(max(0, a - r['a']), 3), round(b - r['a'], 3)])
            if w.endswith(']'): tag = 0
        a = r['a'] if k != 'g03' else 0.1
        out[k] = dict(take=r['n'], a=round(a, 3), dur=round(r['b'] - a, 3), words=words); shutil.copy(os.path.join(src, r['n'] + '.wav'), os.path.join(dst, k + '.wav'))
    json.dump(dict(duration=60, lines=out), open(os.path.join(HERE, 'timings.json'), 'w'), indent=0); print({k: v['dur'] for k, v in out.items()})
main(sys.argv[1])
