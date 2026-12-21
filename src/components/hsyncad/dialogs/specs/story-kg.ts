import {
  knownFact,
  type CommandBus,
  type FloorV2,
} from "../../../../lib/hsyncad/document-v2";
import type { DialogRecordValues, DialogSpec } from "../dialog-spec";

/**
 * Kat Genel Ayarları (`kg`) — Gerçek Atlas Şeması (`08-kat-genel-ayarlari.json`)
 *
 * Kat ekle (Yukarı / Aşağı), sil, ad, kot/yükseklik, HYK, Rijit-X/Y ve
 * Asansör/Makine Dairesi bayrakları.
 */

export type StoryHeightMode = "sameAsLast" | "defaultHeight";
export type StoryElevationDisplayMode = "architectural" | "structural";

export interface StoryRowItem {
  readonly id: string;
  readonly nativeId: number | null;
  readonly index: number;
  readonly name: string;
  readonly elevationM: number;
  readonly heightM: number;
  readonly topElevationM: number;
  readonly heightFromFoundationM: number;
  readonly hyk: number;
  readonly isRigidX: boolean;
  readonly isRigidY: boolean;
  readonly isBasement: boolean;
  readonly isElevatorMachineRoom: boolean;
  readonly labelIndex: string;
}

const RENAME_PROJECT_CHILD_SPEC: DialogSpec = {
  id: "rename-project-title",
  title: "Proje Adını Değiştir",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Proje Adı",
      fields: [
        {
          id: "projectName",
          label: "Yeni Proje Adı",
          kind: "text",
          placeholder: "Örn. A BLOK",
          fullWidth: true,
        },
      ],
    },
  ],
};

export const STORY_KG_DIALOG_SPEC: DialogSpec = {
  id: "story-kg",
  title: "Kat Genel Ayarları",
  subtitle: "Kat ekle/sil, kot/yükseklik, HYK, Rijit-X/Y ve Asansör/Makine Dairesi (08-kat-genel-ayarlari.json)",
  defaultSize: "xl",
  childDialogs: {
    "rename-project-title": RENAME_PROJECT_CHILD_SPEC,
  },
  tabs: [
    {
      id: "kat-genel-ayarlari",
      label: "Kat Genel Ayarları",
      fields: [
        {
          id: "projectName",
          label: "Proje adı",
          kind: "text",
          controlId: 26000,
          readonly: true,
        },
        {
          id: "renameProjectTrigger",
          label: "Proje Adı",
          kind: "childDialogTrigger",
          controlId: 2462,
          buttonLabel: "Değiştir...",
          childDialogId: "rename-project-title",
        },
        {
          id: "stories",
          label: "Kat Tablosu",
          kind: "table",
          controlId: 25103,
          emptyMessage: "Tanımlı kat bulunmuyor.",
          columns: [
            { key: "index", label: "N" },
            { key: "name", label: "Ad" },
            { key: "topElevationM", label: "Üst Kot", unitSuffix: "m" },
            { key: "heightM", label: "Yükseklik", unitSuffix: "m" },
            { key: "heightFromFoundationM", label: "Temelden İtibaren Kot", unitSuffix: "m" },
            { key: "hyk", label: "HYK" },
            { key: "isRigidX", label: "Rijit-X", cellType: "boolean" },
            { key: "isRigidY", label: "Rijit-Y", cellType: "boolean" },
            { key: "isElevatorMachineRoom", label: "Asansör/Makine Dairesi", cellType: "boolean" },
            { key: "labelIndex", label: "İndeks" },
          ],
        },
        {
          id: "newStoryHeightMode",
          label: "Yeni Kat Yüksekliği",
          kind: "radio",
          controlId: 1462,
          options: [
            { value: "sameAsLast", label: "Son katla aynı (1461)" },
            { value: "defaultHeight", label: "Varsayılan yükseklik (1462)" },
          ],
        },
        {
          id: "defaultStoryHeightM",
          label: "Varsayılan yükseklik",
          kind: "quantity",
          controlId: 1463,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 2.0,
          maxSI: 12.0,
          visibleWhen: (v) => v.newStoryHeightMode === "defaultHeight",
        },
        {
          id: "elevationDisplayMode",
          label: "Kot Gösterimi",
          kind: "radio",
          controlId: 1465,
          options: [
            { value: "architectural", label: "Mimari kotlar (1464)" },
            { value: "structural", label: "Statik kotlar (1465)" },
          ],
        },
        {
          id: "storyLayer3Warning",
          label: "Katman 3 Hatırlatması",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "HYK, Rijit-X/Y bodrum bayrağı ve Asansör/Makine Dairesi seçimleri proje/bina özgü Katman 3 verileridir; büro profili uygulandığında asla ezilmez.",
        },
      ],
    },
  ],
};

