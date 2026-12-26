import * as THREE from 'three';

/**
 * Shared procedural foliage builder library for the 1:1 ÀMAN coastal scene.
 * Every palm, tree, shrub, and bougainvillea is a multi-part THREE.Group
 * pivoted at bottom-center (y = 0) with realistic curved trunks and pinnate fronds.
 */

export interface FoliagePalette {
  trunkDark: THREE.MeshStandardMaterial;
  trunkPalm: THREE.MeshStandardMaterial;
  stakeWood: THREE.MeshStandardMaterial;
  frondDeep: THREE.MeshStandardMaterial;
  frondMid: THREE.MeshStandardMaterial;
  frondBright: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  leafMid: THREE.MeshStandardMaterial;
  leafLight: THREE.MeshStandardMaterial;
  bougainvilleaPink: THREE.MeshStandardMaterial;
  bougainvilleaMagenta: THREE.MeshStandardMaterial;
  coconutMat: THREE.MeshStandardMaterial;
  blossomWhite: THREE.MeshStandardMaterial;
  potDark: THREE.MeshStandardMaterial;
  potStone: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makePalmBarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6f6254';
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 8) {
    const dark = (y / 8) % 2 === 0;
    ctx.fillStyle = dark ? 'rgba(54,44,36,0.42)' : 'rgba(148,136,120,0.22)';
    ctx.fillRect(0, y, 64, 3);
    ctx.fillStyle = 'rgba(32,26,20,0.35)';
    ctx.fillRect(0, y + 6, 64, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

function makePinnateFrondTexture(baseHex: string, tipHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Central rachis stem
  const stemGrad = ctx.createLinearGradient(0, 0, w, 0);
  stemGrad.addColorStop(0, '#5f6f2b');
  stemGrad.addColorStop(1, tipHex);
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w - 4, h / 2);
  ctx.stroke();

  // Dense radiating V-shaped pinnate leaflets
  const pairs = 26;
  for (let i = 1; i < pairs; i++) {
    const t = i / pairs;
    const x = t * (w - 8);
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * (h * 0.46) + 4;
    const slant = 16 + t * 20;

    const shade = i % 3 === 0 ? tipHex : baseHex;
    ctx.fillStyle = shade;
    // Upper leaflet
    ctx.beginPath();
    ctx.moveTo(x - 2, h / 2);
    ctx.quadraticCurveTo(x + slant * 0.45, h / 2 - span * 0.65, x + slant, h / 2 - span);
    ctx.quadraticCurveTo(x + slant * 0.25, h / 2 - span * 0.45, x + 5, h / 2);
    ctx.closePath();
    ctx.fill();

    // Lower leaflet
    ctx.beginPath();
    ctx.moveTo(x - 2, h / 2);
    ctx.quadraticCurveTo(x + slant * 0.45, h / 2 + span * 0.65, x + slant, h / 2 + span);
    ctx.quadraticCurveTo(x + slant * 0.25, h / 2 + span * 0.45, x + 5, h / 2);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFoliagePalette(): FoliagePalette {
  const barkTex = makePalmBarkTexture();
  const frondDeepTex = makePinnateFrondTexture('#2f5a22', '#4c7c2c');
  const frondMidTex = makePinnateFrondTexture('#3e7129', '#649837');
  const frondBrightTex = makePinnateFrondTexture('#53882f', '#7cb342');

  const trunkDark = new THREE.MeshStandardMaterial({ color: '#4b3f33', roughness: 0.94, metalness: 0.0 });
  const trunkPalm = new THREE.MeshStandardMaterial({
    map: barkTex,
    color: '#9c8f7d',
    roughness: 0.92,
    metalness: 0.0,
  });
  const stakeWood = new THREE.MeshStandardMaterial({ color: '#8a6f4d', roughness: 0.88, metalness: 0.0 });

  const frondDeep = new THREE.MeshStandardMaterial({
    map: frondDeepTex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.02,
  });
  const frondMid = new THREE.MeshStandardMaterial({
    map: frondMidTex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.02,
  });
  const frondBright = new THREE.MeshStandardMaterial({
    map: frondBrightTex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.56,
    metalness: 0.02,
  });

  const leafDark = new THREE.MeshStandardMaterial({ color: '#244a1e', roughness: 0.78 });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#396f2a', roughness: 0.72 });
  const leafLight = new THREE.MeshStandardMaterial({ color: '#5c9336', roughness: 0.66 });
  const bougainvilleaPink = new THREE.MeshStandardMaterial({ color: '#d83f92', roughness: 0.64 });
  const bougainvilleaMagenta = new THREE.MeshStandardMaterial({ color: '#b52375', roughness: 0.68 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: '#6b4c26', roughness: 0.76 });
  const blossomWhite = new THREE.MeshStandardMaterial({ color: '#fafaf4', roughness: 0.55 });
  const potDark = new THREE.MeshStandardMaterial({ color: '#45484c', roughness: 0.72 });
  const potStone = new THREE.MeshStandardMaterial({ color: '#b7b3ab', roughness: 0.84 });

  const allMats = [
    trunkDark,
    trunkPalm,
    stakeWood,
    frondDeep,
    frondMid,
    frondBright,
    leafDark,
    leafMid,
    leafLight,
    bougainvilleaPink,
    bougainvilleaMagenta,
    coconutMat,
    blossomWhite,
    potDark,
    potStone,
  ];
  const allTex = [barkTex, frondDeepTex, frondMidTex, frondBrightTex];

  return {
    trunkDark,
    trunkPalm,
    stakeWood,
    frondDeep,
    frondMid,
    frondBright,
    leafDark,
    leafMid,
    leafLight,
    bougainvilleaPink,
    bougainvilleaMagenta,
    coconutMat,
    blossomWhite,
    potDark,
    potStone,
    dispose: () => {
      allMats.forEach((m) => m.dispose());
      allTex.forEach((t) => t.dispose());
    },
  };
}

/** Creates an arched pinnate palm frond geometry pivoting at (0,0,0) and extending along +X. */
export function createArchedFrondGeometry(length: number, width: number, archDrop: number): THREE.BufferGeometry {
  const segX = 10;
  const segZ = 2;
  const geo = new THREE.PlaneGeometry(length, width, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(length / 2, 0, 0);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, x / length));
    // Natural graceful upward spring near stem, drooping gracefully toward the tip
    const archY = Math.sin(t * Math.PI * 0.78) * (length * 0.19) - t * t * archDrop;
    // Slight V-fold along central rachis
    const vFold = -Math.abs(z) * 0.18 * (1 - t * 0.2);
    pos.setY(i, archY + vFold);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Full coastal coconut palm matching the left waterfront row in the photo.
 * Features a gracefully curved ringed trunk, hanging coconuts, and 15 arching pinnate fronds.
 */
export function buildCoconutPalm(
  palette: FoliagePalette,
  options: { height: number; leanX?: number; leanZ?: number; seed?: number },
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const { height, leanX = 0.6, leanZ = 0.15, seed = 1 } = options;
  const group = new THREE.Group();
  group.name = `coconut_palm_${seed}`;

  const midX = leanX * 0.42 + Math.sin(seed * 1.7) * 0.22;
  const midZ = leanZ * 0.45 + Math.cos(seed * 2.1) * 0.15;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(midX * 0.55, height * 0.34, midZ * 0.4),
    new THREE.Vector3(midX, height * 0.68, midZ),
    new THREE.Vector3(leanX, height, leanZ),
  ]);

  const trunkGeo = new THREE.TubeGeometry(curve, 16, 0.135, 9, false);
  // Subtle flare at base and taper toward the crown
  const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const ringIdx = Math.floor(i / 10);
    const t = Math.min(1, ringIdx / 16);
    const center = curve.getPoint(t);
    const scale = 1.48 * (1 - t) + 0.62 * t;
    const dx = tPos.getX(i) - center.x;
    const dz = tPos.getZ(i) - center.z;
    tPos.setX(i, center.x + dx * scale);
    tPos.setZ(i, center.z + dz * scale);
  }
  trunkGeo.computeVertexNormals();
  disposables.push(trunkGeo);

  const trunk = new THREE.Mesh(trunkGeo, palette.trunkPalm);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Crown cluster at the tip
  const crown = new THREE.Group();
  crown.name = 'palm_crown';
  crown.position.set(leanX, height, leanZ);
  group.add(crown);

  // Hanging coconuts
  const cocoGeo = new THREE.SphereGeometry(0.11, 8, 7);
  disposables.push(cocoGeo);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + seed;
    const coco = new THREE.Mesh(cocoGeo, palette.coconutMat);
    coco.position.set(Math.cos(ang) * 0.19, -0.18 - (i % 2) * 0.08, Math.sin(ang) * 0.19);
    crown.add(coco);
  }

  // 15 lush multi-tier arching fronds
  const frondLong = createArchedFrondGeometry(2.85, 1.32, 1.45);
  const frondShort = createArchedFrondGeometry(2.15, 1.05, 0.72);
  disposables.push(frondLong, frondShort);

  const totalLower = 9;
  for (let i = 0; i < totalLower; i++) {
    const yaw = (i / totalLower) * Math.PI * 2 + seed * 0.55;
    const frond = new THREE.Mesh(frondLong, i % 2 === 0 ? palette.frondDeep : palette.frondMid);
    frond.rotation.y = yaw;
    frond.rotation.z = -0.12 - (i % 3) * 0.1;
    frond.castShadow = true;
    crown.add(frond);
  }
  const totalUpper = 6;
  for (let i = 0; i < totalUpper; i++) {
    const yaw = (i / totalUpper) * Math.PI * 2 + seed * 0.8 + 0.35;
    const frond = new THREE.Mesh(frondShort, i % 2 === 0 ? palette.frondMid : palette.frondBright);
    frond.rotation.y = yaw;
    frond.rotation.z = 0.24 + (i % 2) * 0.14;
    frond.castShadow = true;
    crown.add(frond);
  }

  return group;
}

