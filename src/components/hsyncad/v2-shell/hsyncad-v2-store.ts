import {
  CommandBus,
  computeDocumentHashes,
  createDefaultUiSessionStateV2,
  type AnyGraphEntityV2,
  type DocumentCommandV2,
  type DocumentHashesV2,
  type HsyncadDocumentV2,
  type UiSessionStateV2,
} from "../../../lib/hsyncad/document-v2";
import type {
  GeometryCheckReport,
  QaV2AuditReport,
} from "../../../lib/hsyncad/qa-and-takeoff";

/**
 * Hsyncad V2 Kabuğu Saf TypeScript Durum, Komut ve Projeksiyon Deposu (Faz 6 / T-F6.3)
 *
 * - Tek belge yazma sahibi: `CommandBus` (HsyncadDocumentV2).
 * - UI oturum durumu (`ShellUiSessionStateV2`) belgeden tamamen ayrıdır;
 *   tema, sekme, seçim, hover, kamera, modal veya komut satırı etkileşimleri
 *   `physicsHash`, `solveHash`, `designHash`, `documentHash` ve `revision` değerlerini ASLA değiştirmez.
 */

export type ThemeModeV2 = "light" | "dark";
export type RibbonTabIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type ViewportModeV2 = "dual-2d-3d" | "2d-only" | "3d-only";
export type Adr055DisplayMode = "solid" | "all-deficiencies" | "analysis-model";
export type QaDrawerTabV2 = "qa" | "gk" | "takeoff" | "pre-analysis";
export type SaveAsFormatV2 = "ide11" | "ide10" | "hsyncad";

export type ElementDeficiencyStatus =
  | "sufficient"
  | "insufficient"
  | "warning"
  | "unchecked";

export interface ElementDeficiencyInfo {
  readonly entityId: string;
  readonly status: ElementDeficiencyStatus;
  readonly utilizationRatio?: number;
  readonly labelTr: string;
  readonly reasonTr?: string;
}

export interface Adr055ColorSpec {
  readonly status: ElementDeficiencyStatus;
  readonly badgeTr: "YETERLİ" | "YETERSİZ" | "UYARI" | "BEKLİYOR";
  readonly fill: string;
  readonly stroke: string;
  readonly textColor: string;
}

export function getAdr055StatusColor(
  status: ElementDeficiencyStatus,
  theme: ThemeModeV2,
): Adr055ColorSpec {
  switch (status) {
    case "sufficient":
      return theme === "dark"
        ? {
            status,
            badgeTr: "YETERLİ",
            fill: "#16a34a",
            stroke: "#4ade80",
            textColor: "#dcfce7",
          }
        : {
            status,
            badgeTr: "YETERLİ",
            fill: "#15803d",
            stroke: "#166534",
            textColor: "#ffffff",
          };
    case "insufficient":
      return theme === "dark"
        ? {
            status,
            badgeTr: "YETERSİZ",
            fill: "#dc2626",
            stroke: "#f87171",
            textColor: "#fee2e2",
          }
        : {
            status,
            badgeTr: "YETERSİZ",
            fill: "#b91c1c",
            stroke: "#7f1d1d",
            textColor: "#ffffff",
          };
    case "warning":
      return theme === "dark"
        ? {
            status,
            badgeTr: "UYARI",
            fill: "#d97706",
            stroke: "#fbbf24",
            textColor: "#fef3c7",
          }
        : {
            status,
            badgeTr: "UYARI",
            fill: "#b45309",
            stroke: "#78350f",
            textColor: "#ffffff",
          };
    case "unchecked":
    default:
      return theme === "dark"
        ? {
            status: "unchecked",
            badgeTr: "BEKLİYOR",
            fill: "#475569",
            stroke: "#94a3b8",
            textColor: "#e2e8f0",
          }
        : {
            status: "unchecked",
            badgeTr: "BEKLİYOR",
            fill: "#94a3b8",
            stroke: "#475569",
            textColor: "#0f172a",
          };
  }
}

export type ActiveModalV2 =
  | null
  | { readonly kind: "save-as-ide" }
  | { readonly kind: "tbdy-wizard"; readonly mode: "full" | "spectrum" }
  | {
      readonly kind: "element-dialog";
      readonly dialogId: string;
      readonly entityIds: readonly string[];
    }
  | { readonly kind: "story-settings" }
  | { readonly kind: "ctrl-q-rebar"; readonly targetKind?: string }
  | { readonly kind: "analysis-settings" }
  | { readonly kind: "rebar-pool-16" }
  | { readonly kind: "rc-parameters-15" }
  | { readonly kind: "office-profile" };

export interface CoordinateBoxStateV2 {
  readonly xM: number;
  readonly yM: number;
  readonly zM: number;
  readonly lengthM: number;
  readonly angleDeg: number;
  readonly lockX: boolean;
  readonly lockY: boolean;
  readonly lockZ: boolean;
  readonly originXM: number;
  readonly originYM: number;
}

export interface CommandHistoryEntryV2 {
  readonly id: string;
  readonly rawInput: string;
  readonly resolvedAction: string | null;
  readonly messageTr: string;
  readonly status: "ok" | "info" | "error";
  readonly timestampIso: string;
}

export interface ShellUiSessionStateV2 extends UiSessionStateV2 {
  readonly activeRibbonTabIndex: RibbonTabIndex;
  readonly hoveredEntityId: string | null;
  readonly viewportMode: ViewportModeV2;
  readonly adr055DisplayMode: Adr055DisplayMode;
  readonly activeToolId: string;
  readonly activeModal: ActiveModalV2;
  readonly qaDrawerOpen: boolean;
  readonly qaDrawerTab: QaDrawerTabV2;
  readonly commandHistory: readonly CommandHistoryEntryV2[];
  readonly coordinateBox: CoordinateBoxStateV2;
  readonly planScaleDenominator: 50 | 100 | 200;
  readonly statusMessageTr: string;
  readonly treeSearchQuery: string;
  readonly treeExpandedIds: readonly string[];
  readonly dxfImportRequestSeq: number;
}

// ============================================================================
// 1. 10 ideCAD Statik 11.28 Şerit Sekmesi Kataloğu
// ============================================================================

export interface RibbonCommandItem {
  readonly id: string;
  readonly label: string;
  readonly shortcut?: string;
  readonly actionId: string;
  readonly badge?: string;
  readonly disabled?: boolean;
  readonly tooltipTr: string;
}

export interface RibbonGroupSpec {
  readonly id: string;
  readonly label: string;
  readonly items: readonly RibbonCommandItem[];
}

export interface RibbonTabSpec {
  readonly index: RibbonTabIndex;
  readonly id: string;
  readonly label: string;
  readonly outOfScope: boolean;
  readonly outOfScopeNoteTr?: string;
  readonly groups: readonly RibbonGroupSpec[];
}

