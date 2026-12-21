/**
 * Açık Kayıp Bildirimi & Gramer Kapısı (`KARAR-D03` / `O2`).
 *
 * Hedef sürümde henüz doğrulanmış yazıcısı bulunmayan veya `ide10-grammar.json`
 * içinde `assumption: true` / `kaynak: "VARSAYIM"` taşıyan kurala dayanan hiçbir
 * fiziksel veri sessizce yutulmaz; `CompileDiagnostic[]` üretilir ve varsayılan
 * `strictLossless: true` modda kayıplı çıktı bloklanır (`.hsyncad` koruma uyarısıyla).
 */

import ide10GrammarSchema from "../ide-import/ide10-grammar.json";
import type { CompileTargetFormat } from "./backbone-loader";
import type { SemanticExportIR } from "./semantic-ir";

export interface CompileDiagnostic {
  code: string;
  severity: "error" | "warning";
  elementId: string | null;
  fieldPath: string;
  targetFormat: CompileTargetFormat;
  reason: string;
  suggestion?: string;
}

export interface ObligationGuardOptions {
  /** Varsayılan `true`: doğrulanmamış/kayıplı fiziksel alan varsa çıktıyı bloklar. */
  strictLossless?: boolean;
  /** Test veya üretim gramer denetimi için özel gramer nesnesi enjeksiyonu. */
  grammarOverride?: Record<string, unknown>;
}

export interface ObligationGuardReport {
  blocked: boolean;
  strictLossless: boolean;
  grammarVersion: string;
  grammarAssumptions: string[];
  diagnostics: CompileDiagnostic[];
  omittedElements: string[];
}

const HSYNCAD_PRESERVE_HINT =
  "Model verinizin tamamı .hsyncad çalışma dosyasında kayıpsız korunur.";

const REQUIRED_PRODUCTION_GRAMMAR_IDS = [
  { collection: "kayitTipleri", id: "ELEMAN-GEOMETRI" },
  { collection: "surnumKosullari", id: "V-211150" },
  { collection: "surnumKosullari", id: "V-ENCODED" },
  { collection: "akisDisiTasiyicilar", id: "R1-MALZEME" },
  { collection: "akisDisiTasiyicilar", id: "R3-DEPREM-ZEMIN" },
  { collection: "akisDisiTasiyicilar", id: "R4-DONATI" },
] as const;

const VALID_TBDY_DTS_VALUES: ReadonlySet<string> = new Set([
  "1", "1a",
  "2", "2a",
  "3", "3a",
  "4", "4a",
]);

/** v10 (`201091`) sabit u8 16-sekme havuzu henüz kanıtlanmadığından v10'da bloklu kalan sekmeler. */
const R4_V10_UNVERIFIED_POOL_TABS = [
  "shearWall",
  "couplingBeam",
  "slab",
  "ribbedSlab",
  "waffleSlab",
  "raft",
  "continuousFoundation",
  "isolatedFoundation",
  "tieBeam",
  "stair",
  "retainingWall",
  "pile",
  "bandBeam",
  "openingRebar",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function walkAssumptions(node: unknown, prefix: string, out: string[]): void {
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      walkAssumptions(node[i], `${prefix}[${i}]`, out);
    }
    return;
  }
  if (!isRecord(node)) return;
  const isAssumption = node["assumption"] === true || node["kaynak"] === "VARSAYIM";
  const label = node["id"] !== undefined ? `${prefix}:${String(node["id"])}` : prefix;
  if (isAssumption && !out.includes(label)) {
    out.push(label);
  }
  for (const [key, child] of Object.entries(node)) {
    if (key === "assumption" || key === "kaynak") continue;
    walkAssumptions(child, `${label}.${key}`, out);
  }
}

/** `ide10-grammar.json` içindeki tüm `assumption: true` / `VARSAYIM` yollarını toplar. */
export function collectGrammarAssumptions(
  grammar: Record<string, unknown> = ide10GrammarSchema as unknown as Record<string, unknown>,
): string[] {
  const out: string[] = [];
  walkAssumptions(grammar, "", out);
  return out;
}

function findGrammarRule(
  grammar: Record<string, unknown>,
  collection: string,
  id: string,
): Record<string, unknown> | null {
  const list = grammar[collection];
  if (!Array.isArray(list)) return null;
  for (const item of list) {
    if (isRecord(item) && item["id"] === id) {
      return item;
    }
  }
  return null;
}

