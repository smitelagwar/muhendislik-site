/**
 * Gömülü 0-PII / 0-F9 Gerçek ideCAD v10 (`201091`, düz IEEE-754 f64) Perde (Tip-17)
 * Kuyruk Şablonu.
 *
 * Kaynak:
 * - Canlı ideCAD Statik 11.28'de 0 hatayla soğuk açılışı kanıtlanmış `synth_v10_panel_zc.ide10`
 *   (`a_blok_orig.ide10` P8 -> `r0Len=0, refCount=0`, eski referanslar sıfırlanmış) kaydının
 *   `afterColor` kuyruğundan:
 *   1) 3 adet analiz alt-akışı (`magic=201094, rawLen=532`) canlıda kanıtlı `colRectTail`/`beamPost`
 *      ile birebir aynı `magic=201091, compLen=15, rawLen=4` (15 B stored-block, tümü sıfır) boş
 *      alt-akışlarla değiştirilmiştir.
 *   2) 2. ve 3. alt-akış arasındaki `gap12` bloğunda kalan `a_blok_orig.ide10` dangling nativeId
 *      listesi (`g1Count=5`, 6×`0x005f....`), 37 gerçek v10 boş perdede (`a_blok` & `B_BLOK`)
 *      kanıtlanmış temiz `g1Count=0` (`00 00 00 00 ff ff ff ff`, 28 B, `gap01` ile özdeş) yapısına
 *      indirilmiştir (`3099 -> 3088 B`).
 * - 0 PII, 0 `C25 TEST`, 0 dangling nativeId, 0 dolu F9 analiz akışı.
 *
 * Faz 9 (`T-F9.2A/2B`) KANITLI v10 KAPSAMI:
 * - Tip-18 `IDE_DIO_ENTITY` perde boşluğu (`dioTail`, `38418 B`, `mustafa_selvi_2` K18 -> 0-PII / 0-F9,
 *   canlı ideCAD 11.28'de tekil ve 4'lü birleşik soğuk açılışı 0 hatayla kanıtlandı).
 *
 * DÜRÜST v10 SINIRI:
 * - `.ide10 (201091)` için Tip-17 `4431` toprak/su yükü (`loadType=11`) 8/8 korpusta bulunmadığından
 *   v11 52 B kaydı ASLA v10'a kopyalanmaz (`UNVERIFIED_V10_WALL_SOIL_LOAD_4431`).
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V10_PANEL_TEMPLATE_SIZES = {
  panelTail: 3088,
  dioTail: 38418,
} as const;

/**
 * `v10.dioTail` (`38418 B` `afterColor`) sonundan (`tail.byteLength + rel`) kanıtlı ofsetler.
 * `.\DIO\default.dio\0` (`base = anchor - 4 = end - 278`) çapasına göre v11 ile birebir aynı
 * `-133 / -125 / -93` göreli ofsetlere karşılık gelir (`faz9-grammar.json` + bayt çapraz doğrulaması).
 */
export const V10_DIO_TAIL_REL_END = {
  /** `f64_le positionOffsetM` (`base - 145 = end - 423`, `positionAlignMode` referansına göre kaçıklık [m]). */
  positionOffset: -423,
  /** `u32 positionAlignMode` (`base - 137 = end - 415`: `0 = sol uç`, `1 = sağ uç`, `2 = merkez`). */
  positionAlignMode: -415,
  /** `f64_le openingWidthM` (`base - 133 = end - 411`). */
  openingWidth: -411,
  /** `f64_le openingHeightM` (`base - 125 = end - 403`). */
  openingHeight: -403,
  /** `f64_le hostThicknessM` (`base - 93 = end - 371`, 1× ham metre). */
  hostThickness: -371,
} as const;