export const RIBBON_10_TABS: readonly RibbonTabSpec[] = [
  {
    index: 0,
    id: "betonarme",
    label: "Betonarme",
    outOfScope: false,
    groups: [
      {
        id: "betonarme-aks-kolon-kiris",
        label: "Çerçeve Elemanları",
        items: [
          { id: "cmd-axis", label: "Aks", shortcut: "ak", actionId: "tool:axis", tooltipTr: "Yatay, düşey, eğik veya yay aks oluştur (ak)" },
          { id: "cmd-column", label: "Kolon", shortcut: "kl", actionId: "tool:column", tooltipTr: "Dikdörtgen, dairesel veya poligon kolon yerleştir (kl)" },
          { id: "cmd-beam", label: "Kiriş", shortcut: "kr", actionId: "tool:beam", tooltipTr: "Yüz hizalı 25×50 cm çerçeve kirişi çiz (kr / ki)" },
          { id: "cmd-band", label: "Bant Kiriş", actionId: "tool:band", badge: "Δ=0", tooltipTr: "FEM rijitlik katkısı sıfır konstrüktif bant kiriş (BAND)" },
        ],
      },
      {
        id: "betonarme-perde-doseme",
        label: "Perde & Döşeme",
        items: [
          { id: "cmd-wall", label: "Perde", shortcut: "pr", actionId: "tool:shearWall", tooltipTr: "Taşıyıcı perde / grup perde çekirdek çiz (pr)" },
          { id: "cmd-wall-op", label: "Perde Boşluğu", actionId: "tool:wallOpening", tooltipTr: "Kapı (v=0 sınır çentiği) veya pencere (v>0 iç halka) boşluğu" },
          { id: "cmd-slab", label: "Döşeme", shortcut: "ds", actionId: "tool:slab", tooltipTr: "Plak, nervür, kaset veya konsol döşeme oluştur (ds)" },
          { id: "cmd-slab-op", label: "Döşeme Boşluğu", actionId: "tool:slabOpening", tooltipTr: "Tip-13 döşeme boşluğu ve boşluk donatısı" },
        ],
      },
      {
        id: "betonarme-temel-merdiven",
        label: "Temeller & Merdiven",
        items: [
          { id: "cmd-raft", label: "Radye Temel", shortcut: "rd", actionId: "tool:raft", tooltipTr: "Kirişsiz veya kirişli radye temel oluştur (rd)" },
          { id: "cmd-cont-fnd", label: "Sürekli Temel", actionId: "tool:continuousFoundation", tooltipTr: "Sürekli temel kirişi (tip 12)" },
          { id: "cmd-iso-fnd", label: "Tekil Temel", actionId: "tool:isolatedFoundation", tooltipTr: "Kolon altı tekil temel (tip 28)" },
          { id: "cmd-tie-beam", label: "Bağ Kirişi", actionId: "tool:tieBeam", tooltipTr: "Temel bağ kirişi (tip 15)" },
          { id: "cmd-stair", label: "Merdiven", shortcut: "md", actionId: "tool:stair", tooltipTr: "15 cm / Ø14 şablon veya rota merdiveni (md)" },
        ],
      },
      {
        id: "betonarme-kat-hizli",
        label: "Kat & Tasarım",
        items: [
          { id: "cmd-story-kg", label: "Kat Ayarları", shortcut: "kg", actionId: "modal:story-settings", tooltipTr: "Kat Genel Ayarları (kg)" },
          { id: "cmd-ctrl-q", label: "Betonarme", shortcut: "Ctrl+Q", actionId: "modal:ctrl-q-rebar", tooltipTr: "8 sekme betonarme tasarım ve DS donatı kilidi (Ctrl+Q)" },
        ],
      },
    ],
  },
  {
    index: 1,
    id: "celik",
    label: "Çelik",
    outOfScope: true,
    outOfScopeNoteTr: "ANA-PLAN §3.2 gereği çelik taşıyıcı elemanlar bu sürümde kapsam dışıdır; sekme ideCAD şerit sadakati için korunur.",
    groups: [
      {
        id: "celik-elemanlar",
        label: "Çelik Elemanlar (Kapsam Dışı)",
        items: [
          { id: "cmd-steel-col", label: "Çelik Kolon", actionId: "noop:out-of-scope", badge: "Kapsam Dışı", disabled: true, tooltipTr: "Çelik taşıyıcı elemanlar bu aşamada kapsam dışıdır." },
          { id: "cmd-steel-beam", label: "Çelik Kiriş", actionId: "noop:out-of-scope", badge: "Kapsam Dışı", disabled: true, tooltipTr: "Çelik taşıyıcı elemanlar bu aşamada kapsam dışıdır." },
          { id: "cmd-steel-brace", label: "Çapraz", actionId: "noop:out-of-scope", badge: "Kapsam Dışı", disabled: true, tooltipTr: "Çelik taşıyıcı elemanlar bu aşamada kapsam dışıdır." },
        ],
      },
    ],
  },
  {
    index: 2,
    id: "birlesim",
    label: "Birleşim",
    outOfScope: true,
    outOfScopeNoteTr: "ANA-PLAN §3.2 gereği çelik birleşim makroları bu sürümde kapsam dışıdır; betonarme düğüm birleşimleri Betonarme sekmesindedir.",
    groups: [
      {
        id: "birlesim-makrolari",
        label: "Çelik Birleşimler (Kapsam Dışı)",
        items: [
          { id: "cmd-conn-base", label: "Kolon Ayağı", actionId: "noop:out-of-scope", badge: "Kapsam Dışı", disabled: true, tooltipTr: "Çelik birleşimler bu aşamada kapsam dışıdır." },
          { id: "cmd-conn-moment", label: "Moment Aktaran", actionId: "noop:out-of-scope", badge: "Kapsam Dışı", disabled: true, tooltipTr: "Çelik birleşimler bu aşamada kapsam dışıdır." },
        ],
      },
    ],
  },
  {
    index: 3,
    id: "objeler",
    label: "Objeler",
    outOfScope: false,
    groups: [
      {
        id: "objeler-yardimci",
        label: "Yardımcı & Sınırlar",
        items: [
          { id: "cmd-obj-axis", label: "Aks Çiz", shortcut: "ak", actionId: "tool:axis", tooltipTr: "Aks çizim aracı" },
          { id: "cmd-slab-edge", label: "Döşeme Kenarı", actionId: "tool:slabEdge", tooltipTr: "Statik döşeme veya radye kenarı çiz" },
          { id: "cmd-design-axis", label: "Hesap Aksı", actionId: "tool:designAxis", tooltipTr: "X/Y betonarme hesap aksı (döşeme / radye / merdiven)" },
          { id: "cmd-stair-support", label: "Merdiven Mesnedi", actionId: "tool:stairSupport", tooltipTr: "Merdiven kenar mesnet koşullarını belirle" },
        ],
      },
      {
        id: "objeler-yukler",
        label: "Yük & Bölme Duvarı",
        items: [
          { id: "cmd-line-load", label: "Çizgisel Yük", badge: "10030", actionId: "tool:lineLoad10030", tooltipTr: "Döşeme üzerine çizgisel duvar yükü (10030 rotası)" },
          { id: "cmd-soil-load", label: "Toprak / Su Yükü", badge: "4431", actionId: "tool:soilLoad4431", tooltipTr: "Bodrum perdesine global üst kotlu toprak/su yükü (4431)" },
          { id: "cmd-dw-wall", label: "Bölme Duvarı", badge: "DW", actionId: "tool:partitionWall", tooltipTr: "Taşıyıcı olmayan bölme duvarı (DW — perde ile karışmaz)" },
        ],
      },
    ],
  },
  {
    index: 4,
    id: "degistir",
    label: "Değiştir",
    outOfScope: false,
    groups: [
      {
        id: "degistir-duzenleme",
        label: "Geometri Düzenleme",
        items: [
          { id: "cmd-select", label: "Seç", shortcut: "Esc", actionId: "tool:select", tooltipTr: "Seçim moduna dön (Esc)" },
          { id: "cmd-props", label: "Özellikler", shortcut: "Ctrl+E", actionId: "action:open-properties", tooltipTr: "Seçili elemanın ayar penceresini aç (Ctrl+E)" },
          { id: "cmd-undo", label: "Geri Al", shortcut: "Ctrl+Z", actionId: "action:undo", tooltipTr: "Son kalıcı belge komutunu geri al" },
          { id: "cmd-redo", label: "Yinele", shortcut: "Ctrl+Y", actionId: "action:redo", tooltipTr: "Geri alınan belge komutunu yinele" },
        ],
      },
      {
        id: "degistir-kat-adlandirma",
        label: "Kat & Adlandırma",
        items: [
          { id: "cmd-story-copy", label: "Kat Kopyala", shortcut: "kk", actionId: "modal:story-settings", tooltipTr: "Filtreli kat kopyalama ve kat yönetimi" },
          { id: "cmd-auto-name", label: "Otomatik Adlandır", actionId: "action:auto-name", tooltipTr: "Objeleri ADR-048 düzenine göre adlandır" },
        ],
      },
    ],
  },
  {
    index: 5,
    id: "araclar",
    label: "Araçlar",
    outOfScope: false,
    groups: [
      {
        id: "araclar-denetim",
        label: "Denetim & Büro Standardı",
        items: [
          { id: "cmd-gk", label: "Geometri Kontrolü", shortcut: "GK", actionId: "drawer:gk", tooltipTr: "15 maddeli ideCAD Geometri Kontrolünü çalıştır (gk)" },
          { id: "cmd-qa", label: "QA v2.0 (G1..G6)", actionId: "drawer:qa", tooltipTr: "6 kapılı büro yapısal iç denetim karnesi" },
          { id: "cmd-profile", label: "Büro Profili", badge: "ADR-057", actionId: "modal:office-profile", tooltipTr: "4 katmanlı Akdağmadeni / C25 Ekonomi büro profili denetimi" },
        ],
      },
      {
        id: "araclar-olcum-aktarim",
        label: "Ölçüm & DWG/DXF",
        items: [
          { id: "cmd-measure", label: "Mesafe Ölç", actionId: "tool:measure", tooltipTr: "İki nokta arası serbest mesafe ve açı ölçümü" },
          { id: "cmd-dwg-ingest", label: "DWG/DXF Taslak", actionId: "action:dwg-ingest", tooltipTr: "Mimari DWG/DXF'ten 3-yollu koruma ile taslak al" },
        ],
      },
    ],
  },
  {
    index: 6,
    id: "ayarlar",
    label: "Ayarlar",
    outOfScope: false,
    groups: [
      {
        id: "ayarlar-proje-kat",
        label: "Kat & Malzeme",
        items: [
          { id: "cmd-ayar-kg", label: "Kat Genel Ayarları", shortcut: "kg", actionId: "modal:story-settings", tooltipTr: "Kat yüksekliği, kot, HYK ve rijit bodrum ayarları" },
          { id: "cmd-ayar-rebar", label: "Donatı Seçimi", badge: "16 Sekme", actionId: "modal:rebar-pool-16", tooltipTr: "16 sekmeli donatı çap havuzu (Ø8/Ø10/Ø14)" },
          { id: "cmd-ayar-rc-param", label: "Betonarme Param.", badge: "15", actionId: "modal:rc-parameters-15", tooltipTr: "15 Betonarme parametre diyaloğu" },
        ],
      },
      {
        id: "ayarlar-birim-analiz",
        label: "Birim & Analiz",
        items: [
          { id: "cmd-ayar-analiz", label: "Analiz Ayarları", badge: "11 Sekme", actionId: "modal:analysis-settings", tooltipTr: "11 sekmeli Analiz Ayarları (Yarı Rijit, Ritz, Zemin)" },
          { id: "cmd-ayar-tbdy", label: "TBDY 2018 Sihirbazı", badge: "15 Adım", actionId: "modal:tbdy-full", tooltipTr: "32 düğümlü tam TBDY 2018 Deprem Parametreleri Sihirbazı" },
        ],
      },
    ],
  },
  {
    index: 7,
    id: "goruntu",
    label: "Görüntü",
    outOfScope: false,
    groups: [
      {
        id: "goruntu-pencere",
        label: "Pencere Düzeni (ADR-055)",
        items: [
          { id: "cmd-vp-dual", label: "2B + 3B Çift", actionId: "viewport:dual-2d-3d", tooltipTr: "Sol 2B Kalıp + Sağ 3B Perspektif eşzamanlı pencere" },
          { id: "cmd-vp-2d", label: "Yalnız 2B Kalıp", actionId: "viewport:2d-only", tooltipTr: "Tam ekran 2B kalıp planı" },
          { id: "cmd-vp-3d", label: "Yalnız 3B Perspektif", actionId: "viewport:3d-only", tooltipTr: "Tam ekran 3B perspektif ve analiz modeli" },
        ],
      },
      {
        id: "goruntu-mod",
        label: "3B Gösterim & Tema",
        items: [
          { id: "cmd-mode-solid", label: "Katı Model", actionId: "adr055:solid", tooltipTr: "Standart katı 3B taşıyıcı görünümü" },
          { id: "cmd-mode-def", label: "Tüm Yetersizlikler", badge: "ADR-055", actionId: "adr055:all-deficiencies", tooltipTr: "Yeşil=YETERLİ, Kırmızı=YETERSİZ, Amber=UYARI" },
          { id: "cmd-mode-anal", label: "Analiz Modeli", actionId: "adr055:analysis-model", tooltipTr: "Çubuk düğüm eksenleri ve kabuk ağ görünümü" },
          { id: "cmd-fit", label: "Görünümü Sığdır", actionId: "action:fit-view", tooltipTr: "2B ve 3B kameraları yapı sınırlarına ortala" },
          { id: "cmd-theme", label: "Açık / Koyu Tema", actionId: "action:toggle-theme", tooltipTr: "Modern Açık ve Koyu CAD temaları arasında geçiş" },
        ],
      },
    ],
  },
  {
    index: 8,
    id: "analiz-ve-tasarim",
    label: "Analiz ve Tasarım",
    outOfScope: false,
    groups: [
      {
        id: "analiz-calistir",
        label: "Analiz & Deprem",
        items: [
          { id: "cmd-f9", label: "Analiz + Tasarım", shortcut: "F9", actionId: "action:pre-analysis", tooltipTr: "Hızlı 3B Ön Analiz ve SolveRequest paketi (F9)" },
          { id: "cmd-tbdy-full", label: "TBDY 2018 Sihirbazı", actionId: "modal:tbdy-full", tooltipTr: "15 adımlı TBDY 2018 Deprem Parametreleri Sihirbazı" },
          { id: "cmd-tbdy-spec", label: "Tasarım Spektrumu", badge: "4 Adım", actionId: "modal:tbdy-spectrum", tooltipTr: "4 adımlı Tasarım Spektrumu mini sihirbazı" },
          { id: "cmd-analiz-settings", label: "Analiz Ayarları", actionId: "modal:analysis-settings", tooltipTr: "11 sekmeli Analiz Ayarları" },
        ],
      },
      {
        id: "analiz-sonuc-goruntuleme",
        label: "Sonuç Görüntüleme & Betonarme",
        items: [
          { id: "cmd-ctrl-q-tab", label: "Betonarme Tasarım", shortcut: "Ctrl+Q", actionId: "modal:ctrl-q-rebar", tooltipTr: "Kolon/Kiriş/Perde/Döşeme/Radye/Merdiven betonarme tabloları (Ctrl+Q)" },
          { id: "cmd-def-view", label: "Tüm Yetersizlikler", badge: "ADR-055", actionId: "adr055:all-deficiencies", tooltipTr: "3B pencerede tüm yetersizlikleri renklendir" },
          { id: "cmd-pre-drawer", label: "Ön Analiz Özeti", actionId: "drawer:pre-analysis", tooltipTr: "Hızlı 3B Ön Analiz & SolveRequest çekmecesini aç" },
        ],
      },
    ],
  },
  {
    index: 9,
    id: "raporlar-ve-cizimler",
    label: "Raporlar & Çizimler",
    outOfScope: false,
    groups: [
      {
        id: "raporlar-metraj-qa",
        label: "Metraj & Denetim Raporları",
        items: [
          { id: "cmd-takeoff", label: "Gerçek Metraj", actionId: "drawer:takeoff", tooltipTr: "Net beton (m³), kalıp (m²) ve demir (kg) metraj raporu" },
          { id: "cmd-qa-report", label: "QA v2.0 Karnesi", actionId: "drawer:qa", tooltipTr: "6 kapılı G1..G6 mühendislik denetim karnesi" },
          { id: "cmd-gk-report", label: "GK 15-Madde", shortcut: "GK", actionId: "drawer:gk", tooltipTr: "15 maddeli Geometri Kontrolü raporu" },
        ],
      },
      {
        id: "cizimler-farkli-kaydet",
        label: "Çıktı & Farklı Kaydet",
        items: [
          { id: "cmd-save-as-ide", label: "Farklı Kaydet (.ide)", badge: "v10/v11", actionId: "modal:save-as-ide", tooltipTr: "Dış donörsüz .ide10, .ide11 veya kayıpsız .hsyncad kaydet" },
          { id: "cmd-plan-sheet", label: "Kalıp Planı", actionId: "viewport:2d-only", tooltipTr: "Aktif kat 2B kalıp planı görünümüne geç" },
        ],
      },
    ],
  },
] as const;

