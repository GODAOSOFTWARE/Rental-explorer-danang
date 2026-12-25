import * as THREE from 'three';
import exteriorPhotoUrl from '@/src/assets/images/le_am_exterior_1798025369110.jpg';
import {
  buildArecaPalm,
  buildBougainvilleaPlanter,
  buildCoconutPalm,
  buildDracaenaPalm,
  buildPlumeriaForeground,
  buildSidewalkTreeWithStakes,
  buildTropicalShrubBed,
  createFoliagePalette,
} from './amanFoliage';

export interface AmanSceneHandle {
  group: THREE.Group;
  heroBuilding: THREE.Group;
  streetGroup: THREE.Group;
  waterMesh: THREE.Mesh;
  swayCrowns: Array<{ obj: THREE.Object3D; phase: number; amp: number }>;
  dispose: () => void;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates high-craft procedural PBR CanvasTextures for concrete/stucco, teak wood louvers,
 * curved sidewalk paving, asphalt road, NANG CAFE & ÀMAN signage, and ocean waves.
 * When the real hero photo (`le_am_exterior_1798025369110.jpg`) finishes loading,
 * exact pixel crops from the photo are projected directly onto the café, lobby,
 * curtain bays, and wood/stucco surfaces!
 */
function createProceduralTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w: number,
  h: number,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(16, maxAniso || 1);
  tex.needsUpdate = true;
  return tex;
}

function createLinearBumpTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w: number,
  h: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Crops a normalized rectangle (0..1) from an HTMLImageElement onto a CanvasTexture. */
function cropPhotoToCanvasTexture(
  img: HTMLImageElement,
  nx: number,
  ny: number,
  nw: number,
  nh: number,
  outW: number,
  outH: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(
    img,
    nx * img.naturalWidth,
    ny * img.naturalHeight,
    nw * img.naturalWidth,
    nh * img.naturalHeight,
    0,
    0,
    outW,
    outH,
  );
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(16, maxAniso || 1);
  tex.needsUpdate = true;
  return tex;
}

/** Build a glossy multi-part parked car (sedan / SUV / hatchback) with real automotive PBR materials. */
function buildRealisticCar(
  colorHex: string,
  variant: 'sedan' | 'suv' | 'hatchback',
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  g.name = `parked_${variant}`;

  const length = variant === 'suv' ? 4.6 : variant === 'sedan' ? 4.4 : 3.9;
  const width = variant === 'suv' ? 1.92 : 1.78;
  const bodyH = variant === 'suv' ? 0.78 : 0.62;
  const cabinH = variant === 'suv' ? 0.66 : 0.54;
  const cabinLen = variant === 'suv' ? 2.95 : variant === 'hatchback' ? 2.45 : 2.15;
  const cabinOffset = variant === 'suv' ? -0.18 : variant === 'hatchback' ? -0.25 : -0.16;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: colorHex === '#f2f4f7' ? 0.25 : 0.68,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b2634',
    metalness: 0.15,
    roughness: 0.06,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.78, metalness: 0.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#181a1d', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#d5dce4', roughness: 0.22, metalness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff9e6', emissive: '#fff4cc', emissiveIntensity: 0.25, roughness: 0.18 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', emissive: '#7f1d1d', emissiveIntensity: 0.28, roughness: 0.22 });
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#0f172a',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  disposables.push(paintMat, glassMat, trimMat, tireMat, rimMat, headMat, tailMat, shadowMat);

  // Soft grounded contact shadow underneath car
  const shGeo = new THREE.PlaneGeometry(length + 0.35, width + 0.3);
  shGeo.rotateX(-Math.PI / 2);
  disposables.push(shGeo);
  const sh = new THREE.Mesh(shGeo, shadowMat);
  sh.position.y = 0.015;
  g.add(sh);

  // Lower body chassis
  const bodyGeo = new THREE.BoxGeometry(length, bodyH, width);
  const bumperGeo = new THREE.BoxGeometry(length + 0.12, 0.2, width + 0.04);
  const cabinGeo = new THREE.BoxGeometry(cabinLen, cabinH, width - 0.18);
  const glassBandGeo = new THREE.BoxGeometry(cabinLen - 0.18, cabinH - 0.14, width - 0.15);
  const windshieldGeo = new THREE.BoxGeometry(cabinLen + 0.04, cabinH - 0.15, width - 0.26);
  const grilleGeo = new THREE.BoxGeometry(0.08, bodyH * 0.42, width * 0.56);
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.12, 0.22);
  const wheelGeo = new THREE.CylinderGeometry(variant === 'suv' ? 0.37 : 0.32, variant === 'suv' ? 0.37 : 0.32, 0.24, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(variant === 'suv' ? 0.22 : 0.19, variant === 'suv' ? 0.22 : 0.19, 0.26, 12);
  rimGeo.rotateX(Math.PI / 2);
  const lightGeo = new THREE.BoxGeometry(0.08, 0.16, 0.36);
  disposables.push(bodyGeo, bumperGeo, cabinGeo, glassBandGeo, windshieldGeo, grilleGeo, mirrorGeo, wheelGeo, rimGeo, lightGeo);

  const wheelR = variant === 'suv' ? 0.37 : 0.32;
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.position.y = wheelR + bodyH * 0.42;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const bumper = new THREE.Mesh(bumperGeo, trimMat);
  bumper.position.y = wheelR + 0.05;
  g.add(bumper);

  const cabin = new THREE.Mesh(cabinGeo, paintMat);
  cabin.position.set(cabinOffset, wheelR + bodyH * 0.85 + cabinH * 0.44, 0);
  cabin.castShadow = true;
  g.add(cabin);

  const glassBand = new THREE.Mesh(glassBandGeo, glassMat);
  glassBand.position.set(cabinOffset, wheelR + bodyH * 0.85 + cabinH * 0.46, 0);
  g.add(glassBand);

  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(cabinOffset, wheelR + bodyH * 0.85 + cabinH * 0.46, 0);
  g.add(windshield);

  const grille = new THREE.Mesh(grilleGeo, trimMat);
  grille.position.set(length / 2 + 0.01, wheelR + bodyH * 0.38, 0);
  g.add(grille);

  for (const sz of [-1, 1]) {
    const mirror = new THREE.Mesh(mirrorGeo, paintMat);
    mirror.position.set(cabinOffset + cabinLen * 0.35, wheelR + bodyH * 0.96, sz * (width / 2 + 0.04));
    g.add(mirror);

    const hl = new THREE.Mesh(lightGeo, headMat);
    hl.position.set(length / 2 + 0.01, wheelR + bodyH * 0.48, sz * (width * 0.35));
    const tl = new THREE.Mesh(lightGeo, tailMat);
    tl.position.set(-length / 2 - 0.01, wheelR + bodyH * 0.52, sz * (width * 0.35));
    g.add(hl, tl);
  }

  for (const wx of [-length * 0.32, length * 0.32]) {
    for (const wz of [-width / 2 + 0.02, width / 2 - 0.02]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, wheelR, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(wx, wheelR, wz);
      g.add(tire, rim);
    }
  }

  return g;
}

