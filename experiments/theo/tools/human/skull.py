"""A human skull, sculpted as a distance field (centimetres; x to its left, y up, z where it looks; 22 cm from the chin to the top) and cut into three meshes:
cranium, jaw (turns round the two joints in front of the ears) and teeth.
  python3 tools/human/skull.py view OUT.png [front|quarter|side|below] [open]     a quick look at the field, without a mesh
  python3 tools/human/skull.py bake assets/mk/skull.bin                             the meshes: positions, normals, how deep in a hollow every point lies
"""
import json, struct, sys
import numpy as np

HINGE = np.array([0.0, -2.75, -1.1])


def sm(a, b, k):      # soft union
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)


def cut(a, b, k):      # a without b, soft edge
    return -sm(-a, b, k)


def ell(p, c, r):
    q = p - np.array(c); r = np.array(r); k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def rod(p, pts, r, k=0.35, scale=(1, 1, 1)):      # a chain of round pieces; r: one radius or one for every point; scale squeezes it (2: half as thick)
    s = np.array(scale, float); P = [np.array(q, float) * s for q in pts]; R = np.broadcast_to(np.array(r, float), (len(P),)); q = p * s; d = None
    for a, b, ra, rb in zip(P[:-1], P[1:], R[:-1], R[1:]):
        ab = b - a; t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); e = np.sqrt(((q - a - t[..., None] * ab) ** 2).sum(-1)) - (ra + (rb - ra) * t); d = e if d is None else sm(d, e, k)
    return d / s.max()


def box(p, c, h, r, rot=None):
    q = p - np.array(c)
    if rot is not None: q = q @ rot
    q = np.abs(q) - (np.array(h) - r); return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r


def arch(p, y0, y1, rx, rz, zc, th, r=0.3):      # the horseshoe that carries teeth
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; k0 = np.sqrt((x / rx) ** 2 + ((z - zc) / rz) ** 2); k1 = np.sqrt((x / rx ** 2) ** 2 + ((z - zc) / rz ** 2) ** 2); d = np.abs(k0 * (k0 - 1) / np.maximum(k1, 1e-6)) - th; e = np.maximum(y0 - y, y - y1); b = zc - 1.2 - z
    q = np.stack([d + r, e + r, b + r], -1); return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r


def orbit(p):      # an eye socket: a rounded square that narrows on its way back and inwards
    C = np.array([3.32, -0.1, 7.9]); A = np.array([1.45, 0.1, 0.6]); ax = A - C; L = np.sqrt(ax @ ax); ax = ax / L; q = p - C; t = q @ ax; u = np.array([1, 0, 0]) - ax[0] * ax; u /= np.sqrt(u @ u); v = np.cross(ax, u); v = v * np.sign(v[1]); s = np.clip(1.0 - 0.8 * np.clip(t / L, 0, 1) ** 1.15, 0.12, 1.25) + 0.05 * np.clip(-t, 0, 2)
    a, b = q @ u, q @ v; g = np.deg2rad(-11); a, b = a * np.cos(g) + b * np.sin(g), -a * np.sin(g) + b * np.cos(g); hx, hy, r = 2.06 * s, 1.74 * s, 1.18 * s; qx, qy = np.abs(a) - (hx - r), np.abs(b) - (hy - r); d = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - r; return np.maximum(d, t - L * 0.93)


UP = dict(rx=3.12, rz=4.75, zc=4.35); LOW = dict(rx=2.86, rz=4.55, zc=4.2)
WU, WL = [0.86, 0.66, 0.78, 0.7, 0.68, 1.0, 0.94], [0.54, 0.58, 0.68, 0.7, 0.72, 1.08, 1.0]


def seats(w, rx, rz, zc, **_):      # where the teeth stand on their horseshoe: (x, z, direction outwards)
    a = np.linspace(0, 1.75, 2400); X, Z = np.sin(a) * rx, zc + np.cos(a) * rz; s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(X), np.diff(Z)))]); out = []; at = 0.02
    for b in w:
        i = np.searchsorted(s, at + b / 2); at += b + 0.015; n = np.array([np.sin(a[i]) / rx, np.cos(a[i]) / rz]); out.append((X[i], Z[i], np.arctan2(*n)))
    return out


