//! CLI-точка входа мигратора SeaORM (`backend/migration/src/main.rs`).
//!
//! Команды: `up`, `down`, `fresh`, `refresh`, `reset`, `status`.

use sea_orm_migration::prelude::*;

/// Запускает стандартный CLI `sea_orm_migration` для [`haviland_migration::Migrator`].
///
/// # Как работает
/// Читает `DATABASE_URL` из переменных окружения и выполняет запрошенную команду миграции.
///
/// # Аргументы
/// Нет (аргументы передаются через CLI).
///
/// # Возвращает
/// `()`.
///
/// # Роль и связи
/// Аналог `php artisan migrate` / `cargo loco db migrate`.
#[tokio::main]
async fn main() {
    cli::run_cli(haviland_migration::Migrator).await;
}
