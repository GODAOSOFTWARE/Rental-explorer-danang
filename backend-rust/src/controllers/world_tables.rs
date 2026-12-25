//! HTTP-контроллер конфигурации игрового/картографического движка (`backend-rust/src/controllers/world_tables.rs`).
//!
//! Отдаёт фронтенду и фабрикам движка (`src/engine/`) эталонные таблицы биомов,
//! цветовых зон районов и кривую Altitude Fly-In LOD.

use crate::services::world_tables;
use axum::Json;
use serde_json::{json, Value};

/// `GET /api/v1/engine/config` — полный снимок таблиц биомов, зон и кривой подлёта.
pub async fn engine_config() -> Json<Value> {
    Json(json!(world_tables::build_engine_config()))
}

/// `GET /api/v1/engine/biomes` — таблица доступных биомов карты и 3D-улицы.
pub async fn engine_biomes() -> Json<Value> {
    let data = world_tables::default_biomes_table();
    Json(json!({
        "count": data.len(),
        "data": data,
    }))
}

/// `GET /api/v1/engine/zones` — таблица цветовых зон районов Дананга (цвета бейджей и акцент выделения).
pub async fn engine_zones() -> Json<Value> {
    let data = world_tables::default_district_zones_table();
    Json(json!({
        "count": data.len(),
        "lodProfile": world_tables::default_lod_profile(),
        "data": data,
    }))
}
