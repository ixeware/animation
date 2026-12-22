# engine/mk: шпаргалка по функциям

Всё, что нужно, чтобы писать планы, не перечитывая модули. Правила картинки и порядок работы лежат в [RULES.md](../../RULES.md).
Единицы: метры, Y вверх, фигура смотрит в +Z, её левая рука на +X, подошвы на y = 0. Цвета такие, какими они будут на экране.

## Кадр: `stage.js`, `cel.js`

`M = mkStage(S, { shadow })`, дальше на каждый кадр:

- `M.light({ key: [x, y, z], lit, shade, rim, fog: { color, from, len, k }, bg })`. `shade` умножает цвет в тени.
  `rim: { pos, r, color, at: [край, сторона], mix, k, ball: [x, y, z, доля] }` это лампа с местом, `rim: { dir, color }` лампа с направлением, `rim: 0` выключена.
- `M.sun({ center, size })`: квадрат, в котором лежат резкие тени. Чем меньше `size`, тем чище край.
- `M.use(scene)`, затем план возвращает пост-обработку: `focus` (м), `blur` (px), `range`, `nearGain`, `glow: [сила, порог, выгорание]`,
  `vig: [сила, цвет]`, `tint`, `con`, `sat`, `lift: [цвет, сила]`, `flash: [цвет, доля]`, `smear: [dx, dy]`, `zoomBlur: [cx, cy, k]`, `split`, `mono`, `near`, `far`, `bg`, `over`.
- `LIGHT.uMode.value.set(режим, 0.055, порог чёрного, 0)`: 0 цвет, 1 чёрно-белая манга, 2 белая линия на ночи.

`cel({ color, shade, map, mapT, at, shadow, rim, dye, vcol, vown, shadeAttr, flat, alpha, side, bias })` краска в два тона.
`dye` это GLSL, который красит ткань по месту на теле в позе покоя: `base`, `own`, `dark`, `R` (м), `F` (поле одежды), помощники `pen(d, w)`, `band(x, a, b)`, `stepAA(e, x, 0.0)`.
`hull(mesh, { w, min, max, color, smooth, push })` контур, `part(geo, mat, { hull, parent })` деталь с тенью, `paintc(mat, цвет, тень)`, `rgb`, `hexOf`, `mixc`, `mulc`.

## Перо: `ink.js`, `skin.js`, `body.js`

- `S = new Strokes()`, `S.add(точки, { w, press: taper(вход, выход, низ), color, pull })`, `S.mesh({ w, min, max, fade })`; `edges(S, geo, { m, w, color, split })` обводит рёбра коробок.
- `new Surf(human, часть)` ищет точку на теле: `front(x, y)`, `back`, `left(y, z)`, `right`, `ray(o, d)`. `new Layer(human, часть, { surf, ink })`: `line`, `strip`, `patch`, `done()`.
- `garment(human, { name, keep, off, smooth, mat, field, bulge, hem, edge })` одежда из поверхности тела, `trim(human, mesh, петля, { sec: roundSec(...), mat })` воротник, манжета, пояс,
  `cut` убирает кожу, `refine` делит сетку мельче, `boneWeight(human, кости)` веса, `limb`/`limbLine` точка и штрих на руке или ноге, `handInk`, `fistInk`, `armInk({ sign, upper, veins })`.

## Человек: `human.js`

`A = new Human(await loadHuman('имя'), { k, mats, soften, outline, pal, hide })`; `A.at('handR')` сустав в мире, `A.attach('head', объект)` вещь на кости.
Кости: `hips spine spine1 chest neck head`, с L/R: `clav ua ua2 fa fa2 hand f11…f53 th sh foot toe`.

Поза это числа: `hip [x, y, z]`, `hipRot`, `chest`, `head` (градусы: наклон вперёд, поворот влево, крен; голова считается от груди), `handL/R` место запястья, `elbowL/R`, `palmL/R`, `fingersL/R`, `kneeL/R`
направления, `curlL/R` 0…1 или пять чисел, `footL/R` лодыжка, `footRotL/R`, `toeL/R`, `shrugL/R`, `pushL/R`, `stretchL/R` (рука длиннее), `stretchLegL/R`.
`put(фигура, { x, y, z, yaw, pitch, roll }, поза)` ставит в мир; ключи с `w` на конце (`handRw`, `footLw`, `palmRw`, `fingersRw`, `elbowRw`, `kneeLw`) заданы в координатах мира.

Новый человек: строка в `tools/human/cast.json` (пол, возраст, мышцы, вес, рост, цели MakeHuman) и
`python3 -I tools/human/mh.py --data <ara3d-data>/assets --spec tools/human/cast.json --out assets/mk --only имя`.

