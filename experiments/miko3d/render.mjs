// Render the demo with headless Chromium (WebGL on SwiftShader).
//   node render.mjs --stills 0.5,1.7,3.2        -> build/stills/t*.png + sheet.jpg
//   node render.mjs [--workers 3] [--from 0 --to 10] -> build/video.mp4 (silent, 30 fps)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const BUILD = path.join(ROOT, 'build'); fs.mkdirSync(BUILD, { recursive: true });
const FPS = 30, W = 1920, H = 1080;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const PORT = server.address().port;

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction('window.READY === true || window.FAILED', null, { timeout: 180000 });
  return page;
}
const grab = async (page, t, type = 'jpeg') => {
  await page.evaluate(t => window.renderFrame(t), t);
  return page.screenshot(type === 'png' ? { type: 'png', clip: { x: 0, y: 0, width: W, height: H } } : { type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: W, height: H } });
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--force-color-profile=srgb'] });
try {
  if (opt('stills')) {
    const dir = path.join(BUILD, 'stills'); fs.mkdirSync(dir, { recursive: true });
    const page = await openPage(browser);
    const ts = opt('stills').split(',').map(Number), files = [];
    for (const t of ts) {
      const t0 = Date.now();
      const f = path.join(dir, `t${t.toFixed(2)}.jpg`);
      fs.writeFileSync(f, await grab(page, t)); files.push(f);
      console.log(`t=${t} ${Date.now() - t0} ms`);
    }
    if (files.length > 1) {
      const cols = Math.min(4, files.length), w = 480, h = 270;
      execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex',
        files.map((_, i) => `[${i}]scale=${w}:${h}[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') +
        `xstack=inputs=${files.length}:layout=` + files.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|') + ':fill=black',
        path.join(dir, 'sheet.jpg')]);
    }
    console.log('stills ->', dir);
  } else {
    const page0 = await openPage(browser);
    const dur = await page0.evaluate('window.DURATION'); await page0.close();
    const from = +(opt('from') || 0), to = +(opt('to') || dur);
    const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS), N = +(opt('workers') || 3), per = Math.ceil((f1 - f0) / N);
    const t0 = Date.now(); let done = 0;
    const parts = await Promise.all([...Array(N)].map(async (_, w) => {
      const a = f0 + w * per, b = Math.min(f1, a + per);
      if (a >= b) return null;
      const out = path.join(BUILD, `part${w}.mp4`);
      const page = await openPage(browser);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = a; f < b; f++) {
        const buf = await grab(page, f / FPS);
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if (++done % 30 === 0) console.log(`${done}/${f1 - f0} frames, ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
      }
      ff.stdin.end(); await new Promise(r => ff.on('close', r));
      await page.close();
      return out;
    }));
    const list = path.join(BUILD, 'parts.txt');
    fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
    const outFile = path.join(BUILD, opt('out') || 'video.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile]);
    parts.filter(Boolean).forEach(p => fs.unlinkSync(p));
    console.log(`video -> ${outFile} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} finally { await browser.close(); server.close(); }
