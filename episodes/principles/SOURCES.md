# Ролик 2 для Chessigma (принципы): факты и источники

Сценарий — [SCRIPT.md](SCRIPT.md). Факты проверены 28–29.11.2026; подробный разбор и тренды — в [IDEAS.md](../../IDEAS.md),
первый раздел.

## Цитаты хука (на экране текстом, голоса героев не подделываем)

**«I hate chess» Фишер сказал на камеру.** Март 2005 года, перелёт из Японии в Исландию сразу после японской тюрьмы:
выпустили его 23.03, в Рейкьявике он приземлился ночью 24.03, через Копенгаген.
- Слова его голосом в копии на TikTok (наша расшифровка Whisper): «No, I hate chess very much. No, I don't need the
  money. No, I don't need it… I hate chess. I hate chess.»
- Дальше он объясняет: «It's all about memorization. It's all about pre-arrangement. Creativity is lower down on the
  list.»
- Запись — три части по 8–9 минут, снятые в том полёте. Права заявляет Фридрик Гудмундссон (фильм «Me & Bobby
  Fischer», 2009); копию на YouTube сняли по его жалобе. Поэтому клип и голос не берём, только слова.
- Источники:
  - [копия на TikTok](https://www.tiktok.com/@noir_of_night/video/7602279613842214152);
  - [форум Chess.com, 2012](https://www.chess.com/forum/view/off-topic/bobby-fischer-quothated-chessquot-must-see-video);
  - [ChessBase, 25.03.2005](https://en.chessbase.com/post/tumultuous-welcome-for-fischer-in-iceland);
  - [Wikipedia, Me and Bobby Fischer](https://en.wikipedia.org/wiki/Me_and_Bobby_Fischer);
  - [Wikipedia, Bobby Fischer](https://en.wikipedia.org/wiki/Bobby_Fischer).

**«I don't really enjoy playing chess» — слова карусели, выбор автора 29.11.** Его слова: «да блять в цитате сделай
просто I don't really enjoy playing chess, убрав classical», правило 83. Магнус говорил это о классических шахматах, на
Norway Chess 2025, и у изданий слова разные:
- после поражения Гукешу (01.06): «I just don't enjoy (classical chess) that much» —
  [Outlook India](https://www.outlookindia.com/sports/others/d-gukesh-vs-magnus-carlsen-world-champion-was-blindly-pushing-claims-norwegian-maestro-after-defeat);
- после партии с Накамурой: «Honestly, I don't like playing classical games anymore» —
  [блог на Chess.com](https://www.chess.com/blog/jonahtcc/carlsen-leaves-the-door-open-to-retiring-from-classical-chess);
- после победы в турнире (06.06): «I didn't really enjoy playing classical chess… I enjoy other forms of chess more» —
  [The Bridge](https://thebridge.in/chess/magnus-carlsen-gukesh-defeat-not-positive-memory-53458).

Слово «classical» и годы обеих цитат — в закреплённом комментарии. В письме Элиоту не пишем, что цитата дословная.

## Бит 1: шахматы Фишера

Фишер придумал шахматы Фишера (Fischer Random, Chess960) и представил их в 1996 году в Буэнос-Айресе
([Wikipedia, Chess960](https://en.wikipedia.org/wiki/Chess960)). Свою причину он назвал в том же полёте 2005 года: в
обычных шахматах «all about memorization… pre-arrangement». Отсюда «hated it so much, he invented his own chess».
Порядка событий голос не утверждает (изобрёл в 1996-м, «I hate chess» — 2005-й).

## Биты 2–8: Карлсен — Со, финал Banter Series 2020

- **Партия.** chess24 Banter Series, финал, 29.09.2020, партия 1 четвёртого сета: 1.f3 e5 2.Kf2, Карлсен выиграл на 80-м
  ходу. Рейтинги 2863 и 2770. Финал шёл онлайн.
- **Где лежит.** PGN — `engine/data/carlsen_so_banter2020.pgn` (заголовки: «Chess24 Banter Final 2020», 1-0); подробнее
  — `episodes/bongcloud/SOURCES.md`.
- **Источники:** [TWIC](https://theweekinchess.com/chessnews/events/chess24-banter-series-2020), Guardian 02.10.2020,
  [Wikipedia, Barnes Opening](https://en.wikipedia.org/wiki/Barnes_Opening).
- **Слова Со:** «It's hard to forget the game when someone plays f3 and Kf2 and just crushes you. That's so
  humiliating.» — `episodes/bongcloud/SOURCES.md`.
- **Мат дурака** — самый быстрый мат в шахматах: 1.f3 e5 2.g4 Qh4#, с 1...e6 тоже
  ([Wikipedia, Fool's mate](https://en.wikipedia.org/wiki/Fool%27s_mate)). Поэтому 1.f3 — «the first move of the fastest
  checkmate in chess».
- **Чем плох 1.f3.** Ход не развивает фигуру, не открывает линий, отнимает у коня поле f3, ослабляет королевский фланг
  и открывает диагональ e1–h4. Эдмар Меднис считал его худшим из 20 первых ходов, Бен Файнголд учит «Never play f3»
  ([Wikipedia, Barnes Opening](https://en.wikipedia.org/wiki/Barnes_Opening)). Наш Stockfish хуже ставит только 1.g4,
  поэтому в голосе нет слов «худший ход».
- **Со — чемпион мира по шахматам Фишера.** Первый чемпион мира по Fischer Random: 02.11.2019 обыграл Карлсена в финале
  13,5 : 2,5, это очки, а не партии ([Wikipedia, Wesley So](https://en.wikipedia.org/wiki/Wesley_So)). Следующий
  чемпионат прошёл в 2022 году, поэтому в сентябре 2020-го титул был у Со: «His opponent was the world champion of
  Fischer's chess» верно.

## Биты 9–12: чемпионат мира 2026, партия 1

- **Партия.** 24.11.2026, Синдаров — Гукеш, ничья на 38-м ходу.
- **Ловушка.** После 27.Nxf5+! взятие коня проигрывает двойному шаху Bg5+. Проверено python-chess: после 27...Bxf5
  28.Bg5+ шах дают ладья e2 и слон g5.
- **Отчёт Chess.com:** «Gukesh calmly played 27...Kf6!, not fearing the exposed position of his king».
  - Синдаров: «I saw all this but I missed 27...Kf6 was super-strong — I didn't get a good evaluation for this move».
  - Гукеш: «I thought I'm more than safe, even!»
  - Потом Синдаров ладьёй на h5 свёл партию к повторению.
  - Источник: [Chess.com, Colin McGourty](https://www.chess.com/news/view/2026-fide-world-chess-championship-game-1);
    позиция — [Wikipedia](https://en.wikipedia.org/wiki/World_Chess_Championship_2026).
- **Позиция после 27.Nxf5+, ход чёрных:** `r5r1/1pp1kp2/2n1b2p/2p2N2/1bP3P1/1P2B2P/4R3/3RN1K1 b - - 0 27`.
  - Ферзи разменены на 8-м ходу (8.Qxd8+ Kxd8, берлинский эндшпиль). Поэтому «keep your king safe», а не «hide your
    king»: в эндшпиле активный король — сам по себе принцип.
  - Партия — `engine/data/sindarov_gukesh_wch2026_g1.pgn`
    ([трансляция Lichess](https://lichess.org/broadcast/fide-world-chess-championship-2026/game-1/xLgOJ6cb)).
- **Чего не берём.** «9 минут на часах» у Гукеша есть только в Википедии.

## Цифры на чеках — наш расчёт

Stockfish 16, глубина 28. Шансы считаем по формуле Lichess: `50 + 50·(2/(1+e^(−0,00368208·cp)) − 1)`.

**Карлсен — Со:**
- начальная позиция: +0,25, у белых 52,3 %;
- после 1.f3: −0,72, 43,4 % (чек «f3 −9%»);
- после 1...e5: −0,62, 44,3 %;
- после 2.Kf2: −1,64, 35,3 % (чек «Kf2 −9%»).

Итог на чеке — «52% → 35%».

**Синдаров — Гукеш, после 27.Nxf5+ (проценты — у чёрных):**
- 27...Kf6: 0,00, 50 %, лучший ход (чек «0%»);
- 27...Ke8: 48,5 %;
- 27...Bxf5: 35,4 %, двойной шах (призрак взятия, чек «−15%»);
- 27...Kf8: 30,4 %.

Если модуль Chessigma даст для этих партий свои цифры и названия принципов, на чеки ставим их (запись автора), а наши
цифры остаются здесь для сверки.

## Пасхалки и отсылки

- Табличка «NEVER PLAY f3» — так учит Бен Файнголд.
- Подпись «Bro thinks he's Magnus» — живой мем. У chessbrah 28.11: «Bro thinks he is Magnesium Calcification (Bro is
  676 elo)», 268,9 тыс. просмотров.
