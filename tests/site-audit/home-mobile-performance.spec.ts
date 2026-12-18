import { expect, test } from "@playwright/test";

// Yerel Windows/Linux donanım WebGL yolunun test edilebilmesi için yalnız bu dosyaya özel bayraklar
test.use({
  launchOptions: {
    args:
      process.platform === "win32"
        ? ["--no-sandbox", "--use-gl=angle", "--use-angle=d3d11", "--ignore-gpu-blocklist"]
        : ["--no-sandbox", "--enable-webgl"],
  },
});

async function enableCpuThrottle4x(page: import("@playwright/test").Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  return cdp;
}

test.describe("Anasayfa Mobil Performans ve Bütçe Kilidi", () => {
  test("1. Kritik yol (4x CPU): load öncesinde three.js / hologram parçası ve doku istenmez", async ({
    page,
  }) => {
    await enableCpuThrottle4x(page);

    const beforeLoadRequests: string[] = [];
    const jsResponsesBeforeLoad: Array<{ url: string; body: string }> = [];
    let loadFired = false;

    page.on("request", (req) => {
      if (!loadFired) {
        beforeLoadRequests.push(req.url());
      }
    });
    page.on("response", async (res) => {
      if (loadFired) return;
      const url = res.url();
      if (url.endsWith(".js") && res.status() === 200) {
        try {
          const body = await res.text();
          jsResponsesBeforeLoad.push({ url, body });
        } catch {
          // Stream may close on teardown
        }
      }
    });

    await page.goto("/", { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForLoadState("load");
    loadFired = true;

    const leakedUrls = beforeLoadRequests.filter(
      (u) =>
        u.includes("hologram-canvas") ||
        u.includes("holo-bust-packed") ||
        u.includes("holo-building-packed") ||
        u.includes("holo-mosque-packed"),
    );
    expect(leakedUrls, `load öncesi hologram isteği sızdı: ${JSON.stringify(leakedUrls)}`).toEqual([]);

    const leakedJs = jsResponsesBeforeLoad.filter(
      ({ body }) =>
        body.includes("HologramWebGLRenderer") ||
        body.includes("sampleSubject") ||
        body.includes("THREE.ShaderMaterial") ||
        body.includes("WebGLRenderer"),
    );
    expect(
      leakedJs.map((x) => x.url),
      `load öncesi three/hologram kodu yüklendi`,
    ).toEqual([]);
  });

  test("2. JS devre dışıyken SSR hero posteri görünür ve boyutlu olur", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      javaScriptEnabled: false,
    });
    try {
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "domcontentloaded", timeout: 30_000 });
      const posterImg = page.locator('[data-testid="home-hero-poster"] img');
      await expect(posterImg).toBeVisible();
      const info = await posterImg.evaluate((el) => {
        const img = el as HTMLImageElement;
        return {
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          currentSrc: img.currentSrc,
        };
      });
      expect(info.complete).toBe(true);
      expect(info.naturalWidth).toBeGreaterThan(0);
      expect(info.naturalHeight).toBeGreaterThan(0);
      expect(info.currentSrc).toContain("bust-crimson-mobile");
    } finally {
      await context.close();
    }
  });

  test("3. Boşta kare sayısı (4x CPU): WebGL hazır olduktan sonra 3 sn boşta frames <= 2", async ({
    page,
  }) => {
    await enableCpuThrottle4x(page);
    await page.addInitScript(() => {
      (window as Window & { __ENABLE_HOLO_PROBE__?: boolean }).__ENABLE_HOLO_PROBE__ = true;
    });

    await page.goto("/", { waitUntil: "domcontentloaded", timeout: 30_000 });
    await expect(page.locator('[data-testid="hologram-canvas"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-testid="hologram-canvas"]')).toHaveAttribute(
      "data-bust-ready",
      "true",
      { timeout: 15_000 },
    );

    await page.waitForTimeout(400);
    const startStats = await page.evaluate(
      () => (window as Window & { __holoStats?: { frames: number; uploads: number; impulses: number } }).__holoStats,
    );
    expect(startStats, "__holoStats etkin olmalı").toBeDefined();

    await page.waitForTimeout(3000);
    const endStats = await page.evaluate(
      () => (window as Window & { __holoStats?: { frames: number; uploads: number; impulses: number } }).__holoStats,
    );
    const idleFramesDelta = (endStats?.frames ?? 0) - (startStats?.frames ?? 0);
    expect(idleFramesDelta, `Mobil 3 sn boşta kare artışı ${idleFramesDelta} > 2`).toBeLessThanOrEqual(2);
  });

  test("4. Dikey dokunmatik kaydırma & Tap şok dalgası (4x CPU): kaydırmada uzun görev 0, impuls 0; tap -> >0 -> 0", async ({
    page,
  }) => {
    const cdp = await enableCpuThrottle4x(page);
    await page.addInitScript(() => {
      (window as Window & { __ENABLE_HOLO_PROBE__?: boolean; __longTasks?: number[] }).__ENABLE_HOLO_PROBE__ = true;
      (window as Window & { __longTasks?: number[] }).__longTasks = [];
      if (typeof PerformanceObserver !== "undefined") {
        const obs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            (window as Window & { __longTasks?: number[] }).__longTasks?.push(entry.duration);
          }
        });
        obs.observe({ type: "longtask", buffered: true });
      }
    });

    await page.goto("/", { waitUntil: "domcontentloaded", timeout: 30_000 });
    const canvas = page.locator('[data-testid="hologram-canvas"]');
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    await expect(canvas).toHaveAttribute("data-bust-ready", "true", { timeout: 15_000 });
    await page.waitForTimeout(300);

    // Uzun görev gözlemcisini dikey kaydırma öncesi sıfırla
    const beforeScroll = await page.evaluate(() => {
      const w = window as Window & {
        __longTasks?: number[];
        __holoStats?: { frames: number; uploads: number; impulses: number };
      };
      w.__longTasks = [];
      return {
        impulses: w.__holoStats?.impulses ?? 0,
        uploads: w.__holoStats?.uploads ?? 0,
      };
    });

    const box = await page.locator('[data-testid="home-hero-visual"]').boundingBox();
    expect(box).not.toBeNull();
    const cx = Math.round(box!.x + box!.width / 2);
    const cy = Math.round(box!.y + box!.height * 0.55);

    // Hero üzerinde gerçek dikey dokunmatik kaydırma jesti
    await cdp.send("Input.synthesizeScrollGesture", {
      x: cx,
      y: cy,
      yDistance: -180,
      xDistance: 0,
      gestureSourceType: "touch",
      speed: 450,
    });
    await page.waitForTimeout(300);

    const afterScroll = await page.evaluate(() => {
      const w = window as Window & {
        __longTasks?: number[];
        __holoStats?: { frames: number; uploads: number; impulses: number };
      };
      return {
        longTasksOver50: (w.__longTasks ?? []).filter((d) => d > 50),
        impulses: w.__holoStats?.impulses ?? 0,
        dispersion: document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-dispersion"),
      };
    });

    expect(
      afterScroll.longTasksOver50,
      `Kaydırmada >50 ms uzun görev oluştu: ${JSON.stringify(afterScroll.longTasksOver50)}`,
    ).toEqual([]);
    expect(afterScroll.impulses).toBe(beforeScroll.impulses);
    expect(afterScroll.dispersion).toBe("0.0000");

    // Hero'ya tap -> şok dalgası tetiklenir, ~2.2 sn sonra 0.0000 olur ve GPU bufferSubData yüklemesi olmaz
    await page.touchscreen.tap(cx, cy);
    await page.waitForTimeout(160);
    const duringTap = await page.evaluate(() => ({
      dispersion: Number(document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-dispersion") ?? "0"),
      impulses: (window as Window & { __holoStats?: { impulses: number } }).__holoStats?.impulses ?? 0,
      uploads: (window as Window & { __holoStats?: { uploads: number } }).__holoStats?.uploads ?? 0,
    }));
    expect(duringTap.dispersion).toBeGreaterThan(0);
    expect(duringTap.impulses).toBeGreaterThan(beforeScroll.impulses);
    expect(duringTap.uploads).toBe(beforeScroll.uploads);

    await page.waitForTimeout(2200);
    const afterDecay = await page.evaluate(() => ({
      dispersion: document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-dispersion"),
      framesAtRestStart: (window as Window & { __holoStats?: { frames: number } }).__holoStats?.frames ?? 0,
    }));
    expect(afterDecay.dispersion).toBe("0.0000");

    await page.waitForTimeout(600);
    const framesAtRestEnd = await page.evaluate(
      () => (window as Window & { __holoStats?: { frames: number } }).__holoStats?.frames ?? 0,
    );
    expect(framesAtRestEnd - afterDecay.framesAtRestStart).toBe(0);
  });

  test("5. Azaltılmış hareket: prefers-reduced-motion=reduce iken WebGL otomatik yüklenmez", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "load", timeout: 30_000 });
      await page.waitForTimeout(2800);
      await expect(page.locator('[data-testid="home-hero-poster"] img')).toBeVisible();
      await expect(page.locator('[data-testid="hologram-canvas"]')).toHaveCount(0);
      const dispersion = await page.evaluate(
        () =>
          document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-dispersion") ??
          "0.0000",
      );
      expect(dispersion).toBe("0.0000");
    } finally {
      await context.close();
    }
  });
});
