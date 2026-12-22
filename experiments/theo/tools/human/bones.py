"""The rest of a skeleton, sculpted like the skull (skull.py). Every piece stands in a frame of its own, in centimetres of a man of 175 cm: a long bone hangs from its upper joint down along -y,
x points away from the body (for a left limb), z to the front. engine/mk/bones.js hangs them on the joints of a figure.
  python3 tools/human/bones.py bake assets/mk/bones.bin           skull and bones in one file
  python3 tools/human/bones.py view OUT.png humerus [yaw]
"""
import json, struct, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from skull import sm, cut, ell, box, nets, hollow, cranium, jaw, upper, lower, HINGE


def spline(pts, n, closed=False):      # a smooth way through the points (Catmull-Rom)
    P = np.array(pts, float); m = len(P); Q = np.vstack([P[-1:], P, P[:2]]) if closed else np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); N = m if closed else m - 1; t = np.linspace(0, N, n + (0 if closed else 1), endpoint=not closed); i = np.minimum(t.astype(int), N - 1); f = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def tube(p, pts, r, n=16, scale=(1, 1, 1)):      # a round piece along that way, one radius for every point; scale squeezes it (2: half as thick)
    s = np.array(scale, float); R = np.broadcast_to(np.array(r, float), (len(pts),)); C = spline([(*q, k) for q, k in zip(np.array(pts, float) * s, R)], n); q = p * s; d = None
    for a, b in zip(C[:-1], C[1:]): e = b[:3] - a[:3]; t = np.clip(((q - a[:3]) @ e) / (e @ e), 0, 1); w = q - a[:3] - t[..., None] * e; k = np.sqrt((w ** 2).sum(-1)) - (a[3] + (b[3] - a[3]) * t); d = k if d is None else np.minimum(d, k)
    return d / s.max()


def flat(xy, A):      # signed distance to a polygon in a plane
    n = len(A); dd = np.full(xy.shape[:-1], 1e9); s = np.ones(xy.shape[:-1])
    for i in range(n):
        a, b = A[i], A[i - 1]; e = b - a; w = xy - a; t = np.clip((w @ e) / (e @ e), 0, 1); r = w - t[..., None] * e; dd = np.minimum(dd, (r ** 2).sum(-1)); c0, c1, c2 = xy[..., 1] >= a[1], xy[..., 1] < b[1], e[0] * w[..., 1] > e[1] * w[..., 0]; f = (c0 & c1 & c2) | (~c0 & ~c1 & ~c2); s = np.where(f, -s, s)
    return s * np.sqrt(dd)


def slab(d2, z, th, r=0.12): q = np.stack([d2 + r, np.abs(z) - th + r], -1); return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r


def humerus(p):
    d = tube(p, [(0.75, -1.2, 0), (0.9, -5, 0), (0.7, -12, 0.05), (0.35, -20, 0.15), (0, -27, 0.2)], [1.75, 1.35, 1.12, 1.08, 1.3]); d = sm(d, ell(p, (-0.55, 0.35, -0.3), (2.4, 2.35, 2.35)), 0.45); d = sm(d, ell(p, (1.55, -0.35, 0.0), (1.35, 1.9, 1.6)), 0.5); d = sm(d, ell(p, (0.75, -1.0, 1.3), (0.8, 1.25, 0.85)), 0.5); d = cut(d, tube(p, [(1.35, 0.8, 1.55), (1.45, -2, 1.75), (1.2, -5.4, 1.5)], [0.42, 0.42, 0.2]), 0.3)
    d = sm(d, tube(p, [(1.2, -8, 0.5), (1.35, -11, 0.4), (0.9, -14, 0.3)], [0.5, 0.75, 0.5]), 0.8); tri = np.array([[-0.5, -22.5], [0.6, -22.5], [2.7, -29.6], [-2.9, -29.6]]); d = sm(d, slab(flat(p[..., :2], tri), p[..., 2] - 0.15, 0.42, 0.2), 0.6)
    d = sm(d, tube(p, [(-0.5, -22, 0.1), (-1.6, -26.5, 0), (-3.0, -29.2, -0.2)], [0.9, 0.62, 0.72]), 0.5); d = sm(d, tube(p, [(0.5, -22, 0.1), (1.4, -26.5, 0.1), (2.6, -29.4, 0.1)], [0.9, 0.6, 0.62]), 0.5); d = sm(d, ell(p, (-3.15, -29.35, -0.25), (0.95, 0.95, 0.85)), 0.3)
    d = sm(d, tube(p, [(-2.3, -30.35, 0.25), (-1.35, -30.35, 0.25), (-0.4, -30.35, 0.25), (0.25, -30.3, 0.3)], [1.35, 0.92, 1.05, 0.8]), 0.35); d = sm(d, ell(p, (1.35, -30.15, 0.6), (1.2, 1.15, 1.2)), 0.3); d = cut(d, ell(p, (-0.7, -28.3, -1.15), (1.3, 1.15, 0.95)), 0.35); return cut(d, ell(p, (-0.7, -28.4, 1.35), (1.1, 0.8, 0.8)), 0.35)


