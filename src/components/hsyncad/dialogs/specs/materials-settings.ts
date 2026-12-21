import {
  CONCRETE_GRADE_CATALOG,
  EXACT_TF_TO_KN,
  createStandardSteelMaterialV2,
  type CommandBus,
  type ConcreteGradeV2,
  type HsyncadDocumentV2,
  type RebarGradeV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Statik Malzeme Özellikleri & Tek-Beton-Sınıfı Diyaloğu
 * Kaynak: `08-malzeme-donati-secimi-parametreler/01-statik-malzeme-ozellikleri.json`
 *
 * Kurallar (ADR-045 / ADR-057 / ADR-060):
 * - Büro/evresel temel standardı: `C25/30` (γ = 2.50 tf/m³, E = 30000 MPa, ν = 0.20, k1 = 0.85), `B420C`, `XC2`.
 * - Binada tek beton sınıfı değişmezi: beton sınıfı değişikliği `CommandBus` üzerinden
 *   `SwitchBuildingConcreteGrade` komutuyla tüm taşıyıcı elemanlara atomik yayılır.
 * - Bozuk şablon koruması: `C25 B420C TEST` adı veya `γ = 2.70 tf/m³` (2.50 dışındaki) bozuk
 *   birim hacim ağırlığı kesinlikle reddedilir!
 */

export const CONCRETE_GRADE_OPTIONS: readonly DialogSelectOption[] = (
  Object.keys(CONCRETE_GRADE_CATALOG) as ConcreteGradeV2[]
).map((grade) => {
  const spec = CONCRETE_GRADE_CATALOG[grade];
  return {
    value: grade,
    label: `${grade} (fck=${spec.fckMpa} MPa · E=${spec.elasticModulusMpa} MPa · γ=${spec.unitWeightTfM3.toFixed(2)} tf/m³)`,
  };
});

export const REBAR_GRADE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "B420C", label: "B420C (fyk=420 MPa · Süneklik Yüksek · TBDY 2018)" },
  { value: "B500C", label: "B500C (fyk=500 MPa · TS 708)" },
];

export const EXPOSURE_CLASS_OPTIONS: readonly DialogSelectOption[] = [
  { value: "X0", label: "X0 — Korozyon / donma riski yok (Çok kuru)" },
  { value: "XC1", label: "XC1 — Kuru veya sürekli ıslak" },
  { value: "XC2", label: "XC2 — Islak, nadiren kuru (Büro/Temel Standardı)" },
  { value: "XC3", label: "XC3 — Orta derecede nemli" },
  { value: "XC4", label: "XC4 — Çevrimsel ıslak-kuru" },
  { value: "XD1", label: "XD1 — Orta derecede nemli (Klorür)" },
  { value: "XS1", label: "XS1 — Deniz havası (Klorür)" },
];

export interface MaterialValidationCandidate {
  readonly materialName?: string;
  readonly concreteGrade?: string;
  readonly unitWeightTfM3?: number;
  readonly isCorruptedTemplate?: boolean;
}

export interface MaterialValidationResult {
  readonly valid: boolean;
  readonly code:
    | "OK"
    | "CORRUPTED_TEST_TEMPLATE"
    | "INVALID_CONCRETE_UNIT_WEIGHT"
    | "UNSUPPORTED_CONCRETE_GRADE";
  readonly message: string;
}

const CORRUPTED_MATERIAL_NAME_PATTERN = /C25\s*B420C\s*TEST/i;

/**
 * Bozuk `C25 B420C TEST` (γ = 2.70 tf/m³) şablonunu ve 2.50 tf/m³ dışındaki
 * geçersiz beton birim hacim ağırlıklarını kesinlikle reddeder.
 */
