// The cast, built from code: Theo (the hero, "you"), Brick (the rival) and a seated crowd.
// Theo follows the Miko rule: the simplest and brightest shape in the frame, a ball head with a drawn face.
// Brick is the opposite: realistic proportions, sculpted head, muscles, hatching in the shadows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, toonMesh, shadeOf, setLayer } from './toon.js';
import { limb, lathe, rbox, mitten, capGeo } from './geo.js';
import { Puppet } from './rig.js';
import { Face } from './face.js';
import { rng, lerp } from './util.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return t;
}

function shoe(o) {
  // sneaker pointing +Z from the ankle; sole at y = -ankleY
  const g = new THREE.Group();
  const L = o.len, Wd = o.w, a = o.ankleY;
  const upper = toonMesh(rbox(Wd, a * 1.15, L * 0.92, 0.035), o.upper, { outline: 0.008, rim: 0.3 });
  upper.position.set(0, -a * 0.4, L * 0.28);
  const toe = toonMesh(new THREE.SphereGeometry(Wd * 0.52, 16, 12), o.upper, { outline: 0.008 });
  toe.scale.set(1, 0.62, 1.05); toe.position.set(0, -a * 0.62, L * 0.62);
  const sole = toonMesh(rbox(Wd * 1.08, a * 0.32, L * 1.05, 0.02), o.sole, { outline: 0.008 });
  sole.position.set(0, -a + a * 0.16, L * 0.3);
  const collar = toonMesh(new THREE.CylinderGeometry(Wd * 0.48, Wd * 0.52, a * 0.5, 16), o.upper, { outline: 0.007 });
  collar.position.set(0, -a * 0.05, 0.0);
  g.add(upper, toe, sole, collar);
  if (o.stripe) {
    const st = toonMesh(rbox(Wd * 1.03, a * 0.16, L * 0.5, 0.01), o.stripe, { outline: false });
    st.position.set(0, -a * 0.5, L * 0.22); g.add(st);
  }
  return g;
}

