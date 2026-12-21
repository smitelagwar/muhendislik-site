/**
 * Gömülü 0-PII Gerçek ideCAD v11 (`211280`, Blowfish ECB) Kayıt Şablonları.
 *
 * Kaynak: `S1_axes`, `S2_columns`, `S3_beam`, `S4_two_stories` (F9-temiz, 0 PII).
 * Canlı ideCAD Statik 11.28'de `test_min_all5_2stories_noside.ide11` ile 0 hata doğrulandı.
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V11_RECORD_TEMPLATE_SIZES = {
  axisTail: 345,
  colRectTail: 2822,
  colCirclePre: 518,
  colCirclePost: 1949,
  beamPre: 535,
  beamMid: 92,
  beamPost: 1288,
  extraFloorBlock: 4458,
} as const;

export const V11_SUBSTREAM_MAGIC_OFFSETS = {
  colRectTail: [880, 939, 998] as const,
  colCirclePost: [7, 66, 125] as const,
  beamPost: [188, 247, 306] as const,
} as const;

const V11_TEMPLATES_B64 = {
  axisTail: `eNpjYGBoYEAC7AwMDEYwjvyMvSduelvt0WNABRMYwRQjOwObkGNRZmIOA25gz8DAkA9SzLhtZzaDg+SCDFw0A4MaBfYo7j35r/Ga
8J8ZFR0ZtZMbzzuABDkYGBicXf1CXIOMUDmODAxgzIjpLIYzsx7OlBXtSgNZzgQ1nZEBK4MRBEA0E1QEjMFSAEhKMOQ=`,
  colRectTail: `eNpjYGBoaGCAAAVWBgZWBgYGIwYGBjYGBoZXwp9VVDesVdu2M5vBQXJBBjrNwOCozsDAyMDAwMwAoRmRdMFoIoyBaR01hkxjQIIM
intP/mu8JvxHcuPuFy7WH6UabpxyfVQjINYbFCOr4rBpHwMBgMsNMFoNTf0EsK0MjOwMbEKORZmJOXjMtvI4MzPapeu7PQMDA7XM
AQEmEKHd9Xb+2g2/JF7MTrz56PXBRnQaM1AZGHQZGBhcGBgYDBgYGK4nMjDcSGRgcISKuTJAUjZ65Mgsu9L1eYtbXTkxoYVOs4O8
yMgYYMnMwM/AwMDCwMBQMYeRheH3f7BHWCBxuNkA1b//////zzAwWl+ezvdZuqb2Ce6kCQHMWAIDZAAjkjgDNOHi4hOimaDqmZD0
GC2sbP0ceKUBF02s2SPFnwzcDAwMzv5+IZ5+of6hwQwYfCwFCzpNaqL/DwVMSIUXDGAryJyyg798nDNNFqLOTwGhAsQ3U0HmMyLn
QkYcbGwRgk0dPjEYPX2TJP/pb1MvwWiMAEYXwFnaY2Egggac+dCKZAZYGY7sTkaUECCJAdKZksa33kklOwpWbRDiW4VyxX1uYeYU
vCy8TuIbxzlYfKKrY8EiBvMmzAzsOunrAlA4k5qeqU0ju4GBRIDPrOHgH+yqYHHu8EVYdOXlb/dgjRzeyWttRHxn3mSACTAgseAt
BHapKwqTevYUMaIVCwDrCmzP`,
  colCirclePre: `eNpjYGBoaGCAgAfsDAysDAwMRgwMDIwMDAyvhD+rqG5Yq7ZtZzaDg+SCDHSagcFRHaKSGaoDWReMZmAEiZ6Z9XCmrGhXGoyeUdGR
UTu58TyMZiAAcLkBRquhqZ/ACKYY2RnYhByLMhNz8Jht5XFmZrRL13d7BgYGapkDAkwgQrvr7fy1G35JvJidePPR64ON6DRmoDIw
6DIwMLgwMDAYMDAwXE9kYLiRyMDgCBVzZYAEO3rkyCy70vV5i1tdOTGhhU4DANHGg1w=`,
  colCirclePost: `eNpjZ2BgYGRkDLBkZuBnYGBgYWBgqJjDyMLw+z8DA5jPCKI2GzCggP////9nYB8QrS9P5/ssXVP7ZNvObAYHyQUZ6DRMMTMDAwO6
HMgARiRxkDp8fEI0E1Q9E5Ieo4WVrZ8DrzTgook1e6T4k4GbgYHB2d8vxNMv1D80mAGDz8DA8Er4s4rqhrVquGhi7UIOHxCA+YsR
KZExYrHvRrw5x4X41a4QdX4KCBUgvpkKMh+sBmYRIw42tgjBpg6fGIyevkmS//S3qZdgNEYAowug+44BDwMRNODMBwVwo3uDYmRV
HDbtQ3YnI0oIkMQA6UxJ41vvpJIdpbj35L/Ga8J/CPGtQrniPrcwcwpeFl4n8Y3jHCw+0dWxYBGDeRNmBnad9HUBKJxJTc/UppHd
wEAiwGfWcPAPdlWwOHf4Iiy68vK3ew03Trk+qhEQ45281kbEd+ZNBpgAAxKLQbvr7fy1G35JsEtdUZjUs6eIEa1YAACKV4GT`,
  beamPre: `eNpjYGBoaGAQYAABR6Yf/GwMDAxGDAwMzAwMDK+EP6uoblirtm1nNoOD5IIMdJqBwVGdgYERqpoRimG6YDQRxsC00sMYRnR9IFUz
Kjoyaic3nndlYGCwZWBguJGI8Bs2U2A0IwMu1yCbjgVwMzAwOPv7hXj6hfqHBmPwJTfufuFi/VHKGE3bBIhxjOwMbEKORZmJOQy4
gQPU7dqz9yly2nBFvpidePPR64ON6OpAav5DAVwQANtHhDs=`,
  beamMid: `eNozZkAFExjBFCM7A5uQY1FmYg4DbqBwc1ODZUnaFAcGBoZtO7MZHCQXZBza+NqMP1RblIGBkQEAhhQNVA==`,
  beamPost: `eNq7oH3v/5RylRdMDAwM/7YIV8ZkiOxzyg7+8nHONNmGG6dcH9UIiM2o6Miondx4nmHbzmwGB8kFGbSiGZDAfygAsdHVsTMwMDAy
MgZYMjPwMzAwsDAwMFTMYWRh+A1WzcDCwAiiNhswMKCbyDAwWokNAJBifIFDjr7BJEcuzYjkd1A4oPMHQoyQG/HFW+iVBNcEP+9Q
GE2MPdjcgw7gamE5hwGWdxkRBr8S/qyiumGtGowGJeQJ62uOTd2xL9ttwevTD+2//mZg+M546o1wh8kpWtGMmD5EdxgDHgYks8HD
gyQGIywkGBBMAA2yspY=`,
  extraFloorBlock: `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
qLhaEX5MxDlzPJTcJATGB0U8UMs/ASdL5L4=`,
} as const;

export type V11RecordTemplateKey = keyof typeof V11_TEMPLATES_B64;

const cache: Partial<Record<V11RecordTemplateKey, Uint8Array>> = {};

export function loadV11RecordTemplate(key: V11RecordTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V11_TEMPLATES_B64[key]));
    const expected = V11_RECORD_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(`v11 kayıt şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`);
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
