// Harbor Hill High gym: polished maple floor with court lines and sun patches from the high south windows,
// two-tone block walls, bleachers full of students, hoops, banners, scoreboard, light shafts and dust.
// Layout (metres): court x -14..14 (Brick's half x<0, Theo's half x>0), z -7.5..7.5; bleachers on the north side
// (z < -8), windows high on the south wall (z = +10), ceiling at 9.5.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { LIGHT, toon, toonMesh, outlineMat, setLayer, shadeOf } from './toon.js';
import { rbox } from './geo.js';
import { buildCrowd } from './chars.js';
import { rng } from './util.js';

export const SUN_D = new THREE.Vector3(0.3, -0.62, -0.72).normalize();   // direction the sunlight travels
export const WIN = { z: 9.95, y0: 5.2, y1: 7.7, x0: -13.2, x1: 13.2, period: 2.9, width: 2.2 };

const COMMON = /* glsl */`
uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar; uniform float uFogAmt;
uniform vec3 uSunD; uniform vec4 uWinA; uniform vec4 uWinB;   // A: z, y0, y1, period  B: x0, x1, width, softness
float h1(float n) { return fract(sin(n) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
// 1 inside a window pane at wall point (x, y), soft edges, mullions dark
float winMask(float x, float y, float soft) {
  if (x < uWinB.x || x > uWinB.y) return 0.0;
  float lx = mod(x - uWinB.x, uWinA.w) - (uWinA.w - uWinB.z) * 0.5;      // 0..width inside a window
  float inx = smoothstep(-soft, soft, lx) * smoothstep(-soft, soft, uWinB.z - lx);
  float iny = smoothstep(uWinA.y - soft, uWinA.y + soft, y) * smoothstep(uWinA.z + soft, uWinA.z - soft, y);
  float mx = 1.0 - (1.0 - smoothstep(0.03 + soft, 0.06 + soft, abs(lx - uWinB.z * 0.5)));
  float my = 1.0 - (1.0 - smoothstep(0.03 + soft, 0.06 + soft, abs(y - mix(uWinA.y, uWinA.z, 0.55))));
  return inx * iny * mx * my;
}
// how much sun reaches world point p through the south windows
float sunAt(vec3 p, float soft) {
  vec3 L = -uSunD;
  float s = (uWinA.x - p.z) / L.z;
  if (s < 0.0) return 0.0;
  vec3 q = p + L * s;
  return winMask(q.x, q.y, soft + s * 0.012);
}`;

