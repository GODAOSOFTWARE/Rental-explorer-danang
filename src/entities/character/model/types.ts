import type { AppLanguage } from '@/src/shared/lib/i18n/translations';

export type HairStyleId = 'short' | 'long' | 'bob' | 'cap';
export type AccessoryId = 'none' | 'glasses' | 'tote';

export interface CharacterProfile {
  uid: string;
  displayName: string;
  nationality: string;
  apartmentCode?: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  hairStyle: HairStyleId;
  accessory: AccessoryId;
  language: AppLanguage;
  updatedAt?: string;
}

export interface CharacterDraft {
  displayName: string;
  nationality: string;
  phone: string;
  apartmentCode: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  hairStyle: HairStyleId;
  accessory: AccessoryId;
}

export const SKIN_TONES = ['#F5D0B5', '#E8B894', '#D29B72', '#A97149', '#7C4E31', '#4F301D'];
export const HAIR_COLORS = ['#1E1B18', '#4A3123', '#8B5A2B', '#C9A26B', '#6B2D2D', '#4B5563'];
export const OUTFIT_COLORS = ['#0F52BA', '#9A6B3F', '#1F5E4B', '#334155', '#B45309', '#7C2D12'];

export const DEFAULT_CHARACTER_DRAFT: CharacterDraft = {
  displayName: '',
  nationality: 'Vietnam / Da Nang',
  phone: '',
  apartmentCode: '201',
  skinTone: '#E8B894',
  hairColor: '#1E1B18',
  outfitColor: '#0F52BA',
  hairStyle: 'short',
  accessory: 'none',
};
