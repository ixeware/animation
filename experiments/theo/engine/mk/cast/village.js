// The people round the only lit window of the Zone (episode 4, chapter V): old Nadia with her axe, the six looters.
//   const T = await makeNadia();   T.axe.visible = true (it lies in her right hand, bone handR);   T.scarfC the colours of her kerchief
//   const L = await makeLooter(i)  i 0..5: a fat one with a beard, a tall one with a hood, a small one with goggles, ...
import * as THREE from 'three';
import { person, bodyOf, pants, top, boots, hands, skirt, pleats, V, f4, vec, Hair, Layer, Surf, limbLine, dark, taper, mane, spread, strip, trim, cut, roundSec } from '../wear.js';
import { coat, shell, studs, pinned, fix, gloves, neckband } from '../tailor.js';
import { cel, hull } from '../cel.js';
import { piece, merge, cyl, sph, box, lathe, extr, poly } from '../gear.js';
import { canvasTex } from '../tex.js';
import { lerp, clamp, smooth, srand } from '../../util.js';
import { sheet } from './zone.js';

const D2 = THREE.DoubleSide, DEG = Math.PI / 180, TAU = Math.PI * 2, STEEL = ['#D5D8E2', '#7C7E9C'], WOODC = ['#B9824E', '#6E4640'];
const HO = { w: 0.003, min: 1.2, max: 12, color: '#1C141A' }, tint = (c, s, on) => `base = mix( base, ${vec(c)}, ${on} ); own = mix( own, ${vec(s)}, ${on} );`;
const tube = (pts, r, closed = false, n = 40, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), n, r, m, closed);