// ------------------------------------------------------------------------------------------------ Theo
export function buildTheo() {
  const R = 0.175;
  const spec = { hipY: 0.84, spineY: 0.04, chestY: 0.2, neckY: 0.205, headY: 0.025, shoulder: [0.17, 0.17, -0.01], hip: [0.085, -0.02, 0],
    upper: 0.26, fore: 0.24, thigh: 0.41, shin: 0.38, ankleY: 0.07 };
  const pup = new Puppet(spec);
  const SKIN = '#F6E9DF', RED = '#D8343A', REDD = '#A9222C', DENIM = '#3B4A6B', WHITE = '#F4F1EA';

  // head + drawn face
  const face = new Face('theo', 512);
  const headMat = toon(SKIN, { face: face.tex, faceRect: [0, -0.01, R * 0.98, R * 0.98], rim: 0.45, soft: 0.05, shade: '#B8A6B9' });
  const head = toonMesh(new THREE.SphereGeometry(R, 48, 36), headMat, { outline: 0.016, maxPx: 9 });
  head.position.y = R * 0.95;
  pup.head.add(head);
  // messy black hair: a cap with a jagged fringe plus spiky clumps
  const HAIR = '#231D2B';
  const fringe = th => {
    const front = Math.cos(th);           // 1 at the front
    const zig = Math.abs(((th * 7.0 / Math.PI) % 2 + 2) % 2 - 1);  // zigzag 0..1
    return front > 0.35 ? 0.98 + 0.18 * zig - 0.25 * (front - 0.35) : lerp(1.55, 1.2, Math.max(0, front + 0.3)) + 0.12 * zig;
  };
  const cap = toonMesh(capGeo(R * 1.07, fringe), HAIR, { outline: 0.014, maxPx: 8, spec: 0.22, specSize: 0.93, rim: 0.3 });
  cap.position.copy(head.position).add(new THREE.Vector3(0, 0.012, -0.006));
  pup.head.add(cap);
  const r0 = rng(7);
  const spikes = [
    [0.0, 1.0, 0.25, 0.9], [0.5, 0.95, 0.3, 0.75], [-0.55, 0.92, 0.2, 0.8], [1.1, 0.75, -0.1, 0.7], [-1.15, 0.72, -0.05, 0.7],
    [0.2, 0.55, -0.7, 0.85], [-0.35, 0.6, -0.75, 0.8], [0.85, 0.35, -0.65, 0.65], [-0.9, 0.3, -0.6, 0.7], [0.15, 1.05, -0.2, 0.95],
    [0.3, 0.88, 0.62, 0.62], [-0.25, 0.85, 0.66, 0.6],
  ];
  pup.spikes = [];
  for (const [ax, ay, az, len] of spikes) {
    const dir = new THREE.Vector3(ax, ay, az).normalize();
    const g = new THREE.ConeGeometry(0.045 + r0() * 0.015, 0.13 * len + 0.04, 10);
    g.translate(0, 0.065 * len, 0);
    const m = toonMesh(g, HAIR, { outline: 0.012, maxPx: 7, rim: 0.3 });
    m.position.copy(head.position).addScaledVector(dir, R * 0.95);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().add(new THREE.Vector3(0, 0.6, 0)).normalize());
    m.rotateZ((r0() - 0.5) * 0.5); m.rotateX((r0() - 0.5) * 0.4);
    m.userData.q0 = m.quaternion.clone(); m.userData.ph = r0() * 6.28;
    pup.head.add(m); pup.spikes.push(m);
  }
  // neck
  const neck = toonMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 16), SKIN, { outline: 0.01 });
  neck.position.y = 0.04; pup.neck.add(neck);

  // hoodie torso (seam at the back): red with a white band across the chest and a kangaroo pocket
  const hoodTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    // v runs bottom (hem) -> top (neck); canvas y is flipped
    const band = (v0, v1, col) => { g.fillStyle = col; g.fillRect(0, h * (1 - v1), w, h * (v1 - v0)); };
    band(0.0, 0.07, '#C8C1C1');                                  // ribbed hem (tinted later by the red base)
    // white stripe across the chest (multiplied with red base -> we draw it as a separate mesh instead)
    g.fillStyle = 'rgba(80,0,10,0.28)';                          // pocket shadow at the front (u = 0.5)
    g.beginPath(); g.roundRect(w * 0.4, h * (1 - 0.42), w * 0.2, h * 0.3, 18); g.fill();
    g.strokeStyle = 'rgba(255,230,230,0.5)'; g.setLineDash([10, 8]); g.lineWidth = 4;
    g.beginPath(); g.roundRect(w * 0.405, h * (1 - 0.415), w * 0.19, h * 0.29, 16); g.stroke();
  });
  const torsoRings = [[-0.1, 0.0], [-0.1, 0.15], [-0.05, 0.158], [0.05, 0.15], [0.15, 0.152], [0.25, 0.168], [0.33, 0.176], [0.38, 0.165], [0.42, 0.12], [0.44, 0.07], [0.445, 0.0]];
  const torsoGeo = lathe(torsoRings, { sz: 0.66, seg: 36 });
  torsoGeo.rotateY(Math.PI);
  const torso = toonMesh(torsoGeo, toon(RED, { map: hoodTex, rim: 0.4, shade: '#7E1F3A' }), { outline: 0.012 });
  torso.position.y = -0.22; pup.chest.add(torso);
  // white stripe: a slightly larger band of the same lathe between two heights
  const stripeGeo = lathe([[0.22, 0.17], [0.225, 0.172], [0.3, 0.181], [0.305, 0.178]], { sz: 0.668, seg: 36 });
  const stripe = toonMesh(stripeGeo, WHITE, { outline: false, rim: 0.4, shade: '#A79FB4' });
  stripe.position.y = -0.22; pup.chest.add(stripe);
  // bunched hood behind the neck + drawstrings
  const hood = toonMesh(new THREE.TorusGeometry(0.085, 0.045, 12, 24, Math.PI * 1.35), RED, { outline: 0.011, shade: '#7E1F3A' });
  hood.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI * 1.17); hood.position.set(0, 0.2, -0.035); hood.scale.set(1.25, 1, 1);
  pup.chest.add(hood); pup.hood = hood;
  for (const sx of [-1, 1]) {
    const st = toonMesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.09, 6), WHITE, { outline: 0.003 });
    st.position.set(sx * 0.035, 0.155, 0.1); st.rotation.x = 0.35; pup.chest.add(st);
    const tip = toonMesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.02, 6), '#CFC8BE', { outline: 0.003 });
    tip.position.set(sx * 0.035, 0.105, 0.118); tip.rotation.x = 0.35; pup.chest.add(tip);
  }
  // pelvis (jeans)
  const pelvis = toonMesh(lathe([[-0.12, 0.0], [-0.11, 0.085], [-0.05, 0.125], [0.04, 0.13], [0.07, 0.12], [0.08, 0.0]], { sz: 0.62 }), DENIM, { outline: 0.01 });
  pup.hips.add(pelvis);

  // arms: red sleeves, ribbed cuffs, mitten hands
  for (const k of ['R', 'L']) {
    const side = k === 'R' ? 1 : -1;
    pup.seg['upper' + k].add(toonMesh(limb(0.06, 0.052, spec.upper, { seg: 18 }), RED, { outline: 0.011, shade: '#7E1F3A' }));
    const fore = toonMesh(limb(0.052, 0.047, spec.fore, { seg: 18 }), RED, { outline: 0.011, shade: '#7E1F3A' });
    pup.seg['fore' + k].add(fore);
    const cuff = toonMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.045, 16), REDD, { outline: 0.008 });
    cuff.position.y = -spec.fore + 0.01; pup.seg['fore' + k].add(cuff);
    const [palm, thumb] = mitten(1.0, side);
    pup.seg['hand' + k].add(toonMesh(palm, SKIN, { outline: 0.009, shade: '#B8A6B9' }), toonMesh(thumb, SKIN, { outline: 0.008, shade: '#B8A6B9' }));
    // legs: jeans + old white sneakers
    pup.seg['thigh' + k].add(toonMesh(limb(0.078, 0.062, spec.thigh, { seg: 18 }), DENIM, { outline: 0.011 }));
    pup.seg['shin' + k].add(toonMesh(limb(0.06, 0.056, spec.shin, { seg: 18 }), DENIM, { outline: 0.011 }));
    const hem = toonMesh(new THREE.CylinderGeometry(0.062, 0.066, 0.05, 16), '#33405E', { outline: 0.008 });
    hem.position.y = -spec.shin + 0.035; pup.seg['shin' + k].add(hem);
    pup.seg['foot' + k].add(shoe({ len: 0.26, w: 0.105, ankleY: spec.ankleY, upper: '#F1EDE4', sole: '#D9D0C2', stripe: '#C9C0B2' }));
  }
  pup.face = face;
  pup.headMesh = head;
  setLayer(pup.root, 2);
  return pup;
}

