// Hand props and ball helpers: the laundry ticket (the hero's signature item), the ball's smear trail, a rubber shred.
import * as THREE from 'three';
import { toonMat, part, addOutline } from './toon.js';
import { canvasTex, srand, rr, TAU, DEG } from './util.js';

const PINK = '#F8C4CF', ROSE = '#BF3F68', ROSE_D = '#8E2A4B', PEN = '#1D2342', MARKER = '#D7332C';

function paper(g, w, h) {
  g.fillStyle = PINK; g.fillRect(0, 0, w, h);
  const r = srand(41);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '170,90,110'},${rr(r, 0.03, 0.09)})`; g.fillRect(r() * w, r() * h, rr(r, 2, 26), 1.5); }
  const gr = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(190,110,130,0.22)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
const perforation = (g, x, h) => { g.fillStyle = ROSE_D; for (let y = 14; y < h; y += 30) { g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); } };

// handwriting with a slightly uneven baseline, like a ballpoint on a small card
function scrawl(g, text, x, y, size, seed, color = PEN, tilt = -0.035) {
  const r = srand(seed);
  g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  let cx = 0;
  for (const ch of text) {
    g.font = `700 ${Math.round(size * rr(r, 0.96, 1.05))}px Caveat`;
    g.save(); g.translate(cx, rr(r, -size * 0.022, size * 0.022)); g.rotate(rr(r, -0.035, 0.035)); g.fillText(ch, 0, 0); g.fillText(ch, 0.8, 0.6); g.restore();
    cx += g.measureText(ch).width + size * 0.012;
  }
  g.restore();
  return cx;
}
function markerLoop(g, cx, cy, rx, ry, seed) {
  const r = srand(seed);
  g.save(); g.strokeStyle = MARKER; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.9;
  for (let pass = 0; pass < 2; pass++) {
    g.lineWidth = pass ? 9 : 13; g.beginPath();
    const a0 = -2.3 + pass * 0.25, n = 46;
    for (let i = 0; i <= n + 5; i++) {
      const a = a0 + (i / n) * TAU, k = 1 + (i / n) * 0.05 * (pass ? -1 : 1) + rr(r, -0.012, 0.012);
      const x = cx + Math.cos(a) * rx * k + pass * 5, y = cy + Math.sin(a) * ry * k - pass * 4;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  g.restore();
}

function drawFront(g, w, h) {
  paper(g, w, h);
  // printed part
  g.fillStyle = ROSE; g.fillRect(0, 0, w, 128);
  g.fillStyle = '#FFF4F1'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '92px Bebas'; g.letterSpacing = '5px'; g.fillText("JUNE'S LAUNDROMAT", 168, 70);
  g.letterSpacing = '0px'; g.font = '50px Elite'; g.textAlign = 'right'; g.fillText('No. 0210', w - 34, 70);
  g.fillStyle = ROSE; g.textAlign = 'left'; g.font = '29px Elite'; g.fillText('CLAIM TICKET  ·  NO TICKET, NO LAUNDRY', 172, 166);
  g.fillStyle = 'rgba(191,63,104,0.42)'; for (const y of [360, 525, 700]) g.fillRect(172, y, w - 210, 3);
  perforation(g, 138, h);
  g.save(); g.translate(78, h / 2 + 60); g.rotate(-Math.PI / 2); g.fillStyle = ROSE; g.font = '58px Elite'; g.textAlign = 'center'; g.fillText('0210', 0, 0); g.restore();
  // his own notes
  scrawl(g, 'DAY 210', 196, 338, 178, 3);
  g.save(); g.strokeStyle = PEN; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(200, 368); g.quadraticCurveTo(420, 352, 655, 362); g.stroke(); g.restore();
  scrawl(g, '130 lb × 3.1 g', 372, 512, 124, 5, PEN, -0.02);
  const x0 = 520; scrawl(g, '=', x0, 700, 150, 7, PEN, 0);
  const wd = scrawl(g, '403 lb', x0 + 110, 704, 208, 9, PEN, -0.03);
  markerLoop(g, x0 + 110 + wd / 2, 640, wd / 2 + 62, 96, 11);
  // worn corner, coffee ring
  g.strokeStyle = 'rgba(150,90,70,0.2)'; g.lineWidth = 7; g.beginPath(); g.arc(w - 150, 300, 70, 0.4, 5.3); g.stroke();
  g.strokeStyle = 'rgba(120,60,80,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w - 96, 0); g.lineTo(w, 84); g.stroke();
}
function drawBack(g, w, h) {
  paper(g, w, h);
  perforation(g, w - 138, h);
  g.strokeStyle = ROSE; g.lineWidth = 10; g.strokeRect(40, 40, w - 220, h - 80);
  // washing machine mark
  const cx = 250, cy = h / 2;
  g.lineWidth = 14; g.beginPath(); g.roundRect(cx - 130, cy - 150, 260, 300, 26); g.stroke();
  g.beginPath(); g.arc(cx, cy + 22, 86, 0, TAU); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.arc(cx, cy + 22, 54, 0.3, 2.6); g.stroke();
  g.fillStyle = ROSE; for (const dx of [-88, -52]) { g.beginPath(); g.arc(cx + dx, cy - 112, 13, 0, TAU); g.fill(); }
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = ROSE;
  g.font = '170px Graduate'; g.fillText("JUNE'S", 430, cy - 96);
  g.font = '118px Bebas'; g.letterSpacing = '9px'; g.fillText('LAUNDROMAT', 434, cy + 62);
  g.letterSpacing = '4px'; g.font = '50px Bebas'; g.fillStyle = ROSE_D; g.fillText('HARBOR HILL  ·  OPEN 24 HOURS', 436, cy + 170);
  g.letterSpacing = '0px';
}

// the ticket: a thin card, printed back, handwritten front (+Z). Size in metres.
export function makeTicket() {
  const TW = 0.16, TH = 0.1;
  const front = canvasTex(1280, 800, drawFront, { aniso: 16 }), back = canvasTex(1280, 800, drawBack, { aniso: 16 });
  const mk = tex => toonMat({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.0, bands: [0.02, 0.3, 0.6] });
  const mf = mk(front), mb = mk(back), edge = toonMat({ color: '#E9A9B8' });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, 0.0014), [edge, edge, edge, edge, mf, mb]);
  mesh.castShadow = true; mesh.receiveShadow = true;
  addOutline(mesh, { w: 0.0022, min: 1.2, max: 3.2 });
  const group = new THREE.Group(); group.add(mesh);
  return { group, mesh, TW, TH, glow(k) { mf.emissiveIntensity = mb.emissiveIntensity = k; } };
}

// smear behind a fast ball: a fading cone and three ghost copies
export function makeTrail(r = 0.105) {
  const group = new THREE.Group();
  const tex = canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false, mip: false });
  const geo = new THREE.CylinderGeometry(r * 0.2, r * 0.96, 1, 24, 1, true); geo.translate(0, 0.5, 0);
  const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: '#FF8160', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  cone.renderOrder = 4; group.add(cone);
  const ghosts = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: '#E8463A', transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
    m.renderOrder = 4; group.add(m); return m;
  });
  const Y = new THREE.Vector3(0, 1, 0), nd = new THREE.Vector3();
  group.visible = false;
  return {
    group, hide() { group.visible = false; },
    update(pos, dir, len, alpha = 1, gap = 0.17) {
      group.visible = alpha > 0.01; if (!group.visible) return;
      cone.position.copy(pos); cone.quaternion.setFromUnitVectors(Y, nd.copy(dir).negate()); cone.scale.set(1, len, 1); cone.material.opacity = alpha;
      ghosts.forEach((m, i) => { m.position.copy(pos).addScaledVector(dir, -(i + 1) * gap); m.material.opacity = [0.4, 0.24, 0.12][i] * alpha; m.scale.setScalar(1 - i * 0.07); });
    },
  };
}

// one torn piece of the ball. The holder's +Z is the outside of the rubber, so it can be laid on a palm
export function makeShred(tex) {
  const g = new THREE.SphereGeometry(0.105, 10, 8, 0.4, 1.3, 0.72, 0.98);
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z);
  // ragged edge
  const pos = g.getAttribute('position'), r = srand(57);
  for (let i = 0; i < pos.count; i++) { const k = 1 + rr(r, -0.07, 0.07); pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k); }
  g.computeVertexNormals();
  const mesh = part(g, toonMat({ map: tex, side: THREE.DoubleSide, spec: 0.3, specSize: 0.96 }), { outline: false });
  mesh.quaternion.setFromUnitVectors(c.clone().normalize(), new THREE.Vector3(0, 0, 1));
  const group = new THREE.Group(); group.add(mesh);
  return group;
}
export { DEG };
