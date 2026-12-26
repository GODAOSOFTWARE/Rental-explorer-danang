//! Криптографический модуль (`backend/src/security/crypto.rs`).
//!
//! # Назначение
//! Реализует официальные рекомендации OWASP и Rust Security Guidelines:
//! - Хэширование паролей через **Argon2id** со случайной солью `OsRng`;
//! - Сравнение секретов/логинов за постоянное время через [`subtle::ConstantTimeEq`];
//! - Генерация криптостойких токенов сессий и OAuth `state` через `rand::rngs::OsRng`.

use crate::http::error::ApiError;
use argon2::password_hash::rand_core::OsRng as PasswordOsRng;
use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::Argon2;
use rand::RngCore;
use subtle::ConstantTimeEq;

/// Эталонный фиктивный Argon2id-хэш для выравнивания времени ответа при неверном логине (защита от timing-атак).
const DUMMY_ARGON2_HASH: &str =
    "$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$3gkuY4V6s1f6W4V0h8k9J0m1N2p3Q4r5S6t7U8v9W0x";

/// Хэширует пароль алгоритмом **Argon2id** с криптографически стойкой случайной солью.
///
/// # Как работает
/// 1. Генерирует новую случайную соль `SaltString::generate(&mut OsRng)`.
/// 2. Вычисляет PHC-строку хэша через `Argon2::default()` (OWASP-совместимый Argon2id).
///
/// # Аргументы
/// - `password` — исходный пароль в открытом виде.
///
/// # Возвращает
/// `Result<String, ApiError>` — PHC-строка формата `$argon2id$v=19$...`.
///
/// # Роль и связи
/// Используется в `modules/admin/services.rs` при первичном `bootstrap` администратора.
pub fn hash_password(password: &str) -> Result<String, ApiError> {
    let salt = SaltString::generate(&mut PasswordOsRng);
    let argon2 = Argon2::default();
    let hash = argon2
        .hash_password(password.as_bytes(), &salt)
        .map_err(|err| ApiError::Internal(format!("Argon2 hash failed: {err}")))?;
    Ok(hash.to_string())
}

/// Проверяет кандидат-пароль против сохранённого Argon2id PHC-хэша с защитой от timing-атак.
///
/// # Как работает
/// Парсит `stored_phc`; если формат повреждён, выполняет фиктивную проверку против [`DUMMY_ARGON2_HASH`]
/// для выравнивания времени выполнения и возвращает `false`.
///
/// # Аргументы
/// - `stored_phc` — сохранённая PHC-строка Argon2id;
/// - `candidate_password` — введённый пользователем пароль.
///
/// # Возвращает
/// `true`, если пароль совпадает с хэшем; иначе `false`.
///
/// # Роль и связи
/// Вызывается в `modules/admin/services.rs` при авторизации администратора.
pub fn verify_password(stored_phc: &str, candidate_password: &str) -> bool {
    let argon2 = Argon2::default();
    match PasswordHash::new(stored_phc) {
        Ok(parsed) => argon2
            .verify_password(candidate_password.as_bytes(), &parsed)
            .is_ok(),
        Err(_) => {
            if let Ok(dummy) = PasswordHash::new(DUMMY_ARGON2_HASH) {
                let _ = argon2.verify_password(candidate_password.as_bytes(), &dummy);
            }
            false
        }
    }
}

/// Выполняет фиктивную проверку Argon2id, чтобы скрыть отсутствие учётной записи от атак по времени.
///
/// # Как работает
/// Запускает `Argon2::default().verify_password` по фиктивному хэшу [`DUMMY_ARGON2_HASH`].
///
/// # Аргументы
/// - `candidate_password` — введённый пароль.
///
/// # Возвращает
/// `()` — только выравнивание латентности.
///
/// # Роль и связи
/// Вызывается в `modules/admin/services.rs`, если логин администратора не настроен или не совпал.
pub fn dummy_password_check(candidate_password: &str) {
    if let Ok(dummy) = PasswordHash::new(DUMMY_ARGON2_HASH) {
        let _ = Argon2::default().verify_password(candidate_password.as_bytes(), &dummy);
    }
}

/// Сравнивает две строки за постоянное время через [`subtle::ConstantTimeEq`].
///
/// # Как работает
/// Сначала проверяет совпадение длин байтовых срезов, затем выполняет побитовое
/// сравнение `a.as_bytes().ct_eq(b.as_bytes())` без раннего выхода.
///
/// # Аргументы
/// - `a` — первая строка (например, переданный секрет/логин);
/// - `b` — эталонная строка.
///
/// # Возвращает
/// `true`, если строки идентичны; иначе `false`.
///
/// # Роль и связи
/// Используется в `modules/admin/services.rs` для проверки `ADMIN_LOGIN` / `ADMIN_PASSWORD`.
pub fn safe_equal(a: &str, b: &str) -> bool {
    let a_bytes = a.as_bytes();
    let b_bytes = b.as_bytes();
    if a_bytes.len() != b_bytes.len() {
        return false;
    }
    bool::from(a_bytes.ct_eq(b_bytes))
}

/// Генерирует криптостойкий случайный hex-токен указанной байтовой длины.
///
/// # Как работает
/// Заполняет буфер из системного CSPRNG (`rand::rngs::OsRng`) и кодирует его в нижний регистр hex.
///
/// # Аргументы
/// - `num_bytes` — количество случайных байт (например, `24` для `sid`, `16` для OAuth `state`).
///
/// # Возвращает
/// Hex-строку длиной `num_bytes * 2` символов.
///
/// # Роль и связи
/// Используется в `modules/auth/services.rs` (OAuth `state`, Telegram deep-link) и `modules/admin/services.rs` (`sid`).
pub fn generate_secure_token(num_bytes: usize) -> String {
    let mut buf = vec![0u8; num_bytes];
    rand::rngs::OsRng.fill_bytes(&mut buf);
    hex::encode(buf)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn argon2id_hashes_and_verifies_password() {
        let hashed = hash_password("SuperSecret#2026");
        assert!(hashed.is_ok());
        if let Ok(phc) = hashed {
            assert!(phc.starts_with("$argon2id$"));
            assert!(verify_password(&phc, "SuperSecret#2026"));
            assert!(!verify_password(&phc, "WrongPassword"));
        }
    }

    #[test]
    fn constant_time_equal_works() {
        assert!(safe_equal("admin_haviland", "admin_haviland"));
        assert!(!safe_equal("admin_haviland", "admin_havilanc"));
        assert!(!safe_equal("short", "longer"));
    }
}
