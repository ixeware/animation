// Not in the film: the photographs of the challengers. --q part=faces, one person a second; episodes/asleep/make_photos.py turns the stills into assets/photos.jpg
import { put, aim } from '../../engine/mk/act.js';
import { MV, EX, fit } from '../../engine/mk/moves.js';
import { SIM } from './kit.js';
export const MEN = [
  ['c8', -22, 'guard', ['nose', 'head'], 'stern'], ['c2', 20, 'stand', ['neck'], 'sad'], ['c4', -16, 'stand', ['head'], 'uneasy'], ['c7', 24, 'guard', ['nose'], 'rage'], ['c1', -26, 'stand', ['neck', 'head'], 'bored'], ['c9', 14, 'guard', ['nose', 'neck'], 'pain'],
  ['c5', -18, 'stand', ['head', 'nose'], 'stern'], ['c3', 22, 'stand', ['nose'], 'sad'], ['c6', -20, 'guard', ['head'], 'smug'], ['c10', 18, 'stand', ['neck', 'nose'], 'winded'], ['c2', -24, 'guard', ['head', 'nose'], 'rage'], ['c4', 26, 'guard', ['nose', 'neck'], 'stern'],
  ['c8', 18, 'stand', ['neck', 'head', 'nose'], 'dread'], ['c7', -14, 'stand', ['head'], 'bored'], ['c9', -28, 'stand', ['head'], 'uneasy'], ['c5', 24, 'guard', ['nose'], 'fury'], ['c1', 16, 'guard', ['nose'], 'stern'], ['c3', -20, 'guard', ['head', 'neck'], 'pain'],
  ['c10', -22, 'guard', ['head', 'nose'], 'stern'], ['c6', 24, 'stand', ['neck'], 'shut'], ['c2', 4, 'stand', ['nose', 'neck'], 'stun'], ['c5', -4, 'stand', ['neck'], 'sad'], ['c9', 6, 'guard', ['head', 'nose'], 'smug'], ['c4', -6, 'stand', ['head', 'nose', 'neck'], 'asleep']];
export default async K => {
  const VO = await K.place('void'), cam = K.cam, E = []; for (const [i, [body, , , hurt]] of MEN.entries()) E.push(await K.cast('neighbour', { body, outfit: [['#C8553C', '#C8553C', '#F0E6D8', '#3E4A6E'], ['#5E6E8E', '#3E4A6E', '#E9E3EE', '#2E3650'], ['#E6DCCB', '#8C4A56', '#5A4658', '#3B2F46']][i % 3], hurt, el: 40 + (i * 7) % 12, tilt: 10 + (i * 11) % 22, roll: -16 + (i * 13) % 32 }, 'man' + i));
  // the sleeper in Noon's eye: --q part=faces,sleeper=1
  if (K.q.has('sleeper')) { const P = await K.place('home'), { TS } = await import('../../engine/mk/bed.js'); K.in('home'); K.shot('sleeper', 1, c => { P.light('night', { lit: '#C4C2F4' }); P.bed(c, TS.back, {}); P.M.root.scale.setScalar(1.13); P.M.root.userData.cheat = 1; P.M.apply(c.t); P.B.apply(); P.M.root.visible = false; const T = E[0]; P.on(T); P.B.lie(T, fit(T)({ ...TS.back, head: [6, -8, 0] })); T.F.set({ ...EX.asleep, gaze: [0, 0] }); T.apply(c.t); P.sun(-0.4, 0.6, 0, 1.8); cam.up.set(1, 0, 0); aim(cam, [-0.2, 2.5, 0.02, -0.2, 0.6, 0, 42, 0], undefined, 0, { sway: 0 }); return { blur: 0, focus: 2, glow: null, vig: null }; }, { sim: false }); return; }
  K.in('void');
  MEN.forEach(([, yaw, pose, , face], i) => K.shot('man' + i, 1, c => {
    K.M.light({ key: [yaw > 0 ? -0.6 : 0.6, 0.75, 0.6], lit: '#FFFFFF', shade: '#8E86A0' }); const T = E[i]; VO.on(T); put(T, { x: 0, z: 0, yaw }, fit(T)(pose === 'guard' ? { ...MV.guard, head: [2, -yaw * 0.5, (i % 5 - 2) * 2] } : { ...MV.stand, head: [i % 3 * 3, -yaw * 0.4, (i % 5 - 2) * 3] })); T.F.set({ gaze: [0, 0], ...(EX[face] || EX.stern) }); T.apply(c.t); const h = T.at('head');
    aim(cam, [0, h.y + 0.02, 2.3, h.x * 0.6, h.y - 0.05, 0, 18.5, 0], undefined, 0, { sway: 0 }); if (!SIM.dry) { cam.updateMatrixWorld(true); T.h.root.updateMatrixWorld(true); console.log('[log] man ' + i + ' ' + ['L', 'R'].map(S => K.px(T.F.eye[S].m.getWorldPosition(K.V())).slice(0, 2).map(Math.round).join(' ')).join(' ')); } return { bg: '#D9D2CC', glow: null, vig: null, blur: 0 };
  }));
};