// ------------------------------------------------------------------------------------------------ Brick
export function buildBrick() {
  const spec = { hipY: 1.0, spineY: 0.06, chestY: 0.24, neckY: 0.24, headY: 0.05, shoulder: [0.235, 0.21, -0.01], hip: [0.11, -0.03, 0],
    upper: 0.32, fore: 0.29, thigh: 0.48, shin: 0.455, ankleY: 0.075 };
  const pup = new Puppet(spec);
  const SKIN = '#E0A57E', SKINSH = '#9A6260', NAVY = '#24376F', NAVYSH = '#141B3D', GOLD = '#E9B43C';

  // sculpted head: square jaw, brow ridge, flat-ish top, then nose and ears
  const hg = new THREE.SphereGeometry(0.118, 64, 48);
  const p = hg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let { x, y, z } = v;
    y *= 1.13; z *= 1.06;
    const low = THREE.MathUtils.smoothstep(-y, 0.0, 0.11);          // 0 above the cheeks -> 1 at the chin
    x *= 1 + 0.24 * low - 0.08 * THREE.MathUtils.smoothstep(y, 0.05, 0.13);
    if (z > 0) z *= 1 + 0.06 * low;
    if (y < -0.09) { y = -0.09 + (y + 0.09) * 0.7; }                 // flatter chin
    if (y > 0.1) y = 0.1 + (y - 0.1) * 0.75;                          // flatter crown (buzz cut)
    const brow = Math.exp(-((y - 0.032) ** 2) / 0.00025) * THREE.MathUtils.smoothstep(z, 0.06, 0.11);
    z += brow * 0.008;
    const cheek = Math.exp(-((y + 0.02) ** 2) / 0.0012) * Math.exp(-((Math.abs(x) - 0.06) ** 2) / 0.0012) * THREE.MathUtils.smoothstep(z, 0.03, 0.1);
    z += cheek * 0.006;
    p.setXYZ(i, x, y, z);
  }
  hg.computeVertexNormals();
  const face = new Face('brick', 512);
  const headMat = toon(SKIN, { shade: SKINSH, face: face.tex, faceRect: [0, -0.022, 0.116, 0.152], rim: 0.5, soft: 0.035,
    hair: [0.062, 0.012, -0.075, 1], hairCol: '#3E2A20', stubble: [0.7, -0.05], stubbleCol: '#6A4A3E', hatch: 0.8, hatchFreq: 230 });
  const head = toonMesh(hg, headMat, { outline: 0.008, maxPx: 7 });
  head.position.y = 0.125; pup.head.add(head);
  const nose = toonMesh(new THREE.SphereGeometry(0.03, 20, 16), toon(SKIN, { shade: SKINSH, rim: 0.3 }), { outline: 0.0045, maxPx: 4 });
  nose.scale.set(0.5, 0.82, 0.55); nose.position.set(0, 0.1, 0.121); nose.rotation.x = -0.2;
  pup.head.add(nose);
  for (const sx of [-1, 1]) {
    const ear = toonMesh(new THREE.SphereGeometry(0.03, 16, 12), toon(SKIN, { shade: SKINSH }), { outline: 0.005 });
    ear.scale.set(0.4, 1.0, 0.75); ear.position.set(sx * 0.128, 0.122, 0.0); ear.rotation.y = sx * 0.3;
    pup.head.add(ear);
  }
  const bneck = toonMesh(new THREE.CylinderGeometry(0.068, 0.085, 0.16, 20), toon(SKIN, { shade: SKINSH, hatch: 0.6, hatchFreq: 230 }), { outline: 0.008 });
  bneck.position.set(0, 0.03, -0.005); pup.neck.add(bneck);

  // jersey torso: V-taper, gold trim, number on the front
  const jerseyTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#FFFFFF';
    g.font = '230px Anton, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 16; g.strokeStyle = '#E9B43C'; g.fillStyle = '#E9B43C';
    g.save(); g.translate(w * 0.5, h * 0.42); g.scale(0.7, 1); g.fillText('1', 0, 0); g.restore();
    g.font = '54px Anton, sans-serif';
    g.save(); g.translate(w * 0.5, h * 0.17); g.scale(0.8, 1); g.fillStyle = '#E9B43C'; g.fillText('HARBOR HILL', 0, 0); g.restore();
    // hem stripe
    g.fillStyle = '#E9B43C'; g.fillRect(0, h * 0.9, w, h * 0.04);
  });
  const jRings = [[-0.16, 0.0], [-0.16, 0.185], [-0.08, 0.19], [0.02, 0.2], [0.12, 0.225], [0.2, 0.25], [0.27, 0.255], [0.33, 0.235], [0.38, 0.17], [0.4, 0.09], [0.405, 0.0]];
  const jGeo = lathe(jRings, { sz: 0.6, seg: 40 }); jGeo.rotateY(Math.PI);
  const jersey = toonMesh(jGeo, toon(NAVY, { shade: NAVYSH, map: jerseyTex, rim: 0.45, hatch: 0.5, hatchFreq: 120 }), { outline: 0.01 });
  jersey.position.y = -0.2; pup.chest.add(jersey);
  // trapezius + deltoids (skin)
  const traps = toonMesh(lathe([[0.0, 0.0], [0.0, 0.2], [0.05, 0.17], [0.1, 0.09], [0.12, 0.0]], { sz: 0.5 }), toon(SKIN, { shade: SKINSH, hatch: 0.6, hatchFreq: 230 }), { outline: 0.008 });
  traps.position.y = 0.12; pup.chest.add(traps);
  for (const s of ['R', 'L']) {
    const delt = toonMesh(new THREE.SphereGeometry(0.07, 24, 18), toon(SKIN, { shade: SKINSH, hatch: 0.6, hatchFreq: 230 }), { outline: 0.008 });
    delt.scale.set(0.95, 1.05, 0.9); delt.position.set((s === 'R' ? -1 : 1) * 0.01, -0.01, 0);
    pup.anchor['sh' + s].add(delt);
    // gold trim ring around the armhole
    const trim = toonMesh(new THREE.TorusGeometry(0.088, 0.012, 8, 24), GOLD, { outline: 0.004 });
    trim.rotation.y = Math.PI / 2; trim.position.set((s === 'R' ? 1 : -1) * 0.02, -0.03, 0); pup.anchor['sh' + s].add(trim);
  }
  // neck trim
  const ntrim = toonMesh(new THREE.TorusGeometry(0.1, 0.013, 8, 28), GOLD, { outline: 0.004 });
  ntrim.rotation.x = Math.PI / 2 - 0.25; ntrim.scale.set(1.0, 0.75, 1); ntrim.position.set(0, 0.185, 0.01); pup.chest.add(ntrim);
  // shorts
  const shorts = toonMesh(lathe([[-0.2, 0.0], [-0.19, 0.17], [-0.1, 0.205], [0.04, 0.2], [0.09, 0.18], [0.11, 0.0]], { sz: 0.7 }), toon(NAVY, { shade: NAVYSH }), { outline: 0.01 });
  pup.hips.add(shorts);
  for (const k of ['R', 'L']) {
    const side = k === 'R' ? 1 : -1;
    pup.seg['upper' + k].add(toonMesh(limb(0.072, 0.056, spec.upper, { bulge: 0.18, at: 0.45, width: 0.4, seg: 20 }), toon(SKIN, { shade: SKINSH, hatch: 0.6, hatchFreq: 230 }), { outline: 0.009 }));
    pup.seg['fore' + k].add(toonMesh(limb(0.06, 0.042, spec.fore, { bulge: 0.14, at: 0.25, width: 0.35, seg: 20 }), toon(SKIN, { shade: SKINSH, hatch: 0.6, hatchFreq: 230 }), { outline: 0.009 }));
    const band = toonMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 18), '#F2EFE8', { outline: 0.006 });
    band.position.y = -spec.fore + 0.04; pup.seg['fore' + k].add(band);
    const [palm, thumb] = mitten(1.32, side);
    pup.seg['hand' + k].add(toonMesh(palm, toon(SKIN, { shade: SKINSH }), { outline: 0.008 }), toonMesh(thumb, toon(SKIN, { shade: SKINSH }), { outline: 0.007 }));
    pup.seg['thigh' + k].add(toonMesh(limb(0.105, 0.075, spec.thigh, { bulge: 0.08, at: 0.4, seg: 20 }), toon(SKIN, { shade: SKINSH, hatch: 0.5, hatchFreq: 230 }), { outline: 0.009 }));
    const leg = toonMesh(limb(0.118, 0.1, spec.thigh * 0.5, { seg: 20 }), toon(NAVY, { shade: NAVYSH }), { outline: 0.009 });
    pup.seg['thigh' + k].add(leg);
    const stripeL = toonMesh(rbox(0.02, spec.thigh * 0.46, 0.05, 0.008), GOLD, { outline: false });
    stripeL.position.set(-side * 0.112, -spec.thigh * 0.24, 0); pup.seg['thigh' + k].add(stripeL);
    pup.seg['shin' + k].add(toonMesh(limb(0.072, 0.05, spec.shin, { bulge: 0.16, at: 0.25, seg: 20 }), toon(SKIN, { shade: SKINSH, hatch: 0.5, hatchFreq: 230 }), { outline: 0.009 }));
    const sock = toonMesh(limb(0.06, 0.056, 0.13, { seg: 16 }), '#F2EFE8', { outline: 0.008 });
    sock.position.y = -spec.shin + 0.13; pup.seg['shin' + k].add(sock);
    pup.seg['foot' + k].add(shoe({ len: 0.3, w: 0.12, ankleY: spec.ankleY, upper: '#2A2B33', sole: '#EDE8DE', stripe: GOLD }));
  }
  pup.face = face;
  pup.headMesh = head;
  setLayer(pup.root, 2);
  return pup;
}

