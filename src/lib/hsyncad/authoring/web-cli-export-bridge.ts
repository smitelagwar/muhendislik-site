/**
 * İzomorfik Web ↔ CLI `O10` "Farklı Kaydet" Köprüsü (`web-cli-export-bridge.ts`).
 *
 * - Hem tarayıcıda hem Node CLI'da platforma özgü ikili API bağımlılığı olmadan
 *   saf `Uint8Array` bayt dizisi ve **birebir aynı SHA-256 özeti (`O10`)** üretir.
 * - İndirme öncesi zorunlu şeffaf ön-bildirim (`PreDownloadDisclosure`) oluşturur:
 *   - Üretilen formatlar ve bağımsız sınır doğrulayıcı (`verifyCompiledIdeBytes`) sonuçları
 *   - `obligation-guard` tarafından bloklanan / kısıtlanan alanların Türkçe listesi
 *   - `.hsyncad.json` tam kayıpsız yedek yükü ve SHA-256 özeti
 *   - `target === "both"` durumunda `O4` `.ide10 ↔ .ide11` çapraz sürüm eşitlik özeti
 */

import {
  canonicalJson,
  computeDocumentHashes,
  type HsyncadDocumentV2,
} from "../document-v2";
import { sha256BytesHex, type CompileTargetFormat } from "./backbone-loader";
import { compileDocumentToIde10 } from "./compile-ide10";
import { compileDocumentToIde11 } from "./compile-ide11";
import type { CompileResult } from "./compile-shared";
import {
  verifyCompiledIdeBytes,
  verifyCrossVersionEquivalence,
  type CrossVersionEquivalenceReport,
  type IndependentVerifyReport,
} from "./independent-verifier";
import type { CompileDiagnostic } from "./obligation-guard";
import { buildSemanticExportIR } from "./semantic-ir";

export type ExportBundleTarget = "ide10" | "ide11" | "both" | "hsyncad";
export type ExportArtifactFormat = "ide10" | "ide11" | "hsyncad";

export const DEFAULT_WEB_CLI_EXPORT_TIMESTAMP = 1765654306;

export const LOSSLESS_HSYNCAD_GUARANTEE_TR =
  "Model verinizin tamamı .hsyncad.json çalışma dosyasında kayıpsız olarak korunur." as const;

export interface ExportBundleOptions {
  readonly target: ExportBundleTarget;
  /** Varsayılan `true`: doğrulanmamış veya kayıplı alan varsa ilgili hedefi bloklar (`KARAR-D03`). */
  readonly strictLossless?: boolean;
  /** Web ↔ CLI bit-birebir `O10` eşitliği için sabit zaman damgası (varsayılan: `1765654306`). */
  readonly fixedTimestamp?: number;
  /** `.ide10` taşıyıcı sürümü (yalnız `201091`). */
  readonly ide10Version?: 201091;
  /** `.ide11` taşıyıcı sürümü (`211280` | `211220`). */
  readonly ide11Version?: 211280 | 211220;
  /** İsteğe bağlı dosya adı kökü (uzantısız; varsayılan belge adından güvenli slug). */
  readonly fileBaseName?: string;
  /** `.hsyncad.json` kayıpsız yedek dosyasını pakete her zaman dahil et (varsayılan: `true`). */
  readonly includeLosslessHsyncadBackup?: boolean;
}

export interface ExportedFileArtifact {
  readonly fileName: string;
  readonly format: ExportArtifactFormat;
  readonly mimeType: string;
  readonly bytes: Uint8Array;
  readonly byteLength: number;
  readonly sha256: string;
  readonly formatVersion: number | null;
  readonly compileOk: boolean;
  readonly verifierReport: IndependentVerifyReport | null;
}

export interface ExportVerificationSummary {
  readonly format: CompileTargetFormat;
  readonly compileOk: boolean;
  readonly verifierOk: boolean;
  readonly formatVersion: number;
  readonly byteLength: number;
  readonly sha256: string | null;
  readonly issueCount: number;
  readonly issuesTr: readonly string[];
}

export interface CrossVersionO4Summary {
  readonly checked: boolean;
  readonly ok: boolean | null;
  readonly floorCount: number | null;
  readonly elementCount: number | null;
  readonly mismatches: readonly string[];
  readonly noteTr: string;
}

