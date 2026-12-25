//! Контроллер каталога недвижимости (`Company -> Owner -> Building -> Apartment`).
//!
//! Публичные `GET`-ручки доступны без авторизации.
//! Изменяющие CRUD-методы (`POST`, `PUT`, `PATCH`, `DELETE`) защищены проверкой
//! активной административной сессии (`leam_admin_session` cookie) и валидацией полей.

use crate::models::{
    ApartmentCatalogDto, BuildingApartmentsResponse, OwnerPortfolioResponse,
};
use crate::services::catalog::{
    all_apartments, all_buildings, all_companies, all_owners, compute_summary, filter_apartments,
    find_building, find_owner,
};
use crate::services::security::{check_origin, now_secs, sanitize_uid, ADMIN_COOKIE};
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Json};
use axum_extra::extract::cookie::CookieJar;
use serde::Deserialize;
use serde_json::json;

/// Параметры фильтрации квартир в query-строке (`?buildingId=...&category=...&status=...&stayType=...`).
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogFilterQuery {
    pub company_id: Option<String>,
    pub owner_id: Option<String>,
    pub building_id: Option<String>,
    pub category: Option<String>,
    pub status: Option<String>,
    pub stay_type: Option<String>,
}

/// Тело частичного обновления квартиры (`PATCH /api/v1/apartments/:apartmentId`).
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApartmentPatchRequest {
    pub title: Option<String>,
    pub status: Option<String>,
    pub price_monthly_usd: Option<u64>,
    pub price_monthly_vnd: Option<u64>,
    pub price_nightly_usd: Option<u64>,
    pub deposit_usd: Option<u64>,
    pub view_label: Option<String>,
    pub max_guests: Option<u32>,
}

/// Возвращает текущий снимок квартир из `AppState`, лениво инициализируя его стартовым каталогом.
fn snapshot_apartments(state: &AppState) -> Vec<ApartmentCatalogDto> {
    let mut guard = state.store.write().unwrap();
    if guard.apartments.is_none() {
        guard.apartments = Some(all_apartments());
    }
    guard.apartments.clone().unwrap_or_default()
}

/// Проверяет действительную HttpOnly-сессию администратора для операций записи (`POST`/`PUT`/`PATCH`/`DELETE`).
fn is_admin_authenticated(state: &AppState, jar: &CookieJar) -> bool {
    let Some(sid) = jar.get(ADMIN_COOKIE).map(|c| c.value()) else {
        return false;
    };
    let guard = state.store.read().unwrap();
    guard
        .admin_sessions
        .get(sid)
        .map(|(_, exp)| *exp > now_secs())
        .unwrap_or(false)
}

/// Проверяет допустимость категории и статуса квартиры.
fn validate_apartment_dto(apt: &ApartmentCatalogDto) -> Result<(), &'static str> {
    if sanitize_uid(&apt.id).is_none() {
        return Err("Invalid apartment id (allowed: letters, digits, _ and -)");
    }
    if apt.code.trim().is_empty() || apt.code.len() > 16 {
        return Err("Apartment code must be 1..16 chars");
    }
    if apt.title.trim().len() < 2 || apt.title.len() > 120 {
        return Err("Apartment title must be 2..120 chars");
    }
    if !matches!(apt.category.as_str(), "studio" | "1br" | "2br" | "penthouse") {
        return Err("Invalid category (studio | 1br | 2br | penthouse)");
    }
    if !matches!(apt.status.as_str(), "available" | "reserved" | "occupied") {
        return Err("Invalid status (available | reserved | occupied)");
    }
    if apt.floor == 0 || apt.floor > 120 {
        return Err("Floor must be 1..120");
    }
    Ok(())
}

/// `GET /api/v1/public/catalog`
///
/// Возвращает полный публичный снимок иерархии: компании, владельцы, дома, сводка и отфильтрованные квартиры.
pub async fn public_catalog(
    State(state): State<AppState>,
    Query(q): Query<CatalogFilterQuery>,
) -> impl IntoResponse {
    let apartments = filter_apartments(
        snapshot_apartments(&state),
        q.building_id.as_deref(),
        q.owner_id.as_deref(),
        q.company_id.as_deref(),
        q.category.as_deref(),
        q.status.as_deref(),
        q.stay_type.as_deref(),
    );
    let summary = compute_summary(&apartments);

    Json(json!({
        "ownershipChain": ["company", "owner", "building", "apartment"],
        "companies": all_companies(),
        "owners": all_owners(),
        "buildings": all_buildings(),
        "summary": summary,
        "apartments": apartments,
    }))
}

