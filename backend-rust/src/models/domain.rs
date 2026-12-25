#![allow(dead_code)]
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum BaseUserRole {
    User,
    Admin,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum EmployeeRole {
    Owner,
    Representative,
    Support,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum EmployeeScope {
    All,
    Buildings,
    Apartments,
    Tickets,
}

/// Legal entity (юрлицо), which owns or manages buildings and apartments via an Owner.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompanyPublicDto {
    pub id: String,
    pub name: String,
    pub legal_name: String,
    pub tax_code: String,
    pub owner_id: String,
    pub city: String,
    pub verified: bool,
    pub status: String,
}

/// Verified property owner (владелец) or official company representative.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OwnerPublicDto {
    pub id: String,
    pub company_id: String,
    pub full_name: String,
    pub role_label: String,
    pub languages: Vec<String>,
    pub contact_telegram: String,
    pub contact_phone: String,
    pub verified: bool,
    pub building_ids: Vec<String>,
    pub apartments_count: usize,
}

/// Building entity (дом) belonging to a Company & Owner.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BuildingPublicDto {
    pub id: String,
    pub aliases: Vec<String>,
    pub company_id: String,
    pub owner_id: String,
    pub name: String,
    pub address: String,
    pub district: String,
    pub city: String,
    pub floors_count: u32,
    pub units_count: u32,
    pub year_built: u32,
    pub lat: f64,
    pub lng: f64,
    pub model_url: String,
    pub status: String,
}

/// Apartment unit (квартира) belonging to a Building and directly owned by an Owner.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApartmentCatalogDto {
    pub id: String,
    pub building_id: String,
    pub company_id: String,
    pub owner_id: String,
    pub code: String,
    pub floor: u32,
    pub title: String,
    pub category: String,
    pub rooms: u32,
    pub bedrooms: u32,
    pub bathrooms: u32,
    pub area_sqm: u32,
    pub price_monthly_vnd: u64,
    pub price_monthly_usd: u64,
    pub price_nightly_usd: u64,
    pub deposit_usd: u64,
    pub electric_rate_vnd: u64,
    pub water_rate_vnd: u64,
    pub wifi_mbps: u32,
    pub noise_level: String,
    pub status: String,
    pub stay_types: Vec<String>,
    pub max_guests: u32,
    pub exposure: String,
    pub verified_at: String,
    pub view_label: String,
    pub amenities: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PortfolioSummary {
    pub total_units: usize,
    pub available_units: usize,
    pub reserved_units: usize,
    pub occupied_units: usize,
    pub min_monthly_usd: u64,
    pub max_monthly_usd: u64,
    pub min_nightly_usd: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BuildingApartmentsResponse {
    pub company: Option<CompanyPublicDto>,
    pub owner: Option<OwnerPublicDto>,
    pub building: BuildingPublicDto,
    pub summary: PortfolioSummary,
    pub apartments: Vec<ApartmentCatalogDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OwnerPortfolioResponse {
    pub owner: OwnerPublicDto,
    pub company: Option<CompanyPublicDto>,
    pub buildings: Vec<BuildingPublicDto>,
    pub summary: PortfolioSummary,
    pub apartments: Vec<ApartmentCatalogDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldPlayerState {
    pub uid: String,
    pub display_name: String,
    pub scene: String,
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub yaw: f64,
    pub updated_at_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum WorldClientIntent {
    Join {
        uid: String,
        display_name: String,
        scene: String,
    },
    Move {
        uid: String,
        scene: String,
        x: f64,
        y: f64,
        z: f64,
        yaw: f64,
    },
    Ping,
}