def ulna(p):
    d = tube(p, [(-0.7, -2.2, -0.7), (-0.75, -8, -0.75), (-0.55, -16, -0.35), (-0.85, -25, 0)], [1.15, 0.82, 0.68, 0.58]); d = sm(d, tube(p, [(-0.7, 1.35, -1.75), (-0.7, 0, -1.8), (-0.7, -2.6, -1.0)], [1.0, 1.0, 1.05]), 0.5); d = sm(d, tube(p, [(-0.7, -2.0, -0.4), (-0.7, -1.5, 0.7), (-0.7, -1.1, 1.35)], [1.0, 0.8, 0.5]), 0.4)
    d = sm(d, ell(p, (-0.95, -25.3, 0), (0.9, 0.8, 0.85)), 0.4); return cut(d, tube(p, [(-3, 0, 0.1), (2, 0, 0.1)], 1.28), 0.2)


def radius(p):
    d = tube(p, [(1.7, -1.2, 0.5), (1.6, -3.4, 0.5), (1.75, -8, 0.4), (2.15, -14, 0.3), (1.5, -21, 0.1), (0.85, -24.4, 0)], [0.75, 0.68, 0.75, 0.78, 0.92, 1.25]); d = sm(d, tube(p, [(1.7, -0.75, 0.5), (1.7, -1.35, 0.5)], [1.2, 1.15]), 0.2); d = np.maximum(d, p[..., 1] + 0.45); d = sm(d, ell(p, (1.0, -4.6, 0.3), (0.7, 1.1, 0.7)), 0.5)
    d = sm(d, tube(p, [(-0.1, -25.0, 0.0), (0.9, -25.2, 0.05), (1.9, -25.6, 0.05)], [0.8, 1.05, 0.72], 6, (1, 1, 1.05)), 0.5); return cut(d, ell(p, (0.6, -26.7, 0), (1.6, 0.8, 0.95)), 0.3)


def phalanx(p): d = tube(p, [(0, -0.4, 0), (0, -1.2, 0), (0, -2.4, 0), (0, -3.6, 0)], [0.66, 0.44, 0.35, 0.42]); return sm(d, tube(p, [(-0.24, -3.72, 0.02), (0.24, -3.72, 0.02)], 0.43, 3), 0.15)
def nail(p): return sm(tube(p, [(0, -0.35, 0), (0, -1.0, 0), (0, -1.8, 0)], [0.6, 0.4, 0.28]), ell(p, (0, -2.05, 0), (0.52, 0.45, 0.27)), 0.25)
def pebble(p): return sm(ell(p, (-0.2, 0, 0), (0.72, 0.8, 0.72)), ell(p, (0.35, 0.15, 0.1), (0.62, 0.6, 0.66)), 0.3)


