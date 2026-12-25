import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type AssetSlotId = 'hero-house' | 'garage' | 'neighbor-right' | 'street-vehicle';

export type AssetPackMode = 'full-pack' | 'maps-override';

export interface AssetPackMaps {
  albedo?: string;
  normal?: string;
  roughness?: string;
  metalness?: string;
  ao?: string;
}

export interface AssetPackManifest {
  id: string;
  name: string;
  slot: AssetSlotId;
  mode: AssetPackMode;
  modelUrl?: string;
  maps?: AssetPackMaps;
  scale?: number;
  rotationY?: number;
  offsetY?: number;
  source: 'folder-scan' | 'local-upload';
  /** Object URLs created from local folder selection so we can revoke them on dispose */
  objectUrls?: string[];
}

export interface SlotFootprint {
  slot: AssetSlotId;
  label: { ru: string; en: string; vi: string };
  position: [number, number, number];
  targetWidth: number;
  targetDepth: number;
  targetHeight: number;
  defaultYaw: number;
}

export const ASSET_SLOT_FOOTPRINTS: Record<AssetSlotId, SlotFootprint> = {
  'hero-house': {
    slot: 'hero-house',
    label: { ru: 'Дом 198 Lê Ấm', en: 'House 198 Lê Ấm', vi: 'Nhà 198 Lê Ấm' },
    position: [-0.05, 0, 0.05],
    targetWidth: 12.5,
    targetDepth: 9.8,
    targetHeight: 10.6,
    defaultYaw: 0,
  },
  garage: {
    slot: 'garage',
    label: { ru: 'Гараж напротив', en: 'Opposite Garage', vi: 'Gara đối diện' },
    position: [-2.25, 0, 22.8],
    targetWidth: 6.2,
    targetDepth: 5.4,
    targetHeight: 3.4,
    defaultYaw: Math.PI,
  },
  'neighbor-right': {
    slot: 'neighbor-right',
    label: { ru: 'Соседний дом (+X)', en: 'Right Neighbor', vi: 'Nhà liền kề (+X)' },
    position: [9.1, 0, 0.4],
    targetWidth: 5.6,
    targetDepth: 8.8,
    targetHeight: 7.4,
    defaultYaw: 0,
  },
  'street-vehicle': {
    slot: 'street-vehicle',
    label: { ru: 'Автомобиль у дома', en: 'Street Vehicle', vi: 'Ô tô ven đường' },
    position: [18.5, 0.008, 10.65],
    targetWidth: 2.0,
    targetDepth: 4.5,
    targetHeight: 1.55,
    defaultYaw: 0,
  },
};

export interface LoadedAssetPackHandle {
  packId: string;
  slot: AssetSlotId;
  mode: AssetPackMode;
  group?: THREE.Group;
  resolvedMaps?: Partial<Record<keyof AssetPackMaps, THREE.Texture>>;
  textures: THREE.Texture[];
  dispose: () => void;
}

/**
 * Automatic build-time folder scanner using Vite `import.meta.glob`.
 * Drop any Blender/marketplace pack inside `/src/assets/packs/<pack-folder>/` using:
 *   - optional `pack.json` manifest (slot, name, scale, rotationY)
 *   - `*.glb` / `*.gltf` model file
 *   - optional PBR texture maps: `*_albedo.*` / `*_basecolor.*`, `*_normal.*`, `*_roughness.*`, `*_metalness.*`, `*_ao.*`
 */
const scannedManifestModules = import.meta.glob<Record<string, unknown>>(
  '/src/assets/packs/*/pack.json',
  { eager: true, import: 'default' },
);
const scannedModelUrls = import.meta.glob<string>(
  '/src/assets/packs/*/*.{glb,gltf}',
  { eager: true, query: '?url', import: 'default' },
);
const scannedTextureUrls = import.meta.glob<string>(
  '/src/assets/packs/*/*.{png,jpg,jpeg,webp}',
  { eager: true, query: '?url', import: 'default' },
);