// ------------------------------------------------------------------------------------------------ crowd
// Seated students on the bleachers, merged into one mesh with vertex colours. A per-vertex sway attribute lets the
// vertex shader rock each person a little (phase, amount, pivot height), so the stands breathe without CPU work.
export function buildCrowd(seats, seed = 3) {
  const r = rng(seed);
  const SK = ['#F1D3BC', '#E0B08C', '#C68B63', '#9B6446', '#6E4330', '#F6E0CF'];
  const SH = ['#E25A4A', '#F2C14E', '#4C7FC0', '#3E9B7A', '#EDEAE2', '#8E5BB5', '#F08A3C', '#2F3B57', '#D9475F', '#7FB4D9', '#B9D36A'];
  const HR = ['#2A2026', '#5A3A28', '#8A5A33', '#C9A060', '#1F1A1F', '#6E3B2A'];
  const PANTS = ['#2F3B57', '#3D4A66', '#5B5F6B', '#2A2A30', '#6B5640'];
  const parts = [];
  const add = (geo, col, m, sway) => {
    geo = geo.index ? geo.toNonIndexed() : geo;
    geo.applyMatrix4(m);
    const n = geo.attributes.position.count, c = new THREE.Color(col);
    const ca = new Float32Array(n * 3), sa = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { ca.set([c.r, c.g, c.b], i * 3); sa.set(sway, i * 4); }
    geo.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    geo.setAttribute('aSway', new THREE.BufferAttribute(sa, 4));
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color', 'aSway'].includes(k)) geo.deleteAttribute(k);
    parts.push(geo);
  };
  const M = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(sx, sy, sz));
  const people = [];
  for (const s of seats) {
    const sk = SK[Math.floor(r() * SK.length)], sh = s.shirt || SH[Math.floor(r() * SH.length)], hr = s.hair || HR[Math.floor(r() * HR.length)], pa = PANTS[Math.floor(r() * PANTS.length)];
    const sc = 0.92 + r() * 0.16, ry = s.ry + (r() - 0.5) * 0.5;
    const sway = [r() * 6.28, 0.03 + r() * 0.05, s.y, 0.7 + r() * 0.8];
    const rot = new THREE.Matrix4().makeRotationY(ry), base = new THREE.Matrix4().makeTranslation(s.x, s.y, s.z).multiply(rot).multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
    const loc = (m) => base.clone().multiply(m);
    // torso (sitting), head, hair, thighs forward, shins down, arms on knees or raised
    add(new THREE.CapsuleGeometry(0.15, 0.26, 4, 10), sh, loc(M(0, 0.33, -0.02, 0, 1, 1, 0.7)), sway);
    add(new THREE.SphereGeometry(0.115, 14, 10), sk, loc(M(0, 0.72, 0.0)), sway);
    const hairStyle = r();
    if (hairStyle < 0.75) add(new THREE.SphereGeometry(0.122, 14, 8, 0, Math.PI * 2, 0, Math.PI * (0.45 + r() * 0.15)), hr, loc(M(0, 0.735, -0.01, 0, 1, 1, 1, -0.25)), sway);
    if (hairStyle > 0.6) add(new THREE.CapsuleGeometry(0.06, 0.2, 3, 8), hr, loc(M(0, 0.62, -0.09, 0, 1.4, 1, 0.8)), sway);
    for (const sx of [-1, 1]) {
      add(new THREE.CapsuleGeometry(0.065, 0.3, 3, 8), pa, loc(M(sx * 0.09, 0.1, 0.16, 0, 1, 1, 1, Math.PI / 2)), sway);
      add(new THREE.CapsuleGeometry(0.055, 0.32, 3, 8), pa, loc(M(sx * 0.09, -0.12, 0.34)), sway);
      add(new THREE.SphereGeometry(0.06, 8, 6), '#EDEAE2', loc(M(sx * 0.09, -0.32, 0.38, 0, 1, 0.6, 1.6)), sway);
      const up = s.cheer && sx > 0;
      if (up) add(new THREE.CapsuleGeometry(0.045, 0.42, 3, 8), sh, loc(M(sx * 0.2, 0.75, 0.02, 0, 1, 1, 1, 0.1)), sway);
      else add(new THREE.CapsuleGeometry(0.045, 0.34, 3, 8), sh, loc(M(sx * 0.19, 0.3, 0.12, 0, 1, 1, 1, -0.6)), sway);
    }
    // two dots for eyes (faces at this distance are just a hint)
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.014, 6, 4), '#1A1620', loc(M(sx * 0.04, 0.73, 0.105)), sway);
    people.push({ ...s, sk, sh });
  }
  const geo = mergeGeometries(parts);
  return { geo, people };
}
