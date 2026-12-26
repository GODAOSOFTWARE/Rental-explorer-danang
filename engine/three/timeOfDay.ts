import * as THREE from 'three';

export type TimePresetId = 'morning' | 'day' | 'evening' | 'night';

export const TIME_PRESET_HOURS: Record<TimePresetId, number> = {
  morning: 7.0,
  day: 13.5,
  evening: 17.8,
  night: 22.0,
};

export interface TimeOfDaySnapshot {
  hour: number;
  phase: TimePresetId;
  formattedTime: string;
  nightFactor: number; // 0 in full day, 1 in deep night
  sunIntensity: number;
  hemiIntensity: number;
  rimIntensity: number;
  exposure: number;
  sunDir: THREE.Vector3;
  moonDir: THREE.Vector3;
  sunColor: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  rimColor: THREE.Color;
  fogColor: THREE.Color;
  zenithColor: THREE.Color;
  horizonColor: THREE.Color;
  cloudTint: THREE.Color;
  starOpacity: number;
}

interface Keyframe {
  h: number;
  zenith: string;
  horizon: string;
  cloud: string;
  fog: string;
  sunColor: string;
  sunInt: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  rimColor: string;
  rimInt: number;
  exposure: number;
  night: number;
  stars: number;
}

const KEYFRAMES: Keyframe[] = [
  {
    h: 0,
    zenith: '#050A18',
    horizon: '#111C33',
    cloud: '#22314C',
    fog: '#131E33',
    sunColor: '#9CB8E8',
    sunInt: 0.42,
    hemiSky: '#243B64',
    hemiGround: '#141820',
    hemiInt: 0.45,
    rimColor: '#4A6CA3',
    rimInt: 0.25,
    exposure: 0.92,
    night: 1.0,
    stars: 1.0,
  },
  {
    h: 5.0,
    zenith: '#0F1B3A',
    horizon: '#3B486B',
    cloud: '#6F728A',
    fog: '#3A4664',
    sunColor: '#A9B8E8',
    sunInt: 0.45,
    hemiSky: '#3A4D75',
    hemiGround: '#1F232E',
    hemiInt: 0.52,
    rimColor: '#6D7EB0',
    rimInt: 0.28,
    exposure: 0.95,
    night: 0.85,
    stars: 0.65,
  },
  {
    h: 6.8,
    zenith: '#38629E',
    horizon: '#F4BE8E',
    cloud: '#FFE1C2',
    fog: '#E8C5AA',
    sunColor: '#FFB877',
    sunInt: 1.65,
    hemiSky: '#BFD4EA',
    hemiGround: '#7C6C60',
    hemiInt: 0.88,
    rimColor: '#9FBCE0',
    rimInt: 0.45,
    exposure: 1.02,
    night: 0.12,
    stars: 0.0,
  },
  {
    h: 10.5,
    zenith: '#3E7AC4',
    horizon: '#D2E4F5',
    cloud: '#F7FAFD',
    fog: '#D1E3F3',
    sunColor: '#FFF5E0',
    sunInt: 2.15,
    hemiSky: '#DCEAF8',
    hemiGround: '#7F8894',
    hemiInt: 1.08,
    rimColor: '#C2D6EA',
    rimInt: 0.62,
    exposure: 1.06,
    night: 0.0,
    stars: 0.0,
  },
  {
    h: 14.0,
    zenith: '#4482CC',
    horizon: '#D9EAF7',
    cloud: '#FFFFFF',
    fog: '#D5E7F5',
    sunColor: '#FFF9EC',
    sunInt: 2.22,
    hemiSky: '#E6F1FB',
    hemiGround: '#828B96',
    hemiInt: 1.12,
    rimColor: '#C8DAEC',
    rimInt: 0.65,
    exposure: 1.08,
    night: 0.0,
    stars: 0.0,
  },
  {
    h: 17.6,
    zenith: '#384D85',
    horizon: '#F29A63',
    cloud: '#FFC89C',
    fog: '#E3A47E',
    sunColor: '#FF9E58',
    sunInt: 1.72,
    hemiSky: '#B89EB8',
    hemiGround: '#6B5548',
    hemiInt: 0.82,
    rimColor: '#8CA3C9',
    rimInt: 0.42,
    exposure: 1.02,
    night: 0.25,
    stars: 0.05,
  },
  {
    h: 19.2,
    zenith: '#141D3B',
    horizon: '#584B6E',
    cloud: '#6F637A',
    fog: '#35344E',
    sunColor: '#E88A6B',
    sunInt: 0.58,
    hemiSky: '#3D4872',
    hemiGround: '#1D202A',
    hemiInt: 0.55,
    rimColor: '#6978A8',
    rimInt: 0.30,
    exposure: 0.96,
    night: 0.82,
    stars: 0.65,
  },
  {
    h: 21.5,
    zenith: '#060C1D',
    horizon: '#142038',
    cloud: '#24334F',
    fog: '#152036',
    sunColor: '#A4C0EC',
    sunInt: 0.45,
    hemiSky: '#283F6B',
    hemiGround: '#141922',
    hemiInt: 0.46,
    rimColor: '#4E70A8',
    rimInt: 0.26,
    exposure: 0.92,
    night: 1.0,
    stars: 1.0,
  },
  {
    h: 24,
    zenith: '#050A18',
    horizon: '#111C33',
    cloud: '#22314C',
    fog: '#131E33',
    sunColor: '#9CB8E8',
    sunInt: 0.42,
    hemiSky: '#243B64',
    hemiGround: '#141820',
    hemiInt: 0.45,
    rimColor: '#4A6CA3',
    rimInt: 0.25,
    exposure: 0.92,
    night: 1.0,
    stars: 1.0,
  },
];

