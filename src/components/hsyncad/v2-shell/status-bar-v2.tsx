"use client";

import React, { useState } from "react";
import {
  formatForDisplay,
  type FloorV2,
  type FourLayerUnitsV2,
} from "../../../lib/hsyncad/document-v2";
import type {
  CoordinateBoxStateV2,
  QaDrawerTabV2,
} from "./hsyncad-v2-store";
import styles from "./hsyncad-v2-shell.module.css";

export interface StatusBarV2Props {
  floors: readonly FloorV2[];
  activeFloorId: string;
  units: FourLayerUnitsV2;
  planScaleDenominator: 50 | 100 | 200;
  statusMessageTr: string;
  coordinateBox: CoordinateBoxStateV2;
  gkErrorCount: number;
  qaVerdict: "READY" | "NEEDS_REVIEW" | "BLOCKED";
  totalConcreteM3: number;
  preAnalysisReady: boolean;
  onExecuteCommand: (rawInput: string) => void;
  onSelectFloor: (floorId: string) => void;
  onChangeScale: (scale: 50 | 100 | 200) => void;
  onToggleCoordLock: (axis: "x" | "y" | "z") => void;
  onOpenDrawerTab: (tab: QaDrawerTabV2) => void;
}

export function StatusBarV2({
  floors,
  activeFloorId,
  units,
  planScaleDenominator,
  statusMessageTr,
  coordinateBox,
  gkErrorCount,
  qaVerdict,
  totalConcreteM3,
  preAnalysisReady,
  onExecuteCommand,
  onSelectFloor,
  onChangeScale,
  onToggleCoordLock,
  onOpenDrawerTab,
}: StatusBarV2Props): React.ReactElement {
  const [commandText, setCommandText] = useState<string>("");
  const [coordBoxVisible, setCoordBoxVisible] = useState<boolean>(true);

  const inputLenUnit = units.inputWork.length;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!commandText.trim()) return;
    onExecuteCommand(commandText);
    setCommandText("");
  };

  return (
    <>
      {coordBoxVisible ? (
        <aside className={styles.coordBoxFloat} aria-label="Koordinat Kutusu">
          <div className={styles.coordBoxTitle}>
            <span>Koordinat Kutusu</span>
            <button
              type="button"
              className={styles.paneIconBtn}
              style={{ width: 20, height: 20, fontSize: 10 }}
              title="Koordinat Kutusunu gizle"
              onClick={() => setCoordBoxVisible(false)}
            >
              ×
            </button>
          </div>
          <div className={styles.coordGrid}>
            <label className={styles.coordField} title="X eksen kilidi">
              <input
                type="checkbox"
                checked={coordinateBox.lockX}
                onChange={() => onToggleCoordLock("x")}
              />
              <span className={styles.coordKey}>X</span>
              <span className={`${styles.coordVal} ${styles.mono}`}>
                {formatForDisplay(coordinateBox.xM, inputLenUnit, 2)} {inputLenUnit}
              </span>
            </label>

            <div className={styles.coordField} title="Orijinden uzaklık (L)">
              <span className={styles.coordKey}>L</span>
              <span className={`${styles.coordVal} ${styles.mono}`}>
                {formatForDisplay(coordinateBox.lengthM, inputLenUnit, 2)} {inputLenUnit}
              </span>
            </div>

            <label className={styles.coordField} title="Y eksen kilidi">
              <input
                type="checkbox"
                checked={coordinateBox.lockY}
                onChange={() => onToggleCoordLock("y")}
              />
              <span className={styles.coordKey}>Y</span>
              <span className={`${styles.coordVal} ${styles.mono}`}>
                {formatForDisplay(coordinateBox.yM, inputLenUnit, 2)} {inputLenUnit}
              </span>
            </label>

            <div className={styles.coordField} title="Doğrultu açısı (A)">
              <span className={styles.coordKey}>A</span>
              <span className={`${styles.coordVal} ${styles.mono}`}>
                {coordinateBox.angleDeg.toFixed(1)}°
              </span>
            </div>

            <label className={styles.coordField} title="Z kot kilidi">
              <input
                type="checkbox"
                checked={coordinateBox.lockZ}
                onChange={() => onToggleCoordLock("z")}
              />
              <span className={styles.coordKey}>Z</span>
              <span className={`${styles.coordVal} ${styles.mono}`}>
                {formatForDisplay(coordinateBox.zM, inputLenUnit, 1)} {inputLenUnit}
              </span>
            </label>
          </div>
        </aside>
      ) : null}

      <footer className={styles.statusBar} aria-label="Durum Çubuğu ve Komut Satırı">
        <form className={styles.cmdForm} onSubmit={handleSubmit}>
          <label htmlFor="hsyncad-v2-cmd" className={styles.cmdLabel}>
            Komut:
          </label>
          <input
            id="hsyncad-v2-cmd"
            type="text"
            className={`${styles.cmdInput} ${styles.mono}`}
            value={commandText}
            onChange={(e) => setCommandText(e.target.value)}
            placeholder="ak, kl, kr, pr, ds, rd, md, kg, gk, f9, ctrl+q..."
          />
          <button type="submit" className={styles.quickBtn}>
            Çalıştır
          </button>
        </form>

        <span className={styles.statusMessage} title={statusMessageTr} role="status">
          {statusMessageTr}
        </span>

        <div className={styles.statusControls}>
          <select
            className={styles.statusSelect}
            value={activeFloorId}
            aria-label="Aktif Kat Seçici"
            onChange={(e) => onSelectFloor(e.target.value)}
          >
            {[...floors]
              .sort((a, b) => b.index - a.index)
              .map((floor) => (
                <option key={floor.id} value={floor.id}>
                  {floor.name} ({floor.elevationM.toFixed(2)} m)
                </option>
              ))}
          </select>

          <select
            className={`${styles.statusSelect} ${styles.mono}`}
            value={planScaleDenominator}
            aria-label="Plan Ölçeği"
            onChange={(e) => onChangeScale(Number(e.target.value) as 50 | 100 | 200)}
          >
            <option value={50}>1/50</option>
            <option value={100}>1/100</option>
            <option value={200}>1/200</option>
          </select>

          <span
            className={`${styles.statusChip} ${styles.mono}`}
            title="4 Katmanlı Birim Motoru (Dizayn / Çalışma)"
          >
            {units.design.force} / {units.design.length} · {units.inputWork.length}
          </span>

          <button
            type="button"
            className={styles.statusChip}
            onClick={() => onOpenDrawerTab("gk")}
            title="15 maddeli Geometri Kontrolü"
          >
            <span>GK</span>
            <span className={`${styles.statusPill} ${gkErrorCount === 0 ? styles.pillPass : styles.pillFail}`}>
              {gkErrorCount}
            </span>
          </button>

          <button
            type="button"
            className={styles.statusChip}
            onClick={() => onOpenDrawerTab("qa")}
            title="QA v2.0 (G1..G6) Büro Denetimi"
          >
            <span>QA v2.0</span>
            <span
              className={`${styles.statusPill} ${
                qaVerdict === "READY"
                  ? styles.pillPass
                  : qaVerdict === "NEEDS_REVIEW"
                    ? styles.pillWarn
                    : styles.pillFail
              }`}
            >
              {qaVerdict === "READY" ? "GEÇTİ" : qaVerdict === "NEEDS_REVIEW" ? "İNCELE" : "BLOKLU"}
            </span>
          </button>

          <button
            type="button"
            className={styles.statusChip}
            onClick={() => onOpenDrawerTab("takeoff")}
            title="Gerçek Net Metraj"
          >
            <span>Metraj</span>
            <span className={styles.mono}>{totalConcreteM3.toFixed(1)} m³</span>
          </button>

          <button
            type="button"
            className={styles.statusChip}
            onClick={() => onOpenDrawerTab("pre-analysis")}
            title="Hızlı 3B Ön Analiz"
          >
            <span>Ön Analiz</span>
            <span className={`${styles.statusPill} ${preAnalysisReady ? styles.pillPass : styles.pillNeutral}`}>
              {preAnalysisReady ? "HAZIR" : "BEKLİYOR"}
            </span>
          </button>

          {!coordBoxVisible ? (
            <button
              type="button"
              className={styles.statusChip}
              onClick={() => setCoordBoxVisible(true)}
            >
              Koordinat
            </button>
          ) : null}
        </div>
      </footer>
    </>
  );
}
