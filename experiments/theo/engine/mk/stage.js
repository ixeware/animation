// The frame of the drawn look: shadow map -> scene (MSAA, display colours) -> depth of field -> glow -> grade.
//   const M = mkStage(S);  M.sun({ dir, center, size });  M.light({ key, lit, shade, rim, fog });  M.render(post) replaces S.render
// scene.userData.cull(camera), if there is one, is called before each pass of that scene (a crowd shows only whom it sees)
// post: { focus, blur (px at infinity), range, nearGain, glow: [strength, threshold, burn (0..1: whites may burn out)], con, sat, vig: [amount, '#colour'], tint, lift,
//         flash: ['#colour', a], smear: [dx, dy] px, zoomBlur: [cx, cy, k], island (0..1: a hero drawn by sticker() stays sharp in them), split (px), near,
//         aura: [close, wide] the glow round everything that shines by itself (emit() in cel.js), 0..1.5 each; M.aura is what a shot gets that says nothing
//         hero: false | { k, color, dim } (engine/mk/sticker.js), notes: a scene of drawings laid over the finished picture (engine/mk/explain.js), noteShade: how dark the edge under their lines is }
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { LIGHT, SHADOW_LAYER, GLOW_LAYER, shadowMat, rgb } from './cel.js';
import { heroStage } from './sticker.js';
import { W, H } from '../util.js';

const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
const mat = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, defines, depthTest: false, depthWrite: false });