// ============================================================================
// 2. Komut Satırı & Kısayol Çözümleyici
// ============================================================================

export interface ResolvedShortcutCommand {
  readonly shortcut: string;
  readonly actionId: string;
  readonly labelTr: string;
}

const SHORTCUT_TABLE: Readonly<Record<string, ResolvedShortcutCommand>> = {
  ak: { shortcut: "ak", actionId: "tool:axis", labelTr: "Aks çizim aracı etkinleştirildi." },
  aks: { shortcut: "ak", actionId: "tool:axis", labelTr: "Aks çizim aracı etkinleştirildi." },
  kl: { shortcut: "kl", actionId: "tool:column", labelTr: "Kolon yerleştirme aracı etkinleştirildi." },
  kolon: { shortcut: "kl", actionId: "tool:column", labelTr: "Kolon yerleştirme aracı etkinleştirildi." },
  kr: { shortcut: "kr", actionId: "tool:beam", labelTr: "Kiriş (25×50) çizim aracı etkinleştirildi." },
  ki: { shortcut: "ki", actionId: "tool:beam", labelTr: "Kiriş (25×50) çizim aracı etkinleştirildi." },
  kiris: { shortcut: "kr", actionId: "tool:beam", labelTr: "Kiriş (25×50) çizim aracı etkinleştirildi." },
  pr: { shortcut: "pr", actionId: "tool:shearWall", labelTr: "Perde çizim aracı etkinleştirildi." },
  perde: { shortcut: "pr", actionId: "tool:shearWall", labelTr: "Perde çizim aracı etkinleştirildi." },
  ds: { shortcut: "ds", actionId: "tool:slab", labelTr: "Döşeme oluşturma aracı etkinleştirildi." },
  doseme: { shortcut: "ds", actionId: "tool:slab", labelTr: "Döşeme oluşturma aracı etkinleştirildi." },
  rd: { shortcut: "rd", actionId: "tool:raft", labelTr: "Radye temel aracı etkinleştirildi." },
  radye: { shortcut: "rd", actionId: "tool:raft", labelTr: "Radye temel aracı etkinleştirildi." },
  md: { shortcut: "md", actionId: "tool:stair", labelTr: "Merdiven (15 cm / Ø14) aracı etkinleştirildi." },
  merdiven: { shortcut: "md", actionId: "tool:stair", labelTr: "Merdiven (15 cm / Ø14) aracı etkinleştirildi." },
  kg: { shortcut: "kg", actionId: "modal:story-settings", labelTr: "Kat Genel Ayarları penceresi açıldı." },
  kk: { shortcut: "kk", actionId: "modal:story-settings", labelTr: "Kat Kopyala / Kat Ayarları açıldı." },
  gk: { shortcut: "gk", actionId: "drawer:gk", labelTr: "15 maddeli Geometri Kontrolü açıldı." },
  qa: { shortcut: "qa", actionId: "drawer:qa", labelTr: "QA v2.0 (G1..G6) denetim çekmecesi açıldı." },
  mt: { shortcut: "mt", actionId: "drawer:takeoff", labelTr: "Gerçek metraj raporu açıldı." },
  metraj: { shortcut: "metraj", actionId: "drawer:takeoff", labelTr: "Gerçek metraj raporu açıldı." },
  f9: { shortcut: "F9", actionId: "action:pre-analysis", labelTr: "Hızlı 3B Ön Analiz & SolveRequest başlatıldı." },
  "ctrl+e": { shortcut: "Ctrl+E", actionId: "action:open-properties", labelTr: "Seçili eleman özellik diyaloğu açıldı." },
  "ctrl+q": { shortcut: "Ctrl+Q", actionId: "modal:ctrl-q-rebar", labelTr: "Betonarme tasarım ve DS donatı kilidi penceresi açıldı." },
  tbdy: { shortcut: "tbdy", actionId: "modal:tbdy-full", labelTr: "TBDY 2018 Deprem Parametreleri Sihirbazı açıldı." },
  "2b3b": { shortcut: "2b3b", actionId: "viewport:dual-2d-3d", labelTr: "ADR-055 2B+3B çift pencere görünümüne geçildi." },
  "2b": { shortcut: "2b", actionId: "viewport:2d-only", labelTr: "Yalnız 2B Kalıp Planı görünümüne geçildi." },
  "3b": { shortcut: "3b", actionId: "viewport:3d-only", labelTr: "Yalnız 3B Perspektif görünümüne geçildi." },
  tema: { shortcut: "tema", actionId: "action:toggle-theme", labelTr: "Açık/Koyu tema değiştirildi." },
  kaydet: { shortcut: "kaydet", actionId: "modal:save-as-ide", labelTr: "Farklı Kaydet (.ide10 / .ide11 / .hsyncad) modalı açıldı." },
  ide: { shortcut: "ide", actionId: "modal:save-as-ide", labelTr: "Farklı Kaydet (.ide10 / .ide11 / .hsyncad) modalı açıldı." },
  dwg: { shortcut: "dwg", actionId: "action:dwg-ingest", labelTr: "Mimari DWG/DXF içe aktarım dosya seçicisi tetiklendi." },
  dxf: { shortcut: "dxf", actionId: "action:dwg-ingest", labelTr: "Mimari DWG/DXF içe aktarım dosya seçicisi tetiklendi." },
  esc: { shortcut: "Esc", actionId: "tool:select", labelTr: "Seçim aracına dönüldü." },
};

