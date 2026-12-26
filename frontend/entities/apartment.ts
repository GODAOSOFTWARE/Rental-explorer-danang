export type ApartmentStatus = 'available' | 'occupied' | 'reserved';
export type RoomCategory = 'studio' | '1br' | '2br' | 'penthouse';

export interface ApartmentLayoutSlot {
  /** Center offset relative to floor center (meters) */
  x: number;
  z: number;
  width: number;
  depth: number;
  balconySide: 'north' | 'south' | 'east' | 'west';
}

export interface ApartmentRecord {
  id: string;
  code: string;
  floor: number;
  title: string;
  category: RoomCategory;
  rooms: number;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  priceMonthlyUsd: number;
  priceMonthlyVnd?: number;
  priceNightlyUsd: number;
  depositUsd: number;
  status: ApartmentStatus;
  viewLabel: string;
  exposure: string;
  maxGuests: number;
  description: string;
  amenities: string[];
  photos: string[];
  videoSummary: string;
  slot: ApartmentLayoutSlot;
  currentTenantId?: string;
}

export class ApartmentEntity {
  readonly data: ApartmentRecord;

  constructor(data: ApartmentRecord) {
    this.data = data;
  }

  get id(): string {
    return this.data.id;
  }

  get statusLabel(): string {
    return this.getStatusLabel('ru');
  }

  getStatusLabel(lang: 'ru' | 'en' | 'vi'): string {
    if (lang === 'vi') {
      switch (this.data.status) {
        case 'available':
          return 'Còn trống';
        case 'reserved':
          return 'Đã giữ chỗ';
        case 'occupied':
          return 'Đang thuê';
      }
    }
    if (lang === 'en') {
      switch (this.data.status) {
        case 'available':
          return 'Available';
        case 'reserved':
          return 'Reserved';
        case 'occupied':
          return 'Occupied';
      }
    }
    switch (this.data.status) {
      case 'available':
        return 'Свободна';
      case 'reserved':
        return 'Бронь';
      case 'occupied':
        return 'Заселена';
    }
  }

  get categoryLabel(): string {
    return this.getCategoryLabel('ru');
  }

  getCategoryLabel(lang: 'ru' | 'en' | 'vi'): string {
    if (lang === 'vi') {
      switch (this.data.category) {
        case 'studio':
          return 'Studio';
        case '1br':
          return '1 phòng ngủ';
        case '2br':
          return '2 phòng ngủ';
        case 'penthouse':
          return 'Penthouse';
      }
    }
    if (lang === 'en') {
      switch (this.data.category) {
        case 'studio':
          return 'Studio';
        case '1br':
          return '1 Bedroom';
        case '2br':
          return '2 Bedrooms';
        case 'penthouse':
          return 'Penthouse';
      }
    }
    switch (this.data.category) {
      case 'studio':
        return 'Студия';
      case '1br':
        return '1 спальня';
      case '2br':
        return '2 спальни';
      case 'penthouse':
        return 'Пентхаус';
    }
  }

  estimateStay(nights: number): { subtotalUsd: number; cleaningUsd: number; discountUsd: number; totalUsd: number } {
    const safeNights = Math.max(0, nights);
    if (safeNights >= 28) {
      const monthlyRate = this.data.priceMonthlyUsd / 30;
      const raw = Math.round(monthlyRate * safeNights);
      const discount = Math.round(raw * 0.08);
      return { subtotalUsd: raw, cleaningUsd: 35, discountUsd: discount, totalUsd: raw - discount + 35 };
    }
    const raw = this.data.priceNightlyUsd * safeNights;
    const discount = safeNights >= 7 ? Math.round(raw * 0.1) : 0;
    return { subtotalUsd: raw, cleaningUsd: safeNights > 0 ? 25 : 0, discountUsd: discount, totalUsd: raw - discount + (safeNights > 0 ? 25 : 0) };
  }
}
