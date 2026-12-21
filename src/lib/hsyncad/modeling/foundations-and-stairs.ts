import {
  knownFact,
  type CommandBus,
  type ContinuousFoundationV2,
  type DesignAxisEntityV2,
  type DocumentCommandV2,
  type DwgProvenanceV2,
  type HorizontalOpeningEntityV2,
  type IsolatedFoundationV2,
  type OpeningRebarSpecV2,
  type Point2D,
  type RaftFoundationV2,
  type StairAreaV2,
  type StairEdgeSupportV2,
  type StairEntityV2,
  type TieBeamFoundationV2,
} from "../document-v2";
import {
  computePolygonSignedArea,
  isSimpleClosedPolygon,
  pointInPolygon,
  segmentsIntersect,
} from "./slab-and-loads";

/**
 * Hsyncad Temeller (Radye + Tip-13 Boşluk, Sürekli, Tekil 211001, Bağ Kirişi) ve
 * Merdiven (39 `.stm` Şablon Kataloğu + Rota, 15 cm Ø14, 2323=false, 6 Hesap Aksı,
 * Modeless Kenar Mesnet) Modelleme Motoru (Faz 5 / T-F5.2)
 */

export const DEFAULT_RAFT_THICKNESS_M = 0.55;
export const DEFAULT_RAFT_AMPATMAN_M = 0.3;
export const DEFAULT_RAFT_MESH_TARGET_M = 0.5;
export const DEFAULT_RAFT_MAIN_BAR_DIA_MM = 14;
export const DEFAULT_RAFT_OPENING_BAR_COUNT = 2;
export const DEFAULT_RAFT_OPENING_BAR_DIA_MM = 14;
export const DEFAULT_RAFT_OPENING_ANCHORAGE_M = 0.6;

export const DEFAULT_CONTINUOUS_FOOTING_WIDTH_M = 0.5;
export const DEFAULT_CONTINUOUS_FOOTING_HEIGHT_M = 0.55;
export const DEFAULT_CONTINUOUS_FOOTING_AMPATMAN_M = 0.2;

export const DEFAULT_PAD_FOOTING_LX_M = 1.5;
export const DEFAULT_PAD_FOOTING_LY_M = 1.5;
export const DEFAULT_PAD_FOOTING_HEIGHT_M = 0.4;

export const DEFAULT_TIE_BEAM_WIDTH_M = 0.3;
export const DEFAULT_TIE_BEAM_HEIGHT_M = 0.5;

export const DEFAULT_STAIR_THICKNESS_M = 0.15;
export const DEFAULT_STAIR_MAIN_BAR_DIA_MM = 14;
export const DEFAULT_STAIR_SMART_CONNECT_2323 = false;
export const DEFAULT_STAIR_SUPPORT_DISTANCE_M = 0.25;
export const DEFAULT_STAIR_DEAD_FINISH_KN_M2 = 1.96133; // 0.20 tf/m²
export const DEFAULT_STAIR_LIVE_LOAD_KN_M2 = 3.4323275; // 0.35 tf/m² (TS 498 konut merdiveni)
export const MAX_STAIR_CALC_AXES = 6;

const GEOM_EPS = 1e-9;

// ---------------------------------------------------------------------------
// 39 `.stm` ideCAD Merdiven Şablon Kataloğu (Birebir ideCAD 11.28 stair/*.stm)
// ---------------------------------------------------------------------------

export type StairCatalogCategory =
  | "varsayilan"
  | "tekKollu"
  | "ikiKollu"
  | "ucKollu"
  | "dortKollu"
  | "besKollu"
  | "yuvarlak"
  | "fantastik";

export interface StairStmCatalogEntry {
  readonly id: string;
  readonly fileName: string;
  readonly relativePath: string;
  readonly category: StairCatalogCategory;
  readonly categoryLabelTr: string;
  readonly labelTr: string;
  readonly flightCount: number;
  readonly hasLanding: boolean;
  readonly isCurved: boolean;
}

