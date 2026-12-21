import type { Fact, KnownFact } from "./types";

/**
 * 4 Katmanlı Birim Motoru (ADR-049)
 *
 * İç kanonik SI çekirdeği: m, kN, s, rad, t.
 * Kuvvet dönüşüm sabiti kesin standart yerçekimi ivmesi: 1 tf = 9.80665 kN.
 * Ekranda biçimlendirilen metin kullanıcı dokunmadan (dirty === false)
 * hiçbir zaman ham kanonik SI değerini ezmez.
 */
export const EXACT_TF_TO_KN = 9.80665 as const;

export type UnitLayer = "design" | "inputWork" | "drawing" | "report";

export type LengthUnit = "m" | "cm" | "mm";
export type ForceUnit = "kN" | "tf" | "N";
export type MassUnit = "t" | "kg";
export type PressureUnit = "kPa" | "kN/m²" | "tf/m²" | "MPa";
export type UnitWeightUnit = "kN/m³" | "tf/m³";
export type LineLoadUnit = "kN/m" | "tf/m";
export type MomentUnit = "kN·m" | "tf·m";
export type AngleUnit = "rad" | "deg";
export type DimensionlessUnit = "" | "%";

export type UnitSymbol =
  | LengthUnit
  | ForceUnit
  | MassUnit
  | PressureUnit
  | UnitWeightUnit
  | LineLoadUnit
  | MomentUnit
  | AngleUnit
  | DimensionlessUnit;

export type QuantityDimension =
  | "length"
  | "force"
  | "mass"
  | "pressure"
  | "unitWeight"
  | "lineLoad"
  | "moment"
  | "angle"
  | "dimensionless";

export interface DesignUnitsV2 {
  length: LengthUnit;
  force: "tf" | "kN";
  mass: MassUnit;
  section: LengthUnit;
  angle: AngleUnit;
  rebarDiameter: "mm";
  displacement: "mm" | "cm";
}

export interface InputWorkUnitsV2 {
  length: LengthUnit;
  section: LengthUnit;
  force: "kN" | "tf";
  pressure: PressureUnit;
  unitWeight: UnitWeightUnit;
}

export interface DrawingUnitsV2 {
  planLength: LengthUnit;
  sectionLabel: "cm" | "mm";
  elevation: "m" | "cm";
}

export interface ReportUnitsV2 {
  length: "m" | "cm";
  force: "kN" | "tf";
  moment: MomentUnit;
  pressure: PressureUnit;
  unitWeight: UnitWeightUnit;
}

export interface FourLayerUnitsV2 {
  design: DesignUnitsV2;
  inputWork: InputWorkUnitsV2;
  drawing: DrawingUnitsV2;
  report: ReportUnitsV2;
}

export function createDefaultFourLayerUnitsV2(): FourLayerUnitsV2 {
  return {
    design: {
      length: "m",
      force: "tf",
      mass: "t",
      section: "cm",
      angle: "rad",
      rebarDiameter: "mm",
      displacement: "mm",
    },
    inputWork: {
      length: "cm",
      section: "cm",
      force: "kN",
      pressure: "kPa",
      unitWeight: "kN/m³",
    },
    drawing: {
      planLength: "cm",
      sectionLabel: "cm",
      elevation: "m",
    },
    report: {
      length: "m",
      force: "kN",
      moment: "kN·m",
      pressure: "kPa",
      unitWeight: "kN/m³",
    },
  };
}

interface UnitDescriptor {
  readonly dimension: QuantityDimension;
  readonly toCanonicalFactor: number;
  readonly labelTr: string;
}

