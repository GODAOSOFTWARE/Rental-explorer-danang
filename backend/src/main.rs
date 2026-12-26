//! CLI-точка входа Rust-фреймворка `haviland-backend` (`backend/src/main.rs`).
//!
//! # Команды (аналог Laravel Artisan / Loco.rs CLI)
//! - `haviland-backend start` — запуск HTTP-сервера Axum 0.8 + Tower-HTTP;
//! - `haviland-backend doctor` — диагностика окружения, конфигурации и правил безопасности;
//! - `haviland-backend routes` — печать реестра всех зарегистрированных REST API маршрутов;
//! - `haviland-backend task <name>` — запуск фоновой/сервисной задачи (`seed_biomes`).

#![forbid(unsafe_code)]

use clap::{Parser, Subcommand};
use haviland_backend::app::{AppHooks, HavilandApp};
use haviland_backend::config::env::AppConfig;
use haviland_backend::tasks;
use std::process::ExitCode;
use tracing_subscriber::EnvFilter;

/// Аргументы командной строки Rust-бэкенда.
#[derive(Debug, Parser)]
#[command(
    name = "haviland-backend",
    version,
    about = "HAVILAND · Lê Am Residence — Pure Rust Modular MVC Backend (Loco-style + Axum 0.8)"
)]
struct Cli {
    /// Выполняемая команда фреймворка (по умолчанию `start`).
    #[command(subcommand)]
    command: Option<Commands>,
}

/// Поддерживаемые команды управления сервером и задачами.
#[derive(Debug, Subcommand)]
enum Commands {
    /// Запускает HTTP-сервер API и (в production) раздачу статического SPA из `dist/`.
    Start,
    /// Проверяет переменные окружения, профили безопасности и целостность 12 биомов.
    Doctor,
    /// Выводит таблицу всех зарегистрированных HTTP-маршрутов `/api/*`.
    Routes,
    /// Выполняет именованную CLI-задачу фреймворка (например, `seed_biomes`).
    Task {
        /// Имя задачи (`seed_biomes` или `doctor`).
        name: String,
    },
}

/// Инициализирует структурное логирование `tracing` с учётом `RUST_LOG`.
///
/// # Как работает
/// Читает переменную `RUST_LOG` (если не задана — ставит `haviland_backend=info,tower_http=info`)
/// и регистрирует глобальный подписчик `tracing_subscriber`.
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// `()` — побочный эффект инициализации логгера.
///
/// # Роль и связи
/// Вызывается первым шагом в [`main`] перед выполнением любой CLI-команды.
fn init_tracing() {
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("haviland_backend=info,tower_http=info"));
    let _ = tracing_subscriber::fmt().with_env_filter(filter).try_init();
}

/// Главная асинхронная точка входа бинарника `haviland-backend`.
///
/// # Как работает
/// 1. Подгружает локальный `.env` через `dotenvy::dotenv()` (если файл есть).
/// 2. Инициализирует `tracing`, парсит CLI-аргументы и загружает [`AppConfig`].
/// 3. Запускает выбранную команду (`Start`, `Doctor`, `Routes`, `Task`).
///
/// # Аргументы
/// Нет (аргументы читаются из `std::env::args`).
///
/// # Возвращает
/// [`ExitCode::SUCCESS`] при штатном завершении или [`ExitCode::FAILURE`] при критической ошибке.
///
/// # Роль и связи
/// Связывает CLI-интерфейс с [`HavilandApp`] (`src/app.rs`) и модулем задач [`tasks`].
#[tokio::main]
async fn main() -> ExitCode {
    let _ = dotenvy::dotenv();
    init_tracing();

    let cli = Cli::parse();
    let config = AppConfig::from_env();

    let result = match cli.command.unwrap_or(Commands::Start) {
        Commands::Start => HavilandApp::serve(config).await,
        Commands::Doctor => tasks::doctor::run(&config),
        Commands::Routes => {
            for route in HavilandApp::route_table() {
                println!("{route}");
            }
            Ok(())
        }
        Commands::Task { name } => tasks::run_task(&name, &config),
    };

    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            tracing::error!(error = %err, "Критическая ошибка запуска haviland-backend");
            ExitCode::FAILURE
        }
    }
}
