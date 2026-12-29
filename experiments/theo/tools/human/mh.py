#!/usr/bin/env python3
"""People for the drawn look, baked from the CC0 MakeHuman data (npm package ara3d-data: base mesh, shape targets, clothes).

  python3 tools/human/mh.py --data <ara3d-data>/assets --spec tools/human/cast.json --out assets/mk [--only name,...]

A spec is a body (gender, age, muscle, weight, height, detail targets), clothes (outfit and shoe proxies) and colours. The
result is one small binary per person: positions, skin weights on a 60-bone rig, triangles grouped by material, bone rest
positions, morphs for the face (engine/mk/human.js reads it). Only numbers from the packs are used, no code of the package.
Units: metres, Y up, the figure faces +Z, its left hand at +X, soles at y = 0.
"""
import argparse, glob, gzip, json, os, struct, sys
import numpy as np

T = {'Uint32Array': np.uint32, 'Uint16Array': np.uint16, 'Uint8Array': np.uint8, 'Int16Array': np.int16, 'Float32Array': np.float32}


def load_pack(path):
    b = gzip.decompress(open(path, 'rb').read())
    assert b[:4] == b'MHP1', path
    n = struct.unpack('<I', b[4:8])[0]
    head = json.loads(b[8:8 + n]); base = 8 + n
    return head['meta'], {a['name']: np.frombuffer(b, T[a['type']], a['length'], base + a['offset']) for a in head['arrays']}


class Data:
    def __init__(self, root):
        self.root = root
        self.meta, self.a = load_pack(os.path.join(root, 'base.pack'))
        self.P0 = self.a['positions'].reshape(-1, 3).astype(np.float64)
        tm, ta = load_pack(os.path.join(root, 'targets.pack'))
        self.tm = tm['targets']; self.ta = ta; self._t = {}
        nv = len(self.P0); W = np.zeros((nv, len(self.meta['bones'])), np.float32)
        off = self.a['wOff']
        for v in range(nv):
            s, e = off[v], off[v + 1]; W[v, self.a['wBone'][s:e]] = self.a['wVal'][s:e]
        self.W = W

    def target(self, name):
        if name not in self._t:
            s, n, k = self.tm[name]; a = self.ta; d = np.zeros((n, 3))
            for i, c in enumerate('xyz'):
                raw = a[c + 'lo'][s:s + n].astype(np.int64) | (a[c + 'hi'][s:s + n].astype(np.int64) << 8)
                v = np.cumsum(raw) & 65535; d[:, i] = np.where(v > 32767, v - 65536, v) * k
            self._t[name] = (np.cumsum(a['idx'][s:s + n].astype(np.int64)) & 65535, d)      # the indices are stored as steps
        return self._t[name]

    def proxy(self, name):
        return load_pack(os.path.join(self.root, 'proxies', name + '.pack'))


# ---- shape: MakeHuman's macro controls ------------------------------------------------------------------------------------
def tri3(v, names):      # 0 .. 0.5 .. 1 -> weights of (min, average, max)
    lo, hi = max(0.0, 1 - 2 * v), max(0.0, 2 * v - 1); return {names[0]: lo, names[1]: 1 - lo - hi, names[2]: hi}


