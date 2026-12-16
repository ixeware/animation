// A crowd of student heroes: the Academy's thousand. Every body part is one instanced mesh (a dozen draw calls for all of
// them), so a thousand can sit, rise, raise a lit hand, leap from the stands, run, fly, fall and lie on the grass.
// Each wears the navy blazer and a short cape in the colour of his power; a glowing orb sits in the hand that casts.
//   const hc = makeHeroCrowd(1000, { seed: 3 }); scene.add(hc.group);
//   hc.update(t, (p, t, o) => { o.x = ..; o.pose = ..; });      // the film says what each one does (see POSES below)
// A pose is a few numbers (see `blank`): where the person is, how the trunk leans, the two arms, the two legs, the head, the
// cape, the glow in each hand and which of four drawn faces he wears. Every frame is a pure function of time.
import * as THREE from 'three';
import { toonMat, outlineMat, addOutline } from '../engine/toon.js';
import { canvasTex, srand, rr, clamp, lerp, smooth, TAU } from '../engine/util.js';
import { merged, placed } from '../engine/geo.js';

const SKIN = ['#F5D3B5', '#ECC09A', '#DDA780', '#BE855C', '#95603F', '#F8DEC8', '#D9A27A'];
const HAIR = ['#1E1A22', '#3A2A1E', '#6B4A2A', '#B88A4A', '#8A3A22', '#2A2A3A', '#D8C08A', '#141218', '#C7382E', '#F2EEE6', '#3B7DD8'];
const INK = '#1B1524';
// powers: the cape's colour and the glow of the hand (HDR, so it blooms)
export const POWERS = [
  { id: 'fire', cape: '#E8533A', glow: [1.5, 0.5, 0.08] }, { id: 'bolt', cape: '#F2C230', glow: [1.3, 1.15, 0.2] }, { id: 'ice', cape: '#8FD6F2', glow: [0.25, 0.9, 1.5] },
  { id: 'stone', cape: '#9A7A5A', glow: [1.2, 0.7, 0.25] }, { id: 'wind', cape: '#E8F4F0', glow: [0.5, 1.3, 1.1] }, { id: 'void', cape: '#8A5BD0', glow: [0.9, 0.3, 1.5] }, { id: 'leaf', cape: '#5FB85A', glow: [0.3, 1.3, 0.3] },
];
export const FACES = { idle: 0, fierce: 1, shock: 2, ko: 3 };

