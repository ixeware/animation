// Theo in the drawn look: a slim muscular body under the ball of a head. The charcoal track jacket with the orange stripe has its
// sleeves pushed up, so the white forearms and hands show; short black spikes, heavy lids, white sneakers with an orange sole.
//   const T = await makeTheo();  scene.add(T.root);   { wear: 'pajamas', asset: 'theo6' | 'theo11', k, R } dresses him for the night, or makes him younger
//   { wear: 'tank', asset: 'theo90' } his body after ten years in the Zone: a torn orange tank top, bare arms, veins that shine (T.veins.set({ grow, k, wave }), engine/mk/veins.js)
//   { wear: 'sweater', asset: 'theo30' | 'theo50' | 'theo70', bare: true } the years between: Nadia's grey sweater with the orange stripe, sleeves pushed up, veins on his forearms; bare: no shoes
//   { wear: 'whites' } the first night at work: white jacket, trousers and cap, the orange top under them;  T.capOn(false) takes the cap off
//    T.pose({...});  T.face(THEO.smirk);  T.apply(t, { wind })
import * as THREE from 'three';
import { Human, loadHuman, eul, weldNormals } from './human.js';
import { cel, hull, hullMat, rgb, hexOf, mulc, LIGHT, SHADOW_LAYER, smoothNormals, ownLight } from './cel.js';
import { Surf, Layer } from './skin.js';
import { Body } from './soft.js';
import { garment, trim, cut, refine, boneWeight, handInk, fistInk, shut, armInk, limb, limbLine, roundSec, toeInk } from './body.js';
import { taper, Strokes, inkMat } from './ink.js';
import { FaceDecal, decalGeo } from '../faces.js';
import { drawTheoFace, THEO } from '../../world/theo.js';
import { tube, bez } from '../geo.js';
import { makeVeins, ROADS } from './veins.js';
import { tornTank, CAP } from './rags.js';
import { lerp, clamp, smooth, DEG, noise1 } from '../util.js';

export { THEO };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), f4 = x => x.toFixed(5);

export const COL = { white: '#F3F0F8', shade: '#A29FC2', ink: '#0F0C16', line: '#9C93C0', night: '#3D2E66', jacket: '#3E4054', jacketS: '#24243A', stripe: '#F28A1E', stripeS: '#A94F2C', trim: '#2A2B3A', trimS: '#1A1A28', pants: '#2C2E44', pantsS: '#1B1B2C', shoe: '#F1EFF6', sole: '#F28A1E', soleS: '#A94F2C', hair: '#26222F', hairS: '#17141F', hairHi: '#8E86A6' };

