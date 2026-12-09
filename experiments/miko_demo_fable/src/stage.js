// Stage: renderer, lights, the gym, the glossy floor reflection, and one call that renders a finished frame.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { W, H } from './util.js';
import { U } from './toon.js';
import { Post } from './post.js';
import { buildGym, buildCrowd, GYM, SUN_TRAVEL, WIN_U } from './gym.js';

export function makeStage() {
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const post = new Post(renderer, W, H);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2A2F3C');
  scene.fog = new THREE.FogExp2('#C9B3B4', 0.0125);
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 120);

  // golden hour: warm low sun, cool lilac shade
  const hemi = new THREE.HemisphereLight('#C6CAFF', '#E9BCA2', 0.60 * Math.PI); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFEBD0', 0.70 * Math.PI);
  const sunTarget = new THREE.Vector3(0, 1, 0.5);
  sun.position.copy(sunTarget).addScaledVector(SUN_TRAVEL, -30); sun.target.position.copy(sunTarget); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 6, bottom: -5, near: 5, far: 60 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.018; sun.shadow.radius = 2.2;
  scene.add(sun);

  const gym = buildGym(); scene.add(gym.group);
  const crowd = buildCrowd(gym.TIER); scene.add(crowd.group);

  // glossy maple: mirror pass (half resolution, blurred, Fresnel-weighted) added over the boards
  const LX = GYM.x1 - GYM.x0, LZ = GYM.z1 - GYM.z0;
  const refl = new Reflector(new THREE.PlaneGeometry(LX, LZ), {
    textureWidth: W / 2, textureHeight: H / 2, clipBias: 0.004, multisample: 4,
    shader: {
      name: 'GlossFloor',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uGloss: { value: new THREE.Vector3(0.05, 0.55, 3.2) } },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4( position, 1.0 ); vW = ( modelMatrix * vec4( position, 1.0 ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
      fragmentShader: /* glsl */`
        uniform vec3 color; uniform sampler2D tDiffuse; uniform vec3 uGloss; varying vec4 vUv; varying vec3 vW;
        void main() {
          vec2 uv = vUv.xy / vUv.w; vec3 V = normalize( cameraPosition - vW );
          float fr = pow( 1.0 - clamp( V.y, 0.0, 1.0 ), uGloss.z );
          float bl = 0.0035 + 0.01 * ( 1.0 - fr );                           // boards scatter: blur more when seen from above
          vec3 c = vec3( 0.0 ); float wt = 0.0;
          for ( int i = -3; i <= 3; i ++ ) { float w = 1.0 - abs( float( i ) ) / 4.0; c += texture2D( tDiffuse, uv + vec2( 0.25, 1.0 ) * float( i ) * bl ).rgb * w; wt += w; }
          c /= wt;
          gl_FragColor = vec4( min( c, vec3( 3.0 ) ) * color * mix( uGloss.x, uGloss.y, fr ), 1.0 );
        }`,
    },
  });
  refl.material.uniforms.color.value = new THREE.Color('#FFE9CF');
  refl.material.transparent = true; refl.material.blending = THREE.AdditiveBlending; refl.material.depthWrite = false;
  refl.rotation.x = -Math.PI / 2; refl.position.set(0, 0.0065, (GYM.z0 + GYM.z1) / 2); refl.renderOrder = 2;
  scene.add(refl);

  const _d = new THREE.Vector3();
  function render(p = {}) {
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    U.uSunDirView.value.copy(SUN_TRAVEL).negate().transformDirection(camera.matrixWorldInverse);
    const fc = scene.fog.color; U.uInkFog.value.set(fc.r, fc.g, fc.b, scene.fog.density);
    U.uTime.value = p.time ?? 0;
    WIN_U.uEnvSun.value = p.envSun ?? 1;
    post.render(scene, camera, p);
  }
  return { glc, renderer, post, scene, camera, sun, hemi, gym, crowd, refl, render };
}