export function resolveCommandShortcut(rawInput: string): ResolvedShortcutCommand | null {
  const normalized = rawInput
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c");

  if (!normalized) {
    return null;
  }
  return SHORTCUT_TABLE[normalized] ?? null;
}

// ============================================================================
// 3. Yapı Ağacı Projeksiyonu (Tasarım + Sonuç Birebir ideCAD Hiyerarşisi)
// ============================================================================

export type StructureTreeNodeKind =
  | "root"
  | "folder"
  | "material"
  | "section"
  | "analysis-info"
  | "floor"
  | "error-item"
  | "entity"
  | "wall-group";

export interface StructureTreeNodeV2 {
  readonly id: string;
  readonly label: string;
  readonly secondaryText?: string;
  readonly kind: StructureTreeNodeKind;
  readonly badgeCount?: number;
  readonly badgeTone?: "neutral" | "pass" | "warn" | "fail";
  readonly entityId?: string;
  readonly entityKind?: AnyGraphEntityV2["kind"];
  readonly floorId?: string;
  readonly dialogId?: string;
  readonly children: readonly StructureTreeNodeV2[];
}

function entityDialogIdForKind(kind: AnyGraphEntityV2["kind"], foundationKind?: string): string {
  switch (kind) {
    case "axis":
      return "axis-settings";
    case "column":
      return "column-settings";
    case "beam":
      return "beam-11";
    case "band":
      return "band-beam-settings";
    case "shearWall":
      return "wall-panel-settings";
    case "slab":
      return "slab-settings";
    case "stair":
      return "stair-settings";
    case "opening":
      return "wall-opening-6tab";
    case "foundation":
      if (foundationKind === "continuous") return "continuous-footing-settings";
      if (foundationKind === "isolated") return "pad-footing-settings";
      if (foundationKind === "tieBeam") return "tie-beam-settings";
      return "raft-settings";
    default:
      return "load-definition-settings";
  }
}

function filterTreeByQuery(
  nodes: readonly StructureTreeNodeV2[],
  queryLower: string,
): StructureTreeNodeV2[] {
  if (!queryLower) {
    return [...nodes];
  }
  const out: StructureTreeNodeV2[] = [];
  for (const node of nodes) {
    const filteredChildren = filterTreeByQuery(node.children, queryLower);
    const selfMatches =
      node.label.toLowerCase().includes(queryLower) ||
      (node.secondaryText?.toLowerCase().includes(queryLower) ?? false);
    if (selfMatches || filteredChildren.length > 0) {
      out.push({
        ...node,
        children: selfMatches && filteredChildren.length === 0 ? node.children : filteredChildren,
      });
    }
  }
  return out;
}

