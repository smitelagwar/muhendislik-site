import {
  EXACT_TF_TO_KN,
  computeDocumentHashes,
  type Fact,
  type HsyncadDocumentV2,
  type RaftFoundationV2,
  type RebarPoolTabKey,
  type ShearWallEntityV2,
} from "../document-v2";
import {
  isPointInsideOrOnPolygon,
  runGeometryCheck15,
  type GeometryCheckOptions,
  type GeometryCheckReport,
} from "./geometry-check-15";
import {
  buildDeterministicSolveRequest,
  type DeterministicSolveRequestV1,
} from "./solve-request-builder";

/**
 * QA v2.0 — 6-Kapılı Yapısal İç Denetim Motoru (`G1..G6`, ADR-059 / ADR-060)
 *
 * Kapılar:
 * - G1: Malzeme & Tek Beton Sınıfı (γ=2.50 tf/m³, yasak C25 TEST γ=2.70 reddi, B420C, XC2)
 * - G2: Katman-3 Saha & Deprem Kilidi (Ss, S1, soilClass, ko, qt, DTS, BYS, R, D)
 * - G3: Çerçeve Topolojisi, 25×50 Kiriş, BAND Δ=0 & Tek-Rota Yük Defteri (DW/10580/10030)
 * - G4: ADR-057 3-Çap Donatı Havuzu (Ø8/Ø10/Ø14) & DS Donatı Kilidi
 * - G5: Boşluklar (N4 v=0 vs v>0, Tip-13), Temeller & Merdiven (15 cm Ø14, 2323)
 * - G6: Çözüm & Export Hazırlığı (SolveRequest, GK 15-Madde, F9 physicsHash tazeliği)
 */

export type QaGateId = "G1" | "G2" | "G3" | "G4" | "G5" | "G6";
export type QaGateStatus = "PASS" | "WARN" | "FAIL";
export type QaOverallVerdict = "READY" | "NEEDS_REVIEW" | "BLOCKED";

export interface QaAuditFinding {
  readonly gateId: QaGateId;
  readonly code: string;
  readonly severity: "error" | "warning";
  readonly elementIds: readonly string[];
  readonly fieldPath?: string;
  readonly message: string;
  readonly recommendation: string;
}

export interface QaGateResult {
  readonly gateId: QaGateId;
  readonly titleTr: string;
  readonly status: QaGateStatus;
  readonly errorCount: number;
  readonly warningCount: number;
  readonly findings: readonly QaAuditFinding[];
}

export interface QaV2AuditOptions {
  /** ADR-057 saha 3-çap donatı havuzu (varsayılan: [8, 10, 14]) */
  allowedSiteDiametersMm?: readonly number[];
  /** Standart büro kiriş kesiti (varsayılan: 0.25 × 0.50 m, ADR-059) */
  standardBeamWidthM?: number;
  standardBeamHeightM?: number;
  /** Geometri kontrolü (GK) seçenekleri */
  geometryCheckOptions?: GeometryCheckOptions;
}

export interface QaV2AuditReport {
  readonly documentId: string;
  readonly revision: number;
  readonly physicsHash: string;
  readonly overallVerdict: QaOverallVerdict;
  readonly gates: readonly QaGateResult[];
  readonly totalErrors: number;
  readonly totalWarnings: number;
  readonly geometryCheck: GeometryCheckReport;
  readonly solveRequestSummary: {
    readonly blocked: boolean;
    readonly blockingReasonCount: number;
    readonly frameMemberCount: number;
    readonly shellRegionCount: number;
    readonly constructiveBandCount: number;
    readonly loadCount: number;
  };
  readonly executiveSummaryTr: string;
}

const ISTANBUL_DEFAULT_LAT = 41.0082;
const ISTANBUL_DEFAULT_LON = 28.9784;

function isForbiddenProfileOrIstanbulDefault<T>(fact: Fact<T>): boolean {
  if (fact.source === "profile") {
    return true;
  }
  return fact.evidenceRefs.some((ref) => {
    const lower = ref.toLowerCase();
    return (
      lower.includes("profile:") ||
      lower.includes("istanbul-default") ||
      lower.includes("istanbul_default") ||
      lower.includes("template-default")
    );
  });
}

function finalizeGate(
  gateId: QaGateId,
  titleTr: string,
  findings: QaAuditFinding[],
): QaGateResult {
  findings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "error" ? -1 : 1;
    if (a.code !== b.code) return a.code < b.code ? -1 : 1;
    return a.message < b.message ? -1 : a.message > b.message ? 1 : 0;
  });
  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;
  const status: QaGateStatus = errorCount > 0 ? "FAIL" : warningCount > 0 ? "WARN" : "PASS";
  return {
    gateId,
    titleTr,
    status,
    errorCount,
    warningCount,
    findings,
  };
}

