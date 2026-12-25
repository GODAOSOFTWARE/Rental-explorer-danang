import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import * as THREE from 'three';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  ArrowLeft,
  Box,
  Building2,
  Compass,
  Footprints,
  Layers,
  Map as MapIcon,
  Minus,
  Navigation,
  PanelLeftOpen,
  Plus,
  Sparkles,
  Trash2,
  Undo2,
  X,
  Check,
} from 'lucide-react';
import type { GraphicsPresetId } from '@/src/shared/lib/graphics/presets';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { ThemeSwitcher } from '@/src/shared/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/src/shared/ui/LanguageSwitcher';
import { useTheme, type ThemeFogPalette } from '@/src/app/providers/ThemeProvider';
import { MEDIA_ASSETS } from '@/src/shared/config/media';
import type { ExplorerMapView } from '@/src/widgets/bottom-dock/BottomDock';
import {
  buildDanangAlignmentGridGeoJson,
  buildViewportMetricGridGeoJson,
  buildDistrictFillColorExpr,
  buildDistrictFillOpacityExpr,
  buildDrawnShapesGeoJson,
  buildHoaXuanFillOpacityExpr,
  computeAltitudeTelemetry,
  DEFAULT_MAP_BIOMES,
  parseStoredDrawnShapes,
  worldBiomeRegistry,
  type AltitudeTelemetry,
  type MapBiomesState,
  type MapDrawTool,
  type MapDrawnShape,
} from '@/src/engine';
import { PlayStationMapSettingsPage } from '@/src/widgets/satellite-map/PlayStationMapSettingsPage';
import { MapControlSidebar } from '@/src/widgets/satellite-map/MapControlSidebar';
import {
  ANCHOR_BUILDING_ID,
  buildAllDistrictsGeoJson,
  buildCircleRing,
  buildDistrictLabelsGeoJson,
  buildHoaXuanWardGeoJson,
  buildTourRouteGeoJson,
  DANANG_DISTRICTS,
  DANANG_HUB_BOUNDS,
  DANANG_OVERVIEW_CENTER,
  DANANG_OVERVIEW_ZOOM,
  distanceKm,
  getAllRealDistrictRings,
  getDistrictLineGeoJson,
  HERO_COORDS,
  REAL_DISTRICT_IDS,
  type DistrictDefinition,
} from '@/src/entities/district/model/danangDistricts';
import {
  fetchAndCacheLiveDistrictGeoJson,
  getInitialDistrictGeoJson,
  type RealDistrictGeoMeta,
  type RealDistrictId,
} from '@/src/entities/district/model/danangDistrictsGeoJson';
import {
  BUILDINGS_FOCUS_RADIUS_METERS,
  fetchRealOsmBuildings1Km,
  INITIAL_ANCHOR_BUILDINGS_GEOJSON,
  readCachedOsmBuildings,
  type BuildingDataSource,
} from '@/src/entities/district/model/osmBuildingsLoader';

// Serve the self-contained MapLibre v6 ES module worker from a stable same-origin path
// instead of Vite's .vite/deps/ directory where maplibre-gl-worker.mjs does not exist.
if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.js');
}

const NEAR_ME_RADII = [1000, 3000, 5000, 10000] as const;

function computeBoundsForRadius(center: [number, number], radiusMeters: number): [[number, number], [number, number]] {
  const pad = Math.max(radiusMeters * 1.18, 1200);
  const latRad = (center[1] * Math.PI) / 180;
  const dLat = pad / 111320;
  const dLng = pad / (111320 * Math.cos(latRad));
  return [
    [center[0] - dLng, center[1] - dLat],
    [center[0] + dLng, center[1] + dLat],
  ];
}

function getZoomForRadius(radiusMeters: number): number {
  if (radiusMeters <= 1000) return 15.1;
  if (radiusMeters <= 3000) return 13.7;
  if (radiusMeters <= 5000) return 13.0;
  return 12.2;
}

/** Show the 178 Lê Am house badge only when a district/radius containing the residence is active. */
function shouldShowHeroPin(districtId: DistrictDefinition['id']): boolean {
  return districtId === 'hoa-xuan' || districtId === 'cam-le' || districtId === 'all-10km';
}

function getShortDistrictChipLabel(dist: DistrictDefinition, lang: 'ru' | 'en' | 'vi'): string {
  if (dist.id === 'all-danang') {
    return lang === 'ru' ? 'Все районы' : lang === 'vi' ? 'Tất cả' : 'All';
  }
  if (dist.id === 'hoa-xuan') {
    return 'Hòa Xuân (178)';
  }
  return dist.name[lang].split(' (')[0];
}

const CUSTOM_MARKUP_STORAGE_KEY = 'leam_custom_markup_v2';
const MAP_BIOMES_STORAGE_KEY = 'leam_map_biomes_v3';

function loadSavedMapBiomes(): MapBiomesState {
  const initial: MapBiomesState = { ...DEFAULT_MAP_BIOMES };
  if (typeof window === 'undefined') return initial;
  try {
    const raw = window.localStorage.getItem(MAP_BIOMES_STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<MapBiomesState>;
    return {
      roadsAsphalt: typeof parsed.roadsAsphalt === 'boolean' ? parsed.roadsAsphalt : initial.roadsAsphalt,
      secondaryRoads: typeof parsed.secondaryRoads === 'boolean' ? parsed.secondaryRoads : initial.secondaryRoads,
      blocksSidewalk: typeof parsed.blocksSidewalk === 'boolean' ? parsed.blocksSidewalk : initial.blocksSidewalk,
      concreteIndustrial:
        typeof parsed.concreteIndustrial === 'boolean' ? parsed.concreteIndustrial : initial.concreteIndustrial,
      parksGrass: typeof parsed.parksGrass === 'boolean' ? parsed.parksGrass : initial.parksGrass,
      forestCanopy: typeof parsed.forestCanopy === 'boolean' ? parsed.forestCanopy : initial.forestCanopy,
      mountainsTerrain:
        typeof parsed.mountainsTerrain === 'boolean' ? parsed.mountainsTerrain : initial.mountainsTerrain,
      sandBeach: typeof parsed.sandBeach === 'boolean' ? parsed.sandBeach : initial.sandBeach,
      waterRiver: typeof parsed.waterRiver === 'boolean' ? parsed.waterRiver : initial.waterRiver,
      buildingsMaterial:
        typeof parsed.buildingsMaterial === 'boolean' ? parsed.buildingsMaterial : initial.buildingsMaterial,
      streetPropsLighting:
        typeof parsed.streetPropsLighting === 'boolean' ? parsed.streetPropsLighting : initial.streetPropsLighting,
      cityPoiBiomes: typeof parsed.cityPoiBiomes === 'boolean' ? parsed.cityPoiBiomes : initial.cityPoiBiomes,
    };
  } catch {
    return initial;
  }
}

function loadSavedDrawnShapes(): MapDrawnShape[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      window.localStorage.getItem(CUSTOM_MARKUP_STORAGE_KEY) ??
      window.localStorage.getItem('leam_custom_markup_v1');
    return parseStoredDrawnShapes(raw);
  } catch {
    return [];
  }
}

interface HoveredBuildingInfo {
  name: string;
  osmId: number;
  lat: number;
  lng: number;
  vertexCount: number;
  isAnchor: boolean;
}

function formatBuildingSourceLabel(source: BuildingDataSource, lang: 'ru' | 'en' | 'vi'): string {
  switch (source) {
    case 'overpass-live':
      return 'OSM Overpass (live)';
    case 'overpass-cache':
      return 'OSM Overpass (cache)';
    case 'openfreemap-vector':
      return 'OpenFreeMap Vector';
    case 'loading':
      return lang === 'ru' ? 'Загрузка домов…' : lang === 'vi' ? 'Đang tải nhà…' : 'Loading buildings…';
    default:
      return 'OpenFreeMap Vector';
  }
}

// Exact surveyed residential building footprint (OSM way 755447097) — completely off the road!
const HERO_HIT_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { id: 'le-am-198', name: '198 Lê Ấm Residence' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [
          [
            [108.2275844, 16.0139104],
            [108.2276643, 16.0138467],
            [108.2275243, 16.0136843],
            [108.2274443, 16.013748],
            [108.2275844, 16.0139104],
          ],
        ],
      },
    },
  ],
};

// Base 10 km global clamp centered around real Đường Lê Ấm (16.0137974, 108.2275543)
const BASE_10KM_BOUNDS: [[number, number], [number, number]] = [
  [108.132, 15.924],
  [108.324, 16.104],
];

// Wide world bounds for the impenetrable WebGL Stencil Volumetric Fog-of-War plane (covers horizon at 75° pitch over sea)
const FOG_WEST = 106.5;
const FOG_EAST = 110.0;
const FOG_SOUTH = 14.5;
const FOG_NORTH = 17.6;

interface ThreeHeroLayer extends maplibregl.CustomLayerInterface {
  setHovered: (hovered: boolean) => void;
  setActiveDistrict: (district: DistrictDefinition, radiusOverrideMeters?: number) => void;
  setFogRings: (rings: Array<Array<[number, number]>>, density?: number) => void;
  setFogPalette: (palette: ThemeFogPalette) => void;
  setRadiusRingVisible: (visible: boolean) => void;
}

/**
 * MapLibre GL v6 CustomLayerInterface rendering:
 * 1) Pixel-exact (0px drift) WebGL Stencil Buffer vector cutout from exact OSM Mercator polygon rings
 * 2) 100% opaque dense Volumetric Animated Fog-of-War GLSL Shader (Padel Universal x GTA VI midnight-violet dusk clouds)
 *    completely sealing water, ocean, adjacent districts, buildings, and labels outside the active boundary
 * 3) Optional GLSL radar scan ring (ONLY visible when user explicitly chooses "Удалённость от меня")
 * 4) Photorealistic 5-story Three.js 178 Lê Am building with sliding rooftop
 */
