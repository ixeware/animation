// Stage: one renderer, one camera, one post chain for every location. A location is its own THREE.Scene with its
// lights and fog; a shot picks one with use(), poses the cast in it and returns the post settings for the frame.
import * as THREE from 'three';
import { W, H } from './util.js';
import { U } from './toon.js';
import { Post } from './post.js';

export function makeStage() {
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let _post = null; const post = () => _post || (_post = new Post(renderer, W, H));      // built on first use: the drawn look (engine/mk/stage.js) has its own chain
  const NEAR = 0.05, camera = new THREE.PerspectiveCamera(35, W / H, NEAR, 500);
  let active = null;
  // frame check (see main.js): the same frame with another near plane, or shifted by part of a pixel
  const check = { nearK: 1, jitter: null };

  // call at the start of a shot, before the cast is posed: drawn faces are shaded by hand for this key light
  // a location with roomLight lets the sun onto its room surfaces only through loc.windows (toonMat room: true)
  function use(loc) {
    active = loc; U.keyDir.copy(loc.keyDir);
    const w = loc.roomLight && loc.windows ? loc.windows.slice(0, 12) : [];
    w.forEach((x, i) => { U.uWc.value[i].set(...x.c, x.cols || 1); U.uWu.value[i].set(...x.u, x.rows || 1); U.uWv.value[i].set(...x.v, 0); });
    U.uNW.value = w.length; U.uRoomFill.value = w.length ? (loc.roomFill ?? 1.6) : 1;
    return loc;
  }

  function render(p = {}) {
    const scene = p.scene || active.scene;
    camera.near = (p.near ?? NEAR) * check.nearK;          // a wide shot with nothing close may ask for a farther near plane (depth precision)
    if (check.jitter) camera.setViewOffset(W, H, check.jitter[0], check.jitter[1], W, H); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const fog = scene.fog;
    if (fog) U.uInkFog.value.set(fog.color.r, fog.color.g, fog.color.b, fog.density); else U.uInkFog.value.set(0, 0, 0, 0);
    U.uTime.value = p.time ?? 0;
    if (p.ink) p = { ...p, ink: { ...p.ink, fog: U.uInkFog.value } };      // the ink line fades into the haze like the ink hulls did
    // a location with windows (loc.windows, loc.shaftDir or its key light) gets sun shafts where the shot asks for p.shaft
    post().render(scene, camera, active && active.windows ? { win: active.windows, sunDir: active.shaftDir || active.keyDir, ...p } : p);
  }
  return { glc, renderer, get post() { return post(); }, camera, use, render, check, get loc() { return active; }, get scene() { return active && active.scene; } };
}

// camera helper shared by the shots
const _DEG = Math.PI / 180;
export function look(cam, pos, tgt, fov, roll = 0) {
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = fov; cam.lookAt(tgt);
  if (roll) cam.rotateZ(roll * _DEG);
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
}
// world point -> pixel
export function project(v, cam) { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; }
