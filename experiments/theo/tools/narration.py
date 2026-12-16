#!/usr/bin/env python3
"""Narration timeline for an episode.

  narration.py <episode dir> --estimate
      No audio yet: write timings.json from the per-line estimates in script.json, so the picture can be built first.

  narration.py <episode dir> --assemble <takes dir> [--prefix mike_v4_] [--pick A=2,C=1] [--blocks A,B]
      Takes are raw ElevenLabs "with-timestamps" answers saved by tools/el_tts.py as <prefix><block>_<seed>.json.
      Each block of lines is one request (natural flow between sentences); the pauses between lines are then
      re-timed to the `gap` values of script.json by cutting in the middle of the silence. Writes
      build/<ep>/narration.wav (48 kHz mono) and episodes/<ep>/timings.json with the real word times.

      --blocks: only these blocks are voiced so far (they must come first in the script); the lines after them keep
      estimated times, shifted to follow the real audio, so the rest of the picture can still be built.

timings.json: { duration, lines: [ { id, t0, t1, words: [[word, start, end], ...] } ] }  (all in seconds)
"""
import argparse, base64, json, os, re, subprocess, sys, wave
import numpy as np

SR = 48000
LEAD = 0.30      # silence before the first word of the film


def words_of(text):
    return re.findall(r"[A-Za-z0-9]+(?:['’][A-Za-z]+)?", text)


def estimate(script):
    t, lines = LEAD, []
    for ln in script['lines']:
        ws = words_of(ln['text']); d = ln['est']
        weights = [len(w) + 1.5 for w in ws]; tot = sum(weights); acc = 0; words = []
        for w, k in zip(ws, weights):
            words.append([w.lower(), round(t + d * acc / tot, 3), round(t + d * (acc + k) / tot, 3)]); acc += k
        lines.append({'id': ln['id'], 't0': round(t, 3), 't1': round(t + d, 3), 'words': words})
        t += d + ln['gap']
    return {'duration': round(t, 3), 'estimated': True, 'lines': lines}


def decode(b64, path_tmp):
    raw = base64.b64decode(b64)
    with open(path_tmp, 'wb') as f: f.write(raw)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', path_tmp, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


def align_words(al):
    """character alignment -> [[word, start, end], ...]"""
    ch, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    out, cur, s0, e0 = [], '', None, None
    for c, a, b in zip(ch, st, en):
        if re.match(r"[A-Za-z0-9'’]", c):
            if not cur: s0 = a
            cur += c; e0 = b
        elif cur:
            out.append([cur.lower().strip("'’"), s0, e0]); cur = ''
    if cur: out.append([cur.lower().strip("'’"), s0, e0])
    return [w for w in out if w[0]]


def quiet_point(x, a, b):
    """sample index of the quietest 20 ms inside [a, b] seconds"""
    i0, i1 = max(0, int(a * SR)), min(len(x), int(b * SR)); win = int(0.02 * SR)
    if i1 - i0 <= win: return (i0 + i1) // 2
    e = np.convolve(x[i0:i1] ** 2, np.ones(win) / win, mode='valid')
    return i0 + int(np.argmin(e)) + win // 2


