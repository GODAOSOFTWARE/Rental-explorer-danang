//! IP-лимитер защиты от перебора паролей (`backend/src/security/rate_limit.rs`).
//!
//! # Назначение
//! Ограничивает частоту попыток входа на `POST /api/admin/login` до 10 попыток за 15-минутное окно
//! с одного IP-адреса. При превышении лимита контроллер возвращает `429 Too Many Requests`.

use std::collections::HashMap;
use std::sync::RwLock;
use std::time::{Duration, Instant};

/// Максимальное число попыток входа администратора за одно окно.
pub const MAX_ADMIN_LOGIN_ATTEMPTS: u32 = 10;

/// Длительность окна rate-limiting (15 минут).
pub const ADMIN_RATE_WINDOW: Duration = Duration::from_secs(15 * 60);

/// Внутренняя запись счётчика попыток для одного IP-адреса.
#[derive(Debug, Clone, Copy)]
struct RateBucket {
    /// Количество попыток в текущем окне.
    attempts: u32,
    /// Момент времени, когда окно истекает.
    reset_at: Instant,
}

/// Потокобезопасный in-memory лимитер попыток входа администратора.
#[derive(Debug, Default)]
pub struct AdminRateLimiter {
    /// Карта `ip -> RateBucket`, защищённая `RwLock`.
    buckets: RwLock<HashMap<String, RateBucket>>,
}

impl AdminRateLimiter {
    /// Создаёт новый экземпляр [`AdminRateLimiter`].
    ///
    /// # Как работает
    /// Инициализирует пустую карту счётчиков под `RwLock`.
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Новый [`AdminRateLimiter`].
    ///
    /// # Роль и связи
    /// Хранится внутри [`crate::app::AppState`] и используется в `modules/admin/controllers.rs`.
    pub fn new() -> Self {
        Self::default()
    }

    /// Регистрирует попытку входа с указанного IP и проверяет, не превышен ли лимит.
    ///
    /// # Как работает
    /// Если запись для IP отсутствует или окно [`ADMIN_RATE_WINDOW`] истекло, создаёт новое окно
    /// со счётчиком `1` и разрешает запрос. Иначе инкрементирует счётчик и возвращает `false`,
    /// если число попыток превысило [`MAX_ADMIN_LOGIN_ATTEMPTS`].
    ///
    /// # Аргументы
    /// - `&self` — экземпляр лимитера;
    /// - `ip` — строковый IP-адрес клиента.
    ///
    /// # Возвращает
    /// `true`, если попытка разрешена; `false`, если необходимо вернуть `429 Too Many Requests`.
    ///
    /// # Роль и связи
    /// Вызывается в `modules/admin/controllers.rs::login` и проверяется в `SEC-4`.
    pub fn check_and_increment(&self, ip: &str) -> bool {
        let now = Instant::now();
        let Ok(mut map) = self.buckets.write() else {
            return false;
        };

        match map.get_mut(ip) {
            Some(bucket) if now <= bucket.reset_at => {
                bucket.attempts = bucket.attempts.saturating_add(1);
                bucket.attempts <= MAX_ADMIN_LOGIN_ATTEMPTS
            }
            _ => {
                map.insert(
                    ip.to_string(),
                    RateBucket {
                        attempts: 1,
                        reset_at: now + ADMIN_RATE_WINDOW,
                    },
                );
                true
            }
        }
    }

    /// Полностью очищает накопленные счётчики rate-limit (используется в автотестах).
    ///
    /// # Как работает
    /// Получает эксклюзивную блокировку на карту и очищает её.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр лимитера.
    ///
    /// # Возвращает
    /// `()`.
    ///
    /// # Роль и связи
    /// Вызывается в интеграционных тестах (`tests/integration_security.rs`).
    pub fn reset(&self) {
        if let Ok(mut map) = self.buckets.write() {
            map.clear();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn throttles_after_ten_attempts() {
        let limiter = AdminRateLimiter::new();
        for _ in 0..MAX_ADMIN_LOGIN_ATTEMPTS {
            assert!(limiter.check_and_increment("127.0.0.99"));
        }
        assert!(!limiter.check_and_increment("127.0.0.99"));
        limiter.reset();
        assert!(limiter.check_and_increment("127.0.0.99"));
    }
}
