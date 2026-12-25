# Архитектура платформы HAVILAND / Lê Am Residence (Da Nang)

Платформа построена по **трёхзвенной модульной архитектуре**, строго разделяющей серверную логику (Rust + Cloud Firestore), игровой и картографический движок (фабрики биомов, Altitude Fly-In LOD, 3D-улица) и клиентский интерфейс (React + TypeScript + Tailwind CSS).

```
┌──────────────────────────────────────────────────────────────────────────┐
│  1. FRONTEND (React 19 + Vite + TypeScript + Tailwind CSS)              │
│     • TopBar (Tripo Studio стиль + меню «Ещё»)                          │
│     • Главный портал (4 темы: День / Ночь / Премиум / Снежная Зима)     │
│     • Игровые консоли (PlayStation ConsoleWorkspaceShell):              │
│       – Кабинет жильца (sky)  – CRM Организации / Владельца (emerald)   │
│       – Админ-панель: 12 таблиц БД + RBAC + Аудит (amber)               │
├──────────────────────────────────────────────────────────────────────────┤
│  2. GAME & WORLD ENGINE (src/engine/*)                                   │
│     • BiomeTextureFactory  — процедурная генерация 8 текстур биомов     │
│     • BiomeRegistry        — фабрика-реестр слоёв MapLibre GL           │
│     • AltitudeLodController — кривая подлёта (плотные зоны → биомы)     │
│     • DanangCoastlineBuilder — пляжи + открытая 3-км акватория моря     │
│     • DanangAirportBuilder   — бетонные ВПП 35R/17L & 35L/17R и РД DAD  │
│     • MapDrawingEngine     — инструменты «Зона (дома)» и «Проезд»       │
│     • StreetEngineFacade   — фасад 3D-движка улицы (Three.js / WebGL)   │
├──────────────────────────────────────────────────────────────────────────┤
│  3. BACKEND (Rust Axum + Cloud Firestore + Firebase Auth)                │
│     • backend-rust/src/models/world_tables.rs  — таблицы биомов и зон   │
│     • backend-rust/src/services/world_tables.rs — доменный сервис       │
│     • backend-rust/src/controllers/* — REST API + WebSocket 3D-мира     │
│     • firestore.rules + firebase-blueprint.json — 8-уровневая защита    │
└──────────────────────────────────────────────────────────────────────────┘
```

## Поток данных и контракты

1. **Конфигурация игрового мира**: при инициализации карты `BiomeRegistry.hydrateFromBackend()` запрашивает `GET /api/v1/engine/config` у Rust-сервера. В ответ приходят таблицы `biomes` (8 строк), `districtZones` (7 округов Дананга с цветами бейджей) и кривая `lodProfile`. При автономном запуске мгновенно используется зеркальный локальный эталон.
2. **Единая система прав (RBAC)**: матрица 5 ролей (`admin`, `owner`, `representative`, `support`, `resident`) × 12 таблиц × 5 операций (`READ`, `CREATE`, `UPDATE`, `DELETE`, `EXPORT`) хранится в `PlatformStore`, редактируется в Админ-панели и синхронизируется в Cloud Firestore (`/rbacPolicies/{roleId}`) с фиксацией каждого изменения в неизменяемом журнале `/auditLogs/{logId}`.
3. **Сезонное и суточное оформление**: `ThemeProvider` управляет 4 темами (`day`, `night`, `premium`, `newyear`). Функция `getThemeExteriorImage(theme)` автоматически подбирает дневной, ночной (подсвеченный) или заснеженный зимний фасад одного и того же здания Lê Am Residence.
