// Bu dosya scripts/home/generate-hologram-posters.mjs tarafından otomatik üretilmiştir.
import type { HologramAtmosphere, HologramSubject } from "@/lib/home/hologram-engine";

export interface HologramPosterVariant {
  avif: string;
  webp: string;
  width: number;
  height: number;
  avifBytes: number;
  webpBytes: number;
}

export interface HologramPosterEntry {
  desktop: HologramPosterVariant;
  mobile: HologramPosterVariant;
}

export type HologramPosterKey = `${HologramSubject}-${HologramAtmosphere}`;

export const HOLOGRAM_POSTERS: Record<HologramPosterKey, HologramPosterEntry> = {
  "bust-crimson": {
    "desktop": {
      "avif": "/home/posters/bust-crimson-desktop.avif",
      "webp": "/home/posters/bust-crimson-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 75264,
      "webpBytes": 56026
    },
    "mobile": {
      "avif": "/home/posters/bust-crimson-mobile.avif",
      "webp": "/home/posters/bust-crimson-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 36524,
      "webpBytes": 33492
    }
  },
  "bust-obsidian": {
    "desktop": {
      "avif": "/home/posters/bust-obsidian-desktop.avif",
      "webp": "/home/posters/bust-obsidian-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 77050,
      "webpBytes": 66642
    },
    "mobile": {
      "avif": "/home/posters/bust-obsidian-mobile.avif",
      "webp": "/home/posters/bust-obsidian-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 37934,
      "webpBytes": 41598
    }
  },
  "bust-alabaster": {
    "desktop": {
      "avif": "/home/posters/bust-alabaster-desktop.avif",
      "webp": "/home/posters/bust-alabaster-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 65170,
      "webpBytes": 58700
    },
    "mobile": {
      "avif": "/home/posters/bust-alabaster-mobile.avif",
      "webp": "/home/posters/bust-alabaster-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 33210,
      "webpBytes": 36366
    }
  },
  "building-crimson": {
    "desktop": {
      "avif": "/home/posters/building-crimson-desktop.avif",
      "webp": "/home/posters/building-crimson-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 69063,
      "webpBytes": 77012
    },
    "mobile": {
      "avif": "/home/posters/building-crimson-mobile.avif",
      "webp": "/home/posters/building-crimson-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 41236,
      "webpBytes": 42254
    }
  },
  "building-obsidian": {
    "desktop": {
      "avif": "/home/posters/building-obsidian-desktop.avif",
      "webp": "/home/posters/building-obsidian-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 73691,
      "webpBytes": 92266
    },
    "mobile": {
      "avif": "/home/posters/building-obsidian-mobile.avif",
      "webp": "/home/posters/building-obsidian-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 43262,
      "webpBytes": 52680
    }
  },
  "building-alabaster": {
    "desktop": {
      "avif": "/home/posters/building-alabaster-desktop.avif",
      "webp": "/home/posters/building-alabaster-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 69641,
      "webpBytes": 86914
    },
    "mobile": {
      "avif": "/home/posters/building-alabaster-mobile.avif",
      "webp": "/home/posters/building-alabaster-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 40200,
      "webpBytes": 48594
    }
  },
  "mosque-crimson": {
    "desktop": {
      "avif": "/home/posters/mosque-crimson-desktop.avif",
      "webp": "/home/posters/mosque-crimson-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 74302,
      "webpBytes": 86272
    },
    "mobile": {
      "avif": "/home/posters/mosque-crimson-mobile.avif",
      "webp": "/home/posters/mosque-crimson-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 38659,
      "webpBytes": 41544
    }
  },
  "mosque-obsidian": {
    "desktop": {
      "avif": "/home/posters/mosque-obsidian-desktop.avif",
      "webp": "/home/posters/mosque-obsidian-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 80222,
      "webpBytes": 106046
    },
    "mobile": {
      "avif": "/home/posters/mosque-obsidian-mobile.avif",
      "webp": "/home/posters/mosque-obsidian-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 42077,
      "webpBytes": 53198
    }
  },
  "mosque-alabaster": {
    "desktop": {
      "avif": "/home/posters/mosque-alabaster-desktop.avif",
      "webp": "/home/posters/mosque-alabaster-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 70753,
      "webpBytes": 88852
    },
    "mobile": {
      "avif": "/home/posters/mosque-alabaster-mobile.avif",
      "webp": "/home/posters/mosque-alabaster-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 34571,
      "webpBytes": 43922
    }
  }
} as const;
