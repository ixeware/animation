// 3D effects. Everything is a pure function of time (no stepping), so any frame renders the same in any worker.
import * as THREE from 'three';
import { toonMat, part } from './toon.js';
import { canvasTex, srand, rr, lerp, clamp, smooth, TAU, DEG, noise1 } from './util.js';
import { box } from './geo.js';

const softDot = () => canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, { srgb: false });
let _puff = null;
const puffTex = () => _puff || (_puff = canvasTex(256, 256, (g, w, h) => {
  const r = srand(3);
  for (let i = 0; i < 26; i++) {
    const x = w / 2 + rr(r, -52, 52), y = h / 2 + rr(r, -52, 52), rad = rr(r, 26, 62);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.34)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  }
}, { srgb: false }));

// a small burst of dust on the floor (a foot stomp)
export class Puffs {
  constructor(scene, n = 10, seed = 12) {
    const r = srand(seed), pt = puffTex(); this.group = new THREE.Group(); scene.add(this.group);
    this.items = [...Array(n)].map((_, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: '#F1E2CD', transparent: true, depthWrite: false, opacity: 0, fog: false })); sp.renderOrder = 4; this.group.add(sp);
      return { sp, a: (i / n) * TAU + rr(r, -0.3, 0.3), v: rr(r, 0.5, 1.2), s: rr(r, 0.6, 1.2), up: rr(r, 0.05, 0.3), ph: r() };
    });
    this.group.visible = false;
  }
  hide() { this.group.visible = false; }
  update(tau, at, { size = 0.45, spread = 0.7, life = 0.9 } = {}) {
    this.group.visible = tau >= 0 && tau < life; if (!this.group.visible) return;
    const u = tau / life, e = 1 - Math.exp(-tau * 5);
    for (const p of this.items) {
      const d = 0.08 + spread * p.v * e;
      p.sp.position.set(at.x + Math.cos(p.a) * d, 0.06 + p.up * e + size * p.s * 0.1, at.z + Math.sin(p.a) * d);
      const sc = size * p.s * (0.35 + 1.1 * e); p.sp.scale.set(sc, sc * 0.8, 1);
      p.sp.material.opacity = 0.55 * (1 - u) * (1 - u) * smooth(clamp(tau / 0.04)); p.sp.material.rotation = p.ph * 6 + tau * 0.5;
    }
  }
}

// ---- speed streaks: long thin quads parallel to an axis, rushing past the camera (shot with the flying ball) ----------
export class Streaks {
  constructor(n = 150, seed = 4) {
    const r = srand(seed);
    this.n = n; this.items = [...Array(n)].map(() => ({ ang: r() * TAU, rad: rr(r, 0.22, 2.6), s0: r(), len: rr(r, 0.7, 2.6), w: rr(r, 0.006, 0.026), sp: rr(r, 0.7, 1.3), c: r() }));
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 4 * 3); this.col = new Float32Array(n * 4 * 4);
    const idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  // centre: point the tunnel is built around; axis: unit travel direction; speed in m/s (streaks move against the axis)
  // front: streaks fade out this far ahead of the centre, so the tunnel can stop short of whoever the object is flying at
  update(center, axis, camPos, t, { speed = 30, alpha = 1, span = 14, tint = [1, 0.93, 0.8], inner = 0, spread = 1, width = 1, front = Infinity } = {}) {
    const up = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const N = new THREE.Vector3().crossVectors(axis, up).normalize(), B = new THREE.Vector3().crossVectors(axis, N);
    const c = new THREE.Vector3(), wv = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    this.items.forEach((it, i) => {
      const s = ((((it.s0 * span - speed * it.sp * t) % span) + span) % span) - span * 0.5;
      const rad = Math.max(it.rad * spread, inner);
      c.copy(center).addScaledVector(axis, s).addScaledVector(N, Math.cos(it.ang) * rad).addScaledVector(B, Math.sin(it.ang) * rad);
      wv.subVectors(camPos, c).cross(axis).normalize().multiplyScalar(it.w * width * (0.6 + rad * 0.5));
      a.copy(c).addScaledVector(axis, -it.len * 0.5); b.copy(c).addScaledVector(axis, it.len * 0.5);
      const o = i * 12;
      this.pos.set([a.x - wv.x, a.y - wv.y, a.z - wv.z, a.x + wv.x, a.y + wv.y, a.z + wv.z, b.x - wv.x, b.y - wv.y, b.z - wv.z, b.x + wv.x, b.y + wv.y, b.z + wv.z], o);
      const edge = smooth(clamp(1 - Math.abs(s) / (span * 0.5))) * (1 - smooth(clamp((s + it.len * 0.5 - front + 0.5) / 0.5))), al = alpha * edge * (0.35 + it.c * 0.65);
      const cr = lerp(1, tint[0], it.c), cg = lerp(1, tint[1], it.c), cb = lerp(1, tint[2], it.c), k = i * 16;
      this.col.set([cr, cg, cb, 0, cr, cg, cb, 0, cr, cg, cb, al, cr, cg, cb, al], k);
    });
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true;
    this.mesh.visible = alpha > 0.001;
  }
}

