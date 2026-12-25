# Индекс кодовой базы (Codebase Index)

Полный справочник всех исходных файлов проекта с указанием слоя и зоны ответственности.

## 1. Серверная часть — Rust Axum (`backend-rust/src/`)

| Файл | Назначение |
|---|---|
| `main.rs` | Точка входа бинарника Axum, запуск HTTP/WS-сервера на порту из конфигурации. |
| `config.rs` | Загрузка переменных окружения (`PORT`, `ADMIN_LOGIN`, `ADMIN_PASSWORD`, CORS). |
| `state.rs` | Разделяемое состояние приложения (`AppState`): каталоги, таблицы движка, сессии, WS-комнаты. |
| `routes.rs` | Таблица всех REST и WebSocket маршрутов `/api/*` и раздача статики SPA. |
| `models/auth.rs` | Модели административной сессии, хеширования `scrypt` и cookie. |
| `models/domain.rs` | Доменные модели зданий, квартир и событий каталога. |
| `models/world_tables.rs` | Таблицы игрового мира: `BiomeTableRow`, `DistrictZoneTableRow`, `AltitudeLodProfile`. |
| `models/mod.rs` | Реэкспорт моделей. |
| `services/catalog.rs` | Сервис каталога объектов и квартир. |
| `services/security.rs` | Криптографическая проверка паролей `scrypt`, генерация и верификация HttpOnly-токенов. |
| `services/world_tables.rs` | Формирование и отдача таблиц 8 биомов, 7 округов Дананга и кривой подлёта LOD. |
| `services/mod.rs` | Реэкспорт сервисов. |
| `controllers/health.rs` | Обработчик `GET /api/health`. |
| `controllers/auth.rs` | Авторизация клиентов и проверка статуса. |
| `controllers/admin.rs` | Эндпоинты `/api/admin/status`, `/bootstrap`, `/login`, `/logout`. |
| `controllers/catalog.rs` | REST-контроллер зданий и квартир. |
| `controllers/firestore.rs` | Прокси-вспомогательные маршруты синхронизации с Firestore. |
| `controllers/world.rs` | WebSocket-сервер реального времени для 3D-аватаров (`/api/ws/world`). |
| `controllers/world_tables.rs` | Контроллер `/api/v1/engine/config`, `/biomes`, `/zones`. |
| `controllers/mod.rs` | Реэкспорт контроллеров. |

## 2. Игровой и картографический движок (`src/engine/`)

| Файл | Назначение |
|---|---|
| `index.ts` | Единая точка входа (barrel) игрового движка. |
| `types/world.ts` | TypeScript-контракты биомов, зон округов, телеметрии высоты и DTO Rust API. |
| `lod/AltitudeLodController.ts` | Расчёт плотности заливки районов и проявления биомов по высоте (zoom). |
| `biomes/BiomeTextureFactory.ts` | Процедурная генерация 8 бесшовных текстур биомов на Canvas 2D для MapLibre GL. |
| `biomes/BiomeRegistry.ts` | Центральная фабрика-реестр слоёв биомов, гидратация из Rust API и синхронизация с картой. |
| `world/DanangCoastlineBuilder.ts` | Построение пляжных дуг (песок) и 3-км открытой морской акватории Восточного моря с прибоем. |
| `world/DanangAirportBuilder.ts` | Детальная бетонная геометрия аэропорта Дананга (DAD): ВПП `35R/17L`, `35L/17R`, РД, перрон и разметка. |
| `tools/MapDrawingEngine.ts` | Вычисление полигонов «Зона (дома)», маршрутов «Проезд», площади (м²) и длины (м). |
| `street/StreetEngineFacade.ts` | Фасад взаимодействия между UI и 3D-уличным движком Three.js. |

## 3. Клиентское приложение — React + TypeScript (`src/`)

