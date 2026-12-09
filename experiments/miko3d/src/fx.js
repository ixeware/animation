// Effects in the 3D world: the dodgeball and its smear copies, the burst (rubber shreds with physics), floor cracks
// and splinters, dust puffs, shockwave rings, the laundry ticket, and the torn ball skin Brick ends up holding.
// Physics runs with a fixed step from the moment of the burst, so any frame can be computed on its own.
import * as THREE from 'three';
import { toon, toonMesh, setLayer, LIGHT } from './toon.js';
import { rbox } from './geo.js';
import { rng, clamp, lerp, inv, smooth, ease } from './util.js';

const RED = '#DA343C', REDSH = '#7A1E3A';

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

export function ballTexture() {
  return tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 9000; i++) {         // pebbled rubber
      const x = r() * w, y = r() * h, s = 1 + r() * 2.2;
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(120,20,40,0.18)';
      g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(90,10,30,0.55)'; g.fillRect(0, h * 0.495, w, h * 0.012);          // seam
    // printed logo patch so the spin reads
    g.save(); g.translate(w * 0.25, h * 0.33);
    g.fillStyle = 'rgba(255,248,235,0.95)'; g.beginPath(); g.ellipse(0, 0, 70, 52, 0, 0, 7); g.fill();
    g.fillStyle = '#7A1E3A'; g.font = '58px Anton, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HH', 0, 3);
    g.restore();
    g.save(); g.translate(w * 0.75, h * 0.66); g.fillStyle = 'rgba(255,248,235,0.9)'; g.font = '34px Anton, sans-serif';
    g.textAlign = 'center'; g.fillText('PLAYGROUND', 0, 0); g.restore();
  });
}

export class Ball {
  constructor() {
    this.R = 0.108;
    const map = ballTexture();
    this.mat = toon(RED, { shade: REDSH, map, spec: 0.4, specSize: 0.955, rim: 0.5 });
    this.mesh = toonMesh(new THREE.SphereGeometry(this.R, 40, 28), this.mat, { outline: 0.008, maxPx: 6 });
    this.ghosts = [];
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(this.mesh.geometry, toon(RED, { shade: REDSH, map, opacity: 0.3, transparent: true, depthWrite: false, rim: 0.3 }));
      m.renderOrder = 3; this.ghosts.push(m);
    }
    this.group = new THREE.Group(); this.group.add(this.mesh, ...this.ghosts);
    setLayer(this.group, 2);
  }
}

// --------------------------------------------------------------------------------------------- burst + debris
export class Burst {
  // origin: world point; dir: direction the ball was travelling; t0: burst time (story seconds)
  constructor(origin, dir, t0, floorY = 0) {
    this.t0 = t0; this.origin = origin.clone(); this.dir = dir.clone().normalize();
    this.group = new THREE.Group();
    const r = rng(33);
    this.bodies = [];
    const mat = toon(RED, { shade: REDSH, side: THREE.DoubleSide, rim: 0.4, spec: 0.2 });
    // rubber shreds: curved patches of the ball skin
    for (let i = 0; i < 30; i++) {
      const pw = 0.6 + r() * 0.7, ph = 0.4 + r() * 0.5;
      const g = new THREE.SphereGeometry(0.118, 7, 5, r() * 6.28, pw, 0.6 + r() * 1.6, ph);
      g.translate(0, 0, 0);
      const m = toonMesh(g, mat, { outline: 0.004, maxPx: 3 });
      // fly mostly sideways (a ring around the travel direction) and back where the ball came from
      const a = r() * Math.PI * 2;
      const side = new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(2.5 + r() * 4.5);
      const v = side.addScaledVector(this.dir, -(1.0 + r() * 3.5));
      v.y += 1.2 + r() * 2.0;
      this.bodies.push({ m, p: this.origin.clone(), v, w: new THREE.Vector3(r() * 30 - 15, r() * 30 - 15, r() * 30 - 15), q: new THREE.Quaternion(), s: 1, floorY, rest: 0.25 });
      this.group.add(m);
    }
    // tiny bright specks (spark-like rubber dust)
    this.specks = [];
    const sg = new THREE.SphereGeometry(0.012, 6, 4);
    const sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.8) });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(sg, sm);
      const a = r() * Math.PI * 2, sp = 3 + r() * 7;
      const v = new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(sp).addScaledVector(this.dir, -(r() * 3));
      this.specks.push({ m, p: this.origin.clone(), v, life: 0.15 + r() * 0.25 });
      this.group.add(m);
    }
    setLayer(this.group, 2);
    this.cache = null;
  }
  update(t) {
    const dt = t - this.t0;
    this.group.visible = dt >= 0;
    if (dt < 0) return;
    const H = 1 / 240, n = Math.floor(dt / H);
    for (const b of this.bodies) {
      const p = this.origin.clone(), v = b.v.clone(), q = new THREE.Quaternion();
      let w = b.w.clone(), landed = false;
      for (let i = 0; i < n; i++) {
        v.y -= 9.8 * H; v.multiplyScalar(1 - 0.9 * H);           // gravity + air drag (rubber shreds are light)
        p.addScaledVector(v, H);
        if (p.y < b.floorY + 0.01) { p.y = b.floorY + 0.01; if (v.y < 0) v.y = -v.y * b.rest; v.x *= 0.85; v.z *= 0.85; w.multiplyScalar(0.8); landed = true; }
        const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(w.x * H, w.y * H, w.z * H));
        q.multiply(dq);
      }
      b.m.position.copy(p); b.m.quaternion.copy(q);
    }
    for (const s of this.specks) {
      const k = clamp(dt / s.life);
      s.m.visible = k < 1;
      s.m.position.copy(this.origin).addScaledVector(s.v, dt * (1 - 0.45 * k));
      s.m.scale.setScalar(1 - k);
    }
  }
}

