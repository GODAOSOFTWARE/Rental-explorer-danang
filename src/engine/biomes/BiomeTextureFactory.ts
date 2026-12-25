/**
 * @module engine/biomes/BiomeTextureFactory
 * @layer Game & World Engine (Procedural Material & GTA Icon Sprite Synthesis)
 * @responsibility Синтезирует бесшовные 2D/3D-текстуры биомов и иконки городских объектов GTA-стиля
 * в оперативной памяти (Canvas 2D -> MapLibre ImageData) и регистрирует их в `maplibregl.Map`.
 */

import type * as maplibregl from 'maplibre-gl';
import type { BiomeTextureKind, MapBiomesState } from '@/src/engine/types/world';

export const BIOME_TEX_ROAD_ASPHALT = 'biome-road-asphalt';
export const BIOME_TEX_ROAD_SECONDARY = 'biome-road-secondary';
export const BIOME_TEX_ROAD_WALKWAY = 'biome-road-walkway';
export const BIOME_TEX_SIDEWALK_TILE = 'biome-sidewalk-tile';
export const BIOME_TEX_CONCRETE_SLAB = 'biome-concrete-slab';
export const BIOME_TEX_RUNWAY_CONCRETE = 'biome-runway-concrete';
export const BIOME_TEX_GRASS_PARK = 'biome-grass-park';
export const BIOME_TEX_FOREST_CANOPY = 'biome-forest-canopy';
export const BIOME_TEX_MOUNTAIN_ROCK = 'biome-mountain-rock';
export const BIOME_TEX_VEGETATION_PALM = 'biome-vegetation-palm';
export const BIOME_TEX_SAND_BEACH = 'biome-sand-beach';
export const BIOME_TEX_WATER_RIVER = 'biome-water-river';
export const BIOME_TEX_BUILDING_ROOF = 'biome-building-roof';

export const GTA_POI_SPRITES = {
  hospital: 'gta-poi-hospital',
  supermarket: 'gta-poi-supermarket',
  shop: 'gta-poi-shop',
  restaurant: 'gta-poi-restaurant',
  cafe: 'gta-poi-cafe',
  port: 'gta-poi-port',
  mountain: 'gta-poi-mountain',
  landmark: 'gta-poi-landmark',
} as const;

/** Все 12 GTA-биомов включены по умолчанию, чтобы карта сразу открывалась живым миром Дананга. */
export const DEFAULT_MAP_BIOMES: MapBiomesState = {
  roadsAsphalt: true,
  secondaryRoads: true,
  blocksSidewalk: true,
  concreteIndustrial: true,
  parksGrass: true,
  forestCanopy: true,
  mountainsTerrain: true,
  sandBeach: true,
  waterRiver: true,
  buildingsMaterial: true,
  streetPropsLighting: true,
  cityPoiBiomes: true,
};

function makeSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function renderCanvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  return ctx.getImageData(0, 0, size, size);
}

/** 1. Асфальт магистралей и главных проспектов (198 Lê Ấm style) */
function createAsphaltImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#4B5058';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19801);
    for (let i = 0; i < 1800; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      const v = 56 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, rand() > 0.7 ? 2 : 1, 1);
    }
    ctx.fillStyle = 'rgba(22, 26, 32, 0.22)';
    ctx.fillRect(0, 26, s, 14);
    ctx.fillRect(0, 88, s, 14);
    ctx.strokeStyle = 'rgba(28, 32, 38, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, 18);
    ctx.lineTo(38, 34);
    ctx.lineTo(52, 29);
    ctx.moveTo(76, 84);
    ctx.lineTo(106, 98);
    ctx.stroke();
  });
}

/** 2. Второстепенные и жилые дороги (светло-серый бетонный асфальт переулков Дананга) */
function createSecondaryRoadImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#6A717B';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19811);
    for (let i = 0; i < 1500; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      const v = 90 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.strokeStyle = 'rgba(62, 68, 76, 0.26)';
    ctx.lineWidth = 1;
    for (let i = 0; i < s; i += 32) {
      ctx.beginPath();
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(s, i + 0.5);
      ctx.stroke();
    }
  });
}