## Лицо и волосы: `face.js`, `hair.js`

`F = new Face(A, { ink, dark, iris, ring, brow, lid, lines, nose, mouth, bags, crow, blush, eyeGrow, irisSize, pupil, glint, egg })`,
`F.set({ … })`: `browUp browDn browIn browOut close wide slit flare nose` (можно с L/R), `open smile sad grim teeth sneer pout press part retr`, `gaze [вбок, вверх]`, `blink`, `iris`, `pupil`, `show`, `clench`, `shade`, `glow`.
Готовые выражения: `EX` в `episodes/nine/film.js`, `FEEL` в `crowd.js`. Не задавайте `iris: 0` и `pupil: 0`: глаза станут белыми.
`K = new Hair(F, { color, hi })`: `cap({ line, t, jag, ticks })`, `stubble`, `flatTop`, `petals` (пучки и пряди), `moustache`, `beard`, `pen`, в конце `done()`.

## Тео: `theo.js`

`T = await makeTheo({ k, R, sleeve, colors })`; `T.pose(P)`, `T.face({ ...THEO.smirk })`, `T.apply(t, { wind, windDir, blink })`, `T.pocket(л, п)` рука в кармане,
`T.tone(край тени)`, `T.dent(куда, глубина, размер)`, `T.headAt()`, `T.at(кость)`, `T.skull.matrixWorld` для точек на шаре.
Позы `TP`: `pocket down slide out show wind punch walk(u)`. Для силача ростом 2 м: `GP`: `guard windR hitR windL hitL gutR pant shout back fold fly rail`.

## Игра и камера: `act.js`

`act(t, [[0, A], [0.2, B, 'in'], [0.3, C, 'back']], { head: 0.05 })` позы по времени с запаздыванием частей; `num(t, ключи)` число по времени; `alive(P, t)` дыхание; `plus(P, добавка)`; `mixP`.
`aim(cam, [px, py, pz, tx, ty, tz, fov, крен], вторая точка, u, { shake, t, freq, ease })`, `ring(центр, r, угол, y, fov)`, `decay(dt, d)`. `shake` выше 0,007 в городе и небе рвёт кадр.

## Эффекты: `fx.js`, `props.js`, `town.js`

`X = makeFx({ puffs, shards, rings, cam })`, между `X.begin()` и `X.end()` каждый кадр заново, `dt` это время от начала взрыва:

- `X.dust(dt, { at, n, r: [a, b], dir, spread, speed, up, life, grow, flat, pal, lobes, box })`, палитры `cream taupe white smoke cloud gold plank`.
- `X.shards(dt, { kind: rock|board|timber|tile|splinter|paper|glass, at, n, size, dir, speed, up, spin, floor })`, `X.piece(kind, i, место, поворот, размер)`.
- `X.ring(dt, { at, normal, r0, r1, time, width })`, `X.streaks({ at, dir, n, len, r, span, speed, t, w })`, `X.motes({ at, box, n, size, t })`, `X.line(точки, { w, color })`.
- `makeCrater({ r })` пол проломлен, `makeFurrow({ len, w })` борозда, `makeBreach({ r, box })` дыра в стене (`userData.look` показывает вид за ней), у всех `userData.set(0…1)`.
- `makeRail()` рельс, который гнётся, `makeSweat(G)` пот. Места: `makeHall()`, `makeTown()`, `skyDome()`, `house()`.

Толпа: `C = await makeCrowd({ who })`, `C.seat(имя, места)`, `C.show(имя)`, `C.bob(имя, f)`, `scene.userData.cull = C.cull`; `H.seats(ряд, { pose })` не сажает двойников рядом. `makeExtra('c6')` один живой человек.

## Рисунок поверх кадра: `draw2d.js`

`star`, `wedges`, `rays`, `dryBrush`, `glint`, `brushText`, `card`, `measure`, `paperBg`, `pen`, `arc`, `dreadFrame`, `eyeMacro` (глаза во весь кадр), `boil(f)` меняет рисунок раз в три кадра.

## Фильм

План: `shot('имя', длина, c => { …; return { focus, blur, overlay: g => … }; }).say('n01', 0.1)`; `c.lt` время от начала плана, `c.u` доля плана, `c.f` кадр. `K.reset()` перед каждым кадром ставит всё в исходное состояние:
план не должен ничего помнить от соседнего. `.cue(dt, 'звук')` метка для `sound.py`.

**Нельзя** ставить комментарий `//` внутрь длинной строки с несколькими операторами: он молча отрезает её конец.