export const STAIR_STM_CATALOG_39: readonly StairStmCatalogEntry[] = [
  {
    id: "default",
    fileName: "default.stm",
    relativePath: "default.stm",
    category: "varsayilan",
    categoryLabelTr: "Varsayılan Şablon",
    labelTr: "Varsayılan İki Kollu Ara Sahanlıklı Merdiven (default.stm)",
    flightCount: 2,
    hasLanding: true,
    isCurved: false,
  },
  // Tek Kollu Merdivenler (6)
  {
    id: "merdiven1",
    fileName: "merdiven1.stm",
    relativePath: "TEK KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven1.stm",
    category: "tekKollu",
    categoryLabelTr: "Tek Kollu Merdivenler",
    labelTr: "Tek Kollu Sahanlıklı Düz Merdiven — Tip 1",
    flightCount: 1,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven2",
    fileName: "merdiven2.stm",
    relativePath: "TEK KOLLU MERDIVENLER/SAHANLIKSIZ/DUZ KOLLU MERDIVENLER/merdiven2.stm",
    category: "tekKollu",
    categoryLabelTr: "Tek Kollu Merdivenler",
    labelTr: "Tek Kollu Sahanlıksız Düz Merdiven — Tip 2",
    flightCount: 1,
    hasLanding: false,
    isCurved: false,
  },
  {
    id: "merdiven3",
    fileName: "merdiven3.stm",
    relativePath: "TEK KOLLU MERDIVENLER/SAHANLIKSIZ/DUZ KOLLU MERDIVENLER/merdiven3.stm",
    category: "tekKollu",
    categoryLabelTr: "Tek Kollu Merdivenler",
    labelTr: "Tek Kollu Sahanlıksız Düz Merdiven — Tip 3",
    flightCount: 1,
    hasLanding: false,
    isCurved: false,
  },
  {
    id: "merdiven4",
    fileName: "merdiven4.stm",
    relativePath: "TEK KOLLU MERDIVENLER/SAHANLIKSIZ/DUZ KOLLU MERDIVENLER/merdiven4.stm",
    category: "tekKollu",
    categoryLabelTr: "Tek Kollu Merdivenler",
    labelTr: "Tek Kollu Sahanlıksız Düz Merdiven — Tip 4",
    flightCount: 1,
    hasLanding: false,
    isCurved: false,
  },
  {
    id: "merdiven5",
    fileName: "merdiven5.stm",
    relativePath: "TEK KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven5.stm",
    category: "tekKollu",
    categoryLabelTr: "Tek Kollu Merdivenler",
    labelTr: "Tek Kollu Sahanlıksız Kısmen Dönel — Tip 5",
    flightCount: 1,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven6",
    fileName: "merdiven6.stm",
    relativePath: "TEK KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven6.stm",
    category: "tekKollu",
    categoryLabelTr: "Tek Kollu Merdivenler",
    labelTr: "Tek Kollu Sahanlıksız Kısmen Dönel — Tip 6",
    flightCount: 1,
    hasLanding: false,
    isCurved: true,
  },
  // İki Kollu Merdivenler (12)
  {
    id: "merdiven7",
    fileName: "merdiven7.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven7.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu U-Tipi Ara Sahanlıklı Düz Merdiven — Tip 7",
    flightCount: 2,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven8",
    fileName: "merdiven8.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven8.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu L-Tipi Ara Sahanlıklı Düz Merdiven — Tip 8",
    flightCount: 2,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven9",
    fileName: "merdiven9.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven9.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Doğrusal Ara Sahanlıklı Düz Merdiven — Tip 9",
    flightCount: 2,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven10",
    fileName: "merdiven10.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKLI/KISMEN DONEL MERDIVENLER/merdiven10.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıklı Kısmen Dönel — Tip 10",
    flightCount: 2,
    hasLanding: true,
    isCurved: true,
  },
  {
    id: "merdiven11",
    fileName: "merdiven11.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKLI/KISMEN DONEL MERDIVENLER/merdiven11.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıklı Kısmen Dönel — Tip 11",
    flightCount: 2,
    hasLanding: true,
    isCurved: true,
  },
  {
    id: "merdiven12",
    fileName: "merdiven12.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKLI/KISMEN DONEL MERDIVENLER/merdiven12.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıklı Kısmen Dönel — Tip 12",
    flightCount: 2,
    hasLanding: true,
    isCurved: true,
  },
  {
    id: "merdiven13",
    fileName: "merdiven13.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven13.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıksız Kısmen Dönel — Tip 13",
    flightCount: 2,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven14",
    fileName: "merdiven14.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven14.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıksız Kısmen Dönel — Tip 14",
    flightCount: 2,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven35",
    fileName: "merdiven35.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven35.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıksız Kısmen Dönel — Tip 35",
    flightCount: 2,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven37",
    fileName: "merdiven37.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven37.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıksız Kısmen Dönel — Tip 37",
    flightCount: 2,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven38",
    fileName: "merdiven38.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven38.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıksız Kısmen Dönel — Tip 38",
    flightCount: 2,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven39",
    fileName: "merdiven39.stm",
    relativePath: "COK KOLLU MERDIVENLER/IKI KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven39.stm",
    category: "ikiKollu",
    categoryLabelTr: "İki Kollu Merdivenler",
    labelTr: "İki Kollu Sahanlıksız Kısmen Dönel — Tip 39",
    flightCount: 2,
    hasLanding: false,
    isCurved: true,
  },
  // Üç Kollu Merdivenler (6)
  {
    id: "merdiven15",
    fileName: "merdiven15.stm",
    relativePath: "COK KOLLU MERDIVENLER/UC KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven15.stm",
    category: "ucKollu",
    categoryLabelTr: "Üç Kollu Merdivenler",
    labelTr: "Üç Kollu Sahanlıklı Düz Merdiven — Tip 15",
    flightCount: 3,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven16",
    fileName: "merdiven16.stm",
    relativePath: "COK KOLLU MERDIVENLER/UC KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven16.stm",
    category: "ucKollu",
    categoryLabelTr: "Üç Kollu Merdivenler",
    labelTr: "Üç Kollu Sahanlıklı Düz Merdiven — Tip 16",
    flightCount: 3,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven17",
    fileName: "merdiven17.stm",
    relativePath: "COK KOLLU MERDIVENLER/UC KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven17.stm",
    category: "ucKollu",
    categoryLabelTr: "Üç Kollu Merdivenler",
    labelTr: "Üç Kollu Sahanlıklı Düz Merdiven — Tip 17",
    flightCount: 3,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven18",
    fileName: "merdiven18.stm",
    relativePath: "COK KOLLU MERDIVENLER/UC KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven18.stm",
    category: "ucKollu",
    categoryLabelTr: "Üç Kollu Merdivenler",
    labelTr: "Üç Kollu Sahanlıklı Düz Merdiven — Tip 18",
    flightCount: 3,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven19",
    fileName: "merdiven19.stm",
    relativePath: "COK KOLLU MERDIVENLER/UC KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven19.stm",
    category: "ucKollu",
    categoryLabelTr: "Üç Kollu Merdivenler",
    labelTr: "Üç Kollu Sahanlıklı Düz Merdiven — Tip 19",
    flightCount: 3,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven20",
    fileName: "merdiven20.stm",
    relativePath: "COK KOLLU MERDIVENLER/UC KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven20.stm",
    category: "ucKollu",
    categoryLabelTr: "Üç Kollu Merdivenler",
    labelTr: "Üç Kollu Sahanlıklı Düz Merdiven — Tip 20",
    flightCount: 3,
    hasLanding: true,
    isCurved: false,
  },
  // Dört Kollu Merdivenler (7)
  {
    id: "merdiven21",
    fileName: "merdiven21.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven21.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıklı Düz Merdiven — Tip 21",
    flightCount: 4,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven22",
    fileName: "merdiven22.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven22.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıklı Düz Merdiven — Tip 22",
    flightCount: 4,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven23",
    fileName: "merdiven23.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven23.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıklı Düz Merdiven — Tip 23",
    flightCount: 4,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven24",
    fileName: "merdiven24.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven24.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıklı Düz Merdiven — Tip 24",
    flightCount: 4,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven25",
    fileName: "merdiven25.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven25.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıklı Düz Merdiven — Tip 25",
    flightCount: 4,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven26",
    fileName: "merdiven26.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven26.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıklı Düz Merdiven — Tip 26",
    flightCount: 4,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven27",
    fileName: "merdiven27.stm",
    relativePath: "COK KOLLU MERDIVENLER/DORT KOLLU MERDIVENLER/SAHANLIKSIZ/KISMEN DONEL MERDIVENLER/merdiven27.stm",
    category: "dortKollu",
    categoryLabelTr: "Dört Kollu Merdivenler",
    labelTr: "Dört Kollu Sahanlıksız Kısmen Dönel — Tip 27",
    flightCount: 4,
    hasLanding: false,
    isCurved: true,
  },
  // Beş Kollu Merdivenler (3)
  {
    id: "merdiven28",
    fileName: "merdiven28.stm",
    relativePath: "COK KOLLU MERDIVENLER/BES KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven28.stm",
    category: "besKollu",
    categoryLabelTr: "Beş Kollu Merdivenler",
    labelTr: "Beş Kollu Sahanlıklı Düz Merdiven — Tip 28",
    flightCount: 5,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven29",
    fileName: "merdiven29.stm",
    relativePath: "COK KOLLU MERDIVENLER/BES KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven29.stm",
    category: "besKollu",
    categoryLabelTr: "Beş Kollu Merdivenler",
    labelTr: "Beş Kollu Sahanlıklı Düz Merdiven — Tip 29",
    flightCount: 5,
    hasLanding: true,
    isCurved: false,
  },
  {
    id: "merdiven30",
    fileName: "merdiven30.stm",
    relativePath: "COK KOLLU MERDIVENLER/BES KOLLU MERDIVENLER/SAHANLIKLI/DUZ KOLLU MERDIVENLER/merdiven30.stm",
    category: "besKollu",
    categoryLabelTr: "Beş Kollu Merdivenler",
    labelTr: "Beş Kollu Sahanlıklı Düz Merdiven — Tip 30",
    flightCount: 5,
    hasLanding: true,
    isCurved: false,
  },
  // Yuvarlak Merdivenler (3)
  {
    id: "merdiven31",
    fileName: "merdiven31.stm",
    relativePath: "YUVARLAK MERDIVENLER/merdiven31.stm",
    category: "yuvarlak",
    categoryLabelTr: "Yuvarlak / Spiral Merdivenler",
    labelTr: "Yuvarlak (Döner) Merdiven — Tip 31",
    flightCount: 1,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven32",
    fileName: "merdiven32.stm",
    relativePath: "YUVARLAK MERDIVENLER/merdiven32.stm",
    category: "yuvarlak",
    categoryLabelTr: "Yuvarlak / Spiral Merdivenler",
    labelTr: "Yuvarlak (Döner) Merdiven — Tip 32",
    flightCount: 1,
    hasLanding: false,
    isCurved: true,
  },
  {
    id: "merdiven33",
    fileName: "merdiven33.stm",
    relativePath: "YUVARLAK MERDIVENLER/merdiven33.stm",
    category: "yuvarlak",
    categoryLabelTr: "Yuvarlak / Spiral Merdivenler",
    labelTr: "Yuvarlak (Döner) Merdiven — Tip 33",
    flightCount: 1,
    hasLanding: false,
    isCurved: true,
  },
  // Fantastik Merdivenler (1)
  {
    id: "merdiven34",
    fileName: "merdiven34.stm",
    relativePath: "FANTASTIK MERDIVENLER/merdiven34.stm",
    category: "fantastik",
    categoryLabelTr: "Fantastik / Özel Form Merdivenler",
    labelTr: "Özel Mimari Form Merdiven — Tip 34",
    flightCount: 2,
    hasLanding: true,
    isCurved: true,
  },
];