function segLength2D(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

/**
 * HsyncadDocumentV2 üzerinde QA v2.0 (G1..G6) 6-kapılı yapısal iç denetimini çalıştırır.
 */
export function runQaV2Audit(
  doc: HsyncadDocumentV2,
  options: QaV2AuditOptions = {},
): QaV2AuditReport {
  const g = doc.graph;
  const hashes = computeDocumentHashes(doc);
  const allowedSiteDias = new Set<number>(options.allowedSiteDiametersMm ?? [8, 10, 14]);
  const stdBeamB = options.standardBeamWidthM ?? 0.25;
  const stdBeamH = options.standardBeamHeightM ?? 0.5;

  const geometryCheck = runGeometryCheck15(doc, options.geometryCheckOptions);
  const solveRequest: DeterministicSolveRequestV1 = buildDeterministicSolveRequest(doc);

  // =========================================================================
  // G1: Malzeme & Tek Beton Sınıfı
  // =========================================================================
  const g1Findings: QaAuditFinding[] = [];
  const concretes = g.materials.filter((m) => m.kind === "concrete");
  const steels = g.materials.filter((m) => m.kind === "steel");

  if (concretes.length === 0) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_MISSING_CONCRETE_MATERIAL",
      severity: "error",
      elementIds: [],
      fieldPath: "graph.materials",
      message: "Belgede tanımlı beton malzemesi bulunmamaktadır.",
      recommendation: "Katalog kilitli standart bir beton sınıfı (örn. C25/30, γ=2.50 tf/m³) tanımlayın.",
    });
  }

  for (const mat of concretes) {
    const upperName = mat.name.toUpperCase();
    const isTestTemplate =
      mat.isCorruptedTemplate === true ||
      upperName.includes("C25 B420C TEST") ||
      upperName.includes("TEST");

    if (isTestTemplate) {
      g1Findings.push({
        gateId: "G1",
        code: "G1_CORRUPTED_CONCRETE_TEMPLATE",
        severity: "error",
        elementIds: [mat.id],
        fieldPath: `graph.materials[${mat.id}]`,
        message: `Yasak/bozuk şablon malzemesi tespit edildi: "${mat.name}".`,
        recommendation: "C25 B420C TEST (γ=2.70) şablon kalıntısını kaldırın ve katalog kilitli C25/30 (γ=2.50 tf/m³) atayın.",
      });
    }

    const gammaTf = mat.unitWeightTfM3.value;
    const gammaKn = mat.unitWeightKnM3.value;
    const expectedKn = 2.5 * EXACT_TF_TO_KN;
    if (
      mat.unitWeightTfM3.state !== "known" ||
      gammaTf === null ||
      Math.abs(gammaTf - 2.5) > 0.01 ||
      (gammaKn !== null && Math.abs(gammaKn - expectedKn) > 0.25)
    ) {
      g1Findings.push({
        gateId: "G1",
        code: "G1_INVALID_UNIT_WEIGHT",
        severity: "error",
        elementIds: [mat.id],
        fieldPath: `graph.materials[${mat.id}].unitWeightTfM3`,
        message: `Beton malzemesi "${mat.name}" birim hacim ağırlığı γ=${gammaTf ?? "?"} tf/m³ (standart 2.50 tf/m³ / 24.52 kN/m³ olmalıdır).`,
        recommendation: "Beton birim hacim ağırlığını tam 2.50 tf/m³ (24.5166 kN/m³) katalog değerine sabitleyin.",
      });
    }
  }

  // Tek beton sınıfı doğrulaması (kullanılan ve tanımlı beton sınıfları)
  const usedMaterialIds = new Set<string>();
  for (const c of g.columns) usedMaterialIds.add(c.materialId);
  for (const b of g.beams) usedMaterialIds.add(b.materialId);
  for (const bb of g.bandBeams) usedMaterialIds.add(bb.materialId);
  for (const w of g.shearWalls) usedMaterialIds.add(w.materialId);
  for (const s of g.slabs) usedMaterialIds.add(s.materialId);
  for (const f of g.foundations) usedMaterialIds.add(f.materialId);
  for (const st of g.stairs) usedMaterialIds.add(st.materialId);

  const usedConcreteGrades = new Set<string>();
  for (const mat of concretes) {
    if (usedMaterialIds.size === 0 || usedMaterialIds.has(mat.id)) {
      usedConcreteGrades.add(mat.concreteGrade ?? mat.name);
    }
  }
  if (usedConcreteGrades.size > 1) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_MULTIPLE_CONCRETE_GRADES",
      severity: "error",
      elementIds: concretes.map((m) => m.id),
      fieldPath: "graph.materials",
      message: `Tek beton sınıfı kuralı ihlal edildi: projede birden fazla beton sınıfı (${[...usedConcreteGrades].sort().join(", ")}) kullanılıyor.`,
      recommendation: "Tüm taşıyıcı elemanları tek bir beton sınıfında (örn. C25/30) birleştirin.",
    });
  }

  // B420C çelik kontrolü
  if (steels.length === 0) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_MISSING_STEEL_MATERIAL",
      severity: "error",
      elementIds: [],
      fieldPath: "graph.materials",
      message: "Donatı çeliği (B420C) tanımlı değildir.",
      recommendation: "Standart B420C (fyk=420 MPa) donatı çeliği ekleyin.",
    });
  } else if (!steels.some((s) => s.rebarGrade === "B420C")) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_NON_B420C_STEEL",
      severity: "warning",
      elementIds: steels.map((s) => s.id),
      fieldPath: "graph.materials",
      message: `Büro standardı B420C yerine farklı donatı çeliği (${steels.map((s) => s.rebarGrade ?? s.name).join(", ")}) seçilmiştir.`,
      recommendation: "Türkiye şantiye ve büro standardı gereği B420C tercih edilmelidir.",
    });
  }

  // XC2 çevre etki sınıfı kontrolü
  const exposureFact = g.rcParameters.dialogs.coverExposure.exposureClass;
  if (exposureFact.state !== "known" || !exposureFact.value.trim()) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_MISSING_EXPOSURE_CLASS",
      severity: "warning",
      elementIds: [],
      fieldPath: "graph.rcParameters.dialogs.coverExposure.exposureClass",
      message: "Çevre etki sınıfı (XC2) belirtilmemiştir.",
      recommendation: "Zemin etüdü ve proje koşullarına göre çevre etki sınıfını (örn. XC2) açıkça girin.",
    });
  } else if (isForbiddenProfileOrIstanbulDefault(exposureFact)) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_EXPOSURE_CLASS_FROM_PROFILE",
      severity: "error",
      elementIds: [],
      fieldPath: "graph.rcParameters.dialogs.coverExposure.exposureClass",
      message: `Çevre etki sınıfı ("${exposureFact.value}") ofis profilinden kopyalanmıştır (Katman-3 kuralı ihlali).`,
      recommendation: "Çevre etki sınıfını proje bazlı kullanıcı kararı (source='user') olarak onaylayın.",
    });
  } else if (!exposureFact.value.toUpperCase().startsWith("XC")) {
    g1Findings.push({
      gateId: "G1",
      code: "G1_UNEXPECTED_EXPOSURE_CLASS",
      severity: "warning",
      elementIds: [],
      fieldPath: "graph.rcParameters.dialogs.coverExposure.exposureClass",
      message: `Çevre etki sınıfı "${exposureFact.value}" standart XC2/XC serisi dışındadır.`,
      recommendation: "TS 500/TBDY çevre etki sınıfını (genellikle XC2) doğrulayın.",
    });
  }

  const gate1 = finalizeGate("G1", "Malzeme & Tek Beton Sınıfı", g1Findings);

  // =========================================================================
  // G2: Katman-3 Saha & Deprem Kilidi
  // =========================================================================
  const g2Findings: QaAuditFinding[] = [];
  const seismic = g.analysisSettings.tabs.tbdySeismic;
  const soil = g.analysisSettings.tabs.foundationSoil;

  const layer3Checks: Array<{ label: string; fieldPath: string; fact: Fact<unknown> }> = [
    { label: "AFAD Ss", fieldPath: "analysisSettings.tbdySeismic.ss", fact: seismic.ss },
    { label: "AFAD S1", fieldPath: "analysisSettings.tbdySeismic.s1", fact: seismic.s1 },
    { label: "Yerel Zemin Sınıfı", fieldPath: "analysisSettings.tbdySeismic.soilClass", fact: seismic.soilClass },
    { label: "Yatak Katsayısı (ko)", fieldPath: "analysisSettings.foundationSoil.koKnM3", fact: soil.koKnM3 },
    { label: "Zemin Taşıma Gücü (qt)", fieldPath: "analysisSettings.foundationSoil.qtKnM2", fact: soil.qtKnM2 },
    { label: "Deprem Tasarım Sınıfı (DTS)", fieldPath: "analysisSettings.tbdySeismic.dts", fact: seismic.dts },
    { label: "Bina Yükseklik Sınıfı (BYS)", fieldPath: "analysisSettings.tbdySeismic.bys", fact: seismic.bys },
    { label: "Taşıyıcı Sistem Davranış Katsayısı (Rx)", fieldPath: "analysisSettings.tbdySeismic.rCoefficientX", fact: seismic.rCoefficientX },
    { label: "Taşıyıcı Sistem Davranış Katsayısı (Ry)", fieldPath: "analysisSettings.tbdySeismic.rCoefficientY", fact: seismic.rCoefficientY },
    { label: "Dayanım Fazlalığı Katsayısı (Dx)", fieldPath: "analysisSettings.tbdySeismic.dCoefficientX", fact: seismic.dCoefficientX },
    { label: "Dayanım Fazlalığı Katsayısı (Dy)", fieldPath: "analysisSettings.tbdySeismic.dCoefficientY", fact: seismic.dCoefficientY },
  ];

  for (const chk of layer3Checks) {
    if (chk.fact.state !== "known") {
      g2Findings.push({
        gateId: "G2",
        code: "G2_LAYER3_MISSING_FACT",
        severity: "error",
        elementIds: [],
        fieldPath: chk.fieldPath,
        message: `Katman-3 saha/deprem alanı eksik: ${chk.label} bilinmiyor.`,
        recommendation: "AFAD/zemin etüdü raporundan gerçek proje değerini girin (source='user' veya 'document').",
      });
    } else if (
      isForbiddenProfileOrIstanbulDefault(chk.fact) ||
      (chk.fact.source !== "user" && chk.fact.source !== "document")
    ) {
      g2Findings.push({
        gateId: "G2",
        code: "G2_LAYER3_FORBIDDEN_SOURCE",
        severity: "error",
        elementIds: [],
        fieldPath: chk.fieldPath,
        message: `Katman-3 alanı "${chk.label}" güvenilmeyen kaynaktan ("${chk.fact.source}") gelmiştir; ofis profilinden veya varsayılandan miras alınamaz.`,
        recommendation: "Bu saha parametresini zemin etüdü / AFAD verisiyle mühendis onaylı (source='user') olarak yeniden girin.",
      });
    }
  }

  // İstanbul varsayılan koordinat kör miras kontrolü
  if (
    seismic.latitude.state === "known" &&
    seismic.longitude.state === "known" &&
    Math.abs(seismic.latitude.value - ISTANBUL_DEFAULT_LAT) < 0.01 &&
    Math.abs(seismic.longitude.value - ISTANBUL_DEFAULT_LON) < 0.01 &&
    (seismic.latitude.source !== "user" || seismic.longitude.source !== "user")
  ) {
    g2Findings.push({
      gateId: "G2",
      code: "G2_ISTANBUL_DEFAULT_COORDINATES",
      severity: "error",
      elementIds: [],
      fieldPath: "analysisSettings.tbdySeismic.latitude",
      message: "Proje koordinatları İstanbul varsayılan değerinde (41.01, 28.98) bırakılmıştır.",
      recommendation: "Gerçek parsel enlem/boylam koordinatlarını AFAD TDTH üzerinden girin.",
    });
  }

  // Zemin sınıfı tutarlılığı
  if (
    seismic.soilClass.state === "known" &&
    soil.soilClass.state === "known" &&
    seismic.soilClass.value !== soil.soilClass.value
  ) {
    g2Findings.push({
      gateId: "G2",
      code: "G2_SOIL_CLASS_MISMATCH",
      severity: "error",
      elementIds: [],
      fieldPath: "analysisSettings.foundationSoil.soilClass",
      message: `TBDY zemin sınıfı ("${seismic.soilClass.value}") ile Temel-Zemin sınıfı ("${soil.soilClass.value}") uyuşmamaktadır.`,
      recommendation: "Her iki sekmede zemin etüdündeki tek yerel zemin sınıfını sabitleyin.",
    });
  }

  // Radye üzerindeki ko/qt kaynak denetimi
  for (const fnd of g.foundations) {
    if (fnd.foundationKind !== "raft") {
      continue;
    }
    if (
      fnd.subgradeReactionKoKnM3.state !== "known" ||
      isForbiddenProfileOrIstanbulDefault(fnd.subgradeReactionKoKnM3) ||
      (fnd.subgradeReactionKoKnM3.source !== "user" && fnd.subgradeReactionKoKnM3.source !== "document")
    ) {
      g2Findings.push({
        gateId: "G2",
        code: "G2_RAFT_KO_INVALID_SOURCE",
        severity: "error",
        elementIds: [fnd.id],
        fieldPath: `foundations[${fnd.id}].subgradeReactionKoKnM3`,
        message: `Radye "${fnd.name}" yatak katsayısı (ko) proje/mühendis kaynağıyla doğrulanmamıştır.`,
        recommendation: "Zemin etüdü yatak katsayısını (ko) kullanıcı onayıyla girin.",
      });
    }
    if (
      fnd.bearingCapacityQtKnM2.state !== "known" ||
      isForbiddenProfileOrIstanbulDefault(fnd.bearingCapacityQtKnM2) ||
      (fnd.bearingCapacityQtKnM2.source !== "user" && fnd.bearingCapacityQtKnM2.source !== "document")
    ) {
      g2Findings.push({
        gateId: "G2",
        code: "G2_RAFT_QT_INVALID_SOURCE",
        severity: "error",
        elementIds: [fnd.id],
        fieldPath: `foundations[${fnd.id}].bearingCapacityQtKnM2`,
        message: `Radye "${fnd.name}" zemin taşıma gücü (qt) proje/mühendis kaynağıyla doğrulanmamıştır.`,
        recommendation: "Zemin etüdü taşıma gücünü (qt) kullanıcı onayıyla girin.",
      });
    }
  }

  if (seismic.wizardCompleted.value !== true) {
    g2Findings.push({
      gateId: "G2",
      code: "G2_TBDY_WIZARD_INCOMPLETE",
      severity: "warning",
      elementIds: [],
      fieldPath: "analysisSettings.tbdySeismic.wizardCompleted",
      message: "TBDY 2018 Analiz Sihirbazı tamamlandı olarak işaretlenmemiştir.",
      recommendation: "Analiz öncesi TBDY 2018 sihirbazını çalıştırıp tüm adımları onaylayın.",
    });
  }

  const gate2 = finalizeGate("G2", "Katman-3 Saha & Deprem Kilidi", g2Findings);

  // =========================================================================
  // G3: Çerçeve Topolojisi, 25×50 Kiriş, BAND Δ=0 & Tek-Rota Yük Defteri
  // =========================================================================
  const g3Findings: QaAuditFinding[] = [];

  for (const beam of g.beams) {
    if (Math.abs(beam.bM - stdBeamB) > 1e-4 || Math.abs(beam.hM - stdBeamH) > 1e-4) {
      g3Findings.push({
        gateId: "G3",
        code: "G3_NONSTANDARD_BEAM_SECTION",
        severity: "warning",
        elementIds: [beam.id],
        message: `Kiriş "${beam.name}" kesiti (${(beam.bM * 100).toFixed(0)}×${(beam.hM * 100).toFixed(0)} cm) ADR-059 büro standardı ${(stdBeamB * 100).toFixed(0)}×${(stdBeamH * 100).toFixed(0)} cm dışındadır.`,
        recommendation: "Mimari/statik zorunluluk yoksa kiriş kesitini 25×50 cm olarak standartlaştırın.",
      });
    }
    if (beam.align !== "center" && beam.worldLockedFace === null) {
      g3Findings.push({
        gateId: "G3",
        code: "G3_ALIGNED_BEAM_MISSING_WORLD_FACE_LOCK",
        severity: "warning",
        elementIds: [beam.id],
        message: `Yüz-hizalı kiriş "${beam.name}" (${beam.align}) için sabit dünya yüzü (worldLockedFace) tanımlı değildir; yön değişiminde dış yüz kayabilir.`,
        recommendation: "Kesit büyütme ve yön çevirmede dış mimari yüzü korumak için worldLockedFace kilidi atayın.",
      });
    }
  }

  // BAND rijitlik izolasyonu (Δ=0)
  const frameMemberIds = new Set(solveRequest.frameMembers.map((m) => m.entityId));
  for (const band of g.bandBeams) {
    if ((band.femStiffnessContribution as number) !== 0 || frameMemberIds.has(band.id)) {
      g3Findings.push({
        gateId: "G3",
        code: "G3_BAND_STIFFNESS_LEAK",
        severity: "error",
        elementIds: [band.id],
        message: `Bant kiriş (BAND) "${band.name}" FEM rijitlik matrisine sızmış veya femStiffnessContribution !== 0 durumundadır.`,
        recommendation: "Bant kirişlerin FEM rijitlik katkısını kesin 0 olarak yalıtın.",
      });
    }
  }

  // Tek-rota (causeId, loadCase) yük defteri (DW vs 10580 vs 10030 çift yük çakışması — N5 / F5-C1)
  const loadReasons = solveRequest.blockingReasons.filter(
    (r) => r.includes("Çift yük çakışması") || r.includes("causeId"),
  );
  for (const reason of loadReasons) {
    g3Findings.push({
      gateId: "G3",
      code: "G3_DUPLICATE_LOAD_CAUSE",
      severity: "error",
      elementIds: [],
      fieldPath: "graph.loads",
      message: reason,
      recommendation:
        "Aynı fiziksel duvar yükünü yalnızca tek bir rota üzerinden (DW override > 10580 veya 10030) ve her yük durumu (G/Q) için en fazla bir kez tanımlayın.",
    });
  }

  const gate3 = finalizeGate(
    "G3",
    "Çerçeve Topolojisi, 25×50 Kiriş, BAND Δ=0 & Tek-Rota Yük Defteri",
    g3Findings,
  );

  // =========================================================================
  // G4: ADR-057 3-Çap Donatı Havuzu & DS Kilidi
  // =========================================================================
  const g4Findings: QaAuditFinding[] = [];
  const coreTabs: readonly RebarPoolTabKey[] = [
    "column",
    "beam",
    "shearWall",
    "slab",
    "raft",
    "stair",
  ];
  const allowedListStr = [...allowedSiteDias].sort((a, b) => a - b).map((d) => `Ø${d}`).join("/");

  for (const tabKey of coreTabs) {
    const tab = g.rebarPool.tabs[tabKey];
    if (tab.allowedDiametersMm.state !== "known" || tab.allowedDiametersMm.value.length === 0) {
      g4Findings.push({
        gateId: "G4",
        code: "G4_EMPTY_REBAR_POOL",
        severity: "error",
        elementIds: [],
        fieldPath: `rebarPool.tabs.${tabKey}.allowedDiametersMm`,
        message: `Donatı havuzu "${tabKey}" sekmesinde izin verilen çap listesi boştur.`,
        recommendation: `Saha 3-çap havuzuna uygun (${allowedListStr}) çapları tanımlayın.`,
      });
      continue;
    }

    const invalidDias = tab.allowedDiametersMm.value.filter((d) => !Number.isFinite(d) || d <= 0);
    if (invalidDias.length > 0) {
      g4Findings.push({
        gateId: "G4",
        code: "G4_INVALID_REBAR_DIAMETER",
        severity: "error",
        elementIds: [],
        fieldPath: `rebarPool.tabs.${tabKey}.allowedDiametersMm`,
        message: `Donatı havuzu "${tabKey}" sekmesinde geçersiz çap değeri (${invalidDias.join(", ")}) bulunmaktadır.`,
        recommendation: "Pozitif standart milimetre donatı çapları girin.",
      });
    }

    const outsidePool = tab.allowedDiametersMm.value.filter((d) => !allowedSiteDias.has(d));
    if (outsidePool.length > 0) {
      g4Findings.push({
        gateId: "G4",
        code: "G4_OUTSIDE_THREE_DIA_POOL",
        severity: "warning",
        elementIds: [],
        fieldPath: `rebarPool.tabs.${tabKey}.allowedDiametersMm`,
        message: `"${tabKey}" donatı havuzunda ADR-057 saha 3-çap standardı (${allowedListStr}) dışında çaplar var: ${outsidePool.map((d) => `Ø${d}`).join(", ")}.`,
        recommendation: `Şantiye stok ve fire optimizasyonu için ${allowedListStr} 3-çap havuzunu kullanın.`,
      });
    }

    if (
      tab.preferredStirrupDiaMm.state === "known" &&
      tab.preferredStirrupDiaMm.value !== 8 &&
      tab.preferredStirrupDiaMm.value !== 10
    ) {
      g4Findings.push({
        gateId: "G4",
        code: "G4_NONSTANDARD_STIRRUP_DIA",
        severity: "warning",
        elementIds: [],
        fieldPath: `rebarPool.tabs.${tabKey}.preferredStirrupDiaMm`,
        message: `"${tabKey}" sekmesinde tercih edilen etriye çapı Ø${tab.preferredStirrupDiaMm.value} (standart Ø8/Ø10).`,
        recommendation: "Etriye çapını Ø8 veya Ø10 olarak güncelleyin.",
      });
    }
  }

  // DS kilidi bayatlık & review denetimi
  const checkDsLock = (
    id: string,
    name: string,
    kindTr: string,
    ds: { mode: "auto" | "locked" | "review"; lockedAtRevision?: number; reviewReason?: string },
  ): void => {
    if (ds.mode === "review") {
      g4Findings.push({
        gateId: "G4",
        code: "G4_STALE_OR_REVIEW_DS_LOCK",
        severity: "warning",
        elementIds: [id],
        message: `${kindTr} "${name}" donatı kilidi (DS) "review" durumundadır (${ds.reviewReason ?? "geometri/yük değişikliği sonrası kontrol gerekli"}).`,
        recommendation: "Ctrl+Q betonarme tasarımını yeniden doğrulayın ve DS kilidini güncelleyin.",
      });
    } else if (
      ds.mode === "locked" &&
      ((ds.lockedAtRevision !== undefined && ds.lockedAtRevision < doc.revision) ||
        g.analysisCache.status === "stale")
    ) {
      g4Findings.push({
        gateId: "G4",
        code: "G4_STALE_OR_REVIEW_DS_LOCK",
        severity: "warning",
        elementIds: [id],
        message: `${kindTr} "${name}" DS donatı kilidi eski revizyonda (rev=${ds.lockedAtRevision ?? "?"}, güncel rev=${doc.revision}) kilitlenmiş ve bayatlamıştır.`,
        recommendation: "Değişiklik sonrası donatı yeterliliğini kontrol edip DS kilidini yenileyin veya çözün.",
      });
    }
  };

  for (const c of g.columns) checkDsLock(c.id, c.name, "Kolon", c.rebarLockDS);
  for (const b of g.beams) checkDsLock(b.id, b.name, "Kiriş", b.rebarLockDS);
  for (const bb of g.bandBeams) checkDsLock(bb.id, bb.name, "Bant kiriş", bb.rebarLockDS);
  for (const w of g.shearWalls) checkDsLock(w.id, w.name, "Perde", w.rebarLockDS);
  for (const s of g.slabs) checkDsLock(s.id, s.name, "Döşeme", s.rebarLockDS);
  for (const f of g.foundations) checkDsLock(f.id, f.name, "Temel", f.rebarLockDS);
  for (const st of g.stairs) checkDsLock(st.id, st.name, "Merdiven", st.rebarLockDS);

  const gate4 = finalizeGate("G4", "ADR-057 3-Çap Donatı Havuzu & DS Kilidi", g4Findings);

  // =========================================================================
  // G5: Boşluklar, Temeller & Merdiven Tutarlılığı
  // =========================================================================
  const g5Findings: QaAuditFinding[] = [];
  const wallById = new Map<string, ShearWallEntityV2>(g.shearWalls.map((w) => [w.id, w]));
  const slabById = new Map(g.slabs.map((s) => [s.id, s]));
  const raftById = new Map<string, RaftFoundationV2>();
  for (const fnd of g.foundations) {
    if (fnd.foundationKind === "raft") {
      raftById.set(fnd.id, fnd);
    }
  }
  const openingIdsSet = new Set(g.openings.map((op) => op.id));

  for (const op of g.openings) {
    if (op.ownerKind === "shearWall") {
      const wall = wallById.get(op.hostId);
      const vBot: number = op.vBottomM;
      const n4Ok =
        (vBot === 0 && op.boundaryKind === "bottomNotch_v0" && op.contourSplitMode === "boundaryNotch") ||
        (vBot > 0 && op.boundaryKind === "interiorHole_vPos" && op.contourSplitMode === "interiorLoop");
      if (!n4Ok) {
        g5Findings.push({
          gateId: "G5",
          code: "G5_WALL_OPENING_N4_VIOLATION",
          severity: "error",
          elementIds: wall ? [op.id, wall.id] : [op.id],
          message: `Perde boşluğu "${op.name}" N4 sınır/iç-halka ayrımını ihlal ediyor (vBottomM=${vBot}, boundaryKind=${op.boundaryKind}, contourSplitMode=${op.contourSplitMode}).`,
          recommendation: "v=0 kapıları bottomNotch_v0/boundaryNotch, v>0 pencereleri interiorHole_vPos/interiorLoop olarak ayırın.",
        });
      }
      if (!wall) {
        g5Findings.push({
          gateId: "G5",
          code: "G5_WALL_OPENING_HOST_MISSING",
          severity: "error",
          elementIds: [op.id],
          message: `Perde boşluğu "${op.name}" var olmayan perdeye ("${op.hostId}") bağlıdır.`,
          recommendation: "Sahipsiz perde boşluğunu geçerli bir perdeye bağlayın veya silin.",
        });
      } else {
        const wallLen = segLength2D(wall.start.x, wall.start.y, wall.end.x, wall.end.y);
        if (op.uOffsetM < -1e-6 || op.uOffsetM + op.widthM > wallLen + 1e-6) {
          g5Findings.push({
            gateId: "G5",
            code: "G5_WALL_OPENING_OUT_OF_BOUNDS",
            severity: "error",
            elementIds: [op.id, wall.id],
            message: `Perde boşluğu "${op.name}" sahip perde "${wall.name}" uzunluğu (${wallLen.toFixed(2)} m) dışına taşıyor.`,
            recommendation: "Boşluk yerleşimini perde sınırları içine alın.",
          });
        }
      }
    } else {
      const host = op.ownerKind === "slab" ? slabById.get(op.hostId) : raftById.get(op.hostId);
      if (!host) {
        g5Findings.push({
          gateId: "G5",
          code: "G5_HORIZONTAL_OPENING_HOST_BROKEN",
          severity: "error",
          elementIds: [op.id],
          message: `Tip-13 ${op.ownerKind === "slab" ? "döşeme" : "radye"} boşluğu "${op.name}" geçersiz sahibe ("${op.hostId}") işaret ediyor.`,
          recommendation: "Tip-13 boşluk kaydını geçerli bir döşeme veya radyeye bağlayın.",
        });
      } else {
        if (!host.openingIds.includes(op.id)) {
          g5Findings.push({
            gateId: "G5",
            code: "G5_HORIZONTAL_OPENING_NOT_LINKED_ON_HOST",
            severity: "warning",
            elementIds: [op.id, host.id],
            message: `Tip-13 boşluk "${op.name}" sahip "${host.name}" openingIds listesinde kayıtlı değildir.`,
            recommendation: "Sahip openingIds referansını boşluk kimliğiyle eşitleyin.",
          });
        }
        const outside = op.polygonM.some((pt) => !isPointInsideOrOnPolygon(pt, host.contour, 1e-4));
        if (outside) {
          g5Findings.push({
            gateId: "G5",
            code: "G5_HORIZONTAL_OPENING_OUT_OF_BOUNDS",
            severity: "error",
            elementIds: [op.id, host.id],
            message: `Tip-13 boşluk "${op.name}" sahip "${host.name}" sınırlarının dışına taşıyor.`,
            recommendation: "Boşluk poligonunu sahip sınırları içine taşıyın.",
          });
        }
      }
    }
  }

  for (const s of g.slabs) {
    for (const opId of s.openingIds) {
      if (!openingIdsSet.has(opId)) {
        g5Findings.push({
          gateId: "G5",
          code: "G5_DANGLING_OPENING_REF",
          severity: "error",
          elementIds: [s.id],
          message: `Döşeme "${s.name}" var olmayan boşluk kimliğine ("${opId}") referans veriyor.`,
          recommendation: "Döşeme openingIds listesindeki geçersiz referansı temizleyin.",
        });
      }
    }
  }
  for (const r of raftById.values()) {
    for (const opId of r.openingIds) {
      if (!openingIdsSet.has(opId)) {
        g5Findings.push({
          gateId: "G5",
          code: "G5_DANGLING_OPENING_REF",
          severity: "error",
          elementIds: [r.id],
          message: `Radye "${r.name}" var olmayan boşluk kimliğine ("${opId}") referans veriyor.`,
          recommendation: "Radye openingIds listesindeki geçersiz referansı temizleyin.",
        });
      }
    }
  }

  // Merdiven 15 cm Ø14 & 2323 mesnet tutarlılığı
  for (const st of g.stairs) {
    if (st.slabThicknessM < 0.12) {
      g5Findings.push({
        gateId: "G5",
        code: "G5_STAIR_THICKNESS_CRITICAL",
        severity: "error",
        elementIds: [st.id],
        message: `Merdiven "${st.name}" plak kalınlığı (${(st.slabThicknessM * 100).toFixed(0)} cm) minimum 12 cm altındadır.`,
        recommendation: "Merdiven plak kalınlığını büro standardı 15 cm yapın.",
      });
    } else if (Math.abs(st.slabThicknessM - 0.15) > 1e-4 || st.mainBarDiaMm !== 14) {
      g5Findings.push({
        gateId: "G5",
        code: "G5_STAIR_STANDARD_DEVIATION",
        severity: "warning",
        elementIds: [st.id],
        message: `Merdiven "${st.name}" (${(st.slabThicknessM * 100).toFixed(0)} cm, Ø${st.mainBarDiaMm}) ADR-059/060 büro standardından (15 cm plak, Ø14 ana donatı) sapmaktadır.`,
        recommendation: "Merdiven plak kalınlığını 15 cm ve ana donatı çapını Ø14 olarak ayarlayın.",
      });
    }

    if (st.smartConnect2323) {
      g5Findings.push({
        gateId: "G5",
        code: "G5_STAIR_SMART_CONNECT_2323",
        severity: "warning",
        elementIds: [st.id],
        message: `Merdiven "${st.name}" üzerinde Akıllı Bağlantı [2323]=true açık; ara sahanlığı kolona kaynaklayıp sahte As(-)! hatası üretebilir.`,
        recommendation: "ADR-059/060 gereği 2323=false yapıp kenar mesnet koşullarını açıkça tanımlayın.",
      });
    }

    const hasSupport = st.edgeSupports.some((e) => e.condition !== "free");
    if (!hasSupport) {
      g5Findings.push({
        gateId: "G5",
        code: "G5_STAIR_UNSUPPORTED",
        severity: "error",
        elementIds: [st.id],
        message: `Merdiven "${st.name}" hiçbir kenarından mesnetlenmemiştir.`,
        recommendation: "Merdiven Mesnet Koşullarını Belirle aracından en az bir mesnet kenarı tanımlayın.",
      });
    }

    if (st.designAxisIds.length > 6) {
      g5Findings.push({
        gateId: "G5",
        code: "G5_STAIR_TOO_MANY_AXES",
        severity: "error",
        elementIds: [st.id],
        message: `Merdiven "${st.name}" 6 hesap aksı üst sınırını aşıyor (${st.designAxisIds.length}).`,
        recommendation: "Merdiven hesap aksı sayısını en fazla 6 olacak şekilde azaltın.",
      });
    }
  }

  if ((g.columns.length > 0 || g.shearWalls.length > 0) && g.foundations.length === 0) {
    g5Findings.push({
      gateId: "G5",
      code: "G5_MISSING_FOUNDATION",
      severity: "warning",
      elementIds: [],
      message: "Üst yapı kolon/perdeleri mevcut ancak modelde temel tanımlı değildir.",
      recommendation: "Projeye uygun radye, sürekli veya tekil+bağ temeli tanımlayın.",
    });
  }

  const gate5 = finalizeGate("G5", "Boşluklar, Temeller & Merdiven Tutarlılığı", g5Findings);

  // =========================================================================
  // G6: Çözüm & Export Hazırlığı
  // =========================================================================
  const g6Findings: QaAuditFinding[] = [];

  if (solveRequest.blocked) {
    for (const reason of solveRequest.blockingReasons) {
      g6Findings.push({
        gateId: "G6",
        code: "G6_SOLVE_REQUEST_BLOCKED",
        severity: "error",
        elementIds: [],
        message: `Çözüm isteği engellendi: ${reason}`,
        recommendation: "Belirtilen çelişki veya yük/boşluk engelini giderin.",
      });
    }
  }

  if (geometryCheck.errorCount > 0) {
    g6Findings.push({
      gateId: "G6",
      code: "G6_GEOMETRY_CHECK_ERRORS",
      severity: "error",
      elementIds: geometryCheck.items
        .filter((i) => i.severity === "error")
        .flatMap((i) => i.elementIds),
      message: `15 Maddelik Geometri Kontrolü (GK) ${geometryCheck.errorCount} adet kritik hata tespit etti.`,
      recommendation: "Analiz ve .ide10/.ide11 export öncesi tüm GK hatalarını sıfırlayın.",
    });
  } else if (geometryCheck.warningCount > 0) {
    g6Findings.push({
      gateId: "G6",
      code: "G6_GEOMETRY_CHECK_WARNINGS",
      severity: "warning",
      elementIds: geometryCheck.items
        .filter((i) => i.severity === "warning")
        .flatMap((i) => i.elementIds),
      message: `Geometri Kontrolü (GK) ${geometryCheck.warningCount} adet uyarı içeriyor.`,
      recommendation: "Uyarıları inceleyip bilinçli mühendislik kararlarını doğrulayın.",
    });
  }

  // F9 / analiz önbelleği tazelik kontrolü (N5 koruması)
  const cache = g.analysisCache;
  if (cache.status === "valid") {
    if (cache.physicsHashAtSolve !== hashes.physicsHash) {
      g6Findings.push({
        gateId: "G6",
        code: "G6_STALE_ANALYSIS_CACHE_CLAIMED_VALID",
        severity: "error",
        elementIds: [],
        fieldPath: "graph.analysisCache.physicsHashAtSolve",
        message: `N5 ihlali: Analiz önbelleği "valid" görünüyor ancak kayıtlı physicsHash (${cache.physicsHashAtSolve ?? "null"}) güncel modelle (${hashes.physicsHash}) uyuşmuyor.`,
        recommendation: "Geometri/yük değiştiği için analiz önbelleğini geçersiz kılın ve F9 analizini yeniden çalıştırın.",
      });
    }
  } else {
    g6Findings.push({
      gateId: "G6",
      code: "G6_ANALYSIS_CACHE_NOT_FRESH",
      severity: "warning",
      elementIds: [],
      fieldPath: "graph.analysisCache.status",
      message: `Analiz önbelleği taze değil (durum: "${cache.status}"); kesin F9 sonuçları henüz güncel model için üretilmemiş.`,
      recommendation: "Resmi analiz ve kesin donatı metrajı için ideCAD F9 analizini çalıştırın.",
    });
  }

  // Opak kayıt blokaj kontrolü (KARAR-D03)
  if (doc.nativeEnvelope) {
    const blockedOpaque = doc.nativeEnvelope.records.filter(
      (r) => r.disposition === "blockUntilVerified",
    );
    if (blockedOpaque.length > 0) {
      g6Findings.push({
        gateId: "G6",
        code: "G6_UNVERIFIED_OPAQUE_RECORDS",
        severity: "error",
        elementIds: blockedOpaque.flatMap((r) => r.dependentEntityIds),
        message: `Native zarfta doğrulanmamış ${blockedOpaque.length} adet opak kayıt (blockUntilVerified) mevcut.`,
        recommendation: "Export öncesi etkilenen alanların hedef sürüm uyumluluğunu doğrulayın.",
      });
    }
  }

  const gate6 = finalizeGate("G6", "Çözüm & Export Hazırlığı", g6Findings);

  const gates: readonly QaGateResult[] = [gate1, gate2, gate3, gate4, gate5, gate6];
  const totalErrors = gates.reduce((sum, gt) => sum + gt.errorCount, 0);
  const totalWarnings = gates.reduce((sum, gt) => sum + gt.warningCount, 0);

  const overallVerdict: QaOverallVerdict =
    gates.some((gt) => gt.status === "FAIL")
      ? "BLOCKED"
      : gates.some((gt) => gt.status === "WARN")
        ? "NEEDS_REVIEW"
        : "READY";

  const verdictLabelTr =
    overallVerdict === "READY"
      ? "READY (HAZIR)"
      : overallVerdict === "NEEDS_REVIEW"
        ? "NEEDS_REVIEW (İNCELEME GEREKLİ)"
        : "BLOCKED (ENGELLENDİ)";

  const gateLines = gates.map(
    (gt) => `- ${gt.gateId} [${gt.status}] ${gt.titleTr}: ${gt.errorCount} hata, ${gt.warningCount} uyarı`,
  );
  const executiveSummaryTr = [
    `QA v2.0 Yapısal İç Denetim Kararı: ${verdictLabelTr}`,
    `Proje: ${doc.name} (rev=${doc.revision}) | Toplam: ${totalErrors} hata, ${totalWarnings} uyarı | GK: ${geometryCheck.errorCount} hata, ${geometryCheck.warningCount} uyarı`,
    ...gateLines,
  ].join("\n");

  return {
    documentId: doc.documentId,
    revision: doc.revision,
    physicsHash: hashes.physicsHash,
    overallVerdict,
    gates,
    totalErrors,
    totalWarnings,
    geometryCheck,
    solveRequestSummary: {
      blocked: solveRequest.blocked,
      blockingReasonCount: solveRequest.blockingReasons.length,
      frameMemberCount: solveRequest.frameMembers.length,
      shellRegionCount: solveRequest.shellRegions.length,
      constructiveBandCount: solveRequest.constructiveBands.length,
      loadCount: solveRequest.loads.length,
    },
    executiveSummaryTr,
  };
}
