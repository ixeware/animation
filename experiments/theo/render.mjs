// Render an episode with headless Chromium (software WebGL, so it also runs in the cloud without a GPU).
//   node render.mjs --stills 0.5,3.2,5.3            -> build/<ep>/stills/t*.jpg + sheet.jpg
//   node render.mjs --shots [--per 2] [--pick 3,4,9] -> one (or --per N) frame of every shot, labelled sheet(s)
//   node render.mjs --eval "S.camera.position.toArray()" --at 2.3   -> render that frame, print the expression (S: the stage)
//   node render.mjs --check [--per 2] [--pick 3,4] [--from 0 --to 10] -> build/<ep>/check (check_<part> with --q part=...): the frame check that every render needs
//   node render.mjs --check-ok --note "what was looked at"            -> sign the check off (after looking at its pictures)
//   node render.mjs [--from 0 --to 10] [--out video.mp4] -> silent video + cues.json   (--cues: only cues.json)
//   node render.mjs --q part=night --patch 804-823,1426-1453 -> repaired shots of one part, in its frames, the last one not included -> patches/night_804.mp4 …
//                          (the pages are opened once for all of them; tools/join.py lays them over the part)
//                   refuses to start until the shots it renders are checked and signed off; --unchecked for a draft
//   node render.mjs --join r0.mp4,r1.mp4,r2.mp4   -> video.mp4 out of ranges (--from a --to b --out r0.mp4): a page keeps the textures of every place
//                          it has seen (2.5 GB and more), so a film with many places is rendered in ranges of about 15 s, four workers each
// Common: --fps 60  --ep ep01_save_point  --workers 4  --q k=v,k=v (extra query flags for the page)  --cols 4  --cell 480
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));      // also on Windows
const ROOT = path.resolve(HERE, '../..');
const REL = path.relative(ROOT, HERE).split(path.sep).join('/');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const EP = opt('ep') || 'ep01_save_point';
const BUILD = path.join(HERE, 'build', EP);
fs.mkdirSync(BUILD, { recursive: true });
const FPS = +(opt('fps') || 30), W = 1920, H = 1080;      // --fps 60: twice the frames (the page is told: ?fps=60)
const N = +(opt('workers') || 4);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const PORT = server.address().port;
const extra = (typeof opt('q') === 'string' ? opt('q') : '').split(',').filter(Boolean).map(s => '&' + s).join('') + (FPS === 30 ? '' : '&fps=' + FPS);

// --gpu: the machine's graphics card (Windows: Direct3D through ANGLE) instead of SwiftShader on the CPU; --channel msedge|chrome:
// an installed browser instead of Playwright's own; --headed if a headless browser gets no GPU. The first page prints [gl] renderer.
const LAUNCH = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-web-security', '--js-flags=--expose-gc'] };
if (opt('gpu')) LAUNCH.args = ['--ignore-gpu-blocklist', '--enable-gpu', '--use-gl=angle', `--use-angle=${process.platform === 'win32' ? 'd3d11' : 'default'}`,
  '--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-web-security', '--js-flags=--expose-gc'];
