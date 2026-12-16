// The Room: a white space with no corners. A floor with a thin grid that fades into white, no walls and no horizon, and a door
// that stands by itself with the schedule on it. Painted figures need no light here; the lamps are for toon props (the door, a
// mop) and for the pale shadows on the floor.
//   const rm = makeRoom(); S.use(rm); rm.focus(x, z); rm.update(t, camera, { door: 0..1 (open), dim: 0..1 (evening) })
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { canvasTex, clamp, lerp } from '../engine/util.js';
import { box, rbox } from '../engine/geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// the door stands at DOOR on the -Z side of the working spot (the origin), its face to +Z
export const RM = { white: '#F3F4F9', evening: '#E9E2EE', key: [-0.3, 0.85, 0.45], door: [0, 0, -7], doorW: 1.1, doorH: 2.25 };

export function makeRoom() {
  const scene = new THREE.Scene(), bg = new THREE.Color(RM.white); scene.background = bg.clone(); scene.fog = new THREE.Fog(RM.white, 9, 44);
  const keyDir = V(...RM.key).normalize(), hemi = new THREE.HemisphereLight('#FFFFFF', '#E8E9F4', 1.5), key = new THREE.DirectionalLight('#FFFFFF', 1.5);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 80 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
  scene.add(hemi, key, key.target);
  const focus = (x = 0, z = 0, sz = 9) => { key.target.position.set(x, 0, z); key.position.copy(key.target.position).addScaledVector(keyDir, 40); key.target.updateMatrixWorld(); if (sz !== key.shadow.camera.right) { Object.assign(key.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz }); key.shadow.camera.updateProjectionMatrix(); } };
  focus();
  // the floor: one tile of the texture is 5 m, a line every metre, a heavier one every five
  const gridT = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { const p = Math.round(i * w / 5), lw = i === 0 ? 7 : 3.4; g.fillStyle = i === 0 ? '#B9BDD6' : '#D3D6E6'; g.fillRect(p - lw / 2, 0, lw, h); g.fillRect(0, p - lw / 2, w, lw); if (i === 0) { g.fillRect(w - lw / 2, 0, lw, h); g.fillRect(0, h - lw / 2, w, lw); } }
  }, { repeat: [80, 80], aniso: 16 });
  const floorM = new THREE.MeshBasicMaterial({ map: gridT, color: new THREE.Color(RM.white), fog: true }), floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), floorM); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // the shadow catcher lies 3 mm over the floor; without the offset the two fought in the depth buffer and the shadow broke into blocks
  // on some frames of a moving camera
  const shadowM = new THREE.ShadowMaterial({ color: '#5E5A8E', opacity: 0.2, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), sh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), shadowM); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.003; sh.receiveShadow = true; sh.renderOrder = 1; scene.add(sh);

  // ---- the door: a steel frame, a leaf that opens away from the Room, the schedule taped to it --------------------------------
  const OL = { w: 0.012, min: 1.2, max: 4 }, B = [-0.5, 0.1, 0.85], door = new THREE.Group(); door.position.set(...RM.door); scene.add(door);
  const steel = toonMat({ color: '#8E93AB', bands: B }), leafC = toonMat({ color: '#DADDE8', bands: B }), dark = toonMat({ color: '#2C2F45', bands: B });
  const fw = 0.09, W2 = RM.doorW / 2 + fw;
  for (const s of [-1, 1]) { const j = part(box(fw, RM.doorH + fw, 0.16), steel, { outline: OL }); j.position.set(s * (RM.doorW / 2 + fw / 2), (RM.doorH + fw) / 2, 0); door.add(j); }
  const head = part(box(RM.doorW + 2 * fw, fw, 0.16), steel, { outline: OL }); head.position.set(0, RM.doorH + fw / 2, 0); door.add(head);
  const hinge = new THREE.Group(); hinge.position.set(-RM.doorW / 2, 0, 0); door.add(hinge);
  const leaf = part(box(RM.doorW, RM.doorH, 0.05), leafC, { outline: OL }); leaf.position.set(RM.doorW / 2, RM.doorH / 2, 0); hinge.add(leaf);
  const knob = part(rbox(0.16, 0.035, 0.07, 0.015, 2), dark, { outline: false }); knob.position.set(RM.doorW - 0.13, 1.02, 0.06); hinge.add(knob);
  // what lies behind the door when it opens: the dark of a school corridor
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(RM.doorW, RM.doorH), new THREE.MeshBasicMaterial({ color: '#232744', fog: false })); beyond.position.set(0, RM.doorH / 2, -0.07); door.add(beyond);
  // the schedule: text(g, w, h) may redraw it (the last scene adds a signature)
  const sheetC = document.createElement('canvas'); sheetC.width = 720; sheetC.height = 960; const sheetT = new THREE.CanvasTexture(sheetC); sheetT.colorSpace = THREE.SRGBColorSpace; sheetT.anisotropy = 16;
  const drawSheet = (extra = null) => {
    const g = sheetC.getContext('2d'), w = 720, h = 960; g.fillStyle = '#FFFDF6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1B1A2A'; g.lineWidth = 8; g.strokeRect(22, 22, w - 44, h - 44);
    g.fillStyle = '#22386E'; g.fillRect(22, 22, w - 44, 150); g.fillStyle = '#F2B92E'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '64px Graduate'; g.fillText('THE ROOM', w / 2, 78); g.fillStyle = '#FFFDF6'; g.font = '34px Graduate'; g.fillText('HARBOR HILL ACADEMY', w / 2, 136);
    g.fillStyle = '#1B1A2A'; g.font = '50px Elite'; g.fillText('SCHEDULE', w / 2, 248); g.fillRect(150, 286, w - 300, 5);
    g.font = '132px Anton'; g.fillText('1,000', w / 2, 400); g.font = '54px Elite'; g.fillText('students.', w / 2, 500);
    g.font = '70px Anton'; g.fillText('ONE HOUR EACH.', w / 2, 630);
    g.font = '40px Elite'; g.fillText('9:00  -  10:00', w / 2, 730); g.fillStyle = '#B8322A'; g.font = '36px Elite'; g.fillText('Every school day.', w / 2, 800);
    if (extra) extra(g, w, h);
    sheetT.needsUpdate = true;
  };
  drawSheet();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshBasicMaterial({ map: sheetT, fog: true })); sheet.position.set(RM.doorW / 2, 1.5, 0.03); hinge.add(sheet);
  const WHITE = new THREE.Color(RM.white), EVE = new THREE.Color(RM.evening), _c = new THREE.Color();
  return {
    scene, keyDir, sun: { key, hemi, focus }, focus, door, hinge, leaf, sheet, drawSheet, floor, RM,
    // o.door: 0 shut .. 1 open; o.dim: 0 the white of the day .. 1 the Room after hours (warmer, dimmer); o.noDoor: hide the door
    update(t, camera, o = {}) {
      hinge.rotation.y = -1.9 * clamp(o.door ?? 0); door.visible = !o.noDoor;
      const d = clamp(o.dim ?? 0); _c.copy(WHITE).lerp(EVE, d); scene.background.copy(_c); scene.fog.color.copy(_c); floorM.color.copy(_c); shadowM.opacity = lerp(0.2, 0.3, d);
    },
  };
}
