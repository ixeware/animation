// The girls who carried the hammer before the eighth: her own model in other hair, other cloth and another skin, one photograph a year (assets/girl_0 ... girl_6). Always dressed.
//   node render.mjs --ep asleep --q part=girls --stills 0.5,1.5,2.5,3.5,4.5,5.5,6.5 --dir girls      then  python3 episodes/asleep/make_reflect.py girls
import { actors, V, aim, EX, THREE } from './kit.js';
import { makeEight } from '../../engine/mk/cast/clock.js';
import { fix } from '../../engine/mk/tailor.js';
import { piece, sph, bow, glasses, GOLD } from '../../engine/mk/gear.js';

const band = (T, K, col, e0 = 8) => { const L = [], G = new THREE.Group(), j = T.J('head'); for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) { const e = s < 0 ? e0 + (90 - e0) * i / 8 : 90 - (90 - e0) * i / 8, h = K.hit(s * 84, Math.min(e, 88)); if (s > 0 && i === 0) continue; L.push(h.p.clone().addScaledVector(h.n || h.p.clone().sub(V(0, T.F.y ?? h.p.y, 0)).normalize(), 0.026)); } piece(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L.map(p => p.clone().sub(j))), 60, 0.0085, 10), col, { w: 0.0026, max: 9 }); fix(T, 'head', G, j.clone()); };
const ball = (T, K, az, el, r, col, out) => { const G = new THREE.Group(), h = K.hit(az, el), d = K.dir(az, el); piece(G, sph(r, [0, 0, 0], [1, 0.94, 1], 22), col, { w: 0.003, max: 10, dye: 'float l = pen( fract( atan( R.y, R.x ) * 1.6 + length( R ) * 14.0 ) - 0.5, 0.05 ); base = mix( base, own, l * 0.8 );' }); fix(T, 'head', G, h.p.clone().addScaledVector(d, out)); };
const LOOKS = [
  { C: { skin: '#F4D0B2', shade: '#BE8C78' }, H: ['#7A4430', '#472630'], hi: '#B4785A', brow: '#5A3228', D: ['#8E3044', '#541C38'], bg: '#B9C7A8', long: 0.1, deco: (T, K) => band(T, K, GOLD) },
  { C: { skin: '#96603F', shade: '#5E3630', line: '#5A3228' }, H: ['#2E222C', '#17111B'], hi: '#5C4858', D: ['#E0A63A', '#9C653A'], bg: '#D9B98A', deco: (T, K) => { for (const s of [-1, 1]) ball(T, K, s * 128, 52, 0.05, ['#2E222C', '#17111B'], 0.052); } },
  { C: { skin: '#F8D5BE', shade: '#C79482' }, H: ['#C9652F', '#8C3C30'], hi: '#F2A06A', brow: '#8C4A2C', D: ['#3F7A70', '#264A58'], bg: '#A8B9CC', long: 0.045, face: { iris: '#4F7A5A' } },
  { C: { skin: '#FAE0CE', shade: '#CBA092' }, H: ['#EBC870', '#B88C52'], hi: '#FFF0B8', brow: '#A87C48', D: ['#4F70A0', '#2F446E'], bg: '#D8A79A', long: 0.17, face: { iris: '#4F7AA8' }, deco: (T, K) => { const G = new THREE.Group(); G.add(bow({ k: 0.95, col: ['#D8483E', '#8A2440'] })); const h = K.hit(38, 66), d = K.dir(38, 66); fix(T, 'head', G, h.p.clone().addScaledVector(d, 0.036), d); } },
  { C: { skin: '#CC9168', shade: '#8A5743' }, H: ['#2C2028', '#160F18'], hi: '#5E4652', D: ['#C8553C', '#7E3038'], bg: '#B8A8CC', long: 0.2 },
  { C: { skin: '#F2CBA8', shade: '#BB866C' }, H: ['#96643E', '#5C3A34'], hi: '#CE9A66', brow: '#6E4830', D: ['#8E6AA8', '#573E74'], bg: '#C9C08A', long: 0.02, deco: (T, K) => { void K; const g = glasses({ k: 1.12, w: 0.031, r: 0.0235, arms: 0.1 }), L = T.F.L; fix(T, 'head', g, V(0, L.ey - 0.001, L.nbase.p.z - 0.004)); } },
  { C: { skin: '#AE744F', shade: '#734638', line: '#6E4434' }, H: ['#1E1722', '#0F0B14'], hi: '#4A3A50', D: ['#EFE6D4', '#A99CB4'], bg: '#9CC0B8', deco: (T, K) => { for (const s of [-1, 1]) ball(T, K, s * 100, 22, 0.062, ['#1E1722', '#0F0B14'], 0.06); band(T, K, ['#D8483E', '#8A2440'], 20); } },
];

export default async K => {
  const VO = await K.place('void'), AV = actors(K, VO), cam = K.cam, G = []; for (const q of LOOKS) G.push(await makeEight(q));
  LOOKS.forEach((q, i) => K.shot('girl' + i, 1, c => {
    const T = G[i]; VO.on(T); K.M.light({ key: [-0.42, 0.55, 0.72], lit: '#FFFFFF', shade: '#9C8CC0', rim: 0, fog: 0, bg: q.bg }); T.wield({ near: 'R', end: 0.3, face: [0, 0, 1] }); AV.show(c, T, { x: 0, z: 0, yaw: 10 - 3 * i }, T.stand, { ...EX.stern, browIn: 0.6 }); const h = T.at('head'); K.M.sun({ center: [h.x, h.y - 0.1, h.z], size: 0.8 }); const p = [h.x - 0.05, h.y + 0.1, h.z + 1.9, h.x - 0.05, h.y + 0.11, h.z, 28, 0]; aim(cam, p, p, 0, { sway: 0 });
    return { scene: K.worlds.void.scene, bg: q.bg, glow: null, vig: null, blur: 0 };
  }, { w: 'void', sim: false }));
};
