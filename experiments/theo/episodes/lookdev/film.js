// Look development: turn the cast around under a plain light.  node render.mjs --ep lookdev --stills 0,1,2 --q who=theo
import * as THREE from 'three';
import { toonMat, part } from '../../engine/toon.js';
import { look } from '../../engine/stage.js';
import { lerpE } from '../../engine/faces.js';
import { DEG } from '../../engine/util.js';

export async function build(S, timing, q) {
  const who = q.get('who') || 'theo';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(q.get('bg') || '#8E9AB8');
  const hemi = new THREE.HemisphereLight('#DCE6FF', '#56506A', 1.5); scene.add(hemi);
  const key = new THREE.DirectionalLight('#FFF2DC', 2.6); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key);
  const floor = part(new THREE.PlaneGeometry(40, 40), toonMat({ color: '#7D88A6', bands: [-1, -1, 1] }), { outline: false }); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const loc = { scene, keyDir: key.position.clone().normalize() };
  let actor, frameFn;
  if (who === 'theo') {
    const { makeTheo, makeGhost, THEO, POSE, runPose } = await import('../../world/theo.js');
    const th = makeTheo({ hair: q.get('hair') || 'spiky' }); scene.add(th.fig.root);
    const gh = makeGhost(); scene.add(gh.fig.root);
    const faces = ['neutral', 'sleepy', 'yawn', 'deadpan', 'skeptic', 'curious', 'smirk', 'dread', 'resolve', 'scream'];
    frameFn = t => {
      const k = Math.floor(t);
      gh.setAlpha(0);
      th.fig.root.rotation.y = 0; th.fig.root.position.set(0, 0, 0);
      if (k < 4) {   // turnaround
        th.fig.root.rotation.y = [0, 40, 90, 180][k] * DEG; th.setFace(THEO.neutral); th.fig.pose(POSE.stand); th.update(t, {});
        look(S.camera, new THREE.Vector3(0, 1.0, 4.6), new THREE.Vector3(0, 0.85, 0), 28);
      } else if (k < 14) {   // faces
        th.fig.root.rotation.y = (k % 2 ? 18 : -14) * DEG; th.setFace(THEO[faces[k - 4]]); th.fig.pose({ ...POSE.stand, head: [k === 6 ? -14 : 0, 0, 0] }); th.update(t, {});
        look(S.camera, new THREE.Vector3(0, 1.42, 1.5), new THREE.Vector3(0, 1.38, 0), 24);
      } else {   // run cycle + ghost
        const ph = (t - 14) * 1.0;
        th.fig.root.rotation.y = 70 * DEG; th.setFace(THEO.resolve); th.fig.pose(runPose(ph % 1)); th.update(t, { wind: 0.5 });
        gh.fig.root.position.set(-0.9, 0, 0.2); gh.fig.root.rotation.y = 70 * DEG; gh.fig.pose(runPose((ph + 0.3) % 1)); gh.setAlpha(0.6);
        look(S.camera, new THREE.Vector3(0, 1.0, 5.2), new THREE.Vector3(-0.3, 0.85, 0), 28);
      }
    };
  } else {
    const mod = await import('../../world/lookdev_extra.js');
    frameFn = await mod.setup(who, S, scene, q);
  }
  return {
    duration: 30, cues: [], shots: [],
    frame(t) { S.use(loc); const p = frameFn(t); return { post: p || { blur: 0, bloom: [0.2, 0.6, 0.95], exposure: 1, vig: 0.15 } }; },
  };
}
