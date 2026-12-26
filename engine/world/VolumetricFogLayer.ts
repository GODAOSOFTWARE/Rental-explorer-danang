/**
 * @module engine/world/VolumetricFogLayer
 * @layer Game & World Engine (WebGL Even-Odd Stencil Volumetric Fog of War)
 * @responsibility Рендерит живой объёмный туман войны строго ЗА пределами
 * 6 городских районов Дананга + 3-километровой полосы Южно-Китайского моря.
 *
 * Использует математически точный Even-Odd WebGL Stencil Triangle-Fan (bit 0 -> bit 1 union)
 * для каждого полигона отдельно: полностью исключает любые артефакты триангуляции
 * на сильно вогнутых береговых линиях (таких как залив Liên Chiểu и полуостров Sơn Trà).
 */
import * as maplibregl from 'maplibre-gl';
import type { ThemeFogPalette } from '@engine/types/theme';

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [0.05, 0.08, 0.14];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

interface RingFanSlice {
  offset: number;
  count: number;
}

/**
 * Конвертирует кольцо WGS84 в массив вершин треугольного веера (TRIANGLE_FAN)
 * в Mercator-координатах [0..1] для точной Even-Odd Stencil-заливки без ear-clipping.
 */
function buildRingFanMercator(ring: Array<[number, number]>): number[] {
  const pts: Array<[number, number]> = [];
  for (const [lng, lat] of ring) {
    const mc = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
    const prev = pts[pts.length - 1];
    if (prev && Math.abs(prev[0] - mc.x) < 1e-11 && Math.abs(prev[1] - mc.y) < 1e-11) {
      continue;
    }
    pts.push([mc.x, mc.y]);
  }
  if (pts.length >= 2) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (Math.abs(first[0] - last[0]) < 1e-11 && Math.abs(first[1] - last[1]) < 1e-11) {
      pts.pop();
    }
  }
  if (pts.length < 3) return [];

  // Triangle fan anchored at pts[0]: (pts[0], pts[i], pts[i+1])
  const out: number[] = [];
  const origin = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    out.push(origin[0], origin[1], a[0], a[1], b[0], b[1]);
  }
  return out;
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[VolumetricFogLayer] Shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[VolumetricFogLayer] Program link error:', gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

const STENCIL_VS = `
  attribute vec2 a_pos;
  uniform mat4 u_matrix;
  void main() {
    gl_Position = u_matrix * vec4(a_pos, 0.0, 1.0);
  }
`;

const STENCIL_FS = `
  precision mediump float;
  void main() {
    gl_FragColor = vec4(1.0);
  }
`;

const QUAD_VS = `
  attribute vec2 a_ndc;
  varying vec2 v_uv;
  void main() {
    v_uv = a_ndc * 0.5 + 0.5;
    gl_Position = vec4(a_ndc, 0.0, 1.0);
  }
`;

const FOG_FS = `
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform float u_opacity;
  uniform vec2 u_res;
  uniform vec3 u_fogDeep;
  uniform vec3 u_fogMid;
  uniform vec3 u_fogMist;
  uniform vec3 u_fogRidge;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(u_res.x / max(1.0, u_res.y), 1.0);
    vec2 p = v_uv * aspect * 3.4;
    float t = u_time * 0.04;
    float q = fbm(p + vec2(t, -t * 0.55));
    float cloud = fbm(p * 1.45 + vec2(q * 1.65 - t * 0.75, q * 1.15 + t * 0.45));
    float ridge = smoothstep(0.54, 0.92, cloud);

    vec3 col = mix(u_fogDeep, u_fogMid, smoothstep(0.18, 0.58, cloud));
    col = mix(col, u_fogMist, smoothstep(0.45, 0.78, cloud));
    col = mix(col, u_fogRidge, ridge * 0.68);

    float dist = length((v_uv - 0.5) * vec2(1.15, 1.0));
    col = mix(col, u_fogDeep, smoothstep(0.35, 0.95, dist) * 0.35);

    gl_FragColor = vec4(col, u_opacity);
  }
`;

