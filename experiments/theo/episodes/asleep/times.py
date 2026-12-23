"""Times of the film for the sound: when a line, a word, a shot or a cue begins (seconds of the whole film)."""
import json
from pathlib import Path
HERE = Path(__file__).resolve().parents[2]; B = HERE / 'build' / 'asleep'
INFO = json.loads((B / 'film.json').read_text()); DUR = INFO['duration']; SHOTS = INFO['shots']; CUES = [c for c in INFO['cues'] if c['name'] != 'voice']
LINES = json.loads((HERE / 'episodes/asleep/timings.json').read_text())['lines']; TEXT = {x['id']: x for x in json.loads((HERE / 'episodes/asleep/script.json').read_text())['lines']}
VO = {c['id']: c['t'] for c in INFO['cues'] if c['name'] == 'voice'}
PARTS = {}
for s in SHOTS: a = PARTS.setdefault(s['part'], [s['t0'], s['t1']]); a[1] = s['t1']
def V(i): return VO[i]                                                        # a line begins
def VE(i): return VO[i] + LINES[i]['dur']                                     # it ends
def W(i, w, k=0):                                                             # a word of it begins: its number, or the word itself (the k-th time)
    ws = LINES[i]['words']
    if isinstance(w, int): return VO[i] + ws[w][1]
    hit = [x for x in ws if x[0].lower().strip('.,!?…"\'') == w.lower()]; return VO[i] + hit[k][1]
def SH(p, n, k=0): return [s for s in SHOTS if s['part'] == p and s['name'] == n][k]['t0']
def SE(p, n, k=0): return [s for s in SHOTS if s['part'] == p and s['name'] == n][k]['t1']
def Q(p, n, k=0): a, z = PARTS[p]; return [c['t'] for c in CUES if c['name'] == n and a - 1e-6 <= c['t'] < z - 1e-6][k]
def part(t): return next((s['part'] for s in SHOTS if s['t0'] <= t + 1e-6 < s['t1']), None)
def place(t): return next((s['w'] for s in SHOTS if s['t0'] <= t + 1e-6 < s['t1']), None)
