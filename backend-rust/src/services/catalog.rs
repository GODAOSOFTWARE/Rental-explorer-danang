//! Сервис каталога недвижимости и генератор спецификации OpenAPI 3.1.0.
//!
//! Описывает эталонную цепочку владения `Company -> Owner -> Building -> Apartment`,
//! функции фильтрации, агрегации (`compute_summary`) и машиночитаемую OpenAPI-схему.

#![allow(dead_code)]
use crate::models::{
    ApartmentCatalogDto, BuildingApartmentsResponse, BuildingPublicDto, CompanyPublicDto,
    OwnerPortfolioResponse, OwnerPublicDto, PortfolioSummary,
};
use serde_json::{json, Value};

/// Возвращает список зарегистрированных юридических лиц (компаний).
pub fn all_companies() -> Vec<CompanyPublicDto> {
    vec![CompanyPublicDto {
        id: "comp-le-am".into(),
        name: "Lê Am Residence".into(),
        legal_name: "Công ty TNHH Đầu tư & Lưu trú Lê Am Đà Nẵng".into(),
        tax_code: "0402198178".into(),
        owner_id: "own-nguyen-minh-duc".into(),
        city: "Đà Nẵng".into(),
        verified: true,
        status: "active".into(),
    }]
}

pub fn all_owners() -> Vec<OwnerPublicDto> {
    vec![OwnerPublicDto {
        id: "own-nguyen-minh-duc".into(),
        company_id: "comp-le-am".into(),
        full_name: "Nguyễn Minh Đức".into(),
        role_label: "Официальный собственник и представитель юрлица".into(),
        languages: vec!["vi".into(), "en".into(), "ru".into()],
        contact_telegram: "@leam178_danang".into(),
        contact_phone: "+84 236 390 1780".into(),
        verified: true,
        building_ids: vec!["le-am-198".into()],
        apartments_count: all_apartments().len(),
    }]
}

pub fn all_buildings() -> Vec<BuildingPublicDto> {
    vec![BuildingPublicDto {
        id: "le-am-198".into(),
        aliases: vec!["le-am-178".into(), "198-le-am".into(), "178-le-am".into()],
        company_id: "comp-le-am".into(),
        owner_id: "own-nguyen-minh-duc".into(),
        name: "Lê Am Residence".into(),
        address: "198 Lê Ấm, Hòa Xuân, Cẩm Lệ".into(),
        district: "Hòa Xuân, Cẩm Lệ".into(),
        city: "Đà Nẵng".into(),
        floors_count: 5,
        units_count: 10,
        year_built: 2025,
        lat: 16.0125841,
        lng: 108.2260215,
        model_url: "".into(),
        status: "active".into(),
    }]
}

pub fn find_building(id_or_alias: &str) -> Option<BuildingPublicDto> {
    let needle = id_or_alias.trim().to_ascii_lowercase();
    all_buildings().into_iter().find(|b| {
        b.id.to_ascii_lowercase() == needle
            || b.aliases.iter().any(|a| a.to_ascii_lowercase() == needle)
    })
}

pub fn find_owner(owner_id: &str) -> Option<OwnerPublicDto> {
    let needle = owner_id.trim().to_ascii_lowercase();
    all_owners()
        .into_iter()
        .find(|o| o.id.to_ascii_lowercase() == needle)
}