// the print of a kerchief on a soft mask: r the petals, g the leaves, b the middle of a rose and its pen lines. One tile is 0.30 m of cloth
let roses = null;
export function roseMask() {
  if (roses) return roses; roses = canvasTex(1024, 1024, (g, w, h) => { const r = srand(12); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    const at = (x, y, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
    const leaf = (a, l, q) => { g.save(); g.rotate(a); g.fillStyle = '#0F0'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -q, l, 0); g.quadraticCurveTo(l * 0.5, q, 0, 0); g.fill(); g.restore(); };
    const rose = (x, y, R, t) => at(x, y, () => { g.rotate(t); for (let i = 0; i < 6; i++) leaf(i / 6 * TAU + 0.3, R * (1.6 + 0.2 * (i % 2)), R * 0.42); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#F00'; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = R * (0.92 + 0.12 * Math.abs(Math.sin(a * 2.5))); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.fill();
      g.strokeStyle = '#F0F'; g.lineWidth = R * 0.115; g.lineCap = 'round'; for (let j = 0; j < 3; j++) { const q = R * (0.72 - 0.23 * j); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + j * 1.1; g.beginPath(); g.arc(0, 0, q, a, a + 1.55); g.stroke(); } } g.fillStyle = '#F0F'; g.beginPath(); g.arc(0, 0, R * 0.12, 0, 7); g.fill(); g.globalCompositeOperation = 'lighter'; });
    const bud = (x, y, R, t) => at(x, y, () => { g.rotate(t); leaf(0.5, R * 2.0, R * 0.5); leaf(-0.6, R * 1.8, R * 0.45); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#F00'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.strokeStyle = '#F0F'; g.lineWidth = R * 0.18; g.beginPath(); g.arc(0, 0, R * 0.5, 0.2, 2.6); g.stroke(); g.globalCompositeOperation = 'lighter'; });
    for (const [x, y, R, t] of [[0.24, 0.26, 0.135, 0.2], [0.76, 0.70, 0.14, 1.3], [0.74, 0.20, 0.1, 2.2], [0.22, 0.76, 0.105, 0.9]]) rose(x * w, y * h, R * w, t);
    for (const [x, y, R, t] of [[0.5, 0.45, 0.042, 0.4], [0.47, 0.02, 0.04, 2.6], [0.98, 0.46, 0.042, 4.0], [0.02, 0.02, 0.038, 1.2], [0.5, 0.92, 0.034, 5.0], [0.96, 0.92, 0.032, 3.0]]) bud(x * w, y * h, R * w, t);
  }, { aniso: 8, repeat: [1, 1] }); return roses;
}
const SC = { cloth: ['#F7ECD9', '#B6A2BC'], rose: ['#D9382E', '#8E1F3A'], leaf: ['#4F9A56', '#2C5E55'], mid: ['#8E1A2C', '#5A1230'] };
const print = (uv, on = '1.0') => `{ vec4 mk = mask( ${uv} ) * ${on}; ${tint(SC.leaf[0], SC.leaf[1], 'mk.g * ( 1.0 - mk.r )')} ${tint(SC.rose[0], SC.rose[1], 'mk.r')} ${tint(SC.mid[0], SC.mid[1], 'mk.b')} }`;

// a kerchief over the hair, tied under the chin. K: a Hair of the face (it knows the skull)
export function kerchief(T, K, { top: el = 41, side = 72, low = 60, puff = 1 } = {}) {
  const k = T.k, L = T.F.L, f0 = K.hit(0, 0).p, bk = K.hit(180, 4).p, sd = Math.abs(K.hit(90, 8).p.x), tp = K.hit(0, 86).p.y, ey = L.ey, C = V(0, ey, lerp(bk.z, f0.z, 0.5)), G = new THREE.Group(), O = V(0, ey, f0.z), at = p => p.clone().sub(O);
  const ax = sd * lerp(1.06, 1.12, puff), up = (tp - ey) * lerp(1.06, 1.1, puff), dn = 0.128 * k, zf = (f0.z - C.z) * 1.05, zb = (C.z - bk.z) * lerp(1.1, 1.17, puff);
  // the cloth: an egg round the head that never lies closer to the skull than the hair under it; at the bottom it is drawn in to the knot under the chin
  const dirOf = (th, ph) => V(Math.sin(ph) * Math.sin(th), Math.sin(ph) * Math.cos(th), Math.cos(ph)), ell = d => 1 / Math.sqrt((d.x / ax) ** 2 + (d.y / (d.y > 0 ? up : dn)) ** 2 + (d.z / (d.z > 0 ? zf : zb)) ** 2), NT = 48, NP = 30, RR = [];
  for (let j = 0; j <= NP; j++) for (let i = 0; i < NT; i++) { const d = dirOf(i / NT * TAU, j / NP * Math.PI), e = ell(d), h = d.y > -0.35 && d.z < 0.86 ? T.F.S.ray(C.clone().addScaledVector(d, 0.4 * k), d.clone().negate()) : null; RR.push(h ? clamp(h.p.distanceTo(C) + 0.0135 * k, e, e * 1.16) : e); }
  for (let q = 0; q < 3; q++) { const Z = RR.slice(); for (let j = 1; j < NP; j++) for (let i = 0; i < NT; i++) RR[j * NT + i] = Math.max(Z[j * NT + i] * 0.5 + (Z[j * NT + (i + 1) % NT] + Z[j * NT + (i + NT - 1) % NT] + Z[(j - 1) * NT + i] + Z[(j + 1) * NT + i]) * 0.125, ell(dirOf(i / NT * TAU, j / NP * Math.PI))); }
  const rad = (th, ph) => { const u = ((th / TAU) % 1 + 1) % 1 * NT, v = clamp(ph / Math.PI) * NP, i = Math.floor(u), j = Math.min(NP - 1, Math.floor(v)), a = u - i, b = v - j, g = (jj, ii) => RR[jj * NT + ii % NT]; return lerp(lerp(g(j, i), g(j, i + 1), a), lerp(g(j + 1, i), g(j + 1, i + 1), a), b); };
  const egg = (th, ph) => { const d = dirOf(th, ph), p = C.clone().addScaledVector(d, rad(th, ph)), low2 = smooth(clamp((ey - 0.03 * k - p.y) / (0.09 * k))); p.x *= lerp(1, 0.86, low2 * smooth(clamp(d.z + 0.6))); return p; };
  const hole = th => { const c = Math.cos(th), s2 = Math.sin(th) ** 2; return (c > 0 ? lerp(el, side, Math.pow(s2, 0.9)) : lerp(low, side, Math.pow(s2, 1.4))) * DEG; }, N = 84, ring = f => Array.from({ length: N }, (_, i) => f(i / N * TAU));
  const M = 24, rows = []; for (let j = 0; j <= M; j++) rows.push(ring(th => { const u = j / M, ph = lerp(hole(th), Math.PI * 0.995, u), dnw = smooth(clamp(-Math.cos(th) * 1.4)), g = 1 + 0.012 * Math.exp(-u * 5) * Math.cos(th * 13) + 0.014 * dnw * Math.sin(th * 22 + u * 3) * (1 - u); return at(egg(th, ph).sub(C).multiplyScalar(g).add(C)); }));
  // its print: unrolled from the crown, so the roses lie flat on the top of the head
  const geo = sheet(rows, true); { const P = geo.attributes.position, U = geo.attributes.uv, q = V(), pole = V(0, up, -0.02 * k); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).add(O).sub(C); const a = Math.atan2(q.x, q.z), dir = q.clone().normalize(), e = Math.acos(clamp(dir.dot(pole.clone().normalize()), -1, 1)), rho = e * 0.112 * k; U.setXY(i, 0.5 + Math.sin(a) * rho / (0.25 * k), 0.36 + Math.cos(a) * rho / (0.25 * k)); } }
  const fold = `{ float a = atan( R.x, - R.y ), low = step( R.y, -0.02 ) * step( -0.12, R.z ); float l = 0.0; for ( int i = 0; i < 4; i ++ ) { float s = i < 2 ? 1.0 : -1.0, o = ( i == 0 || i == 2 ) ? 0.34 : 0.62; l += pen( ( a * s - o - R.y * 1.2 ) * 0.12, 0.0016 ) * band( R.y, -0.115, -0.03 - 0.02 * float( i ) ); } l = clamp( l, 0.0, 1.0 ) * low; base = mix( base, own, l * 0.9 ); own = mix( own, own * 0.7, l ); }`;
  piece(G, geo, SC.cloth, { w: 0.0034, max: 14, side: D2, mask: roseMask(), dye: print('F') + fold });
  // the hem round the face
  const rim = ring(th => at(egg(th, hole(th)))); piece(G, tube(rim, 0.0052 * k, true, 90, 8), ['#EADBC4', '#A892B0'], { w: 0.0026, max: 11 });
  // the knot under the chin and its two ends
  const kn = at(egg(Math.PI, hole(Math.PI))).add(V(0, -0.006 * k, 0.004 * k)); piece(G, sph(1, [0, 0, 0], [0.019 * k, 0.015 * k, 0.014 * k]).translate(kn.x, kn.y, kn.z), SC.cloth, { w: 0.0028, max: 11, dye: `float l = pen( R.x - 0.2 * R.y, 0.0014 ); base = mix( base, own, l );` });
  const end = poly([[0, 0], [0.02, -0.014], [0.034, -0.05], [0.03, -0.088], [0.012, -0.074], [-0.012, -0.082], [-0.018, -0.044], [-0.012, -0.012]]);
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.copy(kn).add(V(s * 0.006 * k, -0.004 * k, 0.003 * k)); g.rotation.set(0.34, s * 0.35, s * 0.42); g.scale.set(s * k, k, k); G.add(g); const e = extr(end, 0.0042, 0.0012, 8); piece(g, e, SC.cloth, { w: 0.0026, max: 11, side: D2, mask: roseMask(), dye: print('R.xy / 0.3 + vec2( 0.31, 0.3 )') + ` float l = pen( R.x - 0.006 + 0.1 * R.y, 0.0011 ) * step( R.y, -0.008 ) * step( -0.06, R.y ); base = mix( base, own, l );` }); }
  fix(T, 'head', G, O); T.scarf = G;
  T.bare = () => cut(T.h, (v, p) => { if (T.w.neck[v] < 0.75 || p.y < ey - 0.085 * k) return false; const d = p.clone().sub(C), th = Math.atan2(d.x, d.y), ph = Math.acos(clamp(d.z / d.length(), -1, 1)); return ph > hole(th) + 9 * DEG; });
  // the corner that hangs down the back
  T.scarfB = strip(T, { p: [0, (ey - 0.074 * k) / k, (C.z - zb * 0.8) / k], w: [0.17, 0.02], len: 0.175, bone: 'head', dir: [0, 0.15, -1], on: ['chest', 'spine', 'neck', 'clavL', 'clavR'], color: SC.cloth[0], shade: SC.cloth[1], nu: 5, nv: 6, mask: roseMask(), dye: print('vec2( ( F.x - 0.5 ) * 0.5 + 0.7, F.y * 0.6 + 0.1 )'), lines: 1, margin: 0.03, tilt: 0 });
  return G;
}

