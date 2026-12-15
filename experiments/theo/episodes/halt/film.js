// "Halt": Theo crosses Gull Street with his eyes on his phone; a delivery van comes at him from the side; he stops it with one
// palm without looking up. 5 s, 8 shots. A test of the 2.5D look in motion: the cel figure with its even ink (world/theocel.js),
// animation on ones, a smear on the fast move, two-colour impact frames and a white flash, slow push-ins, short shots.
//   node render.mjs --ep halt --stills 0.5,1.25,1.6,1.9,2.4,3.3,4.3         node render.mjs --ep halt --workers 3
import * as THREE from 'three';
import { look, project } from '../../engine/stage.js';
import { inkRoot } from '../../engine/ink.js';
import { celRig, celMat, celPart, tone } from '../../engine/cel.js';
import { srand, rr, lerp, clamp, smooth, DEG, TAU, W, H, FPS, noise1, canvasTex } from '../../engine/util.js';
import { makeTheoCel, PAL, THEO, mixPal } from '../../world/theocel.js';
import { makeStreet, ST } from '../../world/street.js';
import { makeVan } from '../../world/van.js';
import { walkPose, standPose } from '../../world/people.js';
import { speedLines, burstStar, glint, inkBurst } from '../../engine/overlay.js';
import { rbox } from '../../engine/geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const F = n => n / FPS;
// the cut, in frames: wide, face, the arm, 3 impact frames, the crash, his feet, the van from the side, after
export const CUT = { s2: 30, s3: 45, hit: 52, s5: 55, s6: 75, s7: 90, s8: 109, end: 150 };
const T = Object.fromEntries(Object.entries(CUT).map(([k, v]) => [k, F(v)]));
const HX = 12, HZ = ST.vanZ, PALM = [0.6, 0.98];      // where he stands in the van's lane; his palm from his own centre line (x, height)
const ease = u => u * u * (3 - 2 * u), out3 = u => 1 - Math.pow(1 - clamp(u), 3), k01 = (t, a, b) => clamp((t - a) / (b - a));