export function findStairStmTemplate(nameOrId: string): StairStmCatalogEntry | null {
  const key = nameOrId.trim().toLowerCase();
  if (!key) {
    return null;
  }
  return (
    STAIR_STM_CATALOG_39.find(
      (entry) =>
        entry.id.toLowerCase() === key ||
        entry.fileName.toLowerCase() === key ||
        entry.relativePath.toLowerCase() === key,
    ) ?? null
  );
}

// ---------------------------------------------------------------------------
// Geometri Yardımcıları (Ampatman Dışa Ofset & Kenar Mesafesi)
// ---------------------------------------------------------------------------

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function round6(value: number): number {
  return normalizeZero(Number(value.toFixed(6)));
}

function pointToSegmentDistance(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= GEOM_EPS) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function computePolygonMinEdgeClearance(
  inner: readonly Point2D[],
  outer: readonly Point2D[],
): number {
  let minDist = Infinity;
  for (const pt of inner) {
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i]!;
      const b = outer[(i + 1) % outer.length]!;
      const d = pointToSegmentDistance(pt, a, b);
      if (d < minDist) {
        minDist = d;
      }
    }
  }
  return Number.isFinite(minDist) ? round6(minDist) : 0;
}

/**
 * Verilen basit, kapalı 2B dış taşıyıcı konturunu `ampatmanM` kadar dışa öteleyerek
 * (CCW yönelimli) kesin dış ampatman poligonu üretir.
 */
export function offsetSimplePolygonOutward(
  contour: readonly Point2D[],
  ampatmanM: number,
): Point2D[] {
  if (!isSimpleClosedPolygon(contour)) {
    throw new Error("Radye temel dış taşıyıcı konturu kapalı, basit ve pozitif alanlı bir poligon olmalıdır.");
  }
  if (!Number.isFinite(ampatmanM) || ampatmanM < 0) {
    throw new Error(`Ampatman mesafesi negatif olamaz: ${ampatmanM}.`);
  }

  const signedArea = computePolygonSignedArea(contour);
  const ccw: Point2D[] =
    signedArea >= 0 ? contour.map((p) => ({ x: p.x, y: p.y })) : [...contour].reverse().map((p) => ({ x: p.x, y: p.y }));

  if (ampatmanM === 0) {
    return ccw;
  }

  // CCW poligonda her kenar (a -> b) için dış birim normal sağ normaldir: (dy/L, -dx/L)
  const n = ccw.length;
  interface OffsetLine {
    readonly p: Point2D;
    readonly dir: Point2D;
  }
  const lines: OffsetLine[] = [];
  for (let i = 0; i < n; i++) {
    const a = ccw[i]!;
    const b = ccw[(i + 1) % n]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const tx = dx / len;
    const ty = dy / len;
    const outNx = ty;
    const outNy = -tx;
    lines.push({
      p: { x: a.x + outNx * ampatmanM, y: a.y + outNy * ampatmanM },
      dir: { x: tx, y: ty },
    });
  }

  const result: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    const prev = lines[(i - 1 + n) % n]!;
    const curr = lines[i]!;
    const denom = prev.dir.x * curr.dir.y - prev.dir.y * curr.dir.x;
    if (Math.abs(denom) <= 1e-9) {
      // Paralel/doğrusal devam eden kenarlar: mevcut başlangıç ofset noktasını kullan
      result.push({ x: round6(curr.p.x), y: round6(curr.p.y) });
      continue;
    }
    const diffX = curr.p.x - prev.p.x;
    const diffY = curr.p.y - prev.p.y;
    const t = (diffX * curr.dir.y - diffY * curr.dir.x) / denom;
    result.push({
      x: round6(prev.p.x + t * prev.dir.x),
      y: round6(prev.p.y + t * prev.dir.y),
    });
  }

  if (!isSimpleClosedPolygon(result)) {
    throw new Error("Ampatman ofseti sonucu oluşan radye poligonu kendini kesiyor; konturu basitleştirin.");
  }
  return result;
}

