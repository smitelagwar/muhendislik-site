"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { FourLayerUnitsV2 } from "../../../lib/hsyncad/document-v2";
import {
  cancelChildDialogSession,
  cancelDialogSession,
  commitChildDialogSession,
  compileDialogCommitPatch,
  createDialogSession,
  editDialogQuantityText,
  getEffectiveDialogValues,
  isFieldEnabledInSession,
  isFieldVisibleInSession,
  isTabVisibleInSession,
  openChildDialogSession,
  selectDialogTab,
  switchDialogUnits,
  updateDialogField,
  type CompiledDialogPatchResult,
  type DialogRecordValues,
  type DialogSessionState,
  type DialogSpec,
  type FieldSpec,
} from "./dialog-spec";
import styles from "./dialog-engine.module.css";

export interface DialogEngineProps {
  spec: DialogSpec;
  records: readonly DialogRecordValues[];
  units: FourLayerUnitsV2;
  theme?: "light" | "dark";
  initialChildRecords?: Readonly<Record<string, readonly DialogRecordValues[]>>;
  footerExtra?: React.ReactNode;
  onCommit: (result: CompiledDialogPatchResult) => void;
  onCancel: () => void;
}

function getSizeClass(size: DialogSpec["defaultSize"]): string {
  switch (size) {
    case "sm":
      return styles.sizeSm ?? "";
    case "md":
      return styles.sizeMd ?? "";
    case "xl":
      return styles.sizeXl ?? "";
    case "lg":
    default:
      return styles.sizeLg ?? "";
  }
}

