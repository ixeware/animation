# Ролик 3 для Chessigma (дебюты): «The London» — факты и источники

Сценарий — [SCRIPT.md](SCRIPT.md). Факты проверены 6.12.2026.

## Лондон на матче 2023 года (Дин — Непомнящий, 6-я партия)

- **Дата и место:** 16.04.2023, Астана, 6-я партия матча за звание чемпиона мира.
- **Дин начинал партию с отставанием в очко:** «As in rounds three and four, Ding started game six on the backfoot, a
  point down in the match» ([FIDE](https://www.fide.com/the-pendulum-swings-ding-liren-equalises-again/)).
- **Ходы:** 1.d4 Nf6 2.Nf3 d5 3.Bf4 — Лондонская система; до 12-го хода шли по теории, 12.Ne5 (FIDE). Партия кончилась
  на 44-м ходу, после четырёх часов игры (FIDE; другие источники пишут 46 ходов — число ходов в ролике не называем).
- **Комментатор не поверил.** Chess.com: «When play began with 1.d4 Nf6 2.Nf3 d5, commentator Howell scarcely had time
  to complete his sentence: "Surely he's not going for the London System" before Ding played his bishop to f4 and left
  the board» ([Chess.com](https://www.chess.com/news/view/fide-world-chess-championship-2023-game-6)). Howell — гроссмейстер
  Дэвид Хауэлл, комментатор трансляции. В ролике его слова — текстом на экране, голос не подделываем.
- **Впервые на матче за звание чемпиона мира:** «This marked the first time that the London has been played in a world
  championship match» (Chess.com, там же; твит Питера Доггерса от 16.04.2023 там же: «the first time ever that the
  London System was played in a world championship»). Первый матч за звание чемпиона мира — Стейниц — Цукерторт, 1886;
  отсюда «137 лет» (2023 − 1886).
- **Мат и сдача:** «took advantage of his opponent's series of positional inaccuracies to gain a winning position,
  culminating in a mating net that forced Nepomniachtchi's resignation. After six games, the score is tied at 3-3»
  (Chess.com).
- **Слова Непомнящего:** «I played one of my worst games ever. Every move was bad…», «My whole game consists of
  inaccuracies»; Лондон он ждал: «he expected the London system to be played in one of the games» (FIDE).
- **Через две недели Дин — чемпион мира:** 30.04.2023 он выиграл тай-брейк в рапид
  ([Wikipedia, World Chess Championship 2023](https://en.wikipedia.org/wiki/World_Chess_Championship_2023)).
- **Корону у Дина забрал Гукеш:** 12.12.2024, Сингапур, 7,5 : 6,5
  ([Wikipedia, World Chess Championship 2024](https://en.wikipedia.org/wiki/World_Chess_Championship_2024)).

## Лондон — мем «самого нелюбимого дебюта»

Это оценка, а не факт; в ролике — как мем:
- форумы: [Chess.com, «Why exactly does the London get so much hate?»](https://chess.com/forum/view/chess-openings/why-exactly-does-the-london-get-so-much-hate),
  [Lichess, «Why everyone hates the London System opening?»](https://lichess.org/forum/general-chess-discussion/why-everyone-hates-the-london-system-opening?page=2),
  [Chess.com, блог «Pls Stop the Hate on The London System»](https://www.chess.com/blog/carolashp6/pls-stop-the-hate-on-the-london-system);
- сам Chessigma пишет во вступлении к курсу: «I love it, which is apparently an embarrassing thing to admit», а в
  Anti-London: «I love the London, right up until somebody plays it against me»;
- «Same five moves. Against everything» — об этом же Chessigma: «a chess opening for White built on a setup rather than
  a tree of memorized lines… builds the same position against almost anything Black does»
  ([chessigma.com/openings/london](https://www.chessigma.com/openings/london)).
- Магнус его играет: «Gata Kamsky, Levon Aronian and Magnus Carlsen have played it often» (Chessigma, там же); видео
  Chess.com [«London System: How Magnus Wins With The London»](https://www.chess.com/video/player/london-system-how-magnus-wins-with-the-london).

## Ловушка «на автопилоте»: гамбит Энглунда, мат на 8-м ходу

Линия (проверена python-chess 6.12.2026: позиция в конце — мат): 1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Bf4 Qb4+ 5.Bd2 Qxb2
6.Bc3 Bb4! 7.Qd2 Bxc3 8.Qxc3 Qc1#.
- Оценки облака Lichess (`lichess.org/api/cloud-eval`, 6.12.2026): после 4.Bf4 у белых +1,3 — сам ход Bf4 хороший;
  после 5...Qxb2 лучший 6.Nc3 (+2,1); **ошибка — 6.Bc3??**, после 6...Bb4! −4,4. Поэтому в голосе не говорим, что
  Bf4 — ошибка: «лондонский» Bf4 «как всегда», а проигрывает погоня за ферзём 6.Bc3.
- Chessigma сам предупреждает: «A few replies need their own answer instead of the usual moves: … and the Englund
  Gambit, 1...e5» ([London](https://www.chessigma.com/openings/london)); их курс Englund Gambit за чёрных: «set the
  Qb4+ trap. Punish 6.Bc3 with ...Bb4 and win heavy material, often the queen» ([все курсы](https://www.chessigma.com/openings)).
- Запасная, тише: 1.d4 d5 2.Bf4 c5 3.e3 Nc6 4.c3 Qb6 5.Nf3?! Qxb2 — пешка b2 теряется (их текст: «Do not answer ...Qb6
  with an automatic Nf3 here: the queen simply takes on b2»), но облако даёт всего −0,35: для ролика слабо.

## Chessigma: тренажёр дебютов

Страницы проверены 6.12.2026:
- [chessigma.com/openings](https://www.chessigma.com/openings) — «Chess Opening Trainer. Learn an opening line by line.
  Play your side's moves, the board answers back.» Заголовок страницы: «Learn Free With a Move-by-Move Trainer». Всего
  906 линий.
- [chessigma.com/openings/london](https://www.chessigma.com/openings/london) — курс London, 30 линий; режимы Learn,
  Practice, Arena, Streak.
- [chessigma.com/openings/anti-london](https://www.chessigma.com/openings/anti-london) — Anti-London за чёрных, 40 линий;
  «The London, also called the London Opening, has become the most common queen-pawn opening at club level».
- Что бесплатно, а что нет, и точный текст рекламы — спросить у Элиота (как в роликах 1 и 2).
