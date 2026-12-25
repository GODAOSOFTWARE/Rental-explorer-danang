import * as THREE from 'three';

export interface PbrMaterialMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface ProceduralTexturePack {
  stucco: PbrMaterialMaps;
  teak: PbrMaterialMaps;
  oak: PbrMaterialMaps;
  terrazzo: PbrMaterialMaps;
  linen: PbrMaterialMaps;
  brushedMetal: PbrMaterialMaps;
  concrete: PbrMaterialMaps;
  solar: PbrMaterialMaps;
  cityFacadeMap: THREE.CanvasTexture;
  cityFacadeRoughnessMap: THREE.CanvasTexture;
  cityFacadeEmissiveMap: THREE.CanvasTexture;
  cityGroundMap: THREE.CanvasTexture;
  cityGroundRoughnessMap: THREE.CanvasTexture;
  riverMap: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/** Deterministic fast hash for repeatable procedural noise */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth periodic value noise for seamless tileable PBR maps */
function tileNoise(x: number, y: number, period: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2(x0, y0);
  const b = hash2(x1, y0);
  const c = hash2(x0, y1);
  const d = hash2(x1, y1);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function tileFbm(u: number, v: number, baseFreq: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += tileNoise(u * freq, v * freq, freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/** Convert a scalar heightfield [0..1] into a crisp tangent-space normal map canvas */
function heightToNormalCanvas(height: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      // Sobel filter for smooth, artifact-free Unreal-style tangent normals
      const tl = height[ym * size + xm];
      const t = height[ym * size + x];
      const tr = height[ym * size + xp];
      const l = height[y * size + xm];
      const r = height[y * size + xp];
      const bl = height[yp * size + xm];
      const b = height[yp * size + x];
      const br = height[yp * size + xp];

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(16, maxAnisotropy || 1);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function makePbrSet(
  albedoCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  height: Float32Array,
  size: number,
  normalStrength: number,
  maxAnisotropy: number,
  rx = 1,
  ry = 1,
): PbrMaterialMaps {
  const normalCanvas = heightToNormalCanvas(height, size, normalStrength);
  const map = finalizeTexture(albedoCanvas, true, maxAnisotropy, rx, ry);
  const normalMap = finalizeTexture(normalCanvas, false, maxAnisotropy, rx, ry);
  const roughnessMap = finalizeTexture(roughCanvas, false, maxAnisotropy, rx, ry);
  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** 1. Warm architectural mineral stucco / limewash travertine facade */
function buildStuccoSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const isHSeam = y % 128 < 2;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const isVSeam = x % 128 < 2;
      const macro = tileFbm(u, v, 6, 4);
      const micro = tileFbm(u, v, 32, 2);
      const seam = isHSeam || isVSeam ? 0.35 : 0;

      const h = macro * 0.65 + micro * 0.35 - seam * 0.6;
      height[y * size + x] = h;

      const warmShift = (macro - 0.5) * 18 + (micro - 0.5) * 10 - seam * 26;
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.min(255, Math.max(0, 240 + warmShift));
      aImg.data[idx + 1] = Math.min(255, Math.max(0, 235 + warmShift * 0.96));
      aImg.data[idx + 2] = Math.min(255, Math.max(0, 226 + warmShift * 0.88));
      aImg.data[idx + 3] = 255;

      // Roughness: smooth mineral trowel patches 0.72..0.94
      const rv = Math.round(182 + (1 - macro) * 42 + seam * 28);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.min(255, rv);
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return makePbrSet(albedo, rough, height, size, 2.1, maxAnisotropy, 2, 1);
}

/** 2. Oiled Burmese teak timber louvers & pergola slats */
function buildTeakSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const slatId = Math.floor(x / 32);
      const localX = x % 32;
      const groove = localX < 2 || localX > 30 ? 1 : 0;

      const fiber = tileFbm(u * 2.5 + slatId * 0.17, v * 0.45, 16, 4);
      const rings = Math.sin((localX / 32) * 18 + fiber * 8.5) * 0.5 + 0.5;
      const slatTone = (hash2(slatId, 3) - 0.5) * 26;

      const h = (fiber * 0.45 + rings * 0.35) * (1 - groove * 0.9) - groove * 0.7;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const darkFactor = groove ? 0.34 : 1;
      aImg.data[idx] = Math.min(255, Math.max(0, (158 + slatTone + (rings - 0.5) * 32) * darkFactor));
      aImg.data[idx + 1] = Math.min(255, Math.max(0, (104 + slatTone * 0.72 + (rings - 0.5) * 22) * darkFactor));
      aImg.data[idx + 2] = Math.min(255, Math.max(0, (56 + slatTone * 0.45 + (rings - 0.5) * 14) * darkFactor));
      aImg.data[idx + 3] = 255;

      // Satin oiled wood roughness 0.34..0.68 (darker grooves are rougher)
      const rv = groove ? 235 : Math.round(92 + (1 - rings) * 58 + fiber * 28);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.min(255, rv);
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return makePbrSet(albedo, rough, height, size, 3.2, maxAnisotropy, 2, 1);
}

/** 3. European wide-plank lacquered oak interior flooring */
function buildOakSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  const plankH = 32;
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / plankH);
    const localY = y % plankH;
    const hSeam = localY === 0 || localY === plankH - 1 ? 1 : 0;
    const shift = (row % 2) * 128;

    for (let x = 0; x < size; x++) {
      const shiftedX = (x + shift) % size;
      const col = Math.floor(shiftedX / 128);
      const localX = shiftedX % 128;
      const vSeam = localX === 0 || localX === 127 ? 1 : 0;
      const seam = hSeam || vSeam ? 1 : 0;

      const u = x / size;
      const v = y / size;
      const grain = tileFbm(u * 0.6 + col * 0.37, v * 4.2 + row * 0.23, 12, 4);
      const fine = Math.sin((localY / plankH) * 20 + grain * 6.5) * 0.5 + 0.5;
      const boardVar = (hash2(row, col) - 0.5) * 24;

      const h = (grain * 0.4 + fine * 0.2) * (1 - seam) - seam * 0.55;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const df = seam ? 0.68 : 1;
      aImg.data[idx] = Math.min(255, Math.max(0, (214 + boardVar + (fine - 0.5) * 18) * df));
      aImg.data[idx + 1] = Math.min(255, Math.max(0, (189 + boardVar * 0.88 + (fine - 0.5) * 16) * df));
      aImg.data[idx + 2] = Math.min(255, Math.max(0, (152 + boardVar * 0.72 + (fine - 0.5) * 12) * df));
      aImg.data[idx + 3] = 255;

      // Satin European oak lacquer 0.30..0.52 so sunlight grazes planks realistically
      const rv = seam ? 215 : Math.round(78 + (1 - fine) * 34 + boardVar * 0.5);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.min(255, Math.max(55, rv));
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return makePbrSet(albedo, rough, height, size, 2.2, maxAnisotropy, 2, 2);
}

/** 4. Honed terrazzo stone for kitchen islands & travertine tables */
function buildTerrazzoSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;

  aCtx.fillStyle = '#ece9e2';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(74,74,74)';
  rCtx.fillRect(0, 0, size, size);

  const chipColors = ['#334155', '#9a6b3f', '#94a3b8', '#6b8e72', '#d6c7b2', '#1e293b'];
  const height = new Float32Array(size * size);
  height.fill(0.5);

  for (let i = 0; i < 240; i++) {
    const cx = hash2(i, 1.3) * size;
    const cy = hash2(i, 7.1) * size;
    const rad = 2 + hash2(i, 4.9) * 7.5;
    const col = chipColors[i % chipColors.length];

    aCtx.fillStyle = col;
    aCtx.beginPath();
    const sides = 4 + (i % 3);
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + hash2(i, s) * 0.5;
      const rr = rad * (0.65 + hash2(s, i) * 0.45);
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr;
      if (s === 0) aCtx.moveTo(px, py);
      else aCtx.lineTo(px, py);
    }
    aCtx.closePath();
    aCtx.fill();

    // Mineral quartz chips are glossier than cement matrix
    rCtx.fillStyle = 'rgb(34,34,34)';
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
    rCtx.fill();

    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    if (ix > 2 && ix < size - 2 && iy > 2 && iy < size - 2) {
      height[iy * size + ix] = 0.62;
    }
  }
  return makePbrSet(albedo, rough, height, size, 1.1, maxAnisotropy, 1, 1);
}

/** 5. Woven bouclé linen fabric for beds, sofas & cushions */
function buildLinenSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 128;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin(x * 1.45) * 0.5 + 0.5;
      const weft = Math.sin(y * 1.45) * 0.5 + 0.5;
      const checker = ((x >> 1) + (y >> 1)) & 1;
      const weave = checker ? warp * 0.75 + weft * 0.25 : weft * 0.75 + warp * 0.25;
      height[y * size + x] = weave;