pub fn all_apartments() -> Vec<ApartmentCatalogDto> {
    let b = "le-am-198";
    let c = "comp-le-am";
    let o = "own-nguyen-minh-duc";

    vec![
        ApartmentCatalogDto {
            id: "apt-101".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "101".into(),
            floor: 1,
            title: "Садовый лофт с выходом во двор".into(),
            category: "1br".into(),
            rooms: 2,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 54,
            price_monthly_vnd: 19_500_000,
            price_monthly_usd: 780,
            price_nightly_usd: 52,
            deposit_usd: 780,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "available".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 2,
            exposure: "Юг".into(),
            verified_at: "2026-12".into(),
            view_label: "Тропический патио-сад".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Терраса в саду".into(), "Кухня с островом".into(), "Стиральная машина".into(), "Смарт-замок".into()],
        },
        ApartmentCatalogDto {
            id: "apt-201".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "201".into(),
            floor: 2,
            title: "Студия с видом на реку Хан".into(),
            category: "studio".into(),
            rooms: 1,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 38,
            price_monthly_vnd: 15_500_000,
            price_monthly_usd: 620,
            price_nightly_usd: 42,
            deposit_usd: 620,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "occupied".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 2,
            exposure: "Восток".into(),
            verified_at: "2026-12".into(),
            view_label: "Река Хан и Мост Дракона".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Балкон на реку".into(), "Кондиционер Daikin".into(), "Рабочий стол".into(), "Смарт-замок".into()],
        },
        ApartmentCatalogDto {
            id: "apt-202".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "202".into(),
            floor: 2,
            title: "Евро-однушка с островом".into(),
            category: "1br".into(),
            rooms: 2,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 52,
            price_monthly_vnd: 19_750_000,
            price_monthly_usd: 790,
            price_nightly_usd: 54,
            deposit_usd: 790,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "available".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 3,
            exposure: "Юго-Запад".into(),
            verified_at: "2026-12".into(),
            view_label: "Бульвар Lê Ấm".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Духовка и индукция".into(), "Балкон".into(), "Стирально-сушильная".into(), "Сейф".into()],
        },
        ApartmentCatalogDto {
            id: "apt-203".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "203".into(),
            floor: 2,
            title: "Тихая студия с окнами во двор".into(),
            category: "studio".into(),
            rooms: 1,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 36,
            price_monthly_vnd: 14_500_000,
            price_monthly_usd: 580,
            price_nightly_usd: 39,
            deposit_usd: 580,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "reserved".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 2,
            exposure: "Север".into(),
            verified_at: "2026-12".into(),
            view_label: "Тихий внутренний двор".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Блэкаут-шторы".into(), "Ортопедический матрас".into(), "Мини-кухня".into(), "Смарт-замок".into()],
        },
        ApartmentCatalogDto {
            id: "apt-301".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "301".into(),
            floor: 3,
            title: "Светлая студия с балконом".into(),
            category: "studio".into(),
            rooms: 1,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 41,
            price_monthly_vnd: 16_500_000,
            price_monthly_usd: 660,
            price_nightly_usd: 46,
            deposit_usd: 660,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "available".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 2,
            exposure: "Восток".into(),
            verified_at: "2026-12".into(),
            view_label: "Панорама реки Хан".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Увеличенный балкон".into(), "Кондиционер Daikin".into(), "Уборка 1×/нед".into()],
        },
        ApartmentCatalogDto {
            id: "apt-302".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "302".into(),
            floor: 3,
            title: "Угловая резиденция 2 спальни".into(),
            category: "2br".into(),
            rooms: 3,
            bedrooms: 2,
            bathrooms: 2,
            area_sqm: 84,
            price_monthly_vnd: 29_500_000,
            price_monthly_usd: 1_180,
            price_nightly_usd: 82,
            deposit_usd: 1_180,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 120_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "occupied".into(),
            stay_types: vec!["monthly".into(), "long_term".into()],
            max_guests: 4,
            exposure: "Юго-Восток".into(),
            verified_at: "2026-12".into(),
            view_label: "Город, река и горизонт моря".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Панорамные окна".into(), "Посудомойка".into(), "2 санузла".into(), "Парковка байка".into()],
        },
        ApartmentCatalogDto {
            id: "apt-303".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "303".into(),
            floor: 3,
            title: "Квартира с рабочей зоной".into(),
            category: "1br".into(),
            rooms: 2,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 48,
            price_monthly_vnd: 18_500_000,
            price_monthly_usd: 740,
            price_nightly_usd: 50,
            deposit_usd: 740,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "occupied".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 2,
            exposure: "Север".into(),
            verified_at: "2026-12".into(),
            view_label: "Северный квартал и горы".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Рабочий стол 160 см".into(), "Эргономичное кресло".into(), "Стиральная машина".into()],
        },
        ApartmentCatalogDto {
            id: "apt-401".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "401".into(),
            floor: 4,
            title: "Видовая 2-комнатная с лоджией".into(),
            category: "2br".into(),
            rooms: 3,
            bedrooms: 2,
            bathrooms: 2,
            area_sqm: 86,
            price_monthly_vnd: 31_500_000,
            price_monthly_usd: 1_260,
            price_nightly_usd: 88,
            deposit_usd: 1_260,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 120_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "available".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 4,
            exposure: "Восток / Юг".into(),
            verified_at: "2026-12".into(),
            view_label: "Панорама Дананга и моря".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Посудомойка".into(), "Сушилка".into(), "Панорамная лоджия".into(), "2 санузла".into()],
        },
        ApartmentCatalogDto {
            id: "apt-402".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "402".into(),
            floor: 4,
            title: "Панорамная 1-спальная на 4 этаже".into(),
            category: "1br".into(),
            rooms: 2,
            bedrooms: 1,
            bathrooms: 1,
            area_sqm: 56,
            price_monthly_vnd: 22_250_000,
            price_monthly_usd: 890,
            price_nightly_usd: 62,
            deposit_usd: 890,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 100_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "occupied".into(),
            stay_types: vec!["monthly".into(), "long_term".into()],
            max_guests: 2,
            exposure: "Запад".into(),
            verified_at: "2026-12".into(),
            view_label: "Река Хан и закат".into(),
            amenities: vec!["Wi-Fi 300 Мбит/с".into(), "Винный шкаф".into(), "Балкон 9 м²".into(), "Духовка".into(), "Смарт-замок".into()],
        },
        ApartmentCatalogDto {
            id: "apt-501".into(),
            building_id: b.into(),
            company_id: c.into(),
            owner_id: o.into(),
            code: "501".into(),
            floor: 5,
            title: "Пентхаус с террасой и бассейном".into(),
            category: "penthouse".into(),
            rooms: 4,
            bedrooms: 2,
            bathrooms: 2,
            area_sqm: 142,
            price_monthly_vnd: 61_250_000,
            price_monthly_usd: 2_450,
            price_nightly_usd: 175,
            deposit_usd: 2_450,
            electric_rate_vnd: 3_800,
            water_rate_vnd: 150_000,
            wifi_mbps: 300,
            noise_level: "quiet".into(),
            status: "available".into(),
            stay_types: vec!["daily".into(), "monthly".into(), "long_term".into()],
            max_guests: 5,
            exposure: "Все стороны".into(),
            verified_at: "2026-12".into(),
            view_label: "360° — река Хан, мост Дракона и океан".into(),
            amenities: vec!["Частный бассейн".into(), "Терраса 52 м²".into(), "Пергола из тика".into(), "Гриль-зона".into(), "Личный доступ".into()],
        },
    ]
}

