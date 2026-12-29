# Перенос работы на свой компьютер

Как продолжить работу с Claude у себя, а не в облаке. Сначала один раз подготовить компьютер, потом выбрать одно из двух:
перенести саму облачную сессию с разговором (2а) или начать новую с промптом (2б). Записано 1.12.2026.

## 1. Подготовить компьютер (один раз)

1. Поставить Git, Node.js 22, Python 3.13 (подойдёт и 3.11+) и ffmpeg.
2. Поставить Claude Code: `npm install -g @anthropic-ai/claude-code` (другие способы — https://code.claude.com/docs/en/setup).
   Войти тем же аккаунтом claude.ai, что и в приложении на телефоне: `claude auth login`.
3. Скачать репозиторий и перейти на рабочую ветку:
   ```bash
   git clone https://github.com/ixeware/animation.git
   cd animation
   git checkout ccr-d8c74f3b-baggjy
   ```
4. Поставить то, на чём собираются ролики (подробно — [HANDOFF.md](HANDOFF.md), раздел 3):
   ```bash
   npm install
   npx playwright install chromium
   pip install numpy scipy soundfile pyloudnorm requests pillow openai-whisper
   ```
   whisper тянет torch, это около 3 ГБ. Пакет `chess` нужен только для PGN → JSON.
5. Ключ ElevenLabs задать переменной окружения `ELEVENLABS_API_KEY` на своём компьютере. В чат и в git его не вставлять.
   Без ключа собираются все ролики, у которых голос уже лежит в `episodes/<ролик>/tts_cache/`.

## 1а. Windows (проверено 1.12.2026)

- **Node 22 отдельно от системного.** На Node 26 `playwright install` скачивает Chromium и зависает на распаковке. Без
  замены системного: `npm i node@22` в отдельной папке и её `node.exe` первым в PATH.
- **Python 3.13** (`py install 3.13`) и venv вне репозитория: на 3.15 whisper не ставится. Пакеты — из раздела 1 и ещё
  `num2words`.
- **ffmpeg:** `winget install --id Gyan.FFmpeg -e --source winget`.
- Перед запуском скриптов: `PYTHONUTF8=1`. В ffmpeg вместо `/dev/null` — `NUL`.
- **Сеть:** GitHub, pip и npm напрямую (`NO_PROXY=*`); `api.elevenlabs.io` — только через прокси автора.
- Озвучка 22 фраз из кэша — около 13 минут (whisper на процессоре), рендер 1080p в 5–6 потоков — 7–10 минут.

## 2а. Перенести эту облачную сессию целиком (teleport)

В папке `animation`:

```bash
claude --teleport session_01P79SipvmQmqdrtEEt5vKMA
```

Без номера (`claude --teleport`) покажет список облачных сессий. На claude.ai/code та же команда есть в меню сессии:
Open in → Terminal.

- **Переносится** разговор и ветка. Старая часть разговора придёт сжатыми пересказами: сессия сжималась много раз.
- **Не переносится** `build/` (черновики, кадры; пересобираются из git), ключ ElevenLabs, установленные программы.
  Видит ли новая сессия Gmail и Google Диск, проверить в ней самой.
- **Условия:** тот же аккаунт claude.ai, вход по подписке (не по API-ключу), в папке нет незакоммиченных изменений,
  ветка запушена (облачная сессия пушит всё сама).
- **Только в одну сторону.** После переноса работать у себя, а облачную сессию параллельно не продолжать, иначе ветка
  разойдётся.
- Работает только в терминале (CLI). Приложение Claude на компьютере облачную сессию к себе не забирает.

## 2б. Или новая сессия с промптом

В папке `animation` запустить `claude` и вставить:

```text
Продолжаем работу над шахматными роликами The 64 Files (TikTok @the64files). Я — автор канала. Раньше ты работал
в облачной сессии; вся память — в этом репозитории.

Репозиторий: https://github.com/ixeware/animation, ветка ccr-d8c74f3b-baggjy. Работай и пушь только в неё.

Прочитай по порядку:
1. CLAUDE.md — правила проекта и сборка ролика по шагам:
   https://github.com/ixeware/animation/blob/ccr-d8c74f3b-baggjy/CLAUDE.md
2. HANDOFF.md, раздел 0 — что в работе и что ждёт моего слова:
   https://github.com/ixeware/animation/blob/ccr-d8c74f3b-baggjy/HANDOFF.md
3. memory/ — мои предпочтения, спонсоры, журнал:
   https://github.com/ixeware/animation/tree/ccr-d8c74f3b-baggjy/memory
4. memory/dialogue.md — вся наша переписка 9.11–1.12 (мои сообщения дословно и твои ответы). Файл большой: читай
   нужные дни и ищи по словам.
   https://github.com/ixeware/animation/blob/ccr-d8c74f3b-baggjy/memory/dialogue.md
5. STYLE_BIBLE.md (правила стиля) и reference/rausis_v2.md (эталонный ролик).

Потом:
- проверь, что на этом компьютере есть всё для сборки (HANDOFF.md, раздел 3), и поставь недостающее;
- ключ ElevenLabs у меня в переменной ELEVENLABS_API_KEY, в чат его не проси;
- перед рендером ролика возьми голос из кэша: mkdir -p episodes/<ролик>/build && cp -r episodes/<ролик>/tts_cache
  episodes/<ролик>/build/ ; для principles ещё python3 tools/frames.py episodes/principles;
- письма спонсорам отправляй только по моему слову;
- имена, реквизиты и пароли ни в какие файлы не пиши: репозиторий публичный.

Отвечай по-русски, коротко, с итогом и путём к файлу. Начни с того, что ждёт меня по HANDOFF.md, раздел 0.
```

## 3. А просто отдать папку сессии?

Папка облачной сессии — это три вещи, и все уже переносятся:

- **Репозиторий.** Он на GitHub: `git clone` и есть та же папка.
- **`build/`** — черновики, кадры, кэши рендера. В git не идёт, пересобирается из репозитория; голос берётся из
  `tts_cache` без кредитов. Готовые видео я присылал в чат.
- **Журнал разговора.** Около 800 МБ, и в нём пароли и реквизиты, которые ты присылал. Его переносит teleport (2а). В
  репозиторий его класть нельзя: репозиторий публичный. Читаемая копия без личного — [memory/dialogue.md](memory/dialogue.md).

## Ссылки

- Ветка: https://github.com/ixeware/animation/tree/ccr-d8c74f3b-baggjy
- Правила и сборка: [CLAUDE.md](CLAUDE.md) · [README.md](README.md)
- Что в работе: [HANDOFF.md](HANDOFF.md), раздел 0
- Память: [memory/README.md](memory/README.md) · [переписка](memory/dialogue.md) · [журнал](memory/journal.md) ·
  [спонсоры](memory/sponsors.md) · [предпочтения](memory/preferences.md)
- Стиль: [STYLE_BIBLE.md](STYLE_BIBLE.md) · [эталон Rausis v2](reference/rausis_v2.md)
- Идеи: [IDEAS.md](IDEAS.md)