      const idx = (y * size + x) * 4;
      const val = Math.round(224 + weave * 22);
      aImg.data[idx] = val;
      aImg.data[idx + 1] = val - 2;
      aImg.data[idx + 2] = val - 6;
      aImg.data[idx + 3] = 255;

      const rv = Math.round(212 + (1 - weave) * 34);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return makePbrSet(albedo, rough, height, size, 1.8, maxAnisotropy, 3, 3);
}

/** 6. Anisotropic brushed architectural bronze/steel metal */
function buildBrushedMetalSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const streak = hash2(y, 17.5);
    for (let x = 0; x < size; x++) {
      const micro = tileFbm(x / size, y / size * 10, 8, 2);
      const h = streak * 0.65 + micro * 0.35;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const v = Math.round(192 + (h - 0.5) * 40);
      aImg.data[idx] = aImg.data[idx + 1] = aImg.data[idx + 2] = v;
      aImg.data[idx + 3] = 255;

      const rv = Math.round(52 + (1 - h) * 62);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return makePbrSet(albedo, rough, height, size, 1.35, maxAnisotropy, 2, 1);
}

/** 7. Cast architectural concrete for river quays, bridge piers, podiums */
function buildConcreteSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const isJoint = y % 64 === 0;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = tileFbm(u, v, 8, 4);
      const tieHole = x % 64 === 32 && y % 64 === 32 ? 1 : 0;
      const h = n - (isJoint ? 0.45 : 0) - tieHole * 0.7;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const base = Math.round(176 + (n - 0.5) * 44 - (isJoint ? 28 : 0) - tieHole * 55);
      aImg.data[idx] = base;
      aImg.data[idx + 1] = base + 3;
      aImg.data[idx + 2] = base + 8;
      aImg.data[idx + 3] = 255;

      const rv = Math.round(192 + (1 - n) * 48 + (isJoint ? 25 : 0));
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.min(255, rv);
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return makePbrSet(albedo, rough, height, size, 2.4, maxAnisotropy, 3, 2);
}

