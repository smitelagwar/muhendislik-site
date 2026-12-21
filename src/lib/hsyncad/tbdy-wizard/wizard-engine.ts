import {
  knownFact,
  type AnalysisSettingsTabsV2,
  type AnalysisSettingsV2,
} from "../document-v2";
import {
  TBDY_NODE_BY_NAME,
  TBDY_SPECTRUM_WHITELIST,
  TBDY_WIZARD_NODES,
  type TbdyBksClass,
  type TbdyBysClass,
  type TbdyCellEnableFuncName,
  type TbdyCellUpdateFuncName,
  type TbdyDtsClass,
  type TbdyDyhdLevel,
  type TbdyMapParameters,
  type TbdySelectionEnableFuncName,
  type TbdySoilClass,
  type TbdyVisibilityFuncName,
  type TbdyWizardMode,
  type TbdyWizardNodeName,
  type TbdyWizardNodeSpec,
  type TbdyWizardPageSelection,
  type TbdyWizardSelectionV2,
  type TbdyWizardState,
} from "./wizard-schema";

/**
 * TBDY 2018 32-Düğümlü Saf Deterministik Durum Makinesi (KARAR-D08)
 *
 * `eval()` kullanılmaz; tüm görünürlük, hücre aktiflik ve seçim kuralları
 * sabit tip güvenli fonksiyon tablolarında tanımlıdır.
 */

const SPECTRUM_WHITELIST_SET = new Set<TbdyWizardNodeName>(TBDY_SPECTRUM_WHITELIST);

const SS_GRID = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5] as const;
const S1_GRID = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] as const;

const FS_TABLE: Record<Exclude<TbdySoilClass, "ZF">, readonly number[]> = {
  ZA: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
  ZB: [0.9, 0.9, 0.9, 0.9, 0.9, 0.9],
  ZC: [1.3, 1.3, 1.2, 1.2, 1.2, 1.2],
  ZD: [1.6, 1.4, 1.2, 1.1, 1.0, 1.0],
  ZE: [2.4, 1.7, 1.3, 1.1, 0.9, 0.8],
};

const F1_TABLE: Record<Exclude<TbdySoilClass, "ZF">, readonly number[]> = {
  ZA: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
  ZB: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
  ZC: [1.5, 1.5, 1.5, 1.5, 1.5, 1.4],
  ZD: [2.4, 2.2, 2.0, 1.9, 1.8, 1.7],
  ZE: [4.2, 3.3, 2.8, 2.4, 2.2, 2.0],
};

function interpolatePiecewise(
  x: number,
  grid: readonly number[],
  values: readonly number[],
): number {
  if (x <= grid[0]!) {
    return values[0]!;
  }
  const lastIdx = grid.length - 1;
  if (x >= grid[lastIdx]!) {
    return values[lastIdx]!;
  }
  for (let i = 0; i < lastIdx; i++) {
    const x0 = grid[i]!;
    const x1 = grid[i + 1]!;
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return values[i]! + t * (values[i + 1]! - values[i]!);
    }
  }
  return values[lastIdx]!;
}

/**
 * TBDY 2018 Tablo 2.1 (Fs) ve Tablo 2.2 (F1) yerel zemin etki katsayıları ve
 * tasarım spektral ivme katsayıları (SDS = Ss * Fs, SD1 = S1 * F1).
 */
export function computeSiteCoefficients(
  soilClass: TbdySoilClass,
  ss: number,
  s1: number,
): { fs: number; f1: number; sds: number; sd1: number } {
  if (!Number.isFinite(ss) || ss < 0 || !Number.isFinite(s1) || s1 < 0) {
    throw new Error(`Geçersiz spektral ivme katsayıları: Ss=${ss}, S1=${s1}.`);
  }
  if (soilClass === "ZF") {
    return {
      fs: 1.0,
      f1: 1.0,
      sds: Number(ss.toFixed(4)),
      sd1: Number(s1.toFixed(4)),
    };
  }
  const fs = Number(interpolatePiecewise(ss, SS_GRID, FS_TABLE[soilClass]).toFixed(4));
  const f1 = Number(interpolatePiecewise(s1, S1_GRID, F1_TABLE[soilClass]).toFixed(4));
  return {
    fs,
    f1,
    sds: Number((ss * fs).toFixed(4)),
    sd1: Number((s1 * f1).toFixed(4)),
  };
}

/** TBDY 2018 Tablo 3.2: SDS (DD-2) ve BKS'den Deprem Tasarım Sınıfı (DTS). */
export function computeDtsFromSdsAndBks(sdsDd2: number, bks: TbdyBksClass): TbdyDtsClass {
  const isBks1 = bks === 1;
  if (sdsDd2 < 0.33) {
    return isBks1 ? "4a" : "4";
  }
  if (sdsDd2 < 0.5) {
    return isBks1 ? "3a" : "3";
  }
  if (sdsDd2 < 0.75) {
    return isBks1 ? "2a" : "2";
  }
  return isBks1 ? "1a" : "1";
}

