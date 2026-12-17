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
      "avifBytes": 75503,
      "webpBytes": 57186
    },
    "mobile": {
      "avif": "/home/posters/bust-crimson-mobile.avif",
      "webp": "/home/posters/bust-crimson-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 28109,
      "webpBytes": 27832
    }
  },
  "bust-obsidian": {
    "desktop": {
      "avif": "/home/posters/bust-obsidian-desktop.avif",
      "webp": "/home/posters/bust-obsidian-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 77236,
      "webpBytes": 67876
    },
    "mobile": {
      "avif": "/home/posters/bust-obsidian-mobile.avif",
      "webp": "/home/posters/bust-obsidian-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 28874,
      "webpBytes": 34264
    }
  },
  "bust-alabaster": {
    "desktop": {
      "avif": "/home/posters/bust-alabaster-desktop.avif",
      "webp": "/home/posters/bust-alabaster-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 65783,
      "webpBytes": 60102
    },
    "mobile": {
      "avif": "/home/posters/bust-alabaster-mobile.avif",
      "webp": "/home/posters/bust-alabaster-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 28648,
      "webpBytes": 30402
    }
  },
  "building-crimson": {
    "desktop": {
      "avif": "/home/posters/building-crimson-desktop.avif",
      "webp": "/home/posters/building-crimson-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 71830,
      "webpBytes": 78396
    },
    "mobile": {
      "avif": "/home/posters/building-crimson-mobile.avif",
      "webp": "/home/posters/building-crimson-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 35648,
      "webpBytes": 38338
    }
  },
  "building-obsidian": {
    "desktop": {
      "avif": "/home/posters/building-obsidian-desktop.avif",
      "webp": "/home/posters/building-obsidian-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 76244,
      "webpBytes": 93736
    },
    "mobile": {
      "avif": "/home/posters/building-obsidian-mobile.avif",
      "webp": "/home/posters/building-obsidian-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 37947,
      "webpBytes": 47876
    }
  },
  "building-alabaster": {
    "desktop": {
      "avif": "/home/posters/building-alabaster-desktop.avif",
      "webp": "/home/posters/building-alabaster-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 73192,
      "webpBytes": 88008
    },
    "mobile": {
      "avif": "/home/posters/building-alabaster-mobile.avif",
      "webp": "/home/posters/building-alabaster-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 36235,
      "webpBytes": 44162
    }
  },
  "mosque-crimson": {
    "desktop": {
      "avif": "/home/posters/mosque-crimson-desktop.avif",
      "webp": "/home/posters/mosque-crimson-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 75630,
      "webpBytes": 81926
    },
    "mobile": {
      "avif": "/home/posters/mosque-crimson-mobile.avif",
      "webp": "/home/posters/mosque-crimson-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 32919,
      "webpBytes": 34948
    }
  },
  "mosque-obsidian": {
    "desktop": {
      "avif": "/home/posters/mosque-obsidian-desktop.avif",
      "webp": "/home/posters/mosque-obsidian-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 80982,
      "webpBytes": 102526
    },
    "mobile": {
      "avif": "/home/posters/mosque-obsidian-mobile.avif",
      "webp": "/home/posters/mosque-obsidian-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 35555,
      "webpBytes": 45362
    }
  },
  "mosque-alabaster": {
    "desktop": {
      "avif": "/home/posters/mosque-alabaster-desktop.avif",
      "webp": "/home/posters/mosque-alabaster-desktop.webp",
      "width": 1440,
      "height": 826,
      "avifBytes": 71356,
      "webpBytes": 86838
    },
    "mobile": {
      "avif": "/home/posters/mosque-alabaster-mobile.avif",
      "webp": "/home/posters/mosque-alabaster-mobile.webp",
      "width": 390,
      "height": 644,
      "avifBytes": 30031,
      "webpBytes": 37380
    }
  }
} as const;
