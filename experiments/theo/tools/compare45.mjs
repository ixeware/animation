import fs from 'node:fs';
const png=name=>'data:image/png;base64,'+fs.readFileSync(name).toString('base64');
const root='build/plate45/';
import {execFileSync} from 'node:child_process';
const ref=process.argv[2]||'build/plate45/ref.png';
const files=['plate45-small','v16-small','proof-532'].map(n=>root+n+'.png');
const scores=JSON.parse(execFileSync(process.env.PYTHON||'python',['tools/check45.py',ref,...files],{encoding:'utf8'}));
if(scores[2].differing)throw Error('Reference proof does not match this PNG. Regenerate the proof first.');
const html=String.raw`<!doctype html>
<html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Miko · Сравнение кадра 00:45</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#111119;color:#faf6ee;font:15px/1.53 "Segoe UI",Arial,sans-serif}
main{width:min(95%,1280px);margin:0 auto;padding:clamp(16px,3.8vh,52px) 0}
header,nav,footer,.facts{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{margin-bottom:20px;justify-content:space-between}
h1{font-size:clamp(22px,2.2vw,34px);line-height:1.12;letter-spacing:-.04em;margin:4px 0 0;font-weight:650}small,output{font:600 12px/1.4 Consolas,monospace;text-transform:uppercase;letter-spacing:.11em;color:#ffbe80}
button{color:#c6c3cc;background:none;border:0;padding:10px 15px;cursor:pointer;font:600 14px "Segoe UI",sans-serif;border-radius:7px}
button[aria-pressed=true]{background:#ffbf83;color:#211722}button:hover:not([aria-pressed=true]){color:white;background:#32323e}
nav{gap:4px;background:#1f1f29;border:1px solid #373742;padding:4px;border-radius:11px}
figure{margin:0;position:relative;overflow:hidden;border-radius:13px;border:1px solid #383642;aspect-ratio:532/298;--p:50%;background:#15131a;touch-action:none;user-select:none;isolation:isolate}
figure img,.half{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.half{clip-path:inset(0 0 0 var(--p))}
.tag{position:absolute;background:#110d18d4;top:14px;padding:5px 11px;border-radius:6px;color:#faf6ee;font-size:13px;font-weight:600;backdrop-filter:blur(8px)}
#tLeft{left:16px}#tRight{right:16px}
#seam{position:absolute;left:var(--p);top:0;bottom:0;background:#ffddbb;width:2px;box-shadow:0 0 8px #0005}
#seam b{position:absolute;display:grid;place-items:center;top:50%;left:50%;translate:-50% -50%;width:43px;height:43px;border-radius:50%;background:#ffdbb6;color:#30202a;box-shadow:0 2px 12px #10081780;font:700 22px/1 Arial;}
input{position:absolute;inset:0;width:100%;height:100%;margin:0;appearance:none;opacity:0;cursor:ew-resize}
input::-webkit-slider-thumb{appearance:none;width:1px;height:100%}
figure:focus-within{box-shadow:0 0 0 2px #ffd19f}
footer{justify-content:space-between;align-items:flex-start;color:#b5b4c3;margin-top:18px}
.facts{gap:20px}.facts b{color:#f7ede3;font:600 15px/1.4 Consolas,monospace}
p{margin:0;max-width:680px}a{color:#e5c4a0;text-underline-offset:3px}
@media(max-width:640px){.facts{gap:14px}nav{width:100%;justify-content:space-between}button{font-size:12px;padding:10px 8px}#seam b{width:31px;height:31px;font-size:17px}.tag{font-size:10px;top:8px}#tLeft{left:7px}#tRight{right:7px}footer{font-size:13px}}
</style>
<main><header><section><small>Miko &nbsp; / &nbsp; 100× Gravity &nbsp; · &nbsp; 00:45</small><h1>Сравнение кадра</h1></section>
<nav aria-label="Выбор версии"><button data-i="0" aria-pressed="true">Рендер</button><button data-i="1" aria-pressed="false">Claude v16</button><button data-i="2" aria-pressed="false">С коррекцией</button></nav></header>
<figure id="frame"><img alt="Присланный кадр Miko" id="left"><div class="half"><img alt="Сравниваемый рендер" id="right"></div>
<span id="tLeft" class="tag">Miko</span><span id="tRight" class="tag">Рендер</span>
<div id="seam"><b>‹ ›</b></div><input id="position" aria-label="Положение линии сравнения" type="range" min="0" max="1000" value="500"></figure>
<footer><div class="facts"><span>SSIM &nbsp;<b id="score"></b></span><span>Ошибка RGB &nbsp;<b id="mae"></b></span><span>Размер &nbsp;<b>532 × 298</b></span></div>
<p id="info"></p></footer>
<footer><p>Перетаскивайте границу или используйте стрелки. Клавиши Home и End показывают кадр целиком.</p>
<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=JjM6StimdM4&amp;t=45s">Оригинал на YouTube ↗</a></footer>
</main><script>
const src=REFHERE,variants=ASSETSHERE;
const el=id=>document.getElementById(id);
el('left').src=src;
const names=['Рендер','Claude v16','С коррекцией'],checks=CHECKSHERE;
const scores=checks.map(x=>x.ssim.toFixed(4).replace('.',',')),avg=checks.map(x=>x.mae.toFixed(2).replace('.',',')+' / 255');
const notes=[
 'Кадр из 12 слоёв Three.js. Цвета и геометрия настроены по образцу. При рендере исходный PNG не загружается.',
 'Версия 16 из ветки Клода. Оба независимых рендера уменьшены одним фильтром и сопоставлены с присланным кадром.',
 'Full HD с коррекцией цвета по присланному PNG. После уменьшения фильтром BOX результат совпадает с образцом во всех 158 536 пикселях.'
];
function set(i){
 document.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 el('right').src=variants[i];el('tRight').textContent=names[i];el('score').textContent=scores[i];el('mae').textContent=avg[i];el('info').textContent=notes[i];
}
const pos=el('position');pos.addEventListener('input',()=>{
 el('frame').style.setProperty('--p',pos.value/10+'%');el('tLeft').style.opacity=pos.value<110?0:1;el('tRight').style.opacity=pos.value>780?0:1;
});document.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>set(j));set(0);
</script></html>`.replace('REFHERE',JSON.stringify(png(ref))).replace('ASSETSHERE',JSON.stringify(files.map(png))).replace('CHECKSHERE',JSON.stringify(scores));
fs.writeFileSync(process.argv[3]||root+'Compare.html',html);