export function mkStage(S, { shadow = 3072, samples = 4 } = {}) {
  const r = S.renderer, cam = S.camera, dr = globalThis.DRAFT || 1, w = Math.round(W / dr), h = Math.round(H / dr); r.shadowMap.enabled = false; r.autoClear = false;
  if (dr > 1) { r.setSize(w, h, false); samples = 2; shadow = Math.round(shadow / dr); }
  const byte = { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const sceneRT = new THREE.WebGLRenderTarget(w, h, { ...byte, samples, depthBuffer: true }); sceneRT.depthTexture = new THREE.DepthTexture(w, h);
  const cocRT = new THREE.WebGLRenderTarget(w, h, { ...byte, type: THREE.HalfFloatType }), dofRT = new THREE.WebGLRenderTarget(w, h, byte), tmpRT = new THREE.WebGLRenderTarget(w, h, byte);
  const g1 = new THREE.WebGLRenderTarget(w / 4, h / 4, byte), g2 = new THREE.WebGLRenderTarget(w / 4, h / 4, byte);
  const shRT = new THREE.WebGLRenderTarget(shadow, shadow, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  shRT.depthTexture = new THREE.DepthTexture(shadow, shadow, THREE.UnsignedIntType); shRT.depthTexture.compareFunction = THREE.LessEqualCompare; shRT.depthTexture.minFilter = shRT.depthTexture.magFilter = THREE.LinearFilter;
  LIGHT.uShMap.value = shRT.depthTexture; LIGHT.uShP.value.y = 1 / shadow;
  const sunCam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200); sunCam.layers.set(SHADOW_LAYER);
  const quad = new FullScreenQuad();

  const cocM = mat({ t: { value: null }, d: { value: null }, uNF: { value: new THREE.Vector2() }, uDof: { value: new THREE.Vector4() } }, /* glsl */`
    #include <packing>
    uniform sampler2D t; uniform sampler2D d; uniform vec2 uNF; uniform vec4 uDof; varying vec2 vUv;
    void main() {
      float z = - perspectiveDepthToViewZ( texture2D( d, vUv ).x, uNF.x, uNF.y ), s = 1.0 - uDof.x / max( z, 1e-3 );
      float m = max( abs( s ) - uDof.z, 0.0 ) * sign( s );
      gl_FragColor = vec4( texture2D( t, vUv ).rgb, clamp( m * uDof.y * ( s < 0.0 ? uDof.w : 1.0 ), - uDof.y * 1.6, uDof.y ) );
    }`);
  // the widest blur in every square of 8 pixels, then in the 7 x 7 squares round it: the gathering below stops there, with the same result
  const tw = Math.ceil(w / 8), th = Math.ceil(h / 8), hard = { ...byte, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, t1 = new THREE.WebGLRenderTarget(tw, th, hard), t2 = new THREE.WebGLRenderTarget(tw, th, hard);
  const tileM = mat({ t: { value: null } }, `uniform sampler2D t; void main() { ivec2 o = ivec2( gl_FragCoord.xy ) * 8, e = textureSize( t, 0 ) - 1; float m = 0.0; for ( int y = 0; y < 8; y ++ ) for ( int x = 0; x < 8; x ++ ) m = max( m, abs( texelFetch( t, min( o + ivec2( x, y ), e ), 0 ).a ) ); gl_FragColor = vec4( m ); }`);
  const spreadM = mat({ t: { value: null } }, `uniform sampler2D t; void main() { ivec2 o = ivec2( gl_FragCoord.xy ), e = textureSize( t, 0 ) - 1; float m = 0.0; for ( int y = - 3; y <= 3; y ++ ) for ( int x = - 3; x <= 3; x ++ ) m = max( m, texelFetch( t, clamp( o + ivec2( x, y ), ivec2( 0 ), e ), 0 ).r ); gl_FragColor = vec4( m ); }`);
  const dofM = mat({ t: { value: cocRT.texture }, tT: { value: t2.texture }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) }, uMax: { value: 10 } }, /* glsl */`
    uniform sampler2D t; uniform sampler2D tT; uniform vec2 uPx; uniform float uMax; varying vec2 vUv;
    void main() {
      vec4 c0 = texture2D( t, vUv ); float r0 = abs( c0.a ); vec3 acc = c0.rgb; float tot = 1.0, far = texelFetch( tT, ivec2( gl_FragCoord.xy ) / 8, 0 ).r + 0.5;
      for ( int i = 1; i < 40; i ++ ) {
        float fi = float( i ), rr = sqrt( fi / 40.0 ) * uMax * 1.5, a = fi * 2.39996323; if ( rr > far ) break;
        vec4 s = texture2D( t, vUv + vec2( cos( a ), sin( a ) ) * rr * uPx ); float rs = abs( s.a );
        if ( s.a > c0.a ) rs = min( rs, r0 * 2.0 );
        float m = smoothstep( rr - 0.5, rr + 0.5, rs ); acc += mix( acc / tot, s.rgb, m ); tot += 1.0;
      }
      gl_FragColor = vec4( acc / tot, 1.0 );
    }`);
  // forty points on a wide disc leave a thin line as a row of rings: what is far out of focus is gone over once more with a small brush
  const softM = mat({ t: { value: null }, tC: { value: cocRT.texture }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) } }, /* glsl */`
    uniform sampler2D t; uniform sampler2D tC; uniform vec2 uPx; varying vec2 vUv;
    void main() {
      float r0 = abs( texture2D( tC, vUv ).a ); vec3 acc = texture2D( t, vUv ).rgb; float tot = 1.0; if ( r0 < 2.0 ) { gl_FragColor = vec4( acc, 1.0 ); return; }
      for ( int i = 1; i <= 14; i ++ ) { float a = float( i ) * 2.39996323 + 1.1; vec2 q = vUv + vec2( cos( a ), sin( a ) ) * sqrt( float( i ) / 14.0 ) * r0 * 0.36 * uPx; float w = smoothstep( r0 * 0.35, r0 * 0.7, abs( texture2D( tC, q ).a ) ); acc += w * texture2D( t, q ).rgb; tot += w; }
      gl_FragColor = vec4( acc / tot, 1.0 );
    }`);
  const brightM = mat({ t: { value: null }, uThr: { value: 0.9 } }, `uniform sampler2D t; uniform float uThr; varying vec2 vUv; void main() { vec3 c = texture2D( t, vUv ).rgb; float l = max( c.r, max( c.g, c.b ) ); gl_FragColor = vec4( c * smoothstep( uThr, 1.0, l ), 1.0 ); }`);
  const blurM = mat({ t: { value: null }, uD: { value: new THREE.Vector2() } }, /* glsl */`uniform sampler2D t; uniform vec2 uD; varying vec2 vUv;
    void main() { vec3 c = vec3( 0.0 ); float w = 0.0; for ( int i = -8; i <= 8; i ++ ) { float f = float( i ), k = exp( - f * f / 24.0 ); c += texture2D( t, vUv + uD * f ).rgb * k; w += k; } gl_FragColor = vec4( c / w, 1.0 ); }`);
  // the light pass: what shines by itself, drawn alone at half size, then blurred twice, close and wide. Its alpha says how much of a pixel shines
  const eRT = new THREE.WebGLRenderTarget(Math.round(w / 2), Math.round(h / 2), { ...byte, depthBuffer: true }), e1 = new THREE.WebGLRenderTarget(Math.round(w / 4), Math.round(h / 4), byte), e2 = e1.clone(), e3 = new THREE.WebGLRenderTarget(Math.round(w / 8), Math.round(h / 8), byte), e4 = e3.clone();
  const blur4M = mat({ t: { value: null }, uD: { value: new THREE.Vector2() } }, /* glsl */`uniform sampler2D t; uniform vec2 uD; varying vec2 vUv;
    void main() { vec4 c = vec4( 0.0 ); float w = 0.0; for ( int i = -8; i <= 8; i ++ ) { float f = float( i ), k = exp( - f * f / 24.0 ); c += texture2D( t, vUv + uD * f ) * k; w += k; } gl_FragColor = c / w; }`);
  // camera smear (a whip pan) and zoom blur, both along straight lines
  const smearM = mat({ t: { value: null }, tM: { value: null }, uV: { value: new THREE.Vector4() }, uZ: { value: new THREE.Vector4() } }, /* glsl */`uniform sampler2D t; uniform sampler2D tM; uniform vec4 uV; uniform vec4 uZ; varying vec2 vUv;      // uZ.w: the island
    void main() { vec3 c = vec3( 0.0 ); float w = 0.0; vec2 dz = ( vUv - uZ.xy ) * uZ.z; vec4 own = texture2D( t, vUv ); float me = uZ.w > 0.0 ? uZ.w * texture2D( tM, vUv ).b : 0.0;
      if ( me > 0.99 ) { gl_FragColor = own; return; }
      for ( int i = 0; i < 36; i ++ ) { float f = ( float( i ) + 0.5 ) / 36.0 - 0.5, k = 0.5 + 0.5 * cos( 6.2832 * f );      // soft ends: with equal weights a brow or an eye smears into a hard-edged tile
        vec2 q = vUv + uV.xy * 1.6 * f - dz * 1.3 * ( f + 0.5 ); if ( uZ.w > 0.0 ) k *= 1.0 - uZ.w * texture2D( tM, q ).b;      // his colours do not run into the world round him
        c += k * texture2D( t, q ).rgb; w += k; } gl_FragColor = vec4( mix( w > 0.01 ? c / w : own.rgb, own.rgb, me ), 1.0 ); }`);
  const outM = mat({ t: { value: null }, tG: { value: g1.texture }, uG: { value: 0 }, uBurn: { value: 0 }, uGr: { value: new THREE.Vector4(1, 1, 0, 0) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: new THREE.Vector4(0, 0, 0, 0) }, uVig: { value: new THREE.Vector4(0.1, 0.05, 0.2, 0) },
    uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uSplit: { value: 0 }, uMono: { value: new THREE.Vector4(0, 0.5, 0, 0) }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) }, tE: { value: eRT.texture }, tE1: { value: e1.texture }, tE2: { value: e3.texture }, uE: { value: new THREE.Vector3(0, 0, 0) } }, /* glsl */`
    uniform sampler2D tE; uniform sampler2D tE1; uniform sampler2D tE2; uniform vec3 uE; uniform sampler2D t; uniform sampler2D tG; uniform float uG; uniform float uBurn; uniform vec4 uGr; uniform vec3 uTint; uniform vec4 uLift; uniform vec4 uVig; uniform vec4 uFlash; uniform float uSplit; uniform vec4 uMono; uniform vec2 uPx; varying vec2 vUv;
    void main() {
      vec3 c = texture2D( t, vUv ).rgb;
      if ( uSplit > 0.01 ) { vec2 o = ( vUv - 0.5 ) * uSplit * uPx * 2.0; c.r = texture2D( t, vUv + o ).r; c.b = texture2D( t, vUv - o ).b; }
      if ( uE.x + uE.y > 0.0 ) { vec4 a1 = texture2D( tE1, vUv ), a2 = texture2D( tE2, vUv ); float own = texture2D( tE, vUv ).a, s1 = min( a1.a * uE.x, 0.85 ), s2 = min( a2.a * uE.y, 0.8 );      // the shining thing keeps its own drawing, the light lies round it
        c = mix( c, a2.rgb / max( a2.a, 0.002 ), s2 * ( 1.0 - own ) ); c = mix( c, a1.rgb / max( a1.a, 0.002 ), s1 * ( 1.0 - own ) ); }
      c += texture2D( tG, vUv ).rgb * uG * mix( 1.0 - min( c, 1.0 ), vec3( 1.0 ), uBurn );      // white stays the drawn white, it burns out only where a shot asks for it
      c *= uTint; float l = dot( c, vec3( 0.299, 0.587, 0.114 ) ); c = mix( vec3( l ), c, uGr.y ); c = ( c - 0.5 ) * uGr.x + 0.5;
      c = mix( c, uLift.rgb, uLift.a * ( 1.0 - smoothstep( 0.0, 0.7, l ) ) );
      if ( uMono.x > 0.0 ) { float k = smoothstep( uMono.y - 0.02, uMono.y + 0.02, l ); c = mix( c, vec3( mix( k, 1.0 - k, uMono.z ) ), uMono.x ); }
      vec2 d = ( vUv - 0.5 ) * vec2( 1.0, 0.8 ); c = mix( c, uVig.rgb * ( 0.35 + 0.65 * c ), uVig.a * smoothstep( 0.28, 0.72, length( d ) ) );
      c = mix( c, uFlash.rgb, uFlash.a ); gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), 1.0 );
    }`);

  // drawings beside the action (engine/mk/explain.js): a layer of their own with its own depth, laid over the picture with a soft dark edge under every line
  let noteRT = null; const noteM = mat({ t: { value: null }, tN: { value: null }, uS: { value: new THREE.Vector4(0, 0, 0.4, 0) }, uSc: { value: new THREE.Vector3(0.1, 0.06, 0.18) } }, /* glsl */`uniform sampler2D t; uniform sampler2D tN; uniform vec4 uS; uniform vec3 uSc; varying vec2 vUv;
    void main() { vec3 c = texture2D( t, vUv ).rgb; vec4 n = texture2D( tN, vUv ); float s = 0.0; for ( int i = 0; i < 12; i ++ ) { float a = float( i ) * 2.4, r = sqrt( ( float( i ) + 0.5 ) / 12.0 ); s += texture2D( tN, vUv - uS.xy * 0.45 + vec2( cos( a ), sin( a ) ) * r * uS.xy * vec2( 1.0, -1.0 ) ).a; }
      c = mix( c, uSc, uS.z * smoothstep( 0.0, 1.0, s / 12.0 ) ); gl_FragColor = vec4( c * ( 1.0 - n.a ) + n.rgb, 1.0 ); }`);
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _c = new THREE.Vector3();
  const M = {
    S, sunCam, sunSize: 10, sunCenter: new THREE.Vector3(), bg: '#C9D6EA', loc: null, heroes: new Set(), aura: null,
    // where the key light comes from, and the square (metres) round a point that casts hard shadows
    sun({ dir, center, size } = {}) { if (dir) LIGHT.uKey.value.set(...dir).normalize(); if (center) M.sunCenter.set(...center); if (size) M.sunSize = size; return M; },
    // sil: ['#colour', 0..1] figures and things as dark shapes before a light: their shade goes to this colour, the lit edges stay. A new shade ends it
    light({ key, lit, shade, rim, fog, bg, sil } = {}) {
      if (key) LIGHT.uKey.value.set(...key).normalize(); if (lit) rgb(lit, LIGHT.uLitTint.value); if (shade) { rgb(shade, LIGHT.uShadeTint.value); LIGHT.uSil.value.w = 0; } if (sil) { const q = rgb(sil[0]); LIGHT.uSil.value.set(q.x, q.y, q.z, sil[1] ?? 1); }
      if (rim !== undefined) { if (rim) { LIGHT.uRimDir.value.set(...(rim.dir || [0, -1, 0])).normalize(); if (rim.pos) LIGHT.uRimP.value.set(...(rim.pos.isVector3 ? rim.pos.toArray() : rim.pos), rim.r ?? 2); else LIGHT.uRimP.value.w = 0; LIGHT.uRimS.value.set(...(rim.ball || [0, 0, 0, 0])); rgb(rim.color, LIGHT.uRimCol.value); LIGHT.uRimK.value = rim.k ?? 1; LIGHT.uRimAt.value.set(...(rim.at || [0.45, 0.2]), rim.mix ?? 0.35, 0); } else LIGHT.uRimK.value = 0; }
      if (fog) { rgb(fog.color, LIGHT.uFogCol.value); LIGHT.uFogD.value.set(fog.from ?? 10, fog.len ?? 60, fog.k ?? 0.8, 0); }
      if (bg) M.bg = bg; return M;
    },
    use(scene, loc = null) { M.scene = scene; M.loc = loc || scene; return M; },
  };
  const hero = heroStage({ r, cam, w, h, mat, quad });
  const draw = (m, src, dst) => { if (m.uniforms.t && src) m.uniforms.t.value = src.texture; quad.material = m; r.setRenderTarget(dst); quad.render(r); };

  function shadowPass(scene) {
    const key = LIGHT.uKey.value, s = M.sunSize; _c.copy(M.sunCenter);
    // snap the centre to whole texels so that the edges of shadows do not crawl when the square follows somebody
    _x.set(0, 1, 0); if (Math.abs(key.y) > 0.98) _x.set(0, 0, 1); _x.cross(key).normalize(); _y.crossVectors(key, _x); const tx = 2 * s / shadow;
    const a = Math.round(_c.dot(_x) / tx) * tx, b = Math.round(_c.dot(_y) / tx) * tx, k = _c.dot(key); _c.set(0, 0, 0).addScaledVector(_x, a).addScaledVector(_y, b).addScaledVector(key, k);
    sunCam.left = -s; sunCam.right = s; sunCam.top = s; sunCam.bottom = -s; const D = M.sunDepth ?? 60; sunCam.near = 0.1; sunCam.far = D * 2;
    sunCam.position.copy(_c).addScaledVector(key, D); sunCam.up.copy(_y); sunCam.lookAt(_c); sunCam.updateMatrixWorld(true); sunCam.updateProjectionMatrix();
    LIGHT.uShMat.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse); LIGHT.uShP.value.set(1, 1 / shadow, Math.max(0.006, tx * 1.6), 0.02 / (2 * D));
    scene.userData.cull?.(sunCam); scene.overrideMaterial = shadowMat; const bg = scene.background; scene.background = null;
    r.setRenderTarget(shRT); r.setClearColor(0xffffff, 1); r.clear(); r.render(scene, sunCam); scene.overrideMaterial = null; scene.background = bg;
  }

  M.render = (p = {}) => {
    const scene = p.scene || M.scene, ck = S.check || { nearK: 1 };
    cam.near = (p.near ?? 0.05) * ck.nearK; cam.far = p.far ?? 400;
    if (ck.jitter) cam.setViewOffset(W, H, ck.jitter[0], ck.jitter[1], W, H); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
    cam.updateMatrixWorld(); cam.updateProjectionMatrix(); LIGHT.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / H;
    const lit = M.heroes.size ? hero.before(M.heroes, scene) : 0, heroes = p.hero !== false ? lit : 0;      // his light turns to the camera in every picture, with the mask or without
    if (p.shadow !== false && M.sunSize > 0) shadowPass(scene); else LIGHT.uShP.value.x = 0;
    const bg = rgb(p.bg || M.bg); r.setRenderTarget(sceneRT); r.setClearColor(new THREE.Color().setRGB(bg.x, bg.y, bg.z, THREE.LinearSRGBColorSpace), 1); r.clear(); scene.userData.cull?.(cam); r.render(scene, cam);
    if (p.over) { r.clearDepth(); r.render(p.over, cam); }
    let cur = heroes ? hero.after(p, scene, sceneRT) : sceneRT;
    if ((p.blur ?? 0) > 0.05) {
      cocM.uniforms.d.value = sceneRT.depthTexture; cocM.uniforms.uNF.value.set(cam.near, cam.far); cocM.uniforms.uDof.value.set(p.focus ?? 5, p.blur, p.range ?? 0.06, p.nearGain ?? 1); draw(cocM, cur, cocRT);
      draw(tileM, cocRT, t1); draw(spreadM, t1, t2); dofM.uniforms.uMax.value = p.blur; quad.material = dofM; r.setRenderTarget(dofRT); quad.render(r); cur = dofRT; if (p.blur > 5) { draw(softM, dofRT, tmpRT); cur = tmpRT; }
    }
    if (p.smear || p.zoomBlur) {
      const v = p.smear || [0, 0], z = p.zoomBlur || [0.5, 0.5, 0]; smearM.uniforms.uV.value.set(v[0] / W, v[1] / H, 0, 0); smearM.uniforms.uZ.value.set(z[0], z[1], z[2], heroes ? p.island ?? 0 : 0); smearM.uniforms.tM.value = hero.mask; const to = cur === tmpRT ? dofRT : tmpRT; draw(smearM, cur, to); cur = to;
    }
    if (p.notes) {
      noteRT ||= new THREE.WebGLRenderTarget(w, h, { ...byte, samples, depthBuffer: true }); LIGHT.uHero.value.set(0, cam.near, cam.far, 0); LIGHT.uHeroZ.value = sceneRT.depthTexture; r.setRenderTarget(noteRT); r.setClearColor(0x000000, 0); r.clear(); r.render(p.notes, cam); LIGHT.uHeroZ.value = null;
      const dst = cur === tmpRT ? dofRT : tmpRT, sh = p.noteShade ?? 0.42; noteM.uniforms.tN.value = noteRT.texture; noteM.uniforms.uS.value.set(9 / W, -9 / H, sh, 0); draw(noteM, cur, dst); cur = dst;
    }
    const au = p.aura === undefined ? M.aura : p.aura, U = outM.uniforms.uE.value; U.set(0, 0, 0);
    if (au && LIGHT.uMode.value.x < 0.5) {
      const L = cam.layers.mask, b0 = scene.background; LIGHT.uHero.value.set(2, cam.near, cam.far, w / eRT.width); LIGHT.uHeroZ.value = sceneRT.depthTexture; scene.background = null; cam.layers.set(GLOW_LAYER); r.setRenderTarget(eRT); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam); LIGHT.uHero.value.set(0, cam.near, cam.far, 0); LIGHT.uHeroZ.value = null; cam.layers.mask = L; scene.background = b0;
      const D = blur4M.uniforms.uD.value; D.set(2.2 / W, 0); draw(blur4M, eRT, e1); D.set(0, 2.2 / H); draw(blur4M, e1, e2); D.set(2.2 / W, 0); draw(blur4M, e2, e1); D.set(9 / W, 0); draw(blur4M, e2, e4); D.set(0, 9 / H); draw(blur4M, e4, e3); outM.uniforms.tE1.value = e1.texture; U.set(au[0], au[1], 0);
    }
    const gl = p.glow || [0, 0.92];
    if (gl[0] > 0) { brightM.uniforms.uThr.value = gl[2] ? gl[1] : Math.max(gl[1], 0.976); draw(brightM, cur, g1); blurM.uniforms.uD.value.set(4.0 / W, 0); draw(blurM, g1, g2); blurM.uniforms.uD.value.set(0, 4.0 / H); draw(blurM, g2, g1); }
    const u = outM.uniforms; u.uG.value = gl[0]; u.uBurn.value = gl[2] || 0; u.uGr.value.set(p.con ?? 1, p.sat ?? 1, 0, 0); rgb(p.tint || '#ffffff', u.uTint.value);
    const lf = p.lift ? rgb(p.lift[0]) : _x.set(0, 0, 0); u.uLift.value.set(lf.x, lf.y, lf.z, p.lift ? p.lift[1] : 0);
    const vg = p.vig || [0, '#1A1030'], vc = rgb(vg[1] || '#1A1030'); u.uVig.value.set(vc.x, vc.y, vc.z, vg[0]);
    const fl = p.flash || ['#ffffff', 0], fc = rgb(fl[0]); u.uFlash.value.set(fc.x, fc.y, fc.z, fl[1]); u.uSplit.value = p.split ?? 0;
    const mo = p.mono; u.uMono.value.set(mo ? mo[0] : 0, mo ? mo[1] : 0.5, mo ? mo[2] : 0, 0);
    draw(outM, cur, null);
  };
  S.render = M.render; Object.defineProperty(S, 'loc', { get: () => M.loc, configurable: true });
  return M;
}
