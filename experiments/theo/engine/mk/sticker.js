// The hero as a sticker (2.5D): a flat pale figure with one heavy line of the same width round every part of him, a clean crescent of shade on the side
// away from the light, and a band of light that runs inside the line on the other side and tapers to nothing where the edge turns away.
//   sticker(M, T, { color, k, band, line, crescent })          once, after makeTheo(); T.stick keeps the numbers, a shot may change them (they last)
//   T.stick.dir = [x, y]      where on the screen his light comes from (null: where the key light of the place stands)
// In the picture (what a shot returns):
//   hero: { dim: ['#colour', 0..1] }      everything but him sinks into a colour, for a drawing beside him
//   smear / zoomBlur with island: 1       the world runs, he stays sharp
//   hero: false                           no band and no mask in this shot
//   sharp(thing)                          something beside him that stays sharp and bright with him (a ball that is followed)
// How it is done: his meshes are drawn once more into a mask (part, distance), where the finished scene does not hide them; a pixel of a part whose
// neighbour towards the light is no longer that part lies in the band. The line is a hull (cel.js) without a pen's pressure.
import * as THREE from 'three';
import { LIGHT, hullMat, hull, rgb } from './cel.js';
import { roundOff } from './refine.js';
import { drawFace2 } from './face2.js';
import { W, H, clamp, lerp } from '../util.js';

