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

Толпа: `C = await makeCrowd({ who })`, `C.seat(имя, места)`, `C.show(имя)`, `C.bob(имя, f)` (`f` это прыжок в метрах: тем, кто сидит, 0), `scene.userData.cull = C.cull`; `H.seats(ряд, { pose })` не сажает двойников рядом. `makeExtra('c6')` один живой человек.

## Рисунок поверх кадра: `draw2d.js`

`star`, `wedges`, `rays`, `dryBrush`, `glint`, `brushText`, `card`, `measure`, `paperBg`, `pen`, `arc`, `dreadFrame`, `eyeMacro` (глаза во весь кадр), `boil(f)` меняет рисунок раз в три кадра.

## Фильм

План: `shot('имя', длина, c => { …; return { focus, blur, overlay: g => … }; }).say('n01', 0.1)`; `c.lt` время от начала плана, `c.u` доля плана, `c.f` кадр. `K.reset()` перед каждым кадром ставит всё в исходное состояние:
план не должен ничего помнить от соседнего. `.cue(dt, 'звук')` метка для `sound.py`.

**Нельзя** ставить комментарий `//` внутрь длинной строки с несколькими операторами: он молча отрезает её конец.

## Библиотека третьей серии

В начале каждого файла стоит шапка: что он умеет и как вызывается. Здесь только указатель, чтобы знать, что уже есть и не строить заново.

**Лента и люди**
- `reel.js` лента планов по местам: `K.in('место')`, `K.shot(имя, длина, fn, { w, sim }).say(id).cue(dt, 'звук')`; `K.cast('имя')` человек из картотеки, `K.fx`, `K.px(точка)` место точки на экране.
- `moves.js` библиотека поз `MV` и лиц `EX` для любого тела; `tailor.js`, `wear.js`, `gear.js`, `pattern.js` одежда, железо, кружево и вышивка; `soft.js` ткань, волосы и верёвки, которые движутся сами
  (в планах со сменой масштаба выключать: `{ sim: false }`).
- `wear.js` `robe(T, …)` халат с поясом, рукавами и подолом. Тело под ним сам делает тоньше `slim()`: острый локоть и согнутая спина не вылезают сквозь ткань, а голый локоть,
  с которого рукав съехал, остаётся обычным. У ткани, которая лежит вплотную к другой ткани, контур отодвигать: `outline: { push: 0.07 * k }`, иначе он проступает полосами.
- `soft.js` ткань, которую зажало в глубоком приседе между животом и бёдрами, в расчёте не успокаивается никогда. Рисунок замечает эту дрожь сам (`shake()`, `still()`) и ведёт ткань
  медленно, а размах, полёт и падение остаются живыми. Двум слоям на одной ноге нужен разный `wrapM` (м от ноги), иначе они ложатся в одно место и просвечивают друг сквозь друга пятнами.
- Широкий рукав на руке, которой машут: `рукав.hug(['uaL', 'faL'])` в каждом кадре плана до позы фигуры, он облегает руку и не пропускает её сквозь ткань; `рукав.hug()` возвращает всё как было.
  Фигуру в халате не показывать со спины в глубоком приседе: подол расходится на бедре. Лучше с самого начала поза на одном колене или на ногах.
- Тело Тео под нижним краем куртки покрашено как брюки (`theo.js`), поэтому щели на пояснице не бывает, даже когда куртка задирается.
- `bones.js` настоящий скелет для любого человека: `skeletonOf(T, BX)`, `.jaw(deg)`, `.crack('R', { k, off })`; `skullAlone` отдельный череп. Плоских значков (череп, кости, сердечки) среди объёмных фигур не бывает.
- `warp.js` вмятина в уже нарисованном: щека под кулаком, стена, лист металла.
- Человек из картотеки без своего света получает его так: `if (!B.lit) ownLight(B, () => [B.root, B.extra3d])` (`cel.js`), потом в плане `B.lit([x, y, z], { lit, shade })`. Нужно, когда герой попал в тень навеса или дома.
- Свет на одной фигуре: `T.lightFrom([x, y, z], { lit, shade, take, lamp: 0 })`; `lamp: 0` убирает с неё тёплый свет сцены (призраки, силуэты).

**Места**
- `laundry.js` прачечная Джун (восемь сушилок, у седьмой сломана дверца), `drum.js` барабан большой машины изнутри, `wash.js` и `yard.js` мелочи прачечной и двора.
- `street.js`, `night.js`, `hill.js` главная улица днём и в два часа ночи, водонапорная башня, холм с фонарями; `roofs.js`, `town.js`, `country.js` старый квартал, городок, поля вокруг арены.
- `arena.js` деревянная чаша с каменными часами на полу, `spectators.js` дальняя толпа (тысячи), `crowd.js` ближние зрители, `desk.js` пульт звука.
- `attic.js` комната Тео, разбирается по стенам; `room.js` спальня матери; `bed.js` кровать с живым одеялом; `hall.js` и `trial.js` старый зал и его вещи; `truck.js` грузовик, который сминается об палец.
- `siege.js`, `pocket.js`, `after.js` вещи глав X, XI и XIV: телефон, швабра, билетики, секундомер, голуби, пояс, монета с часами.
- `build.js`, `sets.js` из чего собирать новое место и его свет.

