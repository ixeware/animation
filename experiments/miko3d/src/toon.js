// Toon look: a cel material (lit colour + shadow colour with a crisp edge, rim light, hard specular, optional face
// decal, buzz-cut and stubble regions, cross-hatching in the shadow) and an inverted-hull outline.
// Light, haze and tint uniforms are shared objects, so a shot can re-light the whole scene in one place.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const LIGHT = {
  uLightDir: { value: new THREE.Vector3(-0.45, 0.75, 0.48).normalize() },   // surface -> key light (sun through windows)
  uLightCol: { value: new THREE.Color(1.0, 0.95, 0.86) },
  uRimDir: { value: new THREE.Vector3(0.6, 0.35, -0.7).normalize() },     // surface -> back light
  uRimCol: { value: new THREE.Color(1.0, 0.82, 0.55) },
  uShadeTint: { value: new THREE.Color(0.58, 0.53, 0.72) },
  uAmbient: { value: new THREE.Color(0.0, 0.0, 0.0) },
  uFogCol: { value: new THREE.Color('#E9D3B4') },
  uFogNear: { value: 14 },
  uFogFar: { value: 46 },
  uFogAmt: { value: 0.55 },
  uScreenH: { value: 1080 },
  uOutlineScale: { value: 1.0 },
};

