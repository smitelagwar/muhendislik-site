export type HologramTier = "off" | "lite" | "full";

export interface HologramTierConfig {
  tier: HologramTier;
  gridSize: number;
  maxDpr: number;
  allowScan: boolean;
  powerPreference: WebGLPowerPreference;
}

const SOFTWARE_GL_REGEX = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

export function isSoftwareWebGLRenderer(renderer: string | null | undefined): boolean {
  if (!renderer) return false;
  return SOFTWARE_GL_REGEX.test(renderer);
}

export function detectReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function detectHologramTier(): HologramTier {
  if (typeof window === "undefined") return "off";
  const mq = (q: string) => window.matchMedia(q).matches;
  if (mq("(prefers-reduced-motion: reduce)")) return "off";

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return "off";
  if (/(^|-)2g$|^3g$/.test(nav.connection?.effectiveType ?? "")) return "off";

  const mem = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (mem <= 2 || cores <= 2) return "off";

  const coarse = mq("(pointer: coarse)");
  if (coarse || mem <= 4 || cores <= 4 || window.innerWidth < 768) {
    return "lite";
  }
  return "full";
}

export function getHologramTierConfig(tier: HologramTier): HologramTierConfig {
  if (tier === "full") {
    return {
      tier: "full",
      gridSize: 228,
      maxDpr: 1.5,
      allowScan: true,
      powerPreference: "default",
    };
  }
  if (tier === "lite") {
    return {
      tier: "lite",
      gridSize: 160,
      maxDpr: 1.25,
      allowScan: false,
      powerPreference: "low-power",
    };
  }
  return {
    tier: "off",
    gridSize: 160,
    maxDpr: 1,
    allowScan: false,
    powerPreference: "low-power",
  };
}