/**
 * Multi-stem Areca balcony palm matching the lush potted palms on Floors 2, 3, 4 of ÀMAN.
 */
export function buildArecaPalm(
  palette: FoliagePalette,
  scale = 1,
  withPot = true,
  seed = 1,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  g.name = `areca_palm_${seed}`;

  let baseY = 0;
  if (withPot) {
    const potGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10);
    disposables.push(potGeo);
    const pot = new THREE.Mesh(potGeo, palette.potDark);
    pot.position.y = 0.21;
    pot.castShadow = true;
    g.add(pot);
    baseY = 0.38;
  }

  const frondGeo = createArchedFrondGeometry(1.05, 0.56, 0.46);
  const stemGeo = new THREE.CylinderGeometry(0.02, 0.032, 0.95, 6);
  disposables.push(frondGeo, stemGeo);

  const caneCount = 4;
  for (let c = 0; c < caneCount; c++) {
    const ang = (c / caneCount) * Math.PI * 2 + seed;
    const ox = Math.cos(ang) * 0.08;
    const oz = Math.sin(ang) * 0.08;
    const caneH = 0.72 + (c % 2) * 0.36;

    const stem = new THREE.Mesh(stemGeo, palette.frondDeep);
    stem.scale.y = caneH;
    stem.position.set(ox, baseY + caneH * 0.46, oz);
    stem.rotation.set(Math.sin(ang) * 0.16, 0, -Math.cos(ang) * 0.16);
    g.add(stem);

    const tipX = ox + Math.cos(ang) * 0.14;
    const tipZ = oz + Math.sin(ang) * 0.14;
    const tipY = baseY + caneH * 0.9;

    const fCount = 4;
    for (let f = 0; f < fCount; f++) {
      const fYaw = ang + (f - 1.5) * 0.78 + seed * 0.3;
      const mat = f === 0 ? palette.frondBright : f % 2 === 0 ? palette.frondMid : palette.frondDeep;
      const frond = new THREE.Mesh(frondGeo, mat);
      frond.position.set(tipX, tipY, tipZ);
      frond.rotation.y = fYaw;
      frond.rotation.z = 0.42 - f * 0.12;
      frond.scale.setScalar(0.8 + (c % 2) * 0.25);
      frond.castShadow = true;
      g.add(frond);
    }
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Lush cascading balcony planter with dark tropical leaves, Areca fronds, and vibrant magenta bougainvillea!
 */
export function buildBougainvilleaPlanter(
  palette: FoliagePalette,
  width: number,
  seed: number,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  g.name = `bougainvillea_planter_${seed}`;

  const boxGeo = new THREE.BoxGeometry(width, 0.56, 0.62);
  const foliageGeo = new THREE.DodecahedronGeometry(0.32, 1);
  const flowerGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const frondGeo = createArchedFrondGeometry(1.15, 0.58, 0.55);
  disposables.push(boxGeo, foliageGeo, flowerGeo, frondGeo);

  const box = new THREE.Mesh(boxGeo, palette.potDark);
  box.position.y = 0.28;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  // Dense leafy mound spilling out slightly toward +Z
  for (let i = 0; i < 9; i++) {
    const t = i / 8 - 0.5;
    const leaf = new THREE.Mesh(foliageGeo, i % 3 === 0 ? palette.leafDark : i % 2 === 0 ? palette.leafMid : palette.leafLight);
    leaf.position.set(
      t * (width * 0.92),
      0.66 + Math.sin(i * 1.9 + seed) * 0.22,
      0.18 + Math.cos(i * 2.3) * 0.14,
    );
    leaf.scale.set(1.15, 0.92, 1.05);
    leaf.castShadow = true;
    g.add(leaf);
  }

  // Trailing fronds spilling up & outward
  for (let i = 0; i < 8; i++) {
    const t = i / 7 - 0.5;
    const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? palette.frondMid : palette.frondBright);
    frond.position.set(t * (width * 0.8), 0.72 + (i % 3) * 0.25, 0.1);
    frond.rotation.y = Math.PI * 0.5 + (t * 0.85) + (Math.sin(i + seed) * 0.3);
    frond.rotation.z = 0.38 - (i % 3) * 0.22;
    frond.scale.setScalar(0.85 + (i % 2) * 0.35);
    frond.castShadow = true;
    g.add(frond);
  }

  // Bright pink/magenta bougainvillea blossom clusters
  for (let i = 0; i < 16; i++) {
    const ang = i * 1.618 + seed;
    const fx = ((i % 7) / 6 - 0.5) * (width * 0.86) + Math.sin(ang) * 0.14;
    const fy = 0.68 + (i % 4) * 0.26;
    const fz = 0.38 + Math.cos(ang) * 0.16;
    const fl = new THREE.Mesh(flowerGeo, i % 2 === 0 ? palette.bougainvilleaPink : palette.bougainvilleaMagenta);
    fl.position.set(fx, fy, fz);
    fl.scale.set(1.25, 0.85, 0.95);
    g.add(fl);
  }

  return g;
}

