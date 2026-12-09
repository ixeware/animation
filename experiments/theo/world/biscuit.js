// Biscuit: June's old beagle, asleep on whatever is warm. Lies along +x (nose at +x), the camera side is +z.
import * as THREE from 'three';
import { toonMat, part } from '../engine/toon.js';
import { ellipsoid, rbox, tube, bez, cyl } from '../engine/geo.js';
import { colorize } from './parts.js';
import { DEG, TAU, clamp, lerp, noise1 } from '../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WHITE = '#F3EDE0', TAN = '#C8894C', TAN_D = '#A86C38', SADDLE = '#3A2A28', GREY = '#DDD6CA', NOSE = '#1E1418';

export function makeBiscuit() {
  const root = new THREE.Group();
  const OL = { w: 0.006, min: 1.2, max: 3.4 }, OLT = { w: 0.004, min: 1, max: 2.6 };
  const fur = toonMat({ vertexColors: true, rim: 0.22, rimColor: '#FFF1DC', bands: [-0.25, 0.2, 0.7] });
  const flat = c => toonMat({ color: c, rim: 0.2, rimColor: '#FFF1DC', bands: [-0.25, 0.2, 0.7] });
  const towel = part(rbox(0.66, 0.035, 0.46, 0.016), toonMat({ color: '#6DB3AD', rim: 0.1, bands: [-0.25, 0.25, 0.75] }), { outline: OLT }); towel.position.set(0.03, 0.018, 0.0); towel.rotation.y = 0.05; root.add(towel);
  const B = new THREE.Group(); B.position.y = 0.034; root.add(B);

  // body: a warm loaf. Saddle on the back, white underneath and at the chest
  const bodyG = colorize(ellipsoid(0.255, 0.118, 0.155, 30, 20), (x, y, z) => (x > 0.15 - y * 0.2 ? WHITE : y < -0.045 ? WHITE : y > 0.035 - Math.abs(z) * 0.25 && x < 0.1 ? SADDLE : TAN));
  const body = part(bodyG, fur, { outline: OL }); body.position.set(-0.06, 0.112, 0); B.add(body);
  const chest = part(colorize(ellipsoid(0.1, 0.092, 0.112, 20, 14), (x, y) => (y > 0.03 && x < 0.02 ? TAN : WHITE)), fur, { outline: OL }); chest.position.set(0.15, 0.1, 0.0); B.add(chest);
  const haunch = part(colorize(ellipsoid(0.115, 0.09, 0.075, 20, 14), (x, y) => (y > 0.03 ? SADDLE : TAN)), fur, { outline: OL }); haunch.position.set(-0.19, 0.088, 0.105); haunch.rotation.z = -0.2; B.add(haunch);
  const leg = (pts, r) => part(tube(pts, r, { seg: 10 }), flat(WHITE), { outline: OL });
  B.add(leg([V(-0.2, 0.04, 0.15), V(-0.1, 0.03, 0.185), V(-0.02, 0.028, 0.18)], [0.036, 0.03, 0.03]));       // hind paw
  for (const s of [1, -1]) B.add(leg([V(0.14, 0.05, s * 0.07), V(0.26, 0.034, s * 0.066), V(0.36, 0.03, s * 0.06)], [0.04, 0.032, 0.033]));
  // tail, wrapped forward along his side, with the white tip every beagle has
  const tail = new THREE.Group(); tail.position.set(-0.29, 0.09, 0.02); B.add(tail);
  const tp = [V(0, 0, 0), V(-0.07, -0.035, 0.07), V(-0.03, -0.06, 0.16), V(0.07, -0.064, 0.2)];
  tail.add(part(tube(tp, [0.024, 0.021, 0.018, 0.016], { seg: 8, cap: [true, false] }), flat(SADDLE), { outline: OL }));
  tail.add(part(tube([tp[3], V(0.12, -0.064, 0.212), V(0.16, -0.062, 0.215)], [0.016, 0.014, 0.008], { seg: 8 }), flat(WHITE), { outline: OL }));
  // collar and tag
  const collar = part(new THREE.TorusGeometry(0.088, 0.0095, 8, 24), flat('#C7382E'), { outline: OLT }); collar.position.set(0.21, 0.105, 0); collar.rotation.set(0, Math.PI / 2, 0); collar.scale.set(1.15, 0.98, 1); B.add(collar);
  const tag = part(cyl(0.017, 0.017, 0.005, 12), toonMat({ color: '#E9B23C', spec: 0.6, specSize: 0.8 }), { outline: OLT }); tag.rotation.x = Math.PI / 2; tag.position.set(0.225, 0.03, 0.085); B.add(tag);

  // head on the paws, cheek down, turned a little to the room
  const head = new THREE.Group(); head.position.set(0.3, 0.108, 0.012); head.rotation.set(0.2, -0.42, -0.1); B.add(head);
  const skull = part(colorize(ellipsoid(0.088, 0.078, 0.083, 24, 18), (x, y, z) => (Math.abs(z) < 0.022 + x * 0.25 && x > -0.02 ? WHITE : TAN)), fur, { outline: OL }); head.add(skull);
  const muzzle = part(colorize(ellipsoid(0.068, 0.046, 0.055, 20, 14), (x, y) => (y > 0.02 && x < 0.0 ? WHITE : GREY)), fur, { outline: OL }); muzzle.position.set(0.085, -0.024, 0); head.add(muzzle);
  const jowl = part(ellipsoid(0.05, 0.03, 0.058, 16, 10), flat(GREY), { outline: OL }); jowl.position.set(0.075, -0.05, 0); head.add(jowl);
  const nose = part(ellipsoid(0.022, 0.017, 0.025, 14, 10), toonMat({ color: NOSE, spec: 0.35, specSize: 0.965 }), { outline: false }); nose.position.set(0.148, -0.008, 0); head.add(nose);
  // brows: an old dog's are grey
  for (const s of [1, -1]) { const b = part(ellipsoid(0.02, 0.01, 0.014, 10, 8), flat(GREY), { outline: false }); b.position.set(0.058, 0.047, s * 0.046); b.rotation.set(0, -s * 0.5, -0.2); head.add(b); }
  // ears: long, soft, pivoting where they join the skull
  const earG = colorize(ellipsoid(0.056, 0.1, 0.017, 16, 12), (x, y) => (y < -0.04 ? TAN_D : TAN)); earG.translate(0, -0.088, 0);
  const ears = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(-0.025, 0.04, s * 0.074); p.rotation.set(-s * 0.75, 0, 0.15); p.add(part(earG, fur, { outline: OL })); head.add(p); return p; });
  // eyes: the far one stays shut; the near one can open
  const eyes = [1, -1].map(s => {
    const e = new THREE.Group(); e.position.set(0.053, 0.021, s * 0.062); e.rotation.y = s * -1.02; head.add(e);
    const ball = new THREE.Mesh(ellipsoid(0.0165, 0.0165, 0.006, 14, 10), new THREE.MeshBasicMaterial({ color: '#1C1216' })); e.add(ball);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0105, 14), new THREE.MeshBasicMaterial({ color: '#6B3E1E' })); iris.position.z = 0.0062; ball.add(iris);
    const pup = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 12), new THREE.MeshBasicMaterial({ color: '#0C080A' })); pup.position.z = 0.0066; ball.add(pup);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.0034, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); gl.position.set(-0.005, 0.006, 0.007); ball.add(gl);
    const lid = new THREE.Mesh(tube(bez(V(-0.018, 0.001, 0.004), V(0, -0.009, 0.008), V(0.018, 0.002, 0.004), 8), 0.0026, { seg: 5 }), new THREE.MeshBasicMaterial({ color: '#1C1216' })); e.add(lid);
    return { e, ball, lid, gl, iris };
  });

  return {
    root, head, eyes, ears,
    // eye: 0 asleep .. 1 the near eye open; ear: twitch -1..1 of the near ear; look: where the open eye looks (-1..1 along his nose)
    update(t, { eye = 0, ear = 0, look = 0, breathe = 1, glow = null } = {}) {
      const br = Math.sin(t * 1.9) * breathe;
      body.scale.set(1 + 0.012 * br, 1 + 0.045 * br, 1 + 0.03 * br); chest.scale.setScalar(1 + 0.025 * br); haunch.position.y = 0.088 + 0.004 * br;
      head.position.y = 0.108 + 0.003 * br;
      const o = clamp(eye), e = eyes[0];
      e.ball.scale.set(1, Math.max(0.02, o), 1); e.ball.visible = o > 0.03; e.lid.position.y = 0.014 * o; e.lid.scale.y = lerp(1, -0.9, o);       // the lid line lifts into an upper lid
      e.iris.position.x = e.gl.position.x + 0.005 + look * 0.004; e.ball.children[1].position.x = look * 0.004;
      eyes[1].ball.visible = false;
      ears[0].rotation.set(-0.8 - ear * 0.45, 0, 0.2 + ear * 0.3); ears[1].rotation.set(0.75, 0, 0.15);
      tail.rotation.y = 0.04 * Math.sin(t * 0.9);
    },
  };
}
