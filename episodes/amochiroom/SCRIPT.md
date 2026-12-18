# The 64 Files × Amochiroom Puzzle: Room Sort — «Fischer's chair X-rayed»: сценарий

**Статус (18.12.2026):** черновик v3 — реклама переделана по брифу Bioby от 11.12, история и хук — как в v2.
Файл: `build/The64Files_Amochiroom_v3_DRAFT.mp4` (в git его нет; голос всех фраз — в `tts_cache`). Перед рендером —
`python3 tools/frames.py episodes/amochiroom` (кадры их записи в `build/rec/closet`). Длина 65,1 с, реклама 20 с.
Bioby видели v2 и ответили 10.12 «Looks great»; v3 — им на проверку до 19.12 (письмо — черновик в Gmail, отправка
по слову автора). Условия: $300 за одно видео в TikTok и код Spark Ads на 60 дней (их письмо 11.12); 50 % — когда
примут черновик, 50 % — через 10 дней после выхода, PayPal; если за 7 дней меньше 50k просмотров — ещё одно короткое
видео бесплатно.

**v3 по брифу (11.12):** в телефоне «у тебя» — их запись «Walk-In Closet» со звуками самой игры; голос говорит
«Ah-mochi Room», как просит бриф; «#1 on Google Play» с их картинкой; в конце «Try AMochiRoom» с их логотипом; в посте —
их пять хэштегов и @amochiroom. Реклама по-прежнему в конце (правило 61) и короче 30 с.

**Прошлые версии.** v2 (2.12, 61,6 с, реклама 16,5 с — скриншоты магазинов): реклама перенесена в самый конец по
слову автора на v1 — «может для bioby рекламу в конце сделать а то я бы за милисекунду пролистнул…». v1 — реклама в
середине.

**Хук — по второму пожеланию автора к v1 (1.12):** «и добавь еще тип фишер настолько силен что пришлось заиксреить
стул». Первая фраза теперь «Bobby Fischer was so strong, the Soviets had his chair X-rayed.» (было «The Soviets had Bobby
Fischer's chair X-rayed.»); строка «They could X-ray his chair.» убрана, чтобы рентген не звучал дважды подряд.

**Как устроен ролик, 65,1 с.**
- 0–40,1 с: история целиком, Рейкьявик 1972: обвинение, подозреваемые, проверка; на «they found something» — пауза
  и сразу ответ (две дохлые мухи в светильнике), потом счёт матча 12½ : 8½.
- 40,1–60,1 с: реклама AMochiRoom, 20 с, метка AD (правило 61: реклама в конце). Мост «Your turn to search a
  room»; игра — только у «тебя» (правило 78); в телефоне — их запись игры и их картинки как есть (правило 56).
- 60,1–65,1 с: вопрос зрителю (HOW MANY MOVES?) и петля на первый кадр.

**Звук.** Голос — Callum (`eleven_v3`), как в других роликах канала. Музыка процедурная (coldwar, tension, paranoia,
clockwork, void, build, victory): перед «couldn't» и перед ответом она замолкает, под рекламой приглушена (build, фильтр
2600 Гц). Темы выровнены между собой (`music_even`), 8 LU под голосом (правило 86). Под рекламой — звуки самой игры из
их записи (`photos/rec/closet.flac`): кью `clip` в `audio/mix.py`; при ускоренной записи — каждый звук отдельно, по
списку `photos/rec/closet_sfx.json`.

**Откуда факты.** Факты, цитаты и что нарисовано — [SOURCES.md](SOURCES.md). Текст для озвучки и цвета субтитров —
[script.json](script.json).

## Сценарий

Время — по записанному голосу.

