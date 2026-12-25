import * as THREE from 'three';
import {
  DEFAULT_THEME_EFFECTS,
  type AppThemeId,
  type ThemeEffectsState,
} from '@/src/app/providers/ThemeProvider';

/**
 * Generates a high-resolution illuminated signboard texture displaying the real
 * Google Street View address `198 LÊ ẤM` alongside the hexagonal HAVILAND logo mark.
 */
function createIlluminatedSignTexture(theme: AppThemeId): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Background plate tailored cleanly to each theme (high contrast, never blown out)
    if (theme === 'day') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0F1B26');
      grad.addColorStop(1, '#1A2D3E');
      ctx.fillStyle = grad;
    } else if (theme === 'night') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#120826');
      grad.addColorStop(1, '#260C3E');
      ctx.fillStyle = grad;
    } else if (theme === 'newyear') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#071F1A');
      grad.addColorStop(1, '#103129');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0C0D14');
      grad.addColorStop(1, '#181A24');
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, w, h);

    // Subtle crisp inner luminous border
    const borderColor =
      theme === 'night'
        ? '#FF42A1'
        : theme === 'newyear'
          ? '#F0DAA0'
          : theme === 'day'
            ? '#E2E8F0'
            : '#E2C98A';

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Hexagonal HAVILAND emblem on left
    const cx = 135;
    const cy = 128;
    const rad = 74;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.stroke();

    // Inner stylized "H" monogram
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 36);
    ctx.lineTo(cx - 26, cy + 36);
    ctx.moveTo(cx + 26, cy - 36);
    ctx.lineTo(cx + 26, cy + 36);
    ctx.moveTo(cx - 26, cy);
    ctx.lineTo(cx + 26, cy);
    ctx.stroke();

    // Accent diamond crest above H crossbar
    ctx.fillStyle =
      theme === 'night' ? '#FF2D95' : theme === 'newyear' ? '#D62839' : '#E2C98A';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 42);
    ctx.lineTo(cx + 15, cy - 26);
    ctx.lineTo(cx, cy - 12);
    ctx.lineTo(cx - 15, cy - 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Vertical divider
    ctx.fillStyle = borderColor;
    ctx.fillRect(245, 52, 4, 152);

    // Subtle brand eyebrow
    ctx.font = '700 32px "IBM Plex Sans", Arial, sans-serif';
    ctx.fillStyle = borderColor;
    ctx.textBaseline = 'top';
    ctx.fillText('HAVILAND  ·  RESIDENCE', 284, 52);

    // Crisp real address from Google Street View (zero shadow blur / glow halo)
    ctx.font = '800 96px "IBM Plex Sans", Arial, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.shadowBlur = 0;
    ctx.fillText('198 LÊ ẤM', 280, 98);

    // Small festive holly accent in New Year theme
    if (theme === 'newyear') {
      ctx.fillStyle = '#D62839';
      ctx.beginPath();
      ctx.arc(955, 56, 12, 0, Math.PI * 2);
      ctx.arc(976, 62, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a luminous blue Vietnamese street-number plaque matching the real
 * pilaster plaque from Google Street View (`198 LÊ ẤM`).
 */
function createGlowingPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0D47A1';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, 476, 348);

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0;
    ctx.font = '800 185px "IBM Plex Sans", Arial, sans-serif';
    ctx.fillText('198', 256, 165);
    ctx.font = '700 66px "IBM Plex Sans", Arial, sans-serif';
    ctx.fillText('LÊ ẤM', 256, 295);
    ctx.shadowBlur = 0;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a fluffy multi-tier snow-dusted Christmas tree with ornaments, warm lights & star topper. */
function buildChristmasTree(
  height: number,
  seed: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  bulbMats: THREE.MeshStandardMaterial[],
  starMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const tree = new THREE.Group();

  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4A3122', roughness: 0.92 }));
  const pineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0E4B35', roughness: 0.86, metalness: 0.02 }),
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F2F7FC', roughness: 0.78, metalness: 0.02 }),
  );
  const redBallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D62839', roughness: 0.22, metalness: 0.65 }),
  );
  const goldBallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E8C56E', roughness: 0.18, metalness: 0.82 }),
  );
  const silverBallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#DCE4EC', roughness: 0.16, metalness: 0.88 }),
  );
  const potMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7C1D25', roughness: 0.55, metalness: 0.1 }),
  );

  // Decorative planter tub base (flush on y=0)
  const potH = height * 0.11;
  const pot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(height * 0.115, height * 0.095, potH, 14)),
    potMat,
  );
  pot.position.y = potH / 2;
  pot.castShadow = true;
  pot.receiveShadow = true;
  tree.add(pot);

  // Snow ring inside pot
  const potSnow = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(height * 0.11, height * 0.11, 0.06, 14)),
    snowMat,
  );
  potSnow.position.y = potH + 0.01;
  tree.add(potSnow);

  // Trunk
  const trunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(height * 0.032, height * 0.048, height * 0.28, 10)),
    trunkMat,
  );
  trunk.position.y = potH + height * 0.1;
  trunk.castShadow = true;
  tree.add(trunk);

  // 5 layered pine tiers + snow caps + ornaments + glowing garland bulbs
  const tiers = 5;
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
  const ballGeo = trackGeo(new THREE.SphereGeometry(0.078, 10, 10));
  const ornamentMats = [redBallMat, goldBallMat, silverBallMat];

  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const tierR = height * (0.34 * (1 - t * 0.68));
    const tierH = height * (0.30 * (1 - t * 0.34));
    const tierY = potH + height * 0.18 + i * height * 0.155;

    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(tierR, tierH, 14)), pineMat);
    cone.position.y = tierY + tierH * 0.36;
    cone.rotation.y = seed + i * 0.65;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);

    // Subtle snow frosting cap resting right on upper slopes of each pine tier
    const cap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(tierR * 0.86, tierH * 0.36, 14)),
      snowMat,
    );
    cap.position.y = tierY + tierH * 0.68;
    cap.rotation.y = cone.rotation.y;
    tree.add(cap);

    // Ornaments & warm glowing lights around tier skirt
    const count = Math.max(5, Math.round(12 - i * 2));
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2 + i * 0.45 + seed;
      const rr = tierR * 0.88;
      const by = tierY + tierH * 0.06;

      if (k % 2 === 0) {
        const orn = new THREE.Mesh(ballGeo, ornamentMats[(k + i) % ornamentMats.length]);
        orn.position.set(Math.cos(ang) * rr, by, Math.sin(ang) * rr);
        tree.add(orn);
      } else {
        const bm = bulbMats[(k + i) % bulbMats.length];
        const bulb = new THREE.Mesh(bulbGeo, bm);
        bulb.position.set(Math.cos(ang) * (rr + 0.03), by + 0.08, Math.sin(ang) * (rr + 0.03));
        tree.add(bulb);
      }
    }
  }

  // Glowing golden star topper
  const topY = potH + height * 0.18 + tiers * height * 0.155 + height * 0.07;
  const starGeo = trackGeo(new THREE.OctahedronGeometry(height * 0.062, 0));
  const star = new THREE.Mesh(starGeo, starMat);
  star.position.y = topY;
  star.scale.set(1.0, 1.35, 0.42);
  tree.add(star);

  const starCross = new THREE.Mesh(starGeo, starMat);
  starCross.position.y = topY;
  starCross.rotation.z = Math.PI / 4;
  starCross.scale.set(0.85, 0.85, 0.4);
  tree.add(starCross);

  return tree;
}

