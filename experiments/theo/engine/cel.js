// Painted cel shading: a "2.5D" figure, flat drawn parts instead of a lit model. A figure is coloured from a palette, not by
// the scene's lights: every material has a lit and a shadow colour, the step between them is drawn where the surface turns
// away from one key direction (set per shot, like a painter choosing where the light is), with a crisp edge that stays about a
// pixel soft at any distance. On top of the two tones: a warm light that grades softly across the forms turned to it (an
// airbrush, not a step; it has its own lit and shadow colours, so a shadow inside it can turn mauve), a second weaker grade
// (a shop's light from the other side), the head's shadow on the neck (a drop shadow as a draughtsman puts it: the head's disc
// on screen moved a little down, cut by the body; rig.headDrop per frame), a wavy edge of the shadow for muscle (uWave: the
// step moves in and out along the limb), painted shade per vertex (aShade). Nothing here reads a light of the scene, so a
// figure looks the same flat drawing in every location and a shot's palette is chosen colour by colour. Every material keeps
// its own key and grade (tone(m, {...})), the rig's calls set all of them at once.
//   const rig = celRig();  rig.key(x, y, z);  rig.warm({ lit: '#DBBEAB', shade: '#9C8990', k: 0.9, dir: [x, y, z], ramp: [0.1, 0.9] })
//   const skin = celMat(rig, { lit: '#E9ECF6', shade: '#A9A6CE' });  mesh.material = skin;  paint(skin, '#F0D2B4', '#8C8FB0')
// The outline is the screen-space ink of engine/ink.js (inkRoot marks cel materials too).
// Layers (the 2.5D of a drawn figure): a part can be drawn as if it were nearer than it is, without moving on screen (o.pull,
// metres towards the camera; mesh.userData.inkPull the same number for the ink). The head pulled by a few centimetres is a
// whole disc over the neck from any angle; `pulled(mesh, m)` sets both.
import * as THREE from 'three';

export function celRig() {
  const U = {
    uHeadS: { value: new THREE.Vector4(0, 0, 0, 1) },                     // the head's disc on screen: centre (NDC), radius (NDC of y), aspect
    uHeadO: { value: new THREE.Vector4(0, 0, 0.01, 0) },                  // its drop shadow: offset x, y (radii, y up), softness (radii), the head's view depth (0: no shadow)
    uMul: { value: new THREE.Vector3(1, 1, 1) },                          // the whole figure times this (a flash, a silhouette)
    uFlat: { value: new THREE.Vector4(0, 0, 0, 0) },                      // rgb + amount: the whole figure towards one colour
  };
  const c = new THREE.Color(), mats = [], _v = new THREE.Vector3();
  return {
    U, mats,
    key(x, y, z) { for (const m of mats) m.uniforms.uKey.value.set(x, y, z).normalize(); return this; },
    // the warm light: its lit and shadow colours, strength, direction towards it (world), N.L where its grade starts and is full
    warm({ lit = '#DBBEAB', shade = null, k = 1, dir = null, ramp = null } = {}) { for (const m of mats) tone(m, { warmLit: lit, warmShade: shade || lit, warmK: k, warmDir: dir, warmRamp: ramp }); return this; },
    warm2({ color = '#B6ACA4', k = 0, dir = null, ramp = null } = {}) { for (const m of mats) tone(m, { warm2: color, warm2K: k, warm2Dir: dir, warm2Ramp: ramp }); return this; },
    // the head's drop shadow for this frame: the ball (centre c in the world, radius r) as the camera sees it, moved by off (radii:
    // x right, y up) on screen; it falls on what lies behind the head's front. off null: none
    headDrop(camera, c, r, off = [0, -0.12], soft = 0.008, front = 0.6) {      // front: what lies nearer than the head's centre by more than front radii takes no shadow
      if (!off) { U.uHeadO.value.w = 0; return this; }
      const v = _v.copy(c).applyMatrix4(camera.matrixWorldInverse), z = -v.z, pe = camera.projectionMatrix.elements;
      if (z < 1e-3) { U.uHeadO.value.w = 0; return this; }
      const d = v.length(), rr = r / Math.sqrt(Math.max(1e-6, 1 - (r / d) * (r / d)));      // the silhouette of a ball is a little wider than its radius
      U.uHeadS.value.set(v.x * pe[0] / z, v.y * pe[5] / z, rr * pe[5] / z, pe[5] / pe[0]); U.uHeadO.value.set(off[0], off[1], soft, z - r * front);
      return this;
    },
    mul(r = 1, g = r, b = r) { U.uMul.value.set(r, g, b); return this; },
    flat(hex, k = 0) { c.set(hex); U.uFlat.value.set(c.r, c.g, c.b, k); return this; },
  };
}