/// `GET /api/v1/public/companies` — публичный список проверенных юридических лиц.
pub async fn public_companies() -> impl IntoResponse {
    Json(json!({ "data": all_companies() }))
}

/// `GET /api/v1/public/buildings/:buildingId/apartments`
///
/// Принимает `buildingId` (`le-am-198` или алиас `le-am-178`) и опциональные фильтры
/// `category`, `status`, `stayType`. Возвращает юрлицо, владельца, паспорт дома, сводку и список квартир.
pub async fn public_building_apartments(
    State(state): State<AppState>,
    Path(building_id): Path<String>,
    Query(q): Query<CatalogFilterQuery>,
) -> impl IntoResponse {
    let Some(building) = find_building(&building_id) else {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({
                "error": "Building not found",
                "requestedId": building_id,
                "availableIds": all_buildings().into_iter().map(|b| b.id).collect::<Vec<_>>(),
            })),
        );
    };

    let company = all_companies()
        .into_iter()
        .find(|c| c.id == building.company_id);
    let owner = all_owners().into_iter().find(|o| o.id == building.owner_id);
    let apartments = filter_apartments(
        snapshot_apartments(&state),
        Some(&building.id),
        None,
        None,
        q.category.as_deref(),
        q.status.as_deref(),
        q.stay_type.as_deref(),
    );
    let summary = compute_summary(&apartments);

    let payload = BuildingApartmentsResponse {
        company,
        owner,
        building,
        summary,
        apartments,
    };

    (
        StatusCode::OK,
        Json(serde_json::to_value(payload).unwrap_or_else(|_| json!({}))),
    )
}

/// `GET /api/v1/public/owners/:ownerId/portfolio`
///
/// Возвращает карточку владельца, его компанию, все дома и квартиры в управлении.
pub async fn public_owner_portfolio(
    State(state): State<AppState>,
    Path(owner_id): Path<String>,
) -> impl IntoResponse {
    let Some(owner) = find_owner(&owner_id) else {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({
                "error": "Owner not found",
                "requestedId": owner_id,
                "availableIds": all_owners().into_iter().map(|o| o.id).collect::<Vec<_>>(),
            })),
        );
    };

    let company = all_companies()
        .into_iter()
        .find(|c| c.id == owner.company_id);
    let buildings = all_buildings()
        .into_iter()
        .filter(|b| b.owner_id == owner.id)
        .collect();
    let apartments: Vec<ApartmentCatalogDto> = snapshot_apartments(&state)
        .into_iter()
        .filter(|a| a.owner_id == owner.id)
        .collect();
    let summary = compute_summary(&apartments);

    let payload = OwnerPortfolioResponse {
        owner,
        company,
        buildings,
        summary,
        apartments,
    };

    (
        StatusCode::OK,
        Json(serde_json::to_value(payload).unwrap_or_else(|_| json!({}))),
    )
}

/// `POST /api/v1/apartments` — создаёт новую квартиру в каталоге (требует админ-сессию).
pub async fn create_apartment(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(payload): Json<ApartmentCatalogDto>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (StatusCode::FORBIDDEN, Json(json!({ "error": "Forbidden origin" })));
    }
    if !is_admin_authenticated(&state, &jar) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Admin session required (POST /api/admin/login)" })),
        );
    }
    if let Err(msg) = validate_apartment_dto(&payload) {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": msg })));
    }

    let mut guard = state.store.write().unwrap();
    let list = guard.apartments.get_or_insert_with(all_apartments);
    if list.iter().any(|a| a.id == payload.id) {
        return (
            StatusCode::CONFLICT,
            Json(json!({ "error": "Apartment with this id already exists" })),
        );
    }
    list.push(payload.clone());
    (StatusCode::CREATED, Json(json!({ "created": true, "apartment": payload })))
}