// wood splinters popping out of the cracked floor
export class Splinters {
  constructor(center, t0, keepClear = null) {
    this.t0 = t0; this.group = new THREE.Group(); this.list = [];
    const r = rng(77);
    const mat = toon('#E6B074', { shade: '#9C6248', rim: 0.3 });
    for (let i = 0; i < 18; i++) {
      const len = 0.12 + r() * 0.3;
      const m = toonMesh(rbox(len, 0.018, 0.06 + r() * 0.05, 0.006, 1), mat, { outline: 0.004, maxPx: 3 });
      let a, rad, p0, v, tries = 0;
      do {                                   // keep the spot where the ticket lands (and the last camera looks) clear
        a = r() * Math.PI * 2; rad = 0.25 + r() * 0.35;
        p0 = new THREE.Vector3(center.x + Math.cos(a) * rad, 0.01, center.z + Math.sin(a) * rad);
        v = new THREE.Vector3(Math.cos(a) * (0.8 + r() * 2.2), 2.2 + r() * 3.2, Math.sin(a) * (0.8 + r() * 2.2));
        const tl = 2 * v.y / 9.8, land = new THREE.Vector2(p0.x + v.x * tl, p0.z + v.z * tl);
        if (!keepClear || land.distanceTo(keepClear.c) > keepClear.r) break;
      } while (++tries < 30);
      const w = new THREE.Vector3(r() * 24 - 12, r() * 10 - 5, r() * 24 - 12);
      this.list.push({ m, p0, v, w, yaw: a });
      this.group.add(m);
    }
    // boards around the feet snap and tilt up out of the floor
    this.planks = [];
    const pm = toon('#D99A5C', { shade: '#8E5840', rim: 0.25 });
    for (let i = 0; i < 9; i++) {
      // spread over the arc that is not toward the ticket (the gap faces -x/+z, where the last shot looks)
      const ang = 3.75 + (i / 8) * (Math.PI * 2 - 1.85) + (r() - 0.5) * 0.25, rr = 0.34 + r() * 0.16;
      const m = toonMesh(rbox(0.3 + r() * 0.25, 0.022, 0.07, 0.005, 1), pm, { outline: 0.004, maxPx: 3 });
      const x = center.x + Math.cos(ang) * rr, z = center.z + Math.sin(ang) * rr;
      this.planks.push({ m, x, z, tilt: (0.12 + r() * 0.22) * (r() < 0.5 ? 1 : -1), roll: (r() - 0.5) * 0.3, yaw: (r() - 0.5) * 0.25, lift: 0.01 + r() * 0.03 });
      this.group.add(m);
    }
    setLayer(this.group, 2);
  }
  update(t) {
    const dt = t - this.t0;
    this.group.visible = dt >= 0;
    if (dt < 0) return;
    for (const s of this.list) {
      // closed-form flight until it lands, then it lies still
      const tl = (s.v.y + Math.sqrt(s.v.y * s.v.y + 2 * 9.8 * 0.01)) / 9.8;
      const tt = Math.min(dt, tl);
      s.m.position.set(s.p0.x + s.v.x * tt, Math.max(0.01, s.p0.y + s.v.y * tt - 4.9 * tt * tt), s.p0.z + s.v.z * tt);
      const spin = Math.min(dt, tl);
      s.m.rotation.set(s.w.x * spin, s.yaw + s.w.y * spin, s.w.z * spin);
      if (dt >= tl) s.m.rotation.set(0, s.yaw + s.w.y * tl, 0);
    }
    const k = ease.back(clamp(dt / 0.12));
    for (const p of this.planks) {
      p.m.position.set(p.x, 0.008 + p.lift * k, p.z);
      p.m.rotation.set(p.tilt * k, p.yaw, p.roll * k);
    }
  }
}