/** 3. Пешеходные дорожки, велодорожки и парковые аллеи (тёплая брусчатка) */
function createWalkwayImageData(): ImageData {
  return renderCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#B8A895';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19812);
    const cell = 16;
    for (let gy = 0; gy < s; gy += cell) {
      const offset = (gy / cell) % 2 === 0 ? 0 : cell / 2;
      for (let gx = -cell; gx < s + cell; gx += cell) {
        const shade = 166 + Math.floor(rand() * 24);
        ctx.fillStyle = `rgb(${shade + 12},${shade + 2},${shade - 12})`;
        ctx.fillRect(gx + offset + 1, gy + 1, cell - 2, cell - 2);
      }
    }
  });
}

/** 4. Тротуарная плитка кварталов (светлый тёплый бетон) */
function createSidewalkTileImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#C7C2B8';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19802);
    const cell = 16;
    for (let gy = 0; gy < s; gy += cell) {
      for (let gx = 0; gx < s; gx += cell) {
        const shade = 186 + Math.floor(rand() * 20);
        ctx.fillStyle = `rgb(${shade + 4},${shade + 1},${shade - 6})`;
        ctx.fillRect(gx + 1, gy + 1, cell - 2, cell - 2);
      }
    }
    ctx.strokeStyle = 'rgba(72, 76, 82, 0.34)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= s; i += cell) {
      ctx.beginPath();
      ctx.moveTo(i + 0.5, 0);
      ctx.lineTo(i + 0.5, s);
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(s, i + 0.5);
      ctx.stroke();
    }
  });
}

/** 5. Архитектурные бетонные плиты промзон, порта и перронов */
function createConcreteSlabImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#A8AEB6';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19806);
    const slab = 32;
    for (let gy = 0; gy < s; gy += slab) {
      for (let gx = 0; gx < s; gx += slab) {
        const base = 156 + Math.floor(rand() * 18);
        ctx.fillStyle = `rgb(${base},${base + 3},${base + 6})`;
        ctx.fillRect(gx + 1, gy + 1, slab - 2, slab - 2);
      }
    }
    for (let i = 0; i < 1200; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      const v = 132 + Math.floor(rand() * 48);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.48)`;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.strokeStyle = 'rgba(58, 64, 72, 0.42)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= s; i += slab) {
      ctx.beginPath();
      ctx.moveTo(i + 0.5, 0);
      ctx.lineTo(i + 0.5, s);
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(s, i + 0.5);
      ctx.stroke();
    }
  });
}

/** 6. Аэродромный бетон ВПП (жёсткие аэродромные плиты с тёмными следами шасси и швами) */
function createRunwayConcreteImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#737982';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19816);
    const slab = 16;
    for (let gy = 0; gy < s; gy += slab) {
      for (let gx = 0; gx < s; gx += slab) {
        const v = 108 + Math.floor(rand() * 14);
        ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
        ctx.fillRect(gx + 1, gy + 1, slab - 1, slab - 1);
      }
    }
    // Лёгкие продольные следы резины шасси по центру плит
    for (let i = 0; i < 650; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      ctx.fillStyle = rand() > 0.5 ? 'rgba(34, 38, 44, 0.25)' : 'rgba(182, 188, 196, 0.22)';
      ctx.fillRect(x, y, 1, 3);
    }
    // Температурные битумные швы аэродромных плит ПАГ-18
    ctx.strokeStyle = 'rgba(38, 42, 48, 0.48)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= s; i += slab) {
      ctx.beginPath();
      ctx.moveTo(i + 0.5, 0);
      ctx.lineTo(i + 0.5, s);
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(s, i + 0.5);
      ctx.stroke();
    }
  });
}

/** 7. Парки и ухоженная тропическая растительность */
function createGrassParkImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#4B8249';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19803);
    for (let i = 0; i < 2400; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      const r = 54 + Math.floor(rand() * 44);
      const g = 106 + Math.floor(rand() * 56);
      const b = 50 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, rand() > 0.5 ? 2 : 1);
    }
    // Небольшие кроны парковых деревьев и пальм
    for (let i = 0; i < 16; i++) {
      const cx = rand() * s;
      const cy = rand() * s;
      const rad = 4 + rand() * 5;
      ctx.fillStyle = 'rgba(26, 68, 34, 0.45)';
      ctx.beginPath();
      ctx.arc(cx + 1.5, cy + 1.5, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(98, 168, 86, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.82, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** 8. Тропический лес и густые джунгли Sơn Trà */
function createForestCanopyImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#244A30';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19807);
    for (let i = 0; i < 52; i++) {
      const cx = rand() * s;
      const cy = rand() * s;
      const rad = 7 + rand() * 11;
      for (const ox of [-s, 0, s]) {
        for (const oy of [-s, 0, s]) {
          ctx.fillStyle = 'rgba(12, 30, 18, 0.52)';
          ctx.beginPath();
          ctx.arc(cx + ox + 2.4, cy + oy + 2.6, rad, 0, Math.PI * 2);
          ctx.fill();
          const g = 74 + Math.floor(rand() * 56);
          ctx.fillStyle = `rgb(${26 + Math.floor(rand() * 24)},${g},${34 + Math.floor(rand() * 20)})`;
          ctx.beginPath();
          ctx.arc(cx + ox, cy + oy, rad * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(124, 184, 102, ${0.24 + rand() * 0.24})`;
          ctx.beginPath();
          ctx.arc(cx + ox - rad * 0.26, cy + oy - rad * 0.26, rad * 0.46, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
}

