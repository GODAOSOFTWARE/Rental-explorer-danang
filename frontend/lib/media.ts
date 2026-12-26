import type { AppThemeId } from '@engine/types/theme';

export const MEDIA_ASSETS = {
  exterior: '/frontend/assets/images/le_am_exterior_1798025369110.jpg',
  exteriorNight: '/frontend/assets/images/le_am_exterior_night_1798228785834.jpg',
  exteriorWinter: '/frontend/assets/images/le_am_exterior_winter_1798228787702.jpg',
  facadeFront: '/frontend/assets/images/le_am_facade_front_clean_1798028478975.jpg',
  facadeSide: '/frontend/assets/images/le_am_facade_side_clean_1798028479965.jpg',
  roofDeck: '/frontend/assets/images/le_am_roof_deck_1798028481250.jpg',
  studioRiver: '/frontend/assets/images/apt_studio_river_1798025367131.jpg',
  oneBedGarden: '/frontend/assets/images/apt_onebed_garden_1798025370491.jpg',
  twoBedCorner: '/frontend/assets/images/apt_twobed_corner_1798025369297.jpg',
  penthouseSky: '/frontend/assets/images/apt_penthouse_sky_1798025369678.jpg',
  avatarMale: '/frontend/assets/images/avatar_resident_male_1798230412542.jpg',
  avatarFemale: '/frontend/assets/images/avatar_resident_female_1798230411657.jpg',
  sceneSigningF1: '/frontend/assets/images/gta_scene_signing_f1_1798127644524.jpg',
  sceneSigningF2: '/frontend/assets/images/gta_scene_signing_f2_1798127645061.jpg',
  sceneHandover: '/frontend/assets/images/gta_scene_handover_1798127645695.jpg',
  sceneMeters: '/frontend/assets/images/gta_scene_meters_1798127646261.jpg',
  sceneSupport: '/frontend/assets/images/gta_scene_support_1798127647314.jpg',
} as const;

export function getThemeExteriorImage(theme: AppThemeId): string {
  if (theme === 'newyear') return MEDIA_ASSETS.exteriorWinter;
  if (theme === 'night' || theme === 'premium') return MEDIA_ASSETS.exteriorNight;
  return MEDIA_ASSETS.exterior;
}

export function getGenderAvatarImage(gender?: 'male' | 'female'): string {
  return gender === 'female' ? MEDIA_ASSETS.avatarFemale : MEDIA_ASSETS.avatarMale;
}
