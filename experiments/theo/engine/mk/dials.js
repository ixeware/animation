// Dials that say how much of something there is, as things that stand on the sheet and throw a shadow.
//   const H = makeHours({ r: 0.62, col });  VO.on(H);  H.at([x, r, z], { yaw, pitch }).set(8, 23)     a board of 24 hours; a thick slice of it is cut from `from` o'clock, `hours` wide; a brass pointer runs with its end
//   H.mid(k)  a point on the slice (k 0..1 of the radius) for a word painted over it,  H.world(x, y, z)  any point of the board (x right, y up, z towards the one who looks)
//   minuteFace(g, x, y, R, v)  the face of a stopwatch whose hand goes round once a minute: v minutes; for makeStopwatch({ face: minuteFace }) of pocket.js
import * as THREE from 'three';
import { piece, lathe, box, merge, GOLD } from './gear.js';
import { cel, smoothNormals } from './cel.js';
import { canvasTex } from './tex.js';
import { thing } from './wash.js';
import { clamp } from '../util.js';

const TAU = Math.PI * 2, INK = '#2A1A3A';
const wedge = (r, a0, da) => { const s = new THREE.Shape(), n = Math.max(3, Math.ceil(da / TAU * 96)), full = da > TAU - 0.004; if (!full) s.moveTo(0, 0); for (let i = 0; i <= n; i++) { const a = a0 + da * i / n, x = Math.sin(a) * r, y = Math.cos(a) * r; s[full && !i ? 'moveTo' : 'lineTo'](x, y); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, 0.03); };
export function makeHours({ r = 0.62, col = ['#7E90C4', '#46508E'], wood = ['#A8714C', '#623C40'] } = {}) {
  const G = new THREE.Group(), H = thing(G, { r }); piece(G, lathe([[0, -0.05], [r * 0.99, -0.05], [r * 1.07, -0.03], [r * 1.09, 0.02], [r * 1.05, 0.05], [r * 0.985, 0.05], [r * 0.965, 0.024], [0, 0.024]], 96).rotateX(Math.PI / 2), wood, { w: 0.0075, max: 13, side: THREE.DoubleSide });
  const tx = canvasTex(1024, 1024, g => { const R = 512; g.fillStyle = '#FFF6DE'; g.fillRect(0, 0, 1024, 1024); g.translate(R, R); g.strokeStyle = g.fillStyle = INK; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, l = i % 6 ? 0.075 : 0.13; g.lineWidth = i % 6 ? 11 : 21; g.beginPath(); g.moveTo(Math.sin(a) * R * 0.98, -Math.cos(a) * R * 0.98); g.lineTo(Math.sin(a) * R * (0.98 - l), -Math.cos(a) * R * (0.98 - l)); g.stroke(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '84px Anton'; for (const [h, t] of [[0, '12'], [6, '6'], [12, '12'], [18, '6']]) { const a = h / 24 * TAU; g.fillText(t, Math.sin(a) * R * 0.75, -Math.cos(a) * R * 0.75 + 5); } });
  G.add(new THREE.Mesh(new THREE.CircleGeometry(r * 0.968, 96).translate(0, 0, 0.026), cel({ color: '#ffffff', shade: null, at: -0.1, map: tx })));
  const W = piece(G, wedge(r * 0.84, 0, 1), col, { w: 0.0065, max: 12 }), P = new THREE.Group(); P.position.z = 0.125; G.add(P); piece(P, merge([box(0.022, r * 0.98, 0.012, [0, r * 0.43, 0]), box(0.05, 0.05, 0.012, [0, r * 0.9, 0]).rotateZ(0)]), GOLD, { w: 0.0045, max: 9 }); piece(G, new THREE.CylinderGeometry(0.036, 0.042, 0.05, 26).rotateX(Math.PI / 2).translate(0, 0, 0.13), GOLD, { w: 0.0045, max: 9 });
  let was = '', a0 = 0, da = 0; H.set = (hours, from = 23) => { a0 = from / 24 * TAU; da = clamp(hours / 24) * TAU; const key = a0.toFixed(3) + da.toFixed(3); W.visible = da > 0.01; for (const c of W.children) c.visible = W.visible; if (key !== was && W.visible) { was = key; const g = wedge(r * 0.84, a0, da); W.geometry.dispose(); W.geometry = g; if (W.userData.hullMesh) { smoothNormals(g); W.userData.hullMesh.geometry = g; } } P.rotation.z = -(a0 + da); return H; };
  H.mid = (k = 0.56) => { const a = a0 + da / 2, q = k * clamp((TAU - da) / 1.6); return H.world(Math.sin(a) * r * q, Math.cos(a) * r * q, 0.12); }; return H.set(0);
}

export function minuteFace(g, x, y, R, v) {
  g.save(); g.translate(x, y); g.fillStyle = '#FBF6EA'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = INK; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 0.06 : i % 15 ? 0.13 : 0.18; g.lineWidth = R * (i % 5 ? 0.02 : 0.055); g.beginPath(); g.moveTo(Math.sin(a) * R * 0.95, -Math.cos(a) * R * 0.95); g.lineTo(Math.sin(a) * R * (0.95 - l), -Math.cos(a) * R * (0.95 - l)); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${(R * 0.26).toFixed(1)}px Anton`; ['60', '15', '30', '45'].forEach((t, i) => { const a = i / 4 * TAU; g.fillText(t, Math.sin(a) * R * 0.6, -Math.cos(a) * R * 0.6 + R * 0.015); }); const f = v % 1 || (v >= 1 ? 1 : 0), a = f * TAU; g.fillStyle = 'rgba(216,57,47,0.8)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.9, -Math.PI / 2, -Math.PI / 2 + a); g.closePath(); g.fill();
  g.rotate(a); g.fillStyle = INK; g.beginPath(); g.moveTo(-R * 0.045, R * 0.2); g.lineTo(R * 0.045, R * 0.2); g.lineTo(R * 0.016, -R * 0.88); g.lineTo(-R * 0.016, -R * 0.88); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 0, R * 0.09, 0, 7); g.fill(); g.restore();
}