export async function build(S, timing, q) {
  const qn = (k, d) => (q.get(k) != null ? +q.get(k) : d), qv = (k, d) => (q.get(k) ? q.get(k).split(';').map(Number) : d);
  const street = makeStreet(), scene = street.scene; street.setMood(true);
  // blue hour: more of the sky's cool light than the set's night has
  street.hemi.intensity = qn('hemi', 1.0); street.hemi.color.set('#8FA3E0'); street.key.intensity = 0.3; scene.fog.color.set('#3A4468'); scene.fog.density = 0.011;

  const setLights = []; scene.traverse(o => { if (o.isLight) setLights.push([o, o.intensity]); });
  const setKids = [...scene.children], put = [], bg0 = scene.background, PAPER = new THREE.Color('#FFFFFF');

  // ---- the van: its parts hang on a pivot at the front axle (the rear lifts), the front can be crushed towards the cab -----------
  const van = makeVan(); scene.add(van.root); van.root.rotation.y = -90 * DEG;
  const pivot = new THREE.Group(), inner = new THREE.Group(); pivot.add(inner);
  for (const c of [...van.root.children]) inner.add(c);
  van.root.add(pivot);
  const pivotAt = (y, z) => { pivot.position.set(0, y, z); inner.position.set(0, -y, -z); };
  const partAt = (y, z) => fronts.find(p => Math.abs(p.y - y) < 0.012 && Math.abs(p.z - z) < 0.012);
  // the windscreen's cracks: a decal just before the glass
  const wsCrack = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 400, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#EAF2FF'; g.lineCap = 'round'; const r = srand(17), cx = w * 0.62, cy = h * 0.7;
    for (let i = 0; i < 15; i++) { let a = (i / 15) * TAU + rr(r, -0.15, 0.15), x = cx, y = cy; g.lineWidth = rr(r, 2.5, 6); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { a += rr(r, -0.3, 0.3); x += Math.cos(a) * rr(r, 40, 110); y += Math.sin(a) * rr(r, 40, 110); g.lineTo(x, y); } g.stroke(); }
    g.lineWidth = 3; for (const rad of [50, 105, 170]) { g.beginPath(); for (let i = 0; i <= 15; i++) { const a = (i / 15) * TAU, rr2 = rad * rr(r, 0.85, 1.15); g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * 0.8); } g.stroke(); }
  }), transparent: true, depthWrite: false, fog: false })); wsCrack.position.set(0, 1.52, 2.392); van.body.add(wsCrack);
  const fronts = van.body.children.map(c => ({ c, z: c.position.z, sz: c.scale.z, sx: c.scale.x, y: c.position.y, rx: c.rotation.x, side: Math.abs(Math.abs(c.rotation.y) - Math.PI / 2) < 0.01 }));
  const nose = partAt(0.87, 2.46), bumper = partAt(0.47, 2.78), badgeP = partAt(0.93, 2.865), underP = partAt(0.42, 0), slats = [0, 1, 2, 3, 4].map(i => partAt(0.78 + i * 0.076, 2.835)), ZR = 0.64, ZF = 2.93;
  // the wing mirrors (their geometry carries the offset, so the crush would leave them hanging in the air): the hit tears them off
  const mirs = van.body.children.filter(c => { if (!c.geometry || c.position.lengthSq() > 1e-9) return false; c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox; return Math.abs((b.min.y + b.max.y) / 2 - 1.52) < 0.03 && Math.abs((b.min.z + b.max.z) / 2 - 2.12) < 0.03 && b.max.x - b.min.x < 0.6; });
  const SLAT = [[0.03, 0.0], [-0.06, -0.01], [0.1, -0.025], [-0.035, 0.006], [0.13, -0.045]];
  const crushVan = k => {      // k metres: the cab and the nose are squashed along the van, the nose buckles up, the bumper hangs
    const u = clamp(k / 0.78), sc = 1 - k / (ZF - ZR);
    for (const p of fronts) {
      const front = p.z > ZR, big = p.c.geometry && p.c.geometry.type !== 'PlaneGeometry' && p.c.geometry.type !== 'CircleGeometry' && p.z > 1.2 && p.z < 2.6 && Math.abs(p.c.position.x) < 0.5;
      p.c.position.z = front ? ZR + (p.z - ZR) * sc : p.z; p.c.position.y = p.y; p.c.rotation.x = p.rx;
      p.c.scale.z = big ? p.sz * sc : p.sz; if (p.side) p.c.scale.x = p.sx * (front ? sc : 1);
    }
    if (nose) { nose.c.rotation.x = nose.rx - 0.38 * u; nose.c.position.y = nose.y + 0.1 * u; }
    if (bumper) { bumper.c.rotation.z = 0.15 * u; bumper.c.position.y = bumper.y - 0.07 * u; }
    if (underP) { underP.c.scale.z = (5.3 - k - 0.25 * u) / 5.3; underP.c.position.z = -(k + 0.25 * u) / 2; }
    slats.forEach((p, i) => { if (p) { p.c.rotation.z = SLAT[i][0] * u; p.c.position.y = p.y + SLAT[i][1] * u; } });
    wsCrack.visible = k > 0.05; if (badgeP) badgeP.c.visible = k < 0.05;
  };

  // ---- Theo ------------------------------------------------------------------------------------------------------------------
  const hero = makeTheoCel(); scene.add(hero.fig.root);
  const d = hero.fig.dim;
  // the phone in his right hand: a dark slab, a screen that glows
  const phone = new THREE.Group(), prig = celRig();
  const slab = celPart(rbox(0.08, 0.164, 0.012, 0.009, 3), celMat(prig, { lit: '#39B9B1', shade: '#1E7C88', headShadow: 0 })); slab.userData.inkEdge = true; phone.add(slab);
  const bumpM = celMat(prig, { lit: '#22303C', shade: '#141B26', headShadow: 0 }), camB = celPart(rbox(0.03, 0.03, 0.005, 0.006, 2), bumpM); camB.position.set(-0.019, 0.058, -0.0075); camB.userData.inkWith = slab; phone.add(camB);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.152), new THREE.MeshBasicMaterial({ color: new THREE.Color('#CFE8FF').multiplyScalar(1.5), fog: false })); scr.position.z = 0.0067; scr.userData.inkSkip = true; phone.add(scr);
  { const th = qn('pth', 40) * DEG, L2 = 0.082; phone.rotation.z = -th; phone.position.set(-0.022 + L2 * Math.sin(th), 0.018 + L2 * Math.cos(th), 0.021); } hero.fig.handR.add(phone);
  // parcels that leave the van when its tail goes up; chunks of asphalt at his heels
  const parcels = [], chunks = [], pr = srand(41), pm = [celMat(prig, { lit: '#D2AE74', shade: '#8F6E5C', headShadow: 0 }), celMat(prig, { lit: '#C89C62', shade: '#85624F', headShadow: 0 }), celMat(prig, { lit: '#E6E1D6', shade: '#9C9AB8', headShadow: 0 })];
  const loose = new THREE.Group(); scene.add(loose);
  for (let i = 0; i < 9; i++) {
    const s = rr(pr, 0.22, 0.42), m = celPart(rbox(s * rr(pr, 0.9, 1.5), s * rr(pr, 0.6, 1), s * rr(pr, 0.8, 1.2), 0.02, 2), pm[i % 3]); m.userData.inkEdge = true; loose.add(m);
    parcels.push({ m, v: V(rr(pr, -4.5, -0.8), rr(pr, 5.5, 9.5), rr(pr, -1.6, -0.1)), p0: V(rr(pr, 0.2, 1.6), rr(pr, 2.2, 2.9), rr(pr, -0.6, 0.4)), spin: V(rr(pr, -6, 6), rr(pr, -6, 6), rr(pr, -6, 6)), t0: rr(pr, 0.08, 0.35), rest: rr(pr, 0, TAU) });
  }
  const rockM = celMat(prig, { lit: '#5A6078', shade: '#2B2E42', headShadow: 0 });
  for (let i = 0; i < 26; i++) {
    const s = rr(pr, 0.03, 0.085), g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, rr(pr, 0.5, 0.9), rr(pr, 0.7, 1.2));
    const m = celPart(g, rockM); m.userData.inkEdge = true; loose.add(m);
    chunks.push({ m, foot: i % 2, at: pr(), zr: pr(), side: pr() < 0.5 ? -1 : 1, v: V(rr(pr, 0.5, 3.2), rr(pr, 1.6, 4.6), rr(pr, -1.6, 1.6)), spin: V(rr(pr, -12, 12), rr(pr, -12, 12), rr(pr, -12, 12)), ph: rr(pr, 0, TAU) });
  }
  prig.key(0.4, 0.7, 0.6);
  inkRoot(hero.fig.root, { shadows: false }); inkRoot(loose, { shadows: false });

  // glass and plastic off the grille: flat shards, unlit
  const shards = [], shardG = new THREE.Group(); scene.add(shardG);
  const shM = ['#EAF3FF', '#BFD4F2', '#FFD08A', '#F4F1EA', '#9DB4DA'].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false }));
  for (let i = 0; i < 64; i++) {
    const s = rr(pr, 0.02, 0.085), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, s, 0, -s * rr(pr, 0.4, 1), -s * rr(pr, 0.3, 0.9), 0, s * rr(pr, 0.4, 1), -s * rr(pr, 0.2, 0.8), 0], 3));
    const m = new THREE.Mesh(g, shM[i % 5]); m.frustumCulled = false; shardG.add(m);
    const a = pr() * TAU, c = rr(pr, 0.15, 1.25), sp = rr(pr, 3, 13);
    const sh = { m, size: s, p0: V(0, rr(pr, 0.6, 1.25), rr(pr, -0.8, 0.8)), v: V(-Math.cos(c) * sp * 0.75 - 0.5, Math.sin(c) * Math.sin(a) * sp * 0.7 + 2.4, Math.sin(c) * Math.cos(a) * sp * 0.8), spin: V(rr(pr, -20, 20), rr(pr, -20, 20), rr(pr, -20, 20)), drag: rr(pr, 0.6, 1.8), tl: 4 };
    const far = sh.v.z / sh.drag, lim = 0.95 - sh.p0.z; if (far > lim) sh.v.z *= Math.max(0, lim) / far; if (far < -4) sh.v.z *= -4 / far;      // none of them as far as a camera
    const at = tau => { const e = (1 - Math.exp(-sh.drag * tau)) / sh.drag; return [sh.p0.x + sh.v.x * e, sh.p0.y + sh.v.y * e - 5.5 * tau * tau, sh.p0.z + sh.v.z * e]; };
    for (let tau = 1 / 60; tau < 4; tau += 1 / 60) { const [x, y, z] = at(tau); if (y <= 0.02) { sh.tl = tau; break; } if (x > -1.05 && x < -0.3 && y > 1.1 && y < 1.85 && z > -0.3) { sh.p0.z = -Math.abs(sh.p0.z) - 0.3; sh.v.z = -Math.abs(sh.v.z) - 1.0; } }
    shards.push(sh);
  }
  // cracks under his feet and the two trenches his heels cut (canvas decals just over the road)
  const crackT = canvasTex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round'; const r = srand(7);
    const branch = (x, y, a, len, lw, depth) => {
      let px = x, py = y; g.beginPath(); g.moveTo(px, py);
      const n = 5 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) { a += rr(r, -0.55, 0.55); px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; g.lineTo(px, py); if (depth < 2 && r() < 0.45) { g.stroke(); branch(px, py, a + rr(r, 0.5, 1.1) * (r() < 0.5 ? -1 : 1), len * rr(r, 0.35, 0.6), lw * 0.6, depth + 1); g.beginPath(); g.moveTo(px, py); } }
      g.lineWidth = lw; g.stroke();
    };
    g.strokeStyle = '#0B0C14';
    for (let i = 0; i < 13; i++) branch(w / 2 + rr(r, -40, 40), h / 2 + rr(r, -40, 40), (i / 13) * TAU + rr(r, -0.2, 0.2), rr(r, 250, 470), rr(r, 9, 16), 0);
    g.strokeStyle = 'rgba(160,175,215,0.55)'; g.lineWidth = 3;      // a light lip on one side of the big cracks
    const r2 = srand(7); for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 60 + 5, h / 2 + Math.sin(a) * 60 + 5); g.lineTo(w / 2 + Math.cos(a) * 150 + 5, h / 2 + Math.sin(a) * 150 + 5); g.stroke(); }
  });
  const cracks = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: crackT, transparent: true, depthWrite: false, fog: false })); cracks.rotation.x = -Math.PI / 2; cracks.renderOrder = 3; scene.add(cracks);
  const trenchT = canvasTex(512, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = srand(3);
    g.fillStyle = '#0A0B13'; g.beginPath(); g.moveTo(0, h * 0.5);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.5 - rr(r, 13, 21) * Math.min(1, x / 60 + 0.4));
    for (let x = w; x >= 0; x -= 16) g.lineTo(x, h * 0.5 + rr(r, 13, 21) * Math.min(1, x / 60 + 0.4));
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(165,180,220,0.7)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.5 - 24 - r() * 4); g.stroke();
  });
  const trenches = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.2), new THREE.MeshBasicMaterial({ map: trenchT.clone(), transparent: true, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; scene.add(m); return m; });
  // steam off the crushed nose: drawn puffs (a light blob, a darker underside, a line round it)
  const puffT = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = srand(2), bl = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; bl.push([w / 2 + Math.cos(a) * 52, h / 2 + Math.sin(a) * 46, rr(r, 44, 60)]); } bl.push([w / 2, h / 2, 70]);
    g.fillStyle = '#1A1826'; for (const [x, y, rad] of bl) { g.beginPath(); g.arc(x, y, rad + 9, 0, TAU); g.fill(); }
    g.fillStyle = '#B9BCD6'; for (const [x, y, rad] of bl) { g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }
    g.fillStyle = '#EEF0F8'; for (const [x, y, rad] of bl) { g.beginPath(); g.arc(x - 6, y - 12, rad * 0.86, 0, TAU); g.fill(); }
  });
  // dust: the same drawn puffs, kicked out low along the road; they swell, then shrink away (no soft fade)
  const dustT = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = srand(8), bl = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; bl.push([w / 2 + Math.cos(a) * 50, h / 2 + Math.sin(a) * 40, rr(r, 40, 58)]); } bl.push([w / 2, h / 2, 66]);
    g.fillStyle = '#1A1826'; for (const [x, y, rad] of bl) { g.beginPath(); g.arc(x, y, rad + 8, 0, TAU); g.fill(); }
    g.fillStyle = '#8E8494'; for (const [x, y, rad] of bl) { g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }
    g.fillStyle = '#B9AEB6'; for (const [x, y, rad] of bl) { g.beginPath(); g.arc(x - 5, y - 13, rad * 0.84, 0, TAU); g.fill(); }
  });
  const mkDust = (n, seed, tint) => { const r = srand(seed); return [...Array(n)].map((_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustT, color: tint, transparent: true, depthWrite: false, fog: false })); sp.renderOrder = 5; sp.visible = false; scene.add(sp); return { sp, t0: r() * 0.12, a: r(), b: rr(r, -1, 1), s: rr(r, 0.6, 1.15), up: rr(r, 0.1, 0.45), ph: r() * 6 }; }); };
  const dustAt = (list, tau, at, { dx = [-1.3, -0.3], dz = 0.8, size = 0.6, life = 0.85, out = false } = {}) => {
    for (const p of list) {
      const a = tau - p.t0, u = a / (life * (0.7 + 0.3 * p.s)); p.sp.visible = a > 0 && u < 1; if (!p.sp.visible) continue;
      const e = 1 - Math.exp(-a * 5.5), sc = size * p.s * (0.3 + 0.9 * e) * (1 - Math.pow(u, 3));
      p.sp.position.set(at.x + lerp(dx[1], dx[0], p.a) * e, 0.05 + sc * 0.42 + p.up * e * u, at.z + (out ? 0.1 + 0.9 * Math.abs(p.b) : p.b) * dz * e); p.sp.scale.set(sc, sc * 0.86, 1); p.sp.material.rotation = p.ph + a * 0.4;
    }
  };
  const dust = mkDust(7, 5, '#FFFFFF'), dust2 = mkDust(9, 9, '#FFFFFF');
  const steam = [...Array(9)].map((_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: '#D4D8EA', transparent: true, depthWrite: false, fog: false })); sp.renderOrder = 5; scene.add(sp); return { sp, t0: i * 0.13, x: rr(pr, -0.5, 0.5), z: rr(pr, -0.7, 0.7), s: rr(pr, 0.4, 0.72), ph: pr() * 6 }; });

  // ---- what the world does at time t (every frame from scratch: frames render in any order) ---------------------------------------
  const CYC = 1.1, STRIDE = 0.24, WALK_V = 2 * STRIDE / 0.6 / CYC;
  // after the hit he is pushed back along the road: V0 m/s at first, to a stop in TS seconds (his shoes plough the asphalt)
  const V0 = 3.0, TS = 1.25;
  const slideV = t => { const tau = t - T.hit; return tau <= 0 || tau >= TS ? 0 : V0 * (1 - tau / TS); };
  const slide = t => { const tau = clamp(t - T.hit, 0, TS); return -(V0 * tau - V0 * tau * tau / (2 * TS)); };
  const crush = t => (t < T.hit ? 0 : 0.78 * (1 - Math.exp(-(t - T.hit) * 16)) + 0.05 * Math.sin((t - T.hit) * 30) * Math.exp(-(t - T.hit) * 9));
  const DROP = F(90), LAND = F(102), DEAD = F(122);      // the tail starts to fall and lands (the side shot); the lamps die (the last shot)
  const hang = x => 16 * out3(x / 0.45) * (1 + 0.03 * Math.sin(x * 8) * clamp((x - 0.45) * 3));
  const lift = t => {
    const tau = t - T.hit; if (tau < 0) return 0;
    if (t < DROP) return hang(tau);
    if (t < LAND) return hang(DROP - T.hit) * (1 - Math.pow((t - DROP) / (LAND - DROP), 2.2));
    const b = t - LAND; return 2.6 * Math.abs(Math.sin(b * 13)) * Math.exp(-b * 6);
  };
  const heroAt = t => V(HX + slide(t), 0, HZ - WALK_V * Math.max(0, 0.98 - t));
  const VAN_V = 19.6;
  const world = (t, cam) => {
    // van
    const hp = heroAt(t), cr = crush(t), palmX = hp.x + PALM[0] - 0.05 * Math.exp(-(Math.max(0, t - T.hit)) * 7) * (t >= T.hit ? 1 : 0);
    const vx = t < T.hit ? HX + PALM[0] + 2.93 + VAN_V * (T.hit - t) : palmX + 2.93 - cr;
    van.root.position.set(vx, 0, HZ);
    const dead = t > DEAD, flick = t < T.hit ? 1 : dead ? 0.0 : 0.32 + 0.38 * (noise1(t * 31, 4) > -0.1 ? 1 : 0.15);
    van.update(t, { dist: -vx, speed: t < T.hit ? VAN_V : slideV(t), lights: flick, wipe: t < T.hit, brake: t < T.hit && t > T.hit - 0.4 ? 1 : 0 });
    crushVan(cr); for (const c of mirs) c.visible = t < T.hit; pivotAt(PALM[1] - 0.25, 2.93 - cr); pivot.rotation.x = lift(t) * DEG + (t >= T.hit ? 0.012 * Math.sin((t - T.hit) * 50) * Math.exp(-(t - T.hit) * 5) : 0) + 0.006 * (slideV(t) / V0) * noise1(t * 60, 9);
    van.spot.visible = false;      // the figure is painted by its palette, the set keeps its own lamps
    // parcels: thrown up and forward out of the box, they land and lie
    const tau = t - T.hit;
    parcels.forEach((p, i) => {
      const a = tau - p.t0; p.m.visible = a > 0; if (a <= 0) return;
      const g = 9, x0 = HX + PALM[0] + 2.93 + p.p0.x, tf = (p.v.y + Math.sqrt(p.v.y * p.v.y + 2 * g * (p.p0.y - 0.16))) / g, u = Math.min(a, tf);
      p.m.position.set(x0 + p.v.x * u, Math.max(0.16, p.p0.y + p.v.y * u - 0.5 * g * u * u), HZ + p.p0.z + p.v.z * u);
      if (a > tf) { const b = a - tf, e = Math.exp(-b * 5); p.m.position.x += p.v.x * 0.12 * (1 - e); p.m.position.y = 0.16 + 0.22 * Math.abs(Math.sin(b * 11)) * e; p.m.rotation.set(p.spin.x * tf + 0.6 * e, p.rest + p.spin.y * 0.1 * (1 - e), 0.5 * e); }
      else p.m.rotation.set(p.spin.x * u, p.spin.y * u, p.spin.z * u);
    });
    shards.forEach(s => {
      s.m.visible = tau > 0; if (tau <= 0) return;
      shardAt(s, tau, s.m.position);
      const fl = s.m.position.y <= 0.021; s.m.rotation.set(fl ? Math.PI / 2 : s.spin.x * tau, s.spin.y * (fl ? 0.3 : tau), fl ? 0 : s.spin.z * tau);
    });
    // the road: cracks from the hit, trenches as long as the slide, chunks kicked out along them
    const sl = -slide(t);
    cracks.visible = tau > 0; cracks.position.set(HX - 0.05, 0.012, HZ); cracks.scale.setScalar(tau > 0 ? lerp(0.55, 1, out3(tau / 0.1)) : 1);
    trenches.forEach((m, i) => {      // he slides sideways: his toes cut one line, his heels another, from where he stood to his leading shoe
      m.visible = sl > 0.02; const z = HZ + (i ? 0.125 : -0.04), x1 = HX + 0.16, x0 = hp.x - 0.3, len = x1 - x0;
      m.scale.set(len, 0.6, 1); m.position.set((x0 + x1) / 2, 0.013 + i * 0.001, z); m.material.map.repeat.set(clamp(len / 1.4, 0.15, 1), 1);
    });
    chunks.forEach(c => {
      const born = T.hit + c.at * (TS - 0.1), a = t - born; c.m.visible = a > 0; if (a <= 0) return;
      const x0 = HX + slide(born) - 0.3 + 0.43 * c.foot, z0 = HZ + lerp(-0.08, 0.15, c.zr), g = 14, tf = 2 * c.v.y / g, u = Math.min(a, tf);
      c.m.position.set(x0 - c.v.x * u * 0.5, 0.03 + Math.max(0, c.v.y * u - 0.5 * g * u * u), z0 + c.v.z * u * 0.6 * c.side);
      c.m.rotation.set(c.spin.x * u + c.ph, c.spin.y * u, c.spin.z * u);
    });
    dustAt(dust, tau, V(HX - 0.05, 0, HZ - 0.2), { dx: [-1.5, -0.25], dz: 0.6, size: 0.44, life: 0.8 });
    dustAt(dust2, t - LAND, V(vx + 1.75, 0, HZ + 1.0), { dx: [-1.5, 1.5], dz: 1.1, size: 1.15, life: 0.95, out: true });
    steam.forEach(s => {
      const a = ((t - T.hit - 0.25 - s.t0) % 1.17 + 1.17) % 1.17, on = t > T.hit + 0.25 + s.t0, u = a / 1.17;
      s.sp.visible = on; if (!on) return;
      s.sp.position.set(vx - 2.15 + cr + s.x * 0.4 + 0.3 * u, 1.25 + 1.9 * u + 0.1 * Math.sin(s.ph + u * 5), HZ - 0.15 + s.z * 0.8 + 0.2 * Math.sin(s.ph * 2 + u * 4));
      const sc = s.s * (0.3 + 1.2 * Math.sqrt(u)) * (1 - Math.pow(u, 4)); s.sp.scale.set(sc, sc, 1); s.sp.material.rotation = s.ph + u * 0.8;
    });
    street.focus(HX, HZ); street.update(t, cam, { rainAmt: qn('rain', 0), wet: 1 });
    return { vx, cr, hp };
  };

  // ---- Theo's acting ----------------------------------------------------------------------------------------------------------
  const sY = d.hipH + d.spine + d.shoulder[1];
  const phoneArm = { handR: qv('ph', [-0.15, 1.04, 0.28]), elbowR: [-0.5, -0.8, -0.35], fingersR: [0.643, 0.49, 0.59], palmR: [0, 0.77, -0.64], curlR: [0.3, 0.1, 0.12, 0.16, 0.22], spreadR: 0.25 };
  const reachL = (k, rec = 0) => {      // k 0: the arm hangs, 1: straight out to his left, the palm up against the grille
    const hang = [d.shoulder[0] + 0.07, sY - 0.43, 0.04], out = [PALM[0] - 0.045 - rec, PALM[1], 0.0];
    const e = ease(clamp(k)), up = Math.sin(Math.PI * clamp(k)) * 0.1;
    return { handL: [lerp(hang[0], out[0], e), lerp(hang[1], out[1], e) - up * 0.6, lerp(hang[2], out[2], e) + up], elbowL: [lerp(0.5, 0.2, e), lerp(-0.2, -1, e), lerp(-1, -0.25, e)],
      fingersL: [lerp(0, 0.12, e), lerp(-1, 0.99, e), 0], palmL: [lerp(-0.2, 1, e), 0, lerp(1, 0, e) * 0.2 + 0.02], curlL: [lerp(0.4, 0.0, e), lerp(0.45, 0.02, e), lerp(0.45, 0, e), lerp(0.5, 0.02, e), lerp(0.55, 0.06, e)], spreadL: lerp(0.3, 1.1, e) };
  };
  const act = t => {
    const wk = 1 - smooth(k01(t, 0.86, 1.04)), ph = 0.13 + t / CYC;
    const W0 = walkPose(d, ph, { stride: STRIDE, swing: 0.1, lean: 4, bob: 0.01 }), S0 = standPose(d, { lean: 2, feet: 0.035 });
    const P = {};
    for (const kk of Object.keys(S0)) { const a = W0[kk], b = S0[kk]; P[kk] = Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => lerp(b[i], x, wk)) : (wk > 0.5 ? a ?? b : b); }
    P.hip = [P.hip[0], P.hip[1] - wk * (0.016 + 0.014 * Math.cos(2 * TAU * (ph - 0.05))), P.hip[2]];
    Object.assign(P, phoneArm);
    const tau = t - T.hit, st = smooth(k01(tau, TS + 0.05, TS + 0.45)), brace = tau > 0 ? 1 - st : 0, jolt = tau > 0 ? Math.exp(-tau * 6) : 0;
    // the left arm: hangs and swings, dips, whips up (5 frames), takes the hit (the elbow gives and comes back), comes down
    const up = t < T.s3 ? 0 : t < T.hit ? lerp(-0.06, 1, out3(k01(t, T.s3 + F(1), T.hit - F(1)))) * (t < T.s3 + F(1) ? 0 : 1) - (t < T.s3 + F(1) ? 0.06 : 0) : 1 - ease(k01(t, F(124), F(135)));
    const rec = tau > 0 ? 0.09 * Math.exp(-tau * 9) * Math.cos(tau * 22) + 0.02 : 0;
    if (t >= T.s3) Object.assign(P, reachL(Math.max(0, up), rec)); else { const sw = Math.sin(TAU * ph) * wk; P.handL = [d.shoulder[0] + 0.07, sY - 0.43 + 0.015 * Math.abs(sw), 0.04 - 0.09 * sw]; P.curlL = 0.45; }
    if (up < 0) P.handL = [P.handL[0], P.handL[1] - 0.03, P.handL[2] - 0.05];
    // the body: a nod to the phone; at the hit the hips sink a little and he leans into it, then stands as before
    // pushed from his left he leans into the van: the right leg out and straight, the left one bent; when the slide ends he steps back in
    P.hip = [P.hip[0] + 0.045 * brace, P.hip[1] - 0.05 * brace - 0.03 * jolt, P.hip[2]]; P.chest = [(P.chest[0] || 0) + 5, (P.chest[1] || 0) + 4 * brace, -7 * brace - 5 * jolt]; P.hipRot = [0, (P.hipRot[1] || 0), -3 * brace];
    if (tau > 0) { P.footL = [d.hipW + 0.06, d.ankleH, 0.02]; P.footR = [-d.hipW - lerp(0.2, 0.035, st), d.ankleH + 0.05 * Math.sin(Math.PI * st), -0.03]; P.footRotL = [0, 16, 0]; P.footRotR = [0, -8, 0]; }
    // the head: on the phone; in the last shot the eyes go up to the van and back
    const lookUp = smooth(k01(t, F(118), F(123))) * (1 - smooth(k01(t, F(134), F(140))));
    P.head = [lerp(23, 6, lookUp) + 2 * brace, lerp(-7, 30, lookUp) + (P.head ? P.head[1] * 0.3 : 0), lerp(0, 5, lookUp) + qn('hr', 6) * brace];
    return { P, lookUp, brace, up };
  };
  const faceAt = (t, a) => {
    const glance = smooth(k01(t, T.s2 + 0.1, T.s2 + 0.22));      // the eyes go to the lights, the head stays
    const E = { ...THEO.deadpan, lid: 0.46, lookY: -0.5, bags: 0.7 };
    if (t >= T.s2 && t < T.s3) return { ...E, lookX: 1.5 * glance, lookY: lerp(-0.5, -0.1, glance), lid: lerp(0.46, 0.4, glance), browL: 0.05 * glance };
    if (t >= T.s3 && t < T.s8) return { ...E, lookX: 0, lid: 0.5, mouthW: 0.1 };
    if (t >= T.s8) return { ...E, lookX: 1.3 * a.lookUp, lookY: lerp(-0.5, 0.1, a.lookUp), lid: lerp(0.5, 0.36, a.lookUp), browL: 0.09 * a.lookUp, mouthC: lerp(-0.012, -0.03, a.lookUp), mouthW: lerp(0.13, 0.1, a.lookUp) };
    return E;
  };
  const blinkAt = t => { const b = [0.42, 4.72]; let k = 0; for (const x of b) k = Math.max(k, 1 - Math.abs(t - x) / 0.07); return clamp(k); };
  const BEAM = { ...PAL.beam, all: { ...PAL.beam.all, key: [1, 0.02, 0.22] } };
  const light = (t, w) => {
    // the headlights on him: nothing far away, all of it near; flicker after the crash, gone when the lamps die
    const dist = w.vx - 2.93 - w.hp.x, near = clamp(1 - (dist - 3) / 30), k = t < T.hit ? Math.pow(near, 1.6) : (t > DEAD ? 0 : 0.6 + 0.4 * (noise1(t * 31, 4) > -0.1 ? 1 : 0.15));
    const pal = mixPal(PAL.dusk, BEAM, clamp(k)); hero.palette(pal);
    // the phone's light from below on his face, his chest and the hand that holds it
    for (const [m, kk] of [[hero.M.head, 0.9], [hero.M.skin, 0.8], [hero.M.jacket, 0.22], [hero.M.stripe, 0.2]]) tone(m, { warm2: m === hero.M.jacket ? '#6F86B8' : m === hero.M.stripe ? '#F2B48A' : '#D6ECFF', warm2K: kk, warm2Dir: [-0.2, -0.72, 0.66], warm2Ramp: [0.7, 0.73] });
    return pal;
  };

  // ---- cameras --------------------------------------------------------------------------------------------------------------
  const shotOf = f => (f < CUT.s2 ? 1 : f < CUT.s3 ? 2 : f < CUT.hit ? 3 : f < CUT.s5 ? 4 : f < CUT.s6 ? 5 : f < CUT.s7 ? 6 : f < CUT.s8 ? 7 : 8);
  const shake = (t, t0, amp, rate = 38, fall = 7) => { const a = t - t0; if (a < 0) return [0, 0]; const e = amp * Math.exp(-a * fall); return [e * noise1(t * rate, 11), e * noise1(t * rate, 23)]; };
  const cams = (n, t, w, f) => {
    const hp = w.hp, head = hero.fig.world('headC');
    if (n === 1) { const u = t / T.s2; return { pos: V(HX - 2.4 - 0.1 * u, 1.05, HZ + 2.3 - 0.15 * u), tgt: V(HX + 3.0, 1.3, HZ - 0.9), fov: lerp(36.5, 34, u) }; }      // his head against the lit window, not the dark sign
    if (n === 2) { const u = k01(t, T.s2, T.s3); return { pos: V(head.x + 0.62, head.y - 0.02, head.z + 1.25), tgt: V(head.x + 0.02, head.y - 0.015, head.z), fov: lerp(24, 21.5, u) }; }
    if (n === 3) { const u = k01(t, T.s3, T.hit); return { pos: V(HX - 0.95 + 0.1 * u, 1.42, HZ - 0.75), tgt: V(HX + 2.6, 1.02, HZ + 0.12), fov: lerp(44, 40, u), roll: -5 }; }
    if (n === 4) { const u = f > CUT.hit ? 1 : 0; return { pos: V(HX - 0.25 + 0.05 * u, 1.12, HZ + 2.1 - 0.22 * u), tgt: V(HX + 0.5, 1.2, HZ), fov: 33 - 2 * u, roll: u ? -1.5 : -4 }; }      // the second frame: the same drawing, punched in
    if (n === 5) { const u = k01(t, T.s5, T.s6), sh = shake(t, T.s5, 0.07), cx = HX + slide(t) * 0.9, rb = 0.014 * slideV(t) / V0; sh[0] += rb * noise1(t * 47, 5); sh[1] += rb * noise1(t * 53, 7); return { pos: V(cx - 0.35 + sh[0], 0.75 + sh[1], HZ + 1.7 - 0.12 * u), tgt: V(cx + 0.85 + sh[0] * 0.5, 1.22 + sh[1] * 0.5, HZ), fov: lerp(50, 47.5, u), roll: -5 + sh[0] * 20 }; }
    if (n === 6) { const u = k01(t, T.s6, T.s7), sh = shake(t, T.s6, 0.012, 46, 4), cx = HX + slide(T.s6) + (slide(t) - slide(T.s6)) * 0.5; return { pos: V(cx - 1.3 + sh[0], 0.2 + sh[1], HZ + 1.6), tgt: V(cx - 0.1, 0.13, HZ + 0.03), fov: lerp(31, 28.5, u), roll: 4 }; }
    if (n === 7) { const u = k01(t, T.s7, T.s8), X7 = HX + slide(T.s8), sh = shake(t, LAND, 0.06, 30, 5); return { pos: V(X7 + 2.22 + sh[0], 1.15 + sh[1], HZ + 8.35 - 0.45 * u), tgt: V(X7 + 2.72 + sh[0] * 0.5, 1.75 + sh[1] * 0.5, HZ), fov: 34, roll: 0 }; }
    const u = k01(t, T.s8, T.end), sh = shake(t, LAND, 0.02, 34, 6);
    return { pos: V(hp.x - 2.0 + sh[0], 1.26 + sh[1], HZ + 2.15), tgt: V(hp.x + 0.42 + sh[0] * 0.4, 1.24 + sh[1] * 0.4, HZ - 0.1), fov: lerp(34, 30, ease(u)), roll: 0 };
  };

  // ---- overlays: speed lines, the smear of the arm, the impact frames, sparks, glints -------------------------------------------------
  const px = v => project(v, S.camera);
  const twoTone = (g, dark, light, invert) => {      // what is on the canvas becomes a drawing in two colours
    g.save(); g.filter = `blur(1.2px) grayscale(1) brightness(${qn('tb', 1.25)}) contrast(60) contrast(60)${invert ? ' invert(1)' : ''}`; g.drawImage(g.canvas, 0, 0); g.filter = 'none';
    g.globalCompositeOperation = 'lighten'; g.fillStyle = dark; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'darken'; g.fillStyle = light; g.fillRect(0, 0, W, H); g.restore();
  };
  const smear = (g, t) => {      // the hand's sweep on the frames where it moves fastest: the palm's and the fingertips' paths as one shape
    const N = 7, hm = hero.arms.L.hand, paths = [[], [], [], [], []], tip = V(0, 0, 0);
    for (let i = 0; i <= N; i++) {
      const a = act(t - F(1.0) * (i / N)); hero.fig.pose(a.P); hero.fig.root.updateMatrixWorld(true);
      const wr = hero.fig.world('wrL'), mid = hm.fingers[1][0].getWorldPosition(new THREE.Vector3()); paths[0].push(px(wr.lerp(mid, 0.6)));
      hm.fingers.forEach((fj, k) => { paths[k + 1].push(px(fj[2].localToWorld(tip.set(0, hm.dims[k].l[2], 0)))); });
    }
    hero.fig.pose(act(t).P); hero.fig.root.updateMatrixWorld(true);
    const pal = hero.pal, sc = (H / 2) / Math.tan(S.camera.fov * DEG / 2) / S.camera.position.distanceTo(hero.fig.world('wrL'));
    const shape = (path, w0, pw) => {
      const n = path.length - 1, L = [], R = [];
      for (let i = 0; i <= n; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, wd = w0 * (1 - Math.pow(i / n, pw)) * 0.5; L.push([path[i][0] - dy / l * wd, path[i][1] + dx / l * wd]); R.push([path[i][0] + dy / l * wd, path[i][1] - dx / l * wd]); }
      g.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    };
    const parts = [[paths[0], 0.11 * sc, 2.6]];
    g.save(); g.lineJoin = 'round'; g.strokeStyle = pal.ink; g.lineWidth = 0.022 * sc;
    for (const [p, w0, pw] of parts) { shape(p, w0, pw); g.stroke(); }
    g.fillStyle = pal.skin.c[1]; for (const [p, w0, pw] of parts) { shape(p, w0, pw); g.fill(); }
    g.fillStyle = pal.skin.c[0]; for (const [p, w0, pw] of parts) { shape(p.slice(0, 5), w0 * 0.8, pw); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineCap = 'round';
    for (const k of [1, 2, 4]) { const p = paths[k]; g.lineWidth = 0.008 * sc; g.beginPath(); p.slice(1, 7).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    g.restore();
  };
  const sparks = (g, t, w, foot, n = 16) => {
    const v = slideV(t) / V0; if (v < 0.03) return;
    const p = hero.fig.world(foot), [x, y] = px(V(p.x, 0.02, p.z)), sc = 1400 / S.camera.position.distanceTo(p) / Math.tan(S.camera.fov * DEG / 2) * 0.27, r = srand(Math.round(t * FPS) * 7 + (foot === 'anL' ? 3 : 9));
    g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n * v + 2; i++) {
      const a = rr(r, -0.15, 1.25), len = rr(r, 0.05, 0.42) * sc * (0.4 + v), dx = Math.cos(a) * len, dy = -Math.sin(a) * len, o = rr(r, 0, 0.12) * sc;
      g.strokeStyle = i % 3 ? '#FFD27A' : '#FFF6D8'; g.lineWidth = rr(r, 1.5, 4.5) * sc / 200; g.beginPath(); g.moveTo(x + dx * 0.25 + o, y + dy * 0.25); g.lineTo(x + dx + o, y + dy); g.stroke();
    }
    g.restore();
  };

  // a shard on its way: it rides with the contact point until it lands
  const shardAt = (s, tau, out) => { const e = (1 - Math.exp(-s.drag * tau)) / s.drag, x0 = HX + PALM[0] + 0.1 + 0.85 * slide(T.hit + Math.min(tau, s.tl)); return out.set(x0 + s.p0.x + s.v.x * e, Math.max(0.02, s.p0.y + s.v.y * e - 0.5 * 11 * tau * tau), HZ + s.p0.z + s.v.z * e); };
  // the crash shot's camera stands in the glass: a shard that would pass it taller than 90 px is left out of that shot
  let big5 = null;
  const bigShards = () => { big5 = new Set(); const p = V(0, 0, 0); for (let f = CUT.s5; f < CUT.s6; f++) { const t = F(f), c = cams(5, t, { hp: heroAt(t) }, f), k = (H / 2) / Math.tan(c.fov * DEG / 2); for (const s of shards) if (2 * s.size * k / shardAt(s, t - T.hit, p).distanceTo(c.pos) > 90) big5.add(s); } return big5; };
  const frame = (t, f) => {
    S.use(street);
    const n = shotOf(f), w0 = { hp: heroAt(t) };
    hero.fig.root.position.copy(w0.hp); hero.fig.root.rotation.y = 0;
    const a = act(t); hero.fig.pose(a.P); hero.setFace(faceAt(t, a));
    let c = cams(n, t, w0, f); const dc = qv('cam', null); if (dc) c = { pos: V(w0.hp.x + dc[0], dc[1], HZ + dc[2]), tgt: V(w0.hp.x + dc[3], dc[4], HZ + dc[5]), fov: dc[6] || 30 };
    look(S.camera, c.pos, c.tgt, c.fov, c.roll || 0);
    for (const k of put) k.visible = true; put.length = 0;
    const w = world(t, S.camera), pal = light(t, w);
    if (n === 5) for (const s of big5 || bigShards()) s.m.visible = false;
    if (n === 4) for (const k of setKids) if (!k.isLight && k.visible) { k.visible = false; put.push(k); }
    scene.background = n === 4 ? PAPER : bg0; scene.fog.density = n === 4 ? 0 : 0.011;
    const gust = t < T.hit ? 0.12 + 0.5 * Math.pow(clamp(1 - (w.vx - HX) / 30), 2) : 0.15 + 0.85 * Math.exp(-(t - T.hit) * 2.6);
    hero.update(t, { wind: gust, windDir: [-1, 0, 0], blink: blinkAt(t) }); hero.shade(S.camera);
    phone.visible = true;
    const fpx = (H / 2) / Math.tan(S.camera.fov * DEG / 2), ink = { K: qn('inkK', 0.0102) * fpx, min: 2, max: 18, thr: 0.004, gap: 0.012, color: pal.ink, smooth: 1 };
    const head = hero.fig.world('headC'), fd = S.camera.position.distanceTo(n === 6 ? hero.fig.world('anL') : n === 4 || n === 3 ? V(HX + PALM[0], PALM[1], HZ) : head);
    const post = { focus: fd, blur: n === 5 ? 6 : n === 1 ? 5 : n === 2 ? 14 : n === 7 ? 4 : 8, range: n === 5 || n === 7 ? 0.35 : 0.16, nearGain: 0, bloom: [qn('bs', n === 5 ? 0.36 : 0.5), 0.7, qn('bt', 1.04)], exposure: 1.0, contrast: 1.05, sat: 1.08, vig: 0.34, tint: [0.97, 0.99, 1.06], time: t, ink };
    const contact = () => px(V(w.hp.x + PALM[0] + 0.04, PALM[1], HZ));
    const dim = n === 5 || n === 8 ? 0.72 : n === 6 ? 0.85 : n === 2 || n === 7 ? 0.8 : 1; for (const [l, i0] of setLights) l.intensity = i0 * dim;
    let overlay = null;
    if (n === 1) overlay = g => { const [x, y] = px(V(w.vx - 2.9, 0.95, HZ)); speedLines(g, x, y, { n: 46, inner: 0.5, reach: 0.6, alpha: 0.1 + 0.25 * k01(t, 0.5, 1), seed: 3 + (f % 2), width: 0.8 }); };
    if (n === 3) overlay = g => { const [x, y] = px(V(w.vx - 2.9, 0.95, HZ)); speedLines(g, x, y, { n: 64, inner: 0.4, reach: 0.7, alpha: 0.55, seed: 11 + f, width: 1.1 }); if (f >= CUT.s3 + 2 && f <= CUT.hit - 1) smear(g, t); };
    if (n === 4) {
      const k = f - CUT.hit;
      if (k === 2) return { blank: '#FFFFFF', overlay: g => { const [x, y] = [W * 0.56, H * 0.5]; speedLines(g, x, y, { n: 40, inner: 0.3, reach: 0.9, alpha: 1, seed: 71, color: '18,20,44', width: 0.9 }); burstStar(g, x, y, 120, 5, { fill: '#12142C', points: 12, inner: 0.35 }); } };
      overlay = g => {
        const [x, y] = contact();
        twoTone(g, '#12163A', '#F3E6C6', k === 1);
        speedLines(g, x, y, { n: 58, inner: 0.16, reach: 0.55, alpha: 1, seed: 40 + k, color: k ? '18,22,58' : '243,230,198', width: 2.4 });
        speedLines(g, x, y, { n: 30, inner: 0.3, reach: 0.6, alpha: 1, seed: 47 + k, color: k ? '243,230,198' : '18,22,58', width: 1.2 });
        burstStar(g, x, y, k ? 300 : 230, 60 + k, { fill: k ? '#12163A' : '#F3E6C6', points: 14, inner: 0.34 }); burstStar(g, x, y, k ? 170 : 130, 63 + k, { fill: k ? '#F3E6C6' : '#12163A', points: 11, inner: 0.4, rot: 0.3 });
      };
      return { post: { ...post, blur: 0, bloom: [0, 1, 1], vig: 0, ink: { ...ink, K: ink.K * 1.25 } }, overlay };
    }
    if (n === 5) overlay = g => {
      const tau = t - T.s5, [x, y] = contact();
      if (tau < F(7)) { const u = tau / F(7); inkBurst(g, x, y, 60 + 520 * u, 220 + 900 * u, 21 + f, { n: 22, alpha: 1 - u * u, color: '#FFF6DE', lw: 10 * (1 - u) + 2 }); g.save(); g.strokeStyle = `rgba(255,246,222,${1 - u})`; g.lineWidth = 14 * (1 - u) + 2; g.beginPath(); g.ellipse(x, y, 90 + 700 * u, 120 + 900 * u, 0, 0, TAU); g.stroke(); g.restore(); }
      if (tau < F(2)) { g.save(); g.globalAlpha = 0.55 * (1 - tau / F(2)); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); g.restore(); }
      sparks(g, t, w, 'anL'); sparks(g, t, w, 'anR');
      const r = srand(f * 3 + 1); for (let i = 0; i < 5; i++) { const sm = shards[(f * 7 + i * 11) % shards.length].m, s = sm.position; if (sm.visible && s.y > 0.05 && tau < 0.9) { const [gx, gy] = px(s); glint(g, gx, gy, rr(r, 10, 26), 0.9, r() * 1.5); } }
    };
    if (n === 6) overlay = g => { sparks(g, t, w, 'anL', 26); sparks(g, t, w, 'anR', 26); };
    if (n === 8) overlay = g => { if (t > DEAD - 0.02 && t < DEAD + 0.1) { const [x, y] = px(V(w.vx - 2.86 + w.cr, 0.93, HZ + 0.7)); glint(g, x, y, 90 * (1 - (t - DEAD + 0.02) / 0.12), 1, 0.4); } };
    const soft = qn('soft', 0.6), ov = overlay;
    return { post, overlay: g => { if (soft > 0) { g.save(); g.filter = `blur(${soft}px)`; g.drawImage(S.glc, 0, 0); g.restore(); } if (ov) ov(g); } };
  };
  globalThis.HERO = hero; globalThis.VAN = van;
  const names = ['wide', 'face', 'arm', 'impact', 'crash', 'feet', 'side', 'after'], edges = [0, CUT.s2, CUT.s3, CUT.hit, CUT.s5, CUT.s6, CUT.s7, CUT.s8, CUT.end];
  const shots = names.map((name, i) => ({ n: i + 1, name, t0: F(edges[i]), t1: F(edges[i + 1]), id: 'h1' }));
  // sound (tools/sound.py): his music plays until the hit and comes back when he is on his phone again
  const cues = [
    { t: 0, sfx: 'night', gain: 1.6, to: 5.0 }, { t: 0, sfx: 'music', id: 'lofi', gain: 1.0, to: T.hit },
    { t: 0, sfx: 'van', dur: T.hit, close: 1, gain: 0.9 }, { t: 0.8, sfx: 'horn', gain: 0.9 },
    { t: 0.41, sfx: 'step', gain: 0.45 }, { t: 0.96, sfx: 'step', seed: 108, gain: 0.45 }, { t: 0.25, sfx: 'tick', gain: 1.4 }, { t: 0.62, sfx: 'tick', gain: 1.4 },
    { t: T.s3 + 0.03, sfx: 'whoosh', seed: 1, dur: 0.2, f0: 500, f1: 3200, gain: 1.1 },
    { t: T.hit, sfx: 'impact', gain: 1.0 }, { t: T.hit, sfx: 'thud', gain: 1.0 }, { t: T.hit + 0.02, sfx: 'clatter', gain: 0.9 }, { t: T.hit + 0.07, sfx: 'boom', gain: 0.7 },
    { t: T.hit + 0.05, sfx: 'skid', dur: TS, gain: 1.0 }, { t: T.hit + 0.4, sfx: 'steam', dur: 1.3, gain: 1.2 },
    { t: T.s6 + 0.05, sfx: 'pat', gain: 0.8 }, { t: T.s6 + 0.2, sfx: 'tap', gain: 0.9 }, { t: T.s6 + 0.33, sfx: 'pat', seed: 72, gain: 0.7 },
    { t: T.s7, sfx: 'creak', gain: 1.3 }, { t: T.s7 + 0.08, sfx: 'whoosh', seed: 2, dur: 0.3, f0: 1200, f1: 200, gain: 0.8 },
    { t: LAND, sfx: 'thud', gain: 1.1 }, { t: LAND, sfx: 'boom', gain: 0.45 }, { t: LAND + 0.03, sfx: 'clatter', seed: 192, gain: 0.6 },
    { t: T.s8 + 0.05, sfx: 'steam', seed: 104, dur: 1.3, gain: 1.0 },
    { t: DEAD - 0.2, sfx: 'zap', dur: 0.2, gain: 0.6 }, { t: DEAD, sfx: 'switch', gain: 0.5 }, { t: F(124), sfx: 'pluck', gain: 0.8 },
    { t: F(140), sfx: 'blip', gain: 0.9 }, { t: F(134), sfx: 'music', id: 'lofi', gain: 1.0, to: 5.0 },
  ];
  parcels.forEach((p, i) => { const g = 9, tf = (p.v.y + Math.sqrt(p.v.y * p.v.y + 2 * g * (p.p0.y - 0.16))) / g, tl = T.hit + p.t0 + tf; if (tl < 4.9) cues.push({ t: +tl.toFixed(3), sfx: 'fwump', seed: 67 + i, gain: 0.5 }); });
  return { duration: timing.duration, cues: cues.sort((a, b) => a.t - b.t), shots, frame };
}