export interface VolumetricFogController {
  layer: maplibregl.CustomLayerInterface;
  setPalette: (palette: ThemeFogPalette, enabled?: boolean) => void;
  setEnabled: (enabled: boolean) => void;
}

export function createVolumetricFogLayer(
  id: string,
  cutoutRings: Array<Array<[number, number]>>,
  initialPalette: ThemeFogPalette,
  initialEnabled = true,
): VolumetricFogController {
  let palette = initialPalette;
  let enabled = initialEnabled;
  let mapRef: maplibregl.Map | null = null;
  let stencilProg: WebGLProgram | null = null;
  let copyProg: WebGLProgram | null = null;
  let fogProg: WebGLProgram | null = null;
  let cutoutBuf: WebGLBuffer | null = null;
  let quadBuf: WebGLBuffer | null = null;
  const ringSlices: RingFanSlice[] = [];
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const allVerts: number[] = [];
  for (const ring of cutoutRings) {
    const fan = buildRingFanMercator(ring);
    if (fan.length < 6) continue;
    const offset = allVerts.length / 2;
    const count = fan.length / 2;
    for (let i = 0; i < fan.length; i++) {
      allVerts.push(fan[i]);
    }
    ringSlices.push({ offset, count });
  }

  const layer: maplibregl.CustomLayerInterface = {
    id,
    type: 'custom',
    renderingMode: '2d',

    onAdd(map, gl) {
      mapRef = map;
      stencilProg = createProgram(gl, STENCIL_VS, STENCIL_FS);
      copyProg = createProgram(gl, QUAD_VS, STENCIL_FS);
      fogProg = createProgram(gl, QUAD_VS, FOG_FS);

      cutoutBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cutoutBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(allVerts), gl.STATIC_DRAW);

      quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW,
      );
    },

    render(gl, args) {
      if (!enabled || !stencilProg || !copyProg || !fogProg || !cutoutBuf || !quadBuf || ringSlices.length === 0) {
        return;
      }

      const matrix =
        typeof args === 'object' && args !== null && 'defaultProjectionData' in args
          ? (args as { defaultProjectionData: { mainMatrix: Float32Array | number[] } }).defaultProjectionData.mainMatrix
          : (args as unknown as Float32Array | number[]);

      const prevStencilEnabled = gl.isEnabled(gl.STENCIL_TEST);
      const prevBlendEnabled = gl.isEnabled(gl.BLEND);
      const prevCullEnabled = gl.isEnabled(gl.CULL_FACE);

      gl.disable(gl.CULL_FACE);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilMask(0xff);
      gl.clearStencil(0);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.colorMask(false, false, false, false);

      const uMat = gl.getUniformLocation(stencilProg, 'u_matrix');
      const aPos = gl.getAttribLocation(stencilProg, 'a_pos');
      const aCopyNdc = gl.getAttribLocation(copyProg, 'a_ndc');

      // For each district / sea ring independently:
      // Step A: Even-Odd triangle-fan parity into stencil bit 0 (0x01)
      // Step B: Union bit 0 -> bit 1 (0x02) and zero bit 0 cleanly
      for (const slice of ringSlices) {
        // Step A: Invert bit 0 using triangle fan
        gl.useProgram(stencilProg);
        if (uMat) gl.uniformMatrix4fv(uMat, false, matrix as Float32Array);
        gl.bindBuffer(gl.ARRAY_BUFFER, cutoutBuf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        gl.stencilMask(0x01);
        gl.stencilFunc(gl.ALWAYS, 0, 0x01);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT);
        gl.drawArrays(gl.TRIANGLES, slice.offset, slice.count);
        gl.disableVertexAttribArray(aPos);

        // Step B: Where bit 0 == 1, set bit 1 = 1 and clear bit 0 -> 0 (replace 0x03 with 0x02)
        gl.useProgram(copyProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(aCopyNdc);
        gl.vertexAttribPointer(aCopyNdc, 2, gl.FLOAT, false, 0, 0);

        gl.stencilMask(0x03);
        gl.stencilFunc(gl.EQUAL, 0x01, 0x01);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        // Ref value for REPLACE is 0x02, so we pass ref=0x03? Wait: stencilFunc ref is ALSO the REPLACE value!
        // Use ref = 0x03 with readMask = 0x01: (0x03 & 0x01) == 1 matches bit0==1, and writes 0x03 into mask 0x02 -> sets bit 1 = 1!
        gl.stencilMask(0x02);
        gl.stencilFunc(gl.EQUAL, 0x03, 0x01);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        // Step C: Clear bit 0 across screen so next ring starts fresh with bit 0 = 0
        gl.stencilMask(0x01);
        gl.stencilFunc(gl.ALWAYS, 0x00, 0x01);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.disableVertexAttribArray(aCopyNdc);
      }

      // PASS 2: Draw animated volumetric FBM cloud fog strictly OUTSIDE Da Nang (bit 1 == 0)
      gl.colorMask(true, true, true, true);
      gl.stencilMask(0x00);
      gl.stencilFunc(gl.EQUAL, 0x00, 0x02);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(fogProg);
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedSec = (now - startTime) * 0.001;

      const uTime = gl.getUniformLocation(fogProg, 'u_time');
      const uOpacity = gl.getUniformLocation(fogProg, 'u_opacity');
      const uRes = gl.getUniformLocation(fogProg, 'u_res');
      const uDeep = gl.getUniformLocation(fogProg, 'u_fogDeep');
      const uMid = gl.getUniformLocation(fogProg, 'u_fogMid');
      const uMist = gl.getUniformLocation(fogProg, 'u_fogMist');
      const uRidge = gl.getUniformLocation(fogProg, 'u_fogRidge');

      if (uTime) gl.uniform1f(uTime, elapsedSec);
      if (uOpacity) gl.uniform1f(uOpacity, 0.94);
      if (uRes) gl.uniform2f(uRes, gl.drawingBufferWidth, gl.drawingBufferHeight);
      if (uDeep) gl.uniform3fv(uDeep, hexToRgb01(palette.fogDeep));
      if (uMid) gl.uniform3fv(uMid, hexToRgb01(palette.fogMid));
      if (uMist) gl.uniform3fv(uMist, hexToRgb01(palette.fogMist));
      if (uRidge) gl.uniform3fv(uRidge, hexToRgb01(palette.fogRidge));

      const aNdc = gl.getAttribLocation(fogProg, 'a_ndc');
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(aNdc);
      gl.vertexAttribPointer(aNdc, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disableVertexAttribArray(aNdc);

      // Restore WebGL state cleanly
      gl.stencilMask(0xff);
      if (prevCullEnabled) gl.enable(gl.CULL_FACE);
      if (!prevStencilEnabled) gl.disable(gl.STENCIL_TEST);
      if (!prevBlendEnabled) gl.disable(gl.BLEND);
      mapRef?.triggerRepaint();
    },

    onRemove(_map, gl) {
      if (stencilProg) gl.deleteProgram(stencilProg);
      if (copyProg) gl.deleteProgram(copyProg);
      if (fogProg) gl.deleteProgram(fogProg);
      if (cutoutBuf) gl.deleteBuffer(cutoutBuf);
      if (quadBuf) gl.deleteBuffer(quadBuf);
      stencilProg = null;
      copyProg = null;
      fogProg = null;
      cutoutBuf = null;
      quadBuf = null;
      mapRef = null;
    },
  };

  return {
    layer,
    setPalette(nextPalette: ThemeFogPalette, nextEnabled?: boolean) {
      palette = nextPalette;
      if (typeof nextEnabled === 'boolean') enabled = nextEnabled;
      mapRef?.triggerRepaint();
    },
    setEnabled(nextEnabled: boolean) {
      enabled = nextEnabled;
      mapRef?.triggerRepaint();
    },
  };
}