// an axe for a woodpile: its handle along +y, the hand at 0, the blade looks to +x
export function makeAxe({ len = 0.62, s = 1 } = {}) {
  const G = new THREE.Group(), h = new THREE.CatmullRomCurve3([V(0.008, -0.13, 0), V(0, -0.05, 0), V(-0.004, 0.1, 0), V(0.004, len * 0.55, 0), V(0, len, 0)]), hg = new THREE.TubeGeometry(h, 30, 0.0165, 10).scale(1, 1, 0.72);
  piece(G, merge([hg, sph(0.02, [0.009, -0.132, 0], [1.1, 0.8, 0.8])]), WOODC, { w: 0.0036, max: 12, ink: '#2A1820', dye: `float l = pen( R.x + 0.004 * sin( R.y * 22.0 ) - 0.003, 0.0016 ) * step( fract( R.y * 4.3 ), 0.62 ); base = mix( base, own, l * 0.8 ); float t = step( ${f4(len - 0.13)}, R.y ); base = mix( base, base * vec3( 0.86, 0.84, 0.9 ), t );` });
  const b = poly([[-0.052, -0.036], [-0.012, -0.034], [0.03, -0.044], [0.085, -0.074], [0.112, -0.082], [0.124, -0.04], [0.128, 0.004], [0.12, 0.05], [0.106, 0.07], [0.07, 0.05], [0.028, 0.036], [-0.012, 0.034], [-0.052, 0.036]]), e = extr(b, 0.034, 0.004, 14), P = e.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), q = clamp((x - 0.02) / 0.1); P.setZ(i, P.getZ(i) * lerp(1, 0.06, Math.pow(q, 0.8))); } e.computeVertexNormals(); e.translate(0, len - 0.045, 0);
  piece(G, e, ['#8E93A8', '#4A4D6A'], { w: 0.0038, max: 12, ink: '#161420', dye: `float y = R.y - ${f4(len - 0.045)}, ed = length( vec2( R.x - 0.01, y * 0.55 ) ), on = stepAA( 0.088, ed, 0.0 ) * step( 0.04, R.x ); ${tint('#F2F4FA', '#A8ACC8', 'on')} float l = pen( ed - 0.088, 0.0016 ) * step( 0.04, R.x ); base = mix( base, ${vec('#2E3048')}, l ); float r = stepAA( 0.62, noise3( R * 40.0 ), 0.0 ) * ( 1.0 - on ); base = mix( base, ${vec('#A86A48')}, r * 0.7 ); own = mix( own, ${vec('#5E3A40')}, r * 0.7 );` });
  G.scale.setScalar(s); return G;
}