/** TBDY 2018 Tablo 3.3: DTS ve bina yüksekliği HN (m) üzerinden Bina Yükseklik Sınıfı (BYS). */
export function computeBysFromDtsAndHn(dts: TbdyDtsClass, hnM: number): TbdyBysClass {
  if (!Number.isFinite(hnM) || hnM < 0) {
    throw new Error(`Bina yüksekliği (HN) negatif olamaz: ${hnM}.`);
  }
  const isDts12 = dts === "1" || dts === "1a" || dts === "2" || dts === "2a";
  const isDts3 = dts === "3" || dts === "3a";

  if (isDts12) {
    if (hnM > 70) return 1;
    if (hnM > 56) return 2;
    if (hnM > 42) return 3;
    if (hnM > 28) return 4;
    if (hnM > 17.5) return 5;
    if (hnM > 10.5) return 6;
    if (hnM > 7) return 7;
    return 8;
  }

  if (isDts3) {
    if (hnM > 91) return 1;
    if (hnM > 70) return 2;
    if (hnM > 56) return 3;
    if (hnM > 42) return 4;
    if (hnM > 28) return 5;
    if (hnM > 17.5) return 6;
    if (hnM > 10.5) return 7;
    return 8;
  }

  // DTS = 4, 4a
  if (hnM > 105) return 1;
  if (hnM > 91) return 2;
  if (hnM > 56) return 3;
  if (hnM > 42) return 4;
  if (hnM > 28) return 5;
  if (hnM > 17.5) return 6;
  if (hnM > 10.5) return 7;
  return 8;
}

function getNumericSelectionId(state: TbdyWizardState, pageName: TbdyWizardNodeName): number {
  const raw = state.selections[pageName]?.id;
  if (raw === undefined) {
    return -1;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : -1;
}

function getStringSelectionId(state: TbdyWizardState, pageName: TbdyWizardNodeName): string {
  return state.selections[pageName]?.id ?? "";
}

function getHnValue(state: TbdyWizardState): number {
  const param = state.selections.HN?.params?.HN;
  if (typeof param === "number" && Number.isFinite(param)) {
    return param;
  }
  if (typeof param === "string") {
    const parsed = Number(param);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return 0;
}

/**
 * `tdy2018.js` içindeki tüm sayfa görünürlük fonksiyonlarının birebir saf TS karşılığı.
 */
export const TBDY_VISIBILITY_FUNCTIONS: Readonly<
  Record<TbdyVisibilityFuncName, (state: TbdyWizardState) => boolean>
> = {
  table_3_4_BYS_ge_2(state) {
    const bys = getNumericSelectionId(state, "BYS");
    return bys >= 2;
  },
  table_3_4_BYS_eq_1(state) {
    const bys = getNumericSelectionId(state, "BYS");
    return bys === 1;
  },
  alwaysHidden() {
    return false;
  },
  SLAB_TYPE_visibility(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    return systemType !== 2;
  },
  betonarme_yuksek_suneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    const slabType = getNumericSelectionId(state, "SLAB_TYPE");
    return systemType === 1 && suneklik === 1 && slabType !== 2;
  },
  betonarme_karma_suneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    const bys = getNumericSelectionId(state, "BYS");
    const dts = getStringSelectionId(state, "DTS");
    if (bys <= 6 && (dts === "1a" || dts === "2a")) {
      return false;
    }
    return systemType === 1 && suneklik === 2;
  },
  betonarme_sinirli_suneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    const dts = getStringSelectionId(state, "DTS");
    if (dts === "1a" || dts === "2a" || dts === "3a" || dts === "4a") {
      return false;
    }
    return systemType === 1 && suneklik === 0;
  },
  celik_yuksek_suneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    return (systemType === 2 || systemType === 3) && suneklik === 1;
  },
  celik_karma_suneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    return (systemType === 2 || systemType === 3) && suneklik === 2;
  },
  celik_sinirli_suneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    return systemType === 2 && suneklik === 0;
  },
};

/**
 * `tdy2018.js` içindeki tüm hücre aktiflik (`cellEnableFunc_*`) fonksiyonları.
 */
export const TBDY_CELL_ENABLE_FUNCTIONS: Readonly<
  Record<TbdyCellEnableFuncName, (state: TbdyWizardState, columnIndex: number, rowIndex: number) => boolean>
