import selviRooms from "../../../public/selvi/rooms.json";

export type CatalogRoom = {
  id: number;
  unit: number;
  label: string;
  area: number;
  x: number;
  y: number;
  yaw: number;
};

export type GalleryItem = {
  id: string;
  src: string;
  title: string;
  /** Exact apartment unit if unambiguous; omitted for detail/generic shots. */
  unit?: number;
  /** Exact room label in rooms.json if unambiguous. */
  roomLabel?: string;
  /** Focal point on desktop/landscape viewports. */
  focalDesktop?: string;
  /** Focal point on portrait/mobile viewports. */
  focalMobile?: string;
};

export type TourProject = {
  id: string;
  slug: string;
  title: string;
  floorLabel: string;
  unitCountLabel: string;
  sceneVersion: string;
  defaultUnit: number;
  defaultRoomLabel: string;
  units: number[];
  coverImage: string;
  gallery: GalleryItem[];
  rooms: CatalogRoom[];
  capabilities: {
    personalLayouts: boolean;
    namedVersions: boolean;
    liveTour: boolean;
    comparison: boolean;
  };
};

export const SELVI_GALLERY: GalleryItem[] = [
  {
    id: "Salon",
    src: "/selvi/Salon.webp",
    title: "Salon",
    unit: 10,
    roomLabel: "Salon",
    focalDesktop: "50% 56%",
    focalMobile: "16% center",
  },
  {
    id: "Mutfak",
    src: "/selvi/Mutfak.webp",
    title: "Mutfak",
    unit: 10,
    roomLabel: "Mutfak",
    focalDesktop: "50% 56%",
    focalMobile: "52% center",
  },
  {
    id: "Oturma",
    src: "/selvi/Oturma.webp",
    title: "Oturma odası",
    unit: 10,
    roomLabel: "Oturma odası",
    focalDesktop: "50% 56%",
    focalMobile: "48% center",
  },
  {
    id: "Yatak",
    src: "/selvi/Yatak.webp",
    title: "Yatak odası",
    unit: 10,
    roomLabel: "Yatak odası",
    focalDesktop: "50% 56%",
    focalMobile: "50% center",
  },
  {
    id: "Banyo",
    src: "/selvi/Banyo.webp",
    title: "Banyo",
    unit: 10,
    roomLabel: "Banyo",
    focalDesktop: "50% 56%",
    focalMobile: "52% center",
  },
  {
    id: "Balkon",
    src: "/selvi/Balkon.webp",
    title: "Balkon",
    unit: 10,
    roomLabel: "Balkon",
    focalDesktop: "50% 56%",
    focalMobile: "50% center",
  },
  {
    id: "Kiler",
    src: "/selvi/Kiler.webp",
    title: "Kiler ve çamaşır bölümü",
    unit: 10,
    roomLabel: "Kiler",
  },
  {
    id: "Ankastre",
    src: "/selvi/Ankastre.webp",
    title: "Mutfak · Ankastre detayı",
  },
  {
    id: "Genc",
    src: "/selvi/Genc.webp",
    title: "Daire 10 · Çocuk odası",
    unit: 10,
    roomLabel: "Çocuk odası",
  },
  {
    id: "Antre",
    src: "/selvi/Antre.webp",
    title: "Antre",
    unit: 10,
    roomLabel: "Antre",
  },
  {
    id: "WC",
    src: "/selvi/WC.webp",
    title: "Daire 10 · WC",
    unit: 10,
    roomLabel: "WC",
  },
  {
    id: "Lavabo",
    src: "/selvi/Lavabo.webp",
    title: "Daire 10 · Lavabo",
    unit: 10,
    roomLabel: "Lavabo",
  },
  {
    id: "D14",
    src: "/selvi/D14.webp",
    title: "Daire 14 · Çocuk odası",
    unit: 14,
    roomLabel: "Çocuk odası",
  },
  {
    id: "SalonB",
    src: "/selvi/SalonB.webp",
    title: "Daire 15 · Salon",
    unit: 15,
    roomLabel: "Salon",
  },
  {
    id: "MutfakB",
    src: "/selvi/MutfakB.webp",
    title: "Daire 15 · Mutfak",
    unit: 15,
    roomLabel: "Mutfak",
  },
  {
    id: "YatakB",
    src: "/selvi/YatakB.webp",
    title: "Daire 15 · Yatak odası",
    unit: 15,
    roomLabel: "Yatak odası",
  },
  {
    id: "GencB",
    src: "/selvi/GencB.webp",
    title: "Daire 15 · Çocuk odası",
    unit: 15,
    roomLabel: "Çocuk odası",
  },
  {
    id: "Raf",
    src: "/selvi/Raf.webp",
    title: "Daire 15 · Kiler",
    unit: 15,
    roomLabel: "Kiler",
  },
  {
    id: "Makineler",
    src: "/selvi/Makineler.webp",
    title: "Daire 15 · Gece holü",
    unit: 15,
    roomLabel: "Gece holü",
  },
  {
    id: "WC2",
    src: "/selvi/WC2.webp",
    title: "Daire 15 · WC",
    unit: 15,
    roomLabel: "WC",
  },
  {
    id: "Asansor",
    src: "/selvi/Asansor.webp",
    title: "Kat holü · Asansör",
    unit: 0,
    roomLabel: "Kat holü",
  },
  {
    id: "Kapi",
    src: "/selvi/Kapi.webp",
    title: "Daire 12 · Çelik kapı",
  },
  {
    id: "Yangin",
    src: "/selvi/Yangin.webp",
    title: "Ortak hol · Yangın dolabı",
    unit: 0,
    roomLabel: "Kat holü",
  },
  {
    id: "Tavan",
    src: "/selvi/Tavan.webp",
    title: "Banyo · Clip-in tavan",
  },
  {
    id: "Avize",
    src: "/selvi/Avize.webp",
    title: "Salon · Aydınlatma",
  },
  {
    id: "Aksam",
    src: "/selvi/Aksam.webp",
    title: "Yatak odası · Akşam",
  },
  {
    id: "SalonAksam",
    src: "/selvi/SalonAksam.webp",
    title: "Salon · Akşam",
  },
  {
    id: "MutfakAksam",
    src: "/selvi/MutfakAksam.webp",
    title: "Daire 15 · Mutfak · Akşam",
  },
];