/** 8. Monocrystalline rooftop solar array with crisp silver busbars */
function buildSolarSet(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  albedo.width = rough.width = size;
  albedo.height = rough.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;

  aCtx.fillStyle = '#11223d';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(30,30,30)';
  rCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  height.fill(0.5);

  // Cell grid
  aCtx.strokeStyle = '#94a3b8';
  aCtx.lineWidth = 3;
  rCtx.strokeStyle = 'rgb(110,110,110)';
  rCtx.lineWidth = 3;
  for (let i = 0; i <= size; i += 32) {
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i, size);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(0, i);
    aCtx.lineTo(size, i);
    aCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(i, 0);
    rCtx.lineTo(i, size);
    rCtx.stroke();
  }
  // Fine silver busbars
  aCtx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  aCtx.lineWidth = 1;
  for (let y = 8; y < size; y += 16) {
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(size, y);
    aCtx.stroke();
    for (let x = 0; x < size; x++) height[y * size + x] = 0.65;
  }
  return makePbrSet(albedo, rough, height, size, 1.5, maxAnisotropy, 1, 1);
}

/** Architectural window-grid facade maps for surrounding Da Nang context towers */
function buildCityFacadeMaps(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 256;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  const emissive = document.createElement('canvas');
  albedo.width = rough.width = emissive.width = size;
  albedo.height = rough.height = emissive.height = size;
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const eCtx = emissive.getContext('2d')!;

  aCtx.fillStyle = '#dde2ea';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(220,220,220)'; // matte concrete mullions
  rCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 8;
      const wy = r * rh + 6;
      const ww = cw - 16;
      const wh = rh - 12;

      const shade = 148 + Math.floor(hash2(r, c) * 32);
      aCtx.fillStyle = `rgb(${shade - 10}, ${shade}, ${shade + 16})`;
      aCtx.fillRect(wx, wy, ww, wh);

      // Glossy window glass catches sky reflections via RoomEnvironment!
      rCtx.fillStyle = 'rgb(28,28,28)';
      rCtx.fillRect(wx, wy, ww, wh);

      // Selective subtle warm window glow (visible nicely in Golden Hour mood)
      if (hash2(r * 3.1, c * 7.7) > 0.68) {
        eCtx.fillStyle = hash2(r, c + 12) > 0.5 ? '#ffcf86' : '#ffe3b3';
        eCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      }
    }
  }

  return {
    map: finalizeTexture(albedo, true, maxAnisotropy, 1, 2),
    roughnessMap: finalizeTexture(rough, false, maxAnisotropy, 1, 2),
    emissiveMap: finalizeTexture(emissive, true, maxAnisotropy, 1, 2),
  };
}