interface DialogSurfaceProps {
  session: DialogSessionState;
  isChild: boolean;
  theme?: "light" | "dark";
  validationErrors: Readonly<Record<string, string>>;
  footerExtra?: React.ReactNode;
  onSelectTab: (tabId: string) => void;
  onUpdateField: (fieldId: string, value: unknown) => void;
  onEditQuantity: (fieldId: string, rawText: string) => void;
  onOpenChild: (childDialogId: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

function DialogSurface({
  session,
  isChild,
  theme,
  validationErrors,
  footerExtra,
  onSelectTab,
  onUpdateField,
  onEditQuantity,
  onOpenChild,
  onConfirm,
  onCancel,
}: DialogSurfaceProps): React.ReactElement {
  const effectiveValues = useMemo(() => getEffectiveDialogValues(session), [session]);
  const visibleTabs = useMemo(
    () => session.spec.tabs.filter((t) => isTabVisibleInSession(session, t.id)),
    [session],
  );
  const activeTab =
    visibleTabs.find((t) => t.id === session.activeTabId) ?? visibleTabs[0] ?? null;
  const hasMultipleTabs = visibleTabs.length > 1;

  const renderField = (field: FieldSpec): React.ReactNode => {
    if (!isFieldVisibleInSession(session, field.id)) {
      return null;
    }
    const enabled = isFieldEnabledInSession(session, field.id);
    const multiState = session.fieldStates[field.id];
    const isDirty = session.dirtyFieldIds.has(field.id);
    const isMixed = !isDirty && multiState?.state === "mixed";
    const fieldError = validationErrors[field.id] ?? session.quantityFields[field.id]?.validationError ?? null;
    const currentValue = effectiveValues[field.id];

    const wrapperClass = `${styles.fieldCard} ${field.fullWidth || field.kind === "table" || field.kind === "infoBanner" ? styles.fieldFull : ""}`;

    if (field.kind === "infoBanner") {
      const text = field.dynamicMessage ? field.dynamicMessage(effectiveValues) : field.message;
      const toneClass =
        field.tone === "warning"
          ? styles.bannerWarning
          : field.tone === "accent"
            ? styles.bannerAccent
            : "";
      return (
        <div key={field.id} className={wrapperClass}>
          <div className={`${styles.infoBanner} ${toneClass}`} role="status">
            <strong>{field.label}:</strong> {text}
          </div>
        </div>
      );
    }

    if (field.kind === "childDialogTrigger") {
      return (
        <div key={field.id} className={wrapperClass}>
          <button
            type="button"
            className={styles.secondaryBtn}
            disabled={!enabled}
            onClick={() => onOpenChild(field.childDialogId)}
          >
            {field.buttonLabel}
          </button>
        </div>
      );
    }

    if (field.kind === "checkbox") {
      const checked = Boolean(currentValue);
      return (
        <div key={field.id} className={wrapperClass}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={checked}
              disabled={!enabled}
              onChange={(e) => onUpdateField(field.id, e.target.checked)}
            />
            <span>{field.label}</span>
            {isMixed ? <span className={styles.mixedBadge}>Karışık Değer</span> : null}
            {isDirty ? <span className={styles.dirtyDot} title="Değiştirildi" /> : null}
          </label>
          {field.description ? <span className={styles.fieldHint}>{field.description}</span> : null}
        </div>
      );
    }

    if (field.kind === "quantity") {
      const qtyState = session.quantityFields[field.id];
      const rawText = isMixed ? "" : (qtyState?.rawText ?? "");
      const displayUnit = qtyState?.displayUnit ?? field.resolveDisplayUnit(session.units);

      return (
        <div key={field.id} className={wrapperClass}>
          <div className={styles.fieldLabelRow}>
            <label htmlFor={`dlg-${session.spec.id}-${field.id}`} className={styles.fieldLabel}>
              {field.label}
            </label>
            <div>
              {isMixed ? <span className={styles.mixedBadge}>Karışık Değer</span> : null}
              {isDirty ? <span className={styles.dirtyDot} title="Değiştirildi" /> : null}
            </div>
          </div>
          <div className={styles.inputWrap}>
            <input
              id={`dlg-${session.spec.id}-${field.id}`}
              type="text"
              inputMode="decimal"
              className={`${styles.textInput} ${styles.monoInput}`}
              value={rawText}
              placeholder={isMixed ? "Karışık Değer" : undefined}
              disabled={!enabled}
              onChange={(e) => onEditQuantity(field.id, e.target.value)}
            />
            {displayUnit ? <span className={styles.unitTag}>{displayUnit}</span> : null}
          </div>
          {fieldError ? <span className={styles.fieldError}>{fieldError}</span> : null}
          {field.description ? <span className={styles.fieldHint}>{field.description}</span> : null}
        </div>
      );
    }

    if (field.kind === "number") {
      const strVal =
        isMixed || currentValue === undefined || currentValue === null ? "" : String(currentValue);
      return (
        <div key={field.id} className={wrapperClass}>
          <div className={styles.fieldLabelRow}>
            <label htmlFor={`dlg-${session.spec.id}-${field.id}`} className={styles.fieldLabel}>
              {field.label}
            </label>
            {isMixed ? <span className={styles.mixedBadge}>Karışık Değer</span> : null}
          </div>
          <div className={styles.inputWrap}>
            <input
              id={`dlg-${session.spec.id}-${field.id}`}
              type="number"
              className={`${styles.textInput} ${styles.monoInput}`}
              value={strVal}
              min={field.min}
              max={field.max}
              step={field.step ?? "any"}
              placeholder={isMixed ? "Karışık Değer" : undefined}
              disabled={!enabled}
              onChange={(e) => onUpdateField(field.id, Number(e.target.value))}
            />
            {field.unitSuffix ? <span className={styles.unitTag}>{field.unitSuffix}</span> : null}
          </div>
          {fieldError ? <span className={styles.fieldError}>{fieldError}</span> : null}
        </div>
      );
    }

    if (field.kind === "select") {
      const strVal = isMixed || currentValue === undefined || currentValue === null ? "" : String(currentValue);
      return (
        <div key={field.id} className={wrapperClass}>
          <div className={styles.fieldLabelRow}>
            <label htmlFor={`dlg-${session.spec.id}-${field.id}`} className={styles.fieldLabel}>
              {field.label}
            </label>
            {isMixed ? <span className={styles.mixedBadge}>Karışık Değer</span> : null}
          </div>
          <select
            id={`dlg-${session.spec.id}-${field.id}`}
            className={styles.selectInput}
            value={strVal}
            disabled={!enabled}
            onChange={(e) => onUpdateField(field.id, e.target.value)}
          >
            {isMixed ? <option value="">— Karışık Değer —</option> : null}
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {field.description ? <span className={styles.fieldHint}>{field.description}</span> : null}
        </div>
      );
    }

    if (field.kind === "radio") {
      const strVal = isMixed || currentValue === undefined || currentValue === null ? "" : String(currentValue);
      return (
        <div key={field.id} className={wrapperClass}>
          <div className={styles.fieldLabelRow}>
            <span className={styles.fieldLabel}>{field.label}</span>
            {isMixed ? <span className={styles.mixedBadge}>Karışık Değer</span> : null}
          </div>
          <div
            className={`${styles.radioGroup} ${field.orientation === "vertical" ? styles.radioVertical : ""}`}
            role="radiogroup"
            aria-label={field.label}
          >
            {field.options.map((opt) => (
              <label key={opt.value} className={styles.radioOption}>
                <input
                  type="radio"
                  name={`dlg-${session.spec.id}-${field.id}`}
                  value={opt.value}
                  checked={strVal === opt.value}
                  disabled={!enabled}
                  onChange={() => onUpdateField(field.id, opt.value)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
          {field.description ? <span className={styles.fieldHint}>{field.description}</span> : null}
        </div>
      );
    }

    if (field.kind === "table") {
      const rows = Array.isArray(currentValue)
        ? (currentValue as ReadonlyArray<Record<string, unknown>>)
        : [];
      return (
        <div key={field.id} className={wrapperClass}>
          <div className={styles.fieldLabelRow}>
            <span className={styles.fieldLabel}>{field.label}</span>
          </div>
          <div className={styles.dataTableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  {field.columns.map((col) => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={field.columns.length} className={styles.fieldHint}>
                      {field.emptyMessage ?? "Kayıt bulunmuyor."}
                    </td>
                  </tr>
                ) : (
                  rows.map((row, rIdx) => (
                    <tr key={String(row.id ?? rIdx)}>
                      {field.columns.map((col) => {
                        const cellVal = row[col.key];
                        if (col.cellType === "boolean") {
                          return <td key={col.key}>{cellVal ? "Evet" : "Hayır"}</td>;
                        }
                        return (
                          <td key={col.key}>
                            {cellVal === undefined || cellVal === null ? "—" : String(cellVal)}
                            {col.unitSuffix && cellVal !== undefined && cellVal !== ""
                              ? ` ${col.unitSuffix}`
                              : ""}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // Varsayılan text alanı
    const textVal = isMixed || currentValue === undefined || currentValue === null ? "" : String(currentValue);
    return (
      <div key={field.id} className={wrapperClass}>
        <div className={styles.fieldLabelRow}>
          <label htmlFor={`dlg-${session.spec.id}-${field.id}`} className={styles.fieldLabel}>
            {field.label}
          </label>
          {isMixed ? <span className={styles.mixedBadge}>Karışık Değer</span> : null}
        </div>
        <input
          id={`dlg-${session.spec.id}-${field.id}`}
          type="text"
          className={styles.textInput}
          value={textVal}
          maxLength={field.maxLength}
          placeholder={isMixed ? "Karışık Değer" : field.placeholder}
          disabled={!enabled}
          onChange={(e) => onUpdateField(field.id, e.target.value)}
        />
        {fieldError ? <span className={styles.fieldError}>{fieldError}</span> : null}
      </div>
    );
  };

  return (
    <div
      className={`${styles.backdrop} ${isChild ? styles.childBackdrop : ""}`}
      data-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-label={session.spec.title}
    >
      <div className={`${styles.dialog} ${getSizeClass(session.spec.defaultSize)}`}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <h2 className={styles.title}>{session.spec.title}</h2>
            {session.spec.subtitle ? <p className={styles.subtitle}>{session.spec.subtitle}</p> : null}
          </div>
          <div className={styles.headerMeta}>
            {session.selectionCount > 1 ? (
              <span className={styles.selectionBadge}>
                {session.selectionCount} eleman seçili (Çoklu Seçim)
              </span>
            ) : null}
            <button
              type="button"
              className={styles.closeBtn}
              aria-label="Kapat"
              onClick={onCancel}
            >
              ×
            </button>
          </div>
        </header>

        <div className={hasMultipleTabs ? styles.bodySplit : styles.bodySingle}>
          {hasMultipleTabs ? (
            <nav className={styles.tabSidebar} role="tablist" aria-label="Diyalog sekmeleri">
              {visibleTabs.map((tab, idx) => {
                const isActive = activeTab?.id === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles.tabButton} ${isActive ? styles.tabButtonActive : ""}`}
                    onClick={() => onSelectTab(tab.id)}
                  >
                    <span>{tab.label}</span>
                    <span className={styles.tabIndex}>{String(idx + 1).padStart(2, "0")}</span>
                  </button>
                );
              })}
            </nav>
          ) : null}

          <section className={styles.tabContent} role="tabpanel" aria-label={activeTab?.label ?? session.spec.title}>
            <div className={styles.fieldGrid}>
              {activeTab?.fields.map((field) => renderField(field))}
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerLeft}>
            {session.spec.supportsFavorites ? (
              <button type="button" className={styles.secondaryBtn} disabled title="Sık kullanılan şablonlar">
                Sık kullanılanlar...
              </button>
            ) : null}
            {footerExtra}
          </div>
          <div className={styles.footerRight}>
            <button type="button" className={styles.secondaryBtn} onClick={onCancel}>
              İptal
            </button>
            <button type="button" className={styles.primaryBtn} onClick={onConfirm}>
              Tamam
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function DialogEngine({
  spec,
  records,
  units,
  theme,
  initialChildRecords,
  footerExtra,
  onCommit,
  onCancel,
}: DialogEngineProps): React.ReactElement {
  const [session, setSession] = useState<DialogSessionState>(() =>
    createDialogSession(spec, records, units),
  );
  const [validationErrors, setValidationErrors] = useState<Readonly<Record<string, string>>>({});
  const [childErrors, setChildErrors] = useState<Readonly<Record<string, string>>>({});

  useEffect(() => {
    setSession((prev) => switchDialogUnits(prev, units));
  }, [units]);

  const handleRootCancel = useCallback(() => {
    setSession((prev) => cancelDialogSession(prev));
    onCancel();
  }, [onCancel]);

  const handleRootConfirm = useCallback(() => {
    const compiled = compileDialogCommitPatch(session);
    if (!compiled.valid) {
      setValidationErrors(compiled.errors);
      return;
    }
    setValidationErrors({});
    onCommit(compiled);
  }, [session, onCommit]);

  const handleChildConfirm = useCallback(() => {
    if (!session.activeChild) {
      return;
    }
    const compiled = compileDialogCommitPatch(session.activeChild);
    if (!compiled.valid) {
      setChildErrors(compiled.errors);
      return;
    }
    setChildErrors({});
    setSession((prev) => commitChildDialogSession(prev));
  }, [session.activeChild]);

  const handleChildCancel = useCallback(() => {
    setChildErrors({});
    setSession((prev) => cancelChildDialogSession(prev));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (session.activeChild) {
          handleChildCancel();
        } else {
          handleRootCancel();
        }
      } else if (event.key === "Enter" && !event.shiftKey) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName.toLowerCase() ?? "";
        if (tag === "textarea" || tag === "button" || tag === "select") {
          return;
        }
        event.preventDefault();
        if (session.activeChild) {
          handleChildConfirm();
        } else {
          handleRootConfirm();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [session.activeChild, handleChildCancel, handleChildConfirm, handleRootCancel, handleRootConfirm]);

  return (
    <>
      <DialogSurface
        session={session}
        isChild={false}
        theme={theme}
        validationErrors={validationErrors}
        footerExtra={footerExtra}
        onSelectTab={(tabId) => setSession((prev) => selectDialogTab(prev, tabId))}
        onUpdateField={(fieldId, value) => setSession((prev) => updateDialogField(prev, fieldId, value))}
        onEditQuantity={(fieldId, rawText) =>
          setSession((prev) => editDialogQuantityText(prev, fieldId, rawText))
        }
        onOpenChild={(childId) =>
          setSession((prev) =>
            openChildDialogSession(prev, childId, initialChildRecords?.[childId] ?? [{}]),
          )
        }
        onConfirm={handleRootConfirm}
        onCancel={handleRootCancel}
      />

      {session.activeChild ? (
        <DialogSurface
          session={session.activeChild}
          isChild={true}
          theme={theme}
          validationErrors={childErrors}
          onSelectTab={(tabId) =>
            setSession((prev) =>
              prev.activeChild
                ? { ...prev, activeChild: selectDialogTab(prev.activeChild, tabId) }
                : prev,
            )
          }
          onUpdateField={(fieldId, value) =>
            setSession((prev) => updateDialogField(prev, fieldId, value))
          }
          onEditQuantity={(fieldId, rawText) =>
            setSession((prev) => editDialogQuantityText(prev, fieldId, rawText))
          }
          onOpenChild={() => undefined}
          onConfirm={handleChildConfirm}
          onCancel={handleChildCancel}
        />
      ) : null}
    </>
  );
}