| # | Время, с | Голос | Что на экране |
|---|---|---|---|
| 0 | 0,1–3,6 | Bobby Fischer was so strong, the Soviets had his chair X-rayed. | **Хук (правила 1, 28), по пожеланию автора 1.12.** Обложка: Фишер в своём кресле, окно рентгена над креслом, заголовок FISCHER'S CHAIR / X-RAYED; на «strong» — толчок камеры, он щурится. На «the Soviets» — склейка: на сцене негатоскоп с тёмной плёнкой, снимок кресла проявляется сверху вниз за светлой чертой; на «X-rayed» он готов — вспышка, ударная волна, плашка X-RAY HIS CHAIR с зелёной галочкой (первая плашка эдит-байта). |
| 1 | 3,9–5,3 | They couldn't beat Bobby. | **Эдит-байт.** Крупно Фишер, сверху плашка X-RAY HIS CHAIR с галочкой; на «couldn't» — BEAT BOBBY, на «Bobby» — красный крест. Перед «couldn't» музыка замолкает. |
| 2 | 5,8–7,8 | Reykjavik, 1972. | Зал Laugardalshöll из задних рядов: сцена, короб-светильник над столом, двое за доской. Штамп места REYKJAVIK · 1972. |
| 3 | 7,9–10,6 | Fischer was three points up on the Soviet champion. | Над сценой демонстрационная доска, счётчик +3. На «Soviet champion» — обратная точка: Спасский, титр BORIS SPASSKY · WORLD CHAMPION · USSR. |
| 4 | 10,8–13,5 | The Soviets had held the title for 24 years. | Галерея: пять рам советских чемпионов — силуэты, лиц не рисуем; таблички BOTVINNIK 1948 … SPASSKY 1969. Год бежит 1948 → 1972, рамы загораются в свои годы. Сначала первая рама, на «title» — последняя (Спасский). Плашка 24 YEARS. |
| 5 | 13,7–15,8 | So Spassky's team made an accusation. | Пресс-зал: Геллер читает заявление, вспышки фотографов. Титр EFIM GELLER, штамп ACCUSATION. |
| 6 | 15,9–19,0 | Someone was using chemicals and electronics on Spassky. | Заявление на столе, обводки CHEMICAL SUBSTANCES и ELECTRONIC DEVICES. На «on Spassky» — Спасский: голубые дуги сверху, зелёный дым снизу, звёздочки над головой. Плашка THE CLAIM. |
| 7 | 19,2–21,9 | They suspected Fischer's chair. And the lights. | Кресло Фишера в своём луче, красное кольцо «подозреваемый», плашка SUSPECT 1: HIS CHAIR. На «And the lights» — короб-светильник снизу, SUSPECT 2: THE LIGHTS. |
| 8 | 22,2–24,4 | So Iceland called in two scientists. | Двое исландских учёных въезжают в кадр к столу. Плашка ICELAND · 2 SCIENTISTS. |
| 9 | 24,5–26,0 | They X-rayed the chairs. | Рентгеновский аппарат у кресла Eames, кресло поворачивается, окно снимка. Вспышка, штамп NOTHING. |
| 10 | 26,1–27,8 | Tested scrapings for chemicals. | Химик с пробиркой соскоба, лента хроматографа пишет ровную линию (GAS CHROMATOGRAPHY). Штамп NOTHING. |
| 11 | 27,9–29,1 | Inspected the lights. | Под люком светильника: дверца приоткрывается, луч фонаря ползёт к люку. |
| 12 | 29,3–31,4 | And up in the lights, they found something. | Инженер у люка, свет на лице; на «found» — шок. Пауза перед ответом, музыка молчит (правило 9): дверца светильника открывается до конца, луч фонаря внутрь. |
| 13 | 32,1–33,7 | Two dead flies. | **Ответ.** Внутри светильника, в круге фонаря: две дохлые мухи. Штамп 2 DEAD FLIES. |
| 14 | 34,3–35,9 | The only bugs they found. | Лицо инженера, без эмоций (deadpan); на «bugs» камера рывком наезжает. |
| 15 | 36,5–39,7 | Fischer won the match, 12½ to 8½. | Сцена: счёт FISCHER 12½ — SPASSKY 8½, конфетти, плашка WORLD CHAMPION · REYKJAVIK · 1 SEPTEMBER 1972. |
| 16 | 40,1–41,5 | Your turn to search a room. | **Реклама, метка AD (в конце, правило 61).** Рывок со сцены чемпиона в твою комнату днём (правило 63): окно с городом, полка, лампа; ты с телефоном. |
| 17 | 41,6–43,2 | This is AMochiRoom. (Голос: «Ah-mochi Room», как в брифе.) | Через плечо: главный экран игры, касание Play. Плашка AMOCHIROOM, под ней PUZZLE · ROOM SORT. |
| 18 | 43,3–47,5 | Every box needs something. Handbags, suitcases, hangers. | Их запись «Walk-In Closet» в телефоне, со звуками игры. На «box» — золотая обводка ряда коробок; на каждое название — зелёное кольцо на своей коробке. |
| 19 | 47,6–49,8 | You find them in the mess and tap to sort them. | Запись быстрее в 2,6 раза: касания, вещи летят в коробки, счётчики растут. От «mess» до «tap» — золотая обводка завала. |
| 20 | 49,9–52,5 | Think one move ahead, or the slots fill up. | На «ahead» — золотая обводка коробок, на «slots» — красная обводка ряда ячеек; в игре — «Only 1 slot left!». |
| 21 | 52,5–54,3 | (без голоса) | Коробка Handbags заполняется и закрывается, в игре — «Nice!»; звук игры громче. |
| 22 | 54,4–57,2 | It hit #1 on Google Play's top free games. | Их картинка #1 в телефоне, камера ближе; плашка #1 ON GOOGLE PLAY, под ней TOP FREE GAMES · U.S. |
| 23 | 57,3–58,3 | It's free to play. | Их логотип на белой плитке, плашка FREE TO PLAY. |
| 24 | 58,4–59,8 | Try AMochiRoom. | Плашка TRY AMOCHIROOM, FREE TO PLAY уменьшается под ней. Метка AD — до конца фразы. |
| 25 | 60,1–63,4 | How many moves would you last against Fischer? Comment your number. | Рывок обратно на сцену: через доску на Фишера, плашка HOW MANY MOVES?. На «Comment» — хук задом наперёд до первого кадра: COMMENT YOUR NUMBER, FOLLOW THE 64 FILES; последний кадр совпадает с первым (правило 10). |