export function buildStructureTree(
  doc: HsyncadDocumentV2,
  activeFloorId: string,
  searchQuery = "",
  gkReport?: GeometryCheckReport | null,
  qaReport?: QaV2AuditReport | null,
): readonly StructureTreeNodeV2[] {
  const g = doc.graph;
  const floorNameById = new Map(g.floors.map((f) => [f.id, f.name]));

  // Benzersiz kesit kataloğu özeti
  const sectionLabels = new Map<string, { label: string; count: number }>();
  const bumpSection = (key: string, label: string): void => {
    const existing = sectionLabels.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      sectionLabels.set(key, { label, count: 1 });
    }
  };
  for (const c of g.columns) {
    const lbl =
      c.sectionKind === "circle"
        ? `Kolon Ø${Math.round((c.diameterM ?? c.bM) * 100)} cm`
        : c.sectionKind === "polygon"
          ? `Poligon Kolon (${Math.round(c.bM * 100)}×${Math.round(c.hM * 100)})`
          : `Kolon ${Math.round(c.bM * 100)}×${Math.round(c.hM * 100)} cm`;
    bumpSection(`col:${lbl}`, lbl);
  }
  for (const b of g.beams) {
    const lbl = `Kiriş ${Math.round(b.bM * 100)}×${Math.round(b.hM * 100)} cm`;
    bumpSection(`bm:${lbl}`, lbl);
  }
  for (const w of g.shearWalls) {
    const lenCm = Math.round(Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) * 100);
    const lbl = `Perde ${Math.round(w.thicknessM * 100)}×${lenCm} cm`;
    bumpSection(`sw:${lbl}`, lbl);
  }

  const continuousFoundations = g.foundations.filter((f) => f.foundationKind === "continuous");
  const isolatedFoundations = g.foundations.filter((f) => f.foundationKind === "isolated");
  const raftFoundations = g.foundations.filter((f) => f.foundationKind === "raft");
  const tieBeams = g.foundations.filter((f) => f.foundationKind === "tieBeam");

  // Perde Grubu (PG*)
  const wallGroupsMap = new Map<string, typeof g.shearWalls>();
  for (const w of g.shearWalls) {
    if (!w.groupCoreId) {
      continue;
    }
    const list = wallGroupsMap.get(w.groupCoreId) ?? [];
    list.push(w);
    wallGroupsMap.set(w.groupCoreId, list);
  }

  const projectErrorNodes: StructureTreeNodeV2[] = [];
  if (gkReport) {
    for (const item of gkReport.items) {
      projectErrorNodes.push({
        id: `err-gk-${item.checkIndex}-${item.elementIds.join("_") || "gen"}`,
        label: `[GK-${item.checkIndex}] ${item.idecadLabel}`,
        secondaryText: item.message,
        kind: "error-item",
        badgeTone: item.severity === "error" ? "fail" : "warn",
        entityId: item.elementIds[0],
        children: [],
      });
    }
  }
  if (qaReport) {
    for (const gate of qaReport.gates) {
      for (const finding of gate.findings) {
        projectErrorNodes.push({
          id: `err-qa-${gate.gateId}-${finding.code}-${finding.elementIds.join("_") || "gen"}`,
          label: `[${gate.gateId}] ${finding.code}`,
          secondaryText: finding.message,
          kind: "error-item",
          badgeTone: finding.severity === "error" ? "fail" : "warn",
          entityId: finding.elementIds[0],
          children: [],
        });
      }
    }
  }

  const totalErrorCount =
    (gkReport?.errorCount ?? 0) + (qaReport?.totalErrors ?? 0);
  const totalWarnCount =
    (gkReport?.warningCount ?? 0) + (qaReport?.totalWarnings ?? 0);

  const designRoot: StructureTreeNodeV2 = {
    id: "root-tasarim",
    label: "Tasarım",
    kind: "root",
    children: [
      {
        id: "tasarim-malzemeler",
        label: "Malzemeler",
        kind: "folder",
        badgeCount: g.materials.length,
        children: g.materials.map((m) => ({
          id: `mat-${m.id}`,
          label: m.name,
          secondaryText:
            m.kind === "concrete"
              ? `fck=${m.fckMpa.value ?? "—"} MPa · γ=${m.unitWeightTfM3.value ?? "—"} tf/m³`
              : `fyk=${m.fykMpa.value ?? "—"} MPa`,
          kind: "material",
          dialogId: "office-profile",
          children: [],
        })),
      },
      {
        id: "tasarim-kesitler",
        label: "Kesitler",
        kind: "folder",
        badgeCount: sectionLabels.size,
        children: [...sectionLabels.entries()].map(([key, val]) => ({
          id: `sec-${key}`,
          label: val.label,
          secondaryText: `${val.count} adet`,
          kind: "section",
          children: [],
        })),
      },
      {
        id: "tasarim-analiz-modeli",
        label: "Analiz Modeli",
        kind: "folder",
        children: [
          {
            id: "am-diyafram",
            label: "Diyafram",
            secondaryText:
              g.analysisSettings.tabs.diaphragm.mode.value === "rigid"
                ? "Tam Rijit"
                : "Yarı Rijit",
            kind: "analysis-info",
            dialogId: "analysis-settings",
            children: [],
          },
          {
            id: "am-mesh",
            label: "Sonlu Eleman Ağları",
            secondaryText: `D:${Math.round((g.analysisSettings.tabs.finiteElementMesh.slabMeshSizeM.value ?? 0.4) * 100)} / P:${Math.round((g.analysisSettings.tabs.finiteElementMesh.wallMeshSizeM.value ?? 0.4) * 100)} / R:${Math.round((g.analysisSettings.tabs.finiteElementMesh.raftMeshSizeM.value ?? 0.5) * 100)} cm`,
            kind: "analysis-info",
            dialogId: "analysis-settings",
            children: [],
          },
          {
            id: "am-band-info",
            label: "Bant Kirişler (BAND)",
            secondaryText: `${g.bandBeams.length} adet (FEM rijitliği = 0)`,
            kind: "analysis-info",
            children: [],
          },
        ],
      },
      {
        id: "tasarim-analiz",
        label: "Analiz",
        kind: "folder",
        children: [
          {
            id: "an-durum",
            label: "Çözüm Durumu",
            secondaryText:
              g.analysisCache.status === "valid"
                ? g.analysisCache.source === "idecad_f9"
                  ? "Güncel (ideCAD F9)"
                  : "Ön Analiz (Resmi Değildir)"
                : g.analysisCache.status === "stale"
                  ? "Bayat (Yeniden Çözüm Gerekli)"
                  : "Henüz Çözülmedi",
            kind: "analysis-info",
            badgeTone:
              g.analysisCache.status === "valid"
                ? "pass"
                : g.analysisCache.status === "stale"
                  ? "warn"
                  : "neutral",
            children: [],
          },
          {
            id: "an-tbdy",
            label: "TBDY 2018 Parametreleri",
            secondaryText:
              g.analysisSettings.tabs.tbdySeismic.dts.value
                ? `DTS=${g.analysisSettings.tabs.tbdySeismic.dts.value} · Zemin=${g.analysisSettings.tabs.tbdySeismic.soilClass.value ?? "—"}`
                : "Sihirbaz bekleniyor",
            kind: "analysis-info",
            dialogId: "tbdy-wizard",
            children: [],
          },
        ],
      },
      {
        id: "tasarim-cizimler-katlar",
        label: "Çizimler (Katlar)",
        kind: "folder",
        badgeCount: g.floors.length,
        children: [...g.floors]
          .sort((a, b) => b.index - a.index)
          .map((floor) => ({
            id: `floor-node-${floor.id}`,
            label: floor.name,
            secondaryText: `Kot ${floor.elevationM.toFixed(2)} m · H=${floor.heightM.toFixed(2)} m${floor.id === activeFloorId ? " (Aktif)" : ""}`,
            kind: "floor",
            floorId: floor.id,
            dialogId: "story-kg",
            children: [],
          })),
      },
    ],
  };

  const resultRoot: StructureTreeNodeV2 = {
    id: "root-sonuc",
    label: "Sonuç",
    kind: "root",
    children: [
      {
        id: "sonuc-proje-hatalari",
        label: "Proje Hataları",
        kind: "folder",
        badgeCount: projectErrorNodes.length,
        badgeTone:
          totalErrorCount > 0 ? "fail" : totalWarnCount > 0 ? "warn" : "pass",
        children: projectErrorNodes,
      },
      {
        id: "sonuc-dosemeler",
        label: "Döşemeler",
        kind: "folder",
        badgeCount: g.slabs.length,
        children: g.slabs.map((s) => ({
          id: `ent-${s.id}`,
          label: s.name,
          secondaryText: `${floorNameById.get(s.floorId) ?? s.floorId} · h=${Math.round(s.thicknessM * 100)} cm`,
          kind: "entity",
          entityId: s.id,
          entityKind: "slab",
          floorId: s.floorId,
          dialogId: entityDialogIdForKind("slab"),
          children: [],
        })),
      },
      {
        id: "sonuc-kirisler",
        label: "Kirişler",
        kind: "folder",
        badgeCount: g.beams.length + g.bandBeams.length,
        children: [
          ...g.beams.map((b) => ({
            id: `ent-${b.id}`,
            label: b.name,
            secondaryText: `${floorNameById.get(b.floorId) ?? b.floorId} · ${Math.round(b.bM * 100)}×${Math.round(b.hM * 100)}`,
            kind: "entity" as const,
            entityId: b.id,
            entityKind: "beam" as const,
            floorId: b.floorId,
            dialogId: entityDialogIdForKind("beam"),
            children: [],
          })),
          ...g.bandBeams.map((bb) => ({
            id: `ent-${bb.id}`,
            label: `${bb.name} (BAND)`,
            secondaryText: `${floorNameById.get(bb.floorId) ?? bb.floorId} · ${Math.round(bb.bM * 100)}×${Math.round(bb.hM * 100)} · Δ=0`,
            kind: "entity" as const,
            entityId: bb.id,
            entityKind: "band" as const,
            floorId: bb.floorId,
            dialogId: entityDialogIdForKind("band"),
            children: [],
          })),
        ],
      },
      {
        id: "sonuc-kolonlar",
        label: "Kolonlar",
        kind: "folder",
        badgeCount: g.columns.length,
        children: g.columns.map((c) => ({
          id: `ent-${c.id}`,
          label: c.name,
          secondaryText: `${floorNameById.get(c.floorId) ?? c.floorId} · ${c.sectionKind === "circle" ? `Ø${Math.round((c.diameterM ?? c.bM) * 100)}` : `${Math.round(c.bM * 100)}×${Math.round(c.hM * 100)}`}`,
          kind: "entity",
          entityId: c.id,
          entityKind: "column",
          floorId: c.floorId,
          dialogId: entityDialogIdForKind("column"),
          children: [],
        })),
      },
      {
        id: "sonuc-perdeler",
        label: "Perdeler",
        kind: "folder",
        badgeCount: g.shearWalls.length,
        children: g.shearWalls.map((w) => {
          const ops = g.openings.filter((o) => o.ownerKind === "shearWall" && o.hostId === w.id);
          return {
            id: `ent-${w.id}`,
            label: w.name,
            secondaryText: `${floorNameById.get(w.floorId) ?? w.floorId} · t=${Math.round(w.thicknessM * 100)} cm${ops.length > 0 ? ` · ${ops.length} boşluk` : ""}`,
            kind: "entity",
            entityId: w.id,
            entityKind: "shearWall",
            floorId: w.floorId,
            dialogId: entityDialogIdForKind("shearWall"),
            children: ops.map((op) => ({
              id: `ent-${op.id}`,
              label: op.name,
              secondaryText: op.ownerKind === "shearWall" && op.boundaryKind === "bottomNotch_v0" ? "Kapı (v=0 çentik)" : "Pencere (v>0 delik)",
              kind: "entity",
              entityId: op.id,
              entityKind: "opening",
              floorId: op.floorId,
              dialogId: entityDialogIdForKind("opening"),
              children: [],
            })),
          };
        }),
      },
      {
        id: "sonuc-perde-grubu",
        label: "Perde Grubu",
        kind: "folder",
        badgeCount: wallGroupsMap.size,
        children: [...wallGroupsMap.entries()].map(([groupId, walls]) => ({
          id: `pg-${groupId}`,
          label: `${groupId} (${walls.length} perde)`,
          secondaryText: walls.map((w) => w.name).join(", "),
          kind: "wall-group",
          entityId: walls[0]?.id,
          children: walls.map((w) => ({
            id: `pg-${groupId}-${w.id}`,
            label: w.name,
            secondaryText: `${floorNameById.get(w.floorId) ?? w.floorId}`,
            kind: "entity",
            entityId: w.id,
            entityKind: "shearWall",
            floorId: w.floorId,
            dialogId: entityDialogIdForKind("shearWall"),
            children: [],
          })),
        })),
      },
      {
        id: "sonuc-surekli-temel",
        label: "Sürekli Temel",
        kind: "folder",
        badgeCount: continuousFoundations.length,
        children: continuousFoundations.map((f) => ({
          id: `ent-${f.id}`,
          label: f.name,
          secondaryText: `${Math.round(f.widthM * 100)}×${Math.round(f.heightM * 100)} cm`,
          kind: "entity",
          entityId: f.id,
          entityKind: "foundation",
          floorId: f.floorId,
          dialogId: entityDialogIdForKind("foundation", "continuous"),
          children: [],
        })),
      },
      {
        id: "sonuc-tekil-temel",
        label: "Tekil Temel",
        kind: "folder",
        badgeCount: isolatedFoundations.length,
        children: isolatedFoundations.map((f) => ({
          id: `ent-${f.id}`,
          label: f.name,
          secondaryText: `${Math.round(f.lxM * 100)}×${Math.round(f.lyM * 100)}×${Math.round(f.heightM * 100)} cm`,
          kind: "entity",
          entityId: f.id,
          entityKind: "foundation",
          floorId: f.floorId,
          dialogId: entityDialogIdForKind("foundation", "isolated"),
          children: [],
        })),
      },
      {
        id: "sonuc-radye-dosemeler",
        label: "Radye Döşemeler",
        kind: "folder",
        badgeCount: raftFoundations.length,
        children: raftFoundations.map((f) => ({
          id: `ent-${f.id}`,
          label: f.name,
          secondaryText: `h=${Math.round(f.thicknessM * 100)} cm · Ampatman=${Math.round(f.ampatmanM * 100)} cm`,
          kind: "entity",
          entityId: f.id,
          entityKind: "foundation",
          floorId: f.floorId,
          dialogId: entityDialogIdForKind("foundation", "raft"),
          children: [],
        })),
      },
      {
        id: "sonuc-temel-bag-kirisleri",
        label: "Temel Bağ Kirişleri",
        kind: "folder",
        badgeCount: tieBeams.length,
        children: tieBeams.map((f) => ({
          id: `ent-${f.id}`,
          label: f.name,
          secondaryText: `${Math.round(f.bM * 100)}×${Math.round(f.hM * 100)} cm`,
          kind: "entity",
          entityId: f.id,
          entityKind: "foundation",
          floorId: f.floorId,
          dialogId: entityDialogIdForKind("foundation", "tieBeam"),
          children: [],
        })),
      },
      {
        id: "sonuc-merdivenler",
        label: "Merdivenler",
        kind: "folder",
        badgeCount: g.stairs.length,
        children: g.stairs.map((st) => ({
          id: `ent-${st.id}`,
          label: st.name,
          secondaryText: `${floorNameById.get(st.floorId) ?? st.floorId} · h=${Math.round(st.slabThicknessM * 100)} cm · Ø${st.mainBarDiaMm} · 2323=${st.smartConnect2323 ? "1" : "0"}`,
          kind: "entity",
          entityId: st.id,
          entityKind: "stair",
          floorId: st.floorId,
          dialogId: entityDialogIdForKind("stair"),
          children: [],
        })),
      },
    ],
  };

  return filterTreeByQuery([designRoot, resultRoot], searchQuery.trim().toLowerCase());
}