def rotY(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])      # columns: across the tooth, up, outwards


SU, SL = seats(WU, **UP), seats(WL, **LOW)


def cranium(p):
    p = p.copy(); x0 = p[..., 0].copy(); p[..., 0] = np.abs(p[..., 0])
    d = ell(p, (0, 3.7, -0.9), (7.1, 7.3, 9.25)); d = sm(d, ell(p, (0, 4.4, -3.2), (7.4, 6.2, 6.9)), 1.4); d = sm(d, ell(p, (2.4, 4.3, 3.7), (3.6, 3.6, 3.5)), 2.2)
    d = sm(d, ell(p, (0, 0.6, -6.2), (4.9, 4.3, 3.9)), 1.6)
    d = cut(d, ell(p, (9.1, -0.6, 4.2), (3.9, 5.0, 4.3)), 1.3)      # temples
    d = sm(d, rod(p, [(4.85, 1.2, 4.9), (4.55, -0.6, 4.7), (4.5, -2.6, 5.0)], [0.6, 0.6, 0.6], 0.5), 0.6)      # the outer wall of the socket
    d = cut(d, box(p, (0, -7.4, -2), (9, 3.9, 9), 0.6), 1.4)      # its floor
    d = sm(d, rod(p, [(0.7, 1.75, 7.95), (2.6, 2.05, 7.95), (4.2, 1.95, 7.05), (5.25, 0.95, 5.7)], [0.62, 0.72, 0.6, 0.55], 0.5), 0.75)      # brow
    d = sm(d, rod(p, [(0, 1.5, 7.5), (0, 0.4, 7.75), (0, -1.75, 9.05)], [1.0, 0.82, 0.6], 0.5), 0.7)      # bridge of the nose
    d = sm(d, rod(p, [(1.2, 0.9, 7.1), (1.45, -1.6, 7.6), (1.85, -4.0, 7.9)], [0.6, 0.6, 0.7], 0.5), 0.5)      # beside it
    d = sm(d, box(p, (0, -3.7, 5.2), (2.9, 2.6, 2.9), 1.5), 1.0)      # upper jaw
    d = sm(d, rod(p, [(1.9, -2.55, 7.7), (3.3, -2.75, 7.25), (4.7, -2.75, 6.3)], [0.72, 0.85, 1.05], 0.6), 0.7); d = sm(d, ell(p, (4.75, -3.05, 6.0), (1.45, 1.2, 1.25)), 0.7)      # cheekbone
    d = sm(d, rod(p, [(5.25, 1.0, 5.6), (5.05, -0.7, 5.5), (4.9, -2.4, 5.9)], [0.56, 0.52, 0.7], 0.4), 0.45)      # outer edge of the socket
    d = sm(d, rod(p, [(5.3, -2.95, 5.3), (6.5, -2.75, 3.3), (6.85, -2.45, 1.1), (6.35, -2.1, -0.9), (5.7, -1.9, -1.9)], [0.62, 0.5, 0.46, 0.5, 0.7], 0.4, (1.35, 1, 1)), 0.4)      # the arch to the ear
    d = sm(d, arch(p, -6.75, -4.4, UP['rx'] - 0.1, UP['rz'] - 0.12, UP['zc'], 0.62, 0.45), 0.7)      # what carries the teeth
    for (x, z, a), w in zip(SU, WU):      # the roots show
        n = np.array([np.sin(a), 0, np.cos(a)]); o = np.array([x, 0, z]) + n * 0.3; d = sm(d, rod(p, [o + (0, -6.5, 0), o * (0.97, 1, 0.985) + (0, -5.1, 0)], [0.27 * w ** 0.5, 0.16], 0.2), 0.32)
    d = cut(d, ell(p, (3.15, -4.7, 8.5), (1.25, 1.0, 1.1)), 1.1)      # hollow under the cheek
    d = sm(d, rod(p, [(5.6, -1.4, -2.3), (5.2, -4.7, -1.7)], [1.35, 0.72], 0.4), 0.9)      # behind the ear
    d = cut(d, orbit(p), 0.32)
    d = cut(d, sm(ell(p, (0.0, -4.0, 8.6), (1.28, 1.02, 4.4)), ell(p, (0.0, -2.75, 8.9), (0.82, 1.3, 4.2)), 0.45), 0.18)      # nose
    d = sm(d, rod(p, [(0, -5.0, 7.6), (0, -4.92, 9.35)], [0.34, 0.12], 0.2), 0.25); d = sm(d, box(p, (0, -3.3, 5.6), (0.07, 1.7, 1.9), 0.05), 0.12)      # spine and wall
    d = cut(d, ell(p, (6.6, -1.75, -1.35), (1.2, 0.36, 0.4)), 0.12)      # ear
    d = cut(d, rod(p, [(3.0, -3.35, 8.6), (2.9, -3.3, 7.2)], 0.16, 0.1), 0.1)      # the small hole under the eye
    del x0; return d


