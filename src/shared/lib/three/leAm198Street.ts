import * as THREE from 'three';

export interface StreetTexturePack {
  plaque198: THREE.CanvasTexture;
  creamTile: THREE.CanvasTexture;
  woodSoffit: THREE.CanvasTexture;
  redBrickTile: THREE.CanvasTexture;
  stackedStone: THREE.CanvasTexture;
  rawBrick: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  vietnamFlag: THREE.CanvasTexture;
  neighborFacadeLight: THREE.CanvasTexture;
  neighborFacadeWarm: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  grassGround: THREE.CanvasTexture;
  corrugatedGreen: THREE.CanvasTexture;
  chainLink: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  rx = 1,
  ry = 1,
  clamp = false,
  isData = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = Math.min(16, maxAnisotropy || 1);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createPlaque198Canvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d47a1';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#e8f1fc';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 172);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 92px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('198', 128, 86);
  ctx.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('LÊ ẤM', 128, 148);
  return c;
}

function createCreamTileCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e8e0d0';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 64) {
    for (let x = 0; x < size; x += 128) {
      const shade = Math.round((hash2(x, y) - 0.5) * 14);
      ctx.fillStyle = `rgb(${232 + shade},${224 + shade},${208 + shade})`;
      ctx.fillRect(x + 2, y + 2, 124, 60);
      // Soft marble veining
      ctx.strokeStyle = 'rgba(175, 160, 138, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 18 + hash2(x, y) * 28);
      ctx.bezierCurveTo(x + 42, y + 10, x + 84, y + 52, x + 120, y + 28);
      ctx.stroke();
    }
  }
  return c;
}

function createWoodSoffitCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b1e16';
  ctx.fillRect(0, 0, size, size);
  const slats = 10;
  const sw = size / slats;
  for (let i = 0; i < slats; i++) {
    const tone = Math.round((hash2(i, 4.1) - 0.5) * 22);
    ctx.fillStyle = `rgb(${112 + tone},${66 + Math.round(tone * 0.65)},${48 + Math.round(tone * 0.45)})`;
    ctx.fillRect(i * sw + 2, 0, sw - 4, size);
    ctx.fillStyle = 'rgba(20,8,5,0.22)';
    ctx.fillRect(i * sw + sw - 2, 0, 2, size);
    for (let g = 0; g < 6; g++) {
      ctx.fillStyle = 'rgba(255,210,175,0.06)';
      ctx.fillRect(i * sw + 4 + g * 3.2, 0, 1, size);
    }
  }
  return c;
}

function createRedBrickTileCanvas(): HTMLCanvasElement {
  // Authentic Vietnamese terracotta ventilation breeze-block wall (`hoa gió`) + mortar joints
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8bfb5';
  ctx.fillRect(0, 0, size, size);
  const cells = 4;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = r * step;
      const n = hash2(col + r * 3, r);
      const R = Math.round(154 + n * 34);
      const G = Math.round(92 + n * 24);
      const B = Math.round(74 + n * 18);
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      // Hollow recessed diamond/circle vents
      ctx.fillStyle = '#472a22';
      ctx.beginPath();
      ctx.arc(x + step / 2, y + step / 2, step * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,225,205,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, step - 10, step - 10);
    }
  }
  return c;
}

function createStackedStoneCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#333840';
  ctx.fillRect(0, 0, size, size);
  const rows = 16;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = 0;
    while (x < size) {
      const w = 36 + Math.floor(hash2(x, r) * 58);
      const base = 74 + Math.floor(hash2(r, x + 9) * 48);
      ctx.fillStyle = `rgb(${base},${base + 3},${base + 7})`;
      ctx.fillRect(x + 1, r * rh + 1, Math.min(w, size - x) - 2, rh - 2);
      x += w;
    }
  }
  return c;
}

function createRawBrickCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a59e95';
  ctx.fillRect(0, 0, size, size);
  const rows = 16;
  const cols = 6;
  const bh = size / rows;
  const bw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const n = hash2(col, r * 2.7);
      ctx.fillStyle = `rgb(${Math.round(166 + n * 38)},${Math.round(92 + n * 24)},${Math.round(68 + n * 18)})`;
      ctx.fillRect(col * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }
  return c;
}

function createSidewalkTileCanvas(): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7f868d';
  ctx.fillRect(0, 0, size, size);
  const grid = 4;
  const step = size / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const shade = 162 + Math.round((hash2(x, y) - 0.5) * 24);
      const warm = Math.round((hash2(y + 1, x) - 0.5) * 8);
      ctx.fillStyle = `rgb(${shade + warm},${shade + 1},${shade - warm})`;
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      // Inner subtle Da Nang sidewalk square relief border
      ctx.strokeStyle = 'rgba(85, 92, 98, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step + 14, y * step + 14, step - 28, step - 28);
      // Weathering noise & micro-speckle
      for (let i = 0; i < 65; i++) {
        const sx = x * step + 6 + hash2(x + i, y * 1.3) * (step - 12);
        const sy = y * step + 6 + hash2(y + i * 0.7, x * 1.9) * (step - 12);
        ctx.fillStyle = hash2(i, x * y + 1) > 0.45 ? 'rgba(255,255,255,0.14)' : 'rgba(55,60,64,0.16)';
        ctx.fillRect(sx, sy, 2 + (i % 2), 2 + (i % 2));
      }
      // Subtle moss/dirt near grout lines
      ctx.fillStyle = 'rgba(72, 82, 58, 0.14)';
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, 4);
    }
  }
  return c;
}

function createRoadAsphaltCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#585b60';
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt tonal patching / sun-bleached variance
  for (let i = 0; i < 24; i++) {
    const px = hash2(i, 3.1) * w;
    const py = hash2(i, 8.7) * h;
    const pw = 60 + hash2(i, 1.9) * 140;
    const ph = 40 + hash2(i, 4.4) * 110;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 68, 72, 0.18)' : 'rgba(112, 114, 118, 0.16)';
    ctx.fillRect(px, py, pw, ph);
  }

  // Dense fine asphalt aggregate
  for (let i = 0; i < 36000; i++) {
    const x = hash2(i, 1.7) * w;
    const y = hash2(i, 5.3) * h;
    const v = 68 + Math.floor(hash2(i, 9.1) * 52);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.36)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Darker worn tire tracks along both lanes
  ctx.fillStyle = 'rgba(34, 36, 40, 0.28)';
  ctx.fillRect(0, 108, w, 46);
  ctx.fillRect(0, 358, w, 46);

  // Dusty curb gutters along top & bottom edges
  const gTop = ctx.createLinearGradient(0, 0, 0, 38);
  gTop.addColorStop(0, 'rgba(92, 86, 74, 0.42)');
  gTop.addColorStop(1, 'rgba(92, 86, 74, 0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, w, 38);
  const gBot = ctx.createLinearGradient(0, h - 38, 0, h);
  gBot.addColorStop(0, 'rgba(92, 86, 74, 0)');
  gBot.addColorStop(1, 'rgba(92, 86, 74, 0.42)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, h - 38, w, 38);

  // Yellow dashed centerline
  ctx.fillStyle = '#e4bd48';
  const dash = 48;
  const gap = 46;
  for (let x = 14; x < w; x += dash + gap) {
    ctx.fillRect(x, h / 2 - 5, dash, 10);
  }

  // White shoulder edge lines
  ctx.fillStyle = 'rgba(232, 236, 238, 0.65)';
  ctx.fillRect(0, 20, w, 5);
  ctx.fillRect(0, h - 25, w, 5);

  return c;
}

function createNoiseBumpCanvas(size = 256, contrast = 65): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 45; i++) {
    const x = hash2(i, 2.3) * size;
    const y = hash2(i, 6.1) * size;
    const v = 128 + Math.round((hash2(i, 9.7) - 0.5) * contrast * 2);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return c;
}

function createTileBumpCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#303030';
  ctx.fillRect(0, 0, size, size);
  const grid = 4;
  const step = size / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
      ctx.strokeStyle = '#909090';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step + 8, y * step + 8, step - 16, step - 16);
    }
  }
  return c;
}

function createBrickBumpCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, size, size);
  const rows = 16;
  const cols = 6;
  const bh = size / rows;
  const bw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const v = 190 + Math.round(hash2(col, r) * 45);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(col * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }
  return c;
}

function createGrassGroundCanvas(): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e6232';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6500; i++) {
    const x = hash2(i, 1.3) * size;
    const y = hash2(i, 4.7) * size;
    const pick = hash2(i, 8.9);
    ctx.fillStyle = pick > 0.65 ? '#6e8c3b' : pick > 0.35 ? '#3d5724' : '#7b6f47';
    ctx.fillRect(x, y, 3, 6);
  }
  return c;
}

function createCorrugatedGreenCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < size; x += 12) {
    const g = ctx.createLinearGradient(x, 0, x + 12, 0);
    g.addColorStop(0, '#789485');
    g.addColorStop(0.5, '#a8c2b2');
    g.addColorStop(1, '#688274');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 12, size);
  }
  // Subtle rust/dirt wash near bottom of corrugated garage door
  const dirt = ctx.createLinearGradient(0, size * 0.72, 0, size);
  dirt.addColorStop(0, 'rgba(72, 60, 48, 0)');
  dirt.addColorStop(1, 'rgba(72, 60, 48, 0.38)');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, size * 0.72, size, size * 0.28);
  return c;
}

function createChainLinkCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(185, 192, 198, 0.72)';
  ctx.lineWidth = 2;
  for (let i = -size; i <= size * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  return c;
}

function createRoadLabelCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = '800 108px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(30, 34, 40, 0.45)';
  ctx.lineWidth = 10;
  ctx.strokeText('Lê Ấm', 256, 98);
  ctx.fillStyle = 'rgba(244, 246, 248, 0.9)';
  ctx.fillText('Lê Ấm', 256, 98);
  return c;
}

function createVietnamFlagCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#da251d';
  ctx.fillRect(0, 0, 192, 128);
  ctx.fillStyle = '#ffcd00';
  ctx.beginPath();
  const cx = 96;
  const cy = 64;
  const outerR = 36;
  const innerR = 14;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  return c;
}

function createNeighborFacadeCanvas(bg: string, winColor: string): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 2; col++) {
      const wx = 34 + col * 114;
      const wy = 24 + r * 80;
      ctx.fillStyle = '#3d4550';
      ctx.fillRect(wx - 4, wy - 4, 74, 54);
      ctx.fillStyle = winColor;
      ctx.fillRect(wx, wy, 66, 46);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 4, wy + 4, 18, 38);
    }
  }
  return c;
}

export function createStreetTexturePack(maxAnisotropy: number): StreetTexturePack {
  const plaque198 = makeTex(createPlaque198Canvas(), maxAnisotropy, 1, 1, true);
  const creamTile = makeTex(createCreamTileCanvas(), maxAnisotropy, 1, 3);
  const woodSoffit = makeTex(createWoodSoffitCanvas(), maxAnisotropy, 2, 1);
  const redBrickTile = makeTex(createRedBrickTileCanvas(), maxAnisotropy, 2, 1);
  const stackedStone = makeTex(createStackedStoneCanvas(), maxAnisotropy, 1, 4);
  const rawBrick = makeTex(createRawBrickCanvas(), maxAnisotropy, 3, 2);
  const sidewalkTile = makeTex(createSidewalkTileCanvas(), maxAnisotropy, 28, 2);
  const roadAsphalt = makeTex(createRoadAsphaltCanvas(), maxAnisotropy, 10, 1);
  const vietnamFlag = makeTex(createVietnamFlagCanvas(), maxAnisotropy, 1, 1, true);
  const neighborFacadeLight = makeTex(createNeighborFacadeCanvas('#e6e9ec', '#748da3'), maxAnisotropy, 1, 1);
  const neighborFacadeWarm = makeTex(createNeighborFacadeCanvas('#ded8ce', '#637a8c'), maxAnisotropy, 1, 1);
  const asphaltBump = makeTex(createNoiseBumpCanvas(256, 78), maxAnisotropy, 20, 2, false, true);
  const sidewalkBump = makeTex(createTileBumpCanvas(), maxAnisotropy, 28, 2, false, true);
  const brickBump = makeTex(createBrickBumpCanvas(), maxAnisotropy, 3, 2, false, true);
  const grassGround = makeTex(createGrassGroundCanvas(), maxAnisotropy, 4, 4);
  const corrugatedGreen = makeTex(createCorrugatedGreenCanvas(), maxAnisotropy, 2, 1);
  const chainLink = makeTex(createChainLinkCanvas(), maxAnisotropy, 12, 3);

  return {
    plaque198,
    creamTile,
    woodSoffit,
    redBrickTile,
    stackedStone,
    rawBrick,
    sidewalkTile,
    roadAsphalt,
    vietnamFlag,
    neighborFacadeLight,
    neighborFacadeWarm,
    asphaltBump,
    sidewalkBump,
    brickBump,
    grassGround,
    corrugatedGreen,
    chainLink,
    dispose: () => {
      plaque198.dispose();
      creamTile.dispose();
      woodSoffit.dispose();
      redBrickTile.dispose();
      stackedStone.dispose();
      rawBrick.dispose();
      sidewalkTile.dispose();
      roadAsphalt.dispose();
      vietnamFlag.dispose();
      neighborFacadeLight.dispose();
      neighborFacadeWarm.dispose();
      asphaltBump.dispose();
      sidewalkBump.dispose();
      brickBump.dispose();
      grassGround.dispose();
      corrugatedGreen.dispose();
      chainLink.dispose();
    },
  };
}

