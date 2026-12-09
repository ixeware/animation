// Location: Harbor Hill High gym at golden hour. Everything is procedural (no downloaded models).
// The low sun enters through the tall windows of the west wall (x = -15): one analytic "window light" function is
// shared by every surface of the room (sun patches with mullion shadows) and by the volumetric shafts in post.js.
import * as THREE from 'three';
import { toonMat, part, U } from './toon.js';
import { box, cyl, rbox, placed, merged, tube, ellipsoid } from './geo.js';
import { canvasTex, srand, rr, pick, TAU, DEG } from './util.js';

export const GYM = { x0: -15, x1: 15, z0: -11.25, z1: 9, h: 9, wallX: -15 };
export const SUN_TRAVEL = new THREE.Vector3(0.93, -0.33, -0.16).normalize();
export const WINDOWS = [-7.6, -3.9, -0.2, 3.5, 7.2].map(z => new THREE.Vector4(z, 1.4, 3.6, 8.6));   // zc, half width, y0, y1
export const WIN_U = {
  uSunTravel: { value: SUN_TRAVEL }, uWallX: { value: GYM.wallX }, uWin: { value: WINDOWS },
  uEnvSun: { value: 1 },   // gain of the sun on the room (not on characters)
};
export const WIN_GLSL = /* glsl */`
  uniform vec3 uSunTravel; uniform float uWallX; uniform vec4 uWin[5]; uniform float uEnvSun;
  float winBars( float d, float b, float soft ) { return ( b / ( b + 2.0 * soft ) ) * ( 1.0 - smoothstep( b * 0.5, b * 0.5 + 2.0 * soft, d ) ); }
  float winLight( vec3 P ) {
    float t = ( P.x - uWallX ) / uSunTravel.x;
    if ( t < 0.02 ) return 0.0;
    float yw = P.y - uSunTravel.y * t, zw = P.z - uSunTravel.z * t;
    float soft = 0.015 + t * 0.0055;
    float m = 0.0;
    for ( int i = 0; i < 5; i ++ ) {
      vec4 w = uWin[ i ];
      float a = smoothstep( w.y + soft, w.y - soft, abs( zw - w.x ) ) * smoothstep( w.z - soft, w.z + soft, yw ) * smoothstep( w.w + soft, w.w - soft, yw );
      if ( a > 0.0 ) {
        float pw = w.y * 0.5;                                       // 4 panes across
        float dz = abs( fract( ( zw - w.x + w.y ) / pw ) - 0.5 ) * pw;  // distance to pane centre
        a *= 1.0 - winBars( pw * 0.5 - dz, 0.09, soft );
        float ph = 1.25;
        float dy = abs( fract( ( yw - w.z ) / ph ) - 0.5 ) * ph;
        a *= 1.0 - winBars( ph * 0.5 - dy, 0.09, soft );
      }
      m = max( m, a );
    }
    return m;
  }`;

// room material: cel shading where the sun only arrives through the windows
export function envMat(o = {}) {
  const { bounce = 0.0, ...rest } = o;
  return toonMat({
    ...rest,
    patchKey: 'env' + bounce,
    patch: sh => {
      Object.assign(sh.uniforms, WIN_U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef USE_INSTANCING
            vWPos = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
          #else
            vWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
          #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\n' + WIN_GLSL)
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
          `float wl = winLight( vWPos ) * uEnvSun;
           vec3 outgoingLight = reflectedLight.directDiffuse * wl + reflectedLight.indirectDiffuse * ( 1.0 + ${bounce.toFixed(2)} * wl ) + totalEmissiveRadiance;`);
    },
  });
}

