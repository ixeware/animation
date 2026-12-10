// Props of the series: the laundry ticket with its live print, the marks Theo's memory paints on the street,
// a puddle splash. Nothing is downloaded: every part is drawn or built here.
import * as THREE from 'three';
import { toonMat, addOutline, part } from '../engine/toon.js';
import { sculpt, tube, cyl } from '../engine/geo.js';
import { canvasTex, srand, rr, TAU, DEG, clamp, lerp, smooth } from '../engine/util.js';

const ORANGE = '#F28A1E', PAPER = '#F5DCCB', PRINT = '#2A2238', RED = '#C2392B', FORM = '#B0544A';
const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);

// ---- the ticket ---------------------------------------------------------------------------------------------------------
// Drawn in a 1600 x 1000 design space. Pre-printed form in red-brown; the dryer types the rest, row by row:
//   0 "001"   1 "THEO"   2 "1 SAVE SLOT"   3 SAY "SAVE" TO SAVE.   4 SAY "LOAD" TO RETURN.   5 the small print
const TYPED = [
  { x: 1392, y: 168, size: 74, runs: [['001', RED]] },
  { x: 724, y: 322, size: 80, runs: [['THEO', PRINT]] },
  { x: 318, y: 478, size: 136, bold: 2, runs: [['1 SAVE SLOT', PRINT]] },
  { x: 318, y: 598, size: 70, runs: [['SAY "', PRINT], ['SAVE', ORANGE, 1], ['" TO SAVE.', PRINT]] },
  { x: 318, y: 690, size: 70, runs: [['SAY "', PRINT], ['LOAD', ORANGE, 1], ['" TO RETURN.', PRINT]] },
  { x: 318, y: 778, size: 36, runs: [['A NEW SAVE ERASES THE OLD ONE. NO REFUNDS.', PRINT]] },
];
function drawTyped(g, row, rev, hot) {
  const total = row.runs.reduce((n, r) => n + r[0].length, 0), shown = Math.floor(clamp(rev) * total + 1e-6);
  if (shown <= 0) return;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  let x = row.x, k = 0;
  const r = srand(row.y);
  for (const [text, color, strong] of row.runs) {
    g.font = `${row.size}px Elite`;
    for (const ch of text) {
      if (k >= shown) return;
      const fresh = hot * clamp(1 - (shown - 1 - k) / 5) * (rev < 1 ? 1 : 0);        // the last few letters are still glowing
      const jy = rr(r, -1.6, 1.6), ja = rr(r, 0.82, 1);
      g.fillStyle = fresh > 0.02 ? `rgb(${Math.round(lerp(42, 255, fresh))},${Math.round(lerp(34, 150, fresh))},${Math.round(lerp(56, 40, fresh))})` : color;
      g.globalAlpha = ja;
      g.fillText(ch, x, row.y + jy);
      for (let b = 0; b < (row.bold || 0) + (strong ? 1 : 0); b++) g.fillText(ch, x + 1.6 * (b + 1), row.y + jy + 0.6);
      if (fresh > 0.3) { g.globalAlpha = 0.35 * fresh; g.shadowColor = '#FF9A3C'; g.shadowBlur = 26; g.fillText(ch, x, row.y + jy); g.shadowBlur = 0; }
      g.globalAlpha = 1;
      x += g.measureText(ch).width + row.size * 0.012; k++;
    }
  }
}
function paper(g, wear) {
  g.fillStyle = PAPER; g.fillRect(0, 0, 1600, 1000);
  const r = srand(41);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '176,120,96'},${rr(r, 0.03, 0.09)})`; g.fillRect(r() * 1600, r() * 1000, rr(r, 3, 34), 2); }
  const gr = g.createRadialGradient(800, 500, 300, 800, 500, 1000); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(170,110,90,${0.2 + 0.25 * wear})`);
  g.fillStyle = gr; g.fillRect(0, 0, 1600, 1000);
}
function form(g) {
  g.strokeStyle = FORM; g.fillStyle = FORM; g.lineWidth = 5; g.strokeRect(34, 34, 1532, 932); g.lineWidth = 2; g.strokeRect(48, 48, 1504, 904);
  // stub with the perforation
  g.setLineDash([4, 16]); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(262, 50); g.lineTo(262, 950); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
  g.save(); g.translate(128, 520); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '52px Bebas'; g.fillText('KEEP THIS TICKET  ·  DRYER No. 7', 0, 48); g.font = '150px Anton'; g.fillStyle = RED; g.fillText('001', 0, -52); g.restore();
  // washing machine mark on the stub
  g.strokeStyle = FORM; g.lineWidth = 6; g.strokeRect(92, 86, 96, 110); g.beginPath(); g.arc(140, 152, 30, 0, TAU); g.stroke(); g.fillRect(104, 98, 20, 8); g.beginPath(); g.arc(170, 102, 5, 0, TAU); g.fill();
  // header
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = RED; g.font = '104px Pacifico'; g.fillText("June's", 312, 172);
  g.fillStyle = FORM; g.font = '96px Bebas'; const lx = 312 + 330; let x = lx; for (const ch of 'LAUNDROMAT') { g.fillText(ch, x, 168); x += g.measureText(ch).width + 7; }
  g.font = '60px Elite'; g.fillStyle = FORM; g.fillText('No.', 1272, 166);
  g.lineWidth = 4; g.beginPath(); g.moveTo(312, 214); g.lineTo(1540, 214); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(312, 224); g.lineTo(1540, 224); g.stroke();
  g.font = '62px Elite'; g.fillText('CUSTOMER:', 318, 322);
  g.setLineDash([3, 9]); g.lineWidth = 3; g.beginPath(); g.moveTo(716, 336); g.lineTo(1540, 336); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.lineWidth = 2; g.moveTo(312, 812); g.lineTo(1540, 812); g.stroke();
  g.font = '56px Bebas'; g.fillText('LOADS', 1004, 912);
}
// six wheels; a wheel turns only while the one to its right passes from 9 to 0
function odometer(g, loads) {
  const x0 = 1134, y0 = 836, cw = 62, ch = 104;
  for (let i = 0; i < 6; i++) {
    const p = 5 - i, x = x0 + i * (cw + 5);
    g.fillStyle = '#2B2432'; g.beginPath(); g.roundRect(x, y0, cw, ch, 8); g.fill();
    const v = loads / Math.pow(10, p), lower = p === 0 ? loads % 1 : (loads / Math.pow(10, p - 1)) % 10 >= 9 ? clamp((loads / Math.pow(10, p - 1)) % 10 - 9) : 0;
    const d = Math.floor(v) % 10, roll = p === 0 ? smooth(clamp(lower)) : smooth(lower);
    g.save(); g.beginPath(); g.rect(x, y0 + 4, cw, ch - 8); g.clip();
    g.fillStyle = '#F4ECD8'; g.font = '86px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(d), x + cw / 2, y0 + ch / 2 + 6 - roll * ch); g.fillText(String((d + 1) % 10), x + cw / 2, y0 + ch / 2 + 6 + ch - roll * ch);
    g.restore();
    const gr = g.createLinearGradient(0, y0, 0, y0 + ch); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = gr; g.fillRect(x, y0, cw, ch);
  }
}
function stamp(g, k, text = 'FRI 4:07:31 PM') {
  if (k <= 0.01) return;
  g.save(); g.translate(640, 892); g.rotate(-0.07); g.globalAlpha = 0.9 * clamp(k); const s = 1 + (1 - clamp(k)) * 0.5; g.scale(s, s);
  g.strokeStyle = ORANGE; g.fillStyle = ORANGE; g.lineWidth = 9; g.beginPath(); g.roundRect(-300, -64, 600, 128, 14); g.stroke(); g.lineWidth = 3; g.beginPath(); g.roundRect(-286, -50, 572, 100, 8); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '82px Bebas'; g.fillText('SAVED', -176, 6); g.font = '50px Elite'; g.fillText(text, 96, 8);
  g.globalCompositeOperation = 'destination-out'; const r = srand(8);       // worn ink
  for (let i = 0; i < 260; i++) { g.globalAlpha = rr(r, 0.2, 0.8); g.fillRect(rr(r, -300, 300), rr(r, -64, 64), rr(r, 2, 16), rr(r, 1, 4)); }
  g.restore();
}
function wearAndWater(g, wear, wet) {
  const r = srand(77);
  if (wear > 0.01) {
    for (let i = 0; i < 9; i++) {   // creases: a light line with a dark one beside it
      const x0 = rr(r, 0, 1600), y0 = rr(r, 0, 1000), a = rr(r, 0, TAU), L = rr(r, 500, 1500), dx = Math.cos(a) * L, dy = Math.sin(a) * L;
      g.lineWidth = 5; g.strokeStyle = `rgba(255,255,255,${0.4 * wear})`; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx, y0 + dy); g.stroke();
      g.strokeStyle = `rgba(120,70,60,${0.3 * wear})`; g.beginPath(); g.moveTo(x0 + 4, y0 + 5); g.lineTo(x0 + dx + 4, y0 + dy + 5); g.stroke();
    }
    g.strokeStyle = `rgba(120,78,52,${0.3 * wear})`; g.lineWidth = 9; g.beginPath(); g.arc(1210, 420, 118, 0.4, 5.6); g.stroke();   // a coffee ring
  }
  if (wet > 0.01) for (let i = 0; i < 22; i++) {   // rain on the paper
    const x = rr(r, 60, 1540), y = rr(r, 60, 940), rad = rr(r, 14, 40);
    g.fillStyle = `rgba(150,110,110,${0.22 * wet})`; g.beginPath(); g.ellipse(x, y, rad, rad * 0.9, 0, 0, TAU); g.fill();
    g.strokeStyle = `rgba(90,60,70,${0.4 * wet})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rad, rad * 0.9, 0, 0.4, 2.6); g.stroke();
    g.fillStyle = `rgba(255,255,255,${0.75 * wet})`; g.beginPath(); g.ellipse(x - rad * 0.35, y - rad * 0.35, rad * 0.22, rad * 0.14, -0.6, 0, TAU); g.fill();
  }
}

// state: { rev: [6 numbers 0..1], hot, loads (number or null), stamp 0..1, wear, wet, crop: [u0, v0, u1, v1] | null }
// crop redraws only a part of the ticket at the full resolution of the canvas (for macro shots); v from the top.
export function makeTicket({ px = 2048, curl = 0.35, twist = 0.2 } = {}) {
  const TW = 0.16, TH = 0.1, CW = px, CH = Math.round(px * 0.625);
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const back = canvasTex(512, 320, (b, w, h) => { b.scale(w / 1600, h / 1000); paper(b, 0.5); b.fillStyle = 'rgba(176,84,74,0.35)'; b.font = '170px Pacifico'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.save(); b.translate(800, 500); b.rotate(-0.2); b.fillText("June's", 0, 0); b.restore(); });
  const mf = toonMat({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0, bands: [-0.2, 0.25, 0.72] });
  const mb = toonMat({ map: back, emissive: new THREE.Color('#ffffff'), emissiveMap: back, emissiveIntensity: 0, bands: [-0.2, 0.25, 0.72] }), edge = toonMat({ color: '#E3BDA8' });
  const geo = new THREE.BoxGeometry(TW, TH, 0.0012, 24, 6, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (TW / 2), y = p.getY(i) / (TH / 2); p.setZ(i, p.getZ(i) + curl * 0.012 * (x * x - 0.3) + twist * 0.006 * x * y + 0.0016 * Math.sin(x * 5 + y * 3) * curl); }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, mf, mb]); mesh.castShadow = true; mesh.receiveShadow = true;
  addOutline(mesh, { w: 0.0018, min: 1.2, max: 3.2 });
  const group = new THREE.Group(); group.add(mesh);
  let key = '';
  function set(st = {}) {
    const s = { rev: [1, 1, 1, 1, 1, 1], hot: 0, loads: 0, stamp: 0, saved: 'FRI 4:07:31 PM', wear: 0, wet: 0, crop: null, ...st };      // saved: the time on the stamp
    const k = JSON.stringify(s, (_, v) => (typeof v === 'number' ? Math.round(v * 500) / 500 : v));
    if (k === key) return; key = k;
    const [u0, v0, u1, v1] = s.crop || [0, 0, 1, 1], kx = CW / ((u1 - u0) * 1600), ky = CH / ((v1 - v0) * 1000);
    g.setTransform(kx, 0, 0, ky, -u0 * 1600 * kx, -v0 * 1000 * ky);
    paper(g, s.wear); form(g);
    TYPED.forEach((row, i) => drawTyped(g, row, s.rev[i] ?? 1, s.hot));
    if (s.loads !== null) odometer(g, s.loads);
    stamp(g, s.stamp, s.saved); wearAndWater(g, s.wear, s.wet);
    tex.repeat.set(1 / (u1 - u0), 1 / (v1 - v0)); tex.offset.set(-u0 / (u1 - u0), -(1 - v1) / (v1 - v0)); tex.needsUpdate = true;
  }
  set({});
  return { group, mesh, TW, TH, set, glow(k, kb = 0) { mf.emissiveIntensity = k; mb.emissiveIntensity = kb; } };      // kb: the back glows too (seen from below)
}

// ---- marks on the road: how Theo's memory has measured this crossing ---------------------------------------------------------
function decal(w, h, px, draw, { y = 0.016, emissive = 0 } = {}) {
  const tex = canvasTex(Math.round(w * px), Math.round(h * px), (g, W, H) => { g.scale(px, px); draw(g, w, h); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: hdr('#FFFFFF', 1 + emissive), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 3;
  return m;
}
const chalkStroke = (g, pts, lw, color, seed) => {   // a line that breaks up like chalk on asphalt
  const r = srand(seed); g.strokeStyle = color; g.lineCap = 'round';
  for (let pass = 0; pass < 3; pass++) { g.lineWidth = lw * rr(r, 0.5, 1); g.globalAlpha = rr(r, 0.45, 0.8); g.beginPath(); pts.forEach(([x, y], i) => { const X = x + rr(r, -lw, lw) * 0.25, Y = y + rr(r, -lw, lw) * 0.25; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }
  g.globalAlpha = 1;
};
// the spot where Dev stands at second three: a sprayed red circle with a cross. `up` in the texture is -z of the mesh.
export function makeSpot(label = 'DEV') {
  const m = decal(3.4, 3.4, 220, (g, w, h) => {
    g.translate(w / 2, h / 2);
    const r = srand(5), RED2 = '#FF3B2F';
    for (let pass = 0; pass < 4; pass++) { g.strokeStyle = RED2; g.globalAlpha = rr(r, 0.4, 0.75); g.lineWidth = rr(r, 0.07, 0.12); g.beginPath(); g.ellipse(rr(r, -0.02, 0.02), rr(r, -0.02, 0.02), 0.86, 0.86, 0, rr(r, 0, 1), rr(r, 5.6, 6.4)); g.stroke(); }
    g.globalAlpha = 0.8; g.lineWidth = 0.05; g.setLineDash([0.12, 0.1]); g.beginPath(); g.arc(0, 0, 1.1, 0, TAU); g.stroke(); g.setLineDash([]);
    for (const a of [0, 1, 2, 3]) { g.save(); g.rotate(a * Math.PI / 2); g.lineWidth = 0.06; g.beginPath(); g.moveTo(0.95, 0); g.lineTo(1.3, 0); g.stroke(); g.restore(); }
    g.globalAlpha = 0.95; g.fillStyle = '#FFFFFF'; g.font = '0.5px Marker'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, -1.42);
    g.globalAlpha = 1;
  }, { emissive: 0.25 });
  return m;
}
// the chalk line from Dev to Theo. The mesh lies along +x for `len` metres, starting at its origin; the big number is
// drawn stretched along the line, so it reads from a camera a metre or more above the road. From a camera lying on the
// road it is squashed to a sliver: pass text = '' there and draw the number on screen.
export function makeChalk(len = 26, text = '25 m') {
  const wd = 2.6;
  const m = decal(len, wd, 72, (g, w, h) => {
    const y = h / 2 - 0.3, pts = []; for (let x = 0.3; x <= w - 0.2; x += 0.5) pts.push([x, y]);
    g.setLineDash([0.9, 0.45]); chalkStroke(g, pts, 0.15, '#F4F1E8', 3); g.setLineDash([]);
    for (let x = 5; x < w; x += 5) { chalkStroke(g, [[x, y - 0.32], [x, y + 0.32]], 0.07, '#F4F1E8', x); }
    // arrow head at the far end
    chalkStroke(g, [[w - 0.9, y - 0.4], [w - 0.2, y], [w - 0.9, y + 0.4]], 0.08, '#F4F1E8', 9);
    if (!text) return;      // no number painted on the road: the shot writes it on screen instead
    // the number: its up direction is +x (away from the camera), letters four times longer than wide
    g.save(); g.translate(8.2, y + 0.86); g.rotate(Math.PI / 2); g.scale(1, 5.2); g.fillStyle = '#F4F1E8'; g.globalAlpha = 0.92; g.font = '0.62px Marker'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, 0, 0);
    g.globalCompositeOperation = 'destination-out'; const r = srand(12); for (let i = 0; i < 500; i++) { g.globalAlpha = rr(r, 0.3, 0.9); g.fillRect(rr(r, -1.2, 1.2), rr(r, -0.7, 0.1), rr(r, 0.01, 0.07), rr(r, 0.004, 0.02)); }
    g.restore();
  });
  m.geometry.translate(len / 2, 0, 0);
  return m;
}

// ---- a foot in a puddle: drops thrown up and out, a crown that opens. dt = seconds since the foot landed -----------------------
export function makeSplash(n = 46, seed = 3) {
  const r = srand(seed), geo = new THREE.SphereGeometry(1, 8, 6);
  const mat = new THREE.MeshBasicMaterial({ color: hdr('#DCE9FF', 1.15), transparent: true, opacity: 0.9, fog: false });
  const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.castShadow = false;
  const items = [...Array(n)].map((_, i) => { const a = (i / n) * TAU + rr(r, -0.2, 0.2), out = rr(r, 0.5, 2.3), up = rr(r, 1.4, 4.2); return { a, out, up, s: rr(r, 0.008, 0.024), d: rr(r, 0, 0.05) }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0), Vv = new THREE.Vector3();
  function update(dt, { dir = [0, 0], k = 1 } = {}) {
    mesh.visible = dt >= 0 && dt < 1.3;
    if (!mesh.visible) return;
    items.forEach((it, i) => {
      const t = Math.max(0, dt - it.d), vx = Math.cos(it.a) * it.out + dir[0], vz = Math.sin(it.a) * it.out + dir[1], vy = it.up * k;
      const y = vy * t - 4.9 * t * t;
      P.set(vx * t, Math.max(0.004, y), vz * t);
      Vv.set(vx, vy - 9.8 * t, vz).normalize(); Q.setFromUnitVectors(Yv, Vv);
      const sc = y < 0 || t <= 0 ? 0 : it.s * (1 - 0.35 * clamp(t));
      S.set(sc, sc * (1 + 2.2 * clamp(Vv.length() * 1)), sc);
      M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(-1);
  return { mesh, update };
}
// a wad of dryer lint: grey felt with a few threads and one lost button
export function makeLint() {
  const g = new THREE.Group(), r = srand(41);
  const geo = sculpt(d => { const n = 1 + 0.16 * Math.sin(d.x * 7 + 1) * Math.sin(d.y * 6 + 2) + 0.12 * Math.sin(d.z * 9 + d.x * 4) + 0.07 * Math.sin(d.y * 15 + d.z * 11); return d.multiplyScalar(n).multiply(new THREE.Vector3(0.095, 0.05, 0.07)); }, 30, 20);
  g.add(part(geo, toonMat({ color: '#9C99A6', rim: 0.3, rimColor: '#E4E2F0', bands: [-0.3, 0.15, 0.7] }), { outline: { w: 0.004, min: 1.1, max: 2.8 } }));
  for (let i = 0; i < 9; i++) { const a = r() * TAU, e = rr(r, -0.6, 0.9), p0 = new THREE.Vector3(Math.cos(a) * 0.08 * Math.cos(e), Math.sin(e) * 0.04, Math.sin(a) * 0.06 * Math.cos(e)), p1 = p0.clone().multiplyScalar(rr(r, 1.25, 1.6)).add(new THREE.Vector3(rr(r, -0.02, 0.02), rr(r, -0.03, 0.01), rr(r, -0.02, 0.02))), p2 = p1.clone().add(new THREE.Vector3(rr(r, -0.02, 0.02), rr(r, -0.04, -0.01), rr(r, -0.02, 0.02)));
    g.add(new THREE.Mesh(tube([p0, p1, p2], 0.0022, { seg: 4 }), new THREE.MeshBasicMaterial({ color: ['#77747F', '#C9C6D4', '#5F8FB8', '#C76A5A'][i % 4] }))); }
  const btn = part(cyl(0.011, 0.011, 0.004, 14), toonMat({ color: '#C7382E' }), { outline: false }); btn.position.set(0.03, 0.046, 0.02); btn.rotation.set(0.5, 0, 0.3); g.add(btn);
  return g;
}
export { DEG };

// June's umbrella: eight panels in the laundromat's colours on a thin shaft with a hooked handle. The origin is at the grip,
// the shaft runs up +Y; open 0..1 folds the canopy against the shaft
export function makeUmbrella({ a = '#E8742A', b = '#F4ECD8', r = 0.56, len = 0.86 } = {}) {
  const root = new THREE.Group(), canopy = new THREE.Group(), n = 8, OL = { w: 0.008, min: 1, max: 3 };
  const ma = toonMat({ color: a, rim: 0.2 }), mb = toonMat({ color: b, rim: 0.2 }); ma.side = mb.side = THREE.DoubleSide;
  for (let i = 0; i < n; i++) {
    const p = part(new THREE.ConeGeometry(r, 0.27, 2, 1, true, i * TAU / n, TAU / n), i % 2 ? mb : ma, { outline: OL }); canopy.add(p);
  }
  canopy.position.y = len + 0.02; root.add(canopy);
  const metal = toonMat({ color: '#3A3F4C', rim: 0.3 });
  const shaft = part(cyl(0.009, 0.009, len + 0.16, 8), metal, { outline: false }); shaft.position.y = (len + 0.16) / 2; root.add(shaft);
  const hook = part(new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI), toonMat({ color: '#6B3A22' }), { outline: OL }); hook.rotation.z = Math.PI; hook.position.set(0.045, 0, 0); root.add(hook);
  const grip = part(cyl(0.014, 0.014, 0.12, 8), toonMat({ color: '#6B3A22' }), { outline: OL }); grip.position.y = 0.06; root.add(grip);
  return { root, set(open = 1) { canopy.scale.set(lerp(0.12, 1, open), lerp(2.6, 1, open), lerp(0.12, 1, open)); } };
}

// ---- the curb (ep.1, section XIII): a large fries, a cast made of a magazine, an arm in a towel -----------------------------------
const OLS = { w: 0.004, min: 1, max: 2 };
// a large fries in a red carton; origin at the carton's foot, +Y up
export function makeFries({ color = '#D8342B', n = 18, seed = 4 } = {}) {
  const root = new THREE.Group(), r = srand(seed);
  const art = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = '#FFD84A'; g.fillRect(0, h - 26, w, 12);
    for (let i = 0; i < 4; i++) { const cx = w * (i + 0.5) / 4, cy = h * 0.44; g.fillStyle = '#FFFFFF'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rad = k % 2 ? 16 : 38; g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } g.closePath(); g.fill(); }
  });
  const box = toonMat({ map: art, rim: 0.2 }); box.side = THREE.DoubleSide;
  const carton = part(new THREE.CylinderGeometry(0.066, 0.046, 0.13, 4, 1, true), box, { outline: OLS }); carton.rotation.y = Math.PI / 4; carton.position.y = 0.065; root.add(carton);
  const fm = [toonMat({ color: '#F2C14E' }), toonMat({ color: '#E2A73A' })];
  for (let i = 0; i < n; i++) {
    const f = part(new THREE.BoxGeometry(0.011, rr(r, 0.09, 0.13), 0.011), fm[i % 2], { outline: false });
    f.position.set(rr(r, -0.034, 0.034), 0.1 + rr(r, 0, 0.03), rr(r, -0.024, 0.024)); f.rotation.set(rr(r, -0.3, 0.3), rr(r, 0, 3), rr(r, -0.3, 0.3)); root.add(f);
  }
  return { root };
}
// a cast made of a rolled magazine and silver tape, around a forearm along +Y; origin at its middle
export function makeMagCast({ len = 0.22, r = 0.05 } = {}) {
  const root = new THREE.Group();
  // the cover faces the tube's -Z (u 0.5); the tube stretches the picture 1.4 times along its length, so the type is drawn squashed
  const cover = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#8A47E0'); gr.addColorStop(0.5, '#29B6E8'); gr.addColorStop(1, '#8A47E0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, 0); g.scale(1, 0.72); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#FFE14A'; g.font = '104px Anton'; g.fillText('RAD!', 0, h * 0.5);
    g.fillStyle = '#FFFFFF'; g.font = '36px Bebas'; g.fillText('TOP 50 KICKFLIPS', 0, h * 0.95); g.fillText('ISSUE 112', 0, h * 1.17); g.restore();
    g.fillStyle = '#FF4D6D'; g.beginPath(); g.ellipse(w * 0.67, h * 0.17, 34, 24, 0, 0, TAU); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = '24px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NEW', w * 0.67, h * 0.18);
  });
  const tubeM = toonMat({ map: cover, rim: 0.15 }); tubeM.side = THREE.DoubleSide;
  root.add(part(new THREE.CylinderGeometry(r, r * 1.06, len, 18, 1, true), tubeM, { outline: OLS }));
  const tape = toonMat({ color: '#C3C8D2', rim: 0.45, rimColor: '#FFFFFF' });
  for (const y of [-0.4, 0.02, 0.4]) { const b = part(new THREE.CylinderGeometry(r * 1.09, r * 1.09, 0.032, 18, 1, true), tape, { outline: false }); b.position.y = y * len; root.add(b); }
  return { root };
}
// an arm in a laundromat towel: the wrap around a forearm that runs along -Y from the wrist (a hand group's frame). Its strap is
// a separate prop, laid by the caller from the wrap to the other shoulder (unit length along +Y)
const towelTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#F4ECD8'; g.fillRect(0, 0, w, h); g.fillStyle = '#E8742A'; for (let i = 0; i < 4; i++) g.fillRect(0, 14 + i * 64, w, 20);
  g.fillStyle = '#B4521A'; g.font = '42px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText("JUNE'S", w / 2, h / 2);
});
export function makeSling() {      // a rolled towel round the forearm and a knot at the wrist
  const root = new THREE.Group(), m = toonMat({ map: towelTex(), color: '#D3C9B6', rim: 0.12 }), OL = { w: 0.006, min: 1, max: 3 };
  const wrap = part(new THREE.CapsuleGeometry(0.07, 0.15, 4, 12), m, { outline: OL }); wrap.position.y = -0.11; wrap.scale.set(1.08, 1, 0.92); root.add(wrap);
  const knot = part(new THREE.SphereGeometry(0.042, 10, 8), m, { outline: OL }); knot.position.set(0, 0.03, 0.035); knot.scale.set(1.35, 0.8, 1); root.add(knot);
  return { root };
}
export function makeStrap() {
  const root = new THREE.Group(); root.add(part(new THREE.BoxGeometry(0.07, 1, 0.016), toonMat({ map: towelTex(), color: '#D3C9B6', rim: 0.1 }), { outline: { w: 0.005, min: 1, max: 2 } }));
  return { root };
}
