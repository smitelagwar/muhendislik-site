import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/components/BinaConstructionTimelineVisual.tsx"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: ["src/components/article-client.tsx"],
    rules: {
      // figureIndex is a render-local, deterministic counter used only while
      // synchronously mapping article image blocks. It is reset on every render
      // and never escapes ArticleBody, so this mutation is intentional.
      "react-hooks/immutability": "off",
    },
  },
  {
    // İngilizce stüdyosu, `smitelagwar/english` deposunun tek doğruluk kaynağıyla
    // (ADR-062) birebir aynı dosyaları barındırır. Kaynak deponun lint tabanı
    // yalnızca `tsc --noEmit`'tir (kaynakta ESLint yapılandırması yoktur), bu
    // yüzden React Compiler kuralları orada hiç çalıştırılmamıştır.
    //
    // Bu kuralları kapatıyoruz çünkü:
    //   1) portalın kendi React Compiler derlemesi açık değil (next.config.ts'te
    //      reactCompiler yok) — bu kurallar yalnızca öneri düzeyindedir;
    //   2) bu dosyaları kaynakla birebir aynı tutmak, ADR-062 parite kapısını
    //      (scripts/check-ingilizce-parite.mjs) otomatik olarak sağlar ve
    //      sonraki T-38+ senkronizasyonlarında yeniden uyarlama yükünü kaldırır;
    //   3) ADR-061'de elle kod çatallaması 5 gerçek regresyon doğurmuştu
    //      (durum sıfırlamalarının silinmesi, sahne remount'ları).
    // Davranış değişikliği YOK: kural yalnızca raporlama düzeyindedir.
    files: [
      "src/components/ingilizce/**",
      "src/lib/ingilizce/**",
      "src/app/ingilizce/**",
    ],
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
    },
  },
  {
    files: [
      "src/components/dokumantasyon/preview/markdown-viewer.tsx",
      "src/components/dokumantasyon/preview/text-viewer.tsx",
    ],
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: [
      "src/components/*-studio.tsx",
      "src/components/dokumantasyon/studio/pdf/**",
      "src/lib/dokumantasyon/studio/pdf/**",
    ],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    files: ["scripts/**"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next*/**",
    "test-results/**",
    "playwright-report/**",
    "out/**",
    "build/**",
    "public/vendor/**",
    "public/cad-upstream/**",
    "public/workers/**",
    "scratch/**",
    "next-env.d.ts",
    ".agent/**",
    "get-shit-done/**",
    "-EKLEDİKLERİM/**",
    ".tmp/**",
    "output.html",
    "lint.txt",
    "lint_output.txt",
    "snapshot*.png",
    "puppeteer*.js",
    "test_scrollytelling.js",
    ".next-dev.err.log",
    ".next-dev.out.log",
  ]),
]);

export default eslintConfig;
