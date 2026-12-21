import {
  canonicalJson,
  commitQuantityFieldState,
  createQuantityFieldState,
  editQuantityFieldRawText,
  knownFact,
  switchQuantityFieldDisplayUnit,
  unknownFact,
  type FourLayerUnitsV2,
  type QuantityDimension,
  type QuantityFieldState,
  type UnitLayer,
  type UnitSymbol,
} from "../../../lib/hsyncad/document-v2";

/**
 * Bildirimsel DialogSpec & FieldSpec Şema Motoru (KARAR-D07 / T3)
 *
 * - 4 birim katmanı (`design | inputWork | drawing | report`) desteği
 * - `QuantityInput`: `dirty === false` iken ham `canonicalSI` bit-özdeş korunur
 * - Çoklu seçim `Karışık Değer` (`mixed`): yalnız kullanıcının dokunduğu (`dirty`) alan yamaya girer
 * - Koşullu görünürlük (`visibleWhen`): kapandığında gizlenen alan taslağı anında temizlenir
 * - İç içe alt-diyalog yığını ve atomik `İptal` (ana İptal'de sıfır değişiklik)
 */

export type DialogScalarValue = string | number | boolean | null | ReadonlyArray<Record<string, unknown>>;
export type DialogRecordValues = Record<string, unknown>;

export type DialogFieldKind =
  | "text"
  | "quantity"
  | "number"
  | "select"
  | "radio"
  | "checkbox"
  | "table"
  | "infoBanner"
  | "childDialogTrigger";

export interface DialogSelectOption {
  readonly value: string;
  readonly label: string;
  readonly hint?: string;
}

export interface DialogTableColumnSpec {
  readonly key: string;
  readonly label: string;
  readonly widthPx?: number;
  readonly editable?: boolean;
  readonly cellType?: "text" | "number" | "boolean";
  readonly unitSuffix?: string;
}

export interface DialogFieldBaseSpec {
  readonly id: string;
  readonly label: string;
  readonly kind: DialogFieldKind;
  readonly controlId?: number;
  readonly section?: string;
  readonly description?: string;
  readonly readonly?: boolean;
  readonly fullWidth?: boolean;
  readonly visibleWhen?: (effectiveValues: DialogRecordValues) => boolean;
  readonly enabledWhen?: (effectiveValues: DialogRecordValues) => boolean;
}

export interface TextFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "text";
  readonly placeholder?: string;
  readonly maxLength?: number;
}

export interface NumberFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "number";
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unitSuffix?: string;
}

export interface QuantityFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "quantity";
  readonly dimension: QuantityDimension;
  readonly unitLayer: UnitLayer;
  readonly resolveDisplayUnit: (units: FourLayerUnitsV2) => UnitSymbol;
  readonly decimals?: number;
  readonly minSI?: number;
  readonly maxSI?: number;
}

export interface SelectFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "select";
  readonly options: readonly DialogSelectOption[];
}

export interface RadioFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "radio";
  readonly options: readonly DialogSelectOption[];
  readonly orientation?: "horizontal" | "vertical";
}

export interface CheckboxFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "checkbox";
}

export interface TableFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "table";
  readonly columns: readonly DialogTableColumnSpec[];
  readonly emptyMessage?: string;
}

export interface InfoBannerFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "infoBanner";
  readonly tone: "info" | "warning" | "accent";
  readonly message: string;
  readonly dynamicMessage?: (effectiveValues: DialogRecordValues) => string;
}

export interface ChildDialogTriggerFieldSpec extends DialogFieldBaseSpec {
  readonly kind: "childDialogTrigger";
  readonly buttonLabel: string;
  readonly childDialogId: string;
}

export type FieldSpec =
  | TextFieldSpec
  | NumberFieldSpec
  | QuantityFieldSpec
  | SelectFieldSpec
  | RadioFieldSpec
  | CheckboxFieldSpec
  | TableFieldSpec
  | InfoBannerFieldSpec
  | ChildDialogTriggerFieldSpec;

export interface DialogTabSpec {
  readonly id: string;
  readonly label: string;
  readonly fields: readonly FieldSpec[];
  readonly visibleWhen?: (effectiveValues: DialogRecordValues) => boolean;
  readonly badge?: string;
}

export interface DialogSpec {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly tabs: readonly DialogTabSpec[];
  readonly childDialogs?: Readonly<Record<string, DialogSpec>>;
  readonly supportsFavorites?: boolean;
  readonly defaultSize?: "sm" | "md" | "lg" | "xl";
}

export type FieldMultiState =
  | { readonly state: "uniform"; readonly value: unknown }
  | { readonly state: "mixed"; readonly distinctCount: number };