export function validateConcreteMaterialCandidate(
  candidate: MaterialValidationCandidate,
): MaterialValidationResult {
  if (
    candidate.isCorruptedTemplate === true ||
    (typeof candidate.materialName === "string" &&
      CORRUPTED_MATERIAL_NAME_PATTERN.test(candidate.materialName.trim()))
  ) {
    return {
      valid: false,
      code: "CORRUPTED_TEST_TEMPLATE",
      message:
        'Bozuk şablon malzemesi ("C25 B420C TEST") yasaktır; standart TS 500 kataloğundan C25/30 (γ=2.50 tf/m³) kullanın.',
    };
  }

  if (
    candidate.concreteGrade !== undefined &&
    !(candidate.concreteGrade in CONCRETE_GRADE_CATALOG)
  ) {
    return {
      valid: false,
      code: "UNSUPPORTED_CONCRETE_GRADE",
      message: `Desteklenmeyen beton sınıfı: "${candidate.concreteGrade}".`,
    };
  }

  if (
    candidate.unitWeightTfM3 !== undefined &&
    (!Number.isFinite(candidate.unitWeightTfM3) ||
      Math.abs(candidate.unitWeightTfM3 - 2.5) > 0.01)
  ) {
    return {
      valid: false,
      code: "INVALID_CONCRETE_UNIT_WEIGHT",
      message: `Betonarme birim hacim ağırlığı γ=${String(candidate.unitWeightTfM3)} tf/m³ reddedildi; TS 500 standardı γ=2.50 tf/m³ (24.517 kN/m³) zorunludur.`,
    };
  }

  return {
    valid: true,
    code: "OK",
    message: "Malzeme standarda uygundur.",
  };
}

export const MATERIALS_DIALOG_SPEC: DialogSpec = {
  id: "materials-settings",
  title: "Statik Malzeme Özellikleri",
  subtitle: "Tek Beton Sınıfı (C25/30 · γ=2.50 tf/m³) · Donatı Çeliği (B420C) · Çevresel Etki (XC2)",
  defaultSize: "md",
  supportsFavorites: false,
  tabs: [
    {
      id: "concrete",
      label: "Beton Sınıfı",
      fields: [
        {
          id: "singleConcreteBanner",
          label: "Tek Beton Sınıfı & Şablon Koruması",
          kind: "infoBanner",
          tone: "accent",
          message:
            "Binada tek beton sınıfı uygulanır (SwitchBuildingConcreteGrade). Bozuk 'C25 B420C TEST' (γ=2.70 tf/m³) şablonu reddedilir.",
        },
        {
          id: "materialName",
          label: "Malzeme adı",
          kind: "text",
          controlId: 921,
          placeholder: "C25/30",
        },
        {
          id: "concreteGrade",
          label: "Beton Sınıfı (TS 500)",
          kind: "select",
          controlId: 1032,
          options: CONCRETE_GRADE_OPTIONS,
        },
        {
          id: "unitWeightTfM3",
          label: "Birim hacim ağırlığı (γ)",
          kind: "number",
          controlId: 1030,
          min: 2.5,
          max: 2.5,
          step: 0.01,
          unitSuffix: "tf/m³",
          description: "TS 500 betonarme standardı: 2.50 tf/m³ (24.517 kN/m³). 2.70 tf/m³ reddedilir.",
        },
        {
          id: "elasticModulusMpa",
          label: "Elastisite modülü (Ec)",
          kind: "number",
          controlId: 1027,
          readonly: true,
          unitSuffix: "MPa",
        },
        {
          id: "poisson",
          label: "Poisson oranı (ν)",
          kind: "number",
          controlId: 1029,
          readonly: true,
        },
        {
          id: "k1Factor",
          label: "Eşdeğer basınç bloğu katsayısı (k1)",
          kind: "number",
          readonly: true,
        },
        {
          id: "exposureClass",
          label: "Çevresel etki sınıfı (TS EN 206)",
          kind: "select",
          controlId: 4270,
          options: EXPOSURE_CLASS_OPTIONS,
          description: "Katman-3 bina/saha özgüdür; varsayılan öneri XC2, profil tarafından ezilmez.",
        },
      ],
    },
    {
      id: "rebar",
      label: "Donatı Çeliği",
      fields: [
        {
          id: "rebarGrade",
          label: "Donatı Çeliği Sınıfı",
          kind: "select",
          controlId: 11172,
          options: REBAR_GRADE_OPTIONS,
        },
        {
          id: "rebarFykMpa",
          label: "Karakteristik Akma Dayanımı (fyk)",
          kind: "number",
          readonly: true,
          unitSuffix: "MPa",
        },
        {
          id: "rebarElasticModulusMpa",
          label: "Donatı Elastisite Modülü (Es)",
          kind: "number",
          readonly: true,
          unitSuffix: "MPa",
        },
        {
          id: "rebarUnitWeightTfM3",
          label: "Çelik Birim Hacim Ağırlığı",
          kind: "number",
          readonly: true,
          unitSuffix: "tf/m³",
        },
        {
          id: "rebarThermalExpansion",
          label: "Isıl genleşme katsayısı",
          kind: "text",
          controlId: 1031,
          readonly: true,
        },
      ],
    },
  ],
};