function buildAutoCalcAxesForPolygon(
  contour: readonly Point2D[],
  ownerKind: "raft" | "stair",
  hostId: string,
  hostName: string,
  floorId: string,
  count: number,
): DesignAxisEntityV2[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of contour) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const cx = 0.5 * (minX + maxX);
  const cy = 0.5 * (minY + maxY);
  const dx = Math.max(0.2, maxX - minX);
  const dy = Math.max(0.2, maxY - minY);

  if (ownerKind === "raft") {
    return [
      {
        id: `${hostId}-ax-x`,
        nativeId: null,
        kind: "designAxis",
        ownerKind: "raft",
        hostId,
        floorId,
        name: `${hostName}-AX1`,
        direction: "x",
        axisIndex: 1,
        pointsM: [
          { x: round6(minX), y: round6(cy) },
          { x: round6(maxX), y: round6(cy) },
        ],
        rebarMode: "topAndBottom",
        dwgProvenance: null,
      },
      {
        id: `${hostId}-ax-y`,
        nativeId: null,
        kind: "designAxis",
        ownerKind: "raft",
        hostId,
        floorId,
        name: `${hostName}-AX2`,
        direction: "y",
        axisIndex: 2,
        pointsM: [
          { x: round6(cx), y: round6(minY) },
          { x: round6(cx), y: round6(maxY) },
        ],
        rebarMode: "topAndBottom",
        dwgProvenance: null,
      },
    ];
  }

  // Merdiven: 1..6 hesap aksı (X ve Y yönlerine dengeli dağıtılır)
  const axes: DesignAxisEntityV2[] = [];
  for (let i = 0; i < count; i++) {
    const isX = i % 2 === 0;
    const bandIndex = Math.floor(i / 2);
    const totalBands = Math.max(1, Math.ceil((count - (isX ? 0 : 1)) / 2));
    const frac = (bandIndex + 1) / (totalBands + 1);
    const pts: Point2D[] = isX
      ? [
          { x: round6(minX), y: round6(minY + frac * dy) },
          { x: round6(maxX), y: round6(minY + frac * dy) },
        ]
      : [
          { x: round6(minX + frac * dx), y: round6(minY) },
          { x: round6(minX + frac * dx), y: round6(maxY) },
        ];
    axes.push({
      id: `${hostId}-ax-${i + 1}`,
      nativeId: null,
      kind: "designAxis",
      ownerKind: "stair",
      hostId,
      floorId,
      name: `${hostName}-Aks${i + 1}`,
      direction: isX ? "x" : "y",
      axisIndex: i + 1,
      pointsM: pts,
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    });
  }
  return axes;
}

// ---------------------------------------------------------------------------
// 1. Radye Temel Yerleşimi (Ampatman + 55 cm + Ø14 + Otomatik X/Y Hesap Aksı)
// ---------------------------------------------------------------------------

export interface PlaceRaftFoundationInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  /** Dış taşıyıcı kontur (ampatman otomatik dışa ofsetlenir) */
  readonly structuralOuterContour: readonly Point2D[];
  /** Dışa ampatman mesafesi (m, varsayılan: 0.30 m) */
  readonly ampatmanM?: number;
  /** Radye plak kalınlığı (m, varsayılan: 0.55 m) */
  readonly thicknessM?: number;
  /** Sonlu eleman ağ boyutu (m, varsayılan: 0.50 m) */
  readonly meshTargetM?: number;
  /** Moment hesap açısı (derece, varsayılan: 0) */
  readonly momentAngleDeg?: number;
  /** Zemin yatak katsayısı ko (kN/m³ — pozitif, kullanıcı/proje kaynağı) */
  readonly subgradeReactionKoKnM3: number;
  /** Zemin taşıma gücü qt (kN/m² — pozitif, kullanıcı/proje kaynağı) */
  readonly bearingCapacityQtKnM2: number;
  /** Kirişli radye döşeme mi? (varsayılan: false — kirişsiz plak radye) */
  readonly isBeamSupported?: boolean;
  /** Otomatik X/Y hesap aksı üretilsin mi? (varsayılan: true) */
  readonly autoGenerateCalcAxes?: boolean;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface PlaceRaftFoundationResult {
  readonly raft: RaftFoundationV2;
  readonly calcAxes: readonly DesignAxisEntityV2[];
  readonly areaM2: number;
  readonly rebarPoolDia14Verified: boolean;
}

