//! Сервис модуля Catalog (`backend/src/modules/catalog/services.rs`).
//!
//! Отвечает за формирование публичной витрины доступных объектов аренды.

use serde::Serialize;

/// Публичный DTO-ответ каталога недвижимости.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicCatalogResource {
    /// Список публичных карточек недвижимости.
    pub items: Vec<serde_json::Value>,
    /// Источник данных (`"rust-loco-axum"`).
    pub source: &'static str,
}

/// Бизнес-сервис публичного каталога недвижимости.
#[derive(Debug, Default)]
pub struct CatalogService;

impl CatalogService {
    /// Создаёт экземпляр [`CatalogService`].
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Новый [`CatalogService`].
    ///
    /// # Роль и связи
    /// Хранится в [`crate::app::AppState`].
    pub fn new() -> Self {
        Self
    }

    /// Возвращает публичный каталог объектов аренды для синхронизации с клиентом.
    ///
    /// # Как работает
    /// Собирает [`PublicCatalogResource`] с меткой источника `"rust-loco-axum"`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса.
    ///
    /// # Возвращает
    /// [`PublicCatalogResource`].
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::list_public`].
    pub fn list_public(&self) -> PublicCatalogResource {
        PublicCatalogResource {
            items: Vec::new(),
            source: "rust-loco-axum",
        }
    }
}
