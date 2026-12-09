// Render pipeline: optional background/foreground split for depth of field (background layer blurred, characters
// sharp on top), radial zoom blur for the flying-ball shot, bloom, then a grade pass (filmic curve, warm/cool split,
// vignette, slight chromatic aberration, grain). Everything renders into half-float targets so lamps, windows and
// rims can go above 1.0 and bloom.
import * as THREE from 'three';

const QV = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BLUR = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uDir; uniform vec2 uPx; uniform float uR;
varying vec2 vUv;
void main() {
  vec4 s = vec4(0.0); float wsum = 0.0;
  for (int i = -8; i <= 8; i++) {
    float x = float(i) / 8.0;
    float w = exp(-x * x * 2.5);
    s += texture2D(tSrc, vUv + uDir * uPx * x * uR) * w; wsum += w;
  }
  gl_FragColor = s / wsum;
}`;

const ZOOM = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uC; uniform float uAmt;
varying vec2 vUv;
void main() {
  vec4 s = vec4(0.0); float wsum = 0.0;
  vec2 d = vUv - uC;
  for (int i = 0; i < 24; i++) {
    float t = float(i) / 23.0;
    float w = 1.0 - t * 0.6;
    s += texture2D(tSrc, uC + d * (1.0 - uAmt * t)) * w; wsum += w;
  }
  gl_FragColor = s / wsum;
}`;

const BRIGHT = /* glsl */`
uniform sampler2D tSrc; uniform float uThresh;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThresh, uThresh + 0.5, l);
  gl_FragColor = vec4(c * k, 1.0);
}`;

const COPY = /* glsl */`uniform sampler2D tSrc; uniform float uA; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, uA); }`;

