import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { ApartmentRecord, ApartmentStatus } from '@/src/entities/apartment/model/types';
import {
  buildContextCity,
  buildDragonBridge,
  buildHeroApartmentUnit,
  buildSlidingRoof,
  type ApartmentUnitRig,
} from '@/src/shared/lib/three/builders';
import { detectSoftwareWebGL } from '@/src/shared/lib/three/softwareGl';
import { createProceduralTexturePack, type ProceduralTexturePack } from '@/src/shared/lib/three/textures';
import { GRAPHICS_PRESETS, type GraphicsPresetId } from '@/src/shared/lib/graphics/presets';
import {
  buildLeAm198FacadeShell,
  buildLeAmStreetEnvironment,
  createStreetTexturePack,
  type StreetTexturePack,
} from '@/src/shared/lib/three/leAm198Street';

export type StreetCameraPreset = 'front' | 'along' | 'overview';

export type SceneViewMode = 'city' | 'building';
export type LightingMood = 'day' | 'golden';

export interface SceneCallbacks {
  onBuildingHoverChange?: (hovered: boolean) => void;
  onBuildingClick?: () => void;
  onApartmentHover?: (apartmentId: string | null) => void;
  onApartmentSelect?: (apartmentId: string) => void;
  onContextLost?: (lost: boolean) => void;
}

export interface SceneExternalState {
  mode: SceneViewMode;
  activeFloor: number | 'all';
  selectedApartmentId: string | null;
  roofForcedOpen: boolean;
  lightingMood: LightingMood;
  filterStatus: ApartmentStatus | 'all';
}

const FLOOR_HEIGHT = 2.65;
const BUILDING_BASE_Y = 0.08;

const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function createSkyDome(): { mesh: THREE.Mesh; uniforms: { topColor: { value: THREE.Color }; horizonColor: { value: THREE.Color }; bottomColor: { value: THREE.Color }; sunDir: { value: THREE.Vector3 }; sunColor: { value: THREE.Color } } } {
  const uniforms = {
    topColor: { value: new THREE.Color(0x6da7dd) },
    horizonColor: { value: new THREE.Color(0xeaf1f7) },
    bottomColor: { value: new THREE.Color(0xdbe4ee) },
    sunDir: { value: new THREE.Vector3(0.55, 0.62, 0.45).normalize() },
    sunColor: { value: new THREE.Color(0xfff5db) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.5));
        float sunAmt = max(dot(normalize(vWorldDir), normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 42.0) * 0.42;
        col += sunColor * pow(sunAmt, 6.0) * 0.14;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 28, 18), mat);
  return { mesh, uniforms };
}