/** 9. Горный рельеф: гранитные скалы, тропический мох и тени хребтов (как гора Калага в GTA 6) */
function createMountainRockImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#5D665C';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19819);
    // Диагональные горные гребни (солнце с юго-запада, тень с северо-востока)
    for (let i = 0; i < 42; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const w = 14 + rand() * 28;
      const h = 6 + rand() * 12;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(148, 152, 138, 0.34)' : 'rgba(42, 48, 44, 0.38)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y - h * 0.4);
      ctx.lineTo(x + w * 0.65, y + h);
      ctx.closePath();
      ctx.fill();
    }
    // Скальная крошка и тёплый известняк (Мраморные горы)
    for (let i = 0; i < 1400; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      const v = 72 + Math.floor(rand() * 68);
      ctx.fillStyle = `rgba(${v + 4},${v + 6},${v},0.42)`;
      ctx.fillRect(x, y, 2, 1);
    }
  });
}

/** 10. Пальмовые рощи и прибрежная тропическая зелень */
function createPalmVegetationImageData(): ImageData {
  return renderCanvasTexture(96, (ctx, s) => {
    ctx.fillStyle = '#3B7843';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19822);
    for (let i = 0; i < 18; i++) {
      const cx = rand() * s;
      const cy = rand() * s;
      const r = 6 + rand() * 5;
      ctx.strokeStyle = 'rgba(136, 206, 108, 0.65)';
      ctx.lineWidth = 1.6;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2 + rand() * 0.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
        ctx.stroke();
      }
    }
  });
}

