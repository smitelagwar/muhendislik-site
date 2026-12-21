import {
  canonicalJson,
  computeDocumentHashes,
  type DocumentHashesV2,
} from "./hashes";
import type { HsyncadDocumentV2 } from "./types";

/**
 * Hsyncad V2 (`.hsyncad.json` / `schemaVersion === 2`) Belge Tanıma,
 * Tip-Güvenli Doğrulama ve Deterministik Serileştirme Modülü.
 *
 * - Hem doğrudan `HsyncadDocumentV2` nesnesini hem de V2 belge zarfını
 *   (`{ document: HsyncadDocumentV2, ... }`) kayıpsız doğrular.
 * - Bozuk veya eksik alanlarda anlaşılır Türkçe `Error` üretir.
 */

const VALID_PROVENANCE_SOURCES = new Set<string>([
  "empty",
  "v1_migration",
  "ide_import",
  "dwg_ingest",
]);

const REQUIRED_GRAPH_ARRAY_FIELDS = [
  "floors",
  "materials",
  "axes",
  "columns",
  "beams",
  "bandBeams",
  "shearWalls",
  "partitionWalls",
  "slabs",
  "foundations",
  "stairs",
  "openings",
  "designAxes",
  "loads",
  "conflicts",
] as const;

const REQUIRED_GRAPH_OBJECT_FIELDS = [
  "units",
  "elementDefaults",
  "rebarPool",
  "rcParameters",
  "analysisSettings",
  "analysisCache",
] as const;

