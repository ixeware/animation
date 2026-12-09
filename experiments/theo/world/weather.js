// Rain. Three layers: streaks falling through the air around the camera, a wet road that mirrors the lights
// (puddles are true mirrors, the rest of the asphalt smears reflections into long streaks), and drop rings.
// All of it is a pure function of time.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from '../engine/toon.js';
import { canvasTex, srand, rr, TAU, W, H } from '../engine/util.js';

// ---- falling streaks: a box of drops that wraps around the camera ---------------------------------------------------------
export class Rain {
  constructor({ n = 2600, box = [26, 15, 26], seed = 7 } = {}) {
    const r = srand(seed), g = new THREE.BufferGeometry();
    const seedA = new Float32Array(n * 4 * 3), corner = new Float32Array(n * 4 * 2), rnd = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) {
      const s = [r(), r(), r()], q = r();
      for (let k = 0; k < 4; k++) { seedA.set(s, (i * 4 + k) * 3); corner.set([k % 2 ? 1 : -1, k < 2 ? 0 : 1], (i * 4 + k) * 2); rnd[i * 4 + k] = q; }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(seedA, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
    this.u = { uTime: { value: 0 }, uBox: { value: new THREE.Vector3(...box) }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(1.6, -15, 0.7) },
      uLen: { value: 0.6 }, uWidth: { value: 0.006 }, uAlpha: { value: 0.3 }, uColor: { value: new THREE.Color('#C9D8F2') },
      uDry: { value: new THREE.Vector4(1e6, 1e6, 0, 0) }, uDryH: { value: 3.0 }, uInkFog: U.uInkFog };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute vec2 aCorner; attribute float aRnd;
        uniform float uTime, uLen, uWidth; uniform vec3 uBox, uCam, uVel;
        varying float vA; varying vec3 vW; varying float vAcross;
        void main() {
          vec3 p = position * uBox + uVel * uTime * ( 0.75 + 0.5 * aRnd );
          p = mod( p - uCam + uBox * 0.5, uBox ) - uBox * 0.5 + uCam;
          vec3 dir = normalize( uVel ), toCam = normalize( uCam - p );
          vec3 side = normalize( cross( dir, toCam ) );
          float dist = length( uCam - p );
          float wpx = max( uWidth, dist * 0.00055 );                 // never thinner than about a pixel
          p += dir * ( aCorner.y - 0.5 ) * uLen * ( 0.6 + 0.8 * aRnd ) + side * aCorner.x * wpx;
          vW = p; vAcross = aCorner.x;
          vA = smoothstep( 0.35, 1.6, dist ) * ( 0.45 + 0.55 * aRnd ) * min( 1.0, uWidth / wpx * 1.6 );
          gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uAlpha, uDryH; uniform vec4 uDry, uInkFog;
        varying float vA; varying vec3 vW; varying float vAcross;
        void main() {
          if ( vW.y < 0.0 ) discard;
          if ( vW.x > uDry.x && vW.x < uDry.y && vW.z > uDry.z && vW.z < uDry.w && vW.y < uDryH ) discard;   // under the awning
          float d = length( cameraPosition - vW );
          float f = exp( - uInkFog.a * uInkFog.a * d * d * 2.0 );
          gl_FragColor = vec4( uColor * uAlpha * vA * f * ( 1.0 - vAcross * vAcross * 0.6 ), 1.0 );
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 30;
  }
  // amount scales brightness; wind: horizontal drift in m/s; dry: [x0, x1, z0, z1, height] box with no rain
  update(t, camera, { amount = 1, wind = [1.6, 0.7], speed = 15, len = 0.6, dry = null } = {}) {
    this.u.uTime.value = t; this.u.uCam.value.copy(camera.position); this.u.uVel.value.set(wind[0], -speed, wind[1]);
    if (globalThis.QUIET) amount = 0;      // frame check: rain is new on every frame by design
    this.u.uLen.value = len; this.u.uAlpha.value = 0.3 * amount; this.mesh.visible = amount > 0.003;
    if (dry) { this.u.uDry.value.set(dry[0], dry[1], dry[2], dry[3]); this.u.uDryH.value = dry[4]; } else this.u.uDry.value.set(1e6, 1e6, 0, 0);
  }
}

// ---- wet ground: reflection layer over a lit road -----------------------------------------------------------------------
// rect: [x0, x1, z0, z1]; puddles: [[x, z, rx, rz, rot], ...] in metres; the mask is painted once
// The mirror image is blurred along the lines that run to the point straight below the camera: on a rough wet road every
// light smears toward the viewer along such a line. Two widths are kept; the shader picks by how far behind the mirror the
// reflected thing is, so a tyre is sharp where it touches the road and a street lamp becomes a long streak.
const BLUR = /* glsl */`
  uniform sampler2D tSrc; uniform vec3 uVan; uniform vec4 uBlur;   // uBlur: step px, sigma px, 1 = across the streak, aspect
  uniform vec2 uPx; varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec2 d = normalize( vec2( ( uVan.x - p.x * uVan.z ) * uBlur.w, uVan.y - p.y * uVan.z ) + 1e-6 );
    if ( uBlur.z > 0.5 ) d = vec2( - d.y, d.x );
    vec2 st = d * uBlur.x * uPx; vec3 acc = vec3( 0.0 ); float tot = 0.0;
    for ( int i = - TAPS; i <= TAPS; i ++ ) { float x = float( i ) * uBlur.x / uBlur.y, w = exp( - 0.5 * x * x ); acc += texture2D( tSrc, vUv + st * float( i ) ).rgb * w; tot += w; }
    gl_FragColor = vec4( acc / tot, 1.0 );
  }`;
// y: the film must lie above the road but under everything that stands on it (see the ground stack in street.js)
export function makeWetGround({ rect, y, puddles = [], res = [960, 540], maskPx = 24 }) {
  const [x0, x1, z0, z1] = rect, w = x1 - x0, d = z1 - z0;
  const mask = canvasTex(Math.min(4096, Math.round(w * maskPx)), Math.min(1024, Math.round(d * maskPx)), (g, cw, ch) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
    const r = srand(77);
    g.filter = 'blur(5px)'; g.fillStyle = '#fff';
    for (const [px, pz, rx, rz, rot = 0] of puddles) {
      const cx = (px - x0) / w * cw, cy = (pz - z0) / d * ch;
      g.beginPath();
      for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, k = 1 + 0.16 * Math.sin(a * 3 + px) + 0.1 * Math.sin(a * 5 + pz * 2); const X = Math.cos(a) * rx * k, Z = Math.sin(a) * rz * k; const xx = cx + (X * Math.cos(rot) - Z * Math.sin(rot)) / w * cw, yy = cy + (X * Math.sin(rot) + Z * Math.cos(rot)) / d * ch; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
      g.closePath(); g.fill();
    }
    // tyre tracks and small pools: thin films along the lanes
    g.globalAlpha = 0.35;
    for (let i = 0; i < 160; i++) { g.beginPath(); g.ellipse(r() * cw, r() * ch, rr(r, 8, 70), rr(r, 3, 10), 0, 0, TAU); g.fill(); }
    g.filter = 'none'; g.globalAlpha = 1;
  }, { srgb: false, mip: true });
  mask.flipY = false;

  const shader = {
    name: 'WetGround',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, tDepth: { value: null }, tBlur1: { value: null }, tBlur2: { value: null }, textureMatrix: { value: null }, tMask: { value: null }, uTime: { value: 0 },
      uRect: { value: new THREE.Vector4(x0, z0, 1 / w, 1 / d) }, uWet: { value: 1 }, uRain: { value: 1 }, uFog: { value: null }, uSheen: { value: 0.12 }, uDepthK: { value: 1 } },
    vertexShader: /* glsl */`
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying float vZ;
      void main() { vUv = textureMatrix * vec4( position, 1.0 ); vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vec4 v = viewMatrix * w; vZ = - v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse, tDepth, tBlur1, tBlur2, tMask; uniform float uTime, uWet, uRain, uSheen, uDepthK; uniform vec4 uRect, uFog;
      varying vec4 vUv; varying vec3 vW; varying float vZ;
      float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
      // drop rings: xy = slope of the water, z = brightness of the ring
      vec3 rings( vec2 p, float t, float F ) {
        vec3 acc = vec3( 0.0 ); vec2 g = floor( p * F ), f = fract( p * F );
        for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
          vec2 c = vec2( float( i ), float( j ) ), id = g + c;
          float h = h21( id ), h2 = h21( id + 17.3 );
          vec2 ce = c + vec2( h, h2 ) * 0.8 + 0.1 - f;
          float life = fract( t * ( 0.8 + 0.7 * h2 ) + h * 7.0 );
          float r = life * 0.95, dd = length( ce );
          float ring = smoothstep( 0.075, 0.0, abs( dd - r ) ) * ( 1.0 - life ) * ( 1.0 - life );
          acc.xy += normalize( ce + 1e-5 ) * ring * sin( ( dd - r ) * 46.0 );
          acc.z += ring;
        }
        return acc;
      }
      void main() {
        float puddle = smoothstep( 0.25, 0.6, texture2D( tMask, ( vW.xz - uRect.xy ) * uRect.zw ).r );
        // rings finer than a few pixels would only sparkle, so they fade out with distance
        vec2 fw = fwidth( vW.xz );
        float near = 1.0 - smoothstep( 0.035, 0.11, max( fw.x, fw.y ) );
        vec3 rg = ( rings( vW.xz, uTime, 2.3 ) + rings( vW.xz + 7.7, uTime * 1.13 + 3.1, 4.1 ) * 0.7 ) * uRain * near;
        vec3 V = normalize( cameraPosition - vW );
        float fres = pow( 1.0 - clamp( V.y, 0.0, 1.0 ), 4.0 );
        vec2 st = vUv.xy / vUv.w + rg.xy * 0.014 * ( 0.25 + 0.75 * puddle );
        // 0 where the reflected thing stands on the road at this spot, 1 where it is far behind the mirror (see makeWetGround)
        float far = clamp( texture2D( tDepth, st ).x * uDepthK * vZ, 0.0, 1.0 );
        float lod = ( 1.0 - puddle ) * ( 0.3 + 1.7 * smoothstep( 0.0, 0.8, far ) );
        vec3 s0 = texture2D( tDiffuse, st ).rgb, s1 = texture2D( tBlur1, st ).rgb, s2 = texture2D( tBlur2, st ).rgb;
        vec3 refl = mix( mix( s0, s1, clamp( lod, 0.0, 1.0 ) ), s2, clamp( lod - 1.0, 0.0, 1.0 ) );
        refl += vec3( 0.7, 0.8, 1.0 ) * rg.z * ( 0.10 + 0.25 * puddle );
        float k = mix( uSheen + 0.62 * fres, 0.55 + 0.45 * fres, puddle ) * uWet;
        float dist = length( cameraPosition - vW ), fg = 1.0 - exp( - uFog.a * uFog.a * dist * dist );
        gl_FragColor = vec4( mix( refl, uFog.rgb, fg ), clamp( k, 0.0, 1.0 ) * ( 1.0 - fg * 0.75 ) );
      }`,
  };
  const geo = new THREE.PlaneGeometry(w, d);
  // clipBias 0: with a bias the mirror drops everything a few millimetres above the road, which opens a gap of light
  // between a tyre or a shoe and its own reflection
  const refl = new Reflector(geo, { textureWidth: res[0], textureHeight: res[1], clipBias: 0, shader, multisample: 0 });
  const mirror = refl.getRenderTarget(), u = refl.material.uniforms;
  mirror.depthTexture = new THREE.DepthTexture(res[0], res[1]);
  const bw = res[0] >> 1, bh = res[1] >> 1;
  const rt = () => new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const side = rt(), blur1 = rt(), blur2 = rt(), van = new THREE.Vector3();
  const pass = (taps, src, step, sigma, across) => new THREE.ShaderMaterial({ defines: { TAPS: taps }, depthTest: false, depthWrite: false,
    uniforms: { tSrc: { value: src }, uVan: { value: van }, uBlur: { value: new THREE.Vector4(step, sigma, across, bw / bh) }, uPx: { value: new THREE.Vector2(1 / bw, 1 / bh) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: BLUR });
  // sigmas in pixels of the half-size target: 1.3 across; 3.2 and (with the second pass) 13 along the streak
  const passes = [[pass(3, mirror.texture, 1, 1.3, 1), side], [pass(6, side.texture, 1, 3.2, 0), blur1], [pass(12, blur1.texture, 2, 12.6, 0), blur2]];
  const quad = new FullScreenQuad(passes[0][0]), v4 = new THREE.Vector4(), camPos = new THREE.Vector3();
  u.tMask.value = mask; u.tDepth.value = mirror.depthTexture; u.tBlur1.value = blur1.texture; u.tBlur2.value = blur2.texture;
  // the stage's own fog uniform (Reflector clones the ones above): it is set at render time for the scene being drawn; a
  // copy taken in update() was the fog of whatever frame had been rendered before
  u.uFog = U.uInkFog;
  const mirrorRender = refl.onBeforeRender;
  refl.onBeforeRender = function (renderer, scene, camera) {
    mirrorRender.call(this, renderer, scene, camera);
    const rc = this.getReflectionCamera(camera), e = rc.projectionMatrix.elements;
    // where the vertical lines of the mirror image meet (x, y, w before the divide: w is 0 when the camera is level)
    v4.set(0, 1, 0, 0).applyMatrix4(rc.matrixWorldInverse).applyMatrix4(rc.projectionMatrix); van.set(v4.x, v4.y, v4.w);
    // The mirror camera's depth runs from the road up (an oblique near plane), so a depth value d there means
    // height above the road / distance from the camera = 2 d / K. Times the distance of this spot of road over the
    // camera's own height it is 1 - (distance to the road) / (distance to the reflected thing): 0 at contact, 1 far away.
    const height = camPos.setFromMatrixPosition(camera.matrixWorld).y - this.getWorldPosition(v4).y;
    u.uDepthK.value = 2 / (Math.hypot(e[2], e[6], e[10] - 1) * Math.max(0.01, height));
    const target = renderer.getRenderTarget(), xr = renderer.xr.enabled;
    renderer.xr.enabled = false;
    for (const [m, to] of passes) { quad.material = m; renderer.setRenderTarget(to); quad.render(renderer); }
    renderer.xr.enabled = xr; renderer.setRenderTarget(target);
    if (camera.viewport !== undefined) renderer.state.viewport(camera.viewport);
  };
  refl.material.transparent = true; refl.material.depthWrite = false;
  // far away the film of water and the road under it are closer than the depth buffer can tell apart
  refl.material.polygonOffset = true; refl.material.polygonOffsetFactor = -1; refl.material.polygonOffsetUnits = -4;
  refl.rotation.x = -Math.PI / 2; refl.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); refl.renderOrder = 2;
  return {
    mesh: refl, u,
    update(t, { wet = 1, rain = 1, sheen = 0.12 } = {}) {
      u.uTime.value = t; u.uWet.value = wet; u.uRain.value = globalThis.QUIET ? 0 : rain; u.uSheen.value = sheen;
    },
  };
}

// ---- rain close to the lens: a few soft streaks drawn over the frame ---------------------------------------------------
export function lensRain(g, t, { n = 26, alpha = 0.16, slant = 0.11, seed = 5, speed = 2.6, color = '205,220,245' } = {}) {
  if (alpha <= 0.003) return;
  const r = srand(seed);
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W * 1.2 - W * 0.1, sp = rr(r, 0.8, 1.5) * speed, ph = r(), len = rr(r, 90, 300), lw = rr(r, 1.5, 4.5), a = rr(r, 0.35, 1);
    const y = (((t * sp + ph) % 1) * 1.5 - 0.25) * H;
    g.strokeStyle = `rgba(${color},${alpha * a})`; g.lineWidth = lw;
    g.beginPath(); g.moveTo(x0 + y * slant, y); g.lineTo(x0 + (y + len) * slant, y + len); g.stroke();
  }
  g.restore();
}