export const MUSTAFA_SELVI_PROJECT: TourProject = {
  id: "mustafa-selvi",
  slug: "mustafa-selvi",
  title: "Mustafa Selvi",
  floorLabel: "2. Kat",
  unitCountLabel: "6 Daire",
  sceneVersion: "selvi-8ee10db5",
  defaultUnit: 10,
  defaultRoomLabel: "Salon",
  units: [10, 11, 12, 13, 14, 15, 0],
  coverImage: "/selvi/Salon.webp",
  gallery: SELVI_GALLERY,
  rooms: selviRooms as CatalogRoom[],
  capabilities: {
    personalLayouts: true,
    namedVersions: true,
    liveTour: true,
    comparison: true,
  },
};

/** Single source of truth for real projects. Never add fake or placeholder buildings. */
export const PROJECTS: readonly TourProject[] = [MUSTAFA_SELVI_PROJECT];

export function findProjectBySlug(
  slug: string,
  projects: readonly TourProject[] = PROJECTS,
): TourProject | null {
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;
  return projects.find((p) => p.slug.toLowerCase() === clean) ?? null;
}

export function normalizeTurkish(value: string): string {
  return value.trim().toLocaleLowerCase("tr-TR");
}

function foldTurkish(value: string): string {
  return normalizeTurkish(value)
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/\u0307/g, "");
}

export function filterProjects(
  projects: readonly TourProject[],
  query: string,
): TourProject[] {
  const needle = normalizeTurkish(query);
  if (!needle) return [...projects];
  const foldedNeedle = foldTurkish(query);
  return projects.filter((project) => {
    const raw = `${project.title} ${project.floorLabel} ${project.unitCountLabel}`;
    return (
      normalizeTurkish(raw).includes(needle) ||
      foldTurkish(raw).includes(foldedNeedle)
    );
  });
}

export function unitDisplayName(unit: number): string {
  return unit ? `Daire ${unit}` : "Kat holü";
}

export function roomDisplayLocation(room: Pick<CatalogRoom, "unit" | "label">): string {
  return room.unit ? `${unitDisplayName(room.unit)} · ${room.label}` : room.label;
}

export function getDefaultRoom(project: TourProject): CatalogRoom {
  return (
    project.rooms.find(
      (r) =>
        r.unit === project.defaultUnit &&
        r.label === project.defaultRoomLabel,
    ) ?? project.rooms[0]
  );
}

/**
 * Returns the exact room matched by a gallery photo ONLY when the photo has an
 * explicit unit+roomLabel mapping. Detail shots return null so they never guess.
 */
export function resolveGalleryTarget(
  item: GalleryItem,
  rooms: readonly CatalogRoom[],
): CatalogRoom | null {
  if (item.unit === undefined || !item.roomLabel) return null;
  return (
    rooms.find((r) => r.unit === item.unit && r.label === item.roomLabel) ?? null
  );
}

/**
 * Finds the best real gallery item for a chosen room. Returns null if that
 * specific unit/room has no dedicated photo (never presents another unit's room as this room).
 */
export function findExactGalleryIndexForRoom(
  gallery: readonly GalleryItem[],
  room: Pick<CatalogRoom, "unit" | "label">,
): number {
  return gallery.findIndex(
    (item) => item.unit === room.unit && item.roomLabel === room.label,
  );
}

/**
 * Validates and extracts a supported Canlı Tur invite token from either a full
 * same-origin /sanal-tur/katil#davet=<64-hex> URL, a relative path, or raw 64-hex token.
 * Rejects foreign domains and invalid tokens without logging secrets.
 */
export function parseSupportedInvite(
  rawInput: string,
  currentOrigin?: string,
): string | null {
  const input = rawInput.trim();
  if (!input) return null;
  if (/^[0-9a-f]{64}$/i.test(input)) {
    return input.toLowerCase();
  }
  try {
    const base = currentOrigin || "https://example.invalid";
    const parsed = new URL(input, base);
    if (
      currentOrigin &&
      parsed.origin !== currentOrigin &&
      !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(parsed.origin)
    ) {
      // Allow same path only when origin matches current origin
      return null;
    }
    if (!parsed.pathname.endsWith("/sanal-tur/katil")) return null;
    const hashToken = new URLSearchParams(parsed.hash.replace(/^#/, "")).get(
      "davet",
    );
    if (hashToken && /^[0-9a-f]{64}$/i.test(hashToken)) {
      return hashToken.toLowerCase();
    }
    return null;
  } catch {
    return null;
  }
}
