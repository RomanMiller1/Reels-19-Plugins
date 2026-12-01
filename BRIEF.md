# Монтажный бриф: рилс «25 плагинов для Claude»

Задача: смонтировать вертикальный рилс 1080×1920 поверх готового исходника `source.mp4`. Исходник уже порезан: длительность, порядок и реплики не меняем, ничего не вырезаем и не добавляем. Делаем моушн-графику, субтитры и звуковое оформление.

Стиль — копия референса по динамике, раскладке и типу графики (кадры в `reference/`). Цвета, шрифты и знак — из брендбука Романа Миллера (раздел 3). Музыки нет, только короткие звуки под моушн (`sfx/`).

Работай по шагам из раздела 2. После каждого крупного шага рендери стоп-кадры и сравнивай с `reference/`.

---

## 1. Что в репозитории

| Путь | Что это |
| --- | --- |
| `source.mp4` | Исходник: говорящая голова, 1080×1920, ~55 с. Звук финальный |
| `script.txt` | Точный текст речи с правильным написанием названий |
| `beats.json` | Покадровый план: биты, привязанные к словам, синхронизации, звуки |
| `brand/` | Знак RM (SVG: ink / paper / accent), шрифты Inter и Inter Display (OFL) |
| `sfx/` | 27 звуков, 48 кГц WAV: pop, click, tick, whoosh, marker, zoom, riser, impact, ding, sparkle, blip_01–12 |
| `assets/` | Вырезанные картинки: баннер Ponytail, «до/после» Unslop, иконки EGM, глаз Agent Reach |
| `shots/` | Скриншоты реальных страниц в тёмной теме. Только как справка по тексту и структуре, в кадр не ставить |
| `reference/` | Кадры референса: раскладка, размеры, ритм |
| `tools/align_fallback.py` | Запасной тайминг слов без Whisper |

---

## 2. Пайплайн

Движок: **Remotion** (React, TypeScript). Композиция `Reel`, 1080×1920, 30 fps, длительность = длительность `source.mp4` + 15 кадров удержания в конце.

1. **Проект.** `npx create-video@latest` (шаблон Blank) в папку `video/` или ручная установка `remotion @remotion/cli react react-dom`. Добавь `lucide-react` для иконок. Ассеты копируй в `video/public/`.
2. **Исходник.** Перекодируй в H.264 и нормализуй громкость голоса:
   `ffmpeg -i source.mp4 -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=7 -c:a aac -b:a 320k -ar 48000 video/public/source.mp4`
3. **Тайминг слов.** Сначала Whisper:
   `pip install faster-whisper`, модель `medium` (или `small`), `language="ru"`, `word_timestamps=True`, `initial_prompt` = содержимое `script.txt`.
   Распознанные слова сопоставь со словами `script.txt` (выравнивание последовательностей, например `difflib.SequenceMatcher`). Текст на экране всегда бери из `script.txt`, из Whisper — только время.
   Если модель не скачивается: `python3 tools/align_fallback.py source.mp4 script.txt > video/public/words.json` (точность около ±0,15 с).
   Выведи таблицу «слово — начало» и проверь, что «Плагин номер 5» стоит примерно на склейке около 0:38, а «Ещё 20» — около 0:49.
4. **Биты.** Загрузи `beats.json`. Для каждого бита найди `anchor` в `words.json`: поиск вперёд от предыдущего бита, сравнение без регистра и пунктуации, цифры как в `script.txt`. Так же разреши каждое `sync.word` внутри бита. Бит длится до начала следующего. `t_approx` — только для проверки: расхождение больше 1,5 с значит, что якорь найден неверно.
5. **Компоненты.** Сделай всё из разделов 4–7.
6. **Стоп-кадры.** `npx remotion still` для каждого бита (кадр через 0,5 с после начала) → сравни с `reference/`. Поправь размеры и отступы.
7. **Звук.** Раздел 8.
8. **Рендер.** `npx remotion render Reel out/reel.mp4 --codec h264 --crf 16 --audio-bitrate 320k`. Плюс обложка `out/cover.png` (раздел 10).
9. **Проверка.** Раздел 11.

---

## 3. Бренд (обязателен)

| Токен | Значение | Где |
| --- | --- | --- |
| `ink` | `#17191C` | Текст на светлом, знак |
| `graphite` | `#41454B` | Вторичный текст в карточках |
| `silver` | `#A9ACB0` | Линии сетки, разделители, точки окна браузера |
| `paper` | `#F7F7F5` | Фон холста |
| `accent` | `#2958D9` | Плашки, маркер, рамка выделения, подсвеченные плитки |
| `white` | `#FFFFFF` | Карточки |