/** Build a lush organic tropical bush / wild shrub cluster */
function buildTropicalBush(scale = 1, tint = 0x3b6e28): THREE.Group {
  const g = new THREE.Group();
  const baseColor = new THREE.Color(tint);
  const darkMat = new THREE.MeshStandardMaterial({ color: baseColor.clone().multiplyScalar(0.72), roughness: 0.9 });
  const midMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.84 });
  const brightMat = new THREE.MeshStandardMaterial({ color: baseColor.clone().offsetHSL(0.02, 0.08, 0.1), roughness: 0.78 });
  const geo = new THREE.IcosahedronGeometry(0.45, 1);

  const puffs: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [0, 0.34, 0, 1.35, 0.88, 1.15, darkMat],
    [-0.36, 0.3, 0.18, 0.95, 0.78, 0.88, midMat],
    [0.34, 0.32, -0.14, 0.92, 0.82, 0.86, midMat],
    [-0.12, 0.56, 0.12, 0.78, 0.68, 0.74, brightMat],
    [0.24, 0.52, 0.24, 0.68, 0.62, 0.66, brightMat],
  ];
  for (const [x, y, z, sx, sy, sz, m] of puffs) {
    const p = new THREE.Mesh(geo, m);
    p.position.set(x, y, z);
    p.scale.set(sx, sy, sz);
    p.rotation.set(x * 1.4, z * 1.8, y * 1.1);
    p.castShadow = true;
    p.receiveShadow = true;
    g.add(p);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Build a terracotta/concrete potted tropical plant (fern, spiky agave, or leafy shrub) */
function buildPottedShrub(potHex = 0x8f523a, leafHex = 0x3b7430, scale = 1, spiky = false): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: potHex, roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x382b20, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: leafHex, roughness: 0.76, side: THREE.DoubleSide });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.19, 0.38, 10), potMat);
  pot.position.y = 0.19;
  pot.castShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 10), soilMat);
  soil.position.y = 0.37;
  g.add(pot, soil);

  if (spiky) {
    // Agave / snake-plant rosette seen along the terrace & cafe sidewalk
    const bladeGeo = new THREE.ConeGeometry(0.06, 0.62, 4);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, leafMat);
      blade.position.set(Math.cos(ang) * 0.08, 0.62, Math.sin(ang) * 0.08);
      blade.rotation.set(Math.sin(ang) * 0.42, ang, -Math.cos(ang) * 0.42);
      blade.castShadow = true;
      g.add(blade);
    }
  } else {
    const bush = buildTropicalBush(0.58, leafHex);
    bush.position.y = 0.34;
    g.add(bush);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Build a square Da Nang concrete sidewalk tree pit with dark soil & low sprouting weeds */
function buildTreePit(size = 1.25): THREE.Group {
  const g = new THREE.Group();
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.92 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.98 });
  const border = new THREE.Mesh(new THREE.BoxGeometry(size, 0.08, size), curbMat);
  border.position.y = 0.04;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(size - 0.16, 0.09, size - 0.16), soilMat);
  soil.position.y = 0.045;
  const weed = buildTropicalBush(0.36, 0x4f7e2f);
  weed.position.set(size * 0.24, 0.06, size * 0.22);
  g.add(border, soil, weed);
  return g;
}

/** Build a leafy organic mango tree (large dense canopy immediately left of 198 Lê Ấm) */
function buildMangoTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4b3f34, roughness: 0.94 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x264c22, roughness: 0.8 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x3b6e29, roughness: 0.78 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x5d8d35, roughness: 0.74 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xb59c52, roughness: 0.82 });

  // Main trunk + forked limbs
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.12, 1.35, 0.08),
    new THREE.Vector3(-0.08, 2.55, 0.0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.24, 8, false), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const branchSpecs: Array<[number, number, number, number, number, number]> = [
    [0.05, 1.9, 0.04, -1.65, 3.8, 0.5],
    [0.02, 2.1, 0.04, 1.35, 4.1, 0.45],
    [-0.04, 2.3, -0.02, 0.25, 4.9, -1.0],
    [-0.05, 2.1, 0.06, -0.9, 4.6, 1.15],
  ];
  for (const [x0, y0, z0, x1, y1, z1] of branchSpecs) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.54, (z0 + z1) * 0.5),
      new THREE.Vector3(x1, y1, z1),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.11, 6, false), barkMat);
    limb.castShadow = true;
    g.add(limb);
  }

  // Lush layered tropical mango crown
  const clusters: Array<[number, number, number, number, THREE.Material]> = [
    [0, 4.4, 0, 1.85, leafDark],
    [-1.45, 3.8, 0.45, 1.48, leafDark],
    [1.35, 3.75, 0.35, 1.32, leafMid],
    [-0.85, 5.15, -0.35, 1.45, leafMid],
    [0.82, 4.95, -0.25, 1.28, leafMid],
    [-1.9, 3.25, 0.72, 1.18, leafMid],
    [1.05, 4.2, 0.92, 1.12, leafLight],
    [-0.25, 5.8, 0.25, 1.18, leafLight],
    [-1.35, 4.55, 0.95, 1.08, leafLight],
    [0.2, 3.5, 1.22, 1.12, leafDark],
    [0.15, 5.2, -1.1, 1.26, leafDark],
  ];
  const ico = new THREE.IcosahedronGeometry(1, 1);
  for (const [x, y, z, r, mat] of clusters) {
    const puff = new THREE.Mesh(ico, mat);
    puff.position.set(x, y, z);
    puff.scale.set(r * 1.12, r * 0.88, r * 1.04);
    puff.rotation.set(x * 0.4, y * 0.3, z * 0.5);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }

  // Warm yellowish-green mango flower panicles visible on the lower/outer crown
  const blossomGeo = new THREE.ConeGeometry(0.14, 0.38, 5);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const bx = Math.cos(ang) * (1.25 + (i % 3) * 0.42);
    const bz = Math.sin(ang) * (0.95 + (i % 2) * 0.5);
    const b = new THREE.Mesh(blossomGeo, blossomMat);
    b.position.set(bx, 3.15 + (i % 4) * 0.48, bz + 0.6);
    b.rotation.set(Math.PI + 0.3, ang, 0.2);
    g.add(b);
  }

  g.scale.setScalar(scale);
  return g;
}

/** Build the graceful sparse-branched street tree standing directly in front of the right wing */
function buildSidewalkTree(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6f5a44, roughness: 0.92 });
  const leafBright = new THREE.MeshStandardMaterial({ color: 0x6aa039, roughness: 0.72 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x4c7e2c, roughness: 0.76 });

  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 1.45, 0.08),
    new THREE.Vector3(0.76, 2.75, 0.14),
    new THREE.Vector3(1.18, 4.1, 0.02),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 14, 0.14, 7, false), barkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const subBranches: Array<Array<[number, number, number]>> = [
    [[0.62, 2.45, 0.12], [-0.45, 3.65, -0.25], [-1.35, 5.1, -0.4]],
    [[0.78, 2.75, 0.14], [1.95, 3.65, 0.42], [3.05, 4.45, 0.3]],
    [[1.02, 3.45, 0.08], [0.45, 4.95, 0.45], [-0.15, 6.2, 0.55]],
    [[1.12, 3.9, 0.04], [2.2, 5.2, -0.2], [3.3, 6.45, -0.35]],
    [[-0.35, 3.5, -0.18], [-0.95, 4.6, 0.48], [-1.7, 5.6, 0.75]],
    [[1.9, 3.65, 0.38], [2.7, 4.9, 0.85], [3.65, 5.6, 1.05]],
  ];

  for (const pts of subBranches) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const b = new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.055, 6, false), barkMat);
    b.castShadow = true;
    g.add(b);
  }

  // Airy green spring foliage tufts on mid/upper right branches (leaving branches readable like the photo!)
  const puffGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const tufts: Array<[number, number, number, number, THREE.Material]> = [
    [1.8, 3.7, 0.4, 0.9, leafBright],
    [2.5, 4.3, 0.35, 1.05, leafMid],
    [3.15, 4.6, 0.4, 0.82, leafBright],
    [0.65, 4.5, 0.32, 0.85, leafMid],
    [1.35, 4.95, 0.15, 0.95, leafBright],
    [2.25, 5.15, -0.1, 0.88, leafMid],
    [-0.1, 4.2, -0.15, 0.72, leafBright],
    [2.9, 5.3, 0.82, 0.78, leafBright],
    [0.15, 5.4, 0.52, 0.72, leafMid],
  ];
  for (const [x, y, z, s, mat] of tufts) {
    const t = new THREE.Mesh(puffGeo, mat);
    t.position.set(x, y, z);
    t.scale.set(s * 1.25, s * 0.55, s * 0.95);
    t.castShadow = true;
    g.add(t);
  }

  return g;
}

/** Build blooming pink/purple bougainvillea tree seen across Đường Lê Ấm */
function buildBougainvilleaTree(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c4b3c, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6c2a, roughness: 0.8 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xd9468f, roughness: 0.72 });
  const lilacMat = new THREE.MeshStandardMaterial({ color: 0xc084c4, roughness: 0.74 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.3, 7), barkMat);
  trunk.position.y = 1.15;
  trunk.castShadow = true;
  g.add(trunk);

  const ico = new THREE.IcosahedronGeometry(1, 1);
  const spots: Array<[number, number, number, number, THREE.Material]> = [
    [0, 3.1, 0, 1.85, leafMat],
    [-1.4, 2.8, 0.5, 1.35, leafMat],
    [1.4, 2.9, 0.3, 1.3, leafMat],
    [-0.9, 3.9, 0.9, 1.05, pinkMat],
    [0.7, 3.7, 1.05, 0.98, lilacMat],
    [-1.55, 3.1, 1.05, 0.88, lilacMat],
    [0.1, 4.35, 0.4, 1.1, pinkMat],
    [1.3, 3.45, 0.9, 0.82, pinkMat],
  ];
  for (const [x, y, z, r, m] of spots) {
    const p = new THREE.Mesh(ico, m);
    p.position.set(x, y, z);
    p.scale.set(r * 1.15, r * 0.78, r * 1.0);
    p.castShadow = true;
    g.add(p);
  }
  return g;
}

/** Build ornate ochre bonsai pot with sculpted bonsai & tiny Vietnamese red flag */
function buildBonsaiPot(flagTex: THREE.CanvasTexture, withFlag: boolean): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9b7e4f, roughness: 0.68, metalness: 0.08 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.96 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3d2e, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6a2e, roughness: 0.75 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 0.72), potMat);
  base.position.y = 0.29;
  base.castShadow = true;
  base.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 0.84), potMat);
  rim.position.y = 0.58;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 0.66), soilMat);
  soil.position.y = 0.62;
  g.add(base, rim, soil);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.6, 0),
    new THREE.Vector3(-0.14, 0.95, 0.08),
    new THREE.Vector3(0.08, 1.38, -0.04),
    new THREE.Vector3(0.24, 1.65, 0.05),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.08, 6, false), trunkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const padGeo = new THREE.SphereGeometry(0.32, 8, 6);
  for (const [x, y, z, sx, sy] of [
    [-0.18, 1.18, 0.14, 1.15, 0.55],
    [0.24, 1.56, 0.06, 1.25, 0.58],
    [0.02, 1.82, -0.05, 1.05, 0.52],
  ]) {
    const pad = new THREE.Mesh(padGeo, leafMat);
    pad.position.set(x, y, z);
    pad.scale.set(sx, sy, 0.9);
    pad.castShadow = true;
    g.add(pad);
  }

  if (withFlag) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.92, 6),
      new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.5, metalness: 0.4 }),
    );
    pole.position.set(-0.22, 1.05, 0.2);
    pole.rotation.z = 0.28;
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.31),
      new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }),
    );
    flag.position.set(-0.14, 1.38, 0.22);
    flag.rotation.set(0.08, 0.3, 0.28);
    g.add(pole, flag);
  }

  return g;
}

