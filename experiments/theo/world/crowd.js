// A crowd of simple people for the backgrounds: bleachers, a cafeteria, a school yard. Hundreds of them cost six draw
// calls, because every body part is one instanced mesh. They sit or stand, breathe, turn their heads to a point, cheer
// with their arms up, rock with laughter and eat. Every frame is a pure function of time.
//   const cr = makeCrowd(300, { seed: 4 }); scene.add(cr.group);
//   cr.layout([{ x, y, z, rot, sit }, ...]);                       // who sits or stands where; the rest are hidden
//   cr.layout([{ x, z, rot, walk: 1.2, range: 30 }]);              // a walker: metres per second along the way it faces
//   cr.update(t, { cheer: 0..1 | p => 0..1, laugh, look: Vector3, lookK, eat, aim (phones up), freeze: time to hold,
//                  face: 'idle' | 'laugh' | 'shock' | 'cheer' });
import * as THREE from 'three';
import { toonMat, outlineMat, addOutline } from '../engine/toon.js';
import { canvasTex, srand, rr, clamp, lerp, TAU } from '../engine/util.js';
import { merged, placed, rbox } from '../engine/geo.js';

const SKIN = ['#F5D3B5', '#ECC09A', '#DDA780', '#BE855C', '#95603F', '#F8DEC8', '#D9A27A'];
const HAIR = ['#1E1A22', '#3A2A1E', '#6B4A2A', '#B88A4A', '#8A3A22', '#2A2A3A', '#D8C08A', '#141218'];
const SHIRT = ['#E8533A', '#3B7DD8', '#F2C230', '#3E8A4E', '#F4F1EC', '#8A5BD0', '#F28A1E', '#2FB6B0', '#E86A9A', '#5A6078', '#1F3F6E', '#C7382E', '#7AC25A', '#F4F1EC'];
const PACK = ['#D9362F', '#2A4FA8', '#23262F', '#3E8A4E', '#F2C230', '#7A3FB0', '#F28A1E', '#2FB6B0', '#5A6078'];
const PANTS = ['#2D3142', '#4A4F66', '#3A5A8A', '#6A5A4A', '#23262F', '#7A8AA6'];
const INK = '#1B1524';

function faceTex(kind) {      // the face is drawn where the sphere's u = 0.25 (its +Z side); white is tinted by the skin colour
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const cx = w * 0.25, ey = h * 0.47, dx = 29, my = h * 0.63, happy = kind === 'laugh' || kind === 'cheer';
    g.fillStyle = 'rgba(240,110,100,0.3)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 50, ey + 22, 15, 9, 0, 0, TAU); g.fill(); }
    g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = cx + s * dx;
      if (happy) { g.lineWidth = 6; g.beginPath(); g.arc(x, ey + 7, 11, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
      else if (kind === 'shock') { g.beginPath(); g.arc(x, ey, 10, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 3, ey - 3, 3, 0, TAU); g.fill(); g.fillStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12, ey - 24); g.lineTo(x + 12, ey - 27 + s * 3); g.stroke(); }
      else { g.beginPath(); g.ellipse(x, ey, 6.5, 9, 0, 0, TAU); g.fill(); }
    }
    if (happy) { g.fillStyle = '#8A2E2E'; g.beginPath(); g.arc(cx, my - 8, kind === 'cheer' ? 19 : 16, 0, Math.PI); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke(); }
    else if (kind === 'shock') { g.fillStyle = '#5A2A2A'; g.beginPath(); g.ellipse(cx, my, 8, 11, 0, 0, TAU); g.fill(); }
    else { g.lineWidth = 5; g.beginPath(); g.arc(cx, my - 14, 14, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
  }, { aniso: 4 });
}

const M = () => new THREE.Matrix4();
const _root = M(), _torso = M(), _a = M(), _b = M(), _zero = M().makeScale(0, 0, 0), _col = new THREE.Color();

