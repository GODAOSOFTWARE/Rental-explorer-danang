# HAVILAND · Lê Am Residence — 3D Da Nang Rental Explorer

Трёхслойная платформа аренды жилья и 3D-исследования Дананга:

| Слой | Папка | Стек | Документация |
| --- | --- | --- | --- |
| **Backend (Pure Rust MVC)** | `/backend` | Rust 2021 · Loco-style Hooks · Axum 0.8 · Tokio · Tower-HTTP · SeaORM Migrations · Argon2id · `subtle` | [`backend/README.md`](./backend/README.md) · [`RUST_DEVELOPER_RULES.md`](./RUST_DEVELOPER_RULES.md) |
| **3D & Map Engine** | `/engine` | Независимый TypeScript 3D/гео-движок (MapLibre 12 GTA-биомов, точные OSM ВПП аэропорта DAD, Altitude LOD, Three.js, FPS-тур, аудио) | [`engine/README.md`](./engine/README.md) |
| **Frontend (Vue 3 SPA)** | `/frontend` | Vue 3.5 (`<script setup lang="ts">`) · `vue-i18n` v11 (RU/EN/VI) · Tailwind CSS v4 (`*Classes.ts` Lego) | [`frontend/README.md`](./frontend/README.md) |

## Ключевые документы

- [`ARCHITECTURE_RULES.md`](./ARCHITECTURE_RULES.md) — жёсткие архитектурные правила (чистый Rust бэкенд, Modular MVC, 3 слоя).
- [`RUST_DEVELOPER_RULES.md`](./RUST_DEVELOPER_RULES.md) — официальные правила и скилы разработчиков Rust (Rust API Guidelines, Loco.rs, Axum 0.8, Tower-HTTP, Argon2id, `subtle`, Clippy, RustSec).
- [`COMMANDS.md`](./COMMANDS.md) — полный справочник команд `cargo`, `sea-orm-migration`, `vite`, тестов и аудита безопасности.
- [`SECURITY_AND_PERF_AUDIT.md`](./SECURITY_AND_PERF_AUDIT.md) — отчёт аудита безопасности и производительности.