/** Build a classic twin-arc Vietnamese waterfront silver LED streetlamp. */
function buildTwinArcStreetlamp(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#9ca5b0', roughness: 0.36, metalness: 0.78 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#eef4fb', emissive: '#fff4d6', emissiveIntensity: 0.35, roughness: 0.25 });
  disposables.push(poleMat, lampMat);

  const shaftGeo = new THREE.CylinderGeometry(0.055, 0.11, 8.8, 10);
  const headGeo = new THREE.BoxGeometry(0.42, 0.08, 0.18);
  disposables.push(shaftGeo, headGeo);

  const shaft = new THREE.Mesh(shaftGeo, poleMat);
  shaft.position.y = 4.4;
  shaft.castShadow = true;
  g.add(shaft);

  for (const dir of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 7.1, 0),
      new THREE.Vector3(dir * 0.65, 8.05, 0),
      new THREE.Vector3(dir * 1.45, 8.38, 0),
    ]);
    const armGeo = new THREE.TubeGeometry(curve, 10, 0.032, 6, false);
    disposables.push(armGeo);
    const arm = new THREE.Mesh(armGeo, poleMat);
    g.add(arm);

    const head = new THREE.Mesh(headGeo, lampMat);
    head.position.set(dir * 1.56, 8.36, 0);
    head.rotation.z = dir * -0.18;
    g.add(head);
  }
  return g;
}

/** Build classic parked or riding bicycle matching the photo foreground. */
function buildBicycle(
  colorHex: string,
  withRider: boolean,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1c1f24', roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.85 });
  disposables.push(frameMat, tireMat, metalMat);

  const wheelGeo = new THREE.TorusGeometry(0.32, 0.025, 6, 18);
  const tubeGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.82, 6);
  const postGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6);
  const handleGeo = new THREE.BoxGeometry(0.06, 0.04, 0.46);
  disposables.push(wheelGeo, tubeGeo, postGeo, handleGeo);

  for (const wx of [-0.54, 0.54]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.34, 0);
    w.castShadow = true;
    g.add(w);
  }
  const topTube = new THREE.Mesh(tubeGeo, frameMat);
  topTube.position.set(0, 0.64, 0);
  topTube.rotation.z = Math.PI / 2 - 0.14;
  const seatPost = new THREE.Mesh(postGeo, metalMat);
  seatPost.position.set(-0.22, 0.62, 0);
  seatPost.rotation.z = 0.25;
  const fork = new THREE.Mesh(postGeo, frameMat);
  fork.position.set(0.42, 0.64, 0);
  fork.rotation.z = 0.28;
  const handle = new THREE.Mesh(handleGeo, metalMat);
  handle.position.set(0.35, 0.94, 0);
  g.add(topTube, seatPost, fork, handle);

  if (withRider) {
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e6b89c', roughness: 0.65 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#58a6df', roughness: 0.72 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: '#24303e', roughness: 0.82 });
    const hatMat = new THREE.MeshStandardMaterial({ color: '#d8c39b', roughness: 0.8 });
    disposables.push(skinMat, shirtMat, shortsMat, hatMat);

    const torsoGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.52, 8);
    const headGeo = new THREE.SphereGeometry(0.11, 10, 8);
    const hatGeo = new THREE.ConeGeometry(0.22, 0.11, 10);
    const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.52, 6);
    disposables.push(torsoGeo, headGeo, hatGeo, legGeo);

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.set(-0.08, 1.15, 0);
    torso.rotation.z = -0.32;
    torso.castShadow = true;
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0.05, 1.48, 0);
    const hat = new THREE.Mesh(hatGeo, hatMat);
    hat.position.set(0.05, 1.56, 0);
    const legL = new THREE.Mesh(legGeo, shortsMat);
    legL.position.set(-0.12, 0.68, 0.1);
    legL.rotation.z = 0.25;
    const legR = new THREE.Mesh(legGeo, shortsMat);
    legR.position.set(-0.06, 0.62, -0.1);
    legR.rotation.z = -0.25;
    g.add(torso, head, hat, legL, legR);
  }

  return g;
}

/** Build a strolling sidewalk pedestrian figure. */
function buildPedestrian(dressHex: string, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e8c3ab', roughness: 0.65 });
  const clothMat = new THREE.MeshStandardMaterial({ color: dressHex, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.85 });
  disposables.push(skinMat, clothMat, hairMat);

  const skirtGeo = new THREE.CylinderGeometry(0.11, 0.19, 0.78, 8);
  const torsoGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.42, 8);
  const headGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const hairGeo = new THREE.SphereGeometry(0.105, 8, 6);
  const legGeo = new THREE.CylinderGeometry(0.036, 0.028, 0.46, 6);
  disposables.push(skirtGeo, torsoGeo, headGeo, hairGeo, legGeo);

  const legL = new THREE.Mesh(legGeo, skinMat);
  legL.position.set(-0.06, 0.23, 0.05);
  legL.rotation.x = 0.22;
  const legR = new THREE.Mesh(legGeo, skinMat);
  legR.position.set(0.06, 0.23, -0.05);
  legR.rotation.x = -0.22;
  const skirt = new THREE.Mesh(skirtGeo, clothMat);
  skirt.position.y = 0.74;
  skirt.castShadow = true;
  const torso = new THREE.Mesh(torsoGeo, clothMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 1.56;
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 1.59, -0.03);
  g.add(legL, legR, skirt, torso, head, hair);
  return g;
}

/**
 * Reconstructs the exact 1:1 ÀMAN building from `le_am_exterior_1798025369110.jpg`
 * on a realistic tree-lined waterfront avenue with parked cars and ZERO neighbor buildings.
 */
