// Frame finishing: MSAA scene render (linear, half-float) -> depth of field -> bloom -> grade + vignette -> sRGB.
// (The gym's window-shaft pass of the demo is location-specific and lives with that location.)
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

export class Post {
  constructor(renderer, w, h) {
    this.r = renderer; this.w = w; this.h = h;
    const hf = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
    this.sceneRT.depthTexture = new THREE.DepthTexture(w, h);
    this.cocRT = new THREE.WebGLRenderTarget(w, h, hf);
    this.dofRT = new THREE.WebGLRenderTarget(w, h, hf);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.6, 0.9);

    // pass 1: colour + signed circle of confusion (pixels) in alpha; monotonic in depth, so it also orders samples
    this.cocMat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) }, uDof: { value: new THREE.Vector4(5, 12, 0.05, 0) } },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        #include <packing>
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uNF; uniform vec4 uDof;   // focus, blur px at infinity, sharp range, near gain
        varying vec2 vUv;
        void main() {
          float z = - perspectiveDepthToViewZ( texture2D( tDepth, vUv ).x, uNF.x, uNF.y );
          float s = 1.0 - uDof.x / max( z, 1e-3 );                     // -inf .. 1
          float m = max( abs( s ) - uDof.z, 0.0 ) * sign( s );
          float coc = clamp( m * uDof.y * ( s < 0.0 ? uDof.w : 1.0 ), -uDof.y * 1.6, uDof.y );
          gl_FragColor = vec4( texture2D( tColor, vUv ).rgb, coc );
        }`,
      depthTest: false, depthWrite: false,
    });
    // pass 2: gather on a golden-angle spiral
    this.dofMat = new THREE.ShaderMaterial({
      uniforms: { tCoc: { value: this.cocRT.texture }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uMax: { value: 12 } },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tCoc; uniform vec2 uPx; uniform float uMax;
        varying vec2 vUv;
        const int N = 44;
        void main() {
          vec4 c0 = texture2D( tCoc, vUv );
          float r0 = abs( c0.a );
          vec3 acc = c0.rgb; float tot = 1.0;
          for ( int i = 1; i < N; i ++ ) {
            float fi = float( i );
            float r = sqrt( fi / float( N ) ) * uMax * 1.6;
            float a = fi * 2.39996323;
            vec4 s = texture2D( tCoc, vUv + vec2( cos( a ), sin( a ) ) * r * uPx );
            float rs = abs( s.a );
            if ( s.a > c0.a ) rs = min( rs, r0 * 2.0 );             // a sample behind the centre must not smear over it
            float m = smoothstep( r - 0.5, r + 0.5, rs );
            acc += mix( acc / tot, s.rgb, m ); tot += 1.0;
          }
          gl_FragColor = vec4( acc / tot, 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });
    // final: exposure, tint, saturation, soft highlight shoulder, contrast, vignette, flash, sRGB
    this.outMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.dofRT.texture }, uGrade: { value: new THREE.Vector4(1, 1.05, 1.08, 0.35) }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uShadowTint: { value: new THREE.Vector3(0, 0, 0) },
      },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform vec4 uGrade; uniform vec3 uTint; uniform vec4 uFlash; uniform vec3 uShadowTint;
        varying vec2 vUv;
        vec3 toSRGB( vec3 c ) { return mix( c * 12.92, 1.055 * pow( max( c, 1e-5 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) ); }
        void main() {
          vec3 c = texture2D( tDiffuse, vUv ).rgb * uGrade.x * uTint;
          float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
          c = mix( vec3( l ), c, uGrade.z );
          vec3 x = max( c - 0.78, 0.0 );
          c = min( c, 0.78 ) + 0.22 * ( 1.0 - exp( - x * 3.5 ) );
          vec3 g = toSRGB( c );
          g = ( g - 0.5 ) * uGrade.y + 0.5;
          g += uShadowTint * ( 1.0 - smoothstep( 0.0, 0.5, dot( g, vec3( 0.333 ) ) ) );
          vec2 d = ( vUv - 0.5 ) * vec2( 1.0, 0.72 );
          float v = smoothstep( 0.32, 0.78, length( d ) );
          g *= 1.0 - uGrade.w * v;
          g = mix( g, uFlash.rgb, uFlash.a );
          gl_FragColor = vec4( clamp( g, 0.0, 1.0 ), 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.cocMat);
  }

  // p: { focus, blur, range, nearGain, bloom: [strength, radius, threshold], exposure, contrast, sat, vig, tint, flash: [r,g,b,a] }
  render(scene, camera, p = {}) {
    const r = this.r;
    r.setRenderTarget(this.sceneRT); r.setClearColor(0x000000, 1); r.clear();
    r.render(scene, camera);
    const blur = p.blur ?? 0;
    if (blur > 0.01) {
      const u = this.cocMat.uniforms;
      u.tColor.value = this.sceneRT.texture; u.tDepth.value = this.sceneRT.depthTexture; u.uNF.value.set(camera.near, camera.far);
      u.uDof.value.set(p.focus ?? 5, blur, p.range ?? 0.06, p.nearGain ?? 1);
      this.quad.material = this.cocMat; r.setRenderTarget(this.cocRT); this.quad.render(r);
      this.dofMat.uniforms.uMax.value = blur;
      this.quad.material = this.dofMat; r.setRenderTarget(this.dofRT); this.quad.render(r);
    } else {
      // plain copy through the coc material with zero blur keeps one code path
      const u = this.cocMat.uniforms;
      u.tColor.value = this.sceneRT.texture; u.tDepth.value = this.sceneRT.depthTexture; u.uDof.value.set(5, 0, 1, 1);
      this.quad.material = this.cocMat; r.setRenderTarget(this.dofRT); this.quad.render(r);
    }
    const b = p.bloom || [0.35, 0.6, 0.9];
    if (b[0] > 0) {
      this.bloom.strength = b[0]; this.bloom.radius = b[1]; this.bloom.threshold = b[2];
      this.bloom.render(r, null, this.dofRT, 0, false);
    }
    const o = this.outMat.uniforms;
    o.uGrade.value.set(p.exposure ?? 1, p.contrast ?? 1.06, p.sat ?? 1.1, p.vig ?? 0.3);
    const t = p.tint || [1, 1, 1]; o.uTint.value.set(t[0], t[1], t[2]);
    const f = p.flash || [1, 1, 1, 0]; o.uFlash.value.set(f[0], f[1], f[2], f[3]);
    const st = p.shadowTint || [0, 0, 0]; o.uShadowTint.value.set(st[0], st[1], st[2]);
    this.quad.material = this.outMat; r.setRenderTarget(null); this.quad.render(r);
  }
}