const UNIT_REGISTRY: Record<UnitSymbol, UnitDescriptor> = {
  // Uzunluk -> kanonik m
  m: { dimension: "length", toCanonicalFactor: 1, labelTr: "metre" },
  cm: { dimension: "length", toCanonicalFactor: 0.01, labelTr: "santimetre" },
  mm: { dimension: "length", toCanonicalFactor: 0.001, labelTr: "milimetre" },
  // Kuvvet -> kanonik kN
  kN: { dimension: "force", toCanonicalFactor: 1, labelTr: "kilonewton" },
  tf: { dimension: "force", toCanonicalFactor: EXACT_TF_TO_KN, labelTr: "ton-kuvvet" },
  N: { dimension: "force", toCanonicalFactor: 0.001, labelTr: "newton" },
  // Kütle -> kanonik t
  t: { dimension: "mass", toCanonicalFactor: 1, labelTr: "ton" },
  kg: { dimension: "mass", toCanonicalFactor: 0.001, labelTr: "kilogram" },
  // Gerilme / Basınç -> kanonik kPa (= kN/m²)
  kPa: { dimension: "pressure", toCanonicalFactor: 1, labelTr: "kilopaskal" },
  "kN/m²": { dimension: "pressure", toCanonicalFactor: 1, labelTr: "kN/m²" },
  "tf/m²": { dimension: "pressure", toCanonicalFactor: EXACT_TF_TO_KN, labelTr: "tf/m²" },
  MPa: { dimension: "pressure", toCanonicalFactor: 1000, labelTr: "megapaskal" },
  // Birim hacim ağırlığı -> kanonik kN/m³
  "kN/m³": { dimension: "unitWeight", toCanonicalFactor: 1, labelTr: "kN/m³" },
  "tf/m³": { dimension: "unitWeight", toCanonicalFactor: EXACT_TF_TO_KN, labelTr: "tf/m³" },
  // Çizgisel yük -> kanonik kN/m
  "kN/m": { dimension: "lineLoad", toCanonicalFactor: 1, labelTr: "kN/m" },
  "tf/m": { dimension: "lineLoad", toCanonicalFactor: EXACT_TF_TO_KN, labelTr: "tf/m" },
  // Moment -> kanonik kN·m
  "kN·m": { dimension: "moment", toCanonicalFactor: 1, labelTr: "kN·m" },
  "tf·m": { dimension: "moment", toCanonicalFactor: EXACT_TF_TO_KN, labelTr: "tf·m" },
  // Açı -> kanonik rad
  rad: { dimension: "angle", toCanonicalFactor: 1, labelTr: "radyan" },
  deg: { dimension: "angle", toCanonicalFactor: Math.PI / 180, labelTr: "derece" },
  // Boyutsuz
  "": { dimension: "dimensionless", toCanonicalFactor: 1, labelTr: "boyutsuz" },
  "%": { dimension: "dimensionless", toCanonicalFactor: 0.01, labelTr: "yüzde" },
};

function getUnitDescriptor(unit: UnitSymbol): UnitDescriptor {
  const descriptor = UNIT_REGISTRY[unit];
  if (!descriptor) {
    throw new Error(`Desteklenmeyen birim sembolü: ${String(unit)}.`);
  }
  return descriptor;
}

