import type { AppThemeId } from '@/src/app/providers/ThemeProvider';

export const MEDIA_ASSETS = {
  exterior: '/src/assets/images/le_am_exterior_1798025369110.jpg',
  exteriorNight: '/src/assets/images/le_am_exterior_night_1798228785834.jpg',
  exteriorWinter: '/src/assets/images/le_am_exterior_winter_1798228787702.jpg',
  facadeFront: '/src/assets/images/le_am_facade_front_clean_1798028478975.jpg',
  facadeSide: '/src/assets/images/le_am_facade_side_clean_1798028479965.jpg',
  roofDeck: '/src/assets/images/le_am_roof_deck_1798028481250.jpg',
  studioRiver: '/src/assets/images/apt_studio_river_1798025367131.jpg',
  oneBedGarden: '/src/assets/images/apt_onebed_garden_1798025370491.jpg',
  twoBedCorner: '/src/assets/images/apt_twobed_corner_1798025369297.jpg',
  penthouseSky: '/src/assets/images/apt_penthouse_sky_1798025369678.jpg',
  avatarMale: '/src/assets/images/avatar_resident_male_1798230412542.jpg',
  avatarFemale: '/src/assets/images/avatar_resident_female_1798230411657.jpg',
} as const;

export function getThemeExteriorImage(theme: AppThemeId): string {
  if (theme === 'newyear') return MEDIA_ASSETS.exteriorWinter;
  if (theme === 'night' || theme === 'premium') return MEDIA_ASSETS.exteriorNight;
  return MEDIA_ASSETS.exterior;
}

export function getGenderAvatarImage(gender?: 'male' | 'female'): string {
  return gender === 'female' ? MEDIA_ASSETS.avatarFemale : MEDIA_ASSETS.avatarMale;
}