// --------------------------------------------------------------------------------------------- dust puffs
function puffTexture(seed) {
  return tex(256, 256, (g, w, h) => {
    const r = rng(seed);
    const blobs = [];
    for (let i = 0; i < 7; i++) blobs.push([w * (0.3 + r() * 0.4), h * (0.35 + r() * 0.35), w * (0.13 + r() * 0.12)]);
    g.clearRect(0, 0, w, h);
    // outline
    g.fillStyle = 'rgba(96,74,66,0.9)';
    for (const [x, y, s] of blobs) { g.beginPath(); g.arc(x, y, s + 5, 0, 7); g.fill(); }
    g.fillStyle = '#C9B39A';
    for (const [x, y, s] of blobs) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    g.fillStyle = '#F6EAD6';
    for (const [x, y, s] of blobs) { g.beginPath(); g.arc(x - s * 0.18, y - s * 0.22, s * 0.8, 0, 7); g.fill(); }
  });
}
export class DustRing {
  constructor(center, t0, n = 22, seed = 5) {
    this.t0 = t0; this.center = center.clone(); this.group = new THREE.Group(); this.list = [];
    const r = rng(seed);
    const texs = [puffTexture(1), puffTexture(2), puffTexture(3)];
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: texs[i % 3], transparent: true, depthWrite: false, color: new THREE.Color(1.0, 0.97, 0.92) });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      const a = (i / n) * Math.PI * 2 + r() * 0.3;
      this.list.push({ m, a, sp: 2.2 + r() * 1.8, up: 0.05 + r() * 0.3, size: 0.22 + r() * 0.22, rot: r() * 6.28, delay: r() * 0.05, life: 0.9 + r() * 0.7 });
      this.group.add(m);
    }
    setLayer(this.group, 2);
  }
  update(t, camera) {
    const dt = t - this.t0;
    this.group.visible = dt >= 0;
    if (dt < 0) return;
    for (const s of this.list) {
      const d = Math.max(0, dt - s.delay), k = clamp(d / s.life);
      const travel = s.sp * (1 - Math.exp(-d * 3.2)) / 3.2 * 3.0;
      s.m.position.set(this.center.x + Math.cos(s.a) * (0.25 + travel), 0.12 + s.up * (1 - Math.exp(-d * 2)) + s.size * 0.4 * k, this.center.z + Math.sin(s.a) * (0.25 + travel));
      s.m.quaternion.copy(camera.quaternion);
      s.m.rotateZ(s.rot + d * 0.4);
      const sc = s.size * (0.4 + 1.6 * (1 - Math.exp(-d * 4)));
      s.m.scale.setScalar(sc);
      s.m.material.opacity = 0.85 * (1 - smooth(k)) * (d > 0 ? 1 : 0);
    }
  }
}

// flat shockwave on the floor + a vertical air ring at the hand
export class Shock {
  constructor(center, hand, dir, t0) {
    this.t0 = t0; this.group = new THREE.Group();
    this.floorRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.3, 1.15), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.floorRing.position.set(center.x, 0.02, center.z);
    this.airRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.airRing.position.copy(hand);
    this.airRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    this.airRing2 = this.airRing.clone(); this.airRing2.material = this.airRing.material.clone();
    this.group.add(this.floorRing, this.airRing, this.airRing2);
    setLayer(this.group, 2);
  }
  update(t) {
    const dt = t - this.t0;
    this.group.visible = dt >= 0 && dt < 0.8;
    if (dt < 0) return;
    const k1 = clamp(dt / 0.45);
    this.floorRing.scale.setScalar(0.3 + 2.6 * ease.out(k1)); this.floorRing.material.opacity = 0.7 * (1 - k1);
    const k2 = clamp(dt / 0.22);
    this.airRing.scale.setScalar(0.4 + 2.4 * ease.out(k2)); this.airRing.material.opacity = 0.9 * (1 - k2);
    const k3 = clamp((dt - 0.05) / 0.3);
    this.airRing2.scale.setScalar(0.4 + 2.0 * ease.out(k3)); this.airRing2.material.opacity = 0.4 * (1 - k3) * (1 - k3) * (dt > 0.05 ? 1 : 0);
  }
}