export function placeRaftFoundationWithAmpatman(
  bus: CommandBus,
  input: PlaceRaftFoundationInput,
): PlaceRaftFoundationResult {
  const thicknessM = input.thicknessM ?? DEFAULT_RAFT_THICKNESS_M;
  const ampatmanM = input.ampatmanM ?? DEFAULT_RAFT_AMPATMAN_M;
  const meshTargetM = input.meshTargetM ?? DEFAULT_RAFT_MESH_TARGET_M;
  const momentAngleDeg = input.momentAngleDeg ?? 0;

  if (!Number.isFinite(thicknessM) || thicknessM < 0.2) {
    throw new Error(`Radye temel kalınlığı en az 20 cm olmalıdır (${input.name}: ${(thicknessM * 100).toFixed(1)} cm).`);
  }
  if (!Number.isFinite(input.subgradeReactionKoKnM3) || input.subgradeReactionKoKnM3 <= 0) {
    throw new Error(`Radye yatak katsayısı (ko) pozitif olmalıdır (${input.name}).`);
  }
  if (!Number.isFinite(input.bearingCapacityQtKnM2) || input.bearingCapacityQtKnM2 <= 0) {
    throw new Error(`Radye zemin taşıma gücü (qt) pozitif olmalıdır (${input.name}).`);
  }

  const offsetContour = offsetSimplePolygonOutward(input.structuralOuterContour, ampatmanM);
  const autoAxes = input.autoGenerateCalcAxes ?? true;
  const calcAxes = autoAxes
    ? buildAutoCalcAxesForPolygon(offsetContour, "raft", input.id, input.name, input.floorId, 2)
    : [];

  const raft: RaftFoundationV2 = {
    id: input.id,
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? "mat-c25",
    layer: input.layer ?? "Radye",
    contour: offsetContour,
    thicknessM,
    ampatmanM,
    meshTargetM,
    momentAngleDeg,
    subgradeReactionKoKnM3: knownFact(input.subgradeReactionKoKnM3, "user", "accepted", [
      `raft-ko:${input.id}`,
    ]),
    bearingCapacityQtKnM2: knownFact(input.bearingCapacityQtKnM2, "user", "accepted", [
      `raft-qt:${input.id}`,
    ]),
    isBeamSupported: input.isBeamSupported ?? false,
    designAxisIds: calcAxes.map((ax) => ax.id),
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  const commands: DocumentCommandV2[] = [
    { type: "UpsertEntity", entity: raft },
    ...calcAxes.map((axis): DocumentCommandV2 => ({ type: "UpsertEntity", entity: axis })),
  ];

  bus.applyCommand({
    type: "BatchCommands",
    label: `Radye Temel Yerleşimi (${input.name})`,
    commands,
  });

  const raftTab = bus.getWorkingDraft().graph.rebarPool.tabs.raft;
  const hasDia14 =
    raftTab.allowedDiametersMm.state === "known" &&
    raftTab.allowedDiametersMm.value.includes(DEFAULT_RAFT_MAIN_BAR_DIA_MM);

  return {
    raft,
    calcAxes,
    areaM2: round6(Math.abs(computePolygonSignedArea(offsetContour))),
    rebarPoolDia14Verified: hasDia14,
  };
}

// ---------------------------------------------------------------------------
// 2. Tip-13 Radye Boşluğu (Asansör / Tesisat Kuyusu — Çift Yönlü Sahip Bağı)
// ---------------------------------------------------------------------------

export interface PlaceRaftOpeningTip13Input {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly hostRaftId: string;
  readonly polygonM: readonly Point2D[];
  readonly minRequiredEdgeClearanceM?: number;
  readonly affectsPunchingPerimeter?: boolean;
  readonly openingRebar?: Partial<OpeningRebarSpecV2>;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface PlaceRaftOpeningTip13Result {
  readonly opening: HorizontalOpeningEntityV2;
  readonly hostRaftOpeningIds: readonly string[];
  readonly areaM2: number;
}

export function placeRaftOpeningTip13(
  bus: CommandBus,
  input: PlaceRaftOpeningTip13Input,
): PlaceRaftOpeningTip13Result {
  const draft = bus.getWorkingDraft();
  const hostRaft = draft.graph.foundations.find(
    (f): f is RaftFoundationV2 => f.id === input.hostRaftId && f.foundationKind === "raft",
  );
  if (!hostRaft) {
    throw new Error(`Radye boşluğu için sahip radye temel bulunamadı: ${input.hostRaftId}.`);
  }
  if (!isSimpleClosedPolygon(input.polygonM)) {
    throw new Error(`Radye boşluğu poligonu kapalı ve basit olmalıdır (${input.name}).`);
  }

  // Tüm boşluk köşeleri radye sınırları içinde olmalıdır
  for (const pt of input.polygonM) {
    if (!pointInPolygon(pt, hostRaft.contour, false)) {
      throw new Error(
        `Radye boşluğu "${input.name}" köşesi (${pt.x}, ${pt.y}) sahip radye "${hostRaft.name}" sınırları içinde değildir.`,
      );
    }
  }

  // Boşluk kenarları radye dış kenarlarını kesemez
  for (let i = 0; i < input.polygonM.length; i++) {
    const a1 = input.polygonM[i]!;
    const a2 = input.polygonM[(i + 1) % input.polygonM.length]!;
    for (let j = 0; j < hostRaft.contour.length; j++) {
      const b1 = hostRaft.contour[j]!;
      const b2 = hostRaft.contour[(j + 1) % hostRaft.contour.length]!;
      if (segmentsIntersect(a1, a2, b1, b2)) {
        throw new Error(
          `Radye boşluğu "${input.name}" kenarı sahip radye "${hostRaft.name}" dış sınırıyla kesişmektedir.`,
        );
      }
    }
  }

  // Aynı radyedeki mevcut boşluklarla çakışma kontrolü
  const siblingOpenings = draft.graph.openings.filter(
    (op): op is HorizontalOpeningEntityV2 =>
      op.ownerKind === "raft" && op.hostId === hostRaft.id && op.id !== input.id,
  );
  for (const sib of siblingOpenings) {
    const vertexInside =
      input.polygonM.some((pt) => pointInPolygon(pt, sib.polygonM, true)) ||
      sib.polygonM.some((pt) => pointInPolygon(pt, input.polygonM, true));
    let edgeCross = false;
    for (let i = 0; i < input.polygonM.length && !edgeCross; i++) {
      const a1 = input.polygonM[i]!;
      const a2 = input.polygonM[(i + 1) % input.polygonM.length]!;
      for (let j = 0; j < sib.polygonM.length; j++) {
        const b1 = sib.polygonM[j]!;
        const b2 = sib.polygonM[(j + 1) % sib.polygonM.length]!;
        if (segmentsIntersect(a1, a2, b1, b2)) {
          edgeCross = true;
          break;
        }
      }
    }
    if (vertexInside || edgeCross) {
      throw new Error(
        `Radye boşluğu "${input.name}", mevcut "${sib.name}" radye boşluğuyla çakışmaktadır.`,
      );
    }
  }

  const minEdgeClearanceM = computePolygonMinEdgeClearance(input.polygonM, hostRaft.contour);
  if (
    input.minRequiredEdgeClearanceM !== undefined &&
    minEdgeClearanceM < input.minRequiredEdgeClearanceM - 1e-6
  ) {
    throw new Error(
      `Radye boşluğu "${input.name}" dış kenar mesafesi (${minEdgeClearanceM.toFixed(2)} m), gereken minimum ${input.minRequiredEdgeClearanceM.toFixed(2)} m değerinden küçüktür.`,
    );
  }

  const opening: HorizontalOpeningEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "opening",
    ownerKind: "raft",
    name: input.name,
    floorId: input.floorId,
    hostId: hostRaft.id,
    polygonM: input.polygonM.map((p) => ({ x: p.x, y: p.y })),
    minEdgeClearanceM,
    affectsPunchingPerimeter: input.affectsPunchingPerimeter ?? true,
    openingRebar: {
      enabled: input.openingRebar?.enabled ?? true,
      barDiameterMm: input.openingRebar?.barDiameterMm ?? DEFAULT_RAFT_OPENING_BAR_DIA_MM,
      barCountPerSide: input.openingRebar?.barCountPerSide ?? DEFAULT_RAFT_OPENING_BAR_COUNT,
      anchorageLengthM: input.openingRebar?.anchorageLengthM ?? DEFAULT_RAFT_OPENING_ANCHORAGE_M,
      diagonalBarsEnabled: input.openingRebar?.diagonalBarsEnabled ?? true,
    },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: opening });

  const updatedRaft = bus
    .getWorkingDraft()
    .graph.foundations.find(
      (f): f is RaftFoundationV2 => f.id === hostRaft.id && f.foundationKind === "raft",
    );

  return {
    opening,
    hostRaftOpeningIds: updatedRaft ? [...updatedRaft.openingIds] : [opening.id],
    areaM2: round6(Math.abs(computePolygonSignedArea(opening.polygonM))),
  };
}

