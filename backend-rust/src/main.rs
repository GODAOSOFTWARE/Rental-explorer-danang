//! Точка входа бэкенда **Lê Am Residence** (чистый Rust: Axum + Tokio).
//!
//! Архитектура разделена в стиле Laravel:
//! - `config` — переменные окружения и конфигурация Firebase / OAuth / порта.
//! - `state` — потокобезопасное состояние приложения (`AppState`) и broadcast-канал WebSocket.
//! - `routes` — единая таблица всех REST и WebSocket маршрутов.
//! - `models` — типизированные DTO (компания, владелец, дом, квартира, авторизация).
//! - `services` — бизнес-логика каталога, OpenAPI-генератор и утилиты безопасности.
//! - `controllers` — HTTP/WS обработчики, разделённые по доменам.

mod config;
mod controllers;
mod models;
mod routes;
mod services;
mod state;

use config::AppConfig;
use state::AppState;
use std::net::SocketAddr;

/// Инициализирует логирование, загружает конфигурацию, собирает роутер и запускает HTTP/WS сервер.
#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();
    tracing_subscriber::fmt().with_env_filter("info").init();

    let cfg = AppConfig::from_env();
    let bind_host = cfg.bind_host.clone();
    let port = cfg.port;
    let state = AppState::new(cfg);

    let app = routes::build(state);
    let addr: SocketAddr = format!("{bind_host}:{port}")
        .parse()
        .expect("valid bind addr");

    tracing::info!("Lê Am Rust (Axum modular) backend listening on http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.expect("bind");
    axum::serve(listener, app).await.expect("serve");
}
