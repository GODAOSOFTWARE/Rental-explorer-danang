//! Тонкий контроллер модуля Engine (`backend/src/modules/engine/controllers.rs`).
//!
//! Делегирует формирование таблиц 12 биомов и профиля высоты в [`super::services::EngineService`].

use crate::app::AppState;
use crate::http::response::json_response;
use crate::modules::engine::resources::{BiomesListResource, ZonesListResource};
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Response;

/// Обрабатывает `GET /api/v1/engine/config` — отдаёт полный профиль Altitude LOD и 12 биомов.
///
/// # Как работает
/// Читает эталонную конфигурацию из `state.engine.get_config()` и возвращает JSON `200 OK`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`].
///
/// # Возвращает
/// HTTP-ответ [`Response`] с DTO [`super::resources::EngineConfigResource`].
///
/// # Роль и связи
/// Вызывается клиентским `engine/biomes/BiomeRegistry.ts::hydrateFromBackend()`.
pub async fn config(State(state): State<AppState>) -> Response {
    json_response(StatusCode::OK, state.engine.get_config())
}

/// Обрабатывает `GET /api/v1/engine/biomes` — отдаёт список 12 GTA-биомов.
///
/// # Как работает
/// Берёт массив биомов из `state.engine.get_config()` и упаковывает его в [`BiomesListResource`].
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`].
///
/// # Возвращает
/// HTTP-ответ [`Response`] со списком 12 биомов.
///
/// # Роль и связи
/// Используется админ-панелью и клиентской диагностикой движка.
pub async fn biomes(State(state): State<AppState>) -> Response {
    let cfg = state.engine.get_config();
    let total = cfg.biomes.len();
    json_response(
        StatusCode::OK,
        BiomesListResource {
            total,
            source: cfg.source,
            biomes: cfg.biomes,
        },
    )
}

/// Обрабатывает `GET /api/v1/engine/zones` — отдаёт переопределения зон районов Дананга.
///
/// # Как работает
/// Берёт список зон из `state.engine.get_config()` и возвращает [`ZonesListResource`].
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`].
///
/// # Возвращает
/// HTTP-ответ [`Response`] со списком зон.
///
/// # Роль и связи
/// Связан с модулем районов `frontend/entities/organization.ts`.
pub async fn zones(State(state): State<AppState>) -> Response {
    let cfg = state.engine.get_config();
    json_response(
        StatusCode::OK,
        ZonesListResource {
            source: cfg.source,
            zones: cfg.zones,
        },
    )
}
