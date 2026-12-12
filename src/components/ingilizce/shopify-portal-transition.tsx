"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  computePortalBufferDimensions,
  computePortalMaxRadius,
  DEFAULT_PORTAL_ORIGIN,
  evaluatePortalRevealFrame,
  PORTAL_REDUCED_DURATION_MS,
  PORTAL_TRANSITION_DURATION_MS,
  type PortalOrigin,
} from "@/lib/ingilizce/portal-transition";

interface ShopifyPortalTransitionProps {
  active: boolean;
  /** Normalized press coordinates in viewport CSS space [0..1] x [0..1] */
  origin?: PortalOrigin;
  onComplete: () => void;
  /** Optional imperative progress hook so the underlying app container can sync its subtle settle */
  onFrame?: (appScale: number, appOpacity: number) => void;
}

const VERTEX_SHADER_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

/**
 * Tactile press-origin organic tear-open WebGL fragment shader:
 * - Punctures directly at the exact finger/click origin (uOrigin in GL UV space)
 * - Combines domain-warped fBm turbulence with sharp fibrous paper/obsidian tear ridges
 *   and radial fracture tension lines so the dark surface literally rips open outward
 * - Casts a subtle lifted-edge contact shadow just inside the tear and a crisp fibrous
 *   silver-white torn edge along the ripping frontier
 * - Clean premultiplied alpha transparency reveals the live app directly underneath
 */
