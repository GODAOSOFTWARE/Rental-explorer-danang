//! Модуль HTTP-инфраструктуры (`backend/src/http/mod.rs`).
//!
//! Предоставляет общие примитивы HTTP-слоя:
//! - [`error::ApiError`] — типизированные ошибки API с преобразованием в JSON-ответ;
//! - [`cookies`] — безопасный разбор и формирование `HttpOnly` cookie;
//! - [`response`] — защищённые JSON-ответы (`Cache-Control: no-store`, `nosniff`);
//! - [`router`] — центральный сборщик маршрутов всех MVC-модулей.

pub mod cookies;
pub mod error;
pub mod response;
pub mod router;