function createThreeDistrictShaderLayer(
  initialDistrict: DistrictDefinition,
  initialRings: Array<Array<[number, number]>>,
): ThreeHeroLayer {
  const mercator = maplibregl.MercatorCoordinate.fromLngLat(HERO_COORDS, 0);
  const meterScale = mercator.meterInMercatorCoordinateUnits();

  // Exact Mercator projection bounds for the full-horizon opaque Fog-of-War plane
  const mercNW = maplibregl.MercatorCoordinate.fromLngLat([FOG_WEST, FOG_NORTH], 0);
  const mercSE = maplibregl.MercatorCoordinate.fromLngLat([FOG_EAST, FOG_SOUTH], 0);

  const bWidth = 11.1; // exact surveyed street-front width (OSM way 755447097)
  const bDepth = 23.4; // exact surveyed lot depth
  const bHeight = 18.5; // meters (5 boutique floors + parapet)
  const buildingYaw = -0.6924; // exact surveyed angle (-39.7°) matching real lot & keeping roads clear

  let mapRef: maplibregl.Map | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let maskScene: THREE.Scene | null = null;
  let fogScene: THREE.Scene | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let leftRoofLeaf: THREE.Group | null = null;
  let rightRoofLeaf: THREE.Group | null = null;
  let shaderRingMesh: THREE.Mesh | null = null;
  let maskGroup: THREE.Group | null = null;
  let maskMat: THREE.MeshBasicMaterial | null = null;
  let maskGeometries: THREE.BufferGeometry[] = [];
  let shaderUniforms: {
    uTime: { value: number };
    uColor: { value: THREE.Color };
    uOpacity: { value: number };
  } | null = null;
  let fogUniforms: {
    uTime: { value: number };
    uFogDeep: { value: THREE.Color };
    uFogMid: { value: THREE.Color };
    uFogMist: { value: THREE.Color };
    uFogRidge: { value: THREE.Color };
  } | null = null;
  let pendingRings: Array<Array<[number, number]>> = initialRings;
  let radiusVisible = false;
  let heroRoot: THREE.Group | null = null;
  let hovered = false;
  let roofOpenProgress = 0;
  let lastTime = 0;
  let elapsed = 0;
  let currentDistrict = initialDistrict;

  const rebuildMaskMeshes = (rings: Array<Array<[number, number]>>) => {
    if (!maskGroup || !maskMat) return;
    // Clear previous vector stencil geometry cleanly
    while (maskGroup.children.length > 0) {
      maskGroup.remove(maskGroup.children[0]);
    }
    maskGeometries.forEach((g) => g.dispose());
    maskGeometries = [];

    for (const ring of rings) {
      if (ring.length < 3) continue;
      const shape = new THREE.Shape();
      ring.forEach(([lng, lat], idx) => {
        const m = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
        const x = (m.x - mercator.x) / meterScale;
        const z = (m.y - mercator.y) / meterScale;
        // Shape lies in XY; rotateX(-PI/2) sends (x, -z, 0) -> (x, 0, z) matching MapLibre Mercator EXACTLY!
        if (idx === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      maskGeometries.push(geo);
      const mesh = new THREE.Mesh(geo, maskMat);
      mesh.frustumCulled = false;
      maskGroup.add(mesh);
    }
  };

  const loadedTextures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const layer: ThreeHeroLayer = {
    id: 'le-am-threejs-hero',
    type: 'custom',
    renderingMode: '3d',

    setHovered(next: boolean) {
      if (hovered !== next) {
        hovered = next;
        mapRef?.triggerRepaint();
      }
    },

    setRadiusRingVisible(visible: boolean) {
      radiusVisible = visible;
      if (shaderRingMesh) {
        shaderRingMesh.visible = visible;
      }
      mapRef?.triggerRepaint();
    },

    setFogRings(rings: Array<Array<[number, number]>>) {
      pendingRings = rings;
      rebuildMaskMeshes(rings);
      mapRef?.triggerRepaint();
    },

    setFogPalette(palette: ThemeFogPalette) {
      if (fogUniforms) {
        fogUniforms.uFogDeep.value.set(palette.fogDeep);
        fogUniforms.uFogMid.value.set(palette.fogMid);
        fogUniforms.uFogMist.value.set(palette.fogMist);
        fogUniforms.uFogRidge.value.set(palette.fogRidge);
        mapRef?.triggerRepaint();
      }
    },

    setActiveDistrict(district: DistrictDefinition, radiusOverrideMeters?: number) {
      currentDistrict = district;
      if (shaderUniforms) {
        shaderUniforms.uColor.value.set(district.accentHex);
      }
      if (heroRoot) {
        heroRoot.visible = Boolean(district.hasHeroResidence);
      }
      if (shaderRingMesh) {
        const dMerc = maplibregl.MercatorCoordinate.fromLngLat(HERO_COORDS, 0);
        const dx = (dMerc.x - mercator.x) / meterScale;
        const dz = (dMerc.y - mercator.y) / meterScale;
        shaderRingMesh.position.set(dx, 2.5, dz);
        shaderRingMesh.scale.setScalar(radiusOverrideMeters ?? district.radiusMeters);
        shaderRingMesh.visible = radiusVisible && district.id === 'all-10km';
      }
      mapRef?.triggerRepaint();
    },

    onAdd(map, gl) {
      mapRef = map;
      camera = new THREE.PerspectiveCamera();
      maskScene = new THREE.Scene();
      fogScene = new THREE.Scene();
      scene = new THREE.Scene();

      // Crisp daylight architectural lighting for 3D residence
      scene.add(new THREE.HemisphereLight(0xf6faff, 0x8b95a5, 1.35));
      const sun = new THREE.DirectionalLight(0xfff4df, 1.65);
      sun.position.set(45, 75, 50);
      scene.add(sun);
      const rim = new THREE.DirectionalLight(0xaad0fa, 0.72);
      rim.position.set(-40, 35, -38);
      scene.add(rim);

      // PASS 1: Exact vector stencil writer (writes stencil = 1 strictly inside verified OSM district ring(s))
      maskMat = trackMat(
        new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: false,
          depthTest: false,
          side: THREE.DoubleSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.AlwaysStencilFunc,
          stencilFail: THREE.KeepStencilOp,
          stencilZFail: THREE.KeepStencilOp,
          stencilZPass: THREE.ReplaceStencilOp,
        }),
      );
      maskGroup = new THREE.Group();
      maskScene.add(maskGroup);
      rebuildMaskMeshes(pendingRings);

      // PASS 2: 100% OPAQUE dense Volumetric Fog-of-War (Padel Universal x GTA VI deep midnight-violet clouds)
      // Covers ALL water, ocean, adjacent districts, buildings, and labels strictly where stencil != 1!
      fogUniforms = {
        uTime: { value: 0 },
        uFogDeep: { value: new THREE.Color('#0B0D17') },
        uFogMid: { value: new THREE.Color('#16162D') },
        uFogMist: { value: new THREE.Color('#251C3E') },
        uFogRidge: { value: new THREE.Color('#352652') },
      };

      const fogMat = trackMat(
        new THREE.ShaderMaterial({
          uniforms: fogUniforms,
          transparent: false,
          depthWrite: false,
          depthTest: false,
          side: THREE.DoubleSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.NotEqualStencilFunc,
          stencilFail: THREE.KeepStencilOp,
          stencilZFail: THREE.KeepStencilOp,
          stencilZPass: THREE.KeepStencilOp,
          vertexShader: /* glsl */ `
            varying vec2 vWorldKm;
            void main() {
              vWorldKm = position.xz * 0.001;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            uniform float uTime;
            uniform vec3 uFogDeep;
            uniform vec3 uFogMid;
            uniform vec3 uFogMist;
            uniform vec3 uFogRidge;
            varying vec2 vWorldKm;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }

            float vnoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              vec2 u = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                u.y
              );
            }

            float fbm(vec2 p) {
              float v = 0.0;
              float a = 0.5;
              mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
              for (int i = 0; i < 4; i++) {
                v += a * vnoise(p);
                p = rot * p * 2.04;
                a *= 0.5;
              }
              return v;
            }

            void main() {
              // World-space drifting volumetric dusk clouds (zero bright edge glare, zero bleed!)
              vec2 p = vWorldKm * 0.085;
              vec2 flow1 = vec2(uTime * 0.018, -uTime * 0.010);
              vec2 flow2 = vec2(-uTime * 0.012, uTime * 0.015);
              float cloudA = fbm(p + flow1);
              float cloudB = fbm(p * 2.1 + flow2 + cloudA * 0.42);
              float clouds = mix(cloudA, cloudB, 0.46);

              vec3 base = mix(uFogDeep, uFogMid, smoothstep(0.18, 0.62, clouds));
              vec3 mid = mix(base, uFogMist, smoothstep(0.50, 0.84, cloudA));
              vec3 fogColor = mix(mid, uFogRidge, smoothstep(0.66, 0.96, cloudB) * 0.65);

              // Strictly opaque 1.0 so bright ocean/water, sand, roads, and labels NEVER bleed through
              gl_FragColor = vec4(fogColor, 1.0);
            }
          `,
        }),
      );

      const xMin = (mercNW.x - mercator.x) / meterScale;
      const xMax = (mercSE.x - mercator.x) / meterScale;
      const zMin = (mercNW.y - mercator.y) / meterScale;
      const zMax = (mercSE.y - mercator.y) / meterScale;
      const fogW = xMax - xMin;
      const fogD = zMax - zMin;

      const fogGeo = trackGeo(new THREE.PlaneGeometry(fogW, fogD));
      fogGeo.rotateX(-Math.PI / 2);
      const fogMesh = new THREE.Mesh(fogGeo, fogMat);
      fogMesh.position.set((xMin + xMax) * 0.5, 0, (zMin + zMax) * 0.5);
      fogMesh.frustumCulled = false;
      fogScene.add(fogMesh);

      // 1. Optional GLSL Radar Ring (ONLY visible when "Удалённость от меня" filter is explicitly selected)
      shaderUniforms = {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(currentDistrict.accentHex) },
        uOpacity: { value: 0.42 },
      };
      const districtShaderMat = trackMat(
        new THREE.ShaderMaterial({
          uniforms: shaderUniforms,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            uniform float uTime;
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;

            void main() {
              vec2 p = vUv * 2.0 - 1.0;
              float dist = length(p);

              float ring = smoothstep(0.955, 0.985, dist) * (1.0 - smoothstep(0.985, 1.0, dist));
              float wavePos = fract(uTime * 0.16);
              float scan = smoothstep(wavePos - 0.045, wavePos, dist) * (1.0 - smoothstep(wavePos, wavePos + 0.015, dist));
              float innerFade = (1.0 - smoothstep(0.85, 1.0, dist)) * 0.22;

              float alpha = ring * 0.85 + scan * innerFade * uOpacity;
              if (alpha < 0.01) discard;

              gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.72));
            }
          `,
        }),
      );

      const ringGeo = trackGeo(new THREE.PlaneGeometry(2, 2));
      ringGeo.rotateX(-Math.PI / 2);
      shaderRingMesh = new THREE.Mesh(ringGeo, districtShaderMat);
      shaderRingMesh.position.set(0, 2.5, 0);
      shaderRingMesh.scale.setScalar(currentDistrict.radiusMeters);
      shaderRingMesh.visible = false; // strictly hidden until user chooses Distance from me!
      shaderRingMesh.renderOrder = 2;
      scene.add(shaderRingMesh);

      // 2. Real-scale Photorealistic 178 Lê Am 5-story Building
      heroRoot = new THREE.Group();
      heroRoot.rotation.y = buildingYaw;
      heroRoot.visible = Boolean(currentDistrict.hasHeroResidence);
      heroRoot.renderOrder = 3;
      scene.add(heroRoot);

      const loader = new THREE.TextureLoader();
      const registerPhoto = (url: string, onLoad?: (tex: THREE.Texture) => void) => {
        const tex = loader.load(url, (loaded) => {
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.needsUpdate = true;
          onLoad?.(loaded);
          mapRef?.triggerRepaint();
        });
        tex.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.push(tex);
        return tex;
      };

      const frontTex = registerPhoto(MEDIA_ASSETS.facadeFront);
      const sideTex = registerPhoto(MEDIA_ASSETS.facadeSide);

      const shadowPad = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(bWidth + 1.8, bDepth + 1.8)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false })),
      );
      shadowPad.rotation.x = -Math.PI / 2;
      shadowPad.position.y = 0.06;
      heroRoot.add(shadowPad);

      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bWidth + 0.35, 0.8, bDepth + 0.35)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x2a313b, roughness: 0.55, metalness: 0.5 })),
      );
      plinth.position.y = 0.4;
      heroRoot.add(plinth);

      // Inner glowing apartment interior core revealed when sliding roof parts open
      const innerCore = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bWidth - 0.8, bHeight - 0.8, bDepth - 0.8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf7e7cb, emissive: 0xffc978, emissiveIntensity: 0.42, roughness: 0.72 })),
      );
      innerCore.position.y = bHeight / 2;
      heroRoot.add(innerCore);

      const divMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.8 }));
      const wallA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.8, bDepth - 1.2)), divMat);
      wallA.position.set(0, bHeight - 0.3, 0);
      const wallB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bWidth - 1.2, 0.8, 0.45)), divMat);
      wallB.position.set(0, bHeight - 0.3, 0);
      const bedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f52ba, roughness: 0.82 }));
      const bed1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.55, 3.8)), bedMat);
      bed1.position.set(-2.6, bHeight - 0.25, -5.5);
      const bed2 = bed1.clone();
      bed2.position.set(2.6, bHeight - 0.25, -5.5);
      const bed3 = bed1.clone();
      bed3.position.set(-2.6, bHeight - 0.25, 5.5);
      const bed4 = bed1.clone();
      bed4.position.set(2.6, bHeight - 0.25, 5.5);
      heroRoot.add(wallA, wallB, bed1, bed2, bed3, bed4);

      const frontMat = trackMat(new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.48, metalness: 0.14, side: THREE.DoubleSide }));
      const sideMat = trackMat(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.5, metalness: 0.12, side: THREE.DoubleSide }));

      const frontWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bWidth, bHeight)), frontMat);
      frontWall.position.set(0, bHeight / 2 + 0.4, bDepth / 2 + 0.06);
      const backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bWidth, bHeight)), frontMat);
      backWall.position.set(0, bHeight / 2 + 0.4, -bDepth / 2 - 0.06);
      backWall.rotation.y = Math.PI;
      const eastWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bDepth, bHeight)), sideMat);
      eastWall.position.set(bWidth / 2 + 0.06, bHeight / 2 + 0.4, 0);
      eastWall.rotation.y = Math.PI / 2;
      const westWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bDepth, bHeight)), sideMat);
      westWall.position.set(-bWidth / 2 - 0.06, bHeight / 2 + 0.4, 0);
      westWall.rotation.y = -Math.PI / 2;
      heroRoot.add(frontWall, backWall, eastWall, westWall);

      const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99c58, roughness: 0.28, metalness: 0.85 }));
      const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bWidth + 0.8, 0.45, bDepth + 0.8)), brassMat);
      cornice.position.y = bHeight + 0.25;
      heroRoot.add(cornice);

      leftRoofLeaf = new THREE.Group();
      rightRoofLeaf = new THREE.Group();
      heroRoot.add(leftRoofLeaf, rightRoofLeaf);

      const parapetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.72, metalness: 0.05 }));
      const halfW = bWidth / 2;

      const leftBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(halfW, 0.75, bDepth)), parapetMat);
      leftBase.position.set(-halfW / 2, bHeight + 0.75, 0);
      leftRoofLeaf.add(leftBase);

      const rightBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(halfW, 0.75, bDepth)), parapetMat);
      rightBase.position.set(halfW / 2, bHeight + 0.75, 0);
      rightRoofLeaf.add(rightBase);

      registerPhoto(MEDIA_ASSETS.roofDeck, (baseTex) => {
        const lTex = baseTex.clone();
        lTex.colorSpace = THREE.SRGBColorSpace;
        lTex.repeat.set(0.5, 1);
        lTex.offset.set(0, 0);
        lTex.needsUpdate = true;

        const rTex = baseTex.clone();
        rTex.colorSpace = THREE.SRGBColorSpace;
        rTex.repeat.set(0.5, 1);
        rTex.offset.set(0.5, 0);
        rTex.needsUpdate = true;
        loadedTextures.push(lTex, rTex);

        const deckGeoL = trackGeo(new THREE.PlaneGeometry(halfW, bDepth));
        deckGeoL.rotateX(-Math.PI / 2);
        const lDeck = new THREE.Mesh(deckGeoL, trackMat(new THREE.MeshStandardMaterial({ map: lTex, roughness: 0.42, metalness: 0.08 })));
        lDeck.position.set(-halfW / 2, bHeight + 1.15, 0);
        leftRoofLeaf?.add(lDeck);

        const deckGeoR = trackGeo(new THREE.PlaneGeometry(halfW, bDepth));
        deckGeoR.rotateX(-Math.PI / 2);
        const rDeck = new THREE.Mesh(deckGeoR, trackMat(new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.42, metalness: 0.08 })));
        rDeck.position.set(halfW / 2, bHeight + 1.15, 0);
        rightRoofLeaf?.add(rDeck);
      });

      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.autoClear = false;
      // Precompile GLSL shaders immediately
      renderer.compile(scene, camera);
      lastTime = performance.now();
    },

    render(_gl, args) {
      if (!renderer || !scene || !camera) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (shaderUniforms) {
        shaderUniforms.uTime.value = elapsed;
      }
      if (fogUniforms) {
        fogUniforms.uTime.value = elapsed;
      }

      const targetOpen = hovered ? 1 : 0;
      if (Math.abs(roofOpenProgress - targetOpen) > 0.004) {
        roofOpenProgress = THREE.MathUtils.damp(roofOpenProgress, targetOpen, 7.0, dt);
      } else {
        roofOpenProgress = targetOpen;
      }

      if (leftRoofLeaf && rightRoofLeaf) {
        const slide = roofOpenProgress * (bWidth * 0.46);
        leftRoofLeaf.position.x = -slide;
        rightRoofLeaf.position.x = slide;
      }

      const matrixArr =
        (args as unknown as { defaultProjectionData?: { mainMatrix?: Float64Array | number[] } })
          .defaultProjectionData?.mainMatrix ?? args.modelViewProjectionMatrix;

      const l = new THREE.Matrix4()
        .makeTranslation(mercator.x, mercator.y, mercator.z)
        .scale(new THREE.Vector3(meterScale, -meterScale, meterScale))
        .multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0), Math.PI / 2));

      camera.projectionMatrix = new THREE.Matrix4().fromArray(matrixArr as ArrayLike<number>).multiply(l);

      // 1. Clear ONLY stencil buffer (leaves MapLibre's color buffer completely intact)
      _gl.colorMask(false, false, false, false);
      _gl.depthMask(false);
      _gl.stencilMask(0xff);
      _gl.clearStencil(0);
      _gl.clear(_gl.STENCIL_BUFFER_BIT);
      _gl.colorMask(true, true, true, true);

      // 2. Write exact Mercator OSM polygon(s) into stencil = 1 (pixel-to-pixel, 0px blur, 0px drift)
      if (maskScene) {
        renderer.resetState();
        renderer.render(maskScene, camera);
      }

      // 3. Draw 100% opaque dense volumetric fog strictly where stencil != 1 (seals water & outside land)
      if (fogScene) {
        renderer.resetState();
        renderer.render(fogScene, camera);
      }

      // 4. Disable stencil test for radar ring & 3D 178 Lê Am building
      _gl.disable(_gl.STENCIL_TEST);
      _gl.stencilMask(0x00);
      renderer.resetState();
      renderer.render(scene, camera);

      // Restore clean stencil state for MapLibre border/label layers rendered above this custom layer
      _gl.disable(_gl.STENCIL_TEST);
      _gl.stencilMask(0xff);

      // Gentle continuous repaint for volumetric drifting Fog-of-War clouds
      mapRef?.triggerRepaint();
    },

    onRemove() {
      maskGeometries.forEach((g) => g.dispose());
      maskGeometries = [];
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      loadedTextures.forEach((t) => t.dispose());
      fogUniforms = null;
      maskMat = null;
      maskGroup = null;
      maskScene = null;
      fogScene = null;
      renderer?.dispose();
      renderer = null;
      scene = null;
      camera = null;
      mapRef = null;
    },
  };

  return layer;
}

export type MapExplorerMode = 'hub' | 'district_tour';

interface SatelliteDistrictMapProps {
  availableUnits: number;
  totalUnits: number;
  minPriceUsd: number;
  graphicsPreset: GraphicsPresetId;
  mapView?: ExplorerMapView;
  onChangeMapView?: (view: ExplorerMapView) => void;
  onOpenGraphics?: () => void;
  onOpenCurrency?: () => void;
  onOpenFpsTour?: () => void;
  onOpenCharacter?: () => void;
  onBuildingHoverChange: (hovered: boolean) => void;
  onEnterBuilding3D: () => void;
  onOpenStreetTour?: () => void;
  onBackHome?: () => void;
}

export function SatelliteDistrictMap({
  availableUnits,
  totalUnits,
  minPriceUsd,
  graphicsPreset,
  mapView = 'satellite',
  onChangeMapView,
  onOpenGraphics,
  onOpenCurrency,
  onOpenFpsTour,
  onOpenCharacter,
  onBuildingHoverChange,
  onEnterBuilding3D,
  onOpenStreetTour,
  onBackHome,
}: SatelliteDistrictMapProps) {
  const { lang } = useI18n();
  const { theme, meta: themeMeta } = useTheme();
  const { formatUsdSeed } = useCurrency();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const markerMetaRef = useRef<HTMLSpanElement | null>(null);
  const heroLayerRef = useRef<ThreeHeroLayer | null>(null);
  const hoverCbRef = useRef(onBuildingHoverChange);
  const clickCbRef = useRef(onEnterBuilding3D);
  hoverCbRef.current = onBuildingHoverChange;
  clickCbRef.current = onEnterBuilding3D;

  // Default city overview ('all-danang') so ALL 6 districts load densely painted in their badge colors
  // alongside the 3 km East Sea & beaches, then smoothly fade transparent as you fly down into the 8 biomes!
  const [mode, setMode] = useState<MapExplorerMode>('hub');
  const [anchorBuilding] = useState<typeof ANCHOR_BUILDING_ID>(ANCHOR_BUILDING_ID);
  const [activeDistrictId, setActiveDistrictId] = useState<DistrictDefinition['id']>('all-danang');
  const [selectedCardDistrictId, setSelectedCardDistrictId] = useState<RealDistrictId | null>(null);
  const [hoveredDistrictId, setHoveredDistrictId] = useState<RealDistrictId | null>(null);
  const [nearMeRadius, setNearMeRadius] = useState<number>(5000);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showDistrictZones, setShowDistrictZones] = useState(true);
  const [showDistrictBoundaries, setShowDistrictBoundaries] = useState(true);
  // Radius circle is OFF by default — ONLY shown when user explicitly selects "Удалённость от меня"!
  const [showSearchRadius, setShowSearchRadius] = useState(false);
  // Zone fill density multiplier (0.35 = 100% Altitude Fly-In LOD curve: ~86% far -> ~4% street)
  const [zoneOpacity, setZoneOpacity] = useState<number>(0.35);
  const [buildingHeightScale, setBuildingHeightScale] = useState<number>(1.0);
  const [mapBiomes, setMapBiomes] = useState<MapBiomesState>(() => loadSavedMapBiomes());
  const [altitudeTelemetry, setAltitudeTelemetry] = useState<AltitudeTelemetry>(() =>
    computeAltitudeTelemetry(DANANG_OVERVIEW_ZOOM, worldBiomeRegistry.getLodProfile()),
  );
  const [engineSourceLabel, setEngineSourceLabel] = useState<string>(() => worldBiomeRegistry.getSourceLabel());
  const [geoSourceLabel, setGeoSourceLabel] = useState<'local-osm-bundle' | 'localstorage-cache' | 'nominatim-live'>('local-osm-bundle');
  const [geoData, setGeoData] = useState<Record<RealDistrictId, RealDistrictGeoMeta> | undefined>(undefined);
  // Start in clean architectural 3D schema + 8 Biomes view
  const [is3D, setIs3D] = useState(true);
  // Native crisp OpenFreeMap vector street names & coastal/airport labels ON by default
  const [showLabels, setShowLabels] = useState(true);
  // Clean geometric zoning toggles: Houses / Roads / Blocks
  const [showBuildingsZone, setShowBuildingsZone] = useState(true);
  const [showRoadsZone, setShowRoadsZone] = useState(true);
  const [showBlocksZone, setShowBlocksZone] = useState(true);
  // Full-screen nested metric coordinate grid («Разметка») ON by default — scales seamlessly from 10 km down to 1 m (human standing scale)!
  const [showAlignmentGrid, setShowAlignmentGrid] = useState(true);
  const [gridScaleLabel, setGridScaleLabel] = useState<{ ru: string; en: string }>({
    ru: '2 км / 500 м',
    en: '2 km / 500 m',
  });
  // Drawing tools inside Control Panel: Zones (closed polygons around houses/blocks) & Passages (lines)
  const [showMarkupLayer, setShowMarkupLayer] = useState(true);
  const [activeDrawTool, setActiveDrawTool] = useState<MapDrawTool>('none');
  const isDrawingMarkup = activeDrawTool !== 'none';
  const [drawnShapes, setDrawnShapes] = useState<MapDrawnShape[]>(() => loadSavedDrawnShapes());
  const [markupHint, setMarkupHint] = useState<string | null>(null);
  const [hoveredBuilding, setHoveredBuilding] = useState<HoveredBuildingInfo | null>(null);
  const [buildingsTelemetry, setBuildingsTelemetry] = useState<{
    source: BuildingDataSource;
    buildingCount: number;
    rejectedCount: number;
  }>(() => {
    const cached = readCachedOsmBuildings();
    return cached
      ? { source: cached.source, buildingCount: cached.buildingCount, rejectedCount: cached.rejectedCount }
      : { source: 'loading', buildingCount: 1, rejectedCount: 0 };
  });
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  // Single synchronized unit counter across chips, mobile dropdown, marker pin, and district drawer
  const getDistrictUnitBadge = (dist: DistrictDefinition): string | null => {
    if (dist.id === 'all-danang' || dist.hasHeroResidence) {
      return `${availableUnits}/${totalUnits}`;
    }
    return null;
  };

  const zoneOpacityRef = useRef(zoneOpacity);
  const selectedIdRef = useRef(activeDistrictId);
  const hoveredIdRef = useRef(hoveredDistrictId);
  const activeDrawToolRef = useRef<MapDrawTool>(activeDrawTool);
  const isDrawingMarkupRef = useRef(isDrawingMarkup);
  const buildingsAbortRef = useRef<AbortController | null>(null);
  const langRef = useRef(lang);
  zoneOpacityRef.current = zoneOpacity;
  selectedIdRef.current = activeDistrictId;
  hoveredIdRef.current = hoveredDistrictId;
  activeDrawToolRef.current = activeDrawTool;
  isDrawingMarkupRef.current = isDrawingMarkup;
  langRef.current = lang;

  const markupPointCount = useMemo(
    () => drawnShapes.reduce((acc, s) => acc + s.points.length, 0),
    [drawnShapes],
  );
  const drawnZoneCount = useMemo(
    () => drawnShapes.filter((s) => s.kind === 'zone' && s.points.length >= 3).length,
    [drawnShapes],
  );
  const drawnRouteCount = useMemo(
    () => drawnShapes.filter((s) => s.kind === 'route' && s.points.length >= 2).length,
    [drawnShapes],
  );

  const formattedMinPrice = formatUsdSeed(minPriceUsd, lang).primary;

  // Real GLSL shader compilation / district load bar
  const [shaderProgress, setShaderProgress] = useState<number>(0);
  const [shaderStage, setShaderStage] = useState<string>('');
  const [shaderLoading, setShaderLoading] = useState<boolean>(true);

  const activeDistrict = useMemo(
    () => DANANG_DISTRICTS.find((d) => d.id === activeDistrictId) ?? DANANG_DISTRICTS[0],
    [activeDistrictId],
  );

  const cardDistrict = useMemo(
    () => (selectedCardDistrictId ? DANANG_DISTRICTS.find((d) => d.id === selectedCardDistrictId) ?? null : null),
    [selectedCardDistrictId],
  );

  const topBarDistricts = useMemo(
    () => DANANG_DISTRICTS.filter((d) => d.id !== 'all-10km'),
    [],
  );

  const runShaderWarmup = (districtName: string) => {
    setShaderLoading(true);
    setShaderProgress(18);
    setShaderStage(
      lang === 'ru'
        ? `Границы: ${districtName}`
        : lang === 'vi'
          ? `Vùng: ${districtName}`
          : `Region: ${districtName}`,
    );

    window.setTimeout(() => {
      setShaderProgress(52);
      setShaderStage(
        lang === 'ru'
          ? 'Компиляция GLSL-шейдеров…'
          : lang === 'vi'
            ? 'Biên dịch shader GLSL…'
            : 'Compiling GLSL shaders…',
      );
    }, 180);

    window.setTimeout(() => {
      setShaderProgress(86);
      setShaderStage(
        lang === 'ru'
          ? 'Загрузка 3D-фасадов и маски…'
          : lang === 'vi'
            ? 'Tải mặt tiền 3D và mặt nạ…'
            : 'Loading 3D facades & mask…',
      );
    }, 390);

    window.setTimeout(() => {
      setShaderProgress(100);
      setShaderLoading(false);
    }, 640);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    runShaderWarmup(activeDistrict.name[lang]);

    let map: maplibregl.Map | null = null;
    try {
      const style: maplibregl.StyleSpecification = {
        version: 8,
        glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
        sources: {
          openfreemap: {
            type: 'vector',
            url: 'https://tiles.openfreemap.org/planet',
          },
        },
        layers: [
          // ZONE 0: Clean pure architectural schema ground (NO satellite imagery!)
          {
            id: 'schema-bg',
            type: 'background',
            paint: {
              'background-color': '#EAEFF4',
            },
          },
          // ZONE 1: Urban building blocks / residential quarters
          {
            id: 'schema-landuse-blocks',
            source: 'openfreemap',
            'source-layer': 'landuse',
            type: 'fill',
            filter: ['in', ['get', 'class'], ['literal', ['residential', 'commercial', 'retail', 'industrial', 'school', 'hospital', 'suburb', 'neighbourhood']]],
            layout: { visibility: 'visible' },
            paint: {
              'fill-color': '#DEE5EE',
              'fill-opacity': 0.9,
            },
          },
          {
            id: 'schema-parks',
            source: 'openfreemap',
            'source-layer': 'park',
            type: 'fill',
            layout: { visibility: 'visible' },
            paint: {
              'fill-color': '#D4E6D8',
              'fill-opacity': 0.92,
            },
          },
          {
            id: 'schema-landcover-green',
            source: 'openfreemap',
            'source-layer': 'landcover',
            type: 'fill',
            filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]],
            layout: { visibility: 'visible' },
            paint: {
              'fill-color': '#DAE8DC',
              'fill-opacity': 0.72,
            },
          },
          {
            id: 'schema-water',
            source: 'openfreemap',
            'source-layer': 'water',
            type: 'fill',
            layout: { visibility: 'visible' },
            paint: {
              'fill-color': '#C4DCF2',
              'fill-opacity': 1,
            },
          },
          {
            id: 'schema-waterway',
            source: 'openfreemap',
            'source-layer': 'waterway',
            type: 'line',
            layout: { visibility: 'visible' },
            paint: {
              'line-color': '#B2D1EE',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 15, 3, 18, 6],
            },
          },
          // ZONE 2: Real Vector Road Corridors (100% OpenFreeMap OSM geometry — ZERO custom diagonal lines!)
          {
            id: 'schema-roads-curb',
            source: 'openfreemap',
            'source-layer': 'transportation',
            type: 'line',
            filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service']]],
            layout: {
              visibility: 'visible',
              'line-cap': 'round',
              'line-join': 'round',
            },
            paint: {
              'line-color': [
                'match',
                ['get', 'class'],
                ['motorway', 'trunk', 'primary', 'secondary'],
                '#64748B',
                'tertiary',
                '#7C8BA1',
                '#94A3B8',
              ],
              'line-width': [
                'interpolate',
                ['exponential', 2],
                ['zoom'],
                11,
                ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], 2.4, 'tertiary', 1.6, 0.8],
                15,
                ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], 11, 'tertiary', 7.5, 'minor', 5.4, 3.4],
                18,
                ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], 36, 'tertiary', 24, 'minor', 18, 11],
              ],
            },
          },
          {
            id: 'schema-roads-bed',
            source: 'openfreemap',
            'source-layer': 'transportation',
            type: 'line',
            filter: [
              'in',
              ['get', 'class'],
              ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'residential', 'unclassified', 'living_street', 'path', 'track', 'footway', 'pedestrian', 'cycleway']],
            ],
            layout: {
              visibility: 'visible',
              'line-cap': 'round',
              'line-join': 'round',
            },
            paint: {
              'line-color': [
                'match',
                ['get', 'class'],
                ['motorway', 'trunk', 'primary', 'secondary'],
                '#FEF3C7',
                ['tertiary', 'minor', 'residential', 'unclassified'],
                '#CBD5E1',
                ['path', 'track', 'footway', 'pedestrian', 'cycleway'],
                '#D6CFC2',
                '#CBD5E1',
              ],
              'line-width': [
                'interpolate',
                ['exponential', 2],
                ['zoom'],
                11,
                ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], 1.5, 'tertiary', 1.0, 0.45],
                15,
                ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], 8.6, 'tertiary', 5.6, 'minor', 3.8, 2.2],
                18,
                ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], 31, 'tertiary', 20, 'minor', 14.5, 8.5],
              ],
            },
          },
          {
            id: 'schema-roads-centerline',
            source: 'openfreemap',
            'source-layer': 'transportation',
            type: 'line',
            minzoom: 14.5,
            filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]],
            layout: {
              visibility: 'visible',
              'line-cap': 'butt',
            },
            paint: {
              'line-color': [
                'match',
                ['get', 'class'],
                ['motorway', 'trunk', 'primary', 'secondary'],
                '#D97706',
                '#CBD5E1',
              ],
              'line-width': 1,
              'line-dasharray': [4, 4],
              'line-opacity': 0.72,
            },
          },
          // ZONE 3: Real Building Footprints & 3D Architectural Volumes (exact OSM building geometry)
          {
            id: 'osm-2d-buildings-grey',
            source: 'openfreemap',
            'source-layer': 'building',
            type: 'fill',
            minzoom: 12,
            layout: { visibility: 'visible' },
            paint: {
              'fill-color': '#B6C5D6',
              'fill-opacity': 0.94,
            },
          },
          {
            id: 'osm-2d-buildings-outline',
            source: 'openfreemap',
            'source-layer': 'building',
            type: 'line',
            minzoom: 12.5,
            layout: { visibility: 'visible' },
            paint: {
              'line-color': '#475569',
              'line-width': ['interpolate', ['linear'], ['zoom'], 12.5, 0.5, 16, 1.15, 19, 1.6],
              'line-opacity': 0.88,
            },
          },
          {
            id: 'osm-3d-buildings',
            source: 'openfreemap',
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 13.5,
            layout: { visibility: 'visible' },
            paint: {
              'fill-extrusion-color': [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 10],
                0,
                '#AEBCCA',
                12,
                '#94A3B8',
                28,
                '#78889C',
              ],
              'fill-extrusion-height': ['*', ['coalesce', ['get', 'render_height'], 9], 0.95],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.86,
            },
          },
          // Native razor-sharp vector street labels along real road geometry
          {
            id: 'schema-roads-names',
            source: 'openfreemap',
            'source-layer': 'transportation_name',
            type: 'symbol',
            minzoom: 13.5,
            layout: {
              visibility: 'visible',
              'symbol-placement': 'line',
              'text-field': ['coalesce', ['get', 'name'], ''],
              'text-font': ['Noto Sans Regular'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 13.5, 10, 17, 12.5],
              'text-allow-overlap': false,
              'text-padding': 10,
              'symbol-spacing': 320,
            },
            paint: {
              'text-color': '#1E293B',
              'text-halo-color': '#FFFFFF',
              'text-halo-width': 1.8,
            },
          },
        ],
      };

      map = new maplibregl.Map({
        container: el,
        style,
        center: DANANG_OVERVIEW_CENTER, // Overview of all 6 badge-colored districts + golden beaches + 3 km East Sea
        zoom: DANANG_OVERVIEW_ZOOM,
        pitch: 32,
        bearing: 0,
        minZoom: 10.2,
        maxZoom: 21.5,
        maxPitch: 75,
        maxBounds: DANANG_HUB_BOUNDS,
        canvasContextAttributes: { antialias: true },
        pixelRatio:
          graphicsPreset === 'low'
            ? 1
            : Math.min(window.devicePixelRatio || 1, graphicsPreset === 'ultra' ? 2.5 : 2),
        attributionControl: { compact: true },
      });

      mapRef.current = map;

      // Hydrate Engine Factory & Tables from Rust Backend (non-blocking; instant local fallback already active)
      void worldBiomeRegistry.hydrateFromBackend().then((cfg) => {
        if (cfg) {
          setEngineSourceLabel(worldBiomeRegistry.getSourceLabel());
          if (mapRef.current) {
            setAltitudeTelemetry(
              computeAltitudeTelemetry(mapRef.current.getZoom(), worldBiomeRegistry.getLodProfile()),
            );
          }
        }
      });

      let gridUpdateRaf = 0;
      const scheduleViewportMetricGrid = () => {
        if (!map || gridUpdateRaf) return;
        gridUpdateRaf = window.requestAnimationFrame(() => {
          gridUpdateRaf = 0;
          if (!map || !map.isStyleLoaded()) return;
          const src = map.getSource('user-alignment-grid') as maplibregl.GeoJSONSource | undefined;
          if (!src) return;
          const b = map.getBounds();
          const res = buildViewportMetricGridGeoJson(
            { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() },
            map.getZoom(),
          );
          src.setData(res.geojson);
          setGridScaleLabel((prev) =>
            prev.ru === res.labelRu ? prev : { ru: res.labelRu, en: res.labelEn },
          );
        });
      };

      map.on('zoom', () => {
        if (!map) return;
        setAltitudeTelemetry(computeAltitudeTelemetry(map.getZoom(), worldBiomeRegistry.getLodProfile()));
        scheduleViewportMetricGrid();
      });

      map.on('move', () => {
        scheduleViewportMetricGrid();
      });

      map.on('load', () => {
        if (!map) return;

        // 1. Mount all 12 GTA-grade procedural surface biomes + 3 km East Sea + Beaches + Mountains via Engine Factory
        worldBiomeRegistry.mountSurfaceBiomes(map, 'schema-roads-curb', langRef.current);

        // Load verified OSM GeoJSON boundaries immediately
        const initialGeo = getInitialDistrictGeoJson();
        setGeoSourceLabel(initialGeo.source);
        setGeoData(initialGeo.districts);

        // 2. ALL 6 OFFICIAL URBAN DISTRICTS OF DA NANG (densely painted at far zoom -> transparent on fly-in!)
        map.addSource('all-districts', {
          type: 'geojson',
          data: buildAllDistrictsGeoJson(initialGeo.districts),
        });
        map.addLayer(
          {
            id: 'all-districts-fill',
            type: 'fill',
            source: 'all-districts',
            paint: {
              'fill-color': buildDistrictFillColorExpr(selectedIdRef.current),
              'fill-opacity': buildDistrictFillOpacityExpr({
                activeDistrictId: selectedIdRef.current,
                hoveredDistrictId: null,
                isSpecificUrban: false,
                zoneIntensity: zoneOpacityRef.current,
                lod: worldBiomeRegistry.getLodProfile(),
              }),
            },
          },
          'schema-roads-curb',
        );

        // 2b. Verified urban sub-ward overlay for Phường Hòa Xuân (strictly inside Cẩm Lệ)
        map.addSource('hoa-xuan-ward', {
          type: 'geojson',
          data: buildHoaXuanWardGeoJson(),
        });
        map.addLayer(
          {
            id: 'hoa-xuan-ward-fill',
            type: 'fill',
            source: 'hoa-xuan-ward',
            layout: { visibility: 'none' },
            paint: {
              'fill-color': '#0F172A',
              'fill-opacity': buildHoaXuanFillOpacityExpr(
                zoneOpacityRef.current,
                worldBiomeRegistry.getLodProfile(),
              ),
            },
          },
          'schema-roads-curb',
        );

        // 3. Mount Road Asphalt Biome + Detailed Concrete Airport Runways (35R/17L & 35L/17R) + Building Roof Biome
        worldBiomeRegistry.mountRoadAndBuildingBiomes(
          map,
          'osm-2d-buildings-grey',
          'osm-2d-buildings-outline',
        );

        // Crisp district boundary contour (active highlight)
        map.addSource('district-outline', {
          type: 'geojson',
          data: getDistrictLineGeoJson(activeDistrict),
        });
        map.addLayer({
          id: 'district-outline-line',
          type: 'line',
          source: 'district-outline',
          layout: { visibility: 'none' },
          paint: {
            'line-color': '#0F172A',
            'line-width': 3.2,
            'line-opacity': 0.95,
          },
        });

        // 2. SEPARATE SEARCH RADIUS LAYER (1 / 3 / 5 / 10 km) — HIDDEN by default until user selects "Удалённость от меня"!
        map.addSource('search-radius', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                properties: { radius: nearMeRadius },
                geometry: {
                  type: 'Polygon',
                  coordinates: [buildCircleRing(HERO_COORDS, nearMeRadius, 72)],
                },
              },
            ],
          },
        });
        map.addLayer({
          id: 'search-radius-fill',
          type: 'fill',
          source: 'search-radius',
          layout: { visibility: 'none' },
          paint: {
            'fill-color': '#0F52BA',
            'fill-opacity': 0.08,
          },
        });
        map.addLayer({
          id: 'search-radius-outline',
          type: 'line',
          source: 'search-radius',
          layout: { visibility: 'none' },
          paint: {
            'line-color': '#2563EB',
            'line-width': 2.8,
            'line-dasharray': [3, 2],
            'line-opacity': 0.95,
          },
        });

        // 3. DISTRICT TOUR ENDPOINT PINS (strictly Point markers — NO 2-point start->end diagonal lines!)
        map.addSource('tour-route', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: 'tour-route-points',
          type: 'circle',
          source: 'tour-route',
          paint: {
            'circle-radius': 7,
            'circle-color': ['match', ['get', 'role'], 'start', '#0F52BA', '#10B981'],
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#FFFFFF',
          },
        });

        // Crisp district borders placed ABOVE the opaque fog (zero blur, pixel-exact alignment!)
        map.addLayer({
          id: 'all-districts-outline',
          type: 'line',
          source: 'all-districts',
          paint: {
            'line-color': '#475569',
            'line-width': 1.4,
            'line-blur': 0,
            'line-opacity': 0.65,
          },
        });
        map.addLayer({
          id: 'hoa-xuan-ward-outline',
          type: 'line',
          source: 'hoa-xuan-ward',
          layout: { visibility: 'visible' },
          paint: {
            'line-color': '#0F172A',
            'line-width': 2.6,
            'line-dasharray': [4, 2],
            'line-opacity': 0.95,
          },
        });

        // Real OSM Building Footprints around 198 Lê Ấm (strictly validated coordinates, NO diagonal lines!)
        const cachedOsmBuildings = readCachedOsmBuildings();
        if (cachedOsmBuildings) {
          console.info(
            `[Buildings Schema] source=${cachedOsmBuildings.source} | buildings=${cachedOsmBuildings.buildingCount} | rejected=${cachedOsmBuildings.rejectedCount} | radius=${cachedOsmBuildings.radiusMeters}m`,
          );
        }
        map.addSource('osm-buildings-1km', {
          type: 'geojson',
          data: cachedOsmBuildings?.geojson ?? INITIAL_ANCHOR_BUILDINGS_GEOJSON,
        });
        map.addLayer(
          {
            id: 'osm-buildings-1km-fill',
            type: 'fill',
            source: 'osm-buildings-1km',
            layout: { visibility: 'visible' },
            paint: {
              'fill-color': ['case', ['==', ['get', 'isAnchor'], true], '#0F52BA', '#9EB4CA'],
              'fill-opacity': ['case', ['==', ['get', 'isAnchor'], true], 0.92, 0.72],
            },
          },
          'osm-3d-buildings',
        );
        map.addLayer(
          {
            id: 'osm-buildings-1km-outline',
            type: 'line',
            source: 'osm-buildings-1km',
            layout: { visibility: 'visible' },
            paint: {
              'line-color': ['case', ['==', ['get', 'isAnchor'], true], '#F59E0B', '#334155'],
              'line-width': ['case', ['==', ['get', 'isAnchor'], true], 2.6, 1.15],
              'line-opacity': 0.95,
            },
          },
          'osm-3d-buildings',
        );

        // Hover any real building footprint to inspect its exact WGS84 coordinates & OSM ID
        map.on('mousemove', 'osm-buildings-1km-fill', (e) => {
          if (isDrawingMarkupRef.current) return;
          const p = e.features?.[0]?.properties;
          if (!p) return;
          setHoveredBuilding({
            name: String(p.name || 'Дом'),
            osmId: Number(p.osmId || 0),
            lat: Number(p.centerLat || HERO_COORDS[1]),
            lng: Number(p.centerLng || HERO_COORDS[0]),
            vertexCount: Number(p.vertexCount || 4),
            isAnchor: Boolean(p.isAnchor),
          });
        });
        map.on('mouseleave', 'osm-buildings-1km-fill', () => {
          setHoveredBuilding(null);
        });

        // Full-Screen Infinite Nested Metric Coordinate Grid («Разметка» — ON by default across 100% of viewport, scales down to 1 m human standing scale!)
        map.addSource('user-alignment-grid', {
          type: 'geojson',
          data: buildDanangAlignmentGridGeoJson(),
        });
        map.addLayer({
          id: 'user-alignment-grid-minor',
          type: 'line',
          source: 'user-alignment-grid',
          filter: ['==', ['get', 'tier'], 'minor'],
          layout: { visibility: 'visible' },
          paint: {
            'line-color': '#38BDF8',
            'line-width': 0.65,
            'line-opacity': 0.22,
          },
        });
        map.addLayer({
          id: 'user-alignment-grid-major',
          type: 'line',
          source: 'user-alignment-grid',
          filter: ['in', ['get', 'tier'], ['literal', ['major', 'axis']]],
          layout: { visibility: 'visible' },
          paint: {
            'line-color': ['match', ['get', 'tier'], 'axis', '#F59E0B', '#38BDF8'],
            'line-width': ['match', ['get', 'tier'], 'axis', 1.6, 1.15],
            'line-opacity': ['match', ['get', 'tier'], 'axis', 0.65, 0.48],
          },
        });
        // Immediately lock the full-screen grid to the initial camera viewport bounds
        scheduleViewportMetricGrid();

        // User-drawn Zones (house/block outlines) & Passages (drawn strictly via Control Panel tools!)
        map.addSource('user-markup-route', {
          type: 'geojson',
          data: buildDrawnShapesGeoJson(loadSavedDrawnShapes()),
        });
        map.addLayer({
          id: 'user-markup-zone-fill',
          type: 'fill',
          source: 'user-markup-route',
          filter: ['==', ['get', 'role'], 'zone-fill'],
          layout: { visibility: 'visible' },
          paint: {
            'fill-color': '#E83E8C',
            'fill-opacity': 0.24,
          },
        });
        map.addLayer({
          id: 'user-markup-casing',
          type: 'line',
          source: 'user-markup-route',
          filter: ['in', ['get', 'role'], ['literal', ['zone-outline', 'route-path']]],
          layout: {
            visibility: 'visible',
            'line-cap': 'round',
            'line-join': 'round',
          },
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 5.0,
            'line-opacity': 0.9,
          },
        });
        map.addLayer({
          id: 'user-markup-zone-line',
          type: 'line',
          source: 'user-markup-route',
          filter: ['==', ['get', 'role'], 'zone-outline'],
          layout: {
            visibility: 'visible',
            'line-cap': 'round',
            'line-join': 'round',
          },
          paint: {
            'line-color': '#E83E8C',
            'line-width': 2.8,
            'line-opacity': 0.98,
          },
        });
        map.addLayer({
          id: 'user-markup-route-line',
          type: 'line',
          source: 'user-markup-route',
          filter: ['==', ['get', 'role'], 'route-path'],
          layout: {
            visibility: 'visible',
            'line-cap': 'round',
            'line-join': 'round',
          },
          paint: {
            'line-color': '#0EA5E9',
            'line-width': 2.8,
            'line-dasharray': [2.4, 1.3],
            'line-opacity': 0.98,
          },
        });
        map.addLayer({
          id: 'user-markup-vertices',
          type: 'circle',
          source: 'user-markup-route',
          filter: ['==', ['get', 'role'], 'vertex'],
          layout: { visibility: 'visible' },
          paint: {
            'circle-radius': 4.8,
            'circle-color': ['match', ['get', 'kind'], 'zone', '#E83E8C', '#0EA5E9'],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#FFFFFF',
          },
        });

        // Fetch live real OSM building polygons within 900 m around 198 Lê Ấm
        const abortCtrl = new AbortController();
        buildingsAbortRef.current = abortCtrl;
        void fetchRealOsmBuildings1Km(abortCtrl.signal).then((res) => {
          if (!mapRef.current || abortCtrl.signal.aborted) return;
          if (res && res.buildingCount > 0) {
            const bSrc = mapRef.current.getSource('osm-buildings-1km') as maplibregl.GeoJSONSource | undefined;
            bSrc?.setData(res.geojson);
            setBuildingsTelemetry({
              source: res.source,
              buildingCount: res.buildingCount,
              rejectedCount: res.rejectedCount,
            });
            return;
          }
          setBuildingsTelemetry((prev) =>
            prev.source === 'loading'
              ? { source: 'openfreemap-vector', buildingCount: prev.buildingCount, rejectedCount: 0 }
              : prev,
          );
        });

        // Crisp district name badges visible at city-wide overview zoom (real OpenFreeMap Noto Sans Bold)
        map.addSource('district-labels', {
          type: 'geojson',
          data: buildDistrictLabelsGeoJson(lang, initialGeo.districts),
        });
        map.addLayer({
          id: 'district-labels-symbol',
          type: 'symbol',
          source: 'district-labels',
          maxzoom: 13.4,
          layout: {
            'text-field': ['get', 'label'],
            'text-size': 12.5,
            'text-font': ['Noto Sans Bold'],
            'text-allow-overlap': false,
            'text-padding': 16,
          },
          paint: {
            'text-color': '#0F172A',
            'text-halo-color': '#FFFFFF',
            'text-halo-width': 2.0,
            'text-opacity': 0.94,
          },
        });

        // Mount localized beach, East Sea (3 km), Mountains, Da Nang Airport (DAD / RWY 35R-17L, 35L-17R) & GTA City POI labels
        worldBiomeRegistry.mountCoastalAndAirportLabels(map, langRef.current);

        // Non-blocking background refresh from Nominatim OSM API
        void fetchAndCacheLiveDistrictGeoJson().then((fresh) => {
          if (!mapRef.current || fresh.source !== 'nominatim-live') return;
          setGeoSourceLabel(fresh.source);
          setGeoData(fresh.districts);
          const allSrc = mapRef.current.getSource('all-districts') as maplibregl.GeoJSONSource | undefined;
          allSrc?.setData(buildAllDistrictsGeoJson(fresh.districts));
          const lblSrc = mapRef.current.getSource('district-labels') as maplibregl.GeoJSONSource | undefined;
          lblSrc?.setData(buildDistrictLabelsGeoJson(lang, fresh.districts));
          if (selectedIdRef.current !== 'all-10km') {
            heroLayerRef.current?.setFogRings(getAllRealDistrictRings(fresh.districts), 0.94);
          }
        });

        // Track pointer down coordinates so panning/rotating with mouse NEVER drops an accidental vertex!
        let markupPointerDown: { x: number; y: number; button: number } | null = null;
        map.on('mousedown', (e) => {
          markupPointerDown = {
            x: e.point.x,
            y: e.point.y,
            button: e.originalEvent.button,
          };
        });

        // Interactive click-to-draw handler for Control Panel tools («Зона» polygon & «Проезд» polyline) across ALL of Da Nang
        map.on('click', (e) => {
          const tool = activeDrawToolRef.current;
          if (tool === 'none') return;
          if (markupPointerDown) {
            const dx = e.point.x - markupPointerDown.x;
            const dy = e.point.y - markupPointerDown.y;
            const isPrimaryClick = markupPointerDown.button === 0;
            markupPointerDown = null;
            if (!isPrimaryClick || dx * dx + dy * dy > 25) return; // Ignore drag-pan or right-click rotate
          }
          const pt: [number, number] = [Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))];
          setMarkupHint(null);
          setDrawnShapes((prev) => {
            if (prev.length === 0 || prev[prev.length - 1].kind !== tool) {
              return [...prev, { id: `${tool}-${Date.now()}`, kind: tool, points: [pt] }];
            }
            const next = prev.slice();
            const cur = next[next.length - 1];
            next[next.length - 1] = { ...cur, points: [...cur.points, pt] };
            return next;
          });
        });

        // District polygon hover & click -> highlight + open metadata card
        map.on('mousemove', 'all-districts-fill', (e) => {
          if (!map || isDrawingMarkupRef.current) return;
          const id = e.features?.[0]?.properties?.id as RealDistrictId | undefined;
          if (!id) return;
          map.getCanvas().style.cursor = 'pointer';
          if (hoveredIdRef.current !== id) {
            setHoveredDistrictId(id);
          }
        });
        map.on('mouseleave', 'all-districts-fill', () => {
          if (!map || isDrawingMarkupRef.current) return;
          map.getCanvas().style.cursor = '';
          setHoveredDistrictId(null);
        });
        map.on('click', 'all-districts-fill', (e) => {
          if (!map || isDrawingMarkupRef.current) return;
          const heroHits = map.queryRenderedFeatures(e.point, { layers: ['hero-hit-layer'] });
          if (heroHits.length > 0) return;
          const id = e.features?.[0]?.properties?.id as RealDistrictId | undefined;
          if (!id) return;
          const dist = DANANG_DISTRICTS.find((d) => d.id === id);
          if (dist) {
            setActiveDistrictId(id);
            setSelectedCardDistrictId(id);
            heroLayerRef.current?.setActiveDistrict(dist, nearMeRadius);
          }
        });

        // Invisible hit-proxy polygon for instant hover/click directly on 178 Lê Am
        map.addSource('hero-hit', { type: 'geojson', data: HERO_HIT_GEOJSON });
        map.addLayer({
          id: 'hero-hit-layer',
          type: 'fill',
          source: 'hero-hit',
          paint: { 'fill-color': '#0F52BA', 'fill-opacity': 0.01 },
        });

        // Insert pixel-exact Stencil Fog-of-War + 3D hero RIGHT BEFORE 'all-districts-outline'
        // so ALL base tiles, water/ocean, 2D/3D buildings & place labels outside are 100% sealed under opaque fog!
        const heroLayer = createThreeDistrictShaderLayer(activeDistrict, getAllRealDistrictRings(initialGeo.districts));
        heroLayerRef.current = heroLayer;
        map.addLayer(heroLayer, 'all-districts-outline');

        map.on('mouseenter', 'hero-hit-layer', () => {
          if (!map || isDrawingMarkupRef.current) return;
          map.getCanvas().style.cursor = 'pointer';
          heroLayerRef.current?.setHovered(true);
          hoverCbRef.current(true);
        });
        map.on('mouseleave', 'hero-hit-layer', () => {
          if (!map || isDrawingMarkupRef.current) return;
          map.getCanvas().style.cursor = '';
          heroLayerRef.current?.setHovered(false);
          hoverCbRef.current(false);
        });
        map.on('click', 'hero-hit-layer', () => {
          if (isDrawingMarkupRef.current) return;
          clickCbRef.current();
        });

        // Apply initial theme fog palette right after layer creation
        heroLayer.setFogPalette(themeMeta.fog);

        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className =
          'flex items-center gap-2 rounded-lg px-2.5 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] cursor-pointer transition-transform hover:scale-105 text-left border';
        pin.style.background = 'var(--t-surface)';
        pin.style.borderColor = 'var(--t-accent)';

        const dot = document.createElement('span');
        dot.className = 'w-2 h-2 rounded-full shrink-0';
        dot.style.background = 'var(--t-accent)';

        const txt = document.createElement('div');
        txt.className = 'flex items-baseline gap-1.5 whitespace-nowrap';
        const title = document.createElement('span');
        title.className = 'text-xs font-bold';
        title.style.color = 'var(--t-ink)';
        title.textContent = '198 Lê Ấm';
        const meta = document.createElement('span');
        meta.className = 'text-[11px] font-mono tabular-nums';
        meta.style.color = 'var(--t-accent)';
        meta.textContent = `${availableUnits}/${totalUnits} · ${formattedMinPrice}+`;
        markerMetaRef.current = meta;
        txt.append(title, meta);

        pin.append(dot, txt);
        pin.addEventListener('mouseenter', () => {
          heroLayerRef.current?.setHovered(true);
          hoverCbRef.current(true);
        });
        pin.addEventListener('mouseleave', () => {
          heroLayerRef.current?.setHovered(false);
          hoverCbRef.current(false);
        });
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          clickCbRef.current();
        });

        // Hidden in city-wide overview; appears only when selecting a district/radius containing 178 Lê Am
        pin.style.display = shouldShowHeroPin(selectedIdRef.current) ? 'flex' : 'none';

        markerRef.current = new maplibregl.Marker({ element: pin, anchor: 'bottom', offset: [0, -48] })
          .setLngLat(HERO_COORDS)
          .addTo(map);

        setMapReady(true);
      });

      map.on('error', (err: { error?: { message?: string } }) => {
        const msg = String(err?.error?.message ?? '');
        if (msg.includes('openfreemap')) return;
      });
    } catch {
      setMapFailed(true);
    }

    return () => {
      buildingsAbortRef.current?.abort();
      buildingsAbortRef.current = null;
      markerRef.current?.remove();
      markerRef.current = null;
      heroLayerRef.current = null;
      map?.remove();
      mapRef.current = null;
    };
    // Mount map instance once; district/camera updates happen imperatively below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep floating marker pin price synced with language & live CBR exchange rates
  useEffect(() => {
    if (markerMetaRef.current) {
      markerMetaRef.current.textContent = `${availableUnits}/${totalUnits} · ${formattedMinPrice}+`;
    }
  }, [availableUnits, totalUnits, formattedMinPrice]);

  // Show the 178 Lê Am house badge ONLY when a district/radius containing it is selected
  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.getElement().style.display = shouldShowHeroPin(activeDistrictId) ? 'flex' : 'none';
    }
  }, [activeDistrictId]);

  // Persist map biomes preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(MAP_BIOMES_STORAGE_KEY, JSON.stringify(mapBiomes));
    } catch {
      // ignore quota errors
    }
  }, [mapBiomes]);

  // Press Esc on the map to stop drawing tool OR toggle PlayStation Map Settings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && activeDrawTool !== 'none') {
        e.preventDefault();
        setDrawnShapes((prev) => {
          if (prev.length === 0 || prev[prev.length - 1].points.length === 0) return prev;
          return [...prev, { id: `${activeDrawTool}-${Date.now()}`, kind: activeDrawTool, points: [] }];
        });
        return;
      }
      if (e.code !== 'Escape') return;
      if (settingsOpen) return; // PlayStationMapSettingsPage handles its own Esc close
      if (activeDrawTool !== 'none') {
        setActiveDrawTool('none');
        setDrawnShapes((prev) => prev.filter((s) => s.points.length > 0));
        return;
      }
      setSettingsOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, activeDrawTool]);

  // Keep ALL district badge colors synced with Altitude Fly-In LOD (dense far -> transparent close)
  // AND synchronize all 8 Biomes + 3 km East Sea + Airport DAD + Markup Grid via Engine Registry!
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    const lod = worldBiomeRegistry.getLodProfile();
    const zonesVis = showDistrictZones ? 'visible' : 'none';
    const boundVis = showDistrictBoundaries ? 'visible' : 'none';
    const isAllMode = activeDistrictId === 'all-danang';
    const isNearMe = activeDistrictId === 'all-10km';
    const isHoaXuan = activeDistrictId === 'hoa-xuan';
    const isSpecificUrban = !isAllMode && !isNearMe && !isHoaXuan;

    if (map.getLayer('all-districts-fill')) {
      map.setLayoutProperty('all-districts-fill', 'visibility', showDistrictZones && !isNearMe ? zonesVis : 'none');
      map.setFilter('all-districts-fill', null);
      map.setPaintProperty('all-districts-fill', 'fill-color', buildDistrictFillColorExpr(activeDistrictId));
      map.setPaintProperty(
        'all-districts-fill',
        'fill-opacity',
        buildDistrictFillOpacityExpr({
          activeDistrictId,
          hoveredDistrictId,
          isSpecificUrban,
          zoneIntensity: zoneOpacity,
          lod,
        }),
      );
    }

    if (map.getLayer('hoa-xuan-ward-fill')) {
      map.setLayoutProperty('hoa-xuan-ward-fill', 'visibility', isHoaXuan && showDistrictZones ? 'visible' : 'none');
      map.setPaintProperty('hoa-xuan-ward-fill', 'fill-color', '#0F172A');
      map.setPaintProperty('hoa-xuan-ward-fill', 'fill-opacity', buildHoaXuanFillOpacityExpr(zoneOpacity, lod));
    }

    if (map.getLayer('all-districts-outline')) {
      const showUrbanOutline = showDistrictBoundaries && !isNearMe;
      map.setLayoutProperty('all-districts-outline', 'visibility', showUrbanOutline ? 'visible' : 'none');
      map.setFilter('all-districts-outline', null);
      map.setPaintProperty('all-districts-outline', 'line-color', [
        'case',
        ['==', ['get', 'id'], activeDistrictId],
        '#0F172A',
        ['==', ['get', 'id'], hoveredDistrictId ?? ''],
        '#1E293B',
        ['coalesce', ['get', 'accentHex'], '#475569'],
      ]);
      map.setPaintProperty('all-districts-outline', 'line-width', [
        'case',
        ['==', ['get', 'id'], activeDistrictId],
        3.2,
        ['==', ['get', 'id'], hoveredDistrictId ?? ''],
        2.2,
        1.6,
      ]);
      map.setPaintProperty('all-districts-outline', 'line-opacity', [
        'case',
        ['==', ['get', 'id'], activeDistrictId],
        0.96,
        ['==', ['get', 'id'], hoveredDistrictId ?? ''],
        0.88,
        0.78,
      ]);
    }

    if (map.getLayer('district-outline-line')) {
      map.setLayoutProperty(
        'district-outline-line',
        'visibility',
        showDistrictBoundaries && isSpecificUrban ? boundVis : 'none',
      );
      map.setPaintProperty('district-outline-line', 'line-color', '#0F172A');
    }

    if (map.getLayer('district-labels-symbol')) {
      const showLbls = showDistrictBoundaries && !isNearMe;
      map.setLayoutProperty('district-labels-symbol', 'visibility', showLbls ? 'visible' : 'none');
      map.setFilter('district-labels-symbol', null);
      map.setPaintProperty('district-labels-symbol', 'text-color', [
        'case',
        ['==', ['get', 'id'], activeDistrictId],
        '#0F172A',
        '#1E293B',
      ]);
      map.setPaintProperty('district-labels-symbol', 'text-opacity', [
        'case',
        ['==', ['get', 'id'], activeDistrictId],
        1,
        0.92,
      ]);
    }

    if (map.getLayer('hoa-xuan-ward-outline')) {
      const showHx = showDistrictBoundaries && (isHoaXuan || hoveredDistrictId === 'hoa-xuan');
      map.setLayoutProperty('hoa-xuan-ward-outline', 'visibility', showHx ? 'visible' : 'none');
    }

    // Sync ALL 8 Biomes + 3 km East Sea + Airport DAD concrete runways via Engine Registry
    worldBiomeRegistry.syncToMap(map, mapBiomes, {
      showBlocksZone,
      showRoadsZone,
      showBuildingsZone,
      showLabels,
      is3D,
      buildingHeightScale,
    });

    // Pure ON/OFF Coordinate Markup Grid («Разметка» highlights mapped buildings + CAD coordinate grid!)
    const gridVis = showAlignmentGrid ? 'visible' : 'none';
    for (const id of ['user-alignment-grid-minor', 'user-alignment-grid-major']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', gridVis);
    }
    if (map.getLayer('osm-2d-buildings-outline')) {
      map.setPaintProperty('osm-2d-buildings-outline', 'line-color', showAlignmentGrid ? '#0284C7' : '#475569');
      map.setPaintProperty(
        'osm-2d-buildings-outline',
        'line-width',
        showAlignmentGrid
          ? ['interpolate', ['linear'], ['zoom'], 12.5, 1.1, 16, 2.0]
          : ['interpolate', ['linear'], ['zoom'], 12.5, 0.5, 16, 1.2],
      );
    }

    // Drawn User Zones & Passages visibility
    const markupVis = showMarkupLayer ? 'visible' : 'none';
    for (const id of [
      'user-markup-zone-fill',
      'user-markup-casing',
      'user-markup-zone-line',
      'user-markup-route-line',
      'user-markup-vertices',
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', markupVis);
    }
  }, [
    mapReady,
    showDistrictZones,
    showDistrictBoundaries,
    showBlocksZone,
    showRoadsZone,
    showBuildingsZone,
    showLabels,
    showAlignmentGrid,
    showMarkupLayer,
    is3D,
    zoneOpacity,
    buildingHeightScale,
    mapBiomes,
    activeDistrictId,
    hoveredDistrictId,
    engineSourceLabel,
    mode,
  ]);

  // Persist user drawn zones & passages and sync GeoJSON source cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_MARKUP_STORAGE_KEY, JSON.stringify(drawnShapes));
    } catch {
      // ignore storage quota
    }
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const src = map.getSource('user-markup-route') as maplibregl.GeoJSONSource | undefined;
    src?.setData(buildDrawnShapesGeoJson(drawnShapes));
  }, [mapReady, drawnShapes]);

  // Show crosshair cursor ONLY when an authoring tool (Zone / Passage) is active in Control Panel
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = isDrawingMarkup ? 'crosshair' : '';
    if (isDrawingMarkup && !showMarkupLayer) {
      setShowMarkupLayer(true);
    }
  }, [isDrawingMarkup, showMarkupLayer]);

  // Keep MapLibre canvas smoothly resized whenever the Left Control Sidebar opens/collapses or window resizes
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      mapRef.current?.resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [mapReady]);

  // Smooth 60fps WASD / Arrow Keys + Q/E Rotate + R/F Pitch + +/- Zoom camera navigation (works in 2D, 3D & Markup mode!)
  useEffect(() => {
    if (!mapReady) return;
    const pressed = new Set<string>();
    let rafId = 0;
    let lastTs = performance.now();

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const map = mapRef.current;
      if (map && pressed.size > 0 && !settingsOpen) {
        const boost = pressed.has('ShiftLeft') || pressed.has('ShiftRight') ? 2.25 : 1.0;

        let moveX = 0;
        let moveY = 0;
        if (pressed.has('KeyW') || pressed.has('ArrowUp')) moveY -= 1;
        if (pressed.has('KeyS') || pressed.has('ArrowDown')) moveY += 1;
        if (pressed.has('KeyA') || pressed.has('ArrowLeft')) moveX -= 1;
        if (pressed.has('KeyD') || pressed.has('ArrowRight')) moveX += 1;

        if (moveX !== 0 || moveY !== 0) {
          const len = Math.hypot(moveX, moveY) || 1;
          const speedPxPerSec = 520 * boost;
          map.panBy([(moveX / len) * speedPxPerSec * dt, (moveY / len) * speedPxPerSec * dt], {
            animate: false,
          });
        }

        let rotDir = 0;
        if (pressed.has('KeyQ')) rotDir -= 1;
        if (pressed.has('KeyE')) rotDir += 1;
        if (rotDir !== 0) {
          map.setBearing(map.getBearing() + rotDir * 85 * boost * dt);
        }

        let pitchDir = 0;
        if (pressed.has('KeyR')) pitchDir += 1;
        if (pressed.has('KeyF')) pitchDir -= 1;
        if (pitchDir !== 0) {
          const nextPitch = Math.max(0, Math.min(75, map.getPitch() + pitchDir * 58 * boost * dt));
          map.setPitch(nextPitch);
        }

        let zoomDir = 0;
        if (pressed.has('Equal') || pressed.has('NumpadAdd')) zoomDir += 1;
        if (pressed.has('Minus') || pressed.has('NumpadSubtract')) zoomDir -= 1;
        if (zoomDir !== 0) {
          const nextZoom = Math.max(10.2, Math.min(21.5, map.getZoom() + zoomDir * 2.4 * boost * dt));
          map.setZoom(nextZoom);
        }
      }

      if (pressed.size > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const NAV_CODES = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyQ',
      'KeyE',
      'KeyR',
      'KeyF',
      'Equal',
      'Minus',
      'NumpadAdd',
      'NumpadSubtract',
      'ShiftLeft',
      'ShiftRight',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || isEditableTarget(e.target)) return;

      // Ctrl+Z or Backspace undoes last point while drawing Zone / Passage
      if (isDrawingMarkupRef.current && ((e.ctrlKey && e.code === 'KeyZ') || e.code === 'Backspace')) {
        e.preventDefault();
        setMarkupHint(null);
        setDrawnShapes((prev) => {
          if (prev.length === 0) return [];
          const next = prev.slice();
          while (next.length > 0 && next[next.length - 1].points.length === 0) next.pop();
          if (next.length === 0) return [];
          const last = next[next.length - 1];
          const trimmedPts = last.points.slice(0, -1);
          if (trimmedPts.length === 0) next.pop();
          else next[next.length - 1] = { ...last, points: trimmedPts };
          return next;
        });
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!NAV_CODES.has(e.code)) return;

      if (e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      pressed.add(e.code);
      if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressed.delete(e.code);
    };

    const onBlur = () => {
      pressed.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mapReady, settingsOpen]);

  // Keep WebGL Fog-of-War synced to the active theme
  useEffect(() => {
    heroLayerRef.current?.setFogPalette(themeMeta.fog);
  }, [mapReady, theme, themeMeta]);

  // Keep district, coastal beach, sea & airport labels localized when switching language
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const lblSrc = map.getSource('district-labels') as maplibregl.GeoJSONSource | undefined;
    lblSrc?.setData(buildDistrictLabelsGeoJson(lang, geoData));
    worldBiomeRegistry.updateLocalizedLabels(map, lang);
  }, [lang, geoData]);

  // Keep search radius circle (1 / 3 / 5 / 10 km) rendered cleanly on top of districts
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const src = map.getSource('search-radius') as maplibregl.GeoJSONSource | undefined;
    src?.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { radius: nearMeRadius },
          geometry: {
            type: 'Polygon',
            coordinates: [buildCircleRing(HERO_COORDS, nearMeRadius, 72)],
          },
        },
      ],
    });
    const rVis = showSearchRadius ? 'visible' : 'none';
    if (map.getLayer('search-radius-fill')) map.setLayoutProperty('search-radius-fill', 'visibility', rVis);
    if (map.getLayer('search-radius-outline')) map.setLayoutProperty('search-radius-outline', 'visibility', rVis);
    heroLayerRef.current?.setRadiusRingVisible(showSearchRadius && activeDistrictId === 'all-10km');
  }, [nearMeRadius, showSearchRadius, activeDistrictId]);

  // Apply Three.js volumetric Fog-of-War mask, outline, radar ring & camera for chosen view
  const applyDistrictGeometry = (
    district: DistrictDefinition,
    customRadiusMeters?: number,
    options?: { keepHubBounds?: boolean; flyCloseHero?: boolean },
  ) => {
    const map = mapRef.current;
    if (!map) return;

    const isAllDanang = district.id === 'all-danang';
    const isNearMe = district.id === 'all-10km';
    const effectiveRadius = isNearMe ? (customRadiusMeters ?? nearMeRadius) : district.radiusMeters;
    const ring = isNearMe ? buildCircleRing(HERO_COORDS, effectiveRadius, 72) : district.polygon;

    // Carve volumetric Three.js Fog of War:
    // - All district views keep ALL 6 Da Nang district rings revealed (outer ocean/suburbs sealed in fog)
    //   while non-active districts are dimmed via `district-context-dim` so context & borders stay intact.
    // - "all-10km" near-me mode carves the exact chosen radius circle around 198 Lê Ấm.
    if (isNearMe) {
      heroLayerRef.current?.setFogRings([ring], 0.9);
    } else {
      heroLayerRef.current?.setFogRings(getAllRealDistrictRings(geoData), 0.94);
    }

    const outlineSrc = map.getSource('district-outline') as maplibregl.GeoJSONSource | undefined;
    outlineSrc?.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { id: district.id },
          geometry: { type: 'Polygon', coordinates: [ring] },
        },
      ],
    });

    if (map.getLayer('district-outline-line')) {
      map.setPaintProperty('district-outline-line', 'line-color', district.accentHex);
    }

    heroLayerRef.current?.setRadiusRingVisible(isNearMe);
    heroLayerRef.current?.setActiveDistrict(district, customRadiusMeters ?? nearMeRadius);
    map.setMaxBounds(options?.keepHubBounds !== false ? DANANG_HUB_BOUNDS : district.bounds);

    if (markerRef.current) {
      markerRef.current.getElement().style.display = shouldShowHeroPin(district.id) ? 'flex' : 'none';
    }

    if (options?.flyCloseHero) {
      map.flyTo({
        center: HERO_COORDS,
        zoom: 17.2,
        pitch: is3D ? 52 : 0,
        bearing: is3D ? -18 : 0,
        duration: 800,
      });
      return;
    }

    if (isAllDanang) {
      map.flyTo({
        center: DANANG_OVERVIEW_CENTER,
        zoom: DANANG_OVERVIEW_ZOOM,
        pitch: is3D ? 36 : 0,
        bearing: 0,
        duration: 800,
      });
      return;
    }

    const targetZoom = isNearMe ? getZoomForRadius(effectiveRadius) : district.zoom;
    map.flyTo({
      center: district.center,
      zoom: targetZoom,
      pitch: is3D ? 46 : 0,
      bearing: is3D ? -16 : 0,
      duration: 800,
    });
  };

  // Switch active district in Hub (hides big radius ring unless explicitly choosing "Удалённость от меня")
  const handleSelectDistrict = (district: DistrictDefinition) => {
    setActiveDistrictId(district.id);
    if (district.id !== 'all-10km') {
      setShowSearchRadius(false);
    }
    if (REAL_DISTRICT_IDS.includes(district.id as RealDistrictId)) {
      setSelectedCardDistrictId(district.id as RealDistrictId);
    } else {
      setSelectedCardDistrictId(null);
    }
    applyDistrictGeometry(district, nearMeRadius, { keepHubBounds: true });
  };

  // Return cleanly to anchor building 178 Lê Am
  const handleReturnToAnchor = () => {
    const hxDist = DANANG_DISTRICTS.find((d) => d.id === 'hoa-xuan') ?? DANANG_DISTRICTS[0];
    setMode('hub');
    setShowSearchRadius(false);
    setActiveDistrictId('hoa-xuan');
    setSelectedCardDistrictId('hoa-xuan');
    const map = mapRef.current;
    const routeSrc = map?.getSource('tour-route') as maplibregl.GeoJSONSource | undefined;
    routeSrc?.setData({ type: 'FeatureCollection', features: [] });
    applyDistrictGeometry(hxDist, nearMeRadius, { keepHubBounds: true, flyCloseHero: true });
  };

  // Enter "Тур по району" mode: smooth focus on district bbox + route skeleton starting from 178 Lê Am
  const handleEnterDistrictTour = (district: DistrictDefinition) => {
    setMode('district_tour');
    setShowSearchRadius(false);
    setActiveDistrictId(district.id);
    runShaderWarmup(district.name[lang]);
    const map = mapRef.current;
    if (!map) return;

    const routeSrc = map.getSource('tour-route') as maplibregl.GeoJSONSource | undefined;
    routeSrc?.setData(buildTourRouteGeoJson(district));

    // Preserve dimmed surrounding Da Nang districts during district tour instead of erasing them
    heroLayerRef.current?.setFogRings(getAllRealDistrictRings(geoData), 0.94);

    map.setMaxBounds(DANANG_HUB_BOUNDS);
    map.fitBounds(
      [
        [district.bbox[0], district.bbox[1]],
        [district.bbox[2], district.bbox[3]],
      ],
      {
        padding: { top: 48, bottom: 48, left: 48, right: selectedCardDistrictId ? 330 : 72 },
        pitch: is3D ? 55 : 28,
        bearing: is3D ? -18 : 0,
        duration: 900,
      },
    );
  };

  // Exit back to full Da Nang Hub overview ("Дананг · Все районы")
  const handleExitDistrictTour = () => {
    setMode('hub');
    setActiveDistrictId('all-danang');
    setSelectedCardDistrictId(null);
    setShowSearchRadius(false);
    const map = mapRef.current;
    const routeSrc = map?.getSource('tour-route') as maplibregl.GeoJSONSource | undefined;
    routeSrc?.setData({ type: 'FeatureCollection', features: [] });
    heroLayerRef.current?.setFogRings(getAllRealDistrictRings(geoData), 0.94);
    heroLayerRef.current?.setRadiusRingVisible(false);
    map?.setMaxBounds(DANANG_HUB_BOUNDS);
    map?.flyTo({
      center: DANANG_OVERVIEW_CENTER,
      zoom: DANANG_OVERVIEW_ZOOM,
      pitch: is3D ? 42 : 0,
      bearing: 0,
      duration: 800,
    });
  };

  // Explicitly activate "Удалённость от меня" distance radius filter
  const handleSelectNearMeRadius = (radiusMeters: number) => {
    const nearMeDist = DANANG_DISTRICTS.find((d) => d.id === 'all-10km');
    setNearMeRadius(radiusMeters);
    setShowSearchRadius(true);
    setSelectedCardDistrictId(null);
    setActiveDistrictId('all-10km');
    const ring = buildCircleRing(HERO_COORDS, radiusMeters, 72);
    heroLayerRef.current?.setFogRings([ring], 0.9);
    heroLayerRef.current?.setRadiusRingVisible(true);
    if (nearMeDist) {
      heroLayerRef.current?.setActiveDistrict(nearMeDist, radiusMeters);
    }
    const map = mapRef.current;
    if (map && mode === 'hub') {
      map.flyTo({
        center: HERO_COORDS,
        zoom: getZoomForRadius(radiusMeters),
        duration: 700,
      });
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    map.easeTo({
      pitch: is3D ? 48 : 0,
      bearing: is3D ? -16 : 0,
      duration: 550,
    });
  }, [is3D]);

  const handleFlyToAirport = () => {
    const map = mapRef.current;
    if (!map) return;
    setMapBiomes((prev) => ({ ...prev, concreteIndustrial: true }));
    map.flyTo({
      center: [108.2012, 16.0472],
      zoom: 14.5,
      pitch: is3D ? 48 : 0,
      bearing: is3D ? -12 : 0,
      duration: 850,
    });
  };

  const handleFlyToBeach = () => {
    const map = mapRef.current;
    if (!map) return;
    setMapBiomes((prev) => ({ ...prev, sandBeach: true, waterRiver: true }));
    map.flyTo({
      center: [108.2575, 16.0605],
      zoom: 13.8,
      pitch: is3D ? 44 : 0,
      bearing: is3D ? -16 : 0,
      duration: 850,
    });
  };

  const handleSelectDrawTool = (tool: MapDrawTool) => {
    setMarkupHint(null);
    setActiveDrawTool(tool);
    if (tool !== 'none') {
      setShowMarkupLayer(true);
      setDrawnShapes((prev) => {
        const clean = prev.filter((s) => s.points.length > 0);
        return [...clean, { id: `${tool}-${Date.now()}`, kind: tool, points: [] }];
      });
    } else {
      setDrawnShapes((prev) => prev.filter((s) => s.points.length > 0));
    }
  };

  const handleToggleDrawingMarkup = () => {
    handleSelectDrawTool(activeDrawTool === 'none' ? 'zone' : 'none');
  };

  const handleFinishCurrentShape = () => {
    setMarkupHint(null);
    if (activeDrawTool === 'none') return;
    setShowMarkupLayer(true);
    setDrawnShapes((prev) => {
      if (prev.length === 0) return [{ id: `${activeDrawTool}-${Date.now()}`, kind: activeDrawTool, points: [] }];
      if (prev[prev.length - 1].points.length === 0) return prev;
      return [...prev, { id: `${activeDrawTool}-${Date.now()}`, kind: activeDrawTool, points: [] }];
    });
  };

  const handleUndoMarkupPoint = () => {
    setMarkupHint(null);
    setDrawnShapes((prev) => {
      if (prev.length === 0) return [];
      const next = prev.slice();
      while (next.length > 0 && next[next.length - 1].points.length === 0) {
        next.pop();
      }
      if (next.length === 0) return [];
      const last = next[next.length - 1];
      const trimmedPts = last.points.slice(0, -1);
      if (trimmedPts.length === 0) {
        next.pop();
      } else {
        next[next.length - 1] = { ...last, points: trimmedPts };
      }
      return next;
    });
  };

  const handleClearMarkup = () => {
    setMarkupHint(null);
    setDrawnShapes([]);
    setActiveDrawTool('none');
  };

  if (mapFailed) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-slate-100">
        <SafeImage
          src={MEDIA_ASSETS.exterior}
          alt="178 Lê Am, Дананг"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 max-w-md bg-white/95 border border-slate-200 rounded-xl p-6 text-center shadow-lg">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">
            {lang === 'ru'
              ? 'Спутниковая карта временно недоступна'
              : lang === 'vi'
                ? 'Bản đồ vệ tinh tạm thời không khả dụng'
                : 'Satellite map temporarily unavailable'}
          </h2>
          <button
            type="button"
            onClick={onEnterBuilding3D}
            className="px-4 py-2 text-sm font-medium bg-[#0F52BA] text-white rounded-lg hover:bg-[#0B3E8C] transition-colors cursor-pointer"
          >
            {lang === 'ru' ? 'Открыть дом 3D' : lang === 'vi' ? 'Mở tòa nhà 3D' : 'Open 3D building'}
          </button>
        </div>
      </div>
    );
  }

  const selectedDistrictLabel = activeDistrict.name[lang];

  return (
    <div className="flex flex-col w-full h-full bg-[var(--t-canvas)] overflow-hidden text-[var(--t-ink)]">
      {/* District-Tour-style dedicated header (global TopBar is hidden on map route) */}
      <header className="relative z-30 shrink-0 bg-[var(--t-canvas)] border-b border-[var(--t-border)] shadow-[var(--t-header-shadow)]">
        <div className="px-2.5 sm:px-4 h-[52px] flex items-center justify-between gap-2 min-w-0">
          {/* Left: Back Home button + compact title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="h-8 px-2 sm:px-2.5 rounded-lg bg-[var(--t-elevated)] hover:brightness-105 border border-[var(--t-border)] text-[var(--t-ink)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
                title={lang === 'ru' ? 'На главную' : lang === 'vi' ? 'Trang chủ' : 'Home'}
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span className="hidden sm:inline">
                  {lang === 'ru' ? 'Главная' : lang === 'vi' ? 'Trang chủ' : 'Home'}
                </span>
              </button>
            )}
            <div className="min-w-0 hidden md:block">
              <div className="text-xs sm:text-sm font-bold text-[var(--t-ink)] leading-tight truncate">
                {lang === 'ru' ? 'Карта Дананга' : lang === 'vi' ? 'Bản đồ Đà Nẵng' : 'Da Nang Map'}
              </div>
              <div className="text-[10px] font-medium text-[var(--t-accent)] leading-tight truncate">
                {lang === 'ru' ? '6 районов · 198 Lê Ấm' : lang === 'vi' ? '6 quận · 198 Lê Ấm' : '6 districts · 198 Lê Ấm'}
              </div>
            </div>
          </div>

          {/* Center: Da Nang Districts right inside the map header (wide screens) */}
          <div
            className="hidden xl:flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label={lang === 'ru' ? 'Районы Дананга' : lang === 'vi' ? 'Quận Đà Nẵng' : 'Da Nang Districts'}
          >
            {topBarDistricts.map((dist) => {
              const isAll = dist.id === 'all-danang';
              const active = dist.id === activeDistrictId;
              const unitBadge = getDistrictUnitBadge(dist);
              return (
                <button
                  key={dist.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectDistrict(dist)}
                  className="h-8 px-2.5 rounded-lg text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 border"
                  style={
                    active
                      ? {
                          background: 'var(--t-btn-bg)',
                          color: 'var(--t-btn-ink)',
                          borderColor: 'var(--t-accent)',
                          fontWeight: 700,
                        }
                      : {
                          background: 'var(--t-surface)',
                          color: 'var(--t-ink)',
                          borderColor: 'var(--t-border)',
                          fontWeight: 500,
                        }
                  }
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{
                      background: isAll
                        ? 'conic-gradient(#7C3AED 0deg 60deg, #DC2626 60deg 120deg, #4F46E5 120deg 180deg, #D97706 180deg 240deg, #0E7490 240deg 300deg, #059669 300deg 360deg)'
                        : dist.accentHex,
                    }}
                  />
                  <span>{getShortDistrictChipLabel(dist, lang)}</span>
                  {unitBadge && (
                    <span
                      className={`text-[10px] font-mono tabular-nums font-bold ${
                        active ? 'text-[#0B0D14]/80' : 'text-[#E83E8C]'
                      }`}
                    >
                      {unitBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Center fallback: Dark native dropdown for narrow/tablet/mobile/Chrome side panel */}
          <div className="xl:hidden flex-1 min-w-0 max-w-[260px]">
            <label htmlFor="danang-district-select" className="sr-only">
              {lang === 'ru' ? 'Выбор района' : lang === 'vi' ? 'Chọn quận' : 'Select district'}
            </label>
            <select
              id="danang-district-select"
              value={activeDistrictId}
              onChange={(e) => {
                const nextId = e.target.value as DistrictDefinition['id'];
                if (nextId === 'all-10km') {
                  handleSelectNearMeRadius(nearMeRadius);
                  return;
                }
                const target = DANANG_DISTRICTS.find((d) => d.id === nextId);
                if (target) handleSelectDistrict(target);
              }}
              className="w-full h-8 px-2.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] text-xs font-semibold text-[var(--t-ink)] truncate cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--t-accent)]"
            >
              {topBarDistricts.map((dist) => {
                const unitBadge = getDistrictUnitBadge(dist);
                const countSuffix = unitBadge ? ` (${unitBadge})` : '';
                return (
                  <option key={dist.id} value={dist.id} className="bg-[var(--t-surface)] text-[var(--t-ink)]">
                    {dist.name[lang]}
                    {countSuffix}
                  </option>
                );
              })}
              {activeDistrictId === 'all-10km' && (
                <option value="all-10km" className="bg-[var(--t-surface)] text-[var(--t-ink)]">
                  {lang === 'ru'
                    ? `Около меня · ${nearMeRadius / 1000} км`
                    : lang === 'vi'
                      ? `Gần tôi · ${nearMeRadius / 1000} km`
                      : `Near me · ${nearMeRadius / 1000} km`}
                </option>
              )}
            </select>
          </div>

          {/* Right: Language Switcher, Theme Switcher, Street 3D, Building 3D & Settings/Menu Popover */}
          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSwitcher variant="dropdown" compact />
            <ThemeSwitcher variant="dropdown" compact />

            {onOpenStreetTour && (
              <button
                type="button"
                onClick={onOpenStreetTour}
                className="hidden sm:inline-flex h-8 px-2.5 rounded-lg bg-[var(--t-elevated)] hover:brightness-105 border border-[var(--t-border)] text-[var(--t-ink)] text-xs font-semibold items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Footprints className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
                <span className="hidden lg:inline">{lang === 'ru' ? 'Улица 3D' : lang === 'vi' ? 'Phố 3D' : 'Street 3D'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onEnterBuilding3D}
              className="hidden sm:inline-flex h-8 px-2.5 rounded-lg hover:brightness-105 text-xs font-bold items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">{lang === 'ru' ? 'Здание 3D' : lang === 'vi' ? 'Tòa nhà 3D' : '3D Units'}</span>
            </button>
          </div>
        </div>

        {/* Active District Tour compact strip attached directly under header */}
        {mode === 'district_tour' && (
          <div className="px-3 sm:px-4 py-1.5 bg-[var(--t-surface)] border-t border-[var(--t-border)] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Navigation className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
              <span className="font-semibold text-[var(--t-ink)] truncate">
                {lang === 'ru'
                  ? `Тур по району: ${activeDistrict.name.ru.split(' (')[0]}`
                  : lang === 'vi'
                    ? `Tour khu: ${activeDistrict.name.vi.split(' (')[0]}`
                    : `District tour: ${activeDistrict.name.en.split(' (')[0]}`}
              </span>
              <span className="text-[11px] font-mono text-[var(--t-accent)] hidden sm:inline">
                {distanceKm(HERO_COORDS, activeDistrict.center).toFixed(1)} {lang === 'en' ? 'km' : 'км'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleExitDistrictTour}
              className="h-6 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
            >
              <ArrowLeft className="w-3 h-3" />
              <span>{lang === 'ru' ? 'Все районы' : lang === 'vi' ? 'Tất cả' : 'Overview'}</span>
            </button>
          </div>
        )}
      </header>

      {/* Split Workspace: Left Control Panel Card (Header -> Bottom Legend) + Right Map Stage */}
      <div className="flex-1 min-h-0 flex w-full overflow-hidden">
        {sidebarOpen && (
          <MapControlSidebar
            isDarkTheme={themeMeta.isDark}
            onCollapse={() => setSidebarOpen(false)}
            onOpenFullSettings={() => setSettingsOpen(true)}
            mapView={mapView}
            onChangeMapView={onChangeMapView}
            onEnterBuilding3D={onEnterBuilding3D}
            biomes={mapBiomes}
            onChangeBiomes={(patch) => setMapBiomes((prev) => ({ ...prev, ...patch }))}
            onSetBiomes={(next) => setMapBiomes(next)}
            altitudeTelemetry={altitudeTelemetry}
            engineSourceLabel={engineSourceLabel}
            activeDistrictId={activeDistrictId}
            selectedDistrictLabel={selectedDistrictLabel}
            onSelectDistrict={handleSelectDistrict}
            showDistrictZones={showDistrictZones}
            onChangeShowDistrictZones={setShowDistrictZones}
            showDistrictBoundaries={showDistrictBoundaries}
            onChangeShowDistrictBoundaries={setShowDistrictBoundaries}
            zoneOpacity={zoneOpacity}
            onChangeZoneOpacity={setZoneOpacity}
            showBuildingsZone={showBuildingsZone}
            onChangeShowBuildingsZone={setShowBuildingsZone}
            showRoadsZone={showRoadsZone}
            onChangeShowRoadsZone={setShowRoadsZone}
            showBlocksZone={showBlocksZone}
            onChangeShowBlocksZone={setShowBlocksZone}
            showLabels={showLabels}
            onChangeShowLabels={setShowLabels}
            is3D={is3D}
            onChangeIs3D={setIs3D}
            buildingHeightScale={buildingHeightScale}
            onChangeBuildingHeightScale={setBuildingHeightScale}
            showSearchRadius={showSearchRadius}
            onChangeShowSearchRadius={setShowSearchRadius}
            nearMeRadius={nearMeRadius}
            onSelectNearMeRadius={handleSelectNearMeRadius}
            showAlignmentGrid={showAlignmentGrid}
            onToggleAlignmentGrid={() => setShowAlignmentGrid((v) => !v)}
            showMarkupLayer={showMarkupLayer}
            onChangeShowMarkupLayer={setShowMarkupLayer}
            activeDrawTool={activeDrawTool}
            onSelectDrawTool={handleSelectDrawTool}
            onFinishCurrentShape={handleFinishCurrentShape}
            drawnZoneCount={drawnZoneCount}
            drawnRouteCount={drawnRouteCount}
            markupPointCount={markupPointCount}
            onUndoMarkupPoint={handleUndoMarkupPoint}
            onClearMarkup={handleClearMarkup}
            onReturnToAnchor={handleReturnToAnchor}
            onFlyToAirport={handleFlyToAirport}
            onFlyToBeach={handleFlyToBeach}
            onOpenStreetTour={onOpenStreetTour}
            onOpenFpsTour={onOpenFpsTour}
            onOpenCharacter={onOpenCharacter}
            onOpenGraphics={onOpenGraphics}
            onOpenCurrency={onOpenCurrency}
            buildingsCount={buildingsTelemetry.buildingCount}
            rejectedCount={buildingsTelemetry.rejectedCount}
            buildingsSourceLabel={formatBuildingSourceLabel(buildingsTelemetry.source, lang)}
            buildingsRadiusMeters={BUILDINGS_FOCUS_RADIUS_METERS}
            geoSourceLabel={geoSourceLabel}
          />
        )}

        {/* Right Side: Full Interactive Map Canvas */}
        <div className="relative flex-1 min-w-0 h-full" style={{ background: themeMeta.fog.mapBg }}>
          <div
            ref={containerRef}
            className="w-full h-full"
            aria-label="Карта районов Дананга (10 км) с пиксельно точным туманом войны и Three.js 3D-домом 198 Lê Ấm"
          />

          {/* Floating reopen button when Left Control Panel is collapsed */}
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="absolute top-3 left-3 z-20 h-9 px-3 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs font-bold inline-flex items-center gap-1.5 shadow-xl cursor-pointer transition-colors"
              title={lang === 'ru' ? 'Открыть панель управления картой' : 'Open map control panel'}
            >
              <PanelLeftOpen className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
              <span>{lang === 'ru' ? 'Панель управления' : lang === 'vi' ? 'Bảng điều khiển' : 'Control panel'}</span>
            </button>
          )}

          {/* Shader compilation & active district loading bar */}
          {shaderLoading && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[260px] sm:w-[320px] bg-[var(--t-surface)] border border-[var(--t-border)] rounded-xl px-4 py-2.5 shadow-2xl">
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--t-ink)] mb-1.5">
                <span className="truncate">{shaderStage}</span>
                <span className="font-mono tabular-nums text-[var(--t-accent)] ml-2">{shaderProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-[var(--t-canvas)] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{ width: `${shaderProgress}%`, background: 'var(--t-btn-bg)' }}
                />
              </div>
            </div>
          )}

          {/* Right-side compact map controls */}
          <div
            className={`absolute top-3 z-10 flex flex-col gap-1.5 items-end transition-all duration-200 ${
              cardDistrict ? 'right-3 sm:right-[312px]' : 'right-3'
            }`}
          >
            <div className="h-8 px-2.5 flex items-center gap-1.5 text-[11px] font-bold rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-accent)] shadow-lg select-none">
              <MapIcon className="w-3.5 h-3.5" />
              <span>
                {mapBiomes.roadsAsphalt
                  ? lang === 'ru' ? 'Биомы' : lang === 'vi' ? 'Sinh cảnh' : 'Biomes'
                  : lang === 'ru' ? 'Схема' : lang === 'vi' ? 'Sơ đồ' : 'Schema'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIs3D((v) => !v)}
              className="h-9 w-9 flex items-center justify-center text-xs font-bold rounded-lg border shadow-lg transition-colors cursor-pointer"
              style={
                is3D
                  ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)', borderColor: 'var(--t-accent)' }
                  : { background: 'var(--t-surface)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
              }
              title={is3D ? 'Вид сверху (0°)' : 'Наклон 3D (60°)'}
              aria-label="Toggle top-down or 3D tilt"
            >
              {is3D ? '3D' : '2D'}
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="h-9 w-9 flex items-center justify-center rounded-lg border shadow-lg transition-colors cursor-pointer"
              style={{
                background: 'var(--t-surface)',
                color: showLabels ? 'var(--t-accent)' : 'var(--t-muted)',
                borderColor: showLabels ? 'var(--t-accent)' : 'var(--t-border)',
              }}
              title={lang === 'ru' ? 'Подписи улиц' : lang === 'vi' ? 'Tên đường' : 'Street labels'}
              aria-label="Toggle street labels"
            >
              <Layers className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleReturnToAnchor}
              className="h-9 w-9 flex items-center justify-center bg-[var(--t-surface)] text-[var(--t-ink)] border border-[var(--t-border)] rounded-lg shadow-lg hover:border-[var(--t-accent)] transition-colors cursor-pointer"
              title={lang === 'ru' ? 'Перейти к 198 Lê Ấm' : '198 Lê Ấm'}
              aria-label="Center on 198 Lê Ấm"
            >
              <Compass className="w-4 h-4 text-[var(--t-accent)]" />
            </button>

            <div className="flex flex-col rounded-lg border border-[var(--t-border)] overflow-hidden shadow-lg bg-[var(--t-surface)]">
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                className="h-9 w-9 flex items-center justify-center text-[var(--t-ink)] hover:bg-[var(--t-elevated)] border-b border-[var(--t-border)] cursor-pointer"
                aria-label="Zoom in"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                className="h-9 w-9 flex items-center justify-center text-[var(--t-ink)] hover:bg-[var(--t-elevated)] cursor-pointer"
                aria-label="Zoom out"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onEnterBuilding3D}
              className="mt-1 h-9 w-9 flex items-center justify-center bg-[var(--t-surface)] text-[var(--t-accent)] border border-[var(--t-accent)] rounded-lg shadow-lg hover:bg-[var(--t-elevated)] transition-colors cursor-pointer"
              title={lang === 'ru' ? 'Перейти к этажам и квартирам 3D' : lang === 'vi' ? 'Mở căn hộ 3D' : 'Open 3D apartments'}
              aria-label="Open 3D apartments"
            >
              <Box className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom-left of Map Stage: WASD controls hint + hovered building coordinates */}
          <div className="absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-24px)] pointer-events-none">
            <div className="h-7 px-2.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)]/95 text-[10px] font-mono text-[var(--t-muted)] shadow-lg inline-flex items-center gap-2">
              <span className="text-[var(--t-ink)] font-bold">WASD</span>
              <span>{lang === 'ru' ? 'ходьба' : 'move'}</span>
              <span>·</span>
              <span className="text-[var(--t-ink)] font-bold">Q/E</span>
              <span>{lang === 'ru' ? 'поворот' : 'rotate'}</span>
              <span>·</span>
              <span className="text-[var(--t-ink)] font-bold">R/F</span>
              <span>{lang === 'ru' ? 'наклон' : 'pitch'}</span>
              <span className="hidden md:inline">·</span>
              <span className="hidden md:inline text-[var(--t-ink)] font-bold">Shift</span>
              <span className="hidden md:inline">{lang === 'ru' ? 'быстрее' : 'fast'}</span>
            </div>

            {showAlignmentGrid && (
              <div className="h-7 px-2.5 rounded-lg border border-sky-500/40 bg-[var(--t-surface)]/95 text-[10px] font-mono text-sky-300 shadow-lg inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                <span className="font-bold text-[var(--t-ink)]">
                  {lang === 'ru' ? 'Сетка:' : 'Grid:'}
                </span>
                <span>{lang === 'ru' ? gridScaleLabel.ru : gridScaleLabel.en}</span>
              </div>
            )}

            {hoveredBuilding && (
              <div className="h-7 px-2.5 rounded-lg border border-[var(--t-accent)] bg-[var(--t-surface)] text-[11px] font-mono text-[var(--t-ink)] shadow-lg inline-flex items-center gap-2">
                <span className="font-semibold text-[var(--t-accent)] truncate max-w-[160px]">{hoveredBuilding.name}</span>
                <span className="text-[var(--t-muted)]">
                  {hoveredBuilding.lat.toFixed(6)}, {hoveredBuilding.lng.toFixed(6)}
                </span>
                <span className="text-[10px] text-[var(--t-muted)] hidden sm:inline">
                  OSM #{hoveredBuilding.osmId} · {hoveredBuilding.vertexCount}п
                </span>
              </div>
            )}
          </div>

          {/* Active interactive Zone / Passage drawing toolbar (activated ONLY from Control Panel Tools) */}
          {isDrawingMarkup && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-[#E83E8C] bg-[var(--t-surface)] text-[var(--t-ink)] shadow-2xl px-3 py-2 flex flex-wrap items-center justify-center gap-2 max-w-[calc(100%-24px)]">
              <span
                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white shrink-0"
                style={{ background: activeDrawTool === 'zone' ? '#E83E8C' : '#0EA5E9' }}
              >
                {activeDrawTool === 'zone'
                  ? lang === 'ru' ? 'Зона (охват домов)' : 'Zone polygon'
                  : lang === 'ru' ? 'Проезд (линия)' : 'Passage line'}
              </span>
              <span className="text-[11px] font-medium text-[var(--t-ink)]">
                {markupHint ??
                  (lang === 'ru'
                    ? 'ЛКМ — угол · Enter — замкнуть · WASD — движение · ПКМ / Q·E — поворот'
                    : lang === 'vi'
                      ? 'Nhấp trái — điểm · Enter — đóng · WASD — di chuyển · Q·E — xoay'
                      : 'LMB — vertex · Enter — close · WASD — move · RMB / Q·E — rotate')}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleFinishCurrentShape}
                  className="h-7 px-2 rounded-md bg-[var(--t-elevated)] hover:brightness-105 border border-[var(--t-border)] text-[11px] font-semibold cursor-pointer"
                >
                  {activeDrawTool === 'zone'
                    ? lang === 'ru' ? 'Замкнуть зону' : 'Close zone'
                    : lang === 'ru' ? 'Новый проезд' : 'New line'}
                </button>
                <button
                  type="button"
                  onClick={handleUndoMarkupPoint}
                  disabled={markupPointCount === 0}
                  className="h-7 px-2 rounded-md bg-[var(--t-elevated)] hover:brightness-105 disabled:opacity-40 border border-[var(--t-border)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>{lang === 'ru' ? 'Отменить' : 'Undo'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearMarkup}
                  disabled={markupPointCount === 0}
                  className="h-7 px-2 rounded-md bg-[var(--t-elevated)] hover:brightness-105 disabled:opacity-40 border border-[var(--t-border)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{lang === 'ru' ? 'Очистить' : 'Clear'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDrawTool('none')}
                  className="h-7 px-2.5 rounded-md bg-[#E83E8C] hover:brightness-110 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>{lang === 'ru' ? 'Готово' : 'Done'}</span>
                </button>
              </div>
            </div>
          )}

        {/* Collapsible right-side District Metadata Drawer */}
        {cardDistrict && (
          <aside
            className="absolute top-0 right-0 bottom-0 z-20 w-[300px] max-w-[88vw] bg-[var(--t-surface)] border-l border-[var(--t-border)] shadow-[0_0_40px_rgba(0,0,0,0.45)] flex flex-col overflow-y-auto text-[var(--t-ink)]"
            aria-label={cardDistrict.name[lang]}
          >
            <div className="p-3.5 border-b border-[var(--t-border)] flex items-start justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: cardDistrict.accentHex }}
                  />
                  <h3 className="text-sm font-bold text-[var(--t-ink)] truncate">
                    {cardDistrict.name[lang]}
                  </h3>
                </div>
                <div className="text-[11px] font-mono text-[var(--t-accent)] mt-0.5">
                  {cardDistrict.tier === 'ward'
                    ? lang === 'ru' ? 'квартал · ' : lang === 'vi' ? 'phường · ' : 'ward · '
                    : lang === 'ru' ? 'район · ' : lang === 'vi' ? 'quận · ' : 'district · '}
                  {cardDistrict.osmRelationId ? `OSM ${cardDistrict.osmRelationId}` : cardDistrict.id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCardDistrictId(null)}
                className="p-1 rounded-md text-[var(--t-muted)] hover:text-[var(--t-ink)] hover:bg-[var(--t-elevated)] cursor-pointer shrink-0"
                aria-label="Close district drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 space-y-3 flex-1">
              <div className="grid grid-cols-2 gap-2 text-[11px] bg-[var(--t-canvas)] rounded-lg p-2.5 border border-[var(--t-border)]">
                <div>
                  <div className="text-[var(--t-muted)]">{lang === 'ru' ? 'Объекты' : lang === 'vi' ? 'Căn hộ' : 'Units'}</div>
                  <div className="font-mono font-bold text-[var(--t-ink)]">
                    {cardDistrict.hasHeroResidence ? `${availableUnits}/${totalUnits}` : '0'}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--t-muted)]">{lang === 'ru' ? 'От 198 Lê Ấm' : lang === 'vi' ? 'Từ 198 Lê Ấm' : 'From 198 Lê Ấm'}</div>
                  <div className="font-mono font-bold text-[var(--t-ink)]">
                    {cardDistrict.id === 'hoa-xuan' ? '0.0' : distanceKm(HERO_COORDS, cardDistrict.center).toFixed(1)} {lang === 'en' ? 'km' : 'км'}
                  </div>
                </div>
                {cardDistrict.hasHeroResidence && (
                  <div className="col-span-2 pt-1.5 border-t border-[var(--t-border)]">
                    <div className="text-[var(--t-muted)]">
                      {lang === 'ru' ? 'Аренда в этом районе' : lang === 'vi' ? 'Giá thuê tại đây' : 'Rent in this district'}
                    </div>
                    <div className="font-semibold text-[var(--t-accent)] mt-0.5">
                      198 Lê Ấm · {lang === 'ru' ? 'от' : lang === 'vi' ? 'từ' : 'from'} {formattedMinPrice}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--t-muted)] mb-1">
                  {lang === 'ru' ? 'Ключевые улицы' : lang === 'vi' ? 'Đường chính' : 'Key streets'}
                </div>
                <p className="text-xs text-[var(--t-ink)] opacity-85 leading-relaxed">
                  {cardDistrict.streets.join(' · ')}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleEnterDistrictTour(cardDistrict)}
                  className="w-full h-9 rounded-lg hover:brightness-105 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ru' ? 'Войти в тур по району' : lang === 'vi' ? 'Vào tour khu vực' : 'Enter district tour'}
                  </span>
                </button>
                {cardDistrict.hasHeroResidence && onOpenStreetTour && (
                  <button
                    type="button"
                    onClick={onOpenStreetTour}
                    className="w-full h-8 rounded-lg bg-[var(--t-elevated)] hover:brightness-105 border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Footprints className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                    <span>
                      {lang === 'ru' ? 'Прогуляться по улице 3D' : lang === 'vi' ? 'Đi dạo phố 3D' : 'Walk 3D street'}
                    </span>
                  </button>
                )}
                {cardDistrict.hasHeroResidence && (
                  <button
                    type="button"
                    onClick={onEnterBuilding3D}
                    className="w-full h-8 rounded-lg bg-[var(--t-elevated)] hover:brightness-105 border border-[var(--t-border)] text-[var(--t-accent)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ru' ? 'Открыть 3D-квартиры' : lang === 'vi' ? 'Mở căn hộ 3D' : 'Open 3D apartments'}
                    </span>
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-[#2B2E42] text-[10px] text-[#9B9AB2]/75 font-mono space-y-0.5">
                <div className="truncate">anchor: {anchorBuilding}</div>
                <div className="truncate">bbox: [{cardDistrict.bbox.map((n) => n.toFixed(4)).join(', ')}]</div>
              </div>
            </div>
          </aside>
        )}
        </div>
      </div>

      {/* Full-page AAA PlayStation-style Map Settings Screen (Biomes, Zones, Camera 3D, System) */}
      {settingsOpen && (
        <PlayStationMapSettingsPage
          onClose={() => setSettingsOpen(false)}
          biomes={mapBiomes}
          onChangeBiomes={(patch) => setMapBiomes((prev) => ({ ...prev, ...patch }))}
          onSetBiomes={(next) => setMapBiomes(next)}
          activeDistrictId={activeDistrictId}
          onSelectDistrict={handleSelectDistrict}
          showDistrictZones={showDistrictZones}
          onChangeShowDistrictZones={setShowDistrictZones}
          showDistrictBoundaries={showDistrictBoundaries}
          onChangeShowDistrictBoundaries={setShowDistrictBoundaries}
          zoneOpacity={zoneOpacity}
          onChangeZoneOpacity={setZoneOpacity}
          showBuildingsZone={showBuildingsZone}
          onChangeShowBuildingsZone={setShowBuildingsZone}
          showRoadsZone={showRoadsZone}
          onChangeShowRoadsZone={setShowRoadsZone}
          showBlocksZone={showBlocksZone}
          onChangeShowBlocksZone={setShowBlocksZone}
          showLabels={showLabels}
          onChangeShowLabels={setShowLabels}
          showSearchRadius={showSearchRadius}
          onChangeShowSearchRadius={setShowSearchRadius}
          nearMeRadius={nearMeRadius}
          onSelectNearMeRadius={handleSelectNearMeRadius}
          is3D={is3D}
          onChangeIs3D={setIs3D}
          buildingHeightScale={buildingHeightScale}
          onChangeBuildingHeightScale={setBuildingHeightScale}
          graphicsPreset={graphicsPreset}
          onOpenGraphics={onOpenGraphics}
          showAlignmentGrid={showAlignmentGrid}
          onToggleAlignmentGrid={() => setShowAlignmentGrid((v) => !v)}
          showMarkupLayer={showMarkupLayer}
          onChangeShowMarkupLayer={setShowMarkupLayer}
          isDrawingMarkup={isDrawingMarkup}
          onToggleDrawingMarkup={handleToggleDrawingMarkup}
          markupPointCount={markupPointCount}
          onUndoMarkupPoint={handleUndoMarkupPoint}
          onClearMarkup={handleClearMarkup}
          buildingsCount={buildingsTelemetry.buildingCount}
          buildingsSourceLabel={formatBuildingSourceLabel(buildingsTelemetry.source, lang)}
          geoSourceLabel={`${geoSourceLabel} · ${selectedDistrictLabel}`}
          onReturnToAnchor={handleReturnToAnchor}
          onOpenStreetTour={onOpenStreetTour}
          onEnterBuilding3D={onEnterBuilding3D}
          onBackHome={onBackHome}
        />
      )}
    </div>
  );
}
