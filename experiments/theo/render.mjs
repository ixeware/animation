// Render an episode with headless Chromium (software WebGL, so it also runs in the cloud without a GPU).
//   node render.mjs --stills 0.5,3.2,5.3            -> build/<ep>/stills/t*.jpg + sheet.jpg
//   node render.mjs --shots [--per 2] [--pick 3,4,9] -> one (or --per N) frame of every shot, labelled sheet(s)
//   node render.mjs [--from 0 --to 10] [--out video.mp4] -> silent video + cues.json   (--cues: only cues.json)
// Common: --ep ep01_save_point  --workers 4  --q k=v,k=v (extra query flags for the page)  --cols 4  --cell 480
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../..');
const REL = path.relative(ROOT, HERE).split(path.sep).join('/');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const EP = opt('ep') || 'ep01_save_point';
const BUILD = path.join(HERE, 'build', EP);
fs.mkdirSync(BUILD, { recursive: true });
const FPS = 30, W = 1920, H = 1080;
const N = +(opt('workers') || 4);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const PORT = server.address().port;
const extra = (typeof opt('q') === 'string' ? opt('q') : '').split(',').filter(Boolean).map(s => '&' + s).join('');

const LAUNCH = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-web-security'] };
// one browser per worker: pages of one browser share a single GPU process, so they would render one at a time
async function openPage() {
  const browser = await chromium.launch(LAUNCH);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('[log]')) console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message, e.stack?.split('\n').slice(0, 5).join(' | ')));
  await page.goto(`http://127.0.0.1:${PORT}/${REL}/index.html?ep=${EP}${extra}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 300000 });
  return { browser, page };
}
const shot = async (page, t, f, quality = 95) => {
  await page.evaluate(([t, f]) => window.renderFrame(t, f), [t, f]);
  return page.screenshot({ type: 'jpeg', quality, clip: { x: 0, y: 0, width: W, height: H } });
};
// labelled contact sheet with ImageMagick
function sheet(files, labels, out, cols, cell) {
  const a = [];
  files.forEach((f, i) => a.push('-label', labels[i], f));
  execFileSync('montage', [...a, '-tile', `${cols}x`, '-geometry', `${cell}x${Math.round(cell * H / W)}+3+3`, '-background', '#111', '-fill', '#FFE94A',
    '-font', 'DejaVu-Sans-Bold', '-pointsize', String(Math.max(11, Math.round(cell / 30))), '-quality', '88', out]);
}
// render a list of stills [{ t, file, label }] on up to N workers
async function stills(list, tag) {
  const n = Math.min(N, list.length), t0 = Date.now();
  let next = 0;
  await Promise.all([...Array(n)].map(async () => {
    const { browser, page } = await openPage();
    for (;;) { const i = next++; if (i >= list.length) break; fs.writeFileSync(list[i].file, await shot(page, list[i].t, Math.round(list[i].t * FPS))); }
    await browser.close();
  }));
  console.log(`${list.length} stills in ${((Date.now() - t0) / 1000).toFixed(0)}s (${tag})`);
}

try {
  const cols = +(opt('cols') || 4), cell = +(opt('cell') || 480);
  if (opt('stills')) {
    const dir = path.join(BUILD, 'stills'); fs.mkdirSync(dir, { recursive: true });
    const list = String(opt('stills')).split(',').map(Number).map(t => ({ t, file: path.join(dir, `t${t.toFixed(2)}.jpg`), label: t.toFixed(2) }));
    await stills(list, 'stills');
    const out = path.join(dir, typeof opt('name') === 'string' ? opt('name') : 'sheet.jpg');
    sheet(list.map(x => x.file), list.map(x => x.label), out, Math.min(cols, list.length), cell);
    console.log('sheet ->', out);
  } else if (opt('shots')) {
    const dir = path.join(BUILD, 'shots'); fs.mkdirSync(dir, { recursive: true });
    const { browser, page } = await openPage();
    let shots = await page.evaluate('window.SHOTS'); await browser.close();
    if (typeof opt('pick') === 'string') { const p = opt('pick').split(',').map(Number); shots = shots.filter(s => p.includes(s.n)); }
    if (opt('from') || opt('to')) shots = shots.filter(s => s.t1 > +(opt('from') || 0) && s.t0 < +(opt('to') || 1e9));
    const per = +(opt('per') || 1), list = [];
    for (const s of shots) for (let k = 0; k < per; k++) {
      // sample inside the shot: its middle, or first / spread / last frame with --per N
      const u = per === 1 ? 0.5 : k / (per - 1), t = Math.min(s.t1 - 1 / FPS, s.t0 + u * (s.t1 - s.t0 - 1 / FPS));
      const tt = Math.round(t * FPS) / FPS;
      list.push({ t: tt, file: path.join(dir, `${String(s.n).padStart(2, '0')}_${s.name}_${k}.jpg`), label: `${s.n} ${s.name} ${tt.toFixed(2)}s (${(s.t1 - s.t0).toFixed(2)})` });
    }
    await stills(list, 'shots');
    const page_ = cols * (+(opt('rows') || 5));
    for (let i = 0, k = 0; i < list.length; i += page_, k++) {
      const part = list.slice(i, i + page_), out = path.join(dir, `sheet${k}.jpg`);
      sheet(part.map(x => x.file), part.map(x => x.label), out, cols, cell);
      console.log('sheet ->', out);
    }
  } else {
    const first = await openPage();
    const info = await first.page.evaluate('({ duration: window.DURATION, cues: window.CUES || [], shots: window.SHOTS || [] })');
    fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify(info, null, 1));
    if (opt('cues')) { await first.browser.close(); console.log(`cues -> ${path.join(BUILD, 'cues.json')} (${info.cues.length} cues, ${info.shots.length} shots, ${info.duration.toFixed(2)} s)`); process.exit(0); }
    const from = +(opt('from') || 0), to = +(opt('to') || info.duration);
    const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS), per = Math.ceil((f1 - f0) / N);
    const t0 = Date.now(); let done = 0;
    const parts = await Promise.all([...Array(N)].map(async (_, w) => {
      const a = f0 + w * per, b = Math.min(f1, a + per), out = path.join(BUILD, `part${w}.mp4`);
      if (a >= b) { if (w === 0) await first.browser.close(); return null; }
      const { browser, page } = w === 0 ? first : await openPage();
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = a; f < b; f++) {
        const buf = await shot(page, f / FPS, f, 97);
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if (++done % 60 === 0) console.log(`${done}/${f1 - f0} frames, ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
      }
      ff.stdin.end(); await new Promise(r => ff.on('close', r));
      await browser.close();
      return out;
    }));
    const list = path.join(BUILD, 'parts.txt');
    fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
    const outFile = path.join(BUILD, typeof opt('out') === 'string' ? opt('out') : 'video.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile]);
    parts.filter(Boolean).forEach(p => fs.unlinkSync(p));
    console.log(`video -> ${outFile} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} finally {
  server.close();
}