if (typeof opt('channel') === 'string') LAUNCH.channel = opt('channel');
if (opt('headed')) LAUNCH.headless = false;
// one browser per worker: pages of one browser share a single GPU process, so they would render one at a time
async function openPage() {
  const browser = await chromium.launch(LAUNCH);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('[log]')) console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message, e.stack?.split('\n').slice(0, 5).join(' | ')));
  await page.goto(`http://127.0.0.1:${PORT}/${REL}/index.html?ep=${EP}${extra}`);
  // an error while the film is being built ends the run at once (it used to wait five minutes for a page that will never be ready)
  await Promise.race([page.waitForFunction('window.READY === true', null, { timeout: 300000 }), new Promise((_, no) => page.once('pageerror', e => no(new Error('the film was not built: ' + e.message))))]);
  if (!openPage.said) { openPage.said = true; console.log('[gl]', await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'no webgl2'; })); }
  return { browser, page };
}
const shot = async (page, t, f, quality = 95) => {
  await page.evaluate(([t, f]) => window.renderFrame(t, f), [t, f]);
  return page.screenshot({ type: 'jpeg', quality, clip: { x: 0, y: 0, width: W, height: H } });
};
// frames a … b-1 into a video; draw(f) -> a JPEG
async function encode(a, b, out, draw) {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) { const buf = await draw(f); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
// labelled contact sheet with ImageMagick
function sheet(files, labels, out, cols, cell) {
  const a = [];
  files.forEach((f, i) => a.push('-label', labels[i], f));
  try { execFileSync('montage', [...a, '-tile', `${cols}x`, '-geometry', `${cell}x${Math.round(cell * H / W)}+3+3`, '-background', '#111', '-fill', '#FFE94A',
    '-font', 'DejaVu-Sans-Bold', '-pointsize', String(Math.max(11, Math.round(cell / 30))), '-quality', '88', out]); } catch { console.error('no contact sheet: ImageMagick montage is missing'); }
}
// ---- frame check ----------------------------------------------------------------------------------------------------------
// A render is allowed only for shots that were checked with exactly these sources (see README, "Проверка кадров").
const PART = new URLSearchParams(extra).get('part'), OF = PART ? '_' + PART.replace(/[^\w.-]/g, '-') : '';      // every --q part=... keeps its own check and sign-off, so that two can run side by side
const CHECK = path.join(BUILD, 'check' + OF), APPROVED = path.join(BUILD, `check_ok${OF}.json`);
function sourcesHash() {      // everything a frame is made of: engine, sets, the episode, the page and its flags
  const files = [path.join(HERE, 'index.html')];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } };
  for (const d of ['engine', 'world', 'assets', `episodes/${EP}`]) if (fs.existsSync(path.join(HERE, d))) walk(path.join(HERE, d));
  const h = crypto.createHash('sha1').update(extra);
  const rel = p => path.relative(HERE, p).split(path.sep).join('/');      // the same hash on Windows
  for (const p of files.sort((a, b) => rel(a) < rel(b) ? -1 : rel(a) > rel(b) ? 1 : 0)) h.update(rel(p)).update(fs.readFileSync(p));
  return h.digest('hex').slice(0, 16);
}
const readJson = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const approval = () => { const a = readJson(APPROVED); return a && a.hash === sourcesHash() ? a : null; };
const pickShots = shots => {
  if (typeof opt('pick') === 'string') { const p = opt('pick').split(',').map(Number); shots = shots.filter(s => p.includes(s.n)); }
  if (opt('from') || opt('to')) shots = shots.filter(s => s.t1 > +(opt('from') || 0) && s.t0 < +(opt('to') || 1e9));
  return shots;
};
async function check() {
  fs.rmSync(CHECK, { recursive: true, force: true });
  for (const d of ['frames', 'flags']) fs.mkdirSync(path.join(CHECK, d), { recursive: true });
  const first = await openPage(), all = await first.page.evaluate('window.SHOTS'), locs = await first.page.evaluate('window.shotLocs()');
  await first.browser.close();
  const shots = pickShots(all), per = +(opt('per') || 0), list = [], seen = new Set();
  for (const s of shots) {
    const d = s.t1 - s.t0, n = per || Math.max(1, Math.min(4, Math.ceil(d / 1.5)));      // a long shot is looked at in several places
    // the frame rendered before each sample: the last frame of the nearest shot before this one that has a 3D render
    // (after it, if there is none before); the first sample of every location is rendered in a fresh page instead
    const i = all.findIndex(a => a.n === s.n), loc = locs[i];
    let j = i - 1; while (j >= 0 && locs[j] === null) j--;
    if (j < 0) { j = i + 1; while (j < all.length && locs[j] === null) j++; }
    const before = loc === null || j >= all.length ? null : j < i ? all[j].t1 - 1 / FPS : all[j].t0;
    for (let k = 0; k < n; k++) {
      const f = Math.min(Math.round(s.t1 * FPS) - 1, Math.round((s.t0 + (k + 0.5) / n * d) * FPS)), id = `${String(s.n).padStart(2, '0')}_${s.name}_${k}`;
      const cold = loc !== null && !seen.has(loc); seen.add(loc);
      list.push({ id, shot: s.n, name: s.name, f, t: f / FPS, cold, before: cold ? null : before, file: path.join(CHECK, 'frames', id + '.jpg') });
    }
  }
  const queue = [...list.filter(x => x.cold), ...list.filter(x => !x.cold)];
  const t0 = Date.now(); let next = 0;
  await Promise.all([...Array(Math.min(N, list.length))].map(async () => {
    let { browser, page } = await openPage(), fresh = true;
    for (;;) {
      const i = next++; if (i >= queue.length) break;
      const x = queue[i];
      if (x.cold && !fresh) { await browser.close(); ({ browser, page } = await openPage()); }
      fresh = false;
      // a page that crashes (memory, the GPU process) is replaced and the sample is taken again in the new one
      for (let attempt = 0; ; attempt++) {
        try { Object.assign(x, await page.evaluate(([t, f, b]) => window.checkFrame(t, f, b), [x.t, x.f, x.before])); break; }
        catch (e) { if (attempt >= 2) throw e; console.error(`[check] ${x.id}: ${String(e.message).split('\n')[0]} -> new page, again`); try { await browser.close(); } catch {} ({ browser, page } = await openPage()); }
      }
      fs.writeFileSync(x.file, await page.screenshot({ type: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: W, height: H } }));
      x.crops = [];
      for (const kind of ['order', 'zfight', 'alias']) for (const [j, a] of x[kind].areas.slice(0, 2).entries()) {
        // the place at full size: clean on the left, the faulty pixels painted red on the right
        let cw = Math.min(960, Math.max(480, a.w + 96)), ch = Math.min(540, Math.max(270, a.h + 96));
        cw = Math.min(960, Math.max(cw, Math.round(ch * 16 / 9))); ch = Math.round(cw * 9 / 16);
        const clip = { x: Math.round(Math.max(0, Math.min(W - cw, a.x + a.w / 2 - cw / 2))), y: Math.round(Math.max(0, Math.min(H - ch, a.y + a.h / 2 - ch / 2))), width: cw, height: ch };
        const out = path.join(CHECK, 'flags', `${x.id}_${kind}${j}.jpg`), pa = out + '.a.png', pb = out + '.b.png';
        fs.writeFileSync(pa, await page.screenshot({ type: 'png', clip }));
        await page.evaluate(k => window.checkMark(k), kind);
        fs.writeFileSync(pb, await page.screenshot({ type: 'png', clip }));
        await page.evaluate(() => window.checkMark(null));
        execFileSync('convert', [pa, pb, '-filter', 'point', '-resize', '960x540', '-bordercolor', '#111', '-border', '3', '+append', '-quality', '92', out]);
        fs.unlinkSync(pa); fs.unlinkSync(pb); x.crops.push(path.basename(out));
      }
    }
    await browser.close();
  }));
  const mark = x => (x.order.px ? ` O${x.order.px}` : '') + (x.zfight.px ? ` Z${x.zfight.px}` : '') + (x.alias.px ? ` A${x.alias.px}` : '') + (x.blown > 0.04 ? ` W${Math.round(x.blown * 100)}%` : '') + (x.dark > 0.6 ? ` D${Math.round(x.dark * 100)}%` : '');
  const cols_ = 3, page_ = cols_ * 4, sheets = [];
  for (let i = 0, k = 0; i < list.length; i += page_, k++) {
    const part = list.slice(i, i + page_), out = path.join(CHECK, `sheet${k}.jpg`);
    sheet(part.map(x => x.file), part.map(x => `${x.shot} ${x.name} ${x.t.toFixed(2)}s${mark(x)}`), out, cols_, 640); sheets.push(path.basename(out));
  }
  const flagged = list.filter(x => x.order.px || x.zfight.px || x.alias.px);
  fs.writeFileSync(path.join(CHECK, 'report.json'), JSON.stringify({ ep: EP, hash: sourcesHash(), q: extra, time: new Date().toISOString(), shots: shots.map(s => s.n),
    samples: list.map(({ file, ...x }) => x) }, null, 1));
  console.log(`checked ${list.length} frames of ${shots.length} shots in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${CHECK}`);
  console.log(`  sheets: ${sheets.join(' ')}`);
  if (!flagged.length) console.log('  every frame repeats to the pixel, no z-fighting, no aliasing found');
  for (const x of flagged) console.log(`  ! ${x.id}  ${x.t.toFixed(2)}s ${x.order.px ? `depends on the frame rendered before it (${x.cold ? 'a fresh page' : x.before.toFixed(2) + 's'}): ${x.order.px} px  ` : ''}${x.zfight.px ? `z-fighting ${x.zfight.px} px  ` : ''}${x.alias.px ? `aliasing ${x.alias.px} px  ` : ''}-> flags/${x.crops.join(' flags/')}`);
  for (const x of list.filter(x => x.blown > 0.04 || x.dark > 0.6)) console.log(`  ? ${x.id}  ${x.t.toFixed(2)}s ${x.blown > 0.04 ? `${Math.round(x.blown * 100)}% of the frame is pure white  ` : ''}${x.dark > 0.6 ? `${Math.round(x.dark * 100)}% of the frame is black` : ''}`);
  console.log('Look at every sheet and every flag picture, fix what is wrong, then: node render.mjs --check-ok --note "..."');
}
function checkOk() {
  const r = readJson(path.join(CHECK, 'report.json')), note = typeof opt('note') === 'string' ? opt('note') : '';
  if (!r) throw new Error('no check to sign off: run node render.mjs --check first');
  if (r.hash !== sourcesHash()) throw new Error('the sources or the --q flags changed after the check: run --check again');
  const flagged = r.samples.filter(x => x.order.px || x.zfight.px || x.alias.px).map(x => x.id);
  if (flagged.length && !note) throw new Error(`the check flagged ${flagged.join(', ')}: fix them, or say with --note "..." why each is fine`);
  const old = approval(), shots = [...new Set([...(old ? old.shots : []), ...r.shots])].sort((a, b) => a - b);
  fs.writeFileSync(APPROVED, JSON.stringify({ ep: EP, hash: r.hash, shots, time: new Date().toISOString(), notes: [...(old ? old.notes : []), { shots: r.shots, flagged, note }] }, null, 1));
  console.log(`signed off: shots ${shots.join(',')} for sources ${r.hash}`);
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
    const dir = path.join(BUILD, typeof opt('dir') === 'string' ? opt('dir') : 'stills'); fs.mkdirSync(dir, { recursive: true });   // --dir name: a folder of its own, so that two runs do not mix
    const list = String(opt('stills')).split(',').map(Number).map(t => ({ t, file: path.join(dir, `t${t.toFixed(2)}.jpg`), label: t.toFixed(2) }));
    await stills(list, 'stills');
    const out = path.join(dir, typeof opt('name') === 'string' ? opt('name') : 'sheet.jpg');
    sheet(list.map(x => x.file), list.map(x => x.label), out, Math.min(cols, list.length), cell);
    console.log('sheet ->', out);
  } else if (opt('shots')) {
    const dir = path.join(BUILD, 'shots'); fs.mkdirSync(dir, { recursive: true });
    const { browser, page } = await openPage();
    const shots = pickShots(await page.evaluate('window.SHOTS')); await browser.close();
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
  } else if (typeof opt('eval') === 'string') {      // --eval "S.camera.position.toArray()" --at 2.3 : look inside a frame
    const { browser, page } = await openPage(), t = +(opt('at') || 0);
    await page.evaluate(([t, f]) => window.renderFrame(t, f), [t, Math.round(t * FPS)]);
    console.log(JSON.stringify(await page.evaluate(opt('eval'))));
    await browser.close();
  } else if (opt('check-ok')) {
    checkOk();
  } else if (opt('check')) {
    await check();
  } else if (typeof opt('join') === 'string') {
    const L = opt('join').split(',').map(f => ({ f, j: readJson(path.join(BUILD, f + '.json')) })), h = sourcesHash(), list = path.join(BUILD, 'join.txt'), outFile = path.join(BUILD, typeof opt('out') === 'string' ? opt('out') : 'video.mp4');
    L.forEach((q, i) => { if (!q.j) throw new Error(`${q.f}: no such range`); if (q.j.hash !== h) throw new Error(`${q.f} was rendered from other sources`); if (i && Math.round(q.j.from * FPS) !== Math.round(L[i - 1].j.to * FPS)) throw new Error(`${q.f} does not begin where ${L[i - 1].f} ends`); });
    fs.writeFileSync(list, L.map(q => `file '${path.join(BUILD, q.f).split(path.sep).join('/')}'`).join('\n')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile]); fs.unlinkSync(list);
    fs.writeFileSync(outFile + '.json', JSON.stringify({ hash: h, checked: L.every(q => q.j.checked), from: L[0].j.from, to: L.at(-1).j.to, time: new Date().toISOString() })); console.log(`video -> ${outFile} out of ${L.length} ranges, ${L[0].j.from}..${L.at(-1).j.to} s${L.every(q => q.j.checked) ? '' : '  (DRAFT: not checked)'}`);
  } else if (typeof opt('patch') === 'string') {
    const part = new URLSearchParams(extra).get('part') || EP, dir = path.join(BUILD, 'patches'), t0 = Date.now(), work = [], runs = opt('patch').split(',').map(q => q.split('-').map(Number)); fs.mkdirSync(dir, { recursive: true });
    if (!opt('unchecked')) { console.error('A repaired shot is a draft until somebody has looked at it: add --unchecked and look at it afterwards.'); process.exit(2); }
    for (const [a, b] of runs) { const n = Math.max(1, Math.round((b - a) / 40)); for (let i = 0; i < n; i++) work.push({ a: a + Math.round((b - a) * i / n), b: a + Math.round((b - a) * (i + 1) / n), run: a, out: path.join(BUILD, `.patch_${part}_${a}_${String(i).padStart(2, '0')}.mp4`) }); }
    const left = new Map(runs.map(([a]) => [a, work.filter(w => w.run === a)])); let next = 0, done = 0; const all = work.reduce((n, w) => n + w.b - w.a, 0);
    await Promise.all([...Array(Math.min(N, work.length))].map(async () => {
      let { browser, page } = await openPage();
      for (let w; (w = work[next++]);) {
        await encode(w.a, w.b, w.out, async f => { for (let attempt = 0; ; attempt++) { try { return await shot(page, f / FPS, f, 97); } catch (e) { if (attempt >= 2) throw e; console.error(`[render] frame ${f}: ${String(e.message).split('\n')[0]} -> new page, again`); try { await browser.close(); } catch {} ({ browser, page } = await openPage()); } } });
        w.done = true; done += w.b - w.a; const L = left.get(w.run); if (!L.every(q => q.done) || L.joined) continue; L.joined = true;
        const list = path.join(BUILD, `.patch_${part}_${w.run}.txt`), out = path.join(dir, `${part}_${w.run}.mp4`); fs.writeFileSync(list, L.map(q => `file '${q.out.split(path.sep).join('/')}'`).join('\n'));
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out + '.tmp.mp4']); fs.renameSync(out + '.tmp.mp4', out); for (const q of [list, ...L.map(q => q.out)]) fs.unlinkSync(q);
        console.log(`${path.basename(out)}  ${L.at(-1).b - L[0].a} frames   ${done}/${all}, ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
      }
      await browser.close();
    }));
  } else {
    const first = await openPage();
    const info = await first.page.evaluate('({ duration: window.DURATION, cues: window.CUES || [], shots: window.SHOTS || [] })');
    fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify(info, null, 1));
    if (opt('cues')) { await first.browser.close(); console.log(`cues -> ${path.join(BUILD, 'cues.json')} (${info.cues.length} cues, ${info.shots.length} shots, ${info.duration.toFixed(2)} s)`); process.exit(0); }
    const from = +(opt('from') || 0), to = +(opt('to') || info.duration);
    // no render of frames nobody has looked at: every shot in the range must be checked and signed off with these sources
    const ok = approval(), need = info.shots.filter(s => s.t1 > from + 1e-6 && s.t0 < to - 1e-6).map(s => s.n), miss = need.filter(n => !(ok && ok.shots.includes(n)));
    if (miss.length && !opt('unchecked')) {
      await first.browser.close();
      console.error(`Not rendering: shots ${miss.join(',')} have no signed-off frame check for the current sources.\n` +
        `  node render.mjs --ep ${EP} --check${miss.length < info.shots.length ? ' --pick ' + miss.join(',') : ''}   then look at build/${EP}/check and run --check-ok --note "..."\n` +
        '  (--unchecked renders a draft anyway; tools/finish.py will not make a final file from it)');
      process.exit(2);
    }
    // shots differ a lot in weight, so the range is cut into pieces of about two seconds and every worker takes the next free one
    const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS), pieces = Math.max(1, Math.min(N * 8, Math.ceil((f1 - f0) / 45))), per = Math.ceil((f1 - f0) / pieces);
    const t0 = Date.now(), parts = []; let done = 0, next = 0;
    await Promise.all([...Array(Math.min(N, pieces))].map(async (_, w) => {
      let { browser, page } = w === 0 ? first : await openPage();
      for (;;) {
        const i = next++, a = f0 + i * per, b = Math.min(f1, a + per), out = path.join(BUILD, `part${String(i).padStart(2, '0')}.mp4`);
        if (a >= b) break;
        await encode(a, b, out, async f => {
          // a crashed page is replaced and the frame rendered again: every frame is drawn from its time alone (the check's O probe)
          for (let attempt = 0; ; attempt++) {
            try { const buf = await shot(page, f / FPS, f, 97); if (++done % 60 === 0) console.log(`${done}/${f1 - f0} frames, ${((Date.now() - t0) / done).toFixed(0)} ms/frame`); return buf; }
            catch (e) { if (attempt >= 2) throw e; console.error(`[render] frame ${f}: ${String(e.message).split('\n')[0]} -> new page, again`); try { await browser.close(); } catch {} ({ browser, page } = await openPage()); }
          }
        });
        parts[i] = out;
      }
      await browser.close();
    }));
    const list = path.join(BUILD, 'parts.txt');
    fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p.split(path.sep).join('/')}'`).join('\n'));
    const outFile = path.join(BUILD, typeof opt('out') === 'string' ? opt('out') : 'video.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', outFile]);
    parts.filter(Boolean).forEach(p => fs.unlinkSync(p));
    fs.writeFileSync(outFile + '.json', JSON.stringify({ hash: sourcesHash(), checked: !miss.length, from, to, time: new Date().toISOString() }));
    console.log(`video -> ${outFile} in ${((Date.now() - t0) / 1000).toFixed(0)}s${miss.length ? '  (DRAFT: not checked)' : ''}`);
  }
} finally {
  server.close();
}