function roundM(val: number): number {
  const r = Number(val.toFixed(4));
  return Object.is(r, -0) ? 0 : r;
}

function defaultLabelForIndex(index: number, isElevatorMachineRoom: boolean): string {
  if (isElevatorMachineRoom) return "M";
  if (index === 0) return "Z";
  if (index < 0) return `B${Math.abs(index)}`;
  return String(index);
}

/**
 * Kat listesini aşağıdan yukarıya (index artan) sıralayıp tüm kümülatif kotları
 * ve temelden itibaren yüksekliği deterministik olarak yeniden hesaplar.
 */
export function recalculateStoryElevations(
  stories: readonly StoryRowItem[],
): StoryRowItem[] {
  if (stories.length === 0) {
    return [];
  }
  const ascending = [...stories].sort((a, b) => a.index - b.index);
  const zeroIdx = ascending.findIndex((s) => s.index === 0);
  const anchorIdx = zeroIdx >= 0 ? zeroIdx : 0;
  const anchorElevation = ascending[anchorIdx]!.elevationM;

  const computedElev = new Array<number>(ascending.length);
  computedElev[anchorIdx] = roundM(anchorElevation);

  for (let i = anchorIdx + 1; i < ascending.length; i++) {
    computedElev[i] = roundM(computedElev[i - 1]! + ascending[i - 1]!.heightM);
  }
  for (let i = anchorIdx - 1; i >= 0; i--) {
    computedElev[i] = roundM(computedElev[i + 1]! - ascending[i]!.heightM);
  }

  const foundationTopM = computedElev[0]!;
  return ascending.map((s, i) => {
    const elevationM = computedElev[i]!;
    const topElevationM = roundM(elevationM + s.heightM);
    const heightFromFoundationM = roundM(topElevationM - foundationTopM);
    return {
      ...s,
      elevationM,
      topElevationM,
      heightFromFoundationM,
    };
  });
}

export function floorsToStoryRows(floors: readonly FloorV2[]): StoryRowItem[] {
  const raw: StoryRowItem[] = floors.map((f) => ({
    id: f.id,
    nativeId: f.nativeId,
    index: f.index,
    name: f.name,
    elevationM: f.elevationM,
    heightM: f.heightM,
    topElevationM: roundM(f.elevationM + f.heightM),
    heightFromFoundationM: roundM(f.heightM),
    hyk: f.liveLoadParticipationN.state === "known" ? f.liveLoadParticipationN.value : 0.3,
    isRigidX: f.isRigidX,
    isRigidY: f.isRigidY,
    isBasement: f.isBasement,
    isElevatorMachineRoom: f.isElevatorMachineRoom,
    labelIndex: defaultLabelForIndex(f.index, f.isElevatorMachineRoom),
  }));
  return recalculateStoryElevations(raw);
}

export function createStoryKgDialogRecord(
  projectName: string,
  floors: readonly FloorV2[],
  defaultStoryHeightM = 3.0,
): DialogRecordValues {
  const rows = floorsToStoryRows(floors);
  return {
    projectName,
    stories: [...rows].reverse(), // ideCAD tablosu üst katı en üstte gösterir
    newStoryHeightMode: "defaultHeight",
    defaultStoryHeightM,
    elevationDisplayMode: "structural",
  };
}