// night clothes: charcoal with one wide orange stripe across the chest
export const PJ = { jacket: '#43424F', jacketS: '#27253A', stripe: '#F28A1E', stripeS: '#A94F2C', trim: '#43424F', trimS: '#27253A', pants: '#3B3A47', pantsS: '#232134' };
// after ten years: an orange tank top in rags, black trousers;  the first night: the white suit of the station
export const TK = { white: '#E9E2EE', shade: '#A098BD', line: '#8C7FA8', jacket: '#F9760F', jacketS: '#B4431A', trim: '#D95A12', trimS: '#8E3417', pants: '#2B2934', pantsS: '#17151F', stripe: '#F28A1E' };
export const WH = { jacket: '#F1EFF7', jacketS: '#A9A5C6', trim: '#F1EFF7', trimS: '#A9A5C6', pants: '#ECEAF4', pantsS: '#A29EC0', shoe: '#F1EFF6', sole: '#D9D5E4', soleS: '#8F8AA8', fold: '#8F8AB2' };
// the sweater an old woman knitted for a man twice his size
export const SW = { jacket: '#8E92A6', jacketS: '#4F5278', stripe: '#F28A1E', stripeS: '#A94F2C', trim: '#7E8298', trimS: '#45486C', pants: '#2B2934', pantsS: '#17151F', fold: '#0F0E1C' };
export async function makeTheo(o = {}) {
  const tk = o.wear === 'tank', wh = o.wear === 'whites', sw = o.wear === 'sweater', pj = o.wear === 'pajamas' || wh, bare = o.bare ?? (pj && !wh), C = { ...COL, ...(tk ? TK : wh ? WH : sw ? SW : pj ? PJ : {}), ...(o.colors || {}) }, k = o.k ?? 0.93, R = o.R ?? 0.176, D0 = await loadHuman(o.asset || (tk ? 'theo90' : 'theo')), yV = D0.bones[D0.byName.clavL].h.y * k - (tk ? -0.055 : 0.15) * k, yB = D0.bones[D0.byName.thL].h.y * k + (tk ? -0.07 : 0.02) * k,      // yB: where the jacket ends; when he bends, the body under its hem shows in the colour of the trousers, not white
    // the neck under the ball is always in its shadow, whatever shines: a cast shadow is ragged there, a lamp draws a strip
    A = new Human(D0, { k, mats: { skin: { color: C.white, shade: C.shade, at: 0.02, dye: `if ( abs( R.x ) < ${f4(0.1 * k)} && R.y > ${f4(yV)} ) dark = 2.0; if ( abs( R.x ) < ${f4(0.2 * k)} && abs( R.y - ${f4(yB)} ) < ${f4(0.12 * k)} ) { base = vec3( ${rgb(C.pants).toArray().map(f4)} ); own = vec3( ${rgb(C.pantsS).toArray().map(f4)} ); }${wh ? ` if ( abs( R.x ) < ${f4(0.16 * k)} && R.y < ${f4(D0.bones[D0.byName.clavL].h.y * k - 0.012 * k)} && R.y > ${f4(yB + 0.12 * k)} ) { float e = length( vec2( R.x / ${f4(0.07 * k)}, ( R.y - ${f4(D0.bones[D0.byName.clavL].h.y * k + 0.01 * k)} ) / ${f4(0.05 * k)} ) ) - 1.0; if ( e > 0.0 || R.z < 0.0 ) { base = vec3( ${rgb('#F9760F').toArray().map(f4)} ); own = vec3( ${rgb('#B4431A').toArray().map(f4)} ); dark = 0.0; } float l = pen( e * ${f4(0.05 * k)}, 0.0028 ); base = mix( base, vec3( 0.06, 0.05, 0.09 ), l ); own = mix( own, vec3( 0.06, 0.05, 0.09 ), l ); }` : ''}`, ...(tk ? { shine: [0.972, 1, 0.12, 1.1] } : {}) } }, soften: { skin: 3 }, outline: { w: 0.0042, min: 1.3, max: 14, color: C.ink } });
  const r = A.rig, H = n => r.H[r.i[n]], P0 = A.meshes.skin.geometry.attributes.position.array.slice(), T = { h: A, rig: r, root: A.root, k, R, C };
  A.meshes.skin.geometry.userData.rest = P0;

  // ---- a ball instead of the head: jaw and skull are drawn together into it, so that the neck runs into the ball ------------------------
  const nk = H('neck'), hd = H('head'), wHead = boneWeight(A, ['head']), yCut = lerp(nk.y, hd.y, tk ? 0.2 : 0.72), center = V(0, yCut + R * 0.93, lerp(nk.z, hd.z, 0.7) + 0.012); T.center = center.clone();
  { const X = A.meshes.skin.geometry.attributes.position.array, zc = lerp(nk.z, hd.z, 0.6); for (let v = 0; v < wHead.length; v++) { const w = smooth(wHead[v]); if (!w) continue; const j = v * 3; X[j] *= 1 - 0.42 * w; X[j + 1] += (0.03 * k + (center.y - X[j + 1]) * 0.35) * w; X[j + 2] = lerp(X[j + 2], zc, 0.55 * w); } P0.set(X); const g = A.meshes.skin.geometry, I = g.index.array; g.attributes.normal.array.set(weldNormals(X, I, 3)); g.attributes.aSN.array.set(weldNormals(X, I)); g.attributes.aR.array.set(X); }
  cut(A, (v, p) => p.distanceTo(center) < R * 0.86);
  { const B = (A.body = new Body(A)), h = B.by.head; h.a.copy(center); h.r.set(R, R, R); }      // what a blanket lies on

  // ---- jacket ------------------------------------------------------------------------------------------------------------------------------
  const FN = [1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `f${f}${j}`)), wArm = boneWeight(A, ['ua', 'ua2', 'fa', 'fa2', 'hand', ...FN]), wFa = boneWeight(A, ['fa', 'fa2', 'hand']), wLeg = boneWeight(A, ['th', 'sh', 'foot', 'toe']), wNeck = boneWeight(A, ['neck', 'head']); const axis = S => { const a = H('ua' + S), e = H('fa' + S), w = H('hand' + S); return { a, e, w, L: a.distanceTo(e), u: e.clone().sub(a).normalize(), Lf: e.distanceTo(w), uf: w.clone().sub(e).normalize() }; }, AX = { L: axis('L'), R: axis('R') };
  const along = p => { const q = AX[p.x > 0 ? 'L' : 'R'], t = p.clone().sub(q.a).dot(q.u) / q.L; if (t < 0.9) return t; return Math.max(t, 1 + p.clone().sub(q.e).dot(q.uf) / q.Lf); };      // 0 shoulder, 1 elbow, 2 wrist
  const hipY = H('thL').y, chest = H('chest').y, shY = H('uaL').y, hem = hipY + 0.02 * k, sleeve = o.sleeve ?? (wh ? 1.9 : pj ? 1.16 : sw ? 1.36 : 1.28), cl = H('clavL').y;
  // what the wardrobe (wear.js, tailor.js) asks of a person
  Object.assign(T, { name: 'theo', o, J: H, AX, along, y: { cl, ch: H('chest').y, sh: H('uaL').y, hip: hipY, knee: H('shL').y, ank: H('footL').y, neck: H('neck').y, head: H('head').y, waist: lerp(hipY, cl, 0.34) }, w: { arm: wArm, fa: wFa, leg: wLeg, neck: wNeck, hand: boneWeight(A, ['hand', ...FN]), foot: boneWeight(A, ['foot', 'toe']) }, gaps: [], tall: center.y + R }); T.C.skin = C.white; T.C.dark = C.night; T.wp = T.wm = null;
  const vneck = p => sw ? cl + (p.z > 0 ? -0.004 : 0.036) * k : (p.z > 0 ? (cl + 0.012 * k) - 0.115 * k * clamp(1 - Math.abs(p.x) / (0.075 * k)) : cl + 0.04 * k);
  const inJacket = (v, p) => (wArm[v] > 0.4 ? along(p) < sleeve : p.y > hem && wNeck[v] < 0.62 && !(p.z > 0 && Math.abs(p.x) < 0.078 * k && p.y > vneck(p)));
  const st = pj ? [lerp(chest, shY, -0.12), lerp(chest, shY, 0.5)] : [lerp(chest, shY, 0.12), lerp(chest, shY, 0.58)], sl = [0.3, 0.62], v3 = c => `vec3( ${rgb(c).toArray().map(f4)} )`;
  const dyeJ = pj ? `float arm = stepAA( 0.5, F.x, 0.0 ), yy = R.y, st = band( yy, ${f4(st[0])}, ${f4(st[1])} ) * ( 1.0 - arm ); vec3 k0 = ${v3(C.ink)}; ${wh ? 'st = 0.0;' : ''} base = mix( base, ${v3(C.stripe)}, st ); own = mix( own, ${v3(C.stripeS)}, st );
    float e = ${wh ? '0.0 * ' : ''}max( pen( yy - ${f4(st[0])}, 0.0028 ), pen( yy - ${f4(st[1])}, 0.0028 ) ) * ( 1.0 - arm ), fr = step( 0.0, R.z ) * ( 1.0 - arm ), below = 1.0 - stepAA( ${f4(cl - 0.1 * k)}, yy, 0.0 );
    e = max( e, pen( R.x - ${f4(0.017 * k)}, 0.003 ) * fr * below ); e = max( e, pen( yy - ${f4(hem + 0.014 * k)}, 0.0014 ) * ( 1.0 - arm ) * step( 0.35, fract( ( R.x + R.z ) * 90.0 ) ) * 0.8 );
    float bq = ( yy - ${f4(hem + 0.05 * k)} ) / ${f4((cl - 0.12 * k - hem - 0.05 * k) / 4)}, by = ( fract( bq + 0.5 ) - 0.5 ) * ${f4((cl - 0.12 * k - hem - 0.05 * k) / 4)}, bd = length( vec2( R.x, by ) ), bt = ( 1.0 - stepAA( ${f4(0.0088 * k)}, bd, 0.0 ) ) * fr * step( -0.4, bq ) * step( bq, 4.4 ), br = pen( bd - ${f4(0.0088 * k)}, 0.0022 ) * fr * step( -0.4, bq ) * step( bq, 4.4 ), bh = ( 1.0 - stepAA( 0.0014, length( vec2( abs( R.x ) - 0.0026, by ) ), 0.0 ) ) * fr;
    base = mix( base, k0, e ); own = mix( own, k0, e ); base = mix( base, vec3( 0.93, 0.89, 0.86 ), bt ); own = mix( own, vec3( 0.62, 0.56, 0.68 ), bt ); br = max( br, bh * bt ); base = mix( base, k0, br ); own = mix( own, k0, br );` : `float arm = stepAA( 0.5, F.x, 0.0 ); float yy = R.y;
    float s1 = band( yy, ${f4(st[0])}, ${f4(st[1])} ) * ( 1.0 - arm ), s2 = band( F.y, ${sl[0]}, ${sl[1]} ) * arm, st = max( s1, s2 );
    vec3 oc = vec3( ${rgb(C.stripe).toArray().map(f4)} ), os = vec3( ${rgb(C.stripeS).toArray().map(f4)} ), k0 = vec3( ${rgb(C.ink).toArray().map(f4)} );
    base = mix( base, oc, st ); own = mix( own, os, st );
    float e = max( max( pen( yy - ${f4(st[0])}, 0.0028 ), pen( yy - ${f4(st[1])}, 0.0028 ) ) * ( 1.0 - arm ), max( pen( ( F.y - ${sl[0]} ) * ${f4(AX.L.L)}, 0.0028 ), pen( ( F.y - ${sl[1]} ) * ${f4(AX.L.L)}, 0.0028 ) ) * arm );
    float zip = R.z > 0.0 ? pen( R.x, 0.0042 ) * ( 1.0 - arm ) : 0.0, tz = abs( fract( yy * 95.0 ) - 0.5 ), zt = R.z > 0.0 ? band( abs( R.x ), 0.0, 0.0046 ) * step( tz, 0.22 ) * ( 1.0 - arm ) : 0.0;
    e = max( e, zip ); base = mix( base, k0, e ); own = mix( own, k0, e ); base = mix( base, vec3( 0.62, 0.6, 0.7 ), zt * 0.9 ); own = mix( own, vec3( 0.4, 0.38, 0.5 ), zt * 0.9 );`;
  // knitted: rows of small stitches that lean to each other, the stripe across the chest and the sleeves
  const dyeS = `float arm = stepAA( 0.5, F.x, 0.0 ), yy = R.y, s1 = band( yy, ${f4(st[0])}, ${f4(st[1])} ) * ( 1.0 - arm ), s2 = band( F.y, ${sl[0]}, ${sl[1]} ) * arm, st = max( s1, s2 ); base = mix( base, ${v3(C.stripe)}, st ); own = mix( own, ${v3(C.stripeS)}, st );
    vec2 q = arm > 0.5 ? vec2( ( R.y + R.z ) * 58.0, F.y * ${f4(AX.L.L * 74)} ) : vec2( ( R.x + 0.35 * R.z ) * 58.0, R.y * 74.0 ); float zz = abs( fract( q.x ) - 0.5 ) * 1.3, l = abs( fract( q.y + zz ) - 0.5 ), fade = 1.0 - smoothstep( 0.1, 0.34, fwidth( q.y ) ), kn = max( ( 1.0 - smoothstep( 0.1, 0.2, l ) ) * 0.34, ( 1.0 - smoothstep( 0.05, 0.13, abs( fract( q.x + 0.5 ) - 0.5 ) ) ) * 0.5 ) * fade; base = mix( base, own, kn ); own = mix( own, own * 0.72, kn * 0.8 );
    float e = max( max( pen( yy - ${f4(st[0])}, 0.0026 ), pen( yy - ${f4(st[1])}, 0.0026 ) ) * ( 1.0 - arm ), max( pen( ( F.y - ${sl[0]} ) * ${f4(AX.L.L)}, 0.0026 ), pen( ( F.y - ${sl[1]} ) * ${f4(AX.L.L)}, 0.0026 ) ) * arm ); base = mix( base, ${v3(C.ink)}, e ); own = mix( own, ${v3(C.ink)}, e );`;
  const jacket = tk ? tornTank(T, { color: C.jacket, shade: C.jacketS, ink: C.ink }) : garment(A, { name: 'jacket', keep: inJacket, smooth: 12, soften: 14, off: (v, p) => k * (o.loose ?? 1) * (sw ? (wArm[v] > 0.4 ? lerp(0.02, 0.03, clamp(along(p) / 1.2)) : lerp(0.022, 0.036, clamp((shY - p.y) / (shY - hem)))) : wArm[v] > 0.4 ? lerp(0.012, 0.019, clamp(along(p) / 1.2)) : lerp(0.016, 0.026, clamp((shY - p.y) / (shY - hem)))), field: (v, p) => [wArm[v], along(p)], mat: { color: C.jacket, shade: C.jacketS, dye: sw ? dyeS : dyeJ, at: 0.06 } });
  const M = { trim: cel({ color: C.trim, shade: C.trimS, at: 0.05, dye: `float q = abs( fract( F.x / 0.0095 ) - 0.5 ); float l = ( 1.0 - smoothstep( 0.06, 0.14, q ) ) * ( 1.0 - smoothstep( 0.0035, 0.007, fwidth( F.x ) ) ); base = mix( base, base * 0.45, l ); own = mix( own, own * 0.5, l );` }) };
  // the collar of a pyjama shirt stands up a little, folds and falls, longer towards its two points
  if (pj) { const cm = cel({ color: C.jacket, shade: C.jacketS, at: 0.06 }); trim(A, jacket, (c, l) => c.y + (Math.abs(c.x) < 0.05 ? 1 : 0), { name: 'collar', sec: [[-0.01, -0.004], [0.012, -0.003], [0.02, 0.003], [0.016, 0.011], [-0.018, 0.024], [-0.022, 0.019], [0.006, 0.007], [-0.006, 0.004]].map(q => [q[0] * k, q[1] * k]), mat: cm, soft: 10, even: 8, shape: (a, u, c, s, i) => { const f = smooth(clamp(1 - Math.abs(c.x) / (0.055 * k))) * (c.z > 0 ? 1 : 0), low = smooth(clamp((cl - 0.03 * k - c.y) / (0.05 * k))); return i === 4 || i === 5 ? [a * (1 + 1.5 * f * (1 - low)) * (1 - 0.6 * low), u * (1 - 0.5 * low)] : [a * (1 - 0.4 * low), u]; } });
    for (const S of ['L', 'R']) { trim(A, jacket, c => (S === 'L' ? c.x : -c.x), { name: 'cuff' + S, sec: roundSec(-0.052 * k, 0.012 * k, -0.008 * k, 0.019 * k, 5), mat: cel({ color: C.jacket, shade: C.jacketS, at: 0.06, dye: `float q = pen( F.y - 0.62, 0.012 ) + pen( F.y - 0.8, 0.012 ); base = mix( base, own * 0.6, q ); own = mix( own, own * 0.6, q );` }), soft: 12, even: 8 }); } }
  else if (!tk) { trim(A, jacket, (c, l) => c.y + (Math.abs(c.x) < 0.05 ? 1 : 0), { name: 'collar', sec: sw ? roundSec(-0.012 * k, 0.026 * k, -0.004 * k, 0.013 * k) : roundSec(-0.012 * k, 0.03 * k, -0.007 * k, 0.007 * k), mat: M.trim, shape: (a, u, c) => [a * lerp(1.05, 0.55, clamp((cl + 0.02 * k - c.y) / (0.09 * k)) * (c.z > 0 ? 1 : 0)), u] });
  trim(A, jacket, (c, l) => -c.y + (Math.abs(c.x) < 0.05 ? 1 : 0), { name: 'hem', sec: roundSec(-0.004 * k, 0.05 * k, -0.012 * k, 0.004 * k), mat: M.trim, soft: 12, even: 6 });
  for (const S of ['L', 'R']) trim(A, jacket, c => (S === 'L' ? c.x : -c.x), { name: 'cuff' + S, sec: sw ? roundSec(-0.036 * k, 0.02 * k, -0.012 * k, 0.013 * k, 5) : roundSec(-0.03 * k, 0.014 * k, -0.007 * k, 0.012 * k, 5), mat: M.trim, soft: 10, even: 6 }); }

  // ---- trousers ----------------------------------------------------------------------------------------------------------------------------
  const ank = H('footL').y, legT = p => clamp((hipY - p.y) / (hipY - ank));
  const dyeP = `float sd = abs( R.z - ${f4(H('thL').z)} ); vec3 k0 = vec3( ${rgb(C.ink).toArray().map(f4)} ); float side = step( ${f4(H('thL').x + 0.02 * k)}, abs( R.x ) ), below = 1.0 - stepAA( ${f4(hipY - 0.02 * k)}, R.y, 0.0 ); float s = ( 1.0 - stepAA( 0.0085, sd, 0.0 ) ) * side * below; vec3 oc = vec3( ${rgb(C.stripe).toArray().map(f4)} ), os = vec3( ${rgb(C.stripeS).toArray().map(f4)} ); base = mix( base, oc, s ); own = mix( own, os, s ); float e = pen( sd - 0.0085, 0.0024 ) * side * below; base = mix( base, k0, e ); own = mix( own, k0, e );`;
  const pants = garment(A, { name: 'pants', keep: (v, p) => p.y < hem + (tk ? 0.055 : 0.03) * k && p.y > ank + (pj || (sw && bare) ? 0.012 : 0.028) * k && wArm[v] < 0.3, smooth: 14, soften: 3, off: (v, p) => k * (pj ? 0.004 + 0.012 * smooth(clamp(legT(p) * 1.4)) : 0) * smooth(clamp((hem - 0.03 * k - p.y) / (0.09 * k))) + k * lerp(0.012, 0.024, Math.sin(Math.PI * Math.min(1, legT(p) * 0.62 + 0.18))) * lerp(0.12, 1, smooth(clamp((hem - 0.03 * k - p.y) / (0.09 * k)))), mat: { color: C.pants, shade: C.pantsS, dye: pj || tk || sw ? '' : dyeP, at: 0.06 } });
  if (tk) T.belt = trim(A, pants, (c, l) => (Math.abs(c.x) < 0.05 ? 1 : 0) + c.y, { name: 'belt', sec: roundSec(-0.034 * k, 0.012 * k, -0.004 * k, 0.012 * k), mat: cel({ color: '#4A3A38', shade: '#2A2028', at: 0.05 }), soft: 14, even: 8 });
  { const g = pants.geometry, P = g.userData.rest, N = g.attributes.normal.array, n = P.length / 3, tx = H('thL').x, B = { L: [], R: [] }; for (let v = 0; v < n; v++) { const x = P[v * 3], S = x > 0 ? 'L' : 'R', d = V(Math.abs(x), P[v * 3 + 1], P[v * 3 + 2]).sub(V(tx + 0.045 * k, hipY - 0.105 * k, 0.03 * k)), q = Math.hypot(d.x * 0.8, d.y * 0.82, d.z) / (0.092 * k); if (q < 1) B[S].push([v, smooth(1 - q)]); } let was = '';
    T.shrink = () => { for (const S of ['L', 'R']) { const w = lerp(1, 0.42, clamp((T.pk?.[S] ?? 0) * 1.3)), ih = r.i['hand' + S]; r.sc[ih] = w; for (const f of FN) { const i = r.i[f + S]; r.sc[i] = w; if (w < 1) r.P[i].sub(r.P[ih]).multiplyScalar(w).add(r.P[ih]); } } };
    // l, r: 0 out .. 1 the hand is inside
    T.pocket = (l = 1, q = l) => { const key = l.toFixed(3) + '|' + q.toFixed(3); T.pk = A.pk = { L: l, R: q }; if (key === was) return T; was = key; const X = g.attributes.position.array; for (const [S, w] of [['L', l], ['R', q]]) for (const [v, e] of B[S]) for (let c = 0; c < 3; c++) X[v * 3 + c] = P[v * 3 + c] + N[v * 3 + c] * 0.026 * k * e * w; g.attributes.position.needsUpdate = true; for (const l of A.layers || []) if (l.part === 'pants') l.follow?.(); return T; }; }
  if (!pj && !tk && !sw) for (const S of ['L', 'R']) trim(A, pants, c => (S === 'L' ? c.x : -c.x) - c.y, { name: 'ankle' + S, sec: roundSec(-0.03 * k, 0.012 * k, -0.012 * k, 0.004 * k), mat: M.trim, soft: 10, even: 6 });

  // ---- sneakers ----------------------------------------------------------------------------------------------------------------------------
  if (!bare) sneakers(A, { C, k });

  // ---- pen: the strokes on arms, hands, neck, cloth ----------------------------------------------------------------------------------------
  // where the collar stands round it the neck is a little thinner: a head that turns does not push it through the cloth
  { const z0 = H('neck').z; for (let i = 0; i < P0.length; i += 3) { const x = P0[i], y = P0[i + 1], z = P0[i + 2] - z0, q = Math.hypot(x, z), s = tk || y < cl - 0.17 * k ? 0 : 0.012 * k * smooth(clamp((cl + 0.088 * k - y) / (0.035 * k))) * smooth(clamp((0.12 * k - Math.abs(x)) / (0.03 * k))); if (s <= 0 || q < 1e-4) continue; const m = Math.max(0.3, 1 - s / q); P0[i] = x * m; P0[i + 2] = z0 + z * m; } }
  refine(A, { name: 'arms', levels: o.fine ?? 1 });
  const sf = new Surf(A, 'arms'), L = new Layer(A, 'arms', { surf: sf, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } });
  for (const S of ['L', 'R']) { handInk(L, sf, A, S, { ink: C.line, dark: C.night, w: 1.25 }); if (!o.kid) armInk(L, sf, A, S, { ink: C.line, dark: tk ? '#54456E' : C.line, w: tk ? 1.6 : 1.15, upper: tk ? 1 : 0, veins: 0, sign: o.strain ? '#4A3B82' : null }); }
  for (const s of [-1, 1]) { const q = [], w = []; for (let i = 0; i <= 6; i++) { const u = i / 6; q.push(sf.front(s * lerp(0.012, 0.085, u) * k, cl + lerp(-0.006, 0.012, Math.sin(u * 1.9)) * k)); w.push(sf.front(s * lerp(0.006, 0.03, u) * k, lerp(cl + 0.004 * k, yCut - 0.02 * k, u))); } L.line(q, { w: 3, color: C.line, press: taper(0.35, 0.5, 0.1) }); L.line(w, { w: 2.4, color: C.line, press: taper(0.2, 0.7, 0.1) }); }
  if (tk) bulk(T, L, sf);
  if (bare) toeInk(A, L, sf, { ink: C.night, line: C.line });
  L.done(); T.lines = L; T.surf = sf;
  T.gap = {}; for (const S of ['L', 'R']) { const g = T.gap[S] = new Layer(A, 'arms', { surf: sf, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }); fistInk(g, sf, A, S, { ink: C.night, w: 1.12, back: 0.24, from: 0.36, press: taper(0.9, 0.12, 0.02), side: 0 }).done(); }
  if (!wh) folds(A, C, k, { AX, hem, hipY, shY, st, tank: tk, dk: C.fold });      // (the folds of the white suit are painted: engine/mk/worn.js)
  if (tk) { const g = A.meshes.arms.geometry, P = g.userData.rest, w = g.attributes.aW; if (w) { for (let v = 0; v < P.length / 3; v++) { const d = Math.hypot(Math.abs(P[v * 3]) - 0.25 * k, P[v * 3 + 1] - (cl - 0.15 * k), P[v * 3 + 2] * 0.7) / (0.1 * k); if (d < 1) w.array[v] *= 0.15 + 0.85 * smooth(clamp((d - 0.55) / 0.45)); } w.needsUpdate = true; }
    T.veins = makeVeins(T, { part: 'arms', surf: sf, roads: ROADS(T), size: 1.2, ...(o.veins || {}) }); }

  // ---- head ---------------------------------------------------------------------------------------------------------------------------------
  const head = new THREE.Group(); head.position.copy(center).sub(hd); const skull = new THREE.Group(); skull.scale.setScalar(R); head.add(skull); A.attach('head', head); T.skull = skull; T.headG = head;
  const headGeo = new THREE.SphereGeometry(1, 96, 72), hm = cel({ color: C.white, shade: C.shade, at: -0.34, shadow: 0, shadeAttr: true, cast: true }); headGeo.setAttribute('aShade', new THREE.BufferAttribute(new Float32Array(headGeo.attributes.position.count), 1)); T.headMat = hm; const ball = new THREE.Mesh(headGeo, hm); ball.layers.enable(SHADOW_LAYER); ball.frustumCulled = false; skull.add(ball); T.ball = ball;
  // hull widths are metres in view space, so the scale of the skull does not matter
  const outer = (m, w = 0.0085) => hull(m, { w, min: 2.2, max: 34, color: C.ink }); outer(ball, 0.0072);
  const face = new FaceDecal(decalGeo(headGeo, { zMin: 0.12, push: 0.004, ext: 1.08 }), drawTheoFace, { size: o.faceSize ?? 2048, ext: 1.08 }); face.tex.colorSpace = THREE.NoColorSpace; T.decal = face;
  face.mesh.material.dispose(); face.mat = face.mesh.material = new THREE.MeshBasicMaterial({ map: face.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false }); face.mat.onBeforeCompile = s => { s.uniforms.uMode = LIGHT.uMode; s.fragmentShader = 'uniform vec4 uMode;\n' + s.fragmentShader.replace('#include <colorspace_fragment>', 'if ( uMode.x > 1.5 ) gl_FragColor.rgb = 1.0 - gl_FragColor.rgb * 0.4;'); }; face.mesh.renderOrder = 3; face.mesh.frustumCulled = false; skull.add(face.mesh);
  T.spikes = hairOf(skull, { C, R });
  // a blow: the ball gives way where something hits it (the cap of hair with it), and the hollow lies in one clean shade. dir: from the middle of the head to the place (in the head's frame), depth and size in radii
  { const Gs = [headGeo, face.mesh.geometry, T.spikes.cap].map(g => ({ g, P: g.attributes.position.array.slice(), N: g.attributes.normal ? g.attributes.normal.array.slice() : null })), p = V(), d = V(), q = V(), sh = headGeo.attributes.aShade; let was = '';
    T.dent = (dir = null, depth = 0, size = 0.9, flat = 0.12) => { const key = depth < 0.001 ? '' : [...dir, depth, size, flat].map(x => x.toFixed(3)).join(); if (key === was) return T; was = key; sh.needsUpdate = true; if (!key) { sh.array.fill(0); for (const { g, P, N } of Gs) { g.attributes.position.array.set(P); g.attributes.position.needsUpdate = true; if (N) { g.attributes.normal.array.set(N); g.attributes.normal.needsUpdate = true; } } return T; }
      d.set(...dir).normalize(); const c0 = Math.cos(size); for (const { g, P, N } of Gs) { const X = g.attributes.position.array; for (let i = 0; i < X.length; i += 3) { p.fromArray(P, i); const L = p.length() || 1, a = p.dot(d) / L, w = smooth(clamp((a - c0) / (1 - c0))), an = Math.acos(clamp(a, -1, 1)); if (g === headGeo) sh.array[i / 3] = clamp((w - 0.16) / 0.28) * clamp(depth * 8 - 0.6); const rim = Math.exp(-Math.pow((an - size * 1.02) / 0.34, 2)); q.copy(p).addScaledVector(d, -p.dot(d) * flat * depth); q.addScaledVector(p, 0.1 * flat * 4 * depth * (1 - a * a)); q.addScaledVector(d, -depth * 0.62 * w).addScaledVector(p, 0.13 * depth * rim); if (g === T.spikes.cap) q.addScaledVector(p, 0.08 * depth * Math.max(w, rim)); q.toArray(X, i); } g.attributes.position.needsUpdate = true; if (N) { const n = weldNormals(X, g.index.array); g.attributes.normal.array.set(n); g.attributes.normal.needsUpdate = true; } } return T; }; }

  if (sw) T.veins = makeVeins(T, { part: 'arms', surf: sf, roads: ROADS(T).filter(q => q.pts.every(p => p[0] !== 'f' && p[0] !== 'b')), size: 1.05, ...(o.veins || {}) });
  if (wh) T.cap = CAP(T, skull, { C, R });
  if (bare) footInk(A, 'arms', k);
  // the outer line: a second, wider hull far behind everything, so that only the silhouette of the whole figure gets the thick line
  const wide = { w: o.wide ?? 0.0105, min: 2.6, max: 40, color: C.ink, push: 0.22 }, wm = hullMat({ ...wide, smooth: true, wattr: true }), wp = hullMat(wide); T.wide = [wm, wp];
  for (const n of Object.keys(A.meshes)) { const m = A.meshes[n]; if (m.geometry.attributes.aSN) hull(m, { mat: wm }); } T.extra = []; A.root.traverse(m => { if (m.isMesh && !m.userData.hull && m.layers.isEnabled(SHADOW_LAYER) && !Object.values(A.meshes).includes(m)) T.extra.push(m); }); for (const m of T.extra) hull(m, { mat: m.userData.shoe ? wm : wp });

  let E = { ...THEO.neutral };
  Object.assign(T, {
    face(e) { E = e; return T; }, E: () => E,
    pose(P) { r.solve(P); for (const S of ['L', 'R']) T.gap[S].visible = shut(P['curl' + S]); return T; },
    apply(t = 0, { wind = 0, windDir = [0, 0, -1], blink = 0, swing = null } = {}) {
      T.spikes.forEach(({ m, ph, len }) => { const q = len * (0.04 + wind * 0.5), a = noise1(t * (2.2 + wind * 9) + ph, 3) * q, b = noise1(t * (2.6 + wind * 9) + ph * 2, 5) * q; m.rotation.set(windDir[2] * wind * 0.8 * len + a, b * 0.6, -windDir[0] * wind * 0.8 * len + b); if (swing) { const y = 1 + 0.25 * Math.sin(ph * 2.1); m.rotation.y += swing[0] * y; m.rotation.x += swing[1] * y * len * 1.7; m.rotation.z += (swing[2] || 0) * y * len * 1.7; } });
      face.update({ ...E, blink: Math.max(blink, E.blink || 0) }); T.shrink(); A.apply(); return T;
    },
    // the shadow of something round on his head: its middle in the world, its radius (0: none), the way to the light it comes from
    cast(p = null, r = 0, dir = null) { const u = hm.uniforms; if (!p || r <= 0) { u.uCast.value.w = 0; return T; } u.uCast.value.set(...(p.isVector3 ? p.toArray() : p), r); if (dir) u.uCastD.value.set(...(dir.isVector3 ? dir.toArray() : dir)).normalize(); else u.uCastD.value.copy(LIGHT.uKey.value); return T; },
    // hair gives way to a ball that touches the head: spikes that would stand in it are bent aside. After apply()
    comb(p, r, margin = 0.006) { skull.updateWorldMatrix(true, false); const c = skull.worldToLocal((p.isVector3 ? p.clone() : V(...p))), q = (r + margin) / R, d = V(), e = V(), tq = new THREE.Quaternion(); for (const s of T.spikes) { const m = s.m; for (let it = 0; it < 14; it++) { let deep = 0; for (const u of [1, 0.75, 0.5]) { d.copy(s.tip).multiplyScalar(u).applyQuaternion(m.quaternion).add(m.position); const k = q + 0.05 - d.distanceTo(c); if (k > deep) { deep = k; e.copy(d); } } if (deep <= 0) break; const out = e.clone().sub(c).normalize(), arm = e.sub(m.position), l = arm.length(), to = arm.clone().addScaledVector(out, deep * 1.15).setLength(l); tq.setFromUnitVectors(arm.normalize(), to.normalize()); m.quaternion.premultiply(tq); } } return T; },
    // where the shade begins on the ball (N.L); less light on it draws the clean edge of the shade across the face
    tone(at = -0.34) { hm.uniforms.uTone.value.x = at; return T; },
    at: (n, v) => A.at(n, v), headAt: (v = V()) => { head.updateWorldMatrix(true, false); return v.setFromMatrixPosition(head.matrixWorld); },
  });
  ownLight(T, () => [A.root]);
  return T;
}