const VERT = /* glsl */`
varying vec3 vN; varying vec3 vWP; varying vec3 vLP; varying vec3 vLN; varying vec2 vUv; varying float vDist;
void main() {
  vUv = uv;
  vLP = position; vLN = normal;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * wp;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform vec3 uColor; uniform vec3 uShade; uniform float uStep; uniform float uSoft;
uniform vec3 uLightDir; uniform vec3 uLightCol; uniform vec3 uRimDir; uniform vec3 uRimCol; uniform float uRimAmt;
uniform float uSpec; uniform float uSpecSize; uniform vec3 uEmissive; uniform float uOpacity;
uniform sampler2D uMap; uniform float uMapOn; uniform vec2 uMapRepeat;
uniform sampler2D uFace; uniform float uFaceOn; uniform vec4 uFaceRect;
uniform vec3 uHairCol; uniform vec4 uHair;      // x: front hairline y, y: side hairline y, z: back hairline y, w: on
uniform vec3 uStubbleCol; uniform vec2 uStubble;  // x: amount, y: top of beard zone (local y)
uniform float uHatch; uniform float uHatchFreq;
uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar; uniform float uFogAmt; uniform float uFogMul;
uniform vec3 uAmbient;
varying vec3 vN; varying vec3 vWP; varying vec3 vLP; varying vec3 vLN; varying vec2 vUv; varying float vDist;

float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }

void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWP);
  vec3 base = uColor, shade = uShade;
  if (uMapOn > 0.5) { vec4 tx = texture2D(uMap, vUv * uMapRepeat); base *= tx.rgb; shade *= tx.rgb; }

  // buzz cut: everything above a hairline that is high at the forehead and drops at the sides and back
  if (uHair.w > 0.5) {
    vec3 ln = normalize(vLN);
    float front = smoothstep(0.15, 0.75, ln.z);
    float side = smoothstep(0.55, 0.95, abs(ln.x)) * (1.0 - front);
    float hy = mix(mix(uHair.z, uHair.y, side), uHair.x, front);
    float n = h3(floor(vLP * 260.0));
    float edge = smoothstep(hy - 0.012, hy + 0.012, vLP.y + (n - 0.5) * 0.025);
    vec3 hc = uHairCol * (0.82 + 0.3 * n);
    base = mix(base, hc, edge); shade = mix(shade, hc * vec3(0.55, 0.52, 0.68), edge);
  }
  // stubble: fine dots over the jaw and upper lip
  if (uStubble.x > 0.0) {
    vec3 ln = normalize(vLN);
    float zone = smoothstep(uStubble.y + 0.03, uStubble.y - 0.06, vLP.y) * smoothstep(0.05, 0.45, ln.z + 0.35);
    float n = step(0.55, h3(floor(vLP * 320.0)));
    vec3 sc = mix(base, uStubbleCol, 0.55 * n + 0.18);
    base = mix(base, sc, zone * uStubble.x); shade = mix(shade, sc * vec3(0.6, 0.56, 0.7), zone * uStubble.x);
  }

  float ndl = dot(N, uLightDir);
  float lit = smoothstep(uStep - uSoft, uStep + uSoft, ndl);
  vec3 col = mix(shade, base * uLightCol, lit);
  // deeper core shadow on the side turned fully away
  float core = smoothstep(-0.55 - uSoft, -0.55 + uSoft, ndl);
  col = mix(shade * 0.82, col, core);
  col += uAmbient * base;

  // hand-drawn cross-hatching inside the shadow (object space, so it sticks to the surface)
  if (uHatch > 0.0) {
    float a = abs(fract((vLP.x + vLP.y * 0.6) * uHatchFreq) - 0.5);
    float b = abs(fract((vLP.x * 0.5 - vLP.y + vLP.z * 0.4) * uHatchFreq * 0.9) - 0.5);
    float lines = max(smoothstep(0.1, 0.03, a) * (1.0 - smoothstep(-0.3, 0.05, ndl)),
                      smoothstep(0.09, 0.03, b) * (1.0 - smoothstep(-0.65, -0.35, ndl)));
    col = mix(col, col * 0.62, lines * uHatch * (1.0 - lit));
  }

  // face decal projected from the front of the head (local space)
  if (uFaceOn > 0.5) {
    vec2 fuv = (vLP.xy - uFaceRect.xy) / (uFaceRect.zw * 2.0) + 0.5;
    float front = smoothstep(0.0, 0.25, normalize(vLN).z);
    if (fuv.x > 0.0 && fuv.x < 1.0 && fuv.y > 0.0 && fuv.y < 1.0 && front > 0.0) {
      vec4 f = texture2D(uFace, fuv);
      vec3 fc = f.rgb * mix(0.78, 1.0, lit);
      col = mix(col, fc, f.a * front);
    }
  }

  // rim (back light) and a small hard highlight
  float fres = 1.0 - max(dot(N, V), 0.0);
  float rim = smoothstep(0.55, 0.72, fres) * smoothstep(-0.1, 0.45, dot(N, uRimDir));
  col += uRimCol * uRimAmt * rim;
  if (uSpec > 0.0) {
    vec3 Hh = normalize(uLightDir + V);
    float sp = smoothstep(uSpecSize - 0.015, uSpecSize + 0.015, dot(N, Hh));
    col += uSpec * sp * uLightCol;
  }
  col += uEmissive;

  float fog = smoothstep(uFogNear, uFogFar, vDist) * uFogAmt * uFogMul;
  col = mix(col, uFogCol, fog);
  gl_FragColor = vec4(col, uOpacity);
}`;

const tmpC = new THREE.Color();
export function shadeOf(hex, tint = LIGHT.uShadeTint.value) {
  const c = new THREE.Color(hex);
  const out = new THREE.Color(c.r * tint.r, c.g * tint.g, c.b * tint.b);
  // keep a little saturation in the shadow so it reads as colour, not grey
  const hsl = {}; out.getHSL(hsl); out.setHSL(hsl.h, Math.min(1, hsl.s * 1.12), hsl.l);
  return out;
}

const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
const blankFace = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blankFace.needsUpdate = true;

