// extra look-development views: the street and the van from the cameras the hook will use
import * as THREE from 'three';
import { look } from '../engine/stage.js';
import { DEG } from '../engine/util.js';

export async function setup(who, S, scene0, q) {
  if (who === 'cast') return cast(S, scene0, q);
  if (who === 'laundry') return laundry(S, q);
  const { makeStreet, ST } = await import('./street.js');
  const { makeVan } = await import('./van.js');
  const { makeTheo, THEO, POSE } = await import('./theo.js');
  const st = makeStreet(), van = makeVan(), th = makeTheo();
  st.scene.add(van.root, th.fig.root);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const views = [
    [V(-3.5, 1.5, 1.2), V(0.2, 1.7, 6.7), 40, [0, 5]],            // 0 Theo at the storefront
    [V(6, 1.6, 4.4), V(24, 1.2, -2.5), 30, [12, 0]],              // 1 from Theo's side to the crossing
    [V(30, 0.55, -1.9), V(52, 1.1, -1.9), 22, [40, -1]],          // 2 low, the van coming
    [V(24, 15, -0.2), V(24.2, 0, -0.6), 36, [24, 0]],             // 3 top-down crossing
    [V(25.2, 0.25, -3.0), V(-0.6, 1.2, 5.5), 24, [10, 2]],        // 4 from the ground at Dev towards Theo
    [V(14, 1.5, 2.5), V(26.3, 1.4, -4.6), 16, [26, -4]],          // 5 Brick's corner
    [V(-12, 2.2, -2.5), V(2, 3.2, 6.7), 34, [0, 5]],              // 6 laundromat wide
    [V(45, 3.5, 2.5), V(20, 1.0, -1.0), 30, [24, 0]],             // 7 looking back down the street
  ];
  const night = q.get('night') === '1';
  return t => {
    S.use(st); st.setMood(night);
    const k = Math.min(views.length - 1, Math.floor(t)), [p, tg, fov, foc] = views[k];
    st.focus(foc[0], foc[1]);
    const vx = 44 - (t % 1) * 14;
    van.root.position.set(k === 3 ? 31 : vx, 0, ST.vanZ); van.root.rotation.y = -Math.PI / 2; van.update(t, { dist: -vx, speed: 14 });
    th.fig.root.position.set(...ST.theo); th.fig.root.rotation.y = 100 * DEG; th.setFace(THEO.dread); th.fig.pose(POSE.stand); th.update(t, { shade: night ? 0.6 : 0.85 });
    look(S.camera, p, tg, fov);
    st.update(t, S.camera, {});
    return { blur: 0, bloom: [0.4, 0.65, 0.9], exposure: 1.0, vig: 0.3, sat: 1.08 };
  };
}

// the cast in a row, then each one close and at work
async function cast(S, scene, q) {
  const { makeTheo, THEO, POSE } = await import('./theo.js');
  const P = await import('./people.js');
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const th = makeTheo(), dev = P.makeDev(), br = P.makeBrick(), mia = P.makeMia();
  const b1 = P.makeBurrito(), b2 = P.makeBurrito('THEO (sorry)');
  b1.position.set(0.045, 0.066, 0.047); dev.fig.handR.add(b1);
  b2.position.set(-0.045, 0.066, 0.047); b2.rotation.set(-1.9, 0, Math.PI); dev.fig.handL.add(b2);
  const all = [[mia, -1.35], [th, -0.45], [dev, 0.45], [br, 1.45]];
  for (const [p, x] of all) { p.fig.root.position.set(x, 0, 0); scene.add(p.fig.root); }
  const hold = d => { const y = d.hipH + d.spine - 0.02, c = [0.5, 0.74, 0.76, 0.78, 0.8]; return { ...P.standPose(d), handL: [0.15, y, 0.25], handR: [-0.15, y + 0.03, 0.25], elbowL: [0.9, -0.7, -0.3], elbowR: [-0.9, -0.7, -0.3], fingersL: [-0.3, 0.12, 1], fingersR: [0.3, 0.12, 1], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], curlL: c, curlR: c }; };
  return t => {
    const k = Math.floor(t), turn = k === 7 ? 150 : k === 8 ? 90 : 0;
    for (const [p, x] of all) p.fig.root.rotation.y = turn * DEG;
    th.setFace(THEO.neutral); th.fig.pose(POSE.stand); th.update(t, {});
    dev.setFace(k === 2 ? P.DEV.hum : k === 9 ? P.DEV.look : P.DEV.happy); dev.fig.pose(k === 9 ? P.walkPose(dev.fig.dim, (t % 1)) : hold(dev.fig.dim)); dev.update(t, {});
    br.setFace(k === 3 ? P.BRICK.grin : k === 4 ? P.BRICK.fear : P.BRICK.bored); br.fig.pose(P.standPose(br.fig.dim, { armOut: 0.07 })); br.update(t, {});
    mia.setFace(k === 6 ? P.MIA.ask : P.MIA.calm); mia.fig.pose({ ...P.standPose(mia.fig.dim), handR: [-0.1, 0.98, 0.17], elbowR: [-0.9, -0.5, -0.3], fingersR: [0.3, 0.9, 0.2], palmR: [0.3, 0, 1], curlR: 0.7 }); mia.update(t, {});
    const head = (p, x) => V(x, p.fig.J.headC.y, 0);
    if (k === 0 || k === 7 || k === 8) look(S.camera, V(0.1, 1.05, 6.6), V(0.05, 0.92, 0), 30);
    else if (k === 1) look(S.camera, V(0.75, 1.45, 1.5), head(dev, 0.45), 24);
    else if (k === 2 || k === 9) look(S.camera, V(0.9, 1.2, 2.6), V(0.45, 1.0, 0), 30);
    else if (k === 3 || k === 4) look(S.camera, V(1.15, 1.62, 1.6), head(br, 1.45), 24);
    else if (k === 5) look(S.camera, V(-1.6, 1.3, 1.5), head(mia, -1.35), 24);
    else look(S.camera, V(-1.1, 1.1, 2.6), V(-1.35, 0.9, 0), 30);
    return null;
  };
}