> = {
  cellEnableFunc_DTS(state, columnIndex) {
    const bks = getNumericSelectionId(state, "BKS");
    if (columnIndex === 0) {
      return true;
    }
    if (columnIndex === 1) {
      return bks === 1;
    }
    return bks === 2 || bks === 3;
  },
  cellEnableFunc_BYS(state, columnIndex, rowIndex) {
    const dts = getStringSelectionId(state, "DTS");
    if (columnIndex === 0) {
      return true;
    }
    if (columnIndex === 1) {
      return dts === "1" || dts === "1a" || dts === "2" || dts === "2a";
    }
    if (rowIndex < 3) {
      if (columnIndex === 2) {
        return dts === "3" || dts === "3a";
      }
      if (columnIndex === 3) {
        return dts === "4" || dts === "4a";
      }
      return false;
    }
    if (columnIndex === 2 || columnIndex === 3) {
      return dts === "3" || dts === "3a" || dts === "4" || dts === "4a";
    }
    return false;
  },
  cellEnableFunc_TABLE_3_4_A(state, columnIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const dts = getStringSelectionId(state, "DTS");
    if (columnIndex === 0) {
      return true;
    }
    if (columnIndex === 1 || columnIndex === 2) {
      return ((dts === "1a" || dts === "2a") && bys > 3) || (dts !== "1a" && dts !== "2a");
    }
    if (columnIndex === 3 || columnIndex === 4) {
      return (bys === 2 || bys === 3) && (dts === "1a" || dts === "2a");
    }
    return false;
  },
  cellEnableFunc_TABLE_3_4_B(state, columnIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const dts = getStringSelectionId(state, "DTS");
    if (columnIndex === 0) {
      return true;
    }
    if (bys !== 1) {
      return false;
    }
    if (columnIndex === 1 || columnIndex === 2) {
      return !(dts === "1a" || dts === "2a");
    }
    if (columnIndex === 3 || columnIndex === 4) {
      return dts === "1a" || dts === "2a";
    }
    return false;
  },
  cellEnableFunc_TABLE_4_1_A1(state, _columnIndex, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const hn = getHnValue(state);
    let bysCheck = true;

    switch (rowIndex) {
      case 0:
        bysCheck = bys >= 3;
        if (bys === 1) {
          return false;
        }
        break;
      case 1:
      case 2:
      case 3:
      case 4:
        bysCheck = bys >= 2;
        break;
      case 5:
        if (hn > 12 || bys === 1) {
          return false;
        }
        break;
      default:
        bysCheck = true;
        break;
    }

    if (bys === 1) {
      bysCheck = true;
    }

    if (rowIndex !== 1 && rowIndex !== 2) {
      const slabType = getNumericSelectionId(state, "SLAB_TYPE");
      return slabType !== 3 && bysCheck;
    }
    return bysCheck;
  },
  cellEnableFunc_TABLE_4_1_A2(state, _columnIndex, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const slabType = getNumericSelectionId(state, "SLAB_TYPE");
    const dts = getStringSelectionId(state, "DTS");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    const bysControlFor01 = suneklik === 2 && dts === "4" ? 2 : 4;
    let bysCheck = true;

    switch (rowIndex) {
      case 0:
      case 1:
        bysCheck = bys >= bysControlFor01 && slabType !== 2;
        break;
      case 2:
      case 3:
        bysCheck = bys >= 6;
        break;
      default:
        bysCheck = true;
        break;
    }

    if (bys === 1) {
      return rowIndex === 0 || rowIndex === 1;
    }
    if (rowIndex === 2 || rowIndex === 3) {
      return slabType === 2 && bysCheck;
    }
    return bysCheck;
  },
  cellEnableFunc_TABLE_4_1_A3(state, _columnIndex, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const dts = getStringSelectionId(state, "DTS");
    const slabType = getNumericSelectionId(state, "SLAB_TYPE");
    let bysCheck = true;

    switch (rowIndex) {
      case 0:
        bysCheck = bys >= 7;
        break;
      case 1:
      case 2:
        bysCheck = bys >= 6;
        break;
      default:
        bysCheck = true;
        break;
    }

    if (rowIndex === 0 && dts !== "3" && dts !== "4") {
      return false;
    }
    if ((rowIndex === 0 || rowIndex === 2) && slabType === 3) {
      return false;
    }
    if ((rowIndex === 1 || rowIndex === 2) && slabType === 2 && (dts === "3" || dts === "4")) {
      return false;
    }
    return bysCheck;
  },
  cellEnableFunc_TABLE_4_1_C1(state, _columnIndex, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    const hn = getHnValue(state);
    let bysCheck = true;

    switch (rowIndex) {
      case 0:
        bysCheck = bys >= 3;
        break;
      case 6:
        if (hn > 12) {
          return false;
        }
        break;
      case 2:
        bysCheck = bys >= 4;
        break;
      case 1:
      case 3:
      case 4:
      case 5:
        bysCheck = bys >= 2;
        break;
      default:
        bysCheck = true;
        break;
    }

    if (bys === 1 && suneklik === 1) {
      return rowIndex === 1 || rowIndex === 3 || rowIndex === 4 || rowIndex === 5;
    }
    return bysCheck;
  },
  cellEnableFunc_TABLE_4_1_C2(state, _columnIndex, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    const dts = getStringSelectionId(state, "DTS");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    const bysControlFor01 = suneklik === 2 && dts === "4" ? 2 : 4;
    let bysCheck = true;

    if (rowIndex === 0 || rowIndex === 1 || rowIndex === 2) {
      bysCheck = bys >= bysControlFor01;
    }
    if (bys === 1) {
      return true;
    }
    return bysCheck;
  },
  cellEnableFunc_TABLE_4_1_C3(state, _columnIndex, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    let bysCheck = true;
    switch (rowIndex) {
      case 0:
      case 2:
        bysCheck = bys >= 7;
        break;
      case 1:
        bysCheck = bys >= 8;
        break;
      default:
        bysCheck = true;
        break;
    }
    if (rowIndex === 0) {
      const dts = getStringSelectionId(state, "DTS");
      if (dts === "1" || dts === "2") {
        bysCheck = false;
      }
    }
    return bysCheck;
  },
};

export const TBDY_CELL_UPDATE_FUNCTIONS: Readonly<
  Record<TbdyCellUpdateFuncName, (state: TbdyWizardState, cellText: string, rowIndex: number) => string>
