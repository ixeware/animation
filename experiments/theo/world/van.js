// The delivery van of the time loop. Built facing +Z with the origin on the road under its middle.
// Headlights are the only warm light on the street: lenses, glare, beams in the rain and a real spot light.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { rbox, box, cyl, placed, merged, tube } from '../engine/geo.js';
import { canvasTex, srand, rr, TAU, DEG, noise1, clamp } from '../engine/util.js';
import { glow } from './street.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);
export const HEAD = '#FFB25E';

function sideTex(flip) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#ECE9E2'; g.fillRect(0, 0, w, h);
    if (flip) { g.translate(w, 0); g.scale(-1, 1); }
    g.fillStyle = '#2E6FB0'; g.beginPath(); g.moveTo(0, h * 0.72); g.lineTo(w, h * 0.58); g.lineTo(w, h * 0.68); g.lineTo(0, h * 0.82); g.fill();
    g.fillStyle = '#F28A1E'; g.beginPath(); g.moveTo(0, h * 0.84); g.lineTo(w, h * 0.7); g.lineTo(w, h * 0.74); g.lineTo(0, h * 0.88); g.fill();
    if (flip) { g.setTransform(1, 0, 0, 1, 0, 0); }
    g.fillStyle = '#1F3F6E'; g.textAlign = 'center'; g.font = '150px Anton'; g.fillText('GULL EXPRESS', w / 2, h * 0.4);
    g.font = '50px Bebas'; g.fillStyle = '#4A5568'; g.letterSpacing = '6px'; g.fillText('SAME-DAY DELIVERY · HARBOR HILL', w / 2, h * 0.53); g.letterSpacing = '0px';
    // road dirt along the bottom, panel seams, rivets
    const gr = g.createLinearGradient(0, h * 0.72, 0, h); gr.addColorStop(0, 'rgba(70,62,58,0)'); gr.addColorStop(1, 'rgba(70,62,58,0.55)'); g.fillStyle = gr; g.fillRect(0, h * 0.72, w, h * 0.28);
    g.strokeStyle = 'rgba(30,28,40,0.35)'; g.lineWidth = 4; for (const x of [w * 0.33, w * 0.66]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    const r = srand(3); for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(60,54,52,0.12)'; g.fillRect(r() * w, h * rr(r, 0.1, 0.9), rr(r, 20, 120), 3); }
  });
}
function beamMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(HEAD) }, uK: { value: 1 } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vV = normalize( -mv.xyz ); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uColor; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() { float edge = pow( abs( dot( normalize( vN ), normalize( vV ) ) ), 1.6 ); float along = pow( 1.0 - vUv.y, 2.2 ); gl_FragColor = vec4( uColor * uK * along * edge * 0.26, 1.0 ); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
}