// --------------------------------------------------------------------------------------------- floor crack decal
export class Cracks {
  constructor(canvas, texture) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.tex = texture; this.key = -1;
    const r = rng(101);
    this.paths = [];
    // anime ground cracks: zigzag lines that start at the edge of the dent, thick at the root, tapering to a point
    const N = 12;
    for (let i = 0; i < N; i++) {
      const base = (i / N) * Math.PI * 2 + (r() - 0.5) * 0.45;
      const r0 = 0.09 + r() * 0.08;
      let x = Math.cos(base) * r0, y = Math.sin(base) * r0;
      const pts = [[x, y]];
      const len = 0.5 + r() * 0.85, steps = 6 + Math.floor(r() * 4);
      let sgn = r() < 0.5 ? 1 : -1;
      for (let s = 0; s < steps; s++) {
        const a = base + sgn * (0.22 + r() * 0.5); sgn = -sgn;
        const st = len / steps * (0.6 + r() * 0.8);
        x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]);
      }
      this.paths.push({ pts, w: 3.2 + r() * 3, fresh: r() < 0.75 });
      for (let b = 0; b < 2; b++) {                      // a couple of short branches
        if (r() < 0.45) continue;
        const k = 2 + Math.floor(r() * (steps - 3)), [bx, by] = pts[k];
        const ba = base + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.5);
        const bp = [[bx, by]]; let px = bx, py = by, sg = 1;
        for (let s = 0; s < 3 + Math.floor(r() * 2); s++) { const a = ba + sg * (0.2 + r() * 0.4); sg = -sg; px += Math.cos(a) * 0.06; py += Math.sin(a) * 0.06; bp.push([px, py]); }
        this.paths.push({ pts: bp, w: 1.6 + r() * 1.2, fresh: false, start: k / steps });
      }
    }
    // concentric fractures around the feet
    this.rings = [];
    for (let i = 0; i < 7; i++) {
      const a0 = r() * Math.PI * 2, a1 = a0 + 0.35 + r() * 0.6, rad = 0.2 + r() * 0.2, pts = [];
      for (let j = 0; j <= 10; j++) { const a = lerp(a0, a1, j / 10), rr = rad * (1 + (r() - 0.5) * 0.08); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      this.rings.push(pts);
    }
  }
  // k: 0..1 growth; size: metres covered by the canvas
  draw(k, size = 3.2) {
    const q = Math.round(k * 60) / 60;
    if (q === this.key) return;
    this.key = q;
    const g = this.g, S = this.c.width, px = S / size, C = S / 2, sc = S / 1024;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000000'; g.fillRect(0, 0, S, S);
    if (q <= 0) { this.tex.needsUpdate = true; return; }
    g.globalCompositeOperation = 'lighter';
    // dent (green): an oval under the feet
    const dg = g.createRadialGradient(C, C, 0, C, C, 0.42 * px);
    dg.addColorStop(0, `rgba(0,${Math.round(150 * q)},0,1)`); dg.addColorStop(0.7, `rgba(0,${Math.round(70 * q)},0,1)`); dg.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = dg; g.beginPath(); g.ellipse(C, C, 0.42 * px, 0.36 * px, 0, 0, 7); g.fill();
    g.lineCap = 'round'; g.lineJoin = 'round';
    // tapered strokes: each segment a bit thinner than the last
    const stroke = (p, upto, col, wMul, dx = 0, dy = 0, side = 0) => {
      const n = p.pts.length - 1;
      g.strokeStyle = col;
      for (let i = 1; i <= Math.ceil(upto); i++) {
        const f = Math.min(1, upto - (i - 1)), [x0, y0] = p.pts[i - 1], [x1, y1] = p.pts[i];
        const taper = 1 - 0.8 * (i - 1) / n, w = p.w * sc * taper;
        g.lineWidth = Math.max(0.6, w * wMul);
        let ox = dx, oy = dy;
        if (side) { const L = Math.hypot(x1 - x0, y1 - y0) || 1; ox += -(y1 - y0) / L * w * side; oy += (x1 - x0) / L * w * side; }
        g.beginPath(); g.moveTo(C + x0 * px + ox, C + y0 * px + oy); g.lineTo(C + lerp(x0, x1, f) * px + ox, C + lerp(y0, y1, f) * px + oy); g.stroke();
      }
    };
    for (const p of this.paths) {
      const n = p.pts.length - 1, upto = clamp((q - (p.start || 0)) / (1 - (p.start || 0))) * n;
      if (upto <= 0) continue;
      stroke(p, upto, 'rgb(0,70,0)', 3.6);
      if (p.fresh) stroke(p, upto, 'rgb(0,0,255)', 0.5, 0, 0, 0.75);
      stroke(p, upto, 'rgb(255,0,0)', 1);
    }
    g.strokeStyle = 'rgb(255,0,0)'; g.lineWidth = 1.8 * sc;
    for (const pts of this.rings) {
      const m = Math.max(1, Math.round(q * (pts.length - 1)));
      g.beginPath(); g.moveTo(C + pts[0][0] * px, C + pts[0][1] * px);
      for (let j = 1; j <= m; j++) g.lineTo(C + pts[j][0] * px, C + pts[j][1] * px);
      g.stroke();
    }
    this.tex.needsUpdate = true;
  }
}