// four faces round the head, 90 degrees apart; the head is turned so that the one in use looks forward
function facesTex() {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const face = (cx, kind) => {
      const ey = h * 0.47, dx = 29, my = h * 0.64;
      g.fillStyle = 'rgba(240,110,100,0.28)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 50, ey + 22, 15, 9, 0, 0, TAU); g.fill(); }
      g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        if (kind === 'ko') { g.lineWidth = 6; g.beginPath(); g.moveTo(x - 10, ey - 9); g.lineTo(x + 10, ey + 9); g.moveTo(x + 10, ey - 9); g.lineTo(x - 10, ey + 9); g.stroke(); }
        else if (kind === 'shock') { g.beginPath(); g.arc(x, ey, 11, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 3, ey - 3, 3.4, 0, TAU); g.fill(); g.fillStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12, ey - 25); g.lineTo(x + 12, ey - 28 + s * 3); g.stroke(); }
        else if (kind === 'fierce') { g.beginPath(); g.ellipse(x, ey + 2, 7, 8, 0, 0, TAU); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(x - s * 15, ey - 20); g.lineTo(x + s * 11, ey - 9); g.stroke(); }
        else { g.beginPath(); g.ellipse(x, ey, 6.5, 9, 0, 0, TAU); g.fill(); }
      }
      if (kind === 'fierce') { g.fillStyle = '#FBF7EE'; g.beginPath(); g.roundRect(cx - 19, my - 12, 38, 17, 5); g.fill(); g.lineWidth = 4.5; g.stroke(); g.lineWidth = 2.5; for (const x of [-7, 5]) { g.beginPath(); g.moveTo(cx + x, my - 11); g.lineTo(cx + x, my + 4); g.stroke(); } }
      else if (kind === 'shock') { g.fillStyle = '#5A2A2A'; g.beginPath(); g.ellipse(cx, my, 9, 12, 0, 0, TAU); g.fill(); }
      else if (kind === 'ko') { g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 15, my - 4); g.quadraticCurveTo(cx - 5, my - 14, cx + 2, my - 4); g.quadraticCurveTo(cx + 9, my + 5, cx + 16, my - 5); g.stroke(); }
      else { g.lineWidth = 5; g.beginPath(); g.arc(cx, my - 14, 14, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
    };
    ['idle', 'fierce', 'shock', 'ko'].forEach((k, i) => face(w * (0.125 + 0.25 * i), k));
  }, { aniso: 4 });
}
// the blazer: front centre at u = 0 and 1 (a white shirt, a gold tie, two buttons), gold piping at the hem
function blazerTex() {
  return canvasTex(512, 256, (g, w, h) => {
    const NAVY = '#22386E', GOLD = '#F2B92E';
    g.fillStyle = NAVY; g.fillRect(0, 0, w, h);
    for (const s of [1, -1]) {
      const X = x => (s > 0 ? x : w - x);
      g.fillStyle = '#F6F4EE'; g.beginPath(); g.moveTo(X(0), h * 0.1); g.lineTo(X(40), h * 0.1); g.lineTo(X(0), h * 0.52); g.closePath(); g.fill();
      g.fillStyle = GOLD; g.beginPath(); g.moveTo(X(0), h * 0.12); g.lineTo(X(9), h * 0.14); g.lineTo(X(7), h * 0.42); g.lineTo(X(0), h * 0.47); g.closePath(); g.fill();
      g.strokeStyle = '#16244A'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(44), h * 0.08); g.lineTo(X(1), h * 0.54); g.lineTo(X(1), h * 0.92); g.stroke();
      g.fillStyle = GOLD; for (const y of [0.63, 0.76]) { g.beginPath(); g.arc(X(13), h * y, 7, 0, TAU); g.fill(); }
      g.beginPath(); g.arc(X(66), h * 0.36, 11, 0, TAU); g.fill();      // the crest
    }
    g.fillStyle = GOLD; g.fillRect(0, h * 0.925, w, h * 0.03);
  }, { aniso: 4 });
}