export interface HouseThemeDecorOptions {
  signageVisible?: boolean;
  plantsVisible?: boolean;
  lightingVisible?: boolean;
}

export interface HouseThemeDecorHandle {
  group: THREE.Group;
  applyTheme: (
    theme: AppThemeId,
    nightFactor: number,
    elapsedSec: number,
    effects?: ThemeEffectsState,
    options?: HouseThemeDecorOptions,
  ) => void;
  update: (dt: number, elapsedSec: number) => void;
  dispose: () => void;
}

/**
 * Adds the illuminated `198 LÊ ẤM` + HAVILAND logo facade sign (plus glowing blue
 * pilaster plaque matching Google Street View) and theme-specific exterior decorations
 * (New Year snow drifts, decorated Christmas trees, twinkling string lights & 3D snowfall,
 * Premium gold facade glow, Night Vice magenta/cyan accents) onto the exact same house.
 * Every effect layer (snow, glow, signage, plants, lighting) can be toggled cleanly without
 * overexposing text, signs, or white plaster surfaces.
 */
export function buildHouseThemeDecorations(): HouseThemeDecorHandle {
  const group = new THREE.Group();
  group.name = 'house_theme_decorations';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Pre-build sign textures for all 4 themes so switching is instantaneous
  const signTextures: Record<AppThemeId, THREE.CanvasTexture> = {
    day: createIlluminatedSignTexture('day'),
    night: createIlluminatedSignTexture('night'),
    premium: createIlluminatedSignTexture('premium'),
    newyear: createIlluminatedSignTexture('newyear'),
  };
  Object.values(signTextures).forEach((t) => textures.push(t));

  const plaqueTex = createGlowingPlaqueTexture();
  textures.push(plaqueTex);

  // -------------------------------------------------------------------------
  // 1. MAIN ILLUMINATED SIGN: `HAVILAND · 198 LÊ ẤM` mounted cleanly on 2nd-floor slab fascia
  // -------------------------------------------------------------------------
  const signGroup = new THREE.Group();
  signGroup.position.set(-2.98, 3.74, 5.66);

  const signBackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#14171F', roughness: 0.38, metalness: 0.72 }),
  );
  const signRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E2C98A',
      emissive: '#E2C98A',
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.8,
    }),
  );
  const signFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTextures.premium,
      emissive: '#FFE5A8',
      emissiveMap: signTextures.premium,
      emissiveIntensity: 0.72,
      roughness: 0.36,
      metalness: 0.08,
    }),
  );

  const signFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.48, 1.16, 0.16)), signBackMat);
  signFrame.castShadow = true;
  const signRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.56, 1.24, 0.08)), signRimMat);
  signRim.position.z = -0.02;
  const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.32, 1.04)), signFaceMat);
  signFace.position.z = 0.086;

  // Steel mounting brackets connecting back of sign flush to slab
  const bracketGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.2));
  for (const bx of [-1.6, 0, 1.6]) {
    const br = new THREE.Mesh(bracketGeo, signBackMat);
    br.position.set(bx, 0, -0.14);
    signGroup.add(br);
  }

  // Gentle balanced glow cast onto the facade below the sign (strictly capped to avoid white wall washout)
  const signGlowLight = new THREE.PointLight('#FFE5A8', 0, 9.5, 1.8);
  signGlowLight.position.set(0, -0.15, 1.15);

  signGroup.add(signRim, signFrame, signFace, signGlowLight);
  group.add(signGroup);

  // -------------------------------------------------------------------------
  // 2. GLOWING LEFT PILASTER ADDRESS PLAQUE (`198 LÊ ẤM` exact real position!)
  // -------------------------------------------------------------------------
  const plaqueFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      emissive: '#93C5FD',
      emissiveMap: plaqueTex,
      emissiveIntensity: 0.65,
      roughness: 0.32,
    }),
  );
  const glowingPlaque = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.49, 0.37, 0.065)),
    plaqueFaceMat,
  );
  glowingPlaque.position.set(-5.84, 1.98, 5.125);
  const plaqueLight = new THREE.PointLight('#60A5FA', 0, 3.6, 2.0);
  plaqueLight.position.set(-5.84, 1.98, 5.55);
  group.add(glowingPlaque, plaqueLight);

  // -------------------------------------------------------------------------
  // 3. ARCHITECTURAL ACCENT STRIPS (Night neon / Premium gold / New Year twinkle)
  // -------------------------------------------------------------------------
  const accentStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E2C98A',
      emissive: '#E2C98A',
      emissiveIntensity: 0,
      roughness: 0.25,
    }),
  );
  const accentStripLow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.2, 0.06, 0.06)),
    accentStripMat,
  );
  accentStripLow.position.set(-0.05, 3.56, 5.62);
  const accentStripMid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.4, 0.06, 0.06)),
    accentStripMat,
  );
  accentStripMid.position.set(-3.02, 6.62, 5.66);
  const accentGroup = new THREE.Group();
  accentGroup.add(accentStripLow, accentStripMid);
  group.add(accentGroup);

  // -------------------------------------------------------------------------
  // 4. NEW YEAR EXCLUSIVE SUB-GROUPS (strictly separated for independent layer toggles!)
  // -------------------------------------------------------------------------
  const newYearGroup = new THREE.Group();
  newYearGroup.name = 'newyear_decorations';
  newYearGroup.visible = false;

  const snowSurfaceGroup = new THREE.Group();
  snowSurfaceGroup.name = 'newyear_snow_surfaces';

  const festiveTreesGroup = new THREE.Group();
  festiveTreesGroup.name = 'newyear_christmas_trees';

  const garlandGroup = new THREE.Group();
  garlandGroup.name = 'newyear_garlands';

  // Soft matte snow albedo (reduced luminance prevents blown-out specular glare under bright light)
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DCE7F2',
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.45,
    }),
  );
  const snowGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D4E1EE',
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );

  // Fluffy snow blanket across sidewalks, vacant lot & road edges
  const sidewalkSnowNear = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(132, 4.35)),
    snowGroundMat,
  );
  sidewalkSnowNear.rotation.x = -Math.PI / 2;
  sidewalkSnowNear.position.set(0, 0.136, 7.18);
  sidewalkSnowNear.receiveShadow = true;

  const sidewalkSnowFar = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(132, 4.15)),
    snowGroundMat,
  );
  sidewalkSnowFar.rotation.x = -Math.PI / 2;
  sidewalkSnowFar.position.set(0, 0.136, 19.6);
  sidewalkSnowFar.receiveShadow = true;

  const roadEdgeSnowN = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(132, 1.35)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D2DFEC',
        roughness: 0.92,
        transparent: true,
        opacity: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
  );
  roadEdgeSnowN.rotation.x = -Math.PI / 2;
  roadEdgeSnowN.position.set(0, 0.015, 10.05);

  const roadEdgeSnowS = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(132, 1.35)),
    roadEdgeSnowN.material,
  );
  roadEdgeSnowS.rotation.x = -Math.PI / 2;
  roadEdgeSnowS.position.set(0, 0.015, 16.75);

  const worldSnow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(240, 240)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#CFDCE9',
        roughness: 0.94,
        transparent: true,
        opacity: 0.84,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    ),
  );
  worldSnow.rotation.x = -Math.PI / 2;
  worldSnow.position.y = 0.003;
  snowSurfaceGroup.add(worldSnow, sidewalkSnowNear, sidewalkSnowFar, roadEdgeSnowN, roadEdgeSnowS);

  // Snow caps resting cleanly on house ledges
  const snowSpecs: Array<[number, number, number, number, number, number]> = [
    [-0.05, 3.92, 5.15, 12.6, 0.14, 1.35],
    [-3.02, 7.08, 5.05, 6.65, 0.16, 1.38],
    [4.45, 2.38, 4.88, 2.85, 0.12, 0.44],
    [-2.98, 4.35, 5.66, 4.58, 0.09, 0.22],
    [-6.55, 0.56, 5.1, 0.72, 0.12, 0.62],
  ];
  for (const [sx, sy, sz, sw, sh, sd] of snowSpecs) {
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, sd)), snowMat);
    cap.position.set(sx, sy, sz);
    cap.castShadow = true;
    cap.receiveShadow = true;
    snowSurfaceGroup.add(cap);
  }

  // Lush Decorated Christmas Trees flanking 198 Lê Ấm cleanly on the sidewalk (y = 0.13)
  const bulbMats = [
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFE69C',
        emissive: '#FFCC55',
        emissiveIntensity: 0.95,
      }),
    ),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF758F',
        emissive: '#FF2D55',
        emissiveIntensity: 0.9,
      }),
    ),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8EF6E4',
        emissive: '#22D3EE',
        emissiveIntensity: 0.85,
      }),
    ),
  ];
  const starMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF4C4',
      emissive: '#F5C451',
      emissiveIntensity: 1.05,
      roughness: 0.2,
      metalness: 0.7,
    }),
  );

  const treeSpecs: Array<[number, number, number, number]> = [
    [-6.1, 6.25, 3.6, 0.3],
    [0.25, 6.15, 2.95, 1.4],
    [5.65, 6.3, 3.3, 2.7],
  ];
  const treeLights: THREE.PointLight[] = [];
  for (const [tx, tz, th, seed] of treeSpecs) {
    const t = buildChristmasTree(th, seed, trackGeo, trackMat, bulbMats, starMat);
    t.position.set(tx, 0.13, tz);
    festiveTreesGroup.add(t);

    const tl = new THREE.PointLight('#FFD27A', 0, 8.0, 1.8);
    tl.position.set(tx, 0.13 + th * 0.55, tz + 0.45);
    garlandGroup.add(tl);
    treeLights.push(tl);
  }

  // Festive hanging string lights across the 2nd-floor balcony fascia & gate lintel
  const garlandBulbGeo = trackGeo(new THREE.SphereGeometry(0.058, 8, 8));
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const gx = -6.2 + u * 12.3;
    const sag = Math.sin(u * Math.PI * 3) * 0.22;
    const bulb = new THREE.Mesh(garlandBulbGeo, bulbMats[i % bulbMats.length]);
    bulb.position.set(gx, 3.45 - Math.abs(sag), 5.65);
    garlandGroup.add(bulb);
  }
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const gx = -6.2 + u * 6.4;
    const sag = Math.sin(u * Math.PI * 2) * 0.2;
    const bulb = new THREE.Mesh(garlandBulbGeo, bulbMats[(i + 1) % bulbMats.length]);
    bulb.position.set(gx, 6.56 - Math.abs(sag), 5.69);
    garlandGroup.add(bulb);
  }

  // Animated 3D falling snow particles drifting across the whole street
  const snowCount = 520;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    const a = ((i * 1973 + 547) % 1000) / 1000;
    const b = ((i * 3571 + 911) % 1000) / 1000;
    const c = ((i * 7919 + 127) % 1000) / 1000;
    snowPositions[i * 3] = (a - 0.5) * 64;
    snowPositions[i * 3 + 1] = b * 22;
    snowPositions[i * 3 + 2] = -6 + c * 36;
    snowSpeeds[i] = 1.05 + b * 1.45;
  }
  const snowGeo = trackGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPointsMat = trackMat(
    new THREE.PointsMaterial({
      color: '#E6F0FA',
      size: 0.13,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
  );
  const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
  snowPoints.frustumCulled = false;

  newYearGroup.add(snowSurfaceGroup, festiveTreesGroup, garlandGroup, snowPoints);
  group.add(newYearGroup);

  let activeTheme: AppThemeId | null = null;
  let lastEffects: ThemeEffectsState = DEFAULT_THEME_EFFECTS;
  let lastLightingVisible = true;

  const applyTheme = (
    theme: AppThemeId,
    nightFactor: number,
    elapsedSec: number,
    effects: ThemeEffectsState = DEFAULT_THEME_EFFECTS,
    options: HouseThemeDecorOptions = {},
  ) => {
    const changed = activeTheme !== theme;
    activeTheme = theme;
    lastEffects = effects;
    const signageVisible = options.signageVisible !== false;
    const plantsVisible = options.plantsVisible !== false;
    const lightingVisible = options.lightingVisible !== false;
    lastLightingVisible = lightingVisible;

    if (changed) {
      signFaceMat.map = signTextures[theme];
      signFaceMat.emissiveMap = signTextures[theme];
      signFaceMat.needsUpdate = true;
    }

    // Glow / bloom lights & neon halos are completely disabled so surfaces and signs stay razor-sharp
    signGroup.visible = signageVisible;
    glowingPlaque.visible = signageVisible;
    accentGroup.visible = false;

    signFaceMat.emissiveIntensity = 0;
    signRimMat.emissiveIntensity = 0;
    signGlowLight.intensity = 0;
    accentStripMat.emissiveIntensity = 0;
    plaqueFaceMat.emissiveIntensity = 0;
    plaqueLight.intensity = 0;

    if (theme === 'night') {
      signRimMat.color.set('#FF2D95');
    } else if (theme === 'newyear') {
      signRimMat.color.set('#F0DAA0');
    } else if (theme === 'premium') {
      signRimMat.color.set('#E2C98A');
    } else {
      signRimMat.color.set('#CBD5E1');
    }

    // Isolated New Year layers: Snow surfaces/fall & non-glowing festive trees (glowing garlands removed)
    const isNewYear = theme === 'newyear';
    newYearGroup.visible = isNewYear;
    snowSurfaceGroup.visible = isNewYear && effects.snow;
    snowPoints.visible = isNewYear && effects.snow;
    festiveTreesGroup.visible = isNewYear && plantsVisible;
    garlandGroup.visible = false;

    for (const tl of treeLights) tl.intensity = 0;
    for (const bm of bulbMats) bm.emissiveIntensity = 0;
    starMat.emissiveIntensity = 0;
    void nightFactor;
    void elapsedSec;
    void lastLightingVisible;
  };

  const update = (dt: number, elapsedSec: number) => {
    if (activeTheme === 'newyear' && lastEffects.snow && snowPoints.visible) {
      const attr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < snowCount; i++) {
        const idx = i * 3;
        arr[idx + 1] -= snowSpeeds[i] * dt;
        arr[idx] += Math.sin(elapsedSec * 0.9 + i) * 0.32 * dt;
        if (arr[idx + 1] < 0.05) {
          arr[idx + 1] = 20.5 + (i % 4) * 0.6;
        }
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, applyTheme, update, dispose };
}