def vertebra(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; w = 1 - 0.13 * np.cos(np.clip(y / 1.15, -1, 1) * np.pi / 2); r = np.sqrt((x / (1.95 * w)) ** 2 + ((z - 0.1) / (1.55 * w)) ** 2); d = slab((r - 1) * 1.5, y, 1.14, 0.22)
    a = p.copy(); a[..., 0] = np.abs(x); d = sm(d, tube(a, [(1.2, 0.35, -1.2), (1.45, 0.2, -2.2), (0.7, 0, -3.0), (0, -0.2, -3.3)], [0.55, 0.55, 0.5, 0.5], 10), 0.35); d = sm(d, tube(a, [(1.3, 0.2, -2.2), (2.5, 0.5, -2.9), (3.6, 0.75, -3.5)], [0.62, 0.45, 0.58], 8), 0.35); d = sm(d, tube(a, [(1.25, 1.35, -2.3), (1.3, 0, -2.4), (1.2, -1.4, -2.8)], [0.45, 0.6, 0.42], 8), 0.3)
    return sm(d, tube(p, [(0, -0.2, -3.1), (0, -1.5, -4.8), (0, -2.6, -6.0)], [0.55, 0.42, 0.5], 8, (1.5, 1, 1)), 0.35)


BLADE = spline([(-1.0, -1.5), (-1.3, 1.6), (-3.4, 2.2), (-6.6, 3.0), (-9.6, 2.9), (-10.5, -0.6), (-10.0, -6.5), (-8.7, -12.6), (-7.5, -13.6), (-6.4, -11.6), (-4.4, -7.4), (-2.6, -4.2)], 48, True)
def scapula(p):      # the left blade: its face looks to +z, the cup for the arm lies at the origin, the body of it goes to -x and down
    zb = lambda x, y: -1.0 - 1.35 * np.clip(-(x + 1) / 5.5, 0, 1) + 0.055 * np.clip(-x - 6, 0, 9) ** 2 * 0.8 + 0.012 * (y + 5) ** 2 * 0.35; B = lambda x, y, o=0.0: (x, y, float(zb(np.array(x), np.array(y))) + o); d = slab(flat(p[..., :2], BLADE), p[..., 2] - zb(p[..., 0], p[..., 1]), 0.22, 0.14)
    d = sm(d, tube(p, [B(-9.4, 2.9), B(-10.5, -0.6), B(-10.0, -6.5), B(-8.6, -12.8)], [0.42, 0.36, 0.36, 0.5]), 0.3); d = sm(d, tube(p, [B(-8.0, -13.2), B(-6.3, -11.4), B(-4.3, -7.3), B(-2.5, -4.1), (-1.1, -1.7, -0.9)], [0.5, 0.52, 0.55, 0.65, 0.95]), 0.4)
    d = sm(d, tube(p, [B(-10.2, 0.2, -0.2), B(-7.6, 0.9, -0.9), (-4.6, 1.8, -3.5), (-1.6, 2.9, -3.3), (1.1, 3.7, -1.8), (2.3, 3.7, 0.3)], [0.35, 0.5, 0.62, 0.72, 0.85, 0.62], 20, (1, 1.25, 1)), 0.4)      # ridge and roof of the shoulder
    d = sm(d, tube(p, [(-1.6, 1.3, -0.7), (-1.9, 2.5, 0.7), (-1.0, 2.6, 2.2), (0.0, 1.9, 2.9)], [0.85, 0.66, 0.58, 0.5]), 0.45); d = sm(d, ell(p, (-1.25, -0.3, -0.75), (1.05, 2.15, 1.5)), 0.5); return cut(d, ell(p, (0.75, -0.2, -0.3), (1.4, 2.1, 1.55)), 0.2)


def clavicle(p): return sm(tube(p, [(0, 0, 0), (2.6, 0.3, 1.1), (6.4, 0.65, 1.1), (10.4, 0.85, -0.6), (14.4, 0.5, -1.3)], [1.2, 0.72, 0.6, 0.6, 0.72], 20), ell(p, (14.5, 0.5, -1.3), (1.1, 0.55, 1.0)), 0.5)


def sternum(p):      # handle, body, tip; its edge has a notch for every rib, and four faint seams cross it
    A = spline([(0, -0.55), (1.3, -0.1), (2.5, -0.55), (2.85, -1.7), (2.3, -3.2), (1.45, -4.8), (1.2, -6.4), (1.35, -9), (1.75, -12.0), (1.8, -14.2), (1.25, -16.2), (0.55, -17.0), (0.5, -18.4), (0, -19.4)], 34); A = np.vstack([A, A[-2:0:-1] * [-1, 1]]); z = p[..., 2] + 0.42 - 0.0045 * (p[..., 1] + 9) ** 2; x, y = np.sqrt(p[..., 0] ** 2 + 0.05), p[..., 1]; d2 = flat(p[..., :2], A); d = slab(d2, z, 0.5 + 0.22 * np.clip(-d2 / 1.0, 0, 1) ** 0.5, 0.42); a = np.stack([x, y, z], -1); d = sm(d, tube(a, [(0, -4.9, 0.55), (1.4, -4.9, 0.42)], [0.5, 0.42], 3), 0.35)
    for yy, xx, r in ((-3.3, 2.45, 0.6), (-5.6, 1.62, 0.55), (-8.0, 1.6, 0.6), (-10.6, 1.95, 0.6), (-13.0, 2.15, 0.6), (-15.0, 2.0, 0.55)): d = cut(d, ell(a, (xx, yy, 0), (0.62, r, 1.3)), 0.25)
    for yy in (-8.0, -10.7, -13.1): d = cut(d, tube(a, [(0, yy, 0.98), (1.2, yy, 0.86)], 0.22, 3), 0.35)
    return cut(d, ell(a, (0, -2.0, 1.25), (1.3, 1.5, 0.75)), 0.5)


WING = spline([(2.6, 0.6), (3.9, 3.2), (4.6, 5.0), (6.6, 7.2), (5.9, 9.4), (3.0, 11.6), (-0.6, 12.4), (-5.0, 11.6), (-8.8, 9.0), (-10.4, 6.6), (-9.6, 4.2), (-7.4, 4.2), (-5.2, 3.0), (-3.6, 0.2), (0, -1.5)], 60, True)
def pelvis(p):      # the origin lies between the heads of the thigh bones
    a = p.copy(); a[..., 0] = np.abs(p[..., 0]); c = np.array([8.8, 0, 0]); u, v = np.array([0.5, 0, 0.866]), np.array([0.33, 0.94, -0.08]); n = np.cross(u, v); n /= np.sqrt(n @ n); v = np.cross(n, u); q = a - c; U, V, N = q @ u, q @ v, q @ n; N = N - (0.026 * (U + 1.5) ** 2 - 0.012 * np.clip(-U - 5, 0, 9) ** 2 * 2 - 0.018 * V * U) + 0.9; d = slab(flat(np.stack([U, V], -1), WING), N, 0.42, 0.25)
    def on(uu, vv): nn = 0.026 * (uu + 1.5) ** 2 - 0.012 * max(0, -uu - 5) ** 2 * 2 - 0.018 * vv * uu - 0.9; return tuple(c + u * uu + v * vv + n * nn)
    d = sm(d, tube(a, [on(*k) for k in ((4.6, 4.8), (6.5, 7.2), (5.6, 9.5), (2.8, 11.5), (-0.8, 12.2), (-5.0, 11.4), (-8.8, 8.8), (-10.2, 6.4))], [0.75, 0.85, 0.8, 0.95, 0.75, 0.75, 0.85, 0.8], 26), 0.5); d = sm(d, tube(a, [on(4.6, 4.8), on(3.6, 2.8), on(2.2, 0.8)], [0.7, 0.95, 1.4]), 0.7); d = sm(d, ell(a, (8.6, 0.4, -0.2), (3.2, 3.6, 3.5)), 1.0); d = sm(d, tube(a, [on(-3.2, 1.0), on(-5.4, 3.8), on(-8.6, 5.6)], [1.5, 1.2, 1.1]), 0.9)
    d = sm(d, tube(a, [(7.8, 0.4, 2.8), (4.6, 0.2, 5.2), (1.5, -1.2, 5.9)], [1.4, 0.85, 1.1]), 0.6); d = sm(d, tube(a, [(1.2, -2.2, 5.6), (3.2, -5.0, 3.9), (5.6, -7.6, 0.6)], [1.05, 0.72, 1.1]), 0.5); d = sm(d, tube(a, [(8.0, -1.8, -2.2), (7.0, -4.6, -2.2), (6.0, -7.4, -0.4)], [1.7, 1.3, 1.6]), 0.7); d = sm(d, ell(a, (0.7, -1.7, 5.7), (0.9, 2.0, 0.9)), 0.3); d = cut(d, ell(a, (10.6, -0.2, 0.5), (2.95, 2.7, 2.7)), 0.35)
    x, y, z = a[..., 0], p[..., 1], p[..., 2]; hw = np.interp(y, [-4.4, -2.6, 0, 3, 6, 7.6], [0.6, 1.5, 3.2, 4.6, 5.6, 5.0]); zc = np.interp(y, [-4.4, -2.6, 0, 2.5, 5, 7.6], [-6.0, -7.2, -8.4, -8.3, -7.0, -5.2]); th = np.interp(y, [-4.4, 0, 4, 7.6], [0.4, 0.75, 1.3, 1.6]); s = np.maximum(slab(x - hw, z - zc, th, 0.35) * 0.9, np.maximum(y - 7.6, -4.4 - y)); s = sm(s, tube(p, [(0, 7.0, -4.8), (0, 5.6, -5.8)], [2.3, 1.8], 3, (0.8, 1, 1)), 0.7)
    for yy, xx in ((5.0, 2.7), (2.6, 2.3), (0.4, 1.9), (-1.4, 1.4)): s = cut(s, ell(a, (xx, yy, float(np.interp(yy, [-4.4, -2.6, 0, 2.5, 5, 7.6], [-6.0, -7.2, -8.4, -8.3, -7.0, -5.2]))), (0.52, 0.45, 3)), 0.15)
    return sm(d, s, 0.4)


def femur(p):
    d = tube(p, [(4.4, -2.2, -0.4), (4.3, -7, 0.1), (3.4, -18, 1.0), (2.0, -32, 0.7), (1.0, -41, -0.1)], [1.9, 1.65, 1.35, 1.42, 2.2]); d = sm(d, tube(p, [(0.4, -0.2, 0), (2.0, -1.2, -0.1), (4.0, -2.8, -0.3)], [1.5, 1.45, 1.8]), 0.6); d = sm(d, ell(p, (0, 0, 0), (2.4, 2.4, 2.4)), 0.3); d = sm(d, ell(p, (5.1, -1.3, -0.7), (1.4, 2.0, 1.7)), 0.6); d = sm(d, ell(p, (2.6, -5.8, -1.3), (1.0, 1.2, 1.0)), 0.6)
    for x in (-1.7, 2.9): d = sm(d, ell(p, (x, -43.2, -1.1), (1.65, 2.2, 3.1)), 0.7)
    return cut(d, ell(p, (0.6, -45.3, -2.2), (0.8, 2.6, 2.3)), 0.35)


def tibia(p):
    d = tube(p, [(0, -1.8, -0.3), (0.0, -5, 0.3), (0, -15, 0.7), (-0.2, -27, 0.3), (-0.4, -35.8, 0)], [2.6, 1.85, 1.35, 1.15, 1.75]); d = sm(d, box(p, (0, -1.1, -0.5), (3.8, 1.0, 2.5), 0.95), 0.8); d = sm(d, ell(p, (0, -4.6, 1.6), (0.9, 1.4, 0.8)), 0.6); d = sm(d, tube(p, [(-1.5, -34.6, 0), (-1.9, -37.3, 0)], [1.0, 0.65], 4), 0.4)
    return np.minimum(d, sm(tube(p, [(3.7, -3.2, -1.7), (3.75, -8, -1.6), (3.3, -20, -1.0), (2.6, -33, -0.6), (2.4, -37.4, -0.3)], [0.8, 0.52, 0.5, 0.6, 0.8]), ell(p, (3.6, -3.0, -1.7), (1.0, 1.1, 1.0)), 0.3))


PARTS = dict(humerus=(humerus, (-5, -32.5, -3.5), (4.5, 3.4, 3.4), 0.22), ulna=(ulna, (-3, -27, -3.8), (2, 3.4, 2.8), 0.2), radius=(radius, (-2, -27, -2), (4, 0.6, 2.4), 0.2), phalanx=(phalanx, (-1.2, -4.8, -1.2), (1.2, 0.8, 1.2), 0.11), nail=(nail, (-1, -3, -1), (1, 0.8, 1), 0.11), pebble=(pebble, (-1.2, -1.2, -1.2), (1.4, 1.2, 1.2), 0.16), vertebra=(vertebra, (-4.8, -3.6, -7), (4.8, 2.4, 2.4), 0.19), scapula=(scapula, (-11.6, -14.8, -5.5), (3.6, 5.4, 4.4), 0.2),
    clavicle=(clavicle, (-1.8, -1.8, -3), (16.4, 2.6, 2.8), 0.2), sternum=(sternum, (-3.8, -21.6, -2.6), (3.8, 1.2, 3), 0.2), pelvis=(pelvis, (-17, -10.4, -13), (17, 14, 9.4), 0.34), femur=(femur, (-4.2, -46.6, -5.4), (7.4, 3.4, 4), 0.3), tibia=(tibia, (-4.8, -39, -4), (5.6, 0.8, 3.6), 0.28))


# ---- the cage of ribs, left half: origin at the first chest vertebra, y up, z to the front; the joints of the ribs lie 2.42 cm apart ------------------------------------------------------------------
STEP = 2.42
#        half width, back, front, drop to the front end, share of the way that is bone, joint at the breast bone (y), 0 = ends free
RIBS = [(5.4, 3.9, 3.2, 3.4, 0.90, -5.7), (8.6, 5.6, 5.2, 5.0, 0.86, -8.4), (10.8, 6.8, 6.8, 6.4, 0.84, -10.6), (12.2, 7.6, 8.0, 7.6, 0.82, -13.2), (13.0, 8.2, 8.9, 8.8, 0.80, -15.8), (13.5, 8.5, 9.4, 10.0, 0.78, -18.2), (13.8, 8.7, 9.5, 11.2, 0.76, -20.3), (13.9, 8.7, 9.2, 12.0, 0.74, 7), (13.7, 8.6, 8.4, 12.4, 0.70, 8), (13.0, 8.3, 7.0, 12.0, 0.66, 9), (11.6, 7.8, 3.0, 9.6, 0.62, 0), (8.6, 7.0, -2.0, 6.0, 0.5, 0)]


def ribs():
    out = [[], []]; ends = []
    for i, (w, zb, zf, dr, sh, js) in enumerate(RIBS):
        y0 = -STEP * i; A = np.array([[1.9, y0 + 0.2, -2.6], [3.4, y0 + 0.3, -3.9], [w * 0.55, y0 - dr * 0.03, -zb], [w * 0.86, y0 - dr * 0.20, -zb * 0.66], [w, y0 - dr * 0.47, -zb * 0.06], [w * 0.94, y0 - dr * 0.72, zf * 0.55], [w * 0.72, y0 - dr * 0.92, zf * 0.90], [w * 0.5, y0 - dr, zf]]); C = spline(A, 90); n = int(round(90 * (0.62 + 0.38 * (sh - 0.5) / 0.4))) if i < 10 else (74 if i == 10 else 52); B = C[:n + 1]; ends.append(B[-1]); th = np.linspace(0, 1, n + 1); hh = 0.62 + 0.10 * np.sin(np.pi * th) + 0.10 * np.clip((th - 0.9) / 0.1, 0, 1); tt = 0.36 + 0.10 * (1 - th); hh[:4] = [0.55, 0.62, 0.6, 0.58]; tt[:4] = [0.5, 0.52, 0.46, 0.42]
        if i > 9: k = np.clip((1 - th) / 0.12, 0.25, 1) ** 0.5; hh *= k; tt *= k
        out[0].append(sweep(B, hh, tt))
    for i, (w, zb, zf, dr, sh, js) in enumerate(RIBS[:10]):      # the soft ends
        e = ends[i]
        if i < 7: P = [e, e * [0.72, 1, 1] + [0, -0.5 if i > 2 else 0, zf * 0.06], [2.3 + 0.2 * (i > 3), js - (0.6 if i > 3 else 0), 0.6 * e[2] + 0.4 * zf + 0.5], [1.95, js, zc(js)]] if i < 4 else [e, e * [0.78, 1, 1] + [0, -1.2, 0.5], [e[0] * 0.5, 0.45 * e[1] + 0.55 * js, 0.5 * e[2] + 0.5 * zc(js) + 0.3], [1.95, js, zc(js)]]
        else: t = ends[i - 1]; P = [e, e * [0.85, 1, 1] + [0, -1.0, 0.5], (e * 0.35 + t * 0.65) * [0.72, 1, 1] + [0, 0.2, 0.7], t * [0.66, 1, 1] + [0, 0.9, 0.7]]
        C = spline(P, 24); out[1].append(sweep(C, np.full(25, 0.58), np.full(25, 0.36)))
    return out


def zc(y): return 3.2 + (-4.4 - y) * 0.27      # how far in front the breast bone lies: it leans forward on its way down


def sweep(C, hh, tt, m=14):      # a flat band with round edges along a way; its broad side looks away from the middle of the chest
    T = np.gradient(C, axis=0); T /= np.sqrt((T ** 2).sum(1, keepdims=True)); O = C * [1, 0, 1] - [0, 0, 0.2]; O /= np.sqrt((O ** 2).sum(1, keepdims=True)) + 1e-6; O -= T * (O * T).sum(1, keepdims=True); O /= np.sqrt((O ** 2).sum(1, keepdims=True)); U = np.cross(T, O); a = np.arange(m) / m * 2 * np.pi; ca, sa = np.cos(a), np.sin(a); f = lambda v, e: np.sign(v) * np.abs(v) ** e
    P = C[:, None] + O[:, None] * (tt[:, None] * f(ca, 0.8)[None])[..., None] + U[:, None] * (hh[:, None] * f(sa, 0.8)[None])[..., None]; N = O[:, None] * (ca[None] / tt[:, None])[..., None] + U[:, None] * (sa[None] / hh[:, None])[..., None]; N /= np.sqrt((N ** 2).sum(-1, keepdims=True)); n = len(C); A = np.clip(0.62 + 0.38 * (ca[None] * np.ones((n, 1))), 0, 1); i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing='ij'); a0, b0 = i * m + j, i * m + (j + 1) % m; F = np.concatenate([np.stack([a0, a0 + m, b0], -1).reshape(-1, 3), np.stack([b0, a0 + m, b0 + m], -1).reshape(-1, 3)])
    P, N, A = P.reshape(-1, 3), N.reshape(-1, 3), A.reshape(-1); q = len(P)      # lids
    for r, s in ((0, -1), (n - 1, 1)): P = np.vstack([P, C[r]]); N = np.vstack([N, T[r] * s]); A = np.append(A, 0.8); k = np.arange(m); F = np.vstack([F, np.stack([np.full(m, len(P) - 1), r * m + k, r * m + (k + 1) % m], -1)])
    f3 = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); w = (f3 * N[F].mean(1)).sum(1) < 0; F[w] = F[w][:, ::-1]; del q; return P, N, A, F