const _cA = new THREE.Color();
const _cB = new THREE.Color();

function lerpHex(hexA: string, hexB: string, t: number, out: THREE.Color): THREE.Color {
  _cA.set(hexA);
  _cB.set(hexB);
  return out.copy(_cA).lerp(_cB, t);
}

export function getPhaseFromHour(hour: number): TimePresetId {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5.5 && h < 10.5) return 'morning';
  if (h >= 10.5 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 19.5) return 'evening';
  return 'night';
}

export function formatHourClock(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.floor((norm - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function computeTimeOfDay(hour: number, target: TimeOfDaySnapshot): TimeOfDaySnapshot {
  const h = ((hour % 24) + 24) % 24;
  let k0 = KEYFRAMES[0];
  let k1 = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].h && h <= KEYFRAMES[i + 1].h) {
      k0 = KEYFRAMES[i];
      k1 = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, k1.h - k0.h);
  const rawT = (h - k0.h) / span;
  const t = rawT * rawT * (3 - 2 * rawT); // smoothstep

  target.hour = h;
  target.phase = getPhaseFromHour(h);
  target.formattedTime = formatHourClock(h);
  target.nightFactor = THREE.MathUtils.lerp(k0.night, k1.night, t);
  target.sunIntensity = THREE.MathUtils.lerp(k0.sunInt, k1.sunInt, t);
  target.hemiIntensity = THREE.MathUtils.lerp(k0.hemiInt, k1.hemiInt, t);
  target.rimIntensity = THREE.MathUtils.lerp(k0.rimInt, k1.rimInt, t);
  target.exposure = THREE.MathUtils.lerp(k0.exposure, k1.exposure, t);
  target.starOpacity = THREE.MathUtils.lerp(k0.stars, k1.stars, t);

  lerpHex(k0.sunColor, k1.sunColor, t, target.sunColor);
  lerpHex(k0.hemiSky, k1.hemiSky, t, target.hemiSky);
  lerpHex(k0.hemiGround, k1.hemiGround, t, target.hemiGround);
  lerpHex(k0.rimColor, k1.rimColor, t, target.rimColor);
  lerpHex(k0.fog, k1.fog, t, target.fogColor);
  lerpHex(k0.zenith, k1.zenith, t, target.zenithColor);
  lerpHex(k0.horizon, k1.horizon, t, target.horizonColor);
  lerpHex(k0.cloud, k1.cloud, t, target.cloudTint);

  // Sun arc across sky from East (+X) at 06:00 through South (+Z) noon to West (-X) at 18:00
  const sunAngle = ((h - 6.0) / 12.0) * Math.PI;
  const elev = Math.sin(sunAngle);
  if (elev >= 0.0) {
    target.sunDir
      .set(Math.cos(sunAngle) * 0.85, Math.max(0.18, elev * 0.92), 0.44)
      .normalize();
  } else {
    // At night, key light transitions smoothly to elevated cool moonlight
    const moonAngle = ((h - 18.0) / 12.0) * Math.PI;
    target.sunDir
      .set(Math.cos(moonAngle) * 0.7, Math.max(0.35, Math.sin(moonAngle) * 0.8), 0.48)
      .normalize();
  }

  // Separate moon position opposite sun for Sky Dome visual disc
  target.moonDir.copy(target.sunDir).multiplyScalar(1);
  if (elev >= 0.0) {
    target.moonDir.set(-Math.cos(sunAngle) * 0.75, -0.35, -0.45).normalize();
  }

  return target;
}

export function createEmptySnapshot(): TimeOfDaySnapshot {
  return {
    hour: 13.5,
    phase: 'day',
    formattedTime: '13:30',
    nightFactor: 0,
    sunIntensity: 2.1,
    hemiIntensity: 1.08,
    rimIntensity: 0.62,
    exposure: 1.06,
    sunDir: new THREE.Vector3(0.4, 0.85, 0.4).normalize(),
    moonDir: new THREE.Vector3(-0.4, -0.5, -0.4).normalize(),
    sunColor: new THREE.Color('#FFF8EC'),
    hemiSky: new THREE.Color('#E6F1FB'),
    hemiGround: new THREE.Color('#828B96'),
    rimColor: new THREE.Color('#C8DAEC'),
    fogColor: new THREE.Color('#D5E7F5'),
    zenithColor: new THREE.Color('#4482CC'),
    horizonColor: new THREE.Color('#D9EAF7'),
    cloudTint: new THREE.Color('#FFFFFF'),
    starOpacity: 0,
  };
}

/**
 * Procedural GLSL dynamic Sky Dome featuring smooth time-of-day gradient,
 * glowing sun/moon disc, soft drifting cumulus clouds, and twinkling starfield at night.
 */
export function createDynamicSkyDome(): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  update: (snap: TimeOfDaySnapshot, elapsed: number) => void;
  dispose: () => void;
} {
  const geo = new THREE.SphereGeometry(230, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#4482CC') },
      uHorizon: { value: new THREE.Color('#D9EAF7') },
      uCloudTint: { value: new THREE.Color('#FFFFFF') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.85, 0.4).normalize() },
      uSunColor: { value: new THREE.Color('#FFF7E0') },
      uNightFactor: { value: 0.0 },
      uStarOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uCloudTint;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      uniform float uStarOpacity;
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Sky atmospheric gradient
        vec3 col = mix(uHorizon, uZenith, pow(h, 0.62));

        // Subtle warm sunset / sunrise atmospheric glow around sun
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float glow = pow(sunDot, mix(14.0, 8.0, 1.0 - h));
        col += uSunColor * glow * mix(0.42, 0.16, uNightFactor);

        // Sun disc (day/morning/evening) or crisp Moon disc (night)
        float disc = smoothstep(0.9965, 0.9985, sunDot);
        col = mix(col, mix(uSunColor * 1.4, vec3(0.92, 0.95, 1.0) * 1.15, uNightFactor), disc);

        // Soft drifting clouds above horizon
        if (d.y > 0.01) {
          vec2 uv = d.xz / (d.y + 0.22) * 1.45;
          uv.x += uTime * 0.008;
          uv.y += uTime * 0.003;
          float c = fbm(uv * 1.5);
          float cloudMask = smoothstep(0.48, 0.78, c) * smoothstep(0.01, 0.16, d.y) * smoothstep(0.92, 0.3, d.y);
          col = mix(col, uCloudTint, cloudMask * mix(0.68, 0.24, uNightFactor));
        }

        // Procedural starfield at dusk/night
        if (uStarOpacity > 0.01 && d.y > 0.03) {
          vec2 sUv = floor(d.xz / (d.y + 0.08) * 120.0);
          float s = hash(sUv);
          if (s > 0.9935) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 628.0);
            float starAlpha = smoothstep(0.03, 0.25, d.y) * uStarOpacity * twinkle;
            col += vec3(0.92, 0.95, 1.0) * starAlpha * 0.9;
          }
        }

        // Below horizon blends smoothly to horizon color
        if (d.y < 0.0) {
          col = mix(uHorizon, uHorizon * 0.75, clamp(-d.y * 3.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'dynamic_sky_dome';

  return {
    mesh,
    material,
    update: (snap, elapsed) => {
      material.uniforms.uZenith.value.copy(snap.zenithColor);
      material.uniforms.uHorizon.value.copy(snap.horizonColor);
      material.uniforms.uCloudTint.value.copy(snap.cloudTint);
      material.uniforms.uSunDir.value.copy(snap.sunDir);
      material.uniforms.uSunColor.value.copy(snap.sunColor);
      material.uniforms.uNightFactor.value = snap.nightFactor;
      material.uniforms.uStarOpacity.value = snap.starOpacity;
      material.uniforms.uTime.value = elapsed;
    },
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}
