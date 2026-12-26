//! Реестр SeaORM-миграций базы данных (`backend/migration/src/lib.rs`).
//!
//! # Назначение
//! Объединяет все последовательные миграции схемы PostgreSQL (`up` / `down`),
//! управляемые через CLI (`cargo run --manifest-path migration/Cargo.toml -- up|down|status`).

pub use sea_orm_migration::prelude::*;

mod m20260101_000001_engine_biomes;
mod m20260101_000002_auth_users_profiles;

/// Главная структура мигратора SeaORM.
pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    /// Возвращает упорядоченный список всех миграций БД проекта.
    ///
    /// # Как работает
    /// SeaORM применяет миграции строго в порядке этого вектора и отслеживает выполненные
    /// в служебной таблице `seaql_migrations`.
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// `Vec<Box<dyn MigrationTrait>>` — список миграций.
    ///
    /// # Роль и связи
    /// Используется в `migration/src/main.rs`.
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(m20260101_000001_engine_biomes::Migration),
            Box::new(m20260101_000002_auth_users_profiles::Migration),
        ]
    }
}
