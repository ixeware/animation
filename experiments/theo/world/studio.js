// An empty studio for the drawn inserts: one flat background colour (the drawn mode of engine/post.js keeps paper wherever
// it shows), sky light and a key light without shadows. studio.look(bg, keyDir) before the cast is posed.
import * as THREE from 'three';

export function makeStudio() {
  const scene = new THREE.Scene(), bg = new THREE.Color('#BFD8EE'); scene.background = bg;
  const keyDir = new THREE.Vector3(0.5, 0.7, 0.6).normalize();
  const hemi = new THREE.HemisphereLight('#E6EAFF', '#E9CFB2', 1.15), key = new THREE.DirectionalLight('#FFF0DA', 2.1);
  scene.add(hemi, key, key.target);
  const extras = new THREE.Group(); scene.add(extras);      // props of one insert: look() hides them, the insert shows its own
  const place = () => { key.position.copy(keyDir).multiplyScalar(12); key.target.position.set(0, 0, 0); key.updateMatrixWorld(); key.target.updateMatrixWorld(); };
  place();
  return {
    scene, keyDir, bg, extras,
    look(color, dir = null) { bg.set(color); if (dir) { keyDir.set(...dir).normalize(); place(); } for (const o of extras.children) o.visible = false; },
    focus() {}, update() {},
  };
}