export const HERO_LAYER = 5;
export const PART = { head: 1, hair: 2, trunk: 3, armL: 4, armR: 5, legL: 6, legR: 7, neck: 8, fingerL: 10, fingerR: 15 };
const partOf = n => { const L = n.endsWith('L'); if (/^f\d/.test(n)) return (L ? PART.fingerL : PART.fingerR) + (+n[1] - 1); if (/^(ua|fa|hand)/.test(n)) return L ? PART.armL : PART.armR; if (/^(th|sh|foot|toe)/.test(n)) return L ? PART.legL : PART.legR; return n === 'head' ? PART.head : n === 'neck' ? PART.neck : PART.trunk; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A_ = T => T.h.meshes;

// band, line: metres (the ball of the head is 0.352 across); crescent: share of the ball's diameter; ink: [outer, inner] colour of the line; push of the arms' line: 0 also over the body
export function sticker(M, T, o = {}) {
  if (o.round !== false && A_(T).jacket) roundOff(A_(T).jacket);
  const A = T.h, bones = A.rig.names, ids = new Float32Array(72), idc = new Float32Array(72); bones.forEach((n, i) => { ids[i] = idc[i] = partOf(n); if (ids[i] === PART.neck || ids[i] === PART.head) idc[i] = PART.trunk; });      // (a collar is a piece of the jacket, the bare neck is a part of its own)
  if (o.face !== false) { T.decal.draw = drawFace2; T.decal.last = ''; }
  const st = T.stick = { on: true, dir: null, color: '#FFD48C', k: 1, band: 0.0165, soft: 0.5, line: 0.0112, crescent: 0.13, ink: ['#120E1C', '#1E1836'], ...o };
  // ---- the line: one width everywhere. A thin inner hull in indigo on every part, a wide one behind it in near black ----------------------------------------
  const inner = st.line * 0.86, hulls = []; A.root.traverse(m => { if (m.userData.hull) hulls.push(m); });
  const set = (m, w, push, color, min = 1.6) => { m.uniforms.uW.value.set(w, min, 60, push); rgb(color, m.uniforms.uColor.value); };
  for (const h of hulls) { const m = h.material; if (T.wide.includes(m)) set(m, st.line, 0.2, st.ink[0], 2.6); }
  const ballHull = T.ball.userData.hullMesh; if (ballHull) { const bh = T.ball.children.filter(x => x.userData.hull && !T.wide.includes(x.material)); for (const h of bh) set(h.material, st.line, -0.05, st.ink[1], 2.2); }
  // arms: the line of a forearm in front of the jacket is as heavy as the one round the whole figure
  for (const n of ['arms', 'skin']) { const h = A.hulls[n]; if (!h || !A.meshes[n].visible) continue; h.material = hullMat({ w: inner, min: 1.4, max: 60, color: st.ink[1], push: o.armPush ?? 0, smooth: true, wattr: true }); }
  // ---- who he is in the mask -----------------------------------------------------------------------------------------------------------------------------------
  const own = new Set(); A.root.traverse(m => {
    const mt = m.material; if (!m.isMesh || !mt?.uniforms?.uHero || !(mt.userData.cel || mt.userData.hull)) return; let id = PART.trunk, q = m; while (q && q !== A.root) { if (q === T.skull) id = PART.head; q = q.parent; }
    if (id === PART.head && !(m === T.ball || m.parent === T.ball)) id = PART.hair; if (m.userData.shoe) id = PART.legL; m.layers.enable(HERO_LAYER); if (own.has(mt)) return; own.add(mt);
    mt.defines.HERO = 1; mt.uniforms.uPart = { value: id }; mt.uniforms.uParts = { value: m === A_(T).arms || m === A_(T).skin ? ids : idc }; mt.needsUpdate = true;
  });
  // ---- the crescent: his ball takes its light from the screen, whatever the camera does ---------------------------------------------------------------------------
  const key = V(0, 1, 0), hm = T.headMat; hm.uniforms.uKey = { value: key }; hm.userData.light0 = { key: hm.uniforms.uKey, lit: hm.uniforms.uLitTint, sh: hm.uniforms.uShadeTint, z: 0, rim: 0, own: true }; hm.uniforms.uTone.value.x = 0; hm.uniforms.uRimM.value.x = 0;
  const X = V(), Y = V(), Z = V(), c = V(), k = V();
  // where the light stands on the screen: a unit pair, x to the right, y up
  st.on2 = cam => { if (st.dir) { const l = Math.hypot(...st.dir) || 1; return [st.dir[0] / l, st.dir[1] / l]; } cam.matrixWorld.extractBasis(X, Y, Z); k.copy(LIGHT.uKey.value); const x = k.dot(X), y = k.dot(Y), l = Math.hypot(x, y); return l < 0.12 ? [0.6, 0.8] : [x / l, y / l]; };
  st.light = cam => { const [x, y] = st.on2(cam); cam.matrixWorld.extractBasis(X, Y, Z); T.headAt(c); Z.copy(cam.position).sub(c).normalize(); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); const lz = clamp(1 - 2 * st.crescent, -0.4, 0.98), lp = Math.sqrt(1 - lz * lz); key.set(0, 0, 0).addScaledVector(X, x * lp).addScaledVector(Y, y * lp).addScaledVector(Z, lz).normalize(); };
  // a white line outside the black one, for a figure that has to stand out of a wide or a noisy picture: T.stick.halo(metres | 0)
  st.halo = (w = 0, color = '#FFFFFF') => { if (!st.hl) { if (!w) return; const h1 = hullMat({ w: st.line, min: 1, max: 80, color, push: 0.32, smooth: true, wattr: true }), h2 = hullMat({ w: st.line, min: 1, max: 80, color, push: 0.32 }); st.hl = [h1, h2]; for (const h of hulls) { const i = T.wide.indexOf(h.material); if (i < 0) continue; const g = h.clone(); g.material = st.hl[i]; if (g.isSkinnedMesh) g.bind(h.skeleton, h.bindMatrix); g.userData = { hull: true, halo: true }; h.parent.add(g); (st.hm ||= []).push(g); g.layers.enable(HERO_LAYER); } for (const m of st.hl) { m.defines.HERO = 1; m.uniforms.uPart = { value: 20 }; m.uniforms.uParts = { value: new Float32Array(72).fill(20) }; } } for (const g of st.hm) g.visible = w > 0; for (const m of st.hl) { m.uniforms.uW.value.x = st.line + w; m.uniforms.uW.value.y = w > 0 ? 4.5 : 1; rgb(color, m.uniforms.uColor.value); } };
  M.heroes.add(T); return T;
}

