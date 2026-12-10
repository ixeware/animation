// The kerb outside June's an hour after the loop (ep.1 sections XIII and XIV): the four friends in a row, Dev's magazine cast, Brick's
// towel sling, one large fries, and the ticket read sitting down. useKerb(K) builds the helpers once per kit, so either section can
// be built alone (render.mjs --q part=s14).
import { THREE, V, A, HUD, ST, DEG, lerp, ease } from './kit.js';
import { makeFries, makeMagCast, makeSling, makeStrap } from '../../world/props.js';

export const KZ = 3.92;      // they sit on the kerb, its edge at z 3.7
export const SEAT = { mia: [-1.4, 179], theo: [-0.62, 182], dev: [0.16, 177], brick: [1.02, 183] };
export const AFTER = { rainAmt: 0, wet: 0.8 };      // the rain has stopped; the street has not dried
export const FRIES = [-0.24, KZ + 0.04];
// the ticket in Theo's root frame: read (K.readTicket's tilt, lowered for the kerb) and in his jacket; GRIP: the left hand at its corner
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const TKQ = basis(V(-1, 0, 0), V(0, 0.5, 0.866), V(0, 0.866, -0.5)), PKQ = basis(V(-1, 0, 0), V(0, 1, 0), V(0, 0, -1));
const READ = V(0.02, 0.56, 0.32), POCKET = V(0.08, 0.5, 0.14), GRIP = V(-0.122, -0.0866, -0.04);

