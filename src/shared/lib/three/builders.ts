import * as THREE from 'three';
import type { ApartmentRecord, ApartmentStatus } from '@/src/entities/apartment/model/types';
import type { ProceduralTexturePack } from './textures';
import { createUnitBadgeTexture } from './textures';

export const STATUS_COLORS: Record<ApartmentStatus, number> = {
  available: 0x0f7a53,
  reserved: 0xc27010,
  occupied: 0x64748b,
};

export interface ContextCityRig {
  group: THREE.Group;
  facadeMat: THREE.MeshStandardMaterial;
}

/** Build iconic stylized Dragon Bridge spanning the Han River with anodized gold steel & lamps */
export function buildDragonBridge(xCenter: number, zCenter: number, textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  group.position.set(xCenter, 0, zCenter);

  const deckMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    normalMap: textures.concrete.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: textures.concrete.roughnessMap,
    roughness: 0.9,
    metalness: 0.05,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x3b4656,
    roughness: 0.86,
    metalness: 0.06,
  });
  const goldSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0b429,
    normalMap: textures.brushedMetal.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.42,
    metalness: 0.9,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
    anisotropy: 0.65,
    envMapIntensity: 1.5,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xffd28a,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  // Deck & road surface
  const deck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.58, 3.0), deckMat);
  deck.position.set(0, 1.3, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  const road = new THREE.Mesh(new THREE.BoxGeometry(24.1, 0.1, 2.2), roadMat);
  road.position.set(0, 1.62, 0);
  road.receiveShadow = true;
  group.add(road);

  // Piers sitting into river with concrete bevel rings
  for (const px of [-8.5, -3.5, 3.5, 8.5]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.66, 2.25, 12), deckMat);
    pier.position.set(px, 0.18, 0);
    pier.castShadow = true;
    group.add(pier);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.32, 12), goldSteelMat);
    collar.position.set(px, 0.16, 0);
    group.add(collar);
  }

  // Signature sinusoidal golden steel dragon arches
  const curvePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = -10.5 + t * 21;
    const arch = Math.sin(t * Math.PI * 3) * 1.48;
    const y = 1.9 + Math.abs(arch) * 1.65 + (t > 0.88 ? (t - 0.88) * 5.2 : 0);
    curvePoints.push(new THREE.Vector3(x, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const spineGeo = new THREE.TubeGeometry(curve, 48, 0.25, 10, false);
  const spineLeft = new THREE.Mesh(spineGeo, goldSteelMat);
  spineLeft.position.z = -1.0;
  spineLeft.castShadow = true;
  group.add(spineLeft);

  const spineRight = spineLeft.clone();
  spineRight.position.z = 1.0;
  group.add(spineRight);

  // Cross ribs & warm LED strip accents along spine
  for (let i = 1; i < 16; i++) {
    const p = curve.getPoint(i / 16);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 2.02), goldSteelMat);
    rib.position.set(p.x, p.y, 0);
    group.add(rib);

    if (i % 2 === 0) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.24), lampGlowMat);
      lamp.position.set(p.x, p.y + 0.14, 0);
      group.add(lamp);
    }
  }

  // Stylized Dragon head crest facing East (My Khe beach)
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.85, 6), goldSteelMat);
  head.rotation.z = -Math.PI / 2.35;
  head.position.set(11.15, 2.95, 0);
  head.castShadow = true;
  group.add(head);

  // Bridge deck bollards
  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6);
  for (let x = -10; x <= 10; x += 2.5) {
    for (const z of [-1.28, 1.28]) {
      const post = new THREE.Mesh(postGeo, goldSteelMat);
      post.position.set(x, 1.92, z);
      group.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), lampGlowMat);
      bulb.position.set(x, 2.28, z);
      group.add(bulb);
    }
  }

  return group;
}

