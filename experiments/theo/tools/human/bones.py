"""The rest of a skeleton, sculpted like the skull (skull.py). Every piece stands in a frame of its own, in centimetres of a man of 175 cm: a long bone hangs from its upper joint down along -y,
x points away from the body (for a left limb), z to the front. engine/mk/bones.js stretches them between the joints of a figure.
  python3 tools/human/bones.py bake assets/mk/bones.bin           skull and bones in one file
  python3 tools/human/bones.py view OUT.png humerus [yaw]
"""
import json, struct, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from skull import sm, cut, ell, rod, box, nets, hollow, cranium, jaw, upper, lower, HINGE


def humerus(p):
    d = rod(p, [(0.75, -1.6, 0.0), (0.7, -6, 0.0), (0.45, -14, 0.05), (0.1, -23, 0.1), (-0.1, -28, 0.1)], [1.75, 1.3, 1.12, 1.12, 1.3], 0.6)
    d = sm(d, ell(p, (-0.35, 0.25, -0.25), (2.35, 2.3, 2.3)), 0.5); d = sm(d, ell(p, (1.75, -0.6, 0.35), (1.15, 1.7, 1.25)), 0.6); d = sm(d, rod(p, [(1.0, -8, 0.55), (0.8, -13, 0.45)], [0.75, 0.6], 0.4), 0.6)
    d = sm(d, rod(p, [(-2.3, -30.3, 0.15), (-0.9, -30.3, 0.2), (0.4, -30.25, 0.25), (2.0, -30.1, 0.35)], [1.2, 0.82, 0.95, 1.12], 0.3), 0.9); d = sm(d, rod(p, [(-0.4, -26, 0), (-3.2, -29.0, -0.2)], [1.0, 0.62], 0.4), 0.7); d = sm(d, rod(p, [(0.3, -26, 0), (2.9, -29.1, 0.1)], [1.0, 0.6], 0.4), 0.7)
    return cut(d, ell(p, (-0.3, -28.3, -1.7), (1.15, 1.0, 0.9)), 0.3)


def ulna(p):
    d = rod(p, [(-0.7, 1.0, -1.7), (-0.7, -2.6, -0.6), (-0.7, -9, -0.5), (-0.5, -17, -0.2), (-0.9, -25, 0)], [1.05, 1.1, 0.78, 0.62, 0.62], 0.5); d = sm(d, ell(p, (-0.7, 1.0, -1.75), (1.1, 1.35, 0.95)), 0.4); d = sm(d, rod(p, [(-0.7, -2.0, -0.4), (-0.7, -1.3, 1.25)], [1.0, 0.55], 0.4), 0.5)
    d = cut(d, rod(p, [(-3, 0, 0.1), (2, 0, 0.1)], 1.22, 0.3), 0.2); return sm(d, ell(p, (-1.0, -25.3, 0), (0.85, 0.75, 0.8)), 0.4)


def radius(p):
    d = rod(p, [(1.75, -1.0, 0.45), (1.55, -2.6, 0.4), (1.5, -4.4, 0.5), (2.35, -12, 0.3), (1.6, -20, 0.1), (0.9, -24, 0.0)], [0.72, 0.62, 0.8, 0.74, 0.8, 1.1], 0.5); d = sm(d, box(p, (1.8, -0.75, 0.45), (1.12, 0.5, 1.12), 0.45), 0.25); d = sm(d, rod(p, [(-0.3, -25.0, 0.0), (1.7, -25.3, 0.0)], [0.85, 0.95], 0.4, (1, 1, 1.1)), 0.7)
    return cut(d, ell(p, (0.5, -26.6, 0), (1.5, 0.75, 0.9)), 0.3)


def phalanx(p): return sm(rod(p, [(0, -0.35, 0), (0, -1.3, 0), (0, -2.8, 0), (0, -3.75, 0)], [0.62, 0.38, 0.33, 0.44], 0.3), rod(p, [(-0.2, -3.75, 0.02), (0.2, -3.75, 0.02)], [0.42, 0.42], 0.1), 0.2)
def nail(p): return sm(rod(p, [(0, -0.3, 0), (0, -1.0, 0), (0, -1.9, 0)], [0.55, 0.32, 0.26], 0.3), ell(p, (0, -2.1, 0), (0.48, 0.42, 0.26)), 0.25)