- Шрифты: заголовки, субтитры, плашки — **Inter Display Black** (`brand/fonts/InterDisplay-Black.otf`). Тексты внутри карточек — **Inter** Regular / Medium / SemiBold / Bold. Подключи через `@font-face` + `staticFile()` и дождись загрузки (`delayRender` / `continueRender`) до первого кадра.
- Декоративных и рукописных шрифтов нет. В конце референса рукописное «comment» → у нас Inter Display Black.
- Знак RM: `brand/rm-mark.svg` (ink), `rm-mark-paper.svg`, `rm-mark-accent.svg`. Одноцветный, без градиентов и эффектов.
- Графический язык бренда — тонкие линии, круги, модульная сетка, точечные акценты. Это совпадает с фоном референса, поэтому холст строим именно так (раздел 5.1).
- Акцент только точечно: плашки, маркеры, рамки. Большими площадями не заливать (исключение — подсвеченные плитки хаба).

---

## 4. Раскладки (координаты в пикселях кадра 1080×1920)

**SPLIT** — карточка сверху, субтитр посередине, лицо снизу (основная раскладка):
- карточка: x 90–990 (ширина 900), верх 250, высота до 730 (по содержимому, низ не ниже 980);
- субтитр: центр по y = 1068;
- рамка лица: x 108–972 (864), y 1340 → уходит за нижний край (низ 1940);
- в бите B01 сверху ещё шапка: заголовок y 200, плашка y 272, карточка опускается: верх 340, низ ≤ 990.

**TITLE** — «Плагин номер N», без лица:
- «Плагин номер»: центр y 270, Inter Display Black 64 px;
- плашка с числом словом («Один», «Два», «Три», «Четыре», «Пять»): центр y 352;
- карточка: x 90–990, y 430–1060;
- название плагина: центр y 1165, Inter Display Black 96 px (две строки, если не помещается в 900 px).

**CARD** — карточка крупно, без лица:
- карточка: x 70–1010, по высоте до y 260–1300, по центру;
- субтитр: центр y 1410.

**HUB** — круговая схема хука:
- шапка: заголовок y 296, плашка y 378;
- центр хаба: (540, 878); центральный круг диаметром 405, белый, тень;
- 25 плиток 84×84, скругление 20, по окружности радиусом 410 вокруг центра, начиная сверху, по часовой;
- субтитр: центр y 1410.

**FULLFACE** — исходник на весь кадр:
- `source.mp4` 1080×1920 без кропа, медленный наезд scale 1.00→1.05 за длительность бита;
- субтитр белый, центр y 1380, тень `0 4px 24px rgba(0,0,0,.45)`;
- CTA (бит B22): строка «пиши в комментариях» y 1240, плашка «CLAUDE» y 1352.

Безопасная зона Instagram для текста: x 60–940, y 200–1500. Карточки и рамка лица могут выходить за неё, субтитры и плашки — нет.

---

## 5. Компоненты

### 5.1 Canvas (фон всех раскладок, кроме FULLFACE)
- Заливка `paper`.
- Модульная сетка: шаг 120 px, линии 1 px `silver` с прозрачностью 0.30; каждая 4-я линия — прозрачность 0.55.
- 2–3 больших тонких круга (stroke 1.5 px `silver` 0.4), центры за краями кадра; на окружностях мелкие засечки каждые 6° и маленькие подписи-цифры (Inter 18 px `silver`) — как линейки в референсе.
- Постоянный дрейф: сетка смещается на 8 px/с по диагонали, круги поворачиваются на 1.5°/с. Фон никогда не стоит на месте.

### 5.2 Chip (плашка)
- Фон `accent`, текст белый, Inter Display Black, скругление 12, padding 10/22 px.
- Появление: ширина фона 0→100% от левого края (spring damping 12, stiffness 220), текст проявляется на 2 кадра позже.

### 5.3 Header
- Заголовок `ink` Inter Display Black 64 px + Chip 56 px под ним (раскладки HUB, TITLE, B01).
- Появление: заголовок снизу вверх 16 px + opacity за 6 кадров, затем Chip.

