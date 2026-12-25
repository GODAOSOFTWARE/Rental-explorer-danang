import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ApartmentRecord } from '@/src/entities/apartment/model/types';
import type { AvatarAppearance } from '@/src/shared/lib/three/buildAvatar3D';
import { buildAvatar3D, type AvatarRig } from '@/src/shared/lib/three/buildAvatar3D';
import { createProceduralTexturePack, type ProceduralTexturePack } from '@/src/shared/lib/three/textures';
import { buildDragonBridge } from '@/src/shared/lib/three/builders';
import { detectSoftwareWebGL } from '@/src/shared/lib/three/softwareGl';
import { GRAPHICS_PRESETS, type GraphicsPresetId } from '@/src/shared/lib/graphics/presets';

export type TourViewpointId = 'entrance' | 'kitchen' | 'living' | 'bedroom' | 'balcony';

interface ViewpointDef {
  pos: [number, number, number];
  yaw: number;
  pitch: number;
}

const VIEWPOINTS: Record<TourViewpointId, ViewpointDef> = {
  entrance: { pos: [-3.4, 1.62, 2.75], yaw: -0.62, pitch: -0.05 },
  kitchen: { pos: [-2.2, 1.62, -1.35], yaw: -2.25, pitch: -0.08 },
  living: { pos: [0.4, 1.62, 1.8], yaw: 0.15, pitch: -0.04 },
  bedroom: { pos: [2.8, 1.62, 1.4], yaw: 0.65, pitch: -0.05 },
  balcony: { pos: [0.2, 1.62, -3.55], yaw: Math.PI, pitch: -0.08 },
};

const EYE_HEIGHT = 1.62;
const ROOM_MIN_X = -4.2;
const ROOM_MAX_X = 4.2;
const ROOM_MIN_Z = -4.45;
const ROOM_MAX_Z = 3.25;

