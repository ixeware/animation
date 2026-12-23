// A comparison one can stand on: painted pillars that grow out of a sheet of graph paper the size of a field, under a big sky. Whoever is compared stands on top.
//   const R = makePillars([{ x, col, label }, ...], { unit: 0.42 })   R.set([height in units, ...]) -> the tops are at R.top(i) metres;  R.high(0..1): the sky and the clouds of a great height round y
import * as THREE from 'three';
import { piece, merge, box, sph } from './gear.js';
import { canvasTex } from './build.js';
import { cel } from './cel.js';
import { noonSky } from './arena.js';
import { skyDome } from './town.js';
import { vec, f4 } from './wear.js';
import { srand } from '../util.js';

export function makePillars(list, { unit = 0.42, w = 0.72, tall = 6, far = 420 } = {}) {
  const G = new THREE.Group(), R = { group: G, P: [], unit }, low = noonSky({ top: '#2F7FE0', mid: '#7FBDF4', low: '#E4F0F4', seed: 9, n: 26 }), up = new THREE.Group(); G.add(low); up.add(skyDome({ top: '#0A1A54', mid: '#2A72DA', low: '#D3EEFB', h0: 0.46 })); G.add(up); up.visible = false;
  // the ground is graph paper
  piece(G, new THREE.PlaneGeometry(260, 260, 1, 1).rotateX(-Math.PI / 2), ['#F6E9CE', '#C9B4B4'], { w: 0, dye: `vec2 q = abs( fract( R.xz / ${f4(unit)} + 0.5 ) - 0.5 ) * ${f4(unit)}, b = abs( fract( R.xz / ${f4(unit * 5)} + 0.5 ) - 0.5 ) * ${f4(unit * 5)}; float d = length( R.xz ), k = 1.0 - smoothstep( 9.0, 24.0, d ), l = max( ( 1.0 - stepAA( 0.0055, min( q.x, q.y ), 0.0 ) ) * 0.5 * k, ( 1.0 - stepAA( 0.012, min( b.x, b.y ), 0.0 ) ) * ( 1.0 - smoothstep( 20.0, 60.0, d ) ) * 0.8 ); base = mix( base, ${vec('#8DB6D6')}, l ); own = mix( own, ${vec('#7A8FBE')}, l );` });
  // a sea of clouds under the one who went too high
  const sea = new THREE.Group(); { const r = srand(5), A = [], B = [], lump = (L, x, y, z, s) => { L.push(sph(s, [x, y, z], [1.6, 0.6, 1.3], 20)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r(), d = s * (0.5 + 0.65 * r()), q = s * (0.36 + 0.34 * r()); L.push(sph(q, [x + Math.sin(a) * d * 1.35, y + s * (0.12 + 0.34 * r()), z + Math.cos(a) * d], [1.1, 0.92, 1.05], 16)); } L.push(sph(s * 0.62, [x + s * 0.2 * (r() - 0.5), y + s * 0.62, z], [1.1, 0.95, 1.05], 18)); };
    for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 5.5 + 62 * Math.sqrt(r()), s = 1.7 + 1.9 * r() + d * 0.055; lump(i % 2 ? A : B, Math.sin(a) * d, -s * 0.7, Math.cos(a) * d - 6, s); } piece(sea, new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2).translate(0, -4.2, 0), null, { w: 0, mat: cel({ color: '#CFE4F8', shade: '#A9BCEC', shadow: 0 }) }); piece(sea, merge(A), null, { w: 0, mat: cel({ color: '#FFFFFF', shade: '#B9C6F2', shadow: 0 }) }); piece(sea, merge(B), null, { w: 0, mat: cel({ color: '#FFF8EE', shade: '#C3C6F2', shadow: 0 }) }); } up.add(sea);
  list.forEach((o, i) => {
    const g = new THREE.Group(), H = o.long || tall, c = o.col, m = piece(g, new THREE.BoxGeometry(w, H, w).translate(0, -H / 2, 0), c, { w: 0.005, max: 15, smooth: false, dye: `float y = - R.y / ${f4(unit)}, t = abs( fract( y + 0.5 ) - 0.5 ) * ${f4(unit)}, five = step( abs( fract( y / 5.0 + 0.5 ) - 0.5 ), 0.09 ), side = step( ${f4(w * 0.5 - 0.17)}, R.x ) + five * step( ${f4(w * 0.5 - 0.3)}, R.x ); float l = ( 1.0 - stepAA( 0.012, t, 0.0 ) ) * min( side, 1.0 ) * step( 0.5, y ) * step( ${f4(w * 0.499)}, R.z ); base = mix( base, own * 0.62, l );` }); void m;
    if (o.label) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, w * 0.624).translate(-w * 0.0, -w * 0.4, w / 2 + 0.004), cel({ color: '#ffffff', shade: '#B79AB4', at: 0.0, map: canvasTex(720, 468, (q, W, H2) => { q.fillStyle = c[0]; q.fillRect(0, 0, W, H2); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `${o.label.length > 3 ? 250 : 420}px Marker`; q.lineJoin = 'round'; q.strokeStyle = '#2A1830'; q.lineWidth = 56; q.strokeText(o.label, W / 2, H2 / 2 + 12); q.fillStyle = '#FFF6DC'; q.fillText(o.label, W / 2, H2 / 2 + 12); }) })); t.frustumCulled = false; g.add(t); }
    g.position.x = o.x; g.position.z = o.z || 0; G.add(g); R.P.push(g);
  });
  R.set = hs => { hs.forEach((h, i) => { R.P[i].position.y = h * unit; R.P[i].visible = h > 0.01; }); return R; }; R.top = i => R.P[i].position.y;
  R.high = (k, y = 0) => { low.visible = k < 0.5; up.visible = k >= 0.5; up.position.y = y; sea.position.y = -9; return R; }; void far; return R;
}