// toon(colour, {shade, step, soft, rim, spec, map, face, hatch, emissive, fog, ...})
export function toon(color, o = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uShade: { value: o.shade ? new THREE.Color(o.shade) : shadeOf(color) },
      uStep: { value: o.step ?? 0.08 }, uSoft: { value: o.soft ?? 0.03 },
      uRimAmt: { value: o.rim ?? 0.35 }, uSpec: { value: o.spec ?? 0 }, uSpecSize: { value: o.specSize ?? 0.965 },
      uEmissive: { value: new THREE.Color(o.emissive ?? 0x000000) }, uOpacity: { value: o.opacity ?? 1 },
      uMap: { value: o.map || blank }, uMapOn: { value: o.map ? 1 : 0 }, uMapRepeat: { value: new THREE.Vector2(...(o.repeat || [1, 1])) },
      uFace: { value: o.face || blankFace }, uFaceOn: { value: o.face ? 1 : 0 },
      uFaceRect: { value: new THREE.Vector4(...(o.faceRect || [0, 0, 1, 1])) },
      uHairCol: { value: new THREE.Color(o.hairCol ?? 0x000000) }, uHair: { value: new THREE.Vector4(...(o.hair || [0, 0, 0, 0])) },
      uStubbleCol: { value: new THREE.Color(o.stubbleCol ?? 0x444455) }, uStubble: { value: new THREE.Vector2(...(o.stubble || [0, 0])) },
      uHatch: { value: o.hatch ?? 0 }, uHatchFreq: { value: o.hatchFreq ?? 60 },
      uFogMul: { value: o.fog ?? 1 },
      ...LIGHT,
    },
    transparent: (o.opacity ?? 1) < 1 || !!o.transparent,
    side: o.side ?? THREE.FrontSide,
    depthWrite: o.depthWrite ?? true,
  });
  return m;
}

// ---- outline: back faces pushed out along smooth normals by a world-space width, capped in pixels
const OVERT = /* glsl */`
uniform float uWidth; uniform float uMaxPx; uniform float uMinPx; uniform float uScreenH; uniform float uOutlineScale;
varying float vDist;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  float dist = max(0.05, -mv.z);
  float px = dist * 2.0 / (projectionMatrix[1][1] * uScreenH);   // world size of one pixel at this depth
  float w = clamp(uWidth * uOutlineScale, uMinPx * px, uMaxPx * px);
  mv.xyz += n * w;
  vDist = dist;
  gl_Position = projectionMatrix * mv;
}`;
const OFRAG = /* glsl */`
uniform vec3 uCol; uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar; uniform float uFogAmt; uniform float uOpacity;
varying float vDist;
void main() {
  float fog = smoothstep(uFogNear, uFogFar, vDist) * uFogAmt;
  gl_FragColor = vec4(mix(uCol, uFogCol, fog), uOpacity);
}`;

export function outlineMat(o = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: OVERT, fragmentShader: OFRAG, side: THREE.BackSide,
    uniforms: {
      uWidth: { value: o.width ?? 0.012 }, uMaxPx: { value: o.maxPx ?? 7 }, uMinPx: { value: o.minPx ?? 0.9 },
      uCol: { value: new THREE.Color(o.color ?? '#1B1524') }, uOpacity: { value: 1 },
      uScreenH: LIGHT.uScreenH, uOutlineScale: LIGHT.uOutlineScale,
      uFogCol: LIGHT.uFogCol, uFogNear: LIGHT.uFogNear, uFogFar: LIGHT.uFogFar, uFogAmt: LIGHT.uFogAmt,
    },
  });
}

// geometry for the hull: welded vertices and smooth normals, so hard edges don't open gaps in the line
const hullCache = new WeakMap();
export function hullGeo(geo) {
  if (hullCache.has(geo)) return hullCache.get(geo);
  const g = geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  hullCache.set(geo, m);
  return m;
}

// a mesh with its outline as a child; returns the mesh (outline at mesh.userData.hull)
export function toonMesh(geo, color, o = {}) {
  const mat = color instanceof THREE.Material ? color : toon(color, o);
  const mesh = new THREE.Mesh(geo, mat);
  if (o.outline !== false) {
    const hull = new THREE.Mesh(hullGeo(geo), outlineMat({ width: o.outline ?? 0.012, maxPx: o.maxPx, minPx: o.minPx, color: o.lineColor }));
    hull.userData.isHull = true;
    mesh.add(hull);
    mesh.userData.hull = hull;
  }
  return mesh;
}

// set render layers on a whole subtree (1 = background, 2 = foreground)
export function setLayer(obj, layer) {
  obj.traverse(o => { o.layers.set(layer); });
  return obj;
}