> = {
  cellUpdateFunc_TABLE_4_1_A1(state, cellText) {
    return getNumericSelectionId(state, "BYS") === 1 ? "BYS = 1" : cellText;
  },
  cellUpdateFunc_TABLE_4_1_A2(state, cellText, rowIndex) {
    const bys = getNumericSelectionId(state, "BYS");
    if (bys === 1) {
      return "BYS = 1";
    }
    const dts = getStringSelectionId(state, "DTS");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    if (rowIndex < 2 && suneklik === 2 && dts === "4") {
      return "BYS ≥ 2";
    }
    return cellText;
  },
  cellUpdateFunc_TABLE_4_1_C1(state, cellText) {
    return getNumericSelectionId(state, "BYS") === 1 ? "BYS = 1" : cellText;
  },
  cellUpdateFunc_TABLE_4_1_C2(state, cellText) {
    const bys = getNumericSelectionId(state, "BYS");
    if (bys === 1) {
      return "BYS = 1";
    }
    const dts = getStringSelectionId(state, "DTS");
    const suneklik = getNumericSelectionId(state, "SUNEKLIK");
    if (suneklik === 2 && dts === "4") {
      return "BYS ≥ 2";
    }
    return cellText;
  },
};

/**
 * `tdy2018.js` içindeki tüm seçim aktiflik (`selectionEnableFunc_*`) fonksiyonları.
 */
export const TBDY_SELECTION_ENABLE_FUNCTIONS: Readonly<
  Record<TbdySelectionEnableFuncName, (state: TbdyWizardState) => boolean>
> = {
  selectionEnableFunc_SlabTypeNervur(state) {
    return getNumericSelectionId(state, "BYS") >= 6;
  },
  selectionEnableFunc_TamRijitDiyafram(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    if (systemType === 2) {
      return true;
    }
    const slabType = getNumericSelectionId(state, "SLAB_TYPE");
    return slabType === 1;
  },
  selectionEnableFunc_YuksekSuneklik(state) {
    return getNumericSelectionId(state, "SLAB_TYPE") !== 2;
  },
  selectionEnableFunc_KarmaSuneklik(state) {
    const slabType = getNumericSelectionId(state, "SLAB_TYPE");
    if (slabType === 3) {
      return false;
    }
    const dts = getStringSelectionId(state, "DTS");
    const bys = getNumericSelectionId(state, "BYS");
    if (bys === 1) {
      return dts === "4";
    }
    return bys > 6 || (dts !== "1a" && dts !== "2a");
  },
  selectionEnableFunc_SinirliSuneklik(state) {
    const systemType = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
    if (systemType === 3) {
      return false;
    }
    const bys = getNumericSelectionId(state, "BYS");
    if (bys === 1) {
      return false;
    }
    const slabType = getNumericSelectionId(state, "SLAB_TYPE");
    const dts = getStringSelectionId(state, "DTS");
    if (slabType === 2 && dts !== "3" && dts !== "4") {
      return false;
    }
    return dts !== "1a" && dts !== "2a" && dts !== "3a" && dts !== "4a";
  },
};

export function isWizardPageVisible(state: TbdyWizardState, pageName: TbdyWizardNodeName): boolean {
  const node = TBDY_NODE_BY_NAME[pageName];
  if (node.isTemplate) {
    return false;
  }
  if (state.mode === "spectrum") {
    return SPECTRUM_WHITELIST_SET.has(pageName);
  }
  if (!node.visibilityCondition) {
    return true;
  }
  return TBDY_VISIBILITY_FUNCTIONS[node.visibilityCondition](state);
}

export function getVisibleWizardPages(state: TbdyWizardState): readonly TbdyWizardNodeSpec[] {
  return TBDY_WIZARD_NODES.filter((node) => isWizardPageVisible(state, node.name));
}

export function evaluateCellEnabled(
  state: TbdyWizardState,
  pageName: TbdyWizardNodeName,
  columnIndex: number,
  rowIndex: number,
): boolean {
  const node = TBDY_NODE_BY_NAME[pageName];
  if (!node.columnEnableFunc) {
    return true;
  }
  return TBDY_CELL_ENABLE_FUNCTIONS[node.columnEnableFunc](state, columnIndex, rowIndex);
}

export function evaluateCellDisplayText(
  state: TbdyWizardState,
  pageName: TbdyWizardNodeName,
  rowIndex: number,
  defaultText: string,
): string {
  const node = TBDY_NODE_BY_NAME[pageName];
  const option = node.options?.[rowIndex];
  if (!option?.cellUpdateFunc) {
    return defaultText;
  }
  return TBDY_CELL_UPDATE_FUNCTIONS[option.cellUpdateFunc](state, defaultText, rowIndex);
}

export function evaluateSelectionEnabled(
  state: TbdyWizardState,
  pageName: TbdyWizardNodeName,
  optionValue: string,
): boolean {
  const node = TBDY_NODE_BY_NAME[pageName];
  const option = node.options?.find((opt) => opt.value === optionValue);
  if (!option) {
    return false;
  }
  if (option.selectionEnableFunc) {
    return TBDY_SELECTION_ENABLE_FUNCTIONS[option.selectionEnableFunc](state);
  }
  if (node.columnEnableFunc && node.options) {
    const rowIdx = node.options.indexOf(option);
    if (rowIdx >= 0) {
      return TBDY_CELL_ENABLE_FUNCTIONS[node.columnEnableFunc](state, 1, rowIdx);
    }
  }
  return true;
}

export interface CreateTbdyWizardOptions {
  mode?: TbdyWizardMode;
  initialAnalysisSettings?: AnalysisSettingsV2;
  initialBuildingHeightHnM?: number;
}

