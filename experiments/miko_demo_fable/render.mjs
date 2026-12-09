// Render the Miko-style 3D demo with headless Chromium (software WebGL, so it also runs in the cloud without a GPU).
//   node render.mjs --stills 0.5,3.2,5.3 [--scale 0.5]   -> build/stills/t*.jpg + sheet.jpg
//   node render.mjs [--workers 4] [--from 0 --to 10]      -> build/video.mp4 (silent)
//   --q k=v,k=v passes extra query flags to the page (debug views)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const BUILD = path.join(HERE, 'build');
fs.mkdirSync(BUILD, { recursive: true });
const FPS = 30, W = 1920, H = 1080;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const PORT = server.address().port;
const extra = (opt('q') || '').split(',').filter(Boolean).map(s => '&' + s).join('');

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('[log]')) console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message, e.stack?.split('\n').slice(0, 4).join(' | ')));
  await page.goto(`http://127.0.0.1:${PORT}/experiments/miko_demo_fable/index.html?r=1${extra}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 180000 });
  return page;
}
const shot = async (page, t, f, quality = 95) => {
  await page.evaluate(([t, f]) => window.renderFrame(t, f), [t, f]);
  return page.screenshot({ type: 'jpeg', quality, clip: { x: 0, y: 0, width: W, height: H } });
};

const LAUNCH = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-web-security'] };
const browser = await chromium.launch(LAUNCH);
try {
  if (opt('stills')) {
    const dir = path.join(BUILD, 'stills'); fs.mkdirSync(dir, { recursive: true });
    const page = await openPage(browser);
    const ts = opt('stills').split(',').map(Number), files = [];
    const t0 = Date.now();
    for (const t of ts) {
      const f = path.join(dir, `t${t.toFixed(2)}.jpg`);
      fs.writeFileSync(f, await shot(page, t, Math.round(t * FPS))); files.push(f);
    }
    console.log(`${((Date.now() - t0) / ts.length).toFixed(0)} ms/frame`);
    const sc = +(opt('scale') || 0.5), cols = Math.min(+(opt('cols') || 3), files.length), cw = Math.round(W * sc), ch = Math.round(H * sc);
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex',
      files.map((_, i) => `[${i}]scale=${cw}:${ch}[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') +
      (files.length > 1 ? `xstack=inputs=${files.length}:layout=` + files.map((_, i) => `${(i % cols) * cw}_${Math.floor(i / cols) * ch}`).join('|') + `:fill=black` : 'null'),
      '-q:v', '3', path.join(dir, opt('name') || 'sheet.jpg')]);
    console.log('stills ->', dir);
  } else {
    const page0 = await openPage(browser);
    const dur = await page0.evaluate('window.DURATION');
    fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify(await page0.evaluate('({ duration: window.DURATION, cues: window.CUES || [] })'), null, 1));
    await page0.close();
    const from = +(opt('from') || 0), to = +(opt('to') || dur);
    const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS), N = +(opt('workers') || 4), per = Math.ceil((f1 - f0) / N);
    const t0 = Date.now(); let done = 0;
    const parts = await Promise.all([...Array(N)].map(async (_, w) => {
      const a = f0 + w * per, b = Math.min(f1, a + per), out = path.join(BUILD, `part${w}.mp4`);
      if (a >= b) return null;
      // one browser per worker: pages of one browser share a single GPU process, so they would render one at a time
      const own = w === 0 ? browser : await chromium.launch(LAUNCH);
      const page = await openPage(own);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = a; f < b; f++) {
        const buf = await shot(page, f / FPS, f, 97);
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if (++done % 30 === 0) console.log(`${done}/${f1 - f0} frames, ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
      }
      ff.stdin.end(); await new Promise(r => ff.on('close', r));
      if (own !== browser) await own.close();
      return out;
    }));
    const list = path.join(BUILD, 'parts.txt');
    fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
    const outFile = path.join(BUILD, opt('out') || 'video.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile]);
    parts.filter(Boolean).forEach(p => fs.unlinkSync(p));
    console.log(`video -> ${outFile} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} finally {
  await browser.close(); server.close();
}
