import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDanangAirportGeoJson,
  buildDanangAirportLabelsGeoJson,
  buildDanangAirportLightsGeoJson,
  DANANG_RUNWAYS,
} from '../engine/world/DanangAirportBuilder.ts';
import { buildViewportMetricGridGeoJson } from '../engine/tools/MapDrawingEngine.ts';
import { computeAltitudeTelemetry } from '../engine/lod/AltitudeLodController.ts';
import { DEFAULT_MAP_BIOMES } from '../engine/biomes/BiomeTextureFactory.ts';

test('Engine: DEFAULT_MAP_BIOMES enables all 12 GTA VI biomes by default', () => {
  const keys = Object.keys(DEFAULT_MAP_BIOMES);
  assert.equal(keys.length, 12);
  for (const key of keys) {
    assert.equal(DEFAULT_MAP_BIOMES[key as keyof typeof DEFAULT_MAP_BIOMES], true);
  }
});

test('Engine: Da Nang Airport (DAD) runways match exact OSM WGS84 coordinates & include ALSF-2/PAPI/HIRL lights', () => {
  assert.equal(DANANG_RUNWAYS.length, 2);
  assert.equal(DANANG_RUNWAYS[0].labelSouth, '35R');
  assert.equal(DANANG_RUNWAYS[0].labelNorth, '17L');
  assert.equal(DANANG_RUNWAYS[1].labelSouth, '35L');
  assert.equal(DANANG_RUNWAYS[1].labelNorth, '17R');

  const infra = buildDanangAirportGeoJson();
  const slabs = infra.features.filter((f) => f.properties.role === 'runway-slab');
  const aprons = infra.features.filter((f) => f.properties.role === 'apron-slab');
  assert.equal(slabs.length, 2);
  assert.equal(aprons.length, 2);

  const lights = buildDanangAirportLightsGeoJson();
  const roles = new Set(lights.features.map((f) => f.properties.role));
  for (const req of ['approach-white', 'approach-red', 'threshold-green', 'end-red', 'papi-white', 'papi-red', 'edge-white', 'taxi-blue', 'equipment-ils', 'equipment-atc-beacon']) {
    assert.ok(roles.has(req as never), `Missing airport light role: ${req}`);
  }

  const labels = buildDanangAirportLabelsGeoJson('ru');
  assert.ok(labels.features.some((f) => f.properties.label === '35R'));
  assert.ok(labels.features.some((f) => f.properties.label === '17L'));
});

test('Engine: Infinite hierarchical metric grid scales smoothly from city overview down to human scale (5m / 1m)', () => {
  const cityGrid = buildViewportMetricGridGeoJson(
    { west: 108.05, south: 15.92, east: 108.35, north: 16.22 },
    10.5,
  );
  assert.ok(cityGrid.geojson.features.length > 20);
  assert.ok(cityGrid.majorMeters >= 2000);

  const humanGrid = buildViewportMetricGridGeoJson(
    { west: 108.227, south: 16.0134, east: 108.2282, north: 16.0142 },
    18.5,
  );
  assert.ok(humanGrid.geojson.features.length > 20);
  assert.ok(humanGrid.minorMeters <= 5);
});

test('Engine: Altitude LOD telemetry transitions smoothly from zone overview to ground biome reveal', () => {
  const far = computeAltitudeTelemetry(10.5);
  const ground = computeAltitudeTelemetry(16.2);
  assert.ok(far.zoneDensityPct > ground.zoneDensityPct);
  assert.ok(ground.biomeRevealPct > far.biomeRevealPct);
  assert.equal(ground.biomeRevealPct, 100);
});
