# `/frontend` — Клиентское приложение (Vue 3.5 + TypeScript + vue-i18n + Tailwind CSS v4)

Модульный SPA-клиент, построенный по принципу **Lego-классов в TypeScript (`*Classes.ts`)** — все Tailwind-классы вынесены из шаблонов `.vue` в типизированные словари и собираются из базовых токенов `frontend/base/themeStore.ts`.

## Структура

```text
frontend/
├── main.ts            # Точка входа Vue 3: подключает vue-i18n и монтирует App.vue в #app
├── App.vue            # Корневой shell с lazy code-splitting (defineAsyncComponent) для 3D/карты
├── index.css          # Подключение Tailwind CSS v4 (@import "tailwindcss") и CSS-переменные 4 тем
├── base/              # Базовые дизайн-токены Tailwind (CABINET_* / PAGE_TAB_*) и реактивный Theme Store
├── i18n/              # Конфигурация vue-i18n (legacy: false) и словари локализации RU / EN / VI
├── entities/          # Чистые TypeScript-модели (апартаменты, здание 178 Lê Ấm, персонаж, операции)
├── lib/               # Firebase Web SDK (Auth + Firestore с firestoreDatabaseId), форматирование, медиа
├── stores/            # Реактивные Vue 3 Composables-сторы (Account, Residence, Currency, Music)
├── shared/ui/         # Переиспользуемые базовые компоненты и их *Classes.ts (UiButton, Switchers)
└── modules/           # Изолированные продуктовые модули (*.vue + *Classes.ts)
```

## Принцип Lego-классов (`*Classes.ts`)
1. В `frontend/base/themeStore.ts` определены базовые токены поверхностей (`CABINET_SURFACE_BG_CLASS`, `CABINET_SURFACE_BORDER_CLASS`, `CABINET_TEXT_PRIMARY_CLASS`, `ACCENT_CTA_BTN_CLASS` и др.).
2. Каждый модуль содержит свой файл `*Classes.ts` (`export const ...Classes = { ... } as const`), который импортирует базовые токены и собирает готовые классы элементов.
3. `.vue`-компоненты остаются декларативными и чистыми: в шаблоне только `:class="moduleClasses.slot"` без разбросанных инлайн-строк.
