/**
 * Geriye dönük uyumlu cephe (`writers/r1-r3-lite-writer.ts`).
 * Asıl tam yazıcılar `r1-material-writer.ts` ve `r3-seismic-writer.ts` içindedir.
 */

export {
  R1_TF_CM2_TO_MPA,
  R1_TF_M2_TO_MPA,
  computeShearModulusMpa,
  computeTs500FctkMpa,
  isForbiddenCorruptedConcrete,
  patchR1PrimaryConcreteMaterial,
  resolveR1ConcreteParams,
  type ResolvedR1ConcreteParams,
} from "./r1-material-writer";

export {
  R3_BACKBONE_TEMPLATE_DEFAULTS,
  R3_VALID_EXPOSURE_CLASSES,
  R3_VALID_SPECTRUM_IDS,
  patchR3PreFloorAndSpectrum,
  resolveImportanceIFromBks,
  resolveR3Params,
  type ResolvedR3Params,
} from "./r3-seismic-writer";