/** Build Vietnamese outdoor stone bench & table set seen directly in front of the right wing */
function buildStoneBenchSet(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcb9b3, roughness: 0.85, metalness: 0.04 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x9b9790, roughness: 0.9 });

  // Stone table
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.74), stoneMat);
  top.position.set(0, 0.72, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  const legA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.56), darkStoneMat);
  legA.position.set(-0.36, 0.34, 0);
  const legB = legA.clone();
  legB.position.x = 0.36;
  g.add(top, legA, legB);

  // Small plate/tea tray accents on table
  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x8b4a2f, roughness: 0.6 }),
  );
  tray.position.set(0.12, 0.78, 0.04);
  g.add(tray);

  // Side bench facing table (left side)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 1.24), stoneMat);
  seat.position.set(-0.88, 0.44, 0.05);
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 1.2), stoneMat);
  back.position.set(-1.05, 0.69, 0.05);
  back.rotation.z = 0.18;
  const bLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.12), darkStoneMat);
  bLeg1.position.set(-0.88, 0.21, -0.38);
  const bLeg2 = bLeg1.clone();
  bLeg2.position.z = 0.48;
  g.add(seat, back, bLeg1, bLeg2);

  return g;
}

/** Build a composite multi-part parked car (sedan, taller SUV, or covered vehicle) */
function buildParkedCar(colorHex: number, covered = false, isSuv = false): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = covered
    ? new THREE.MeshStandardMaterial({ color: 0xbcc2c9, roughness: 0.86, metalness: 0.05 })
    : new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness: 0.28,
        metalness: 0.55,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.85 });

  const bodyLen = isSuv ? 4.65 : 4.2;
  const bodyH = isSuv ? 0.84 : 0.68;
  const bodyW = isSuv ? 1.88 : 1.78;
  const wheelR = isSuv ? 0.38 : 0.32;

  // Lower chassis
  const hull = new THREE.Mesh(new THREE.BoxGeometry(bodyLen, bodyH, bodyW), bodyMat);
  hull.position.y = wheelR + bodyH * 0.48;
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // Cabin greenhouse
  const cabLen = isSuv ? 3.15 : 2.2;
  const cabH = isSuv ? 0.72 : 0.58;
  const cabX = isSuv ? -0.45 : -0.22;
  const cabY = wheelR + bodyH + cabH * 0.42;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabLen, cabH, bodyW - 0.22), bodyMat);
  cabin.position.set(cabX, cabY, 0);
  cabin.castShadow = true;
  g.add(cabin);

  if (isSuv && !covered) {
    // Roof rails for SUV silhouette
    for (const rz of [-0.66, 0.66]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.06), rimMat);
      rail.position.set(cabX, cabY + cabH * 0.52, rz);
      g.add(rail);
    }
  }

  if (!covered) {
    const winSide = new THREE.Mesh(new THREE.BoxGeometry(cabLen - 0.28, cabH * 0.72, bodyW - 0.19), glassMat);
    winSide.position.set(cabX, cabY - 0.02, 0);
    g.add(winSide);

    const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.25 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.3 });
    for (const z of [-bodyW * 0.34, bodyW * 0.34]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.34), headMat);
      hl.position.set(bodyLen * 0.5, wheelR + bodyH * 0.62, z);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.34), tailMat);
      tl.position.set(-bodyLen * 0.5, wheelR + bodyH * 0.66, z);
      g.add(hl, tl);
    }
    // Front grille accent
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.88), tireMat);
    grille.position.set(bodyLen * 0.5 + 0.01, wheelR + bodyH * 0.44, 0);
    g.add(grille);
  } else {
    // Soft draped cloth skirt near ground
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.36, 1.88), bodyMat);
    skirt.position.y = 0.26;
    g.add(skirt);
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10);
  hubGeo.rotateX(Math.PI / 2);
  for (const wx of [-1.28, 1.28]) {
    for (const wz of [-0.88, 0.88]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, 0.32, wz);
      const hub = new THREE.Mesh(hubGeo, rimMat);
      hub.position.set(wx, 0.32, wz);
      g.add(tire, hub);
    }
  }

  return g;
}

/** Build the concrete Vietnamese utility pole + curved green LED streetlamp */
function buildUtilityPole(): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xa4a8ad, roughness: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.78 });
  const lampGreenMat = new THREE.MeshStandardMaterial({ color: 0x2f7d5b, roughness: 0.45, metalness: 0.35 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xffe8b0, emissiveIntensity: 0.35 });
  ledMat.name = 'streetlamp_led_emissive';

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 10.6, 8), concreteMat);
  pole.position.y = 5.3;
  pole.castShadow = true;
  g.add(pole);

  // Crossbar insulators
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.35), steelMat);
  cross.position.set(0, 8.9, 0);
  g.add(cross);

  // Curved streetlamp arm projecting over the asphalt road (+Z)
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.6, 0),
    new THREE.Vector3(0, 8.55, 0.85),
    new THREE.Vector3(0, 9.05, 1.85),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.045, 6, false), steelMat);
  g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.68), lampGreenMat);
  head.position.set(0, 9.08, 2.15);
  head.rotation.x = -0.14;
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.56), ledMat);
  lens.position.set(0, 9.02, 2.15);
  g.add(head, lens);

  return g;
}

/** Build green wheeled municipal trash bin */
function buildGreenTrashBin(): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x2e8f48, roughness: 0.52 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.52), greenMat);
  body.position.y = 0.49;
  body.castShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.56), greenMat);
  lid.position.y = 0.93;
  const wheelGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const wL = new THREE.Mesh(wheelGeo, darkMat);
  wL.position.set(-0.24, 0.09, -0.18);
  const wR = wL.clone();
  wR.position.x = 0.24;
  g.add(body, lid, wL, wR);
  return g;
}

/** Build the iconic bright blue KIA mini-truck with dark canvas tarp cargo bed (Screenshots 1 & 5) */
function buildKiaMiniTruck(): THREE.Group {
  const g = new THREE.Group();
  const blueMat = new THREE.MeshPhysicalMaterial({
    color: 0x2f87b8,
    roughness: 0.32,
    metalness: 0.42,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2634,
    roughness: 0.1,
    metalness: 0.25,
    clearcoat: 1,
  });
  const tarpMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.9, metalness: 0.04 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.8 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.25 });

  // Lower chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.36, 1.66), darkMat);
  chassis.position.set(-0.05, 0.56, 0);
  chassis.castShadow = true;
  g.add(chassis);

  // Forward cab (+X is front)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.48, 1.72), blueMat);
  cab.position.set(1.62, 1.42, 0);
  cab.castShadow = true;
  cab.receiveShadow = true;
  g.add(cab);

  // Slightly sloped front nose / bumper
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 1.72), blueMat);
  nose.position.set(2.44, 1.04, 0);
  nose.castShadow = true;
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.78), darkMat);
  bumper.position.set(2.6, 0.62, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.94), darkMat);
  grille.position.set(2.66, 0.98, 0);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 1.54), glassMat);
  windshield.position.set(2.38, 1.76, 0);
  windshield.rotation.z = -0.18;
  g.add(nose, bumper, grille, windshield);

  // Side windows & protruding mirrors
  for (const sz of [-0.88, 0.88]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.06), glassMat);
    sw.position.set(1.7, 1.72, sz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.2), darkMat);
    arm.position.set(2.18, 1.66, sz * 1.12);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.14), darkMat);
    mir.position.set(2.24, 1.68, sz * 1.24);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.28), headMat);
    hl.position.set(2.66, 1.02, sz * 0.72);
    g.add(sw, arm, mir, hl);
  }

  // Flatbed blue sideboards
  const bed = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.62, 1.78), blueMat);
  bed.position.set(-0.92, 1.04, 0);
  bed.castShadow = true;
  bed.receiveShadow = true;
  g.add(bed);

  // Dark tarp cargo canopy frame arched above bed
  const tarpBody = new THREE.Mesh(new THREE.BoxGeometry(3.26, 1.08, 1.82), tarpMat);
  tarpBody.position.set(-0.92, 1.88, 0);
  tarpBody.castShadow = true;
  const tarpCrownGeo = new THREE.CylinderGeometry(0.91, 0.91, 3.26, 12, 1, false, 0, Math.PI);
  tarpCrownGeo.rotateZ(Math.PI / 2);
  tarpCrownGeo.scale(1, 0.34, 1);
  const tarpCrown = new THREE.Mesh(tarpCrownGeo, tarpMat);
  tarpCrown.position.set(-0.92, 2.42, 0);
  tarpCrown.castShadow = true;
  g.add(tarpBody, tarpCrown);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10);
  hubGeo.rotateX(Math.PI / 2);
  for (const wx of [-1.45, 1.48]) {
    for (const wz of [-0.84, 0.84]) {
      const t = new THREE.Mesh(wheelGeo, darkMat);
      t.position.set(wx, 0.36, wz);
      const h = new THREE.Mesh(hubGeo, rimMat);
      h.position.set(wx, 0.36, wz);
      g.add(t, h);
    }
  }
  return g;
}

/** Build a parked Vietnamese motorbike / scooter */
function buildMotorbike(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.3 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.86 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.78 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.9 });

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10);
  wheelGeo.rotateX(Math.PI / 2);
  const wf = new THREE.Mesh(wheelGeo, tireMat);
  wf.position.set(0.56, 0.24, 0);
  const wr = new THREE.Mesh(wheelGeo, tireMat);
  wr.position.set(-0.56, 0.24, 0);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.34), bodyMat);
  deck.position.set(-0.08, 0.44, 0);
  deck.castShadow = true;
  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.36), bodyMat);
  frontShield.position.set(0.42, 0.68, 0);
  frontShield.rotation.z = -0.22;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.28), seatMat);
  seat.position.set(-0.22, 0.66, 0);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), metalMat);
  stem.position.set(0.38, 0.92, 0);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.66), metalMat);
  bar.position.set(0.36, 1.06, 0);

  g.add(wf, wr, deck, frontShield, seat, stem, bar);
  return g;
}

/** Build a mobile Vietnamese street-food pushcart seen directly across from 198 Lê Ấm (Screenshot 4) */
function buildStreetFoodCart(hasRedCooler: boolean): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: hasRedCooler ? 0xa3adb8 : 0x5c4632, roughness: hasRedCooler ? 0.42 : 0.82, metalness: hasRedCooler ? 0.6 : 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: hasRedCooler ? 0xd2d6d0 : 0x3b4958, roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xc2d8e8, roughness: 0.16, metalness: 0.15, transparent: true, opacity: 0.62 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.78, 0.86), frameMat);
  base.position.set(0, 0.74, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const glassCase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.68), glassMat);
  glassCase.position.set(-0.28, 1.36, 0);

  // Corner roof posts
  for (const px of [-0.76, 0.76]) {
    for (const pz of [-0.38, 0.38]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.05, 6), darkMat);
      p.position.set(px, 1.62, pz);
      g.add(p);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 1.38), roofMat);
  roof.position.set(0, 2.16, 0);
  roof.rotation.x = 0.08;
  roof.castShadow = true;

  // Spoked wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wz of [-0.46, 0.46]) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(0, 0.32, wz);
    g.add(w);
  }
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 6), darkMat);
  leg.position.set(-0.68, 0.18, 0);

  if (hasRedCooler) {
    // Iconic bright red ice cooler box on cart (Screenshot 4 center-right)
    const coolerMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.42 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.38 });
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.44), coolerMat);
    cooler.position.set(0.45, 1.35, 0.06);
    cooler.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.46), lidMat);
    lid.position.set(0.45, 1.59, 0.06);
    g.add(cooler, lid);
  } else {
    // Side dark blue tarp flap
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.06), roofMat);
    tarp.position.set(0.38, 1.56, 0.44);
    tarp.rotation.x = 0.16;
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.38), new THREE.MeshStandardMaterial({ color: 0xb9792b, roughness: 0.75 }));
    accent.position.set(0.42, 1.32, 0);
    g.add(tarp, accent);
  }

  g.add(base, glassCase, roof, leg);
  return g;
}