export class DaNangSceneEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly isSoftwareGl: boolean;
  private readonly textures: ProceduralTexturePack;
  private readonly pmremTarget: THREE.WebGLRenderTarget;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private softKeyLight: THREE.RectAreaLight | null = null;
  private riverMatRef: THREE.MeshPhysicalMaterial | null = null;
  private seaMatRef: THREE.MeshPhysicalMaterial | null = null;
  private readonly fog: THREE.FogExp2;
  private currentPreset: GraphicsPresetId = 'high';
  private readonly skyUniforms: {
    topColor: { value: THREE.Color };
    horizonColor: { value: THREE.Color };
    bottomColor: { value: THREE.Color };
    sunDir: { value: THREE.Vector3 };
    sunColor: { value: THREE.Color };
  };
  private readonly cityFacadeMat: THREE.MeshStandardMaterial;
  private readonly ledCoveMats: THREE.MeshStandardMaterial[] = [];

  private readonly floorGroups: Map<number, THREE.Group> = new Map();
  private readonly apartmentRigs: Map<string, ApartmentUnitRig> = new Map();
  private readonly buildingHitProxy: THREE.Mesh;
  private readonly roofRig: {
    root: THREE.Group;
    leftLeaf: THREE.Group;
    rightLeaf: THREE.Group;
    dispose: () => void;
  };
  private readonly heroGroup = new THREE.Group();
  private readonly exteriorShellGroup = new THREE.Group();
  private readonly exteriorShellMats: THREE.MeshStandardMaterial[] = [];
  private readonly loadedPhotoTextures: THREE.Texture[] = [];
  private streetTextures: StreetTexturePack | null = null;
  private facadeShellDispose: (() => void) | null = null;
  private streetEnvDispose: (() => void) | null = null;
  private readonly contactShadow: THREE.Mesh;
  private readonly statusByAptId: Map<string, ApartmentStatus> = new Map();
  private readonly roofBaseY = BUILDING_BASE_Y + FLOOR_HEIGHT * 5 + 0.1;

  private callbacks: SceneCallbacks;
  private state: SceneExternalState = {
    mode: 'city',
    activeFloor: 'all',
    selectedApartmentId: null,
    roofForcedOpen: false,
    lightingMood: 'day',
    filterStatus: 'all',
  };

  private isBuildingHovered = false;
  private hoveredApartmentId: string | null = null;
  private roofOpenProgress = 0;
  private explodeProgress = 0;
  private badgeOpacity = 0;

  private cameraTransitionActive = false;
  private renderBusy = false;
  private renderDirty = false;
  private frameId = 0;
  private lastTickTime = 0;
  private lastRaycastTime = 0;
  private disposed = false;

  private pointerDownPos = { x: 0, y: 0 };
  private readonly resizeObserver: ResizeObserver;

  private readonly boundPointerMove: (e: PointerEvent) => void;
  private readonly boundPointerDown: (e: PointerEvent) => void;
  private readonly boundPointerUp: (e: PointerEvent) => void;
  private readonly boundPointerLeave: () => void;
  private readonly boundContextLost: (e: Event) => void;
  private readonly boundContextRestored: () => void;

  constructor(container: HTMLElement, apartments: ApartmentRecord[], callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xeaf1f7);
    this.fog = new THREE.FogExp2(0xeaf1f7, 0.0074);
    this.scene.fog = this.fog;

    // Procedural Rayleigh-inspired sky dome
    const sky = createSkyDome();
    this.skyUniforms = sky.uniforms;
    this.scene.add(sky.mesh);

    // Studio IBL environment map for brushed metals, clearcoat glass, oak lacquer & water reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremTarget = pmrem.fromScene(new RoomEnvironment(), 0.035);
    this.scene.environment = this.pmremTarget.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(41, width / height, 0.5, 320);
    this.camera.position.set(30, 24, 37);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.015;
    this.controls.minPolarAngle = 0.14;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 95;
    this.controls.target.set(0.2, 4.4, 3.8);
    this.controls.update();

    this.controls.addEventListener('change', () => this.requestRender());
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    // ArchViz 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xd6e8ff, 0x8b95a3, 0.94);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.72);
    this.keyLight.position.set(38, 52, 28);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    const d = 48;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 140;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xaad0fa, 0.62);
    this.rimLight.position.set(-34, 28, -32);
    this.scene.add(this.rimLight);

    // Architectural softbox specular light panels (GPU devices only)
    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softKey = new THREE.RectAreaLight(0xfff5e4, 2.2, 18, 12);
      softKey.position.set(16, 16, 20);
      softKey.lookAt(0, 6, 0);
      this.scene.add(softKey);
      this.softKeyLight = softKey;
    }

    this.textures = createProceduralTexturePack(this.renderer.capabilities.getMaxAnisotropy());
    this.streetTextures = createStreetTexturePack(this.renderer.capabilities.getMaxAnisotropy());

    // Build Da Nang terrain, river, sea, Dragon Bridge, and glazed city context
    this.cityFacadeMat = this.buildDaNangEnvironment();

    // Build exact Đường Lê Ấm street environment directly in front of the house
    const streetEnv = buildLeAmStreetEnvironment(this.streetTextures);
    this.streetEnvDispose = streetEnv.dispose;
    this.scene.add(streetEnv.group);

    // Soft contact shadow directly under hero building
    const shadowGeo = new THREE.PlaneGeometry(21, 17);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.set(0, 0.04, 0);
    this.scene.add(this.contactShadow);

    // Build Hero Residence — 178 Lê Am
    this.roofRig = buildSlidingRoof(this.textures);
    this.buildingHitProxy = this.buildHeroResidence(apartments);
    this.scene.add(this.heroGroup);

    this.raycaster.layers.set(1);

    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundPointerLeave = this.handlePointerLeave.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    };
    this.boundContextRestored = () => {
      this.callbacks.onContextLost?.(false);
      this.requestRender();
    };

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.boundPointerMove);
    el.addEventListener('pointerdown', this.boundPointerDown);
    el.addEventListener('pointerup', this.boundPointerUp);
    el.addEventListener('pointerleave', this.boundPointerLeave);
    el.addEventListener('webglcontextlost', this.boundContextLost);
    el.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applyTargetPreset(false);
    this.requestRender();
  }

  private buildDaNangEnvironment(): THREE.MeshStandardMaterial {
    const groundGeo = new THREE.PlaneGeometry(150, 150);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.cityGroundMap,
      roughnessMap: this.textures.cityGroundRoughnessMap,
      roughness: 0.96,
      metalness: 0.04,
      envMapIntensity: 0.9,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const apronGeo = new THREE.RingGeometry(74, 240, 48);
    apronGeo.rotateX(-Math.PI / 2);
    const apronMat = new THREE.MeshBasicMaterial({ color: 0xe3eaf2 });
    const apron = new THREE.Mesh(apronGeo, apronMat);
    apron.position.y = -0.05;
    this.scene.add(apron);

    // Curved Han River with tangent-space ripple normals & glossy clearcoat reflection
    const riverGeo = new THREE.PlaneGeometry(15, 160, 16, 48);
    riverGeo.rotateX(-Math.PI / 2);
    const pos = riverGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      const x = pos.getX(i);
      pos.setX(i, x - 17 + Math.sin(z * 0.045) * 3.5);
    }
    riverGeo.computeVertexNormals();
    const riverMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.riverMap,
      normalMap: this.textures.waterNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.09,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.65,
    });
    const river = new THREE.Mesh(riverGeo, riverMat);
    river.position.y = 0.03;
    river.receiveShadow = true;
    this.scene.add(river);
    this.riverMatRef = riverMat;

    // Coastal South China Sea (East +X My Khe side)
    const seaGeo = new THREE.PlaneGeometry(120, 220);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b8ab8,
      normalMap: this.textures.waterNormalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.11,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.6,
    });
    const sea = new THREE.Mesh(seaGeo, seaMat);
    sea.position.set(112, 0.02, 0);
    this.scene.add(sea);
    this.seaMatRef = seaMat;

    // Cast-concrete river embankment quay walls
    const quayMat = new THREE.MeshStandardMaterial({
      map: this.textures.concrete.map,
      normalMap: this.textures.concrete.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap: this.textures.concrete.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    });
    const eastQuay = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 148), quayMat);
    eastQuay.position.set(-9.2, 0.13, 0);
    eastQuay.receiveShadow = true;
    this.scene.add(eastQuay);

    // Dragon Bridge landmark with gold brushed steel & bollards
    const bridge = buildDragonBridge(-17, 0, this.textures);
    this.scene.add(bridge);

    // Surrounding Da Nang architectural massing with glazed window reflections
    const city = buildContextCity(this.textures);
    this.scene.add(city.group);
    return city.facadeMat;
  }

  private buildHeroResidence(apartments: ApartmentRecord[]): THREE.Mesh {
    const stuccoMat = new THREE.MeshStandardMaterial({
      map: this.textures.stucco.map,
      normalMap: this.textures.stucco.normalMap,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: this.textures.stucco.roughnessMap,
      roughness: 0.95,
      metalness: 0.03,
    });
    const teakMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.teak.map,
      normalMap: this.textures.teak.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: this.textures.teak.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
      clearcoat: 0.25,
      clearcoatRoughness: 0.34,
    });
    const darkMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0x2c3440,
      normalMap: this.textures.brushedMetal.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: this.textures.brushedMetal.roughnessMap,
      roughness: 0.42,
      metalness: 0.92,
      anisotropy: 0.8,
      envMapIntensity: 1.4,
    });
    const brassTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0xc99c58,
      roughness: 0.22,
      metalness: 0.95,
      anisotropy: 0.72,
    });
    const planterGreenMat = new THREE.MeshStandardMaterial({
      color: 0x387443,
      roughness: 0.82,
      metalness: 0.02,
    });
    const lobbyGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff5e6,
      emissive: 0xffd196,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.56,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.52,
    });
    const ledCoveMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xffd08a,
      emissiveIntensity: 0.42,
      roughness: 0.2,
    });
    this.ledCoveMats.push(ledCoveMat, lobbyGlassMat);

    // Podium plinth + brass reveal
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.28, 10.6), darkMetalMat);
    plinth.position.y = 0.14;
    plinth.receiveShadow = true;
    this.heroGroup.add(plinth);

    const stepDeck = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 2.3), teakMat);
    stepDeck.position.set(0, 0.18, 5.85);
    stepDeck.receiveShadow = true;
    this.heroGroup.add(stepDeck);

    // 5 interactive floor plates
    for (let f = 1; f <= 5; f++) {
      const floorGroup = new THREE.Group();
      floorGroup.position.y = BUILDING_BASE_Y + (f - 1) * FLOOR_HEIGHT;

      const slabW = f === 5 ? 11.4 : 12.6;
      const slabD = f === 5 ? 7.8 : 9.0;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(slabW, 0.24, slabD), stuccoMat);
      slab.position.y = 0.12;
      slab.castShadow = true;
      slab.receiveShadow = true;
      floorGroup.add(slab);

      // Subtle architectural brass fascia & warm LED cove strip along front slab
      const brassEdge = new THREE.Mesh(new THREE.BoxGeometry(slabW + 0.04, 0.04, 0.06), brassTrimMat);
      brassEdge.position.set(0, 0.23, slabD / 2 + 0.02);
      floorGroup.add(brassEdge);

      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(slabW - 0.8, 0.04, 0.08), ledCoveMat);
      ledStrip.position.set(0, 0.02, slabD / 2 - 0.08);
      floorGroup.add(ledStrip);

      // Corner structural columns
      const colGeo = new THREE.BoxGeometry(0.44, FLOOR_HEIGHT - 0.1, 0.44);
      const colOffsets: Array<[number, number]> = [
        [-slabW / 2 + 0.26, -slabD / 2 + 0.26],
        [slabW / 2 - 0.26, -slabD / 2 + 0.26],
        [-slabW / 2 + 0.26, slabD / 2 - 0.26],
        [slabW / 2 - 0.26, slabD / 2 - 0.26],
      ];
      for (const [cx, cz] of colOffsets) {
        const col = new THREE.Mesh(colGeo, stuccoMat);
        col.position.set(cx, FLOOR_HEIGHT / 2 + 0.12, cz);
        col.castShadow = true;
        col.receiveShadow = true;
        floorGroup.add(col);
      }

      // Vertical oiled teak louver screens + lush planters on floors 2..4
      if (f >= 2 && f <= 4) {
        const louverGeo = new THREE.BoxGeometry(0.14, FLOOR_HEIGHT - 0.35, 0.28);
        for (let lx = -5.0; lx <= -3.4; lx += 0.38) {
          const lvr = new THREE.Mesh(louverGeo, teakMat);
          lvr.position.set(lx, FLOOR_HEIGHT / 2 + 0.14, slabD / 2 + 0.08);
          lvr.castShadow = true;
          floorGroup.add(lvr);
        }
        for (let lx = 3.6; lx <= 5.2; lx += 0.38) {
          const lvr = new THREE.Mesh(louverGeo, teakMat);
          lvr.position.set(lx, FLOOR_HEIGHT / 2 + 0.14, slabD / 2 + 0.08);
          lvr.castShadow = true;
          floorGroup.add(lvr);
        }
        const planter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 0.52), planterGreenMat);
        planter.position.set(0, 0.58, slabD / 2 + 0.12);
        floorGroup.add(planter);
      }

      // Ground Floor Lobby Cafe with warm interior glow
      if (f === 1) {
        const lobbyBox = new THREE.Mesh(new THREE.BoxGeometry(4.2, FLOOR_HEIGHT - 0.45, 5.2), lobbyGlassMat);
        lobbyBox.position.set(-3.4, FLOOR_HEIGHT / 2, 1.3);
        floorGroup.add(lobbyBox);

        const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 1.3), teakMat);
        canopy.position.set(-3.4, FLOOR_HEIGHT - 0.2, 4.9);
        canopy.castShadow = true;
        floorGroup.add(canopy);
      }

      const unitsOnFloor = apartments.filter((a) => a.floor === f);
      for (const apt of unitsOnFloor) {
        const rig = buildHeroApartmentUnit(apt, this.textures, FLOOR_HEIGHT);
        floorGroup.add(rig.group);
        this.apartmentRigs.set(apt.id, rig);
        this.statusByAptId.set(apt.id, apt.status);
      }

      this.floorGroups.set(f, floorGroup);
      this.heroGroup.add(floorGroup);
    }

    this.roofRig.root.position.set(0, this.roofBaseY, 0);
    this.heroGroup.add(this.roofRig.root);

    // Photorealistic generated elevation assets wrapped cleanly on the closed building shell
    this.applyPhotorealisticBuildingAssets();

    const proxyGeo = new THREE.BoxGeometry(13.6, FLOOR_HEIGHT * 5 + 1.4, 10.0);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(0, (FLOOR_HEIGHT * 5 + 1.4) / 2, 0);
    proxy.layers.set(1);
    proxy.userData = { pickType: 'building' };
    this.heroGroup.add(proxy);

    return proxy;
  }

  private applyPhotorealisticBuildingAssets(): void {
    if (!this.streetTextures) return;
    // Mount real 3D 198 Lê Ấm townhouse facade shell matching both Street View screenshots
    const facadeShell = buildLeAm198FacadeShell(this.streetTextures);
    this.facadeShellDispose = facadeShell.dispose;
    this.exteriorShellMats.push(...facadeShell.materials);
    this.exteriorShellGroup.add(facadeShell.group);
    this.heroGroup.add(this.exteriorShellGroup);
  }

  public updateCallbacks(callbacks: SceneCallbacks): void {
    this.callbacks = callbacks;
  }

  public updateState(next: SceneExternalState): void {
    const modeChanged = next.mode !== this.state.mode;
    const floorChanged = next.activeFloor !== this.state.activeFloor;
    const moodChanged = next.lightingMood !== this.state.lightingMood;
    this.state = next;

    if (moodChanged) {
      this.applyLightingMood(next.lightingMood);
    }
    if (modeChanged || floorChanged) {
      this.applyTargetPreset(true);
    }
    this.syncApartmentVisuals();
    this.requestRender();
  }

  public updateApartments(apartments: ApartmentRecord[]): void {
    for (const apt of apartments) {
      const prevStatus = this.statusByAptId.get(apt.id);
      if (prevStatus !== apt.status) {
        this.statusByAptId.set(apt.id, apt.status);
        const rig = this.apartmentRigs.get(apt.id);
        rig?.setStatus(apt.status);
      }
    }
    this.syncApartmentVisuals();
    this.requestRender();
  }

  public resetCamera(): void {
    this.applyTargetPreset(true);
    this.requestRender();
  }

  public focusStreetView(preset: StreetCameraPreset): void {
    if (preset === 'front') {
      // Exact Google Street View straight-on shot of 198 Lê Ấm (Screenshot 1)
      _targetCamPos.set(-0.4, 3.3, 18.8);
      _targetLook.set(0.0, 4.7, 4.2);
    } else if (preset === 'along') {
      // Exact Google Street View angle looking north down Đường Lê Ấm (Screenshot 2)
      _targetCamPos.set(-6.8, 3.1, 15.6);
      _targetLook.set(16.5, 3.6, 8.4);
    } else {
      // Elevated 3/4 establishing shot showing 198 Lê Ấm + street + Da Nang
      _targetCamPos.set(-14, 14, 28);
      _targetLook.set(3.5, 3.6, 6.0);
    }
    this.cameraTransitionActive = true;
    this.requestRender();
  }

  public applyGraphicsPreset(presetId?: GraphicsPresetId): void {
    const safePreset: GraphicsPresetId = presetId && GRAPHICS_PRESETS[presetId] ? presetId : 'high';
    this.currentPreset = safePreset;
    const cfg = GRAPHICS_PRESETS[safePreset];
    const effectiveDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, cfg.pixelRatioCap);
    this.renderer.setPixelRatio(effectiveDpr);

    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.renderer.setSize(width, height);

    const allowShadows = !this.isSoftwareGl && cfg.shadows;
    this.renderer.shadowMap.enabled = allowShadows;
    this.keyLight.castShadow = allowShadows;
    if (allowShadows) {
      const targetSize = cfg.shadowMapSize;
      if (this.keyLight.shadow.mapSize.x !== targetSize) {
        this.keyLight.shadow.mapSize.set(targetSize, targetSize);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
      this.renderer.shadowMap.needsUpdate = true;
    }

    if (this.softKeyLight) {
      this.softKeyLight.visible = !this.isSoftwareGl && cfg.softboxes;
    }

    this.scene.fog = cfg.fogEnabled ? this.fog : null;

    if (this.riverMatRef) {
      this.riverMatRef.normalScale.set(cfg.waterNormalScale, cfg.waterNormalScale);
      this.riverMatRef.envMapIntensity = 1.45 * cfg.envMapIntensityScale;
    }
    if (this.seaMatRef) {
      const seaScale = cfg.waterNormalScale * 0.72;
      this.seaMatRef.normalScale.set(seaScale, seaScale);
      this.seaMatRef.envMapIntensity = 1.4 * cfg.envMapIntensityScale;
    }

    const baseExposure = this.state.lightingMood === 'golden' ? 1.02 : 1.08;
    this.renderer.toneMappingExposure = baseExposure + cfg.exposureOffset;

    const maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), cfg.anisotropyCap);
    const mapsToTune = [
      this.textures.stucco.map,
      this.textures.teak.map,
      this.textures.oak.map,
      this.textures.terrazzo.map,
      this.textures.concrete.map,
      this.textures.cityGroundMap,
      this.textures.cityFacadeMap,
      this.textures.riverMap,
    ];
    for (const tex of mapsToTune) {
      if (tex.anisotropy !== maxAniso) {
        tex.anisotropy = maxAniso;
        tex.needsUpdate = true;
      }
    }

    this.requestRender();
  }

  private applyLightingMood(mood: LightingMood): void {
    if (mood === 'golden') {
      const skyHorizon = 0xf0cbb0;
      this.scene.background = new THREE.Color(skyHorizon);
      this.fog.color.setHex(skyHorizon);
      this.skyUniforms.topColor.value.setHex(0x2e456e);
      this.skyUniforms.horizonColor.value.setHex(skyHorizon);
      this.skyUniforms.bottomColor.value.setHex(0xcab09c);
      this.skyUniforms.sunDir.value.set(-0.72, 0.24, 0.56).normalize();
      this.skyUniforms.sunColor.value.setHex(0xffb469);

      this.keyLight.color.setHex(0xffc380);
      this.keyLight.intensity = 1.95;
      this.keyLight.position.set(-42, 24, 30);
      this.hemiLight.color.setHex(0xfde68a);
      this.hemiLight.groundColor.setHex(0x475569);
      this.hemiLight.intensity = 0.72;
      this.rimLight.color.setHex(0x7ca6e8);
      this.rimLight.intensity = 0.72;
      this.cityFacadeMat.emissiveIntensity = 0.85;
      this.ledCoveMats.forEach((m) => {
        m.emissiveIntensity = 1.15;
      });
      this.renderer.toneMappingExposure = 1.02 + GRAPHICS_PRESETS[this.currentPreset].exposureOffset;
    } else {
      const skyHorizon = 0xeaf1f7;
      this.scene.background = new THREE.Color(skyHorizon);
      this.fog.color.setHex(skyHorizon);
      this.skyUniforms.topColor.value.setHex(0x6da7dd);
      this.skyUniforms.horizonColor.value.setHex(skyHorizon);
      this.skyUniforms.bottomColor.value.setHex(0xdbe4ee);
      this.skyUniforms.sunDir.value.set(0.55, 0.62, 0.45).normalize();
      this.skyUniforms.sunColor.value.setHex(0xfff5db);

      this.keyLight.color.setHex(0xfff1d6);
      this.keyLight.intensity = 1.72;
      this.keyLight.position.set(38, 52, 28);
      this.hemiLight.color.setHex(0xd6e8ff);
      this.hemiLight.groundColor.setHex(0x8b95a3);
      this.hemiLight.intensity = 0.94;
      this.rimLight.color.setHex(0xaad0fa);
      this.rimLight.intensity = 0.62;
      this.cityFacadeMat.emissiveIntensity = 0.08;
      this.ledCoveMats.forEach((m) => {
        m.emissiveIntensity = 0.35;
      });
      this.renderer.toneMappingExposure = 1.08 + GRAPHICS_PRESETS[this.currentPreset].exposureOffset;
    }
  }

  private applyTargetPreset(animate: boolean): void {
    if (this.state.mode === 'city') {
      // Street-front 3/4 establishing shot featuring 198 Lê Ấm & Đường Lê Ấm
      _targetCamPos.set(-4.2, 4.8, 22.4);
      _targetLook.set(1.6, 4.4, 5.2);
    } else if (this.state.activeFloor === 'all') {
      _targetCamPos.set(20, 21, 27);
      _targetLook.set(0, 10.2, 0);
    } else {
      const f = this.state.activeFloor;
      const focusY = BUILDING_BASE_Y + (f - 1) * (FLOOR_HEIGHT + 2.3) + 1.2;
      _targetCamPos.set(14.5, focusY + 11.5, 19.5);
      _targetLook.set(0, focusY, 0);
    }

    if (!animate) {
      this.camera.position.copy(_targetCamPos);
      this.controls.target.copy(_targetLook);
      this.controls.update();
      this.cameraTransitionActive = false;
    } else {
      this.cameraTransitionActive = true;
    }
  }

  private syncApartmentVisuals(): void {
    for (const [id, rig] of this.apartmentRigs.entries()) {
      const status = this.statusByAptId.get(id) ?? 'available';
      const matchesFilter = this.state.filterStatus === 'all' || status === this.state.filterStatus;
      const isSelected = this.state.selectedApartmentId === id;
      const isHovered = this.hoveredApartmentId === id;

      rig.highlightFrameMat.opacity = isSelected ? 0.42 : isHovered ? 0.25 : 0;
      rig.highlightFrameMat.color.setHex(isSelected ? 0x0f52ba : 0x2563eb);
      rig.statusRimMat.emissiveIntensity = isSelected ? 0.55 : isHovered ? 0.38 : matchesFilter ? 0.2 : 0.02;
    }
  }

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove(e: PointerEvent): void {
    const now = performance.now();
    if (now - this.lastRaycastTime < 45) return;
    this.lastRaycastTime = now;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(_pointer, this.camera);

    if (this.state.mode === 'city') {
      const hits = this.raycaster.intersectObject(this.buildingHitProxy, false);
      const hit = hits.length > 0;
      if (hit !== this.isBuildingHovered) {
        this.isBuildingHovered = hit;
        this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        this.callbacks.onBuildingHoverChange?.(hit);
        this.requestRender();
      }
      return;
    }

    const proxies: THREE.Object3D[] = [];
    for (const rig of this.apartmentRigs.values()) {
      if (this.state.activeFloor === 'all' || rig.floor === this.state.activeFloor) {
        proxies.push(rig.hitProxy);
      }
    }
    const hits = this.raycaster.intersectObjects(proxies, false);
    const nextHover = hits.length > 0 ? String(hits[0].object.userData.apartmentId) : null;
    if (nextHover !== this.hoveredApartmentId) {
      this.hoveredApartmentId = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.syncApartmentVisuals();
      this.callbacks.onApartmentHover?.(nextHover);
      this.requestRender();
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  private handlePointerUp(e: PointerEvent): void {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(_pointer, this.camera);

    if (this.state.mode === 'city') {
      const hits = this.raycaster.intersectObject(this.buildingHitProxy, false);
      if (hits.length > 0) {
        this.callbacks.onBuildingClick?.();
      }
      return;
    }

    const proxies: THREE.Object3D[] = [];
    for (const rig of this.apartmentRigs.values()) {
      if (this.state.activeFloor === 'all' || rig.floor === this.state.activeFloor) {
        proxies.push(rig.hitProxy);
      }
    }
    const hits = this.raycaster.intersectObjects(proxies, false);
    if (hits.length > 0) {
      const id = String(hits[0].object.userData.apartmentId);
      this.callbacks.onApartmentSelect?.(id);
    }
  }

  private handlePointerLeave(): void {
    if (this.isBuildingHovered) {
      this.isBuildingHovered = false;
      this.callbacks.onBuildingHoverChange?.(false);
      this.requestRender();
    }
    if (this.hoveredApartmentId !== null) {
      this.hoveredApartmentId = null;
      this.syncApartmentVisuals();
      this.callbacks.onApartmentHover?.(null);
      this.requestRender();
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (sync) gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 65);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = window.requestAnimationFrame(() => {
      this.renderDirty = false;
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, this.lastTickTime > 0 ? (now - this.lastTickTime) / 1000 : 0.016);
      this.lastTickTime = now;

      const stillAnimating = this.stepAnimations(dt);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || stillAnimating) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  private stepAnimations(dt: number): boolean {
    let active = false;

    const roofTarget =
      this.state.mode === 'building' || this.isBuildingHovered || this.state.roofForcedOpen ? 1 : 0;
    const prevRoof = this.roofOpenProgress;
    this.roofOpenProgress = THREE.MathUtils.damp(this.roofOpenProgress, roofTarget, 6.2, dt);
    if (Math.abs(this.roofOpenProgress - roofTarget) < 0.004) {
      this.roofOpenProgress = roofTarget;
    } else {
      active = true;
    }
    if (this.roofOpenProgress !== prevRoof) {
      const slideDist = this.roofOpenProgress * 6.8;
      this.roofRig.leftLeaf.position.x = -slideDist;
      this.roofRig.rightLeaf.position.x = slideDist;
    }

    const explodeTarget = this.state.mode === 'building' ? 1 : 0;
    this.explodeProgress = THREE.MathUtils.damp(this.explodeProgress, explodeTarget, 5.4, dt);
    if (Math.abs(this.explodeProgress - explodeTarget) < 0.004) {
      this.explodeProgress = explodeTarget;
    } else {
      active = true;
    }

    for (let f = 1; f <= 5; f++) {
      const group = this.floorGroups.get(f);
      if (!group) continue;
      let targetY = BUILDING_BASE_Y + (f - 1) * FLOOR_HEIGHT + this.explodeProgress * (f - 1) * 2.3;
      if (this.state.mode === 'building' && this.state.activeFloor !== 'all') {
        if (f > this.state.activeFloor) {
          targetY += 11.5;
          group.visible = false;
        } else {
          group.visible = true;
        }
      } else {
        group.visible = true;
      }
      group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 6.5, dt);
      if (Math.abs(group.position.y - targetY) > 0.01) active = true;
    }

    const roofY = BUILDING_BASE_Y + FLOOR_HEIGHT * 5 + this.explodeProgress * 10.6 + (this.state.mode === 'building' ? 1.2 : 0.08);
    this.roofRig.root.position.y = THREE.MathUtils.damp(this.roofRig.root.position.y, roofY, 6.0, dt);
    this.roofRig.root.visible = this.state.mode === 'city' || this.state.activeFloor === 'all';

    // Keep our 3D 198 Lê Ấm facade crisp in street/facade mode; dissolve only when roofForcedOpen or in cutaway mode
    const isBuildingMode = this.state.mode === 'building';
    const targetShellOpacity = isBuildingMode
      ? Math.max(0, 1 - this.explodeProgress * 1.45)
      : this.state.roofForcedOpen
        ? 0.16
        : 1.0;
    for (const m of this.exteriorShellMats) {
      m.opacity = targetShellOpacity;
      m.transparent = targetShellOpacity < 0.99;
      m.depthWrite = targetShellOpacity > 0.65;
    }
    this.exteriorShellGroup.visible = targetShellOpacity > 0.04;
    // Hide tall inner cutaway floors behind the 3-story exterior facade when viewing the closed house
    this.floorGroups.forEach((fg, fl) => {
      if (!isBuildingMode && targetShellOpacity > 0.72) {
        fg.visible = fl <= 3;
      }
    });
    this.roofRig.root.visible =
      isBuildingMode
        ? this.state.activeFloor === 'all'
        : this.state.roofForcedOpen;

    const badgeTarget = this.state.mode === 'building' ? 1 : 0;
    this.badgeOpacity = THREE.MathUtils.damp(this.badgeOpacity, badgeTarget, 7.0, dt);
    if (Math.abs(this.badgeOpacity - badgeTarget) < 0.01) {
      this.badgeOpacity = badgeTarget;
    } else {
      active = true;
    }

    for (const [id, rig] of this.apartmentRigs.entries()) {
      const status = this.statusByAptId.get(id) ?? 'available';
      const matchesFilter = this.state.filterStatus === 'all' || status === this.state.filterStatus;
      const showFloor = this.state.activeFloor === 'all' || rig.floor === this.state.activeFloor;
      const targetOp = showFloor ? this.badgeOpacity * (matchesFilter ? 1 : 0.28) : 0;
      rig.badgeMat.opacity = targetOp;
      rig.badgeSprite.visible = targetOp > 0.02;
    }

    if (this.cameraTransitionActive) {
      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCamPos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCamPos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCamPos.z, lambda, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _targetLook.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _targetLook.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _targetLook.z, lambda, dt);

      const posDist = this.camera.position.distanceTo(_targetCamPos);
      const lookDist = this.controls.target.distanceTo(_targetLook);
      if (posDist < 0.08 && lookDist < 0.05) {
        this.cameraTransitionActive = false;
      } else {
        active = true;
      }
    }

    return active;
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.boundPointerMove);
    el.removeEventListener('pointerdown', this.boundPointerDown);
    el.removeEventListener('pointerup', this.boundPointerUp);
    el.removeEventListener('pointerleave', this.boundPointerLeave);
    el.removeEventListener('webglcontextlost', this.boundContextLost);
    el.removeEventListener('webglcontextrestored', this.boundContextRestored);

    this.controls.dispose();
    this.apartmentRigs.forEach((rig) => rig.dispose());
    this.roofRig.dispose();
    this.facadeShellDispose?.();
    this.streetEnvDispose?.();
    this.streetTextures?.dispose();
    this.textures.dispose();
    this.loadedPhotoTextures.forEach((t) => t.dispose());
    this.pmremTarget.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (el.parentElement === this.container) {
      this.container.removeChild(el);
    }
  }
}
