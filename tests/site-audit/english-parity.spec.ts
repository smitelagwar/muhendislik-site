// ADR-061/ADR-062 parite regresyon testleri.
//
// Bu testler, kaynak depodan (smitelagwar/english) gelen davranışın portalda
// bozulmasını yakalar. Kırmızı çizgi kaynakları:
//   - ISTEMEDIKLERIM.md: "Mobilde backdrop-filter kesinlikle yasaktır", "Işınlanan/kesik
//     kart geçişleri yasaktır", "Çalışan mevcut altyapıyı bozmak yasaktır".
//   - MISTAKES_AND_GUARDRAILS.md H-02: mobilde 0 görünür backdrop-filter.
//
// Kapsam: /ingilizce yüzeyi (Next.js App Router, /ingilizce rotası).
import { expect, test, type APIRequestContext, type BrowserContext } from "@playwright/test";
import { SignJWT } from "jose";

const APP = "/ingilizce";
/**
 * T-37'de karşılama ekranının sunucu HTML'indeki kalıcı işareti: giriş düğmesi.
 * (T-18'de kullanılan "Kartları kaydır, kalıcı öğren" başlığı T-37'de değişti.)
 */
const WELCOME_MARKER = "Uygulamaya giriş yap";

/**
 * Site genelinde oturum kapısı vardır (src/proxy.ts): `/ingilizce` da dahil
 * misafirleri `/giris` sayfasına yönlendirir. Proxy oturumu YALNIZCA
 * kriptografik olarak doğrular (DB sorgusu yok), bu yüzden testler geçerli
 * bir oturum JWT'si üretip `insa_site_session` çerezi olarak sunucuya verir.
 *
 * İmza anahtarı `src/lib/site-auth/crypto.ts` ile aynı mantığı izler:
 *   insa-site-auth-v2:<SITE_AUTH_SECRET|SESSION_SECRET|BELGE_SHARE_SECRET|...>
 * Playwright webServer'ı `BELGE_SHARE_SECRET` değerini kendisi doldurur; test
 * süreci de aynı değeri kullanmalıdır.
 */
const SESSION_COOKIE = "insa_site_session";
const FALLBACK_SHARED_SECRET = "dev-local-belge-share-secret-key-32-bytes-minimum-length!";

async function mintSiteSessionToken(): Promise<string> {
  const raw =
    process.env.SITE_AUTH_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    process.env.BELGE_SHARE_SECRET?.trim() ||
    FALLBACK_SHARED_SECRET;
  const key = new TextEncoder().encode(`insa-site-auth-v2:${raw}`);
  return new SignJWT({
    typ: "site_session",
    uid: "u-parity-test",
    rol: "admin",
    rem: false,
    eph: false,
    su: false,
    ver: 1,
    tk: null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("hsyn")
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);
}

async function authenticate(context: BrowserContext, baseURL: string) {
  const token = await mintSiteSessionToken();
  await context.addCookies([
    { name: SESSION_COOKIE, value: token, url: baseURL, httpOnly: true, sameSite: "Lax" },
  ]);
  return token;
}

test.describe("İngilizce kaynak parite regresyonları", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await authenticate(context, baseURL ?? "http://localhost:3005");
  });

  test("deep link sunucu HTML'inde karşılama ekranı flaşı yapmaz", async ({ request }) => {
    // Kaynak davranışı: giriş kararı URL'den TEK SEFER alınır. Sunucu da gerçek
    // sorguyu görmeli; aksi hâlde SSR karşılama ekranını basar, hydration sonrası
    // uygulamaya geçer ve giriş animasyonu yeniden oynatılır.
    const token = await mintSiteSessionToken();
    const headers = { cookie: `${SESSION_COOKIE}=${token}` };
    const deepLink = await request.get(`${APP}?mode=grammar`, { headers });
    expect(deepLink.status()).toBe(200);
    const deepHtml = await deepLink.text();
    expect(deepHtml, "deep-link HTML'inde karşılama ekranı bulunmamalı").not.toContain(
      WELCOME_MARKER
    );

    const root = await request.get(APP, { headers });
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

    await measure("anasayfa");
    // T-37 anasayfası: 12 eşit ağırlıklı modül kartı (HomeHubView).
    await page.getByTestId("home-feature-grammar-roadmap").click();
    await page.waitForTimeout(1200);
    await measure("gramer");
    const labTab = page.getByTestId("grammar-tab-labs");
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

    await page.getByTestId("home-feature-grammar-studio").click();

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

  test("T-37 anasayfası 12 modül kartını gösterir", async ({ page }) => {
    await page.goto(APP, { waitUntil: "domcontentloaded" });
    const enter = page.getByRole("button", { name: /Uygulamaya giriş yap/i });
    await expect(enter).toBeVisible({ timeout: 20_000 });
    await enter.click();

    const hub = page.getByTestId("home-hub-view");
    await expect(hub).toBeVisible({ timeout: 20_000 });

    // Kaynaktaki 12 modül kartı (home-hub.ts / HomeFeatureId).
    const featureIds = [
      "real-media",
      "dialogue-studio",
      "connected-speech",
      "minimal-pairs",
      "quick-response",
      "graded-readings",
      "grammar-roadmap",
      "grammar-studio",
      "grammar-labs",
      "listening-comprehension",
      "audio-quiz",
      "dictionary",
    ];
    for (const id of featureIds) {
      await expect(
        page.getByTestId(`home-feature-${id}`),
        `anasayfa modül kartı bulunamadı: ${id}`
      ).toBeVisible({ timeout: 20_000 });
    }
  });
});