/** High-detail Da Nang ground & calibrated roughness map (shiny wet beach edge + matte asphalt/parks) */
function buildCityGroundMaps(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  const rc = document.createElement('canvas');
  c.width = rc.width = size;
  c.height = rc.height = size;
  const ctx = c.getContext('2d')!;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = '#e4e8ee';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(232,232,232)';
  rctx.fillRect(0, 0, size, size);

  // Micro urban grain
  for (let i = 0; i < 16000; i++) {
    const x = hash2(i, 2.1) * size;
    const y = hash2(i, 8.3) * size;
    const v = 216 + Math.floor(hash2(i, 5.7) * 26);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Lush Da Nang green parks
  const parks = [
    [540, 260, 110, 150],
    [280, 620, 90, 90],
    [140, 190, 110, 100],
    [420, 560, 65, 80],
  ];
  for (const [x, y, w, h] of parks) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#c8d9c3');
    grad.addColorStop(1, '#b5cbb0');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    rctx.fillStyle = 'rgb(248,248,248)';
    rctx.fillRect(x, y, w, h);
  }

  // Sandy My Khe Beach with soft wet-shore roughness gradient
  const sandGrad = ctx.createLinearGradient(830, 0, 905, 0);
  sandGrad.addColorStop(0, '#ece1c8');
  sandGrad.addColorStop(0.75, '#e2d2b1');
  sandGrad.addColorStop(1, '#b7c0be');
  ctx.fillStyle = sandGrad;
  ctx.fillRect(830, 0, 75, size);

  const wetGrad = rctx.createLinearGradient(830, 0, 905, 0);
  wetGrad.addColorStop(0, 'rgb(242,242,242)');
  wetGrad.addColorStop(0.65, 'rgb(220,220,220)');
  wetGrad.addColorStop(1, 'rgb(48,48,48)'); // Wet coastal sand reflects sunlight!
  rctx.fillStyle = wetGrad;
  rctx.fillRect(830, 0, 75, size);

  // Sidewalks & darker architectural asphalt grid
  ctx.fillStyle = '#c4ccd8';
  rctx.fillStyle = 'rgb(198,198,198)';
  for (let i = 0; i <= size; i += 64) {
    ctx.fillRect(i - 5, 0, 10, size);
    ctx.fillRect(0, i - 5, 830, 10);
    rctx.fillRect(i - 5, 0, 10, size);
    rctx.fillRect(0, i - 5, 830, 10);
  }

  // Primary boulevards (Dragon Bridge axis, Lê Am, Võ Nguyên Giáp, Bạch Đằng)
  ctx.fillStyle = '#9aa6b5';
  rctx.fillStyle = 'rgb(168,168,168)'; // Slightly smoother worn asphalt
  ctx.fillRect(0, 498, 830, 28);
  ctx.fillRect(0, 558, 830, 20);
  ctx.fillRect(814, 0, 22, size);
  ctx.fillRect(358, 0, 18, size);
  rctx.fillRect(0, 498, 830, 28);
  rctx.fillRect(0, 558, 830, 20);
  rctx.fillRect(814, 0, 22, size);
  rctx.fillRect(358, 0, 18, size);

  // Crisp lane markings & crosswalks
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(0, 568);
  ctx.lineTo(816, 568);
  ctx.moveTo(0, 512);
  ctx.lineTo(816, 512);
  ctx.stroke();
  ctx.setLineDash([]);

  // Zebra crosswalk beside Lê Am 178
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  for (let z = 560; z <= 575; z += 4) {
    ctx.fillRect(452, z, 8, 2);
    ctx.fillRect(566, z, 8, 2);
  }

  // Far east shallow coastal shelf
  ctx.fillStyle = '#7bb4d4';
  ctx.fillRect(895, 0, 129, size);
  rctx.fillStyle = 'rgb(28,28,28)';
  rctx.fillRect(895, 0, 129, size);

  // Refined courtyard travertine plot beneath 178 Lê Am
  ctx.fillStyle = '#f3eee6';
  ctx.fillRect(466, 526, 92, 68);
  ctx.strokeStyle = '#8b5e34';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(468, 528, 88, 64);
  rctx.fillStyle = 'rgb(176,176,176)';
  rctx.fillRect(466, 526, 92, 68);

  return {
    map: finalizeTexture(c, true, maxAnisotropy, 1, 1, true),
    roughnessMap: finalizeTexture(rc, false, maxAnisotropy, 1, 1, true),
  };
}