/**
 * Sidewalk broad-leaf tropical tree with Vietnamese 3-pole wooden tripod support stakes
 * matching the three iconic street trees directly in front of ÀMAN.
 */
export function buildSidewalkTreeWithStakes(
  palette: FoliagePalette,
  options: { height: number; canopyRadius: number; slender?: boolean; seed?: number },
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const { height, canopyRadius, slender = false, seed = 1 } = options;
  const g = new THREE.Group();
  g.name = `street_tree_${seed}`;

  const trunkH = height * 0.58;
  const trunkGeo = new THREE.CylinderGeometry(slender ? 0.065 : 0.11, slender ? 0.1 : 0.17, trunkH, 8);
  const branchGeo = new THREE.CylinderGeometry(0.032, 0.06, trunkH * 0.55, 6);
  const stakeGeo = new THREE.CylinderGeometry(0.025, 0.032, 1.55, 6);
  const ringGeo = new THREE.TorusGeometry(0.24, 0.02, 5, 12);
  const tuftGeo = new THREE.IcosahedronGeometry(canopyRadius * 0.56, 1);
  disposables.push(trunkGeo, branchGeo, stakeGeo, ringGeo, tuftGeo);

  const trunk = new THREE.Mesh(trunkGeo, palette.trunkDark);
  trunk.position.y = trunkH / 2;
  trunk.rotation.z = Math.sin(seed * 1.4) * 0.06;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 3 wooden tripod support stakes framing the lower trunk (authentic Vietnamese sidewalk detail!)
  const ring = new THREE.Mesh(ringGeo, palette.stakeWood);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.05;
  g.add(ring);

  for (let s = 0; s < 3; s++) {
    const ang = (s / 3) * Math.PI * 2 + seed * 0.4;
    const stake = new THREE.Mesh(stakeGeo, palette.stakeWood);
    stake.position.set(Math.cos(ang) * 0.42, 0.68, Math.sin(ang) * 0.42);
    stake.rotation.z = Math.cos(ang) * 0.34;
    stake.rotation.x = -Math.sin(ang) * 0.34;
    stake.castShadow = true;
    g.add(stake);
  }

  // Forked secondary limbs
  const limbCount = slender ? 3 : 4;
  for (let b = 0; b < limbCount; b++) {
    const ang = (b / limbCount) * Math.PI * 2 + seed;
    const limb = new THREE.Mesh(branchGeo, palette.trunkDark);
    limb.position.set(Math.cos(ang) * 0.25, trunkH * 0.92, Math.sin(ang) * 0.25);
    limb.rotation.z = -Math.cos(ang) * 0.48;
    limb.rotation.x = Math.sin(ang) * 0.48;
    g.add(limb);
  }

  // Layered multi-shade tropical leaf canopy (varied scales so it reads organic, never a ball)
  const tuftOffsets: Array<[number, number, number, number, THREE.MeshStandardMaterial]> = [
    [0, height * 0.72, 0, 1.05, palette.leafDark],
    [-canopyRadius * 0.52, height * 0.64, canopyRadius * 0.25, 0.85, palette.leafDark],
    [canopyRadius * 0.54, height * 0.66, canopyRadius * 0.2, 0.86, palette.leafMid],
    [0.05, height * 0.84, canopyRadius * 0.22, 0.88, palette.leafLight],
    [-canopyRadius * 0.38, height * 0.78, -canopyRadius * 0.35, 0.78, palette.leafMid],
    [canopyRadius * 0.38, height * 0.8, -canopyRadius * 0.28, 0.82, palette.leafLight],
    [0, height * 0.92, -0.1, 0.72, palette.leafLight],
    [-canopyRadius * 0.25, height * 0.58, canopyRadius * 0.48, 0.68, palette.leafMid],
    [canopyRadius * 0.28, height * 0.59, -canopyRadius * 0.42, 0.66, palette.leafDark],
  ];
  for (const [x, y, z, s, mat] of tuftOffsets) {
    const tuft = new THREE.Mesh(tuftGeo, mat);
    tuft.position.set(x, y, z);
    tuft.scale.set(s * 1.15, s * (slender ? 1.1 : 0.78), s * 1.02);
    tuft.rotation.set(x + seed, y, z);
    tuft.castShadow = true;
    tuft.receiveShadow = true;
    g.add(tuft);
  }

  return g;
}