const PULL = /* glsl */`if ( uPull != 0.0 ) { vec4 c2 = projectionMatrix * ( mv + vec4( 0.0, 0.0, uPull, 0.0 ) ); gl_Position.z = c2.z / c2.w * gl_Position.w; }`;
const VS = /* glsl */`
  attribute float aShade; attribute float aAlong; uniform float uPull;
  varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vShade; varying float vAlong; varying vec3 vScr;
  void main() {
    vec4 p = vec4( position, 1.0 );
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    vec4 w = modelMatrix * p; vW = w.xyz;
    vec3 nv = normalize( normalMatrix * normal );
    vN = normalize( ( vec4( nv, 0.0 ) * viewMatrix ).xyz );
    vUv = uv;
    #ifdef CEL_SHADE
      vShade = aShade;
    #else
      vShade = 0.0;
    #endif
    #ifdef CEL_ALONG
      vAlong = aAlong;
    #else
      vAlong = position.y;
    #endif
    vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; vScr = vec3( gl_Position.xy, gl_Position.w );
    ${PULL}
  }`;
const FS = /* glsl */`
  uniform vec4 uHeadS; uniform vec4 uHeadO; uniform vec3 uMul; uniform vec4 uFlat;
  uniform vec3 uKey; uniform vec3 uWarmDir; uniform vec2 uWarmRamp; uniform vec4 uLitW; uniform vec3 uShadeW; uniform vec4 uWarm2; uniform vec3 uWarm2Dir; uniform vec2 uWarm2Ramp;
  uniform vec3 uLit; uniform vec3 uShade; uniform vec4 uTone; uniform vec4 uWave; uniform vec3 uOpt;      // uTone: step at N.L, softness, -, head shadow share; uLitW.a: warm strength; uWave: amp, freq, phase, second freq; uOpt: map mix, shade attr gain, -
  #ifdef CEL_MAP
    uniform sampler2D map;
  #endif
  varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vShade; varying float vAlong; varying vec3 vScr;
  void main() {
    vec3 n = normalize( vN ); if ( !gl_FrontFacing ) n = -n;
    float ndl = dot( n, uKey ) + vShade * uOpt.y;
    if ( uWave.x != 0.0 ) ndl += uWave.x * ( sin( vAlong * uWave.y + uWave.z ) + 0.5 * sin( vAlong * uWave.w + 1.7 * uWave.z ) );
    float w = fwidth( ndl ) * 0.75 + uTone.y;
    float lit = smoothstep( uTone.x - w, uTone.x + w, ndl );
    if ( uHeadO.w > 0.0 && uTone.w > 0.0 && vScr.z > uHeadO.w ) {      // the head's drop shadow: its disc on screen, moved
      vec2 d = ( vScr.xy / vScr.z - uHeadS.xy ) * vec2( uHeadS.w, 1.0 ) / uHeadS.z - uHeadO.xy; float dd = length( d ), sw = max( uHeadO.z, fwidth( dd ) * 0.75 );
      lit *= mix( 1.0, smoothstep( 1.0 - sw, 1.0 + sw, dd ), uTone.w );
    }
    vec3 col = mix( uShade, uLit, lit );
    float wg = smoothstep( uWarmRamp.x, uWarmRamp.y, dot( n, uWarmDir ) ) * uLitW.a;
    col = mix( col, mix( uShadeW, uLitW.rgb, lit ), wg );
    float w2 = smoothstep( uWarm2Ramp.x, uWarm2Ramp.y, dot( n, uWarm2Dir ) ) * uWarm2.a;
    col = mix( col, uWarm2.rgb, w2 * ( 0.35 + 0.65 * lit ) );
    #ifdef CEL_MAP
      vec4 t = texture2D( map, vUv ); col = mix( col, col * t.rgb, uOpt.x * t.a );
    #endif
    col = mix( col * uMul, uFlat.rgb, uFlat.a );
    gl_FragColor = vec4( col, 1.0 );
  }`;

