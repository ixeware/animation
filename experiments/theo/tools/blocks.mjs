// Render a whole episode in blocks, one after another, each small enough to copy off the machine (92 s of 1080p at crf 14 is
// 250-300 MB). Made for a computer with a graphics card:
//   node tools/blocks.mjs --ep ep01 --sec 92 --gpu --channel msedge --workers 4
// Every flag except --sec goes on to render.mjs. A block whose .json says it was rendered from checked sources is skipped, so a
// stopped run picks up where it left off. Times per block go to build/<ep>/blocks/log.txt.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const ep = opt('ep', 'ep01'), sec = +opt('sec', 92), FPS = 30;
const pass = a.filter((x, i) => x !== '--sec' && a[i - 1] !== '--sec');
const dir = path.join(HERE, 'build', ep, 'blocks'); fs.mkdirSync(dir, { recursive: true });
const dur = JSON.parse(fs.readFileSync(path.join(HERE, 'build', ep, 'cues.json'), 'utf8')).duration;
const log = s => { console.log(s); fs.appendFileSync(path.join(dir, 'log.txt'), s + '\n'); };
for (let from = 0; from < dur - 1e-6; from += sec) {
  const to = Math.min(from + sec, dur), name = String(Math.round(from * FPS)).padStart(6, '0') + '.mp4', json = path.join(dir, name + '.json');
  try { if (JSON.parse(fs.readFileSync(json, 'utf8')).checked) { log(`${name} already there`); continue; } } catch {}
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(HERE, 'render.mjs'), ...pass, '--from', String(from), '--to', String(to), '--out', `blocks/${name}`], { stdio: 'inherit', cwd: HERE });
  if (r.status !== 0) { log(`${name} FAILED (exit ${r.status})`); process.exit(r.status || 1); }
  log(`${name} ${from.toFixed(1)}-${to.toFixed(1)} s in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(fs.statSync(path.join(dir, name)).size / 1e6).toFixed(0)} MB`);
}
log('all blocks done');
