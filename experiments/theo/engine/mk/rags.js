// Two pieces of Theo's episode in the Zone: a tank top that is mostly holes, and the white cap of the station.
//   const m = tornTank(T, { color, shade, ink });      a garment whose edges are drawn on a mask (canvas): torn straps, a deep neck, holes, a hem in rags. The skin under it stays
//   T.cap = CAP(T, skull, { C, R });  T.capOn(false)   (theo.js calls both)
import * as THREE from 'three';
import { cel, hull, rgb, SHADOW_LAYER } from './cel.js';
import { garment } from './body.js';
import { srand, lerp, clamp } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), f5 = x => Number(x).toFixed(5), vec = c => `vec3( ${rgb(c).toArray().map(f5).join(', ')} )`;

// a line with torn edges: small uneven steps, now and then a long thorn that hangs down or sticks out. side: to which side the thorns point
function ragged(P, r, { step = [0.018, 0.045], amp = 0.007, thorn = 0.3, len = [0.02, 0.05], side = 1, down = 0 } = {}) {
  const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / L, ty = (by - ay) / L, nx = -ty * side, ny = tx * side; let s = 0;
    while ((s += lerp(step[0], step[1], r())) < L - 0.008) { const o = (r() - 0.5) * 2 * amp, x = ax + tx * s, y = ay + ty * s; Q.push([x + nx * o, y + ny * o]); if (r() < thorn && s + 0.02 < L) { const l = lerp(len[0], len[1], r()), k = lerp(0.35, 0.65, r()); Q.push([x + tx * 0.016 * k + nx * l, y + ty * 0.016 * k + ny * l - down * l * 0.7]); s += 0.016; Q.push([ax + tx * s + nx * o * 0.4, ay + ty * s + ny * o * 0.4]); } } Q.push(P[i]); } return Q;
}
export function tornTank(T, { color, shade, ink = '#0F0C16', seed = 11, off = 0.009 } = {}) {
  const { k, y, J } = T, sx = J('uaL').x / k, X0 = 1.62 * sx, Y1 = 0.2, Y0 = -0.62, W = 1024, H = Math.round(W * (Y1 - Y0) / (2 * X0)), r = srand(seed), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }), at = ([x, Y]) => [(x * sx + X0) / (2 * X0) * W, (Y1 - Y) / (Y1 - Y0) * H];
  const path = P => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p))); g.closePath(); }, sc = (P, s) => P.map(([x, Y]) => [x * s, Y]), un = P => P.map(([x, Y]) => [x * sx, Y]), re = P => P.map(([x, Y]) => [x / sx, Y]), tear = (P, o) => re(ragged(un(P), r, o));
  const hole = (x, Y, w, h, a, n = 9) => { const P = []; for (let i = 0; i < n * 2; i++) { const t = i / n * Math.PI, q = i % 2 ? lerp(0.62, 0.9, r()) : lerp(0.95, 1.25, r()), dx = Math.cos(t) * w * q, dy = Math.sin(t) * h * q; P.push([x + (dx * Math.cos(a) - dy * Math.sin(a)) / sx, Y + dx * Math.sin(a) + dy * Math.cos(a)]); } path(P); g.fill(); }, slit = (x, Y, dx, dy, w) => { path([[x - w / sx, Y], [x + dx / sx, Y + dy], [x + w / sx, Y]]); g.fill(); };
  const out = []; for (const front of [true, false]) {
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
    // one half: up the outer edge of the strap, down its inner edge, along the neckline to the middle
    const half = s => { const inner = front ? [[0.27, 0.17], [0.4, 0.05], [0.545, -0.05], [0.6, -0.135], [0.53, -0.205], [0.34, -0.252], [0, -0.27]] : [[0.27, 0.17], [0.34, 0.03], [0.3, -0.05], [0.16, -0.11], [0, -0.125]], outer = front ? [[1.5, -0.17], [1.04, -0.178], [0.9, -0.13], [0.79, -0.06], [0.68, 0.02], [0.57, 0.17]] : [[1.5, -0.19], [1.0, -0.2], [0.78, -0.12], [0.66, -0.03], [0.6, 0.06], [0.57, 0.17]];
      return [tear(sc(outer, s), { side: -s, thorn: 0.22, len: [0.014, 0.036], amp: 0.006, down: 0.3 }), tear(sc(inner, s), { side: -s, thorn: front ? 0.24 : 0.16, len: [0.014, 0.04], amp: 0.006, down: 0.3 })]; };
    const [oL, iL] = half(1), [oR, iR] = half(-1), hem = tear([[-1.55, -0.445], [-0.9, -0.452], [-0.45, -0.428], [0, -0.44], [0.4, -0.424], [0.9, -0.455], [1.55, -0.442]], { side: -1, thorn: 0.62, len: [0.035, 0.105], step: [0.02, 0.05], amp: 0.012, down: 0.15 });
    path([...oL, ...iL, ...iR.slice().reverse(), ...oR.slice().reverse(), ...hem]); g.fill(); g.fillStyle = '#000';
    if (front) { hole(-0.74, -0.262, 0.05, 0.017, 1.05); hole(-0.66, -0.352, 0.048, 0.02, 0.5); hole(0.7, -0.33, 0.04, 0.016, -0.7); hole(0.3, -0.39, 0.034, 0.012, 0.25); slit(-0.4, -0.52, 0.035, 0.12, 0.02); slit(0.62, -0.52, -0.02, 0.11, 0.016); } else { hole(0.5, -0.24, 0.05, 0.02, 0.6); hole(-0.35, -0.33, 0.055, 0.02, -0.4); hole(-0.72, -0.24, 0.03, 0.013, 1); slit(0.2, -0.52, 0.02, 0.13, 0.02); }
    const t = document.createElement('canvas'); t.width = W; t.height = H; const q = t.getContext('2d', { willReadFrequently: true }); q.filter = 'blur(3.4px)'; q.drawImage(cv, 0, 0); out.push(q.getImageData(0, 0, W, H).data);
  }
  const D = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { D[i * 4] = out[0][i * 4]; D[i * 4 + 1] = out[1][i * 4]; D[i * 4 + 3] = 255; } const tex = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  const zS = J('uaL').z - 0.012 * k, look = p => { const u = (p.x / k + X0) / (2 * X0), v = (Y1 - (p.y - y.cl) / k) / (Y1 - Y0); if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return 0; return out[p.z > zS ? 0 : 1][(Math.floor(v * H) * W + Math.floor(u * W)) * 4] / 255; }, near = p => { let m = look(p); const q = p.clone(); for (const [dx, dy] of [[0.012, 0], [-0.012, 0], [0, 0.012], [0, -0.012]]) { q.set(p.x + dx * k, p.y + dy * k, p.z); m = Math.max(m, look(q)); } return m; };
  const dye = `vec4 q = texture2D( uMask, vec2( ( R.x / ${f5(k)} + ${f5(X0)} ) / ${f5(2 * X0)}, ( ${f5(Y1)} - ( R.y - ${f5(y.cl)} ) / ${f5(k)} ) / ${f5(Y1 - Y0)} ) ); float m = R.z > ${f5(zS)} ? q.r : q.g; if ( m < 0.5 ) discard; float e = 1.0 - smoothstep( 0.8, 0.92, m ); base = mix( base, ${vec(ink)}, e ); own = mix( own, ${vec(ink)}, e );
    float w = R.x * 9.0 + R.y * 5.0, f = sin( R.y * 58.0 + sin( R.x * 17.0 ) * 2.2 + R.x * 26.0 * sign( R.x ) ) * smoothstep( 0.30, 0.42, ( ${f5(y.cl)} - R.y ) / ${f5(k)} ); dark = max( dark, stepAA( 0.72, f, 0.0 ) );`;
  return garment(T.h, { name: 'jacket', keep: (v, p) => T.w.arm[v] < 0.7 && T.w.neck[v] < 0.8 && p.y > y.hip - 0.06 * k && near(p) > 0.2, off: (v, p) => k * off * (p.y < y.hip + 0.11 * k ? 1.9 : 1), smooth: 3, soften: 9, stiff: 0.85, hem: 0, snap: false, hide: false, field: (v, p) => [T.w.arm[v], 0], mat: { color, shade, dye, mask: tex, side: THREE.DoubleSide, at: 0.06 } });
}