/** Build yellow chrysanthemum potted flower seen along neoclassical steps & neighbors */
function buildYellowFlowerPot(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f5f29, roughness: 0.82 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf2b71d, roughness: 0.72 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.34, 8), potMat);
  pot.position.y = 0.17;
  pot.castShadow = true;
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), stemMat);
  bush.position.y = 0.46;
  bush.scale.set(1.12, 0.88, 1.12);
  g.add(pot, bush);

  const budGeo = new THREE.SphereGeometry(0.065, 6, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.18 : 0.11;
    const bud = new THREE.Mesh(budGeo, flowerMat);
    bud.position.set(Math.cos(a) * r, 0.56 + (i % 3) * 0.05, Math.sin(a) * r);
    g.add(bud);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Build coiled orange conduit pipes + leaning wooden pallet + grey PVC pipes outside garage (Screenshot 4 right) */
function buildCoiledPipesAndPallet(): THREE.Group {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xd96134, roughness: 0.56 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.9 });
  const pvcMat = new THREE.MeshStandardMaterial({ color: 0x6c7580, roughness: 0.45, metalness: 0.15 });

  // Stacked coiled orange flexible conduit rings leaning against garage wall
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.56 - i * 0.05, 0.075, 8, 18), orangeMat);
    coil.position.set(0.35 + i * 0.12, 0.62 + (i % 2) * 0.14, 0.1 + i * 0.16);
    coil.rotation.set(-0.22, 0.35 + i * 0.12, 0.08);
    coil.castShadow = true;
    g.add(coil);
  }

  // Leaning wooden pallet
  const pallet = new THREE.Group();
  pallet.position.set(-0.55, 0.56, 0.35);
  pallet.rotation.set(-0.32, 0.18, 0.05);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.04), woodMat);
    slat.position.set(0, i * 0.22, 0.04);
    slat.castShadow = true;
    pallet.add(slat);
  }
  for (const bx of [-0.36, 0, 0.36]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.02, 0.07), woodMat);
    runner.position.set(bx, 0, -0.02);
    pallet.add(runner);
  }
  g.add(pallet);

  // Cluster of grey PVC pipes stacked horizontally along ground
  const pipeGeo = new THREE.CylinderGeometry(0.095, 0.095, 1.75, 10);
  pipeGeo.rotateZ(Math.PI / 2);
  for (const [py, pz] of [
    [0.095, 0.88],
    [0.095, 0.68],
    [0.25, 0.78],
  ]) {
    const p = new THREE.Mesh(pipeGeo, pvcMat);
    p.position.set(-0.45, py, pz);
    p.rotation.y = 0.06;
    p.castShadow = true;
    g.add(p);
  }
  return g;
}

/** Build the tall leafy opposite street tree wrapped with climbing vines (Screenshot 4 center) */
function buildClimbingVineTree(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c4938, roughness: 0.94 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.82 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x5a8c32, roughness: 0.75 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f5a22, roughness: 0.82 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 4.4, 8), barkMat);
  trunk.position.y = 2.2;
  trunk.castShadow = true;
  g.add(trunk);

  // Climbing vine tufts wrapping up the trunk
  const vineGeo = new THREE.IcosahedronGeometry(0.32, 0);
  for (let i = 0; i < 10; i++) {
    const ang = i * 1.1;
    const v = new THREE.Mesh(vineGeo, vineMat);
    v.position.set(Math.cos(ang) * 0.22, 0.7 + i * 0.34, Math.sin(ang) * 0.22);
    v.scale.set(1.0, 0.75, 1.0);
    g.add(v);
  }

  // Sweeping upper branches overhanging toward the road (-Z)
  const branchCurves = [
    [new THREE.Vector3(0, 3.8, 0), new THREE.Vector3(-1.4, 5.2, -1.6), new THREE.Vector3(-2.6, 5.9, -2.5)],
    [new THREE.Vector3(0, 4.1, 0), new THREE.Vector3(1.8, 5.4, -0.9), new THREE.Vector3(3.2, 6.2, -1.2)],
    [new THREE.Vector3(0, 4.2, 0), new THREE.Vector3(0.4, 6.4, 0.9), new THREE.Vector3(0.6, 7.6, 1.4)],
    [new THREE.Vector3(0, 3.9, 0), new THREE.Vector3(-1.9, 5.8, 0.8), new THREE.Vector3(-3.0, 6.7, 1.1)],
  ];
  for (const pts of branchCurves) {
    const b = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.08, 6, false), barkMat);
    b.castShadow = true;
    g.add(b);
  }

  const ico = new THREE.IcosahedronGeometry(1, 1);
  const crown: Array<[number, number, number, number, THREE.Material]> = [
    [-2.1, 5.6, -2.1, 1.45, leafLight],
    [-0.4, 5.8, -1.0, 1.65, leafDark],
    [1.8, 5.9, -0.9, 1.5, leafLight],
    [3.0, 6.1, -0.6, 1.25, leafDark],
    [-1.4, 6.7, 0.6, 1.55, leafLight],
    [0.8, 7.1, 0.8, 1.65, leafDark],
    [-2.6, 6.4, 0.9, 1.2, leafDark],
    [0.1, 6.1, 0.2, 1.45, leafLight],
  ];
  for (const [x, y, z, r, mat] of crown) {
    const p = new THREE.Mesh(ico, mat);
    p.position.set(x, y, z);
    p.scale.set(r * 1.22, r * 0.68, r * 1.05);
    p.castShadow = true;
    g.add(p);
  }
  return g;
}

/** Build the light-green corrugated double-gate garage/workshop opposite 198 Lê Ấm (Screenshot 4 right) */
function buildCorrugatedGarage(corrugatedTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const greenGateMat = new THREE.MeshStandardMaterial({ map: corrugatedTex, color: 0xd8e8df, roughness: 0.56, metalness: 0.34 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c646c, roughness: 0.52, metalness: 0.56 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd6d9db, roughness: 0.86 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.5, metalness: 0.6 });

  const enclosure = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.6, 6.4), wallMat);
  enclosure.position.set(0, 2.3, 3.2);
  enclosure.castShadow = true;
  enclosure.receiveShadow = true;
  g.add(enclosure);

  // Double green corrugated steel gate doors facing road (-Z)
  const gate = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.45, 0.14), greenGateMat);
  gate.position.set(0.35, 1.725, -0.02);
  gate.castShadow = true;
  g.add(gate);

  // Vertical corrugation ribs & center split seam
  for (let rx = -1.65; rx <= 2.35; rx += 0.4) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.42, 0.06), darkTrim);
    rib.position.set(rx, 1.72, -0.09);
    g.add(rib);
  }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.46, 0.08), darkTrim);
  seam.position.set(0.35, 1.72, -0.1);
  g.add(seam);

  // Sloped corrugated metal awning projecting over garage apron (-Z)
  const awning = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.12, 3.25), roofMat);
  awning.position.set(0, 3.92, -1.52);
  awning.rotation.x = 0.2;
  awning.castShadow = true;
  g.add(awning);

  for (const px of [-3.2, 3.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.62, 0.08), darkTrim);
    post.position.set(px, 1.81, -2.95);
    g.add(post);
  }

  return g;
}

/** Build the grand white neoclassical corner building with fluted pilasters & red-tiled steps (Screenshots 1, 4, 5) */
function buildNeoclassicalCornerBuilding(flagTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f2f0, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xe3dfd6, roughness: 0.78 });
  const redStepMat = new THREE.MeshStandardMaterial({ color: 0x8f332c, roughness: 0.76 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x24303e, roughness: 0.12, metalness: 0.25, clearcoat: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.48, metalness: 0.65 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0xc8c3b4, roughness: 0.68, metalness: 0.2 });
  const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 });

  // Main tall white volume facing road (-Z)
  const mainW = 11.4;
  const mainH = 12.2;
  const mainD = 8.8;
  const body = new THREE.Mesh(new THREE.BoxGeometry(mainW, mainH, mainD), whiteMat);
  body.position.set(0, mainH / 2, mainD / 2);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Horizontal classical cornice bands
  for (const cy of [4.15, 8.2, 11.95]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.36, 0.34, mainD + 0.36), creamMat);
    band.position.set(0, cy, mainD / 2);
    band.castShadow = true;
    g.add(band);
  }

  // Signature fluted white corner pilasters (visible right edge of Shot 4 & left of Shot 5)
  for (const px of [5.15, 0.55, -2.55, -5.2]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.76, mainH - 0.2, 0.48), whiteMat);
    pil.position.set(px, mainH / 2, -0.14);
    pil.castShadow = true;
    g.add(pil);
    for (const fx of [-0.24, -0.08, 0.08, 0.24]) {
      const flute = new THREE.Mesh(new THREE.BoxGeometry(0.06, mainH - 1.2, 0.08), creamMat);
      flute.position.set(px + fx, mainH / 2, -0.39);
      g.add(flute);
    }
  }

  // Wide 1F glass storefront window between right pilasters
  const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.25, 0.14), glassMat);
  shopGlass.position.set(2.85, 2.08, -0.05);
  g.add(shopGlass);

  // 2F dark French windows + iconic black AC condenser cage bar (Screenshot 5)
  for (const wx of [2.85, -1.0, -3.9]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.35, 0.14), glassMat);
    win.position.set(wx, 6.2, -0.06);
    g.add(win);
  }
  const acCage = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.72, 0.52), ironMat);
  acCage.position.set(2.85, 4.92, -0.38);
  acCage.castShadow = true;
  g.add(acCage);
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.04, 0.56), ironMat);
    slat.position.set(2.85, 4.64 + i * 0.11, -0.38);
    g.add(slat);
  }

  // Far-left (-X) raised red-tiled corner entrance staircase (Screenshots 1 & 5)
  const stepCount = 7;
  for (let s = 0; s < stepCount; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 0.34), redStepMat);
    step.position.set(-1.0, 0.11 + s * 0.22, -2.1 + s * 0.3);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }
  const landing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.54, 1.1), creamMat);
  landing.position.set(-1.0, 0.77, 0.12);
  g.add(landing);

  // Rolled cream shutters along far-left side bay (Screenshot 5)
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 0.14), shutterMat);
  shutter.position.set(-3.9, 1.5, -0.04);
  g.add(shutter);

  // Yellow chrysanthemum pots lining the red steps
  for (const [fx, fy, fz] of [
    [0.18, 0.22, -1.9],
    [0.18, 0.66, -1.3],
    [0.18, 1.1, -0.7],
    [-2.25, 0.22, -1.9],
    [-2.25, 0.66, -1.3],
    [5.1, 0.0, -0.78],
  ]) {
    const fp = buildYellowFlowerPot(0.88);
    fp.position.set(fx, fy, fz);
    g.add(fp);
  }

  // Hanging red Vietnam flag on corner pillar (Screenshots 1 & 5)
  const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6), ironMat);
  fPole.position.set(-2.55, 2.75, -0.82);
  fPole.rotation.x = -0.42;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.6), flagMat);
  flag.position.set(-2.55, 3.12, -1.42);
  flag.rotation.set(-0.25, Math.PI / 2, 0);
  g.add(fPole, flag);

  return g;
}

/** Build the 3-story brown/orange + mint-green townhouse with long dark awning opposite right (Screenshots 3 & 4) */
function buildOppositeBrownHouse(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f0ed, roughness: 0.78 });
  const mintMat = new THREE.MeshStandardMaterial({ color: 0x9ab8a0, roughness: 0.74 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xc97440, roughness: 0.76 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x5c3c36, roughness: 0.78 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x2f282a, roughness: 0.62, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.2, metalness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 11.4, 8.6), whiteMat);
  body.position.set(0, 5.7, 4.3);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Mint-green side cladding facing garage (-X side, clearly visible in Shot 4)
  const mintSide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 11.2, 8.4), mintMat);
  mintSide.position.set(-4.84, 5.6, 4.3);
  g.add(mintSide);

  // Signature terracotta-orange balcony accents on 2F & 3F (Screenshots 3 & 4)
  for (const by of [4.8, 8.3]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 0.45), orangeMat);
    band.position.set(-1.3, by, -0.18);
    band.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.0, 0.14), glassMat);
    win.position.set(-1.3, by + 1.48, -0.04);
    g.add(band, win);
  }
  const brownPier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 11.4, 0.36), brownMat);
  brownPier.position.set(3.2, 5.7, -0.12);
  g.add(brownPier);

  // Long dark corrugated awning spanning front sidewalk where motorbikes park (Screenshots 3 & 4)
  const awning = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 3.05), awningMat);
  awning.position.set(0, 3.25, -1.42);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);

  for (const px of [-4.9, 0, 4.9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 6), awningMat);
    post.position.set(px, 1.45, -2.75);
    g.add(post);
  }

  return g;
}