export interface PreDownloadDisclosure {
  readonly summaryTr: string;
  readonly producedFormats: readonly ExportArtifactFormat[];
  readonly blockedFormats: readonly CompileTargetFormat[];
  readonly verificationSummaries: readonly ExportVerificationSummary[];
  readonly blockedOrRestrictedItemsTr: readonly string[];
  readonly diagnostics: readonly CompileDiagnostic[];
  readonly crossVersionO4Summary: CrossVersionO4Summary;
  readonly hsyncadBackupIncluded: boolean;
  readonly hsyncadBackupSha256: string | null;
  readonly losslessGuaranteeTr: typeof LOSSLESS_HSYNCAD_GUARANTEE_TR;
  readonly o10DeterminismStamp: {
    readonly fixedTimestampUsed: number;
    readonly documentPhysicsHash: string;
    readonly documentSolveHash: string;
    readonly bundleManifestSha256: string;
  };
}

export interface ExportBundleResult {
  readonly ok: boolean;
  readonly target: ExportBundleTarget;
  readonly strictLossless: boolean;
  readonly fixedTimestamp: number;
  readonly files: readonly ExportedFileArtifact[];
  readonly ide10Result: CompileResult | null;
  readonly ide11Result: CompileResult | null;
  readonly hsyncadBackup: ExportedFileArtifact | null;
  readonly disclosure: PreDownloadDisclosure;
}

const UTF8_ENCODER = new TextEncoder();

const TURKISH_CHAR_MAP: Readonly<Record<string, string>> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

function sanitizeExportBaseName(rawName: string): string {
  const mapped = [...rawName].map((ch) => TURKISH_CHAR_MAP[ch] ?? ch).join("");
  const slug = mapped
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug.slice(0, 80) : "hsyncad-proje";
}

function formatDiagnosticTr(diag: CompileDiagnostic): string {
  const level = diag.severity === "error" ? "BLOKAJ" : "KISIT/UYARI";
  const fmt = diag.targetFormat === "ide10" ? ".ide10" : ".ide11";
  const elemPart = diag.elementId ? ` [eleman=${diag.elementId}]` : "";
  const hintPart = diag.suggestion ? ` Öneri: ${diag.suggestion}` : "";
  return `[${level}][${fmt}][${diag.code}]${elemPart} (${diag.fieldPath}): ${diag.reason}${hintPart}`;
}

/**
 * Belgeyi tam kayıpsız, deterministik kanonik JSON UTF-8 `Uint8Array` + SHA-256 olarak serileştirir.
 * Hem tarayıcı hem Node CLI ortamında bit-birebir aynı baytları ve SHA-256 özetini üretir.
 */
export function serializeDocumentLosslessHsyncadBytes(doc: HsyncadDocumentV2): {
  readonly bytes: Uint8Array;
  readonly byteLength: number;
  readonly sha256: string;
} {
  const jsonText = canonicalJson(doc);
  const bytes = UTF8_ENCODER.encode(jsonText);
  return {
    bytes,
    byteLength: bytes.byteLength,
    sha256: sha256BytesHex(bytes),
  };
}

/**
 * Web tarayıcı indirimi ve Node CLI dosya yazımı için bit-birebir `O10` uyumlu
 * "Farklı Kaydet" paketini ve indirme öncesi zorunlu şeffaf ön-bildirimi üretir.
 */
