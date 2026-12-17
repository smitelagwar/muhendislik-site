// Three.js bağımlılığı olmayan minimal WebGL2/WebGL1 hologram çizicisi

import {
  buildHalftoneGridGeometry,
  type HologramAtmosphere,
  type HologramSubject,
  type ImpulseRing,
} from "@/lib/home/hologram-engine";
import { isSoftwareWebGLRenderer } from "@/lib/home/hologram-tier";
import {
  cloneLinearRgb,
  createMat4,
  hexToLinearRgb,
  intersectNdcWithPlaneZ0,
  invertMat4,
  lerpLinearRgb,
  type LinearRgb,
  multiplyMat4,
  perspectiveMat4,
  rotationXMat4,
  rotationYMat4,
  translationMat4,
} from "@/lib/home/gl/mat4";
import { createAsyncProgram, type ProgramBundle } from "@/lib/home/gl/program";

const POINTS_VS = `
  precision highp float;
  #define MAX_IMPULSES 24

  attribute vec3 position;
  attribute vec2 aGridUv;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;

  uniform float uModeA;
  uniform float uModeB;
  uniform float uMorph;
  uniform float uTime;
  uniform float uNow;
  uniform float uPixelRatio;
  uniform float uCellPx;
  uniform float uMaxPointSize;
  uniform float uCameraZ;
  uniform float uGridSize;
  uniform float uScanEnabled;
  uniform float uLightMode;
  uniform vec4 uImp[MAX_IMPULSES];
  uniform vec4 uImpV[MAX_IMPULSES];

  varying float vLum;
  varying float vMask;
  varying float vAccent;
  varying float vEdge;
  varying float vSilEdge;
  varying float vIsBust;
  varying float vEnergy;
  varying float vDepth;
  varying float vScan;

  struct SampleResult {
    float lum;
    float mask;
    float zDepth;
    float accent;
    float edge;
    float silEdge;
    float isBust;
  };

  float hash12(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  vec4 impulseField(vec2 basePos, vec2 gridUv) {
    vec2 cell = floor(gridUv * uGridSize);
    float r1 = hash12(cell);
    float r2 = hash12(cell + 17.31);
    float angle = r1 * 6.2831853;
    float kMul = 0.72 + r2 * 0.62;
    float buoy = 0.35 + r1 * 0.65;
    float omega0 = sqrt(24.0 * kMul);
    float decay = 2.7;
    float omegaD = sqrt(max(omega0 * omega0 - decay * decay, 1.0));
    vec3 disp = vec3(0.0);
    float energy = 0.0;

    for (int i = 0; i < MAX_IMPULSES; i++) {
      vec4 imp = uImp[i];
      if (imp.w <= 0.0) continue;
      float tau = uNow - imp.z;
      if (tau < 0.0 || tau > 1.9) continue;
      vec2 d = basePos - imp.xy;
      float radius = uImpV[i].z;
      float dist = length(d);
      if (dist >= radius) continue;

      float fall = 1.0 - dist / radius;
      fall *= fall;
      vec2 radial = d / max(dist, 1e-3);
      vec2 swirl = vec2(-radial.y, radial.x) * (angle > 3.14159265 ? 1.0 : -1.0);
      vec2 dir = radial * 0.72 + swirl * 0.40 + vec2(cos(angle), sin(angle)) * 0.42
               + uImpV[i].xy * 0.06;
      float env = exp(-decay * tau);
      float resp = env * sin(omegaD * tau) / omegaD;
      float amp = imp.w * fall * (3.1 + buoy * 1.9);
      disp.xy += dir * amp * resp;
      disp.z  += (0.55 + buoy * 0.85) * amp * resp * 0.85;
      energy = max(energy, clamp(fall * imp.w * env * 1.2, 0.0, 1.0));
    }

    return vec4(disp, energy);
  }

  SampleResult sampleSubject(sampler2D tex, float mode, vec2 uv) {
    vec4 c = texture2D(tex, uv);
    float rawLum = c.r;
    float edge = c.g;
    float silEdge = c.b;
    float alphaSrc = c.a;

    SampleResult res;
    res.edge = edge;
    res.silEdge = silEdge;

    if (mode > 0.5 && mode < 1.5) {
      res.mask = smoothstep(0.08, 0.32, alphaSrc);
      res.lum = clamp(pow(max(0.0, (rawLum - 0.03) / 0.97), 0.92), 0.0, 1.0);
      res.accent = 0.0;
      res.zDepth = 0.0;
      res.isBust = 1.0;
    } else if (mode >= 1.5) {
      res.mask = smoothstep(0.032, 0.12, rawLum);
      res.lum = clamp(pow(rawLum, 0.85) * 1.15 + edge * 0.14, 0.0, 1.0);
      float upperCrown = smoothstep(0.54, 0.84, uv.y);
      res.accent = clamp(edge * 0.40 + upperCrown * res.lum * 0.58, 0.0, 1.0);
      float domeDepth = max(0.0, 1.0 - length((uv - vec2(0.5, 0.56)) * 2.2));
      res.zDepth = domeDepth * 0.52 + res.lum * 0.28 - 0.34;
      res.isBust = 0.0;
    } else {
      res.mask = smoothstep(0.032, 0.12, rawLum);
      res.lum = clamp(pow(rawLum, 0.85) * 1.15 + edge * 0.14, 0.0, 1.0);
      float topRebar = smoothstep(0.70, 0.85, uv.y);
      res.accent = clamp(topRebar * 0.94 + edge * 0.28, 0.0, 1.0);
      float cornerPrism = max(0.0, 1.0 - abs(uv.x - 0.5) * 2.1) * 0.62;
      res.zDepth = cornerPrism + res.lum * 0.28 - 0.38;
      res.isBust = 0.0;
    }
    return res;
  }

  uniform sampler2D uMapA;
  uniform sampler2D uMapB;

  void main() {
    float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);
    SampleResult sB = sampleSubject(uMapB, uModeB, aGridUv);

    float mask = sB.mask;
    float lum = sB.lum;
    float zDepth = sB.zDepth;
    float accent = sB.accent;
    float edge = sB.edge;
    float silEdge = sB.silEdge;
    float isBust = sB.isBust;

    if (m < 0.999) {
      SampleResult sA = sampleSubject(uMapA, uModeA, aGridUv);
      mask = mix(sA.mask, sB.mask, m);
      lum = mix(sA.lum, sB.lum, m);
      zDepth = mix(sA.zDepth, sB.zDepth, m);
      accent = mix(sA.accent, sB.accent, m);
      edge = mix(sA.edge, sB.edge, m);
      silEdge = mix(sA.silEdge, sB.silEdge, m);
      isBust = mix(sA.isBust, sB.isBust, m);
    }

    if (mask < 0.04) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vLum = 0.0;
      vMask = 0.0;
      vAccent = 0.0;
      vEdge = 0.0;
      vSilEdge = 0.0;
      vIsBust = 0.0;
      vEnergy = 0.0;
      vDepth = 1.0;
      vScan = 0.0;
      return;
    }

    vec3 basePos = vec3(position.xy, zDepth);

    float morphWave = sin(uMorph * 3.14159265);
    if (morphWave > 0.001) {
      float ang = (aGridUv.x * 9.0 + aGridUv.y * 7.0) + uTime * 2.4;
      basePos += vec3(cos(ang), sin(ang * 1.15), sin(ang * 0.8)) * morphWave * 0.32;
    }

    vec4 dyn = impulseField(position.xy, aGridUv);
    vec3 finalPos = basePos + dyn.xyz;
    float energy = clamp(dyn.w, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    vDepth = clamp((-mvPosition.z - 3.2) / 6.5, 0.0, 1.0);
    vLum = lum;
    vMask = mask;
    vAccent = accent;
    vEdge = edge;
    vSilEdge = silEdge;
    vIsBust = isBust;
    vEnergy = energy;

    float shimmerWaveY = sin(uTime * 0.85) * 2.05;
    float waveProximity = 1.0 - smoothstep(0.0, 0.36, abs(finalPos.y - shimmerWaveY));
    float cellSeed = fract(sin(dot(aGridUv * uGridSize, vec2(127.1, 311.7))) * 43758.5453);
    vScan = waveProximity * step(0.56, cellSeed) * 0.12 * uScanEnabled;

    float darkRatio = 0.20 + pow(lum, 0.78) * 0.73;

    float bustShadow = clamp(1.0 - lum, 0.0, 1.0);
    float bustEngrave = clamp(pow(bustShadow, 0.94) * 0.85 + edge * 0.28 + silEdge * 0.22, 0.0, 1.0);
    float bustLightRatio = 0.24 + pow(bustEngrave, 0.86) * 0.67;

    float archLightRatio = 0.22 + pow(lum, 0.84) * 0.66 + edge * 0.08;
    float lightRatio = mix(archLightRatio, bustLightRatio, isBust);

    float cellRatio = mix(darkRatio, lightRatio, uLightMode);

    float scatterScale = mix(1.0, 0.72, clamp(energy * 0.88, 0.0, 1.0));
    float perspectiveRatio = uCameraZ / max(1.4, -mvPosition.z);
    float ptSize = uCellPx * cellRatio * scatterScale * perspectiveRatio * uPixelRatio;

    gl_PointSize = clamp(ptSize, 0.90 * uPixelRatio, min(uCellPx * 0.94 * uPixelRatio, uMaxPointSize));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const POINTS_FS = `
  precision highp float;

  uniform vec3 uHighlightColor;
  uniform vec3 uMidColor;
  uniform vec3 uShadowColor;
  uniform vec3 uAccentColor;
  uniform vec3 uScatterColor;
  uniform float uLightMode;
  uniform float uCrimsonMode;

  varying float vLum;
  varying float vMask;
  varying float vAccent;
  varying float vEdge;
  varying float vSilEdge;
  varying float vIsBust;
  varying float vEnergy;
  varying float vDepth;
  varying float vScan;

  void main() {
    if (vMask < 0.04) discard;

    vec2 p = abs(gl_PointCoord - vec2(0.5)) * 2.0;
    float boxDist = max(p.x, p.y);
    float circleDist = length(p);
    float roundness = mix(0.0, 0.50, clamp(vEnergy * 1.1, 0.0, 1.0));
    float shapeDist = mix(boxDist, circleDist, roundness);
    if (shapeDist > 0.99) discard;

    float cellAlpha = 1.0 - smoothstep(0.90, 1.00, shapeDist);

    vec3 tonal;
    float visAlpha;

    if (uCrimsonMode > 0.5) {
      float k = clamp(vLum + vScan * 0.45, 0.0, 1.0);
      vec3 c0 = vec3(0.902, 0.510, 0.396);
      vec3 c1 = vec3(0.961, 0.675, 0.557);
      vec3 c2 = vec3(0.988, 0.824, 0.737);
      vec3 c3 = vec3(1.000, 0.945, 0.902);
      vec3 c4 = vec3(1.000, 0.992, 0.973);

      tonal = mix(c0, c1, smoothstep(0.03, 0.26, k));
      tonal = mix(tonal, c2, smoothstep(0.24, 0.52, k));
      tonal = mix(tonal, c3, smoothstep(0.50, 0.78, k));
      tonal = mix(tonal, c4, smoothstep(0.76, 0.97, k));

      visAlpha = mix(0.24, 1.0, pow(k, 0.76));
    } else {
      float lightInkKey = clamp(pow(vLum, 0.94) + vEdge * 0.14, 0.0, 1.0);
      float toneKey = mix(clamp(vLum + vScan * 0.45, 0.0, 1.0), lightInkKey, uLightMode);
      vec3 baseTonal = mix(uShadowColor, uMidColor, smoothstep(0.10, 0.54, toneKey));
      baseTonal = mix(baseTonal, uHighlightColor, smoothstep(0.50, 0.92, toneKey));

      float darkVis = 0.26 + pow(vLum, 0.76) * 0.74;
      float archLightVis = 0.26 + pow(vLum, 0.86) * 0.70;
      float baseVis = mix(darkVis, archLightVis, uLightMode);

      float bustShadow = clamp(1.0 - vLum, 0.0, 1.0);
      float engraveKey = clamp(
        pow(bustShadow, 0.95) * 0.87 + vEdge * 0.28 + vSilEdge * 0.24 - vScan * 0.16,
        0.0,
        1.0
      );
      vec3 e0 = vec3(0.765, 0.725, 0.678);
      vec3 e1 = vec3(0.545, 0.506, 0.467);
      vec3 e2 = vec3(0.333, 0.302, 0.275);
      vec3 e3 = vec3(0.176, 0.157, 0.145);
      vec3 e4 = vec3(0.098, 0.086, 0.082);

      vec3 bustTonal = mix(e0, e1, smoothstep(0.05, 0.30, engraveKey));
      bustTonal = mix(bustTonal, e2, smoothstep(0.28, 0.56, engraveKey));
      bustTonal = mix(bustTonal, e3, smoothstep(0.52, 0.80, engraveKey));
      bustTonal = mix(bustTonal, e4, smoothstep(0.78, 0.98, engraveKey));

      float bronzeCrease = smoothstep(0.36, 0.88, vEdge) * (1.0 - smoothstep(0.55, 0.90, engraveKey)) * 0.26;
      bustTonal = mix(bustTonal, vec3(0.565, 0.286, 0.161), bronzeCrease);

      float bustLightVis = mix(0.22, 0.95, pow(engraveKey, 0.80));

      float bustLightWeight = uLightMode * vIsBust;
      tonal = mix(baseTonal, bustTonal, bustLightWeight);
      visAlpha = mix(baseVis, bustLightVis, bustLightWeight);
    }

    float accentMix = mix(vAccent * 0.68, smoothstep(0.38, 0.86, vAccent) * 0.88, uLightMode);
    vec3 col = mix(tonal, uAccentColor, accentMix);

    float scatterMix = clamp(vEnergy * 0.85, 0.0, 0.90);
    col = mix(col, uScatterColor, scatterMix);
    if (uCrimsonMode > 0.5 && vEnergy > 0.12) {
      visAlpha = mix(visAlpha, mix(0.64, 0.34, vEnergy), clamp(vEnergy * 1.2, 0.0, 1.0));
    }

    float depthFade = 1.0 - vDepth * mix(0.12, 0.06, uLightMode);
    float alpha = cellAlpha * vMask * (visAlpha + vEnergy * 0.08 * (1.0 - uCrimsonMode)) * depthFade;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const GRID_VS = `
  precision highp float;
  attribute vec3 position;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GRID_FS = `
  precision highp float;
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`;

const POINTS_UNIFORMS = [
  "modelViewMatrix",
  "projectionMatrix",
  "uMapA",
  "uMapB",
  "uModeA",
  "uModeB",
  "uMorph",
  "uTime",
  "uNow",
  "uPixelRatio",
  "uCellPx",
  "uMaxPointSize",
  "uCameraZ",
  "uGridSize",
  "uScanEnabled",
  "uLightMode",
  "uCrimsonMode",
  "uHighlightColor",
  "uMidColor",
  "uShadowColor",
  "uAccentColor",
  "uScatterColor",
  "uImp",
  "uImpV",
] as const;

const GRID_UNIFORMS = ["modelViewMatrix", "projectionMatrix", "uColor", "uOpacity"] as const;

export interface HologramPalette {
  highlight: LinearRgb;
  mid: LinearRgb;
  shadow: LinearRgb;
  accent: LinearRgb;
  scatter: LinearRgb;
  gridColor: LinearRgb;
  lightMode: number;
  crimsonMode: number;
}

export function getLinearPalette(
  atmosphere: HologramAtmosphere,
  subject: HologramSubject,
): HologramPalette {
  if (atmosphere === "crimson") {
    return {
      highlight: hexToLinearRgb("#FFFDF8"),
      mid: hexToLinearRgb("#FCD2BC"),
      shadow: hexToLinearRgb("#E68265"),
      accent: hexToLinearRgb("#F59E0B"),
      scatter: hexToLinearRgb("#FFE8CA"),
      gridColor: hexToLinearRgb("#F6C3A4"),
      lightMode: 0.0,
      crimsonMode: 1.0,
    };
  }
  if (atmosphere === "alabaster") {
    if (subject === "building") {
      return {
        highlight: hexToLinearRgb("#0F1E3D"),
        mid: hexToLinearRgb("#2563EB"),
        shadow: hexToLinearRgb("#93B4E8"),
        accent: hexToLinearRgb("#C2410C"),
        scatter: hexToLinearRgb("#EA580C"),
        gridColor: hexToLinearRgb("#2563EB"),
        lightMode: 1.0,
        crimsonMode: 0.0,
      };
    }
    if (subject === "mosque") {
      return {
        highlight: hexToLinearRgb("#0C223B"),
        mid: hexToLinearRgb("#0369A1"),
        shadow: hexToLinearRgb("#7FB3D5"),
        accent: hexToLinearRgb("#B45309"),
        scatter: hexToLinearRgb("#D97706"),
        gridColor: hexToLinearRgb("#0369A1"),
        lightMode: 1.0,
        crimsonMode: 0.0,
      };
    }
    return {
      highlight: hexToLinearRgb("#1D1B1A"),
      mid: hexToLinearRgb("#504942"),
      shadow: hexToLinearRgb("#BEB4A8"),
      accent: hexToLinearRgb("#C2410C"),
      scatter: hexToLinearRgb("#C2410C"),
      gridColor: hexToLinearRgb("#504942"),
      lightMode: 1.0,
      crimsonMode: 0.0,
    };
  }
  return {
    highlight: hexToLinearRgb("#FAF6EE"),
    mid: hexToLinearRgb("#C4BCB0"),
    shadow: hexToLinearRgb("#534D45"),
    accent: hexToLinearRgb("#F59E0B"),
    scatter: hexToLinearRgb("#FDE68A"),
    gridColor: hexToLinearRgb("#F59E0B"),
    lightMode: 0.0,
    crimsonMode: 0.0,
  };
}

export function subjectToMode(s: HologramSubject): number {
  if (s === "bust") return 1;
  if (s === "mosque") return 2;
  return 0;
}

export interface RenderParams {
  mapA: WebGLTexture;
  mapB: WebGLTexture;
  modeA: number;
  modeB: number;
  morph: number;
  timeSec: number;
  nowSec: number;
  scanEnabled: boolean;
  groupY: number;
  gridOpacity: number;
  impulseRing: ImpulseRing;
}

export class HologramWebGLRenderer {
  public readonly canvas: HTMLCanvasElement;
  public readonly gl: WebGLRenderingContext | WebGL2RenderingContext;
  public readonly isSoftwareGl: boolean;
  public readonly maxPointSize: number;

  private readonly gridSize: number;
  private readonly worldSpan: number;
  private pointCount = 0;
  private gridVertexCount = 0;

  private pointsProg: ProgramBundle | null = null;
  private gridProg: ProgramBundle | null = null;
  private posBuf: WebGLBuffer | null = null;
  private uvBuf: WebGLBuffer | null = null;
  private gridBuf: WebGLBuffer | null = null;
  private placeholderTex: WebGLTexture | null = null;
  private readonly ownedTextures = new Set<WebGLTexture>();

  private cameraZ = 6.72;
  private cameraY = 0;
  private cellPx = 3.25;
  private pixelRatio = 1;
  private bustFlushY = -0.26;
  private archCenterY = -0.22;

  private readonly projMat = createMat4();
  private readonly invProjMat = createMat4();
  private readonly viewMat = createMat4();
  private readonly groupTransMat = createMat4();
  private readonly mvMat = createMat4();
  private readonly gridRotMat = createMat4();
  private readonly gridModelMat = createMat4();
  private readonly gridMvMat = createMat4();

  private activeHighlight: LinearRgb;
  private activeMid: LinearRgb;
  private activeShadow: LinearRgb;
  private activeAccent: LinearRgb;
  private activeScatter: LinearRgb;
  private activeGridColor: LinearRgb;
  private activeLightMode: number;
  private activeCrimsonMode: number;

  private disposed = false;

  constructor(
    gridSize: number,
    worldSpan: number,
    powerPreference: WebGLPowerPreference,
    initialPalette: HologramPalette,
  ) {
    this.gridSize = gridSize;
    this.worldSpan = worldSpan;

    this.activeHighlight = cloneLinearRgb(initialPalette.highlight);
    this.activeMid = cloneLinearRgb(initialPalette.mid);
    this.activeShadow = cloneLinearRgb(initialPalette.shadow);
    this.activeAccent = cloneLinearRgb(initialPalette.accent);
    this.activeScatter = cloneLinearRgb(initialPalette.scatter);
    this.activeGridColor = cloneLinearRgb(initialPalette.gridColor);
    this.activeLightMode = initialPalette.lightMode;
    this.activeCrimsonMode = initialPalette.crimsonMode;

    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.setAttribute("aria-hidden", "true");
    this.canvas = canvas;

    const ctxOpts: WebGLContextAttributes = {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference,
    };

    const gl =
      (canvas.getContext("webgl2", ctxOpts) as WebGL2RenderingContext | null) ||
      (canvas.getContext("webgl", ctxOpts) as WebGLRenderingContext | null);

    if (!gl) {
      throw new Error("WebGL bağlamı oluşturulamadı.");
    }
    this.gl = gl;

    let software = false;
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? "");
      software = isSoftwareWebGLRenderer(gpu);
    } catch {
      software = false;
    }
    this.isSoftwareGl = software;

    const pointRange = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | number[] | null;
    this.maxPointSize = pointRange && pointRange.length >= 2 ? Number(pointRange[1]) || 64 : 64;

    const rx = rotationXMat4(createMat4(), 0.34);
    const ry = rotationYMat4(createMat4(), -0.68);
    multiplyMat4(this.gridRotMat, rx, ry);

    this.configureGlState();
  }

  private configureGlState(): void {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.blendEquation(gl.FUNC_ADD);
    gl.clearColor(0, 0, 0, 0);
  }

  public async initResources(): Promise<WebGLTexture> {
    const gl = this.gl;
    this.configureGlState();

    const gridData = buildHalftoneGridGeometry(this.gridSize, this.worldSpan);
    this.pointCount = gridData.count;

    this.posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gridData.positions, gl.STATIC_DRAW);

    this.uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gridData.gridUvs, gl.STATIC_DRAW);

    const gridLines: number[] = [];
    const gridExtent = 2.0;
    const gridStep = 0.5;
    const gridY = -1.65;
    for (let v = -gridExtent; v <= gridExtent + 0.001; v += gridStep) {
      gridLines.push(-gridExtent, gridY, v, gridExtent, gridY, v);
      gridLines.push(v, gridY, -gridExtent, v, gridY, gridExtent);
    }
    const gridArr = new Float32Array(gridLines);
    this.gridVertexCount = gridArr.length / 3;
    this.gridBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gridArr, gl.STATIC_DRAW);

    this.placeholderTex = this.createPlaceholderTexture();

    const [pointsProg, gridProg] = await Promise.all([
      createAsyncProgram(
        gl,
        POINTS_VS,
        POINTS_FS,
        POINTS_UNIFORMS,
        ["position", "aGridUv"],
        () => this.disposed,
      ),
      createAsyncProgram(
        gl,
        GRID_VS,
        GRID_FS,
        GRID_UNIFORMS,
        ["position"],
        () => this.disposed,
      ),
    ]);

    this.pointsProg = pointsProg;
    this.gridProg = gridProg;
    return this.placeholderTex;
  }

  private createPlaceholderTexture(): WebGLTexture {
    const gl = this.gl;
    const size = 32;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x / size - 0.5) * 2;
        const dy = (y / size - 0.5) * 2;
        const r = Math.hypot(dx, dy);
        const val = r < 0.65 && (x % 3 === 0 || y % 3 === 0) ? Math.round((1 - r) * 180) : 0;
        const off = (y * size + x) * 4;
        data[off] = val;
        data[off + 1] = 0;
        data[off + 2] = 0;
        data[off + 3] = val > 0 ? 255 : 0;
      }
    }
    const tex = gl.createTexture();
    if (!tex) throw new Error("Placeholder WebGL dokusu oluşturulamadı.");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return tex;
  }

  public createTextureFromBitmap(bitmap: ImageBitmap): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error("Bitmap WebGL dokusu oluşturulamadı.");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    this.ownedTextures.add(tex);
    return tex;
  }

  public resize(widthCss: number, heightCss: number, dpr: number): {
    bustFlushY: number;
    archCenterY: number;
  } {
    const w = Math.max(1, widthCss);
    const h = Math.max(1, heightCss);
    this.pixelRatio = dpr;

    const pxW = Math.max(1, Math.floor(w * dpr));
    const pxH = Math.max(1, Math.floor(h * dpr));
    if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
      this.canvas.width = pxW;
      this.canvas.height = pxH;
    }
    this.gl.viewport(0, 0, pxW, pxH);

    const aspect = w / h;
    const fovDeg = 38;
    const tanHalfFov = Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
    const minZForWidth = (this.worldSpan * 0.485) / Math.max(0.25, tanHalfFov * aspect);

    if (w < 640) {
      this.cameraZ = Math.min(8.4, Math.max(6.15, minZForWidth));
      this.cameraY = 0;
    } else if (w < 1024) {
      this.cameraZ = Math.max(6.75, minZForWidth);
      this.cameraY = 0;
    } else {
      this.cameraZ = Math.max(6.95, minZForWidth);
      this.cameraY = 0;
    }

    perspectiveMat4(this.projMat, fovDeg, aspect, 0.1, 40);
    invertMat4(this.invProjMat, this.projMat);
    translationMat4(this.viewMat, 0, -this.cameraY, -this.cameraZ);

    const visibleWorldH = 2 * this.cameraZ * tanHalfFov;
    this.bustFlushY =
      w < 640
        ? -visibleWorldH * 0.5 + this.worldSpan * 0.5 + 0.08
        : -visibleWorldH * 0.5 + this.worldSpan * 0.5 - 0.04;
    this.archCenterY = w < 640 ? -0.14 : -0.28;

    const rawCellPx = (this.worldSpan / this.gridSize) * (h / Math.max(0.01, visibleWorldH));
    this.cellPx = Math.max(1.5, rawCellPx);

    return { bustFlushY: this.bustFlushY, archCenterY: this.archCenterY };
  }

  public projectClientToLocal(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    groupY: number,
  ): { x: number; y: number } | null {
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    if (nx < -1.12 || nx > 1.12 || ny < -1.12 || ny > 1.12) return null;
    return intersectNdcWithPlaneZ0(nx, ny, this.invProjMat, this.cameraY, this.cameraZ, groupY);
  }

  public blendPalette(target: HologramPalette, blend: number): void {
    lerpLinearRgb(this.activeHighlight, target.highlight, blend);
    lerpLinearRgb(this.activeMid, target.mid, blend);
    lerpLinearRgb(this.activeShadow, target.shadow, blend);
    lerpLinearRgb(this.activeAccent, target.accent, blend);
    lerpLinearRgb(this.activeScatter, target.scatter, blend);
    lerpLinearRgb(this.activeGridColor, target.gridColor, blend);
    this.activeLightMode += (target.lightMode - this.activeLightMode) * blend;
    this.activeCrimsonMode += (target.crimsonMode - this.activeCrimsonMode) * blend;
  }

  public setPaletteImmediate(target: HologramPalette): void {
    this.activeHighlight = cloneLinearRgb(target.highlight);
    this.activeMid = cloneLinearRgb(target.mid);
    this.activeShadow = cloneLinearRgb(target.shadow);
    this.activeAccent = cloneLinearRgb(target.accent);
    this.activeScatter = cloneLinearRgb(target.scatter);
    this.activeGridColor = cloneLinearRgb(target.gridColor);
    this.activeLightMode = target.lightMode;
    this.activeCrimsonMode = target.crimsonMode;
  }

  public render(params: RenderParams): void {
    const gl = this.gl;
    const pp = this.pointsProg;
    const gp = this.gridProg;
    if (!pp || !gp || !this.posBuf || !this.uvBuf) return;

    gl.clear(gl.COLOR_BUFFER_BIT);

    translationMat4(this.groupTransMat, 0, params.groupY, 0);
    multiplyMat4(this.mvMat, this.viewMat, this.groupTransMat);

    // 1. Hologram noktalarını çiz
    gl.useProgram(pp.program);

    const posLoc = pp.attribs.position;
    if (posLoc >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);
    }

    const uvLoc = pp.attribs.aGridUv;
    if (uvLoc >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, params.mapA);
    gl.uniform1i(pp.uniforms.uMapA, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, params.mapB);
    gl.uniform1i(pp.uniforms.uMapB, 1);

    gl.uniformMatrix4fv(pp.uniforms.modelViewMatrix, false, this.mvMat);
    gl.uniformMatrix4fv(pp.uniforms.projectionMatrix, false, this.projMat);

    gl.uniform1f(pp.uniforms.uModeA, params.modeA);
    gl.uniform1f(pp.uniforms.uModeB, params.modeB);
    gl.uniform1f(pp.uniforms.uMorph, params.morph);
    gl.uniform1f(pp.uniforms.uTime, params.timeSec);
    gl.uniform1f(pp.uniforms.uNow, params.nowSec);
    gl.uniform1f(pp.uniforms.uPixelRatio, this.pixelRatio);
    gl.uniform1f(pp.uniforms.uCellPx, this.cellPx);
    gl.uniform1f(pp.uniforms.uMaxPointSize, this.maxPointSize);
    gl.uniform1f(pp.uniforms.uCameraZ, this.cameraZ);
    gl.uniform1f(pp.uniforms.uGridSize, this.gridSize);
    gl.uniform1f(pp.uniforms.uScanEnabled, params.scanEnabled ? 1.0 : 0.0);
    gl.uniform1f(pp.uniforms.uLightMode, this.activeLightMode);
    gl.uniform1f(pp.uniforms.uCrimsonMode, this.activeCrimsonMode);

    gl.uniform3f(
      pp.uniforms.uHighlightColor,
      this.activeHighlight[0],
      this.activeHighlight[1],
      this.activeHighlight[2],
    );
    gl.uniform3f(pp.uniforms.uMidColor, this.activeMid[0], this.activeMid[1], this.activeMid[2]);
    gl.uniform3f(
      pp.uniforms.uShadowColor,
      this.activeShadow[0],
      this.activeShadow[1],
      this.activeShadow[2],
    );
    gl.uniform3f(
      pp.uniforms.uAccentColor,
      this.activeAccent[0],
      this.activeAccent[1],
      this.activeAccent[2],
    );
    gl.uniform3f(
      pp.uniforms.uScatterColor,
      this.activeScatter[0],
      this.activeScatter[1],
      this.activeScatter[2],
    );

    gl.uniform4fv(pp.uniforms.uImp, params.impulseRing.impPosTimeStrength);
    gl.uniform4fv(pp.uniforms.uImpV, params.impulseRing.impVelRadiusKind);

    gl.drawArrays(gl.POINTS, 0, this.pointCount);

    if (uvLoc >= 0) {
      gl.disableVertexAttribArray(uvLoc);
    }
    if (posLoc >= 0) {
      gl.disableVertexAttribArray(posLoc);
    }

    // 2. Mimari taban ızgarasını çiz (yalnızca görünürken)
    if (params.gridOpacity > 0.005 && this.gridBuf) {
      multiplyMat4(this.gridModelMat, this.groupTransMat, this.gridRotMat);
      multiplyMat4(this.gridMvMat, this.viewMat, this.gridModelMat);

      gl.useProgram(gp.program);
      const gPosLoc = gp.attribs.position;
      if (gPosLoc >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuf);
        gl.enableVertexAttribArray(gPosLoc);
        gl.vertexAttribPointer(gPosLoc, 3, gl.FLOAT, false, 0, 0);
      }

      gl.uniformMatrix4fv(gp.uniforms.modelViewMatrix, false, this.gridMvMat);
      gl.uniformMatrix4fv(gp.uniforms.projectionMatrix, false, this.projMat);
      gl.uniform3f(
        gp.uniforms.uColor,
        this.activeGridColor[0],
        this.activeGridColor[1],
        this.activeGridColor[2],
      );
      gl.uniform1f(gp.uniforms.uOpacity, params.gridOpacity);

      gl.drawArrays(gl.LINES, 0, this.gridVertexCount);

      if (gPosLoc >= 0) {
        gl.disableVertexAttribArray(gPosLoc);
      }
    }
  }

  public disposeGpuResources(): void {
    const gl = this.gl;
    this.pointsProg?.dispose();
    this.gridProg?.dispose();
    this.pointsProg = null;
    this.gridProg = null;

    if (this.posBuf) gl.deleteBuffer(this.posBuf);
    if (this.uvBuf) gl.deleteBuffer(this.uvBuf);
    if (this.gridBuf) gl.deleteBuffer(this.gridBuf);
    this.posBuf = null;
    this.uvBuf = null;
    this.gridBuf = null;

    if (this.placeholderTex) gl.deleteTexture(this.placeholderTex);
    this.placeholderTex = null;

    for (const tex of this.ownedTextures) {
      gl.deleteTexture(tex);
    }
    this.ownedTextures.clear();
  }

  public dispose(): void {
    this.disposed = true;
    this.disposeGpuResources();
  }
}