def macro(s):
    male = s.get('male', 1.0); age = s.get('age', 28)
    g = {'male': male, 'female': 1 - male}
    if age <= 25: a = {'child': max(0, (25 - age) / 13.0) if age > 12 else 1.0}; a['young'] = 1 - a['child']
    else: a = {'old': min(1, (age - 25) / 65.0)}; a['young'] = 1 - a['old']
    mu = tri3(s.get('muscle', 0.5), ['minmuscle', 'averagemuscle', 'maxmuscle']); we = tri3(s.get('weight', 0.5), ['minweight', 'averageweight', 'maxweight'])
    h = s.get('height', 0.5); race = s.get('race', {'caucasian': 1}); tot = sum(race.values()); out = {}
    def add(n, w):
        if abs(w) > 1e-4: out[n] = out.get(n, 0) + w
    for gk, gw in g.items():
        for ak, aw in a.items():
            for rk, rw in race.items(): add(f'macrodetails/{rk}-{gk}-{ak}', gw * aw * rw / tot)
            for mk, mw in mu.items():
                for wk, ww in we.items():
                    k = gw * aw * mw * ww
                    add(f'macrodetails/universal-{gk}-{ak}-{mk}-{wk}', k)
                    if h < 0.5: add(f'macrodetails/height/{gk}-{ak}-{mk}-{wk}-minheight', k * (1 - 2 * h))
                    if h > 0.5: add(f'macrodetails/height/{gk}-{ak}-{mk}-{wk}-maxheight', k * (2 * h - 1))
                    p = s.get('proportions', 0.6)
                    if p > 0.5: add(f'macrodetails/proportions/{gk}-{ak}-{mk}-{wk}-idealproportions', k * (2 * p - 1))
                    if p < 0.5: add(f'macrodetails/proportions/{gk}-{ak}-{mk}-{wk}-uncommonproportions', k * (1 - 2 * p))
                    if gk == 'female':
                        for ck, cw in tri3(s.get('cup', 0.5), ['mincup', 'averagecup', 'maxcup']).items():
                            for fk, fw in tri3(s.get('firm', 0.5), ['minfirmness', 'averagefirmness', 'maxfirmness']).items(): add(f'breast/{gk}-{ak}-{mk}-{wk}-{ck}-{fk}', k * cw * fw)
    return out


def shape(D, s):
    P = D.P0.copy(); miss = []
    t = macro(s)
    for n, w in s.get('targets', {}).items():      # 'nose/nose-hump': +-w picks the incr/decr (or up/down...) side; a full name is taken as is
        if n in D.tm: t[n] = t.get(n, 0) + w; continue
        ok = False
        for hi, lo in (('incr', 'decr'), ('up', 'down'), ('out', 'in'), ('forward', 'backward'), ('convex', 'concave')):
            k = f'{n}-{hi if w > 0 else lo}'
            for kk in ([k] if k in D.tm else [k.replace('/', '/l-', 1), k.replace('/', '/r-', 1)]):
                if kk in D.tm: t[kk] = t.get(kk, 0) + abs(w); ok = True
            if ok: break
        if not ok: miss.append(n)
    for n, w in t.items():
        if n not in D.tm: 
            if not n.startswith(('macrodetails', 'breast')): miss.append(n)
            continue
        i, d = D.target(n); P[i] += d * w
    if miss: print('   no such targets:', miss)
    return P


