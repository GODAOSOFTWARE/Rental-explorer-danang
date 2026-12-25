//! Контроллер служебных ручек: здоровье рантайма, спецификация OpenAPI 3.1 и схема БД.

use crate::services::catalog::build_openapi_spec;
use crate::state::AppState;
use axum::extract::State;
use axum::response::{IntoResponse, Json};
use serde_json::json;

/// `GET /api/health` — проверка доступности Rust-сервера, версии и идентификаторов Firestore.
pub async fn health(State(state): State<AppState>) -> impl IntoResponse {
    Json(json!({
        "ok": true,
        "runtime": "rust-axum",
        "architecture": "laravel-modular",
        "version": "1.110.0",
        "firestoreProject": state.config.firestore_project_id,
        "firestoreDatabase": state.config.firestore_database_id,
    }))
}

/// `GET /api/openapi.json` — живая спецификация OpenAPI 3.1.0 для импорта в Postman / Scalar / Insomnia.
pub async fn openapi_json(State(state): State<AppState>) -> impl IntoResponse {
    Json(build_openapi_spec(&state.config.app_url))
}

/// `GET /api/schema` — описание всех коллекций Firestore (включая `authProviders` и `linkedProviders`) и цепочки владения.
pub async fn schema(State(state): State<AppState>) -> impl IntoResponse {
    Json(json!({
        "backend": "rust-axum",
        "ownershipChain": ["Company (legal entity)", "Owner (property owner)", "Building", "Apartment"],
        "database": state.config.firestore_database_id,
        "realtimeEndpoint": "/api/ws/world",
        "openApiSpec": "/api/openapi.json",
        "collections": [
            { "name": "authProviders", "path": "/authProviders/{providerId}", "access": "public read / admin write", "purpose": "Catalog of enabled sign-in methods (no passwords or tokens)" },
            { "name": "users", "path": "/users/{userId}", "access": "self/admin", "purpose": "Base account metadata (no PII)" },
            { "name": "linkedProviders", "path": "/users/{userId}/linkedProviders/{providerId}", "access": "self/admin", "purpose": "Linked external auth provider metadata (no secrets)" },
            { "name": "userPrivate", "path": "/userPrivate/{userId}", "access": "self/admin", "purpose": "Isolated email and phone PII" },
            { "name": "characters", "path": "/characters/{userId}", "access": "self/admin", "purpose": "3D avatar appearance" },
            { "name": "companies", "path": "/companies/{companyId}", "access": "owner/admin", "purpose": "Landlord legal entities (юрлицо)" },
            { "name": "companyEmployees", "path": "/companyEmployees/{employeeId}", "access": "member/admin", "purpose": "Organization staff RBAC" },
            { "name": "buildings", "path": "/buildings/{buildingId}", "access": "public read / owner write", "purpose": "Verified buildings and GLB model URLs" },
            { "name": "apartments", "path": "/apartments/{apartmentId}", "access": "public read / owner write", "purpose": "Units with utility tariffs and noise specs" },
            { "name": "residents", "path": "/residents/{residentId}", "access": "tenant/admin", "purpose": "Active leases and payment state" },
            { "name": "contracts", "path": "/contracts/{contractId}", "access": "tenant/admin", "purpose": "Bilingual VI/RU and VI/EN contracts" },
            { "name": "meterReadings", "path": "/meterReadings/{readingId}", "access": "tenant/admin", "purpose": "Check-in/monthly/checkout electric & water meters" },
            { "name": "bookings", "path": "/bookings/{bookingId}", "access": "owner/admin", "purpose": "Daily, monthly & long-term reservations" },
            { "name": "tickets", "path": "/tickets/{ticketId}", "access": "owner/admin", "purpose": "CRM maintenance requests with VI translation" },
            { "name": "chatMessages", "path": "/chatMessages/{messageId}", "access": "owner/admin", "purpose": "Guest and owner support messages" },
            { "name": "worldPlayers", "path": "/worldPlayers/{userId}", "access": "signed-in read / self write", "purpose": "Saved 3D world spawn points (live ticks via WS)" }
        ]
    }))
}
