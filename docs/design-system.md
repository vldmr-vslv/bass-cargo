# Дизайн-система Bass Cargo

Техническое описание для верстки внутренних страниц. Живая версия с образцами: страница `/brandbook`. Она читает те же файлы, что и сайт, поэтому расхождения быть не может.

## Где что лежит

| Файл | Что внутри |
| :--- | :--- |
| `src/styles/tokens.css` | **BrandTokens**: все `--color-*`, `--text-*`, `--radius-*`, `--shadow-*`, `--border-*`, `--container-max`, `--space-section`, `--header-height`, шрифт `Lexend` |
| `src/styles/primitives.css` | Базовые классы: `.container`, `.section*`, `.btn*`, `.card`, `.pill`, `.pill-icon`, `.medallion`, `.medallion-ring`, `.input`, `.badge`, анимация появления `[data-reveal]` |
| `src/styles/homepage.css` | Стили главной: шапка, карточки маршрутов `.route-card*`, калькулятор, подвал |
| `src/styles/brandbook.css` | Только раскладка страницы `/brandbook` и правила `@media print` |
| `src/lib/brandTokens.ts` | `parseTokens(css)`: читает блок `:root` из `tokens.css` для таблиц на `/brandbook` |
| `src/layouts/BaseLayout.astro` | Общий `<head>`: `title`, `description`, `canonical`, `hreflang` (если переданы `alternates`), `noindex` (если передан флаг) |

## Правила

- Цвет, размер шрифта, радиус и тень берутся только из токенов (`var(--color-primary)` и так далее), без `#hex` в разметке и в стилях страниц.
- Палитра: основной `#283566`, глубокий `#161e3b`, акцент `#3b5099`, тёмный фон `#070f18`, поверхность `#ffffff`, контур `#cdd9e6`. Бронзовый `#986424` запрещён (тест `tests/build.test.mjs`); чёрные текстовые обводки и рамки 5-10 px исключены решением в `_scratch/homepage/spec.md`, автотеста на них нет.
- Шрифты: `Lexend` для латиницы и турецкого, локальная пара `Onest` (`cyrillic` и `cyrillic-ext`) для русской и казахской кириллицы (в самом `Lexend` v26 кириллицы нет). Оба 400/600/700, `font-display: swap`, хранятся в `public/fonts/`.
- Радиусы строгие, от 3 до 6 px (`--radius-sm`, `--radius-md`, `--radius-lg`). Это проверяет `tests/brandtokens.test.mjs`.
- Контейнер: `.container`, ширина до `--container-max` (1400 px). Вертикальный ритм секций: `.section` с `--space-section`.
- Тёмные секции: `.section-dark`; светлые приглушённые: `.section-subtle`.

## Новая внутренняя страница

1. Создать `src/pages/<имя>.astro` и обернуть в `BaseLayout` (`locale`, `title`, `description`, `canonicalPath`). Для служебной страницы передать `noindex`.
2. Подключить `homepage.css`, если нужны карточки маршрутов, подвал или шапка; для остального хватает токенов и `primitives.css` из `BaseLayout`.
3. Один `<h1>`, заголовки без пропусков уровней, один `<main>`, у картинок явные `width` и `height` (проверяет `tests/build.test.mjs`).
4. Кнопки, карточки, капсулы, поля и бейджи брать готовыми классами из `primitives.css`. Новый класс заводить только после третьего повтора.

## Печать `/brandbook` в PDF

`Ctrl+P`, затем "Сохранить как PDF". В `@media print` (`brandbook.css`): `print-color-adjust: exact` (цветные фоны сохраняются), `break-before: page` у разделов, `break-inside: avoid` у карточек, плашек, фото и медальонов, служебная навигация скрыта (`.bb-noprint`).