export function materialsToDialogRecord(doc: HsyncadDocumentV2): DialogRecordValues {
  const concrete = doc.graph.materials.find((m) => m.kind === "concrete");
  const steel = doc.graph.materials.find((m) => m.kind === "steel");
  const grade: ConcreteGradeV2 = concrete?.concreteGrade ?? "C25/30";
  const spec = CONCRETE_GRADE_CATALOG[grade];
  const rebarGrade: RebarGradeV2 = steel?.rebarGrade ?? "B420C";
  const exposureClass =
    doc.graph.rcParameters.dialogs.coverExposure.exposureClass.value ?? "XC2";

  return {
    materialName: concrete?.name ?? grade,
    concreteGrade: grade,
    unitWeightTfM3: concrete?.unitWeightTfM3.value ?? spec.unitWeightTfM3,
    elasticModulusMpa: concrete?.elasticModulusMpa.value ?? spec.elasticModulusMpa,
    poisson: concrete?.poisson.value ?? spec.poisson,
    k1Factor: concrete?.k1Factor.value ?? spec.k1Factor,
    exposureClass,
    rebarGrade,
    rebarFykMpa: steel?.fykMpa.value ?? (rebarGrade === "B500C" ? 500 : 420),
    rebarElasticModulusMpa: steel?.elasticModulusMpa.value ?? 200000,
    rebarUnitWeightTfM3: steel?.unitWeightTfM3.value ?? 7.85,
    rebarThermalExpansion: "1.2E-5",
  };
}

export interface CommitMaterialsDialogResult {
  readonly switchedConcreteGrade: ConcreteGradeV2 | null;
  readonly updatedRebarGrade: RebarGradeV2 | null;
  readonly unitWeightKnM3: number;
}

/**
 * Malzeme diyaloğu onayını CommandBus'a işler:
 * - Bozuk `C25 B420C TEST` veya `γ !== 2.50 tf/m³` girişimini kesin reddeder.
 * - Beton sınıfı değişikliğinde `SwitchBuildingConcreteGrade` komutunu çalıştırır.
 */
export function commitMaterialsDialogToCommandBus(
  bus: CommandBus,
  session: DialogSessionState,
): CommitMaterialsDialogResult {
  const compiled = compileDialogCommitPatch(session);
  const candidateName =
    typeof session.draftValues.materialName === "string"
      ? session.draftValues.materialName
      : typeof compiled.patch.materialName === "string"
        ? compiled.patch.materialName
        : undefined;
  const candidateGrade =
    typeof session.draftValues.concreteGrade === "string"
      ? session.draftValues.concreteGrade
      : typeof compiled.patch.concreteGrade === "string"
        ? compiled.patch.concreteGrade
        : undefined;
  const rawGamma =
    session.draftValues.unitWeightTfM3 !== undefined
      ? Number(session.draftValues.unitWeightTfM3)
      : compiled.patch.unitWeightTfM3 !== undefined
        ? Number(compiled.patch.unitWeightTfM3)
        : undefined;

  const validation = validateConcreteMaterialCandidate({
    materialName: candidateName,
    concreteGrade: candidateGrade,
    unitWeightTfM3: rawGamma,
  });
  if (!validation.valid) {
    throw new Error(validation.message);
  }

  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Malzeme ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }

  let switchedConcreteGrade: ConcreteGradeV2 | null = null;
  let updatedRebarGrade: RebarGradeV2 | null = null;

  if (typeof compiled.patch.concreteGrade === "string") {
    const targetGrade = compiled.patch.concreteGrade as ConcreteGradeV2;
    const cmd = { type: "SwitchBuildingConcreteGrade" as const, targetGrade };
    if (bus.hasActiveDialogTransaction()) {
      bus.stageDialogCommand(cmd);
    } else {
      bus.applyCommand(cmd);
    }
    switchedConcreteGrade = targetGrade;
  }

  if (compiled.patch.rebarGrade === "B420C" || compiled.patch.rebarGrade === "B500C") {
    const steelGrade = compiled.patch.rebarGrade;
    const steelMat = createStandardSteelMaterialV2(steelGrade, "mat-b420c", "user");
    const cmd = { type: "UpsertMaterial" as const, material: steelMat };
    if (bus.hasActiveDialogTransaction()) {
      bus.stageDialogCommand(cmd);
    } else {
      bus.applyCommand(cmd);
    }
    updatedRebarGrade = steelGrade;
  }

  return {
    switchedConcreteGrade,
    updatedRebarGrade,
    unitWeightKnM3: 2.5 * EXACT_TF_TO_KN,
  };
}
