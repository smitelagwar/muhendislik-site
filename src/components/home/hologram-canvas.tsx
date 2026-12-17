"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  buildHalftoneGridGeometry,
  clearImpulseRing,
  computeImpulsePeakEnergy,
  createImpulseRing,
  DEFAULT_SCATTER_BOOST,
  hasActiveImpulse,
  type HologramAtmosphere,
  type HologramSubject,
  MAX_IMPULSES,
  pushImpulse,
} from "@/lib/home/hologram-engine";
import { HOLOGRAM_IMAGE_URLS } from "@/lib/home/home-studio-data";
import {
  getHologramTierConfig,
  isSoftwareWebGLRenderer,
  type HologramTier,
} from "@/lib/home/hologram-tier";

interface HologramCanvasProps {
  subject: HologramSubject;
  atmosphere: HologramAtmosphere;
  scatterBoost?: number;
  containerRef: React.RefObject<HTMLElement | null>;
  tier?: HologramTier;
  onReady?: () => void;
  onContextLost?: () => void;
  onSoftwareFallback?: () => void;
}

interface HoloProbeStats {
  frames: number;
  uploads: number;
  impulses: number;
}

declare global {
  interface Window {
    __holoStats?: HoloProbeStats;
  }
}

const VERTEX_SHADER = `
  #define MAX_IMPULSES 24

  attribute vec2 aGridUv;

  uniform sampler2D uMapA;
  uniform sampler2D uMapB;
  uniform float uModeA; // 0 = yapı, 1 = klasik mermer filozof büstü, 2 = cami
  uniform float uModeB;
  uniform float uMorph;
  uniform float uTime;
  uniform float uNow;
  uniform float uPixelRatio;
  uniform float uCellPx;
  uniform float uCameraZ;
  uniform float uGridSize;
  uniform float uScanEnabled;
  uniform float uLightMode; // 0 = koyu/kızıl, 1 = beyaz müze gravür / mimari baskı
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

  // Kapalı form sönümlü yay yanıtı — GPU üzerinde durumsuz hesaplanır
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
      // 768x768 ön işlenmiş klasik mermer filozof büstü (flood-fill silueti c.a içinde)
      res.mask = smoothstep(0.08, 0.32, alphaSrc);
      res.lum = clamp(pow(max(0.0, (rawLum - 0.03) / 0.97), 0.92), 0.0, 1.0);
      res.accent = 0.0;
      res.zDepth = 0.0;
      res.isBust = 1.0;
    } else if (mode >= 1.5) {
      // Sultanahmet Camii stüdyo modeli
      res.mask = smoothstep(0.032, 0.12, rawLum);
      res.lum = clamp(pow(rawLum, 0.85) * 1.15 + edge * 0.14, 0.0, 1.0);
      float upperCrown = smoothstep(0.54, 0.84, uv.y);
      res.accent = clamp(edge * 0.40 + upperCrown * res.lum * 0.58, 0.0, 1.0);
      float domeDepth = max(0.0, 1.0 - length((uv - vec2(0.5, 0.56)) * 2.2));
      res.zDepth = domeDepth * 0.52 + res.lum * 0.28 - 0.34;
      res.isBust = 0.0;
    } else {
      // İzometrik betonarme taşıyıcı yapı modeli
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

    // Modeller arası geçişte zarif kinetik girdap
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

    // İnce dikey holografik nefes tarama bandı
    float shimmerWaveY = sin(uTime * 0.85) * 2.05;
    float waveProximity = 1.0 - smoothstep(0.0, 0.36, abs(finalPos.y - shimmerWaveY));
    float cellSeed = fract(sin(dot(aGridUv * uGridSize, vec2(127.1, 311.7))) * 43758.5453);
    vScan = waveProximity * step(0.56, cellSeed) * 0.12 * uScanEnabled;

    float darkRatio = 0.20 + pow(lum, 0.78) * 0.73;

    // Beyaz (Alabaster) modda filozof büstü için pozitif gravür tonlaması
    float bustShadow = clamp(1.0 - lum, 0.0, 1.0);
    float bustEngrave = clamp(pow(bustShadow, 0.94) * 0.85 + edge * 0.28 + silEdge * 0.22, 0.0, 1.0);
    float bustLightRatio = 0.24 + pow(bustEngrave, 0.86) * 0.67;

    // Beyaz modda mimari modeller (Yapı & Cami) için teknik blueprint çizgi ağırlığı
    float archLightRatio = 0.22 + pow(lum, 0.84) * 0.66 + edge * 0.08;
    float lightRatio = mix(archLightRatio, bustLightRatio, isBust);

    float cellRatio = mix(darkRatio, lightRatio, uLightMode);

    float scatterScale = mix(1.0, 0.72, clamp(energy * 0.88, 0.0, 1.0));
    float perspectiveRatio = uCameraZ / max(1.4, -mvPosition.z);
    float ptSize = uCellPx * cellRatio * scatterScale * perspectiveRatio * uPixelRatio;

    gl_PointSize = clamp(ptSize, 0.90 * uPixelRatio, uCellPx * 0.94 * uPixelRatio);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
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

function getPaletteUniforms(atmosphere: HologramAtmosphere, subject: HologramSubject) {
  if (atmosphere === "crimson") {
    return {
      highlight: new THREE.Color("#FFFDF8"),
      mid: new THREE.Color("#FCD2BC"),
      shadow: new THREE.Color("#E68265"),
      accent: new THREE.Color("#F59E0B"),
      scatter: new THREE.Color("#FFE8CA"),
      gridColor: new THREE.Color("#F6C3A4"),
      lightMode: 0.0,
      crimsonMode: 1.0,
    };
  }
  if (atmosphere === "alabaster") {
    if (subject === "building") {
      return {
        highlight: new THREE.Color("#0F1E3D"),
        mid: new THREE.Color("#2563EB"),
        shadow: new THREE.Color("#93B4E8"),
        accent: new THREE.Color("#C2410C"),
        scatter: new THREE.Color("#EA580C"),
        gridColor: new THREE.Color("#2563EB"),
        lightMode: 1.0,
        crimsonMode: 0.0,
      };
    }
    if (subject === "mosque") {
      return {
        highlight: new THREE.Color("#0C223B"),
        mid: new THREE.Color("#0369A1"),
        shadow: new THREE.Color("#7FB3D5"),
        accent: new THREE.Color("#B45309"),
        scatter: new THREE.Color("#D97706"),
        gridColor: new THREE.Color("#0369A1"),
        lightMode: 1.0,
        crimsonMode: 0.0,
      };
    }
    return {
      highlight: new THREE.Color("#1D1B1A"),
      mid: new THREE.Color("#504942"),
      shadow: new THREE.Color("#BEB4A8"),
      accent: new THREE.Color("#C2410C"),
      scatter: new THREE.Color("#C2410C"),
      gridColor: new THREE.Color("#504942"),
      lightMode: 1.0,
      crimsonMode: 0.0,
    };
  }
  return {
    highlight: new THREE.Color("#FAF6EE"),
    mid: new THREE.Color("#C4BCB0"),
    shadow: new THREE.Color("#534D45"),
    accent: new THREE.Color("#F59E0B"),
    scatter: new THREE.Color("#FDE68A"),
    gridColor: new THREE.Color("#F59E0B"),
    lightMode: 0.0,
    crimsonMode: 0.0,
  };
}

function subjectToMode(s: HologramSubject): number {
  if (s === "bust") return 1;
  if (s === "mosque") return 2;
  return 0;
}

function createPlaceholderTexture(): THREE.DataTexture {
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
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

async function loadPackedDataTexture(
  url: string,
  signal: AbortSignal,
): Promise<{ texture: THREE.Texture; bitmap: ImageBitmap }> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Hologram dokusu yüklenemedi: ${url} (${res.status})`);
  }
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob, {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
    imageOrientation: "flipY",
  });
  const tex = new THREE.Texture(bitmap);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.premultiplyAlpha = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return { texture: tex, bitmap };
}

