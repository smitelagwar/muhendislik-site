/**
 * Donörsüz `.ide11` (`211220/211280`, Blowfish ECB `f64`, ticari kilit `0/0`) Derleyicisi (`compile-ide11.ts`).
 */

import type { HsyncadDocumentV2 } from "../document-v2";
import {
  compileDocumentToTarget,
  type CompileOptions,
  type CompileResult,
} from "./compile-shared";

export function compileDocumentToIde11(
  doc: HsyncadDocumentV2,
  options: CompileOptions = {},
): CompileResult {
  const version = options.targetVersion === 211220 ? 211220 : 211280;
  return compileDocumentToTarget(doc, "ide11", {
    ...options,
    targetVersion: version,
  });
}