// ============================================================================
// 4. Gerçek 3B İzometrik/Perspektif Projeksiyon Yardımcıları
// ============================================================================

export interface Point3DInput {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Camera3DParams {
  readonly azimuthDeg: number;
  readonly elevationDeg: number;
  readonly distanceM: number;
}

export interface ViewportSize {
  readonly width: number;
  readonly height: number;
}

export interface Projected2DPoint {
  readonly sx: number;
  readonly sy: number;
  readonly depth: number;
}

export function project3DPoint(
  point: Point3DInput,
  target: Point3DInput,
  camera: Camera3DParams,
  viewport: ViewportSize,
): Projected2DPoint {
  const az = (camera.azimuthDeg * Math.PI) / 180;
  const el = (camera.elevationDeg * Math.PI) / 180;

  const dx = point.x - target.x;
  const dy = point.y - target.y;
  const dz = point.z - target.z;

  // Z ekseni düşey yukarı; yatay düzlem (X, Y)
  const cosAz = Math.cos(az);
  const sinAz = Math.sin(az);
  const cosEl = Math.cos(el);
  const sinEl = Math.sin(el);

  const rx = dx * cosAz - dy * sinAz;
  const ry = dx * sinAz + dy * cosAz;

  const camX = rx;
  const camY = dz * cosEl - ry * sinEl;
  const camZ = ry * cosEl + dz * sinEl + Math.max(4, camera.distanceM);

  const safeDepth = Math.max(1.5, camZ);
  const focal = Math.min(viewport.width, viewport.height) * 1.15;
  const scale = focal / safeDepth;

  return {
    sx: viewport.width / 2 + camX * scale,
    sy: viewport.height / 2 - camY * scale,
    depth: safeDepth,
  };
}

// ============================================================================
// 5. Farklı Kaydet Ön-Bildirim Kapısı (KARAR-D03 & O10 SHA-256)
// ============================================================================

export interface DisclosureItemV2 {
  readonly code: string;
  readonly severity: "blocking" | "warning" | "info";
  readonly affectedIds: readonly string[];
  readonly messageTr: string;
}

export interface PreDownloadDisclosure {
  readonly format: SaveAsFormatV2;
  readonly formatLabelTr: string;
  readonly targetHeaderTag: string;
  readonly donorRequired: false;
  readonly canDownload: boolean;
  readonly requiresWarningAck: boolean;
  readonly sha256: DocumentHashesV2;
  readonly blockingIssues: readonly DisclosureItemV2[];
  readonly warnings: readonly DisclosureItemV2[];
  readonly infoNotes: readonly DisclosureItemV2[];
}

export function buildPreDownloadDisclosure(
  doc: HsyncadDocumentV2,
  format: SaveAsFormatV2,
): PreDownloadDisclosure {
  const sha256 = computeDocumentHashes(doc);
  const blockingIssues: DisclosureItemV2[] = [];
  const warnings: DisclosureItemV2[] = [];
  const infoNotes: DisclosureItemV2[] = [];

  const isNativeIde = format === "ide10" || format === "ide11";
  const formatLabelTr =
    format === "ide11"
      ? "ideCAD 11 Yerel Proje (.ide11 · 211220)"
      : format === "ide10"
        ? "ideCAD 10 Uyumlu Proje (.ide10 · 201091)"
        : "Hsyncad Kanonik V2 Çalışma Dosyası (.hsyncad)";
  const targetHeaderTag =
    format === "ide11" ? "211220" : format === "ide10" ? "201091" : "HSYNCAD-V2-JSON";

  // 1. Çözülmemiş engelleyici çelişkiler
  const unresolvedBlocking = doc.graph.conflicts.filter(
    (c) => c.severity === "blocking" && !c.resolved,
  );
  for (const conflict of unresolvedBlocking) {
    if (isNativeIde) {
      blockingIssues.push({
        code: "CONFLICT_BLOCKING",
        severity: "blocking",
        affectedIds: [conflict.id],
        messageTr: `Çözülmemiş mühendislik çelişkisi (${conflict.fieldPath}): ${conflict.note}`,
      });
    } else {
      warnings.push({
        code: "CONFLICT_RECORDED",
        severity: "warning",
        affectedIds: [conflict.id],
        messageTr: `Çelişki kaydı .hsyncad içine kayıpsız saklanacak: ${conflict.fieldPath}`,
      });
    }
  }

  // 2. 3-Kademeli Opak Kayıt Sözleşmesi (KARAR-D03)
  if (doc.nativeEnvelope) {
    for (const rec of doc.nativeEnvelope.records) {
      if (rec.disposition === "blockUntilVerified") {
        if (isNativeIde) {
          blockingIssues.push({
            code: "OPAQUE_BLOCK_UNTIL_VERIFIED",
            severity: "blocking",
            affectedIds: rec.dependentEntityIds,
            messageTr: `Doğrulanmamış opak kayıt (${rec.tag}): ${rec.note}`,
          });
        } else {
          warnings.push({
            code: "OPAQUE_PRESERVED_IN_HSYNCAD",
            severity: "warning",
            affectedIds: rec.dependentEntityIds,
            messageTr: `Opak kayıt (${rec.tag}) .hsyncad dosyasında kayıpsız korunur.`,
          });
        }
      } else if (rec.disposition === "symbolicRelink" && isNativeIde) {
        warnings.push({
          code: "OPAQUE_SYMBOLIC_RELINK",
          severity: "warning",
          affectedIds: rec.dependentEntityIds,
          messageTr: `Sembolik yeniden bağlama (${rec.tag}): ${rec.note}`,
        });
      }
    }
  }

  // 3. Bayat veya eksik analiz önbelleği bilgilendirmesi (A3)
  if (isNativeIde) {
    infoNotes.push({
      code: "DONOR_FREE_SANITISED_BACKBONE",
      severity: "info",
      affectedIds: [],
      messageTr:
        "Dış donör proje gerekmez; sanitize edilmiş gömülü omurga üzerinde temiz F9 yuvalarıyla derlenir.",
    });
    if (doc.graph.analysisCache.status !== "valid") {
      warnings.push({
        code: "F9_VERIFICATION_REQUIRED",
        severity: "warning",
        affectedIds: [],
        messageTr:
          "Resmi statik yeterlilik ve donatı raporu için dosyayı ideCAD içinde açıp F9 analizini çalıştırın.",
      });
    }
  } else {
    infoNotes.push({
      code: "LOSSLESS_CANONICAL_V2",
      severity: "info",
      affectedIds: [],
      messageTr:
        "Tüm 4-katman birimler, DS kilitleri, DWG izleri ve opak kayıtlar %100 kayıpsız JSON olarak saklanır.",
    });
  }

  const canDownload = isNativeIde ? blockingIssues.length === 0 : true;
  const requiresWarningAck = isNativeIde && canDownload && warnings.length > 0;

  return {
    format,
    formatLabelTr,
    targetHeaderTag,
    donorRequired: false,
    canDownload,
    requiresWarningAck,
    sha256,
    blockingIssues,
    warnings,
    infoNotes,
  };
}

// ============================================================================
// 6. HsyncadV2Store — Saf TS Durum & Komut Deposu
// ============================================================================

export type StoreListener = () => void;

export interface HsyncadV2StoreSnapshot {
  readonly document: HsyncadDocumentV2;
  readonly ui: ShellUiSessionStateV2;
  readonly hashes: DocumentHashesV2;
  readonly undoCount: number;
  readonly redoCount: number;
}

export class HsyncadV2Store {
  private readonly bus: CommandBus;
  private ui: ShellUiSessionStateV2;
  private hashes: DocumentHashesV2;
  private snapshot: HsyncadV2StoreSnapshot;
  private readonly listeners = new Set<StoreListener>();
  private commandCounter = 0;