function assertFiniteNumber(value: number, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label}: sonlu bir sayı bekleniyor.`);
  }
}

export function getUnitDimension(unit: UnitSymbol): QuantityDimension {
  return getUnitDescriptor(unit).dimension;
}

export function toCanonicalSI(value: number, unit: UnitSymbol): number {
  assertFiniteNumber(value, `Birim dönüşümü (${unit})`);
  const descriptor = getUnitDescriptor(unit);
  return descriptor.toCanonicalFactor === 1 ? value : value * descriptor.toCanonicalFactor;
}

export function fromCanonicalSI(canonicalValue: number, unit: UnitSymbol): number {
  assertFiniteNumber(canonicalValue, `Kanonik SI değeri (${unit})`);
  const descriptor = getUnitDescriptor(unit);
  return descriptor.toCanonicalFactor === 1 ? canonicalValue : canonicalValue / descriptor.toCanonicalFactor;
}

export function convertUnit(value: number, fromUnit: UnitSymbol, toUnit: UnitSymbol): number {
  assertFiniteNumber(value, `Birim dönüşümü (${fromUnit} -> ${toUnit})`);
  const fromDesc = getUnitDescriptor(fromUnit);
  const toDesc = getUnitDescriptor(toUnit);
  if (fromDesc.dimension !== toDesc.dimension) {
    throw new Error(
      `Boyut uyumsuz birim dönüşümü: ${fromUnit} (${fromDesc.dimension}) -> ${toUnit} (${toDesc.dimension}).`,
    );
  }
  if (fromUnit === toUnit) {
    return value;
  }
  return fromCanonicalSI(toCanonicalSI(value, fromUnit), toUnit);
}

export function formatForDisplay(canonicalSI: number, displayUnit: UnitSymbol, decimals: number): string {
  assertFiniteNumber(canonicalSI, "Görüntüleme değeri");
  const safeDecimals = Math.max(0, Math.min(12, Math.trunc(decimals)));
  const inDisplay = fromCanonicalSI(canonicalSI, displayUnit);
  const normalized = Object.is(inDisplay, -0) ? 0 : inDisplay;
  return normalized.toFixed(safeDecimals).replace(".", ",");
}

export function parseLocalizedNumber(rawText: string): number | null {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return null;
  }
  // Türkçe ondalık virgül desteği; yalnızca sayısal karakter, işaret ve tek ayırıcı kabul edilir.
  const normalized = trimmed.replace(/\s+/g, "").replace(",", ".");
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export interface QuantityFieldState {
  readonly fieldId: string;
  readonly dimension: QuantityDimension;
  readonly layer: UnitLayer;
  readonly displayUnit: UnitSymbol;
  readonly decimals: number;
  readonly rawText: string;
  readonly parsedQuantity: number | null;
  readonly canonicalSI: number | null;
  readonly dirty: boolean;
  readonly validationError: string | null;
  readonly originalFact: Fact<number>;
}

export interface CreateQuantityFieldInput {
  fieldId: string;
  dimension: QuantityDimension;
  layer: UnitLayer;
  displayUnit: UnitSymbol;
  decimals: number;
  fact: Fact<number>;
}

function assertDimensionMatchesUnit(dimension: QuantityDimension, unit: UnitSymbol, fieldId: string): void {
  const unitDim = getUnitDimension(unit);
  if (unitDim !== dimension) {
    throw new Error(
      `Boyut uyumsuz birim dönüşümü (${fieldId}): alan boyutu "${dimension}", birim "${unit}" (${unitDim}).`,
    );
  }
}

export function createQuantityFieldState(input: CreateQuantityFieldInput): QuantityFieldState {
  assertDimensionMatchesUnit(input.dimension, input.displayUnit, input.fieldId);
  const originalFact: Fact<number> =
    input.fact.state === "known"
      ? {
          state: "known",
          value: input.fact.value,
          source: input.fact.source,
          decision: input.fact.decision,
          evidenceRefs: [...input.fact.evidenceRefs],
        }
      : {
          state: "unknown",
          value: null,
          source: input.fact.source,
          decision: "pending",
          evidenceRefs: [...input.fact.evidenceRefs],
        };

  if (originalFact.state === "unknown") {
    return {
      fieldId: input.fieldId,
      dimension: input.dimension,
      layer: input.layer,
      displayUnit: input.displayUnit,
      decimals: input.decimals,
      rawText: "",
      parsedQuantity: null,
      canonicalSI: null,
      dirty: false,
      validationError: null,
      originalFact,
    };
  }

  return {
    fieldId: input.fieldId,
    dimension: input.dimension,
    layer: input.layer,
    displayUnit: input.displayUnit,
    decimals: input.decimals,
    rawText: formatForDisplay(originalFact.value, input.displayUnit, input.decimals),
    parsedQuantity: fromCanonicalSI(originalFact.value, input.displayUnit),
    canonicalSI: originalFact.value,
    dirty: false,
    validationError: null,
    originalFact,
  };
}

export function switchQuantityFieldDisplayUnit(
  state: QuantityFieldState,
  nextDisplayUnit: UnitSymbol,
  nextDecimals: number = state.decimals,
): QuantityFieldState {
  assertDimensionMatchesUnit(state.dimension, nextDisplayUnit, state.fieldId);

  if (state.canonicalSI === null) {
    return {
      ...state,
      displayUnit: nextDisplayUnit,
      decimals: nextDecimals,
    };
  }

  // dirty === false iken canonicalSI ASLA yuvarlanmış metinden geri okunmaz; bit-özdeş kalır.
  return {
    ...state,
    displayUnit: nextDisplayUnit,
    decimals: nextDecimals,
    rawText: formatForDisplay(state.canonicalSI, nextDisplayUnit, nextDecimals),
    parsedQuantity: fromCanonicalSI(state.canonicalSI, nextDisplayUnit),
    canonicalSI: state.canonicalSI,
    dirty: state.dirty,
  };
}

export function editQuantityFieldRawText(state: QuantityFieldState, rawText: string): QuantityFieldState {
  const parsed = parseLocalizedNumber(rawText);
  if (parsed === null) {
    return {
      ...state,
      rawText,
      parsedQuantity: null,
      canonicalSI: null,
      dirty: true,
      validationError: rawText.trim()
        ? `Geçersiz nicelik metni (${state.fieldId}): "${rawText}".`
        : `Nicelik alanı boş bırakılamaz (${state.fieldId}).`,
    };
  }

  return {
    ...state,
    rawText,
    parsedQuantity: parsed,
    canonicalSI: toCanonicalSI(parsed, state.displayUnit),
    dirty: true,
    validationError: null,
  };
}

export function commitQuantityFieldState(state: QuantityFieldState, evidenceRef?: string): Fact<number> {
  // Kullanıcı alana dokunmadıysa ham kaynak, kanıt ve bit-özdeş değer birebir korunur.
  if (!state.dirty) {
    if (state.originalFact.state === "known") {
      return {
        state: "known",
        value: state.originalFact.value,
        source: state.originalFact.source,
        decision: state.originalFact.decision,
        evidenceRefs: [...state.originalFact.evidenceRefs],
      };
    }
    return {
      state: "unknown",
      value: null,
      source: state.originalFact.source,
      decision: "pending",
      evidenceRefs: [...state.originalFact.evidenceRefs],
    };
  }

  if (state.validationError !== null || state.canonicalSI === null || !Number.isFinite(state.canonicalSI)) {
    throw new Error(state.validationError ?? `Geçersiz nicelik alanı onaylanamaz (${state.fieldId}).`);
  }

  const committed: KnownFact<number> = {
    state: "known",
    value: state.canonicalSI,
    source: "user",
    decision: "accepted",
    evidenceRefs: evidenceRef ? [evidenceRef] : [],
  };
  return committed;
}