def fade(x, n=int(0.012 * SR)):
    x = x.copy(); n = min(n, len(x) // 2)
    if n > 0: r = np.linspace(0, 1, n, dtype=np.float32); x[:n] *= r; x[-n:] *= r[::-1]
    return x


def envelope(x, hop=0.01):
    n = int(hop * SR); k = len(x) // n
    return np.sqrt(np.mean(x[:k * n].reshape(k, n) ** 2, axis=1) + 1e-12), hop


def quiet_runs(env, hop, thr, min_len=0.06, blip=0.04):
    """silences of a take; two of them with only a click between (up to `blip` seconds of sound) count as one"""
    q = env <= thr; runs, k = [], 0
    while k < len(q):
        if q[k]:
            m = k
            while m < len(q) and q[m]: m += 1
            if (m - k) * hop >= min_len:
                if runs and k * hop - runs[-1][1] <= blip + 1e-9: runs[-1] = (runs[-1][0], m * hop)
                else: runs.append((k * hop, m * hop))
            k = m
        else: k += 1
    return runs


def pauses(env, hop, thr, marks, tol=0.7, miss=0.8):
    """the silence after each line of a take, for all its lines at once.
    marks: (aligned end of the line's last word, aligned start of the next line) for lines 1..n-1.
    eleven_v4 times words in two ways, sometimes both inside one take:
      A  true times: the pause lies between the end of the last word and the start of the next line;
      B  the pause is kept inside the last word, whose END then sits on the end of the pause (within 0.07 s), while the
         START of the next word comes up to 0.6 s late (a one-word line can land inside the pause that follows it).
    So a quiet run is scored by how well it fits A or B, whichever is closer; the cuts stay in order and no pause serves
    two cuts. Returns (run or None, cost) per cut."""
    runs = quiet_runs(env, hop, thr); m = len(runs); INF = 1e9
    def cost(j, mk):
        r, (e, n) = runs[j], mk
        d = min(abs(r[1] - e), abs(r[0] - e) + abs(r[1] - n))
        return d if d <= tol else INF
    # f[j]: cheapest placement of the cuts so far when j runs have been passed (runs[j - 1] is the last one used, 0: none)
    f = [0.0] + [INF] * m; steps = []
    for mk in marks:
        g, how = [INF] * (m + 1), [None] * (m + 1)
        best, arg = INF, 0                                           # the cheapest f[k] for k <= j
        for j in range(m + 1):
            if f[j] + miss < g[j]: g[j], how[j] = f[j] + miss, (j, None, miss)   # no pause found for this cut
            if f[j] < best: best, arg = f[j], j
            if j < m and best + cost(j, mk) < g[j + 1]: g[j + 1], how[j + 1] = best + cost(j, mk), (arg, j, cost(j, mk))
        steps.append(how); f = g
    j = min(range(m + 1), key=lambda k: f[k]); out = []
    for how in reversed(steps):
        j, r, c = how[j]; out.append((runs[r] if r is not None else None, c))
    return out[::-1]


def assemble(script, takes_dir, pick, tmp, prefix='', only=None):
    blocks = {}
    for ln in script['lines']: blocks.setdefault(ln['block'], []).append(ln)
    out, lines, t = [np.zeros(int(LEAD * SR), dtype=np.float32)], [], LEAD
    report, used, need = [], {}, 0.0
    for b, lns in blocks.items():
        if only and b not in only: continue
        seed = pick.get(b)
        cands = sorted(f for f in os.listdir(takes_dir) if f.startswith(prefix + b + '_') and f.endswith('.json'))
        if seed is not None: cands = [f for f in cands if f == f'{prefix}{b}_{seed}.json']
        if not cands: sys.exit(f'no take for block {b} in {takes_dir}')
        used[b] = cands[0][:-5]
        d = json.load(open(os.path.join(takes_dir, cands[0])))
        x = decode(d['audio_base64'], os.path.join(tmp, 'take.mp3'))
        aw = align_words(d['alignment'])
        want = [w.lower().strip("'’") for ln in lns for w in words_of(ln['text'])]
        got = [w[0] for w in aw]
        if got != want: sys.exit(f'block {b}: aligned words differ from the script\n  script: {want}\n  audio:  {got}')
        env, hop = envelope(x); thr = max(float(np.max(env)) * 10 ** (-36 / 20), 1e-4)
        # every take to the same speech level, so the blocks sit together
        sp = env[env > thr]; x = x * (10 ** (-23 / 20) / float(np.sqrt(np.mean(sp ** 2)))); env, hop = envelope(x); thr = max(float(np.max(env)) * 10 ** (-36 / 20), 1e-4)
        k, spans = 0, []
        for ln in lns:
            n = len(words_of(ln['text'])); ws = aw[k:k + n]; k += n
            spans.append((ws, ws[0][1], aw[k][1] if k < len(aw) else len(x) / SR))
        on = np.nonzero(env > thr)[0]; first, last = on[0] * hop, (on[-1] + 1) * hop
        found = pauses(env, hop, thr, [(sp[0][-1][2], sp[2]) for sp in spans[:-1]])
        cuts = [r if r else (spans[i][0][-1][2], spans[i][2]) for i, (r, c) in enumerate(found)]     # (end of line i, start of line i + 1)
        for i, (r, c) in enumerate(found):
            if r is None or c > 0.15: print(f'  check {lns[i]["id"]}: ' + ('no pause after it, cut at the aligned time' if r is None else f'pause {r[0]:.2f}..{r[1]:.2f} fits the aligned times badly ({c:.2f} s): last word ends {spans[i][0][-1][2]:.2f}, next line starts {spans[i][2]:.2f}'))
        true = [((cuts[i - 1][1] if i else first), (cuts[i][0] if i < len(spans) - 1 else last)) for i in range(len(spans))]
        for i, (ln, (ws, a, nxt)) in enumerate(zip(lns, spans)):
            s, e = true[i]
            left = (true[i - 1][1] + s) / 2 if i else max(0.0, s - 0.08)
            right = (e + true[i + 1][0]) / 2 if i < len(lns) - 1 else min(len(x) / SR, e + 0.3)
            c0, c1 = int(max(left, s - 0.05) * SR), int(min(right, e + 0.16) * SR)
            pad = max(0.0, need - (s - c0 / SR))                      # the pause the script asks for, minus what the cuts keep
            out.append(np.zeros(int(pad * SR), dtype=np.float32)); t += int(pad * SR) / SR
            seg = fade(x[c0:c1]); off = t - c0 / SR
            sh = s - ws[0][1]                                         # a late alignment is moved back onto the real start of the line
            lines.append({'id': ln['id'], 't0': round(s + off, 3), 't1': round(e + off, 3),
                          'words': [[w, round(min(e, max(s, ws_ + sh)) + off, 3), round(min(e, max(s, we + sh)) + off, 3)] for w, ws_, we in ws]})
            out.append(seg); t += len(seg) / SR
            need = ln['gap'] - (c1 / SR - e)
            report.append((ln['id'], round(e - s, 2), round((true[i + 1][0] - e) if i < len(lns) - 1 else 0, 2)))
    out.append(np.zeros(int(max(0.0, need) * SR), dtype=np.float32))
    y = np.concatenate(out)
    return y, {'duration': round(len(y) / SR, 3), 'estimated': False, 'takes': used, 'lines': lines}, report


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--estimate', action='store_true'); ap.add_argument('--assemble'); ap.add_argument('--pick', default=''); ap.add_argument('--prefix', default='')
    ap.add_argument('--blocks', default='')
    a = ap.parse_args()
    script = json.load(open(os.path.join(a.ep, 'script.json')))
    name = os.path.basename(os.path.normpath(a.ep))
    if a.estimate:
        tm = estimate(script)
    else:
        build = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', name); os.makedirs(build, exist_ok=True)
        pick = dict(kv.split('=') for kv in a.pick.split(',') if kv)
        only = set(b for b in a.blocks.split(',') if b) or None
        y, tm, rep = assemble(script, a.assemble, pick, build, a.prefix, only)
        if only:      # the lines not voiced yet follow the real audio with their estimated lengths
            rest = [ln for ln in script['lines'] if ln['block'] not in only]
            if rest:
                est = estimate({'lines': rest}); dt = tm['duration'] - LEAD
                for ln in est['lines']:
                    ln['t0'] = round(ln['t0'] + dt, 3); ln['t1'] = round(ln['t1'] + dt, 3); ln['words'] = [[w, round(a0 + dt, 3), round(a1 + dt, 3)] for w, a0, a1 in ln['words']]
                tm['voiced'] = tm['duration']; tm['lines'] += est['lines']; tm['duration'] = round(est['duration'] + dt, 3); tm['estimated'] = 'after %.2f s' % tm['voiced']
        pk = float(np.max(np.abs(y))) or 1.0; y = y / pk * 0.89
        with wave.open(os.path.join(build, 'narration.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
        for r in rep: print('  %s speech %.2fs natural pause after %.2fs' % r)
    json.dump(tm, open(os.path.join(a.ep, 'timings.json'), 'w'), indent=1)
    print('timings.json: %.2f s, %d lines%s' % (tm['duration'], len(tm['lines']), ' (estimated)' if tm.get('estimated') else ''))


if __name__ == '__main__':
    main()