// ---------------------------------------------------------------------------
// 3. Sürekli (Mütemadi) Temel Yerleşimi
// ---------------------------------------------------------------------------

export interface PlaceContinuousFootingInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly widthM?: number;
  readonly heightM?: number;
  readonly eccentricityM?: number;
  readonly ampatmanLeftM?: number;
  readonly ampatmanRightM?: number;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export function placeContinuousFooting(
  bus: CommandBus,
  input: PlaceContinuousFootingInput,
): ContinuousFoundationV2 {
  const lengthM = Math.hypot(input.end.x - input.start.x, input.end.y - input.start.y);
  if (!Number.isFinite(lengthM) || lengthM < 0.2) {
    throw new Error(`Sürekli temel uzunluğu en az 20 cm olmalıdır (${input.name}).`);
  }
  const widthM = input.widthM ?? DEFAULT_CONTINUOUS_FOOTING_WIDTH_M;
  const heightM = input.heightM ?? DEFAULT_CONTINUOUS_FOOTING_HEIGHT_M;
  const ampatmanLeftM = input.ampatmanLeftM ?? DEFAULT_CONTINUOUS_FOOTING_AMPATMAN_M;
  const ampatmanRightM = input.ampatmanRightM ?? DEFAULT_CONTINUOUS_FOOTING_AMPATMAN_M;

  if (!Number.isFinite(widthM) || widthM <= 0 || !Number.isFinite(heightM) || heightM <= 0) {
    throw new Error(`Sürekli temel kesit boyutları (b, h) pozitif olmalıdır (${input.name}).`);
  }
  if (!Number.isFinite(ampatmanLeftM) || ampatmanLeftM < 0 || !Number.isFinite(ampatmanRightM) || ampatmanRightM < 0) {
    throw new Error(`Sürekli temel sağ/sol ampatman değerleri negatif olamaz (${input.name}).`);
  }

  const entity: ContinuousFoundationV2 = {
    id: input.id,
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? "mat-c25",
    layer: input.layer ?? "Sürekli Temel",
    start: { x: input.start.x, y: input.start.y },
    end: { x: input.end.x, y: input.end.y },
    widthM,
    heightM,
    eccentricityM: normalizeZero(input.eccentricityM ?? 0),
    ampatmanLeftM,
    ampatmanRightM,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity });
  return entity;
}

// ---------------------------------------------------------------------------
// 4. Tekil Temel 211001 Yerleşimi (Kolon Ekseni Kilitli)
// ---------------------------------------------------------------------------

export interface PlacePadFooting211001Input {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  /** Kolon bağlantısı (`211001`): verildiğinde konum ve açı kolon eksenine kilitlenir */
  readonly columnId: string | null;
  /** `columnId === null` ise zorunlu serbest yerleşim konumu */
  readonly position?: Point2D;
  readonly lxM?: number;
  readonly lyM?: number;
  readonly heightM?: number;
  readonly rotationRad?: number;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export function placePadFooting211001(
  bus: CommandBus,
  input: PlacePadFooting211001Input,
): IsolatedFoundationV2 {
  const lxM = input.lxM ?? DEFAULT_PAD_FOOTING_LX_M;
  const lyM = input.lyM ?? DEFAULT_PAD_FOOTING_LY_M;
  const heightM = input.heightM ?? DEFAULT_PAD_FOOTING_HEIGHT_M;

  if (!Number.isFinite(lxM) || lxM <= 0 || !Number.isFinite(lyM) || lyM <= 0 || !Number.isFinite(heightM) || heightM <= 0) {
    throw new Error(`Tekil temel (211001) boyutları (Lx, Ly, H) pozitif olmalıdır (${input.name}).`);
  }

  let resolvedPosition: Point2D;
  let resolvedRotationRad = input.rotationRad ?? 0;

  if (input.columnId !== null) {
    const col = bus.getWorkingDraft().graph.columns.find((c) => c.id === input.columnId);
    if (!col) {
      throw new Error(`Tekil temel (211001) için bağlı kolon bulunamadı: ${input.columnId}.`);
    }
    const minColX = col.sectionKind === "circle" ? (col.diameterM ?? col.bM) : col.bM;
    const minColY = col.sectionKind === "circle" ? (col.diameterM ?? col.hM) : col.hM;
    if (lxM < minColX - 1e-6 || lyM < minColY - 1e-6) {
      throw new Error(
        `Tekil temel "${input.name}" boyutları (${(lxM * 100).toFixed(0)}×${(lyM * 100).toFixed(0)} cm) bağlı kolon "${col.name}" kesitinden küçük olamaz.`,
      );
    }
    // 211001 kolon ekseni kilidi: kolonun gerçek merkezine kilitlenir
    resolvedPosition = {
      x: round6(col.position.x + col.eccentricityXM),
      y: round6(col.position.y + col.eccentricityYM),
    };
    resolvedRotationRad = input.rotationRad ?? col.rotationRad;
  } else {
    if (!input.position) {
      throw new Error(`Kolona bağlı olmayan tekil temel için geçerli konum (position) verilmelidir (${input.name}).`);
    }
    resolvedPosition = { x: input.position.x, y: input.position.y };
  }

  const entity: IsolatedFoundationV2 = {
    id: input.id,
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? "mat-c25",
    layer: input.layer ?? "Tekil Temel",
    columnId: input.columnId,
    position: resolvedPosition,
    lxM,
    lyM,
    heightM,
    rotationRad: normalizeZero(resolvedRotationRad),
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity });
  return entity;
}

// ---------------------------------------------------------------------------
// 5. Temel Bağ Kirişi Yerleşimi (İki Temel Arası)
// ---------------------------------------------------------------------------

export interface PlaceTieBeamInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly startFoundationId?: string;
  readonly endFoundationId?: string;
  readonly start?: Point2D;
  readonly end?: Point2D;
  readonly bM?: number;
  readonly hM?: number;
  readonly topOffsetM?: number;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