def jaw(p):
    p = p.copy(); p[..., 0] = np.abs(p[..., 0])
    d = rod(p, [(0, -9.6, 8.15), (1.5, -9.6, 7.75), (2.95, -9.35, 6.1), (3.95, -8.9, 3.6), (4.6, -8.3, 1.4), (4.85, -7.7, 0.2)], [0.62, 0.62, 0.6, 0.6, 0.6, 0.58], 0.5, (1, 0.62, 1))
    d = sm(d, arch(p, -9.2, -8.25, LOW['rx'], LOW['rz'], LOW['zc'], 0.5, 0.36), 0.6)
    for (x, z, a), w in zip(SL, WL):
        n = np.array([np.sin(a), 0, np.cos(a)]); o = np.array([x, 0, z]) + n * 0.24; d = sm(d, rod(p, [o + (0, -8.5, 0), o + (0, -9.5, 0)], [0.2 * w ** 0.5, 0.14], 0.2), 0.45)
    d = sm(d, ell(p, (0, -10.25, 8.35), (1.35, 0.78, 0.85)), 0.55); d = sm(d, ell(p, (1.15, -10.45, 8.05), (0.75, 0.6, 0.7)), 0.4)      # chin
    s = (1.7, 1, 1); b = rod(p, [(4.8, -7.7, 0.3), (5.05, -5.6, -0.6), (5.4, -3.5, -1.15)], [1.05, 1.0, 0.72], 0.6, s); b = sm(b, rod(p, [(4.6, -7.9, 2.0), (4.9, -5.6, 1.7), (4.95, -3.3, 1.95)], [1.05, 0.95, 0.5], 0.6, s), 1.3); b = sm(b, rod(p, [(4.75, -7.2, 1.1), (5.0, -5.2, 0.6)], [1.2, 1.15], 0.6, s), 1.3); d = sm(d, b, 0.9)      # its branch
    d = sm(d, rod(p, [(4.85, -2.85, -1.1), (6.05, -2.75, -1.1)], [0.42, 0.42], 0.2), 0.35); d = cut(d, rod(p, [(2.55, -9.15, 7.4), (2.4, -9.1, 6.4)], 0.15, 0.1), 0.1)
    return d


def teeth(p, S, W, y0, y1, fr):
    p = p.copy(); p[..., 0] = np.abs(p[..., 0]); d = np.full(p.shape[:-1], 9.0); h = abs(y1 - y0) / 2
    for i, ((x, z, a), w) in enumerate(zip(S, W)):
        t = 0.3 if i < 2 else 0.4 if i == 2 else 0.46 if i < 5 else 0.52; q = (p - np.array([x, (y0 + y1) / 2, z])) @ rotY(a); k = 1 - 0.16 * np.clip((q[..., 1] * fr) / h, -1, 1) ** 2 * (q[..., 1] * fr > 0); q0 = q.copy(); q0[..., 0] = q[..., 0] / k; d = np.minimum(d, box(q0, (0, 0, 0), (w / 2, h, t), 0.2 if i < 2 else 0.25))
    return d


def upper(p): return teeth(p, SU, WU, -6.45, -7.72, 1)
def lower(p): return teeth(p, SL, WL, -8.95, -7.7, -1)