export type BiomeCategory =
  | 'roads'
  | 'sidewalks'
  | 'buildings'
  | 'plants'
  | 'vehicles'
  | 'lighting';

export type HouseAtomicPart =
  | 'doors'
  | 'windows'
  | 'floors'
  | 'roofs'
  | 'garage'
  | 'signage';

export interface StreetSlotRoots {
  garage: THREE.Object3D;
  neighborRight: THREE.Object3D;
  streetVehicle: THREE.Object3D;
}

export function tagSubtree<T extends THREE.Object3D>(
  obj: T,
  biome: BiomeCategory,
  atomic?: HouseAtomicPart,
): T {
  obj.userData.biome = biome;
  if (atomic) obj.userData.atomic = atomic;
  obj.traverse((child) => {
    child.userData.biome = biome;
    if (atomic) child.userData.atomic = atomic;
  });
  return obj;
}

/**
 * Build the exact 3-story white modern Vietnamese townhouse `198 Lê Ấm` exterior facade shell
 * matching both Google Street View screenshots (dark 4-panel gate, blue 198 plaque, transom grille,
 * right wing glass doors + brick planter + stone bench + bonsai with flag, 2nd-floor recessed
 * balcony + wood soffit + diamond lights + distinctive white ARCHED opening, 3rd-floor terrace +
 * cantilevered white roof canopy with wood soffit & left open pergola cutout + stepped parapet).
 */