  constructor(
    initialDocument: HsyncadDocumentV2,
    initialTheme: ThemeModeV2 = "dark",
  ) {
    this.bus = new CommandBus(initialDocument);
    const activeFloorId = initialDocument.graph.floors[0]?.id ?? "floor-0";
    const baseUi = createDefaultUiSessionStateV2(activeFloorId);
    this.ui = {
      ...baseUi,
      theme: initialTheme,
      activeRibbonTabIndex: 0,
      activeRibbonTab: RIBBON_10_TABS[0]!.label,
      hoveredEntityId: null,
      viewportMode: "dual-2d-3d",
      adr055DisplayMode: "solid",
      activeToolId: "tool:select",
      activeModal: null,
      qaDrawerOpen: false,
      qaDrawerTab: "qa",
      commandHistory: [],
      coordinateBox: {
        xM: 0,
        yM: 0,
        zM: initialDocument.graph.floors[0]?.elevationM ?? 0,
        lengthM: 0,
        angleDeg: 0,
        lockX: false,
        lockY: false,
        lockZ: false,
        originXM: 0,
        originYM: 0,
      },
      planScaleDenominator: 50,
      statusMessageTr: "Hazır · Komut yazın (ak, kl, kr, pr, ds, rd, md, kg, gk, F9)",
      treeSearchQuery: "",
      treeExpandedIds: [
        "root-tasarim",
        "root-sonuc",
        "tasarim-cizimler-katlar",
        "sonuc-kolonlar",
        "sonuc-kirisler",
        "sonuc-perdeler",
      ],
      dxfImportRequestSeq: 0,
    };
    this.hashes = computeDocumentHashes(this.bus.getDocument());
    this.snapshot = this.buildSnapshot();
  }

  private buildSnapshot(): HsyncadV2StoreSnapshot {
    return {
      document: this.bus.getDocument(),
      ui: this.ui,
      hashes: this.hashes,
      undoCount: this.bus.getUndoCount(),
      redoCount: this.bus.getRedoCount(),
    };
  }

  private emit(recomputeHashes: boolean): void {
    if (recomputeHashes) {
      this.hashes = computeDocumentHashes(this.bus.getDocument());
    }
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): HsyncadV2StoreSnapshot {
    return this.snapshot;
  }

  getDocument(): HsyncadDocumentV2 {
    return this.bus.getDocument();
  }

  getUiState(): ShellUiSessionStateV2 {
    return this.ui;
  }

  getHashes(): DocumentHashesV2 {
    return this.hashes;
  }

  getUndoCount(): number {
    return this.bus.getUndoCount();
  }

  getRedoCount(): number {
    return this.bus.getRedoCount();
  }

  // --- Belge Komutları (YALNIZ CommandBus üzerinden) ---

  dispatchDocumentCommand(command: DocumentCommandV2): HsyncadDocumentV2 {
    const nextDoc = this.bus.applyCommand(command);
    // Aktif kat silindiyse ilk geçerli kata düş
    const floorStillExists = nextDoc.graph.floors.some(
      (f) => f.id === this.ui.activeFloorId,
    );
    if (!floorStillExists && nextDoc.graph.floors[0]) {
      this.ui = {
        ...this.ui,
        activeFloorId: nextDoc.graph.floors[0].id,
      };
    }
    this.emit(true);
    return nextDoc;
  }

  undo(): HsyncadDocumentV2 {
    const prevDoc = this.bus.undo();
    this.ui = { ...this.ui, statusMessageTr: "Son işlem geri alındı (Undo)." };
    this.emit(true);
    return prevDoc;
  }

  redo(): HsyncadDocumentV2 {
    const nextDoc = this.bus.redo();
    this.ui = { ...this.ui, statusMessageTr: "İşlem yinelendi (Redo)." };
    this.emit(true);
    return nextDoc;
  }

  // --- Saf UI Oturum Mutasyonları (Belgeye ve physicsHash'e ASLA DOKUNMAZ!) ---

  setTheme(theme: ThemeModeV2): void {
    if (this.ui.theme === theme) return;
    this.ui = {
      ...this.ui,
      theme,
      statusMessageTr: theme === "dark" ? "Modern Koyu CAD temasına geçildi." : "Modern Açık CAD temasına geçildi.",
    };
    this.emit(false);
  }

  toggleTheme(): void {
    this.setTheme(this.ui.theme === "dark" ? "light" : "dark");
  }

  setActiveRibbonTab(index: RibbonTabIndex): void {
    const tab = RIBBON_10_TABS[index];
    if (!tab) return;
    this.ui = {
      ...this.ui,
      activeRibbonTabIndex: index,
      activeRibbonTab: tab.label,
    };
    this.emit(false);
  }

  setActiveFloor(floorId: string): void {
    const floor = this.bus.getDocument().graph.floors.find((f) => f.id === floorId);
    if (!floor) return;
    this.ui = {
      ...this.ui,
      activeFloorId: floor.id,
      coordinateBox: {
        ...this.ui.coordinateBox,
        zM: floor.elevationM,
      },
      statusMessageTr: `Aktif kat: ${floor.name} (${floor.elevationM.toFixed(2)} m)`,
    };
    this.emit(false);
  }

  setSelection(entityIds: readonly string[]): void {
    const unique = [...new Set(entityIds)];
    this.ui = {
      ...this.ui,
      selectedEntityIds: unique,
    };
    this.emit(false);
  }

  toggleSelection(entityId: string, additive: boolean): void {
    if (!additive) {
      this.setSelection([entityId]);
      return;
    }
    const exists = this.ui.selectedEntityIds.includes(entityId);
    const next = exists
      ? this.ui.selectedEntityIds.filter((id) => id !== entityId)
      : [...this.ui.selectedEntityIds, entityId];
    this.setSelection(next);
  }

  clearSelection(): void {
    if (this.ui.selectedEntityIds.length === 0) return;
    this.ui = { ...this.ui, selectedEntityIds: [] };
    this.emit(false);
  }

  setHoveredEntity(entityId: string | null): void {
    if (this.ui.hoveredEntityId === entityId) return;
    this.ui = { ...this.ui, hoveredEntityId: entityId };
    this.emit(false);
  }

  setViewportMode(mode: ViewportModeV2): void {
    if (this.ui.viewportMode === mode) return;
    this.ui = {
      ...this.ui,
      viewportMode: mode,
      statusMessageTr:
        mode === "dual-2d-3d"
          ? "ADR-055 2B + 3B çift pencere etkin."
          : mode === "2d-only"
            ? "Yalnız 2B Kalıp Planı etkin."
            : "Yalnız 3B Perspektif / Analiz Modeli etkin.",
    };
    this.emit(false);
  }

  setAdr055DisplayMode(mode: Adr055DisplayMode): void {
    this.ui = {
      ...this.ui,
      adr055DisplayMode: mode,
      camera3D: {
        ...this.ui.camera3D,
        showDeficiencies: mode === "all-deficiencies",
      },
      statusMessageTr:
        mode === "all-deficiencies"
          ? "ADR-055 Tüm Yetersizlikler modu (Yeşil=YETERLİ, Kırmızı=YETERSİZ, Amber=UYARI)."
          : mode === "analysis-model"
            ? "3B Analiz Modeli görünümü etkin."
            : "3B Katı Model görünümü etkin.",
    };
    this.emit(false);
  }

  setActiveTool(toolId: string, statusMessageTr?: string): void {
    this.ui = {
      ...this.ui,
      activeToolId: toolId,
      ...(statusMessageTr ? { statusMessageTr } : {}),
    };
    this.emit(false);
  }

  setCamera2D(patch: Partial<UiSessionStateV2["camera2D"]>): void {
    this.ui = {
      ...this.ui,
      camera2D: {
        ...this.ui.camera2D,
        ...patch,
      },
    };
    this.emit(false);
  }

  setCamera3D(patch: Partial<UiSessionStateV2["camera3D"]>): void {
    this.ui = {
      ...this.ui,
      camera3D: {
        ...this.ui.camera3D,
        ...patch,
      },
    };
    this.emit(false);
  }

  updateCoordinateBox(patch: Partial<CoordinateBoxStateV2>): void {
    const nextX = patch.xM !== undefined && !this.ui.coordinateBox.lockX ? patch.xM : (patch.lockX !== undefined ? this.ui.coordinateBox.xM : (patch.xM ?? this.ui.coordinateBox.xM));
    const nextY = patch.yM !== undefined && !this.ui.coordinateBox.lockY ? patch.yM : (patch.lockY !== undefined ? this.ui.coordinateBox.yM : (patch.yM ?? this.ui.coordinateBox.yM));
    const nextZ = patch.zM !== undefined && !this.ui.coordinateBox.lockZ ? patch.zM : (patch.lockZ !== undefined ? this.ui.coordinateBox.zM : (patch.zM ?? this.ui.coordinateBox.zM));
    const originX = patch.originXM ?? this.ui.coordinateBox.originXM;
    const originY = patch.originYM ?? this.ui.coordinateBox.originYM;
    const dx = nextX - originX;
    const dy = nextY - originY;
    const lengthM = Math.hypot(dx, dy);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

    this.ui = {
      ...this.ui,
      coordinateBox: {
        ...this.ui.coordinateBox,
        ...patch,
        xM: this.ui.coordinateBox.lockX && patch.lockX === undefined ? this.ui.coordinateBox.xM : nextX,
        yM: this.ui.coordinateBox.lockY && patch.lockY === undefined ? this.ui.coordinateBox.yM : nextY,
        zM: this.ui.coordinateBox.lockZ && patch.lockZ === undefined ? this.ui.coordinateBox.zM : nextZ,
        lengthM: patch.lengthM ?? lengthM,
        angleDeg: patch.angleDeg ?? (angleDeg < 0 ? angleDeg + 360 : angleDeg),
      },
    };
    this.emit(false);
  }