export function useKerb(K) {
  if (K.kerb) return K.kerb;
  const arr = v => (v.isVector3 ? v.toArray() : v), cam = (c, p, t, ...r) => K.cam(c, arr(p), arr(t), ...r);
  K.prop('fries', () => makeFries()).prop('magcast', () => makeMagCast()).prop('sling', () => makeSling()).prop('strap', () => makeStrap());

  // ================================================== people ======================================================================
  const seat = d => A.sitLow(d, { lean: 12, open: 0.06 });
  // Dev: the cast arm raised beside his head to be admired (up 0..1)
  const devCast = (d, up = 0) => {
    const S = seat(d);
    return { ...S, handR: [lerp(S.handR[0], -0.3, up), lerp(S.handR[1], S.hip[1] + 0.6, up), lerp(S.handR[2], 0.1, up)], elbowR: [-1, -0.6, -0.1],
      fingersR: [lerp(0.4, 0.05, up), lerp(-0.5, 1, up), lerp(0.7, 0.1, up)], palmR: [lerp(0, -0.1, up), lerp(-1, 0, up), lerp(0, 1, up)], curlR: 0.45 };
  };
  // Brick: the right forearm across his belly, in the towel
  const brickSling = d => { const S = seat(d); return { ...S, handR: [0.07, S.hip[1] + 0.33, 0.26], elbowR: [-1, -0.8, 0.1], fingersR: [1, 0.1, 0.1], palmR: [0, 0, -1], curlR: 0.5, head: [-6, 4, 0] }; };
  // Theo reads the ticket in his lap (k 0..1: out of the jacket). It hangs on his root and the left hand takes its corner
  const seatRead = (th, state, { k = 1, glow = 0.12, pitch = 30 } = {}) => {
    const S = seat(th.d), t = K.put('ticket', th.fig.root), q = PKQ.clone().slerp(TKQ, k), p = POCKET.clone().lerp(READ, k), h = GRIP.clone().applyQuaternion(q).add(p);
    t.root.scale.setScalar(1); t.root.position.copy(p); t.root.quaternion.copy(q); t.set({ stamp: 0, wear: 0, wet: 0, loads: 0, ...state }); t.glow(glow, glow * 0.7);
    th.pose({ ...S, handL: [h.x, h.y, h.z], elbowL: [1, -0.6, -0.3], fingersL: [-0.85, 0.28, 0.44], palmL: [-0.05, 0.85, -0.5], curlL: [0.72, 0.1, 0.12, 0.14, 0.18], head: [lerp(S.head[0], pitch, k), 0, 0] });
    return t;
  };

  // ================================================== the kerb ====================================================================
  // o.face, o.up (Dev's cast up), o.dev / o.brick / o.mia faces, o.ticket (its state), o.read (out of the jacket 0..1), o.glow,
  // o.noHead (the camera sits where Theo's eyes are)
  const curb = (c, o = {}) => {
    const st = K.in(c, 'street', { night: true });
    const mia = K.mia.at(SEAT.mia[0], KZ, SEAT.mia[1]).face(o.mia || 'calm'); mia.pose(seat(mia.d));
    const th = K.theo.at(SEAT.theo[0], KZ, SEAT.theo[1]).face(o.face || 'calm'); th.pose(seat(th.d)); th.fig.head.visible = !o.noHead;
    const dev = K.dev.at(SEAT.dev[0], KZ, SEAT.dev[1]).face(o.dev || 'happy'); dev.pose(devCast(dev.d, o.up ?? 0));
    const brick = K.brick.at(SEAT.brick[0], KZ, SEAT.brick[1]).face(o.brick || 'bored'); brick.pose(brickSling(brick.d));
    const mc = K.put('magcast', dev.fig.handR); mc.root.position.set(0, -0.09, 0.005); mc.root.rotation.set(0, 0, 0);
    K.put('sling', brick.fig.handR);
    const yb = SEAT.brick[1] * DEG, fw = V(Math.sin(yb), 0, Math.cos(yb)), a = brick.w('wrR'), e = brick.w('shL').add(V(0, 0.07, 0)).addScaledVector(fw, 0.07), dv = e.clone().sub(a), len = dv.length();
    const sp = K.put('strap'); sp.root.position.copy(a).addScaledVector(dv, 0.5); sp.root.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); sp.root.scale.set(1, len, 1);
    const fr = K.put('fries'); fr.root.position.set(FRIES[0], ST.CURB, FRIES[1]); fr.root.rotation.set(0, 0.3, 0); fr.root.scale.setScalar(1.5);
    if (o.ticket) seatRead(th, o.ticket, { k: o.read ?? 1, glow: o.glow ?? 0.12 });
    return { st, mia, th, dev, brick };
  };
  // the cover of Dev's cast turns to the camera (the tube's -Z, about the forearm)
  const aimCast = () => {
    const o = K.magcast; if (!o.root.visible || !o.root.parent) return; o.root.parent.updateWorldMatrix(true, false);
    const p = o.root.parent.worldToLocal(K.pos.clone()).sub(o.root.position); o.root.rotation.set(0, Math.atan2(-p.x, -p.z), 0);
  };
  const out = (c, post, overlay, x = {}) => { aimCast(); return K.out(c, { bloom: [0.35, 0.55, 0.92], ...post }, overlay, { set: AFTER, focus: [-0.2, KZ], ...x }); };
  const at = name => { const r = K[name].root; r.updateWorldMatrix(true, false); return r.localToWorld(V(0, 0, 0)); };
  // close over the ticket from Theo's eyes (his head hidden), as in section VIII; returns the focus distance
  const macro = (c, d0 = 0.25, d1 = 0.22) => {
    K.ticket.root.updateWorldMatrix(true, false); const tg = K.ticketPoint(0.37, 0.88), n = V(0, 0, 1).applyQuaternion(K.ticket.root.getWorldQuaternion(new THREE.Quaternion()));
    const cp = tg.clone().addScaledVector(n, lerp(d0, d1, ease.out(c.u))).add(V(0, 0.012, 0)); cam(c, cp, tg, 10.5, { hand: 0.5, roll: -4 }); return cp.distanceTo(tg);
  };

  const dark = (g, seed = 5) => HUD.backdrop(g, '#2B2339', '#14101C', { dots: true, seed });
  return (K.kerb = { curb, out, at, macro, seat, seatRead, devCast, brickSling, dark, SEAT, KZ, FRIES, AFTER });
}