export function buildAmanPhotoScene(maxAniso: number): AmanSceneHandle {
  const root = new THREE.Group();
  const heroBuilding = new THREE.Group();
  heroBuilding.name = 'aman_hero_building';
  const streetGroup = new THREE.Group();
  streetGroup.name = 'aman_tree_lined_street';
  root.add(streetGroup, heroBuilding);

  const swayCrowns: Array<{ obj: THREE.Object3D; phase: number; amp: number }> = [];
  const geoDisposables: THREE.BufferGeometry[] = [];
  const allDisposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geoDisposables.push(g);
    return g;
  };
  const track = <T extends { dispose: () => void }>(d: T): T => {
    allDisposables.push(d);
    return d;
  };

  const foliage = createFoliagePalette();

  // =========================================================================
  // 1. REALISTIC PBR TEXTURES (with dynamic photo-crop upgrade on image load)
  // =========================================================================
  const stuccoBump = track(
    createLinearBumpTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6500; i++) {
          const x = hash2(i, 1.1) * w;
          const y = hash2(i, 3.7) * h;
          const v = 112 + Math.floor(hash2(i, 8.3) * 32);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 2);
        }
      },
      256,
      256,
      4,
      2,
    ),
  );

  const woodSlatTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#3b2113';
        ctx.fillRect(0, 0, w, h);
        const slats = 14;
        const sw = w / slats;
        for (let i = 0; i < slats; i++) {
          const shade = Math.round((hash2(i, 2.7) - 0.5) * 26);
          ctx.fillStyle = `rgb(${132 + shade},${78 + Math.round(shade * 0.65)},${42 + Math.round(shade * 0.4)})`;
          ctx.fillRect(i * sw + 2, 0, sw - 4, h);
          ctx.fillStyle = 'rgba(255,215,175,0.08)';
          ctx.fillRect(i * sw + 4, 0, 2, h);
        }
      },
      256,
      256,
      maxAniso,
      2,
      1,
    ),
  );

  const nangCafeSignTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#25211f';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f4ead8';
        ctx.font = '600 56px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NANG CAFE', w / 2, h / 2 + 2);
      },
      512,
      112,
      maxAniso,
      1,
      1,
      true,
    ),
  );

  const amanLogoTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#e7dfd1';
        ctx.fillRect(0, 0, w, h);
        // Subtle travertine shading
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0.18)');
        g.addColorStop(1, 'rgba(130,115,96,0.12)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#6f6250';
        ctx.font = '500 92px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ÀMAN', w / 2, h / 2 + 4);
      },
      512,
      180,
      maxAniso,
      1,
      1,
      true,
    ),
  );

  const cafeInteriorTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#5a432d');
        bg.addColorStop(0.55, '#8c6b47');
        bg.addColorStop(1, '#3b2c1e');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        // Warm glowing pendant globes inside café
        for (const px of [0.22, 0.48, 0.74]) {
          const glow = ctx.createRadialGradient(w * px, h * 0.34, 8, w * px, h * 0.34, 72);
          glow.addColorStop(0, 'rgba(255,242,202,0.92)');
          glow.addColorStop(1, 'rgba(255,200,120,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);
        }
        // Wooden café counter
        ctx.fillStyle = '#4e3521';
        ctx.fillRect(w * 0.14, h * 0.62, w * 0.72, h * 0.36);
      },
      512,
      256,
      maxAniso,
      1,
      1,
      true,
    ),
  );

  const curtainTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, '#1e242c');
        g.addColorStop(0.28, '#53606e');
        g.addColorStop(0.52, '#c8d2dc');
        g.addColorStop(0.75, '#7e8b99');
        g.addColorStop(1, '#262d36');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // Soft vertical sheer pleats
        for (let x = 0; x < w; x += 18) {
          ctx.fillStyle = x % 36 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.16)';
          ctx.fillRect(x, 0, 8, h);
        }
      },
      256,
      256,
      maxAniso,
      1,
      1,
      true,
    ),
  );

  const sidewalkTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#b4b6b8';
        ctx.fillRect(0, 0, w, h);
        const step = 64;
        for (let y = 0; y < h; y += step) {
          for (let x = 0; x < w; x += step) {
            const v = 198 + Math.round((hash2(x, y) - 0.5) * 16);
            ctx.fillStyle = `rgb(${v},${v - 1},${v - 4})`;
            ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
          }
        }
      },
      512,
      512,
      maxAniso,
      8,
      4,
    ),
  );

  const asphaltTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#686b6e';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 18000; i++) {
          const x = hash2(i, 4.1) * w;
          const y = hash2(i, 9.7) * h;
          const v = 86 + Math.floor(hash2(i, 2.3) * 44);
          ctx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.34)`;
          ctx.fillRect(x, y, 2, 2);
        }
        // Subtle dashed white lane marker
        ctx.fillStyle = 'rgba(242,244,246,0.72)';
        for (let x = 0; x < w; x += 96) {
          ctx.fillRect(x, h / 2 - 4, 48, 8);
        }
      },
      1024,
      512,
      maxAniso,
      8,
      1,
    ),
  );

  const waterTex = track(
    createProceduralTexture(
      (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#6ba3cc');
        g.addColorStop(0.5, '#8bb9d9');
        g.addColorStop(1, '#4f86b0');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 420; i++) {
          const x = hash2(i, 1.3) * w;
          const y = hash2(i, 5.9) * h;
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x, y, 16 + hash2(i, 3.1) * 34, 2);
        }
      },
      512,
      512,
      maxAniso,
      6,
      3,
    ),
  );

  // Materials for hero ÀMAN building
  const creamMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#ebe3d5',
      roughness: 0.82,
      metalness: 0.02,
      bumpMap: stuccoBump,
      bumpScale: 0.025,
      envMapIntensity: 0.72,
    }),
  );
  const creamBrightMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#f3ece0',
      roughness: 0.78,
      metalness: 0.02,
      bumpMap: stuccoBump,
      bumpScale: 0.015,
      envMapIntensity: 0.78,
    }),
  );
  const darkTrimMat = track(new THREE.MeshStandardMaterial({ color: '#242629', roughness: 0.42, metalness: 0.65 }));
  const teakMat = track(new THREE.MeshStandardMaterial({ color: '#8f552b', roughness: 0.56, metalness: 0.04 }));
  const teakSoffitMat = track(new THREE.MeshStandardMaterial({ map: woodSlatTex, roughness: 0.58, metalness: 0.04 }));
  const graniteMat = track(new THREE.MeshStandardMaterial({ color: '#4c5157', roughness: 0.62, metalness: 0.12 }));
  const cafeSignMat = track(new THREE.MeshStandardMaterial({ map: nangCafeSignTex, roughness: 0.4, metalness: 0.2 }));
  const amanSignMat = track(new THREE.MeshStandardMaterial({ map: amanLogoTex, roughness: 0.55, metalness: 0.15 }));
  const cafeInteriorMat = track(new THREE.MeshStandardMaterial({ map: cafeInteriorTex, emissive: '#ffdba2', emissiveIntensity: 0.24, roughness: 0.4 }));
  const curtainGlassMat = track(new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.18, metalness: 0.25 }));
  const glassRailMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#a8cbe4',
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.46,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.9,
      depthWrite: false,
    }),
  );
  const glassDarkMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#1b242e',
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1.0,
      envMapIntensity: 1.75,
    }),
  );

  // Dynamically project EXACT photo pixel crops onto our 3D geometry once the image loads!
  const cropTexRefs: THREE.CanvasTexture[] = [];
  const photoImg = new Image();
  photoImg.crossOrigin = 'anonymous';
  photoImg.onload = () => {
    try {
      // Exact normalized regions of le_am_exterior_1798025369110.jpg
      const cafeCrop = cropPhotoToCanvasTexture(photoImg, 0.34, 0.73, 0.125, 0.125, 512, 256, maxAniso);
      cafeInteriorMat.map = cafeCrop;
      cafeInteriorMat.emissiveMap = cafeCrop;
      cafeInteriorMat.emissiveIntensity = 0.18;
      cafeInteriorMat.needsUpdate = true;

      const amanCrop = cropPhotoToCanvasTexture(photoImg, 0.545, 0.675, 0.10, 0.055, 512, 160, maxAniso);
      amanSignMat.map = amanCrop;
      amanSignMat.needsUpdate = true;

      const leftCurtainCrop = cropPhotoToCanvasTexture(photoImg, 0.35, 0.27, 0.10, 0.10, 256, 256, maxAniso);
      curtainGlassMat.map = leftCurtainCrop;
      curtainGlassMat.needsUpdate = true;

      const woodCrop = cropPhotoToCanvasTexture(photoImg, 0.468, 0.24, 0.075, 0.13, 256, 256, maxAniso);
      teakSoffitMat.map = woodCrop;
      teakSoffitMat.needsUpdate = true;

      const creamCrop = cropPhotoToCanvasTexture(photoImg, 0.45, 0.20, 0.09, 0.025, 256, 64, maxAniso);
      creamMat.map = creamCrop;
      creamMat.color.set('#ffffff');
      creamMat.needsUpdate = true;

      cropTexRefs.push(cafeCrop, amanCrop, leftCurtainCrop, woodCrop, creamCrop);
    } catch {
      // Keep procedural fallback materials cleanly if canvas readback fails
    }
  };
  photoImg.src = exteriorPhotoUrl;

  // =========================================================================
  // 2. HERO BUILDING: 1:1 ÀMAN (4 floors + setback penthouse + pergola)
  // =========================================================================
  const totalW = 15.6; // x: -7.8 .. +7.8
  const totalD = 11.2; // z: -6.4 .. +4.8
  const frontZ = 4.8;
  const backZ = -6.4;
  const bayLeftX = -5.05; // center of Left Bay
  const bayMidX = 0.0; // center of Center Bay
  const bayRightX = 5.05; // center of Right Bay
  const bayW = 4.7;

  // Solid 360° structural core (slightly recessed behind balconies so shadows pop!)
  const coreH = 12.65;
  const coreGeo = trackGeo(new THREE.BoxGeometry(totalW - 0.5, coreH, totalD - 1.65));
  const coreMesh = new THREE.Mesh(coreGeo, creamMat);
  coreMesh.position.set(0, coreH / 2, (frontZ - 1.6 + backZ) / 2);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  heroBuilding.add(coreMesh);

  // Subtle side & rear architectural windows so 360° orbit looks completely finished
  const sideWinGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.85, 2.2));
  for (const fy of [1.8, 5.1, 8.2, 11.2]) {
    for (const wz of [-3.4, 0.2]) {
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(sideWinGeo, glassDarkMat);
        w.position.set(sx * (totalW / 2 - 0.22), fy, wz);
        heroBuilding.add(w);
      }
    }
  }
  const rearWinGeo = trackGeo(new THREE.BoxGeometry(2.8, 1.75, 0.14));
  for (const fy of [5.1, 8.2, 11.2]) {
    for (const wx of [-4.6, 0, 4.6]) {
      const rw = new THREE.Mesh(rearWinGeo, glassDarkMat);
      rw.position.set(wx, fy, backZ - 0.02);
      heroBuilding.add(rw);
    }
  }

  // Helper: 3D vertical teak louver screen
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.055, 1, 0.12));
  const addLouverScreen = (cx: number, yBottom: number, height: number, width: number, z: number, count: number) => {
    const grp = new THREE.Group();
    const backBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, 0.06, 0.08)), darkTrimMat);
    backBar.position.set(cx, yBottom + height - 0.03, z - 0.03);
    const botBar = backBar.clone();
    botBar.position.y = yBottom + 0.03;
    grp.add(backBar, botBar);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const sx = cx - width / 2 + t * width;
      const slat = new THREE.Mesh(slatGeo, teakMat);
      slat.scale.y = height;
      slat.position.set(sx, yBottom + height / 2, z);
      slat.castShadow = true;
      grp.add(slat);
    }
    heroBuilding.add(grp);
  };

  // --- GROUND FLOOR (y = 0 .. 3.45m) ---
  const gH = 3.45;
  // Granite lobby plinth + 3 steps for ÀMAN main entrance
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.45, 0.14, 1.4 - s * 0.34)),
      graniteMat,
    );
    step.position.set(1.42, 0.07 + s * 0.14, frontZ - 0.28 - s * 0.12);
    step.receiveShadow = true;
    heroBuilding.add(step);
  }

  // Left Bay: NANG CAFE storefront
  const cafeW = 4.55;
  const cafeBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cafeW, 2.55, 0.14)), cafeInteriorMat);
  cafeBox.position.set(-4.38, 1.32, frontZ - 1.12);
  heroBuilding.add(cafeBox);
  const cafeSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cafeW, 0.62, 0.16)), cafeSignMat);
  cafeSign.position.set(-4.38, 2.9, frontZ - 0.96);
  heroBuilding.add(cafeSign);
  for (const mx of [-6.6, -5.1, -3.6, -2.15]) {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.6, 0.18)), darkTrimMat);
    m.position.set(mx, 1.32, frontZ - 1.02);
    heroBuilding.add(m);
  }

  // Center-Left tall glazing + warm vertical teak accent pillar
  const lobbySideWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 2.85, 0.12)), glassDarkMat);
  lobbySideWin.position.set(-1.12, 1.5, frontZ - 1.05);
  heroBuilding.add(lobbySideWin);
  const woodPillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, gH, 0.52)), teakSoffitMat);
  woodPillar.position.set(-0.08, gH / 2, frontZ - 0.48);
  woodPillar.castShadow = true;
  heroBuilding.add(woodPillar);
  const plaqueDark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.06)), darkTrimMat);
  plaqueDark.position.set(-0.08, 1.72, frontZ - 0.2);
  heroBuilding.add(plaqueDark);

  // Center-Right ÀMAN main entrance lobby + iconic sign fascia
  const amanHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 1.12, 0.48)), amanSignMat);
  amanHeader.position.set(1.42, 3.05, frontZ - 0.26);
  amanHeader.castShadow = true;
  heroBuilding.add(amanHeader);
  const entranceGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 2.42, 0.1)), glassDarkMat);
  entranceGlass.position.set(1.42, 1.48, frontZ - 0.92);
  heroBuilding.add(entranceGlass);
  for (const fx of [0.22, 1.42, 2.62]) {
    const f = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.48, 0.14)), darkTrimMat);
    f.position.set(fx, 1.48, frontZ - 0.9);
    heroBuilding.add(f);
  }

  // Right Bay: Sliding vertical-bar steel parking gate + side stone wall
  const gateFrameBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.6, 0.2)), darkTrimMat);
  gateFrameBack.position.set(4.85, 1.32, frontZ - 1.35);
  heroBuilding.add(gateFrameBack);
  const gateX0 = 3.05;
  const gateW = 3.6;
  const gBarGeo = trackGeo(new THREE.BoxGeometry(0.045, 2.45, 0.045));
  for (let i = 0; i <= 26; i++) {
    const bar = new THREE.Mesh(gBarGeo, darkTrimMat);
    bar.position.set(gateX0 + (i / 26) * gateW, 1.24, frontZ - 0.36);
    bar.castShadow = true;
    heroBuilding.add(bar);
  }
  const gRailTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateW + 0.1, 0.12, 0.08)), darkTrimMat);
  gRailTop.position.set(gateX0 + gateW / 2, 2.46, frontZ - 0.36);
  heroBuilding.add(gRailTop);

  // Outer ground piers
  for (const px of [-7.35, 7.35]) {
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, gH, 1.1)), creamBrightMat);
    pier.position.set(px, gH / 2, frontZ - 0.55);
    pier.castShadow = true;
    heroBuilding.add(pier);
  }

  // Low right stone planter wall next to the parking gate
  const rightStoneWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.25, 0.5)), graniteMat);
  rightStoneWall.position.set(7.15, 1.12, frontZ - 0.12);
  heroBuilding.add(rightStoneWall);

  // --- FLOORS 2, 3, 4 (3 identical bold shadowbox frames with staggered louvers & lush palms!) ---
  const floorHeight = 3.05;
  for (let f = 0; f < 3; f++) {
    const y0 = 3.45 + f * floorHeight;

    // Crisp cream protruding slab band with bottom overhang lip
    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.2, 0.42, 1.95)), creamBrightMat);
    slab.position.set(0, y0 + 0.21, frontZ - 0.55);
    slab.castShadow = true;
    slab.receiveShadow = true;
    heroBuilding.add(slab);

    // Warm teak wood-slat soffit underside directly over each balcony
    const soffit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW - 0.45, 0.07, 1.65)), teakSoffitMat);
    soffit.position.set(0, y0 + floorHeight - 0.04, frontZ - 0.65);
    heroBuilding.add(soffit);

    // 4 crisp structural vertical frame piers defining the 3 bays
    for (const px of [-7.55, -2.55, 2.55, 7.55]) {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, floorHeight, 1.75)), creamBrightMat);
      pier.position.set(px, y0 + floorHeight / 2, frontZ - 0.52);
      pier.castShadow = true;
      pier.receiveShadow = true;
      heroBuilding.add(pier);
    }

    // Sliding glass doors & soft curtains on Left & Right bays
    for (const bx of [bayLeftX, bayRightX]) {
      const gl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, floorHeight - 0.52, 0.12)), curtainGlassMat);
      gl.position.set(bx, y0 + floorHeight / 2 + 0.12, frontZ - 1.38);
      heroBuilding.add(gl);
      for (const mx of [-1.92, -0.65, 0.65, 1.92]) {
        const mul = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, floorHeight - 0.5, 0.16)), darkTrimMat);
        mul.position.set(bx + mx, y0 + floorHeight / 2 + 0.12, frontZ - 1.34);
        heroBuilding.add(mul);
      }

      // Clear blue-tinted glass balcony railing + dark stainless top rail
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bayW - 0.1, 1.05, 0.05)), glassRailMat);
      rail.position.set(bx, y0 + 0.94, frontZ + 0.25);
      rail.renderOrder = 3;
      const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bayW - 0.08, 0.05, 0.07)), darkTrimMat);
      topBar.position.set(bx, y0 + 1.48, frontZ + 0.25);
      heroBuilding.add(rail, topBar);
      for (const cx of [-1.85, -0.6, 0.6, 1.85]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.08, 0.06)), darkTrimMat);
        post.position.set(bx + cx, y0 + 0.94, frontZ + 0.25);
        heroBuilding.add(post);
      }
    }

    // Center bay dark recessed backing window
    const cBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, floorHeight - 0.45, 0.12)), glassDarkMat);
    cBack.position.set(bayMidX, y0 + floorHeight / 2 + 0.1, frontZ - 1.36);
    heroBuilding.add(cBack);

    // 3D vertical teak louver screens (matching exact left-to-right rhythm on Floors 2, 3, 4!)
    addLouverScreen(-1.32, y0 + 0.42, floorHeight - 0.45, 2.05, frontZ + 0.16, 18); // Left half of center bay
    if (f === 2) {
      addLouverScreen(1.88, y0 + 0.42, floorHeight - 0.45, 0.92, frontZ + 0.16, 8); // Top floor right louver accent
      addLouverScreen(-6.2, y0 + 0.42, floorHeight - 0.45, 0.9, frontZ + 0.16, 8);
    } else if (f === 1) {
      addLouverScreen(-5.85, y0 + 0.42, floorHeight - 0.45, 1.15, frontZ + 0.16, 10);
      addLouverScreen(6.15, y0 + 0.42, floorHeight - 0.45, 1.1, frontZ + 0.16, 9);
    } else {
      addLouverScreen(-6.05, y0 + 0.42, floorHeight - 0.45, 0.95, frontZ + 0.16, 9);
      addLouverScreen(6.1, y0 + 0.42, floorHeight - 0.45, 0.95, frontZ + 0.16, 9);
    }

    // === ALL BALCONY PALMS & BOUGAINVILLEA PLANTERS ===
    // Left bay outer palm + inner lush areca palm
    const pLeftOuter = buildArecaPalm(foliage, 0.78 + (f === 0 ? 0.16 : 0), true, 10 + f, geoDisposables);
    pLeftOuter.position.set(-6.95, y0 + 0.42, frontZ - 0.18);
    const pLeftInner = buildArecaPalm(foliage, 1.05, true, 20 + f, geoDisposables);
    pLeftInner.position.set(-3.12, y0 + 0.42, frontZ - 0.12);
    heroBuilding.add(pLeftOuter, pLeftInner);
    swayCrowns.push({ obj: pLeftInner, phase: f * 1.1, amp: 0.018 });

    // Center bay overflowing lush palm + magenta bougainvillea planter!
    const planterW = f === 2 ? 2.15 : 2.55;
    const planter = buildBougainvilleaPlanter(foliage, planterW, 30 + f, geoDisposables);
    planter.position.set(f === 2 ? 0.55 : 0.95, y0 + 0.42, frontZ - 0.02);
    heroBuilding.add(planter);
    swayCrowns.push({ obj: planter, phase: f * 1.7 + 0.4, amp: 0.012 });

    // Right bay inner palm + outer palm/shrub
    const pRightInner = buildArecaPalm(foliage, 0.95, true, 40 + f, geoDisposables);
    pRightInner.position.set(3.25, y0 + 0.42, frontZ - 0.15);
    const pRightOuter = buildArecaPalm(foliage, f === 0 ? 1.15 : 0.85, true, 50 + f, geoDisposables);
    pRightOuter.position.set(6.88, y0 + 0.42, frontZ - 0.15);
    heroBuilding.add(pRightInner, pRightOuter);
    swayCrowns.push({ obj: pRightOuter, phase: f * 2.1, amp: 0.016 });
  }

  // --- LEVEL 4 TOP CORNICE + LEVEL 5 SETBACK PENTHOUSE & PERGOLA ---
  const roofFloorY = 12.6;
  const corniceSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.3, 0.45, totalD + 0.2)), creamBrightMat);
  corniceSlab.position.set(0, roofFloorY + 0.225, (frontZ + 0.25 + backZ) / 2);
  corniceSlab.castShadow = true;
  corniceSlab.receiveShadow = true;
  heroBuilding.add(corniceSlab);

  // Full-width dark metal rooftop parapet railing
  const parapetTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(totalW + 0.05, 0.06, 0.08)), darkTrimMat);
  parapetTop.position.set(0, roofFloorY + 1.48, frontZ + 0.26);
  heroBuilding.add(parapetTop);
  const pRailGeo = trackGeo(new THREE.BoxGeometry(0.03, 1.0, 0.03));
  for (let i = 0; i <= 52; i++) {
    const px = -totalW / 2 + (i / 52) * totalW;
    const bar = new THREE.Mesh(pRailGeo, darkTrimMat);
    bar.position.set(px, roofFloorY + 0.96, frontZ + 0.26);
    heroBuilding.add(bar);
  }

  // Setback cream penthouse core
  const pentW = 10.6;
  const pentH = 2.65;
  const pentCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pentW, pentH, 7.6)), creamMat);
  pentCore.position.set(-0.2, roofFloorY + 0.45 + pentH / 2, frontZ - 5.8);
  pentCore.castShadow = true;
  heroBuilding.add(pentCore);

  // Penthouse dark-framed wide sliding glass doors
  const pGlassL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.9, 0.12)), glassDarkMat);
  pGlassL.position.set(-2.35, roofFloorY + 1.4, frontZ - 1.98);
  const pGlassR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.9, 0.12)), glassDarkMat);
  pGlassR.position.set(1.9, roofFloorY + 1.4, frontZ - 1.98);
  heroBuilding.add(pGlassL, pGlassR);

  // Dramatic wide cantilevered penthouse flat roof with warm teak wood-slat soffit underside
  const pentRoofY = roofFloorY + 0.45 + pentH;
  const pentRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 0.34, 9.2)), creamBrightMat);
  pentRoof.position.set(0.0, pentRoofY + 0.17, frontZ - 4.7);
  pentRoof.castShadow = true;
  heroBuilding.add(pentRoof);
  const pentSoffit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.95, 0.08, 9.0)), teakSoffitMat);
  pentSoffit.position.set(0.0, pentRoofY - 0.02, frontZ - 4.7);
  heroBuilding.add(pentSoffit);

  // Right-side open dark steel pergola frame extending above the terrace
  const pergW = 2.9;
  const pergBeamGeo = trackGeo(new THREE.BoxGeometry(pergW, 0.1, 0.1));
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(pergBeamGeo, darkTrimMat);
    beam.position.set(6.35, pentRoofY + 0.02, frontZ - 1.4 - i * 0.72);
    beam.castShadow = true;
    heroBuilding.add(beam);
  }
  const pergSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.14, 4.2)), darkTrimMat);
  pergSide.position.set(7.72, pentRoofY + 0.02, frontZ - 3.2);
  heroBuilding.add(pergSide);

  // Rooftop plants & spiky dracaena palms on the right corner!
  const drac1 = buildDracaenaPalm(foliage, 1, geoDisposables);
  drac1.position.set(6.75, roofFloorY + 0.45, frontZ - 0.6);
  const drac2 = buildDracaenaPalm(foliage, 3, geoDisposables);
  drac2.position.set(7.25, roofFloorY + 0.45, frontZ - 0.85);
  drac2.scale.setScalar(1.18);
  const roofShrub = buildArecaPalm(foliage, 0.92, true, 66, geoDisposables);
  roofShrub.position.set(-4.65, roofFloorY + 0.45, frontZ - 0.6);
  const roofCenter = buildArecaPalm(foliage, 1.08, true, 68, geoDisposables);
  roofCenter.position.set(1.25, roofFloorY + 0.45, frontZ - 0.55);
  heroBuilding.add(drac1, drac2, roofShrub, roofCenter);

  // =========================================================================
  // 3. GROUND, CURVED SIDEWALK, WATERFRONT BAY & COASTAL MOUNTAINS
  // =========================================================================
  const sidewalkMat = track(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86, metalness: 0.02 }));
  const curbMat = track(new THREE.MeshStandardMaterial({ color: '#cfd3d6', roughness: 0.88 }));
  const asphaltMat = track(new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92, metalness: 0.04 }));
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      map: waterTex,
      color: '#9ec8e6',
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 0.9,
      envMapIntensity: 1.55,
    }),
  );

  // Main wide asphalt road plane extending smoothly to horizon fog
  const roadGeo = trackGeo(new THREE.PlaneGeometry(240, 220));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
  roadMesh.position.y = 0;
  roadMesh.receiveShadow = true;
  streetGroup.add(roadMesh);

  // Rounded corner concrete sidewalk platform surrounding ONLY our hero building
  const padShape = new THREE.Shape();
  padShape.moveTo(-11.2, -10.5);
  padShape.lineTo(10.8, -10.5);
  padShape.quadraticCurveTo(12.2, -10.5, 12.2, -8.5);
  padShape.lineTo(12.2, 6.2);
  padShape.quadraticCurveTo(12.2, 8.6, 9.6, 8.6);
  padShape.lineTo(-8.8, 8.6);
  padShape.quadraticCurveTo(-11.6, 8.6, -11.6, 5.8);
  padShape.lineTo(-11.6, -8.5);
  padShape.quadraticCurveTo(-11.6, -10.5, -11.2, -10.5);

  const sidewalkGeo = trackGeo(new THREE.ExtrudeGeometry(padShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.06, bevelSegments: 2 }));
  sidewalkGeo.rotateX(-Math.PI / 2);
  const sidewalkMesh = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalkMesh.position.y = 0.01;
  sidewalkMesh.receiveShadow = true;
  streetGroup.add(sidewalkMesh);

  // Left waterfront promenade & Da Nang bay water
  const promenade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 0.24, 140)), curbMat);
  promenade.position.set(-28.5, 0.12, -26);
  promenade.receiveShadow = true;
  streetGroup.add(promenade);

  const waterGeo = trackGeo(new THREE.PlaneGeometry(160, 220, 1, 1));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(-106, -0.05, -24);
  waterMesh.receiveShadow = true;
  streetGroup.add(waterMesh);

  // Distant misty coastal mountains across the left bay (Son Tra / Hai Van silhouette)
  const mountainMat = track(new THREE.MeshBasicMaterial({ color: '#9cb5cd', transparent: true, opacity: 0.85 }));
  const mtnShape = new THREE.Shape();
  mtnShape.moveTo(-75, 0);
  mtnShape.quadraticCurveTo(-48, 12.5, -30, 8.5);
  mtnShape.quadraticCurveTo(-14, 14.2, 8, 4.5);
  mtnShape.quadraticCurveTo(22, 2.2, 34, 0);
  mtnShape.closePath();
  const mtnGeo = trackGeo(new THREE.ShapeGeometry(mtnShape));
  const mtn = new THREE.Mesh(mtnGeo, mountainMat);
  mtn.position.set(-34, 0, -96);
  streetGroup.add(mtn);

  // Coastal concrete promenade balustrade posts along left waterfront
  const bollardGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.72, 0.28));
  for (let z = 12; z >= -68; z -= 6.5) {
    const b = new THREE.Mesh(bollardGeo, curbMat);
    b.position.set(-31.5, 0.56, z);
    streetGroup.add(b);
  }

  // =========================================================================
  // 4. ALL COCONUT PALMS, STREET TREES & FOUNDATION SHRUBS (NO neighbor buildings!)
  // =========================================================================
  // Exact 6 tall leaning coconut palms along the left waterfront avenue (matching photo 1:1!)
  const leftPalmSpecs = [
    { x: -19.2, z: -2.2, h: 7.4, lx: -0.9, lz: 0.4, s: 1 },
    { x: -16.8, z: -6.8, h: 8.6, lx: 0.7, lz: 0.2, s: 2 },
    { x: -14.6, z: -11.5, h: 7.9, lx: -0.5, lz: 0.5, s: 3 },
    { x: -12.8, z: -16.5, h: 8.2, lx: 0.85, lz: -0.1, s: 4 },
    { x: -15.4, z: -22.2, h: 7.1, lx: -0.4, lz: 0.3, s: 5 },
    { x: -20.8, z: -27.5, h: 8.4, lx: 0.6, lz: 0.2, s: 6 },
    // Additional lush avenue palms extending deeper down the waterfront street
    { x: -24.5, z: -36.0, h: 9.0, lx: 0.4, lz: 0.2, s: 7 },
    { x: -25.2, z: -48.0, h: 8.5, lx: -0.7, lz: 0.3, s: 8 },
    { x: -23.5, z: 6.5, h: 8.2, lx: 0.9, lz: -0.2, s: 9 },
  ];
  for (const p of leftPalmSpecs) {
    const palm = buildCoconutPalm(foliage, { height: p.h, leanX: p.lx, leanZ: p.lz, seed: p.s }, geoDisposables);
    palm.position.set(p.x, 0.22, p.z);
    streetGroup.add(palm);
    const crown = palm.getObjectByName('palm_crown');
    if (crown) swayCrowns.push({ obj: crown, phase: p.s * 0.9, amp: 0.028 });
  }

  // Right & rear boulevard: ONLY lush palms & leafy trees (zero neighbor houses!)
  const extraTrees: Array<{ x: number; z: number; h: number; r: number; palm?: boolean; s: number }> = [
    // Right sidewalk & street boulevard stretching down both sides
    { x: 15.6, z: -3.2, h: 6.8, r: 2.35, s: 21 },
    { x: 19.8, z: -9.8, h: 7.4, r: 2.6, s: 22 },
    { x: 24.5, z: -17.5, h: 8.2, r: 2.8, palm: true, s: 23 },
    { x: 21.8, z: -26.5, h: 7.8, r: 2.65, s: 24 },
    { x: 16.5, z: -18.2, h: 8.5, r: 2.2, palm: true, s: 25 },
    { x: 26.8, z: 4.5, h: 7.2, r: 2.4, s: 26 },
    { x: 22.4, z: 11.2, h: 8.4, r: 2.2, palm: true, s: 27 },
    // Rear avenue perimeter framing the standalone ÀMAN residence naturally
    { x: -12.5, z: -19.5, h: 7.2, r: 2.45, s: 28 },
    { x: -4.2, z: -21.0, h: 8.6, r: 2.2, palm: true, s: 29 },
    { x: 4.8, z: -22.2, h: 7.8, r: 2.6, s: 30 },
    { x: 12.6, z: -21.5, h: 9.0, r: 2.2, palm: true, s: 31 },
  ];
  for (const t of extraTrees) {
    if (t.palm) {
      const palm = buildCoconutPalm(foliage, { height: t.h, leanX: Math.sin(t.s) * 0.75, leanZ: 0.2, seed: t.s }, geoDisposables);
      palm.position.set(t.x, 0.05, t.z);
      streetGroup.add(palm);
      const crown = palm.getObjectByName('palm_crown');
      if (crown) swayCrowns.push({ obj: crown, phase: t.s * 0.8, amp: 0.025 });
    } else {
      const tree = buildSidewalkTreeWithStakes(foliage, { height: t.h, canopyRadius: t.r, seed: t.s }, geoDisposables);
      tree.position.set(t.x, 0.05, t.z);
      streetGroup.add(tree);
    }
  }

  // Exact 3 iconic staked sidewalk trees directly in front of ÀMAN (matching photo 1:1!)
  const treeLeftCorner = buildSidewalkTreeWithStakes(foliage, { height: 5.1, canopyRadius: 1.65, seed: 101 }, geoDisposables);
  treeLeftCorner.position.set(-8.85, 0.22, 6.45);
  const treeCenterLeft = buildSidewalkTreeWithStakes(foliage, { height: 5.4, canopyRadius: 1.2, slender: true, seed: 102 }, geoDisposables);
  treeCenterLeft.position.set(-2.35, 0.22, 7.15);
  const treeRightCorner = buildSidewalkTreeWithStakes(foliage, { height: 5.0, canopyRadius: 1.78, seed: 103 }, geoDisposables);
  treeRightCorner.position.set(8.65, 0.22, 6.5);
  streetGroup.add(treeLeftCorner, treeCenterLeft, treeRightCorner);

  // Foreground bottom-left frangipani/plumeria bush framing the camera shot
  const plumeria = buildPlumeriaForeground(foliage, geoDisposables);
  plumeria.position.set(-12.6, 0.2, 13.8);
  plumeria.scale.setScalar(1.38);
  streetGroup.add(plumeria);

  // Lush tropical foundation shrub beds hugging the building base
  const bedLeft = buildTropicalShrubBed(foliage, 2.8, 1.4, 1, geoDisposables);
  bedLeft.position.set(-7.6, 0.22, 5.25);
  const bedMid = buildTropicalShrubBed(foliage, 2.5, 1.2, 2, geoDisposables);
  bedMid.position.set(-1.35, 0.22, 5.2);
  const bedRight = buildTropicalShrubBed(foliage, 3.2, 1.5, 3, geoDisposables);
  bedRight.position.set(8.8, 0.22, 5.15);
  streetGroup.add(bedLeft, bedMid, bedRight);

  // =========================================================================
  // 5. REALISTIC PARKED CARS, STREETLAMPS, BICYCLES & PEDESTRIANS
  // =========================================================================
  const cars: Array<{ x: number; z: number; yaw: number; color: string; variant: 'sedan' | 'suv' | 'hatchback' }> = [
    // Left waterfront road parked cars (matching photo + extended natural street!)
    { x: -16.8, z: -0.8, yaw: Math.PI * 0.48, color: '#cbd2d9', variant: 'sedan' },
    { x: -18.2, z: -7.5, yaw: Math.PI * 0.5, color: '#f2f4f7', variant: 'sedan' },
    { x: -17.4, z: -15.8, yaw: Math.PI * 0.5, color: '#334155', variant: 'suv' },
    { x: -18.0, z: -24.5, yaw: Math.PI * 0.49, color: '#8b95a2', variant: 'hatchback' },
    // Right street parked cars (realistic Vietnamese boulevard cars!)
    { x: 14.5, z: 3.4, yaw: -Math.PI * 0.45, color: '#2b323b', variant: 'hatchback' },
    { x: 19.6, z: 2.2, yaw: -Math.PI * 0.42, color: '#f4f6f8', variant: 'suv' },
    { x: 15.8, z: -5.4, yaw: -Math.PI * 0.5, color: '#b4bcc4', variant: 'sedan' },
    { x: 17.2, z: -13.2, yaw: -Math.PI * 0.5, color: '#1e3a5f', variant: 'suv' },
    // Foreground curb parked compact sedan on far right down the road
    { x: 18.6, z: 11.4, yaw: Math.PI * 0.95, color: '#991b1b', variant: 'sedan' },
  ];
  for (const c of cars) {
    const car = buildRealisticCar(c.color, c.variant, allDisposables);
    car.position.set(c.x, 0.02, c.z);
    car.rotation.y = c.yaw;
    streetGroup.add(car);
  }

  // Twin-arc silver LED streetlamps (left waterfront & far right sidewalk)
  const lamp1 = buildTwinArcStreetlamp(allDisposables);
  lamp1.position.set(-14.6, 0.2, 4.2);
  lamp1.rotation.y = 0.4;
  const lamp2 = buildTwinArcStreetlamp(allDisposables);
  lamp2.position.set(-16.2, 0.2, -13.2);
  lamp2.rotation.y = 0.1;
  const lamp3 = buildTwinArcStreetlamp(allDisposables);
  lamp3.position.set(13.8, 0.2, 6.2);
  lamp3.rotation.y = -0.35;
  streetGroup.add(lamp1, lamp2, lamp3);

  // Classic parked bicycle outside NANG CAFE + foreground cyclist + 2 pedestrians
  const parkedBike = buildBicycle('#4a5568', false, allDisposables);
  parkedBike.position.set(-5.35, 0.23, 5.85);
  parkedBike.rotation.y = 0.14;
  const cyclist = buildBicycle('#334155', true, allDisposables);
  cyclist.position.set(-3.1, 0.02, 9.85);
  cyclist.rotation.y = 0.08;
  const pedLeft = buildPedestrian('#f1ece3', allDisposables);
  pedLeft.position.set(-11.4, 0.23, 7.6);
  pedLeft.rotation.y = 1.25;
  const pedMid = buildPedestrian('#f8fafc', allDisposables);
  pedMid.position.set(3.2, 0.23, 6.85);
  pedMid.rotation.y = -1.45;
  streetGroup.add(parkedBike, cyclist, pedLeft, pedMid);

  return {
    group: root,
    heroBuilding,
    streetGroup,
    waterMesh,
    swayCrowns,
    dispose: () => {
      foliage.dispose();
      for (const g of geoDisposables) g.dispose();
      for (const d of allDisposables) d.dispose();
      for (const t of cropTexRefs) t.dispose();
    },
  };
}