pub fn compute_summary(apartments: &[ApartmentCatalogDto]) -> PortfolioSummary {
    let total_units = apartments.len();
    let available_units = apartments.iter().filter(|a| a.status == "available").count();
    let reserved_units = apartments.iter().filter(|a| a.status == "reserved").count();
    let occupied_units = apartments.iter().filter(|a| a.status == "occupied").count();
    let min_monthly_usd = apartments.iter().map(|a| a.price_monthly_usd).min().unwrap_or(0);
    let max_monthly_usd = apartments.iter().map(|a| a.price_monthly_usd).max().unwrap_or(0);
    let min_nightly_usd = apartments.iter().map(|a| a.price_nightly_usd).min().unwrap_or(0);

    PortfolioSummary {
        total_units,
        available_units,
        reserved_units,
        occupied_units,
        min_monthly_usd,
        max_monthly_usd,
        min_nightly_usd,
    }
}

pub fn filter_apartments(
    items: Vec<ApartmentCatalogDto>,
    building_id: Option<&str>,
    owner_id: Option<&str>,
    company_id: Option<&str>,
    category: Option<&str>,
    status: Option<&str>,
    stay_type: Option<&str>,
) -> Vec<ApartmentCatalogDto> {
    let resolved_building_id = building_id.and_then(|id| find_building(id).map(|b| b.id));
    items
        .into_iter()
        .filter(|a| {
            if let Some(ref bid) = resolved_building_id {
                if &a.building_id != bid {
                    return false;
                }
            } else if let Some(raw_bid) = building_id {
                if !raw_bid.trim().is_empty() {
                    return false;
                }
            }
            if let Some(oid) = owner_id.filter(|s| !s.trim().is_empty()) {
                if !a.owner_id.eq_ignore_ascii_case(oid.trim()) {
                    return false;
                }
            }
            if let Some(cid) = company_id.filter(|s| !s.trim().is_empty()) {
                if !a.company_id.eq_ignore_ascii_case(cid.trim()) {
                    return false;
                }
            }
            if let Some(cat) = category.filter(|s| !s.trim().is_empty() && *s != "all") {
                if !a.category.eq_ignore_ascii_case(cat.trim()) {
                    return false;
                }
            }
            if let Some(st) = status.filter(|s| !s.trim().is_empty() && *s != "all") {
                if !a.status.eq_ignore_ascii_case(st.trim()) {
                    return false;
                }
            }
            if let Some(sty) = stay_type.filter(|s| !s.trim().is_empty() && *s != "all") {
                if !a.stay_types.iter().any(|x| x.eq_ignore_ascii_case(sty.trim())) {
                    return false;
                }
            }
            true
        })
        .collect()
}