// ---- the dodgeball bursting: rubber shreds, ring, dust, floor crack, wood chips -----------------------------------------
export class Burst {
  constructor(scene, ballTex) {
    this.group = new THREE.Group(); scene.add(this.group);
    const r = srand(21);
    const mat = toonMat({ map: ballTex, side: THREE.DoubleSide, spec: 0.3, specSize: 0.96 }), inner = toonMat({ color: '#7A1A1C', side: THREE.DoubleSide });
    this.shreds = [];
    for (let i = 0; i < 34; i++) {
      const big = i < 12, R = 0.105;
      const g = new THREE.SphereGeometry(R, big ? 7 : 4, big ? 6 : 3, r() * TAU, rr(r, big ? 0.7 : 0.3, big ? 1.5 : 0.8), rr(r, 0.4, 1.6), rr(r, big ? 0.6 : 0.25, big ? 1.2 : 0.6));
      g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z);
      // ragged edge: jitter the rim a little
      const m = new THREE.Mesh(g, i % 5 === 4 ? inner : mat); m.castShadow = true; this.group.add(m);
      // velocity: mostly back along the throw (+ up), a fan around it
      const a = r() * TAU, cone = rr(r, 0.25, 1.25), sp = rr(r, 2.2, 8.5) * (big ? 0.85 : 1.15);
      const v0 = new THREE.Vector3(-Math.cos(cone) * 0.55 - 0.1, Math.sin(cone) * Math.sin(a) * 0.9 + 0.35, Math.sin(cone) * Math.cos(a)).multiplyScalar(sp);
      const s = { m, v0, k: rr(r, 1.6, 3.4), vt: rr(r, 2.2, 5.5), spin: new THREE.Vector3(rr(r, -14, 14), rr(r, -14, 14), rr(r, -14, 14)), rot0: new THREE.Euler(r() * 6, r() * 6, r() * 6), fl: rr(r, 1.5, 4), ph: r() * 6, big };
      this.shreds.push(s);
    }
    // ring in the air + ring on the floor
    const ringM = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.25, 1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), ringM()); this.ring.renderOrder = 6; this.group.add(this.ring);
    this.ring2 = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), ringM()); this.ring2.renderOrder = 6; this.group.add(this.ring2);
    this.floorRing = new THREE.Mesh(new THREE.RingGeometry(0.945, 1, 96), ringM()); this.floorRing.rotation.x = -Math.PI / 2; this.floorRing.renderOrder = 6; this.group.add(this.floorRing);
    // dust
    const pt = puffTex();
    this.puffs = [...Array(22)].map((_, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: '#F3E3CC', transparent: true, depthWrite: false, opacity: 0, fog: false })); sp.renderOrder = 4; this.group.add(sp);
      return { sp, a: (i / 22) * TAU + rr(r, -0.2, 0.2), v: rr(r, 1.2, 3.6), s: rr(r, 0.5, 1.15), up: rr(r, 0.1, 0.5), ph: r() };
    });
    // crack in the boards under the hero's feet
    const ct = canvasTex(1024, 1024, (g, w, h) => {
      const rc = srand(8); g.translate(w / 2, h / 2); g.lineCap = 'round'; g.lineJoin = 'round';
      const branch = (x, y, ang, len, wd, depth) => {
        let px = x, py = y; g.beginPath(); g.moveTo(px, py);
        const n = Math.ceil(len / 26);
        for (let i = 0; i < n; i++) { ang += rr(rc, -0.5, 0.5); px += Math.cos(ang) * 26; py += Math.sin(ang) * 26; g.lineTo(px, py); if (depth < 2 && rc() < 0.3) { g.lineWidth = wd; g.stroke(); branch(px, py, ang + rr(rc, 0.5, 1.1) * (rc() < 0.5 ? -1 : 1), len * 0.5, wd * 0.6, depth + 1); g.beginPath(); g.moveTo(px, py); } }
        g.lineWidth = wd; g.stroke();
      };
      for (const [col, sc] of [['rgba(20,10,8,0.9)', 1], ['rgba(255,236,200,0.55)', 0.35]]) {
        g.strokeStyle = col;
        const r2 = srand(8); void r2;
        for (let i = 0; i < 13; i++) branch(rr(rc, -14, 14), rr(rc, -14, 14), (i / 13) * TAU + rr(rc, -0.2, 0.2), rr(rc, 170, 440), 9 * sc * rr(rc, 0.6, 1.2), 0);
      }
      g.strokeStyle = 'rgba(20,10,8,0.75)'; g.lineWidth = 5;
      for (const rad of [90, 190]) for (let i = 0; i < 9; i++) { const a0 = rr(rc, 0, TAU); g.beginPath(); g.arc(0, 0, rad + rr(rc, -18, 18), a0, a0 + rr(rc, 0.25, 0.7)); g.stroke(); }
      // dent shading
      const gr = g.createRadialGradient(0, 0, 10, 0, 0, 230); gr.addColorStop(0, 'rgba(30,14,10,0.42)'); gr.addColorStop(1, 'rgba(30,14,10,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 230, 0, TAU); g.fill();
    });
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.crack.rotation.x = -Math.PI / 2; this.crack.renderOrder = 3; this.group.add(this.crack);
    const chipM = toonMat({ color: '#D8A768' });
    this.chips = [...Array(16)].map(() => {
      const m = new THREE.Mesh(box(rr(r, 0.02, 0.07), 0.008, rr(r, 0.012, 0.03)), chipM); m.castShadow = true; this.group.add(m);
      return { m, a: r() * TAU, v: rr(r, 0.8, 2.6), vy: rr(r, 1.6, 4.2), spin: rr(r, -18, 18), d: rr(r, 0.1, 0.4) };
    });
    this.hide();
  }
  hide() { this.group.visible = false; }
  // tau: seconds since the burst; at: where the ball was; feet: point on the floor between the hero's feet; dir: throw direction
  update(tau, at, feet, dir) {
    this.group.visible = tau >= 0;
    if (tau < 0) return;
    const G = 9.8, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(-1, 0, 0), dir.clone().negate());
    for (const s of this.shreds) {
      // drag-limited flight; find the landing time once
      const P = tt => { const e = (1 - Math.exp(-s.k * tt)) / s.k; return new THREE.Vector3(s.v0.x * e, (s.v0.y + s.vt) * e - s.vt * tt, s.v0.z * e); };
      if (s.land === undefined) { let tt = 0; while (tt < 6 && at.y + P(tt).y > 0.02) tt += 0.01; s.land = tt; }
      const tt = Math.min(tau, s.land), p = P(tt).applyQuaternion(q).add(at);
      const down = tau >= s.land;
      if (down) p.y = 0.012 + (s.big ? 0.012 : 0.004);
      s.m.position.copy(p);
      const fl = Math.sin(tt * s.fl * TAU + s.ph) * 0.6;
      if (down) { const k = clamp((tau - s.land) / 0.18); s.m.rotation.set(lerp(s.rot0.x + s.spin.x * tt * 0.4, Math.PI / 2, k), s.rot0.y + s.spin.y * tt * 0.4, lerp(s.rot0.z + fl, 0, k)); }
      else s.m.rotation.set(s.rot0.x + s.spin.x * tt * 0.4 + fl, s.rot0.y + s.spin.y * tt * 0.4, s.rot0.z + s.spin.z * tt * 0.4);
      const sc = (s.big ? 1 : 0.8) * (1 + 0.25 * Math.exp(-tau * 6));
      s.m.scale.set(sc, sc, down ? sc * 0.35 : sc);
    }
    const ringAt = (ring, life, r0, r1, w) => {
      const u = clamp(tau / life); ring.visible = u < 1;
      const e = 1 - Math.pow(1 - u, 3), rad = lerp(r0, r1, e);
      ring.scale.setScalar(rad); ring.material.opacity = (1 - u) * (1 - u) * w;
    };
    this.ring.position.copy(at); this.ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); ringAt(this.ring, 0.26, 0.12, 1.5, 0.6);
    this.ring2.position.copy(at); this.ring2.quaternion.copy(this.ring.quaternion); ringAt(this.ring2, 0.4, 0.05, 0.85, 0.4);
    this.floorRing.position.set(feet.x, 0.02, feet.z); ringAt(this.floorRing, 0.55, 0.2, 3.2, 0.42);
    for (const p of this.puffs) {
      const u = clamp(tau / 1.5), e = 1 - Math.exp(-tau * 3.2), d = 0.25 + p.v * e * 0.5;
      p.sp.position.set(feet.x + Math.cos(p.a) * d, 0.1 + p.up * e + p.s * 0.12, feet.z + Math.sin(p.a) * d);
      const sc = p.s * (0.3 + 1.5 * e); p.sp.scale.set(sc, sc * 0.8, 1);
      p.sp.material.opacity = 0.62 * (1 - u) * (1 - u) * smooth(clamp(tau / 0.05)); p.sp.material.rotation = p.ph * 6 + tau * 0.4;
    }
    this.crack.position.set(feet.x, 0.004, feet.z); this.crack.scale.setScalar(lerp(0.55, 1, 1 - Math.exp(-tau * 30))); this.crack.material.opacity = clamp(tau / 0.03);
    for (const c of this.chips) {
      const tl = (2 * c.vy) / G, tt = Math.min(tau, tl), k = c.d + c.v * tt;
      c.m.position.set(feet.x + Math.cos(c.a) * k, Math.max(0.008, c.vy * tt - 0.5 * G * tt * tt + 0.01), feet.z + Math.sin(c.a) * k);
      c.m.rotation.set(tt * c.spin, c.a, tt * c.spin * 0.7);
    }
  }
}