# ---- the rig: MakeHuman's 163 bones folded into the ones a drawn figure needs ----------------------------------------------
def fold(name):
    n, side = (name[:-2], name[-2:]) if name.endswith(('.L', '.R')) else (name, '')
    S = side.replace('.', '')
    if n in ('root', 'pelvis'): return 'hips'
    if n in ('spine05', 'spine04'): return 'spine'
    if n in ('spine03',): return 'spine1'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    if n.startswith('neck'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'clav' + S
    if n == 'upperarm01': return 'ua' + S
    if n == 'upperarm02': return 'ua2' + S
    if n == 'lowerarm01': return 'fa' + S
    if n == 'lowerarm02': return 'fa2' + S
    if n == 'wrist' or n.startswith('metacarpal'): return 'hand' + S
    if n.startswith('finger'): return 'f' + n[6] + n[8] + S
    if n in ('upperleg01', 'upperleg02'): return 'th' + S
    if n in ('lowerleg01', 'lowerleg02'): return 'sh' + S
    if n == 'foot': return 'foot' + S
    if n.startswith('toe'): return 'toe' + S
    if n == 'jaw' or n.startswith('tongue') or n in ('special04', 'oris02', 'oris01') or n in ('oris06', 'oris07') and side: return 'head'
    return 'head'


RIG = [('hips', None, 'root'), ('spine', 'hips', 'spine05'), ('spine1', 'spine', 'spine03'), ('chest', 'spine1', 'spine02'), ('neck', 'chest', 'neck01'), ('head', 'neck', 'head')]
for S in 'LR':
    RIG += [('clav' + S, 'chest', 'clavicle.' + S), ('ua' + S, 'clav' + S, 'upperarm01.' + S), ('ua2' + S, 'ua' + S, 'upperarm02.' + S), ('fa' + S, 'ua2' + S, 'lowerarm01.' + S), ('fa2' + S, 'fa' + S, 'lowerarm02.' + S), ('hand' + S, 'fa2' + S, 'wrist.' + S)]
    for f in '12345':
        RIG += [(f'f{f}1{S}', 'hand' + S, f'finger{f}-1.{S}'), (f'f{f}2{S}', f'f{f}1{S}', f'finger{f}-2.{S}'), (f'f{f}3{S}', f'f{f}2{S}', f'finger{f}-3.{S}')]
    RIG += [('th' + S, 'hips', 'upperleg01.' + S), ('sh' + S, 'th' + S, 'lowerleg01.' + S), ('foot' + S, 'sh' + S, 'foot.' + S), ('toe' + S, 'foot' + S, 'toe3-1.' + S)]
BI = {n: i for i, (n, _, _) in enumerate(RIG)}


def rig_weights(D):
    names = [b['name'] for b in D.meta['bones']]
    W = np.zeros((len(D.P0), len(RIG)), np.float32)
    for i, n in enumerate(names): W[:, BI[fold(n)]] += D.W[:, i]
    s = W.sum(1, keepdims=True); s[s == 0] = 1; W /= s
    return W


def top4(W):
    idx = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, idx, 1); s = w.sum(1, keepdims=True); s[s == 0] = 1; w = w / s
    q = np.floor(w * 255 + 0.5).astype(np.int64); q[:, 0] += 255 - q.sum(1)
    return idx.astype(np.uint8), np.clip(q, 0, 255).astype(np.uint8)


def joints(D, P):
    J = {k: P[v].mean(0) for k, v in D.meta['joints'].items()}; B = {b['name']: b for b in D.meta['bones']}
    H, Tl = {}, {}
    for n, par, src in RIG: H[n] = J[B[src]['head']]; Tl[n] = J[B[src]['tail']]
    for S in 'LR':
        Tl['ua' + S] = Tl['ua2' + S] = H['fa' + S]; Tl['fa' + S] = Tl['fa2' + S] = H['hand' + S]; Tl['hand' + S] = H['f31' + S]; Tl['th' + S] = H['sh' + S]; Tl['sh' + S] = H['foot' + S]; Tl['foot' + S] = H['toe' + S]; Tl['clav' + S] = H['ua' + S]
        for f in '12345': Tl[f'f{f}1{S}'] = H[f'f{f}2{S}']; Tl[f'f{f}2{S}'] = H[f'f{f}3{S}']
    Tl['hips'] = H['spine']; Tl['spine'] = H['spine1']; Tl['spine1'] = H['chest']; Tl['chest'] = H['neck']; Tl['neck'] = H['head']
    return H, Tl


def fit(meta, a, P):      # a proxy's vertices on this body
    r = a['refs'].reshape(-1, 3).astype(np.int64); w = a['weights'].reshape(-1, 3).astype(np.float64); o = a['offsets'].reshape(-1, 3).astype(np.float64)
    k = np.ones(3)
    for i, sc in enumerate(meta['scale']):
        if sc: k[i] = abs(P[sc[0], i] - P[sc[1], i]) / sc[2]
    return (P[r] * w[..., None]).sum(1) + o * k, r, w


def polys(sizes, verts):
    out = []; o = 0
    for n in sizes.tolist(): out.append(verts[o:o + n]); o += n
    return out


def tris(quads):
    t = []
    for q in quads:
        if len(q) == 4 and q[2] != q[3] and q[0] != q[3]: t += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        else: t.append((q[0], q[1], q[2]))
    return np.array(t, np.int64)


