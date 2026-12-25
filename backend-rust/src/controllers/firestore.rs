//! Прокси-контроллер для чтения коллекций Firestore через REST API с проверкой Bearer-токена.

use crate::state::AppState;
use axum::extract::{Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Json};
use serde_json::{json, Value};
use std::collections::HashMap;

/// `GET /api/firestore/list?collection=<name>`
///
/// Требует заголовок `Authorization: Bearer <firebase_id_token>`.
/// Разрешает запрос только к явно перечисленным коллекциям из схемы проекта.
pub async fn proxy_list(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let Some(auth_header) = headers.get(header::AUTHORIZATION).cloned() else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Missing Firebase Bearer token" })),
        );
    };
    let collection = params.get("collection").map(|s| s.as_str()).unwrap_or("");
    if !matches!(
        collection,
        "characters"
            | "userPrivate"
            | "users"
            | "authProviders"
            | "companies"
            | "companyEmployees"
            | "buildings"
            | "apartments"
            | "residents"
            | "contracts"
            | "meterReadings"
            | "bookings"
            | "tickets"
            | "chatMessages"
            | "worldPlayers"
    ) {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "Invalid collection" })),
        );
    }
    if state.config.firestore_project_id.is_empty()
        || state.config.firestore_database_id.is_empty()
    {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "error": "Firestore env vars not set" })),
        );
    }

    let url = format!(
        "{}/{}?pageSize=50",
        state.config.firestore_base_url(),
        collection
    );
    match state
        .http
        .get(url)
        .header(header::AUTHORIZATION, auth_header)
        .send()
        .await
    {
        Ok(resp) => {
            let status = StatusCode::from_u16(resp.status().as_u16())
                .unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
            let body = resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
            (status, Json(body))
        }
        Err(_) => (
            StatusCode::BAD_GATEWAY,
            Json(json!({ "error": "Firestore request failed" })),
        ),
    }
}
