"use client";

import { useCallback, useEffect } from "react";
import { useTheme } from "next-themes";
import { EnglishApp } from "@/components/ingilizce/english-app";
import type { ThemeMode } from "@/lib/ingilizce/theme";

interface IngilizceClientProps {
  /** Next.js Server Component `searchParams`'tan üretilen "?..." sorgu dizesi. */
  initialSearch?: string;
}

/**
 * Sıfır-fork portal adaptörü.
 *
 * - `english-app.tsx` / `english-workspace.tsx` çatallanmaz; kaynak `EnglishApp`
 *   yalnızca iki prop (`initialSearch`, `onThemeModeChange`) ile beslenir.
 * - Tema senkronizasyonu `next-themes` `setTheme` üzerinden yapılır. Portalın
 *   `ThemeProvider`'ı `enableSystem={false}` ile çalıştığı için "system" modu
 *   doğrudan `setTheme`'e verilmez: aksi hâlde `localStorage` ve `document`
 *   sınıfı kalıcı olarak "system" olur ve diğer portal sayfaları bozulur.
 *   Bunun yerine mod, İngilizce stüdyosunun kendi çözümlemesiyle (OS tercihi)
 *   somut "light"/"dark" değerine çevrilir.
 * - Servis çalışanısı yalnızca üretimde kaydedilir (geliştirmede SW önbelleği
 *   eski JS/CSS yığınlarını kilitler). Kayıt hatası sessizce yutulur.
 * - Kapsayıcıda `transform`, `filter`, `perspective` veya `contain` KULLANILMAZ:
 *   tam ekran oynatıcının `fixed inset-0` kırılmasını önlemek için gereklidir.
 *   `data-english-studio` işareti zaten `site-shell.tsx` tarafından eklenir.
 */
export function IngilizceClient({ initialSearch }: IngilizceClientProps) {
  const { setTheme } = useTheme();

  const handleThemeModeChange = useCallback(
    (mode: ThemeMode) => {
      if (mode === "system") {
        const prefersDark =
          typeof window !== "undefined" &&
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches;
        setTheme(prefersDark ? "dark" : "light");
        return;
      }
      setTheme(mode);
    },
    [setTheme]
  );

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .register("/ingilizce-sw.js", { scope: "/ingilizce" })
      .catch(() => {
        // Desteklenmeyen/gizli iframe ortamlarında sessiz geçilir.
      });
  }, []);

  return (
    <div className="h-full w-full overflow-hidden">
      <EnglishApp initialSearch={initialSearch} onThemeModeChange={handleThemeModeChange} />
    </div>
  );
}