// ---- painted textures ---------------------------------------------------------------------------------------------
function woodTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = srand(11);
    g.fillStyle = '#D6A262'; g.fillRect(0, 0, w, h);
    const pw = 16;                               // plank width in px (tile = 3.2 m -> 5 cm planks)
    for (let y = 0; y < h; y += pw) {
      let x = -rr(r, 0, 300);
      while (x < w) {
        const len = rr(r, 220, 520), tone = rr(r, -1, 1);
        g.fillStyle = `hsl(${31 + tone * 3}, ${52 + tone * 6}%, ${61 + tone * 4.5}%)`;
        g.fillRect(x, y, len, pw);
        g.fillStyle = 'rgba(90,50,20,0.20)'; g.fillRect(x + len - 1.5, y, 1.5, pw);
        // grain streaks
        g.strokeStyle = 'rgba(120,70,30,0.10)'; g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { const yy = y + rr(r, 3, pw - 3); g.beginPath(); g.moveTo(x + rr(r, 0, len * 0.4), yy); g.lineTo(x + rr(r, len * 0.5, len), yy + rr(r, -1.5, 1.5)); g.stroke(); }
        x += len;
      }
      g.fillStyle = 'rgba(90,50,20,0.16)'; g.fillRect(0, y, w, 1.2);
    }
  }, { repeat: [1, 1] });
}
function blockTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#E8DEC6'; g.fillRect(0, 0, w, h);
    const r = srand(5);
    const bh = 64, bw = 128;
    for (let j = 0; j < h / bh; j++) for (let i = -1; i < w / bw + 1; i++) {
      const x = i * bw + (j % 2) * bw / 2, y = j * bh, t = rr(r, -1, 1);
      g.fillStyle = `rgba(${t > 0 ? '255,250,235' : '120,105,90'},${Math.abs(t) * 0.07})`; g.fillRect(x, y, bw, bh);
      g.strokeStyle = 'rgba(120,105,90,0.22)'; g.lineWidth = 2; g.strokeRect(x, y, bw, bh);
    }
  }, { repeat: [1, 1] });
}
function padTex() {
  return canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#2A7F80'); gr.addColorStop(0.08, '#35999A'); gr.addColorStop(0.92, '#35999A'); gr.addColorStop(1, '#236E70');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(10,40,45,0.55)'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(14, 0, 8, h);
  }, { repeat: [1, 1] });
}
function textTex(w, h, draw) { return canvasTex(w, h, draw, { aniso: 8 }); }

function bannerTex() {
  return textTex(2048, 512, (g, w, h) => {
    g.fillStyle = '#1F3B63'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#E9B23C'; g.fillRect(0, 0, w, 36); g.fillRect(0, h - 36, w, 36);
    g.fillStyle = '#F4EBD8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '230px Graduate'; g.fillText('HARBOR HILL', w / 2, h * 0.44);
    g.font = '92px Bebas'; g.fillStyle = '#E9B23C'; g.letterSpacing = '18px'; g.fillText('HOME OF THE GULLS', w / 2, h * 0.8);
  });
}
function pennantTex(year, title, colA, colB) {
  return textTex(256, 512, (g, w, h) => {
    g.fillStyle = colA; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.72); g.lineTo(w / 2, h); g.lineTo(0, h * 0.72); g.closePath(); g.fill();
    g.strokeStyle = colB; g.lineWidth = 14; g.stroke();
    g.fillStyle = colB; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '64px Bebas'; g.fillText(title, w / 2, 110); g.font = '50px Bebas'; g.fillText('CHAMPIONS', w / 2, 180);
    g.font = '120px Graduate'; g.fillText(year, w / 2, 310);
  });
}
function scoreTex() {
  return textTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#14161C'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3A3F4C'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#C9CED8'; g.font = '70px Bebas'; g.fillText('HOME', 190, 90); g.fillText('GUEST', w - 190, 90); g.fillText('DODGEBALL · PERIOD 6', w / 2, 440);
    g.fillStyle = '#FF5A36'; g.font = '190px Bebas'; g.shadowColor = '#FF5A36'; g.shadowBlur = 24;
    g.fillText('07', 190, 250); g.fillText('00', w - 190, 250);
    g.fillStyle = '#FFC93C'; g.shadowColor = '#FFC93C'; g.font = '150px Bebas'; g.fillText('2:10', w / 2, 230);
  });
}
function ballTex(base, dark) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // moulded diamond grip
    g.strokeStyle = dark; g.globalAlpha = 0.34; g.lineWidth = 3;
    for (let i = -h; i < w + h; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
    g.globalAlpha = 1;
    // smooth equator band with moulded text, and two seam rings
    g.fillStyle = base; g.fillRect(0, h * 0.40, w, h * 0.20);
    g.fillStyle = dark; g.globalAlpha = 0.5; g.fillRect(0, h * 0.395, w, 5); g.fillRect(0, h * 0.60, w, 5); g.globalAlpha = 0.55;
    g.font = '58px Bebas'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < 2; k++) g.fillText('HARBOR HILL PE  ·  8.25"', w * (0.25 + k * 0.5), h * 0.505);
    g.globalAlpha = 1;
  }, { aniso: 8 });
}