### 5.4 Caption (субтитры)
- Inter Display Black 76 px, `ink` на светлом фоне, белый в FULLFACE.
- Порции по 1–3 слова (до ~16 символов), разрыв на знаках препинания. Порция полностью меняется, а не прокручивается.
- Каждое слово появляется в момент его начала: translateY 12→0 + opacity 0→1 за 4 кадра, ease-out.
- Ключевые слова (`sync` с «keyword chip») — на плашке Chip того же кегля.
- Написание: «Клод» → **Claude**; числа цифрами; названия только латиницей: Ponytail, Unslop, Elephant-Goldfish Model, Agent Reach, Claude Code Setup, Anthropic, Google, LinkedIn, Instagram, X, Reddit, API, MCP-серверы.
- В раскладке TITLE субтитров нет: «Плагин номер N» показывает Header, название — блок Name.

### 5.5 FaceBox (лицо в SPLIT)
- Видео `source.mp4` в прямоугольнике 864×600, без скругления.
- Кроп исходника: окно 1080×750 от y≈300 (голова и плечи), масштаб 0.8. Проверь по стоп-кадру: макушка ~40 px ниже верха рамки, лицо по центру.
- Рамка выделения как в Figma: 3 px `accent`; 8 ручек 20×20 (углы и середины сторон), белая заливка, 3 px `accent`.
- B01: рамка стартует шириной 62% (якорь — левый верхний угол), курсор (стрелка macOS, SVG) хватает правый нижний угол и растягивает до полной ширины за 14 кадров. Звук `click` в момент захвата.
- Между двумя SPLIT подряд рамка остаётся на месте. При выходе из SPLIT уезжает вниз за 10 кадров, при входе выезжает снизу (spring без отскока).
- Опционально, уровень 2: голова «выходит» за верх рамки, как в референсе. Нужна маска человека (`pip install mediapipe`, selfie segmentation) → альфа-слой головы поверх рамки. Не получается за разумное время — пропусти, это не критично.

### 5.6 BrowserCard
- Белая, скругление 22, рамка 1 px `rgba(23,25,28,.08)`, тень `0 24px 60px rgba(23,25,28,.14)`.
- Шапка окна 64 px, фон `#EEEFF1`: три точки 14 px цвета `silver` (не светофор — бренд монохромный), вкладка с заголовком (`tab` из `beats.json`) и крестиком, «+».
- Строка адреса 52 px: плашка `#F3F4F6`, иконка настроек сайта, URL (`url` из `beats.json`) Inter 26 px `graphite`.
- Контент — светлая тема GitHub, отрисованная HTML/CSS: Inter, заголовки SemiBold, ссылки `#0969DA`, теги-пилюли `#DDF4FF` с текстом `#0969DA`, разделители `#D0D7DE`. Отступы 40 px.
- Внутри контента своя «камера» — `scale` + `translate` к нужному месту (раздел 6, Zoom). Сама карточка при этом стоит на месте.
- Логотипы GitHub и Claude не рисовать. Вместо иконки GitHub во вкладке — нейтральный кружок `graphite`.

### 5.7 Marker (выделение текста)
- Прямоугольник `accent` за текстом растёт слева направо за 7 кадров (easeOutCubic). Текст на середине анимации становится белым. Отступы 4/6 px, скругление 6.

### 5.8 Selection (рамка с ручками вокруг блока или картинки)
- Как рамка FaceBox. Появление: scale 1.08→1 + opacity за 5 кадров.

### 5.9 Hub (хук, бит B02)
- Центральный круг: белый, тень, внутри знак `rm-mark.svg` (высота 120) и под ним полоса из 10 сегментов 18×18 с зазором 6 (пустые `#E6E7E9`, заполненные `accent`).
- 25 плиток (по числу плагинов): белые, скругление 20, тень, иконка lucide 40 px `ink`. По порядку: plug, code, search, globe, shield, zap, terminal, database, git-branch, sparkles, eye, file-text, lock, bar-chart-3, message-square, layers, cpu, link, image, clock, list, bug, wand-2, paintbrush, mail.
- От центра к каждой плитке — пунктир 2 px `silver`. При подсветке плитка заливается `accent`, иконка становится белой, пунктир превращается в сплошную линию `accent` (рисуется от центра за 4 кадра).
- Плитки загораются по часовой от слова «Claude» до слова «лучше», равномерно. Полоса прогресса заполняется синхронно.
- На «лучше»: всё горит, знак в центре плавно меняется `ink` → `accent` (6 кадров), справа сверху от круга выскакивает Chip «×10».
- Чужих персонажей и маскотов в хаб не добавлять (в референсе там маскот Claude Code — заменён знаком RM).

### 5.10 Карточки с контентом (`card.kind` из `beats.json`)