# ---- muscles that no slider of the base mesh reaches: balls laid along the bones, the skin is pushed out onto them -----------
def swell(D, P, H, TL, RW, muscles, soft=0.012, rounds=1):
    """muscles: [{bone, t, r: [along, across (x), across (z)], off: [out, up, front]}], metres, one side is enough ('ua' means both arms).
    Every point goes away from the bones it hangs on until it lies on the outermost ball; where two balls meet a crease stays.
    Returns the new points and the creases: [[x, y, z, depth 0..1], ...] in metres, for the pen (engine/mk: figure.d.creases)."""
    n = 13380; V = P[:n] * 0.1; W = RW[:n]; A = np.zeros_like(V); tot = np.zeros(n)
    seg = [b for b in ['hips', 'spine', 'spine1', 'chest', 'neck'] + [x + S for S in 'LR' for x in ('clav', 'ua', 'ua2', 'fa', 'fa2', 'hand', 'th', 'sh')]]
    for b in seg:
        a, d = H[b] * 0.1, (TL[b] - H[b]) * 0.1; u = np.clip(((V - a) @ d) / (d @ d), 0, 1); w = W[:, BI[b]]; A += (a + u[:, None] * d) * w[:, None]; tot += w
    ok = tot > 0.3; A[ok] /= tot[ok][:, None]; N = np.where(ok[:, None], V - A, 0); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    q = D.a['faceVerts'].reshape(-1, 4).astype(np.int64); q = q[(q < n).all(1)]; e = np.unique(np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]
    def even(X, k):
        for _ in range(k):
            s = np.zeros_like(X); c = np.zeros(n); np.add.at(s, e[:, 0], X[e[:, 1]]); np.add.at(s, e[:, 1], X[e[:, 0]]); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); c = np.maximum(c, 1).reshape((-1,) + (1,) * (X.ndim - 1)); X = 0.5 * X + 0.5 * s / c
        return X
    N = even(N, 5); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    arm = {S: W[:, [BI[b + S] for b in ('clav', 'ua', 'ua2', 'fa', 'fa2')]].sum(1) for S in 'LR'}; leg = {S: W[:, [BI[b + S] for b in ('th', 'sh')]].sum(1) for S in 'LR'}; out = np.zeros((n, 0))
    for m in muscles:
        both = m['bone'] + 'L' in H
        for S, sg in (('L', 1), ('R', -1)) if both or m['off'][0] else (('', 1),):
            b = m['bone'] + S if both else m['bone']; a, d = H[b] * 0.1, (TL[b] - H[b]) * 0.1; L = np.linalg.norm(d); y = d / L if not m.get('up') else np.array([0, 1.0, 0]); c = a + d * m['t'] + np.array([m['off'][0] * sg, m['off'][1], m['off'][2]])
            z = np.array([0, 0, 1.0]) - y * y[2]; z /= np.linalg.norm(z); x = np.cross(y, z); M = np.stack([y, x, z])      # rows: along, across, to the front
            if m.get('roll'): g = np.radians(m['roll']) * sg; x, z = x * np.cos(g) + z * np.sin(g), z * np.cos(g) - x * np.sin(g); M = np.stack([y, x, z])
            if m.get('tilt'): g = np.radians(m['tilt']) * sg; y, x = y * np.cos(g) + x * np.sin(g), x * np.cos(g) - y * np.sin(g); M = np.stack([y, x, z])
            r = np.array(m['r']); p = ((V - c) @ M.T) / r; k = (N @ M.T) / r; qa = (k * k).sum(1); qb = (p * k).sum(1); qc = (p * p).sum(1) - 1; D2 = qb * qb - qa * qc; t = np.where(D2 > 0, (-qb + np.sqrt(np.maximum(D2, 0))) / np.maximum(qa, 1e-9), 0); near = np.where(D2 > 0, (-qb - np.sqrt(np.maximum(D2, 0))) / np.maximum(qa, 1e-9), 9)
            own = arm[S] if m['bone'] in ('ua', 'fa', 'clav') else leg[S] if m['bone'] in ('th', 'sh') else 1 - W[:, [BI[x + s] for s in 'LR' for x in ('fa', 'fa2', 'hand')]].sum(1)
            t = np.where(near < 0.015, np.clip(t, 0, 0.16), 0) * np.clip(own / m.get('edge', 0.3), 0, 1); out = np.concatenate([out, (t * m.get('k', 1))[:, None]], 1)
    o = np.sort(out, 1)[:, ::-1]; a, b = o[:, 0], o[:, 1]; d = a + np.maximum(soft - (a - b), 0) ** 2 / (4 * soft) * np.clip(b / 0.004, 0, 1)      # the two outermost balls melt into each other a little
    d = even(d, rounds); P = P.copy(); P[:n] = (V + N * d[:, None]) * 10; return P, creases(P[:n] * 0.1, q, out, V, N, muscles)


