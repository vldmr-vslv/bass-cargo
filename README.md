# Bass Cargo: сайт

Проект переноса главной страницы карго-компании **Bass Cargo** (`https://bass-cargo.com`) с WordPress/Elementor на чистую статическую сборку **Astro** с админ-панелью **Decap CMS**, страницей брендбука (`/brandbook`) и комплектом автономной передачи заказчику на GitHub + Cloudflare Pages (`0 $/мес`).

## Что делаем и этапы

1. **Прототип к 14.12.2026 (`Prototype`)**: статическая вёрстка главной страницы прямо в Astro на 4 языках (`/` русский, `/tr/` турецкий, `/kk/` казахский, `/en/` английский) без привязки к CMS, с интерактивным калькулятором перевозки на демо-ставках, валидируемой демо-формой и выкладкой в открытый GitHub + Cloudflare Pages для замера мобильного `PageSpeed`.
2. **Брендбук, Decap CMS и передача (`Brandbook` + `HandoverPackage`)**: страница `/brandbook` на живых CSS-токенах (с печатью в PDF), вынос всего контента 4 языков и ставок калькулятора в `/admin` Decap CMS с автопересборкой через GitHub OAuth (`functions/api/`), плюс инструкции миграции (`docs/handover.md`) и редактора (`docs/editor-guide.md`).

### Что осознанно не делаем

- Не чиним старый сайт на WordPress / Elementor / 10Web Builder.
- Не верстаем внутренние страницы маршрутов и статьи блога (навигация работает по якорям главной).
- Не подключаем реальный бэкенд отправки форм заявок и сторонние счётчики аналитики на демо-стенде.

## Команды

- `npm run dev`: локальный dev-сервер Astro
- `npm run build`: статическая сборка сайта в `dist/`
- `npm run check`: диагностика Astro (`astro check`)
- `npm run typecheck`: проверка типов TypeScript (`tsc --noEmit`)
- `npm test`: автотесты (`node --test tests/*.test.mjs`)

## Документация проекта

- `SPEC.md`: требования, границы проекта и критерии готовности.
- `CONTEXT.md`: словарь терминов предметной области (`Prototype`, `Locale`, `FreightCalculator`, `BrandTokens`, `Brandbook`, `HandoverPackage`).
- `AGENTS.md`: правила работы с репозиторием и ветками (`dev` / `main`).
- `docs/design-system.md`: токены, UI-примитивы и правила верстки внутренних страниц (живая версия: `/brandbook`).
- `docs/handover.md`: пошаговый переезд проекта на GitHub и Cloudflare Pages заказчика за 15 минут (OAuth App, домен, настройка `repo` в админке).
- `docs/editor-guide.md`: руководство контент-менеджера по работе в `/admin` (4 **Locale**, ставки **FreightCalculator**, фото, `Publish`).
- `_scratch/`: локальные спеки фич и задачи.
- `_refs/`: локальная папка (в `.gitignore`, не попадает в GitHub): аудит Bedrock (`audit.md`, `audit.pdf`, `psi-*.png`), снимок исходного сайта (`bass-cargo.com.png`, `bass-cargo.com.json`), досье лида и референсные материалы клиента (`client-materials.md` + PDF-презентация).