export function makeVan() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const OL = { w: 0.022, min: 1.4, max: 5 }, OLT = { w: 0.012, min: 1.2, max: 3.6 };
  const whiteM = toonMat({ color: '#ECE9E2', rim: 0.25, rimColor: '#DCE8FF', bands: [-0.1, 0.25, 0.7] }), dark = toonMat({ color: '#23262F', rim: 0.2, rimColor: '#AFC0E6' }), chrome = toonMat({ color: '#B9C0CC', rim: 0.5, spec: 0.5, specSize: 0.8 });
  // cargo box with the livery
  const sm = f => toonMat({ map: sideTex(f), rim: 0.2, rimColor: '#DCE8FF', bands: [-0.1, 0.25, 0.7] });
  const cargo = part(new THREE.BoxGeometry(2.04, 1.98, 3.5), [sm(false), sm(true), whiteM, dark, whiteM, whiteM], { outline: OL }); cargo.position.set(0, 1.56, -1.05); body.add(cargo);
  const cab = part(rbox(1.94, 1.5, 1.72, 0.14, 4), whiteM, { outline: OL }); cab.position.set(0, 1.23, 1.5); body.add(cab);
  const nose = part(rbox(1.92, 0.76, 0.7, 0.12, 4), whiteM, { outline: OL }); nose.position.set(0, 0.87, 2.46); body.add(nose);
  const under = part(box(1.86, 0.3, 5.3), dark, { outline: false }); under.position.set(0, 0.42, 0); body.add(under);
  // windshield with the driver as a shape behind the glass
  const wsT = canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1A2233'); gr.addColorStop(1, '#33405A'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(8,10,16,0.85)'; g.beginPath(); g.ellipse(w * 0.3, h * 0.42, 62, 74, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(w * 0.3, h * 1.02, 150, 190, 0, 0, TAU); g.fill();   // driver (left-hand drive, seen from the front)
    g.beginPath(); g.ellipse(w * 0.31, h * 0.86, 120, 22, 0, 0, TAU); g.fill();                                                                      // wheel
    g.fillStyle = 'rgba(200,215,240,0.14)'; g.beginPath(); g.moveTo(w * 0.55, 0); g.lineTo(w * 0.78, 0); g.lineTo(w * 0.5, h); g.lineTo(w * 0.3, h); g.closePath(); g.fill();
    g.fillStyle = 'rgba(200,215,240,0.08)'; g.beginPath(); g.moveTo(w * 0.84, 0); g.lineTo(w * 0.9, 0); g.lineTo(w * 0.64, h); g.lineTo(w * 0.59, h); g.closePath(); g.fill();
  });
  // The glass and its frame lie flat on the front face of the cab (its flat part: x within 0.83, y 0.62..1.84, z 2.36).
  // A raked glass cut through that face: the cut line flickered and a sliver of glass stuck out at the rounded corners.
  const ws = part(new THREE.PlaneGeometry(1.56, 0.6), toonMat({ map: wsT, bands: [-1, -1, 1], spec: 0.25, specSize: 0.95 }), { outline: false }); ws.position.set(0, 1.52, 2.384); body.add(ws);
  const wsF = part(rbox(1.64, 0.66, 0.04, 0.01), dark, { outline: false }); wsF.position.set(0, 1.52, 2.36); body.add(wsF);
  for (const s of [1, -1]) {   // side windows
    const sw = part(new THREE.PlaneGeometry(0.95, 0.56), toonMat({ color: '#232C3F', bands: [-1, -1, 1] }), { outline: false }); sw.position.set(s * 0.975, 1.6, 1.62); sw.rotation.y = s * Math.PI / 2; body.add(sw);
    const mir = part(merged([placed(box(0.3, 0.03, 0.03), { p: [s * 1.1, 1.52, 2.12] }), placed(rbox(0.09, 0.3, 0.2, 0.02), { p: [s * 1.27, 1.52, 2.12] })]), dark, { outline: OLT }); body.add(mir);
  }
  // grille: a dark mouth with real slats (it fills the frame in one shot)
  const mouth = part(rbox(1.14, 0.44, 0.06, 0.03), dark, { outline: false }); mouth.position.set(0, 0.93, 2.8); body.add(mouth);
  for (let i = 0; i < 5; i++) { const sl = part(rbox(1.08, 0.034, 0.05, 0.012), chrome, { outline: OLT }); sl.position.set(0, 0.78 + i * 0.076, 2.835); body.add(sl); }
  const badge = part(cyl(0.085, 0.085, 0.03, 20), toonMat({ color: '#2E6FB0' }), { outline: OLT }); badge.rotation.x = Math.PI / 2; badge.position.set(0, 0.93, 2.865); body.add(badge);
  const bumper = part(rbox(2.02, 0.22, 0.26, 0.05), dark, { outline: OL }); bumper.position.set(0, 0.47, 2.78); body.add(bumper);
  const plateT = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#F4F1E6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1F3F6E'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#1F3F6E'; g.textAlign = 'center'; g.font = '64px Bebas'; g.fillText('HH 4071', w / 2, 70); });
  const plate = part(new THREE.PlaneGeometry(0.4, 0.15), toonMat({ map: plateT, bands: [-1, -1, 1] }), { outline: false }); plate.position.set(0, 0.47, 2.915); body.add(plate);
  // headlights
  const lensM = new THREE.MeshBasicMaterial({ color: hdr(HEAD, 3.4), fog: false }), lamps = [], beams = [], flares = [];
  for (const s of [1, -1]) {
    const ring = part(new THREE.TorusGeometry(0.15, 0.03, 8, 24), chrome, { outline: OLT }); ring.position.set(s * 0.7, 0.93, 2.82); body.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), lensM); lens.position.set(s * 0.7, 0.93, 2.83); body.add(lens); lamps.push(lens);
    const fl = glow(HEAD, 2.1, 0.62); fl.position.set(s * 0.7, 0.93, 2.9); body.add(fl); flares.push(fl);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 0.13, 17, 20, 1, true), beamMat()); cone.rotation.x = Math.PI / 2 + 0.045; cone.position.set(s * 0.7, 0.93 - 0.38, 2.86 + 8.5); cone.renderOrder = 7; body.add(cone); beams.push(cone);
    const amber = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ color: hdr('#FF8A1E', 1.6), fog: false })); amber.position.set(s * 0.72, 0.68, 2.83); body.add(amber);
  }
  for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: hdr('#FF9A2E', 2.2), fog: false })); m.position.set(i * 0.36, 2.575, 0.66); body.add(m); }
  const spot = new THREE.SpotLight(HEAD, 260, 70, 0.5, 0.8, 2); spot.position.set(0, 1.0, 2.9); spot.target.position.set(0, 0.1, 16); body.add(spot, spot.target);
  // wipers
  const wipers = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(s * 0.4 - 0.33, 1.25, 2.4); const w = part(box(0.025, 0.5, 0.02), dark, { outline: false }); w.position.y = 0.25; p.add(w); body.add(p); wipers.push(p); }
  // the back of the box: a door seam, a plate, and tail lamps that burn with the brake (update's `brake`)
  const tailM = new THREE.MeshBasicMaterial({ color: hdr('#FF2A1E', 0.5), fog: false }), tails = [];
  for (const s of [1, -1]) {
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.36), tailM); lens.rotation.y = Math.PI; lens.position.set(s * 0.87, 0.98, -2.806); body.add(lens);
    const fl = glow('#FF3A26', 1.7, 0.75); fl.position.set(s * 0.87, 0.98, -2.87); fl.material.opacity = 0; body.add(fl); tails.push(fl);
  }
  const seam = part(box(0.02, 1.86, 0.012), dark, { outline: false }); seam.position.set(0, 1.56, -2.802); body.add(seam);
  const plateR = part(new THREE.PlaneGeometry(0.4, 0.15), toonMat({ map: plateT, bands: [-1, -1, 1] }), { outline: false }); plateR.rotation.y = Math.PI; plateR.position.set(0, 0.74, -2.806); body.add(plateR);
  // wheels
  const tyre = toonMat({ color: '#1B1D25', rim: 0.2, rimColor: '#8FA0C6' }), hub = toonMat({ color: '#9AA2B0' }), wheels = [];
  for (const [x, z] of [[0.92, 1.72], [-0.92, 1.72], [0.92, -1.75], [-0.92, -1.75]]) {
    const g = new THREE.Group(); g.position.set(x, 0.4, z); root.add(g);
    const t = part(cyl(0.4, 0.4, 0.28, 22), tyre, { outline: OL }); t.rotation.z = Math.PI / 2; g.add(t);
    const hb = part(cyl(0.21, 0.21, 0.3, 8), hub, { outline: false }); hb.rotation.z = Math.PI / 2; g.add(hb);
    wheels.push(g);
  }
  // spray off the wheels
  const spray = [];
  const sprayT = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { srgb: false });
  const r = srand(9);
  for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprayT, color: '#C9D6EE', transparent: true, depthWrite: false, opacity: 0 })); sp.renderOrder = 8; root.add(sp); spray.push({ sp, side: i % 2 ? 1 : -1, rear: i % 4 < 2, ph: r(), v: rr(r, 0.6, 1.3), up: rr(r, 0.3, 1.2), out: rr(r, 0, 0.7) }); }

  return {
    root, body, spot, lamps, beams, flares,
    // dist: metres travelled (turns the wheels); speed in m/s (spray); lights 0..1
    update(t, { dist = 0, speed = 14, lights = 1, wipe = true, brake = 0 } = {}) {
      wheels.forEach(w => { w.rotation.x = dist / 0.4; });
      body.position.y = noise1(t * 7, 2) * 0.012 * clamp(speed / 10); body.rotation.x = noise1(t * 3.1, 4) * 0.006 + brake * 0.035; body.rotation.z = noise1(t * 2.3, 6) * 0.006;
      const a = wipe ? Math.sin(t * 6.2) * 0.75 : 0; wipers.forEach(p => { p.rotation.z = -0.55 + a; });
      lensM.color.copy(hdr(HEAD, 3.4 * lights)); spot.intensity = 260 * lights; beams.forEach(b => { b.material.uniforms.uK.value = lights; b.visible = lights > 0.01; }); flares.forEach(f => { f.material.opacity = lights; });
      tailM.color.copy(hdr('#FF2A1E', 0.5 + 3.4 * brake)); tails.forEach(f => { f.material.opacity = 0.9 * brake; });
      for (const s of spray) {
        const life = (t * s.v * 1.6 + s.ph) % 1, k = clamp(speed / 12);
        s.sp.position.set(s.side * (0.95 + s.out * life * 0.9), 0.15 + s.up * life * (1 - life) * 2.4, (s.rear ? -1.75 : 1.72) - 0.3 - life * 3.4 * k);
        const sc = (0.5 + 2.0 * life) * (0.6 + 0.4 * k); s.sp.scale.set(sc, sc * 0.7, 1); s.sp.material.opacity = 0.34 * k * (1 - life) * Math.min(1, life * 6);
      }
    },
  };
}