function inferSlotFromName(folderOrFile: string): AssetSlotId {
  const lower = folderOrFile.toLowerCase();
  if (lower.includes('garage') || lower.includes('гараж')) return 'garage';
  if (lower.includes('neighbor') || lower.includes('сосед')) return 'neighbor-right';
  if (lower.includes('car') || lower.includes('vehicle') || lower.includes('auto') || lower.includes('транспорт')) {
    return 'street-vehicle';
  }
  return 'hero-house';
}

function classifyTextureMapKey(fileName: string): keyof AssetPackMaps | null {
  const lower = fileName.toLowerCase();
  if (lower.includes('normal') || lower.includes('nrm') || lower.includes('bump')) return 'normal';
  if (lower.includes('rough') || lower.includes('rgh')) return 'roughness';
  if (lower.includes('metal') || lower.includes('mtl')) return 'metalness';
  if (lower.includes('ao') || lower.includes('occlusion')) return 'ao';
  if (
    lower.includes('albedo') ||
    lower.includes('basecolor') ||
    lower.includes('base_color') ||
    lower.includes('diffuse') ||
    lower.includes('color')
  ) {
    return 'albedo';
  }
  return 'albedo';
}

function extractPackFolderName(path: string): string {
  const parts = path.split('/').filter(Boolean);
  const packsIdx = parts.indexOf('packs');
  if (packsIdx >= 0 && parts[packsIdx + 1]) return parts[packsIdx + 1];
  return parts[parts.length - 2] ?? 'custom-pack';
}

/**
 * Discovers all asset packs placed in `/src/assets/packs/<folder>/`.
 */
export function scanFolderAssetPacks(): AssetPackManifest[] {
  const byFolder = new Map<string, AssetPackManifest>();

  const ensurePack = (folder: string): AssetPackManifest => {
    let pack = byFolder.get(folder);
    if (!pack) {
      pack = {
        id: `folder:${folder}`,
        name: folder.replace(/[-_]+/g, ' '),
        slot: inferSlotFromName(folder),
        mode: 'maps-override',
        maps: {},
        source: 'folder-scan',
      };
      byFolder.set(folder, pack);
    }
    return pack;
  };

  for (const [path, raw] of Object.entries(scannedManifestModules)) {
    const folder = extractPackFolderName(path);
    const pack = ensurePack(folder);
    if (typeof raw?.name === 'string' && raw.name.trim()) pack.name = raw.name.trim();
    if (
      raw?.slot === 'hero-house' ||
      raw?.slot === 'garage' ||
      raw?.slot === 'neighbor-right' ||
      raw?.slot === 'street-vehicle'
    ) {
      pack.slot = raw.slot;
    }
    if (typeof raw?.scale === 'number' && Number.isFinite(raw.scale)) pack.scale = raw.scale;
    if (typeof raw?.rotationY === 'number' && Number.isFinite(raw.rotationY)) pack.rotationY = raw.rotationY;
    if (typeof raw?.offsetY === 'number' && Number.isFinite(raw.offsetY)) pack.offsetY = raw.offsetY;
  }

  for (const [path, url] of Object.entries(scannedModelUrls)) {
    const folder = extractPackFolderName(path);
    const pack = ensurePack(folder);
    pack.modelUrl = url;
    pack.mode = 'full-pack';
  }

  for (const [path, url] of Object.entries(scannedTextureUrls)) {
    const folder = extractPackFolderName(path);
    const fileName = path.split('/').pop() ?? '';
    const key = classifyTextureMapKey(fileName);
    if (!key) continue;
    const pack = ensurePack(folder);
    pack.maps = pack.maps ?? {};
    if (!pack.maps[key]) {
      pack.maps[key] = url;
    }
  }

  return Array.from(byFolder.values()).filter(
    (p) => Boolean(p.modelUrl) || Boolean(p.maps && Object.keys(p.maps).length > 0),
  );
}

/**
 * Parses a user-selected local Blender/marketplace folder (`<input type="file" webkitdirectory>` or file list)
 * into a ready-to-load `AssetPackManifest` (supporting full GLB/GLTF + materials OR standalone PBR maps).
 */