export function createTbdyWizardState(options: CreateTbdyWizardOptions = {}): TbdyWizardState {
  const mode: TbdyWizardMode = options.mode ?? "full";
  let state: TbdyWizardState = {
    mode,
    currentPageName: "DYHD",
    selections: {},
    keptCoordinates: null,
  };

  const seismic = options.initialAnalysisSettings?.tabs.tbdySeismic;
  if (seismic) {
    if (seismic.soilClass.state === "known") {
      const yzssOpt = TBDY_NODE_BY_NAME.YZSS.options?.find(
        (o) => o.expression === seismic.soilClass.value,
      );
      if (yzssOpt) {
        state = selectWizardOption(state, "YZSS", yzssOpt.value);
      }
    }
    if (
      seismic.ss.state === "known" &&
      seismic.s1.state === "known"
    ) {
      state = setMapParameters(state, {
        latitude: seismic.latitude.state === "known" ? seismic.latitude.value : 39.0,
        longitude: seismic.longitude.state === "known" ? seismic.longitude.value : 35.0,
        ss: seismic.ss.value,
        s1: seismic.s1.value,
        ...(seismic.sds.state === "known" ? { sds: seismic.sds.value } : {}),
        ...(seismic.sd1.state === "known" ? { sd1: seismic.sd1.value } : {}),
      });
    }
    if (mode === "full" && seismic.bks.state === "known") {
      state = selectWizardOption(state, "BKS", String(seismic.bks.value));
    }
  }

  if (
    mode === "full" &&
    typeof options.initialBuildingHeightHnM === "number" &&
    Number.isFinite(options.initialBuildingHeightHnM) &&
    options.initialBuildingHeightHnM > 0
  ) {
    state = setStoryHeightHN(state, options.initialBuildingHeightHnM);
  }

  return {
    ...state,
    currentPageName: "DYHD",
  };
}

function buildPerformanceScenario(
  table: "A" | "B",
  dyhdId: number,
  dts: TbdyDtsClass,
  bys: TbdyBysClass,
): string {
  const isAdvancedA = bys <= 3 && (dts === "1a" || dts === "2a");
  const isAdvancedB = dts === "1a" || dts === "2a";
  if (table === "A") {
    if (dyhdId === 1) {
      return isAdvancedA
        ? "İleri Performans Hedefi: KH · Yaklaşım: ŞGDT"
        : "Normal Performans Hedefi: - · Yaklaşım: -";
    }
    if (dyhdId === 3) {
      return isAdvancedA
        ? "İleri Performans Hedefi: SH · Yaklaşım: ŞGDT"
        : "Normal Performans Hedefi: - · Yaklaşım: -";
    }
    return isAdvancedA
      ? "İleri Performans Hedefi: KH · Yaklaşım: DGT"
      : "Normal Performans Hedefi: KH · Yaklaşım: DGT";
  }

  if (dyhdId === 1) {
    return isAdvancedB
      ? "İleri Performans Hedefi: KH · Yaklaşım: ŞGDT"
      : "Normal Performans Hedefi: GÖ · Yaklaşım: ŞGDT";
  }
  if (dyhdId === 3) {
    return isAdvancedB
      ? "İleri Performans Hedefi: SH · Yaklaşım: ŞGDT"
      : "Normal Performans Hedefi: - · Yaklaşım: -";
  }
  if (dyhdId === 4) {
    return isAdvancedB
      ? "İleri Performans Hedefi: - · Yaklaşım: -"
      : "Normal Performans Hedefi: KK · Yaklaşım: DGT";
  }
  return isAdvancedB
    ? "İleri Performans Hedefi: KH · Yaklaşım: DGT"
    : "Normal Performans Hedefi: KH · Yaklaşım: DGT";
}

function recomputeDerivedPages(state: TbdyWizardState): TbdyWizardState {
  if (state.mode === "spectrum") {
    return state;
  }
  const nextSelections: Partial<Record<TbdyWizardNodeName, TbdyWizardPageSelection>> = {
    ...state.selections,
  };

  // 1) DTS otomatik seçimi (Tablo 3.2)
  const mapParams = nextSelections.harita?.params;
  const bksNum = getNumericSelectionId({ ...state, selections: nextSelections }, "BKS");
  const sdsDd2Raw = mapParams?.sds_dd2 ?? mapParams?.sds;
  const sdsDd2 = typeof sdsDd2Raw === "number" ? sdsDd2Raw : Number(sdsDd2Raw);
  if (Number.isFinite(sdsDd2) && (bksNum === 1 || bksNum === 2 || bksNum === 3)) {
    const dts = computeDtsFromSdsAndBks(sdsDd2, bksNum);
    nextSelections.DTS = {
      id: dts,
      expression: `DTS = ${dts}`,
      scenario: `SDS = ${sdsDd2.toFixed(3)}, BKS = ${bksNum}`,
    };
  } else {
    delete nextSelections.DTS;
  }

  // 2) BYS otomatik seçimi (Tablo 3.3)
  const dtsId = nextSelections.DTS?.id as TbdyDtsClass | undefined;
  const hnRaw = nextSelections.HN?.params?.HN;
  const hnVal = typeof hnRaw === "number" ? hnRaw : Number(hnRaw);
  if (dtsId && Number.isFinite(hnVal) && hnVal > 0) {
    const bys = computeBysFromDtsAndHn(dtsId, hnVal);
    nextSelections.BYS = {
      id: String(bys),
      expression: `BYS = ${bys}`,
      params: { HN: hnVal },
    };

    // 3) Tablo 3.4(a) veya 3.4(b) otomatik performans hedefi
    const dyhdNum = getNumericSelectionId({ ...state, selections: nextSelections }, "DYHD");
    const effectiveDyhd = dyhdNum >= 1 && dyhdNum <= 4 ? dyhdNum : 2;
    if (bys >= 2) {
      nextSelections.TABLE_3_4_A = {
        id: String(effectiveDyhd),
        expression: `DD-${effectiveDyhd}`,
        scenario: buildPerformanceScenario("A", effectiveDyhd, dtsId, bys),
      };
      delete nextSelections.TABLE_3_4_B;
    } else {
      nextSelections.TABLE_3_4_B = {
        id: String(effectiveDyhd),
        expression: `DD-${effectiveDyhd}`,
        scenario: buildPerformanceScenario("B", effectiveDyhd, dtsId, bys),
      };
      delete nextSelections.TABLE_3_4_A;
    }
  } else {
    delete nextSelections.BYS;
    delete nextSelections.TABLE_3_4_A;
    delete nextSelections.TABLE_3_4_B;
  }

  return {
    ...state,
    selections: nextSelections,
  };
}

