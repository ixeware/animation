// The bakery's window as a real one: a bay with a back wall, shelves, loaves and cakes on stands. It stands before the painted display of street.js (far shots keep that one).
//   const bay = bayOn(K.worlds.street, ST);   bay(true) in a shot: the display is real, the glass and its broken edges stand at its front (BAYZ nearer to the street); the next reset of the street puts it away
// Local axes of the shop front: +x to the right, y up, +z out into the street; the bay is 8 m wide, its middle at x -1.45, its front at z 0.46
import * as THREE from 'three';
import { piece, merge, cyl, sph, box, lathe } from './gear.js';
import { canvasTex } from './tex.js';
import { cel } from './cel.js';
import { vec } from './wear.js';
import { srand, lerp } from '../util.js';

export const BAYZ = 0.46;
export function makeBay({ x = -1.45, w = 8.0, y0 = 0.76, y1 = 2.92 } = {}) {
  const G = new THREE.Group(), r = srand(12), D = BAYZ, WOOD = ['#8E563F', '#4A2A34'], DARK = ['#7C4A3A', '#3E2430'], SHELF = ['#C98E58', '#7A4A44'], F = { smooth: false, w: 0.007, max: 9 };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.1, y1 - y0 + 0.1), cel({ color: '#ffffff', flat: true, map: canvasTex(16, 256, (g, a, b) => { const l = g.createLinearGradient(0, 0, 0, b); l.addColorStop(0, '#FFE9AE'); l.addColorStop(0.5, '#FBCB72'); l.addColorStop(1, '#E9A24C'); g.fillStyle = l; g.fillRect(0, 0, a, b); }) })); back.position.set(x, (y0 + y1) / 2, 0.13); G.add(back);
  piece(G, merge([box(w + 0.36, 0.09, D + 0.06, [x, y0 - 0.045, D / 2]), box(w + 0.24, y0 - 0.09, 0.08, [x, (y0 - 0.09) / 2, D - 0.03]), box(w + 0.3, 0.1, D + 0.02, [x, y1 + 0.05, D / 2])]), WOOD, F); piece(G, merge([-1, 1].map(s => box(0.14, y1 - y0 + 0.1, D, [x + s * (w / 2 + 0.07), (y0 + y1) / 2, D / 2]))), DARK, F);
  piece(G, merge([-2.8, -0.1].map(q => box(0.085, y1 - y0, 0.085, [q, (y0 + y1) / 2, D - 0.02]))), DARK, F); const SH = [1.52, 2.14]; piece(G, merge(SH.map(y => box(w - 0.06, 0.045, 0.27, [x, y, 0.27]))), SHELF, { ...F, w: 0.005 });
  // loaves: round ones and long ones on the shelves
  const R = [], L = []; let q = 0; for (const [j, y] of SH.entries()) for (q = x - w / 2 + 0.24; q < x + w / 2 - 0.16;) { const long = (Math.floor(q * 1.3) + j) % 2 === 0, n = 0.1 + 0.02 * r(), z = 0.27 + 0.02 * r(); if (long) { L.push(new THREE.SphereGeometry(1, 20, 12).scale(0.066 + 0.008 * r(), 0.062, 0.15).rotateX(-0.2).rotateY((r() - 0.5) * 0.3).translate(q, y + 0.085, z)); q += 0.165; } else { R.push(new THREE.SphereGeometry(1, 24, 14).scale(n * 1.18, n * 0.78, n * 1.1).translate(q + 0.04, y + 0.022 + n * 0.7, z)); q += 0.29; } }
  const cut = f => `float s = band( fract( ${f} ), 0.0, 0.2 ); base = mix( base, ${vec('#F8D79A')}, s ); own = mix( own, ${vec('#C08A5E')}, s );`; piece(G, merge(L), ['#D9964A', '#8E5038'], { w: 0.0052, max: 9, dye: cut('R.z * 13.0 + R.x * 2.0') }); piece(G, merge(R), ['#C97F3C', '#7E4434'], { w: 0.0056, max: 10, dye: cut('( R.x + R.z ) * 10.5') });
  // cakes: a plate on a foot, two layers, icing that runs down, cherries
  const KIND = [['#F6E4C8', '#B99AA4', '#F29BB4', '#A8587E'], ['#9A5A3E', '#5A3038', '#FFF4E2', '#BFA9CC'], ['#F2B9C6', '#A8688E', '#FFF6EA', '#BFA9CC'], ['#F3D9A6', '#A98468', '#7A4230', '#46222E']], at = []; for (let i = 0; i < 11; i++) { const cx = lerp(x - w / 2 + 0.38, x + w / 2 - 0.38, i / 10); if (Math.min(Math.abs(cx + 2.8), Math.abs(cx + 0.1)) < 0.05) continue; at.push([cx, i]); }
  piece(G, merge(at.map(([cx]) => lathe([[0.0001, 0], [0.11, 0], [0.105, 0.012], [0.024, 0.03], [0.02, 0.085], [0.05, 0.1], [0.25, 0.108], [0.256, 0.122], [0.0001, 0.124]], 30).translate(cx, y0, 0.25))), ['#F4F1F8', '#A9A2C6'], { w: 0.0045, max: 8 });
  const red = []; for (const [cx, i] of at) { const [c0, c1, d0, d1] = KIND[i % 4], tall = i % 3 === 1 ? 0.3 : 0.22, rad = i % 3 === 1 ? 0.165 : 0.205, y = y0 + 0.124, g = lathe([[0.0001, 0], [rad, 0], [rad + 0.004, 0.012], [rad + 0.004, tall - 0.03], [rad - 0.02, tall], [0.0001, tall + 0.004]], 36); piece(G, g, [c0, c1], { w: 0.0055, max: 10, p: [cx, y, 0.25], dye: `float a = atan( R.z, R.x ), e = ${(tall * 0.62).toFixed(3)} + 0.028 * sin( a * 7.0 + ${i}.0 ) + 0.016 * sin( a * 13.0 ), t = stepAA( e, R.y, 0.0 ), l = pen( R.y - e, 0.004 ), m = pen( R.y - ${(tall * 0.3).toFixed(3)}, 0.006 ); base = mix( base, ${vec(d1)}, m * 0.7 ); base = mix( base, ${vec(d0)}, t ); own = mix( own, ${vec(d1)}, t ); base = mix( base, ${vec('#3A1E2C')}, l * 0.8 );` }); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283 + i; red.push(sph(0.026, [cx + Math.cos(a) * rad * 0.66, y + tall + 0.02, 0.25 + Math.sin(a) * rad * 0.66], [1, 1, 1], 12)); } }
  piece(G, merge(red), ['#D8303A', '#7A1636'], { w: 0.004, max: 7 }); G.visible = false;
  return { group: G, on(k, front = []) { G.visible = k; for (const o of front) { o.userData.z0 ??= o.position.z; o.position.z = o.userData.z0 + (k ? BAYZ - 0.05 : 0); } return this; } };
}
// one bay for a street, whoever asks for it; world: K.worlds.street
export function bayOn(world, ST) {
  if (ST.bay) return ST.bay; const B = makeBay(), r0 = world.reset; ST.bakery.group.add(B.group); ST.bay = k => B.on(k, ST.bakery.front); world.reset = c => { ST.bay(false); r0(c); }; return ST.bay;
}