### Ядро и провайдеры (`src/app/`)
- `src/main.tsx` — монтирование React-дерева.
- `src/App.tsx` — главный маршрутизатор экранов, модалок и переключения полноэкранных игровых консолей.
- `src/index.css` — глобальные стили Tailwind CSS v4 и переменные 4 тем (`day`, `night`, `premium`, `newyear`).
- `src/app/providers/ThemeProvider.tsx` — управление темами (День, Ночь, Премиум, Новогодняя зима).
- `src/app/providers/PlatformStore.tsx` — нормализованное хранилище таблиц платформы, полный CRUD, матрица RBAC и журнал аудита.
- `src/app/providers/ResidenceStore.tsx` — хранилище квартир, жильцов, бронирований, платежей, заявок и чата.
- `src/app/providers/AccountProvider.tsx` — сессия пользователя, избранное и профиль.
- `src/app/providers/FirebaseAuthProvider.tsx` — интеграция Firebase Auth, Google Sign-In и 3D-персонажей в Firestore.
- `src/app/providers/MusicProvider.tsx` — фоновое аудиосопровождение.

### Страницы (`src/pages/`)
- `pages/home-portal/HomePortalPage.tsx` — главная витрина с адаптивным фото фасада по теме (день / ночь / зима), поиском, карточками брендов и каталогом.
- `pages/explorer/ExplorerPage.tsx` — контейнер 2D/3D спутниковой карты Дананга и поэтажного 3D-здания.
- `pages/district-tour/DistrictTourPage.tsx` — 3D-тур по району (вид сверху и прогулка от 1-го лица).
- `pages/account/AccountPage.tsx` — Личный кабинет жильца в стиле игровой консоли (`ConsoleWorkspaceShell`, sky).
- `pages/organization/OrganizationCabinetPage.tsx` — Кабинет организации CRM в стиле игровой консоли (`emerald`).
- `pages/owner-dashboard/OwnerDashboardPage.tsx` — Консоль собственника 178 Lê Am (`emerald`).
- `pages/admin/AdminConsolePage.tsx` — Админ-панель в стиле игровой консоли (`amber`): все 12 таблиц БД, матрица RBAC, роли, Rust-движок и аудит.
- `pages/daily-rental/DailyRentalPage.tsx` — посуточная аренда.
- `pages/overview/ResidenceOverviewPage.tsx` — паспорт комплекса Lê Am 178.
- `pages/protocol/ProtocolDocsPage.tsx` — документация протокола заселения и тарифов.

### Виджеты (`src/widgets/`)
- `widgets/top-bar/TopBar.tsx` — верхняя навигация в стиле Tripo Studio с компактной группировкой и выпадающим меню «Ещё».
- `widgets/satellite-map/SatelliteDistrictMap.tsx` — интерактивная карта Дананга на MapLibre GL + WASD/Q-E/R-F управление + чистый переключатель «Разметка» + инструменты «Зона» и «Проезд».
- `widgets/satellite-map/PlayStationMapSettingsPage.tsx` — эталонная игровая страница настроек карты и 8 биомов.
- `widgets/hero-3d-stage/Hero3DStage.tsx` — 3D-сцена улицы Lê Ấm на Three.js с корректной очисткой WebGL-ресурсов.
- `widgets/building-3d/Building3DView.tsx` — поэтажная 3D-модель здания.
- `widgets/apartment-sheet/ApartmentSheet.tsx` — карточка квартиры и бронирование.
- `widgets/auth-modal/AuthModal.tsx`, `character-creator/`, `currency-converter/`, `fps-tour/`, `graphics-modal/`, `media-tour-modal/`, `online-checkin/`, `support-chat/`, `cartoon-scene/`.

### Общие модули и сущности (`src/shared/` & `src/entities/`)
- `shared/ui/ConsoleWorkspaceShell.tsx` — переиспользуемая игровая консольная оболочка (L1/Q, E/R1, ESC, Инспектор).
- `shared/config/media.ts` — реестр фотоактивов и функция `getThemeExteriorImage(theme)` (день / ночь / снег).
- `shared/lib/currency/`, `shared/lib/i18n/`, `shared/lib/firebase/client.ts`, `shared/lib/graphics/presets.ts`.
- `entities/organization/model/types.ts` — типы таблиц, ролей, каталога 12 таблиц и заводской матрицы RBAC.
- `entities/building/model/leAm178.ts`, `entities/district/model/danangDistricts.ts`, `entities/apartment/`, `entities/operations/`.