export interface ChildDialogCommitRecord {
  readonly childDialogId: string;
  readonly patch: DialogRecordValues;
}

export interface DialogSessionState {
  readonly spec: DialogSpec;
  readonly units: FourLayerUnitsV2;
  readonly selectionCount: number;
  readonly activeTabId: string;
  readonly fieldStates: Readonly<Record<string, FieldMultiState>>;
  readonly quantityFields: Readonly<Record<string, QuantityFieldState>>;
  readonly draftValues: Readonly<DialogRecordValues>;
  readonly dirtyFieldIds: ReadonlySet<string>;
  readonly activeChild: DialogSessionState | null;
  readonly pendingChildCommits: readonly ChildDialogCommitRecord[];
  readonly cancelled: boolean;
}

export interface CompiledDialogPatchResult {
  readonly valid: boolean;
  readonly patch: DialogRecordValues;
  readonly errors: Readonly<Record<string, string>>;
  readonly childCommits: readonly ChildDialogCommitRecord[];
}

export function getAllDialogFields(spec: DialogSpec): readonly FieldSpec[] {
  const fields: FieldSpec[] = [];
  for (const tab of spec.tabs) {
    for (const field of tab.fields) {
      fields.push(field);
    }
  }
  return fields;
}

export function findFieldSpec(spec: DialogSpec, fieldId: string): FieldSpec | null {
  for (const tab of spec.tabs) {
    for (const field of tab.fields) {
      if (field.id === fieldId) {
        return field;
      }
    }
  }
  return null;
}

function inspectFieldAcrossRecords(
  records: readonly DialogRecordValues[],
  fieldId: string,
): FieldMultiState {
  if (records.length === 0) {
    return { state: "uniform", value: undefined };
  }
  const seen = new Set<string>();
  for (const rec of records) {
    seen.add(canonicalJson(rec[fieldId]));
  }
  if (seen.size <= 1) {
    return { state: "uniform", value: records[0]![fieldId] };
  }
  return { state: "mixed", distinctCount: seen.size };
}

export function getEffectiveDialogValues(session: DialogSessionState): DialogRecordValues {
  const effective: DialogRecordValues = {};
  for (const [fieldId, st] of Object.entries(session.fieldStates)) {
    if (st.state === "uniform") {
      effective[fieldId] = st.value;
    }
  }
  for (const fieldId of session.dirtyFieldIds) {
    if (fieldId in session.quantityFields) {
      effective[fieldId] = session.quantityFields[fieldId]!.canonicalSI;
    } else if (fieldId in session.draftValues) {
      effective[fieldId] = session.draftValues[fieldId];
    }
  }
  return effective;
}

export function isTabVisibleInSession(session: DialogSessionState, tabId: string): boolean {
  const tab = session.spec.tabs.find((t) => t.id === tabId);
  if (!tab) {
    return false;
  }
  if (!tab.visibleWhen) {
    return true;
  }
  return tab.visibleWhen(getEffectiveDialogValues(session));
}

export function isFieldVisibleInSession(session: DialogSessionState, fieldId: string): boolean {
  for (const tab of session.spec.tabs) {
    const field = tab.fields.find((f) => f.id === fieldId);
    if (!field) {
      continue;
    }
    const effective = getEffectiveDialogValues(session);
    if (tab.visibleWhen && !tab.visibleWhen(effective)) {
      return false;
    }
    if (field.visibleWhen && !field.visibleWhen(effective)) {
      return false;
    }
    return true;
  }
  return false;
}

export function isFieldEnabledInSession(session: DialogSessionState, fieldId: string): boolean {
  const field = findFieldSpec(session.spec, fieldId);
  if (!field) {
    return false;
  }
  if (field.readonly) {
    return false;
  }
  if (!field.enabledWhen) {
    return true;
  }
  return field.enabledWhen(getEffectiveDialogValues(session));
}

function buildInitialQuantityState(
  field: QuantityFieldSpec,
  multiState: FieldMultiState,
  units: FourLayerUnitsV2,
): QuantityFieldState {
  const displayUnit = field.resolveDisplayUnit(units);
  const decimals = field.decimals ?? 2;
  if (multiState.state === "uniform" && typeof multiState.value === "number" && Number.isFinite(multiState.value)) {
    return createQuantityFieldState({
      fieldId: field.id,
      dimension: field.dimension,
      layer: field.unitLayer,
      displayUnit,
      decimals,
      fact: knownFact(multiState.value, "document", "accepted"),
    });
  }
  return createQuantityFieldState({
    fieldId: field.id,
    dimension: field.dimension,
    layer: field.unitLayer,
    displayUnit,
    decimals,
    fact: unknownFact<number>("document"),
  });
}