const FRAGMENT_SHADER_SRC = `
  precision mediump float;

  varying vec2 vUv;
  uniform float uExpansion;
  uniform float uMaxRadius;
  uniform float uAspect;
  uniform float uTime;
  uniform float uRimIntensity;
  uniform vec2 uOrigin;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  float ridgedFbm(vec2 p) {
    float v = 0.0;
    float amp = 0.55;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      float n = noise(p);
      float ridge = 1.0 - abs(n * 2.0 - 1.0);
      v += amp * ridge * ridge;
      p = rot * p * 2.18 + vec2(4.1, 2.7);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv - uOrigin;
    if (uAspect >= 1.0) {
      p.x *= uAspect;
    } else {
      p.y /= uAspect;
    }

    float dist = length(p);
    float angle = atan(p.y, p.x);

    // Polar-coupled fibrous tear displacement so cracks radiate organically from the finger puncture
    vec2 radialDir = p / max(dist, 0.0001);
    vec2 q = vec2(
      fbm(p * 3.4 + vec2(0.0, uTime * 0.22)),
      fbm(p * 3.4 + vec2(5.2, 1.3) - vec2(uTime * 0.16, 0.0))
    );
    float macroTear = fbm(p * 4.2 + 1.15 * q);
    float sharpRidge = ridgedFbm(p * 7.8 + q * 1.4);
    float fineFiber = fbm(p * 17.0 - q * 1.2 + radialDir * 0.8);

    // Organic jagged fracture lobes radiating around the press point
    float radialSplits =
      0.045 * sin(angle * 3.0 + 0.65) +
      0.032 * cos(angle * 5.0 - 1.15) +
      0.024 * sin(angle * 8.0 + macroTear * 4.5);

    // Tear character ramps rapidly right after fingertip puncture so even the initial rip looks torn
    float tearRamp = smoothstep(0.0, 0.075, uExpansion);
    float noiseOffset = (
      (macroTear - 0.5) * 0.24 +
      (sharpRidge - 0.45) * 0.14 +
      (fineFiber - 0.5) * 0.055 +
      radialSplits
    ) * tearRamp;

    // Slight initial puncture seed (~0.022) so the first frame immediately breaks open under the finger
    float radius = 0.018 * smoothstep(0.0, 0.02, uExpansion) + uExpansion * uMaxRadius;
    float d = dist - (radius + noiseOffset);

    // Crisp torn-edge cut: 0 = revealed live app inside the rip, 1 = obsidian sheet (#050507) outside
    float veilAlpha = smoothstep(-0.008, 0.014, d);

    // Physical lifted-edge contact shadow just inside the torn rim (gives real 3D paper/sheet depth)
    float underShadow = exp(-max(-d, 0.0) * 44.0) * smoothstep(0.006, -0.004, d) * 0.46 * uRimIntensity;

    // Crisp fibrous torn-edge deckle + fine silver-platinum frayed threads along the ripping boundary
    float edgeBand = exp(-abs(d) * 76.0);
    float fiberFringe = pow(clamp(edgeBand * (0.62 + 0.85 * sharpRidge) * (0.7 + 0.55 * fineFiber), 0.0, 1.0), 1.15);
    float outerTension = exp(-max(d, -0.012) * 18.0) * smoothstep(-0.04, 0.012, d) * (0.4 + 0.85 * macroTear);
    float microFray = pow(clamp(fineFiber * sharpRidge * 1.55, 0.0, 1.0), 3.0) * exp(-abs(d - 0.004) * 34.0) * 1.35;

    float glowEnergy = clamp((fiberFringe * 0.98 + outerTension * 0.34 + microFray) * uRimIntensity, 0.0, 1.0);
    glowEnergy *= smoothstep(0.0, 0.015, uExpansion);

    vec3 obsidian = vec3(0.0196, 0.0196, 0.0275);
    vec3 tornFiber = vec3(0.86, 0.88, 0.92);
    vec3 warmPaperEdge = vec3(0.98, 0.96, 0.92);
    vec3 peakWhite = vec3(1.0, 0.995, 0.985);

    vec3 rimColor = mix(tornFiber, warmPaperEdge, clamp(macroTear * 0.78, 0.0, 1.0));
    rimColor = mix(rimColor, peakWhite, clamp(fiberFringe * 0.86 + microFray * 0.65, 0.0, 1.0));

    // Premultiplied alpha composite: obsidian veil + subtle inner lifted-sheet shadow + crisp fibrous tear rim
    float baseAlpha = clamp(veilAlpha + underShadow * (1.0 - veilAlpha), 0.0, 1.0);
    float outAlpha = clamp(baseAlpha + glowEnergy * (1.0 - baseAlpha * 0.25), 0.0, 1.0);
    vec3 outRgb = obsidian * baseAlpha + rimColor * glowEnergy;

    gl_FragColor = vec4(outRgb, outAlpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function drawCanvas2DFallback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  origin: PortalOrigin,
  expansion: number,
  rimIntensity: number,
  timeSec: number
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#050507";
  ctx.fillRect(0, 0, width, height);

  const cx = origin.x * width;
  const cy = origin.y * height;
  const maxR =
    Math.max(
      Math.hypot(cx, cy),
      Math.hypot(width - cx, cy),
      Math.hypot(cx, height - cy),
      Math.hypot(width - cx, height - cy)
    ) * 1.24;
  const baseR = Math.max(width, height) * 0.015 + expansion * maxR;
  if (baseR <= 1) return;

  // Build jagged organic torn-paper contour radiating from the exact press origin
  const steps = 96;
  const buildTornPath = (radiusOffset: number) => {
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const jagged =
        Math.sin(a * 3 + 0.65) * 0.075 +
        Math.cos(a * 5 - 1.15 + timeSec * 0.4) * 0.052 +
        Math.sin(a * 9 + 2.1) * 0.032 +
        Math.cos(a * 15 - 0.8) * 0.016;
      const r = Math.max(0, baseR * (1 + jagged) + radiusOffset);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // Carve out transparent torn opening
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  buildTornPath(0);
  ctx.fill();
  ctx.restore();

  // Crisp fibrous torn-edge highlight
  if (rimIntensity > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowColor = `rgba(244, 242, 238, ${0.75 * rimIntensity})`;
    ctx.shadowBlur = Math.max(12, Math.min(width, height) * 0.035);
    ctx.strokeStyle = `rgba(255, 253, 248, ${0.92 * rimIntensity})`;
    ctx.lineWidth = Math.max(2.5, Math.min(width, height) * 0.008);
    buildTornPath(1.5);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Tactile full-viewport organic tear-open portal transition.
 * Punctures the obsidian #050507 sheet at the exact press coordinates of the "Başla" button
 * and tears outward across the entire screen to reveal the live application underneath.
 */
export function ShopifyPortalTransition({
  active,
  origin = DEFAULT_PORTAL_ORIGIN,
  onComplete,
  onFrame,
}: ShopifyPortalTransitionProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef<HTMLDivElement | null>(null);
  const [passThrough, setPassThrough] = useState(false);

  const onCompleteRef = useRef(onComplete);
  const onFrameRef = useRef(onFrame);
  const originRef = useRef<PortalOrigin>(origin);

  // Portal adaptörü: ref'ler render sırasında değil, etki sonrası güncellenir
  // (React Compiler "ref during render" kuralı ve en güncel callback değeri).
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onFrameRef.current = onFrame;
    originRef.current = origin;
  }, [onComplete, onFrame, origin]);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) {
      onCompleteRef.current();
      return;
    }

    setPassThrough(false);

    const activeOrigin = originRef.current;
    const durationMs = prefersReduced
      ? PORTAL_REDUCED_DURATION_MS
      : PORTAL_TRANSITION_DURATION_MS;

    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let vertexBuffer: WebGLBuffer | null = null;
    let uExpansionLoc: WebGLUniformLocation | null = null;
    let uMaxRadiusLoc: WebGLUniformLocation | null = null;
    let uAspectLoc: WebGLUniformLocation | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uRimIntensityLoc: WebGLUniformLocation | null = null;
    let uOriginLoc: WebGLUniformLocation | null = null;
    let ctx2d: CanvasRenderingContext2D | null = null;

    if (!prefersReduced) {
      try {
        gl = canvas.getContext("webgl", {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: "high-performance",
        });
      } catch {
        gl = null;
      }

      if (gl) {
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
        if (vs && fs) {
          program = gl.createProgram();
          if (program) {
            gl.attachShader(program, vs);
            gl.attachShader(program, fs);
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
              gl.deleteProgram(program);
              program = null;
            }
          }
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        }

        if (program) {
          gl.useProgram(program);
          vertexBuffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );
          const aPos = gl.getAttribLocation(program, "aPos");
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

          uExpansionLoc = gl.getUniformLocation(program, "uExpansion");
          uMaxRadiusLoc = gl.getUniformLocation(program, "uMaxRadius");
          uAspectLoc = gl.getUniformLocation(program, "uAspect");
          uTimeLoc = gl.getUniformLocation(program, "uTime");
          uRimIntensityLoc = gl.getUniformLocation(program, "uRimIntensity");
          uOriginLoc = gl.getUniformLocation(program, "uOrigin");

          gl.clearColor(0, 0, 0, 0);
        } else {
          gl = null;
        }
      }

      if (!gl) {
        ctx2d = canvas.getContext("2d");
      }
    } else {
      ctx2d = canvas.getContext("2d");
    }

    if (containerRef.current) {
      containerRef.current.dataset.renderer = prefersReduced
        ? "reduced"
        : gl && program
          ? "webgl"
          : "canvas2d";
      containerRef.current.dataset.originX = String(activeOrigin.x);
      containerRef.current.dataset.originY = String(activeOrigin.y);
    }

    let vpWidth = window.innerWidth;
    let vpHeight = window.innerHeight;
    let maxRadius = computePortalMaxRadius(
      vpWidth,
      vpHeight,
      0.28,
      activeOrigin
    );

    const syncCanvasSize = () => {
      vpWidth = Math.max(1, window.innerWidth);
      vpHeight = Math.max(1, window.innerHeight);
      const dims = computePortalBufferDimensions(
        vpWidth,
        vpHeight,
        window.devicePixelRatio || 1,
        960
      );
      if (canvas.width !== dims.width || canvas.height !== dims.height) {
        canvas.width = dims.width;
        canvas.height = dims.height;
      }
      maxRadius = computePortalMaxRadius(
        vpWidth,
        vpHeight,
        0.28,
        activeOrigin
      );
      if (gl) {
        gl.viewport(0, 0, dims.width, dims.height);
      }
    };

    syncCanvasSize();
    window.addEventListener("resize", syncCanvasSize);

    let rafId = 0;
    let finished = false;
    let unlockedInteraction = false;
    const startTime = performance.now();

    // WebGL vUv.y = 0 at bottom, 1 at top (flip CSS top-origin y)
    const glOriginX = activeOrigin.x;
    const glOriginY = 1 - activeOrigin.y;

    const renderFrame = (now: number) => {
      const elapsed = Math.max(0, now - startTime);
      const frame = evaluatePortalRevealFrame(
        elapsed,
        durationMs,
        prefersReduced
      );

      if (frame.interactivePassThrough && !unlockedInteraction) {
        unlockedInteraction = true;
        setPassThrough(true);
      }

      onFrameRef.current?.(frame.appScale, frame.appOpacity);

      // Tactile fingertip puncture shockwave centered strictly at the press point
      if (pulseRef.current) {
        pulseRef.current.style.opacity = String(frame.draftingOpacity * 0.65);
        pulseRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${frame.draftingScale})`;
      }

      if (prefersReduced && ctx2d) {
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        ctx2d.fillStyle = `rgba(5, 5, 7, ${1 - frame.progress})`;
        ctx2d.fillRect(0, 0, canvas.width, canvas.height);
      } else if (gl && program) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uExpansionLoc, frame.expansion);
        gl.uniform1f(uMaxRadiusLoc, maxRadius);
        gl.uniform1f(uAspectLoc, vpWidth / Math.max(1, vpHeight));
        gl.uniform1f(uTimeLoc, elapsed * 0.001);
        gl.uniform1f(uRimIntensityLoc, frame.rimIntensity);
        gl.uniform2f(uOriginLoc, glOriginX, glOriginY);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (ctx2d) {
        drawCanvas2DFallback(
          ctx2d,
          canvas.width,
          canvas.height,
          activeOrigin,
          frame.expansion,
          frame.rimIntensity,
          elapsed * 0.001
        );
      }

      if (elapsed >= durationMs) {
        finished = true;
        onFrameRef.current?.(1, 1);
        onCompleteRef.current();
        return;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    // Paint frame 0 synchronously so there is ZERO blank frame during handoff
    renderFrame(startTime);

    return () => {
      window.removeEventListener("resize", syncCanvasSize);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (!finished) {
        onFrameRef.current?.(1, 1);
      }
      if (gl) {
        if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [active, prefersReduced]);

  if (!active) return null;

  return (
    <div
      ref={containerRef}
      data-testid="shopify-portal-transition"
      aria-hidden="true"
      className={
        passThrough
          ? "pointer-events-none fixed inset-0 z-[60] overflow-hidden select-none"
          : "fixed inset-0 z-[60] overflow-hidden select-none"
      }
    >
      {/* Fullscreen alpha-transparent WebGL press-origin organic tear-open veil */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ width: "100%", height: "100%" }}
      />

      {/* Crisp initial fingertip puncture ripple locked strictly to press origin */}
      {!prefersReduced ? (
        <div
          ref={pulseRef}
          className="pointer-events-none absolute h-28 w-28 rounded-full border border-white/45"
          style={{
            left: `${origin.x * 100}%`,
            top: `${origin.y * 100}%`,
            opacity: 0,
            boxShadow:
              "0 0 28px rgba(255, 252, 246, 0.28), inset 0 0 18px rgba(255, 252, 246, 0.16)",
            willChange: "transform, opacity",
          }}
        />
      ) : null}
    </div>
  );
}
