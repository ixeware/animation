// Screen-space ink and flat cel shading: the hand-drawn look of Miko's characters.
// A figure built of separate parts (head, torso, upper arms, forearms, hands) gets one closed, even, near-black line round its
// whole silhouette and wherever a part passes in front of something farther away (an arm across the chest), and no line where
// the parts meet (shoulders, elbows), so it reads as one drawn shape, not as a jointed doll. The line is drawn by the post pass
// (engine/post.js) from the depth of the marked parts: wider for near things, one width along the whole outline.
//   inkRoot(root)          marks every toon part under root (each its own id), hides its hull outline
//   celLook(root, o)       two flat tones (lit, shadow) with a crisp edge, no highlights, no soft 3D gradients
//   post param p.ink = { K: line px at 1 m, min, max px (<= 18), thr: depth step that draws a line (share of depth), gap (m), color }
import * as THREE from 'three';

export const INK_LAYER = 7;
export const INK = { roots: new Set(), n: 0 };
globalThis.__INK = INK;

// Every toon-shaded part is inked (also those that never had a hull) and gets its own id: a line is drawn where one part lies in
// front of another (an arm across the chest), never inside one part. o.userData.inkWith = another mesh: share its id (a shoulder
// cap that should melt into the trunk). o.userData.inkJoin = { to: mesh, r }: within r (m) of its own origin (the joint) this
// part never draws a line against `to` (an upper arm grows out of the trunk with no seam; further out it is a separate shape).
// o.userData.inkEdge: the line round this part is drawn even where nothing steps in depth (a waistband, an armband). shadows: false stops the set's cast shadows on the figure (a drawn figure carries only
// its own two tones)
export function inkRoot(root, { shadows = true } = {}) {
  const parts = [];
  root.traverse(o => {
    if (!o.isMesh || o.userData.outline || o.userData.aura || o.userData.inkLine || o.userData.inkSkip || !o.visible) return;
    const toon = [].concat(o.material).some(m => m && m.userData && (m.userData.cel || (m.userData.u && m.userData.u.uToon))); if (!toon) return;      // toon or painted cel (engine/cel.js)
    parts.push(o);
  });
  // ids are resolved at render time, so a part can join or leave another's shape between shots (userData.inkWith, up to 4 links)
  const idOf = o => { let w = o, n = 0; while (w.userData.inkWith && w.userData.inkWith.userData.inkOwn && n++ < 4) w = w.userData.inkWith; return w.userData.inkOwn; };
  for (const o of parts) o.userData.inkOwn = ++INK.n;
  for (const o of parts) o.userData.inkId = idOf(o);
  for (const o of parts) {
    for (const c of o.children) if (c.userData.outline) c.visible = false;
    o.layers.enable(INK_LAYER); if (!shadows && !o.userData.inkShadow) o.receiveShadow = false;      // inkShadow: still takes cast shadows (a neck under the head)
    o.onBeforeRender = (r, s, c, g, m) => {
      if (!m.userData.isInk) {      // a cel material shared by several parts: each is drawn at its own layer depth (engine/cel.js uPull)
        if (m.userData.cel) { const pl = o.userData.inkPull || 0; if (m.uniforms.uPull.value !== pl) { m.uniforms.uPull.value = pl; m.uniformsNeedUpdate = true; } }
        return;
      }
      const j = o.userData.inkJoin, jp = j && j.to && j.to.userData.inkOwn ? idOf(j.to) : 0;
      m.uniforms.uId.value = idOf(o); m.uniforms.uJoin.value.set(jp, jp ? j.r : 0, o.userData.inkEdge ? 1 : 0); m.uniforms.uPull.value = o.userData.inkPull || 0; m.uniformsNeedUpdate = true;
    };
  }
  INK.roots.add(root);
  return parts.length;
}

// a rigged figure (engine/rig.js Figure): each limb grows out of its parent with no seam. The main mesh of each joint group (the
// largest toon mesh directly in it) is joined to the main mesh of the group it hangs from, within a share of the bone's length
// of the joint: upper arm to trunk, forearm to upper arm, thigh to pelvis, shin to thigh. Call before inkRoot.
export function inkJoints(fig, { ua = 0.34, fa = 0.24, th = 0.3, sh = 0.2 } = {}) {
  const main = g => {
    let best = null, br = 0;
    for (const o of g.children) {
      if (!o.isMesh || o.userData.outline || o.userData.aura || o.userData.inkLine) continue;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z); if (r > br) { br = r; best = o; }
    }
    return best;
  };
  const d = fig.dim, torso = main(fig.chest), pelvis = main(fig.pelvis);
  for (const n of ['L', 'R']) {
    const U = main(fig['ua' + n]), F = main(fig['fa' + n]), T = main(fig['th' + n]), S = main(fig['sh' + n]);
    if (U && torso) U.userData.inkJoin = { to: torso, r: ua * d.upperArm };
    if (F && U) F.userData.inkJoin = { to: U, r: fa * d.foreArm };
    if (T && pelvis) T.userData.inkJoin = { to: pelvis, r: th * d.thigh };
    if (S && T) S.userData.inkJoin = { to: T, r: sh * d.shin };
  }
}

// flat cel shading on every toon material under root (drawn mode must be on for the soft edge width to apply): the key light's
// step at `at` (below 0: the shadow only a crescent), other lights only on faces turned to them (N.L > other), or with otherHi
// above other a soft ramp from other to otherHi (a warm light grading across the form)
export function celLook(root, { at = 0.08, soft = 0.035, rim = 0.12, reflex = 0, other = 0.6, otherHi = 0 } = {}) {
  root.traverse(o => {
    if (!o.isMesh || o.userData.outline || o.userData.aura) return;
    for (const m of [].concat(o.material)) {
      const u = m && m.userData && m.userData.u; if (!u || !u.uToon) continue;
      u.uToon.value.set(at, at, 1, u.uToon.value.w); u.uSpec.value.x = 0; u.uRim.value.w = Math.min(u.uRim.value.w, rim);
      u.uDraw.value.set(0, soft, 0, reflex); if (u.uCel) u.uCel.value.set(1, other, otherHi, 0);
    }
  });
}

// the depth of the inked parts: R = view depth (m), G = the part's id, B = 1
// B = the part it melts into here (inkJoin, 0 = none), A = 1, or 2 for a part whose edge is always drawn (inkEdge)
export const inkDepthMat = new THREE.ShaderMaterial({
  uniforms: { uId: { value: 1 }, uJoin: { value: new THREE.Vector3(0, 0, 0) }, uPull: { value: 0 } },      // uPull: the part drawn this much nearer (m), see engine/cel.js
  vertexShader: /* glsl */`
    uniform float uPull; varying float vZ; varying float vD;
    void main() {
      vec4 p = vec4( position, 1.0 ); vD = length( position );
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      vec4 mv = modelViewMatrix * p; vZ = -mv.z - uPull; gl_Position = projectionMatrix * mv;
      if ( uPull != 0.0 ) { vec4 c2 = projectionMatrix * ( mv + vec4( 0.0, 0.0, uPull, 0.0 ) ); gl_Position.z = c2.z / c2.w * gl_Position.w; }
    }`,
  fragmentShader: /* glsl */`uniform float uId; uniform vec3 uJoin; varying float vZ; varying float vD; void main() { gl_FragColor = vec4( vZ, uId, vD < uJoin.y ? uJoin.x : 0.0, 1.0 + uJoin.z ); }`,
});
inkDepthMat.userData.isInk = true;