Весь текст ниже — реальный текст страниц (по скриншотам из `shots/` и кадрам референса). Не сочиняй новых цифр и цитат.

**TopicPage** (B01): заголовок `# claude-code-plugin` (квадратик с #, рядом крупно название), кнопка «Star». Строка «Here are 18,692 public repositories matching this topic...». Ниже сетка 18×8 квадратов 26 px, скругление 5, зазор 8, цвет `#E6E7E9`. Подсвеченные — `accent`.

**ImageCard** (B04): BrowserCard, внутри `assets/ponytail_banner.png` во всю ширину контента.

**PonytailBenchmark** (B05): тёмный баннер (фон `#0D0D10`, скругление 12) — слева большая полупрозрачная цифра «5» из моноширинных символов (декор), справа:
- `• NOW SHIPPING` (моно 18 px, серый);
- «Ponytail **5**» (5 — фиолетовый `#A78BFA`), 64 px;
- «Rebuilt from the ground up.»;
- четыре цифры в ряд: `−53%` code, `−41%` time, `−26%` cost, `−45%` tokens;
- «And yet **98%** of risky logic ships with a test. Without Ponytail: 68%.»
Под баннером по центру (светлый текст карточки): «Ponytail 5: rebuilt from the ground up.» / «-53% code · -41% time · -26% cost · -45% tokens» / «**And yet: 98% of risky logic ships with a test.** Without Ponytail: 68%.»

**PonytailHalfTheCode** (B06): тёмный блок: `LESS CODE, BETTER TESTS` (моно, серый), «Half the code. And yet better.», две колонки: **98%** «of risky logic ships with a test (a branch, a loop, a parser, money, security)», «no skill: 68%» | **66%** «of injected bugs are caught by the agent's own tests».

**UnslopRepo** (B07): крупно «unslop», ниже «Created by Damir Sokolovsky (@heydamir), who started the Unslopping series on X.», под текстом `assets/unslop_strip.png` во всю ширину.

**SelectedImage** (B08, B09): картинка без окна браузера — белая подложка, скругление 16, тень, поверх — Selection. B08: `assets/unslop_before.png`. B09: `assets/unslop_after.png`, вход шторкой слева направо поверх «до» за 12 кадров.

**EgmRepo** (B10, B11, B12): строка-«хлебные крошки» `google / elephant-goldfish-model` · Public. По центру иконки `assets/egm_elephant.png` + `assets/egm_goldfish.png` (по 64 px, рядом), «Elephant-Goldfish Model» (SemiBold 40), «Design with an elephant. Review with a goldfish.», ссылки «Install · Quickstart · Documentation · Website». Абзацы:
- «Develop ideas with context and review documents with fresh eyes. EGM is an open-source plugin for AI assistants.»
- «**Elephant** holds your project context and drafts the specification. **Goldfish** reviewers examine the draft and referenced source material without the earlier conversation, helping expose unstated assumptions and blind spots. **You** make the architectural trade-offs and approve the specification before implementing.»

**EgmSite** (B12): светлая версия egm.dev. Шапка: маленькие иконки + «Elephant-Goldfish Model», справа «Guide  Skills  24k». Слева крупно «Elephant-Goldfish Model» и «EGM is an open-source plugin for AI assistants. You develop a plan with an assistant that knows the background. Reviewers that do not see the conversation then read the plan and report what is missing or unclear.» Справа 4 шага с иконками: Drafting assistant — «Knows your goal, the background, and the whole conversation.»; Your written plan — «The only thing the reviewers read.»; Fresh reviewers — «Start from zero and report what is missing or unclear.»; The findings — «You check them and decide what to change.»
На слове «тысячи» — переход к EgmRepo, наезд на хлебные крошки; на «Google» — Marker на `google`.

**AgentReachRepo** (B13, B16): «Panniantong / Agent-Reach» · Public. Блок About: «Give your AI agent eyes to see the entire internet. Read & search Twitter, Reddit, YouTube, GitHub, Bilibili, XiaoHongShu — one CLI, zero API fees.» Теги: agent-infrastructure, ai-agent, ai-search, automation, bilibili, claude-code, cli, cursor, free-api, llm-tools, mcp, python, reddit-scraper, twitter-scraper, web-scraper, xiaohongshu.

**AgentReachReadme** (B14): `assets/agent_reach_eye.png` + «Agent Reach» (крупно), «Let your AI agent reach the parts of the internet it can't reach on its own», «Let your agent search and read X, Reddit, YouTube, XiaoHongShu...». Бейджи: «GITHUB TRENDING · #1 Repository Of The Day», «GITHUB TOP REPOSITORY · Global Rank #115», `LICENSE | MIT`, `PYTHON | 3.10+`, `STARS | 116K` (shields-стиль: серая левая часть, цветная правая).

**PlatformTable** (B15): таблица без окна браузера, белая, скругление 16, тень, 3 колонки (Channel / Level / What it does), строки:
github · default · search repos, read a repo/README, read issues and PRs with comments
youtube · default · video info, search, subtitles, speech-to-text
web · default · web search, page reading (fallback)
v2ex · default · hot topics, nodes, topics with replies, users
bilibili · default · search, video info, trending, subtitles
reddit · optional · search posts, read text/comments, browse a subreddit
linkedin · optional · search jobs, read job details
xiaohongshu · optional · search notes, read text, view comments
xueqiu · optional · real-time quotes, stock search, hot posts, hot stocks
boss · optional · job and JD search
xiaoyuzhou · optional · podcast transcription
twitter · experimental · search tweets, profiles, user tweets, threads
facebook · experimental · search, profiles
instagram · experimental · user search, profiles, user posts
Подсветка ячейки = Chip поверх названия канала.

**SetupMarketplace** (B17): светлая версия страницы. Сверху мелко «Claude Marketplace», справа «Home · Connectors and plugins · Agents and products». Крупно «Claude Code Setup» (Inter Display Bold 64) + значок-галочка в круге. «Analyze codebases and recommend tailored Claude Code automations such as hooks, skills, MCP servers, and subagents.» Справа колонка: «Install in — Claude Code», «Plugin source — View source», «Installs — 195,067».

**SetupRepoFolder** (B18): «хлебные крошки» `anthropics / claude-plugins-official` (их выделяет Marker), вкладки «Code · Issues 1.1k · Pull requests 224 · Actions», строка пути `claude-plugins-official / plugins / claude-code-setup /`.

**SetupWhatItDoes** (B19): «What It Does», «Claude uses this skill to scan your codebase and recommend the top 1-2 automations in each category:», список:
- **MCP Servers** — External integrations (context7 for docs, Playwright for frontend)
- **Skills** — Packaged expertise (Plan agent, frontend-design)
- **Hooks** — Automatic actions (auto-format, auto-lint, block sensitive files)
- **Subagents** — Specialized reviewers (security, performance, accessibility)
- **Slash Commands** — Quick workflows (/test, /pr-review, /explain)

**SetupHowToUse** (B20): «**How to use:** Invoke the automation recommender with prompts like "recommend automations for this project", "help me set up Claude Code", or "what hooks should I use?" The plugin will analyze your codebase and surface the top 1-2 highest-value recommendations per category.»

**TopicList** (B21): лента карточек репозиториев как на странице темы GitHub: `owner / name`, описание, звёзды. По порядку: thedotmack / claude-mem ★119.5k «Gives Claude memory of past sessions»; obra / superpowers ★325.7k «Makes Claude plan, test and check its work before it writes code»; affaan-m / ECC ★310.2k «A big pack of skills, memory, security and agent setups»; mattpocock / skills ★332.1k «The everyday coding skills a working engineer uses»; msitarzewski / agency-agents ★170.1k «A full team of specialist AI agents»; Graphify-Labs / graphify ★153k «Maps your whole codebase into a knowledge graph»; JuliusBrussee / caveman ★122.6k «Makes Claude answer in fewer words to save tokens»; multica-ai / andrej-karpathy-skills ★235.5k «One CLAUDE.md file that stops Claude's most common coding mistakes».

---

## 6. Моушн

Ритм референса: что-то в кадре меняется каждые 1,5–2,5 с. Статичных кадров дольше 2 с нет.

| Действие | Как |
| --- | --- |
| Вход карточки | translateY 60→0, scale 0.96→1, opacity 0→1; spring `{damping: 18, stiffness: 160, mass: 0.9}` (~14 кадров) |
| Выход элемента | opacity 1→0 + scale 1→0.97 за 6 кадров; новый элемент входит с перекрытием 2 кадра. Без кроссфейда всего кадра |
| Смена контента внутри одной карточки | старый контент уходит вверх 40 px + fade (6 кадров), новый приходит снизу |
| Zoom внутри карточки | scale и translate к целевому блоку за 20 кадров, `Easing.bezier(0.65, 0, 0.35, 1)`; затем медленный дрейф +2% до конца бита |
| Чип, маркер, Selection | разделы 5.2, 5.7, 5.8 |
| Название плагина (TITLE) | slide-up 24 px + opacity за 6 кадров, затем лёгкий overshoot scale 1.04→1 |
| Переход в FULLFACE | жёсткая склейка + наезд видео 1.00→1.05 |
| Акценты в FULLFACE | на ключевых словах — короткий «толчок» видео scale +2% за 3 кадра и обратно за 6 |
| Хаб | раздел 5.9; плитки появляются с задержкой 1 кадр друг за другом, spring с лёгким отскоком |

---

## 7. Синхронизация

- Все события привязаны к началу слов из `words.json` (якоря и `sync` в `beats.json`).
- Маркер, плашка, подсветка ячейки стартуют за 2 кадра до начала слова, чтобы к моменту произнесения были видны.
- Субтитр слова — ровно в момент начала слова.

---

## 8. Звук

- Голос — дорожка из `source.mp4` после loudnorm (шаг 2 раздела 2). Голос не обрабатывать иначе и не обрезать.
- Музыки нет. Только `sfx/`, точки и уровни — в `beats.json` (`gain` в дБ относительно 0 dBFS файла). Remotion: `<Audio src={staticFile('sfx/…')} volume={10 ** (gain / 20)} />` внутри `<Sequence from={кадр}>`.
- `blip_01…12` — восходящая гамма: на каждую вторую плитку хаба следующий номер.
- `riser.wav` (1,4 с) ставится так, чтобы его конец совпал со словом «лучше»; поверх `impact.wav`.
- Не больше 3 звуков одновременно. Если два события ближе 3 кадров — оставить громкий, тихий убрать.
- Итог: пики не выше −1 dBTP, звуки не должны маскировать согласные голоса (прослушать места с маркерами).

---

## 9. Начало и конец

- Кадр 0 — сразу полный дизайн B01 (шапка уже видна, рамка лица уже на месте и начинает растягиваться). Никаких затемнений и логотипов в начале.
- После последнего слова держать финальный кадр с плашкой «CLAUDE» ещё 15 кадров (лёгкий наезд), звук — хвост `ding`.

---

## 10. Выходные файлы

- `out/reel.mp4` — H.264 High, 1080×1920, 30 fps, CRF 16, AAC 320 кбит/с 48 кГц.
- `out/cover.png` — обложка 1080×1920: кадр хаба в момент «×10» (все плитки горят, шапка «25 плагинов для Claude / абсолютно бесплатно»). Шапка и хаб — в центральной зоне 1080×1350 (в сетке профиля края обрезаются).
- `out/stills/` — по одному кадру на каждый бит для проверки.

---

## 11. Проверка перед сдачей

- [ ] Названия без опечаток: Claude (не «Cluade», не «Cloud»), Ponytail, Unslop, Elephant-Goldfish Model, Agent Reach, Claude Code Setup, Anthropic.
- [ ] Каждое слово субтитров появляется не позже 2 кадров от звука (проверь 5 случайных мест).
- [ ] Маркеры и плашки совпадают со словами из `sync`.
- [ ] Субтитры и плашки в безопасной зоне (x 60–940, y 200–1500).
- [ ] Нет кадров, где ничего не движется дольше 2 с.
- [ ] Шрифты Inter / Inter Display загрузились: на стоп-кадрах нет системного шрифта.
- [ ] Цвета только из раздела 3 (плюс цвета внутри картинок из `assets/` и тёмных баннеров Ponytail).
- [ ] Звук: голос разборчив, пики ≤ −1 dBTP, нет щелчков на стыках.
- [ ] Длительность = исходник + 15 кадров.

---

## 12. Если что-то не работает

- **Remotion не может скачать браузер для рендера.** Проверь, есть ли в системе Chromium (`which chromium chromium-browser google-chrome`) или Playwright (`npx playwright install chromium`), и укажи путь в `browserExecutable` в `remotion.config.ts`. Если сеть закрыта — остановись и скажи пользователю, что нужно открыть доступ к сети в настройках окружения Claude Code.
- **Не скачивается модель Whisper** → `tools/align_fallback.py` (раздел 2, шаг 3).
- **HEVC не декодируется** → шаг 2 раздела 2 уже перекодирует в H.264. Работай только с `video/public/source.mp4`.
- **Не хватает текста страницы** — не выдумывай. Возьми ближайший реальный текст из этого брифа или `shots/` и сообщи пользователю.