pub fn build_building_apartments_response(
    building: BuildingPublicDto,
    category: Option<&str>,
    status: Option<&str>,
    stay_type: Option<&str>,
) -> BuildingApartmentsResponse {
    let company = all_companies()
        .into_iter()
        .find(|c| c.id == building.company_id);
    let owner = all_owners().into_iter().find(|o| o.id == building.owner_id);
    let apartments = filter_apartments(
        all_apartments(),
        Some(&building.id),
        None,
        None,
        category,
        status,
        stay_type,
    );
    let summary = compute_summary(&apartments);

    BuildingApartmentsResponse {
        company,
        owner,
        building,
        summary,
        apartments,
    }
}

pub fn build_owner_portfolio_response(owner: OwnerPublicDto) -> OwnerPortfolioResponse {
    let company = all_companies()
        .into_iter()
        .find(|c| c.id == owner.company_id);
    let buildings: Vec<BuildingPublicDto> = all_buildings()
        .into_iter()
        .filter(|b| b.owner_id == owner.id)
        .collect();
    let apartments: Vec<ApartmentCatalogDto> = all_apartments()
        .into_iter()
        .filter(|a| a.owner_id == owner.id)
        .collect();
    let summary = compute_summary(&apartments);

    OwnerPortfolioResponse {
        owner,
        company,
        buildings,
        summary,
        apartments,
    }
}

