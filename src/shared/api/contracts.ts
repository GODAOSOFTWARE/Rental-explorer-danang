/**
 * Shared TypeScript API contracts mirroring:
 *  - Rust backend (`backend-rust/src/models/domain.rs`)
 *  - Firestore blueprint (`firebase-blueprint.json`)
 *
 * UI components and Three.js engine classes depend ONLY on these DTOs
 * (never directly on raw fetch responses or Firestore internals).
 */

export type BaseUserRole = 'user' | 'admin';
export type EmployeeRole = 'owner' | 'representative' | 'support';
export type EmployeeScope = 'all' | 'buildings' | 'apartments' | 'tickets';
export type NoiseLevel = 'quiet' | 'moderate' | 'construction_nearby';
export type WorldSceneId = 'le_am_street' | 'building_cutaway' | 'interior_tour';

export interface CompanyDto {
  id: string;
  name: string;
  legalName: string;
  taxCode: string;
  ownerId: string;
  city: string;
  verified: boolean;
  status: string;
}

export interface OwnerDto {
  id: string;
  companyId: string;
  fullName: string;
  roleLabel: string;
  languages: string[];
  contactTelegram: string;
  contactPhone: string;
  verified: boolean;
  buildingIds: string[];
  apartmentsCount: number;
}

export interface BuildingDto {
  id: string;
  aliases?: string[];
  companyId: string;
  ownerId?: string;
  name: string;
  address: string;
  district: string;
  city: string;
  floorsCount: number;
  unitsCount: number;
  yearBuilt: number;
  lat: number;
  lng: number;
  modelUrl?: string;
  status: 'active' | 'maintenance' | 'draft';
}

export interface ApartmentDto {
  id: string;
  buildingId: string;
  companyId?: string;
  ownerId?: string;
  code: string;
  floor: number;
  title: string;
  category: 'studio' | '1br' | '2br' | 'penthouse';
  rooms?: number;
  bedrooms?: number;
  bathrooms?: number;
  areaSqm: number;
  priceMonthlyVnd: number;
  priceMonthlyUsd: number;
  priceNightlyUsd: number;
  depositUsd: number;
  electricRateVnd: number;
  waterRateVnd: number;
  wifiMbps: number;
  noiseLevel: NoiseLevel;
  status: 'available' | 'reserved' | 'occupied';
  stayTypes?: Array<'daily' | 'monthly' | 'long_term'>;
  maxGuests: number;
  exposure?: string;
  verifiedAt: string;
  viewLabel: string;
  amenities?: string[];
}

export interface PortfolioSummaryDto {
  totalUnits: number;
  availableUnits: number;
  reservedUnits: number;
  occupiedUnits: number;
  minMonthlyUsd: number;
  maxMonthlyUsd: number;
  minNightlyUsd: number;
}

export interface BuildingApartmentsResponseDto {
  company: CompanyDto | null;
  owner: OwnerDto | null;
  building: BuildingDto;
  summary: PortfolioSummaryDto;
  apartments: ApartmentDto[];
}

export interface OwnerPortfolioResponseDto {
  owner: OwnerDto;
  company: CompanyDto | null;
  buildings: BuildingDto[];
  summary: PortfolioSummaryDto;
  apartments: ApartmentDto[];
}

export interface PublicCatalogResponseDto {
  ownershipChain: string[];
  companies: CompanyDto[];
  owners: OwnerDto[];
  buildings: BuildingDto[];
  summary: PortfolioSummaryDto;
  apartments: ApartmentDto[];
}

export interface ContractDto {
  ownerUid: string;
  companyId: string;
  apartmentId: string;
  languagePair: 'vi-ru' | 'vi-en';
  depositTerms: string;
  noticeDays: number;
  status: 'draft' | 'signed' | 'archived';
  createdAt: string;
}

export interface MeterReadingDto {
  ownerUid: string;
  apartmentId: string;
  apartmentCode: string;
  kind: 'checkin' | 'monthly' | 'checkout';
  electricKwh: number;
  waterM3: number;
  note?: string;
  recordedAt: string;
}

export interface WorldPlayerDto {
  uid: string;
  displayName: string;
  scene: WorldSceneId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  updatedAtMs: number;
}

export type WorldWsOutgoing =
  | { type: 'join'; uid: string; display_name: string; scene: WorldSceneId }
  | { type: 'move'; uid: string; scene: WorldSceneId; x: number; y: number; z: number; yaw: number }
  | { type: 'ping' };

export type WorldWsIncoming =
  | { type: 'snapshot'; players: WorldPlayerDto[] }
  | { type: 'player_moved'; player: WorldPlayerDto }
  | { type: 'player_left'; uid: string }
  | { type: 'pong' };

export interface SchemaCollectionInfo {
  name: string;
  path: string;
  access: string;
  purpose: string;
}

export interface SchemaMetaDto {
  backend: string;
  ownershipChain?: string[];
  database: string;
  realtimeEndpoint: string;
  openApiSpec?: string;
  collections: SchemaCollectionInfo[];
}
