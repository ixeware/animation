# Ролик 3 для Chessigma (дебюты): «Sodium» — факты и источники

Сценарий — [SCRIPT.md](SCRIPT.md). Факты проверены 8.12.2026. Пересчитать числа перед рендером:
`python3 episodes/sodium/count.py <папка-кэш>` ([count.py](count.py)); партии за декабрь он скачивает заново.

## Почему эта тема: мем недели

Мем «chill guy» про Леви — самая большая волна шахматного TikTok на 7–8.12.2026. Это экран выбора тренера, где у Леви
реплика «I'm just a chill guy who can improve your chess game. Pick me!». Выбираешь другого тренера — его плитка
пустеет: «Леви-яндере» убрал соперника. Миттенс при этом не шевелится. Форме один-два дня, копии — записи экрана на
8–13 секунд; ролика с историей или цифрами по нему ещё нет.

| Ролик | Просмотры (8.12) | Что важно |
|---|---|---|
| [@sariem657, «I'm sorry bro»](https://www.tiktok.com/@sariem657/video/7716471323555319054), 7.12, 8 с | 4,6 млн; 1,0 млн лайков, 262 тыс. репостов, 151 тыс. сохранений | Леви выбран → его реплика → выбор Dr. Wolf → плитка Dr. Wolf пустеет. Топ-комментарии: «mittens do NOT move a muscle 😭» (83 тыс.), «Das ist NICHT Levy 😭» (76 тыс.), «what is this trend bro 😭» (28 тыс.), «Levy tsundere» (15,5 тыс.), «why he acting like a yandere» |
| [@cheremsha1230, «Levi chill😭»](https://www.tiktok.com/@cheremsha1230/video/7716579828224347412), 7.12, 13 с | 931 тыс.; 194 тыс. лайков | «levy and mittens» (10 тыс.), «Ruben was jumped Bro 😭💔» (3,3 тыс.), «yandere levy👀» (1,9 тыс.), «guys i made one for david» — формат расходится |
| [@acrnq1, «Yo levy chill»](https://www.tiktok.com/@acrnq1/video/7713179320340008214), детский фильтр | 3,8 млн; на hooked.so — 443× обычного у аккаунта | «free rook» (54 тыс.) |
| @acrnq1, «OHHHHHHH AHHHHHH» | 1,9 млн | та же волна «Levy, chill» |

Сбор: страницы роликов и `api/comment/list` (скрипт `comments.py` в рабочей папке сессии); сводка недели —
[hooked.so/viral-videos/tiktok/chess](https://hooked.so/viral-videos/tiktok/chess) и
[hooktrend.com/niches/chess](https://hooktrend.com/niches/chess) (1–7.12).

**Почему это наше:** два героя мема — Леви и Миттенс — это два самых больших ролика канала (Миттенс, `gmhunter`).
Свой приём — «мы сами посчитали» — уже сработал на Леви в `gmhunter`. Ролика о том, что Леви играет 1.Na3, поиск не
нашёл (8.12: запросы «GothamChess Sodium Attack», «Levy Rozman 1.Na3» — только партии в базе Chess.com, ни одного видео).

## Наш подсчёт

Публичный API Chess.com, аккаунт `GothamChess`: 116 месячных архивов, март 2017 — 8.12.2026 (последняя партия —
8.12, 05:42 UTC), и список аккаунтов с титулом GM
([`player/gothamchess/games/archives`](https://api.chess.com/pub/player/gothamchess/games/archives),
[`titled/GM`](https://api.chess.com/pub/titled/GM)). Считаем только обычные шахматы (`rules = chess`); первый ход —
первый ход белых в PGN. Скрипт — [count.py](count.py).

| Строка в ролике | Факт | Источник |
|---|---|---|
| «Levy says he's a chill guy» | Реплика его тренера на экране выбора: «I'm just a chill guy who can improve your chess game. Pick me!» (кадр 1,0 с ролика @sariem657) | ролик выше |
| «Pick anyone else, and they're gone» | Шутка мема: плитка выбранного тренера пустеет (кадры 5,2 и 6,6 с ролика @sariem657). Это монтаж мема, не факт о Chess.com | ролик выше |
| «all thirty-four thousand of his games» | 34 393 партии в обычные шахматы (всего в архиве 34 862, с вариантами); блиц 19 963, пуля 13 910, рапид 500, по переписке 20 | наш подсчёт |
| «This year, two hundred forty-two start with a knight on the edge» | 2026: 2127 партий белыми, из них 242 начаты конём на край — 117 раз 1.Na3 и 125 раз 1.Nh3 (11,4 %). До 2025 года 1.Nh3 — 8 партий за восемь лет | наш подсчёт |
| «Knight h3: Ammonia» | 1.Nh3 — Amar Opening; другие названия — Paris Opening, Drunken Knight, Ammonia Opening: NH3 — формула аммиака | [Wikipedia, Amar Opening](https://en.wikipedia.org/wiki/Amar_Opening) |
| «Knight a3: the Sodium Attack» | 1.Na3 — Durkin Opening, она же Sodium Attack: Na — символ натрия; прозвище дал Эрик Шиллер | [Wikipedia, Durkin Opening](https://en.wikipedia.org/wiki/Durkin_Opening), [Chess.com, Sodium Attack](https://www.chess.com/openings/Sodium-Attack) |
| «Every coach tells you not to» | Школьное правило «a knight on the rim is dim»: конь на краю бьёт меньше полей. Обобщение без имени автора | общеизвестно |
| «The engine agrees: minus half a pawn» | Облако Lichess: после 1.Na3 −0,52 (глубина 46), после 1.Nh3 −0,42 (глубина 60), после 1.e4 +0,18 (глубина 70); 8.12.2026 | `lichess.org/api/cloud-eval` |
| «Ammonia stinks. He wins less than half» | 1.Nh3 в 2026: 125 партий, 59 побед, 13 ничьих, 53 поражения — побед 47,2 % (за всё время 140 партий, 49,3 %) | наш подсчёт |
| «Drop it in water... and it explodes» | Натрий бурно реагирует с водой, выделяющийся водород может взорваться — школьная химия | общеизвестно |
| «Four hundred sixty Sodium games. He wins six in ten» | 1.Na3 за всё время: 460 партий, 275 побед, 26 ничьих, 159 поражений — побед 59,8 % (очков 62,6 %). Для сравнения: все партии белыми в 2026 — 57,6 % побед | наш подсчёт |
| «Twenty grandmasters, blown up» | 1.Na3 против аккаунтов из списка GM: 43 партии, 21 победа, 1 ничья, 21 поражение; побеждены 20 разных аккаунтов (один — дважды) | наш подсчёт |
| «The latest? December seventh» | GothamChess (3027) — snailbenoni (GM, 3034), Chess.com, пуля 1+0, 7.12.2026, 05:14 UTC: 1.Na3 g6 2.c3 Bg7 3.Nc2 … 10.Nh3 (в одной партии оба коня на краю) … 48.Rg7, 1–0, «GothamChess won on time» | [партия 188930222412](https://www.chess.com/game/live/188930222412); PGN — [`gotham_sodium_2026-12-07.pgn`](../../engine/data/gotham_sodium_2026-12-07.pgn), JSON — [`.json`](../../engine/data/gotham_sodium_2026-12-07.json) |
| «And Mittens didn't move a muscle» | Пасхалка: топ-комментарий мема, 83 тыс. лайков. Не утверждение о партиях | ролик выше |
| «Chessigma's free trainer has twenty-eight openings. Play your move, the board answers back» | [chessigma.com/openings](https://www.chessigma.com/openings), 8.12.2026: «Chess Opening Trainer. Learn an opening line by line. Play your side's moves, the board answers back»; у Chessigma 28 своих курсов (от London и Anti-London до White vs the Caro-Kann), 906 линий; заголовок страницы — «Learn Free With a Move-by-Move Trainer» | сайт |
| «Sodium not included» | Курса 1.Na3 среди их 28 нет (есть курсы игроков, но не этот) | сайт |
| «How many of his four hundred sixty Sodium games did Levy lose?» | Ответ — 159 (на 8.12.2026) | наш подсчёт |

Ещё из подсчёта, если понадобится: против 1.e4 Леви чаще всего играет Каро-Канн — 2008 партий из 7232 (27,8 %),
следом французская (1747). Первые ходы белыми за всё время: 1.d4 — 5941, 1.e4 — 5065, 1.b3 — 2056, 1.c4 — 1782,
1.Nf3 — 546, 1.Na3 — 460. Курс Caro-Kann у Chessigma есть («a rock-solid answer to 1.e4»).

## Осторожно

- Мем — монтаж поверх экрана выбора тренера Chess.com. Их экран не копируем: своя сетка плиток, наши персонажи, без
  логотипов и без их выдуманных тренеров (Dr. Wolf, Ruben); реплику Леви цитируем, как в меме.
- Логотип Chessigma — только у «тебя» и в приложении, не в кадрах с Леви и Миттенс (правило 78). Мы не говорим и не
  показываем, что Леви советует Chessigma.
- У Леви своя школа дебютов (Chessly). Ролик о том, как он играет, а не о его курсах; сравнений с ним в рекламе нет.
- «Blown up» и плитки, которые взрываются, — образ. Партии выиграны на доске: где на время, где матом.
- Числа меняются каждый день: перед рендером пересчитать `count.py` и поправить плашки.
