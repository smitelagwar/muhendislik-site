/**
 * Gömülü 0-PII Gerçek ideCAD v10 (`201091`, düz IEEE-754 f64) Kayıt Şablonları.
 *
 * Kaynak:
 * - Tip-6 Aks: canlı ideCAD 11.28'de doğrulanmış `test_v10_201091_axes_only.ide10` (345 B kuyruk).
 * - Tip-4 Dikdörtgen/Dairesel Kolon & Tip-5 Kiriş: gerçek native `.ide10` kayıtlarından
 *   F9 analiz sonuçları ve PII sıfırlanarak, substream sihirli sayısı `201091` ve boş 4 B
 *   zlib alt-akışlarıyla (`rawLen=4`) türetilmiş temiz şablonlar.
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V10_RECORD_TEMPLATE_SIZES = {
  axisTail: 345,
  colRectTail: 2363,
  colCirclePre: 510,
  colCirclePost: 1498,
  beamPre: 531,
  beamMid: 92,
  beamPost: 1101,
} as const;

export const V10_SUBSTREAM_MAGIC_OFFSETS = {
  colRectTail: [872, 927, 982] as const,
  colCirclePost: [7, 62, 117] as const,
  beamPost: [184, 239, 294] as const,
} as const;

const V10_TEMPLATES_B64 = {
  axisTail: `eNpjYGBoYEAC7AwMDEYwThoYHLPXY0AFExjBFCM7A5uQY1FmYg4DbmDPwMCQD1LMyEAQqFFgz6yZILDTHsJ7YO8AojgYGBicXf1C
XIOMUDmODAxgzIjTWRfsQTJMUB5cFSqDkRFiACMTVIQR7lMAIjYV5Q==`,
  colRectTail: `eNpjYGBoaBBgAAMFVgYGIGIwAmI2Bhj4YM+AE/SoMzAwAmlmBgjNiKELrhufMY6jxlBmDCM2ncZgcNkeQj/GYwdxQA2NPwFiKyM7
A5uQY1FmYg5BEw7YM1LRHDiYNRMEdtpD6JNQeiWcRlarC8QuQGwAxNcTGRhuALEjVMwVmqLRIwVizkz7cnJCjR3kNUaGZkFmBn4g
kwWIK+YwsjD8/g+WZoHE3WYDhI7/QMDARFdtIFDXoneQkGeYccp82M8HLTVANAcU80NpLiiGJWKQuj8rP17yTWqAJs/D9tUi69wf
Vm2xR43Nnfb5tlzXFxfMtdf5eXRSvM5G+xVBBzs+9W21/yJuGDZtxhl70tzuIPO68a29ifHnpZ3bGBxgbicmIpmgbmdC93nmDwd8
NF7ADcTO/n4hnn6h/qHBmHycZQaCvnRse3DFjBv75VVMLm7S3LM/UjD3pcamHfsTL/53lHWfs39ZaNjkHc/m7vdfUutXKde4f8rZ
eAYQZiJcLkGBnwJChZkKsmpGSsuUhvbDDsg0EQB36YnCYMRI4Jhl42NwOQJJeC3wBEeID0lH9Q6/6rL2lEzusIcFIro6FixiKA4F
moHDeXQG1HTDcPMPdgBKXQC+YRde`,
  colCirclePre: `eNpjYGBoaBBgAIMH7AwMrEDaCIgZGWDggz0DTtCjDlHJDNWBqQtIMzJi0WkMBpftIfRjPHYQB9TQ+BMgljKyM7AJORZlJuYQNOGA
PSMVzYGDWTNBYKc9hD4JpVfCaWS1ukDsAsQGQHw9kYHhBhA7QsVcocGNHikQc2bal5MTbACisC9g`,
  colCirclePost: `eNpjZ2BgYGRkaBZkZuBnYGBgYWBgqJjDyMLw+z8DA5jPCKI2GzDAwf////8zMNFVGwjUtegdZCAAmHHKfNjPx8DAwMbAwACiOaCY
H0pzQTFIPyNU3Z+VHy/5JjXYG4PBYftqkXXuD6u22M+aCQI74XS+Ldf1xQVz7XV+Hp0Ur7PRfkXQwY5PfVvtv4gbhk2bccaeNLc7
yLxufGtvYvx5aec2BgeY2xmIAExQtzOh+zzzhwM+Gi/gZmBgcPb3C/H0C/UPDcbkI2yxx0VfOrY9uGLGjf3yKiYXN2nu2R8pmPtS
Y9OO/YkX/zvKus/Zvyw0bPKOZ3P3+y+p9auUa9w/5Ww8AwjD/MOI0w4Y8FNAqDBTQVbNyEAhaGg/7IBMEwEwXImdwYiRwJEBJNE9
tgepgiS8FniCI8SHpKN6h191WXtKJnfYwwIRXR0LFjEUhzrUO+BwHp0BNd0w3PyDHYDiGwAYh9TH`,
  beamPre: `eNpjYGBoaGAQYAABR6Yf/GwMDAxGDAwMzAww8MGeASdwVGdgYISqZoRiVF1w3fiMgWmlhzGMD4pyxdB1QcADe1EGBgZbBgaGNYkI
v+F2zAd7RgZCAIsKbgYGBmd/vxBPv1D/0GAMvjEYHLY3RtM2AWIUIzsDm5BjUWZiDh5bHaA2z5oJAiftIfRK+zPzuhJ/VpyzF8tz
PCa2/gLY/f+hAK4ZAAhoOtY=`,
  beamMid: `eNozZkAFExjBFCM7A5uQY1FmYg4DbrBDrvV14I599g4YYvPsGRgYGQBgoAuH`,
  beamPost: `eNpjYMABGtwcjMHgsj1E4IE9A73AfyjAJsfOwMDAyMjQLMjMwM/AwMDCwMBQMYeRheE3RDULAyOI2myAahoDE121keJRfPLy1yIY
zNpf2uvfaNK90cTukJaWdswi5Nv+Jk0Ghuves/i+L38Bl5s1c+apNZO+guVgQGSd+8MqESYHZPumdxqnL/x7yH65ypLzMX1v7dPS
0tb92n3BfqImA4PJ+ZIHB5KPIMvt+/XtIlju9M2qTz81r9rrQu2bOXPmz5A5j+yLNKmfAPgYGMBBDwOMSGKMZJjHAQoLBgYGLiLV
z5oJAjvt2ztAYAZZKZ8RFNgJCP4De0aEZyDggz2MZoFnuzJoZOU5MDJEJV2/LvG8JJNWNK6gRLiLAT+DEeEhEAEAfyLA+A==`,
} as const;

export type V10RecordTemplateKey = keyof typeof V10_TEMPLATES_B64;

const cache: Partial<Record<V10RecordTemplateKey, Uint8Array>> = {};

export function loadV10RecordTemplate(key: V10RecordTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V10_TEMPLATES_B64[key]));
    const expected = V10_RECORD_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(`v10 kayıt şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`);
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