/// Формирует полную спецификацию OpenAPI 3.1.0 со всеми HTTP-методами (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
pub fn build_openapi_spec(app_url: &str) -> Value {
    json!({
        "openapi": "3.1.0",
        "info": {
            "title": "Lê Am Residence Public & Realtime Protocol",
            "version": "1.2.0",
            "description": "Single Source of Truth REST + WebSocket API built on Rust (Axum + Tokio). Models the strict ownership chain: Company (legal entity) -> Owner -> Building -> Apartments, plus multi-provider auth catalog and admin CRUD."
        },
        "servers": [
            { "url": app_url, "description": "Active server" }
        ],
        "paths": {
            "/api/v1/public/buildings/{buildingId}/apartments": {
                "get": {
                    "summary": "Public list of apartments inside a building",
                    "description": "Returns the legal Company, Owner, Building details, portfolio summary, and filtered apartment units. Supports canonical ID `le-am-198` and alias `le-am-178`.",
                    "parameters": [
                        { "name": "buildingId", "in": "path", "required": true, "schema": { "type": "string", "example": "le-am-198" } },
                        { "name": "category", "in": "query", "schema": { "type": "string", "enum": ["studio", "1br", "2br", "penthouse"] } },
                        { "name": "status", "in": "query", "schema": { "type": "string", "enum": ["available", "reserved", "occupied"] } },
                        { "name": "stayType", "in": "query", "schema": { "type": "string", "enum": ["daily", "monthly", "long_term"] } }
                    ],
                    "responses": {
                        "200": { "description": "Building portfolio with Company, Owner, Summary and Apartments" },
                        "404": { "description": "Building not found" }
                    }
                }
            },
            "/api/v1/public/catalog": {
                "get": {
                    "summary": "Full public ownership catalog",
                    "parameters": [
                        { "name": "companyId", "in": "query", "schema": { "type": "string" } },
                        { "name": "ownerId", "in": "query", "schema": { "type": "string" } },
                        { "name": "buildingId", "in": "query", "schema": { "type": "string" } },
                        { "name": "category", "in": "query", "schema": { "type": "string" } },
                        { "name": "status", "in": "query", "schema": { "type": "string" } },
                        { "name": "stayType", "in": "query", "schema": { "type": "string" } }
                    ],
                    "responses": { "200": { "description": "Full filtered catalog payload" } }
                }
            },
            "/api/v1/public/owners/{ownerId}/portfolio": {
                "get": {
                    "summary": "Owner portfolio across all owned buildings",
                    "parameters": [
                        { "name": "ownerId", "in": "path", "required": true, "schema": { "type": "string", "example": "own-nguyen-minh-duc" } }
                    ],
                    "responses": {
                        "200": { "description": "Owner profile, legal company, buildings, and apartments" },
                        "404": { "description": "Owner not found" }
                    }
                }
            },
            "/api/v1/public/companies": {
                "get": {
                    "summary": "Verified legal entities (companies)",
                    "responses": { "200": { "description": "List of verified companies" } }
                }
            },
            "/api/v1/apartments": {
                "post": {
                    "summary": "Create apartment unit (Admin Cookie required)",
                    "responses": {
                        "201": { "description": "Created apartment DTO" },
                        "400": { "description": "Validation error" },
                        "401": { "description": "Admin session required" },
                        "409": { "description": "Duplicate ID" }
                    }
                }
            },
            "/api/v1/apartments/{apartmentId}": {
                "put": {
                    "summary": "Replace entire apartment unit (Admin Cookie required)",
                    "parameters": [
                        { "name": "apartmentId", "in": "path", "required": true, "schema": { "type": "string", "example": "apt-301" } }
                    ],
                    "responses": {
                        "200": { "description": "Replaced apartment DTO" },
                        "401": { "description": "Admin session required" },
                        "404": { "description": "Apartment not found" }
                    }
                },
                "patch": {
                    "summary": "Partially update apartment fields (price, status, title)",
                    "parameters": [
                        { "name": "apartmentId", "in": "path", "required": true, "schema": { "type": "string", "example": "apt-301" } }
                    ],
                    "responses": {
                        "200": { "description": "Updated apartment DTO" },
                        "401": { "description": "Admin session required" },
                        "404": { "description": "Apartment not found" }
                    }
                },
                "delete": {
                    "summary": "Delete apartment unit (Admin Cookie required)",
                    "parameters": [
                        { "name": "apartmentId", "in": "path", "required": true, "schema": { "type": "string", "example": "apt-999" } }
                    ],
                    "responses": {
                        "200": { "description": "Deleted confirmation" },
                        "401": { "description": "Admin session required" },
                        "404": { "description": "Apartment not found" }
                    }
                }
            },
            "/api/auth/providers": {
                "get": {
                    "summary": "Enabled auth providers catalog (Email, Google, Apple, Telegram, Phone, Yandex, VK)",
                    "responses": { "200": { "description": "Providers list + legacy flags + callback URLs" } }
                }
            },
            "/api/auth/login": {
                "post": {
                    "summary": "Unified multi-provider sign-in session exchange",
                    "description": "Accepts { providerId, token, providerUid?, displayName?, email?, phone? }. Never persists raw tokens/passwords in Firestore.",
                    "responses": {
                        "200": { "description": "Authenticated session + linkedProvider metadata" },
                        "400": { "description": "Unsupported providerId or missing token" },
                        "403": { "description": "Forbidden Origin (CSRF guard)" }
                    }
                }
            },
            "/api/admin/login": {
                "post": {
                    "summary": "Admin sign-in (scrypt + HttpOnly cookie)",
                    "responses": { "200": { "description": "Admin cookie issued" }, "401": { "description": "Invalid credentials" } }
                }
            },
            "/api/schema": {
                "get": {
                    "summary": "Database schema & Firestore collections metadata",
                    "responses": { "200": { "description": "Schema descriptor" } }
                }
            },
            "/api/world/players": {
                "get": {
                    "summary": "Active 3D world players snapshot",
                    "responses": { "200": { "description": "Array of WorldPlayerState" } }
                }
            },
            "/api/health": {
                "get": {
                    "summary": "Rust runtime & database health probe",
                    "responses": { "200": { "description": "OK status payload" } }
                }
            }
        }
    })
}