const REQUIRED_ANALYSIS_TAB_FIELDS = [
  "general",
  "tbdySeismic",
  "foundationSoil",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEnvelopeWithV2Document(data: Record<string, unknown>): boolean {
  if (!isRecord(data.document)) {
    return false;
  }
  const inner = data.document;
  return inner.schemaVersion === 2 && isRecord(inner.graph);
}

function unwrapV2DocumentPayload(data: unknown): Record<string, unknown> {
  if (!isRecord(data)) {
    throw new Error("V2 çalışma dosyası bir JSON nesnesi olmalıdır.");
  }
  if (data.schemaVersion === 2) {
    return data;
  }
  if (isEnvelopeWithV2Document(data)) {
    return data.document as Record<string, unknown>;
  }
  throw new Error(
    "Geçersiz Hsyncad V2 belge başlığı: 'schemaVersion: 2' ve 'graph' yapısı bekleniyor.",
  );
}

function assertExpectedHashesIfPresent(
  envelope: Record<string, unknown>,
  computed: DocumentHashesV2,
): void {
  const hashFields: ReadonlyArray<readonly [keyof DocumentHashesV2, string]> = [
    ["physicsHash", "physicsHash"],
    ["solveHash", "solveHash"],
    ["designHash", "designHash"],
    ["documentHash", "documentHash"],
  ];

  const sourceCandidates: Array<Record<string, unknown>> = [];
  if (isRecord(envelope.hashes)) {
    sourceCandidates.push(envelope.hashes);
  }
  sourceCandidates.push(envelope);

  for (const candidate of sourceCandidates) {
    for (const [key, label] of hashFields) {
      const expected = candidate[key];
      if (typeof expected === "string" && expected.trim().length > 0) {
        if (expected !== computed[key]) {
          throw new Error(
            `V2 belge bütünlük doğrulaması başarısız (${label} uyuşmuyor): beklenen=${expected.slice(0, 12)}…, hesaplanan=${computed[key].slice(0, 12)}….`,
          );
        }
      }
    }
  }
}

/**
 * Verilen JSON verisinin Hsyncad V2 (`schemaVersion === 2`) belgesi veya
 * V2 belge zarfı olup olmadığını hızlı ve güvenli biçimde kontrol eder.
 */
export function isHsyncadDocumentV2Payload(data: unknown): boolean {
  if (!isRecord(data)) {
    return false;
  }
  if (data.schemaVersion === 2 && isRecord(data.graph)) {
    return true;
  }
  return isEnvelopeWithV2Document(data);
}

/**
 * Hsyncad V2 belgesinin 4 katmanlı deterministik SHA-256 özetlerini yeniden hesaplar.
 */
export function recomputeDocumentHashesV2(doc: HsyncadDocumentV2): DocumentHashesV2 {
  return computeDocumentHashes(doc);
}

/**
 * Bilinmeyen JSON verisini zorunlu Hsyncad V2 şema sözleşmesine göre doğrular
 * ve tip-güvenli `HsyncadDocumentV2` nesnesi olarak döndürür.
 */
export function validateHsyncadDocumentV2(data: unknown): HsyncadDocumentV2 {
  if (!isRecord(data)) {
    throw new Error("V2 çalışma dosyası geçerli bir JSON nesnesi değil.");
  }

  const isWrapped = data.schemaVersion !== 2 && isEnvelopeWithV2Document(data);
  const root = unwrapV2DocumentPayload(data);

  if (root.schemaVersion !== 2) {
    throw new Error(
      `Desteklenmeyen V2 belge sürümü: schemaVersion=${String(root.schemaVersion)} (beklenen: 2).`,
    );
  }
  if (typeof root.documentId !== "string" || root.documentId.trim().length === 0) {
    throw new Error("V2 belge doğrulama hatası: 'documentId' boş olmayan bir metin olmalıdır.");
  }
  if (typeof root.name !== "string") {
    throw new Error("V2 belge doğrulama hatası: 'name' metin olmalıdır.");
  }
  if (
    typeof root.revision !== "number" ||
    !Number.isInteger(root.revision) ||
    root.revision < 0
  ) {
    throw new Error(
      "V2 belge doğrulama hatası: 'revision' negatif olmayan bir tam sayı olmalıdır.",
    );
  }

  if (!isRecord(root.graph)) {
    throw new Error("V2 belge doğrulama hatası: 'graph' nesnesi eksik veya geçersiz.");
  }
  const graph = root.graph;

  for (const field of REQUIRED_GRAPH_ARRAY_FIELDS) {
    if (!Array.isArray(graph[field])) {
      throw new Error(
        `V2 belge doğrulama hatası: 'graph.${field}' bir dizi (array) olmalıdır.`,
      );
    }
  }

  for (const field of REQUIRED_GRAPH_OBJECT_FIELDS) {
    if (!isRecord(graph[field])) {
      throw new Error(
        `V2 belge doğrulama hatası: 'graph.${field}' nesnesi eksik veya geçersiz.`,
      );
    }
  }

  const floors = graph.floors as unknown[];
  if (floors.length === 0) {
    throw new Error("V2 belge doğrulama hatası: 'graph.floors' en az bir kat içermelidir.");
  }
  for (let i = 0; i < floors.length; i++) {
    const floor = floors[i];
    if (!isRecord(floor)) {
      throw new Error(`V2 belge doğrulama hatası: 'graph.floors[${i}]' nesne olmalıdır.`);
    }
    if (typeof floor.id !== "string" || floor.id.trim().length === 0) {
      throw new Error(`V2 belge doğrulama hatası: 'graph.floors[${i}].id' geçersiz.`);
    }
    if (typeof floor.name !== "string") {
      throw new Error(`V2 belge doğrulama hatası: 'graph.floors[${i}].name' geçersiz.`);
    }
    if (typeof floor.elevationM !== "number" || !Number.isFinite(floor.elevationM)) {
      throw new Error(`V2 belge doğrulama hatası: 'graph.floors[${i}].elevationM' sonlu sayı olmalıdır.`);
    }
    if (
      typeof floor.heightM !== "number" ||
      !Number.isFinite(floor.heightM) ||
      floor.heightM <= 0
    ) {
      throw new Error(`V2 belge doğrulama hatası: 'graph.floors[${i}].heightM' pozitif sonlu sayı olmalıdır.`);
    }
  }

  const materials = graph.materials as unknown[];
  for (let i = 0; i < materials.length; i++) {
    const mat = materials[i];
    if (!isRecord(mat)) {
      throw new Error(`V2 belge doğrulama hatası: 'graph.materials[${i}]' nesne olmalıdır.`);
    }
    if (typeof mat.id !== "string" || mat.id.trim().length === 0) {
      throw new Error(`V2 belge doğrulama hatası: 'graph.materials[${i}].id' geçersiz.`);
    }
    if (typeof mat.name !== "string") {
      throw new Error(`V2 belge doğrulama hatası: 'graph.materials[${i}].name' geçersiz.`);
    }
    if (mat.kind !== "concrete" && mat.kind !== "steel") {
      throw new Error(`V2 belge doğrulama hatası: 'graph.materials[${i}].kind' geçersiz.`);
    }
  }

  const analysisSettings = graph.analysisSettings as Record<string, unknown>;
  if (!isRecord(analysisSettings.tabs)) {
    throw new Error(
      "V2 belge doğrulama hatası: 'graph.analysisSettings.tabs' nesnesi eksik.",
    );
  }
  for (const tabKey of REQUIRED_ANALYSIS_TAB_FIELDS) {
    if (!isRecord(analysisSettings.tabs[tabKey])) {
      throw new Error(
        `V2 belge doğrulama hatası: 'graph.analysisSettings.tabs.${tabKey}' nesnesi eksik.`,
      );
    }
  }

  const rcParameters = graph.rcParameters as Record<string, unknown>;
  if (!isRecord(rcParameters.dialogs)) {
    throw new Error(
      "V2 belge doğrulama hatası: 'graph.rcParameters.dialogs' nesnesi eksik.",
    );
  }

  if (!Array.isArray(root.drafting)) {
    throw new Error("V2 belge doğrulama hatası: 'drafting' bir dizi olmalıdır.");
  }
  if (root.nativeEnvelope !== null && !isRecord(root.nativeEnvelope)) {
    throw new Error(
      "V2 belge doğrulama hatası: 'nativeEnvelope' null veya nesne olmalıdır.",
    );
  }
  if (
    !Array.isArray(root.appliedProfileIds) ||
    !root.appliedProfileIds.every((item) => typeof item === "string")
  ) {
    throw new Error(
      "V2 belge doğrulama hatası: 'appliedProfileIds' metin dizisi olmalıdır.",
    );
  }
  if (!isRecord(root.provenance)) {
    throw new Error("V2 belge doğrulama hatası: 'provenance' nesnesi eksik veya geçersiz.");
  }
  if (
    typeof root.provenance.createdFrom !== "string" ||
    !VALID_PROVENANCE_SOURCES.has(root.provenance.createdFrom)
  ) {
    throw new Error(
      `V2 belge doğrulama hatası: 'provenance.createdFrom' geçersiz (${String(root.provenance.createdFrom)}).`,
    );
  }
  if (typeof root.provenance.adrVersion !== "string") {
    throw new Error("V2 belge doğrulama hatası: 'provenance.adrVersion' metin olmalıdır.");
  }

  const validatedDoc = root as unknown as HsyncadDocumentV2;

  let computedHashes: DocumentHashesV2;
  try {
    computedHashes = recomputeDocumentHashesV2(validatedDoc);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "bilinmeyen hata";
    throw new Error(`V2 belge özeti (hash) hesaplanamadı; yapı eksik veya bozuk: ${detail}`);
  }

  if (isWrapped) {
    assertExpectedHashesIfPresent(data, computedHashes);
  }

  return validatedDoc;
}

/**
 * `.hsyncad.json` UTF-8 metnini ayrıştırır ve tam V2 şema/hash doğrulamasından geçirir.
 */
export function parseHsyncadDocumentV2Json(text: string): HsyncadDocumentV2 {
  if (typeof text !== "string" || text.trim().length === 0) {
    throw new Error("V2 çalışma dosyası boş.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "söz dizimi hatası";
    throw new Error(`V2 çalışma dosyası geçerli JSON değil: ${detail}`);
  }
  return validateHsyncadDocumentV2(parsed);
}

/**
 * `HsyncadDocumentV2` belgesini deterministik kanonik `.hsyncad.json` metni olarak serileştirir.
 */
export function serializeHsyncadDocumentV2Json(doc: HsyncadDocumentV2): string {
  return canonicalJson(doc);
}