// pen on the heavy body: the furrows between its muscles (traced when the body was baked: tools/human/mh.py, swell), collar bones, the middle of the chest and of the belly, the spine
function bulk(T, L, sf) {
  const { k, y } = T, sx = T.J('uaL').x, cl = y.cl, c1 = '#4A3C63', c2 = '#8C7FA8', ln = (back, pts, w, c = c1, p = taper(0.22, 0.45, 0.05)) => { const cv = new THREE.CatmullRomCurve3(pts.map(q => V(q[0], q[1], 0))).getPoints(14), H = cv.map(q => (back ? sf.back(q.x, q.y) : sf.front(q.x, q.y))); if (H.filter(Boolean).length > 5) L.line(H, { w, color: c, press: p, soft: 2 }); };
  for (const c of T.h.asset.creases || []) {
    const q = c.filter(p => p[1] * k > y.hip); if (q.length < 5) continue; let a = 0, b = q.length - 1; while (a < b && q[a][3] < 0.1) a++; while (b > a && q[b][3] < 0.1) b--; if (b - a < 4) continue; const P = q.slice(a, b + 1), m = P.reduce((s, p) => s + p[3], 0) / P.length; if (m < 0.13 || Math.max(...P.map(p => p[3])) < 0.24) continue;
    const H = P.map(p => sf.near(V(p[0], p[1], p[2]).multiplyScalar(k), 0.04 * k)), n = P.length; if (H.filter(Boolean).length < n) continue; const fold = p => clamp((p[3] - 0.04) / 0.4); L.line(H, { w: lerp(4.4, 8.2, clamp(m / 0.55)), color: c1, soft: 2, press: P.map((p, i) => Math.max(0.05, Math.pow(Math.sin(Math.PI * clamp((i + 0.35) / (n - 0.3))), 0.45)) * lerp(0.35, 1, fold(p))) });
  }
  for (const s of [-1, 1]) { const x = v => s * v * sx; ln(0, [[x(0.1), cl + 0.0 * k], [x(0.42), cl + 0.012 * k], [x(0.74), cl + 0.03 * k]], 4.2, c2); ln(1, [[x(0.05), cl - 0.02 * k], [x(0.035), cl - 0.18 * k], [x(0.045), cl - 0.36 * k]], 4.4); }
  ln(0, [[0, cl - 0.06 * k], [0, cl - 0.12 * k], [0, cl - 0.17 * k]], 5); ln(0, [[0, cl - 0.24 * k], [0, cl - 0.33 * k], [0, cl - 0.42 * k]], 4.4);
}

