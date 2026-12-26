//! Миграция №1: таблица `engine_biomes` (`backend/migration/src/m20260101_000001_engine_biomes.rs`).
//!
//! Хранит 12 GTA-биомов 3D-карты Дананга (цвета, текстуры, пороги зума, локализация RU/EN/VI).

use sea_orm_migration::prelude::*;

/// Миграция создания таблицы `engine_biomes`.
#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    /// Создаёт таблицу `engine_biomes` и уникальный индекс по `key`.
    ///
    /// # Аргументы
    /// - `manager` — менеджер схемы SeaORM.
    ///
    /// # Возвращает
    /// `Result<(), DbErr>`.
    ///
    /// # Роль и связи
    /// Соответствует контракту `modules/engine/resources.rs::BiomeItemDto`.
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(EngineBiomes::Table)
                    .if_not_exists()
                    .col(ColumnDef::new(EngineBiomes::Id).string().not_null().primary_key())
                    .col(ColumnDef::new(EngineBiomes::Key).string().not_null().unique_key())
                    .col(ColumnDef::new(EngineBiomes::LayerGroup).string().not_null())
                    .col(ColumnDef::new(EngineBiomes::TextureId).string().not_null())
                    .col(ColumnDef::new(EngineBiomes::TextureKind).string().not_null())
                    .col(ColumnDef::new(EngineBiomes::TitleRu).string().not_null())
                    .col(ColumnDef::new(EngineBiomes::TitleEn).string().not_null())
                    .col(ColumnDef::new(EngineBiomes::TitleVi).string().not_null())
                    .col(ColumnDef::new(EngineBiomes::BaseHex).string_len(16).not_null())
                    .col(ColumnDef::new(EngineBiomes::AccentHex).string_len(16).not_null())
                    .col(ColumnDef::new(EngineBiomes::MinZoom).double().not_null())
                    .col(ColumnDef::new(EngineBiomes::MaxOpacity).double().not_null())
                    .col(ColumnDef::new(EngineBiomes::DefaultEnabled).boolean().not_null().default(true))
                    .col(ColumnDef::new(EngineBiomes::SortOrder).small_integer().not_null())
                    .to_owned(),
            )
            .await
    }

    /// Откатывает миграцию, удаляя таблицу `engine_biomes`.
    ///
    /// # Аргументы
    /// - `manager` — менеджер схемы SeaORM.
    ///
    /// # Возвращает
    /// `Result<(), DbErr>`.
    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(EngineBiomes::Table).if_exists().to_owned())
            .await
    }
}

/// Идентификаторы столбцов таблицы `engine_biomes`.
#[derive(DeriveIden)]
enum EngineBiomes {
    Table,
    Id,
    Key,
    LayerGroup,
    TextureId,
    TextureKind,
    TitleRu,
    TitleEn,
    TitleVi,
    BaseHex,
    AccentHex,
    MinZoom,
    MaxOpacity,
    DefaultEnabled,
    SortOrder,
}