export function makeCrowd(n, { seed = 1, outline = { w: 0.01, min: 1.3, max: 3.4 }, shadow = false, rim = 0 } = {}) {      // shadow: they cast shadows (out of doors); rim: a lit edge on the sun's side
  const group = new THREE.Group(), r = srand(seed);
  // person space: facing +Z; the torso's origin is the hip, the head's its centre, an arm hangs down from its origin
  const torsoG = new THREE.LatheGeometry([[0.001, 0], [0.135, 0], [0.155, 0.1], [0.148, 0.3], [0.168, 0.43], [0.13, 0.52], [0.06, 0.56], [0.001, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), 10); torsoG.scale(1, 1, 0.72);
  const headG = new THREE.SphereGeometry(0.128, 14, 10);
  const hairG = new THREE.SphereGeometry(0.137, 14, 6, 0, TAU, 0, Math.PI * 0.5); hairG.rotateX(-0.42);
  const armG = new THREE.CylinderGeometry(0.043, 0.036, 0.5, 7); armG.translate(0, -0.25, 0);
  const leg = (x, parts) => parts.map(([len, rot, p]) => placed(new THREE.CylinderGeometry(0.058, 0.05, len, 7), { p: [x + p[0], p[1], p[2]], r: [rot, 0, 0] }));
  const packG = rbox(0.27, 0.36, 0.15, 0.045); packG.translate(0, 0.3, -0.175);      // a school bag on the back of whoever has `pack` in the layout
  const standG = new THREE.CylinderGeometry(0.058, 0.05, 0.8, 7); standG.translate(0, -0.4, 0);      // one leg, hanging from the hip
  const sitG = merged([...leg(0.08, [[0.42, Math.PI / 2, [0, 0, 0.2]], [0.42, 0, [0, -0.2, 0.41]]]), ...leg(-0.08, [[0.42, Math.PI / 2, [0, 0, 0.2]], [0.42, 0, [0, -0.2, 0.41]]])]);
  const faces = { idle: faceTex('idle'), laugh: faceTex('laugh'), shock: faceTex('shock'), cheer: faceTex('cheer') };
  const B = [0.0, 0.3, 0.55];
  const headM = toonMat({ map: faces.idle, bands: B, rim, rimColor: '#FFF0CF' }), plain = () => toonMat({ color: '#ffffff', bands: B, rim, rimColor: '#FFF0CF' });
  const parts = {};
  const inst = (name, geo, mat, count) => {
    const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m); parts[name] = [m];
    if (outline) {      // the ink hull of every instance: the same matrices, drawn inside out
      addOutline(new THREE.Mesh(geo), outline);
      const o = new THREE.InstancedMesh(geo, outlineMat(outline), count); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; o.userData.outline = true; group.add(o); parts[name].push(o);
    }
    return m;
  };
  const torso = inst('torso', torsoG, plain(), n), head = inst('head', headG, headM, n), hair = inst('hair', hairG, plain(), n), arms = inst('arms', armG, plain(), n * 2),
    stand = inst('stand', standG, plain(), n * 2), sit = inst('sit', sitG, plain(), n), pack = inst('pack', packG, plain(), n), r2 = srand(seed + 101);
  const people = [];
  for (let i = 0; i < n; i++) {
    const p = { i, x: 0, y: 0, z: 0, rot: 0, sit: 0, on: false, s: rr(r, 0.9, 1.08), ph: r(), k: rr(r, 0.6, 1), tall: rr(r, 0.94, 1.06) };
    people.push(p);
    const shirt = SHIRT[Math.floor(r() * SHIRT.length)];
    head.setColorAt(i, _col.set(SKIN[Math.floor(r() * SKIN.length)])); const skin = _col.clone();
    hair.setColorAt(i, _col.set(HAIR[Math.floor(r() * HAIR.length)])); torso.setColorAt(i, _col.set(shirt));
    const sleeve = r() < 0.55 ? _col.set(shirt) : skin; arms.setColorAt(i * 2, sleeve); arms.setColorAt(i * 2 + 1, sleeve);
    const pants = _col.set(PANTS[Math.floor(r() * PANTS.length)]); stand.setColorAt(i * 2, pants); stand.setColorAt(i * 2 + 1, pants); sit.setColorAt(i, pants); pack.setColorAt(i, _col.set(PACK[Math.floor(r2() * PACK.length)]));
  }
  let count = 0, face = 'idle';
  const setCount = k => { count = k; for (const name of Object.keys(parts)) for (const m of parts[name]) m.count = name === 'arms' || name === 'stand' ? k * 2 : k; };
  function layout(list) {
    list.slice(0, n).forEach((q, i) => Object.assign(people[i], { sit: 0, rot: 0, y: 0, walk: 0, range: 30, lean: 0, ground: null, pack: false }, q, { on: true }));
    setCount(Math.min(n, list.length));
  }
  const val = (v, p) => (typeof v === 'function' ? v(p) : v);
  // a jacket for some of them (a team's table): tint([3, 4, 9], '#E8E0CC')
  function tint(list, shirt, sleeve = shirt) { for (const i of list) { torso.setColorAt(i, _col.set(shirt)); arms.setColorAt(i * 2, _col.set(sleeve)); arms.setColorAt(i * 2 + 1, _col); } torso.instanceColor.needsUpdate = true; arms.instanceColor.needsUpdate = true; }
  function update(t, { cheer = 0, laugh = 0, look = null, lookK = 1, eat = 0, aim = 0, freeze = 0, face: f = 'idle' } = {}) {
    if (f !== face) { face = f; headM.map = faces[f]; }
    for (let i = 0; i < count; i++) {
      const p = people[i], ch = clamp(val(cheer, p)) * p.k, la = clamp(val(laugh, p)), w = (freeze ? freeze : t) * TAU;
      // walkers go back and forth along the way they face, `range` metres long; where it ends is the set's business to hide
      let px = p.x, pz = p.z, gait = 0;
      if (p.walk) { const L = p.range, d = (((p.walk * (freeze || t) + p.ph * L) % L) + L) % L - L / 2; px += Math.sin(p.rot) * d; pz += Math.cos(p.rot) * d; gait = Math.sin(w * 0.72 * p.walk + p.ph * 20); }
      const jump = ch * Math.abs(Math.sin(w * (1.5 + p.ph * 0.5) + p.ph * 9)) * 0.14 + (p.sit ? ch * 0.16 : 0);
      const hipY = (p.sit ? 0.07 : 0.8 * p.tall) + jump;
      _root.makeRotationY(p.rot).scale(_v.set(p.s, p.s, p.s)).setPosition(px, (p.ground ? p.ground(px, pz) : p.y) + Math.abs(gait) * 0.018, pz);
      const pitch = (p.sit ? 0.1 : 0.03) + p.lean + la * (0.16 * Math.sin(w * 4.6 + p.ph * 7) - 0.1) - ch * 0.08 + eat * 0.1, roll = Math.sin(w * 0.23 + p.ph * 20) * 0.035 + ch * Math.sin(w * 1.7 + p.ph * 5) * 0.08;
      _torso.copy(_root).multiply(_a.makeTranslation(0, hipY, 0)).multiply(_a.makeRotationX(pitch)).multiply(_a.makeRotationZ(roll));
      torso.setMatrixAt(i, _torso); pack.setMatrixAt(i, p.pack && !p.sit ? _torso : _zero);
      // head: towards the point everyone looks at, as far as a neck turns
      let yaw = Math.sin(w * 0.11 + p.ph * 30) * 0.25 * (1 - la), hp = -pitch * 0.7 - la * 0.22 - ch * 0.12;
      if (look) { const dx = look.x - px, dz = look.z - pz, a = Math.atan2(dx, dz) - p.rot, d = Math.atan2(Math.sin(a), Math.cos(a)), k = val(lookK, p); yaw = lerp(yaw, clamp(d, -1.25, 1.25), k); hp = lerp(hp, -pitch - clamp(Math.atan2(look.y - (p.y + hipY + 0.68), Math.hypot(dx, dz)), -0.5, 0.5), k); }
      _a.copy(_torso).multiply(_b.makeTranslation(0, 0.685, 0)).multiply(_b.makeRotationY(yaw)).multiply(_b.makeRotationX(hp));
      head.setMatrixAt(i, _a); hair.setMatrixAt(i, _a);
      for (let s = 0; s < 2; s++) {
        const sg = s ? -1 : 1, bite = eat && s === (p.ph > 0.5 ? 1 : 0) ? Math.max(0, Math.sin(w * (0.28 + p.ph * 0.2) + p.ph * 40)) ** 3 * eat : 0;
        const hold = s === (p.ph > 0.5 ? 0 : 1) && p.k < 0.6 + 0.4 * clamp(val(aim, p)) ? clamp(val(aim, p)) : 0;      // a phone held up
        const up = ch * (2.75 + 0.3 * Math.sin(w * 3.1 + p.ph * 11 + s * 2)) + la * 0.25 + bite * 1.9 + hold * 1.75 + (p.sit ? 0.5 : 0.05) + gait * (s ? -0.45 : 0.45), out = 0.1 + ch * 0.28 + bite * -0.2;
        _a.copy(_torso).multiply(_b.makeTranslation(sg * 0.172, 0.47, 0)).multiply(_b.makeRotationZ(sg * out)).multiply(_b.makeRotationX(-up));
        arms.setMatrixAt(i * 2 + s, _a);
      }
      _a.copy(_root).multiply(_b.makeTranslation(0, hipY, 0));
      sit.setMatrixAt(i, p.sit ? _a : _zero);
      for (let s = 0; s < 2; s++) stand.setMatrixAt(i * 2 + s, p.sit ? _zero : _b.copy(_a).multiply(_torso.makeTranslation(s ? -0.075 : 0.075, 0, 0)).multiply(_torso.makeRotationX(gait * (s ? 0.5 : -0.5))));
    }
    for (const name of Object.keys(parts)) parts[name][0].instanceMatrix.needsUpdate = true;
  }
  for (const m of [torso, head, hair, arms, stand, sit, pack]) m.instanceColor.needsUpdate = true;
  setCount(0);
  return { group, people, layout, update, tint, get count() { return count; } };
}
const _v = new THREE.Vector3();