export function addStoryAbove(
  stories: readonly StoryRowItem[],
  heightMode: StoryHeightMode,
  defaultHeightM: number,
): StoryRowItem[] {
  const sorted = recalculateStoryElevations(stories);
  const top = sorted[sorted.length - 1];
  const nextIndex = top ? top.index + 1 : 0;
  const heightM =
    heightMode === "sameAsLast" && top ? top.heightM : defaultHeightM;
  if (!Number.isFinite(heightM) || heightM <= 0) {
    throw new Error(`Yeni kat yüksekliği pozitif olmalıdır: ${heightM}.`);
  }
  const elevationM = top ? top.topElevationM : 0;
  const nextStory: StoryRowItem = {
    id: `floor-${nextIndex}`,
    nativeId: null,
    index: nextIndex,
    name: nextIndex === 0 ? "ZEMİN KAT" : `${nextIndex}. KAT`,
    elevationM,
    heightM,
    topElevationM: roundM(elevationM + heightM),
    heightFromFoundationM: 0,
    hyk: top?.hyk ?? 0.3,
    isRigidX: false,
    isRigidY: false,
    isBasement: false,
    isElevatorMachineRoom: false,
    labelIndex: defaultLabelForIndex(nextIndex, false),
  };
  return recalculateStoryElevations([...sorted, nextStory]);
}

export function addStoryBelow(
  stories: readonly StoryRowItem[],
  heightMode: StoryHeightMode,
  defaultHeightM: number,
): StoryRowItem[] {
  const sorted = recalculateStoryElevations(stories);
  const bottom = sorted[0];
  const nextIndex = bottom ? bottom.index - 1 : -1;
  const heightM =
    heightMode === "sameAsLast" && bottom ? bottom.heightM : defaultHeightM;
  if (!Number.isFinite(heightM) || heightM <= 0) {
    throw new Error(`Yeni bodrum kat yüksekliği pozitif olmalıdır: ${heightM}.`);
  }
  const elevationM = bottom ? roundM(bottom.elevationM - heightM) : roundM(-heightM);
  const isBasement = nextIndex < 0;
  const nextStory: StoryRowItem = {
    id: `floor-${nextIndex}`,
    nativeId: null,
    index: nextIndex,
    name: isBasement ? `${Math.abs(nextIndex)}. BODRUM` : `${nextIndex}. KAT`,
    elevationM,
    heightM,
    topElevationM: roundM(elevationM + heightM),
    heightFromFoundationM: 0,
    hyk: bottom?.hyk ?? 0.3,
    isRigidX: isBasement,
    isRigidY: isBasement,
    isBasement,
    isElevatorMachineRoom: false,
    labelIndex: defaultLabelForIndex(nextIndex, false),
  };
  return recalculateStoryElevations([nextStory, ...sorted]);
}

export function removeStoryById(
  stories: readonly StoryRowItem[],
  storyId: string,
): StoryRowItem[] {
  if (stories.length <= 1) {
    throw new Error("En az bir kat bulunmalıdır; son kalan kat silinemez.");
  }
  const remaining = stories.filter((s) => s.id !== storyId);
  if (remaining.length === stories.length) {
    throw new Error(`Silinecek kat bulunamadı: ${storyId}.`);
  }
  return recalculateStoryElevations(remaining);
}

export function storyRowsToFloors(rows: readonly StoryRowItem[]): FloorV2[] {
  return recalculateStoryElevations(rows).map((row) => ({
    id: row.id,
    nativeId: row.nativeId,
    name: row.name,
    index: row.index,
    elevationM: row.elevationM,
    heightM: row.heightM,
    architecturalOffsetM: 0,
    isRigidX: row.isRigidX,
    isRigidY: row.isRigidY,
    isBasement: row.isBasement,
    isElevatorMachineRoom: row.isElevatorMachineRoom,
    liveLoadParticipationN: knownFact(row.hyk, "user", "accepted", ["dialog:story-kg"]),
  }));
}

export function stageStoryRowsToCommandBus(
  bus: CommandBus,
  rows: readonly StoryRowItem[],
): void {
  const floors = storyRowsToFloors(rows);
  for (const floor of floors) {
    bus.stageDialogCommand({ type: "UpsertFloor", floor });
  }
}