// a pose: everything update() needs for one person
export const blank = () => ({ on: true, x: 0, y: 0, z: 0, rot: 0, pitch: 0, roll: 0, hip: 0.8, sit: 0, lean: 0, armL: [0.05, 0.1], armR: [0.05, 0.1], legL: 0, legR: 0, head: [0, 0], cape: 0, orbL: 0, orbR: 0, face: 0, squash: 1 });
// ---- ready-made poses: each fills o for person p at time t (p.ph, p.k: his own phase and temper) ------------------------------------
export const POSES = {
  // in his seat, watching
  sit(p, t, o) { o.sit = 1; o.hip = 0.07; o.lean = 0.1 + 0.02 * Math.sin(t * 1.3 + p.ph * 20); o.armL = [0.5, 0.1]; o.armR = [0.5, 0.1]; o.head = [0.2 * Math.sin(t * 0.4 + p.ph * 30), 0]; o.face = FACES.idle; },
  // on his feet (k 0..1: how far he has risen), one hand up with his power lit (cast 0..1)
  rise(p, t, o, k = 1, cast = 1) {
    const e = smooth(clamp(k)), c = clamp(cast), w = Math.sin(t * (5 + p.ph * 3) + p.ph * 40);
    o.sit = e < 0.35 ? 1 : 0; o.hip = lerp(0.07, 0.8, e); o.lean = lerp(0.1, -0.05, e) - 0.06 * c; o.face = c > 0.2 ? FACES.fierce : FACES.idle;
    const up = lerp(0.3, 2.45 + 0.25 * p.k + 0.06 * w, c), other = lerp(0.3, 0.5, c);
    if (p.ph > 0.5) { o.armL = [up, 0.3 * c]; o.armR = [other, 0.25]; o.orbL = c; } else { o.armR = [up, 0.3 * c]; o.armL = [other, 0.25]; o.orbR = c; }
    o.cape = 0.25 * c + 0.06 * w * c;
  },
  // running the way he faces (speed m/s sets the cadence)
  run(p, t, o, speed = 6, cast = 0) {
    const w = t * speed * 1.5 + p.ph * TAU, s = Math.sin(w);
    o.hip = 0.76 + 0.04 * Math.abs(Math.cos(w)); o.lean = 0.38; o.legL = 0.95 * s; o.legR = -0.95 * s; o.armL = [-0.9 * s + 0.2, 0.12]; o.armR = [0.9 * s + 0.2, 0.12]; o.cape = 0.75 + 0.1 * Math.sin(w * 2); o.face = FACES.fierce;
    if (cast > 0) { if (p.ph > 0.5) { o.armL = [1.9, 0.2]; o.orbL = cast; } else { o.armR = [1.9, 0.2]; o.orbR = cast; } }
  },
  // in the air, body flat, one fist ahead
  fly(p, t, o, cast = 1) { o.hip = 0; o.pitch = 1.25; o.legL = -0.15 + 0.08 * Math.sin(t * 7 + p.ph * 9); o.legR = 0.1; o.armR = [3.0, 0.05]; o.armL = [0.2, 0.2]; o.head = [0, -0.9]; o.cape = 0.2; o.orbR = cast; o.face = FACES.fierce; },
  // a jump: knees up, arms back (u 0..1 through the arc)
  leap(p, t, o, u = 0.5) { const a = Math.sin(clamp(u) * Math.PI); o.hip = 0.62; o.lean = lerp(0.5, 0.15, u); o.legL = 1.1 * a; o.legR = 0.5 * a - 0.4; o.armL = [-0.9, 0.5]; o.armR = [2.2, 0.3]; o.cape = 1.1 - 0.5 * u; o.orbR = 1; o.face = FACES.fierce; },
  // thrown off his feet: u 0..1 from standing to flat on his back (dir: +1 falls backwards, -1 on his face)
  fall(p, t, o, u = 1, dir = 1) {
    const e = clamp(u), k = e * e * (3 - 2 * e), hop = Math.sin(Math.min(1, e * 1.25) * Math.PI) * 0.35;
    o.pitch = -dir * 1.55 * k; o.hip = lerp(0.8, 0.13, k) + hop * (1 - k * 0.5); o.legL = dir * (0.9 * Math.sin(e * Math.PI) + 0.12 * k * (p.ph - 0.5) * 4); o.legR = dir * (0.5 * Math.sin(e * Math.PI) - 0.1 * k);
    o.armL = [lerp(0.4, 2.6 + p.ph, k), 0.5 + 0.7 * k]; o.armR = [lerp(0.4, 1.2 + p.k, k), 0.5 + 0.9 * k * p.k]; o.head = [0.5 * k * (p.ph - 0.5), 0.3 * k]; o.cape = 0.1; o.face = e > 0.25 ? FACES.ko : FACES.shock;
  },
  stand(p, t, o) { o.hip = 0.8; o.lean = 0.03; o.armL = [0.08, 0.1]; o.armR = [0.08, 0.1]; o.face = FACES.idle; },
};

const M = () => new THREE.Matrix4();
const _root = M(), _torso = M(), _a = M(), _b = M(), _zero = M().makeScale(0, 0, 0), _col = new THREE.Color(), _v = new THREE.Vector3();

