// Procedural puppet: forward kinematics for hips, spine, chest, neck and head; two-bone IK for arms and legs.
// A pose is a plain object of numbers, so poses blend by lerp and can be keyed on a timeline.
// Local frame: the character faces +Z, up is +Y, its right side is -X.
import * as THREE from 'three';
import { lerp, DEG, track, smooth } from './util.js';

const V = (a) => new THREE.Vector3(...a);
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpM = new THREE.Matrix4();

// orient a limb segment built along -Y so it runs from A to B, its +Z turned toward `front`
function orient(obj, A, B, front) {
  const dir = tmpA.copy(B).sub(A).normalize();
  const y = tmpB.copy(dir).negate();
  const z = tmpC.copy(front).addScaledVector(y, -front.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  tmpM.makeBasis(x, y, z);
  obj.quaternion.setFromRotationMatrix(tmpM);
  obj.position.copy(A);
}

// two-bone IK: root S, target T, lengths a and b, pole P (direction the middle joint points to) -> middle joint
function ik2(S, T, a, b, P) {
  const d0 = T.clone().sub(S);
  const d = THREE.MathUtils.clamp(d0.length(), Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const u = d0.normalize();
  const x = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const v = P.clone().addScaledVector(u, -P.dot(u)).normalize();
  const E = S.clone().addScaledVector(u, x).addScaledVector(v, h);
  const Tc = S.clone().addScaledVector(u, d);
  return [E, Tc];
}

export class Puppet {
  // spec: {hipY, spineY, chestY, neckY, headY, shoulder: [x,y,z] (chest space, right side), hip: [x,y,z] (hips space, right),
  //        upper, fore, thigh, shin, ankleY}
  constructor(spec) {
    this.spec = spec;
    this.root = new THREE.Group();
    this.hips = new THREE.Group(); this.root.add(this.hips); this.hips.position.y = spec.hipY;
    this.spine = new THREE.Group(); this.hips.add(this.spine); this.spine.position.y = spec.spineY;
    this.chest = new THREE.Group(); this.spine.add(this.chest); this.chest.position.y = spec.chestY;
    this.neck = new THREE.Group(); this.chest.add(this.neck); this.neck.position.y = spec.neckY;
    this.head = new THREE.Group(); this.neck.add(this.head); this.head.position.y = spec.headY;
    this.anchor = {};
    for (const s of ['R', 'L']) {
      const k = s === 'R' ? 1 : -1;
      const sh = new THREE.Object3D(); sh.position.set(-k * Math.abs(spec.shoulder[0]), spec.shoulder[1], spec.shoulder[2]); this.chest.add(sh);
      const hp = new THREE.Object3D(); hp.position.set(-k * Math.abs(spec.hip[0]), spec.hip[1], spec.hip[2]); this.hips.add(hp);
      this.anchor['sh' + s] = sh; this.anchor['hip' + s] = hp;
    }
    // limb segment holders (children of root, posed every frame)
    this.seg = {};
    for (const n of ['upperR', 'foreR', 'handR', 'upperL', 'foreL', 'handL', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL']) {
      const g = new THREE.Group(); g.name = n; this.root.add(g); this.seg[n] = g;
    }
    this.pose = Puppet.rest(spec);
  }

  static rest(spec) {
    const sx = Math.abs(spec.shoulder[0]), hx = Math.abs(spec.hip[0]);
    const armDown = spec.upper + spec.fore - 0.02;
    return {
      x: 0, y: 0, z: 0, rotY: 0,
      hipsY: 0, hipsRot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
      // arms: hand targets in chest space, elbow poles in chest space, hand roll (deg)
      handR: [-sx - 0.03, spec.shoulder[1] - armDown, 0.02], elbowR: [-0.3, 0, -1], rollR: 0, palmR: [1, 0, 0.3],
      handL: [sx + 0.03, spec.shoulder[1] - armDown, 0.02], elbowL: [0.3, 0, -1], rollL: 0, palmL: [-1, 0, 0.3],
      // legs: ankle targets in root space, knee poles in root space, toe pitch (deg)
      footR: [-hx, spec.ankleY, 0], kneeR: [0, 0, 1], toeR: 0, yawR: 0,
      footL: [hx, spec.ankleY, 0], kneeL: [0, 0, 1], toeL: 0, yawL: 0,
    };
  }

  apply(p) {
    const s = this.spec;
    this.root.position.set(p.x, p.y, p.z);
    this.root.rotation.set(0, p.rotY * DEG, 0);
    this.hips.position.y = s.hipY + p.hipsY;
    this.hips.rotation.set(p.hipsRot[0] * DEG, p.hipsRot[1] * DEG, p.hipsRot[2] * DEG, 'YXZ');
    this.spine.rotation.set(p.spine[0] * DEG, p.spine[1] * DEG, p.spine[2] * DEG, 'YXZ');
    this.chest.rotation.set(p.chest[0] * DEG, p.chest[1] * DEG, p.chest[2] * DEG, 'YXZ');
    this.neck.rotation.set(p.neck[0] * DEG, p.neck[1] * DEG, p.neck[2] * DEG, 'YXZ');
    this.head.rotation.set(p.head[0] * DEG, p.head[1] * DEG, p.head[2] * DEG, 'YXZ');
    this.root.updateMatrixWorld(true);
    const toRoot = (obj, local) => this.root.worldToLocal(obj.localToWorld(local.clone()));
    const chestDir = (v) => { // a direction in chest space -> root space
      const a = toRoot(this.chest, new THREE.Vector3()), b = toRoot(this.chest, V(v));
      return b.sub(a).normalize();
    };
    for (const k of ['R', 'L']) {
      const S = toRoot(this.anchor['sh' + k], new THREE.Vector3());
      const T = toRoot(this.chest, V(p['hand' + k]));
      const P = chestDir(p['elbow' + k]);
      const [E, Tc] = ik2(S, T, s.upper, s.fore, P);
      // the arm's front faces away from the elbow pole
      const front = P.clone().negate();
      orient(this.seg['upper' + k], S, E, front);
      orient(this.seg['fore' + k], E, Tc, front);
      // hand continues the forearm; palm direction picks its roll
      const dir = Tc.clone().sub(E).normalize();
      const palm = chestDir(p['palm' + k]);
      const h = this.seg['hand' + k];
      orient(h, Tc, Tc.clone().add(dir), palm);
      if (p['roll' + k]) h.rotateY(p['roll' + k] * DEG);
      if (p['bend' + k]) h.rotateX(p['bend' + k] * DEG);
    }
    for (const k of ['R', 'L']) {
      const S = toRoot(this.anchor['hip' + k], new THREE.Vector3());
      const T = V(p['foot' + k]);
      const P = V(p['knee' + k]).normalize();
      const [Kn, Tc] = ik2(S, T, s.thigh, s.shin, P);
      orient(this.seg['thigh' + k], S, Kn, P);
      orient(this.seg['shin' + k], Kn, Tc, P);
      const f = this.seg['foot' + k];
      f.position.copy(Tc);
      f.rotation.set((p['toe' + k] || 0) * DEG, (p['yaw' + k] || 0) * DEG, 0, 'YXZ');
    }
  }
}

// blend two poses (numbers and arrays of numbers)
export function mixPose(a, b, u) {
  const o = {};
  for (const k of Object.keys(a)) {
    const va = a[k], vb = b[k] ?? va;
    o[k] = Array.isArray(va) ? va.map((x, i) => lerp(x, vb[i], u)) : typeof va === 'number' ? lerp(va, vb, u) : va;
  }
  return o;
}

// pose keys: [[t, poseObject, ease?], ...] -> pose at t
export function poseAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i], [t1, p1, e] = keys[i + 1];
    if (t <= t1) return mixPose(p0, p1, (e || smooth)((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}

// pose = base with overrides (deep enough for our flat structure)
export const P = (base, over) => ({ ...base, ...over });