function pruneHiddenFieldDrafts(session: DialogSessionState): DialogSessionState {
  let changed = false;
  const nextDirty = new Set(session.dirtyFieldIds);
  const nextDraftValues: DialogRecordValues = { ...session.draftValues };
  const nextQuantityFields: Record<string, QuantityFieldState> = { ...session.quantityFields };

  // Yakınsayana kadar (zincirli visibleWhen durumları için) temizle
  let guard = 0;
  while (guard < 8) {
    guard++;
    const currentSnapshot: DialogSessionState = {
      ...session,
      dirtyFieldIds: nextDirty,
      draftValues: nextDraftValues,
      quantityFields: nextQuantityFields,
    };
    let passChanged = false;
    for (const field of getAllDialogFields(session.spec)) {
      if (!nextDirty.has(field.id)) {
        continue;
      }
      if (!isFieldVisibleInSession(currentSnapshot, field.id)) {
        nextDirty.delete(field.id);
        delete nextDraftValues[field.id];
        if (field.kind === "quantity") {
          const initialMulti = session.fieldStates[field.id] ?? { state: "uniform", value: undefined };
          nextQuantityFields[field.id] = buildInitialQuantityState(field, initialMulti, session.units);
        }
        passChanged = true;
        changed = true;
      }
    }
    if (!passChanged) {
      break;
    }
  }

  if (!changed) {
    return session;
  }

  return {
    ...session,
    dirtyFieldIds: nextDirty,
    draftValues: nextDraftValues,
    quantityFields: nextQuantityFields,
  };
}

export function createDialogSession(
  spec: DialogSpec,
  records: readonly DialogRecordValues[],
  units: FourLayerUnitsV2,
): DialogSessionState {
  const fieldStates: Record<string, FieldMultiState> = {};
  const quantityFields: Record<string, QuantityFieldState> = {};

  for (const field of getAllDialogFields(spec)) {
    if (field.kind === "infoBanner" || field.kind === "childDialogTrigger") {
      continue;
    }
    const multi = inspectFieldAcrossRecords(records, field.id);
    fieldStates[field.id] = multi;
    if (field.kind === "quantity") {
      quantityFields[field.id] = buildInitialQuantityState(field, multi, units);
    }
  }

  return {
    spec,
    units: structuredClone(units),
    selectionCount: records.length,
    activeTabId: spec.tabs[0]?.id ?? "",
    fieldStates,
    quantityFields,
    draftValues: {},
    dirtyFieldIds: new Set<string>(),
    activeChild: null,
    pendingChildCommits: [],
    cancelled: false,
  };
}

export function selectDialogTab(session: DialogSessionState, tabId: string): DialogSessionState {
  if (!isTabVisibleInSession(session, tabId)) {
    return session;
  }
  return {
    ...session,
    activeTabId: tabId,
  };
}

export function updateDialogField(
  session: DialogSessionState,
  fieldId: string,
  nextValue: unknown,
): DialogSessionState {
  if (session.activeChild) {
    return {
      ...session,
      activeChild: updateDialogField(session.activeChild, fieldId, nextValue),
    };
  }
  const field = findFieldSpec(session.spec, fieldId);
  if (!field || field.kind === "infoBanner" || field.kind === "childDialogTrigger") {
    return session;
  }
  const nextDirty = new Set(session.dirtyFieldIds);
  nextDirty.add(fieldId);
  const nextDraftValues: DialogRecordValues = {
    ...session.draftValues,
    [fieldId]: nextValue,
  };

  return pruneHiddenFieldDrafts({
    ...session,
    dirtyFieldIds: nextDirty,
    draftValues: nextDraftValues,
  });
}

export function editDialogQuantityText(
  session: DialogSessionState,
  fieldId: string,
  rawText: string,
): DialogSessionState {
  if (session.activeChild) {
    return {
      ...session,
      activeChild: editDialogQuantityText(session.activeChild, fieldId, rawText),
    };
  }
  const currentQty = session.quantityFields[fieldId];
  if (!currentQty) {
    return session;
  }
  const edited = editQuantityFieldRawText(currentQty, rawText);
  const nextDirty = new Set(session.dirtyFieldIds);
  nextDirty.add(fieldId);

  return pruneHiddenFieldDrafts({
    ...session,
    dirtyFieldIds: nextDirty,
    quantityFields: {
      ...session.quantityFields,
      [fieldId]: edited,
    },
  });
}

/**
 * 4 birim katmanından biri değiştiğinde tüm `QuantityInput` alanlarının gösterim birimini
 * günceller; `dirty === false` alanların ham `canonicalSI` değeri bit-özdeş korunur.
 */
