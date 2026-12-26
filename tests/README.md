# `/tests` — Автоматические тесты всех 3 слоёв (`backend/`, `engine/`, `frontend/`)

Запуск: `npm test` (`tsx --test tests/*.test.ts`).

| Файл | Покрываемый слой | Что проверяет |
| :--- | :--- | :--- |
| `engine.test.ts` | `/engine` | Геодезию ВПП аэропорта DAD (`35R/17L`, `35L/17R`), реальные перроны OSM, огни ALSF-2/PAPI/HIRL, бесконечную метрическую сетку (10 км → 1 м), LOD и 12 биомов |
| `frontend-classes-i18n.test.ts` | `/frontend` | Целостность всех Lego-словарей `*Classes.ts` и `themeStore.ts` (ни один класс не потерян), синхронность переводов `vue-i18n` (RU/EN/VI) и валютный конвертер |
| `backend.test.ts` | `/backend` | Реальные HTTP-ответы `handleApi` (`/api/health`, `/api/v1/engine/config`, `/api/auth/providers`, `/api/admin/status`) и криптографические утилиты `hashPassword`/`safeEqual` |