export function makeHeroCrowd(n, { seed = 1, outline = { w: 0.01, min: 1.3, max: 3.4 }, shadow = true, rim = 0.2 } = {}) {
  const group = new THREE.Group(), r = srand(seed);
  // person space: facing +Z; the torso's origin is the hip, the head's its centre, an arm and a leg hang down from their origins
  const torsoG = new THREE.LatheGeometry([[0.001, 0], [0.14, 0], [0.16, 0.1], [0.15, 0.3], [0.172, 0.43], [0.135, 0.52], [0.06, 0.56], [0.001, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), 12); torsoG.scale(1, 1, 0.72);
  const headG = new THREE.SphereGeometry(0.132, 16, 12);
  const hairG = new THREE.SphereGeometry(0.142, 14, 7, 0, TAU, 0, Math.PI * 0.6); hairG.rotateX(-0.42);
  const longG = merged([hairG, placed(new THREE.CylinderGeometry(0.136, 0.116, 0.22, 12, 1, false), { p: [0, -0.1, -0.07], s: [1, 1, 0.55] })]);      // a closed slab: an open tube showed a ring from above      // hair to the shoulders: the cap and a curtain behind
  const armG = merged([placed(new THREE.CylinderGeometry(0.046, 0.038, 0.46, 7), { p: [0, -0.23, 0] })]);
  const handG = new THREE.SphereGeometry(0.05, 8, 6); handG.translate(0, -0.5, 0);
  const legG = merged([placed(new THREE.CylinderGeometry(0.062, 0.05, 0.74, 7), { p: [0, -0.37, 0] }), placed(new THREE.BoxGeometry(0.1, 0.07, 0.2), { p: [0, -0.765, 0.04] })]);
  const sitG = merged([0.08, -0.08].flatMap(x => [placed(new THREE.CylinderGeometry(0.06, 0.052, 0.42, 7), { p: [x, 0, 0.2], r: [Math.PI / 2, 0, 0] }), placed(new THREE.CylinderGeometry(0.052, 0.048, 0.42, 7), { p: [x, -0.2, 0.41] }), placed(new THREE.BoxGeometry(0.1, 0.07, 0.2), { p: [x, -0.43, 0.45] })]));
  // the cape hangs from the shoulder line: its top edge is the origin
  const capeG = (() => { const pos = [], idx = [], NX = 6, NY = 4; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX - 0.5, v = j / NY, wd = lerp(0.3, 0.46, v); pos.push(u * wd, -v * 0.5, -0.1 * Math.cos(u * Math.PI) - 0.02 - 0.03 * v); } for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c, a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed(); })();
  capeG.computeVertexNormals();
  const orbG = new THREE.IcosahedronGeometry(0.085, 1); orbG.translate(0, -0.56, 0);
  const B = [0.0, 0.3, 0.55];
  const plain = () => toonMat({ color: '#ffffff', bands: B, rim, rimColor: '#FFF0CF' });
  const parts = {};
  const inst = (name, geo, mat, count, { hull = true, cast = shadow } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); parts[name] = [m];
    if (outline && hull) { addOutline(new THREE.Mesh(geo), outline); const o = new THREE.InstancedMesh(geo, outlineMat(outline), count); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; o.userData.outline = true; group.add(o); parts[name].push(o); }
    return m;
  };
  const torso = inst('torso', torsoG, toonMat({ map: blazerTex(), bands: B, rim, rimColor: '#FFF0CF' }), n), head = inst('head', headG, toonMat({ map: facesTex(), bands: B, rim, rimColor: '#FFF0CF' }), n),
    hair = inst('hair', hairG, plain(), n), long = inst('long', longG, plain(), n), arms = inst('arms', armG, plain(), n * 2), hands = inst('hands', handG, plain(), n * 2, { hull: false }),
    legs = inst('legs', legG, plain(), n * 2), sit = inst('sit', sitG, plain(), n), cape = inst('cape', capeG, toonMat({ color: '#ffffff', bands: B, side: THREE.DoubleSide }), n, { hull: false });
  const orbM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const orbs = new THREE.InstancedMesh(orbG, orbM, n * 2); orbs.frustumCulled = false; orbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); orbs.renderOrder = 6; group.add(orbs); parts.orbs = [orbs];
  const people = [], NAVY = '#22386E', GREYS = ['#4A4F66', '#3A3F56', '#5A5F78', '#2D3142'];
  for (let i = 0; i < n; i++) {
    const p = { i, ph: r(), k: rr(r, 0.5, 1), s: rr(r, 0.92, 1.1), tall: rr(r, 0.95, 1.06), long: r() < 0.42, power: POWERS[Math.floor(r() * POWERS.length)] };
    people.push(p);
    head.setColorAt(i, _col.set(SKIN[Math.floor(r() * SKIN.length)])); const skin = _col.clone();
    _col.set(HAIR[Math.floor(r() * HAIR.length)]); hair.setColorAt(i, _col); long.setColorAt(i, _col); torso.setColorAt(i, _col.set('#ffffff'));
    arms.setColorAt(i * 2, _col.set(NAVY)); arms.setColorAt(i * 2 + 1, _col); hands.setColorAt(i * 2, skin); hands.setColorAt(i * 2 + 1, skin);
    _col.set(GREYS[Math.floor(r() * GREYS.length)]); legs.setColorAt(i * 2, _col); legs.setColorAt(i * 2 + 1, _col); sit.setColorAt(i, _col);
    cape.setColorAt(i, _col.set(p.power.cape)); _col.setRGB(...p.power.glow); orbs.setColorAt(i * 2, _col); orbs.setColorAt(i * 2 + 1, _col);
  }
  for (const m of [torso, head, hair, long, arms, hands, legs, sit, cape, orbs]) m.instanceColor.needsUpdate = true;
  let count = n;
  const setCount = k => { count = Math.min(n, k); for (const name of Object.keys(parts)) for (const m of parts[name]) m.count = ['arms', 'hands', 'legs', 'orbs'].includes(name) ? count * 2 : count; };
  const O = blank(), fresh = blank(), ARM = ['armL', 'armR'], LEG = ['legL', 'legR'], ORB = ['orbL', 'orbR'];
  // act(p, t, o): fill the pose o (a `blank()` already reset) for person p; o.on = false hides him
  function update(t, act) {
    for (let i = 0; i < count; i++) {
      const p = people[i]; Object.assign(O, fresh); O.armL = [0.05, 0.1]; O.armR = [0.05, 0.1]; O.head = [0, 0];
      act(p, t, O);
      if (!O.on) { for (const m of [torso, head, hair, long, sit, cape]) m.setMatrixAt(i, _zero); for (const m of [arms, hands, legs, orbs]) { m.setMatrixAt(i * 2, _zero); m.setMatrixAt(i * 2 + 1, _zero); } continue; }
      const sc = p.s;
      _root.makeRotationY(O.rot).scale(_v.set(sc, sc * p.tall * O.squash, sc)).setPosition(O.x, O.y, O.z);
      // the whole body tips about the hip (pitch: forwards +), then the trunk leans on its own
      const hipM = _a.copy(_root).multiply(_b.makeTranslation(0, O.hip, 0)).multiply(_b.makeRotationX(O.pitch)).multiply(_b.makeRotationZ(O.roll)).clone();
      _torso.copy(hipM).multiply(_b.makeRotationX(O.lean));
      torso.setMatrixAt(i, _torso);
      const fy = Math.PI / 2 - TAU * (0.125 + 0.25 * O.face);
      _a.copy(_torso).multiply(_b.makeTranslation(0, 0.69, 0)).multiply(_b.makeRotationY(O.head[0])).multiply(_b.makeRotationX(O.head[1]));
      hair.setMatrixAt(i, p.long ? _zero : _a); long.setMatrixAt(i, p.long ? _a : _zero);
      head.setMatrixAt(i, _a.multiply(_b.makeRotationY(fy)));
      for (let s = 0; s < 2; s++) {
        const sg = s ? -1 : 1, [up, out] = O[ARM[s]];
        _a.copy(_torso).multiply(_b.makeTranslation(sg * 0.178, 0.47, 0)).multiply(_b.makeRotationZ(sg * out)).multiply(_b.makeRotationX(-up));
        arms.setMatrixAt(i * 2 + s, _a); hands.setMatrixAt(i * 2 + s, _a);
        const ok = O[ORB[s]]; if (ok > 0.01) { const fl = 1 + 0.18 * Math.sin(t * 23 + p.ph * 50 + s * 2); orbs.setMatrixAt(i * 2 + s, _a.multiply(_b.makeScale(ok * fl, ok * fl, ok * fl))); } else orbs.setMatrixAt(i * 2 + s, _zero);
        legs.setMatrixAt(i * 2 + s, O.sit ? _zero : _a.copy(hipM).multiply(_b.makeTranslation(sg * 0.078, 0, 0)).multiply(_b.makeRotationX(-O[LEG[s]])));
      }
      sit.setMatrixAt(i, O.sit ? hipM : _zero);
      cape.setMatrixAt(i, _a.copy(_torso).multiply(_b.makeTranslation(0, 0.5, -0.02)).multiply(_b.makeRotationX(-O.cape * 1.25)));
    }
    for (const name of Object.keys(parts)) parts[name][0].instanceMatrix.needsUpdate = true;
  }
  setCount(n);
  return { group, people, update, setCount, get count() { return count; } };
}
