/**
 * Donörsüz `.ide10` (`201091`, düz IEEE-754 `f64`) Derleyicisi (`compile-ide10.ts`).
 *
 * Gömülü v10 omurgası `201091` şemasındadır; `201091` gövdesine asla `201094`
 * sürüm başlığı basılmaz (sürüm uyumsuzluğu açık hatayla reddedilir).
 */

import type { HsyncadDocumentV2 } from "../document-v2";
import {
  compileDocumentToTarget,
  type CompileOptions,
  type CompileResult,
} from "./compile-shared";

export function compileDocumentToIde10(
  doc: HsyncadDocumentV2,
  options: CompileOptions = {},
): CompileResult {
  const version = options.targetVersion ?? 201091;
  return compileDocumentToTarget(doc, "ide10", {
    ...options,
    targetVersion: version,
  });
}