/** Dense low tropical shrub / fern bed placed along the building foundation and corners. */
export function buildTropicalShrubBed(
  palette: FoliagePalette,
  width: number,
  depth: number,
  seed: number,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const frondGeo = createArchedFrondGeometry(0.85, 0.42, 0.36);
  const moundGeo = new THREE.DodecahedronGeometry(0.28, 1);
  disposables.push(frondGeo, moundGeo);

  const count = Math.max(6, Math.round(width * 3.8));
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1) - 0.5;
    const x = t * width;
    const z = Math.sin(i * 2.4 + seed) * (depth * 0.35);
    const mound = new THREE.Mesh(moundGeo, i % 3 === 0 ? palette.leafDark : i % 2 === 0 ? palette.leafMid : palette.leafLight);
    mound.position.set(x, 0.22 + (i % 2) * 0.08, z);
    mound.scale.set(1.1 + (i % 3) * 0.2, 0.9 + (i % 2) * 0.3, 1.0);
    mound.castShadow = true;
    g.add(mound);

    const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? palette.frondBright : palette.frondMid);
    frond.position.set(x, 0.2, z);
    frond.rotation.y = (i * 1.37) + seed;
    frond.rotation.z = 0.36 + (i % 3) * 0.14;
    frond.scale.setScalar(0.8 + (i % 2) * 0.25);
    g.add(frond);
  }
  return g;
}