// the cap of hair (its rim cut into teeth) and its spikes, in head units
function hairOf(skull, { C, R }) {
  const mat = cel({ color: C.hair, shade: C.hairS, at: 0.25, side: THREE.DoubleSide }), G = new THREE.Group(); skull.add(G); const tooth = (x, p) => Math.abs((((x / p) % 1) + 1) % 1 - 0.5) * 2;
  const ext = ph => { const a = Math.abs(ph), base = a < 60 ? lerp(48, 57, a / 60) : a < 110 ? lerp(57, 96, (a - 60) / 50) : lerp(96, 116, (a - 110) / 70); return base + (a < 70 ? 15 : 8) * (tooth(ph + 11, a < 70 ? 32 : 26) - 0.5) * 2 * (a < 70 ? 1 : 0.7); };
  const NR = 30, NS = 168, pos = [], idx = []; for (let i = 0; i <= NR; i++) for (let j = 0; j < NS; j++) { const u = i / NR, ph = j / NS * 360 - 180, pol = u * ext(ph) * DEG, r = lerp(1.085, 1.02, smooth(clamp((u - 0.5) / 0.5))), a = ph * DEG; pos.push(r * Math.sin(pol) * Math.sin(a), r * Math.cos(pol), r * Math.sin(pol) * Math.cos(a)); }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); const g0 = g;
  const add = (geo, w = 0.0068) => { const m = new THREE.Mesh(geo, mat); m.layers.enable(SHADOW_LAYER); m.frustumCulled = false; hull(m, { w, min: 1.8, max: 30, color: C.ink }); G.add(m); return m; }; add(g, 0.004);
  const defs = [[[0.05, 1, 0.12], [0.2, 1, 0.06], 0.62, 0.33], [[0.4, 0.86, 0.34], [0.78, 0.75, 0.62], 0.54, 0.3], [[-0.36, 0.88, 0.34], [-0.72, 0.78, 0.62], 0.52, 0.3], [[0.78, 0.6, -0.05], [1, 0.42, 0.02], 0.5, 0.3], [[-0.76, 0.62, -0.08], [-1, 0.42, 0.0], 0.48, 0.29], [[0.24, 0.86, -0.4], [0.4, 0.85, -0.72], 0.56, 0.31],
    [[-0.3, 0.84, -0.42], [-0.55, 0.78, -0.76], 0.52, 0.3], [[0.02, 0.58, -0.82], [0, 0.32, -1], 0.48, 0.3], [[0.64, 0.36, -0.68], [0.92, 0.12, -0.76], 0.42, 0.27], [[-0.66, 0.34, -0.68], [-0.94, 0.08, -0.74], 0.42, 0.27], [[0.02, 0.9, 0.44], [0.1, 0.72, 0.95], 0.4, 0.26]];
  const L = defs.map(([b, td, len, r0], i) => {
    const B = V(...b).normalize().multiplyScalar(0.88), tip = V(...td).normalize().multiplyScalar(len + 0.12), ct = V(...b).normalize().multiplyScalar(len * 0.6), g = tube(bez(V(), ct, tip, 9), u => r0 * Math.pow(1 - u, 0.72) + 0.012, { seg: 12, cap: [false, true], capSteps: 3 }), A = g.attributes.position;
    // its root lies deep in the skull (a dented cheek must not lay it bare), and what of it would show on the skin below the rim of the cap sinks there too
    for (let j = 0; j < A.count; j++) { const P = V().fromBufferAttribute(A, j).add(B), R = P.length(), k = Math.max(smooth(clamp((0.99 - R) / 0.05)), smooth(clamp((1.2 - R) / 0.14)) * smooth(clamp((Math.acos(P.y / R) / DEG - ext(Math.atan2(P.x, P.z) / DEG) + 3) / 4))); if (k > 0) { P.setLength(lerp(R, 0.6, k)).sub(B); A.setXYZ(j, P.x, P.y, P.z); } }
    const m = add(g); m.position.copy(B);
    // a pale rim along the lit side of each spike
    const S = new Strokes(), q = [], side = V(-0.6, 0.6, 0.5).normalize(); for (let j = 1; j <= 7; j++) { const u = 0.22 + 0.62 * j / 7, c = bez(V(), ct, tip, 9)[Math.min(8, Math.round(u * 8))], dd = side.clone().addScaledVector(tip.clone().normalize(), -side.dot(tip.clone().normalize())).normalize(); q.push(c.clone().addScaledVector(dd, r0 * Math.pow(1 - u, 0.72) * 0.93 + 0.02)); }
    S.add(q, { w: 1, press: taper(0.3, 0.5, 0.05), color: C.hairHi }); const l = S.mesh({ w: 0.0042, min: 0.8, max: 12, fade: 0.8 }); m.add(l);
    return { m, ph: i * 1.7, len, tip };
  }); L.cap = g0; return L;
}