// a soft white cap like those worn at the station: a band and a top that is a little fuller; only the fringe and the hair at the nape look out from under it. In units of the head's radius
export function CAP(T, skull, { C, R }) {
  const G = new THREE.Group(), white = { color: '#F4F2F9', shade: '#A9A5C6', at: 0.0 }, turn = (P, mat, w) => { const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 64); g.computeVertexNormals(); const m = new THREE.Mesh(g, cel(mat)); m.layers.enable(SHADOW_LAYER); m.frustumCulled = false; hull(m, { w, min: 1.8, max: 26, color: C.ink, smooth: true }); G.add(m); return m; };
  const top = turn([[1.02, 0.02], [1.05, 0.16], [1.09, 0.3], [1.09, 0.42], [1.03, 0.54], [0.86, 0.62], [0.54, 0.675], [0.2, 0.69], [0, 0.692]], { ...white, side: THREE.DoubleSide }, 0.006), band = turn([[1.035, -0.05], [1.075, -0.035], [1.09, 0.13], [1.07, 0.15], [1.03, 0.15], [1.01, 0.0], [1.035, -0.05]], white, 0.005);
  // soft folds of the top
  { const a = top.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = Math.atan2(x, z), f = clamp((y - 0.18) / 0.3) * clamp((0.7 - y) / 0.08), q = 1 + f * (0.018 * Math.sin(t * 5 + 1) + 0.014 * Math.sin(t * 11)); a.setXYZ(i, x * q, y + f * 0.02 * Math.sin(t * 3 + 2), z * q); } top.geometry.computeVertexNormals(); top.geometry.deleteAttribute('aSN'); for (const h of top.children) h.geometry = top.geometry; }
  for (const m of [top, band]) { const n = m.geometry.attributes.position.count; m.geometry.setAttribute('aR', m.geometry.attributes.position.clone()); m.geometry.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (!m.geometry.attributes.aSN) m.geometry.setAttribute('aSN', m.geometry.attributes.normal.clone()); }
  G.position.set(0, 0.42, -0.03); G.rotation.x = -0.2; skull.add(G); const hide = [0, 1, 2, 3, 4, 5, 6, 7, 10]; T.capOn = on => { G.visible = !!on; T.spikes.forEach((s, i) => { s.m.visible = !on || !hide.includes(i); }); return T; }; T.capOn(true); return G;
}