def vertebra(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; w = 1 - 0.12 * np.cos(np.clip(y / 1.15, -1, 1) * np.pi / 2); r = np.sqrt((x / (1.95 * w)) ** 2 + ((z - 0.1) / (1.5 * w)) ** 2); d = np.maximum((r - 1) * 1.5, np.abs(y) - 1.12); d = sm(d, d + 0.0, 0.01) - 0.06
    a = p.copy(); a[..., 0] = np.abs(x); d = sm(d, rod(a, [(1.25, 0.35, -1.2), (1.4, 0.2, -2.3), (0.5, 0, -3.1), (0, -0.1, -3.3)], [0.55, 0.5, 0.45, 0.5], 0.3), 0.35); d = sm(d, rod(a, [(1.3, 0.25, -2.2), (3.5, 0.75, -3.4)], [0.55, 0.52], 0.3), 0.35); d = sm(d, rod(a, [(1.25, 1.2, -2.35), (1.25, -1.25, -2.75)], [0.5, 0.45], 0.3), 0.3)
    return sm(d, rod(p, [(0, -0.2, -3.1), (0, -1.6, -5.0), (0, -2.3, -5.9)], [0.5, 0.42, 0.5], 0.3, (1.5, 1, 1)), 0.35)


def scapula(p):      # the left blade: its face looks to +z, the cup for the arm lies at the origin, the body of it goes to -x and down
    A = np.array([[-0.8, -1.6], [-9.6, 2.6], [-10.3, -1.0], [-8.6, -13.4], [-7.6, -13.6], [-2.6, -4.6]]); q = p.copy(); q[..., 2] = q[..., 2] + 1.6 + 0.030 * (q[..., 0] + 5.5) ** 2 - 0.6; n = len(A); xy = q[..., :2]; dd = np.full(p.shape[:-1], 1e9); s = np.ones(p.shape[:-1])
    for i in range(n):
        a, b = A[i], A[i - 1]; e = b - a; w = xy - a; t = np.clip((w @ e) / (e @ e), 0, 1); r = w - t[..., None] * e; dd = np.minimum(dd, (r ** 2).sum(-1)); c0, c1, c2 = xy[..., 1] >= a[1], xy[..., 1] < b[1], e[0] * w[..., 1] > e[1] * w[..., 0]; f = (c0 & c1 & c2) | (~c0 & ~c1 & ~c2); s = np.where(f, -s, s)
    d2 = s * np.sqrt(dd) - 0.35; d = np.maximum(d2, np.abs(q[..., 2]) - 0.16) - 0.12
    B = lambda x, y: (x, y, -1.6 - 0.030 * (x + 5.5) ** 2 + 0.6)
    d = sm(d, rod(p, [B(-9.6, 2.5), B(-10.3, -1.0), B(-8.5, -13.2)], 0.36, 0.2), 0.3); d = sm(d, rod(p, [B(-7.8, -13.3), B(-2.8, -4.6), (-1.0, -1.7, -0.9)], [0.5, 0.55, 0.85], 0.3), 0.4)
    d = sm(d, rod(p, [B(-9.9, 0.4), (-5.5, 1.5, -2.9), (-1.6, 2.7, -3.2), (1.3, 3.5, -1.8), (2.3, 3.6, 0.2)], [0.35, 0.45, 0.6, 0.75, 0.62], 0.4, (1, 1.2, 1)), 0.45)      # ridge and roof of the shoulder
    d = sm(d, rod(p, [(-1.4, 1.2, -0.6), (-1.5, 2.6, 1.0), (-0.3, 2.3, 2.8)], [0.8, 0.62, 0.5], 0.4), 0.5); d = sm(d, ell(p, (-1.2, -0.3, -0.7), (1.0, 2.1, 1.45)), 0.5); return cut(d, ell(p, (0.75, -0.2, -0.3), (1.35, 2.0, 1.5)), 0.2)


def clavicle(p): return sm(rod(p, [(0, 0, 0), (3.2, 0.35, 1.3), (7, 0.7, 0.9), (10.6, 0.9, -0.8), (14.6, 0.5, -1.3)], [1.15, 0.66, 0.6, 0.62, 0.72], 0.5, (1, 1.05, 1)), ell(p, (14.6, 0.5, -1.3), (1.0, 0.6, 1.0)), 0.5)


def sternum(p):
    x, y = np.abs(p[..., 0]), p[..., 1]; q = p.copy(); q[..., 2] = p[..., 2] - 0.012 * (y + 9) ** 2 * 0.4 + 0.4
    f = np.interp(y, [-20.5, -19.0, -17.4, -16.5, -12, -7.5, -5.4, -4.9, -3.0, -1.0, 0.2], [0.25, 0.4, 0.55, 1.5, 1.95, 1.45, 1.25, 1.55, 2.3, 2.9, 2.0]); d = np.maximum(np.maximum((x - f) * 0.85, np.abs(q[..., 2]) - 0.36), np.maximum(y - 0.1, -20.2 - y)) - 0.22
    for yy in (-3.4, -5.3, -8.1, -10.8, -13.3, -15.4): a = q.copy(); a[..., 0] = x; d = cut(d, ell(a, (np.interp(yy, [-16, -12, -7.5, -5.3, -3.4], [1.95, 2.35, 1.95, 1.75, 2.6]), yy, 0), (0.55, 0.62, 1.2)), 0.2)
    return cut(d, ell(p, (0, 0.75, 0), (1.5, 0.8, 1.6)), 0.3)


def pelvis(p):      # the origin lies between the heads of the thigh bones
    a = p.copy(); a[..., 0] = np.abs(p[..., 0]); b = a - np.array([8.6, 0, 0]); th = np.deg2rad(24)
    # a wing: a piece of a thick shell
    o, i = ell(a, (2.2, 6.5, -1.0), (11.6, 9.0, 9.4)), ell(a, (2.2, 6.9, -0.4), (10.95, 8.5, 9.0)); w = np.maximum(np.maximum(o, -i), np.maximum(3.0 - a[..., 1], 5.2 - a[..., 0])) ; w = np.maximum(w, a[..., 1] - 11.6 + 0.10 * (a[..., 2] + 1) ** 2 * 0.5); w = w - 0.1
    rim = rod(a, [(6.0, 8.6, -7.6), (9.4, 11.2, -5.6), (12.2, 11.2, -1.4), (12.6, 9.0, 3.2), (11.4, 6.6, 5.6)], [0.8, 0.75, 0.85, 0.8, 0.75], 0.5); d = sm(w, rim, 0.8); d = sm(d, rod(a, [(11.4, 6.6, 5.4), (10.3, 3.4, 4.6), (9.0, 1.4, 2.6)], [0.75, 0.75, 1.5], 0.5), 0.8); d = sm(d, ell(a, (8.4, 0.6, -0.3), (3.1, 3.6, 3.5)), 1.3); d = sm(d, rod(a, [(7.6, 3.4, -3.8), (6.2, 7.4, -6.6)], [1.7, 1.3], 0.5), 1.0)
    d = sm(d, rod(a, [(7.6, -0.6, 2.6), (4.2, -0.6, 5.0), (1.2, -1.6, 5.6)], [1.3, 0.85, 1.0], 0.5), 0.7); d = sm(d, rod(a, [(1.0, -2.6, 5.4), (3.6, -5.6, 3.0), (5.8, -7.2, 0.0)], [0.95, 0.7, 1.35], 0.5), 0.6); d = sm(d, rod(a, [(7.8, -1.4, -2.4), (6.8, -4.6, -2.4), (5.9, -7.2, -0.6)], [1.7, 1.35, 1.5], 0.5), 0.8); d = cut(d, ell(b, (1.4, -0.1, 0.4), (2.9, 2.7, 2.7)), 0.35)
    s = rod(p, [(0, 7.4, -5.4), (0, 4.4, -7.4), (0, 1.0, -8.3), (0, -2.0, -7.2), (0, -3.6, -5.8)], [2.6, 2.2, 1.5, 0.9, 0.5], 0.8, (0.62, 1, 1)); s = sm(s, rod(a, [(1.4, 6.6, -5.6), (4.9, 6.6, -6.4)], [1.8, 1.7], 0.6), 1.2)
    for y, z in ((4.7, -5.7), (2.4, -6.9), (0.4, -7.3)): s = cut(s, ell(a, (1.7, y, z + 0.9), (0.5, 0.42, 1.0)), 0.15)
    del th; return sm(d, s, 0.5)


def femur(p):
    d = rod(p, [(4.3, -2.6, -0.3), (4.0, -8, 0.2), (2.9, -22, 1.1), (1.3, -36, 0.3), (0.9, -41, -0.2)], [1.9, 1.6, 1.38, 1.5, 2.3], 0.8); d = sm(d, rod(p, [(0.4, -0.2, 0), (3.6, -2.4, -0.2)], [1.45, 1.6], 0.6), 0.8); d = sm(d, ell(p, (0, 0, 0), (2.4, 2.4, 2.4)), 0.3); d = sm(d, ell(p, (5.0, -1.4, -0.6), (1.35, 1.9, 1.7)), 0.7); d = sm(d, ell(p, (2.3, -6.0, -1.3), (1.0, 1.2, 1.0)), 0.6)
    for x in (-1.7, 2.9): d = sm(d, ell(p, (x, -43.2, -1.1), (1.6, 2.1, 3.0)), 0.8)
    return cut(d, ell(p, (0.6, -45.4, -2.4), (0.75, 2.6, 2.2)), 0.35)


def tibia(p):
    d = rod(p, [(0, -1.6, -0.3), (0.0, -5, 0.3), (0, -16, 0.7), (-0.2, -28, 0.3), (-0.4, -35.6, 0)], [2.5, 1.75, 1.32, 1.15, 1.7], 0.8); d = sm(d, box(p, (0, -1.1, -0.5), (3.7, 1.0, 2.4), 0.9), 0.9); d = sm(d, ell(p, (0, -4.6, 1.6), (0.9, 1.3, 0.8)), 0.6); d = sm(d, rod(p, [(-1.5, -35, 0), (-1.8, -37.2, 0)], [1.0, 0.6], 0.3), 0.5)
    return np.minimum(d, rod(p, [(3.6, -3.0, -1.7), (3.7, -6, -1.6), (3.3, -20, -1.0), (2.5, -33, -0.6), (2.3, -37.4, -0.3)], [1.05, 0.62, 0.55, 0.65, 0.85], 0.5))


PARTS = dict(humerus=(humerus, (-5, -32.5, -3.5), (4.5, 3.4, 3.4), 0.22), ulna=(ulna, (-3, -27, -3.8), (2, 3.4, 2.8), 0.2), radius=(radius, (-2, -27, -2), (4, 0.6, 2.4), 0.2), phalanx=(phalanx, (-1.2, -4.8, -1.2), (1.2, 0.8, 1.2), 0.11), nail=(nail, (-1, -3, -1), (1, 0.8, 1), 0.11), vertebra=(vertebra, (-4.8, -3.6, -7), (4.8, 2.4, 2.4), 0.19), scapula=(scapula, (-11.4, -14.6, -5.5), (3.6, 5.2, 4), 0.2),
    clavicle=(clavicle, (-1.8, -1.8, -3), (16.4, 2.6, 2.8), 0.2), sternum=(sternum, (-3.8, -21.6, -2.6), (3.8, 1.2, 3), 0.2), pelvis=(pelvis, (-15, -10, -11.6), (15, 13.4, 7.6), 0.34), femur=(femur, (-4.2, -46.6, -5.4), (7.4, 3.4, 4), 0.3), tibia=(tibia, (-4.8, -39, -4), (5.6, 0.8, 3.6), 0.28))


def bake(out):
    whole = lambda p: np.min([cranium(p), jaw(p), upper(p), lower(p)], 0); H, B = {'hinge': (HINGE / 100).tolist(), 'parts': []}, b''; todo = [(n, F, lo, hi, s, whole) for n, F, lo, hi, s in (('cranium', cranium, (-8, -7.6, -11), (8, 11.6, 10), 0.2), ('jaw', jaw, (-6.8, -11.6, -2.6), (6.8, -2, 9.8), 0.17), ('upper', upper, (-4, -8.1, 3), (4, -6, 9.9), 0.12), ('lower', lower, (-4, -9.3, 3), (4, -7.4, 9.6), 0.12))] + [(n, *q, q[0]) for n, q in PARTS.items()]
    for name, F, lo, hi, s, dark in todo:
        P, N, T = nets(F, lo, hi, s); A = hollow(dark, P, N) if dark is whole else plain(dark, P, N); q = dict(name=name, nv=len(P)); assert len(P) < 65536, len(P)
        for k, a in (('pos', (P / 100).astype('<f4')), ('nor', np.round(N * 127).astype('i1')), ('ao', np.round(A * 255).astype('u1')), ('tri', T.astype('<u2'))): b = a.tobytes(); q[k] = [len(B), int(a.size), {'f': 'float32', 'i': 'int8', 'u': 'uint8' if a.dtype.itemsize == 1 else 'uint16'}[a.dtype.kind]]; B += b + b'\0' * (-len(b) % 4)
        H['parts'].append(q); print(name, len(P), 'points', len(T), 'faces', np.round(P.min(0), 1), np.round(P.max(0), 1))
    h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(out, 'wb').write(b'MKS1' + struct.pack('<I', len(h)) + h + B); print(out, 8 + len(h) + len(B), 'bytes')


def plain(F, p, N):
    a = 0.0; t = 0.0; w = 1.0
    for r in (0.3, 0.8, 1.6): a = a + w * np.clip((r - F(p + N * r)) / r, 0, 1); t += w; w *= 0.8
    return np.clip(1 - 1.2 * a / t, 0, 1)


def view(out, name, yaw=30.0, n=260):
    from PIL import Image
    F, lo, hi, _ = PARTS[name]; lo, hi = np.array(lo, float), np.array(hi, float); m, R = (lo + hi) / 2, np.sqrt(((hi - lo) ** 2).sum()) / 2; y, q = np.deg2rad(yaw), np.deg2rad(12); f = np.array([np.sin(y) * np.cos(q), np.sin(q), np.cos(y) * np.cos(q)]); r = np.cross([0, 1, 0], f); r /= np.sqrt(r @ r); u = np.cross(f, r); X, Y = np.meshgrid(np.linspace(-R, R, n), np.linspace(R, -R, n)); o = (m + X[..., None] * r + Y[..., None] * u + f * (R + 4)).reshape(-1, 3); t = np.zeros(len(o)); live = np.ones(len(o), bool)
    for _ in range(90):
        i = np.where(live)[0]
        if not len(i): break
        d = F(o[i] - f * t[i, None]); t[i] += d * 0.8; live[i] = (d > 0.01) & (t[i] < 2 * R + 8)
    k = np.where(t < 2 * R + 7)[0]; p = o[k] - f * t[k, None]; N = np.stack([F(p + np.eye(3)[i] * 0.04) - F(p - np.eye(3)[i] * 0.04) for i in range(3)], -1); N /= np.sqrt((N ** 2).sum(-1, keepdims=True)) + 1e-9; L = r * -0.45 + u * 0.7 + f * 0.6; L /= np.sqrt(L @ L); s = np.clip(0.5 + 0.5 * (N @ L), 0, 1) * (0.3 + 0.7 * plain(F, p, N)); im = np.zeros((n * n, 3)) + np.array([10, 14, 34]); im[k] = np.array([24, 36, 84]) + np.array([212, 207, 171]) * (0.35 * s + 0.65 * np.clip((s - 0.36) / 0.12, 0, 1))[:, None]; Image.fromarray(np.clip(im.reshape(n, n, 3), 0, 255).astype(np.uint8)).save(out)


if __name__ == '__main__':
    if sys.argv[1] == 'bake': bake(sys.argv[2])
    else: view(sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else 30.0)