/**
 * `SemanticExportIR` içindeki tüm öğeleri ve gramer sözleşmesini denetler.
 * Faz 1 doğrulanmış kapsamı: proje adı, katlar, R1 malzeme, R3 ön-kat/spektrum,
 * doğrusal akslar (Tip 6), kolonlar (Tip 4), kirişler (Tip 5: kesit, ters yönlü yüz hizası,
 * duvar yükü 10580, saplama referansı).
 */
export function evaluateCompileObligations(
  ir: SemanticExportIR,
  targetFormat: CompileTargetFormat,
  options: ObligationGuardOptions = {},
): ObligationGuardReport {
  const strictLossless = options.strictLossless ?? true;
  const grammar =
    options.grammarOverride ?? (ide10GrammarSchema as unknown as Record<string, unknown>);
  const grammarVersion = String(grammar["semaSurumu"] ?? "unknown");
  const grammarAssumptions = collectGrammarAssumptions(grammar);

  const diagnostics: CompileDiagnostic[] = [];
  const omittedElements: string[] = [];

  const pushUnsupported = (
    code: string,
    elementId: string | null,
    fieldPath: string,
    reason: string,
    hardBlockEvenNonStrict = false,
  ): void => {
    const severity: "error" | "warning" =
      hardBlockEvenNonStrict || strictLossless ? "error" : "warning";
    diagnostics.push({
      code,
      severity,
      elementId,
      fieldPath,
      targetFormat,
      reason: `${reason} ${HSYNCAD_PRESERVE_HINT}`,
      suggestion: "Doğrulanmamış fiziksel alanlar .hsyncad biçiminde kayıpsız saklanabilir.",
    });
    if (elementId && !omittedElements.includes(elementId)) {
      omittedElements.push(elementId);
    }
  };

  // 1. Gramer üretim kapısı: zorunlu kurallar VARSAYIM/assumption olamaz
  for (const req of REQUIRED_PRODUCTION_GRAMMAR_IDS) {
    const rule = findGrammarRule(grammar, req.collection, req.id);
    if (!rule) {
      if (options.grammarOverride) {
        // Override kısmi test şeması olabilir; eksik değilse assumption kontrol edilir
        continue;
      }
      pushUnsupported(
        "GRAMMAR_RULE_MISSING",
        null,
        `grammar.${req.collection}:${req.id}`,
        `Zorunlu gramer kuralı (${req.collection}:${req.id}) bulunamadı.`,
        true,
      );
      continue;
    }
    if (rule["assumption"] === true || rule["kaynak"] === "VARSAYIM") {
      pushUnsupported(
        "GRAMMAR_ASSUMPTION_BLOCKED",
        null,
        `grammar.${req.collection}:${req.id}`,
        `Üretim derleyicisi assumption:true / VARSAYIM gramer kuralına (${req.collection}:${req.id}) dayanamaz.`,
        true,
      );
    }
  }

  // 2. Temel model değişmezleri
  if (ir.floors.length === 0) {
    pushUnsupported(
      "NO_FLOORS",
      null,
      "graph.floors",
      "En az bir kat tanımı olmadan native IDE dosyası üretilemez.",
      true,
    );
  }

  const floorIds = new Set(ir.floors.map((f) => f.id));
  for (const f of ir.floors) {
    if (!f.name.trim()) {
      pushUnsupported("EMPTY_FLOOR_NAME", f.id, `floors[${f.id}].name`, "Kat adı boş olamaz.", true);
    }
    if (!Number.isFinite(f.heightM) || f.heightM < 0.1 || f.heightM > 100) {
      pushUnsupported(
        "INVALID_FLOOR_HEIGHT",
        f.id,
        `floors[${f.id}].heightM`,
        `Kat yüksekliği (${f.heightM} m) ideCAD geçerli aralığı [0.1, 100] m dışındadır.`,
        true,
      );
    }
    // Faz 9 (`faz9-grammar.json` A1_kayitKatVarsayim2): Kat-bazlı HYK, rijit kat X/Y, bodrum ve asansör/makine dairesi
    // canlı çift-kayıtla kanıtlandı; yalnızca geçersiz HYK aralığı (0, 1.0] dışı hata olarak engellenir.
    if (
      f.liveLoadParticipationN !== null &&
      (!Number.isFinite(f.liveLoadParticipationN) || f.liveLoadParticipationN <= 0 || f.liveLoadParticipationN > 1.0)
    ) {
      pushUnsupported(
        "INVALID_FLOOR_HYK",
        f.id,
        `floors[${f.id}].liveLoadParticipationN`,
        `Kat "${f.name}" HYK değeri (${f.liveLoadParticipationN}) geçerli TBDY aralığı (0, 1.0] dışındadır.`,
        true,
      );
    }
  }

  // 3. R1 Tek beton sınıfı kuralı ve bozuk şablon malzemesi yasağı (ADR-045: C25 B420C TEST / γ=2.70)
  const concreteMaterials = ir.materials.filter((m) => m.kind === "concrete");
  if (concreteMaterials.length > 1) {
    const distinctGrades = new Set(concreteMaterials.map((m) => m.concreteGrade ?? m.name));
    if (distinctGrades.size > 1) {
      pushUnsupported(
        "MULTIPLE_CONCRETE_GRADES_FORBIDDEN",
        concreteMaterials[1]!.id,
        "materials.concrete",
        `Tek beton sınıfı kuralı ihlali: birden fazla beton sınıfı bulundu (${[...distinctGrades].join(", ")}).`,
        true,
      );
    }
  }
  for (const mat of ir.materials) {
    const isTestConcrete = /\bC25\b.*\bTEST\b/i.test(mat.name);
    const isCorruptedGamma =
      mat.kind === "concrete" &&
      mat.unitWeightTfM3 !== null &&
      Math.abs(mat.unitWeightTfM3 - 2.7) < 0.02;
    if (mat.isCorruptedTemplate || isTestConcrete || isCorruptedGamma) {
      pushUnsupported(
        "CORRUPTED_MATERIAL_FORBIDDEN",
        mat.id,
        `materials[${mat.id}]`,
        `Bozuk şablon malzemesi tespit edildi ("${mat.name}", γ=${mat.unitWeightTfM3 ?? "?"} tf/m³). ADR-045 gereği üretim engellendi.`,
        true,
      );
    }
  }

  // 3b. R3 Katman-3 Deprem & Zemin Kilidi (K-0A.2):
  // Omurganın İstanbul/varsayılan değerlerinin (Ss=0.824, S1=0.239, ko=2500, qt=42, XO) sızmaması için
  // kullanıcı Katman-3 verisi eksikse strictLossless modda BLOK, aksi halde WARNING üretilir.
  const ps = ir.projectSeismic;
  const missingLayer3: string[] = [];
  if (ps.ss === null || ps.sources.ss === "unknown") missingLayer3.push("tbdySeismic.ss");
  if (ps.s1 === null || ps.sources.s1 === "unknown") missingLayer3.push("tbdySeismic.s1");
  const canComputeDesignSpec =
    (ps.sds !== null && ps.sd1 !== null) ||
    (ps.ss !== null && ps.s1 !== null && ps.soilClass !== null);
  if (!canComputeDesignSpec) missingLayer3.push("tbdySeismic.sds/sd1(or soilClass)");
  if (ps.koTfM3 === null || ps.sources.ko === "unknown") missingLayer3.push("foundationSoil.koKnM3");
  if (ps.qtTfM2 === null || ps.sources.qt === "unknown") missingLayer3.push("foundationSoil.qtKnM2");
  if (ps.exposureClass === null || ps.sources.exposureClass === "unknown") {
    missingLayer3.push("rcParameters.coverExposure.exposureClass");
  }
  if (missingLayer3.length > 0) {
    pushUnsupported(
      "R3_LAYER3_MISSING",
      null,
      missingLayer3.join(", "),
      `Katman-3 deprem/zemin verileri eksik (${missingLayer3.join(", ")}). K-0A.2 gereği şablonun İstanbul/zemin varsayılanları sızdırılamaz.`,
    );
  }

  // 3c. Faz 9 (`faz9-grammar.json` A2_1_dtsBysAndBks):
  // Canlı deneyle .ide dosyasında ayrı DTS/BYS baytı olmadığı (yalnız BKS @ko+317 v11 / @ko+424 v10
  // saklandığı, DTS ve BYS'nin ideCAD açılışında türetildiği) kanıtlandı. Yalnızca geçersiz aralıklar engellenir.
  if (ps.dts !== null && !VALID_TBDY_DTS_VALUES.has(ps.dts.trim().toLowerCase())) {
    pushUnsupported(
      "INVALID_R3_DTS_VALUE",
      null,
      "analysisSettings.tabs.tbdySeismic.dts",
      `DTS değeri ("${ps.dts}") geçerli TBDY 2018 kümesi {1, 1a, 2, 2a, 3, 3a, 4, 4a} dışındadır.`,
      true,
    );
  }
  if (ps.bys !== null && (!Number.isInteger(ps.bys) || ps.bys < 1 || ps.bys > 8)) {
    pushUnsupported(
      "INVALID_R3_BYS_VALUE",
      null,
      "analysisSettings.tabs.tbdySeismic.bys",
      `BYS değeri (${ps.bys}) geçerli TBDY 2018 aralığı [1..8] dışındadır.`,
      true,
    );
  }

  // 3d. Faz 9 (`faz9-grammar.json` A2_2 & A2_3):
  // v11'de Kolon R4 (+85..+177) ve 16-sekme R4 (58 RebarColumnList) tam kanıtlı ve yazılıyor.
  // v10'da 16-sekme sabit u8 matrisi kanıtlanmadığından v11 baytları kopyalanmaz ve dürüstçe bloklu kalır.
  if (targetFormat === "ide10") {
    for (const tabKey of R4_V10_UNVERIFIED_POOL_TABS) {
      const tab = ir.rebarPool[tabKey];
      if (tab?.isUserCustomized) {
        pushUnsupported(
          "UNVERIFIED_R4_REBAR_POOL_TAB",
          null,
          `rebarPool.tabs.${tabKey}`,
          `16-sekme donatı havuzundaki "${tabKey}" sekmesinin .ide10 (201091) sabit u8 matris ofseti henüz kanıtlanmadı; v11 değişken-uzunluklu baytları v10'a kopyalanmaz.`,
        );
      }
    }
  }

  // 4. Çözümsüz göç çakışmaları
  for (const conflict of ir.conflicts) {
    if (!conflict.resolved && conflict.severity === "blocking") {
      pushUnsupported(
        "UNRESOLVED_MIGRATION_CONFLICT",
        conflict.id,
        conflict.fieldPath,
        `Çözülmemiş engelleyici çakışma mevcut: ${conflict.note}`,
        true,
      );
    }
  }

  // 5. Referans bütünlüğü (elemanlar geçerli kata bağlı olmalı)
  for (const axis of ir.axes) {
    if (!floorIds.has(axis.floorId)) {
      pushUnsupported("ORPHAN_ELEMENT_FLOOR", axis.id, `axes[${axis.id}].floorId`, `Aks geçersiz kata bağlı: ${axis.floorId}.`, true);
    }
    if (axis.geometryKind === "arc") {
      pushUnsupported(
        "UNVERIFIED_ARC_AXIS_WRITER",
        axis.id,
        `axes[${axis.id}].geometryKind`,
        `Yay aks ("${axis.name}") ikili yazıcısı Faz 1'de henüz doğrulanmadı (Faz 3 kapsamı).`,
      );
    }
  }

  for (const col of ir.columns) {
    if (!floorIds.has(col.floorId)) {
      pushUnsupported("ORPHAN_ELEMENT_FLOOR", col.id, `columns[${col.id}].floorId`, `Kolon geçersiz kata bağlı: ${col.floorId}.`, true);
    }
  }

  for (const beam of ir.beams) {
    if (!floorIds.has(beam.floorId)) {
      pushUnsupported("ORPHAN_ELEMENT_FLOOR", beam.id, `beams[${beam.id}].floorId`, `Kiriş geçersiz kata bağlı: ${beam.floorId}.`, true);
    }
    if (Math.abs(beam.curveSagittaM) > 1e-6) {
      pushUnsupported(
        "UNVERIFIED_CURVED_BEAM",
        beam.id,
        `beams[${beam.id}].curveSagittaM`,
        `Eğrisel kiriş ("${beam.name}", sagitta=${beam.curveSagittaM} m) ikili yazıcısı henüz doğrulanmadı.`,
      );
    }
  }

  // 6. Faz 4 kanıtlı elemanlar (Döşeme Tip-43, Döşeme Boşluğu Tip-13, BAND Tip-128, 10030 v11)
  // ve Faz 5 doğrulanmamış eleman aileleri — kanıtsız v10 alt-tipleri asla sessizce yutulmaz!
  for (const band of ir.bandBeams) {
    if (!floorIds.has(band.floorId)) {
      pushUnsupported(
        "ORPHAN_ELEMENT_FLOOR",
        band.id,
        `bandBeams[${band.id}].floorId`,
        `Bant kiriş ("${band.name}") geçersiz kata bağlı: ${band.floorId}.`,
        true,
      );
    }
    const bandLen = Math.hypot(band.end.x - band.start.x, band.end.y - band.start.y);
    if (!Number.isFinite(bandLen) || bandLen < 1e-4) {
      pushUnsupported(
        "INVALID_BAND_BEAM_GEOMETRY",
        band.id,
        `bandBeams[${band.id}].length`,
        `Bant kiriş ("${band.name}") uzunluğu sıfır veya geçersiz (${bandLen} m).`,
        true,
      );
    }
    if (!Number.isFinite(band.bM) || band.bM <= 0 || band.bM > 10) {
      pushUnsupported(
        "INVALID_BAND_BEAM_GEOMETRY",
        band.id,
        `bandBeams[${band.id}].bM`,
        `Bant kiriş ("${band.name}") genişliği geçersiz (${band.bM} m).`,
        true,
      );
    }
  }

  const shearWallById = new Map(ir.shearWalls.map((w) => [w.id, w]));
  for (const wall of ir.shearWalls) {
    if (!floorIds.has(wall.floorId)) {
      pushUnsupported(
        "ORPHAN_ELEMENT_FLOOR",
        wall.id,
        `shearWalls[${wall.id}].floorId`,
        `Perde geçersiz kata bağlı: ${wall.floorId}.`,
        true,
      );
    }
    const wallLen = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    if (!Number.isFinite(wallLen) || wallLen < 1e-4) {
      pushUnsupported(
        "INVALID_SHEAR_WALL_GEOMETRY",
        wall.id,
        `shearWalls[${wall.id}].length`,
        `Perde ("${wall.name}") uzunluğu sıfır veya geçersiz (${wallLen} m).`,
        true,
      );
    }
    if (!Number.isFinite(wall.thicknessM) || wall.thicknessM <= 0 || wall.thicknessM > 10) {
      pushUnsupported(
        "INVALID_SHEAR_WALL_GEOMETRY",
        wall.id,
        `shearWalls[${wall.id}].thicknessM`,
        `Perde ("${wall.name}") kalınlığı geçersiz (${wall.thicknessM} m).`,
        true,
      );
    }
    if (targetFormat === "ide10" && wall.soilWaterLoad4431 !== null) {
      pushUnsupported(
        "UNVERIFIED_V10_WALL_SOIL_LOAD_4431",
        wall.id,
        `shearWalls[${wall.id}].soilWaterLoad4431`,
        `Perde toprak/su yükü ("${wall.name}", 4431 / loadType=11) .ide10 (201091) ikili kayıt şeması henüz kanıtlanmadı; v11 52 B kaydı v10'a kopyalanmaz.`,
      );
    }
  }

  for (const pw of ir.partitionWalls) {
    pushUnsupported(
      "UNVERIFIED_PARTITION_WALL_WRITER",
      pw.id,
      `partitionWalls[${pw.id}]`,
      `Bölme duvarı ("${pw.name}", DW tip 2) ikili yazıcısı Faz 4'te kapanacaktır.`,
    );
  }

  const slabById = new Map(ir.slabs.map((s) => [s.id, s]));
  const columnById = new Map(ir.columns.map((c) => [c.id, c]));
  const raftById = new Map(
    ir.foundations
      .filter((f) => f.foundationKind === "raft")
      .map((f) => [f.id, f]),
  );
  for (const slab of ir.slabs) {
    if (!floorIds.has(slab.floorId)) {
      pushUnsupported(
        "ORPHAN_ELEMENT_FLOOR",
        slab.id,
        `slabs[${slab.id}].floorId`,
        `Döşeme ("${slab.name}") geçersiz kata bağlı: ${slab.floorId}.`,
        true,
      );
    }
    if (slab.contour.length < 3) {
      pushUnsupported(
        "INVALID_SLAB_GEOMETRY",
        slab.id,
        `slabs[${slab.id}].contour`,
        `Döşeme ("${slab.name}") konturu en az 3 köşe içermelidir (bulunan: ${slab.contour.length}).`,
        true,
      );
    }
    if (!Number.isFinite(slab.thicknessM) || slab.thicknessM <= 0 || slab.thicknessM > 10) {
      pushUnsupported(
        "INVALID_SLAB_GEOMETRY",
        slab.id,
        `slabs[${slab.id}].thicknessM`,
        `Döşeme ("${slab.name}") kalınlığı geçersiz (${slab.thicknessM} m).`,
        true,
      );
    }
  }

  for (const op of ir.openings) {
    if (op.ownerKind === "shearWall") {
      const hostWall = shearWallById.get(op.hostId);
      if (!hostWall || hostWall.floorId !== op.floorId) {
        pushUnsupported(
          "ORPHAN_OPENING_HOST",
          op.id,
          `openings[${op.id}].hostId`,
          `Perde boşluğu ("${op.name}") geçerli ve aynı kattaki bir perdeye bağlı değil (hostId=${op.hostId}).`,
          true,
        );
        continue;
      }
      // Faz 9 (`faz9-grammar.json`): Tip-18 IDE_DIO_ENTITY perde boşluğu hem .ide11 hem .ide10 (201091) hedefinde kanıtlıdır.
      continue;
    }
    if (op.ownerKind === "slab") {
      const hostSlab = slabById.get(op.hostId);
      if (!hostSlab || hostSlab.floorId !== op.floorId) {
        pushUnsupported(
          "ORPHAN_OPENING_HOST",
          op.id,
          `openings[${op.id}].hostId`,
          `Döşeme boşluğu ("${op.name}") geçerli ve aynı kattaki bir döşemeye bağlı değil (hostId=${op.hostId}).`,
          true,
        );
        continue;
      }
      if (op.polygonM.length < 3) {
        pushUnsupported(
          "INVALID_OPENING_GEOMETRY",
          op.id,
          `openings[${op.id}].polygonM`,
          `Döşeme boşluğu ("${op.name}") en az 3 köşe içermelidir (bulunan: ${op.polygonM.length}).`,
          true,
        );
      }
      continue;
    }
    if (op.ownerKind === "raft") {
      const hostRaft = raftById.get(op.hostId);
      if (!hostRaft || hostRaft.floorId !== op.floorId) {
        pushUnsupported(
          "ORPHAN_OPENING_HOST",
          op.id,
          `openings[${op.id}].hostId`,
          `Radye boşluğu ("${op.name}") geçerli ve aynı kattaki bir radye temele bağlı değil (hostId=${op.hostId}).`,
          true,
        );
        continue;
      }
      if (op.polygonM.length < 3) {
        pushUnsupported(
          "INVALID_OPENING_GEOMETRY",
          op.id,
          `openings[${op.id}].polygonM`,
          `Radye boşluğu ("${op.name}") en az 3 köşe içermelidir (bulunan: ${op.polygonM.length}).`,
          true,
        );
      }
      continue;
    }
    pushUnsupported(
      "UNVERIFIED_OPENING_WRITER",
      op.id,
      `openings[${op.id}]`,
      `Boşluk ("${op.name}", ${op.ownerKind}) ikili yazıcısı doğrulanmadan sessizce yazılamaz.`,
    );
  }

  // Faz 5/9: Temel aileleri — Radye + Sürekli Temel (v11 + v10 tam destekli), Tekil/Bağ (v11 tam destekli, v10 DÜRÜST KAPILI!)
  for (const fnd of ir.foundations) {
    if (!floorIds.has(fnd.floorId)) {
      pushUnsupported(
        "ORPHAN_ELEMENT_FLOOR",
        fnd.id,
        `foundations[${fnd.id}].floorId`,
        `Temel ("${fnd.name}") geçersiz kata bağlı: ${fnd.floorId}.`,
        true,
      );
      continue;
    }
    if (fnd.foundationKind === "raft") {
      if (fnd.contour.length < 3) {
        pushUnsupported(
          "INVALID_FOUNDATION_GEOMETRY",
          fnd.id,
          `foundations[${fnd.id}].contour`,
          `Radye temel ("${fnd.name}") konturu en az 3 köşe içermelidir (bulunan: ${fnd.contour.length}).`,
          true,
        );
      }
      if (!Number.isFinite(fnd.thicknessM) || fnd.thicknessM <= 0 || fnd.thicknessM > 10) {
        pushUnsupported(
          "INVALID_FOUNDATION_GEOMETRY",
          fnd.id,
          `foundations[${fnd.id}].thicknessM`,
          `Radye temel ("${fnd.name}") kalınlığı geçersiz (${fnd.thicknessM} m).`,
          true,
        );
      }
      continue;
    }
    if (fnd.foundationKind === "continuous") {
      const len = Math.hypot(fnd.end.x - fnd.start.x, fnd.end.y - fnd.start.y);
      if (!Number.isFinite(len) || len < 1e-4 || !Number.isFinite(fnd.widthM) || fnd.widthM <= 0 || !Number.isFinite(fnd.heightM) || fnd.heightM <= 0) {
        pushUnsupported(
          "INVALID_FOUNDATION_GEOMETRY",
          fnd.id,
          `foundations[${fnd.id}]`,
          `Sürekli temel ("${fnd.name}") geometrisi geçersiz (L=${len}, b=${fnd.widthM}, h=${fnd.heightM}).`,
          true,
        );
        continue;
      }
      // Faz 9 (`faz9-grammar.json`): Sürekli temel (prim=12) hem .ide11 hem .ide10 (201091) hedefinde kanıtlıdır.
      continue;
    }
    if (fnd.foundationKind === "isolated") {
      if (!Number.isFinite(fnd.lxM) || fnd.lxM <= 0 || !Number.isFinite(fnd.lyM) || fnd.lyM <= 0 || !Number.isFinite(fnd.heightM) || fnd.heightM <= 0) {
        pushUnsupported(
          "INVALID_FOUNDATION_GEOMETRY",
          fnd.id,
          `foundations[${fnd.id}]`,
          `Tekil temel ("${fnd.name}") boyutları geçersiz (Lx=${fnd.lxM}, Ly=${fnd.lyM}, H=${fnd.heightM}).`,
          true,
        );
        continue;
      }
      const hostCol = fnd.columnId !== null ? columnById.get(fnd.columnId) : undefined;
      if (!hostCol || hostCol.floorId !== fnd.floorId) {
        pushUnsupported(
          "ORPHAN_PAD_FOOTING_COLUMN",
          fnd.id,
          `foundations[${fnd.id}].columnId`,
          `Tekil temel ("${fnd.name}", prim=28) aynı kattaki geçerli bir sahip kolona bağlı değil (columnId=${fnd.columnId ?? "null"}).`,
          true,
        );
        continue;
      }
      if (targetFormat === "ide10") {
        pushUnsupported(
          "UNVERIFIED_V10_PAD_FOOTING",
          fnd.id,
          `foundations[${fnd.id}]`,
          `Tekil temel ("${fnd.name}", prim=28) <211001 .ide10 (201091) ikili şablonu kanıtlanmadı; v11 (>=211001) baytları v10'a kopyalanmaz.`,
        );
      }
      continue;
    }
    if (fnd.foundationKind === "tieBeam") {
      const len = Math.hypot(fnd.end.x - fnd.start.x, fnd.end.y - fnd.start.y);
      if (!Number.isFinite(len) || len < 1e-4 || !Number.isFinite(fnd.bM) || fnd.bM <= 0 || !Number.isFinite(fnd.hM) || fnd.hM <= 0) {
        pushUnsupported(
          "INVALID_FOUNDATION_GEOMETRY",
          fnd.id,
          `foundations[${fnd.id}]`,
          `Bağ kirişi ("${fnd.name}") geometrisi geçersiz (L=${len}, b=${fnd.bM}, h=${fnd.hM}).`,
          true,
        );
        continue;
      }
      if (targetFormat === "ide10") {
        pushUnsupported(
          "UNVERIFIED_V10_TIE_BEAM",
          fnd.id,
          `foundations[${fnd.id}]`,
          `Temel bağ kirişi ("${fnd.name}", prim=15) .ide10 (201091) ikili şablonu kanıtlanmadı; v11 baytları v10'a kopyalanmaz.`,
        );
      }
      continue;
    }
  }

  // Faz 5/9: Tip-40 Merdiven — hem .ide11 hem .ide10 (201091) hedefinde kanıtlı ve F9-temiz şablonlu!
  for (const stair of ir.stairs) {
    if (!floorIds.has(stair.floorId)) {
      pushUnsupported(
        "ORPHAN_ELEMENT_FLOOR",
        stair.id,
        `stairs[${stair.id}].floorId`,
        `Merdiven ("${stair.name}") geçersiz kata bağlı: ${stair.floorId}.`,
        true,
      );
      continue;
    }
    if (!Number.isFinite(stair.slabThicknessM) || stair.slabThicknessM <= 0 || stair.slabThicknessM > 5) {
      pushUnsupported(
        "INVALID_STAIR_GEOMETRY",
        stair.id,
        `stairs[${stair.id}].slabThicknessM`,
        `Merdiven ("${stair.name}") kalınlığı geçersiz (${stair.slabThicknessM} m).`,
        true,
      );
      continue;
    }
  }

  for (const load of ir.loads) {
    // 10580 kiriş duvar yükü BeamEntityV2.wallLoadSpec üzerinden yazılır;
    // 4431 perde toprak/su yükü aynası ShearWallEntityV2.soilWaterLoad4431 üzerinden ele alınır
    // (v11'de wall-17-writer @+526 yazar; v10'da yukarıdaki UNVERIFIED_V10_WALL_SOIL_LOAD_4431 raporlar).
    const mirroredWall =
      load.route === "4431" && load.targetEntityId !== null
        ? shearWallById.get(load.targetEntityId)
        : undefined;
    if (mirroredWall && mirroredWall.soilWaterLoad4431 !== null) {
      continue;
    }
    // 10030 çizgisel döşeme yükü (prim=36, 183 B v11 / 167 B v10, kgf/m):
    // Faz 9 (`faz9-grammar.json`): hem .ide11 hem .ide10 (201091) hedefinde linear-load-36-writer ile yazılır.
    if (load.route === "10030") {
      if (!floorIds.has(load.floorId)) {
        pushUnsupported(
          "ORPHAN_ELEMENT_FLOOR",
          load.id,
          `loads[${load.id}].floorId`,
          `10030 çizgisel yükü ("${load.name}") geçersiz kata bağlı: ${load.floorId}.`,
          true,
        );
        continue;
      }
      const seg = load.lineSegmentM;
      const segLen = seg ? Math.hypot(seg.end.x - seg.start.x, seg.end.y - seg.start.y) : 0;
      if (!seg || !Number.isFinite(segLen) || segLen < 1e-4) {
        pushUnsupported(
          "INVALID_LINEAR_LOAD_GEOMETRY",
          load.id,
          `loads[${load.id}].lineSegmentM`,
          `10030 çizgisel yükü ("${load.name}") geçerli başlangıç/bitiş doğru parçası gerektirir.`,
          true,
        );
        continue;
      }
      if (load.loadCase !== "G" && load.loadCase !== "Q") {
        pushUnsupported(
          "UNVERIFIED_LINEAR_LOAD_CASE",
          load.id,
          `loads[${load.id}].loadCase`,
          `10030 çizgisel yükü ("${load.name}") yalnızca G ve Q yük durumlarını destekler (bulunan: ${load.loadCase}).`,
        );
        continue;
      }
      continue;
    }
    pushUnsupported(
      "UNVERIFIED_FREE_LOAD_WRITER",
      load.id,
      `loads[${load.id}]`,
      `Serbest yük kaydı ("${load.name}", yol=${load.route}) ikili yazıcısı henüz doğrulanmadı.`,
    );
  }

  // 7. Manuel DS kilitli donatı uyarısı/engeli
  // Faz 9 canlı kanıtı (`T-F9.4A`, `p9_kat2_r4_probe.ide11`): kolon R4 + DS kilidi (`afterColor+2 = 0x02`)
  // hem v10 hem v11 `column-4-writer.ts` içinde gerçek ikili olarak yazılır ve canlıda geri okunur.
  // Kiriş / döşeme / perde / radye / merdiven / bant için `dsLockFlag` ofseti doğrulanmadığından kapılı kalır.
  for (const ds of ir.dsLocks) {
    if (ds.mode === "locked") {
      if (ds.entityKind === "column") {
        continue;
      }
      pushUnsupported(
        "UNVERIFIED_DS_MANUAL_REBAR_WRITER",
        ds.entityId,
        `${ds.entityKind}[${ds.entityId}].rebarLockDS`,
        `Elle kilitlenmiş DS donatısı (${ds.entityKind}: ${ds.entityId}) için ikili R4+DS yazıcısı henüz doğrulanmadı.`,
      );
    }
  }

  // 8. Opak kayıt sözleşmesi (KARAR-D03)
  if (ir.nativeEnvelope) {
    for (const rec of ir.nativeEnvelope.records) {
      if (rec.disposition === "blockUntilVerified") {
        pushUnsupported(
          "OPAQUE_RECORD_BLOCKED",
          rec.id,
          `nativeEnvelope.records[${rec.id}]`,
          `Opak native kayıt ("${rec.tag}") doğrulanmadan hedef biçime aktarılamaz: ${rec.note}`,
        );
      }
    }
  }

  const blocked = diagnostics.some((d) => d.severity === "error");

  return {
    blocked,
    strictLossless,
    grammarVersion,
    grammarAssumptions,
    diagnostics,
    omittedElements,
  };
}
