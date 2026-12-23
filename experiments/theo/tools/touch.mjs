// Finds models that pass through each other, in every frame of an episode on engine/mk, without drawing it (engine/mk/touch.js says how).
//   node tools/touch.mjs --ep asleep [--parts hook,bed] [--shots just,hip] [--pages 4] [--min 0.02] [--every 1] [--raw] [--out build/asleep/touch.json]
// --raw: as the poses are written, without the arms that give way. Prints the worst places: part/shot, frame of the part, who with whom, how deep (cm) and how large that is in the picture (px).
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(HERE, '../..'), REL = path.relative(ROOT, HERE).split(path.sep).join('/');
const args = process.argv.slice(2), opt = (k, d = null) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; }, EP = opt('ep', 'asleep'), MIN = +opt('min', 0.02), EVERY = +opt('every', 1), OUT = opt('out', path.join(HERE, 'build', EP, 'touch.json')), ONLY = opt('shots') ? new Set(opt('shots').split(',')) : null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); }).listen(0), PORT = server.address().port;
const parts = opt('parts') ? opt('parts').split(',') : [...fs.readFileSync(path.join(HERE, 'episodes', EP, 'film.js'), 'utf8').match(/CHAPTERS = \[(.*?)\];/s)[1].matchAll(/\['([\w]+)'/g)].map(m => m[1]), queue = parts.slice(), all = [], t00 = Date.now();
await Promise.all([...Array(Math.min(queue.length, +opt('pages', 4)))].map(async () => {
  for (;;) {
    const part = queue.shift(); if (!part) break; const t0 = Date.now(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-web-security'] });
    try {
      const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => console.error(part, '[pageerror]', e.message)); await p.goto(`http://127.0.0.1:${PORT}/${REL}/index.html?ep=${EP}&part=${part}&draft=2&quiet=1`); await p.waitForFunction('window.READY === true', null, { timeout: 300000 });
      const S = await p.evaluate('window.SHOTS.map(s => ({ n: s.n, name: s.name, t0: s.t0, t1: s.t1 }))'); let n = 0;
      for (const s of S) {
        if (ONLY && !ONLY.has(s.name)) continue;
        const r = await p.evaluate(async ([url, f0, f1, min, every, raw]) => {
          const M = await import(url), { SIM } = await import(url.replace('touch.js', 'soft.js')), best = {}, who = new Map(Object.entries(REEL.who).map(([k, T]) => [T.h || T, k])); SIM.bare = true; SIM.raw = raw;
          for (let f = f0; f < f1; f++) {
            const r = film.frame(f / 30, f); if ((f - f0) % every || !r.post) continue; const cam = REEL.cam, foc = 540 / Math.tan(cam.fov * Math.PI / 360), e = cam.matrixWorldInverse;
            for (const h of M.touching(r.post.scene, { min })) { const v = h.at.clone().applyMatrix4(e); if (v.z > -0.05) continue; const q = REEL.px(h.at), px = h.d * foc / -v.z; if (q[0] < -80 || q[0] > 2000 || q[1] < -80 || q[1] > 1160) continue; const k = [who.get(h.a) || '?' + h.a.asset.name, h.ap, who.get(h.b) || '?' + h.b.asset.name, h.bp].join('|'), o = best[k]; if (o) o.n++; if (!o || o.px < px) best[k] = { px: Math.round(px), cm: +(h.d * 100).toFixed(1), f, x: Math.round(q[0]), y: Math.round(q[1]), n: o ? o.n : 1 }; }
          } SIM.bare = SIM.raw = false; return best;
        }, [`http://127.0.0.1:${PORT}/${REL}/engine/mk/touch.js`, Math.round(s.t0 * 30), Math.round(s.t1 * 30), MIN, EVERY, !!opt('raw')]);
        for (const [k, q] of Object.entries(r)) { const [a, ap, b, bp] = k.split('|'); all.push({ part, shot: s.name, f0: Math.round(s.t0 * 30), f1: Math.round(s.t1 * 30), a, ap, b, bp, ...q }); n++; }
      }
      console.error(part, S.length, 'shots,', n, 'places,', ((Date.now() - t0) / 1000).toFixed(0), 's');
    } catch (e) { console.error(part, 'failed:', e.message.split('\n')[0]); } finally { await b.close(); }
  }
}));
server.close(); all.sort((x, y) => y.px - x.px); fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(all)); const shots = new Set(all.map(x => x.part + '/' + x.shot));
console.log(all.length, 'places in', shots.size, 'shots,', ((Date.now() - t00) / 1000).toFixed(0), 's ->', OUT); for (const x of all.slice(0, +opt('top', 40))) console.log(`${x.part}/${x.shot}`.padEnd(22), String(x.f).padStart(5), `${x.a}.${x.ap}`.padEnd(20), '->', `${x.b}.${x.bp}`.padEnd(20), `${x.cm} cm`.padStart(8), `${x.px} px`.padStart(8), `${x.n} fr`);