// ---- dust in the sunbeams ------------------------------------------------------------------------------------------------
export function makeMotes(n = 520) {
  const r = srand(31), base = new Float32Array(n * 3), pos = new Float32Array(n * 3), ph = [];
  for (let i = 0; i < n; i++) { base.set([rr(r, -8, 8), rr(r, 0.1, 4.2), rr(r, -3.2, 3.4)], i * 3); ph.push([r() * 6.28, r() * 6.28, rr(r, 0.4, 1.4)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: softDot(), size: 0.035, sizeAttenuation: true, color: new THREE.Color(1.9, 1.55, 1.05), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  pts.frustumCulled = false; pts.renderOrder = 4;
  function update(t, gust = 0) {
    for (let i = 0; i < n; i++) {
      const [a, b, sp] = ph[i];
      pos[i * 3] = base[i * 3] + Math.sin(t * 0.21 * sp + a) * 0.35 + gust * Math.sin(a) * 0.4;
      pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.17 * sp + b) * 0.25 - ((t * 0.02 * sp) % 0.5);
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.19 * sp + a + b) * 0.3 + gust * Math.cos(b) * 0.4;
    }
    g.attributes.position.needsUpdate = true;
  }
  update(0);
  return { points: pts, update };
}

// soft blob under a foot / a ball so things sit on the floor even outside the sun lanes
export function contactBlob(size = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: softDot(), color: '#1A1024', transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 3;
  return m;
}