/** Multi-directional seamless water ripple normal map (glides smoothly across Han River & sea) */
function buildWaterNormalMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = tileFbm(u, v, 8, 4);
      const w2 = Math.sin((u * 8 + v * 4) * Math.PI * 2) * 0.12;
      const w3 = Math.cos((u * 4 - v * 10) * Math.PI * 2) * 0.08;
      height[y * size + x] = w1 * 0.8 + w2 + w3;
    }
  }
  const nc = heightToNormalCanvas(height, size, 2.8);
  return finalizeTexture(nc, false, maxAnisotropy, 4, 12);
}

function createRiverCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#3e7da6');
  grad.addColorStop(0.2, '#4d90bb');
  grad.addColorStop(0.5, '#589ec9');
  grad.addColorStop(0.8, '#4a8db8');
  grad.addColorStop(1, '#3b79a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle caustic streaks
  ctx.strokeStyle = 'rgba(220,244,255,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 120; i++) {
    const x = hash2(i, 3.3) * 512;
    const y = hash2(i, 9.7) * 512;
    const len = 24 + hash2(i, 1.1) * 52;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y - 4, x + len, y);
    ctx.stroke();
  }
  return c;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.44)');
  grad.addColorStop(0.52, 'rgba(15, 23, 42, 0.18)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return c;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const stucco = buildStuccoSet(maxAnisotropy);
  const teak = buildTeakSet(maxAnisotropy);
  const oak = buildOakSet(maxAnisotropy);
  const terrazzo = buildTerrazzoSet(maxAnisotropy);
  const linen = buildLinenSet(maxAnisotropy);
  const brushedMetal = buildBrushedMetalSet(maxAnisotropy);
  const concrete = buildConcreteSet(maxAnisotropy);
  const solar = buildSolarSet(maxAnisotropy);
  const cityFacade = buildCityFacadeMaps(maxAnisotropy);
  const ground = buildCityGroundMaps(maxAnisotropy);
  const riverMap = finalizeTexture(createRiverCanvas(), true, maxAnisotropy, 1, 6);
  const waterNormalMap = buildWaterNormalMap(maxAnisotropy);
  const contactShadowMap = finalizeTexture(createContactShadowCanvas(), true, 1, 1, 1, true);

  return {
    stucco,
    teak,
    oak,
    terrazzo,
    linen,
    brushedMetal,
    concrete,
    solar,
    cityFacadeMap: cityFacade.map,
    cityFacadeRoughnessMap: cityFacade.roughnessMap,
    cityFacadeEmissiveMap: cityFacade.emissiveMap,
    cityGroundMap: ground.map,
    cityGroundRoughnessMap: ground.roughnessMap,
    riverMap,
    waterNormalMap,
    contactShadowMap,
    dispose: () => {
      stucco.dispose();
      teak.dispose();
      oak.dispose();
      terrazzo.dispose();
      linen.dispose();
      brushedMetal.dispose();
      concrete.dispose();
      solar.dispose();
      cityFacade.map.dispose();
      cityFacade.roughnessMap.dispose();
      cityFacade.emissiveMap.dispose();
      ground.map.dispose();
      ground.roughnessMap.dispose();
      riverMap.dispose();
      waterNormalMap.dispose();
      contactShadowMap.dispose();
    },
  };
}

export function createUnitBadgeTexture(code: string, areaSqm: number, status: 'available' | 'reserved' | 'occupied'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d')!;

  const accent =
    status === 'available' ? '#0f7a53' : status === 'reserved' ? '#b45309' : '#475569';

  ctx.clearRect(0, 0, 256, 112);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  roundRect(ctx, 8, 8, 240, 96, 20);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`кв. ${code}`, 128, 44);

  ctx.fillStyle = accent;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  const statusTxt = status === 'available' ? 'СВОБОДНА' : status === 'reserved' ? 'БРОНЬ' : 'ЗАНЯТА';
  ctx.fillText(`${areaSqm} м² · ${statusTxt}`, 128, 79);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