function resolveFoundationAnchorPoint(
  bus: CommandBus,
  foundationId: string,
): Point2D {
  const fnd = bus.getWorkingDraft().graph.foundations.find((f) => f.id === foundationId);
  if (!fnd) {
    throw new Error(`Bağ kirişi için hedef temel bulunamadı: ${foundationId}.`);
  }
  if (fnd.foundationKind === "isolated") {
    return { x: fnd.position.x, y: fnd.position.y };
  }
  if (fnd.foundationKind === "continuous" || fnd.foundationKind === "tieBeam") {
    return {
      x: round6(0.5 * (fnd.start.x + fnd.end.x)),
      y: round6(0.5 * (fnd.start.y + fnd.end.y)),
    };
  }
  // Radye ağırlık merkezi
  let sx = 0;
  let sy = 0;
  for (const p of fnd.contour) {
    sx += p.x;
    sy += p.y;
  }
  const count = Math.max(1, fnd.contour.length);
  return { x: round6(sx / count), y: round6(sy / count) };
}

export function placeTieBeam(
  bus: CommandBus,
  input: PlaceTieBeamInput,
): TieBeamFoundationV2 {
  if (
    input.startFoundationId !== undefined &&
    input.endFoundationId !== undefined &&
    input.startFoundationId === input.endFoundationId
  ) {
    throw new Error(`Temel bağ kirişi aynı temeli kendisine bağlayamaz (${input.startFoundationId}).`);
  }

  const start =
    input.start ??
    (input.startFoundationId ? resolveFoundationAnchorPoint(bus, input.startFoundationId) : null);
  const end =
    input.end ??
    (input.endFoundationId ? resolveFoundationAnchorPoint(bus, input.endFoundationId) : null);

  if (!start || !end) {
    throw new Error(`Bağ kirişi için iki temel kimliği veya açık başlangıç/bitiş noktaları zorunludur (${input.name}).`);
  }

  const lengthM = Math.hypot(end.x - start.x, end.y - start.y);
  if (!Number.isFinite(lengthM) || lengthM < 0.2) {
    throw new Error(`Bağ kirişi uzunluğu en az 20 cm olmalıdır (${input.name}).`);
  }

  const bM = input.bM ?? DEFAULT_TIE_BEAM_WIDTH_M;
  const hM = input.hM ?? DEFAULT_TIE_BEAM_HEIGHT_M;
  if (!Number.isFinite(bM) || bM <= 0 || !Number.isFinite(hM) || hM <= 0) {
    throw new Error(`Bağ kirişi kesit boyutları (b, h) pozitif olmalıdır (${input.name}).`);
  }

  const entity: TieBeamFoundationV2 = {
    id: input.id,
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? "mat-c25",
    layer: input.layer ?? "Bağ Kirişi",
    start: { x: start.x, y: start.y },
    end: { x: end.x, y: end.y },
    bM,
    hM,
    topOffsetM: normalizeZero(input.topOffsetM ?? 0),
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity });
  return entity;
}

// ---------------------------------------------------------------------------
// 6. Merdiven Yerleşimi (39 `.stm` Kataloğu + Rota, 15 cm Ø14, 2323=false, 6 Aks)
// ---------------------------------------------------------------------------

export interface PlaceStairInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly creationMode: "stmTemplate" | "route";
  /** `creationMode === "stmTemplate"` iken `STAIR_STM_CATALOG_39` içinden dosya/kimlik */
  readonly stmTemplateName?: string | null;
  /** `creationMode === "route"` iken kapalı rota poligonu */
  readonly routePolygonM?: readonly Point2D[] | null;
  readonly origin: Point2D;
  readonly rotationRad?: number;
  /** Plak kalınlığı (m, ADR-059/060 büro varsayılanı: 0.15 m) */
  readonly slabThicknessM?: number;
  /** Ana donatı çapı (mm, ADR-059/060 büro varsayılanı: 14 mm) */
  readonly mainBarDiaMm?: number;
  /** Akıllı bağlantı [2323]: ADR-059/060 büro varsayılanı false */
  readonly smartConnect2323?: boolean;
  readonly analysisMode?: "withStructure" | "independent";
  /** Kat yüksekliği (m, varsayılan: belgedeki kattan veya 3.00 m) */
  readonly totalHeightM?: number;
  readonly areas?: readonly StairAreaV2[];
  /** Kenar bazlı mesnet koşulları (en az 1 mesnet önerilir) */
  readonly edgeSupports?: readonly StairEdgeSupportV2[];
  /** Otomatik üretilecek hesap aksı sayısı (varsayılan: 6, üst sınır: 6) */
  readonly calcAxisCount?: number;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface PlaceStairResult {
  readonly stair: StairEntityV2;
  readonly calcAxes: readonly DesignAxisEntityV2[];
  readonly catalogEntry: StairStmCatalogEntry | null;
}

function buildDefaultStairAreas(
  stairId: string,
  flightCount: number,
  hasLanding: boolean,
  totalHeightM: number,
): StairAreaV2[] {
  const safeFlights = Math.max(1, flightCount);
  const totalRisers = Math.max(safeFlights * 4, Math.round(totalHeightM / 0.175));
  const risersPerFlight = Math.max(2, Math.round(totalRisers / safeFlights));
  const riseM = round6(totalHeightM / (risersPerFlight * safeFlights));
  const treadM = 0.28;

  const areas: StairAreaV2[] = [];
  for (let i = 0; i < safeFlights; i++) {
    areas.push({
      id: `${stairId}-kol-${i + 1}`,
      name: `KOL${i + 1}`,
      role: "flight",
      deadFinishLoadKnM2: knownFact(DEFAULT_STAIR_DEAD_FINISH_KN_M2, "user", "accepted"),
      liveLoadKnM2: knownFact(DEFAULT_STAIR_LIVE_LOAD_KN_M2, "user", "accepted"),
      riserCount: risersPerFlight,
      riseM,
      treadM,
    });
    if (hasLanding && (i < safeFlights - 1 || safeFlights === 1)) {
      areas.push({
        id: `${stairId}-sah-${i + 1}`,
        name: safeFlights <= 2 ? "SAHANLIK" : `SAHANLIK${i + 1}`,
        role: "landing",
        deadFinishLoadKnM2: knownFact(DEFAULT_STAIR_DEAD_FINISH_KN_M2, "user", "accepted"),
        liveLoadKnM2: knownFact(DEFAULT_STAIR_LIVE_LOAD_KN_M2, "user", "accepted"),
        riserCount: 0,
        riseM: 0,
        treadM: 0,
      });
    }
  }
  return areas;
}