// the laundromat from the cameras scene I will use.  --q who=laundry  t = 0..7 lights on, 8..11 closing / off with dryer 7 lit
async function laundry(S, q) {
  const { makeLaundromat, LM } = await import('./laundromat.js');
  const lm = makeLaundromat(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const extra = q.get('dog') === '1' ? (await import('./biscuit.js')).makeBiscuit() : null;
  if (extra) { extra.root.position.set(LM.dryerX(6), LM.top, -2.78); lm.scene.add(extra.root); }
  const views = [
    [V(-4.6, 1.7, 2.7), V(1.2, 0.9, -2.6), 44],          // 0 wide from the window corner
    [V(-3.4, 0.8, -1.2), V(1.5, 0.75, -2.5), 34],        // 1 along the dryers
    [V(-1.6, 1.5, -1.3), V(-1.6, 0.95, 0.6), 40],        // 2 the folding table, towards the window
    [V(3.5, 0.75, 1.0), V(5.2, 0.7, 1.3), 34],           // 3 TV and console
    [V(LM.dryerX(7) - 0.25, 0.72, -1.45), V(LM.dryerX(7), 0.66, -2.4), 30],   // 4 the note on No. 7
    [V(4.6, 1.3, -0.4), V(5.5, 1.26, -1.05), 24],        // 5 switch and stairs door
    [V(LM.dryerX(6) - 0.35, 1.5, -1.75), V(LM.dryerX(6) + 0.08, 1.3, -2.78), 30],   // 6 on top of No. 6
    [V(LM.dryerX(6) + 0.75, 1.36, -2.2), V(LM.dryerX(6) + 0.3, 1.3, -2.76), 24],      // 7 his face
    [V(-4.6, 1.7, 2.7), V(1.2, 0.9, -2.6), 44],          // 8 closing
    [V(-4.6, 1.7, 2.7), V(1.2, 0.9, -2.6), 44],          // 9 off, No. 7 lit
    [V(0.4, 1.0, -0.6), V(LM.dryerX(7), 0.7, -2.4), 34], // 10 off, close on No. 7
    [V(2.2, 1.3, 2.6), V(5.0, 0.9, 0.6), 40],            // 11 off, TV corner
  ];
  return t => {
    const k = Math.min(views.length - 1, Math.floor(t)), [p, tg, fov] = views[k];
    S.use(lm); lm.setLights(k < 8 ? 'on' : k === 8 ? 'dim' : 'off');
    lm.towel.position.copy(lm.stackTop(3));
    if (extra) extra.update(t, { eye: k >= 9 || k === 7 ? 1 : 0, ear: k === 6 ? 1 : 0 });
    look(S.camera, p, tg, fov); lm.update(t, S.camera, { d7: k >= 9 ? 1 : 0 });
    return { blur: 0, bloom: [0.4, 0.65, 0.9], exposure: 1, vig: 0.3, time: t };
  };
}