/** Build detailed arched-frond hero palm tree (for Lê Am 178 courtyard & foreground) */
export function buildDetailedPalm(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5e42, roughness: 0.92, metalness: 0.02 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a44,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Curved ringed trunk using TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.95, 0.04),
    new THREE.Vector3(0.18, 2.0, -0.05),
    new THREE.Vector3(0.12, 2.9, 0.02),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.14, 7, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 7 arched palm fronds radiating from crown
  const top = trunkCurve.getPoint(1);
  for (let i = 0; i < 7; i++) {
    const yaw = (i / 7) * Math.PI * 2 + (i % 2) * 0.2;
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.55, 0.36, 0),
      new THREE.Vector3(1.18, 0.12, 0),
      new THREE.Vector3(1.58, -0.45, 0),
    ]);
    const frondGeo = new THREE.TubeGeometry(fCurve, 8, 0.09, 4, false);
    frondGeo.scale(1, 0.32, 2.1);
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.position.copy(top);
    frond.rotation.y = yaw;
    frond.castShadow = true;
    g.add(frond);
  }

  g.scale.setScalar(scale);
  return g;
}

/** Build Da Nang surrounding architectural massing with glazed window grids & dusk emissive */
export function buildContextCity(textures: ProceduralTexturePack): ContextCityRig {
  const group = new THREE.Group();

  let seed = 17809;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const placements: Array<{ x: number; z: number; w: number; h: number; d: number; tone: number }> = [];

  for (let gx = -56; gx <= 34; gx += 6.2) {
    for (let gz = -52; gz <= 52; gz += 6.4) {
      const riverCenter = -17 + Math.sin(gz * 0.045) * 3.5;
      if (Math.abs(gx - riverCenter) < 9.5) continue;
      if (Math.abs(gz - 0) < 4.4 && gx > -32 && gx < 36) continue;
      if (gx > -11.5 && gx < 11.5 && gz > -9.5 && gz < 10.5) continue;
      if (gx > 6 && gx < 17 && gz > -26 && gz < -12) continue;
      if (rand() < 0.24) continue;

      const isCoastalTower = gx > 20 && rand() > 0.55;
      const isRiverfront = Math.abs(gx - riverCenter) < 15;
      const h = isCoastalTower
        ? 9 + rand() * 14
        : isRiverfront
          ? 4.2 + rand() * 8.5
          : 2.4 + rand() * 5.2;
      const w = 3.2 + rand() * 2.2;
      const d = 3.2 + rand() * 2.2;
      const tone = 0.78 + rand() * 0.18;

      placements.push({
        x: gx + (rand() - 0.5) * 1.4,
        z: gz + (rand() - 0.5) * 1.4,
        w,
        h,
        d,
        tone,
      });
    }
  }

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  boxGeo.translate(0, 0.5, 0);

  // Subtle architectural glass-and-concrete facade material catching reflections & dusk window glow
  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cityFacadeMap,
    roughnessMap: textures.cityFacadeRoughnessMap,
    emissive: 0xffd18c,
    emissiveMap: textures.cityFacadeEmissiveMap,
    emissiveIntensity: 0.08,
    roughness: 0.9,
    metalness: 0.14,
    envMapIntensity: 0.85,
  });

  const blocks = new THREE.InstancedMesh(boxGeo, facadeMat, placements.length);
  blocks.castShadow = true;
  blocks.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const capGeo = new THREE.BoxGeometry(1.02, 0.26, 1.02);
  const capMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    normalMap: textures.concrete.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: textures.concrete.roughnessMap,
    color: 0xc2c9d4,
    roughness: 0.85,
    metalness: 0.08,
  });
  const caps = new THREE.InstancedMesh(capGeo, capMat, placements.length);
  caps.receiveShadow = true;

  placements.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(p.w, p.h, p.d);
    dummy.updateMatrix();
    blocks.setMatrixAt(idx, dummy.matrix);

    color.setRGB(p.tone * 0.96, p.tone * 0.98, p.tone * 1.01);
    blocks.setColorAt(idx, color);

    dummy.position.set(p.x, p.h, p.z);
    dummy.scale.set(p.w * 0.92, 1, p.d * 0.92);
    dummy.updateMatrix();
    caps.setMatrixAt(idx, dummy.matrix);
  });

  blocks.instanceMatrix.needsUpdate = true;
  if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  blocks.computeBoundingSphere();
  caps.instanceMatrix.needsUpdate = true;
  caps.computeBoundingSphere();
  group.add(blocks, caps);

  // Subtle palms tucked behind the modeled lot so the street frontage stays faithful to Street View
  for (const spot of [
    { x: -12.5, z: -8.6, scale: 0.96 },
    { x: 11.2, z: -8.4, scale: 0.92 },
  ]) {
    const p = buildDetailedPalm(spot.scale);
    p.position.set(spot.x, 0, spot.z);
    p.rotation.y = rand() * Math.PI * 2;
    group.add(p);
  }

  // Distant instanced coastal & riverfront palms for light GPU draw cost
  const palmSpots: Array<{ x: number; z: number; scale: number }> = [];
  for (let z = -42; z <= 42; z += 5.5) {
    if (Math.abs(z) < 4) continue;
    palmSpots.push({ x: 35.5 + (rand() - 0.5) * 1.8, z, scale: 0.82 + rand() * 0.45 });
  }
  for (let z = -42; z <= 42; z += 6.2) {
    if (Math.abs(z) < 5) continue;
    const rc = -17 + Math.sin(z * 0.045) * 3.5;
    palmSpots.push({ x: rc + 7.6, z, scale: 0.72 + rand() * 0.35 });
    palmSpots.push({ x: rc - 7.6, z, scale: 0.72 + rand() * 0.35 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.2, 2.5, 6);
  trunkGeo.translate(0, 1.25, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c6348, roughness: 0.92, metalness: 0.02 });
  const canopyGeo = new THREE.DodecahedronGeometry(1.18, 0);
  canopyGeo.scale(1.22, 0.62, 1.22);
  canopyGeo.translate(0, 2.8, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmSpots.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, palmSpots.length);
  trunks.castShadow = true;
  canopies.castShadow = true;

  palmSpots.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopies.setMatrixAt(idx, dummy.matrix);

    const gShift = rand() * 0.08;
    color.setRGB(0.24 + gShift * 0.5, 0.5 + gShift, 0.29 + gShift * 0.3);
    canopies.setColorAt(idx, color);
  });

  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();

  group.add(trunks, canopies);
  return { group, facadeMat };
}