const SURF_VERT = /* glsl */`
varying vec3 vWP; varying float vDist; varying vec3 vN; varying vec2 vUv;
void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * wp; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;

// ---------------------------------------------------------------- floor
const FLOOR_FRAG = /* glsl */`
${COMMON}
uniform sampler2D uLines; uniform vec4 uCourt;
uniform vec4 uBlob[10]; uniform float uBlobA[10];
uniform sampler2D uCrack; uniform vec4 uCrackRect; uniform float uCrackOn;
uniform vec3 uSunCol;
varying vec3 vWP; varying float vDist; varying vec3 vN; varying vec2 vUv;
void main() {
  vec2 p = vWP.xz;
  float bw = 0.072;
  float row = floor(p.y / bw);
  float off = h1(row * 1.7) * 3.0;
  float len = 2.1 + h1(row * 3.1) * 1.4;
  float col = floor((p.x + off) / len);
  float hb = h2(vec2(row, col));
  vec3 woodA = vec3(0.93, 0.70, 0.44), woodB = vec3(0.86, 0.60, 0.36);
  vec3 wood = mix(woodA, woodB, hb);
  float grain = vnoise(vec2(p.x * 1.3, p.y * 60.0 + hb * 10.0)) * 0.6 + vnoise(vec2(p.x * 9.0, p.y * 260.0 + hb * 7.0)) * 0.4;
  wood *= 0.92 + 0.12 * grain;
  // board seams
  float fy = fract(p.y / bw), fx = fract((p.x + off) / len);
  float seam = max(smoothstep(0.035, 0.0, fy) , smoothstep(0.004, 0.0, fx * len) );
  float px = fwidth(p.y / bw);
  seam *= smoothstep(0.25, 0.05, px * 4.0);                     // fade seams out where they would alias
  wood = mix(wood, wood * 0.72, seam * 0.6);
  // court paint
  vec2 cuv = (p - uCourt.xy) / uCourt.zw;
  if (cuv.x > 0.0 && cuv.x < 1.0 && cuv.y > 0.0 && cuv.y < 1.0) {
    vec4 ln = texture2D(uLines, cuv);
    wood = mix(wood, ln.rgb, ln.a);
  }
  vec3 base = wood;
  // light: ambient fill + sun patches + a soft sheen that reflects the bright windows
  vec3 col3 = base * vec3(0.78, 0.74, 0.80);
  float sun = sunAt(vWP, 0.02);
  col3 += base * uSunCol * sun * 0.75;
  // glossy reflection of the window band: reflect the view ray off the floor and test the south wall
  vec3 V = normalize(vWP - cameraPosition);
  vec3 R = reflect(V, vec3(0.0, 1.0, 0.0));
  float refl = 0.0;
  if (R.z > 0.01) {
    float s = (uWinA.x - vWP.z) / R.z;
    vec3 q = vWP + R * s;
    float blur = 0.08 + s * 0.035;
    refl = winMask(q.x, q.y, blur) * 0.9 * smoothstep(1.2, 3.5, vDist);   // no window streaks right under a low camera
  }
  float fres = pow(1.0 - abs(V.y), 4.0);
  col3 += vec3(1.0, 0.93, 0.8) * refl * (0.12 + 0.55 * fres);
  // blob shadows under people and things
  float sh = 0.0;
  for (int i = 0; i < 10; i++) {
    vec2 d = (p - uBlob[i].xy) / uBlob[i].zw;
    sh = max(sh, uBlobA[i] * smoothstep(1.0, 0.15, length(d)));
  }
  col3 *= 1.0 - sh * 0.55;
  col3 = mix(col3, col3 * vec3(0.8, 0.78, 0.95), sh * 0.4);
  // crack decal around Theo's feet
  if (uCrackOn > 0.5) {
    vec2 kuv = (p - uCrackRect.xy) / uCrackRect.zw + 0.5;
    if (kuv.x > 0.0 && kuv.x < 1.0 && kuv.y > 0.0 && kuv.y < 1.0) {
      vec4 k = texture2D(uCrack, kuv);
      col3 = mix(col3, col3 * 0.55, k.g);                         // dent shading
      col3 = mix(col3, vec3(0.13, 0.08, 0.07), k.r);              // crack lines
      col3 = mix(col3, vec3(1.0, 0.86, 0.62), k.b * 0.7);         // fresh splinter edges
    }
  }
  float fog = smoothstep(uFogNear, uFogFar, vDist) * uFogAmt;
  gl_FragColor = vec4(mix(col3, uFogCol, fog), 1.0);
}`;

// ---------------------------------------------------------------- walls (two-tone painted block, windows on the south wall)
const WALL_FRAG = /* glsl */`
${COMMON}
uniform float uAxis;          // 0: wall runs along x (north/south walls), 1: along z (east/west)
uniform float uSouth;         // 1 for the window wall
uniform vec3 uLow; uniform vec3 uHigh; uniform vec3 uStripe; uniform float uSplit;
uniform vec3 uSky;
varying vec3 vWP; varying float vDist; varying vec3 vN; varying vec2 vUv;
void main() {
  float u = uAxis < 0.5 ? vWP.x : vWP.z;
  float y = vWP.y;
  vec3 base = y < uSplit ? uLow : uHigh;
  if (abs(y - uSplit - 0.1) < 0.12) base = uStripe;
  // block courses
  float cy = fract(y / 0.2), row = floor(y / 0.2);
  float cx = fract((u + mod(row, 2.0) * 0.2) / 0.4);
  float joint = max(smoothstep(0.06, 0.0, cy), smoothstep(0.03, 0.0, cx) + smoothstep(0.97, 1.0, cx));
  joint *= smoothstep(0.2, 0.05, fwidth(y / 0.2) * 4.0);
  base = mix(base, base * 0.82, joint * 0.5);
  base *= 0.95 + 0.05 * vnoise(vec2(u, y) * 3.0);
  // lighting: walls lit by bounce, south wall darker (we look at it against the light)
  vec3 col = base * mix(vec3(0.86, 0.84, 0.9), vec3(0.64, 0.62, 0.72), uSouth);
  // sun patches landing on the north wall / bleachers wall
  col += base * vec3(1.0, 0.86, 0.6) * sunAt(vWP, 0.03) * 0.55 * (1.0 - uSouth);
  if (uSouth > 0.5) {
    float w = winMask(vWP.x, y, 0.004);
    vec3 sky = mix(uSky, vec3(1.6, 1.5, 1.3), smoothstep(uWinA.y, uWinA.z, y) * 0.6);
    col = mix(col, sky, w);
    // window frames read as dark mullions already; add a sill line
    float sill = smoothstep(0.05, 0.0, abs(y - uWinA.y + 0.06)) * step(uWinB.x, vWP.x) * step(vWP.x, uWinB.y);
    col = mix(col, uHigh * 0.7, sill);
  }
  float fog = smoothstep(uFogNear, uFogFar, vDist) * uFogAmt;
  gl_FragColor = vec4(mix(col, uFogCol, fog), 1.0);
}`;

function winUniforms() {
  return {
    uSunD: { value: SUN_D },
    uWinA: { value: new THREE.Vector4(WIN.z, WIN.y0, WIN.y1, WIN.period) },
    uWinB: { value: new THREE.Vector4(WIN.x0, WIN.x1, WIN.width, 0.0) },
    uFogCol: LIGHT.uFogCol, uFogNear: LIGHT.uFogNear, uFogFar: LIGHT.uFogFar, uFogAmt: LIGHT.uFogAmt,
  };
}

function texFrom(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  if (o.mip === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

// court markings: white boundary + navy lane and arcs + gold centre circle with a lighthouse
function courtTexture() {
  const W = 4096, H = 2176, sx = W / 28, sz = H / 15;     // px per metre
  return texFrom(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    const X = x => (x + 14) * sx, Z = z => (z + 7.5) * sz;
    const lw = 0.06 * sx;
    g.lineWidth = lw; g.strokeStyle = 'rgba(248,244,236,0.95)';
    g.strokeRect(X(-14) + lw, Z(-7.5) + lw, 28 * sx - 2 * lw, 15 * sz - 2 * lw);
    g.beginPath(); g.moveTo(X(0), Z(-7.5)); g.lineTo(X(0), Z(7.5)); g.stroke();
    // lanes (painted navy) and three-point arcs
    for (const s of [-1, 1]) {
      const bx = s * 14, ex = s * (14 - 5.8);
      g.fillStyle = 'rgba(36,55,111,0.92)';
      const x0 = Math.min(X(bx), X(ex)), x1 = Math.max(X(bx), X(ex));
      g.fillRect(x0, Z(-2.45), x1 - x0, 4.9 * sz);
      g.strokeStyle = 'rgba(248,244,236,0.95)'; g.strokeRect(x0, Z(-2.45), x1 - x0, 4.9 * sz);
      g.beginPath(); g.ellipse(X(ex), Z(0), 1.8 * sx, 1.8 * sz, 0, -Math.PI / 2, Math.PI / 2, s > 0); g.stroke();
      g.beginPath(); g.ellipse(X(s * (14 - 1.575)), Z(0), 6.75 * sx, 6.75 * sz, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? 3 * Math.PI / 2 : Math.PI / 2, false); g.stroke();
    }
    // centre circle: gold ring with a navy disc and a lighthouse
    g.fillStyle = 'rgba(233,180,60,0.95)'; g.beginPath(); g.ellipse(X(0), Z(0), 1.95 * sx, 1.95 * sz, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(36,55,111,0.95)'; g.beginPath(); g.ellipse(X(0), Z(0), 1.7 * sx, 1.7 * sz, 0, 0, 7); g.fill();
    g.save(); g.translate(X(0), Z(0)); g.scale(sx, sz);
    g.fillStyle = 'rgba(248,244,236,0.95)';
    // lighthouse (seen from above it is painted flat, readable from the bleachers: top towards north)
    g.beginPath(); g.moveTo(-0.32, 1.0); g.lineTo(-0.2, -0.75); g.lineTo(0.2, -0.75); g.lineTo(0.32, 1.0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(216,52,58,0.95)'; g.fillRect(-0.27, 0.35, 0.54, 0.22); g.fillRect(-0.23, -0.25, 0.46, 0.2);
    g.fillStyle = 'rgba(233,180,60,0.95)'; g.fillRect(-0.24, -1.05, 0.48, 0.3);
    g.beginPath(); g.moveTo(-0.3, -1.05); g.lineTo(0, -1.3); g.lineTo(0.3, -1.05); g.fill();
    g.font = '0.34px Anton, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(248,244,236,0.95)';
    g.fillText('HARBOR HILL', 0, 1.45);
    g.restore();
  });
}

function bannerTex(lines, bg, fg, w = 1024, h = 512, o = {}) {
  return texFrom(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = h * 0.04; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, size, y], i) => { g.font = `${size * h}px Anton, sans-serif`; g.fillText(txt, w / 2, y * h); });
    if (o.after) o.after(g, w, h);
  });
}

export function buildGym() {
  const root = new THREE.Group();
  const r = rng(11);

  // ---- floor
  const lines = courtTexture();
  const crackCanvas = document.createElement('canvas'); crackCanvas.width = crackCanvas.height = 2048;
  const crackTex = new THREE.CanvasTexture(crackCanvas); crackTex.colorSpace = THREE.NoColorSpace;
  const floorU = {
    ...winUniforms(),
    uLines: { value: lines }, uCourt: { value: new THREE.Vector4(-14, -7.5, 28, 15) },
    uBlob: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 1, 1)) }, uBlobA: { value: new Array(10).fill(0) },
    uCrack: { value: crackTex }, uCrackRect: { value: new THREE.Vector4(4, 0, 3.2, 3.2) }, uCrackOn: { value: 0 },
    uSunCol: { value: new THREE.Color(1.0, 0.85, 0.58) },
  };
  const floorMat = new THREE.ShaderMaterial({ vertexShader: SURF_VERT, fragmentShader: FLOOR_FRAG, uniforms: floorU });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 26).rotateX(-Math.PI / 2), floorMat);
  floor.position.z = -1; root.add(floor);

  // ---- walls
  const wallMat = (axis, south, low, high) => new THREE.ShaderMaterial({ vertexShader: SURF_VERT, fragmentShader: WALL_FRAG, uniforms: {
    ...winUniforms(), uAxis: { value: axis }, uSouth: { value: south }, uLow: { value: new THREE.Color(low) }, uHigh: { value: new THREE.Color(high) },
    uStripe: { value: new THREE.Color('#E9B43C') }, uSplit: { value: 2.3 }, uSky: { value: new THREE.Color(1.25, 1.22, 1.15) } } });
  const LOW = '#3F5E8C', HIGH = '#EFE3CB';
  const south = new THREE.Mesh(new THREE.PlaneGeometry(36, 9.5), wallMat(0, 1, LOW, HIGH)); south.position.set(0, 4.75, 10); south.rotation.y = Math.PI; root.add(south);
  const north = new THREE.Mesh(new THREE.PlaneGeometry(36, 9.5), wallMat(0, 0, LOW, HIGH)); north.position.set(0, 4.75, -12.3); root.add(north);
  const east = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.5), wallMat(1, 0, LOW, HIGH)); east.position.set(15.6, 4.75, -1); east.rotation.y = -Math.PI / 2; root.add(east);
  const west = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.5), wallMat(1, 0, LOW, HIGH)); west.position.set(-15.6, 4.75, -1); west.rotation.y = Math.PI / 2; root.add(west);
  // ceiling + trusses + lamps
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(36, 26).rotateX(Math.PI / 2), toon('#7D7A86', { rim: 0, outline: false, step: -2 }));
  ceil.position.set(0, 9.5, -1); root.add(ceil);
  const STEEL = '#55607A';
  for (let x = -14; x <= 14; x += 4) {
    const beam = toonMesh(new THREE.BoxGeometry(0.25, 0.5, 24), STEEL, { outline: 0.03, maxPx: 3, rim: 0.2 });
    beam.position.set(x, 9.1, -1); root.add(beam);
    const chord = toonMesh(new THREE.BoxGeometry(0.12, 0.12, 24), STEEL, { outline: 0.02, maxPx: 2 });
    chord.position.set(x, 8.2, -1); root.add(chord);
    for (let z = -12; z <= 10; z += 1.6) {
      const web = toonMesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), STEEL, { outline: false });
      web.position.set(x, 8.65, z); web.rotation.x = ((Math.round(z / 1.6) % 2) ? 1 : -1) * 0.55; root.add(web);
    }
  }
  const lampGeo = new THREE.CylinderGeometry(0.42, 0.18, 0.45, 20, 1, true);
  for (let x = -12; x <= 12; x += 6) for (let z = -9; z <= 7; z += 5.3) {
    const shade = toonMesh(lampGeo, toon('#4A5266', { side: THREE.DoubleSide, rim: 0.2 }), { outline: 0.02, maxPx: 3 });
    shade.position.set(x, 7.75, z); root.add(shade);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.8) }));
    bulb.position.set(x, 7.53, z); root.add(bulb);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.3, 4), new THREE.MeshBasicMaterial({ color: '#2A2E38' }));
    cable.position.set(x, 8.6, z); root.add(cable);
  }

  // ---- bleachers (north side) + crowd
  const WOOD = '#D08A4C';
  const seats = [];
  for (let k = 0; k < 7; k++) {
    const y = 0.42 * (k + 1), z0 = -8.3 - k * 0.64;
    const board = toonMesh(rbox(30, 0.07, 0.5, 0.02, 2), toon(WOOD, { rim: 0.25, spec: 0.12, specSize: 0.97 }), { outline: 0.018, maxPx: 3 });
    board.position.set(0, y, z0 - 0.25); root.add(board);
    const riser = toonMesh(new THREE.BoxGeometry(30, 0.42, 0.06), toon('#2C3E6E', { rim: 0.1 }), { outline: 0.015, maxPx: 2 });
    riser.position.set(0, y - 0.2, z0 - 0.02); root.add(riser);
    const deck = toonMesh(new THREE.BoxGeometry(30, 0.05, 0.64), toon('#33467A'), { outline: false });
    deck.position.set(0, y - 0.38, z0 - 0.32); root.add(deck);
    for (let x = -14.2; x <= 14.2; x += 0.62 + r() * 0.25) {
      if (r() < 0.12) continue;                                 // a few empty spots
      seats.push({ x, y: y + 0.03, z: z0 - 0.2, ry: 0, cheer: r() < 0.12 });
    }
  }
  // the series cast hidden in the front row: Dev (green bomber) and Mia (yellow raincoat)
  const dev = seats.find(s => s.y < 0.5 && Math.abs(s.x - 3.2) < 0.4), mia = seats.find(s => s.y < 0.5 && Math.abs(s.x - 5.0) < 0.4);
  if (dev) Object.assign(dev, { shirt: '#4F8A3E', hair: '#2A2026', cheer: false });
  if (mia) Object.assign(mia, { shirt: '#F2C531', hair: '#5A3A28', cheer: false });
  const { geo: crowdGeo } = buildCrowd(seats, 5);
  const crowd = buildCrowdMesh(crowdGeo);
  root.add(crowd.mesh);
  // railing in front of the bleachers
  for (let x = -14; x <= 14; x += 2) {
    const post = toonMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), '#9AA3B5', { outline: 0.01, maxPx: 2 });
    post.position.set(x, 0.5, -8.0); root.add(post);
  }
  const rail = toonMesh(new THREE.CylinderGeometry(0.03, 0.03, 28.2, 8).rotateZ(Math.PI / 2), '#9AA3B5', { outline: 0.01, maxPx: 2 });
  rail.position.set(0, 1.0, -8.0); root.add(rail);

  // ---- hoops and wall pads at both ends
  for (const s of [-1, 1]) {
    const pad = toonMesh(rbox(0.25, 2.0, 7.5, 0.06), '#24376F', { outline: 0.02, maxPx: 3 });
    pad.position.set(s * 15.45, 1.0, -0.5); root.add(pad);
    const boardTex = texFrom(512, 300, (g, w, h) => {
      g.fillStyle = '#F7F5F0'; g.fillRect(0, 0, w, h);
      g.lineWidth = 14; g.strokeStyle = '#E2602E'; g.strokeRect(10, 10, w - 20, h - 20);
      g.strokeRect(w * 0.33, h * 0.45, w * 0.34, h * 0.4);
    });
    const bb = toonMesh(rbox(1.8, 1.05, 0.05, 0.02), toon('#FFFFFF', { map: boardTex, rim: 0.2 }), { outline: 0.02, maxPx: 4 });
    bb.rotation.y = Math.PI / 2; bb.position.set(s * 13.4, 3.4, 0); root.add(bb);
    const rim = toonMesh(new THREE.TorusGeometry(0.23, 0.018, 8, 28).rotateX(Math.PI / 2), '#E2602E', { outline: 0.008, maxPx: 3 });
    rim.position.set(s * (13.4 - 0.28), 3.05, 0); root.add(rim);
    const netTex = texFrom(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.strokeStyle = '#FFFFFF'; g.lineWidth = 5;
      for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, h); g.stroke(); g.beginPath(); g.moveTo(i * 32 + 128, 0); g.lineTo(i * 32, h); g.stroke(); }
    });
    netTex.wrapS = THREE.RepeatWrapping;
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.15, 0.45, 20, 1, true), new THREE.MeshBasicMaterial({ map: netTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: new THREE.Color(0.9, 0.88, 0.85) }));
    net.position.set(s * (13.4 - 0.28), 2.82, 0); root.add(net);
    const arm = toonMesh(new THREE.BoxGeometry(2.1, 0.12, 0.12), '#3A4255', { outline: 0.02, maxPx: 3 });
    arm.position.set(s * 14.5, 3.9, 0); root.add(arm);
    const strut = toonMesh(new THREE.BoxGeometry(2.4, 0.1, 0.1), '#3A4255', { outline: 0.02, maxPx: 3 });
    strut.position.set(s * 14.5, 4.6, 0); strut.rotation.z = s * 0.55; root.add(strut);
  }

  // ---- banners, scoreboard, mural, exit sign, clock, pennants
  const scoreTex = texFrom(1024, 400, (g, w, h) => {
    g.fillStyle = '#15171E'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#E9B43C'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#F2EBDD'; g.font = '54px Anton, sans-serif'; g.textAlign = 'center';
    g.fillText('HOME', w * 0.2, 90); g.fillText('GUEST', w * 0.8, 90); g.fillText('PERIOD', w * 0.5, 255);
    g.fillStyle = '#FF5A2E'; g.font = 'bold 170px "JetBrains Mono", monospace';
    g.fillText('07', w * 0.2, 250); g.fillText('03', w * 0.8, 250);
    g.fillStyle = '#FFC23A'; g.font = 'bold 110px "JetBrains Mono", monospace'; g.fillText('2', w * 0.5, 370);
    g.font = 'bold 120px "JetBrains Mono", monospace'; g.fillStyle = '#FF5A2E'; g.fillText('4:12', w * 0.5, 175);
  });
  const score = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.64), new THREE.MeshBasicMaterial({ map: scoreTex, color: new THREE.Color(1.3, 1.3, 1.3) }));
  score.position.set(0, 6.6, -12.25); root.add(score);
  const scoreBox = toonMesh(rbox(4.4, 1.84, 0.3, 0.04), '#22252E', { outline: 0.03, maxPx: 3 });
  scoreBox.position.set(0, 6.6, -12.42); root.add(scoreBox);
  const bTex = bannerTex([['HARBOR HILL', 0.3, 0.38], ['LIGHTHOUSE KEEPERS', 0.15, 0.7]], '#24376F', '#E9B43C', 1024, 360);
  const ban = toonMesh(new THREE.PlaneGeometry(7.5, 2.6), toon('#FFFFFF', { map: bTex, rim: 0, step: -2 }), { outline: false });
  ban.position.set(-8.5, 6.4, -12.25); root.add(ban);
  const champs = [['STATE', 'CHAMPIONS', '2019'], ['REGIONAL', 'FINALS', '2022'], ['STATE', 'CHAMPIONS', '2024']];
  champs.forEach((t, i) => {
    const tx = bannerTex([[t[0], 0.13, 0.25], [t[1], 0.1, 0.42], [t[2], 0.22, 0.7]], i % 2 ? '#D8343A' : '#E9B43C', i % 2 ? '#F7F1E4' : '#24376F', 512, 700);
    const m = toonMesh(new THREE.PlaneGeometry(1.5, 2.05), toon('#FFFFFF', { map: tx, rim: 0, step: -2 }), { outline: false });
    m.position.set(6 + i * 2.2, 6.6, -12.25); root.add(m);
  });
  // west wall mural (behind Brick) and east wall exit + clock (behind Theo)
  const mural = bannerTex([['HOME OF THE', 0.1, 0.2], ['KEEPERS', 0.3, 0.5]], '#EFE3CB', '#24376F', 1024, 512, { after: (g, w, h) => {
    g.fillStyle = '#D8343A'; g.fillRect(w * 0.08, h * 0.78, w * 0.84, h * 0.06);
  } });
  const mur = toonMesh(new THREE.PlaneGeometry(7, 3.5), toon('#FFFFFF', { map: mural, rim: 0, step: -2 }), { outline: false });
  mur.position.set(-15.55, 6.3, -1); mur.rotation.y = Math.PI / 2; root.add(mur);
  const exitTex = texFrom(256, 110, (g, w, h) => { g.fillStyle = '#123B1E'; g.fillRect(0, 0, w, h); g.fillStyle = '#66FF8A'; g.font = '74px Anton, sans-serif'; g.textAlign = 'center'; g.fillText('EXIT', w / 2, 82); });
  const exit = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.3), new THREE.MeshBasicMaterial({ map: exitTex, color: new THREE.Color(1.6, 1.6, 1.6) }));
  exit.position.set(15.55, 3.0, 5.0); exit.rotation.y = -Math.PI / 2; root.add(exit);
  const door = toonMesh(rbox(0.1, 2.3, 1.9, 0.02), '#5B6E8A', { outline: 0.02, maxPx: 3 });
  door.position.set(15.55, 1.15, 5.0); root.add(door);
  const clockTex = texFrom(256, 256, (g, w, h) => {
    g.fillStyle = '#F7F4EC'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#22252E'; g.stroke();
    g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 95, 128 - Math.cos(a) * 95); g.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.stroke(); }
    g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 + 20); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 10, 128 - 85); g.stroke();
  });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), new THREE.MeshBasicMaterial({ map: clockTex, transparent: true }));
  clock.position.set(15.55, 6.0, -5); clock.rotation.y = -Math.PI / 2; root.add(clock);
  // pennant string across the north wall
  for (let i = 0; i < 26; i++) {
    const x = -13 + i * 1.04, sag = Math.sin((i / 25) * Math.PI) * 0.6;
    const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.38, 0, 0), new THREE.Vector3(0.38, 0, 0), new THREE.Vector3(0, -0.7, 0)]);
    tri.computeVertexNormals();
    const m = toonMesh(tri, toon(['#D8343A', '#E9B43C', '#24376F', '#F7F1E4'][i % 4], { side: THREE.DoubleSide, rim: 0, step: -2 }), { outline: false });
    m.position.set(x, 8.0 - sag, -11.9); root.add(m);
  }

  // ---- loose dodgeballs on the floor + the cone markers on the centre line
  const balls = [];
  const ballMat = toon('#D9343B', { spec: 0.35, specSize: 0.94, rim: 0.4, shade: '#7A1E3A' });
  const spots = [[-0.4, -5.5], [0.3, -4.2], [-0.2, 4.6], [0.5, 6.1], [-6.5, 3.2], [7.2, -4.8], [9.5, 2.5], [-9.2, -3.1], [-2.5, 6.6]];
  for (const [x, z] of spots) {
    const b = toonMesh(new THREE.SphereGeometry(0.105, 24, 18), ballMat, { outline: 0.008 });
    b.position.set(x, 0.105, z); root.add(b); balls.push(b);
  }

  // ---- god rays: one slanted prism per window, additive, fading toward the floor, streaky
  const rays = buildRays();
  root.add(rays);
  const dust = buildDust();
  root.add(dust.points);

  setLayer(root, 1);
  return { root, floorU, crackCanvas, crackTex, crowd, rays, dust, balls };
}

// ------------------------------------------------------------------ crowd material (vertex colours + sway)
const CROWD_VERT = /* glsl */`
attribute vec4 aSway; attribute vec3 color;
uniform float uTime;
varying vec3 vN; varying vec3 vWP; varying vec3 vCol; varying float vDist;
void main() {
  vec3 p = position;
  float h = max(0.0, p.y - aSway.z);
  float s = sin(uTime * aSway.w * 2.0 + aSway.x);
  p.x += s * aSway.y * h; p.y += abs(s) * aSway.y * 0.15;
  vCol = color;
  vec4 wp = modelMatrix * vec4(p, 1.0); vWP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * wp; vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const CROWD_FRAG = /* glsl */`
${COMMON}
uniform vec3 uLightDir; uniform vec3 uShadeTint;
varying vec3 vN; varying vec3 vWP; varying vec3 vCol; varying float vDist;
void main() {
  vec3 N = normalize(vN);
  float lit = smoothstep(0.02, 0.1, dot(N, uLightDir));
  vec3 col = mix(vCol * uShadeTint * 1.05, vCol, lit);
  col += vCol * vec3(1.0, 0.85, 0.6) * sunAt(vWP, 0.03) * 0.35;
  float fog = smoothstep(uFogNear, uFogFar, vDist) * uFogAmt;
  gl_FragColor = vec4(mix(col, uFogCol, fog), 1.0);
}`;
const CROWD_HULL_VERT = /* glsl */`
attribute vec4 aSway;
uniform float uTime; uniform float uWidth; uniform float uMaxPx; uniform float uScreenH;
varying float vDist;
void main() {
  vec3 p = position;
  float h = max(0.0, p.y - aSway.z);
  float s = sin(uTime * aSway.w * 2.0 + aSway.x);
  p.x += s * aSway.y * h; p.y += abs(s) * aSway.y * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  float dist = max(0.05, -mv.z);
  float px = dist * 2.0 / (projectionMatrix[1][1] * uScreenH);
  mv.xyz += n * min(uWidth, uMaxPx * px);
  vDist = dist;
  gl_Position = projectionMatrix * mv;
}`;
function buildCrowdMesh(geo) {
  const uTime = { value: 0 };
  const mat = new THREE.ShaderMaterial({ vertexShader: CROWD_VERT, fragmentShader: CROWD_FRAG, uniforms: {
    ...winUniforms(), uTime, uLightDir: LIGHT.uLightDir, uShadeTint: LIGHT.uShadeTint } });
  const mesh = new THREE.Mesh(geo, mat);
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', geo.attributes.position); hg.setAttribute('aSway', geo.attributes.aSway);
  const merged = mergeVertices(hg, 1e-4); merged.computeVertexNormals();
  const om = outlineMat({ width: 0.02, maxPx: 2.2 });
  const hullMat = new THREE.ShaderMaterial({ vertexShader: CROWD_HULL_VERT, fragmentShader: om.fragmentShader, side: THREE.BackSide,
    uniforms: { ...om.uniforms, uTime, uWidth: { value: 0.02 }, uMaxPx: { value: 2.2 }, uScreenH: LIGHT.uScreenH } });
  mesh.add(new THREE.Mesh(merged, hullMat));
  return { mesh, uTime };
}

// ------------------------------------------------------------------ light shafts
const RAY_VERT = /* glsl */`
attribute float aT; attribute float aS;
varying float vT; varying float vS; varying vec3 vWP; varying float vDist; varying vec3 vN;
void main() { vT = aT; vS = aS; vN = normal; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vec4 mv = viewMatrix * wp; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const RAY_FRAG = /* glsl */`
uniform float uAmt; uniform float uTime; uniform vec3 uCol;
varying float vT; varying float vS; varying vec3 vWP; varying float vDist; varying vec3 vN;
float h1(float n) { return fract(sin(n) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main() {
  float streak = 0.55 + 0.45 * n1(vS * 9.0 + 3.0) * n1(vS * 23.0 + uTime * 0.15);
  float fall = pow(1.0 - vT, 1.4) * smoothstep(0.0, 0.08, vT);
  float edge = smoothstep(0.0, 0.18, vS) * smoothstep(1.0, 0.82, vS);
  float near = smoothstep(1.5, 5.0, vDist);
  float face = smoothstep(0.08, 0.5, abs(dot(normalize(vN), normalize(cameraPosition - vWP))));
  float a = uAmt * streak * fall * edge * near * face;
  gl_FragColor = vec4(uCol * a, 1.0);
}`;
function buildRays() {
  const pos = [], aT = [], aS = [], idx = [];
  const L = SUN_D.clone();
  const toFloor = (p) => { const s = -p.y / L.y; return p.clone().addScaledVector(L, s * 0.98); };
  let base = 0;
  for (let x = WIN.x0 + (WIN.period - WIN.width) / 2; x + WIN.width <= WIN.x1 + 1e-3; x += WIN.period) {
    // four corners of the pane on the wall and where they land on the floor: two slanted quads (top/bottom planes)
    const c = [new THREE.Vector3(x, WIN.y1, WIN.z), new THREE.Vector3(x + WIN.width, WIN.y1, WIN.z), new THREE.Vector3(x + WIN.width, WIN.y0, WIN.z), new THREE.Vector3(x, WIN.y0, WIN.z)];
    const f = c.map(toFloor);
    // a "sheet" through the middle of the shaft plus the two side sheets give volume from most angles
    const sheets = [[c[0], c[1], f[1], f[0]], [lerpV(c[0], c[3], 0.5), lerpV(c[1], c[2], 0.5), lerpV(f[1], f[2], 0.5), lerpV(f[0], f[3], 0.5)], [c[3], c[2], f[2], f[3]]];
    for (const [a, b, cc, d] of sheets) {
      const N = 12;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        for (const [s, P0, P1] of [[0, a, d], [1, b, cc]]) {
          pos.push(...lerpV(P0, P1, t).toArray()); aT.push(t); aS.push(s);
        }
      }
      for (let i = 0; i < N; i++) { const o = base + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      base += (N + 1) * 2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({ vertexShader: RAY_VERT, fragmentShader: RAY_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, uniforms: { uAmt: { value: 0.11 }, uTime: { value: 0 }, uCol: { value: new THREE.Color(1.0, 0.86, 0.62) } } });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 5;
  return m;
}
const lerpV = (a, b, t) => a.clone().lerp(b, t);

// ------------------------------------------------------------------ dust motes drifting in the shafts
const DUST_VERT = /* glsl */`
attribute vec4 aSeed;
uniform float uTime; uniform float uScreenH; uniform float uSize;
varying float vA;
void main() {
  vec3 p = position;
  float t = uTime;
  p.x += sin(t * 0.3 * aSeed.y + aSeed.x * 6.28) * 0.25;
  p.y += sin(t * 0.21 * aSeed.z + aSeed.x * 3.1) * 0.2 - mod(t * 0.04 * aSeed.w, 1.0) * 0.1;
  p.z += cos(t * 0.25 * aSeed.y + aSeed.z * 6.28) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  gl_PointSize = clamp(uSize * (0.5 + aSeed.w) * uScreenH / dist * 0.02, 1.0, 14.0);
  vA = (0.4 + 0.6 * aSeed.z) * smoothstep(0.4, 2.0, dist) * (0.6 + 0.4 * sin(t * 2.0 * aSeed.y + aSeed.x * 20.0));
  gl_Position = projectionMatrix * mv;
}`;
const DUST_FRAG = /* glsl */`
uniform vec3 uCol; uniform float uAmt;
varying float vA;
void main() { vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(uCol * a * vA * uAmt, 1.0); }`;
function buildDust() {
  const r = rng(21), pos = [], seed = [];
  const L = SUN_D.clone();
  for (let i = 0; i < 1400; i++) {
    // sample inside a random shaft: a point on a pane, pushed down the beam
    const k = Math.floor(r() * 9), x = WIN.x0 + (WIN.period - WIN.width) / 2 + k * WIN.period + r() * WIN.width;
    const y = WIN.y0 + r() * (WIN.y1 - WIN.y0);
    const s = (y / -L.y) * (0.1 + r() * 0.85);
    const p = new THREE.Vector3(x, y, WIN.z).addScaledVector(L, s);
    pos.push(p.x, p.y, p.z); seed.push(r(), 0.5 + r(), 0.5 + r(), r());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  const mat = new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScreenH: LIGHT.uScreenH, uSize: { value: 1.6 }, uCol: { value: new THREE.Color(1.0, 0.9, 0.7) }, uAmt: { value: 0.9 } } });
  const points = new THREE.Points(g, mat);
  points.renderOrder = 6;
  return { points, mat };
}
