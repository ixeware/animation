// How the pictures of the far crowd are laid out: shared by episodes/crowdatlas (draws the sheets), tools/atlas.mjs + tools/atlas.py (cut and pack them) and spectators.js.
// Every person of looks.js in every row of FEELS from eight sides: level with him from the front, half left, left, half behind, behind (128 pixels for a metre), and from
// 60 degrees above from the front, the left, behind (64). Two pictures of each: the plain colours with the pen lines, and which way every spot faces, so that the light of
// the scene can be put on them later (x, y of the normal; blue: 0 where the light from above is kept off by the body itself).
export const VIEWS = [[0, 0], [45, 0], [90, 0], [135, 0], [180, 0], [0, 60], [90, 60], [180, 60]];      // turn (to his left), height, degrees
export const PX = el => (el ? 64 : 128);
export const OVER = el => (el ? 2 : 1.5);      // drawn so much larger
export const CELL = el => (el ? [1.5, 2.4, 0.68] : [1.42, 2.56, 0.1]);      // width, height, where the feet are above the lower edge (m)
// the sheets of one person: [height, [row, view], ...]; so many cells in a line
export const GRID = el => { const [w, h] = CELL(el), k = PX(el) * OVER(el); return [Math.floor(1920 / (w * k)), Math.floor(1080 / (h * k))]; };
export const SHEETS = (() => { const L = []; for (const el of [0, 60]) { const [a, b] = GRID(el), c = []; for (let row = 0; row < 8; row++) VIEWS.forEach((v, i) => { if (v[1] === el) c.push([row, i]); }); for (let i = 0; i < c.length; i += a * b) L.push([el, ...c.slice(i, i + a * b)]); } return L; })();