function clearDirtyDownstream(
  selections: Partial<Record<TbdyWizardNodeName, TbdyWizardPageSelection>>,
  pageName: TbdyWizardNodeName,
): void {
  const node = TBDY_NODE_BY_NAME[pageName];
  if (node.dirtyPages.length === 0) {
    return;
  }
  let minDirtyIndex = Number.POSITIVE_INFINITY;
  for (const dirtyName of node.dirtyPages) {
    const target = TBDY_NODE_BY_NAME[dirtyName];
    if (target.index > 0) {
      minDirtyIndex = Math.min(minDirtyIndex, target.index);
    }
  }
  if (!Number.isFinite(minDirtyIndex)) {
    return;
  }
  for (const candidate of TBDY_WIZARD_NODES) {
    if (candidate.index >= minDirtyIndex) {
      delete selections[candidate.name];
    }
  }
}

function captureCoordinatesIfPresent(
  state: TbdyWizardState,
): { readonly latitude: number; readonly longitude: number } | null {
  const params = state.selections.harita?.params;
  if (!params) {
    return state.keptCoordinates;
  }
  const lat = Number(params.latitude);
  const lon = Number(params.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    return { latitude: lat, longitude: lon };
  }
  return state.keptCoordinates;
}

export function selectWizardOption(
  state: TbdyWizardState,
  pageName: TbdyWizardNodeName,
  optionValue: string,
): TbdyWizardState {
  const node = TBDY_NODE_BY_NAME[pageName];
  const option = node.options?.find((o) => o.value === optionValue);
  if (!option) {
    throw new Error(`Geçersiz TBDY sihirbaz seçeneği (${pageName}): "${optionValue}".`);
  }
  if (!evaluateSelectionEnabled(state, pageName, optionValue)) {
    throw new Error(
      `Seçenek mevcut BYS/DTS/Döşeme koşullarında pasif durumda (${pageName}:${optionValue}).`,
    );
  }

  const keptCoordinates = captureCoordinatesIfPresent(state);
  const nextSelections: Partial<Record<TbdyWizardNodeName, TbdyWizardPageSelection>> = {
    ...state.selections,
    [pageName]: {
      id: option.value,
      expression: option.expression,
      ...(option.params ? { params: { ...option.params } } : {}),
    },
  };

  clearDirtyDownstream(nextSelections, pageName);

  const updated: TbdyWizardState = {
    ...state,
    selections: nextSelections,
    keptCoordinates,
  };
  return recomputeDerivedPages(updated);
}

export function setMapParameters(
  state: TbdyWizardState,
  params: TbdyMapParameters,
): TbdyWizardState {
  const soilExpr = (state.selections.YZSS?.expression ?? "ZC") as TbdySoilClass;
  const computed = computeSiteCoefficients(soilExpr, params.ss, params.s1);
  const fs = params.fs ?? computed.fs;
  const f1 = params.f1 ?? computed.f1;
  const sds = params.sds ?? Number((params.ss * fs).toFixed(4));
  const sd1 = params.sd1 ?? Number((params.s1 * f1).toFixed(4));
  const sdsDd2 = params.sdsDd2 ?? sds;
  const sd1Dd2 = params.sd1Dd2 ?? sd1;

  const mapSelection: TbdyWizardPageSelection = {
    id: "1",
    expression: `SDS=${sds.toFixed(3)}, SD1=${sd1.toFixed(3)}`,
    params: {
      latitude: params.latitude,
      longitude: params.longitude,
      ss: params.ss,
      s1: params.s1,
      fs,
      f1,
      sds,
      sd1,
      sds_dd2: sdsDd2,
      sd1_dd2: sd1Dd2,
      ...(params.pga !== undefined ? { pga: params.pga } : {}),
      ...(params.pgv !== undefined ? { pgv: params.pgv } : {}),
    },
  };

  const updated: TbdyWizardState = {
    ...state,
    selections: {
      ...state.selections,
      harita: mapSelection,
    },
    keptCoordinates: {
      latitude: params.latitude,
      longitude: params.longitude,
    },
  };
  return recomputeDerivedPages(updated);
}