// ---- the room -------------------------------------------------------------------------------------------------------
export function buildGym() {
  const G = new THREE.Group(); G.name = 'gym';
  const add = (geo, mat, { cast = false, receive = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; G.add(m); return m; };
  const { x0, x1, z0, z1, h } = GYM, LX = x1 - x0, LZ = z1 - z0, cz = (z0 + z1) / 2;

  // floor: maple boards, 3.2 m texture tile
  const wood = woodTex(); wood.repeat.set(LX / 3.2, LZ / 3.2);
  const floorG = new THREE.PlaneGeometry(LX, LZ); floorG.rotateX(-Math.PI / 2); floorG.translate(0, 0, cz);
  const floor = add(floorG, envMat({ map: wood, bounce: 0.25 })); floor.name = 'floor';

  // court paint
  const paint = envMat({ color: '#F3EEE2', bounce: 0.2 }), teal = envMat({ color: '#2E8C8E' });
  const strip = (xa, za, xb, zb, w = 0.055) => { const dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz); const g = new THREE.PlaneGeometry(L, w); g.rotateX(-Math.PI / 2); g.rotateY(-Math.atan2(dz, dx)); g.translate((xa + xb) / 2, 0.004, (za + zb) / 2); return g; };
  const ring = (cx, cz2, r, w = 0.055, a0 = 0, a1 = TAU) => { const g = new THREE.RingGeometry(r - w / 2, r + w / 2, 64, 1, a0, a1 - a0); g.rotateX(-Math.PI / 2); g.translate(cx, 0.004, cz2); return g; };
  const CX = 13, CZ = 6.5, lines = [strip(-CX, -CZ, CX, -CZ), strip(-CX, CZ, CX, CZ), strip(-CX, -CZ, -CX, CZ), strip(CX, -CZ, CX, CZ), strip(0, -CZ, 0, CZ), ring(0, 0, 1.8)];
  for (const s of [-1, 1]) {
    lines.push(strip(s * CX, -1.8, s * (CX - 5.8), -1.8), strip(s * CX, 1.8, s * (CX - 5.8), 1.8), strip(s * (CX - 5.8), -1.8, s * (CX - 5.8), 1.8));
    lines.push(ring(s * (CX - 5.8), 0, 1.8, 0.055, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2));
    lines.push(ring(s * (CX - 1.6), 0, 6.2, 0.055, s > 0 ? Math.PI * 0.62 : -Math.PI * 0.38, s > 0 ? Math.PI * 1.38 : Math.PI * 0.38));
  }
  add(merged(lines), paint);
  { // painted key areas and the centre logo disc
    const keys = [];
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(5.8, 3.6); g.rotateX(-Math.PI / 2); g.translate(s * (CX - 2.9), 0.002, 0); keys.push(g); }
    const disc = new THREE.CircleGeometry(1.77, 64); disc.rotateX(-Math.PI / 2); disc.translate(0, 0.002, 0); keys.push(disc);
    add(merged(keys), envMat({ color: '#2B7E86', transparent: true, opacity: 0.82, bounce: 0.2 }));
    const logo = textTex(1024, 1024, (g, w, hh) => {
      g.clearRect(0, 0, w, hh); g.fillStyle = '#F3EEE2'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '330px Graduate'; g.fillText('HH', w / 2, hh * 0.46);
      g.font = '96px Bebas'; g.letterSpacing = '14px'; g.fillText('GULLS', w / 2, hh * 0.76);
    });
    const lg = new THREE.PlaneGeometry(3.0, 3.0); lg.rotateX(-Math.PI / 2); lg.rotateY(Math.PI / 2); lg.translate(0, 0.005, 0);
    add(lg, envMat({ map: logo, transparent: true, bounce: 0.2 }));
  }

  // walls: block upper part, teal pads below, dark base trim
  const block = blockTex(), pads = padTex();
  const wall = (ax, az, bx, bz, nx, nz) => {
    const L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(nx, nz);
    const mk = (y0, y1, mat, off = 0) => { const g = new THREE.PlaneGeometry(L, y1 - y0); g.rotateY(ang); g.translate((ax + bx) / 2 + nx * off, (y0 + y1) / 2, (az + bz) / 2 + nz * off); return add(g, mat); };
    const up = block.clone(); up.repeat.set(L / 1.6, (h - 2.15) / 1.6); up.needsUpdate = true;
    mk(2.15, h, envMat({ map: up }));
    const pd = pads.clone(); pd.repeat.set(L / 0.9, 1); pd.needsUpdate = true;
    mk(0.12, 2.0, envMat({ map: pd }), 0.06);
    mk(2.0, 2.15, envMat({ color: '#5B3F2E' }), 0.07);
    mk(0, 0.12, envMat({ color: '#2B2630' }), 0.07);
  };
  wall(x0, z1, x0, z0, 1, 0);       // west (windows)
  wall(x1, z0, x1, z1, -1, 0);      // east
  wall(x0, z0, x1, z0, 0, 1);       // north (bleachers)
  wall(x1, z1, x0, z1, 0, -1);      // south
  // ceiling and trusses
  { const g = new THREE.PlaneGeometry(LX, LZ); g.rotateX(Math.PI / 2); g.translate(0, h, cz); add(g, envMat({ color: '#3D4A5C' })); }
  const steel = envMat({ color: '#4C5868' }), trs = [];
  for (let x = -12.5; x <= 12.5; x += 5) {
    trs.push(placed(box(0.16, 0.16, LZ), { p: [x, h - 0.5, cz] }), placed(box(0.16, 0.16, LZ), { p: [x, h - 1.3, cz] }));
    for (let z = z0 + 0.6; z < z1; z += 1.6) trs.push(placed(box(0.09, 1.1, 0.09), { p: [x, h - 0.9, z], r: [((Math.round(z * 10) % 2) ? 1 : -1) * 0.75, 0, 0] }));
  }
  for (const z of [-6, 0, 6]) trs.push(placed(box(LX, 0.12, 0.12), { p: [0, h - 0.5, z] }));
  add(merged(trs), steel);
  // hanging lamps (their discs glow and bloom)
  const lampG = [], glowG = [];
  for (let x = -10; x <= 10; x += 5) for (const z of [-7.5, -2.5, 2.5, 7.0]) {
    lampG.push(placed(cyl(0.02, 0.02, 1.3, 6), { p: [x, h - 1.25, z] }), placed(cyl(0.2, 0.42, 0.32, 20, true), { p: [x, h - 2.0, z] }));
    const d = new THREE.CircleGeometry(0.38, 20); d.rotateX(Math.PI / 2); d.translate(x, h - 2.14, z); glowG.push(d);
  }
  add(merged(lampG), envMat({ color: '#2C3340', side: THREE.DoubleSide }));
  add(merged(glowG), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.6) }));

  // west wall: tall windows (bright sky), frames, mullions
  const sky = canvasTex(64, 512, (g, w, hh) => {
    const gr = g.createLinearGradient(0, 0, 0, hh);
    gr.addColorStop(0, '#FFF1C9'); gr.addColorStop(0.45, '#FFE0A0'); gr.addColorStop(0.8, '#FFC27A'); gr.addColorStop(1, '#FF9D5C');
    g.fillStyle = gr; g.fillRect(0, 0, w, hh);
  }, { mip: false });
  const glass = new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.3, 1.3, 1.3) });
  const frameM = envMat({ color: '#3A2E2C' }), frames = [];
  for (const w of WINDOWS) {
    const g = new THREE.PlaneGeometry(w.y * 2, w.w - w.z); g.rotateY(Math.PI / 2); g.translate(x0 + 0.02, (w.z + w.w) / 2, w.x); add(g, glass, { receive: false });
    const fw = 0.14;
    frames.push(placed(box(0.2, fw, w.y * 2 + fw * 2), { p: [x0 + 0.1, w.z - fw / 2, w.x] }), placed(box(0.2, fw, w.y * 2 + fw * 2), { p: [x0 + 0.1, w.w + fw / 2, w.x] }),
      placed(box(0.2, w.w - w.z, fw), { p: [x0 + 0.1, (w.z + w.w) / 2, w.x - w.y - fw / 2] }), placed(box(0.2, w.w - w.z, fw), { p: [x0 + 0.1, (w.z + w.w) / 2, w.x + w.y + fw / 2] }));
    for (let k = 1; k < 4; k++) frames.push(placed(box(0.1, w.w - w.z, 0.09), { p: [x0 + 0.08, (w.z + w.w) / 2, w.x - w.y + k * w.y * 0.5] }));
    for (let y = w.z + 1.25; y < w.w - 0.1; y += 1.25) frames.push(placed(box(0.1, 0.09, w.y * 2), { p: [x0 + 0.08, y, w.x] }));
  }
  add(merged(frames), frameM);

  // basketball hoops on both end walls
  const hoop = sx => {
    const g = new THREE.Group(), X = sx < 0 ? x0 : x1, d = -sx;
    const bb = part(rbox(0.06, 1.1, 1.8, 0.02), envMat({ color: '#F1EFEA' }), { outline: { w: 0.02, max: 3 } }); bb.position.set(X + d * 1.2, 3.45, 0); g.add(bb);
    const sq = new THREE.Mesh(merged([placed(box(0.012, 0.05, 0.62), { p: [0, 0.2, 0] }), placed(box(0.012, 0.05, 0.62), { p: [0, -0.25, 0] }), placed(box(0.012, 0.5, 0.05), { p: [0, -0.02, 0.29] }), placed(box(0.012, 0.5, 0.05), { p: [0, -0.02, -0.29] })]), envMat({ color: '#D8452E' }));
    sq.position.set(X + d * 1.24, 3.35, 0); g.add(sq);
    const rim = part(new THREE.TorusGeometry(0.23, 0.014, 8, 32), envMat({ color: '#E2552F' }), { outline: { w: 0.012, max: 2.5 } }); rim.rotation.x = Math.PI / 2; rim.position.set(X + d * 1.5, 3.05, 0); g.add(rim);
    const net = new THREE.Mesh(cyl(0.23, 0.15, 0.42, 14, true), envMat({ color: '#F4F1EA', transparent: true, opacity: 0.55, side: THREE.DoubleSide })); net.position.set(X + d * 1.5, 2.83, 0); g.add(net);
    const arm = new THREE.Mesh(merged([placed(box(1.2, 0.09, 0.09), { p: [0, 0.25, 0.35] }), placed(box(1.2, 0.09, 0.09), { p: [0, 0.25, -0.35] }), placed(box(1.25, 0.07, 0.07), { p: [0, -0.2, 0], r: [0, 0, d * 0.35] })]), steel);
    arm.position.set(X + d * 0.6, 3.5, 0); g.add(arm);
    G.add(g);
  };
  hoop(-1); hoop(1);

  // bleachers along the north wall, 5 tiers
  const seat = envMat({ color: '#C98F4E', bounce: 0.2 }), riser = envMat({ color: '#39414F' }), bl = [], br = [];
  const TIER = { n: 5, rise: 0.42, depth: 0.78, front: -7.4, xa: -12, xb: 12 };
  for (let k = 0; k < TIER.n; k++) {
    const y = 0.45 + k * TIER.rise, z = TIER.front - k * TIER.depth;
    bl.push(placed(box(TIER.xb - TIER.xa, 0.06, TIER.depth * 0.62), { p: [0, y, z - TIER.depth * 0.3] }));
    br.push(placed(box(TIER.xb - TIER.xa, y, 0.05), { p: [0, y / 2 - 0.03, z - 0.02] }), placed(box(TIER.xb - TIER.xa, 0.04, TIER.depth * 0.36), { p: [0, y - TIER.rise + 0.02, z - TIER.depth * 0.8] }));
  }
  for (const x of [TIER.xa - 0.03, TIER.xb + 0.03]) br.push(placed(box(0.06, 0.45 + TIER.n * TIER.rise, TIER.n * TIER.depth), { p: [x, (0.45 + TIER.n * TIER.rise) / 2 - 0.2, TIER.front - TIER.n * TIER.depth / 2] }));
  add(merged(bl), seat, { cast: true }); add(merged(br), riser);

  // banners, pennants, scoreboard on the north wall; big banner on the east wall
  const sign = (tex, w, hh, p, ry = 0, emissive = false) => {
    const g = new THREE.PlaneGeometry(w, hh);
    const m = emissive ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.25, 1.25, 1.25) }) : envMat({ map: tex, transparent: true });
    const s = new THREE.Mesh(g, m); s.position.set(...p); s.rotation.y = ry; s.receiveShadow = true; G.add(s); return s;
  };
  sign(bannerTex(), 9.5, 2.37, [0.5, 6.35, z0 + 0.05]);
  const pens = [['2019', 'STATE', '#1F3B63', '#E9B23C'], ['2021', 'LEAGUE', '#8E2A2A', '#F4EBD8'], ['2022', 'REGION', '#1F3B63', '#F4EBD8'], ['2024', 'STATE', '#E9B23C', '#1F3B63']];
  pens.forEach((p, i) => sign(pennantTex(...p), 0.95, 1.9, [-11.3 + i * 1.25, 6.3, z0 + 0.05]));
  pens.forEach((p, i) => sign(pennantTex(String(2008 + i * 3), p[1], p[3], p[2]), 0.95, 1.9, [7.6 + i * 1.25, 6.3, z0 + 0.05]));
  { // scoreboard
    const f = part(rbox(3.3, 1.75, 0.18, 0.04), envMat({ color: '#20232B' }), { outline: { w: 0.02, max: 3 } }); f.position.set(0.5, 4.05, z0 + 0.12); G.add(f);
    sign(scoreTex(), 3.1, 1.55, [0.5, 4.05, z0 + 0.22], 0, true);
  }
  sign(bannerTex(), 8, 2, [x1 - 0.05, 6.6, 0.5], -Math.PI / 2);
  // east wall doors with an exit sign
  { const d = new THREE.Mesh(merged([placed(box(0.08, 2.3, 1.0), { p: [x1 - 0.1, 1.15, 5.3] }), placed(box(0.08, 2.3, 1.0), { p: [x1 - 0.1, 1.15, 6.35] })]), envMat({ color: '#7A4B32' })); d.receiveShadow = true; G.add(d);
    const ex = textTex(256, 128, (g, w, hh) => { g.fillStyle = '#B3261E'; g.fillRect(0, 0, w, hh); g.fillStyle = '#FFE9DC'; g.font = '92px Bebas'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', w / 2, hh / 2 + 6); });
    const s = sign(ex, 0.62, 0.3, [x1 - 0.16, 2.75, 5.82], -Math.PI / 2, true); s.material.color.setRGB(2.2, 1.6, 1.5); }
  // climbing rope near the east wall
  { const pts = []; for (let i = 0; i <= 16; i++) pts.push(new THREE.Vector3(9.5 + Math.sin(i * 0.5) * 0.015, h - 0.4 - i * 0.5, -4.2));
    const rope = part(tube(pts, 0.03, { seg: 8 }), envMat({ color: '#C9A772' }), { outline: { w: 0.012, max: 2.2 } }); G.add(rope);
    const knot = part(ellipsoid(0.07, 0.09, 0.07), envMat({ color: '#B8935C' }), { outline: { w: 0.012, max: 2.2 } }); knot.position.set(9.5, 0.62, -4.2); G.add(knot); }
  // wall bars (south-east), a ball cart
  { const bars = []; for (let y = 0.4; y < 2.9; y += 0.22) bars.push(placed(cyl(0.02, 0.02, 2.6, 8), { p: [x1 - 0.22, y, -5.2], r: [Math.PI / 2, 0, 0] }));
    for (const z of [-6.5, -5.2, -3.9]) bars.push(placed(box(0.08, 3.0, 0.08), { p: [x1 - 0.2, 1.5, z] }));
    add(merged(bars), envMat({ color: '#B98850' })); }

  return { group: G, floor, TIER };
}

// ---- dodgeballs -------------------------------------------------------------------------------------------------------
const BALL_COLORS = { red: ['#D8372F', '#7E1718'], blue: ['#2F63B8', '#16305F'], yellow: ['#E7B63A', '#8A6412'], green: ['#3E9B6B', '#1C5236'], purple: ['#7B58B6', '#3F2A66'] };
const ballTexCache = {};
export function makeBall(color = 'red', r = 0.105) {
  const [base, dark] = BALL_COLORS[color];
  const tex = ballTexCache[color] || (ballTexCache[color] = ballTex(base, dark));
  const m = part(new THREE.SphereGeometry(r, 40, 28), toonMat({ map: tex, spec: 0.55, specSize: 0.965, rim: 0.3, rimColor: '#FFD9B0', bands: [0.02, 0.3, 0.55] }), { outline: { w: 0.008, min: 1.4, max: 5 } });
  m.userData.r = r;
  return m;
}

// classmates on the bleachers: instanced low-detail figures (body, head, hair cap), bobbing a little
export function buildCrowd(TIER, n = 64) {
  const r = srand(77), G = new THREE.Group();
  const bodyG = merged([placed(tube([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0, 0.52, 0)], [0.15, 0.17, 0.12], { seg: 10 }), {}),
    placed(tube([new THREE.Vector3(-0.09, 0.04, 0.02), new THREE.Vector3(-0.1, 0.03, 0.36)], 0.07, { seg: 8 }), {}), placed(tube([new THREE.Vector3(0.09, 0.04, 0.02), new THREE.Vector3(0.1, 0.03, 0.36)], 0.07, { seg: 8 }), {}),
    placed(tube([new THREE.Vector3(-0.1, 0.02, 0.38), new THREE.Vector3(-0.1, -0.36, 0.4)], 0.06, { seg: 8 }), {}), placed(tube([new THREE.Vector3(0.1, 0.02, 0.38), new THREE.Vector3(0.1, -0.36, 0.4)], 0.06, { seg: 8 }), {})]);
  const headG = new THREE.SphereGeometry(0.135, 16, 12), hairG = new THREE.SphereGeometry(0.143, 16, 10, 0, TAU, 0, Math.PI * 0.52);
  const mat = () => envMat({ color: '#ffffff' });
  const body = new THREE.InstancedMesh(bodyG, mat(), n), head = new THREE.InstancedMesh(headG, mat(), n), hair = new THREE.InstancedMesh(hairG, mat(), n);
  const shirts = ['#3E7F8C', '#D9A441', '#8C8FA3', '#C97B84', '#2F4A7A', '#6E9A5B', '#E6E1D6', '#B5573A', '#55506E'];
  const skins = ['#F0C9A8', '#D9A47C', '#B57E57', '#8A5A3C', '#F4D7BE', '#C68E63'], hairs = ['#2A2230', '#4A3324', '#8A5A2E', '#1E1A1C', '#B08A4A', '#5A2E2A'];
  const seats = [], c = new THREE.Color(), MUTE = new THREE.Color('#8D87A6');
  for (let i = 0; i < n; i++) {
    const k = Math.floor(r() * TIER.n), x = rr(r, TIER.xa + 0.5, TIER.xb - 0.5);
    if (seats.some(s => s.k === k && Math.abs(s.x - x) < 0.55)) { i--; continue; }
    seats.push({ k, x, y: 0.48 + k * TIER.rise, z: TIER.front - k * TIER.depth - TIER.depth * 0.34, ph: r() * TAU, sp: rr(r, 0.7, 1.4), s: rr(r, 0.92, 1.08), yaw: rr(r, -0.25, 0.25) });
    body.setColorAt(i, c.set(pick(r, shirts)).lerp(MUTE, 0.42)); head.setColorAt(i, c.set(pick(r, skins)).lerp(MUTE, 0.25)); hair.setColorAt(i, c.set(pick(r, hairs)));
  }
  // two friends from the cast sit in the front row: Dev (green bomber) and Mia (yellow raincoat)
  seats[0] = { ...seats[0], k: 0, x: 2.2, y: 0.48, z: TIER.front - TIER.depth * 0.34, s: 1.12 }; body.setColorAt(0, c.set('#3E8A4E')); head.setColorAt(0, c.set('#C68E63')); hair.setColorAt(0, c.set('#1E1A1C'));
  seats[1] = { ...seats[1], k: 0, x: 3.1, y: 0.48, z: TIER.front - TIER.depth * 0.34, s: 1.0 }; body.setColorAt(1, c.set('#F2C230')); head.setColorAt(1, c.set('#F0C9A8')); hair.setColorAt(1, c.set('#4A3324'));
  for (const m of [body, head, hair]) { m.instanceColor.needsUpdate = true; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; G.add(m); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  // gasp: 0..1 makes everyone straighten up (reaction to the hit)
  function update(t, gasp = 0) {
    seats.forEach((st, i) => {
      const bob = Math.sin(t * st.sp * 2.2 + st.ph) * 0.012 * (1 - gasp) + gasp * 0.07, lean = Math.sin(t * st.sp * 0.9 + st.ph * 2) * 0.05 * (1 - gasp) - gasp * 0.1;
      e.set(lean, st.yaw, Math.sin(t * st.sp * 1.3 + st.ph) * 0.03); q.setFromEuler(e); s.setScalar(st.s);
      p.set(st.x, st.y + bob, st.z); M.compose(p, q, s); body.setMatrixAt(i, M);
      p.set(st.x, st.y + bob + 0.7 * st.s, st.z + lean * 0.4); M.compose(p, q, s); head.setMatrixAt(i, M); hair.setMatrixAt(i, M);
    });
    for (const m of [body, head, hair]) m.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { group: G, update };
}
