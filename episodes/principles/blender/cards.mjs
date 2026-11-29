// Paint the hook's cards for Blender: node episodes/principles/blender/cards.mjs [--frames 0-143] [--dens 1]
// -> episodes/principles/build/blender/cards/<who>_<c|m|n>/<frame + 1, 4 digits>.png (colour, mask, normal map),
//    build/blender/cameras.json (the camera every quarter frame) and views.json (how each person is seen, per frame).
// --dens 2 for a 4K render (pictures twice as fine).
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const OUT = path.join(ROOT, 'episodes/principles/build/blender');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const PORT = server.address().port;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.goto(`http://127.0.0.1:${PORT}/episodes/principles/blender/cards.html?dens=${opt('dens') || 1}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 60000 });
  const meta = await page.evaluate('window.META');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'cameras.json'), JSON.stringify({ ...meta, cams: await page.evaluate('window.cameras()') }));
  const n = Math.round(meta.DUR * meta.FPS);
  const [a, b] = (opt('frames') || `0-${n - 1}`).split('-').map(Number);
  const viewsFile = path.join(OUT, 'views.json');
  const views = fs.existsSync(viewsFile) ? JSON.parse(fs.readFileSync(viewsFile, 'utf8')) : {};
  const t0 = Date.now();
  for (let f = a; f <= (b ?? a); f++) {
    const r = await page.evaluate(f => window.cards(f), f);
    for (const [k, url] of Object.entries(r.images)) {
      const dir = path.join(OUT, 'cards', k); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, String(f + 1).padStart(4, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
    views[f] = r.view;
    if (f % 12 === 0) console.log(`frame ${f}  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  fs.writeFileSync(viewsFile, JSON.stringify(views));
  console.log('cards ->', path.join(OUT, 'cards'));
} finally { await browser.close(); server.close(); }