**Вместо плоских значков.** Схема, сравнение, шутка рассказчика тоже строятся моделями: они стоят на загнутом листе бумаги в клетку, со светом и тенью.
- `bench.js` лист `makeSweep()` и вещи на нём: дом в разрезе с шаром на верёвке, ряд предметов с одной дырой насквозь, погремушка, надгробия, монета с рельефом, спираль ДНК.
- `pillars.js` столбики сравнения, на которых стоят люди; `toytown.js` игрушечный город по колено, дорога пунктиром, ночное небо; `office.js` комната внутри головы: два окна-глаза, пульт, рубильник.
- `notes.js` ноты с головкой, штилем и флажком: `paintNote(g, x, y, s, { rot, yaw, pitch, kind, col })` летит где угодно поверх кадра, `noteGeo(kind)` та же нота вещью в сцене; `note()` из `kit.js` рисует ими же.
- `dials.js` доска часов `makeHours({ r, col })`, из которой вырезан толстый ломоть (`.set(8, 23)`: восемь часов с одиннадцати вечера); `pocket.js` `makeStopwatch({ r, face })` секундомер любого размера, `minuteFace` его циферблат в минутах.
- `bench.js` `makePad()` блокнот врача и `makeSteth()` стетоскоп; `clockwall.js` (рядом с главами) стена с часами в два метра и карточками всех трёхсот бойцов.
- `bakery.js` настоящая витрина пекарни с хлебом и тортами: `bayOn(K.worlds.street, ST)(true)` в плане, где она близко; дальним планам хватает нарисованной.
- `fair.js` стол научной ярмарки с растущей кривой, солнце и луна шарами, глобус; `siege.js` `makePhoneWall` стена телефонов, на которых идёт один и тот же ролик (кадры собирает `episodes/asleep/make_clip.py`).
- `pilot.js` лётчик с кабиной, лицо сползает от перегрузки (`gsag`); `cast/extras.js` прохожие на один план: турист, гонщик, ходок, школьник.
- `bones.js` ещё умеет ломать: `.snap('L', 5, { k })` ребро, `.part(…)` одна кость крупно, `.breakJaw(k, { drop, push, tilt })` челюсть натрое, `.gap(1 | -1)` место излома в мире.
- `refine.js` `refineHands(await loadHuman('c5'), 2)` до `K.cast`: гладкие пальцы для крупного плана.
- Отражение в глазу: кадры снимает `episodes/asleep/reflect.js` (`--q part=reflect --stills … --dir reflect`), вырезает `make_reflect.py`, картинку даёт `pic('eye_rib')` из `kit.js`.

**Касания без проткнутых моделей** (`episodes/asleep/kit.js`, в плане доступны как `A.…`; место кисти считается по самой вещи, а не на глаз)
- Кисть на вещи: `A.hold(T, S, pose, { p, along, palm, r })` хват палки или ручки толщиной `r`, `A.nip(…)` щепоть за край, `A.leaf(T, S, pose, { p, n, up, r })` лист, билет
  или телефон между большим пальцем и ладонью, `A.cup`, `A.bar`, `A.pen`, `A.clasp`; `A.tips(T, S, r)` говорит, где сейчас кончики пальцев и куда смотрит щепоть.
- Люди друг с другом: `A.hug`, `A.cheek`, `A.fold`, `A.grab`, `A.pull`; подошвы и колени на полу `A.feet(T, pose)`, `A.kneel(…)`; палец к губам `A.hush(T, at, rest, pose, q, S)`.
- Поднятая рука в широком рукаве: `A.noon(…, { tied: 1 })` ставит вместо Нуна его же с подвязанными рукавами. В наборе главы для этого нужен второй человек
  `N.tied = await K.cast('noon', { sleeve: { w: [0.017, 0.09], bag: 0.06, to: 1.32, drop: 0.55 } }, 'noonTied')`. Обычный рукав у вытянутой руки встаёт диском и прячет кисть.
- Своя краска у пятна: в `dye` цвет света `base`, цвет тени `own`; `dark` это число, а не цвет, строка в нём делает вещь чёрной.
- Ладонь под подносом: большой палец сложить (`curlR: [0.75, 0.05, …]`), иначе он выходит сквозь поднос. Удар в лицо: `E.dent` глубже 0,55 превращает голову в плоскую маску.

**Помощники серии** лежат рядом с главами: `episodes/asleep/kit.js` (общие), `c08_kit.js` зал, `c09a_night.js` улица ночью, `c10_kit.js` осада, `c11_kit.js` карман, `c12_ring.js` арена с двенадцатью чемпионами.

## Звук длинной серии

- `tools/voice_takes.py <серия> <папки дублей>` выбирает дубль, выравнивает слова, пишет `timings.json` и `build/<серия>/voice/*.wav`.
- `tools/mk_lib.py` звук по имени метки (`.cue(0.1, 'floor_smash')`), больше 800 имён; `python3 tools/mk_lib.py <cues.json> --try` покажет имена без звука. Удары громче −11 дБ поджаты.
- `tools/mk_music.py` инструменты, хор и настроения; `Band(a, z)` живёт во времени фильма: `battle`, `sly`, `waltz`, `western`, `hit`, `rise`, `ens`, `tune`, `cut`.
- `episodes/asleep/score.py` партитура: кусок на каждую сцену, удары стоят на метках картинки. `times.py` находит время реплики, слова, плана и метки.
- `episodes/asleep/sound.py voice sfx air hum music mix` собирает дорожки и сводит в −14 LUFS; `fixes.py` ручные правки: гул, воздух, тишина, реплики, которым мешал шум (`DUCK`).
- `tools/join.py <серия> --src <папка>` склеивает части чистового рендера, кладёт поверх исправленные планы `patches/<часть>_<первый кадр>.mp4`, переводит цвет в bt709 и кодирует каждую часть один раз. Источником может быть и папка уже закодированных частей (`master/`): тогда меняются только части с правками. `--compare <фильм>` сверяет каждый кадр готового файла с рендером.