// a thing beside him that also stays sharp while the world runs (smear, zoomBlur with island) and keeps its colours when the rest sinks (hero.dim). Once, after it is built
// (a part below nought gets no band of light)
export function sharp(thing, on = true) { thing.traverse(m => { const mt = m.material; for (const q of [mt].flat()) { if (!q?.uniforms?.uHero || !(q.userData.cel || q.userData.hull)) continue; if (on) m.layers.enable(HERO_LAYER); else m.layers.disable(HERO_LAYER); if (q.defines.HERO) continue; q.defines.HERO = 1; const id = q.userData.hull ? 21 : -21; q.uniforms.uPart = { value: id }; q.uniforms.uParts = { value: new Float32Array(72).fill(id) }; q.needsUpdate = true; } }); return thing; }

// ---- the passes; stage.js calls them ------------------------------------------------------------------------------------------------------------------------------
export function heroStage({ r, cam, w, h, mat, quad }) {
  let maskRT = null, outRT = null; const live = [];
  const make = () => { const near = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; maskRT = new THREE.WebGLRenderTarget(w, h, { ...near, depthBuffer: true }); outRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); stM.uniforms.tM.value = maskRT.texture; };
  const stM = mat({ t: { value: null }, tM: { value: null }, d: { value: null }, uNF: { value: new THREE.Vector2() }, uPx: { value: 1 }, uL: { value: new THREE.Vector4(0.6, 0.8, 0.012, 1) }, uB: { value: new THREE.Vector4(0.0165, 0.5, 2.5, 90) }, uCol: { value: V(1, 0.87, 0.65) }, uDim: { value: new THREE.Vector4(0, 0, 0, 0) } }, /* glsl */`
    uniform sampler2D t; uniform sampler2D tM; uniform sampler2D d; uniform vec2 uNF; uniform float uPx; uniform vec4 uL; uniform vec4 uB; uniform vec3 uCol; uniform vec4 uDim;      // uL: light on the screen, gap (m), strength; uB: width (m), where its soft side begins (share), least and most px
    float zAt( ivec2 q ) { float z = texelFetch( d, q, 0 ).x; return uNF.x * uNF.y / ( uNF.y - z * ( uNF.y - uNF.x ) ); }
    bool same( float a, float b ) { return abs( a - b ) < 0.5 || ( a > 0.5 && a < 2.5 && b < 2.5 ); }      // the ball and its hair are one shape
    // what lies there: 0 the same part, 1 beyond its edge, 2 something that stands before it
    int there( ivec2 q, ivec2 lim, float id, float z ) {
      if ( q.x < 0 || q.y < 0 || q.x >= lim.x || q.y >= lim.y ) return 0; vec4 m = texelFetch( tM, q, 0 ); float a = abs( m.r );
      if ( m.b < 0.5 ) return zAt( q ) < z - 0.03 ? 2 : 1;
      if ( same( a, id ) ) return m.r > 0.0 ? 0 : ( id > 2.5 && m.g < z - 0.03 ) ? 2 : 1;
      if ( abs( id - 8.0 ) < 0.5 || ( abs( a - 8.0 ) < 0.5 && id > 2.5 ) ) return 2;      // the neck is lit only against the world: under the ball and in the collar the light stops
      float gap = max( a > 2.5 && a < 5.5 && id > 2.5 && id < 5.5 ? 0.034 : uL.z, z * 0.003 );      // a sleeve grows out of the trunk: only where it stands well before it
      return m.g < z - 0.004 ? 2 : m.g > z + gap ? 1 : 0;
    }
    void main() {
      ivec2 p = ivec2( gl_FragCoord.xy ), lim = textureSize( tM, 0 ); vec3 c = texelFetch( t, p, 0 ).rgb; vec4 m = texelFetch( tM, p, 0 );
      if ( m.b < 0.5 ) c = mix( c, uDim.rgb * ( 0.45 + 0.9 * dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), uDim.a );
      else if ( m.r > 0.5 && uL.w > 0.0 ) {
        // the walk towards the light. A thin line inside the figure (a seam, a cuff, a lock on the forehead) is stepped over: only where the part does not go on behind it is it an edge
        float l = dot( c, vec3( 0.3, 0.59, 0.11 ) ), day = smoothstep( 0.12, 0.55, l ), px = 1.0 / ( uPx * m.g ), w = clamp( uB.x * px * mix( 0.62, 1.0, day ), uB.z, uB.w ), g = max( 0.0145 * px, 3.0 ), st = ( w + g ) / 12.0, e = -1.0;
        for ( int i = 1; i <= 12; i ++ ) { float s = st * float( i ); int k = there( p + ivec2( round( uL.xy * s ) ), lim, m.r, m.g ); if ( k == 2 ) { e = -1.0; break; } if ( k == 1 ) { if ( e < 0.0 ) { if ( s > w + st ) break; e = s; } else if ( s - e > g ) break; } else e = -1.0; }
        if ( e > 0.0 ) { float s0 = e - st, s1 = e; for ( int i = 0; i < 3; i ++ ) { float s = 0.5 * ( s0 + s1 ); if ( there( p + ivec2( round( uL.xy * s ) ), lim, m.r, m.g ) == 1 ) s1 = s; else s0 = s; }
          float a = ( 1.0 - smoothstep( mix( 0.78, uB.y, day ) * w, w, s1 ) ) * smoothstep( 0.05, 0.1, l ) * mix( 0.86, 1.0, day );
          c = mix( c, mix( uCol * uCol * vec3( 0.94, 0.82, 0.72 ), uCol, day ), a * uL.w ); }      // on dark cloth the light is a thinner, harder and deeper orange
      }
      gl_FragColor = vec4( c, 1.0 );
    }`);
  const inScene = (T, scene) => { if (T.stick.on === false) return false; let o = T.root; while (o) { if (!o.visible) return false; if (o === scene) return true; o = o.parent; } return false; };
  return {
    get mask() { return maskRT && maskRT.texture; },
    // before the scene is drawn: the light of the ball
    before(heroes, scene) { live.length = 0; for (const T of heroes) if (inScene(T, scene)) { live.push(T); T.stick.light(cam); } return live.length; },
    // after it: the mask, then the band (and the dimmed world). Gives the picture that goes on down the chain
    after(p, scene, sceneRT) {
      if (!live.length) return sceneRT; if (!maskRT) make(); const u = LIGHT.uHero.value, bg = scene.background, L = cam.layers.mask, st = live[0].stick, hp = p.hero || {};
      u.set(1, cam.near, cam.far, 0); LIGHT.uHeroZ.value = sceneRT.depthTexture; scene.background = null; cam.layers.set(HERO_LAYER); r.setRenderTarget(maskRT); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam); u.x = 0; LIGHT.uHeroZ.value = null; cam.layers.mask = L; scene.background = bg;
      const q = stM.uniforms, dir = st.on2(cam), dm = hp.dim || ['#000000', 0], dc = rgb(dm[0]); q.d.value = sceneRT.depthTexture; q.uNF.value.set(cam.near, cam.far); q.uPx.value = LIGHT.uPx.value * H / h; q.uL.value.set(dir[0], dir[1], 0.012, LIGHT.uMode.value.x > 0.5 ? 0 : (hp.k ?? st.k)); q.uB.value.set(st.band, st.soft, 2.2 * h / H, 110 * h / H); rgb(hp.color || st.color, q.uCol.value); q.uDim.value.set(dc.x, dc.y, dc.z, dm[1]);
      q.t.value = sceneRT.texture; quad.material = stM; r.setRenderTarget(outRT); quad.render(r); return outRT;
    },
  };
}