export function exportDocumentBundleForDownload(
  doc: HsyncadDocumentV2,
  options: ExportBundleOptions,
): ExportBundleResult {
  const strictLossless = options.strictLossless ?? true;
  const fixedTimestamp = (options.fixedTimestamp ?? DEFAULT_WEB_CLI_EXPORT_TIMESTAMP) >>> 0;
  const baseName = sanitizeExportBaseName(options.fileBaseName ?? doc.name ?? doc.documentId);
  const includeBackup = options.includeLosslessHsyncadBackup ?? true;

  const docHashes = computeDocumentHashes(doc);
  const semanticIr = buildSemanticExportIR(doc);

  const wantIde10 = options.target === "ide10" || options.target === "both";
  const wantIde11 = options.target === "ide11" || options.target === "both";
  const wantHsyncad = options.target === "hsyncad" || includeBackup;

  const files: ExportedFileArtifact[] = [];
  const producedFormats: ExportArtifactFormat[] = [];
  const blockedFormats: CompileTargetFormat[] = [];
  const verificationSummaries: ExportVerificationSummary[] = [];
  const allDiagnostics: CompileDiagnostic[] = [];

  let ide10Result: CompileResult | null = null;
  let ide11Result: CompileResult | null = null;
  let ide10Verifier: IndependentVerifyReport | null = null;
  let ide11Verifier: IndependentVerifyReport | null = null;

  if (wantIde10) {
    ide10Result = compileDocumentToIde10(doc, {
      strictLossless,
      fixedTimestamp,
      targetVersion: options.ide10Version ?? 201091,
    });
    allDiagnostics.push(...ide10Result.diagnostics);

    if (ide10Result.ok && ide10Result.bytes !== null) {
      ide10Verifier = verifyCompiledIdeBytes(ide10Result.bytes, {
        expectedFormat: "ide10",
        expectedIr: semanticIr,
        expectedSymbolTable: ide10Result.symbolTable,
      });
      const verifiedSha = sha256BytesHex(ide10Result.bytes);
      files.push({
        fileName: `${baseName}.ide10`,
        format: "ide10",
        mimeType: "application/octet-stream",
        bytes: ide10Result.bytes,
        byteLength: ide10Result.bytes.byteLength,
        sha256: verifiedSha,
        formatVersion: ide10Result.formatVersion,
        compileOk: true,
        verifierReport: ide10Verifier,
      });
      producedFormats.push("ide10");
      verificationSummaries.push({
        format: "ide10",
        compileOk: true,
        verifierOk: ide10Verifier.ok,
        formatVersion: ide10Result.formatVersion,
        byteLength: ide10Result.bytes.byteLength,
        sha256: verifiedSha,
        issueCount: ide10Verifier.issues.length,
        issuesTr: ide10Verifier.issues.map((iss) => `[${iss.code}] ${iss.message}`),
      });
    } else {
      blockedFormats.push("ide10");
      verificationSummaries.push({
        format: "ide10",
        compileOk: false,
        verifierOk: false,
        formatVersion: ide10Result.formatVersion,
        byteLength: 0,
        sha256: null,
        issueCount: ide10Result.diagnostics.filter((d) => d.severity === "error").length,
        issuesTr: ide10Result.diagnostics
          .filter((d) => d.severity === "error")
          .map((d) => `[${d.code}] ${d.reason}`),
      });
    }
  }

  if (wantIde11) {
    ide11Result = compileDocumentToIde11(doc, {
      strictLossless,
      fixedTimestamp,
      targetVersion: options.ide11Version ?? 211280,
    });
    allDiagnostics.push(...ide11Result.diagnostics);

    if (ide11Result.ok && ide11Result.bytes !== null) {
      ide11Verifier = verifyCompiledIdeBytes(ide11Result.bytes, {
        expectedFormat: "ide11",
        expectedIr: semanticIr,
        expectedSymbolTable: ide11Result.symbolTable,
      });
      const verifiedSha = sha256BytesHex(ide11Result.bytes);
      files.push({
        fileName: `${baseName}.ide11`,
        format: "ide11",
        mimeType: "application/octet-stream",
        bytes: ide11Result.bytes,
        byteLength: ide11Result.bytes.byteLength,
        sha256: verifiedSha,
        formatVersion: ide11Result.formatVersion,
        compileOk: true,
        verifierReport: ide11Verifier,
      });
      producedFormats.push("ide11");
      verificationSummaries.push({
        format: "ide11",
        compileOk: true,
        verifierOk: ide11Verifier.ok,
        formatVersion: ide11Result.formatVersion,
        byteLength: ide11Result.bytes.byteLength,
        sha256: verifiedSha,
        issueCount: ide11Verifier.issues.length,
        issuesTr: ide11Verifier.issues.map((iss) => `[${iss.code}] ${iss.message}`),
      });
    } else {
      blockedFormats.push("ide11");
      verificationSummaries.push({
        format: "ide11",
        compileOk: false,
        verifierOk: false,
        formatVersion: ide11Result.formatVersion,
        byteLength: 0,
        sha256: null,
        issueCount: ide11Result.diagnostics.filter((d) => d.severity === "error").length,
        issuesTr: ide11Result.diagnostics
          .filter((d) => d.severity === "error")
          .map((d) => `[${d.code}] ${d.reason}`),
      });
    }
  }

  // Kayıpsız .hsyncad.json yedeği
  let hsyncadBackup: ExportedFileArtifact | null = null;
  if (wantHsyncad) {
    const serialized = serializeDocumentLosslessHsyncadBytes(doc);
    hsyncadBackup = {
      fileName: `${baseName}.hsyncad.json`,
      format: "hsyncad",
      mimeType: "application/json;charset=utf-8",
      bytes: serialized.bytes,
      byteLength: serialized.byteLength,
      sha256: serialized.sha256,
      formatVersion: null,
      compileOk: true,
      verifierReport: null,
    };
    files.push(hsyncadBackup);
    producedFormats.push("hsyncad");
  }

  // O4 Çapraz Sürüm Eşitlik Özeti (`target === "both"`)
  let crossVersionO4Summary: CrossVersionO4Summary;
  if (
    wantIde10 &&
    wantIde11 &&
    ide10Result?.ok &&
    ide10Result.bytes !== null &&
    ide11Result?.ok &&
    ide11Result.bytes !== null
  ) {
    const eq: CrossVersionEquivalenceReport = verifyCrossVersionEquivalence(
      ide10Result.bytes,
      ide11Result.bytes,
    );
    crossVersionO4Summary = {
      checked: true,
      ok: eq.ok,
      floorCount: eq.floorCount,
      elementCount: eq.elementCount,
      mismatches: eq.mismatches,
      noteTr: eq.ok
        ? `O4 çapraz sürüm doğrulaması geçti: .ide10 ↔ .ide11 arasında ${eq.floorCount} kat ve ${eq.elementCount} eleman anlamsal olarak birebir eşittir.`
        : `O4 çapraz sürüm uyuşmazlığı tespit edildi (${eq.mismatches.length} fark).`,
    };
  } else if (options.target === "both") {
    crossVersionO4Summary = {
      checked: false,
      ok: null,
      floorCount: null,
      elementCount: null,
      mismatches: [],
      noteTr:
        "O4 çapraz sürüm eşitliği yalnız hem .ide10 hem .ide11 başarıyla derlendiğinde denetlenebilir; bloklanan hedef detaylarını inceleyin.",
    };
  } else {
    crossVersionO4Summary = {
      checked: false,
      ok: null,
      floorCount: null,
      elementCount: null,
      mismatches: [],
      noteTr: `Tekil hedef ("${options.target}") seçildiğinden O4 çift-sürüm karşılaştırması uygulanmadı.`,
    };
  }

  const blockedOrRestrictedItemsTr = allDiagnostics.map(formatDiagnosticTr);

  // Paket manifest SHA-256 damgası (Web ↔ CLI O10 doğrulaması)
  const manifestPayload = {
    target: options.target,
    strictLossless,
    fixedTimestamp,
    documentPhysicsHash: docHashes.physicsHash,
    documentSolveHash: docHashes.solveHash,
    files: files.map((f) => ({
      fileName: f.fileName,
      format: f.format,
      byteLength: f.byteLength,
      sha256: f.sha256,
    })),
    blockedFormats,
  };
  const bundleManifestSha256 = sha256BytesHex(UTF8_ENCODER.encode(canonicalJson(manifestPayload)));

  // Genel başarı durumu
  const ide10Ok = !wantIde10 || (ide10Result?.ok === true && ide10Verifier?.ok === true);
  const ide11Ok = !wantIde11 || (ide11Result?.ok === true && ide11Verifier?.ok === true);
  const o4Ok = !crossVersionO4Summary.checked || crossVersionO4Summary.ok === true;
  const ok = ide10Ok && ide11Ok && o4Ok;

  const producedStr = producedFormats.map((f) => `.${f === "hsyncad" ? "hsyncad.json" : f}`).join(", ");
  const blockedStr = blockedFormats.map((f) => `.${f}`).join(", ");
  const summaryTr = ok
    ? `Dışa aktarma hazır: ${producedStr} üretildi ve bağımsız sınır doğrulayıcıdan geçti.`
    : blockedFormats.length > 0
      ? `Kısmi/bloklu dışa aktarma: ${blockedStr} hedefi strictLossless kapısıyla durduruldu (${blockedOrRestrictedItemsTr.length} bildirim). Üretilen dosyalar: ${producedStr || "yok"}.`
      : `Dışa aktarma doğrulama uyarısı: bağımsız sınır doğrulayıcı veya O4 eşitlik denetimi hata bildirdi.`;

  const disclosure: PreDownloadDisclosure = {
    summaryTr,
    producedFormats,
    blockedFormats,
    verificationSummaries,
    blockedOrRestrictedItemsTr,
    diagnostics: allDiagnostics,
    crossVersionO4Summary,
    hsyncadBackupIncluded: hsyncadBackup !== null,
    hsyncadBackupSha256: hsyncadBackup?.sha256 ?? null,
    losslessGuaranteeTr: LOSSLESS_HSYNCAD_GUARANTEE_TR,
    o10DeterminismStamp: {
      fixedTimestampUsed: fixedTimestamp,
      documentPhysicsHash: docHashes.physicsHash,
      documentSolveHash: docHashes.solveHash,
      bundleManifestSha256,
    },
  };

  return {
    ok,
    target: options.target,
    strictLossless,
    fixedTimestamp,
    files,
    ide10Result,
    ide11Result,
    hsyncadBackup,
    disclosure,
  };
}