/** Spiky rooftop dracaena/fan palm rosette peeking above the right pergola corner. */
export function buildDracaenaPalm(
  palette: FoliagePalette,
  seed: number,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const potGeo = new THREE.CylinderGeometry(0.24, 0.19, 0.45, 8);
  const stemGeo = new THREE.CylinderGeometry(0.035, 0.05, 1.25, 6);
  const bladeGeo = createArchedFrondGeometry(0.85, 0.28, 0.25);
  disposables.push(potGeo, stemGeo, bladeGeo);

  const pot = new THREE.Mesh(potGeo, palette.potDark);
  pot.position.y = 0.225;
  g.add(pot);

  const stem = new THREE.Mesh(stemGeo, palette.trunkDark);
  stem.position.y = 0.95;
  g.add(stem);

  for (let i = 0; i < 10; i++) {
    const blade = new THREE.Mesh(bladeGeo, i % 2 === 0 ? palette.frondBright : palette.frondMid);
    blade.position.y = 1.5;
    blade.rotation.y = (i / 10) * Math.PI * 2 + seed;
    blade.rotation.z = 0.65 - (i % 3) * 0.24;
    g.add(blade);
  }
  return g;
}

/** Foreground bottom-left glossy frangipani / plumeria bush with tiny white flowers. */
export function buildPlumeriaForeground(
  palette: FoliagePalette,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const leafGeo = createArchedFrondGeometry(1.1, 0.46, 0.28);
  const moundGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const flowerGeo = new THREE.CircleGeometry(0.065, 6);
  disposables.push(leafGeo, moundGeo, flowerGeo);

  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(moundGeo, i % 2 === 0 ? palette.leafDark : palette.leafMid);
    m.position.set((i - 2) * 0.48, 0.45 + (i % 2) * 0.26, Math.sin(i) * 0.35);
    m.scale.set(1.2, 0.95, 1.0);
    g.add(m);
  }
  for (let i = 0; i < 12; i++) {
    const f = new THREE.Mesh(leafGeo, i % 3 === 0 ? palette.frondBright : palette.frondDeep);
    f.position.set(((i % 4) - 1.5) * 0.45, 0.55 + Math.floor(i / 4) * 0.35, (i % 3) * 0.2);
    f.rotation.y = i * 0.9;
    f.rotation.z = 0.35 + (i % 2) * 0.25;
    g.add(f);
  }
  for (let i = 0; i < 6; i++) {
    const bl = new THREE.Mesh(flowerGeo, palette.blossomWhite);
    bl.position.set(-0.6 + i * 0.32, 0.95 + (i % 3) * 0.22, 0.65);
    bl.rotation.y = 0.35;
    g.add(bl);
  }
  return g;
}
