import { canonicalJson } from "./hashes";
import {
  createStandardConcreteMaterialV2,
  createStandardSteelMaterialV2,
  knownFact,
  type ConcreteGradeV2,
  type ElementDefaultsV2,
  type Fact,
  type HsyncadDocumentV2,
  type RebarPoolTabKey,
} from "./types";

/**
 * 4 Katmanlı Büro Profili Motoru (ADR-045 / ADR-057 / ADR-058 / ADR-060)
 *
 * Katman 1: Evrensel temel malzeme kuralları (C25/30, B420C, γ=2.50 tf/m³, k1=0.85, tek beton sınıfı)
 * Katman 2: Büro donatı havuzu ve eleman varsayılanları (akdagmadeni-adr057 & c25-ekonomi-r2)
 * Katman 3: Proje / saha özgü mühendislik gerçekleri -> KOPYALAMAYA KESİNLİKLE KAPALI!
 * Katman 4: Açık mühendis kararları (source="user" && decision="accepted") -> ASLA EZİLMEZ!
 */

export const LAYER_3_FORBIDDEN_PROFILE_KEYS = [
  "afadSs",
  "afadS1",
  "soilClass",
  "bearingCapacityQt",
  "subgradeKo",
  "buildingImportanceBks",
  "liveLoadParticipationHyk",
  "rigidBasementFlag",
  "seismicRD",
  "exposureClassXc2",
  "soilLoad4431AndAmpatman",
] as const;

export type Layer3ForbiddenProfileKey = (typeof LAYER_3_FORBIDDEN_PROFILE_KEYS)[number];

const LAYER_3_FORBIDDEN_SET = new Set<string>(LAYER_3_FORBIDDEN_PROFILE_KEYS);

export type OfficeProfileId = "akdagmadeni-adr057" | "c25-ekonomi-r2";

interface OfficeProfileSpec {
  readonly id: OfficeProfileId;
  readonly label: string;
  readonly concreteGrade: ConcreteGradeV2;
  readonly rebarDiametersByTab: Partial<Record<RebarPoolTabKey, number[]>>;
  readonly elementDefaults: {
    beamSectionBM: number;
    beamSectionHM: number;
    stairThicknessM: number;
    stairMainBarDiaMm: number;
    stairSmartConnect2323: boolean;
    bandBeamBM: number;
    bandBeamHM: number;
  };
}

const OFFICE_PROFILES: Record<OfficeProfileId, OfficeProfileSpec> = {
  "akdagmadeni-adr057": {
    id: "akdagmadeni-adr057",
    label: "Akdağmadeni Büro Başlangıç Profili (ADR-057)",
    concreteGrade: "C25/30",
    rebarDiametersByTab: {
      beam: [8, 10, 14],
      column: [8, 10, 14, 16],
      shearWall: [8, 10, 12, 14],
      slab: [8, 10, 12],
      raft: [12, 14, 16],
      stair: [10, 12, 14],
    },
    elementDefaults: {
      beamSectionBM: 0.25,
      beamSectionHM: 0.5,
      stairThicknessM: 0.15,
      stairMainBarDiaMm: 14,
      stairSmartConnect2323: false,
      bandBeamBM: 0.4,
      bandBeamHM: 0.15,
    },
  },
  "c25-ekonomi-r2": {
    id: "c25-ekonomi-r2",
    label: "C25 Ekonomi 2. Tur Profili (ADR-058/060)",
    concreteGrade: "C25/30",
    rebarDiametersByTab: {
      beam: [8, 10, 14],
      column: [8, 10, 14],
      shearWall: [8, 10, 12],
      slab: [8, 10],
      raft: [12, 14],
      stair: [10, 14],
    },
    elementDefaults: {
      beamSectionBM: 0.25,
      beamSectionHM: 0.5,
      stairThicknessM: 0.15,
      stairMainBarDiaMm: 14,
      stairSmartConnect2323: false,
      bandBeamBM: 0.4,
      bandBeamHM: 0.15,
    },
  },
};

export interface ProfileFieldChange {
  key: string;
  previousValue: unknown;
  nextValue: unknown;
}

export interface OfficeProfileAuditReport {
  profileId: OfficeProfileId;
  compliantKeys: string[];
  pendingChanges: ProfileFieldChange[];
  protectedUserDecisions: string[];
  layer3KeysGuarded: readonly Layer3ForbiddenProfileKey[];
}