def turned(f, deg):      # the jaw let down
    a = np.deg2rad(deg); c, s = np.cos(a), np.sin(a)
    def g(p): q = p - HINGE; r = q.copy(); r[..., 1] = q[..., 1] * c + q[..., 2] * s; r[..., 2] = -q[..., 1] * s + q[..., 2] * c; return f(r + HINGE)
    return g


def view(out, name='quarter', op=0.0, n=300):
    from PIL import Image
    yaw, pit = dict(front=(0, 0), quarter=(38, 6), side=(90, 0), below=(24, -24), hero=(16, 8))[name]; y, q = np.deg2rad(yaw), np.deg2rad(pit); f = np.array([np.sin(y) * np.cos(q), np.sin(q), np.cos(y) * np.cos(q)]); r = np.cross([0, 1, 0], f); r /= np.sqrt(r @ r); u = np.cross(f, r); h, w = n, n
    X, Y = np.meshgrid(np.linspace(-11.6, 11.6, w), np.linspace(11.8, -11.8 - op * 0.12, h)); o = X[..., None] * r + Y[..., None] * u + f * 26; o = o.reshape(-1, 3); fs = [cranium, turned(jaw, op), upper, turned(lower, op)]; F = lambda p: np.min([g(p) for g in fs], 0)
    t = np.zeros(len(o)); live = np.ones(len(o), bool)
    for _ in range(70):
        i = np.where(live)[0]
        if not len(i): break
        d = F(o[i] - f * t[i, None]); t[i] += d * 0.85; live[i] = (d > 0.012) & (t[i] < 48)
    hit = np.where(t < 47)[0]; p = o[hit] - f * t[hit, None]; e = 0.05; N = np.stack([F(p + np.eye(3)[i] * e) - F(p - np.eye(3)[i] * e) for i in range(3)], -1); N /= np.sqrt((N ** 2).sum(-1, keepdims=True)) + 1e-9; ao = hollow(F, p, N); part = np.argmin([g(p) for g in fs], 0); L = r * -0.45 + u * 0.7 + f * 0.6; L /= np.sqrt(L @ L); s = np.clip(N @ L, -1, 1); im = np.zeros((len(o), 3)) + np.array([10, 14, 34]); lit = np.clip(0.5 + 0.5 * s, 0, 1) * (0.25 + 0.75 * ao); c0, c1 = np.array([24, 36, 84]), np.array([236, 243, 255]); im[hit] = c0 + (c1 - c0) * (0.35 * lit + 0.65 * np.clip((lit - 0.36) / 0.12, 0, 1))[:, None]; im[hit] *= np.where(part > 1, 1.0, 0.94)[:, None]; Image.fromarray(np.clip(im.reshape(h, w, 3), 0, 255).astype(np.uint8)).save(out)


def hollow(F, p, N):      # 1 in the open, towards 0 deep in a hole
    a = 0.0; w = 1.0; t = 0.0
    for r in (0.35, 0.9, 1.8, 3.2, 5.0): a = a + w * np.clip((r - F(p + N * r)) / r, 0, 1); t += w; w *= 0.86
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); eye = np.clip(0.55 - orbit(q), 0, 0.55) / 0.55 * np.clip((7.0 - q[..., 2]) / 1.1, 0, 1); nose = np.clip((7.9 - q[..., 2]) / 0.8, 0, 1) * (q[..., 0] < 1.25) * (q[..., 1] > -5.1) * (q[..., 1] < -1.3) * (q[..., 2] > 2)
    return np.clip(1 - 1.4 * a / t, 0, 1) * (1 - 0.9 * eye) * (1 - 0.85 * nose)


