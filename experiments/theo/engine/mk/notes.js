// Notes of a song as things: a round head, a stem, a flag or a beam, with light, shade and a turn round their own axis.
//   paintNote(g, x, y, s, { rot, yaw, pitch, kind, col, a })    into the overlay, by a small stage of its own, so that a note can fly anywhere over the picture: (x, y) the middle of its (first) head, s 1: 140 px high,
//                                                               kind 1 one head and a flag, 2 two heads and a beam; rot in radians, yaw and pitch in degrees
//   noteGeo(kind)                                               the same thing as geometry (drawing units, y up, origin = the middle of the first head) for piece() in a scene
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { DEG } from '../util.js';

const clean = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
const kept = {};
export function noteGeo(kind = 1) {
  if (kept[kind]) return kept[kind]; const L = [], head = (x, y) => new THREE.SphereGeometry(1, 34, 22).scale(27, 19, 16).rotateZ(0.45).translate(x, y, 0), stem = (x, y0, y1) => new THREE.CylinderGeometry(5.2, 5.2, y1 - y0, 14).translate(x, (y0 + y1) / 2, 0);
  const slab = (s, d, b = 1.6) => new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 2, curveSegments: 16 }).translate(0, 0, -d / 2 + b);
  L.push(head(0, 0), stem(22.5, 4, 118)); const s = new THREE.Shape();
  if (kind === 2) { L.push(head(84, 10), stem(106.5, 14, 128)); s.moveTo(17, 122); s.lineTo(112, 133); s.lineTo(112, 105); s.lineTo(17, 94); s.closePath(); L.push(slab(s, 17)); }
  else { s.moveTo(21, 122); s.quadraticCurveTo(34, 86, 64, 76); s.quadraticCurveTo(74, 56, 57, 30); s.quadraticCurveTo(58, 58, 21, 74); s.closePath(); const f = slab(s, 13), p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.0065 * Math.max(0, p.getX(i) - 22) ** 2); for (const k of ['normal', 'uv']) f.deleteAttribute(k); const m = mergeVertices(f, 0.05); m.computeVertexNormals(); m.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(m.attributes.position.count * 2), 2)); L.push(m); }
  return (kept[kind] = mergeGeometries(L.map(clean)));
}
// normals averaged over all the corners that share a place: the outline has no gaps
const soft = g => { const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => p.getX(i).toFixed(2) + ',' + p.getY(i).toFixed(2) + ',' + p.getZ(i).toFixed(2); for (let i = 0; i < p.count; i++) { const k = key(i), a = M.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); M.set(k, a); } const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = M.get(key(i)), l = Math.hypot(...a) || 1; o.set([a[0] / l, a[1] / l, a[2] / l], i * 3); } return new THREE.BufferAttribute(o, 3); };

const S = 960; let ST = null;
const stage = () => {
  if (ST) return ST; const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(S, S, false); gl.setClearColor(0, 0); const U = { uCol: { value: new THREE.Vector3() }, uSh: { value: new THREE.Vector3() }, uW: { value: 7 } };
  const face = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vN; void main() { vN = normalize( normalMatrix * normal ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'uniform vec3 uCol, uSh; varying vec3 vN; void main() { vec3 n = normalize( vN ), l = normalize( vec3( -0.5, 0.62, 0.52 ) ); float d = dot( n, l ), w = fwidth( d ) + 0.004, r = reflect( -l, n ).z; vec3 c = mix( uSh, uCol, smoothstep( 0.12 - w, 0.12 + w, d ) ); c = mix( c, vec3( 1.0 ), 0.85 * smoothstep( 0.93, 0.945, r ) ); gl_FragColor = vec4( c, 1.0 ); }' });
  const rim = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, vertexShader: 'attribute vec3 aN; uniform float uW; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vec3 n = normalMatrix * aN; float l = max( 0.35, length( n ) ); p.xyz += n / l * uW; gl_Position = projectionMatrix * p; }', fragmentShader: 'void main() { gl_FragColor = vec4( 0.11, 0.07, 0.125, 1.0 ); }' });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -600, 600), T = {}; for (const k of [1, 2]) { const g = noteGeo(k), sc = new THREE.Scene(), G = new THREE.Group(); g.setAttribute('aN', soft(g)); G.add(new THREE.Mesh(g, face), new THREE.Mesh(g, rim)); for (const m of G.children) m.frustumCulled = false; sc.add(G); T[k] = { sc, G }; } return (ST = { gl, U, cam, T });
};
const hex = c => { const v = parseInt(c.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255].map(x => x / 255); };
export function paintNote(g, x, y, s, { rot = 0, yaw = 24, pitch = 10, kind = 1, col = '#FFF6DC', a = 1 } = {}) {
  if (s <= 0 || a <= 0.01) return; const { gl, U, cam, T } = stage(), q = T[kind === 2 ? 2 : 1], c = hex(col), z = Math.min(s, S / 330), R = Math.ceil(165 * z), sh = [0.62, 0.5, 0.78]; U.uCol.value.set(...c); U.uSh.value.set(...c.map((v, i) => v * sh[i] + 0.04)); U.uW.value = 7;
  // the head stays where it is asked to be: everything turns round it
  q.G.rotation.set(pitch * DEG, yaw * DEG, -rot, 'ZXY'); cam.left = cam.bottom = -165; cam.right = cam.top = 165; cam.updateProjectionMatrix(); gl.setViewport(0, 0, 2 * R, 2 * R); gl.setScissor(0, 0, 2 * R, 2 * R); gl.setScissorTest(true); gl.clear(); gl.render(q.sc, cam); g.save(); g.globalAlpha *= a; g.drawImage(gl.domElement, 0, S - 2 * R, 2 * R, 2 * R, x - 165 * s, y - 165 * s, 330 * s, 330 * s); g.restore();
}