const FINAL = /* glsl */`
uniform sampler2D tScene; uniform sampler2D tB1; uniform sampler2D tB2; uniform sampler2D tB3;
uniform float uBloom; uniform float uExposure; uniform vec3 uLift; uniform vec3 uGain; uniform float uSat;
uniform float uVig; uniform float uCA; uniform float uGrain; uniform float uSeed; uniform vec3 uFlash; uniform float uFlashAmt;
uniform float uContrast;
varying vec2 vUv;
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 curve(vec3 x) {           // gentle filmic shoulder that keeps mid-tones where the toon colours put them
  x = max(x, 0.0);
  vec3 a = x * (1.0 + x / 6.0) / (1.0 + x * 0.55);
  return a;
}
void main() {
  vec2 d = vUv - 0.5;
  float r2 = dot(d, d);
  vec3 c;
  c.r = texture2D(tScene, vUv - d * uCA * r2).r;
  c.g = texture2D(tScene, vUv).g;
  c.b = texture2D(tScene, vUv + d * uCA * r2).b;
  vec3 bl = texture2D(tB1, vUv).rgb * 0.5 + texture2D(tB2, vUv).rgb * 0.8 + texture2D(tB3, vUv).rgb * 1.0;
  c += bl * uBloom;
  c *= uExposure;
  c = curve(c);
  c = (c - 0.5) * uContrast + 0.5;
  // split tone: lift shadows toward a cool tint, gain highlights warm
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = c * mix(uLift, uGain, smoothstep(0.1, 0.9, l));
  c = mix(vec3(l), c, uSat);
  c *= 1.0 - uVig * smoothstep(0.18, 0.75, r2 * 1.6);
  c += (h2(vUv * vec2(1920.0, 1080.0) + uSeed) - 0.5) * uGrain;
  c = mix(c, uFlash, uFlashAmt);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class Post {
  constructor(renderer, W, H) {
    this.r = renderer; this.W = W; this.H = H;
    const rt = (w, h, s = 0) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s, depthBuffer: true, colorSpace: THREE.NoColorSpace });
    this.rtScene = rt(W, H, 4);
    this.rtBG = rt(W, H, 4);
    this.rtHalfA = rt(W / 2, H / 2); this.rtHalfB = rt(W / 2, H / 2);
    this.b1a = rt(W / 4, H / 4); this.b1b = rt(W / 4, H / 4);
    this.b2a = rt(W / 8, H / 8); this.b2b = rt(W / 8, H / 8);
    this.b3a = rt(W / 16, H / 16); this.b3b = rt(W / 16, H / 16);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.qscene = new THREE.Scene(); this.qscene.add(this.quad);
    const M = (frag, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, ...o });
    this.mBlur = M(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uPx: { value: new THREE.Vector2() }, uR: { value: 4 } });
    this.mZoom = M(ZOOM, { tSrc: { value: null }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uAmt: { value: 0 } });
    this.mBright = M(BRIGHT, { tSrc: { value: null }, uThresh: { value: 0.9 } });
    this.mCopy = M(COPY, { tSrc: { value: null }, uA: { value: 1 } });
    this.mFinal = M(FINAL, {
      tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null },
      uBloom: { value: 0.6 }, uExposure: { value: 1 }, uLift: { value: new THREE.Vector3(0.96, 0.97, 1.04) }, uGain: { value: new THREE.Vector3(1.03, 1.0, 0.96) },
      uSat: { value: 1.08 }, uVig: { value: 0.35 }, uCA: { value: 0.006 }, uGrain: { value: 0.025 }, uSeed: { value: 0 },
      uFlash: { value: new THREE.Vector3(1, 1, 1) }, uFlashAmt: { value: 0 }, uContrast: { value: 1.04 },
    });
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qscene, this.cam); }
  blur(src, a, b, radius, w, h) {
    this.mBlur.uniforms.uPx.value.set(1 / w, 1 / h); this.mBlur.uniforms.uR.value = radius;
    this.mBlur.uniforms.tSrc.value = src.texture; this.mBlur.uniforms.uDir.value.set(1, 0); this.pass(this.mBlur, a);
    this.mBlur.uniforms.tSrc.value = a.texture; this.mBlur.uniforms.uDir.value.set(0, 1); this.pass(this.mBlur, b);
    return b;
  }

  // o: {dof (blur radius in half-res px, 0 = off), zoom: {x, y, amt}, bloom, thresh, exposure, sat, vig, ca, grain, lift, gain, flash, seed}
  render(scene, camera, o = {}) {
    const r = this.r;
    r.autoClear = true;
    const split = (o.dof || 0) > 0.01 || (o.zoom && o.zoom.amt > 0.001);
    if (split) {
      camera.layers.set(1);
      r.setRenderTarget(this.rtBG); r.clear(); r.render(scene, camera);
      let bg;
      if (o.zoom && o.zoom.amt > 0.001) {
        this.mZoom.uniforms.tSrc.value = this.rtBG.texture; this.mZoom.uniforms.uC.value.set(o.zoom.x, o.zoom.y); this.mZoom.uniforms.uAmt.value = o.zoom.amt;
        this.pass(this.mZoom, this.rtHalfA);
        bg = (o.dof || 0) > 0.01 ? this.blur(this.rtHalfA, this.rtHalfB, this.rtHalfA, o.dof, this.W / 2, this.H / 2) : this.rtHalfA;
      } else {
        this.mCopy.uniforms.tSrc.value = this.rtBG.texture; this.mCopy.uniforms.uA.value = 1; this.pass(this.mCopy, this.rtHalfA);
        bg = this.blur(this.rtHalfA, this.rtHalfB, this.rtHalfA, o.dof, this.W / 2, this.H / 2);
        if (o.dof > 6) bg = this.blur(bg, this.rtHalfB, this.rtHalfA, o.dof * 0.6, this.W / 2, this.H / 2);
      }
      r.setRenderTarget(this.rtScene); r.clear();
      this.mCopy.uniforms.tSrc.value = bg.texture; this.mCopy.uniforms.uA.value = 1;
      this.quad.material = this.mCopy; r.render(this.qscene, this.cam);
      r.autoClear = false; r.clearDepth();
      camera.layers.set(2);
      r.render(scene, camera);
      r.autoClear = true;
    } else {
      camera.layers.enable(1); camera.layers.enable(2);
      r.setRenderTarget(this.rtScene); r.clear(); r.render(scene, camera);
    }
    camera.layers.enable(1); camera.layers.enable(2);
    // bloom chain
    this.mBright.uniforms.tSrc.value = this.rtScene.texture; this.mBright.uniforms.uThresh.value = o.thresh ?? 0.95;
    this.pass(this.mBright, this.b1a);
    const B1 = this.blur(this.b1a, this.b1b, this.b1a, 3, this.W / 4, this.H / 4);
    this.mCopy.uniforms.tSrc.value = B1.texture; this.pass(this.mCopy, this.b2a);
    const B2 = this.blur(this.b2a, this.b2b, this.b2a, 4, this.W / 8, this.H / 8);
    this.mCopy.uniforms.tSrc.value = B2.texture; this.pass(this.mCopy, this.b3a);
    const B3 = this.blur(this.b3a, this.b3b, this.b3a, 5, this.W / 16, this.H / 16);
    const U = this.mFinal.uniforms;
    U.tScene.value = this.rtScene.texture; U.tB1.value = B1.texture; U.tB2.value = B2.texture; U.tB3.value = B3.texture;
    U.uBloom.value = o.bloom ?? 0.55; U.uExposure.value = o.exposure ?? 1; U.uSat.value = o.sat ?? 1.08; U.uVig.value = o.vig ?? 0.35;
    U.uCA.value = o.ca ?? 0.006; U.uGrain.value = o.grain ?? 0.022; U.uSeed.value = o.seed ?? 0; U.uContrast.value = o.contrast ?? 1.04;
    if (o.lift) U.uLift.value.set(...o.lift); if (o.gain) U.uGain.value.set(...o.gain);
    U.uFlashAmt.value = o.flash ?? 0;
    if (o.flashCol) U.uFlash.value.set(...o.flashCol); else U.uFlash.value.set(1, 1, 1);
    this.pass(this.mFinal, null);
  }
}