/** `v10PanelTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler. */
export const V10_PANEL_TAIL_OFFSETS = {
  /** `u32 loadCount` (`0` korunur; v10 `loadType=11` kanıtsız olduğundan v11 52 B kaydı eklenmez). */
  soilLoadCount: 522,
  /** Kesit etiketi 1 (`"25/300"`, `[u32 7]["25/300\0"]` = 11 B). */
  sectionLabel1: 531,
  sectionLabel1ByteLen: 11,
  /** Kesit etiketi 2 (`"P1 25/300"`, `[u32 10]["P1 25/300\0"]` = 14 B). */
  sectionLabel2: 634,
  sectionLabel2ByteLen: 14,
  /** 3 adet boş 15 B stored-block zlib alt-akışının `magic` (`formatVersion=201091`) ofsetleri. */
  substreamMagicOffsets: [1255, 1310, 1365] as const,
  /** `ff*8` sentineli (temiz `3088 B` şablonda). */
  ff8Sentinel: 1703,
  /** `u8 isSubasman` (`ff8 + 8`, `0 | 1`). */
  subasmanFlag: 1711,
  /** `f64_le widthRawCopy` (`ff8 + 15`, `3 * thicknessM`!). */
  widthRawCopy: 1718,
  /** `cp1254_u32_nul groupName` (`ff8 + 105`, şablonda 5 B boş dize `01 00 00 00 00`). */
  groupName: 1808,
  /** Şablondaki boş `groupName` dizesinin bayt uzunluğu (`u32(1) + 0x00`). */
  groupNameEmptyByteLen: 5,
} as const;

const V10_PANEL_TEMPLATES_B64 = {
  panelTail: `eNrVVXtIFGEQn1VTM8mr5LQgM4TUiro6FCJvvk+T6qDMSKUCgyi3l39EGalJXQ8fgX8UZrVHF0EUFVaaPcwihV6ed1ZclFpEpxJl
CYpElEWXe7t7d3uPXobYwDLfzs7MN4+d3wBAmQ4AKACAH0AkAMwFAH+QqI+AT1oQC8CI2oz4yK0c1j9zI5kOhxumbnF/mLuVIx8A
UAFA61pnbr6D6SMM/Iq8aIzhL1qWlqFNy1yWucLjXW2nuyTJzeyQ4IoJgsDxyds2rc39ya1UvFnP8WQkAj9PUtebHrJXm4lh6tfd
j7NM9vhtIjmMg/hfIGG2WqWCocRQF1X8YXndHUI9ZCcJH10IAKTPiRZv6hUUrIRe374DQkE3paL19FbNNFowc3Wy8uii5C/3LQ0Z
p5xnRsipm/fFMEwgAIxyzUbhpQ9SmuPspdGKkWkoy6poizmGqtURVM+FUIBvpMXcSfSckbBsNVGrjxGAosF37eA5gpejntMi70et
riVDfXg/C5tUODYrFnvWdWBmmRUHbBasMbRgdJEJ488045eIZnxZbsQuNOKqj0145VUTXhzdjNm5jzDd0o7PjrehI1tZJaL/s0rU
Xvug2Tj5tcaQchTnVVfi2QvlaJpwEJXnSvFBZCmerS/Bt9kl2BNfgvM/F+PU7mKMqinBCsNBtCYexq6cQ85K+PEZM7B/nD/wUx8A
APknmAD4KvzvAUI5alXO+thLM7xmKbHTU9+sjqEsyz4Pqm5r0HNc95alSmo2m6vyKmc2bosXlHlg47gC28Q1n+QweOseFRs7dlBl
osjHuPDgwelViDzc58w+IXJeTTyAjHGHNRdBKADEOWCnnbhDoAea/za5gJSfQ/iONM6QzlYi5x7ke5PIDrLpkJGAy12EgUkAEObl
ivE+avun+nZhlBe5wjOep4RxOf2toUKMUCHaSxt0V/ilRR2FB8T9cZP86l1YPnvowO7Nt/Mqygjjw0+AF5msGXQP9dGGYaZ/HcOB
vd2l9Ts1VOJCFe4RaVtKei82vG8Y0IbS70tW1hVe34U3TNlvbbZe0mgfg1Zxq7ZJ+rrOhMvvq5T50hQkyTnoLEf2FVX1JyZJUDIS
azMSYkhVpOUEk/lU4lJ/Otz6kz8rMyw4LoT2uPVH3hdnf5ITR1Z/XL9J4MpP6g8ZeCJo`,
  dioTail: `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`,
} as const;

export type V10PanelTemplateKey = keyof typeof V10_PANEL_TEMPLATES_B64;

const cache: Partial<Record<V10PanelTemplateKey, Uint8Array>> = {};

export function loadV10PanelTemplate(key: V10PanelTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V10_PANEL_TEMPLATES_B64[key]));
    const expected = V10_PANEL_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(
        `v10 perde şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`,
      );
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