export function buildLeAm198FacadeShell(textures: StreetTexturePack): {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const materials: THREE.MeshStandardMaterial[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const regMat = <T extends THREE.MeshStandardMaterial>(m: T): T => {
    m.transparent = true;
    m.opacity = 1;
    materials.push(m);
    disposables.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const tagHouse = <T extends THREE.Object3D>(
    obj: T,
    biome: BiomeCategory,
    atomic?: HouseAtomicPart,
  ): T => {
    tagSubtree(obj, biome, atomic);
    return obj;
  };

  const whiteWall = regMat(new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.72, metalness: 0.02 }));
  const offWhiteWall = regMat(new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.78 }));
  const darkRecess = regMat(new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.85 }));
  const gateSteel = regMat(new THREE.MeshStandardMaterial({ color: 0x26211f, roughness: 0.44, metalness: 0.72 }));
  const frameGrey = regMat(new THREE.MeshStandardMaterial({ color: 0x45494e, roughness: 0.42, metalness: 0.55 }));
  const woodSoffitMat = regMat(new THREE.MeshStandardMaterial({ map: textures.woodSoffit, roughness: 0.62 }));
  const creamTileMat = regMat(new THREE.MeshStandardMaterial({ map: textures.creamTile, roughness: 0.42, metalness: 0.06 }));
  const brickPlanterMat = regMat(new THREE.MeshStandardMaterial({ map: textures.redBrickTile, roughness: 0.84 }));
  const plaqueMat = regMat(new THREE.MeshStandardMaterial({ map: textures.plaque198, roughness: 0.35, metalness: 0.18 }));
  const glassDarkMat = regMat(new THREE.MeshStandardMaterial({ color: 0x202730, roughness: 0.12, metalness: 0.35, opacity: 0.88 }));
  const glassLightMat = regMat(new THREE.MeshStandardMaterial({ color: 0x99b2c7, roughness: 0.1, metalness: 0.25, opacity: 0.62 }));
  const diamondLightMat = regMat(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffefc2, emissiveIntensity: 0.85, roughness: 0.18 }));
  diamondLightMat.name = 'soffit_diamond_emissive';
  const leafMat = regMat(new THREE.MeshStandardMaterial({ color: 0x417430, roughness: 0.78 }));

  // Shell aligns cleanly to front z = +4.95 facing the street (+Z)
  const frontZ = 4.95;
  const backZ = -4.85;
  const leftX = -6.3;
  const splitX = 0.25; // division between main left townhouse bay and right attached wing
  const rightX = 6.2;
  const mainW = splitX - leftX; // 6.55m
  const wingW = rightX - splitX; // 5.95m
  const totalW = rightX - leftX; // 12.5m
  const totalD = frontZ - backZ; // 9.8m

  // =========================================================================
  // 1. SIDE & BACK ENCLOSURE WALLS (clean 360° finished white house)
  // =========================================================================
  const sideH = 9.9;
  const leftSide = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, sideH, totalD)), offWhiteWall), 'buildings', 'floors');
  leftSide.position.set(leftX + 0.16, sideH / 2, (frontZ + backZ) / 2);
  leftSide.castShadow = true;
  leftSide.receiveShadow = true;

  const rightSide = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, sideH, totalD)), offWhiteWall), 'buildings', 'floors');
  rightSide.position.set(rightX - 0.16, sideH / 2, (frontZ + backZ) / 2);
  rightSide.castShadow = true;

  const backWall = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW, sideH, 0.34)), offWhiteWall), 'buildings', 'floors');
  backWall.position.set((leftX + rightX) / 2, sideH / 2, backZ + 0.17);
  backWall.receiveShadow = true;
  group.add(leftSide, rightSide, backWall);

  // Subtle rear windows so orbiting behind the house feels complete
  for (const wy of [2.1, 5.2, 8.2]) {
    for (const wx of [-3.4, 2.2]) {
      const rw = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.35, 0.14)), glassDarkMat), 'buildings', 'windows');
      rw.position.set(wx, wy, backZ - 0.04);
      group.add(rw);
    }
  }

  // =========================================================================
  // 2. GROUND FLOOR (y = 0 .. 3.55m)
  // =========================================================================
  const g1H = 3.55;
  // Dark interior backing behind gate & wing doors
  const innerBack = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW - 0.6, g1H - 0.1, 0.25)), darkRecess), 'buildings', 'floors');
  innerBack.position.set((leftX + rightX) / 2, g1H / 2, frontZ - 2.1);
  group.add(innerBack);

  // Cream ceramic tiled side pilasters framing the main gate
  const leftPilaster = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, g1H, 0.44)), creamTileMat), 'buildings', 'floors');
  leftPilaster.position.set(leftX + 0.38, g1H / 2, frontZ - 0.1);
  leftPilaster.castShadow = true;

  const midPilaster = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, g1H, 0.44)), creamTileMat), 'buildings', 'floors');
  midPilaster.position.set(splitX - 0.34, g1H / 2, frontZ - 0.1);
  midPilaster.castShadow = true;

  const wingRightPier = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, g1H, 0.42)), whiteWall), 'buildings', 'floors');
  wingRightPier.position.set(rightX - 0.27, g1H / 2, frontZ - 0.12);
  group.add(leftPilaster, midPilaster, wingRightPier);

  // Iconic BLUE street plaque `198 LÊ ẤM` on left pilaster
  const plaque = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.05)), plaqueMat), 'buildings', 'signage');
  plaque.position.set(leftX + 0.46, 1.98, frontZ + 0.15);
  group.add(plaque);

  // Left concrete base planter + green leaves + white pot
  const lowPlanter = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.45, 0.56)), whiteWall), 'buildings', 'floors');
  lowPlanter.position.set(leftX - 0.25, 0.225, frontZ + 0.15);
  const lowShrub = tagHouse(new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), leafMat), 'plants');
  lowShrub.position.set(leftX - 0.25, 0.58, frontZ + 0.18);
  lowShrub.scale.set(1.2, 0.85, 0.9);
  group.add(lowPlanter, lowShrub);

  // Dark 4-panel vertical steel sliding gate (y = 0 .. 2.75m) -> atomic: 'doors'
  const gateGroup = new THREE.Group();
  const gateW = mainW - 1.44; // ~5.11m
  const gateH = 2.72;
  const gateCenterX = leftX + 0.76 + gateW / 2;
  const gateZ = frontZ - 0.02;

  for (const ry of [0.06, 1.15, 2.66]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateW, 0.07, 0.06)), gateSteel);
    rail.position.set(gateCenterX, ry, gateZ);
    gateGroup.add(rail);
  }
  const panelCount = 4;
  for (let p = 0; p <= panelCount; p++) {
    const px = leftX + 0.76 + (p / panelCount) * gateW;
    const stile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, gateH, 0.07)), gateSteel);
    stile.position.set(px, gateH / 2, gateZ);
    gateGroup.add(stile);
  }
  const barGeo = trackGeo(new THREE.BoxGeometry(0.032, gateH - 0.06, 0.032));
  const barCount = 34;
  for (let i = 1; i < barCount; i++) {
    const bx = leftX + 0.76 + (i / barCount) * gateW;
    const bar = new THREE.Mesh(barGeo, gateSteel);
    bar.position.set(bx, gateH / 2, gateZ);
    bar.castShadow = true;
    gateGroup.add(bar);
  }
  group.add(tagHouse(gateGroup, 'buildings', 'doors'));

  // White concrete lintel beam above gate + right wing doors
  const lintel = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW, 0.24, 0.46)), whiteWall), 'buildings', 'floors');
  lintel.position.set((leftX + rightX) / 2, 2.84, frontZ - 0.04);
  group.add(lintel);

  // Full-width dark steel vertical-bar transom grille above the lintel (y = 2.96 .. 3.55m)
  const transomGroup = new THREE.Group();
  const transomTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW, 0.08, 0.08)), gateSteel);
  transomTop.position.set((leftX + rightX) / 2, 3.52, frontZ + 0.06);
  transomGroup.add(transomTop);
  const tBarGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.56, 0.026));
  const tBars = 62;
  for (let i = 0; i <= tBars; i++) {
    const tx = leftX + 0.1 + (i / tBars) * (totalW - 0.2);
    const tb = new THREE.Mesh(tBarGeo, gateSteel);
    tb.position.set(tx, 3.24, frontZ + 0.06);
    transomGroup.add(tb);
  }
  group.add(tagHouse(transomGroup, 'buildings', 'doors'));

  // Right attached wing: glass double doors + terracotta brick planter wall
  const wingDoorsGroup = new THREE.Group();
  const wingDoorsW = 2.55;
  const wingDoorsX = splitX + 0.35 + wingDoorsW / 2;
  const doorFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wingDoorsW, 0.1, 0.14)), frameGrey);
  doorFrameTop.position.set(wingDoorsX, 2.66, frontZ - 0.08);
  const doorLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wingDoorsW * 0.46, 2.58, 0.06)), glassLightMat);
  doorLeft.position.set(wingDoorsX - wingDoorsW * 0.23, 1.32, frontZ - 0.06);
  const doorRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wingDoorsW * 0.46, 2.58, 0.06)), glassLightMat);
  doorRight.position.set(wingDoorsX + wingDoorsW * 0.25, 1.32, frontZ - 0.12);
  doorRight.rotation.y = 0.22;
  const doorMidStileL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 2.62, 0.09)), frameGrey);
  doorMidStileL.position.set(wingDoorsX - 0.04, 1.31, frontZ - 0.06);
  const doorMidStileR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 2.62, 0.09)), frameGrey);
  doorMidStileR.position.set(wingDoorsX + wingDoorsW * 0.48, 1.31, frontZ - 0.06);
  const doorLeftStile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 2.62, 0.09)), frameGrey);
  doorLeftStile.position.set(wingDoorsX - wingDoorsW * 0.48, 1.31, frontZ - 0.06);
  wingDoorsGroup.add(doorFrameTop, doorLeft, doorRight, doorMidStileL, doorMidStileR, doorLeftStile);
  group.add(tagHouse(wingDoorsGroup, 'buildings', 'doors'));

  // Terracotta red brick-patterned planter wall right of the double doors
  const brickW = rightX - 0.54 - (splitX + 0.35 + wingDoorsW);
  const brickWall = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(brickW, 2.25, 0.34)), brickPlanterMat), 'buildings', 'floors');
  brickWall.position.set(splitX + 0.35 + wingDoorsW + brickW / 2, 1.125, frontZ - 0.08);
  brickWall.castShadow = true;
  group.add(brickWall);
  const brickCap = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(brickW + 0.1, 0.12, 0.4)), whiteWall), 'buildings', 'floors');
  brickCap.position.set(brickWall.position.x, 2.3, frontZ - 0.08);
  group.add(brickCap);

  // =========================================================================
  // 3. SECOND FLOOR (y = 3.55 .. 7.05m)
  // =========================================================================
  const f2Y = 3.55;
  const f2H = 3.5;

  const f2Slab = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.12, 0.34, 1.45)), whiteWall), 'buildings', 'floors');
  f2Slab.position.set((leftX + rightX) / 2, f2Y + 0.17, frontZ - 0.12);
  f2Slab.castShadow = true;
  f2Slab.receiveShadow = true;
  group.add(f2Slab);

  const f2LeftPier = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, f2H, 1.15)), whiteWall), 'buildings', 'floors');
  f2LeftPier.position.set(leftX + 0.225, f2Y + f2H / 2, frontZ - 0.15);
  const f2RightPier = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, f2H, 1.15)), whiteWall), 'buildings', 'floors');
  f2RightPier.position.set(splitX - 0.225, f2Y + f2H / 2, frontZ - 0.15);
  const f2TopFascia = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW, 0.44, 1.45)), whiteWall), 'buildings', 'floors');
  f2TopFascia.position.set(leftX + mainW / 2, f2Y + f2H - 0.22, frontZ - 0.08);
  f2TopFascia.castShadow = true;
  group.add(f2LeftPier, f2RightPier, f2TopFascia);

  const f2Soffit = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW - 0.85, 0.08, 1.18)), woodSoffitMat), 'buildings', 'floors');
  f2Soffit.position.set(leftX + mainW / 2, f2Y + f2H - 0.46, frontZ - 0.1);
  group.add(f2Soffit);

  // 2 iconic diamond recessed ceiling lights in wood soffit
  for (const dx of [-1.55, 1.45]) {
    const dl = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.28)), diamondLightMat), 'lighting');
    dl.position.set(leftX + mainW / 2 + dx, f2Y + f2H - 0.51, frontZ + 0.14);
    dl.rotation.y = Math.PI / 4;
    group.add(dl);
  }

  // Dark charcoal recessed back wall + French glass double doors + upper transom
  const f2BackWall = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW - 0.4, f2H - 0.3, 0.24)), darkRecess), 'buildings', 'floors');
  f2BackWall.position.set(leftX + mainW / 2, f2Y + f2H / 2, frontZ - 0.86);
  group.add(f2BackWall);

  const f2WinGroup = new THREE.Group();
  const f2Glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 2.38, 0.08)), glassLightMat);
  f2Glass.position.set(leftX + mainW / 2, f2Y + 1.56, frontZ - 0.72);
  f2WinGroup.add(f2Glass);
  for (const mx of [-1.72, -0.82, 0, 0.82, 1.72]) {
    const mul = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.42, 0.11)), frameGrey);
    mul.position.set(leftX + mainW / 2 + mx, f2Y + 1.56, frontZ - 0.71);
    f2WinGroup.add(mul);
  }
  for (const my of [1.82, 2.28, 2.75]) {
    const tr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.52, 0.08, 0.11)), frameGrey);
    tr.position.set(leftX + mainW / 2, f2Y + my, frontZ - 0.71);
    f2WinGroup.add(tr);
  }
  group.add(tagHouse(f2WinGroup, 'buildings', 'windows'));

  // Balcony vertical-bar railing (left bay)
  const f2RailGroup = new THREE.Group();
  const railW = mainW - 0.86;
  const railTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railW, 0.06, 0.06)), gateSteel);
  railTop.position.set(leftX + mainW / 2, f2Y + 1.24, frontZ + 0.5);
  const railBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railW, 0.05, 0.05)), gateSteel);
  railBot.position.set(leftX + mainW / 2, f2Y + 0.42, frontZ + 0.5);
  f2RailGroup.add(railTop, railBot);
  const rBarGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.82, 0.024));
  for (let i = 0; i <= 28; i++) {
    const rx = leftX + 0.43 + (i / 28) * railW;
    const rb = new THREE.Mesh(rBarGeo, gateSteel);
    rb.position.set(rx, f2Y + 0.83, frontZ + 0.5);
    f2RailGroup.add(rb);
  }
  group.add(tagHouse(f2RailGroup, 'buildings', 'floors'));

  // RIGHT BAY: Signature white facade wall with ARCHED left opening + rectangular right opening
  const wallShape = new THREE.Shape();
  wallShape.moveTo(0, 0);
  wallShape.lineTo(wingW, 0);
  wallShape.lineTo(wingW, f2H);
  wallShape.lineTo(0, f2H);
  wallShape.closePath();

  const archX = 0.62;
  const archW = 1.62;
  const archBot = 0.36;
  const archSpring = 1.98;
  const archR = archW / 2;
  const archHole = new THREE.Path();
  archHole.moveTo(archX, archBot);
  archHole.lineTo(archX + archW, archBot);
  archHole.lineTo(archX + archW, archSpring);
  archHole.absarc(archX + archR, archSpring, archR, 0, Math.PI, false);
  archHole.lineTo(archX, archBot);
  wallShape.holes.push(archHole);

  const recX = 2.68;
  const recW = 2.68;
  const recBot = 0.36;
  const recTop = 2.74;
  const rectHole = new THREE.Path();
  rectHole.moveTo(recX, recBot);
  rectHole.lineTo(recX + recW, recBot);
  rectHole.lineTo(recX + recW, recTop);
  rectHole.lineTo(recX, recTop);
  rectHole.closePath();
  wallShape.holes.push(rectHole);

  const wingF2Geo = trackGeo(
    new THREE.ExtrudeGeometry(wallShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 }),
  );
  const wingF2Wall = tagHouse(new THREE.Mesh(wingF2Geo, whiteWall), 'buildings', 'floors');
  wingF2Wall.position.set(splitX, f2Y, frontZ - 0.14);
  wingF2Wall.castShadow = true;
  wingF2Wall.receiveShadow = true;
  group.add(wingF2Wall);

  const wingInnerBack = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wingW - 0.2, f2H - 0.1, 0.2)), darkRecess), 'buildings', 'floors');
  wingInnerBack.position.set(splitX + wingW / 2, f2Y + f2H / 2, frontZ - 1.1);
  group.add(wingInnerBack);

  for (const [hx, hw] of [
    [splitX + archX, archW],
    [splitX + recX, recW],
  ]) {
    const rt = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hw, 0.05, 0.05)), gateSteel), 'buildings', 'floors');
    rt.position.set(hx + hw / 2, f2Y + 1.24, frontZ - 0.18);
    group.add(rt);
    const nBars = Math.max(8, Math.round(hw * 7));
    for (let i = 0; i <= nBars; i++) {
      const b = tagHouse(new THREE.Mesh(rBarGeo, gateSteel), 'buildings', 'floors');
      b.position.set(hx + (i / nBars) * hw, f2Y + 0.82, frontZ - 0.18);
      group.add(b);
    }
    const potPlant = tagHouse(new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), leafMat), 'plants');
    potPlant.position.set(hx + hw * 0.35, f2Y + 0.9, frontZ - 0.45);
    potPlant.scale.set(1.4, 1.0, 0.8);
    const potPlant2 = tagHouse(new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.28, 0)), leafMat), 'plants');
    potPlant2.position.set(hx + hw * 0.72, f2Y + 1.35, frontZ - 0.52);
    potPlant2.scale.set(1.1, 1.2, 0.8);
    group.add(potPlant, potPlant2);
  }

  const cornice = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.18, 0.24, 0.55)), whiteWall), 'buildings', 'floors');
  cornice.position.set((leftX + rightX) / 2, f2Y + f2H + 0.12, frontZ + 0.16);
  group.add(cornice);

  // =========================================================================
  // 4. THIRD FLOOR / ROOF TERRACE (y = 7.05 .. 10.65m)
  // =========================================================================
  const f3Y = 7.05;
  const f3H = 3.55;

  const f3Slab = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW, 0.26, totalD)), whiteWall), 'buildings', 'floors');
  f3Slab.position.set((leftX + rightX) / 2, f3Y + 0.13, (frontZ + backZ) / 2);
  f3Slab.receiveShadow = true;
  group.add(f3Slab);

  const f3RailGroup = new THREE.Group();
  for (let ry = 0.48; ry <= 1.34; ry += 0.28) {
    const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW - 0.5, 0.045, 0.045)), gateSteel);
    hBar.position.set(leftX + mainW / 2, f3Y + ry, frontZ - 0.05);
    f3RailGroup.add(hBar);
  }
  for (const px of [leftX + 0.35, leftX + mainW * 0.5, splitX - 0.35]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.2, 0.06)), gateSteel);
    post.position.set(px, f3Y + 0.78, frontZ - 0.05);
    f3RailGroup.add(post);
  }
  group.add(tagHouse(f3RailGroup, 'buildings', 'floors'));

  const f3BackWall = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW - 0.2, f3H - 0.2, 0.26)), darkRecess), 'buildings', 'floors');
  f3BackWall.position.set(leftX + mainW / 2, f3Y + f3H / 2, frontZ - 2.35);
  group.add(f3BackWall);
  const f3Doors = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.25, 0.08)), glassLightMat), 'buildings', 'doors');
  f3Doors.position.set(leftX + mainW / 2, f3Y + 1.38, frontZ - 2.2);
  group.add(f3Doors);

  const f3LeftFin = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, f3H, 1.85)), whiteWall), 'buildings', 'floors');
  f3LeftFin.position.set(leftX + 0.18, f3Y + f3H / 2, frontZ - 0.7);
  f3LeftFin.castShadow = true;
  const f3RightFin = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, f3H, 1.85)), whiteWall), 'buildings', 'floors');
  f3RightFin.position.set(splitX - 0.18, f3Y + f3H / 2, frontZ - 0.7);
  f3RightFin.castShadow = true;
  group.add(f3LeftFin, f3RightFin);

  // ROOF CANOPY + PERGOLA + PARAPET -> atomic: 'roofs'
  const canopyY = f3Y + f3H;
  const pergolaW = 2.05;
  const solidCanopyW = mainW - pergolaW;

  const frontFascia = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW + 0.12, 0.42, 0.34)), whiteWall), 'buildings', 'roofs');
  frontFascia.position.set(leftX + mainW / 2, canopyY - 0.15, frontZ + 0.12);
  frontFascia.castShadow = true;
  group.add(frontFascia);

  const solidRoof = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(solidCanopyW, 0.34, 2.6)), whiteWall), 'buildings', 'roofs');
  solidRoof.position.set(leftX + pergolaW + solidCanopyW / 2, canopyY - 0.12, frontZ - 1.0);
  solidRoof.castShadow = true;
  group.add(solidRoof);

  const f3WoodSoffit = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(solidCanopyW - 0.25, 0.08, 2.2)), woodSoffitMat), 'buildings', 'roofs');
  f3WoodSoffit.position.set(leftX + pergolaW + solidCanopyW / 2, canopyY - 0.31, frontZ - 0.92);
  group.add(f3WoodSoffit);

  for (const dx of [-1.05, 1.05]) {
    const dl = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.05, 0.3)), diamondLightMat), 'lighting');
    dl.position.set(leftX + pergolaW + solidCanopyW / 2 + dx, canopyY - 0.36, frontZ - 0.55);
    dl.rotation.y = Math.PI / 4;
    group.add(dl);
  }

  const pBackBeam = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pergolaW, 0.34, 0.34)), whiteWall), 'buildings', 'roofs');
  pBackBeam.position.set(leftX + pergolaW / 2, canopyY - 0.12, frontZ - 2.15);
  group.add(pBackBeam);
  for (let i = 0; i < 6; i++) {
    const slat = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.2, 2.35)), whiteWall), 'buildings', 'roofs');
    slat.position.set(leftX + 0.32 + i * 0.28, canopyY - 0.14, frontZ - 1.0);
    slat.castShadow = true;
    group.add(slat);
  }

  const paraShape = new THREE.Shape();
  paraShape.moveTo(0, 0);
  paraShape.lineTo(wingW, 0);
  paraShape.lineTo(wingW, 0.85);
  paraShape.lineTo(wingW - 1.3, 1.25);
  paraShape.lineTo(wingW - 2.6, 2.35);
  paraShape.lineTo(wingW - 4.1, 2.35);
  paraShape.lineTo(0, 3.35);
  paraShape.closePath();

  const paraGeo = trackGeo(new THREE.ExtrudeGeometry(paraShape, { depth: 0.36, bevelEnabled: false }));
  const paraMesh = tagHouse(new THREE.Mesh(paraGeo, whiteWall), 'buildings', 'roofs');
  paraMesh.position.set(splitX, f3Y + 0.1, frontZ - 0.22);
  paraMesh.castShadow = true;
  group.add(paraMesh);

  const roofFrame = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mainW - 0.8, 0.06, 1.9)), gateSteel), 'buildings', 'roofs');
  roofFrame.position.set(leftX + mainW / 2, f3Y + 1.85, frontZ - 0.9);
  group.add(roofFrame);

  const rearRoofCap = tagHouse(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW, 0.28, totalD - 2.5)), offWhiteWall), 'buildings', 'roofs');
  rearRoofCap.position.set((leftX + rightX) / 2, f3Y + 2.8, backZ + (totalD - 2.5) / 2);
  group.add(rearRoofCap);

  return {
    group,
    materials,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Build the complete authentic `Đường Lê Ấm` streetscape seen in both Google Street View screenshots:
 * - Tiled sidewalks with curb stones & driveway ramp
 * - Two-lane asphalt road with dashed yellow centerline & painted `Lê Ấm` road marking
 * - Iconic mango tree (left), sparse deciduous sidewalk tree (right wing), blooming bougainvillea (across)
 * - Stone bench/table + bonsai pot with Vietnamese red flag directly in front of 198 Lê Ấm
 * - Neighboring Vietnamese townhouses (incl. stone-pillar 2-story neighbor & exposed red-brick 4-story build)
 * - Concrete utility poles, green LED streetlamps & overhead sagging power cables
 * - Parked cars (red, black, grey-covered, maroon) & green municipal trash bins
 */
export function buildLeAmStreetEnvironment(textures: StreetTexturePack): {
  group: THREE.Group;
  slotRoots: StreetSlotRoots;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const addTagged = (
    biome: BiomeCategory,
    atomic: HouseAtomicPart | undefined,
    ...objs: THREE.Object3D[]
  ) => {
    for (const o of objs) {
      tagSubtree(o, biome, atomic);
      group.add(o);
    }
  };

  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkTile,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.04,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xb1b5b8, roughness: 0.92 });
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.roadAsphalt,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.032,
    roughness: 0.86,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelTex = makeTex(createRoadLabelCanvas(), 8, 1, 1, true);
  const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0f1f2, roughness: 0.78 });
  const greyMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.78 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.45, metalness: 0.65 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e2024 });
  const neighborLight = new THREE.MeshStandardMaterial({ map: textures.neighborFacadeLight, roughness: 0.8 });
  const neighborWarm = new THREE.MeshStandardMaterial({ map: textures.neighborFacadeWarm, roughness: 0.82 });
  const stonePillarMat = new THREE.MeshStandardMaterial({ map: textures.stackedStone, bumpMap: textures.brickBump, bumpScale: 0.04, roughness: 0.88 });
  const rawBrickMat = new THREE.MeshStandardMaterial({ map: textures.rawBrick, bumpMap: textures.brickBump, bumpScale: 0.05, roughness: 0.92 });
  const slabConcrete = new THREE.MeshStandardMaterial({ color: 0xb7b9bc, roughness: 0.92 });
  const grassLotMat = new THREE.MeshStandardMaterial({ map: textures.grassGround, roughness: 0.96 });
  const chainLinkMat = new THREE.MeshStandardMaterial({ map: textures.chainLink, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 });
  const flagMat = new THREE.MeshStandardMaterial({ map: textures.vietnamFlag, side: THREE.DoubleSide, roughness: 0.65 });

  disposables.push(
    sidewalkMat, curbMat, roadMat, labelTex, labelMat, whiteMat, greyMat, darkMetal,
    wireMat, neighborLight, neighborWarm, stonePillarMat, rawBrickMat, slabConcrete, grassLotMat, flagMat,
  );

  // 1. SIDEWALKS & TWO-LANE ASPHALT ROAD — grounded EXACTLY flush onto y = 0.0 grid plane!
  const streetLen = 136;
  const nearSidewalk = new THREE.Mesh(new THREE.BoxGeometry(streetLen, 0.13, 4.4), sidewalkMat);
  nearSidewalk.position.set(0, 0.065, 7.15);
  nearSidewalk.receiveShadow = true;

  const farSidewalk = new THREE.Mesh(new THREE.BoxGeometry(streetLen, 0.13, 4.2), sidewalkMat);
  farSidewalk.position.set(0, 0.065, 19.6);
  farSidewalk.receiveShadow = true;

  const nearCurb = new THREE.Mesh(new THREE.BoxGeometry(streetLen, 0.16, 0.22), curbMat);
  nearCurb.position.set(0, 0.08, 9.25);
  const farCurb = new THREE.Mesh(new THREE.BoxGeometry(streetLen, 0.16, 0.22), curbMat);
  farCurb.position.set(0, 0.08, 17.55);

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.10, 0.65), curbMat);
  ramp.position.set(-3.0, 0.05, 9.5);
  ramp.rotation.x = 0.14;

  addTagged('sidewalks', undefined, nearSidewalk, farSidewalk, nearCurb, farCurb, ramp);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(streetLen, 8.2), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.008, 13.4);
  road.receiveShadow = true;

  const roadMarkingRight = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.5), labelMat);
  roadMarkingRight.rotation.x = -Math.PI / 2;
  roadMarkingRight.rotation.z = Math.PI / 2;
  roadMarkingRight.position.set(7.6, 0.015, 15.1);

  const roadMarkingLeft = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.35), labelMat);
  roadMarkingLeft.rotation.x = -Math.PI / 2;
  roadMarkingLeft.rotation.z = -Math.PI / 2;
  roadMarkingLeft.position.set(-13.8, 0.015, 14.35);

  addTagged('roads', undefined, road, roadMarkingRight, roadMarkingLeft);

  // 2. FOREGROUND PROPS DIRECTLY IN FRONT OF 198 LÊ ẤM
  const benchSet = buildStoneBenchSet();
  benchSet.position.set(2.25, 0.13, 6.25);
  addTagged('sidewalks', undefined, benchSet);

  const heroBonsai = buildBonsaiPot(textures.vietnamFlag, true);
  heroBonsai.position.set(4.95, 0.13, 6.18);
  const rightBonsai = buildBonsaiPot(textures.vietnamFlag, false);
  rightBonsai.position.set(6.5, 0.13, 6.32);
  rightBonsai.scale.setScalar(0.92);
  addTagged('plants', undefined, heroBonsai, rightBonsai);

  const bin1 = buildGreenTrashBin();
  bin1.position.set(7.9, 0.13, 6.2);
  const bin2 = buildGreenTrashBin();
  bin2.position.set(13.8, 0.13, 8.6);
  const bin3 = buildGreenTrashBin();
  bin3.position.set(15.0, 0.13, 8.6);
  addTagged('sidewalks', undefined, bin1, bin2, bin3);

  // 3. ICONIC FLANKING TREES
  const mangoTree = buildMangoTree(1.06);
  mangoTree.position.set(-8.6, 0.12, 6.55);
  const sidewalkTree = buildSidewalkTree();
  sidewalkTree.position.set(3.2, 0.13, 8.15);
  const heroTreePit = buildTreePit(1.3);
  heroTreePit.position.set(3.2, 0.13, 8.15);
  addTagged('plants', undefined, mangoTree, sidewalkTree, heroTreePit);

  for (const [px, pz, pCol, lCol, sc, sp] of [
    [3.95, 5.75, 0x8d5239, 0x3b7430, 0.95, false],
    [4.45, 6.45, 0x7c4832, 0x4d8236, 0.8, true],
    [5.65, 6.55, 0x9b5a3c, 0x2f6327, 0.88, false],
    [6.1, 5.95, 0x6f432f, 0x3d702a, 1.05, false],
    [7.2, 6.35, 0x8a5138, 0x4f8434, 0.72, true],
    [-6.65, 5.75, 0xd8dad6, 0x3f6e2d, 0.82, false],
    [1.35, 5.65, 0x8a5138, 0x3b6e28, 0.76, true],
  ] as Array<[number, number, number, number, number, boolean]>) {
    const pot = buildPottedShrub(pCol, lCol, sc, sp);
    pot.position.set(px, 0.13, pz);
    addTagged('plants', undefined, pot);
  }

  // Vacant lot + wire chain-link fence
  const vacantLot = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.06, 10.5), grassLotMat);
  vacantLot.position.set(-12.2, 0.03, 0.2);
  vacantLot.receiveShadow = true;
  const fenceBase = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.48, 0.24), greyMat);
  fenceBase.position.set(-11.8, 0.26, 4.9);
  const chainPanel = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.65), chainLinkMat);
  chainPanel.position.set(-11.8, 1.32, 4.9);
  addTagged('sidewalks', undefined, vacantLot, fenceBase, chainPanel);
  for (let fx = -16.4; fx <= -7.2; fx += 2.3) {
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), greyMat);
    fp.position.set(fx, 1.15, 4.9);
    addTagged('sidewalks', undefined, fp);
  }
  for (const fy of [0.95, 1.55, 2.15]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.04, 0.04), greyMat);
    rail.position.set(-11.8, fy, 4.9);
    addTagged('sidewalks', undefined, rail);
  }

  for (const [bx, bz, sc, tint] of [
    [-8.6, 4.1, 1.45, 0x3b6a24],
    [-10.2, 4.35, 1.6, 0x48792b],
    [-11.8, 4.2, 1.35, 0x2e581c],
    [-13.6, 4.45, 1.55, 0x4e7f2e],
    [-15.2, 4.25, 1.4, 0x386421],
    [-12.6, 5.25, 0.92, 0x528434],
    [-14.4, 5.3, 0.85, 0x3e6c28],
    [-9.8, 2.4, 1.75, 0x366020],
    [-13.2, 2.1, 1.65, 0x447228],
  ] as Array<[number, number, number, number]>) {
    const bush = buildTropicalBush(sc, tint);
    bush.position.set(bx, 0.06, bz);
    addTagged('plants', undefined, bush);
  }

  const foamMat = new THREE.MeshStandardMaterial({ color: 0xe2a83c, roughness: 0.85 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x3b6cb7, roughness: 0.65 });
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.48), foamMat);
  box1.position.set(-7.35, 0.35, 5.45);
  box1.castShadow = true;
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.42), foamMat);
  box2.position.set(-7.38, 0.74, 5.42);
  const whitePot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.56, 8), whiteMat);
  whitePot.position.set(-6.75, 0.41, 5.65);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.36, 0.42), crateMat);
  crate.position.set(-10.8, 0.31, 6.25);
  addTagged('sidewalks', undefined, box1, box2, whitePot, crate);

  const potR1 = buildYellowFlowerPot(0.75);
  potR1.position.set(12.2, 0.13, 5.65);
  const potR2 = buildYellowFlowerPot(0.72);
  potR2.position.set(13.1, 0.13, 5.75);
  addTagged('plants', undefined, potR1, potR2);

  // 4. NEIGHBORING HOUSES — SAME SIDE (RIGHT / NORTH, +X)
  const n1 = new THREE.Group();
  n1.name = 'slot_neighbor_right';
  n1.position.set(9.1, 0, 0.4);
  const n1Body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 7.2, 8.8), whiteMat);
  n1Body.position.y = 3.6;
  n1Body.castShadow = true;
  n1Body.receiveShadow = true;
  const n1Bay = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.2, 1.4), greyMat);
  n1Bay.position.set(0, 5.2, 4.65);
  const n1Pillar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 7.4, 1.25), stonePillarMat);
  n1Pillar.position.set(2.38, 3.7, 4.72);
  n1Pillar.castShadow = true;
  const n1Win = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.9, 0.14), darkMetal);
  n1Win.position.set(-0.4, 5.15, 5.38);
  const n1Gate = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.6, 0.14), greyMat);
  n1Gate.position.set(-0.5, 1.35, 4.48);
  const n1Awning = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 1.35), darkMetal);
  n1Awning.position.set(0, 3.32, 5.15);
  n1Awning.rotation.x = 0.08;
  n1.add(n1Body, n1Bay, n1Pillar, n1Win, n1Gate, n1Awning);
  addTagged('buildings', undefined, n1);

  const n2 = new THREE.Group();
  n2.position.set(16.2, 0, 0.2);
  const n2Body = new THREE.Mesh(new THREE.BoxGeometry(8.2, 6.2, 9.2), neighborLight);
  n2Body.position.y = 3.1;
  n2Body.castShadow = true;
  const n2Canopy = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.24, 1.6), darkMetal);
  n2Canopy.position.set(0, 3.2, 4.8);
  n2.add(n2Body, n2Canopy);
  addTagged('buildings', undefined, n2);

  const n3 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 10.4, 9.4), neighborLight);
  n3.position.set(24.0, 5.2, 0.2);
  n3.castShadow = true;
  n3.receiveShadow = true;
  addTagged('buildings', undefined, n3);

  const brickHouse = new THREE.Group();
  brickHouse.position.set(32.2, 0, 0.0);
  const bCore = new THREE.Mesh(new THREE.BoxGeometry(7.2, 13.0, 9.2), rawBrickMat);
  bCore.position.y = 6.5;
  bCore.castShadow = true;
  brickHouse.add(bCore);
  for (let sy = 3.2; sy <= 13.0; sy += 3.25) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.28, 9.6), slabConcrete);
    slab.position.y = sy;
    brickHouse.add(slab);
  }
  const bTopRoof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 9.8), new THREE.MeshStandardMaterial({ color: 0xb94a3e, roughness: 0.7 }));
  bTopRoof.position.y = 14.35;
  for (const px of [-3.3, 3.3]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), darkMetal);
    post.position.set(px, 13.65, 4.3);
    brickHouse.add(post);
  }
  brickHouse.add(bTopRoof);
  addTagged('buildings', undefined, brickHouse);

  for (let x = 40; x <= 62; x += 7.8) {
    const h = 6.2 + hash2(x, 2.2) * 5.2;
    const house = new THREE.Mesh(new THREE.BoxGeometry(6.8, h, 8.8), x % 2 === 0 ? neighborWarm : neighborLight);
    house.position.set(x, h / 2, 0.2);
    house.castShadow = true;
    addTagged('buildings', undefined, house);
  }
  for (let x = -28; x >= -62; x -= 8.4) {
    const h = 6.0 + hash2(x, 6.4) * 5.6;
    const house = new THREE.Mesh(new THREE.BoxGeometry(7.0, h, 8.8), x % 2 === 0 ? neighborLight : neighborWarm);
    house.position.set(x, h / 2, 0.2);
    house.castShadow = true;
    addTagged('buildings', undefined, house);
  }

  const cornerCafe = new THREE.Group();
  cornerCafe.position.set(-21.2, 0, 1.2);
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(7.6, 5.2, 8.2), whiteMat);
  cafeBody.position.y = 2.6;
  cafeBody.castShadow = true;
  const cafeAwningMat = new THREE.MeshStandardMaterial({ color: 0x2d6864, roughness: 0.62 });
  const cafeAwning = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.14, 2.65), cafeAwningMat);
  cafeAwning.position.set(0, 2.85, 5.05);
  cafeAwning.rotation.x = 0.22;
  cafeAwning.castShadow = true;
  const cafeSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.92, 0.16), whiteMat);
  cafeSign.position.set(0, 3.85, 4.18);
  cornerCafe.add(cafeBody, cafeAwning, cafeSign);
  addTagged('buildings', undefined, cornerCafe);

  const tWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 34), whiteMat);
  tWall.position.set(-46.5, 1.9, 14.5);
  tWall.castShadow = true;
  tWall.receiveShadow = true;
  addTagged('buildings', undefined, tWall);

  // 5. OPPOSITE SIDE OF ĐƯỜNG LÊ ẤM
  const neoCorner = buildNeoclassicalCornerBuilding(textures.vietnamFlag);
  neoCorner.position.set(-11.3, 0, 22.15);
  addTagged('buildings', undefined, neoCorner);

  const garage = buildCorrugatedGarage(textures.corrugatedGreen);
  garage.name = 'slot_garage';
  garage.position.set(-2.25, 0, 22.8);
  addTagged('buildings', 'garage', garage);

  const pipesCluster = buildCoiledPipesAndPallet();
  pipesCluster.position.set(-4.35, 0.13, 21.3);
  addTagged('sidewalks', undefined, pipesCluster);

  const garageScooter = buildMotorbike(0xe6ebf0);
  garageScooter.position.set(0.35, 0.13, 21.45);
  garageScooter.rotation.y = Math.PI * 0.45;
  addTagged('vehicles', undefined, garageScooter);

  const vineTree = buildClimbingVineTree();
  vineTree.position.set(2.5, 0.13, 18.25);
  addTagged('plants', undefined, vineTree);

  const oppBinGreen = buildGreenTrashBin();
  oppBinGreen.position.set(2.8, 0.13, 17.85);
  const oppBinSmall = buildGreenTrashBin();
  oppBinSmall.scale.setScalar(0.68);
  oppBinSmall.position.set(1.15, 0.13, 17.95);
  addTagged('sidewalks', undefined, oppBinGreen, oppBinSmall);

  const cartRed = buildStreetFoodCart(true);
  cartRed.position.set(1.45, 0.13, 20.15);
  cartRed.rotation.y = Math.PI;
  const cartWood = buildStreetFoodCart(false);
  cartWood.position.set(4.55, 0.13, 20.1);
  cartWood.rotation.y = Math.PI * 0.94;
  addTagged('vehicles', undefined, cartRed, cartWood);

  const brownHouse = buildOppositeBrownHouse();
  brownHouse.position.set(10.8, 0, 22.0);
  addTagged('buildings', undefined, brownHouse);

  const bikeColors = [0x9e2124, 0x22262b, 0x28568f, 0xd4d8de, 0x7c1e22];
  for (let i = 0; i < 5; i++) {
    const bike = buildMotorbike(bikeColors[i]);
    bike.position.set(7.2 + i * 0.96, 0.13, 20.35);
    bike.rotation.y = Math.PI * 0.56;
    addTagged('vehicles', undefined, bike);
  }
  const oppFlower = buildYellowFlowerPot(0.95);
  oppFlower.position.set(12.8, 0.13, 19.65);
  const vinePit = buildTreePit(1.35);
  vinePit.position.set(2.5, 0.13, 18.25);
  addTagged('plants', undefined, oppFlower, vinePit);

  for (const [bx, bz, sc, tint] of [
    [-16.8, 5.65, 1.05, 0x3b6e28],
    [-18.0, 5.95, 0.85, 0x4f8434],
    [-23.6, 5.75, 1.15, 0x2e5a22],
    [-25.4, 5.85, 0.98, 0x45742c],
    [19.2, 19.8, 1.25, 0x356424],
    [21.4, 20.1, 1.38, 0x41742c],
    [23.8, 19.9, 1.32, 0x2f5a20],
    [25.6, 20.2, 1.15, 0x4b7e32],
    [-18.2, 20.4, 1.05, 0x3b6c26],
    [-21.5, 20.6, 1.18, 0x4a7c30],
    [-29.2, 20.2, 1.1, 0x325e22],
    [-36.5, 20.4, 1.25, 0x43722b],
    [16.8, 5.8, 0.85, 0x3e6f29],
    [27.4, 5.9, 1.1, 0x356322],
    [35.2, 5.85, 1.05, 0x4a7c30],
  ] as Array<[number, number, number, number]>) {
    const sh = buildTropicalBush(sc, tint);
    sh.position.set(bx, 0.13, bz);
    addTagged('plants', undefined, sh);
  }

  for (const [px, pz, pCol, lCol, sc, sp] of [
    [-17.2, 6.7, 0xd4d6d2, 0x3b7430, 0.85, true],
    [-19.2, 6.2, 0x8f523a, 0x4c8234, 0.9, false],
    [-22.6, 6.4, 0x8f523a, 0x2f6327, 0.95, true],
    [15.4, 5.8, 0x8f523a, 0x3c702c, 0.82, false],
    [22.4, 5.8, 0x7c4832, 0x4b8034, 0.88, true],
    [-15.8, 20.4, 0x9b5a3c, 0x3b6e28, 0.88, false],
  ] as Array<[number, number, number, number, number, boolean]>) {
    const ps = buildPottedShrub(pCol, lCol, sc, sp);
    ps.position.set(px, 0.13, pz);
    addTagged('plants', undefined, ps);
  }

  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(16.5, 13.8, 11.2), greyMat);
  warehouse.position.set(31.5, 6.9, 28.2);
  warehouse.castShadow = true;
  warehouse.receiveShadow = true;
  addTagged('buildings', undefined, warehouse);

  for (const x of [-54, -44, -34, -24, 21.8, 30.2, 38.6, 47.0, 55.4]) {
    const h = 5.4 + hash2(x, 9.9) * 5.8;
    const house = new THREE.Mesh(new THREE.BoxGeometry(7.1, h, 8.6), hash2(x, 1.2) > 0.45 ? neighborLight : neighborWarm);
    house.position.set(x, h / 2, 26.2);
    house.castShadow = true;
    house.receiveShadow = true;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.85, 0.24), whiteMat);
    wall.position.set(x, 0.925, 21.4);
    addTagged('buildings', undefined, house, wall);
  }

  const boug = buildBougainvilleaTree();
  boug.position.set(22.5, 0.13, 19.35);
  addTagged('plants', undefined, boug);

  for (const [tx, tz, sc] of [
    [-13.8, 18.25, 0.9],
    [-19.5, 19.2, 0.88],
    [-34.0, 19.2, 0.84],
    [34.5, 19.2, 0.86],
    [45.5, 19.2, 0.92],
    [20.2, 8.2, 0.65],
    [36.5, 8.2, 0.72],
  ]) {
    const tr = buildMangoTree(sc * 0.72);
    tr.position.set(tx, 0.13, tz);
    addTagged('plants', undefined, tr);
  }

  for (const [fx, fz] of [
    [21.4, 8.4],
    [29.5, 8.4],
    [25.2, 19.6],
  ]) {
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 3.2, 6), greyMat);
    fPole.position.set(fx, 1.6, fz);
    fPole.rotation.z = -0.32;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.76), flagMat);
    flag.position.set(fx + 0.68, 2.85, fz + 0.04);
    flag.rotation.set(0.05, 0.25, -0.32);
    addTagged('buildings', 'signage', fPole, flag);
  }

  // 6. CONCRETE UTILITY POLES + GREEN STREETLAMPS + OVERHEAD POWER CABLES
  const poleXs = [-32, -13, 11.4, 30.2, 48];
  for (const px of poleXs) {
    const pole = buildUtilityPole();
    pole.position.set(px, 0.13, 8.75);
    addTagged('lighting', undefined, pole);
  }

  for (let i = 0; i < poleXs.length - 1; i++) {
    const x0 = poleXs[i];
    const x1 = poleXs[i + 1];
    for (const [yBase, zOff, sag] of [
      [8.85, 8.35, 0.42],
      [8.65, 9.05, 0.48],
      [6.92, 8.48, 0.34],
      [6.68, 8.85, 0.38],
      [4.28, 8.72, 0.24],
    ]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, yBase, zOff),
        new THREE.Vector3((x0 + x1) * 0.5, yBase - sag, zOff),
        new THREE.Vector3(x1, yBase, zOff),
      ]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.018, 4, false), wireMat);
      addTagged('lighting', undefined, wire);
    }
  }

  // 7. PARKED VEHICLES ALONG ĐƯỜNG LÊ ẤM
  const carBlack = buildParkedCar(0x1f2429, false);
  carBlack.name = 'slot_street_vehicle';
  carBlack.position.set(18.5, 0.008, 10.65);
  const carRedNorth = buildParkedCar(0x8e242a, false);
  carRedNorth.position.set(34.5, 0.008, 10.65);
  const carCovered = buildParkedCar(0xbcc2c9, true);
  carCovered.position.set(14.0, 0.008, 16.05);
  carCovered.rotation.y = Math.PI;
  const carRedOpp = buildParkedCar(0x9a1f28, false);
  carRedOpp.position.set(30.8, 0.008, 16.05);
  carRedOpp.rotation.y = Math.PI;

  const kiaTruck = buildKiaMiniTruck();
  kiaTruck.position.set(-8.6, 0.008, 16.05);
  const whiteSedan = buildParkedCar(0xf4f6f8, false);
  whiteSedan.position.set(-18.0, 0.008, 15.95);
  const greySuv = buildParkedCar(0x5c646d, false, true);
  greySuv.position.set(-25.4, 0.008, 15.95);
  const blackSedanLeft = buildParkedCar(0x1b1f25, false);
  blackSedanLeft.position.set(-32.2, 0.008, 15.95);
  const silverSedanRight = buildParkedCar(0x9aa2ab, false);
  silverSedanRight.position.set(-22.5, 0.008, 10.7);
  silverSedanRight.rotation.y = Math.PI;

  addTagged(
    'vehicles',
    undefined,
    carBlack, carRedNorth, carCovered, carRedOpp,
    kiaTruck, whiteSedan, greySuv, blackSedanLeft, silverSedanRight,
  );

  return {
    group,
    slotRoots: {
      garage,
      neighborRight: n1,
      streetVehicle: carBlack,
    },
    dispose: () => {
      const disposedSet = new Set<{ dispose: () => void }>();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !disposedSet.has(obj.geometry)) {
            disposedSet.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m && !disposedSet.has(m)) {
              disposedSet.add(m);
              m.dispose();
            }
          }
        }
      });
      disposables.forEach((d) => {
        if (!disposedSet.has(d)) d.dispose();
      });
    },
  };
}