// --------------------------------------------------------------------------------------------- laundry ticket
export function ticketTexture() {
  return tex(560, 960, (g, w, h) => {
    g.fillStyle = '#F7EAD9'; g.fillRect(0, 0, w, h);
    // paper fibres and a coffee-stain tint
    const r = rng(4);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(150,110,80,${0.04 + r() * 0.05})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
    // perforated top edge
    g.fillStyle = '#B8A48C'; for (let x = 10; x < w; x += 22) { g.beginPath(); g.arc(x, 34, 5, 0, 7); g.fill(); }
    g.fillStyle = '#C8323A'; g.font = '50px Anton, sans-serif'; g.textAlign = 'center';
    g.fillText("JUNE'S", w / 2, 112); g.font = '36px Anton, sans-serif'; g.fillText('LAUNDROMAT', w / 2, 156);
    g.fillStyle = '#6E5A4A'; g.font = '24px "JetBrains Mono", monospace'; g.fillText('HARBOR HILL  ·  SINCE 1974', w / 2, 194);
    g.fillStyle = '#C8323A'; g.fillRect(40, 214, w - 80, 4);
    g.fillStyle = '#3E3430'; g.font = 'bold 30px "JetBrains Mono", monospace'; g.textAlign = 'left';
    g.fillText('TICKET No. 0210', 44, 262);
    g.font = '26px "JetBrains Mono", monospace';
    ['WASH  ______', 'DRY   ______', 'FOLD  ______'].forEach((s, i) => g.fillText(s, 44, 312 + i * 40));
    // handwriting in blue ballpoint
    g.fillStyle = '#1F3F9C'; g.strokeStyle = '#1F3F9C';
    g.font = '700 64px Caveat, cursive'; g.textAlign = 'center';
    g.save(); g.translate(w / 2, 520); g.rotate(-0.05); g.fillText('DAY 210', 0, 0); g.restore();
    g.font = '600 44px Caveat, cursive';
    g.save(); g.translate(w / 2, 600); g.rotate(-0.03); g.fillText('131 lb × 3.1', 0, 0); g.restore();
    g.save(); g.translate(w / 2 + 10, 700); g.rotate(-0.04);
    g.font = '700 66px Caveat, cursive'; g.fillText('= 406 lb', 0, 0);
    g.lineWidth = 5; g.beginPath(); g.ellipse(18, -20, 175, 58, -0.04, 0, 7); g.stroke();
    g.beginPath(); g.ellipse(14, -18, 182, 64, 0.02, 0.4, 5.9); g.stroke();
    g.restore();
    g.font = '700 92px Caveat, cursive'; g.fillStyle = '#C8323A';
    g.save(); g.translate(w / 2, 850); g.rotate(-0.06); g.fillText('3.1 g', 0, 0); g.restore();
    g.strokeStyle = '#C8323A'; g.lineWidth = 6; g.beginPath(); g.moveTo(130, 880); g.lineTo(440, 864); g.stroke();
  });
}
export class Ticket {
  constructor() {
    const W = 0.1, H = 0.172;
    const geo = new THREE.PlaneGeometry(W, H, 6, 10);
    this.geo = geo; this.base = geo.attributes.position.array.slice();
    this.mat = toon('#FFFFFF', { map: ticketTexture(), side: THREE.DoubleSide, rim: 0.15, soft: 0.25, step: -0.2 });
    this.mesh = toonMesh(geo, this.mat, { outline: 0.0025, maxPx: 3 });
    setLayer(this.mesh, 2);
  }
  // curl: bend amount along the long side (paper flutter)
  bend(curl) {
    const p = this.geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = this.base[i * 3], y = this.base[i * 3 + 1];
      p.setZ(i, curl * (y * y * 12) + curl * 0.3 * Math.sin(x * 30) * 0.01);
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

// --------------------------------------------------------------------------------------------- torn ball skin (Brick holds it)
export function tornSkin() {
  // half of the burst ball: a rubber bowl with a ragged torn rim, red outside (with the ball's stripes), darker inside
  const R = 0.108, WS = 48, HS = 16, r = rng(55);
  const teeth = Array.from({ length: 11 }, () => [r(), 0.55 + r() * 0.45]);
  const rimAt = (u) => {                                   // torn edge height (fraction of the theta span) around the rim
    let m = 0.72;
    for (const [c, h] of teeth) { const d = Math.min(Math.abs(u - c), 1 - Math.abs(u - c)); m = Math.max(m, 0.72 + 0.28 * h * Math.max(0, 1 - d * 22)); }
    return m + 0.03 * Math.sin(u * 6.28 * 17);
  };
  const g = new THREE.SphereGeometry(R, WS, HS, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.75);
  const p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let iy = 0; iy <= HS; iy++) for (let ix = 0; ix <= WS; ix++) {
    const i = iy * (WS + 1) + ix, u = ix / WS, k = iy / HS;           // k: 0 at the torn rim side, 1 at the pole
    const span = Math.PI * 0.75 * rimAt(u);
    const th = Math.PI - span * (1 - k), ph = u * Math.PI * 2;        // pole at -Y, opening up
    const dent = 1 - 0.13 * Math.max(0, Math.sin(ph * 2 + 0.7)) * (1 - k) - 0.05 * Math.sin(ph * 5) * (1 - k) * (1 - k);
    v.set(-R * Math.cos(ph) * Math.sin(th), R * Math.cos(th), R * Math.sin(ph) * Math.sin(th)).multiplyScalar(dent);
    v.y *= 0.82;
    p.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, u, 1 - th / Math.PI);
  }
  g.computeVertexNormals();
  const outer = toonMesh(g, toon(RED, { shade: REDSH, map: ballTexture(), rim: 0.4 }), { outline: 0.005, maxPx: 4 });
  const inner = new THREE.Mesh(g, toon('#EDB4AA', { shade: '#B26A74', side: THREE.BackSide, rim: 0.1 }));
  outer.add(inner);
  setLayer(outer, 2);
  return outer;
}