// a sneaker: a drawn block with a toe cap, laces, an orange sole; rigid on the foot, the toe part on the toe
export function sneakers(A, { C, k, color = null, sole = null, soleS = null, size = 1, skinY = null } = {}) {
  const r = A.rig, mm = 0.001 * k * size, white = cel({ color: color || C.shoe, shade: C.shade, at: 0.05 }), so = cel({ color: sole || C.sole, shade: soleS || C.soleS, at: 0.05 });
  for (const S of ['L', 'R']) {
    const F = r.H[r.i['foot' + S]], To = r.H[r.i['toe' + S]], heel = F.z - 52 * mm, tipZ = To.z + 92 * mm, L = tipZ - heel, x0 = F.x, yaw = (To.x - F.x) * 0.5, outX = S === 'L' ? 1 : -1;
    // sections along the foot: u 0 heel .. 1 toe
    const half = u => (u < 0.5 ? lerp(35, 40, Math.sin(u * Math.PI)) : lerp(40, 47, Math.sin(clamp((u - 0.4) / 0.4) * Math.PI / 2))) * mm * Math.pow(1 - Math.pow(Math.abs(u * 2 - 1), 9), 0.34) + 1 * mm, top = u => (u < 0.3 ? lerp(92, 98, u / 0.3) : u < 0.62 ? lerp(98, 60, smooth((u - 0.3) / 0.32)) : lerp(60, 44, (u - 0.62) / 0.38)) * mm * (u > 0.9 ? Math.sqrt(clamp(1 - Math.pow((u - 0.9) / 0.115, 2), 0.1, 1)) : u < 0.06 ? lerp(0.86, 1, u / 0.06) : 1), sTop = u => lerp(26, 22, u) * mm, off = u => outX * (3 * Math.sin(u * Math.PI)) * mm + yaw * u;
    const body = (y0, y1, grow, seg = 26, ns = 30) => { const p = [], id = []; for (let i = 0; i <= ns; i++) { const u = i / ns, z = heel + u * L, w = half(u) + grow, a0 = y0(u), a1 = y1(u); for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.62, cx = Math.sign(c) * Math.pow(Math.abs(c), e), sy = Math.sign(s) * Math.pow(Math.abs(s), e); p.push(x0 + off(u) + cx * w * (s > 0 ? lerp(1, 0.74, sy) : 1), (a0 + a1) / 2 + sy * (a1 - a0) / 2, z + (i === 0 ? -grow : i === ns ? grow : 0)); } } for (let i = 0; i < ns; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; id.push(a, a + seg, b, b, a + seg, b + seg); } for (const i of [0, ns]) { const c = p.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < seg; j++) { x += p[(i * seg + j) * 3]; y += p[(i * seg + j) * 3 + 1]; z += p[(i * seg + j) * 3 + 2]; } p.push(x / seg, y / seg, z / seg + (i ? 3 : -3) * mm); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; if (i) id.push(a, c, b); else id.push(a, b, c); } } return { p, id }; };
    const mk = (d, mat, w) => { const g = new THREE.BufferGeometry(), n = d.p.length / 3, bi = [], bw = [], fi = r.i['foot' + S], ti = r.i['toe' + S], tz = To.z - 4 * mm; for (let i = 0; i < n; i++) { const t = smooth(clamp((d.p[i * 3 + 2] - tz + 14 * mm) / (28 * mm))); bi.push(fi, ti, 0, 0); bw.push(1 - t, t, 0, 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(bw, 4)); g.setIndex(d.id); g.computeVertexNormals(); let nn = 0; { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) nn += N.getX(i) * (d.p[i * 3] - x0 - off(clamp((d.p[i * 3 + 2] - heel) / L))); } if (nn < 0) { for (let t = 0; t < d.id.length; t += 3) { const x = d.id[t + 1]; d.id[t + 1] = d.id[t + 2]; d.id[t + 2] = x; } g.setIndex(d.id); g.computeVertexNormals(); }
      // the line gets thin towards the ground: cut off by the floor at full width it ended in black ticks at the heel and the toe
      g.setAttribute('aSN', g.attributes.normal.clone()); g.setAttribute('aW', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => { const u = clamp((d.p[i * 3 + 2] - heel) / L); return lerp(0.2, 1, smooth(clamp((d.p[i * 3 + 1] - 3 * mm) / (84 * mm)))) * (skinY && u < 0.5 ? lerp(1, 0.12, smooth(clamp((d.p[i * 3 + 1] / top(u) - 0.62) / 0.3))) : 1); }), 1));      // in a boot the collar of the shoe lies on the ankle piece: no line of its own there
      const m = new THREE.SkinnedMesh(g, mat); m.bind(A.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.userData.shoe = true; m.layers.enable(SHADOW_LAYER); A.root.add(m); hull(m, { mat: hullMat({ w, min: 1.6, max: 20, color: C.ink, smooth: true, wattr: true }) }); return m; };
    mk(body(u => sTop(u) - 6 * mm, top, 0), white, 0.0045); mk(body(u => 0, sTop, 5 * mm), so, 0.0045);
    // pen: toe cap, laces, the seam of the heel
    const St = new Strokes(), fi = r.i['foot' + S], ti = r.i['toe' + S], tz = To.z - 4 * mm, on = (u, a, lift = 0.7) => { const w = half(u), y0 = sTop(u) - 6 * mm, y1 = top(u), c = Math.cos(a), s = Math.sin(a), e = 0.62, cx = Math.sign(c) * Math.pow(Math.abs(c), e), sy = Math.sign(s) * Math.pow(Math.abs(s), e); return V(x0 + off(u) + cx * w * (s > 0 ? lerp(1, 0.74, sy) : 1) + c * lift * mm, (y0 + y1) / 2 + sy * (y1 - y0) / 2 + s * lift * mm, heel + u * L); }, bn = p => { const t = smooth(clamp((p.z - tz + 14 * mm) / (28 * mm))); return { i: [fi, ti, 0, 0], w: [1 - t, t, 0, 0] }; }, ln = (pts, oo) => St.add(pts, { ...oo, bone: pts.map(bn) });
    ln(Array.from({ length: 15 }, (_, i) => { const a = Math.PI * i / 14; return on(0.8 - 0.07 * Math.sin(a), a); }), { w: 1, color: C.ink }); for (let q = 0; q < 4; q++) ln(Array.from({ length: 5 }, (_, i) => on(0.45 + q * 0.07, Math.PI * lerp(0.3, 0.7, i / 4), 2.2)), { w: 1.7, color: C.trim, press: taper(0.12, 0.12, 0.6) });
    for (const sd of [0, 1]) ln(Array.from({ length: 8 }, (_, i) => { const u = i / 7; return on(lerp(0.34, 0.76, u), sd ? Math.PI * lerp(0.74, 0.8, u) : Math.PI * lerp(0.26, 0.2, u)); }), { w: 0.9, color: C.ink, press: taper(0.1, 0.4, 0.2) });
    ln(Array.from({ length: 6 }, (_, i) => on(0.2 + 0.03 * i / 5, Math.PI * lerp(0.96, 0.62, i / 5))), { w: 0.9, color: C.ink, press: taper(0.1, 0.4, 0.2) }); ln(Array.from({ length: 6 }, (_, i) => on(0.2 + 0.03 * i / 5, Math.PI * lerp(0.04, 0.38, i / 5))), { w: 0.9, color: C.ink, press: taper(0.1, 0.4, 0.2) });
    A.strokes(St, { w: 0.0026, min: 0.9, max: 14, fade: 0.8 });
  }
  cut(A, (v, p) => p.y < (skinY ?? r.H[r.i.footL].y + 0.02 * k) && Math.abs(p.x) > 0.01);
}