def creases(X, quads, out, V, N, muscles, step=0.011):
    """The lines in which two balls meet (or a ball and the body), as chains of points on the skin."""
    tri = tris(quads); full = np.concatenate([np.full((len(out), 1), 1e-4), out], 1); lab = full.argmax(1); fn = np.cross(X[tri[:, 1]] - X[tri[:, 0]], X[tri[:, 2]] - X[tri[:, 0]]); nor = np.zeros_like(X)
    for i in range(3): np.add.at(nor, tri[:, i], fn)
    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9); pts, link, mid = {}, {}, 0
    def cut(i, j, a, b):
        k = (min(i, j), max(i, j)); f = lambda v: full[v, a] - full[v, b]
        if k not in pts: u = f(i) / (f(i) - f(j) + 1e-12); u = min(1, max(0, u)); pts[k] = (X[i] * (1 - u) + X[j] * u, frozenset((a, b)))
        return k
    def join(a, b): link.setdefault(a, set()).add(b); link.setdefault(b, set()).add(a)
    for t in tri[(lab[tri] != lab[tri[:, :1]]).any(1)]:
        l = lab[t]; c = [cut(t[i], t[j], l[i], l[j]) for i, j in ((0, 1), (1, 2), (2, 0)) if l[i] != l[j]]
        if len(c) == 2: join(*c)      # (three balls in one triangle: the lines end there)
    seen, chains = set(), []
    for a in sorted(link, key=lambda a: len(link[a])):
        if a in seen: continue
        L = [a]; seen.add(a)
        while True:
            nx = [b for b in link[L[-1]] if b not in seen and pts[b][1] == pts[a][1]]
            if not nx: break
            L.append(nx[0]); seen.add(nx[0])
        if len(L) > 3: chains.append(L)
    # how deep the furrow is: the angle of the skin a finger's breadth to its left and right
    grid = {}; h = 0.02
    for i, x in enumerate(X): grid.setdefault(tuple((x // h).astype(int)), []).append(i)
    def near(p, r=0.026):
        g = (p // h).astype(int); c = [i for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2) for dz in (-2, -1, 0, 1, 2) for i in grid.get((g[0] + dx, g[1] + dy, g[2] + dz), ())]; c = np.array(c, int); return c[np.linalg.norm(X[c] - p, axis=1) < r] if len(c) else c
    res = []
    for L in chains:
        Q = np.array([pts[a][0] for a in L])
        for _ in range(4): Q[1:-1] = Q[1:-1] * 0.5 + (Q[:-2] + Q[2:]) * 0.25
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
        if s[-1] < 0.045: continue
        m = max(4, int(s[-1] / step)); u = np.linspace(0, s[-1], m); Q = np.stack([np.interp(u, s, Q[:, i]) for i in range(3)], 1); dep = []
        for i, p in enumerate(Q):
            c = near(p); d = Q[min(m - 1, i + 1)] - Q[max(0, i - 1)]; d /= np.linalg.norm(d) + 1e-9
            if len(c) < 4: dep.append(0); continue
            nn = nor[c].mean(0); nn /= np.linalg.norm(nn) + 1e-9; sd = np.cross(d, nn); o = (X[c] - p) @ sd; l, r = c[o > 0.004], c[o < -0.004]
            if not len(l) or not len(r): dep.append(0); continue
            nl, nr = nor[l].mean(0), nor[r].mean(0); dep.append(max(0.0, float((nr - nl) @ sd)))      # > 0: the skin turns inwards here
        dep = np.convolve(np.pad(dep, 2, 'edge'), np.ones(5) / 5, 'valid'); res.append([[round(float(x), 4) for x in p] + [round(float(e), 3)] for p, e in zip(Q, dep)])
    return res


# ---- bake one person -------------------------------------------------------------------------------------------------------
class Part:      # triangles of one material: positions, weights, optional uv, optional morph deltas
    def __init__(self, name, P, W, tri, uv=None, src=None):
        self.name, self.P, self.W, self.tri, self.uv, self.src = name, P, W, tri, uv, src


def flat_colours(root, file, tri, UV, k=5, seed=3):
    """A garment's texture as a few flat colours: one per triangle, islands smoothed away. Returns ids and a palette (hex), most area first."""
    from PIL import Image
    f = [x for n in (file, file.replace('shoes_', 'outfit_')) for e in ('jpg', 'png') for x in glob.glob(os.path.join(root, 'textures', n + '.' + e))]
    if not f: return None
    im = np.asarray(Image.open(f[0]).convert('RGB').resize((256, 256), Image.BOX), np.float32); c = UV[tri].mean(1)      # the middle of each triangle on the map
    smp = lambda q: im[np.clip(((1 - q[:, 1]) % 1 * 255).astype(int), 0, 255), np.clip((q[:, 0] % 1 * 255).astype(int), 0, 255)]
    X = sum(smp(c * (1 - t) + UV[tri[:, j]] * t) for j in range(3) for t in (0.0, 0.5)) / 6; e = UV[tri]; u, w = e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]; ar = np.abs(u[:, 0] * w[:, 1] - u[:, 1] * w[:, 0]) + 1e-9
    rng = np.random.default_rng(seed); C = X[rng.choice(len(X), k, replace=False, p=ar / ar.sum())]
    for _ in range(30):
        d = ((X[:, None] - C[None]) ** 2).sum(-1); a = d.argmin(1); C = np.array([np.average(X[a == i], 0, ar[a == i]) if (a == i).any() else C[i] for i in range(k)])
    # two colours that nobody tells apart become one
    for i in range(k):
        for j in range(i):
            if np.abs(C[i] - C[j]).max() < 26: a[a == i] = j
    return a, C, ar


def islands(tri, nv):
    """Pieces of cloth that hang together: an id per triangle."""
    par = np.arange(nv)
    def root(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for x, y, z in tri:
        a, b, c = root(x), root(y), root(z); par[b] = a; par[root(c)] = a
    r = np.array([root(t[0]) for t in tri]); return np.unique(r, return_inverse=True)[1]


def smooth_ids(a, tri, nv, rounds=4):
    E = {}
    for t, (x, y, z) in enumerate(tri):
        for u, v in ((x, y), (y, z), (z, x)): E.setdefault((min(u, v), max(u, v)), []).append(t)
    nb = [[] for _ in tri]
    for q in E.values():
        if len(q) == 2: nb[q[0]].append(q[1]); nb[q[1]].append(q[0])
    for _ in range(rounds):
        b = a.copy()
        for t, q in enumerate(nb):
            v = [a[x] for x in q]
            if len(v) >= 2 and v.count(a[t]) == 0: b[t] = max(set(v), key=v.count)
            elif len(v) == 3 and v.count(a[t]) == 1 and len(set(v)) == 2: b[t] = max(set(v), key=v.count)
        a = b
    return a


def compact(P, W, tri, extra=()):
    used = np.unique(tri); m = -np.ones(len(P), np.int64); m[used] = np.arange(len(used))
    return P[used], W[used], m[tri], [e[used] if e is not None else None for e in extra], used


def body(D, s, RW):
    if s.get('mix'):      # a body between two others: "mix": [name, name, share of the second]; the pen lines of the second come along, thinner
        a, b, t = s['mix']; (Pa, Ha, Ta, _), (Pb, Hb, Tb, cr) = body(D, D.specs[a], RW), body(D, D.specs[b], RW); P = Pa * (1 - t) + Pb * t; mid = lambda x, y: {k: np.asarray(x[k]) * (1 - t) + np.asarray(y[k]) * t for k in y}; X = Pb[:13380] * 0.1; go = (P - Pb)[:13380] * 0.1; out = []
        for c in cr:
            q = np.array(c); i = ((q[:, None, :3] - X[None]) ** 2).sum(2).argmin(1); q[:, :3] += go[i]; q[:, 3] *= max(0.0, t * 1.5 - 0.5); out.append([[float(x) for x in r] for r in q])
        return P, mid(Ha, Hb), mid(Ta, Tb), out if t > 0.45 else []
    P = shape(D, s); H, TL = joints(D, P); P, cr = swell(D, P, H, TL, RW, s['swell'], **s.get('swellOpt', {})) if s.get('swell') else (P, []); return P, H, TL, cr


def bake(D, s, RW):
    P, H, TL, cr = body(D, s, RW); parts = []; hide = np.zeros(len(P), bool); reg = D.a['regions']
    floor = P[:13380, 1].min()
    cloth = []
    for item in s.get('wear', []):
        f = item if isinstance(item, str) else item['file']; o = {} if isinstance(item, str) else item
        meta, a = D.proxy(f); V, r, w = fit(meta, a, P)
        hide[a['deleteVerts']] = True
        qs = polys(a['faceSizes'], a['faceVerts'].astype(np.int64)); uq = polys(a['faceSizes'], a['faceUVs'].astype(np.int64)); uv = a['uvs'].reshape(-1, 2)
        Wv = (RW[r] * w[..., None]).sum(1); Wv = np.clip(Wv, 0, None); Wv /= np.maximum(Wv.sum(1, keepdims=True), 1e-6)
        cloth.append((o.get('name', meta['kind']), V, Wv, qs, uq, uv, {**o, 'file': f}))
        if meta['kind'] == 'shoes': floor = min(floor, V[:, 1].min())
    for k in s.get('hideRegions', []): hide |= reg == k
    # the body: faces with any visible vertex
    fv = D.a['faceVerts'].reshape(-1, 4).astype(np.int64); keep = ~hide[fv].all(1)
    fv = fv[keep]
    parts.append(Part('skin', P, RW, tris(fv)))
    for name, V, Wv, qs, uq, uv, o in cloth:
        parts.append(Part(name, V, Wv, tris(qs), src=(qs, uq, uv, o)))
    return P, H, TL, parts, floor, reg, [[[p[0], round(p[1] - floor * 0.1, 4), p[2], p[3]] for p in c] for c in cr]


def write(path, D, s, RW, morphs):
    P, H, TL, parts, floor, reg, cr = bake(D, s, RW)
    head = {'name': s['name'], 'spec': {k: v for k, v in s.items() if k not in ('targets', 'morphs', 'swell')}, 'bones': [], 'parts': [], 'morphs': [], **({'creases': cr} if cr else {})}; blob = b''
    def put(a):
        nonlocal blob
        while len(blob) % 4: blob += b'\0'
        o = len(blob); blob += a.tobytes(); return [o, int(a.size), a.dtype.name]
    U = lambda p: (np.asarray(p) - np.array([0, floor, 0])) * 0.1      # decimetres -> metres, soles on the floor
    for n, par, _ in RIG: head['bones'].append({'n': n, 'p': par, 'h': [round(float(x), 5) for x in U(H[n])], 't': [round(float(x), 5) for x in U(TL[n])]})
    em, ea = D.proxy('eyes_high-poly'); EV = U(fit(em, ea, P)[0])      # the eyeballs: centre and half-axes
    head['eyes'] = {}
    for S, m in (('L', EV[:, 0] > 0), ('R', EV[:, 0] < 0)): lo, hi = EV[m].min(0), EV[m].max(0); head['eyes'][S] = {'c': [round(float(x), 5) for x in (lo + hi) / 2], 'r': [round(float(x), 5) for x in (hi - lo) / 2]}
    for pt in parts:
        uvv = None
        if pt.src:      # split the vertices at the uv seams
            qs, uq, uv, oo = pt.src; key = {}; V2, U2, idx = [], [], []
            for q, u in zip(qs, uq):
                t = []
                for a, b in zip(q, u):
                    k = (int(a), int(b))
                    if k not in key: key[k] = len(V2); V2.append(k[0]); U2.append(k[1])
                    t.append(key[k])
                idx.append(t)
            tri = tris(idx); V2 = np.array(V2); base = V2; Pp, Wp = pt.P[V2], pt.W[V2]; uvv = uv[np.array(U2)]
        else:
            Pp, Wp, tri, _, base = compact(pt.P, pt.W, pt.tri)
        bi, bw = top4(Wp); e = {'name': pt.name, 'nv': len(Pp), 'pos': put(U(Pp).astype(np.float32)), 'bi': put(bi), 'bw': put(bw), 'tri': put(tri.astype(np.uint16 if len(Pp) < 65536 else np.uint32).reshape(-1)), 'src': put(base.astype(np.uint16))}
        if uvv is not None:
            e['uv'] = put(uvv.astype(np.float32)); fc = flat_colours(D.root, oo['file'], tri, uvv, oo.get('k', 5)) if s.get('flat') else None
            if fc:
                a, C, ar = fc; a = smooth_ids(a, base[tri], len(P)); isl = islands(base[tri], len(pt.P))
                if oo.get('by', 'piece') == 'piece':      # one colour per piece of the garment
                    X3 = U(Pp)[tri]; ar3 = np.linalg.norm(np.cross(X3[:, 1] - X3[:, 0], X3[:, 2] - X3[:, 0]), axis=1); big = sorted(range(isl.max() + 1), key=lambda i: -ar3[isl == i].sum()); C = np.array([np.average(C[a[isl == i]], 0, ar3[isl == i] + 1e-12) for i in big]); a = np.array([{x: i for i, x in enumerate(big)}[x] for x in isl]); lim = oo.get('pieces', 7); a = np.minimum(a, lim); C = C[:lim + 1]
                    if s.get('say'): print(s['name'], oo['file'], [(i, round(float(ar3[a == i].sum()), 3), [round(float(x), 2) for x in (X3[a == i][..., 1].min(), X3[a == i][..., 1].max())], '#%02x%02x%02x' % tuple(int(v) for v in C[i])) for i in range(len(C))])
                o2 = sorted(range(len(C)), key=lambda i: -ar[a == i].sum()); m = {x: i for i, x in enumerate(o2)}
                e['cid'] = put(np.array([m[x] for x in a], np.uint8)); e['pal'] = ['#%02x%02x%02x' % tuple(int(v) for v in C[i]) for i in o2]
        if pt.name == 'skin':
            e['reg'] = put(reg[base].astype(np.uint8))
            for mname, comb in morphs.items():      # expression units on the skin (metres)
                d = np.zeros_like(P)
                for n, w in comb.items():
                    i, dd = D.target(n); d[i] += dd * w
                d = d[base] * 0.1; nz = np.nonzero(np.abs(d).max(1) > 2e-5)[0]
                if len(nz): head['morphs'].append({'n': mname, 'i': put(nz.astype(np.uint16)), 'd': put(d[nz].astype(np.float32).reshape(-1))})
        head['parts'].append(e)
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * ((4 - (8 + len(j)) % 4) % 4)
    open(path, 'wb').write(b'MKH1' + struct.pack('<I', len(j)) + j + blob)
    return sum(e['nv'] for e in head['parts']), 8 + len(j) + len(blob)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--data', required=True); ap.add_argument('--spec', required=True); ap.add_argument('--out', required=True); ap.add_argument('--only'); ap.add_argument('--say', action='store_true')
    o = ap.parse_args(); spec = json.load(open(o.spec)); D = Data(o.data); RW = rig_weights(D); os.makedirs(o.out, exist_ok=True)
    base = spec.get('base', {}); D.specs = {p['name']: {**base, **p} for p in spec['people']}
    for s in spec['people']:
        if o.only and s['name'] not in o.only.split(','): continue
        s = {**base, **s, **({'say': 1} if o.say else {})}; ex = s.get('exprRace', 'caucasian'); morphs = {k: {n.replace('RACE', ex): w for n, w in v.items()} for k, v in {**spec.get('morphs', {}), **s.get('morphs', {})}.items()} if s.get('face', True) else {}
        nv, size = write(os.path.join(o.out, s['name'] + '.bin'), D, s, RW, morphs); print(f"{s['name']}: {nv} vertices, {size // 1024} KB")


if __name__ == '__main__': main()