/** 11. Золотистый кварцевый пляжный песок Mỹ Khê / Non Nước */
function createSandBeachImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#E8D3A2';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19808);
    ctx.strokeStyle = 'rgba(196, 164, 104, 0.34)';
    ctx.lineWidth = 1.4;
    for (let y = 5; y < s; y += 11) {
      ctx.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const dy = Math.sin((x / s) * Math.PI * 4 + y * 0.25) * 1.8;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 2000; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      const warm = 205 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${warm},${warm - 16},${warm - 54})`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

/** 12. Бирюзовая тропическая вода реки Хан и Южно-Китайского моря (в духе GTA VI Leonida) */
function createWaterRiverImageData(): ImageData {
  return renderCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#1D749E';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19804);
    for (let y = 0; y < s; y += 8) {
      ctx.strokeStyle = y % 16 === 0 ? 'rgba(154, 232, 255, 0.34)' : 'rgba(14, 72, 112, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const wave = Math.sin((x / s) * Math.PI * 4 + y * 0.28) * 2.2;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      ctx.fillStyle = 'rgba(202, 245, 255, 0.28)';
      ctx.fillRect(x, y, 2, 1);
    }
  });
}

/** 13. Кровли 2D-контуров зданий (металлочерепица и террасы) */
function createBuildingRoofImageData(): ImageData {
  return renderCanvasTexture(96, (ctx, s) => {
    ctx.fillStyle = '#C6AC8E';
    ctx.fillRect(0, 0, s, s);
    const rand = makeSeededRand(19805);
    for (let x = 0; x < s; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(255, 248, 238, 0.22)' : 'rgba(72, 54, 40, 0.20)';
      ctx.fillRect(x, 0, 2, s);
    }
    for (let i = 0; i < 650; i++) {
      const x = Math.floor(rand() * s);
      const y = Math.floor(rand() * s);
      ctx.fillStyle = 'rgba(84, 66, 52, 0.16)';
      ctx.fillRect(x, y, 2, 1);
    }
  });
}

/** Создаёт чёткий 40×40 HiDPI значок GTA-стиля для городских объектов (Больница, Супермаркет, Кафе, Ресторан, Порт, Горы). */
function createGtaBlipImageData(
  bgHex: string,
  ringHex: string,
  drawIcon: (ctx: CanvasRenderingContext2D, cx: number, cy: number) => void,
): ImageData {
  return renderCanvasTexture(40, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    // Мягкая тень
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy + 1.8, 16, 0, Math.PI * 2);
    ctx.fill();
    // Внешнее кольцо
    ctx.fillStyle = ringHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 15.5, 0, Math.PI * 2);
    ctx.fill();
    // Основной круг
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 13.2, 0, Math.PI * 2);
    ctx.fill();
    // Пиктограмма
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawIcon(ctx, cx, cy);
  });
}

export class BiomeTextureFactory {
  private readonly cache = new Map<string, ImageData>();

  static registerAll(map: maplibregl.Map): void {
    biomeTextureFactory.registerAllOnMap(map);
  }

  getTextureData(kind: BiomeTextureKind): ImageData {
    const cached = this.cache.get(kind);
    if (cached) return cached;

    let data: ImageData;
    switch (kind) {
      case 'road_asphalt':
        data = createAsphaltImageData();
        break;
      case 'road_secondary':
        data = createSecondaryRoadImageData();
        break;
      case 'road_walkway':
        data = createWalkwayImageData();
        break;
      case 'sidewalk_tile':
        data = createSidewalkTileImageData();
        break;
      case 'concrete_slab':
        data = createConcreteSlabImageData();
        break;
      case 'runway_concrete':
        data = createRunwayConcreteImageData();
        break;
      case 'grass_park':
        data = createGrassParkImageData();
        break;
      case 'forest_canopy':
        data = createForestCanopyImageData();
        break;
      case 'mountain_rock':
        data = createMountainRockImageData();
        break;
      case 'vegetation_palm':
        data = createPalmVegetationImageData();
        break;
      case 'sand_beach':
        data = createSandBeachImageData();
        break;
      case 'water_river':
        data = createWaterRiverImageData();
        break;
      case 'building_roof':
        data = createBuildingRoofImageData();
        break;
    }

    this.cache.set(kind, data);
    return data;
  }

  registerAllOnMap(map: maplibregl.Map): void {
    const entries: Array<[string, BiomeTextureKind]> = [
      [BIOME_TEX_ROAD_ASPHALT, 'road_asphalt'],
      [BIOME_TEX_ROAD_SECONDARY, 'road_secondary'],
      [BIOME_TEX_ROAD_WALKWAY, 'road_walkway'],
      [BIOME_TEX_SIDEWALK_TILE, 'sidewalk_tile'],
      [BIOME_TEX_CONCRETE_SLAB, 'concrete_slab'],
      [BIOME_TEX_RUNWAY_CONCRETE, 'runway_concrete'],
      [BIOME_TEX_GRASS_PARK, 'grass_park'],
      [BIOME_TEX_FOREST_CANOPY, 'forest_canopy'],
      [BIOME_TEX_MOUNTAIN_ROCK, 'mountain_rock'],
      [BIOME_TEX_VEGETATION_PALM, 'vegetation_palm'],
      [BIOME_TEX_SAND_BEACH, 'sand_beach'],
      [BIOME_TEX_WATER_RIVER, 'water_river'],
      [BIOME_TEX_BUILDING_ROOF, 'building_roof'],
    ];

    for (const [id, kind] of entries) {
      if (map.hasImage(id)) continue;
      map.addImage(id, this.getTextureData(kind), { pixelRatio: 2 });
    }

    this.registerGtaPoiSprites(map);
  }

  registerGtaPoiSprites(map: maplibregl.Map): void {
    const specs: Array<[string, ImageData]> = [
      // Больница (красный крест)
      [
        GTA_POI_SPRITES.hospital,
        createGtaBlipImageData('#DC2626', '#FFFFFF', (ctx, cx, cy) => {
          ctx.fillRect(cx - 2.6, cy - 7.5, 5.2, 15);
          ctx.fillRect(cx - 7.5, cy - 2.6, 15, 5.2);
        }),
      ],
      // Супермаркет (тележка)
      [
        GTA_POI_SPRITES.supermarket,
        createGtaBlipImageData('#D97706', '#FEF3C7', (ctx, cx, cy) => {
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx - 7.5, cy - 5.5);
          ctx.lineTo(cx - 4.5, cy - 5.5);
          ctx.lineTo(cx - 2.5, cy + 2.5);
          ctx.lineTo(cx + 6, cy + 2.5);
          ctx.lineTo(cx + 7.5, cy - 3);
          ctx.lineTo(cx - 3.5, cy - 3);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx - 1.5, cy + 6.2, 1.7, 0, Math.PI * 2);
          ctx.arc(cx + 4.8, cy + 6.2, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }),
      ],
      // Магазин / ТЦ (пакет)
      [
        GTA_POI_SPRITES.shop,
        createGtaBlipImageData('#7C3AED', '#EDE9FE', (ctx, cx, cy) => {
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - 5.5, cy - 2, 11, 8.5);
          ctx.beginPath();
          ctx.arc(cx, cy - 2.2, 3.4, Math.PI, 0);
          ctx.stroke();
        }),
      ],
      // Ресторан (вилка и нож)
      [
        GTA_POI_SPRITES.restaurant,
        createGtaBlipImageData('#EA580C', '#FFEDD5', (ctx, cx, cy) => {
          ctx.lineWidth = 2;
          // Вилка
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy - 7);
          ctx.lineTo(cx - 4, cy + 7);
          ctx.moveTo(cx - 6.5, cy - 7);
          ctx.lineTo(cx - 6.5, cy - 2);
          ctx.lineTo(cx - 1.5, cy - 2);
          ctx.lineTo(cx - 1.5, cy - 7);
          // Нож
          ctx.moveTo(cx + 4, cy - 7);
          ctx.lineTo(cx + 4, cy + 7);
          ctx.moveTo(cx + 4, cy - 7);
          ctx.quadraticCurveTo(cx + 7.5, cy - 3, cx + 4, cy + 0.5);
          ctx.stroke();
        }),
      ],
      // Кафе (чашка кофе)
      [
        GTA_POI_SPRITES.cafe,
        createGtaBlipImageData('#92400E', '#FDE68A', (ctx, cx, cy) => {
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - 6, cy - 3, 9.5, 7.5);
          ctx.beginPath();
          ctx.arc(cx + 4.2, cy + 0.5, 2.5, -Math.PI / 2, Math.PI / 2);
          ctx.moveTo(cx - 7, cy + 6.5);
          ctx.lineTo(cx + 5, cy + 6.5);
          ctx.stroke();
        }),
      ],
      // Порт (якорь — Порт Tiên Sa)
      [
        GTA_POI_SPRITES.port,
        createGtaBlipImageData('#0284C7', '#E0F2FE', (ctx, cx, cy) => {
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.arc(cx, cy - 5.2, 2.2, 0, Math.PI * 2);
          ctx.moveTo(cx, cy - 3);
          ctx.lineTo(cx, cy + 6.5);
          ctx.moveTo(cx - 4.5, cy - 1);
          ctx.lineTo(cx + 4.5, cy - 1);
          ctx.moveTo(cx - 6, cy + 2.5);
          ctx.quadraticCurveTo(cx, cy + 9, cx + 6, cy + 2.5);
          ctx.stroke();
        }),
      ],
      // Горы (пик в стиле GTA VI!)
      [
        GTA_POI_SPRITES.mountain,
        createGtaBlipImageData('#DB2777', '#FCE7F3', (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy + 5.5);
          ctx.lineTo(cx - 1.5, cy - 6.5);
          ctx.lineTo(cx + 2.5, cy + 0.5);
          ctx.lineTo(cx + 5, cy - 3);
          ctx.lineTo(cx + 8.5, cy + 5.5);
          ctx.closePath();
          ctx.fill();
        }),
      ],
      // Знаковый ориентир (звезда)
      [
        GTA_POI_SPRITES.landmark,
        createGtaBlipImageData('#E11D48', '#FEF08A', (ctx, cx, cy) => {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const rad = i % 2 === 0 ? 7.5 : 3.2;
            const ang = (i * Math.PI) / 5 - Math.PI / 2;
            const x = cx + Math.cos(ang) * rad;
            const y = cy + Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
        }),
      ],
    ];

    for (const [id, img] of specs) {
      if (map.hasImage(id)) continue;
      map.addImage(id, img, { pixelRatio: 2 });
    }
  }
}

export const biomeTextureFactory = new BiomeTextureFactory();

export function registerMapBiomeTextures(map: maplibregl.Map): void {
  biomeTextureFactory.registerAllOnMap(map);
}