// dust motes hanging in the air after the impact, slowly settling (additive, warm)
export class Motes {
  constructor(center, t0, n = 500) {
    this.t0 = t0;
    const r = rng(303), pos = [], seed = [];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 1.8;
      pos.push(center.x + Math.cos(a) * rad, 0.05 + r() * 1.3, center.z + Math.sin(a) * rad); seed.push(r(), 0.5 + r(), r(), r());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: `attribute vec4 aSeed; uniform float uT; uniform float uScreenH; varying float vA;
        void main() { vec3 p = position; p.y -= uT * (0.05 + 0.08 * aSeed.y); p.x += sin(uT * 0.7 + aSeed.x * 6.28) * 0.05; p.z += cos(uT * 0.6 + aSeed.z * 6.28) * 0.05;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = -mv.z; gl_PointSize = clamp((1.0 + aSeed.w * 2.0) * uScreenH * 0.004 / d * 1.5, 1.0, 22.0);
          vA = smoothstep(0.0, 0.4, uT) * smoothstep(0.2, 0.6, d) * (0.35 + 0.65 * aSeed.z) * step(0.0, p.y); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main() { float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vec3(1.0, 0.88, 0.66) * a * vA * 0.7, 1.0); }`,
      uniforms: { uT: { value: 0 }, uScreenH: LIGHT.uScreenH }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.points = new THREE.Points(g, this.mat);
    this.points.renderOrder = 7;
    setLayer(this.points, 2);
  }
  update(t) { const dt = t - this.t0; this.points.visible = dt > 0; this.mat.uniforms.uT.value = Math.max(0, dt); }
}
