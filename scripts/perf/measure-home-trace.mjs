import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.SITE_PERF_URL || "http://127.0.0.1:3005";
const DATA_DIR = path.join(process.cwd(), ".data");
const SHOT_DIR = path.join(DATA_DIR, "baseline-screenshots");

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(SHOT_DIR, { recursive: true });

  let browser = null;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader-webgl"],
    });

    // 1. Mobil 390x844 DPR 3, 6x CPU throttle ile sayfa yükleme + boşta + dokunmatik kaydırma izi
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    const page = await mobileCtx.newPage();

    await page.addInitScript(() => {
      window.__perfLogs = { longTasks: [], rafTimestamps: [] };
      try {
        const obs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__perfLogs.longTasks.push({
              name: e.name,
              startTime: Math.round(e.startTime),
              duration: Math.round(e.duration),
            });
          }
        });
        obs.observe({ type: "longtask", buffered: true });
      } catch {}

      const origRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => {
        return origRaf((ts) => {
          window.__perfLogs.rafTimestamps.push(ts);
          cb(ts);
        });
      };
    });

    const cdp = await mobileCtx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });

    const reqUrls = [];
    const fontRequests = [];
    const prefetchRequests = [];
    page.on("request", (req) => {
      const url = req.url();
      reqUrls.push({ url, resourceType: req.resourceType(), headers: req.headers() });
      if (req.resourceType() === "font" || /\.(woff2?|ttf)(\?|$)/i.test(url)) {
        fontRequests.push(url);
      }
      if (req.headers()["next-router-prefetch"] || req.headers()["purpose"] === "prefetch") {
        prefetchRequests.push(url);
      }
    });

    await cdp.send("Tracing.start", {
      categories: "devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing,v8.execute",
    });

    await page.goto(BASE_URL, { waitUntil: "load", timeout: 45000 });
    await page.waitForSelector('[data-testid="hologram-canvas"]', { timeout: 15000 });
    // Bust veya hazır olma durumunu kısa süre bekle
    await page.waitForTimeout(1500);

    const loadTraceEvents = [];
    cdp.on("Tracing.dataCollected", (d) => loadTraceEvents.push(...(d.value || [])));
    await cdp.send("Tracing.end");
    await page.waitForTimeout(400);
    fs.writeFileSync(
      path.join(DATA_DIR, "trace-home-load.json"),
      JSON.stringify({ traceEvents: loadTraceEvents }),
    );

    const loadMetrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0;
      const preloadLinks = Array.from(document.querySelectorAll('link[rel="preload"]')).map((l) => ({
        as: l.getAttribute("as"),
        href: l.getAttribute("href"),
      }));
      return {
        fcpMs: Math.round(fcp),
        dclMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
        loadMs: nav ? Math.round(nav.loadEventEnd) : 0,
        longTasksAfterLoad: window.__perfLogs.longTasks,
        preloadLinks,
        bustReady: document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-bust-ready"),
      };
    });

    // 2. 5 sn boşta bekleme rAF sayacı
    const rafBeforeIdle = await page.evaluate(() => window.__perfLogs.rafTimestamps.length);
    await page.waitForTimeout(5000);
    const rafAfterIdle = await page.evaluate(() => window.__perfLogs.rafTimestamps.length);
    const idleFrames5s = rafAfterIdle - rafBeforeIdle;

    // 3. Hero üzerinde dokunmatik dikey kaydırma denemesi (6x CPU altında)
    const longTaskBeforeScroll = await page.evaluate(() => window.__perfLogs.longTasks.length);
    await cdp.send("Input.synthesizeScrollGesture", {
      x: 195,
      y: 450,
      yDistance: -220,
      speed: 800,
      gestureSourceType: "touch",
    });
    await page.waitForTimeout(600);
    const scrollState = await page.evaluate((beforeIdx) => ({
      dispersionAfterTouchScroll:
        document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-dispersion") ?? null,
      longTasksDuringScroll: window.__perfLogs.longTasks.slice(beforeIdx),
    }), longTaskBeforeScroll);

    const summary = {
      timestamp: new Date().toISOString(),
      baseUrl: BASE_URL,
      loadMetrics,
      idleFrames5s,
      idleFpsApprox: Number((idleFrames5s / 5).toFixed(1)),
      scrollState,
      totalRequests: reqUrls.length,
      fontRequests: [...new Set(fontRequests)],
      prefetchRequestsCount: prefetchRequests.length,
      prefetchRequests: [...new Set(prefetchRequests)].slice(0, 30),
    };

    fs.writeFileSync(path.join(DATA_DIR, "trace-home-summary.json"), JSON.stringify(summary, null, 2));
    console.log("Mobil iz özeti:", JSON.stringify(summary, null, 2));
    await mobileCtx.close();

    // 4. 9 kombinasyon masaüstü (1440x900) referans ekran görüntüleri
    if (!process.env.SKIP_SCREENSHOTS) {
      const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const dPage = await desktopCtx.newPage();
      const subjects = ["bust", "building", "mosque"];
      const atmospheres = ["crimson", "obsidian", "alabaster"];
      for (const s of subjects) {
        for (const a of atmospheres) {
          await dPage.goto(`${BASE_URL}/?subject=${s}&atmosphere=${a}`, { waitUntil: "networkidle", timeout: 30000 });
          await dPage.waitForSelector(`[data-testid="hologram-canvas"][data-${s}-ready="true"]`, { timeout: 15000 }).catch(() => {});
          await dPage.waitForTimeout(1000);
          await dPage.screenshot({ path: path.join(SHOT_DIR, `desktop-${s}-${a}.png`) });
        }
      }
      // Mobil varsayılan referans
      const mCtx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      const mPage = await mCtx.newPage();
      await mPage.goto(`${BASE_URL}/?subject=bust&atmosphere=crimson`, { waitUntil: "networkidle", timeout: 30000 });
      await mPage.waitForSelector('[data-testid="hologram-canvas"][data-bust-ready="true"]', { timeout: 15000 }).catch(() => {});
      await mPage.waitForTimeout(1000);
      await mPage.screenshot({ path: path.join(SHOT_DIR, "mobile-bust-crimson.png") });
      await mCtx.close();
      await desktopCtx.close();
      console.log(`Referans ekran görüntüleri kaydedildi: ${SHOT_DIR}`);
    }
  } catch (err) {
    console.error("Trace script hatası:", err);
    process.exitCode = 1;
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {}
    }
    process.exit(process.exitCode || 0);
  }
}

main();
