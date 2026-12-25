import type { ApartmentRecord, ApartmentStatus } from '@/src/entities/apartment/model/types';

export interface ApartmentFilterCriteria {
  floor: number | 'all';
  status: ApartmentStatus | 'all';
  rooms: number | 'all';
}

export function filterApartments(
  apartments: ApartmentRecord[],
  criteria: ApartmentFilterCriteria,
): ApartmentRecord[] {
  return apartments.filter((apt) => {
    if (criteria.floor !== 'all' && apt.floor !== criteria.floor) return false;
    if (criteria.status !== 'all' && apt.status !== criteria.status) return false;
    if (criteria.rooms !== 'all') {
      if (criteria.rooms === 3 ? apt.rooms < 3 : apt.rooms !== criteria.rooms) return false;
    }
    return true;
  });
}

export function getPriceBounds(apartments: ApartmentRecord[]): { minUsd: number; maxUsd: number } {
  if (apartments.length === 0) return { minUsd: 0, maxUsd: 0 };
  let minUsd = apartments[0].priceMonthlyUsd;
  let maxUsd = apartments[0].priceMonthlyUsd;
  for (const apt of apartments) {
    if (apt.priceMonthlyUsd < minUsd) minUsd = apt.priceMonthlyUsd;
    if (apt.priceMonthlyUsd > maxUsd) maxUsd = apt.priceMonthlyUsd;
  }
  return { minUsd, maxUsd };
}