export async function buildPackFromLocalFiles(
  files: FileList | File[],
  preferredSlot?: AssetSlotId,
): Promise<AssetPackManifest | null> {
  const list = Array.from(files);
  if (list.length === 0) return null;

  const firstRel = (list[0] as File & { webkitRelativePath?: string }).webkitRelativePath || list[0].name;
  const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : list[0].name.replace(/\.[^.]+$/, '');

  const objectUrls: string[] = [];
  const maps: AssetPackMaps = {};
  let modelUrl: string | undefined;
  let manifestData: Record<string, unknown> | null = null;

  for (const file of list) {
    const lower = file.name.toLowerCase();
    if (lower === 'pack.json' || lower === 'manifest.json') {
      try {
        manifestData = JSON.parse(await file.text()) as Record<string, unknown>;
      } catch {
        // ignore malformed manifest; fall back to naming convention
      }
      continue;
    }
    if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
      const url = URL.createObjectURL(file);
      objectUrls.push(url);
      if (!modelUrl) modelUrl = url;
      continue;
    }
    if (/\.(png|jpe?g|webp)$/i.test(lower)) {
      const key = classifyTextureMapKey(file.name);
      if (key && !maps[key]) {
        const url = URL.createObjectURL(file);
        objectUrls.push(url);
        maps[key] = url;
      }
    }
  }

  if (!modelUrl && Object.keys(maps).length === 0) {
    objectUrls.forEach((u) => URL.revokeObjectURL(u));
    return null;
  }

  const manifestSlot =
    manifestData?.slot === 'hero-house' ||
    manifestData?.slot === 'garage' ||
    manifestData?.slot === 'neighbor-right' ||
    manifestData?.slot === 'street-vehicle'
      ? manifestData.slot
      : undefined;

  return {
    id: `local:${Date.now()}-${folderName}`,
    name: typeof manifestData?.name === 'string' && manifestData.name.trim() ? manifestData.name.trim() : folderName,
    slot: preferredSlot ?? manifestSlot ?? inferSlotFromName(folderName),
    mode: modelUrl ? 'full-pack' : 'maps-override',
    modelUrl,
    maps,
    scale: typeof manifestData?.scale === 'number' ? manifestData.scale : undefined,
    rotationY: typeof manifestData?.rotationY === 'number' ? manifestData.rotationY : undefined,
    offsetY: typeof manifestData?.offsetY === 'number' ? manifestData.offsetY : undefined,
    source: 'local-upload',
    objectUrls,
  };
}