def join(L):
    o = 0; P, N, A, F = [], [], [], []
    for p, n, a, f in L: P.append(p); N.append(n); A.append(a); F.append(f + o); o += len(p)
    return np.vstack(P), np.vstack(N), np.concatenate(A), np.vstack(F)


def plain(F, p, N):
    a = 0.0; t = 0.0; w = 1.0
    for r in (0.3, 0.8, 1.6): a = a + w * np.clip((r - F(p + N * r)) / r, 0, 1); t += w; w *= 0.8
    return np.clip(1 - 1.2 * a / t, 0, 1)


def one(job):
    name, F, lo, hi, s, head = job; P, N, T = nets(F, lo, hi, s); return name, P, N, hollow(lambda p: np.min([cranium(p), jaw(p), upper(p), lower(p)], 0), P, N) if head else plain(F, P, N), T


def bake(out):
    from multiprocessing import Pool
    todo = [(n, F, lo, hi, s, True) for n, F, lo, hi, s in (('cranium', cranium, (-8, -7.6, -11), (8, 11.6, 10), 0.2), ('jaw', jaw, (-6.8, -11.6, -2.6), (6.8, -2, 9.8), 0.17), ('upper', upper, (-4, -8.1, 3), (4, -6, 9.9), 0.12), ('lower', lower, (-4, -9.3, 3), (4, -7.4, 9.6), 0.12))] + [(n, *q, False) for n, q in PARTS.items()]
    with Pool(4) as pool: got = pool.map(one, todo, 1)
    R = ribs(); got += [(n, *(join(r)[k] for k in (0, 1, 2, 3))) for n, r in zip(('ribs', 'cartilage'), R)]; H, B = {'hinge': (HINGE / 100).tolist(), 'step': STEP / 100, 'parts': []}, b''
    for name, P, N, A, T in got:
        q = dict(name=name, nv=len(P)); assert len(P) < 65536, len(P)
        for k, a in (('pos', (P / 100).astype('<f4')), ('nor', np.round(N * 127).astype('i1')), ('ao', np.round(A * 255).astype('u1')), ('tri', T.astype('<u2'))): b = a.tobytes(); q[k] = [len(B), int(a.size), {'f': 'float32', 'i': 'int8', 'u': 'uint8' if a.dtype.itemsize == 1 else 'uint16'}[a.dtype.kind]]; B += b + b'\0' * (-len(b) % 4)
        H['parts'].append(q); print(name, len(P), 'points', len(T), 'faces', np.round(P.min(0), 1), np.round(P.max(0), 1))
    h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(out, 'wb').write(b'MKS1' + struct.pack('<I', len(h)) + h + B); print(out, 8 + len(h) + len(B), 'bytes')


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