export function setStoryHeightHN(state: TbdyWizardState, hnM: number): TbdyWizardState {
  if (!Number.isFinite(hnM) || hnM <= 0) {
    throw new Error(`Bina toplam yüksekliği (HN) pozitif bir sayı olmalıdır: ${hnM}.`);
  }
  const normalizedHn = Number(hnM.toFixed(2));
  const updated: TbdyWizardState = {
    ...state,
    selections: {
      ...state.selections,
      HN: {
        id: "1",
        expression: `HN = ${normalizedHn.toFixed(2)} m`,
        params: { HN: normalizedHn },
      },
    },
  };
  return recomputeDerivedPages(updated);
}

export function gotoWizardPage(
  state: TbdyWizardState,
  targetPageName: TbdyWizardNodeName,
): TbdyWizardState {
  if (!isWizardPageVisible(state, targetPageName)) {
    return state;
  }
  return {
    ...state,
    currentPageName: targetPageName,
  };
}

export function goNextPage(state: TbdyWizardState): TbdyWizardState {
  const visible = getVisibleWizardPages(state);
  const idx = visible.findIndex((p) => p.name === state.currentPageName);
  if (idx < 0 || idx >= visible.length - 1) {
    return state;
  }
  return {
    ...state,
    currentPageName: visible[idx + 1]!.name,
  };
}

export function goPrevPage(state: TbdyWizardState): TbdyWizardState {
  const visible = getVisibleWizardPages(state);
  const idx = visible.findIndex((p) => p.name === state.currentPageName);
  if (idx <= 0) {
    return state;
  }
  return {
    ...state,
    currentPageName: visible[idx - 1]!.name,
  };
}

function findActiveTable41Selection(
  state: TbdyWizardState,
  axis: "X" | "Y",
): TbdyWizardPageSelection | null {
  const candidates: TbdyWizardNodeName[] =
    axis === "X"
      ? [
          "TABLE_4_1_A1_X",
          "TABLE_4_1_A2_X",
          "TABLE_4_1_A3_X",
          "TABLE_4_1_C1_X",
          "TABLE_4_1_C2_X",
          "TABLE_4_1_C3_X",
        ]
      : [
          "TABLE_4_1_A1_Y",
          "TABLE_4_1_A2_Y",
          "TABLE_4_1_A3_Y",
          "TABLE_4_1_C1_Y",
          "TABLE_4_1_C2_Y",
          "TABLE_4_1_C3_Y",
        ];

  for (const name of candidates) {
    if (isWizardPageVisible(state, name) && state.selections[name]) {
      return state.selections[name]!;
    }
  }
  return null;
}

