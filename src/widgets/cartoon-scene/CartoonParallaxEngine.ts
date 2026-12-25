import * as THREE from 'three';
import { detectSoftwareWebGL } from '@/src/shared/lib/three/softwareGl';

export interface CartoonSceneOptions {
  frames: string[];
  aspect?: number;
  autoPlayOnHover?: boolean;
  frameDurationSec?: number;
  onReady?: () => void;
  onFrameChange?: (index: number) => void;
}

const _targetRot = { x: 0, y: 0 };

/**
 * Pure TypeScript Three.js flipbook + 3D parallax stage for illustrated scenes.
 * Decoupled from React state so hover motion and frame transitions stay smooth.
 */
export class CartoonParallaxEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private cardGroup: THREE.Group;
  private textures: THREE.Texture[] = [];
  private planeMaterials: THREE.MeshBasicMaterial[] = [];
  private planeMeshes: THREE.Mesh[] = [];
  private dustPoints: THREE.Points;
  private glintMesh: THREE.Mesh;
  private isSoftwareGl: boolean;
  private frameDurationSec: number;
  private onFrameChange?: (index: number) => void;

  private hovered = false;
  private playing = false;
  private pointerNdc = { x: 0, y: 0 };
  private smoothX = 0;
  private smoothY = 0;
  private smoothZoom = 0;
  private frameClock = 0;
  private currentFrame = 0;
  private frameBlend = 0;
  private rafId = 0;
  private disposed = false;
  private lastTs = 0;
  private ro: ResizeObserver;

  constructor(container: HTMLElement, options: CartoonSceneOptions) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.frameDurationSec = options.frameDurationSec ?? 1.15;
    this.onFrameChange = options.onFrameChange;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 360;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#131920');

    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
    this.camera.position.set(0, 0, 3.05);

    this.cardGroup = new THREE.Group();
    this.scene.add(this.cardGroup);

    // Build layered comic frame planes (slightly oversized so 3D tilt never reveals edges)
    const planeW = 3.65;
    const planeH = planeW / (options.aspect ?? 16 / 9);
    const planeGeo = new THREE.PlaneGeometry(planeW, planeH);

    const loader = new THREE.TextureLoader();
    let loadedCount = 0;
    const total = Math.max(options.frames.length, 1);

    options.frames.forEach((src, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: idx === 0 ? 1 : 0,
        depthWrite: idx === 0,
      });
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.z = idx * 0.008;
      this.cardGroup.add(mesh);
      this.planeMaterials.push(mat);
      this.planeMeshes.push(mesh);

      loader.load(
        src,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          mat.map = tex;
          mat.needsUpdate = true;
          this.textures.push(tex);
          loadedCount += 1;
          if (loadedCount === 1) {
            options.onReady?.();
          }
          this.renderOnce();
        },
        undefined,
        () => {
          loadedCount += 1;
          if (loadedCount === total) {
            options.onReady?.();
          }
        },
      );
    });

    // Subtle moving warm sunlight sheen plane (responds to pointer on hover)
    const sheenGeo = new THREE.PlaneGeometry(planeW, planeH);
    const sheenCanvas = document.createElement('canvas');
    sheenCanvas.width = 256;
    sheenCanvas.height = 256;
    const ctx = sheenCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
      grad.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
      grad.addColorStop(0.5, 'rgba(255, 232, 180, 0.08)');
      grad.addColorStop(1, 'rgba(255, 232, 180, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
    const sheenTex = new THREE.CanvasTexture(sheenCanvas);
    sheenTex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(sheenTex);
    const sheenMat = new THREE.MeshBasicMaterial({
      map: sheenTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.glintMesh = new THREE.Mesh(sheenGeo, sheenMat);
    this.glintMesh.position.z = 0.08;
    this.cardGroup.add(this.glintMesh);

    // Floating warm atmospheric dust motes giving subtle 3D depth over the ink illustration
    const count = 38;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * planeW * 0.96;
      positions[i * 3 + 1] = (Math.random() - 0.5) * planeH * 0.92;
      positions[i * 3 + 2] = 0.12 + Math.random() * 0.45;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#FFF1C9',
      size: 0.042,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.cardGroup.add(this.dustPoints);

    this.ro = new ResizeObserver(() => this.handleResize());
    this.ro.observe(container);

    this.lastTs = performance.now();
    this.renderOnce();
    this.scheduleNext();
  }

  public setHovered(hovered: boolean) {
    this.hovered = hovered;
    if (!hovered) {
      this.pointerNdc.x = 0;
      this.pointerNdc.y = 0;
    }
  }

  public setPointer(nx: number, ny: number) {
    this.pointerNdc.x = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerNdc.y = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public setPlaying(playing: boolean) {
    this.playing = playing;
  }

  public setFrame(index: number) {
    if (this.planeMaterials.length === 0) return;
    const next = ((index % this.planeMaterials.length) + this.planeMaterials.length) % this.planeMaterials.length;
    if (next !== this.currentFrame) {
      this.currentFrame = next;
      this.onFrameChange?.(next);
    }
  }

  private handleResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 8 || h < 8) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderOnce();
  }

  private renderOnce() {
    this.renderer.render(this.scene, this.camera);
  }

  private scheduleNext() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.rafId = window.setTimeout(() => this.tick(performance.now()), 90);
    } else {
      this.rafId = window.requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  private tick(ts: number) {
    if (this.disposed) return;
    const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
    this.lastTs = ts;

    // Smooth exponential damping for parallax tilt & punch-in zoom
    this.smoothX = THREE.MathUtils.damp(this.smoothX, this.hovered ? this.pointerNdc.x : 0, 7.5, dt);
    this.smoothY = THREE.MathUtils.damp(this.smoothY, this.hovered ? this.pointerNdc.y : 0, 7.5, dt);
    this.smoothZoom = THREE.MathUtils.damp(this.smoothZoom, this.hovered || this.playing ? 1 : 0, 6.5, dt);

    _targetRot.y = this.smoothX * 0.095;
    _targetRot.x = -this.smoothY * 0.07;

    this.cardGroup.rotation.y = _targetRot.y;
    this.cardGroup.rotation.x = _targetRot.x;
    this.camera.position.z = 3.05 - this.smoothZoom * 0.24;
    this.camera.position.x = this.smoothX * 0.14;
    this.camera.position.y = this.smoothY * 0.09;

    // Sunlight sheen tracking pointer
    const sheenMat = this.glintMesh.material as THREE.MeshBasicMaterial;
    sheenMat.opacity = this.smoothZoom * 0.65;
    this.glintMesh.position.x = this.smoothX * 0.85;
    this.glintMesh.position.y = this.smoothY * 0.52;

    // Gentle floating dust motes drift
    this.dustPoints.position.x = Math.sin(ts * 0.0005) * 0.12 - this.smoothX * 0.18;
    this.dustPoints.position.y = Math.cos(ts * 0.0004) * 0.08 - this.smoothY * 0.12;
    const dustMat = this.dustPoints.material as THREE.PointsMaterial;
    dustMat.opacity = 0.22 + this.smoothZoom * 0.42;

    // Flipbook frame-step ("покадровка") animation when multi-frame scene is hovered or playing
    if (this.planeMaterials.length > 1) {
      if (this.hovered || this.playing) {
        this.frameClock += dt;
        if (this.frameClock >= this.frameDurationSec) {
          this.frameClock = 0;
          this.setFrame(this.currentFrame + 1);
        }
      } else {
        this.frameClock = 0;
        this.setFrame(0);
      }

      this.frameBlend = THREE.MathUtils.damp(this.frameBlend, this.currentFrame, 9.0, dt);
      this.planeMaterials.forEach((mat, idx) => {
        const dist = Math.abs(this.frameBlend - idx);
        mat.opacity = THREE.MathUtils.clamp(1 - dist, 0, 1);
      });
    }

    this.renderOnce();
    this.scheduleNext();
  }

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    this.ro.disconnect();

    this.planeMeshes.forEach((m) => m.geometry.dispose());
    this.planeMaterials.forEach((m) => m.dispose());
    this.glintMesh.geometry.dispose();
    (this.glintMesh.material as THREE.Material).dispose();
    this.dustPoints.geometry.dispose();
    (this.dustPoints.material as THREE.Material).dispose();
    this.textures.forEach((t) => t.dispose());
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