**Рекламная часть, 20 с: что говорит голос об игре.**

> Your turn to search a room. This is AMochiRoom. Every box needs something. Handbags, suitcases, hangers. You find
> them in the mess and tap to sort them. Think one move ahead, or the slots fill up. It hit #1 on Google Play's top
> free games. It's free to play. Try AMochiRoom.

- **По брифу Bioby (11.12):** хук в первые 3 с; «Ah-mochi»; чёткая запись игры с её звуками; #1 в Google Play с их
  картинкой («#1 on the U.S. Google Play Top Free Games chart, November 20, 2026»); логотип; в конце «Try
  AMochiRoom»; код Spark Ads на 60 дней. Длина: в брифе «within 30 seconds» — у нас реклама 20 с внутри истории, в
  формате, который они видели в v2.
- **Чего по брифу нет:**
  - полного «messy → tidy». Их запись (60 с) до убранной комнаты не доходит: к концу гардероб ещё в завале, растут
    только счётчики на коробках. Поэтому показаны настоящая сортировка и закрытая коробка Handbags («Nice!»). В
    письме попросить запись законченной комнаты, если нужен весь путь;
  - кросспоста в Instagram Reels и YouTube Shorts: у канала нет этих аккаунтов. Договорённость — одно видео в TikTok
    и код на 60 дней.
- **Строка про ячейки** пересказывает Google Play: «Items without a matching box wait in limited temporary slots, so a
  little planning helps you keep making space».
- **«It's free to play»** — дословно из Google Play («free to play and contains ads»). Слов «no ads» нет.
- **Ссылки в био нет.** В посте `#ad`, @amochiroom и их пять хэштегов (письмо 14.12); при публикации — метка Branded
  content; код Spark Ads — после выхода.

## Отступления от чек-листа удержания

Чек-лист — `memory/retention.md`.

- **Звезда хука — Фишер,** сквозной герой канала, а не звезда сегодняшних эдитов (правило 72). Конфликт — Советы против
  Фишера. Эдит-байт на 2,9–5,3 с: плашки X-RAY HIS CHAIR ✓ и BEAT BOBBY ✗, голос — «They couldn't beat Bobby.»
- **Первая фраза — 3,6 с, а не до 3 с (чек-лист, пункт 1):** так её попросил автор. Темп держат склейки: первая —
  на «the Soviets» (1,6 с), вторая — на «They couldn't» (3,9 с).
- **Длина 65,1 с.** Строки про 24 года (галерея чемпионов), про ячейки и «The only bugs they found» добавлены после
  первой сборки (57 с, реклама 13,8 с). В v2 убраны «So, what was in the lights?» (ответ идёт сразу после «they found
  something») и «They could X-ray his chair.» (повторяла новый хук), а четыре паузы в истории стали на 0,05–0,2 с
  длиннее. В v3 реклама выросла до 20 с: по брифу добавлены #1 в Google Play и «Try AMochiRoom», а строка «Then the
  next room. And the next.» убрана — в их записи следующей комнаты нет.
- **Во время рекламы открытого вопроса нет:** история с ответом закончилась до неё, держит только вопрос HOW MANY
  MOVES? в самом конце. Сверить по графику удержания, сколько зрителей уходит на «Your turn to search a room».

## Пост

> Bobby Fischer was so strong, the Soviets had his chair X-rayed 😳 What they found was not in the chair. How many moves would you last against Fischer? Comment your number 👇
> AMochiRoom @amochiroom is free to play. Try it!
> #ad #chess #bobbyfischer #chesshistory #chesstok #amochiroom #tidyroom #roomclean #cleanroom #puzzlegame

**Закреплённый комментарий** (подробности, которых нет на экране):

> Reykjavik, August 1972: Spassky's second Efim Geller read a statement about letters claiming chemicals and electronic devices in the hall were affecting Spassky. Icelandic scientists X-rayed the chairs (especially Fischer's), ran scrapings through gas chromatography and inspected the lighting: nothing but two dead flies. Fischer won 12½–8½. Sources: New York Times (Harold Schonberg, 1972), BBC (2011).

При публикации — метка Branded content и `#ad`.

## Что нужно до выхода

- Слово автора по черновику v3, потом письмо Bioby с ним (черновик письма — в Gmail, не отправлен; срок — 19.12).
- От Bioby: OK на черновик; запись законченной комнаты, если им нужен весь путь «messy → tidy».
- После OK: счёт на первую половину ($150, PayPal); рендер 4К (`--scale 2`), `tools/proof.py`, коммит и пуш, потом
  публикация с Branded content (правило 70); код Spark Ads — им после выхода.