/// `PUT /api/v1/apartments/:apartmentId` — полностью заменяет объект квартиры по ID (требует админ-сессию).
pub async fn replace_apartment(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Path(apartment_id): Path<String>,
    Json(mut payload): Json<ApartmentCatalogDto>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (StatusCode::FORBIDDEN, Json(json!({ "error": "Forbidden origin" })));
    }
    if !is_admin_authenticated(&state, &jar) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Admin session required (POST /api/admin/login)" })),
        );
    }
    payload.id = apartment_id.clone();
    if let Err(msg) = validate_apartment_dto(&payload) {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": msg })));
    }

    let mut guard = state.store.write().unwrap();
    let list = guard.apartments.get_or_insert_with(all_apartments);
    if let Some(slot) = list.iter_mut().find(|a| a.id == apartment_id) {
        *slot = payload.clone();
        (StatusCode::OK, Json(json!({ "replaced": true, "apartment": payload })))
    } else {
        (StatusCode::NOT_FOUND, Json(json!({ "error": "Apartment not found", "id": apartment_id })))
    }
}

/// `PATCH /api/v1/apartments/:apartmentId` — частично обновляет поля квартиры (цена, статус, название и т.д.).
pub async fn patch_apartment(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Path(apartment_id): Path<String>,
    Json(patch): Json<ApartmentPatchRequest>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (StatusCode::FORBIDDEN, Json(json!({ "error": "Forbidden origin" })));
    }
    if !is_admin_authenticated(&state, &jar) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Admin session required (POST /api/admin/login)" })),
        );
    }
    if let Some(ref st) = patch.status {
        if !matches!(st.as_str(), "available" | "reserved" | "occupied") {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "error": "Invalid status (available | reserved | occupied)" })),
            );
        }
    }

    let mut guard = state.store.write().unwrap();
    let list = guard.apartments.get_or_insert_with(all_apartments);
    let Some(apt) = list.iter_mut().find(|a| a.id == apartment_id) else {
        return (StatusCode::NOT_FOUND, Json(json!({ "error": "Apartment not found", "id": apartment_id })));
    };

    if let Some(title) = patch.title.filter(|s| s.trim().len() >= 2 && s.len() <= 120) {
        apt.title = title;
    }
    if let Some(status) = patch.status {
        apt.status = status;
    }
    if let Some(p) = patch.price_monthly_usd {
        apt.price_monthly_usd = p;
    }
    if let Some(p) = patch.price_monthly_vnd {
        apt.price_monthly_vnd = p;
    }
    if let Some(p) = patch.price_nightly_usd {
        apt.price_nightly_usd = p;
    }
    if let Some(d) = patch.deposit_usd {
        apt.deposit_usd = d;
    }
    if let Some(v) = patch.view_label {
        apt.view_label = v;
    }
    if let Some(g) = patch.max_guests.filter(|&n| (1..=20).contains(&n)) {
        apt.max_guests = g;
    }

    (StatusCode::OK, Json(json!({ "updated": true, "apartment": apt.clone() })))
}

/// `DELETE /api/v1/apartments/:apartmentId` — удаляет квартиру по ID (требует админ-сессию).
pub async fn delete_apartment(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Path(apartment_id): Path<String>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (StatusCode::FORBIDDEN, Json(json!({ "error": "Forbidden origin" })));
    }
    if !is_admin_authenticated(&state, &jar) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Admin session required (POST /api/admin/login)" })),
        );
    }

    let mut guard = state.store.write().unwrap();
    let list = guard.apartments.get_or_insert_with(all_apartments);
    let before = list.len();
    list.retain(|a| a.id != apartment_id);
    if list.len() == before {
        (StatusCode::NOT_FOUND, Json(json!({ "error": "Apartment not found", "id": apartment_id })))
    } else {
        (StatusCode::OK, Json(json!({ "deleted": true, "id": apartment_id })))
    }
}

/// Legacy compatibility route: `GET /api/buildings`
pub async fn list_buildings() -> impl IntoResponse {
    Json(json!({ "data": all_buildings() }))
}

/// Legacy compatibility route: `GET /api/apartments`
pub async fn list_apartments(
    State(state): State<AppState>,
    Query(q): Query<CatalogFilterQuery>,
) -> impl IntoResponse {
    let items = filter_apartments(
        snapshot_apartments(&state),
        q.building_id.as_deref(),
        q.owner_id.as_deref(),
        q.company_id.as_deref(),
        q.category.as_deref(),
        q.status.as_deref(),
        q.stay_type.as_deref(),
    );
    Json(json!({ "data": items }))
}