// o: lit, shade (hex); at: the step (N.L, 0 = where the surface turns from the key; below 0 less shadow), soft; headShadow: 0..1;
// warm: this material's share of the warm grade; wave: [amp, freq (1/m along the part's Y or aAlong), phase, freq2]; map
// (multiplied in), shadeAttr: gain of the painted aShade attribute; along: use aAlong; pull: drawn this much nearer (m)
export function celMat(rig, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...rig.U,
      uKey: { value: new THREE.Vector3(-0.5, 0.6, 0.6).normalize() }, uWarmDir: { value: new THREE.Vector3(-1, 0.2, 0.3).normalize() }, uWarmRamp: { value: new THREE.Vector2(0.1, 1.0) },
      uLitW: { value: new THREE.Vector4(1, 0.8, 0.6, 0) }, uShadeW: { value: new THREE.Color('#9C8990') },
      uWarm2: { value: new THREE.Vector4(0.7, 0.67, 0.64, 0) }, uWarm2Dir: { value: new THREE.Vector3(1, 0.1, -0.2).normalize() }, uWarm2Ramp: { value: new THREE.Vector2(0.2, 1.0) },
      uLit: { value: new THREE.Color(o.lit || '#DDDDE4') }, uShade: { value: new THREE.Color(o.shade || '#9A9AB4') },
      uTone: { value: new THREE.Vector4(o.at ?? 0, o.soft ?? 0.004, 1, o.headShadow ?? 1) },
      uWave: { value: new THREE.Vector4(...(o.wave || [0, 0, 0, 0])) },
      uOpt: { value: new THREE.Vector3(o.map ? 1 : 0, o.shadeAttr ?? 0, 0) }, uPull: { value: o.pull ?? 0 },
      ...(o.map ? { map: { value: o.map } } : {}),
    },
    vertexShader: VS, fragmentShader: FS, side: o.side ?? THREE.FrontSide,
    defines: { ...(o.map ? { CEL_MAP: 1 } : {}), ...(o.shadeAttr ? { CEL_SHADE: 1 } : {}), ...(o.along ? { CEL_ALONG: 1 } : {}) },
  });
  m.userData.cel = true; m.userData.rig = rig; m.userData.warmShare = o.warm ?? 1; rig.mats.push(m);
  return m;
}
const _c = new THREE.Color();
export function paint(m, lit, shade) { if (lit) m.uniforms.uLit.value.set(lit); if (shade) m.uniforms.uShade.value.set(shade); return m; }
// the tones of one material: at, soft, headShadow, wave, key: [x, y, z]; the warm grade: warmLit, warmShade (hex), warmK (strength,
// times the material's share), share, warmDir, warmRamp; the second grade: warm2 (hex), warm2K, warm2Dir, warm2Ramp
export function tone(m, t = {}) {
  const u = m.uniforms, T = u.uTone.value;
  if (t.at !== undefined) T.x = t.at; if (t.soft !== undefined) T.y = t.soft; if (t.headShadow !== undefined) T.w = t.headShadow;
  if (t.wave) u.uWave.value.set(...t.wave);
  if (t.key) u.uKey.value.set(...t.key).normalize();
  if (t.share !== undefined) m.userData.warmShare = t.share;
  if (t.warmLit) { _c.set(t.warmLit); u.uLitW.value.set(_c.r, _c.g, _c.b, u.uLitW.value.w); }
  if (t.warmShade) u.uShadeW.value.set(t.warmShade);
  if (t.warmK !== undefined) u.uLitW.value.w = t.warmK * (m.userData.warmShare ?? 1);
  if (t.warmDir) u.uWarmDir.value.set(...t.warmDir).normalize(); if (t.warmRamp) u.uWarmRamp.value.set(...t.warmRamp);
  if (t.warm2) { _c.set(t.warm2); u.uWarm2.value.set(_c.r, _c.g, _c.b, u.uWarm2.value.w); }
  if (t.warm2K !== undefined) u.uWarm2.value.w = t.warm2K;
  if (t.warm2Dir) u.uWarm2Dir.value.set(...t.warm2Dir).normalize(); if (t.warm2Ramp) u.uWarm2Ramp.value.set(...t.warm2Ramp);
  return m;
}
// a part drawn nearer than it is by m metres (its own material: the pull is the material's)
export function pulled(mesh, m) { mesh.userData.inkPull = m; for (const mt of [].concat(mesh.material)) if (mt.uniforms && mt.uniforms.uPull) mt.uniforms.uPull.value = m; return mesh; }
// a flat texture drawn on a cel part (a face): unlit, takes the rig's flash and silhouette, can be pulled with its part
export function decalMat(rig, tex, { pull = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uPull: { value: pull }, uMul: rig.U.uMul, uFlat: rig.U.uFlat },
    vertexShader: /* glsl */`uniform float uPull; varying vec2 vUv; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mv; ${PULL} }`,
    fragmentShader: /* glsl */`uniform sampler2D map; uniform vec3 uMul; uniform vec4 uFlat; varying vec2 vUv; void main() { vec4 t = texture2D( map, vUv ); gl_FragColor = vec4( mix( t.rgb * uMul, uFlat.rgb, uFlat.a ), t.a ); }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
}
// a mesh of a cel-painted figure (it casts a shadow on the set, takes none: its tones are painted)
export function celPart(geo, mat, { cast = true } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = false; return m; }