  setPlanScale(denominator: 50 | 100 | 200): void {
    this.ui = { ...this.ui, planScaleDenominator: denominator };
    this.emit(false);
  }

  openModal(modal: Exclude<ActiveModalV2, null>): void {
    this.ui = { ...this.ui, activeModal: modal };
    this.emit(false);
  }

  closeModal(): void {
    if (this.ui.activeModal === null) return;
    this.ui = { ...this.ui, activeModal: null };
    this.emit(false);
  }

  setQaDrawerOpen(open: boolean, tab?: QaDrawerTabV2): void {
    this.ui = {
      ...this.ui,
      qaDrawerOpen: open,
      ...(tab ? { qaDrawerTab: tab } : {}),
    };
    this.emit(false);
  }

  setTreeSearchQuery(query: string): void {
    this.ui = { ...this.ui, treeSearchQuery: query };
    this.emit(false);
  }

  toggleTreeExpanded(nodeId: string): void {
    const exists = this.ui.treeExpandedIds.includes(nodeId);
    const next = exists
      ? this.ui.treeExpandedIds.filter((id) => id !== nodeId)
      : [...this.ui.treeExpandedIds, nodeId];
    this.ui = { ...this.ui, treeExpandedIds: next };
    this.emit(false);
  }

  setStatusMessage(messageTr: string): void {
    this.ui = { ...this.ui, statusMessageTr: messageTr };
    this.emit(false);
  }

  requestDxfImport(): number {
    const nextSeq = this.ui.dxfImportRequestSeq + 1;
    this.ui = {
      ...this.ui,
      dxfImportRequestSeq: nextSeq,
      statusMessageTr: "Mimari DXF (.dxf) dosyası seçin...",
    };
    this.emit(false);
    return nextSeq;
  }

  /**
   * Komut satırı veya şerit düğmesi üzerinden gelen eylem kimliğini çalıştırır.
   * Belge mutasyonu olmayan tüm yönlendirmeler saf UI durumunu günceller.
   */
  runAction(actionId: string): string {
    if (actionId.startsWith("tool:")) {
      const msg = `Etkin araç: ${actionId.slice(5)}`;
      this.setActiveTool(actionId, msg);
      return msg;
    }
    if (actionId === "viewport:dual-2d-3d") {
      this.setViewportMode("dual-2d-3d");
      return "2B+3B çift pencere açıldı.";
    }
    if (actionId === "viewport:2d-only") {
      this.setViewportMode("2d-only");
      return "Yalnız 2B Kalıp Planı açıldı.";
    }
    if (actionId === "viewport:3d-only") {
      this.setViewportMode("3d-only");
      return "Yalnız 3B Perspektif açıldı.";
    }
    if (actionId === "adr055:solid") {
      this.setAdr055DisplayMode("solid");
      return "3B Katı Model görünümü etkin.";
    }
    if (actionId === "adr055:all-deficiencies") {
      this.setAdr055DisplayMode("all-deficiencies");
      return "ADR-055 Tüm Yetersizlikler görünümü etkin.";
    }
    if (actionId === "adr055:analysis-model") {
      this.setAdr055DisplayMode("analysis-model");
      return "3B Analiz Modeli görünümü etkin.";
    }
    if (actionId === "drawer:gk") {
      this.setQaDrawerOpen(true, "gk");
      return "15 maddeli Geometri Kontrolü çekmecesi açıldı.";
    }
    if (actionId === "drawer:qa") {
      this.setQaDrawerOpen(true, "qa");
      return "QA v2.0 (G1..G6) denetim çekmecesi açıldı.";
    }
    if (actionId === "drawer:takeoff") {
      this.setQaDrawerOpen(true, "takeoff");
      return "Gerçek metraj çekmecesi açıldı.";
    }
    if (actionId === "drawer:pre-analysis" || actionId === "action:pre-analysis") {
      this.setQaDrawerOpen(true, "pre-analysis");
      this.setAdr055DisplayMode("all-deficiencies");
      return "Hızlı 3B Ön Analiz & ADR-055 Tüm Yetersizlikler görünümü açıldı.";
    }
    if (actionId === "modal:save-as-ide") {
      this.openModal({ kind: "save-as-ide" });
      return "Farklı Kaydet (.ide10 / .ide11 / .hsyncad) penceresi açıldı.";
    }
    if (actionId === "modal:story-settings") {
      this.openModal({ kind: "story-settings" });
      return "Kat Genel Ayarları (kg) açıldı.";
    }
    if (actionId === "modal:tbdy-full") {
      this.openModal({ kind: "tbdy-wizard", mode: "full" });
      return "TBDY 2018 Tam Sihirbazı (15 adım) açıldı.";
    }
    if (actionId === "modal:tbdy-spectrum") {
      this.openModal({ kind: "tbdy-wizard", mode: "spectrum" });
      return "TBDY 2018 Tasarım Spektrumu (4 adım) açıldı.";
    }
    if (actionId === "modal:ctrl-q-rebar") {
      this.openModal({ kind: "ctrl-q-rebar" });
      return "Betonarme Tasarım (Ctrl+Q) ve DS kilidi açıldı.";
    }
    if (actionId === "modal:analysis-settings") {
      this.openModal({ kind: "analysis-settings" });
      return "Analiz Ayarları (11 sekme) açıldı.";
    }
    if (actionId === "modal:rebar-pool-16") {
      this.openModal({ kind: "rebar-pool-16" });
      return "Donatı Seçimi (16 sekme) açıldı.";
    }
    if (actionId === "modal:rc-parameters-15") {
      this.openModal({ kind: "rc-parameters-15" });
      return "Betonarme Parametreleri (15 diyalog) açıldı.";
    }
    if (actionId === "modal:office-profile") {
      this.openModal({ kind: "office-profile" });
      return "4 Katmanlı Büro Profili denetimi açıldı.";
    }
    if (actionId === "action:toggle-theme") {
      this.toggleTheme();
      return `Tema değiştirildi (${this.ui.theme}).`;
    }
    if (actionId === "action:undo") {
      this.undo();
      return "Geri alma uygulandı.";
    }
    if (actionId === "action:redo") {
      this.redo();
      return "Yineleme uygulandı.";
    }
    if (actionId === "action:dwg-ingest") {
      this.requestDxfImport();
      return "Mimari DXF (.dxf) içe aktarım seçicisi açıldı.";
    }
    if (actionId === "action:fit-view") {
      this.setCamera2D({ centerX: 0, centerY: 0, zoom: 1 });
      this.setCamera3D({ azimuthDeg: 35, elevationDeg: 28, distanceM: 18 });
      return "2B ve 3B görünüm sığdırıldı.";
    }
    if (actionId === "action:open-properties") {
      const selected = this.ui.selectedEntityIds;
      if (selected.length === 0) {
        const msg = "Özellik penceresi için önce en az bir eleman seçin.";
        this.setStatusMessage(msg);
        return msg;
      }
      this.openModal({
        kind: "element-dialog",
        dialogId: "selected-properties",
        entityIds: selected,
      });
      return `${selected.length} seçili eleman için özellik penceresi açıldı.`;
    }
    const fallbackMsg = `Eylem iletildi: ${actionId}`;
    this.setStatusMessage(fallbackMsg);
    return fallbackMsg;
  }

  executeCommandLine(rawInput: string): CommandHistoryEntryV2 {
    this.commandCounter += 1;
    const resolved = resolveCommandShortcut(rawInput);
    const timestampIso = new Date().toISOString();

    if (!resolved) {
      const entry: CommandHistoryEntryV2 = {
        id: `cmd-${this.commandCounter}`,
        rawInput,
        resolvedAction: null,
        messageTr: `Bilinmeyen komut: "${rawInput.trim()}". Geçerli kısayollar: ak, kl, kr, pr, ds, rd, md, kg, gk, f9, ctrl+e, ctrl+q.`,
        status: "error",
        timestampIso,
      };
      this.ui = {
        ...this.ui,
        commandHistory: [...this.ui.commandHistory.slice(-49), entry],
        statusMessageTr: entry.messageTr,
      };
      this.emit(false);
      return entry;
    }

    this.runAction(resolved.actionId);
    const entry: CommandHistoryEntryV2 = {
      id: `cmd-${this.commandCounter}`,
      rawInput,
      resolvedAction: resolved.actionId,
      messageTr: resolved.labelTr,
      status: "ok",
      timestampIso,
    };
    this.ui = {
      ...this.ui,
      commandHistory: [...this.ui.commandHistory.slice(-49), entry],
      statusMessageTr: entry.messageTr,
    };
    this.emit(false);
    return entry;
  }
}
