# `/frontend/base` — Базовые токены тем и дизайн-система

Содержит `themeStore.ts` — фундамент для всех `*Classes.ts` словарей (по паттерну Lego-сборки из `LaravelVueSPA`).

## Что хранится внутри
- **Токены поверхностей и текста**: `CABINET_CANVAS_BG_CLASS`, `CABINET_SURFACE_BG_CLASS`, `CABINET_ELEVATED_BG_CLASS`, `CABINET_SURFACE_BORDER_CLASS`, `CABINET_TEXT_PRIMARY_CLASS`, `CABINET_TEXT_MUTED_CLASS`, `CABINET_FIELD_SURFACE_CLASS`, `CABINET_CARD_CLASS`, `CABINET_GLASS_HUD_CLASS`.
- **Токены навигации и кнопок**: `PAGE_TAB_TRACK_WRAP`, `PAGE_TAB_PILL_IDLE`, `PAGE_TAB_PILL_ACTIVE`, `ACCENT_CTA_BTN_CLASS`, `SECONDARY_OUTLINE_BTN_CLASS`.
- **Реактивный Vue 3 store `useThemeStore()`**: управляет 4 темами (`day`, `night`, `premium`, `newyear`), синхронизирует `data-theme` и `.dark` на `<html>` и сохраняет выбор в `localStorage`.