export function extractTbdyWizardSelection(state: TbdyWizardState): TbdyWizardSelectionV2 {
  const dyhd = (state.selections.DYHD?.expression as TbdyDyhdLevel | undefined) ?? null;
  const soilClass = (state.selections.YZSS?.expression as TbdySoilClass | undefined) ?? null;
  const mapParams = state.selections.harita?.params;

  const numOrNull = (val: number | string | undefined): number | null => {
    if (val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  };

  const bksNum = getNumericSelectionId(state, "BKS");
  const bks: TbdyBksClass | null = bksNum === 1 || bksNum === 2 || bksNum === 3 ? bksNum : null;
  const importanceI =
    bks === 1 ? 1.5 : bks === 2 ? 1.2 : bks === 3 ? 1.0 : null;

  const dts = (state.selections.DTS?.id as TbdyDtsClass | undefined) ?? null;
  const buildingHeightHnM = numOrNull(state.selections.HN?.params?.HN);
  const bysNum = getNumericSelectionId(state, "BYS");
  const bys: TbdyBysClass | null =
    bysNum >= 1 && bysNum <= 8 ? (bysNum as TbdyBysClass) : null;

  const performanceScenario =
    state.selections.TABLE_3_4_A?.scenario ??
    state.selections.TABLE_3_4_B?.scenario ??
    null;

  const sysNum = getNumericSelectionId(state, "BUILDING_SYSTEM_TYPE");
  const buildingSystemType =
    sysNum === 1 ? "concrete" : sysNum === 2 ? "steel" : sysNum === 3 ? "composite" : null;

  const slabNum = getNumericSelectionId(state, "SLAB_TYPE");
  const slabType =
    slabNum === 1 ? "beamOrWaffle" : slabNum === 2 ? "ribbed" : slabNum === 3 ? "flatSlab" : null;

  const diaNum = getNumericSelectionId(state, "DIA_TYPE");
  const diaphragmMode =
    diaNum === 0 ? "semiRigid" : diaNum === 1 ? "rigid" : null;

  const sunNum = getNumericSelectionId(state, "SUNEKLIK");
  const ductilityLevel =
    sunNum === 1 ? "high" : sunNum === 2 ? "mixed" : sunNum === 0 ? "limited" : null;

  const selX = findActiveTable41Selection(state, "X");
  const selY = findActiveTable41Selection(state, "Y");

  const rCoefficientX = numOrNull(selX?.params?.R);
  const dCoefficientX = numOrNull(selX?.params?.D);
  const rCoefficientY = numOrNull(selY?.params?.R);
  const dCoefficientY = numOrNull(selY?.params?.D);
  const systemCodeX = typeof selX?.params?.code === "string" ? selX.params.code : null;
  const systemCodeY = typeof selY?.params?.code === "string" ? selY.params.code : null;

  const spectrumDone =
    dyhd !== null &&
    soilClass !== null &&
    numOrNull(mapParams?.ss) !== null &&
    numOrNull(mapParams?.s1) !== null;

  const fullDone =
    spectrumDone &&
    bks !== null &&
    dts !== null &&
    bys !== null &&
    diaphragmMode !== null &&
    rCoefficientX !== null &&
    dCoefficientX !== null &&
    rCoefficientY !== null &&
    dCoefficientY !== null;

  return {
    mode: state.mode,
    dyhd,
    soilClass,
    latitude: numOrNull(mapParams?.latitude),
    longitude: numOrNull(mapParams?.longitude),
    ss: numOrNull(mapParams?.ss),
    s1: numOrNull(mapParams?.s1),
    fs: numOrNull(mapParams?.fs),
    f1: numOrNull(mapParams?.f1),
    sds: numOrNull(mapParams?.sds),
    sd1: numOrNull(mapParams?.sd1),
    bks,
    importanceI,
    dts,
    buildingHeightHnM,
    bys,
    performanceScenario,
    buildingSystemType,
    slabType,
    diaphragmMode,
    ductilityLevel,
    systemCodeX,
    systemCodeY,
    rCoefficientX,
    dCoefficientX,
    rCoefficientY,
    dCoefficientY,
    completed: state.mode === "spectrum" ? spectrumDone : fullDone,
  };
}

/**
 * TBDY 2018 Sihirbazı çıktısını Katman 3 saha/bina kaynağı (`user` veya `document`)
 * ile `AnalysisSettingsV2` sekmeleri için kısmi yamaya dönüştürür.
 */
export function buildAnalysisSettingsPatchFromWizard(
  selection: TbdyWizardSelectionV2,
  currentSettings: AnalysisSettingsV2,
  source: "user" | "document" = "user",
): Partial<AnalysisSettingsTabsV2> {
  const prevSeismic = currentSettings.tabs.tbdySeismic;
  const prevFoundation = currentSettings.tabs.foundationSoil;
  const prevDiaphragm = currentSettings.tabs.diaphragm;
  const evidence = ["tbdy-2018-wizard"];

  const nextSeismic: AnalysisSettingsTabsV2["tbdySeismic"] = {
    ...prevSeismic,
    ...(selection.ss !== null ? { ss: knownFact(selection.ss, source, "accepted", evidence) } : {}),
    ...(selection.s1 !== null ? { s1: knownFact(selection.s1, source, "accepted", evidence) } : {}),
    ...(selection.sds !== null ? { sds: knownFact(selection.sds, source, "accepted", evidence) } : {}),
    ...(selection.sd1 !== null ? { sd1: knownFact(selection.sd1, source, "accepted", evidence) } : {}),
    ...(selection.soilClass !== null
      ? { soilClass: knownFact(selection.soilClass, source, "accepted", evidence) }
      : {}),
    ...(selection.bks !== null ? { bks: knownFact(selection.bks, source, "accepted", evidence) } : {}),
    ...(selection.importanceI !== null
      ? { importanceI: knownFact(selection.importanceI, source, "accepted", evidence) }
      : {}),
    ...(selection.rCoefficientX !== null
      ? { rCoefficientX: knownFact(selection.rCoefficientX, source, "accepted", evidence) }
      : {}),
    ...(selection.rCoefficientY !== null
      ? { rCoefficientY: knownFact(selection.rCoefficientY, source, "accepted", evidence) }
      : {}),
    ...(selection.dCoefficientX !== null
      ? { dCoefficientX: knownFact(selection.dCoefficientX, source, "accepted", evidence) }
      : {}),
    ...(selection.dCoefficientY !== null
      ? { dCoefficientY: knownFact(selection.dCoefficientY, source, "accepted", evidence) }
      : {}),
    ...(selection.dts !== null ? { dts: knownFact(selection.dts, source, "accepted", evidence) } : {}),
    ...(selection.bys !== null ? { bys: knownFact(selection.bys, source, "accepted", evidence) } : {}),
    ...(selection.dyhd !== null
      ? { spectrumId: knownFact(selection.dyhd, source, "accepted", evidence) }
      : {}),
    ...(selection.latitude !== null
      ? { latitude: knownFact(selection.latitude, source, "accepted", evidence) }
      : {}),
    ...(selection.longitude !== null
      ? { longitude: knownFact(selection.longitude, source, "accepted", evidence) }
      : {}),
    wizardCompleted: knownFact(selection.completed, source, "accepted", evidence),
  };

  const patch: Partial<AnalysisSettingsTabsV2> = {
    tbdySeismic: nextSeismic,
  };

  if (selection.soilClass !== null) {
    patch.foundationSoil = {
      ...prevFoundation,
      soilClass: knownFact(selection.soilClass, source, "accepted", evidence),
      ...(selection.soilClass === "ZE"
        ? { soilStructureInteraction: knownFact(true, source, "accepted", evidence) }
        : {}),
    };
  }

  if (selection.diaphragmMode !== null) {
    patch.diaphragm = {
      ...prevDiaphragm,
      mode: knownFact(selection.diaphragmMode, source, "accepted", evidence),
      includeInPlaneDeformation: knownFact(
        selection.diaphragmMode === "semiRigid",
        source,
        "accepted",
        evidence,
      ),
    };
  }

  return patch;
}

export function applyTbdyWizardToAnalysisSettings(
  selection: TbdyWizardSelectionV2,
  currentSettings: AnalysisSettingsV2,
  source: "user" | "document" = "user",
): AnalysisSettingsV2 {
  const patch = buildAnalysisSettingsPatchFromWizard(selection, currentSettings, source);
  return {
    tabs: {
      ...currentSettings.tabs,
      ...patch,
    },
  };
}