export class FirstPersonTourEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTexturePack;
  private readonly pmremTarget: THREE.WebGLRenderTarget;
  private readonly isSoftwareGl: boolean;
  private avatarRig: AvatarRig | null = null;

  private yaw = VIEWPOINTS.entrance.yaw;
  private pitch = VIEWPOINTS.entrance.pitch;
  private targetPos = new THREE.Vector3(...VIEWPOINTS.entrance.pos);
  private keys = new Set<string>();
  private virtualMove = { forward: 0, right: 0 };

  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private frameId = 0;
  private lastTime = 0;
  private disposed = false;
  private needsRender = true;
  private walkClock = 0;

  private readonly resizeObserver: ResizeObserver;
  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundPointerDown: (e: PointerEvent) => void;
  private readonly boundPointerMove: (e: PointerEvent) => void;
  private readonly boundPointerUp: () => void;

  constructor(
    container: HTMLElement,
    apartment: ApartmentRecord,
    graphicsPreset: GraphicsPresetId,
    avatarAppearance?: AvatarAppearance,
  ) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    const cfg = GRAPHICS_PRESETS[graphicsPreset];

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12 + cfg.exposureOffset;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, cfg.pixelRatioCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && cfg.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcce2f5);
    this.scene.fog = cfg.fogEnabled ? new THREE.FogExp2(0xd9e8f5, 0.012) : null;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.pmremTarget.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(64, width / height, 0.12, 160);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(...VIEWPOINTS.entrance.pos);
    this.applyCameraRotation();

    const maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), cfg.anisotropyCap);
    this.textures = createProceduralTexturePack(maxAniso);

    this.buildLighting(cfg.shadows, cfg.shadowMapSize);
    this.buildApartmentInterior(apartment, avatarAppearance);
    this.buildExteriorDaNangView();

    this.boundKeyDown = (e: KeyboardEvent) => {
      this.keys.add(e.code);
      this.needsRender = true;
    };
    this.boundKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };
    this.boundPointerDown = (e: PointerEvent) => {
      this.dragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    this.boundPointerMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.yaw -= dx * 0.0045;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -0.75, 0.65);
      this.applyCameraRotation();
      this.needsRender = true;
    };
    this.boundPointerUp = () => {
      this.dragging = false;
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.boundPointerDown);
    el.addEventListener('pointermove', this.boundPointerMove);
    el.addEventListener('pointerup', this.boundPointerUp);
    el.addEventListener('pointercancel', this.boundPointerUp);
    el.style.cursor = 'grab';

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.loop();
  }

  private buildLighting(shadows: boolean, shadowMapSize: number): void {
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x9b8e7b, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d8, 2.0);
    sun.position.set(-8, 12, -16);
    if (!this.isSoftwareGl && shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 45;
      const d = 10;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
    }
    this.scene.add(sun);

    const ceilingFill = new THREE.PointLight(0xffebd0, 1.65, 16, 1.4);
    ceilingFill.position.set(0, 2.75, 0.2);
    this.scene.add(ceilingFill);

    const bedroomLamp = new THREE.PointLight(0xffcb8c, 1.15, 7, 1.8);
    bedroomLamp.position.set(3.45, 1.05, -0.5);
    this.scene.add(bedroomLamp);
  }

  private buildApartmentInterior(apartment: ApartmentRecord, avatarAppearance?: AvatarAppearance): void {
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.oak.map,
      normalMap: this.textures.oak.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: this.textures.oak.roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.stucco.map,
      normalMap: this.textures.stucco.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: this.textures.stucco.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.95 });
    const teakMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.teak.map,
      normalMap: this.textures.teak.normalMap,
      roughnessMap: this.textures.teak.roughnessMap,
      roughness: 0.78,
      clearcoat: 0.22,
    });
    const terrazzoMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.terrazzo.map,
      normalMap: this.textures.terrazzo.normalMap,
      roughnessMap: this.textures.terrazzo.roughnessMap,
      roughness: 0.34,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
    const linenMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.linen.map,
      normalMap: this.textures.linen.normalMap,
      roughnessMap: this.textures.linen.roughnessMap,
      roughness: 0.96,
      sheen: 0.65,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xf8f5ef),
    });
    const metalMat = new THREE.MeshPhysicalMaterial({
      color: 0x2c3440,
      roughness: 0.32,
      metalness: 0.92,
      anisotropy: 0.7,
    });
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc99c58,
      roughness: 0.24,
      metalness: 0.95,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f2fa,
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      clearcoat: 1.0,
      ior: 1.52,
    });
    const coveMat = new THREE.MeshStandardMaterial({
      color: 0xfff8ea,
      emissive: 0xffd59c,
      emissiveIntensity: 0.95,
    });

    // Floor & ceiling
    const floor = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.2, 7.4), floorMat);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.2, 7.4), ceilingMat);
    ceiling.position.set(0, 3.05, 0);
    this.scene.add(ceiling);

    // Ceiling LED cove perimeter
    const cove = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.05, 0.08), coveMat);
    cove.position.set(0, 2.94, -2.6);
    this.scene.add(cove);

    // Perimeter walls (south back wall + west + east walls)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.0, 0.22), wallMat);
    backWall.position.set(0, 1.5, 3.6);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 7.4), wallMat);
    westWall.position.set(-4.5, 1.5, 0);
    westWall.receiveShadow = true;
    this.scene.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 7.4), wallMat);
    eastWall.position.set(4.5, 1.5, 0);
    eastWall.receiveShadow = true;
    this.scene.add(eastWall);

    // North balcony wall with wide panoramic glass sliding doors
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.0, 0.26), wallMat);
    leftPillar.position.set(-4.05, 1.5, -3.55);
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = 4.05;
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 0.26), wallMat);
    headerBeam.position.set(0, 2.78, -3.55);
    this.scene.add(leftPillar, rightPillar, headerBeam);

    // Sliding glass panels (leave open walk-through gap at center)
    const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.55, 0.06), glassMat);
    leftGlass.position.set(-2.35, 1.28, -3.55);
    const rightGlass = leftGlass.clone();
    rightGlass.position.x = 2.35;
    this.scene.add(leftGlass, rightGlass);

    const mullionGeo = new THREE.BoxGeometry(0.08, 2.6, 0.12);
    for (const mx of [-3.55, -1.1, 1.1, 3.55]) {
      const m = new THREE.Mesh(mullionGeo, metalMat);
      m.position.set(mx, 1.3, -3.55);
      this.scene.add(m);
    }

    // Balcony deck & glass railing
    const balconyFloor = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 1.85), teakMat);
    balconyFloor.position.set(0, -0.09, -4.45);
    balconyFloor.receiveShadow = true;
    this.scene.add(balconyFloor);

    const balconyGlass = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.05, 0.05), glassMat);
    balconyGlass.position.set(0, 0.56, -5.3);
    this.scene.add(balconyGlass);

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(9.05, 0.06, 0.1), brassMat);
    handrail.position.set(0, 1.12, -5.3);
    this.scene.add(handrail);

    // Kitchen zone (West)
    const kitchenBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.88, 3.2), teakMat);
    kitchenBase.position.set(-3.85, 0.44, -0.4);
    kitchenBase.castShadow = true;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 3.26), terrazzoMat);
    counter.position.set(-3.85, 0.91, -0.4);
    this.scene.add(kitchenBase, counter);

    const island = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 2.0), terrazzoMat);
    island.position.set(-2.05, 0.44, -0.2);
    island.castShadow = true;
    this.scene.add(island);

    // Brass faucet
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 10), brassMat);
    faucetStem.position.set(-3.95, 1.11, -0.3);
    this.scene.add(faucetStem);

    // Living zone (Center)
    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.025, 2.1), new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.96 }));
    rug.position.set(0.35, 0.013, 0.35);
    rug.receiveShadow = true;
    this.scene.add(rug);

    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 0.92), linenMat);
    sofaBase.position.set(0.35, 0.21, 1.45);
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.56, 0.2), linenMat);
    sofaBack.position.set(0.35, 0.65, 1.82);
    sofaBack.castShadow = true;
    this.scene.add(sofaBase, sofaBack);

    const coffeeTable = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), terrazzoMat);
    coffeeTable.position.set(0.35, 0.42, 0.2);
    coffeeTable.castShadow = true;
    const coffeeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.4, 16), teakMat);
    coffeeLeg.position.set(0.35, 0.2, 0.2);
    this.scene.add(coffeeTable, coffeeLeg);

    // Framed accent art above sofa (tinted per apartment category)
    const artAccent = apartment.category === 'penthouse' ? 0x0f52ba : apartment.category === 'studio' ? 0x2f7d65 : 0x9a6b3f;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 0.06), teakMat);
    frame.position.set(0.35, 1.85, 3.45);
    const canvasArt = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 0.78),
      new THREE.MeshStandardMaterial({ color: artAccent, roughness: 0.7 }),
    );
    canvasArt.position.set(0.35, 1.85, 3.41);
    canvasArt.rotation.y = Math.PI;
    this.scene.add(frame, canvasArt);

    // Bedroom zone (East)
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 2.8), teakMat);
    divider.position.set(1.9, 1.4, -1.5);
    this.scene.add(divider);

    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 2.2), teakMat);
    bedFrame.position.set(3.25, 0.15, 0.55);
    bedFrame.castShadow = true;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 2.08), linenMat);
    mattress.position.set(3.25, 0.42, 0.55);
    mattress.castShadow = true;
    const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.15, 0.4), new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.95 }));
    pillowL.position.set(2.85, 0.62, 1.25);
    const pillowR = pillowL.clone();
    pillowR.position.x = 3.65;
    this.scene.add(bedFrame, mattress, pillowL, pillowR);

    // Bedside lamp
    const tableSide = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), teakMat);
    tableSide.position.set(3.5, 0.23, -0.78);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.18, 0.24, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffd088, emissiveIntensity: 0.9 }),
    );
    lampShade.position.set(3.5, 0.62, -0.78);
    this.scene.add(tableSide, lampShade);

    // Entry door on south-west wall
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.2, 0.08), teakMat);
    door.position.set(-3.2, 1.1, 3.45);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.1), brassMat);
    handle.position.set(-2.85, 1.05, 3.38);
    this.scene.add(door, handle);

    // Optional created 3D character avatar standing on the balcony enjoying the view
    if (avatarAppearance) {
      this.avatarRig = buildAvatar3D(avatarAppearance);
      this.avatarRig.group.position.set(1.65, 0, -4.5);
      this.avatarRig.group.rotation.y = -0.35;
      this.scene.add(this.avatarRig.group);
    }
  }

  private buildExteriorDaNangView(): void {
    // Stylized river + distant golden Dragon Bridge silhouette outside the balcony
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 120),
      new THREE.MeshPhysicalMaterial({
        color: 0x2d7ba8,
        normalMap: this.textures.waterNormalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.1,
        metalness: 0.15,
        clearcoat: 1.0,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -10.5, -52);
    this.scene.add(water);

    const farBank = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 48),
      new THREE.MeshStandardMaterial({ color: 0xd9e1d8, roughness: 0.95 }),
    );
    farBank.rotation.x = -Math.PI / 2;
    farBank.position.set(0, -10.2, -96);
    this.scene.add(farBank);

    const bridge = buildDragonBridge(-10, -42, this.textures);
    bridge.scale.setScalar(1.2);
    bridge.position.y = -10.2;
    this.scene.add(bridge);

    // Subtle skyline blocks on opposite riverbank
    const cityMat = new THREE.MeshStandardMaterial({
      color: 0xdfe6ee,
      roughness: 0.8,
      metalness: 0.08,
    });
    for (let i = 0; i < 12; i++) {
      const h = 8 + (i % 4) * 5.5;
      const b = new THREE.Mesh(new THREE.BoxGeometry(6 + (i % 3) * 2, h, 6), cityMat);
      b.position.set(-44 + i * 8.2, -10.2 + h / 2, -84 - (i % 2) * 8);
      this.scene.add(b);
    }
  }

  public teleportTo(viewpoint: TourViewpointId): void {
    const vp = VIEWPOINTS[viewpoint];
    this.targetPos.set(...vp.pos);
    this.camera.position.set(...vp.pos);
    this.yaw = vp.yaw;
    this.pitch = vp.pitch;
    this.applyCameraRotation();
    this.needsRender = true;
  }

  public setVirtualMove(forward: number, right: number): void {
    this.virtualMove = { forward, right };
    if (forward !== 0 || right !== 0) {
      this.needsRender = true;
    }
  }

  private applyCameraRotation(): void {
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.needsRender = true;
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.frameId = window.requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    let moveF = this.virtualMove.forward;
    let moveR = this.virtualMove.right;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;

    if (moveF !== 0 || moveR !== 0) {
      const speed = 3.2 * dt;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this.targetPos.addScaledVector(forward, moveF * speed);
      this.targetPos.addScaledVector(right, moveR * speed);
      this.targetPos.x = THREE.MathUtils.clamp(this.targetPos.x, ROOM_MIN_X, ROOM_MAX_X);
      this.targetPos.z = THREE.MathUtils.clamp(this.targetPos.z, ROOM_MIN_Z, ROOM_MAX_Z);
      this.targetPos.y = EYE_HEIGHT;
      this.walkClock += dt * 7;
      this.camera.position.copy(this.targetPos);
      this.camera.position.y = EYE_HEIGHT + Math.sin(this.walkClock) * 0.018;
      this.needsRender = true;
    }

    if (this.needsRender) {
      this.renderer.render(this.scene, this.camera);
      this.needsRender = false;
    }
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.boundPointerDown);
    el.removeEventListener('pointermove', this.boundPointerMove);
    el.removeEventListener('pointerup', this.boundPointerUp);
    el.removeEventListener('pointercancel', this.boundPointerUp);

    this.avatarRig?.dispose();
    this.textures.dispose();
    this.pmremTarget.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
    if (el.parentElement === this.container) {
      this.container.removeChild(el);
    }
  }
}
