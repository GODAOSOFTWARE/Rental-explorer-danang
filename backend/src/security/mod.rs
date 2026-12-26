//! Модуль безопасности Rust-бэкенда (`backend/src/security/mod.rs`).
//!
//! Объединяет криптографические примитивы и защитные механизмы:
//! - [`crypto`] — OWASP Argon2id + constant-time сравнение `subtle::ConstantTimeEq` + CSPRNG токены;
//! - [`profile_guard`] — защита профиля от mass-assignment по строгому белому списку;
//! - [`rate_limit`] — защита входа администратора от перебора паролей (`429 Too Many Requests`).

pub mod crypto;
pub mod profile_guard;
pub mod rate_limit;
