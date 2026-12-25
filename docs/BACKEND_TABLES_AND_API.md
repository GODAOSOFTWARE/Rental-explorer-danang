# Таблицы БД, RBAC и REST/WS API бэкенда

## 1. Реестр 12 управляемых таблиц платформы

| # | ID таблицы | Категория | Хранилище | Назначение |
|---|---|---|---|---|
| 1 | `users` | Platform | Firestore `/users` + Store | Учётные записи пользователей, провайдер входа, базовая роль (`user`/`admin`). |
| 2 | `companies` | Platform | Firestore `/companies` | Юридические лица и управляющие компании Дананга. |
| 3 | `companyEmployees` | Platform | Firestore `/companyEmployees` | Назначение сотрудников в компании с ролью (`owner`/`representative`/`support`) и `scope`. |
| 4 | `buildings` | CRM | Firestore `/buildings` | Жилые комплексы, адреса, этажность, координаты и 3D-модели. |
| 5 | `apartments` | CRM | Firestore `/apartments` | Фонд квартир с базовыми ставками в донгах (VND), площадью и статусом. |
| 6 | `residents` | CRM | Firestore `/residents` | Активные жильцы, сроки аренды, статусы оплат и депозитов. |
| 7 | `bookings` | CRM | Firestore `/bookings` | Бронирования с 3D-карты и каталога. |
| 8 | `payments` | CRM | ResidenceStore Ledger | Реестр арендных, коммунальных и депозитных платежей. |
| 9 | `tickets` | CRM | Firestore `/tickets` | Обращения, жалобы и ремонтные заявки с переводом на вьетнамский. |
| 10 | `worldBiomes` | Engine | Rust `GET /api/v1/engine/biomes` | 8 процедурных биомов карты (асфальт, плитка, бетон/DAD, парки, лес, песок, вода/море, кровли). |
| 11 | `worldZones` | Engine | Rust `GET /api/v1/engine/zones` | 7 округов Дананга с цветами бейджей и параметрами Altitude Fly-In LOD. |
| 12 | `rbacPolicies` | Security | Firestore `/rbacPolicies/{roleId}` | Матрица ролевых прав `5 ролей × 12 таблиц × 5 операций`. |

Дополнительно в Cloud Firestore ведутся коллекции:
- `/auditLogs/{logId}` — неизменяемый (`allow update, delete: if false`) журнал действий администратора.
- `/userPrivate/{userId}` — изолированные персональные данные (email, телефон).
- `/characters/{userId}`, `/worldPlayers/{userId}` — 3D-аватары и сохранённые координаты.
- `/contracts/{contractId}`, `/meterReadings/{readingId}`, `/chatMessages/{messageId}`.

## 2. REST и WebSocket маршруты Rust Axum (`backend-rust/src/routes.rs`)

- `GET /api/health` — проверка состояния сервера и версии сборки.
- `GET /api/v1/engine/config` — полный пакет конфигурации игрового движка (`lodProfile`, `biomes`, `districtZones`).
- `GET /api/v1/engine/biomes` — таблица всех 8 биомов карты.
- `GET /api/v1/engine/zones` — таблица 7 округов Дананга и их цветовых бейджей.
- `GET /api/v1/catalog/buildings` / `GET /api/v1/catalog/apartments` — серверный каталог объектов.
- `GET /api/admin/status` — проверка режима настройки и текущей HttpOnly-сессии админа.
- `POST /api/admin/bootstrap` — первичная установка логина/пароля администратора (хеш `scrypt`).
- `POST /api/admin/login` / `POST /api/admin/logout` — вход и выход из АДМ-консоли.
- `GET /api/ws/world` — многопользовательский WebSocket-канал позиций 3D-аватаров.