export interface ApplyOfficeProfileOptions {
  /** Katman 3 saha/bina anahtarlarını kopyalamaya çalışan her girişim reddedilir. */
  attemptedOverrides?: Record<string, unknown>;
}

export interface ApplyOfficeProfileResult {
  profileId: OfficeProfileId;
  document: HsyncadDocumentV2;
  appliedChanges: ProfileFieldChange[];
  skippedUserDecisions: string[];
}

function assertNoLayer3Overrides(attemptedOverrides?: Record<string, unknown>): void {
  if (!attemptedOverrides) {
    return;
  }
  for (const key of Object.keys(attemptedOverrides)) {
    if (LAYER_3_FORBIDDEN_SET.has(key)) {
      throw new Error(
        `Katman 3 kopyalama yasağı: saha/bina özgü "${key}" alanı büro profilinden kopyalanamaz.`,
      );
    }
  }
}

function isProtectedUserDecision<T>(fact: Fact<T>): boolean {
  return fact.state === "known" && fact.source === "user" && fact.decision === "accepted";
}

function evaluateProfile(
  doc: HsyncadDocumentV2,
  profileId: OfficeProfileId,
  mutate: boolean,
): {
  nextDoc: HsyncadDocumentV2;
  changes: ProfileFieldChange[];
  compliantKeys: string[];
  protectedUserDecisions: string[];
} {
  const spec = OFFICE_PROFILES[profileId];
  const nextDoc = mutate ? structuredClone(doc) : doc;
  const changes: ProfileFieldChange[] = [];
  const compliantKeys: string[] = [];
  const protectedUserDecisions: string[] = [];

  const evidenceTag = `profile:${profileId}`;

  const evaluateFact = <T>(
    key: string,
    currentFact: Fact<T>,
    targetValue: T,
    applyValue: (nextFact: Fact<T>) => void,
  ): void => {
    if (isProtectedUserDecision(currentFact)) {
      protectedUserDecisions.push(key);
      return;
    }
    if (currentFact.state === "known" && canonicalJson(currentFact.value) === canonicalJson(targetValue)) {
      compliantKeys.push(key);
      return;
    }
    changes.push({
      key,
      previousValue: currentFact.value,
      nextValue: targetValue,
    });
    if (mutate) {
      applyValue(knownFact(targetValue, "profile", "accepted", [evidenceTag]));
    }
  };

  // Katman 1: Evrensel beton ve donatı çeliği standardı
  const concrete = nextDoc.graph.materials.find((m) => m.kind === "concrete");
  const targetConcrete = createStandardConcreteMaterialV2(
    spec.concreteGrade,
    concrete?.id ?? "mat-c25",
    "profile",
  );
  if (!concrete) {
    changes.push({
      key: "materials.concrete",
      previousValue: null,
      nextValue: spec.concreteGrade,
    });
    if (mutate) {
      nextDoc.graph.materials.unshift(targetConcrete);
    }
  } else {
    const userLockedConcrete =
      isProtectedUserDecision(concrete.fckMpa) && !concrete.isCorruptedTemplate;
    if (userLockedConcrete) {
      protectedUserDecisions.push("materials.concrete.grade");
    } else if (
      concrete.concreteGrade !== spec.concreteGrade ||
      concrete.isCorruptedTemplate ||
      concrete.unitWeightTfM3.value !== targetConcrete.unitWeightTfM3.value ||
      concrete.unitWeightKnM3.value !== targetConcrete.unitWeightKnM3.value ||
      concrete.k1Factor.value !== targetConcrete.k1Factor.value
    ) {
      changes.push({
        key: "materials.concrete.grade",
        previousValue: concrete.concreteGrade ?? concrete.name,
        nextValue: spec.concreteGrade,
      });
      if (mutate) {
        concrete.name = targetConcrete.name;
        concrete.concreteGrade = targetConcrete.concreteGrade;
        concrete.fckMpa = targetConcrete.fckMpa;
        concrete.elasticModulusMpa = targetConcrete.elasticModulusMpa;
        concrete.poisson = targetConcrete.poisson;
        concrete.unitWeightTfM3 = targetConcrete.unitWeightTfM3;
        concrete.unitWeightKnM3 = targetConcrete.unitWeightKnM3;
        concrete.k1Factor = targetConcrete.k1Factor;
        concrete.isCatalogLocked = true;
        delete concrete.isCorruptedTemplate;
      }
    } else {
      compliantKeys.push("materials.concrete.grade");
    }
  }

  const steel = nextDoc.graph.materials.find((m) => m.kind === "steel");
  if (!steel) {
    changes.push({
      key: "materials.steel",
      previousValue: null,
      nextValue: "B420C",
    });
    if (mutate) {
      nextDoc.graph.materials.push(createStandardSteelMaterialV2("B420C", "mat-b420c", "profile"));
    }
  } else {
    compliantKeys.push("materials.steel");
  }

  // Katman 2A: Donatı havuzu sekmeleri
  for (const [tabKey, targetDiameters] of Object.entries(spec.rebarDiametersByTab) as Array<
    [RebarPoolTabKey, number[]]
  >) {
    const tab = nextDoc.graph.rebarPool.tabs[tabKey];
    evaluateFact(
      `rebarPool.tabs.${tabKey}.allowedDiametersMm`,
      tab.allowedDiametersMm,
      targetDiameters,
      (fact) => {
        tab.allowedDiametersMm = fact;
      },
    );
  }

  // Katman 2B: Eleman varsayılanları
  const defaults: ElementDefaultsV2 = nextDoc.graph.elementDefaults;
  evaluateFact(
    "elementDefaults.beamSectionBM",
    defaults.beamSectionBM,
    spec.elementDefaults.beamSectionBM,
    (fact) => {
      defaults.beamSectionBM = fact;
    },
  );
  evaluateFact(
    "elementDefaults.beamSectionHM",
    defaults.beamSectionHM,
    spec.elementDefaults.beamSectionHM,
    (fact) => {
      defaults.beamSectionHM = fact;
    },
  );
  evaluateFact(
    "elementDefaults.stairThicknessM",
    defaults.stairThicknessM,
    spec.elementDefaults.stairThicknessM,
    (fact) => {
      defaults.stairThicknessM = fact;
    },
  );
  evaluateFact(
    "elementDefaults.stairMainBarDiaMm",
    defaults.stairMainBarDiaMm,
    spec.elementDefaults.stairMainBarDiaMm,
    (fact) => {
      defaults.stairMainBarDiaMm = fact;
    },
  );
  evaluateFact(
    "elementDefaults.stairSmartConnect2323",
    defaults.stairSmartConnect2323,
    spec.elementDefaults.stairSmartConnect2323,
    (fact) => {
      defaults.stairSmartConnect2323 = fact;
    },
  );
  evaluateFact(
    "elementDefaults.bandBeamBM",
    defaults.bandBeamBM,
    spec.elementDefaults.bandBeamBM,
    (fact) => {
      defaults.bandBeamBM = fact;
    },
  );
  evaluateFact(
    "elementDefaults.bandBeamHM",
    defaults.bandBeamHM,
    spec.elementDefaults.bandBeamHM,
    (fact) => {
      defaults.bandBeamHM = fact;
    },
  );

  if (mutate && !nextDoc.appliedProfileIds.includes(profileId)) {
    nextDoc.appliedProfileIds.push(profileId);
  }

  return { nextDoc, changes, compliantKeys, protectedUserDecisions };
}

export function auditOfficeProfile(
  doc: HsyncadDocumentV2,
  profileId: OfficeProfileId,
): OfficeProfileAuditReport {
  const { changes, compliantKeys, protectedUserDecisions } = evaluateProfile(doc, profileId, false);
  return {
    profileId,
    compliantKeys,
    pendingChanges: changes,
    protectedUserDecisions,
    layer3KeysGuarded: LAYER_3_FORBIDDEN_PROFILE_KEYS,
  };
}

export function applyOfficeProfile(
  doc: HsyncadDocumentV2,
  profileId: OfficeProfileId,
  options?: ApplyOfficeProfileOptions,
): ApplyOfficeProfileResult {
  assertNoLayer3Overrides(options?.attemptedOverrides);
  const { nextDoc, changes, protectedUserDecisions } = evaluateProfile(doc, profileId, true);
  return {
    profileId,
    document: nextDoc,
    appliedChanges: changes,
    skippedUserDecisions: protectedUserDecisions,
  };
}
