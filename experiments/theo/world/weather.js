// Rain. Three layers: streaks falling through the air around the camera, a wet road that mirrors the lights
// (puddles are true mirrors, the rest of the asphalt smears reflections into long streaks), and drop rings.
// All of it is a pure function of time.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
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
    this.u.uLen.value = len; this.u.uAlpha.value = 0.3 * amount; this.mesh.visible = amount > 0.003;
    if (dry) { this.u.uDry.value.set(dry[0], dry[1], dry[2], dry[3]); this.u.uDryH.value = dry[4]; } else this.u.uDry.value.set(1e6, 1e6, 0, 0);
  }
}

// ---- wet ground: reflection layer over a lit road -----------------------------------------------------------------------
// rect: [x0, x1, z0, z1]; puddles: [[x, z, rx, rz, rot], ...] in metres; the mask is painted once
export function makeWetGround({ rect, y = 0.006, puddles = [], res = [960, 540], maskPx = 24 }) {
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
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tMask: { value: null }, uTime: { value: 0 },
      uRect: { value: new THREE.Vector4(x0, z0, 1 / w, 1 / d) }, uWet: { value: 1 }, uRain: { value: 1 }, uFog: { value: new THREE.Vector4(0.5, 0.5, 0.6, 0.01) }, uSheen: { value: 0.12 } },
    vertexShader: /* glsl */`
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      void main() { vUv = textureMatrix * vec4( position, 1.0 ); vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse, tMask; uniform float uTime, uWet, uRain, uSheen; uniform vec4 uRect, uFog;
      varying vec4 vUv; varying vec3 vW;
      float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
      float vnoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + vec2( 1, 1 ) ), f.x ), f.y ); }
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
        vec3 rg = ( rings( vW.xz, uTime, 2.3 ) + rings( vW.xz + 7.7, uTime * 1.13 + 3.1, 4.1 ) * 0.7 ) * uRain;
        vec3 V = normalize( cameraPosition - vW );
        float fres = pow( 1.0 - clamp( V.y, 0.0, 1.0 ), 4.0 );
        vec4 uv = vUv;
        uv.xy += rg.xy * 0.014 * uv.w * ( 0.25 + 0.75 * puddle );
        float n = vnoise( vW.xz * 7.0 ) - 0.5, n2 = vnoise( vW.xz * 23.0 ) - 0.5;
        uv.x += ( n * 0.02 + n2 * 0.008 ) * uv.w * ( 1.0 - puddle );
        float spread = mix( 0.10, 0.004, puddle );
        vec3 acc = vec3( 0.0 ); float tot = 0.0;
        for ( int k = 0; k < 11; k ++ ) {
          float o = float( k ) / 10.0 - 0.5, wgt = 1.0 - abs( o ) * 1.5;
          acc += texture2DProj( tDiffuse, uv + vec4( 0.0, ( o + n2 * 0.08 ) * 2.0 * spread * uv.w, 0.0, 0.0 ) ).rgb * wgt; tot += wgt;
        }
        vec3 refl = acc / tot;
        refl += vec3( 0.7, 0.8, 1.0 ) * rg.z * ( 0.10 + 0.25 * puddle );
        float k = mix( uSheen + 0.62 * fres, 0.55 + 0.45 * fres, puddle ) * uWet;
        float dist = length( cameraPosition - vW ), fg = 1.0 - exp( - uFog.a * uFog.a * dist * dist );
        gl_FragColor = vec4( mix( refl, uFog.rgb, fg ), clamp( k, 0.0, 1.0 ) * ( 1.0 - fg * 0.75 ) );
      }`,
  };
  const geo = new THREE.PlaneGeometry(w, d);
  const refl = new Reflector(geo, { textureWidth: res[0], textureHeight: res[1], clipBias: 0.003, shader, multisample: 0 });
  refl.material.uniforms.tMask.value = mask;
  refl.material.transparent = true; refl.material.depthWrite = false;
  refl.rotation.x = -Math.PI / 2; refl.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); refl.renderOrder = 2;
  return {
    mesh: refl, u: refl.material.uniforms,
    update(t, { wet = 1, rain = 1, sheen = 0.12, fog = null } = {}) {
      const u = refl.material.uniforms; u.uTime.value = t; u.uWet.value = wet; u.uRain.value = rain; u.uSheen.value = sheen;
      u.uFog.value.copy(U.uInkFog.value); if (fog !== null) u.uFog.value.w = fog;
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