export function HologramCanvas({
  subject,
  atmosphere,
  scatterBoost = DEFAULT_SCATTER_BOOST,
  containerRef,
  tier = "full",
  onReady,
  onContextLost,
  onSoftwareFallback,
}: HologramCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HologramSubject>(subject);
  const atmosphereRef = useRef<HologramAtmosphere>(atmosphere);
  const scatterBoostRef = useRef<number>(scatterBoost);
  const onReadyRef = useRef(onReady);
  const onContextLostRef = useRef(onContextLost);
  const onSoftwareFallbackRef = useRef(onSoftwareFallback);
  const wakeRef = useRef<(() => void) | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    subjectRef.current = subject;
    atmosphereRef.current = atmosphere;
    scatterBoostRef.current = scatterBoost;
    onReadyRef.current = onReady;
    onContextLostRef.current = onContextLost;
    onSoftwareFallbackRef.current = onSoftwareFallback;
    wakeRef.current?.();
  }, [subject, atmosphere, scatterBoost, onReady, onContextLost, onSoftwareFallback]);

  useEffect(() => {
    const mountNode = mountRef.current;
    if (!mountNode) return;
    const mount: HTMLDivElement = mountNode;

    const tierConfig = getHologramTierConfig(tier);
    const gridSize = tierConfig.gridSize;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scanEnabled = tierConfig.allowScan && !prefersReducedMotion;
    const probeEnabled = process.env.NEXT_PUBLIC_PERF_PROBE === "1";

    const stats: HoloProbeStats =
      probeEnabled && typeof window !== "undefined"
        ? (window.__holoStats = { frames: 0, uploads: 0, impulses: 0 })
        : { frames: 0, uploads: 0, impulses: 0 };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: tierConfig.powerPreference,
      });
    } catch {
      queueMicrotask(() => {
        setWebglUnavailable(true);
        onSoftwareFallbackRef.current?.();
      });
      return;
    }

    // Tek bağlam üzerinden yazılım WebGL tespiti (ayrı test bağlamı açılmaz)
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? "");
      if (isSoftwareWebGLRenderer(gpu)) {
        renderer.dispose();
        queueMicrotask(() => {
          onSoftwareFallbackRef.current?.();
        });
        return;
      }
    } catch {
      // GPU bilgisi okunamazsa mevcut bağlamla devam et
    }

    let currentMaxDpr = Math.min(window.devicePixelRatio || 1, tierConfig.maxDpr);
    renderer.setPixelRatio(currentMaxDpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.setAttribute("aria-hidden", "true");
    mount.appendChild(canvas);

    let disposed = false;
    let contextIsLost = false;
    let readySignaled = false;
    const abortController = new AbortController();

    const notifyReadyOnce = () => {
      if (readySignaled || disposed || contextIsLost) return;
      readySignaled = true;
      mount.setAttribute("data-ready", "true");
      onReadyRef.current?.();
    };

    const clockOriginMs = performance.now();
    const getNowSec = () => (performance.now() - clockOriginMs) / 1000;

    const impulseRing = createImpulseRing();
    const impUniformArray = Array.from(
      { length: MAX_IMPULSES },
      () => new THREE.Vector4(0, 0, 0, 0),
    );
    const impVelUniformArray = Array.from(
      { length: MAX_IMPULSES },
      () => new THREE.Vector4(0, 0, 0, 0),
    );

    const WORLD_SPAN = 4.1;
    const gridData = buildHalftoneGridGeometry(gridSize, WORLD_SPAN);

    let currentSubject: HologramSubject = subjectRef.current;
    let prevSubject: HologramSubject = currentSubject;
    let morphProgress = 1.0;
    let colorTransitionTimer = 0.0;
    let pendingMorphTarget: HologramSubject | null = null;
    let pendingMorphWaitStartMs = 0;
    let forceSingleRender = true;

    let scene!: THREE.Scene;
    let camera!: THREE.PerspectiveCamera;
    let geometry!: THREE.BufferGeometry;
    let material!: THREE.ShaderMaterial;
    let holoGroup!: THREE.Group;
    let datumGrid!: THREE.LineSegments;
    let gridGeo!: THREE.BufferGeometry;
    let gridMat!: THREE.LineBasicMaterial;
    let placeholderTex!: THREE.DataTexture;
    let subjectMaps!: Record<HologramSubject, THREE.Texture>;
    const loadedTextures: THREE.Texture[] = [];
    const loadedBitmaps: ImageBitmap[] = [];
    const requestedTextures = new Set<HologramSubject>();
    const readyTextures = new Set<HologramSubject>();

    let bustFlushY = -0.26;
    let archCenterY = -0.22;
    let lastAtmosphere = atmosphereRef.current;
    let lastPaletteSubject = currentSubject;
    let targetPalette = getPaletteUniforms(lastAtmosphere, lastPaletteSubject);
    let prefetchIdleId: number | null = null;
    let prefetchTimerId: number | null = null;

    const scheduleIdlePrefetch = () => {
      if (tier !== "full" || disposed) return;
      if (prefetchIdleId !== null || prefetchTimerId !== null) return;
      const runPrefetch = () => {
        prefetchIdleId = null;
        prefetchTimerId = null;
        if (disposed) return;
        ensureSubjectTexture("building");
        ensureSubjectTexture("mosque");
      };
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (typeof win.requestIdleCallback === "function") {
        prefetchIdleId = win.requestIdleCallback(runPrefetch, { timeout: 3000 });
      } else {
        prefetchTimerId = window.setTimeout(runPrefetch, 800);
      }
    };

    const ensureSubjectTexture = (key: HologramSubject) => {
      if (requestedTextures.has(key)) return;
      requestedTextures.add(key);
      void loadPackedDataTexture(HOLOGRAM_IMAGE_URLS[key], abortController.signal)
        .then(({ texture: tex, bitmap }) => {
          if (disposed) {
            tex.dispose();
            bitmap.close();
            return;
          }
          subjectMaps[key] = tex;
          loadedTextures.push(tex);
          loadedBitmaps.push(bitmap);
          readyTextures.add(key);
          mount.setAttribute(`data-${key}-ready`, "true");

          if (pendingMorphTarget === key) {
            pendingMorphTarget = null;
            startMorphTo(key);
            forceSingleRender = true;
            scheduleTick();
          } else if (currentSubject === key) {
            material.uniforms.uMapB.value = tex;
            if (morphProgress >= 0.99) {
              material.uniforms.uMapA.value = tex;
            }
            colorTransitionTimer = Math.max(colorTransitionTimer, 0.35);
            forceSingleRender = true;
            scheduleTick();
            window.requestAnimationFrame(() => {
              notifyReadyOnce();
              scheduleIdlePrefetch();
            });
          }
        })
        .catch(() => {
          // İptal veya ağ hatasında yer tutucuyla devam et
        });
    };

    const startMorphTo = (target: HologramSubject) => {
      prevSubject = currentSubject;
      currentSubject = target;
      material.uniforms.uMapA.value = subjectMaps[prevSubject];
      material.uniforms.uMapB.value = subjectMaps[currentSubject];
      material.uniforms.uModeA.value = subjectToMode(prevSubject);
      material.uniforms.uModeB.value = subjectToMode(currentSubject);
      morphProgress = 0.0;
      material.uniforms.uMorph.value = 0.0;
      colorTransitionTimer = 0.9;
    };

    const triggerMorphTo = (target: HologramSubject) => {
      ensureSubjectTexture(target);
      if (!readyTextures.has(target)) {
        // Çift geçiş olmaması için doku hazır olana kadar bekle (en fazla 1000 ms)
        pendingMorphTarget = target;
        pendingMorphWaitStartMs = performance.now();
        return;
      }
      pendingMorphTarget = null;
      startMorphTo(target);
    };

    const initGpuResources = () => {
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
      camera.position.set(0, 0, 6.72);

      placeholderTex = createPlaceholderTexture();
      subjectMaps = {
        building: placeholderTex,
        bust: placeholderTex,
        mosque: placeholderTex,
      };
      requestedTextures.clear();
      readyTextures.clear();

      geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(gridData.positions, 3));
      geometry.setAttribute("aGridUv", new THREE.BufferAttribute(gridData.gridUvs, 2));

      const initialPalette = getPaletteUniforms(atmosphereRef.current, currentSubject);
      targetPalette = initialPalette;
      lastAtmosphere = atmosphereRef.current;
      lastPaletteSubject = currentSubject;

      material = new THREE.ShaderMaterial({
        uniforms: {
          uMapA: { value: subjectMaps[currentSubject] },
          uMapB: { value: subjectMaps[currentSubject] },
          uModeA: { value: subjectToMode(currentSubject) },
          uModeB: { value: subjectToMode(currentSubject) },
          uMorph: { value: 1.0 },
          uTime: { value: 0 },
          uNow: { value: getNowSec() },
          uPixelRatio: { value: currentMaxDpr },
          uCellPx: { value: 3.25 },
          uCameraZ: { value: 6.72 },
          uGridSize: { value: gridSize },
          uScanEnabled: { value: scanEnabled ? 1.0 : 0.0 },
          uLightMode: { value: initialPalette.lightMode },
          uCrimsonMode: { value: initialPalette.crimsonMode },
          uHighlightColor: { value: initialPalette.highlight.clone() },
          uMidColor: { value: initialPalette.mid.clone() },
          uShadowColor: { value: initialPalette.shadow.clone() },
          uAccentColor: { value: initialPalette.accent.clone() },
          uScatterColor: { value: initialPalette.scatter.clone() },
          uImp: { value: impUniformArray },
          uImpV: { value: impVelUniformArray },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });

      holoGroup = new THREE.Group();
      const pointsMesh = new THREE.Points(geometry, material);
      pointsMesh.frustumCulled = false;
      holoGroup.add(pointsMesh);

      const gridLines: number[] = [];
      const gridExtent = 2.0;
      const gridStep = 0.5;
      const gridY = -1.65;
      for (let v = -gridExtent; v <= gridExtent + 0.001; v += gridStep) {
        gridLines.push(-gridExtent, gridY, v, gridExtent, gridY, v);
        gridLines.push(v, gridY, -gridExtent, v, gridY, gridExtent);
      }
      gridGeo = new THREE.BufferGeometry();
      gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridLines, 3));
      gridMat = new THREE.LineBasicMaterial({
        color: initialPalette.gridColor.clone(),
        transparent: true,
        opacity: currentSubject === "bust" ? 0.0 : 0.14,
        depthWrite: false,
      });
      datumGrid = new THREE.LineSegments(gridGeo, gridMat);
      datumGrid.rotation.y = -0.68;
      datumGrid.rotation.x = 0.34;
      datumGrid.visible = currentSubject !== "bust";
      holoGroup.add(datumGrid);

      scene.add(holoGroup);

      ensureSubjectTexture(currentSubject);
      if (currentSubject !== "bust") {
        ensureSubjectTexture("bust");
      }
    };

    const disposeGpuResources = () => {
      geometry?.dispose();
      material?.dispose();
      gridGeo?.dispose();
      gridMat?.dispose();
      placeholderTex?.dispose();
      for (const tex of loadedTextures.splice(0)) {
        tex.dispose();
      }
      for (const bmp of loadedBitmaps.splice(0)) {
        bmp.close();
      }
    };

    const resize = () => {
      if (!renderer || !camera || !material || !holoGroup || contextIsLost) return;
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      renderer.setPixelRatio(currentMaxDpr);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.aspect = aspect;

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const minZForWidth = (WORLD_SPAN * 0.485) / Math.max(0.25, tanHalfFov * aspect);

      if (width < 640) {
        camera.position.z = Math.min(8.4, Math.max(6.15, minZForWidth));
        camera.position.y = 0.0;
      } else if (width < 1024) {
        camera.position.z = Math.max(6.75, minZForWidth);
        camera.position.y = 0.0;
      } else {
        camera.position.z = Math.max(6.95, minZForWidth);
        camera.position.y = 0.0;
      }
      camera.updateProjectionMatrix();

      const visibleWorldH = 2 * camera.position.z * tanHalfFov;
      bustFlushY =
        width < 640
          ? -visibleWorldH * 0.5 + WORLD_SPAN * 0.5 + 0.08
          : -visibleWorldH * 0.5 + WORLD_SPAN * 0.5 - 0.04;
      archCenterY = width < 640 ? -0.14 : -0.28;

      const cellPx = (WORLD_SPAN / gridSize) * (height / Math.max(0.01, visibleWorldH));
      material.uniforms.uCellPx.value = Math.max(1.5, cellPx);
      material.uniforms.uCameraZ.value = camera.position.z;
      material.uniforms.uPixelRatio.value = currentMaxDpr;

      holoGroup.position.set(0, currentSubject === "bust" ? bustFlushY : archCenterY, 0);
      holoGroup.updateMatrixWorld();
    };

    initGpuResources();
    resize();

    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2(99, 99);
    const interactPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const planeHit = new THREE.Vector3();
    const localHit = new THREE.Vector3();
    const invMatrix = new THREE.Matrix4();

    let hasPrevLocal = false;
    let prevLocalX = 0;
    let prevLocalY = 0;
    let smoothPtrVx = 0;
    let smoothPtrVy = 0;
    let lastTrailImpulseMs = 0;

    type TouchGestureMode = "pending" | "drag" | "scroll";
    let touchState: {
      id: number;
      startX: number;
      startY: number;
      startMs: number;
      lastX: number;
      lastY: number;
      mode: TouchGestureMode;
    } | null = null;

    const projectClientToLocal = (clientX: number, clientY: number): { x: number; y: number } | null => {
      if (!camera || !holoGroup) return null;
      const rect = mount.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      if (nx < -1.12 || nx > 1.12 || ny < -1.12 || ny > 1.12) return null;
      ndcPointer.set(nx, ny);
      raycaster.setFromCamera(ndcPointer, camera);
      if (!raycaster.ray.intersectPlane(interactPlane, planeHit)) return null;
      invMatrix.copy(holoGroup.matrixWorld).invert();
      localHit.copy(planeHit).applyMatrix4(invMatrix);
      return { x: localHit.x, y: localHit.y };
    };

    let lastAttrUpdateMs = 0;

    const emitShockwaveAt = (clientX: number, clientY: number) => {
      if (prefersReducedMotion || contextIsLost) return;
      const hit = projectClientToLocal(clientX, clientY);
      if (!hit) return;
      pushImpulse(impulseRing, hit.x, hit.y, getNowSec(), 0.72, 0, 0, 2.35, 0);
      stats.impulses += 1;
      lastAttrUpdateMs = 0;
      forceSingleRender = true;
      scheduleTick();
    };

    const emitTrailImpulseAt = (clientX: number, clientY: number, dtSec: number) => {
      if (prefersReducedMotion || contextIsLost) return;
      const nowMs = performance.now();
      if (nowMs - lastTrailImpulseMs < 72) return;
      const hit = projectClientToLocal(clientX, clientY);
      if (!hit) return;

      if (hasPrevLocal) {
        const safeDt = Math.max(dtSec, 0.016);
        const rawVx = (hit.x - prevLocalX) / safeDt;
        const rawVy = (hit.y - prevLocalY) / safeDt;
        const velBlend = 1 - Math.exp(-16 * safeDt);
        smoothPtrVx += (THREE.MathUtils.clamp(rawVx, -12, 12) - smoothPtrVx) * velBlend;
        smoothPtrVy += (THREE.MathUtils.clamp(rawVy, -12, 12) - smoothPtrVy) * velBlend;
      } else {
        smoothPtrVx = 0;
        smoothPtrVy = 0;
        hasPrevLocal = true;
      }
      prevLocalX = hit.x;
      prevLocalY = hit.y;

      const boost = THREE.MathUtils.clamp(scatterBoostRef.current, 0.4, 2.0);
      const speed = Math.hypot(smoothPtrVx, smoothPtrVy);
      const speedNorm = THREE.MathUtils.clamp(speed / 5.5, 0.12, 1.8);
      const radius = 0.78 + boost * 0.44;
      const strength = THREE.MathUtils.clamp(speedNorm * (0.48 + boost * 0.24), 0.14, 0.95);

      pushImpulse(
        impulseRing,
        hit.x,
        hit.y,
        getNowSec(),
        strength,
        smoothPtrVx,
        smoothPtrVy,
        radius,
        1,
      );
      lastTrailImpulseMs = nowMs;
      stats.impulses += 1;
      lastAttrUpdateMs = 0;
      forceSingleRender = true;
      scheduleTick();
    };

    const interactionTarget = containerRef.current ?? mount;

    const isIgnoredTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && el.closest('button, a, input, label, [role="region"]'));
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (isIgnoredTarget(ev.target)) return;
      if (ev.pointerType === "touch") {
        // Dokunmatikte pointerdown hiçbir şey tetiklemez; tap veya yatay sürükleme sonradan ayrılır
        touchState = {
          id: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          startMs: performance.now(),
          lastX: ev.clientX,
          lastY: ev.clientY,
          mode: "pending",
        };
        hasPrevLocal = false;
        return;
      }
      emitShockwaveAt(ev.clientX, ev.clientY);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") {
        if (!touchState || ev.pointerId !== touchState.id) return;
        touchState.lastX = ev.clientX;
        touchState.lastY = ev.clientY;
        const dx = ev.clientX - touchState.startX;
        const dy = ev.clientY - touchState.startY;
        const dist = Math.hypot(dx, dy);

        if (touchState.mode === "pending" && dist > 10) {
          touchState.mode = Math.abs(dx) > Math.abs(dy) * 1.5 ? "drag" : "scroll";
        }
        if (touchState.mode === "drag") {
          emitTrailImpulseAt(ev.clientX, ev.clientY, 0.072);
        }
        return;
      }

      if (isIgnoredTarget(ev.target)) {
        hasPrevLocal = false;
        return;
      }
      emitTrailImpulseAt(ev.clientX, ev.clientY, 0.072);
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") {
        if (!touchState || ev.pointerId !== touchState.id) return;
        const elapsedMs = performance.now() - touchState.startMs;
        const dist = Math.hypot(ev.clientX - touchState.startX, ev.clientY - touchState.startY);
        if (touchState.mode === "pending" && elapsedMs <= 250 && dist <= 10) {
          emitShockwaveAt(ev.clientX, ev.clientY);
        }
        touchState = null;
        hasPrevLocal = false;
      }
    };

    const onPointerCancel = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") {
        if (touchState && ev.pointerId === touchState.id) {
          touchState = null;
        }
        hasPrevLocal = false;
      }
    };

    const onPointerLeave = (ev: PointerEvent) => {
      if (ev.pointerType !== "touch") {
        hasPrevLocal = false;
      }
    };

    interactionTarget.addEventListener("pointerdown", onPointerDown, { passive: true });
    interactionTarget.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    interactionTarget.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let isInViewport = true;
    let isTabVisible = typeof document !== "undefined" ? !document.hidden : true;
    let isScrolling = false;
    let scrollTimerId = 0;
    let rafId = 0;
    let isScheduled = false;
    let lastTimeMs = performance.now();
    let lastRenderMs = 0;

    // Uyarlanabilir DPR düşürme penceresi (yalnız aktif animasyon karelerinde ölçülür)
    const activeFrameDurations: number[] = [];
    let lastActiveFrameMs = 0;

    function clearPendingTimers() {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      isScheduled = false;
    }

    const onScroll = () => {
      isScrolling = true;
      window.clearTimeout(scrollTimerId);
      scrollTimerId = window.setTimeout(() => {
        isScrolling = false;
        if (!disposed && isInViewport && isTabVisible && !contextIsLost) {
          lastTimeMs = performance.now();
          scheduleTick();
        }
      }, 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const isZeroBox = entry.boundingClientRect.width === 0 && entry.boundingClientRect.height === 0;
        isInViewport = isZeroBox || (entry.isIntersecting && entry.intersectionRatio >= 0.15);
        if (isInViewport && isTabVisible && !isScrolling && !contextIsLost) {
          lastTimeMs = performance.now();
          scheduleTick();
        } else if (!isInViewport) {
          clearPendingTimers();
        }
      },
      { threshold: [0, 0.15] },
    );
    intersectionObserver.observe(interactionTarget);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isInViewport && isTabVisible && !isScrolling && !contextIsLost) {
        lastTimeMs = performance.now();
        scheduleTick();
      } else if (!isTabVisible) {
        clearPendingTimers();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextIsLost = true;
      readySignaled = false;
      clearPendingTimers();
      mount.removeAttribute("data-ready");
      onContextLostRef.current?.();
    };

    const onContextRestored = () => {
      if (disposed) return;
      contextIsLost = false;
      clearImpulseRing(impulseRing);
      disposeGpuResources();
      initGpuResources();
      resize();
      forceSingleRender = true;
      void renderer.compileAsync(scene, camera).then(() => {
        if (!disposed && !contextIsLost) {
          scheduleTick();
        }
      });
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      forceSingleRender = true;
      scheduleTick();
    });
    resizeObserver.observe(mount);

    function syncImpulseUniforms() {
      for (let i = 0; i < MAX_IMPULSES; i++) {
        const off = i * 4;
        impUniformArray[i].set(
          impulseRing.impPosTimeStrength[off],
          impulseRing.impPosTimeStrength[off + 1],
          impulseRing.impPosTimeStrength[off + 2],
          impulseRing.impPosTimeStrength[off + 3],
        );
        impVelUniformArray[i].set(
          impulseRing.impVelRadiusKind[off],
          impulseRing.impVelRadiusKind[off + 1],
          impulseRing.impVelRadiusKind[off + 2],
          impulseRing.impVelRadiusKind[off + 3],
        );
      }
    }

    function checkAdaptiveQuality(nowMs: number, isActiveAnim: boolean) {
      if (!isActiveAnim || currentMaxDpr <= 1.0) {
        lastActiveFrameMs = 0;
        return;
      }
      if (lastActiveFrameMs > 0) {
        const frameSpan = nowMs - lastActiveFrameMs;
        if (frameSpan > 0 && frameSpan < 200) {
          activeFrameDurations.push(frameSpan);
          if (activeFrameDurations.length > 30) {
            activeFrameDurations.shift();
          }
          if (activeFrameDurations.length === 30) {
            const avg =
              activeFrameDurations.reduce((acc, v) => acc + v, 0) / activeFrameDurations.length;
            if (avg > 22) {
              currentMaxDpr = Math.max(1.0, Number((currentMaxDpr - 0.25).toFixed(2)));
              activeFrameDurations.length = 0;
              resize();
            }
          }
        }
      }
      lastActiveFrameMs = nowMs;
    }

    let compiledReady = false;

    function runTick() {
      isScheduled = false;
      if (disposed || contextIsLost || !compiledReady || !isInViewport || !isTabVisible || isScrolling) {
        return;
      }

      const nowMs = performance.now();
      const nowSec = getNowSec();

      if (subjectRef.current !== currentSubject && pendingMorphTarget !== subjectRef.current) {
        triggerMorphTo(subjectRef.current);
      }
      if (pendingMorphTarget) {
        if (readyTextures.has(pendingMorphTarget) || nowMs - pendingMorphWaitStartMs >= 1000) {
          const target = pendingMorphTarget;
          pendingMorphTarget = null;
          startMorphTo(target);
        }
      }

      if (atmosphereRef.current !== lastAtmosphere || currentSubject !== lastPaletteSubject) {
        lastAtmosphere = atmosphereRef.current;
        lastPaletteSubject = currentSubject;
        targetPalette = getPaletteUniforms(lastAtmosphere, lastPaletteSubject);
        colorTransitionTimer = 0.85;
      }

      const activeImp = !prefersReducedMotion && hasActiveImpulse(impulseRing, nowSec);
      const activeMotion =
        activeImp || morphProgress < 1.0 || colorTransitionTimer > 0 || pendingMorphTarget !== null;

      // "full" katmanda yalnızca parıltı aktifken 30 fps üst sınırı (rAF hizalı)
      if (!activeMotion && !forceSingleRender && scanEnabled && nowMs - lastRenderMs < 33) {
        scheduleTick();
        return;
      }

      const rawDt = Math.min((nowMs - lastTimeMs) / 1000, 0.25);
      lastTimeMs = nowMs;
      forceSingleRender = false;

      if (morphProgress < 1.0) {
        morphProgress = Math.min(1.0, morphProgress + Math.min(rawDt, 0.16) * 2.25);
        material.uniforms.uMorph.value = morphProgress;
      }

      if (colorTransitionTimer > 0) {
        colorTransitionTimer = Math.max(0, colorTransitionTimer - rawDt);
        const colorBlend = 1 - Math.exp(-8.5 * rawDt);
        material.uniforms.uHighlightColor.value.lerp(targetPalette.highlight, colorBlend);
        material.uniforms.uMidColor.value.lerp(targetPalette.mid, colorBlend);
        material.uniforms.uShadowColor.value.lerp(targetPalette.shadow, colorBlend);
        material.uniforms.uAccentColor.value.lerp(targetPalette.accent, colorBlend);
        material.uniforms.uScatterColor.value.lerp(targetPalette.scatter, colorBlend);
        material.uniforms.uLightMode.value +=
          (targetPalette.lightMode - material.uniforms.uLightMode.value) * colorBlend;
        material.uniforms.uCrimsonMode.value +=
          (targetPalette.crimsonMode - material.uniforms.uCrimsonMode.value) * colorBlend;
        gridMat.color.lerp(targetPalette.gridColor, colorBlend);

        const targetGridOpacity = currentSubject === "bust" ? 0.0 : 0.14;
        const currentGridOpacity = gridMat.opacity ?? 0;
        const nextGridOpacity = currentGridOpacity + (targetGridOpacity - currentGridOpacity) * colorBlend;
        gridMat.opacity = nextGridOpacity;
        datumGrid.visible = nextGridOpacity > 0.005;

        const targetHoloY = currentSubject === "bust" ? bustFlushY : archCenterY;
        holoGroup.position.y += (targetHoloY - holoGroup.position.y) * colorBlend;
      } else {
        holoGroup.position.y = currentSubject === "bust" ? bustFlushY : archCenterY;
      }

      holoGroup.position.x = 0;
      holoGroup.rotation.set(0, 0, 0);
      holoGroup.updateMatrixWorld();

      syncImpulseUniforms();
      material.uniforms.uNow.value = nowSec;
      material.uniforms.uTime.value = prefersReducedMotion ? 0 : nowSec;

      const peakEnergy = prefersReducedMotion ? 0 : computeImpulsePeakEnergy(impulseRing, nowSec);

      if (nowMs - lastAttrUpdateMs > 180 || !activeImp) {
        lastAttrUpdateMs = nowMs;
        mount.setAttribute("data-subject", currentSubject);
        mount.setAttribute("data-atmosphere", atmosphereRef.current);
        mount.setAttribute("data-dispersion", peakEnergy.toFixed(4));
        mount.setAttribute("data-rotation", "static");
      }

      renderer.render(scene, camera);
      lastRenderMs = nowMs;
      stats.frames += 1;

      if (readyTextures.has(currentSubject)) {
        notifyReadyOnce();
      }

      checkAdaptiveQuality(nowMs, activeImp || morphProgress < 1.0);

      const stillNeedsLoop =
        activeImp ||
        morphProgress < 1.0 ||
        colorTransitionTimer > 0 ||
        pendingMorphTarget !== null ||
        scanEnabled;

      if (stillNeedsLoop) {
        scheduleTick();
      }
    }

    function scheduleTick() {
      if (disposed || contextIsLost || !compiledReady || !isInViewport || !isTabVisible || isScrolling) {
        return;
      }
      if (isScheduled) return;
      isScheduled = true;
      rafId = window.requestAnimationFrame(runTick);
    }

    wakeRef.current = () => {
      colorTransitionTimer = Math.max(colorTransitionTimer, 0.85);
      forceSingleRender = true;
      scheduleTick();
    };

    void renderer.compileAsync(scene, camera).then(() => {
      if (disposed || contextIsLost) return;
      compiledReady = true;
      forceSingleRender = true;
      runTick();
    });

    return () => {
      disposed = true;
      abortController.abort();
      wakeRef.current = null;
      clearPendingTimers();
      window.clearTimeout(scrollTimerId);
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (prefetchIdleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(prefetchIdleId);
      }
      if (prefetchTimerId !== null) {
        window.clearTimeout(prefetchTimerId);
      }
      window.removeEventListener("scroll", onScroll);
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();
      interactionTarget.removeEventListener("pointerdown", onPointerDown);
      interactionTarget.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      interactionTarget.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      disposeGpuResources();
      renderer.dispose();
      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, [containerRef, tier]);

  if (webglUnavailable) {
    return (
      <div
        data-testid="hologram-fallback"
        className="flex h-full w-full items-center justify-center bg-[var(--hp-bg-page)]"
      >
        <div className="max-w-sm px-4 text-center text-sm text-[var(--hp-ink-secondary)]">
          Hologram görünümü için tarayıcınızda WebGL desteği gereklidir.
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="hologram-canvas"
      data-subject={subject}
      data-atmosphere={atmosphere}
      data-dispersion="0.0000"
      data-rotation="static"
      className="h-full w-full touch-pan-y select-none"
    />
  );
}
