// ADR-061 parite regresyon testleri.
//
// Bu testler, kaynak depodan (smitelagwar/english) gelen davranışın portalda
// bozulmasını yakalar. Kırmızı çizgi kaynakları:
//   - ISTEMEDIKLERIM.md: "Mobilde backdrop-filter kesinlikle yasaktır", "Işınlanan/kesik
//     kart geçişleri yasaktır", "Çalışan mevcut altyapıyı bozmak yasaktır".
//   - MISTAKES_AND_GUARDRAILS.md H-02: mobilde 0 görünür backdrop-filter.
//
// Kapsam: /ingilizce yüzeyi (Next.js App Router, /ingilizce rotası).
import { expect, test } from "@playwright/test";

const APP = "/ingilizce";
/** Karşılama ekranının sunucu HTML'indeki kalıcı işareti. */
const WELCOME_MARKER = "Kartları kaydır, kalıcı öğren";
/** Uygulama kabuğunun (sekme çubuğu) sunucu HTML'indeki kalıcı işareti. */
const SHELL_MARKER = "Kartlar";

test.describe("İngilizce kaynak parite regresyonları", () => {
  test("deep link sunucu HTML'inde karşılama ekranı flaşı yapmaz", async ({ request }) => {
    // Kaynak davranışı: giriş kararı URL'den TEK SEFER alınır. Sunucu da gerçek
    // sorguyu görmeli; aksi hâlde SSR karşılama ekranını basar, hydration sonrası
    // uygulamaya geçer ve giriş animasyonu yeniden oynatılır.
    const deepLink = await request.get(`${APP}?mode=grammar`);
    expect(deepLink.status()).toBe(200);
    const deepHtml = await deepLink.text();
    expect(deepHtml, "deep-link HTML'inde karşılama ekranı bulunmamalı").not.toContain(
      WELCOME_MARKER
    );
    expect(deepHtml, "deep-link HTML'inde uygulama kabuğu olmalı").toContain(
      SHELL_MARKER
    );

    const root = await request.get(APP);
    expect(root.status()).toBe(200);
    const rootHtml = await root.text();
    expect(rootHtml, "kök URL'de karşılama ekranı sunucu HTML'inde olmalı").toContain(
      WELCOME_MARKER
    );
  });

  test("mobilde 0 görünür backdrop-filter (kaynak veto listesi)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(APP, { waitUntil: "domcontentloaded" });
    const enter = page.getByRole("button", { name: /Uygulamaya giriş yap/i });
    await expect(enter).toBeVisible({ timeout: 20_000 });
    await enter.click();
    await page.waitForTimeout(1500);

    const measure = async (label: string) => {
      const result = await page.evaluate(() => {
        const visible = (el: Element) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return (
            r.width > 0 &&
            r.height > 0 &&
            s.display !== "none" &&
            s.visibility !== "hidden" &&
            Number(s.opacity) > 0.01
          );
        };
        const blurred = Array.from(document.querySelectorAll("*")).filter((el) => {
          if (!visible(el)) return false;
          const s = getComputedStyle(el);
          const bf = s.backdropFilter || s.webkitBackdropFilter || "none";
          return bf.trim() !== "none" && bf.trim() !== "";
        });
        return {
          count: blurred.length,
          sample: blurred.slice(0, 5).map((el) => {
            const s = getComputedStyle(el);
            return {
              cls: (el.className || "").toString().slice(0, 60),
              bf: (s.backdropFilter || s.webkitBackdropFilter || "").slice(0, 40),
            };
          }),
        };
      });
      expect(
        result.count,
        `${label} ekranında mobilde blur uygulanan öğe var: ${JSON.stringify(result.sample)}`
      ).toBe(0);
    };

    await measure("deste");
    await page.getByRole("button", { name: "Gramer" }).click();
    await page.waitForTimeout(1200);
    await measure("gramer");
    const labTab = page.getByRole("tab", { name: "Laboratuvar" });
    if (await labTab.count()) {
      await labTab.click();
      await page.waitForTimeout(900);
      await measure("laboratuvar");
    }
  });

  test("gramer atölyesinde sonraki soruya geçince seçim sıfırlanır", async ({ page }) => {
    const viewport = page.viewportSize();
    if (viewport && viewport.width < 800) {
      test.skip(true, "atölye akışı masaüstünde doğrulanır");
    }
    await page.goto(APP, { waitUntil: "domcontentloaded" });
    const enter = page.getByRole("button", { name: /Uygulamaya giriş yap/i });
    await expect(enter).toBeVisible({ timeout: 20_000 });
    await enter.click();

    await page.getByRole("button", { name: "Gramer" }).click();
    const labTab = page.getByRole("tab", { name: "Ustalık Atölyesi" });
    await expect(labTab).toBeVisible({ timeout: 20_000 });
    await labTab.click();

    // Atölye kavşağından tarama oturumunu başlat.
    const cta = page.getByTestId("grammar-lab-hero-cta");
    await expect(cta).toBeVisible({ timeout: 20_000 });
    await cta.click();

    // Oturum aşamasındaki ilk seçenek düğmesine bas (hangi aşama olursa olsun).
    const stage = page.locator('[data-testid^="stage-"]').first();
    await expect(stage).toBeVisible({ timeout: 20_000 });
    const option = stage.locator("button").filter({ hasText: /^\d/ }).first();
    await expect(option).toBeVisible({ timeout: 20_000 });
    await option.click();

    // Cevaplanan soruda seçenekler kilitlenir.
    await expect(option).toBeDisabled();

    const next = page.getByTestId("lab-next-btn").first();
    await expect(next).toBeVisible({ timeout: 10_000 });
    await next.click();

    // Yeni soruda seçim temizlenmiş olmalı: seçenekler tekrar tıklanabilir.
    const nextStage = page.locator('[data-testid^="stage-"]').first();
    const nextOption = nextStage.locator("button").filter({ hasText: /^\d/ }).first();
    await expect(nextOption).toBeEnabled({ timeout: 10_000 });
  });
});