// bare feet: the outline gets thin round the toes and towards the ground, or it stands between them like claws
export function footInk(A, name, k = 1) {
  const m = A.meshes[name], g = m && m.geometry, W = g && g.attributes.aW; if (!W) return; const X = g.userData.rest || g.attributes.aR.array, y1 = A.rig.H[A.rig.i.footL].y * 1.5, z1 = A.rig.H[A.rig.i.toeL].z;
  for (let v = 0; v < W.count; v++) { const y = X[v * 3 + 1]; if (y > y1) continue; W.array[v] = Math.min(W.array[v], lerp(0.34, 1, smooth(clamp((y - 0.003 * k) / (y1 - 0.003 * k)))), lerp(1, 0.52, smooth(clamp((X[v * 3 + 2] - z1) / (0.03 * k))))); }
  W.needsUpdate = true;
}

// folds of the jacket and the trousers: dark tapered wedges where cloth gathers
function folds(A, C, k, { AX, hem, hipY, shY, st, tank = false, dk = '#15142A' }) {
  const J = new Surf(A, 'jacket'), Lj = new Layer(A, 'jacket', { surf: J, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }), x = 0.001 * k;
  const ln = (S, L, pts, w, c = dk, p = taper(0.12, 0.7, 0.05)) => { const cv = new THREE.CatmullRomCurve3(pts.map(q => V(q[0], q[1], 0))).getPoints(12); L.line(cv.map(q => (pts.back ? S.back(q.x, q.y) : S.front(q.x, q.y))), { w, color: c, press: p, soft: 2 }); };
  if (!tank) for (const s of [-1, 1]) for (const back of [false, true]) {
    const q = a => { a.back = back; return a; }, W = 118 * x;
    ln(J, Lj, q([[s * (W + 6 * x), st[0] - 6 * x], [s * (W - 26 * x), st[0] - 24 * x], [s * (W - 62 * x), st[0] - 28 * x]]), 6); ln(J, Lj, q([[s * (W + 2 * x), st[0] - 44 * x], [s * (W - 20 * x), st[0] - 56 * x], [s * (W - 46 * x), st[0] - 56 * x]]), 5);
    ln(J, Lj, q([[s * (W - 4 * x), hem + 22 * x], [s * (W - 30 * x), hem + 40 * x], [s * (W - 66 * x), hem + 42 * x]]), 6); ln(J, Lj, q([[s * (W - 44 * x), hem + 10 * x], [s * (W - 56 * x), hem + 26 * x], [s * (W - 72 * x), hem + 34 * x]]), 4);
  }
  if (!tank) for (const S of ['L', 'R']) for (const [a, b, c, w] of [[[1.05, 20], [0.94, 55], [0.9, 95], 6], [[1.05, -20], [0.9, -50], [0.84, -80], 5], [[0.96, 100], [0.8, 130], [0.72, 150], 5], [[0.1, 90], [0.02, 60], [-0.04, 40], 4]]) { const q = []; for (let i = 0; i <= 10; i++) { const u = i / 10, m = u < 0.5 ? [lerp(a[0], b[0], u * 2), lerp(a[1], b[1], u * 2)] : [lerp(b[0], c[0], u * 2 - 1), lerp(b[1], c[1], u * 2 - 1)]; q.push(m[0] > 1 ? limb(J, A, 'fa' + S, (m[0] - 1), m[1]) : limb(J, A, 'ua' + S, m[0], m[1])); } Lj.line(q, { w, color: dk, press: taper(0.12, 0.7, 0.05), soft: 2 }); }
  if (!tank) Lj.done();
  const Pn = new Surf(A, 'pants'), Lp = new Layer(A, 'pants', { surf: Pn, ink: { w: 0.001 * k, min: 0.8, max: 60, fade: 0.8 } }), pk = C.fold || '#0F0E1C'; const kn = A.rig.H[A.rig.i.shL].y, tx = A.rig.H[A.rig.i.thL].x, ay = A.rig.H[A.rig.i.footL].y;
  for (const s of [-1, 1]) for (const back of [false, true]) {
    const q = a => { a.back = back; return a; }, X = s * tx;
    ln(Pn, Lp, q([[s * 8 * x, hipY - 60 * x], [s * 40 * x, hipY - 44 * x], [s * 86 * x, hipY - 22 * x]]), 6, pk); ln(Pn, Lp, q([[s * 12 * x, hipY - 84 * x], [s * 44 * x, hipY - 82 * x], [s * 78 * x, hipY - 66 * x]]), 4.5, pk);
    ln(Pn, Lp, q([[X + s * 52 * x, kn + 26 * x], [X + s * 20 * x, kn + 10 * x], [X - s * 14 * x, kn + 12 * x]]), 5, pk); ln(Pn, Lp, q([[X - s * 50 * x, kn - 8 * x], [X - s * 18 * x, kn - 22 * x], [X + s * 14 * x, kn - 18 * x]]), 5, pk);
    ln(Pn, Lp, q([[X + s * 44 * x, ay + 74 * x], [X + s * 14 * x, ay + 58 * x], [X - s * 18 * x, ay + 62 * x]]), 5, pk); ln(Pn, Lp, q([[X - s * 42 * x, ay + 112 * x], [X - s * 14 * x, ay + 94 * x], [X + s * 12 * x, ay + 98 * x]]), 4, pk);
  }
  for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 8; i++) { const u = i / 8, a = lerp(26, 92, u) * DEG, y = lerp(hipY - 0.004 * k, hipY - 0.112 * k, Math.pow(u, 1.25)), d = V(s * Math.sin(a), 0, Math.cos(a)); q.push(Pn.ray(V(s * tx * 0.9, y, 0.004 * k).addScaledVector(d, 0.2 * k), d.negate())); } const ok = q.filter(Boolean); if (ok.length > 4) { Lp.line(ok, { w: C.fold ? 0.01 : 7.5, color: '#4A4E78', press: () => 1, soft: 2 }); Lp.line(ok.map(e => ({ ...e })), { w: 3, color: pk, press: () => 1, pull: 0.004, soft: 2 }); } }
  Lp.done();
}