/** Disposes every geometry, material, and texture belonging to an Object3D subtree. */
export function disposeObject3DSubtree(root: THREE.Object3D): void {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  const disposedTexs = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
      if (obj.geometry && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || disposedMats.has(m)) continue;
        disposedMats.add(m);
        const rec = m as unknown as Record<string, unknown>;
        for (const val of Object.values(rec)) {
          if (val instanceof THREE.Texture && !disposedTexs.has(val)) {
            disposedTexs.add(val);
            val.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

function loadTextureAsync(
  loader: THREE.TextureLoader,
  url: string,
  isColor: boolean,
  maxAnisotropy: number,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = Math.min(maxAnisotropy, 8);
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

/**
 * Loads either a full GLB/GLTF pack (model + embedded materials + optional external PBR maps)
 * or a standalone PBR texture-map pack bound to an existing slot.
 * Throws cleanly on failure so caller can fall back strictly to Blender Clay.
 */
export async function loadAssetPackForSlot(
  pack: AssetPackManifest,
  maxAnisotropy: number,
): Promise<LoadedAssetPackHandle> {
  const texLoader = new THREE.TextureLoader();
  const loadedTextures: THREE.Texture[] = [];

  try {
    const resolvedMaps: Partial<Record<keyof AssetPackMaps, THREE.Texture>> = {};
    if (pack.maps) {
      const entries = Object.entries(pack.maps) as Array<[keyof AssetPackMaps, string | undefined]>;
      for (const [key, url] of entries) {
        if (!url) continue;
        const tex = await loadTextureAsync(texLoader, url, key === 'albedo', maxAnisotropy);
        loadedTextures.push(tex);
        resolvedMaps[key] = tex;
      }
    }

    if (pack.mode === 'full-pack' && pack.modelUrl) {
      const gltfLoader = new GLTFLoader();
      const gltf = await gltfLoader.loadAsync(pack.modelUrl);
      const root = new THREE.Group();
      root.name = `asset_pack_${pack.slot}`;

      const model = gltf.scene;
      // Ground bottom-center & auto-fit to slot footprint unless explicit scale is provided
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const fp = ASSET_SLOT_FOOTPRINTS[pack.slot];
      const maxAxis = Math.max(size.x, size.y, size.z, 0.001);
      const targetMax = Math.max(fp.targetWidth, fp.targetHeight, fp.targetDepth);
      const fitScale = pack.scale ?? targetMax / maxAxis;

      model.scale.setScalar(fitScale);
      model.position.set(
        -center.x * fitScale,
        -box.min.y * fitScale + (pack.offsetY ?? 0),
        -center.z * fitScale,
      );

      // Apply optional external PBR maps & shadows cleanly on imported meshes
      model.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            if (resolvedMaps.albedo && !m.map) m.map = resolvedMaps.albedo;
            if (resolvedMaps.normal && !m.normalMap) m.normalMap = resolvedMaps.normal;
            if (resolvedMaps.roughness && !m.roughnessMap) m.roughnessMap = resolvedMaps.roughness;
            if (resolvedMaps.metalness && !m.metalnessMap) m.metalnessMap = resolvedMaps.metalness;
            if (resolvedMaps.ao && !m.aoMap) m.aoMap = resolvedMaps.ao;
            m.needsUpdate = true;
          }
        }
      });

      root.add(model);
      root.position.set(fp.position[0], fp.position[1], fp.position[2]);
      root.rotation.y = pack.rotationY ?? fp.defaultYaw;

      return {
        packId: pack.id,
        slot: pack.slot,
        mode: 'full-pack',
        group: root,
        textures: loadedTextures,
        dispose: () => {
          disposeObject3DSubtree(root);
          loadedTextures.forEach((t) => t.dispose());
        },
      };
    }

    if (loadedTextures.length === 0) {
      throw new Error('Asset pack contains neither a valid 3D model nor PBR textures.');
    }

    return {
      packId: pack.id,
      slot: pack.slot,
      mode: 'maps-override',
      resolvedMaps,
      textures: loadedTextures,
      dispose: () => {
        loadedTextures.forEach((t) => t.dispose());
      },
    };
  } catch (err) {
    loadedTextures.forEach((t) => t.dispose());
    throw err;
  }
}

/**
 * Applies loaded PBR texture maps onto all standard materials of a base procedural slot
 * and returns a clean restore callback for switching back to Blender Clay.
 */
export function applyMapsOverrideToSlot(
  slotRoot: THREE.Object3D,
  maps: {
    albedo?: THREE.Texture;
    normal?: THREE.Texture;
    roughness?: THREE.Texture;
    metalness?: THREE.Texture;
    ao?: THREE.Texture;
  },
): () => void {
  const saved: Array<{
    mat: THREE.MeshStandardMaterial;
    map: THREE.Texture | null;
    normalMap: THREE.Texture | null;
    roughnessMap: THREE.Texture | null;
    metalnessMap: THREE.Texture | null;
    aoMap: THREE.Texture | null;
  }> = [];

  const visited = new Set<THREE.Material>();
  slotRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!(m instanceof THREE.MeshStandardMaterial) || visited.has(m)) continue;
      visited.add(m);
      saved.push({
        mat: m,
        map: m.map,
        normalMap: m.normalMap,
        roughnessMap: m.roughnessMap,
        metalnessMap: m.metalnessMap,
        aoMap: m.aoMap,
      });
      if (maps.albedo) m.map = maps.albedo;
      if (maps.normal) m.normalMap = maps.normal;
      if (maps.roughness) m.roughnessMap = maps.roughness;
      if (maps.metalness) m.metalnessMap = maps.metalness;
      if (maps.ao) m.aoMap = maps.ao;
      m.needsUpdate = true;
    }
  });

  return () => {
    for (const s of saved) {
      s.mat.map = s.map;
      s.mat.normalMap = s.normalMap;
      s.mat.roughnessMap = s.roughnessMap;
      s.mat.metalnessMap = s.metalnessMap;
      s.mat.aoMap = s.aoMap;
      s.mat.needsUpdate = true;
    }
  };
}
