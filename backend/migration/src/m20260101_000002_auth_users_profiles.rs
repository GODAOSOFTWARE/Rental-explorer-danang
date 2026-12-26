//! Миграция №2: таблицы `users` и `user_profiles` (`backend/migration/src/m20260101_000002_auth_users_profiles.rs`).
//!
//! Хранит учётные записи пользователей (с ролями RBAC и Argon2id-хэшами для админов) и валидируемые профили.

use sea_orm_migration::prelude::*;

/// Миграция создания таблиц `users` и `user_profiles`.
#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    /// Создаёт таблицы `users` и `user_profiles` со связью по внешнему ключу `user_uid`.
    ///
    /// # Аргументы
    /// - `manager` — менеджер схемы SeaORM.
    ///
    /// # Возвращает
    /// `Result<(), DbErr>`.
    ///
    /// # Роль и связи
    /// Связана с модулями `modules/auth` и `modules/admin`.
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(Users::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(Users::Uid).string().not_null().primary_key())
                    .col(ColumnDef::new(Users::Provider).string().not_null())
                    .col(ColumnDef::new(Users::Email).string().unique_key())
                    .col(ColumnDef::new(Users::DisplayName).string().not_null())
                    .col(ColumnDef::new(Users::Role).string().not_null().default("user"))
                    .col(ColumnDef::new(Users::PasswordHash).string())
                    .col(
                        ColumnDef::new(Users::CreatedAt)
                            .timestamp_with_time_zone()
                            .not_null()
                            .default(Expr::current_timestamp()),
                    )
                    .to_owned(),
            )
            .await?;

        manager
            .create_table(
                Table::create()
                    .table(UserProfiles::Table)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(UserProfiles::UserUid)
                            .string()
                            .not_null()
                            .primary_key(),
                    )
                    .col(ColumnDef::new(UserProfiles::Phone).string_len(64))
                    .col(ColumnDef::new(UserProfiles::City).string_len(128))
                    .col(ColumnDef::new(UserProfiles::VisaType).string_len(64))
                    .col(ColumnDef::new(UserProfiles::Telegram).string_len(128))
                    .col(
                        ColumnDef::new(UserProfiles::PreferredCurrency)
                            .string_len(8)
                            .not_null()
                            .default("USD"),
                    )
                    .col(ColumnDef::new(UserProfiles::Note).string_len(500))
                    .foreign_key(
                        ForeignKey::create()
                            .name("fk_user_profiles_user_uid")
                            .from(UserProfiles::Table, UserProfiles::UserUid)
                            .to(Users::Table, Users::Uid)
                            .on_delete(ForeignKeyAction::Cascade),
                    )
                    .to_owned(),
            )
            .await
    }

    /// Откатывает миграцию, удаляя `user_profiles` и `users`.
    ///
    /// # Аргументы
    /// - `manager` — менеджер схемы SeaORM.
    ///
    /// # Возвращает
    /// `Result<(), DbErr>`.
    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(UserProfiles::Table).if_exists().to_owned())
            .await?;
        manager
            .drop_table(Table::drop().table(Users::Table).if_exists().to_owned())
            .await
    }
}

/// Столбцы таблицы `users`.
#[derive(DeriveIden)]
enum Users {
    Table,
    Uid,
    Provider,
    Email,
    DisplayName,
    Role,
    PasswordHash,
    CreatedAt,
}

/// Столбцы таблицы `user_profiles`.
#[derive(DeriveIden)]
enum UserProfiles {
    Table,
    UserUid,
    Phone,
    City,
    VisaType,
    Telegram,
    PreferredCurrency,
    Note,
}
