/**
 * @module widgets/satellite-map/mapBiomeTextures
 * @layer Frontend Map Widget (Engine Facade Re-export)
 * @responsibility Тонкий фасад обратной совместимости: реэкспортирует все 12 GTA-биомов,
 * фабрику процедурных текстур `BiomeTextureFactory` и дефолты из `src/engine/`.
 */

import type * as maplibregl from 'maplibre-gl';
import {
  BIOME_TEX_BUILDING_ROOF,
  BIOME_TEX_CONCRETE_SLAB,
  BIOME_TEX_FOREST_CANOPY,
  BIOME_TEX_GRASS_PARK,
  BIOME_TEX_MOUNTAIN_ROCK,
  BIOME_TEX_ROAD_ASPHALT,
  BIOME_TEX_ROAD_SECONDARY,
  BIOME_TEX_ROAD_WALKWAY,
  BIOME_TEX_RUNWAY_CONCRETE,
  BIOME_TEX_SAND_BEACH,
  BIOME_TEX_SIDEWALK_TILE,
  BIOME_TEX_VEGETATION_PALM,
  BIOME_TEX_WATER_RIVER,
  BiomeTextureFactory,
  DEFAULT_MAP_BIOMES,
  GTA_POI_SPRITES,
  registerMapBiomeTextures as registerEngineBiomeTextures,
} from '@/src/engine/biomes/BiomeTextureFactory';
import type { MapBiomesState } from '@/src/engine/types/world';

export {
  BIOME_TEX_BUILDING_ROOF,
  BIOME_TEX_CONCRETE_SLAB,
  BIOME_TEX_FOREST_CANOPY,
  BIOME_TEX_GRASS_PARK,
  BIOME_TEX_MOUNTAIN_ROCK,
  BIOME_TEX_ROAD_ASPHALT,
  BIOME_TEX_ROAD_SECONDARY,
  BIOME_TEX_ROAD_WALKWAY,
  BIOME_TEX_RUNWAY_CONCRETE,
  BIOME_TEX_SAND_BEACH,
  BIOME_TEX_SIDEWALK_TILE,
  BIOME_TEX_VEGETATION_PALM,
  BIOME_TEX_WATER_RIVER,
  BiomeTextureFactory,
  DEFAULT_MAP_BIOMES,
  GTA_POI_SPRITES,
};

export type { MapBiomesState };

export function registerMapBiomeTextures(map: maplibregl.Map): void {
  registerEngineBiomeTextures(map);
}
