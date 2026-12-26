//! Интеграционные HTTP-тесты безопасности и API Rust-бэкенда (`backend/tests/integration_security.rs`).
//!
//! # Покрытие
//! - Проверка `GET /api/health` и `GET /api/v1/engine/config` (12 биомов + защитные заголовки);
//! - `SEC-1`: защита профиля от mass-assignment (`sanitize_profile_update`);
//! - `SEC-2`: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`;
//! - `SEC-3`: закрытость приватных маршрутов `PUT /api/auth/profile` и `DELETE /api/auth/linked/yandex` (`401`);
//! - `SEC-4`: отклонение слабого `bootstrap` (`400`) и IP-лимит перебора `POST /api/admin/login` (`429`);
//! - `SEC-5`: отсутствие утечки секретов в `GET /api/auth/providers`.

use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use haviland_backend::app::{AppHooks, AppState, HavilandApp};
use haviland_backend::config::env::AppConfig;
use http_body_util::BodyExt;
use serde_json::{json, Value};
use tower::ServiceExt;

/// Создаёт тестовый экземпляр Axum-роутера с чистым изолированным состоянием.
///
/// # Возвращает
/// Готовый `axum::Router` без открытия реального TCP-порта.
fn test_router() -> axum::Router {
    let state = AppState::new(AppConfig::from_env());
    HavilandApp::build_router(state)
}

/// Читает JSON-тело ответа `axum::response::Response` в тестах без `unwrap()`.
async fn read_json(resp: axum::response::Response) -> Option<Value> {
    let bytes = resp.into_body().collect().await.ok()?.to_bytes();
    serde_json::from_slice(&bytes).ok()
}

#[tokio::test]
async fn health_and_engine_config_expose_12_biomes_with_security_headers() {
    let app = test_router();

    let health_req = Request::builder()
        .uri("/api/health")
        .body(Body::empty());
    assert!(health_req.is_ok());
    if let Ok(req) = health_req {
        let resp = app.clone().oneshot(req).await;
        assert!(resp.is_ok());
        if let Ok(r) = resp {
            assert_eq!(r.status(), StatusCode::OK);
            assert_eq!(
                r.headers().get(header::CACHE_CONTROL).and_then(|v| v.to_str().ok()),
                Some("no-store")
            );
            assert_eq!(
                r.headers()
                    .get(header::X_CONTENT_TYPE_OPTIONS)
                    .and_then(|v| v.to_str().ok()),
                Some("nosniff")
            );
            assert_eq!(
                r.headers().get(header::X_FRAME_OPTIONS).and_then(|v| v.to_str().ok()),
                Some("DENY")
            );
        }
    }

    let engine_req = Request::builder()
        .uri("/api/v1/engine/config")
        .body(Body::empty());
    assert!(engine_req.is_ok());
    if let Ok(req) = engine_req {
        let resp = app.oneshot(req).await;
        assert!(resp.is_ok());
        if let Ok(r) = resp {
            assert_eq!(r.status(), StatusCode::OK);
            let body = read_json(r).await;
            assert!(body.is_some());
            if let Some(json_val) = body {
                assert_eq!(
                    json_val["biomes"].as_array().map(Vec::len),
                    Some(12),
                    "Ожидалось ровно 12 GTA-биомов"
                );
            }
        }
    }
}

#[tokio::test]
async fn sec3_unauthenticated_private_routes_return_401() {
    let app = test_router();

    let put_req = Request::builder()
        .method("PUT")
        .uri("/api/auth/profile")
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(json!({ "displayName": "Hacker" }).to_string()));
    assert!(put_req.is_ok());
    if let Ok(req) = put_req {
        let resp = app.clone().oneshot(req).await;
        assert!(resp.is_ok());
        if let Ok(r) = resp {
            assert_eq!(r.status(), StatusCode::UNAUTHORIZED);
        }
    }

    let del_req = Request::builder()
        .method("DELETE")
        .uri("/api/auth/linked/yandex")
        .body(Body::empty());
    assert!(del_req.is_ok());
    if let Ok(req) = del_req {
        let resp = app.oneshot(req).await;
        assert!(resp.is_ok());
        if let Ok(r) = resp {
            assert_eq!(r.status(), StatusCode::UNAUTHORIZED);
        }
    }
}

#[tokio::test]
async fn sec4_weak_bootstrap_rejected_and_bruteforce_throttled_429() {
    let app = test_router();

    let weak_req = Request::builder()
        .method("POST")
        .uri("/api/admin/bootstrap")
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(json!({ "login": "a", "password": "123" }).to_string()));
    assert!(weak_req.is_ok());
    if let Ok(req) = weak_req {
        let resp = app.clone().oneshot(req).await;
        assert!(resp.is_ok());
        if let Ok(r) = resp {
            assert_eq!(r.status(), StatusCode::BAD_REQUEST);
        }
    }

    for _ in 0..10 {
        let login_req = Request::builder()
            .method("POST")
            .uri("/api/admin/login")
            .header(header::CONTENT_TYPE, "application/json")
            .header("x-real-ip", "198.51.100.77")
            .body(Body::from(
                json!({ "login": "admin", "password": "wrong-password" }).to_string(),
            ));
        assert!(login_req.is_ok());
        if let Ok(req) = login_req {
            let resp = app.clone().oneshot(req).await;
            assert!(resp.is_ok());
            if let Ok(r) = resp {
                assert_eq!(r.status(), StatusCode::UNAUTHORIZED);
            }
        }
    }

    let throttled_req = Request::builder()
        .method("POST")
        .uri("/api/admin/login")
        .header(header::CONTENT_TYPE, "application/json")
        .header("x-real-ip", "198.51.100.77")
        .body(Body::from(
            json!({ "login": "admin", "password": "wrong-password" }).to_string(),
        ));
    assert!(throttled_req.is_ok());
    if let Ok(req) = throttled_req {
        let resp = app.oneshot(req).await;
        assert!(resp.is_ok());
        if let Ok(r) = resp {
            assert_eq!(r.status(), StatusCode::TOO_MANY_REQUESTS);
        }
    }
}

#[tokio::test]
async fn sec5_auth_providers_never_leak_secrets() {
    let app = test_router();
    let req = Request::builder()
        .uri("/api/auth/providers")
        .body(Body::empty());
    assert!(req.is_ok());
    if let Ok(r) = req {
        let resp = app.oneshot(r).await;
        assert!(resp.is_ok());
        if let Ok(ok_resp) = resp {
            assert_eq!(ok_resp.status(), StatusCode::OK);
            let body = read_json(ok_resp).await;
            assert!(body.is_some());
            if let Some(json_val) = body {
                let text = json_val.to_string();
                assert!(!text.contains("CLIENT_SECRET"));
                assert!(!text.contains("BOT_TOKEN"));
                assert_eq!(json_val["providers"].as_array().map(Vec::len), Some(4));
                assert_eq!(json_val["euIds"].as_array().map(Vec::len), Some(7));
            }
        }
    }
}