// ---- Nadia, seventy-four: small and wide, a kerchief with roses, a quilted jacket, rubber boots ---------------------------------------------------------------------------------
export async function makeNadia(o = {}) {
  const C = { skin: '#EDC3A2', shade: '#B27A6A', ink: '#20161B', line: '#AC6C58', dark: '#5E322C', ...(o.C || {}) }, k = o.k ?? 1.0, J = ['#4C7896', '#2B4468'], S = ['#6E3550', '#3E1C3C'], H = ['#E9E6EE', '#A29DBA'];
  const T = await person('nadia', { k, C, wide: o.wide ?? 0.0088, face: { rest: { smile: 0.05, slit: 0.34, press: 0.3, browUp: -0.05 }, ink: '#4E2A28', dark: '#1D1316', iris: '#5C7F96', ring: '#22323E', brow: { h: 1.55, in: 1.0, tail: 0.7, arch: 0.9, tilt: 0.3, color: '#D6D1DE', line: 0.8 }, lid: { w: 1.4, wing: 0.55, lash: 0, low: 1.0 }, lines: { fold: 1.7, fore: 4, cheek: 1.6, frown: 0.9 }, crow: 2.3, bags: 1.5, nose: { side: 1, w: 1.15, shade: '#D29A80' }, mouth: { w: 0.98, tick: 1.3 }, irisSize: 0.94, eyeGrow: 0.98, blush: '#E99C82', ...(o.face || {}) } });
  const { y } = T, wst = y.waist; hands(T, { w: 1.15, knuckle: 1.7, tendon: 1.7 });
  // boots of rubber, thick stockings, a skirt with an apron
  pants(T, { name: 'socks', tight: true, top: y.hip - 0.02 * k, low: y.ank - 0.02 * k, puff: [0.006, 0.006, 0.006], color: '#C9B8A4', shade: '#84708A', folds: 0 });
  boots(T, { top: lerp(y.ank, y.knee, 0.74), color: '#3E3A4C', shade: '#1D1A2A', sole: '#8E3B36', off: 0.03, size: 1.14, cuff: { color: '#8E3B36', shade: '#4E1E30', h: 0.022, t: 0.006 }, dye: `float g = band( R.x * sign( R.x ), 0.115, 0.128 ) * step( 0.0, R.z ); base = mix( base, ${vec('#8F8CB0')}, g * 0.8 );` });
  T.skirt = skirt(T, { name: 'skirt', y0: wst - 0.03 * k, y1: y.ank + 0.17 * k, r0: 0.014, r1: [0.29, 0.28], pow: 2.1, nu: 18, nv: 8, color: S[0], shade: S[1], fold: pleats(12, 0.016, { seed: 5, top: 0.0, pow: 1.4 }), lines: 10, margin: 0.018, dye: `{ vec2 q = vec2( F.x * 26.0, F.y * 11.0 ); q.x += 0.5 * mod( floor( q.y ), 2.0 ); vec2 c = fract( q ) - 0.5; float d = 1.0 - stepAA( 0.13, length( c * vec2( 1.0, 1.05 ) ), 0.0 ); ${tint('#F2C9A0', '#A8788A', 'd * 0.95')} float hm = band( F.y, 0.93, 1.01 ); ${tint('#D9A24A', '#8A5A4A', 'hm')} }` });
  T.apron = strip(T, { p: [0, (y.hip + 0.05 * k) / k, (bodyOf(T).sec(y.hip + 0.03 * k).zc + bodyOf(T).sec(y.hip + 0.03 * k).rz) / k + 0.034], w: [0.25, 0.36], len: (y.hip - y.knee) / k + 0.09, color: '#F3EFE6', shade: '#A9A2BE', nu: 6, nv: 7, over: T.skirt, overM: 0.014, margin: 0.04, lines: 3, dye: `{ float e = min( F.x, 1.0 - F.x ), hm = max( band( F.y, 0.86, 0.9 ), band( F.y, 0.93, 0.95 ) ); ${tint('#D9382E', '#8E1F3A', 'hm')} vec2 q = vec2( F.x * 9.0, ( F.y - 0.78 ) * 14.0 ); vec2 c = fract( q ) - 0.5; float d = ( 1.0 - stepAA( 0.3, abs( c.x ) + abs( c.y ), 0.0 ) ) * band( q.y, 0.0, 1.0 ); ${tint('#4F9A56', '#2C5E55', 'd')} }` });
  // the quilted jacket: channels of wadding, down the trunk and along the sleeves
  const A0 = T.AX.L, u = A0.u, ch = 0.044 * k, quilt = `{ vec2 a = vec2( abs( R.x ) - ${f4(A0.a.x)}, R.y - ${f4(A0.a.y)} ), uu = normalize( vec2( ${f4(u.x)}, ${f4(u.y)} ) ); float al = dot( a, uu ), ac = dot( a, vec2( - uu.y, uu.x ) ), sl = step( 0.03, al ) , q = mix( ( abs( R.x ) + 0.02 * ${f4(k)} ) / ${f4(ch)}, ac / ${f4(ch * 0.92)} + 0.5 + step( R.z, ${f4(A0.a.z)} ) * 0.37, sl ), f = fract( q ), l = 1.0 - smoothstep( 0.0, 1.0, min( f, 1.0 - f ) * ${f4(ch / 0.0024)} / 1.6 );
      float lo = stepAA( 0.7, f, 0.0 ), hi = band( f, 0.2, 0.44 ); base = mix( base, base * vec3( 0.86, 0.87, 0.92 ), lo ); base = mix( base, base * vec3( 1.13, 1.11, 1.07 ), hi ); base = mix( base, ${vec('#22355A')}, l ); own = mix( own, ${vec('#182546')}, l ); float st = pen( al - 0.03, 0.0022 ); base = mix( base, ${vec('#22355A')}, st ); }`;
  const plk = `{ float on = step( abs( R.x - ${f4(0.012 * k)} ), ${f4(0.02 * k)} ) * step( 0.0, R.z ) * step( R.y, ${f4(y.cl + 0.02 * k)} ); base = mix( base, ${vec(J[0])}, on ); own = mix( own, ${vec(J[1])}, on ); float e = pen( abs( R.x - ${f4(0.012 * k)} ) - ${f4(0.02 * k)}, 0.0022 ) * step( 0.0, R.z ) * step( R.y, ${f4(y.cl + 0.02 * k)} ); base = mix( base, ${vec('#1E2C4E')}, e ); } { vec2 q = vec2( R.x + ${f4(0.115 * k)}, R.y - ${f4(wst + 0.0 * k)} ); float b = max( abs( q.x ) - ${f4(0.046 * k)}, abs( q.y ) - ${f4(0.042 * k)} ), on = ( 1.0 - stepAA( 0.0, b, 0.0 ) ) * step( 0.0, R.z ); ${tint('#C2593E', '#7A2E40', 'on')} float e = pen( b, 0.0024 ) * step( 0.0, R.z ), s2 = pen( b + 0.006, 0.0014 ) * step( 0.45, fract( ( q.x + q.y ) * 90.0 ) ) * step( 0.0, R.z ); base = mix( base, ${vec('#3E1626')}, e ); base = mix( base, ${vec('#F6D8A0')}, s2 ); }`;
  T.jacket = top(T, { name: 'jacket', sleeve: 1.82, hem: y.hip - 0.045 * k, neck: { w: 0.05, v: 0.0, back: 0.05 }, off: [0.034, 0.078, 0.03], end: 0.022, color: J[0], shade: J[1], smoothN: 16, soften: 7, stiff: 0.7, at: 0.08, collar: { h: 0.05, t: 0.014, color: '#7A4A36', shade: '#42263A' }, cuffs: { h: 0.034, t: 0.012, color: '#7A4A36', shade: '#42263A' }, band: { h: 0.03, in: 0.02, color: '#3E6482', shade: '#233A5C' }, dye: quilt + plk });
  studs(T, 'jacket', [0, 1, 2, 3].map(i => [0.012 * k, lerp(y.hip + 0.05 * k, y.cl - 0.05 * k, i / 3)]), { r: 0.0105, color: '#E8B84A', shade: '#8E5A36', ow: 0.0024 });
  { const Sf = new Surf(T.h, 'jacket'), L = new Layer(T.h, 'jacket', { surf: Sf, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }); for (const Q of ['L', 'R']) for (const [b, t, d, len, turn, lw] of [['ua', 0.84, 60, 0.16, 50, 6], ['fa', 0.08, 66, 0.15, -50, 6], ['fa', 0.26, 100, 0.12, -40, 4.5], ['ua', 0.84, 250, 0.12, 46, 5]]) limbLine(L, Sf, T.h, Q, [[b, t, d - turn / 2], [b, t + len * 0.45, d], [b, t + len, d + turn / 2]], { w: lw, color: '#1E2C4E', press: taper(0.1, 0.65, 0.06) }); L.done(); }
  // white hair with a parting under the kerchief
  const K = T.hair = new Hair(T.F, { color: H[0], shade: H[1], hi: '#FFFFFF', ink: C.ink, w: 0.003 }); K.cap({ line: [[0, 47], [18, 43], [36, 34], [52, 22], [64, 8], [78, 4], [92, 12], [120, 0], [180, -10]], t: 0.007, n: 90, rows: 12, ticks: 18, tickC: H[1], tickW: 1.1, combed: 50, combC: '#9A94B2', combW: 1.4 }); K.done();
  kerchief(T, K, {}); T.axe = makeAxe({ s: k }); T.axe.visible = false; T.h.attach('handR', T.axe); T.axe.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
  T.gear = { axe: T.axe }; T.done(); T.bare(); return T;
}