export interface ApartmentUnitRig {
  apartmentId: string;
  floor: number;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  statusRimMat: THREE.MeshStandardMaterial;
  badgeMat: THREE.SpriteMaterial;
  badgeSprite: THREE.Sprite;
  highlightFrameMat: THREE.MeshBasicMaterial;
  setStatus: (status: ApartmentStatus) => void;
  dispose: () => void;
}

/** Build a furnished miniature 3D apartment with Unreal-grade PBR finishes */
export function buildHeroApartmentUnit(
  apt: ApartmentRecord,
  textures: ProceduralTexturePack,
  floorHeight: number,
): ApartmentUnitRig {
  const { x, z, width, depth, balconySide } = apt.slot;
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const localDisposables: Array<{ dispose: () => void }> = [];

  // 1. Lacquered European oak floor with tangent-space normal & satin roughness map
  const floorGeo = new THREE.BoxGeometry(width - 0.14, 0.12, depth - 0.14);
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: textures.oak.map,
    normalMap: textures.oak.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.oak.roughnessMap,
    roughness: 0.92,
    metalness: 0.03,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.25,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0.24;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  localDisposables.push(floorGeo, floorMat);

  // 2. Status edge rim strip
  const rimMat = new THREE.MeshStandardMaterial({
    color: STATUS_COLORS[apt.status],
    emissive: STATUS_COLORS[apt.status],
    emissiveIntensity: 0.22,
    roughness: 0.32,
    metalness: 0.25,
  });
  const rimGeo = new THREE.BoxGeometry(width - 0.04, 0.14, depth - 0.04);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 0.18;
  group.add(rimMesh);
  localDisposables.push(rimGeo, rimMat);

  // 3. Lime-wash architectural partition walls with normal relief
  const wallH = floorHeight * 0.56;
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.stucco.map,
    normalMap: textures.stucco.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.stucco.roughnessMap,
    roughness: 0.95,
    metalness: 0.02,
  });
  const wallThick = 0.14;
  localDisposables.push(wallMat);

  const makeWall = (w: number, d: number, px: number, pz: number) => {
    const geo = new THREE.BoxGeometry(w, wallH, d);
    const m = new THREE.Mesh(geo, wallMat);
    m.position.set(px, 0.3 + wallH / 2, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    localDisposables.push(geo);
  };

  if (balconySide !== 'north') makeWall(width - 0.14, wallThick, 0, -depth / 2 + 0.14);
  if (balconySide !== 'south') makeWall(width - 0.14, wallThick, 0, depth / 2 - 0.14);
  if (balconySide !== 'west') makeWall(wallThick, depth - 0.14, -width / 2 + 0.14, 0);
  if (balconySide !== 'east') makeWall(wallThick, depth - 0.14, width / 2 - 0.14, 0);
  if (apt.bedrooms >= 1 && width >= 4.8) {
    makeWall(wallThick * 0.85, depth * 0.52, -width * 0.08, -depth * 0.14);
  }

  // Low-iron architectural glass balustrade + brushed bronze handrail
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.32,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.52,
    reflectivity: 0.95,
    envMapIntensity: 1.65,
    depthWrite: false,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b3532,
    normalMap: textures.brushedMetal.normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.38,
    metalness: 0.92,
    anisotropy: 0.8,
  });
  localDisposables.push(glassMat, bronzeMat);

  const isHorizontalRail = balconySide === 'north' || balconySide === 'south';
  const railGeo = isHorizontalRail
    ? new THREE.BoxGeometry(width - 0.2, 0.72, 0.07)
    : new THREE.BoxGeometry(0.07, 0.72, depth - 0.2);
  const capRailGeo = isHorizontalRail
    ? new THREE.BoxGeometry(width - 0.18, 0.05, 0.11)
    : new THREE.BoxGeometry(0.11, 0.05, depth - 0.18);
  const rail = new THREE.Mesh(railGeo, glassMat);
  const capRail = new THREE.Mesh(capRailGeo, bronzeMat);
  const rx = balconySide === 'east' ? width / 2 - 0.14 : balconySide === 'west' ? -width / 2 + 0.14 : 0;
  const rz = balconySide === 'south' ? depth / 2 - 0.14 : balconySide === 'north' ? -depth / 2 + 0.14 : 0;
  rail.position.set(rx, 0.66, rz);
  capRail.position.set(rx, 1.04, rz);
  rail.renderOrder = 3;
  group.add(rail, capRail);
  localDisposables.push(railGeo, capRailGeo);

  // 4. Sculpted PBR interior furniture
  const teakMat = new THREE.MeshPhysicalMaterial({
    map: textures.teak.map,
    normalMap: textures.teak.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: textures.teak.roughnessMap,
    roughness: 0.95,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });
  const linenMat = new THREE.MeshPhysicalMaterial({
    map: textures.linen.map,
    normalMap: textures.linen.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: textures.linen.roughnessMap,
    color: 0xf8fafc,
    roughness: 1.0,
    sheen: 0.72,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xffffff),
  });
  const sofaMat = new THREE.MeshPhysicalMaterial({
    map: textures.linen.map,
    normalMap: textures.linen.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: textures.linen.roughnessMap,
    color: 0xc2ccd6,
    roughness: 1.0,
    sheen: 0.68,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xe2e8f0),
  });
  const terrazzoMat = new THREE.MeshPhysicalMaterial({
    map: textures.terrazzo.map,
    normalMap: textures.terrazzo.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: textures.terrazzo.roughnessMap,
    roughness: 0.85,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  });
  const rugMat = new THREE.MeshStandardMaterial({
    map: textures.linen.map,
    normalMap: textures.linen.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: 0xd9d2c5,
    roughness: 0.96,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffc66d,
    emissiveIntensity: 1.25,
    roughness: 0.3,
  });
  localDisposables.push(teakMat, linenMat, sofaMat, terrazzoMat, rugMat, lampGlowMat);

  // Woven area rug under living zone
  const rugGeo = new THREE.BoxGeometry(Math.min(2.6, width * 0.48), 0.03, Math.min(2.0, depth * 0.42));
  const rug = new THREE.Mesh(rugGeo, rugMat);
  rug.position.set(width * 0.18, 0.315, depth * 0.04);
  rug.receiveShadow = true;
  group.add(rug);
  localDisposables.push(rugGeo);

  // Primary Bed with headboard, duvet, pillows & warm lamp
  const bedW = Math.min(1.65, width * 0.34);
  const bedD = Math.min(1.9, depth * 0.42);
  const bedBaseGeo = new THREE.BoxGeometry(bedW, 0.3, bedD);
  const bedBase = new THREE.Mesh(bedBaseGeo, teakMat);
  bedBase.position.set(-width * 0.24, 0.45, -depth * 0.12);
  bedBase.castShadow = true;
  group.add(bedBase);

  const headboardGeo = new THREE.BoxGeometry(bedW + 0.12, 0.72, 0.1);
  const headboard = new THREE.Mesh(headboardGeo, teakMat);
  headboard.position.set(-width * 0.24, 0.72, -depth * 0.12 - bedD / 2 + 0.04);
  group.add(headboard);

  const mattressGeo = new THREE.BoxGeometry(bedW - 0.08, 0.22, bedD - 0.08);
  const mattress = new THREE.Mesh(mattressGeo, linenMat);
  mattress.position.set(-width * 0.24, 0.65, -depth * 0.12);
  group.add(mattress);

  const pillowGeo = new THREE.BoxGeometry(bedW * 0.38, 0.12, 0.32);
  const pillowL = new THREE.Mesh(pillowGeo, sofaMat);
  pillowL.position.set(-width * 0.24 - bedW * 0.2, 0.8, -depth * 0.12 - bedD * 0.28);
  const pillowR = pillowL.clone();
  pillowR.position.x = -width * 0.24 + bedW * 0.2;
  group.add(pillowL, pillowR);

  const lampGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.22, 8);
  const lamp = new THREE.Mesh(lampGeo, lampGlowMat);
  lamp.position.set(-width * 0.24 - bedW * 0.56, 0.62, -depth * 0.12 - bedD * 0.28);
  group.add(lamp);
  localDisposables.push(bedBaseGeo, headboardGeo, mattressGeo, pillowGeo, lampGeo);

  // Sculpted sofa with backrest & armrests
  const sofaW = Math.min(1.95, width * 0.38);
  const sofaGeo = new THREE.BoxGeometry(sofaW, 0.36, 0.78);
  const sofa = new THREE.Mesh(sofaGeo, sofaMat);
  sofa.position.set(width * 0.2, 0.48, depth * 0.14);
  sofa.castShadow = true;
  group.add(sofa);

  const backGeo = new THREE.BoxGeometry(sofaW, 0.38, 0.18);
  const back = new THREE.Mesh(backGeo, sofaMat);
  back.position.set(width * 0.2, 0.74, depth * 0.14 + 0.3);
  group.add(back);
  localDisposables.push(sofaGeo, backGeo);

  // Honed terrazzo coffee table
  const tblGeo = new THREE.BoxGeometry(0.92, 0.28, 0.52);
  const tbl = new THREE.Mesh(tblGeo, terrazzoMat);
  tbl.position.set(width * 0.2, 0.44, -depth * 0.06);
  tbl.castShadow = true;
  group.add(tbl);
  localDisposables.push(tblGeo);

  // Honed terrazzo kitchen island
  const kGeo = new THREE.BoxGeometry(Math.min(1.85, width * 0.34), 0.7, 0.58);
  const kitchen = new THREE.Mesh(kGeo, terrazzoMat);
  kitchen.position.set(width * 0.22, 0.65, -depth * 0.32);
  kitchen.castShadow = true;
  group.add(kitchen);
  localDisposables.push(kGeo);

  // Rooftop Penthouse Private Plunge Pool with water normal sheen
  if (apt.category === 'penthouse') {
    const poolFrameGeo = new THREE.BoxGeometry(3.5, 0.38, 5.2);
    const poolFrame = new THREE.Mesh(poolFrameGeo, teakMat);
    poolFrame.position.set(3.2, 0.42, 0.2);
    group.add(poolFrame);

    const waterGeo = new THREE.BoxGeometry(2.96, 0.08, 4.74);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      normalMap: textures.waterNormalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.8,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(3.2, 0.62, 0.2);
    group.add(water);
    localDisposables.push(poolFrameGeo, waterGeo, waterMat);
  }

  // 5. Crisp selection highlight frame
  const highlightGeo = new THREE.BoxGeometry(width + 0.08, 0.16, depth + 0.08);
  const highlightFrameMat = new THREE.MeshBasicMaterial({
    color: 0x0f52ba,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const highlight = new THREE.Mesh(highlightGeo, highlightFrameMat);
  highlight.position.y = 0.25;
  group.add(highlight);
  localDisposables.push(highlightGeo, highlightFrameMat);

  // 6. Floating unit badge sprite
  let currentBadgeTex = createUnitBadgeTexture(apt.code, apt.areaSqm, apt.status);
  const badgeMat = new THREE.SpriteMaterial({
    map: currentBadgeTex,
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  const badgeSprite = new THREE.Sprite(badgeMat);
  badgeSprite.position.set(0, wallH + 1.15, 0);
  badgeSprite.scale.set(2.45, 1.07, 1);
  badgeSprite.renderOrder = 20;
  group.add(badgeSprite);

  // 7. Simplified hit proxy on layer 1
  const hitGeo = new THREE.BoxGeometry(width, floorHeight * 0.88, depth);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.y = floorHeight * 0.44;
  hitProxy.layers.set(1);
  hitProxy.userData = { pickType: 'apartment', apartmentId: apt.id, floor: apt.floor };
  group.add(hitProxy);
  localDisposables.push(hitGeo, hitMat);

  return {
    apartmentId: apt.id,
    floor: apt.floor,
    group,
    hitProxy,
    statusRimMat: rimMat,
    badgeMat,
    badgeSprite,
    highlightFrameMat,
    setStatus: (status: ApartmentStatus) => {
      const col = STATUS_COLORS[status];
      rimMat.color.setHex(col);
      rimMat.emissive.setHex(col);
      const nextTex = createUnitBadgeTexture(apt.code, apt.areaSqm, status);
      badgeMat.map = nextTex;
      badgeMat.needsUpdate = true;
      currentBadgeTex.dispose();
      currentBadgeTex = nextTex;
    },
    dispose: () => {
      currentBadgeTex.dispose();
      badgeMat.dispose();
      localDisposables.forEach((d) => d.dispose());
    },
  };
}

/** Build the two-half sliding architectural roof with brushed steel frame, teak louvers, glass & solar arrays */
export function buildSlidingRoof(textures: ProceduralTexturePack): {
  root: THREE.Group;
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  dispose: () => void;
} {
  const root = new THREE.Group();
  const leftLeaf = new THREE.Group();
  const rightLeaf = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x303946,
    normalMap: textures.brushedMetal.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.42,
    metalness: 0.9,
    anisotropy: 0.8,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({
    map: textures.stucco.map,
    normalMap: textures.stucco.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.stucco.roughnessMap,
    roughness: 0.95,
    metalness: 0.03,
  });
  const teakMat = new THREE.MeshPhysicalMaterial({
    map: textures.teak.map,
    normalMap: textures.teak.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: textures.teak.roughnessMap,
    roughness: 0.92,
    clearcoat: 0.28,
    clearcoatRoughness: 0.34,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe8fe,
    transparent: true,
    opacity: 0.38,
    roughness: 0.04,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.52,
    envMapIntensity: 1.75,
    depthWrite: false,
  });
  const solarMat = new THREE.MeshPhysicalMaterial({
    map: textures.solar.map,
    normalMap: textures.solar.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: textures.solar.roughnessMap,
    roughness: 0.65,
    metalness: 0.85,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.6,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99c58,
    roughness: 0.22,
    metalness: 0.95,
    anisotropy: 0.75,
  });
  disposables.push(frameMat, stuccoMat, teakMat, glassMat, solarMat, brassMat);

  const buildHalf = (side: -1 | 1, target: THREE.Group) => {
    const w = 6.3;
    const d = 9.0;
    const cx = side * (w / 2 + 0.02);

    const fasciaGeo = new THREE.BoxGeometry(w, 0.36, d);
    const fascia = new THREE.Mesh(fasciaGeo, stuccoMat);
    fascia.position.set(cx, 0.18, 0);
    fascia.castShadow = true;
    fascia.receiveShadow = true;
    target.add(fascia);
    disposables.push(fasciaGeo);

    // Anodized steel edge rail trim + brass drip line
    const trimGeo = new THREE.BoxGeometry(w + 0.1, 0.12, d + 0.1);
    const trim = new THREE.Mesh(trimGeo, frameMat);
    trim.position.set(cx, 0.38, 0);
    target.add(trim);

    const dripGeo = new THREE.BoxGeometry(w + 0.12, 0.04, 0.08);
    const drip = new THREE.Mesh(dripGeo, brassMat);
    drip.position.set(cx, 0.36, d / 2 + 0.05);
    target.add(drip);
    disposables.push(trimGeo, dripGeo);

    // Central skylight glass inset
    const skyGeo = new THREE.BoxGeometry(w * 0.56, 0.1, d * 0.56);
    const sky = new THREE.Mesh(skyGeo, glassMat);
    sky.position.set(cx - side * 0.3, 0.44, 0.4);
    sky.renderOrder = 4;
    target.add(sky);
    disposables.push(skyGeo);

    // Teak pergola louvers across skylight
    const slatGeo = new THREE.BoxGeometry(w * 0.62, 0.09, 0.18);
    disposables.push(slatGeo);
    for (let z = -1.9; z <= 2.7; z += 0.65) {
      const slat = new THREE.Mesh(slatGeo, teakMat);
      slat.position.set(cx - side * 0.3, 0.52, z);
      slat.castShadow = true;
      target.add(slat);
    }

    // Monocrystalline rooftop solar array
    const panelGeo = new THREE.BoxGeometry(w * 0.48, 0.07, 1.55);
    const panel = new THREE.Mesh(panelGeo, solarMat);
    panel.position.set(cx + side * 0.55, 0.48, -2.9);
    panel.rotation.x = 0.08;
    target.add(panel);
    disposables.push(panelGeo);
  };

  buildHalf(-1, leftLeaf);
  buildHalf(1, rightLeaf);
  root.add(leftLeaf, rightLeaf);

  return {
    root,
    leftLeaf,
    rightLeaf,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