function buildDefaultStairFootprint(origin: Point2D, flightCount: number): Point2D[] {
  const width = flightCount >= 2 ? 2.75 : 1.35;
  const length = flightCount >= 2 ? 3.75 : 3.2;
  return [
    { x: origin.x, y: origin.y },
    { x: origin.x + width, y: origin.y },
    { x: origin.x + width, y: origin.y + length },
    { x: origin.x, y: origin.y + length },
  ];
}

export function placeStairFromCatalogOrRoute(
  bus: CommandBus,
  input: PlaceStairInput,
): PlaceStairResult {
  const slabThicknessM = input.slabThicknessM ?? DEFAULT_STAIR_THICKNESS_M;
  const mainBarDiaMm = input.mainBarDiaMm ?? DEFAULT_STAIR_MAIN_BAR_DIA_MM;
  const smartConnect2323 = input.smartConnect2323 ?? DEFAULT_STAIR_SMART_CONNECT_2323;
  const analysisMode = input.analysisMode ?? "withStructure";
  const calcAxisCount = input.calcAxisCount ?? MAX_STAIR_CALC_AXES;

  if (!Number.isFinite(slabThicknessM) || slabThicknessM < 0.12) {
    throw new Error(
      `Merdiven plak kalınlığı en az 12 cm olmalıdır (${input.name}: ${(slabThicknessM * 100).toFixed(1)} cm).`,
    );
  }
  if (!Number.isFinite(mainBarDiaMm) || mainBarDiaMm < 8) {
    throw new Error(`Merdiven ana donatı çapı geçersiz: Ø${mainBarDiaMm}.`);
  }
  if (!Number.isInteger(calcAxisCount) || calcAxisCount < 0 || calcAxisCount > MAX_STAIR_CALC_AXES) {
    throw new Error(
      `Merdiven hesap aksı sayısı 0 ile ${MAX_STAIR_CALC_AXES} arasında olmalıdır (verilen: ${calcAxisCount}).`,
    );
  }

  let catalogEntry: StairStmCatalogEntry | null = null;
  let resolvedStmName: string | null = null;
  let resolvedRoutePoly: Point2D[] | null = null;
  let footprintForAxes: Point2D[];

  if (input.creationMode === "stmTemplate") {
    const requested = input.stmTemplateName ?? "default.stm";
    catalogEntry = findStairStmTemplate(requested);
    if (!catalogEntry) {
      throw new Error(
        `Geçersiz merdiven şablonu: "${requested}". 39 adet ideCAD .stm kataloğundan (STAIR_STM_CATALOG_39) seçim yapılmalıdır.`,
      );
    }
    resolvedStmName = catalogEntry.fileName;
    footprintForAxes = buildDefaultStairFootprint(input.origin, catalogEntry.flightCount);
  } else {
    if (!input.routePolygonM || !isSimpleClosedPolygon(input.routePolygonM)) {
      throw new Error(
        `Rota ile özel merdiven oluşturmak için kapalı ve kendini kesmeyen bir poligon (routePolygonM) zorunludur (${input.name}).`,
      );
    }
    resolvedRoutePoly = input.routePolygonM.map((p) => ({ x: p.x, y: p.y }));
    footprintForAxes = resolvedRoutePoly;
  }

  const floor = bus.getWorkingDraft().graph.floors.find((f) => f.id === input.floorId);
  const totalHeightM = input.totalHeightM ?? floor?.heightM ?? 3.0;

  const areas: StairAreaV2[] =
    input.areas && input.areas.length > 0
      ? input.areas.map((a) => ({ ...a }))
      : buildDefaultStairAreas(
          input.id,
          catalogEntry ? catalogEntry.flightCount : 2,
          catalogEntry ? catalogEntry.hasLanding : true,
          totalHeightM,
        );

  const edgeSupports: StairEdgeSupportV2[] =
    input.edgeSupports && input.edgeSupports.length > 0
      ? input.edgeSupports.map((e) => ({ ...e }))
      : [
          { edgeIndex: 0, condition: "connectedToElement", connectedElementId: null },
          { edgeIndex: 2, condition: "connectedToElement", connectedElementId: null },
        ];

  const calcAxes =
    calcAxisCount > 0
      ? buildAutoCalcAxesForPolygon(
          footprintForAxes,
          "stair",
          input.id,
          input.name,
          input.floorId,
          calcAxisCount,
        )
      : [];

  const stair: StairEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "stair",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? "mat-c25",
    layer: input.layer ?? "Merdiven",
    creationMode: input.creationMode,
    stmTemplateName: resolvedStmName,
    routePolygonM: resolvedRoutePoly,
    origin: { x: input.origin.x, y: input.origin.y },
    rotationRad: normalizeZero(input.rotationRad ?? 0),
    slabThicknessM,
    mainBarDiaMm,
    smartConnect2323,
    analysisMode,
    areas,
    edgeSupports,
    designAxisIds: calcAxes.map((ax) => ax.id),
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  const commands: DocumentCommandV2[] = [
    { type: "UpsertEntity", entity: stair },
    ...calcAxes.map((axis): DocumentCommandV2 => ({ type: "UpsertEntity", entity: axis })),
  ];

  bus.applyCommand({
    type: "BatchCommands",
    label: `Merdiven Yerleşimi (${input.name})`,
    commands,
  });

  return {
    stair,
    calcAxes,
    catalogEntry,
  };
}

/**
 * Modeless `Merdiven Mesnet Koşullarını Belirle` panelinden merdivenin kenar mesnetlerini
 * ve analiz modunu (`withStructure` / `independent`) atomik günceller.
 */
export function assignStairEdgeSupports(
  bus: CommandBus,
  stairId: string,
  edgeSupports: readonly StairEdgeSupportV2[],
  analysisMode: "withStructure" | "independent",
): StairEntityV2 {
  const existing = bus.getWorkingDraft().graph.stairs.find((s) => s.id === stairId);
  if (!existing) {
    throw new Error(`Mesnet koşulu atanacak merdiven bulunamadı: ${stairId}.`);
  }
  const hasSupportedEdge = edgeSupports.some((e) => e.condition !== "free");
  if (!hasSupportedEdge) {
    throw new Error(`Merdiven "${existing.name}" için en az bir kenar mesnetlenmelidir.`);
  }

  const updated: StairEntityV2 = {
    ...existing,
    analysisMode,
    edgeSupports: edgeSupports.map((e) => ({ ...e })),
  };
  bus.applyCommand({ type: "UpsertEntity", entity: updated });
  return updated;
}
