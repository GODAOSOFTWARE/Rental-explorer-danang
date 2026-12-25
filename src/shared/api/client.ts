/**
 * Typed REST API client (`src/shared/api/client.ts`).
 * Single place to swap transport (fetch / axios / gRPC-web) or base URL.
 */

import type {
  ApartmentDto,
  BuildingApartmentsResponseDto,
  BuildingDto,
  CompanyDto,
  OwnerPortfolioResponseDto,
  PublicCatalogResponseDto,
  SchemaMetaDto,
  WorldPlayerDto,
} from './contracts';

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${url}`);
  }
  return (await res.json()) as T;
}

function buildQuery(params?: Record<string, string | undefined>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v.trim() && v !== 'all') {
      search.set(k, v.trim());
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export function fetchHealth(): Promise<{ ok: boolean; runtime: string; architecture?: string; version: string }> {
  return getJson('/api/health');
}

export function fetchSchemaMeta(): Promise<SchemaMetaDto> {
  return getJson('/api/schema');
}

export function fetchOpenApiSpec(): Promise<Record<string, unknown>> {
  return getJson('/api/openapi.json');
}

export function fetchPublicCatalog(filters?: {
  companyId?: string;
  ownerId?: string;
  buildingId?: string;
  category?: string;
  status?: string;
  stayType?: string;
}): Promise<PublicCatalogResponseDto> {
  return getJson(`/api/v1/public/catalog${buildQuery(filters)}`);
}

export function fetchPublicCompanies(): Promise<{ data: CompanyDto[] }> {
  return getJson('/api/v1/public/companies');
}

export function fetchBuildingApartments(
  buildingId: string,
  filters?: { category?: string; status?: string; stayType?: string },
): Promise<BuildingApartmentsResponseDto> {
  return getJson(`/api/v1/public/buildings/${encodeURIComponent(buildingId)}/apartments${buildQuery(filters)}`);
}

export function fetchOwnerPortfolio(ownerId: string): Promise<OwnerPortfolioResponseDto> {
  return getJson(`/api/v1/public/owners/${encodeURIComponent(ownerId)}/portfolio`);
}

export function fetchBuildings(): Promise<{ data: BuildingDto[] }> {
  return getJson('/api/buildings');
}

export function fetchApartments(filters?: { buildingId?: string }): Promise<{ data: ApartmentDto[] }> {
  return getJson(`/api/apartments${buildQuery(filters)}`);
}

export function fetchWorldPlayers(): Promise<{ data: WorldPlayerDto[] }> {
  return getJson('/api/world/players');
}

export function fetchEngineConfig(): Promise<import('@/src/engine/types/world').WorldEngineConfigDto> {
  return getJson('/api/v1/engine/config');
}

export function fetchEngineBiomes(): Promise<{
  count: number;
  data: import('@/src/engine/types/world').BiomeTableRow[];
}> {
  return getJson('/api/v1/engine/biomes');
}

export function fetchEngineZones(): Promise<{
  count: number;
  data: import('@/src/engine/types/world').DistrictZoneTableRow[];
}> {
  return getJson('/api/v1/engine/zones');
}