export function switchDialogUnits(
  session: DialogSessionState,
  nextUnits: FourLayerUnitsV2,
): DialogSessionState {
  const nextQuantityFields: Record<string, QuantityFieldState> = {};
  for (const field of getAllDialogFields(session.spec)) {
    if (field.kind !== "quantity") {
      continue;
    }
    const existing = session.quantityFields[field.id];
    if (!existing) {
      continue;
    }
    const nextDisplayUnit = field.resolveDisplayUnit(nextUnits);
    nextQuantityFields[field.id] = switchQuantityFieldDisplayUnit(
      existing,
      nextDisplayUnit,
      field.decimals ?? existing.decimals,
    );
  }
  return {
    ...session,
    units: structuredClone(nextUnits),
    quantityFields: nextQuantityFields,
    activeChild: session.activeChild ? switchDialogUnits(session.activeChild, nextUnits) : null,
  };
}

export function openChildDialogSession(
  session: DialogSessionState,
  childDialogId: string,
  childRecords: readonly DialogRecordValues[],
): DialogSessionState {
  const childSpec = session.spec.childDialogs?.[childDialogId];
  if (!childSpec) {
    throw new Error(`Alt diyalog şeması bulunamadı: "${childDialogId}".`);
  }
  return {
    ...session,
    activeChild: createDialogSession(childSpec, childRecords, session.units),
  };
}

export function commitChildDialogSession(session: DialogSessionState): DialogSessionState {
  if (!session.activeChild) {
    throw new Error("Onaylanacak açık alt diyalog oturumu yok.");
  }
  const compiled = compileDialogCommitPatch(session.activeChild);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Alt diyalog doğrulama hatası.";
    throw new Error(firstErr);
  }
  const childId = session.activeChild.spec.id;
  return {
    ...session,
    activeChild: null,
    pendingChildCommits: [
      ...session.pendingChildCommits,
      { childDialogId: childId, patch: compiled.patch },
    ],
  };
}

export function cancelChildDialogSession(session: DialogSessionState): DialogSessionState {
  if (!session.activeChild) {
    return session;
  }
  return {
    ...session,
    activeChild: null,
  };
}

/**
 * Ana diyalog İptal: tüm taslak, kirli alan ve bekleyen alt-diyalog onaylarını atomik olarak atar.
 */
export function cancelDialogSession(session: DialogSessionState): DialogSessionState {
  return {
    ...session,
    draftValues: {},
    dirtyFieldIds: new Set<string>(),
    activeChild: null,
    pendingChildCommits: [],
    cancelled: true,
  };
}

export function compileDialogCommitPatch(session: DialogSessionState): CompiledDialogPatchResult {
  const pruned = pruneHiddenFieldDrafts(session);
  const patch: DialogRecordValues = {};
  const errors: Record<string, string> = {};

  for (const field of getAllDialogFields(pruned.spec)) {
    if (!pruned.dirtyFieldIds.has(field.id)) {
      continue;
    }
    if (!isFieldVisibleInSession(pruned, field.id)) {
      continue;
    }

    if (field.kind === "quantity") {
      const qtyState = pruned.quantityFields[field.id];
      if (!qtyState || !qtyState.dirty) {
        continue;
      }
      if (qtyState.validationError !== null || qtyState.canonicalSI === null) {
        errors[field.id] =
          qtyState.validationError ?? `Geçersiz nicelik değeri: ${field.label}.`;
        continue;
      }
      if (field.minSI !== undefined && qtyState.canonicalSI < field.minSI) {
        errors[field.id] = `${field.label} en az ${field.minSI} SI olmalıdır.`;
        continue;
      }
      if (field.maxSI !== undefined && qtyState.canonicalSI > field.maxSI) {
        errors[field.id] = `${field.label} en fazla ${field.maxSI} SI olabilir.`;
        continue;
      }
      const committed = commitQuantityFieldState(qtyState, `dialog:${pruned.spec.id}`);
      if (committed.state === "known") {
        patch[field.id] = committed.value;
      }
      continue;
    }

    if (field.kind === "number") {
      const val = pruned.draftValues[field.id];
      const num = typeof val === "number" ? val : Number(val);
      if (!Number.isFinite(num)) {
        errors[field.id] = `${field.label} geçerli bir sayı olmalıdır.`;
        continue;
      }
      if (field.min !== undefined && num < field.min) {
        errors[field.id] = `${field.label} en az ${field.min} olmalıdır.`;
        continue;
      }
      if (field.max !== undefined && num > field.max) {
        errors[field.id] = `${field.label} en fazla ${field.max} olabilir.`;
        continue;
      }
      patch[field.id] = num;
      continue;
    }

    patch[field.id] = pruned.draftValues[field.id];
  }

  return {
    valid: Object.keys(errors).length === 0,
    patch,
    errors,
    childCommits: pruned.pendingChildCommits,
  };
}
