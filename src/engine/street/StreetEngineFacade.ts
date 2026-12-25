/**
 * @module engine/street/StreetEngineFacade
 * @layer Game & World Engine (3D Street & GPU Resource Lifecycle)
 * @responsibility Единый фасад игрового 3D-движка улицы (Three.js) и утилиты
 * корректного освобождения GPU-памяти (геометрии, материалы, текстуры) при смене сцены.
 */

import * as THREE from 'three';

export {
  createStreetTexturePack,
  buildLeAm198FacadeShell,
  buildLeAmStreetEnvironment,
} from '@/src/shared/lib/three/leAm198Street';
export { buildAvatar3D } from '@/src/shared/lib/three/buildAvatar3D';
export { createBareHumanoid } from '@/src/shared/lib/three/humanoidModel';
export { buildHouseThemeDecorations } from '@/src/shared/lib/three/houseThemes';
export {
  computeTimeOfDay,
  createDynamicSkyDome,
  getPhaseFromHour,
} from '@/src/shared/lib/three/timeOfDay';
export { detectSoftwareWebGL } from '@/src/shared/lib/three/softwareGl';

/**
 * Безопасно освобождает всю GPU-память поддерева Three.js (BufferGeometry, Material и Texture maps).
 * Предотвращает утечки WebGL-контекста при переходе Карта <-> Улица 3D <-> Интерьеры 3D.
 */
export function disposeThreeSubtree(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry && !disposedGeometries.has(mesh.geometry)) {
      disposedGeometries.add(mesh.geometry);
      mesh.geometry.dispose();
    }

    const matProp = mesh.material;
    const materials = Array.isArray(matProp) ? matProp : matProp ? [matProp] : [];
    for (const mat of materials) {
      if (!mat || disposedMaterials.has(mat)) continue;
      disposedMaterials.add(mat);

      for (const value of Object.values(mat)) {
        if (value instanceof THREE.Texture && !disposedTextures.has(value)) {
          disposedTextures.add(value);
          value.dispose();
        }
      }
      mat.dispose();
    }
  });
}
