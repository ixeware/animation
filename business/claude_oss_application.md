# Заявка в Claude for Open Source (29.12.2026)

Программа: 6 месяцев Claude Ultra бесплатно для мейнтейнеров open source ([страница программы](https://claude.com/open-source-max),
[форма](https://claude.com/contact-sales/claude-for-oss)). Ниже — ответы на три поля формы, по-английски.

Статус: текст готов, отправляет автор. Форма принимает не только цифры скачиваний: «who depends on it, or the gap it fills». Автор: «напиши текст что я даю людям этот движок чтоб они создавали свои каналы».

## Tell us about the project's reach and impact

```text
The 64 Files engine turns code into finished vertical videos. Every scene is a 3D set drawn on canvas and rendered headlessly with Playwright; the pipeline adds an AI voice-over, procedural music and sound effects, mixes the audio and exports in 4K. Before each render, an automatic check flags text or captions over faces, text off the frame and cut-off faces, so an AI agent can check its own work. A new video is one folder: a script plus a scenes file.

The clearest proof of what it can do is my own channel. I built The 64 Files on TikTok (@the64files, animated chess stories) entirely with this engine, starting October 12, 2026. In under three months:
- 33 videos, 21M+ views
- 27.4K followers, 1.7M likes
- most-watched videos: 4.0M, 2.4M, 2.1M, 1.8M and 1.5M views
- brands already sponsor videos made with it

I give the engine away to other creators so they can start their own channels. Until now I've shared it directly, as a zip, so there are no download counts to show. The code is also public on GitHub (300+ commits since October).

The gap it fills: people who want an educational channel without filming themselves usually end up with paid template tools or look-alike AI stock clips. This engine is free and scriptable: every frame is code, so a video can be versioned, reviewed and improved like software, in any niche, not only chess.
```

## How will you use the subscription for your project?

```text
Claude Code is already the main developer here: I direct, and Claude writes the engine and the scenes, renders, reviews the frames and fixes what it finds. Each video is a long agent session, so usage limits decide how much I can build.

With six months of Ultra, I'll turn my personal pipeline into a toolkit anyone can use to start a channel:
1. Move the engine into a clean public repo under the MIT license, with English docs and a "make your first video" guide, so people no longer need a zip from me.
2. Add starter templates for common formats (history story, top-10 list, explainer) and a command that sets up a new video folder.
3. Make every paid step optional: a free voice option and a royalty-free sound library.
4. Add tests and CI for the renderer and the layout check, so contributions can't break videos.
5. Keep publishing on The 64 Files as a live showcase, and document each new effect so others can reuse it.
```

## Other info

```text
Channel: tiktok.com/@the64files. Happy to share TikTok Analytics screenshots or the channel's media kit.
```

## Откуда цифры

- 21,4 млн просмотров на 33 роликах и пять самых просматриваемых (4,0; 2,4; 2,1; 1,8; 1,5 млн) — публичные счётчики
  TikTok на 22.12.2026, [медиакит](media_kit.html) (декабрьский).
- 27,4 тыс. подписчиков и 1,7 млн лайков — профиль канала 29.12.2026 (`tools/tiktok.py stats`).
- Цифр скачиваний нет: движок автор раздавал архивом напрямую (автор: «я просто зипом давал»).
- 300+ коммитов с октября — история ветки сессии.

## Что не сходится с правилами программы

- Пять путей участия (500+ зависимых репозиториев или 200 тыс. скачиваний в месяц, 100+ принятых PR в чужие
  репозитории за год, 20+ внешних контрибьюторов и др.) проекту не подходят. Остаётся пункт «Don't quite fit? …
  apply anyway» — текст написан под него.
- У репозитория нет лицензии, то есть формально это не open source. На GitHub по умолчанию открывается ветка
  `ccr-1f703548-9gael3` с версией от 8.11. В репозитории видны суммы сделок со спонсорами и переписка. Поэтому лучше
  отдельный чистый репозиторий только с движком, README на английском и лицензией MIT (пункт 1 во втором ответе).