def nets(F, lo, hi, s):      # surface nets, then every point slides onto the surface
    ax = [np.arange(l, h + s, s) for l, h in zip(lo, hi)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = np.empty(G.shape[:3])
    for i in range(0, len(ax[0]), 12): D[i:i + 12] = F(G[i:i + 12])
    n = np.array(D.shape); S = D < 0; acc = np.zeros((*(n - 1), 3)); cnt = np.zeros(n - 1, int)
    for a in range(3):      # crossings of the edges along a
        sl = [slice(None)] * 3; s2 = list(sl); sl[a], s2[a] = slice(0, -1), slice(1, None); A, B = D[tuple(sl)], D[tuple(s2)]; X = (A < 0) != (B < 0); idx = np.argwhere(X); t = A[X] / (A[X] - B[X]); P = idx.astype(float); P[:, a] += t; o = [q for q in range(3) if q != a]
        for i in (0, -1):
            for j in (0, -1): c = idx.copy(); c[:, o[0]] += i; c[:, o[1]] += j; ok = ((c >= 0) & (c < n - 1)).all(1); np.add.at(acc, tuple(c[ok].T), P[ok]); np.add.at(cnt, tuple(c[ok].T), 1)
    on = cnt > 0; ID = np.full(n - 1, -1); ID[on] = np.arange(on.sum()); P = acc[on] / cnt[on][:, None] * s + np.array([q[0] for q in ax]); T = []
    for a in range(3):
        o = [(a + 1) % 3, (a + 2) % 3]; sl = [slice(1, -1)] * 3; s2 = list(sl); sl[a], s2[a] = slice(0, -1), slice(1, None); A, B = S[tuple(sl)], S[tuple(s2)]; idx = np.argwhere(A != B); up = A[A != B]; idx[:, o[0]] += 1; idx[:, o[1]] += 1; q = []
        for i, j in ((0, 0), (-1, 0), (-1, -1), (0, -1)): c = idx.copy(); c[:, o[0]] += i; c[:, o[1]] += j; q.append(ID[tuple(c.T)])
        q = np.stack(q, -1); q[~up] = q[~up][:, ::-1]; T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    T = np.concatenate(T); g = lambda p: np.stack([F(p + np.eye(3)[i] * 0.04) - F(p - np.eye(3)[i] * 0.04) for i in range(3)], -1) / 0.08
    for _ in range(3): N = g(P); l = (N ** 2).sum(-1, keepdims=True); P = P - np.clip(F(P)[:, None] / np.maximum(l, 0.2) * N, -s, s) * 0.9
    N = g(P); N /= np.sqrt((N ** 2).sum(-1, keepdims=True)) + 1e-9; f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); m = (f * N[T].mean(1)).sum(-1) < 0; T[m] = T[m][:, ::-1]; return P, N, T


def bake(out):
    whole = lambda p: np.min([cranium(p), jaw(p), upper(p), lower(p)], 0); H, B = {'hinge': (HINGE / 100).tolist(), 'parts': []}, b''
    for name, F, lo, hi, s in (('cranium', cranium, (-8, -7.6, -11), (8, 11.6, 10), 0.2), ('jaw', jaw, (-6.8, -11.6, -2.6), (6.8, -2, 9.8), 0.17), ('upper', upper, (-4, -8.1, 3), (4, -6, 9.9), 0.12), ('lower', lower, (-4, -9.3, 3), (4, -7.4, 9.6), 0.12)):
        P, N, T = nets(F, lo, hi, s); A = hollow(whole, P, N); q = dict(name=name, nv=len(P)); assert len(P) < 65536, len(P)
        for k, a in (('pos', (P / 100).astype('<f4')), ('nor', np.round(N * 127).astype('i1')), ('ao', np.round(A * 255).astype('u1')), ('tri', T.astype('<u2'))): b = a.tobytes(); q[k] = [len(B), a.size, {'f': 'float32', 'i': 'int8', 'u': 'uint8' if a.dtype.itemsize == 1 else 'uint16'}[a.dtype.kind]]; B += b + b'\0' * (-len(b) % 4)
        H['parts'].append(q); print(name, len(P), 'points', len(T), 'faces')
    h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(out, 'wb').write(b'MKS1' + struct.pack('<I', len(h)) + h + B); print(out, 8 + len(h) + len(B), 'bytes')


if __name__ == '__main__':
    if sys.argv[1] == 'bake': bake(sys.argv[2])
    else: view(sys.argv[2], *(sys.argv[3:4] or ['quarter']), op=float(sys.argv[4]) if len(sys.argv) > 4 else 0.0)
