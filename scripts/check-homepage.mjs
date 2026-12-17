import fs from "fs";
import http from "http";
import path from "path";
import next from "next";
import puppeteer from "puppeteer";

function assert(condition, message) {
  if (!condition) {
    process.exitCode = 1;
    throw new Error(message);
  }
}

function getBrowserExecutablePath() {
  const explicit = process.env.PUPPETEER_EXECUTABLE_PATH;
  if (explicit && fs.existsSync(explicit)) {
    return explicit;
  }

  try {
    const bundled = puppeteer.executablePath();
    if (bundled && fs.existsSync(bundled)) {
      return bundled;
    }
  } catch {
    // Fall through to platform candidates.
  }

  const candidates = [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Users\\hsyn\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];

  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function openHome(page, baseUrl, theme) {
  await page.evaluateOnNewDocument((selectedTheme) => {
    window.localStorage.setItem("theme", selectedTheme);
  }, theme);

  const response = await page.goto(baseUrl, {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  assert(
    response && [200, 304].includes(response.status()),
    `Ana sayfa ${response?.status() ?? "bilinmeyen"} durum kodu döndürdü.`,
  );
  await page.waitForSelector('[data-testid="home-hero"]', { visible: true });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

const requestedPort = Number(process.argv[2] ?? "0");
const screenshotDirectory = process.env.HOMEPAGE_SCREENSHOT_DIR;
if (screenshotDirectory) {
  fs.mkdirSync(screenshotDirectory, { recursive: true });
}

const executablePath = getBrowserExecutablePath();
assert(executablePath, "Puppeteer için yerel Chrome veya Edge bulunamadı.");

const externalBaseUrl = process.env.HOMEPAGE_BASE_URL;
let server;
let baseUrl = externalBaseUrl;

if (!baseUrl) {
  const app = next({
    dev: false,
    dir: process.cwd(),
    hostname: "127.0.0.1",
    port: requestedPort || 3000,
  });

  await app.prepare();
  const handle = app.getRequestHandler();
  server = http.createServer((request, response) => handle(request, response));
  await new Promise((resolve) => server.listen(requestedPort, "127.0.0.1", resolve));
  const resolvedPort = server.address()?.port;
  baseUrl = `http://127.0.0.1:${resolvedPort}`;
}
const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox"] });
const checks = [];

const scenarios = [
  { id: "phone-320-dark", name: "320 px telefon/koyu", width: 320, height: 720, theme: "dark", isMobile: true },
  { id: "phone-390-dark", name: "390 px telefon/koyu", width: 390, height: 844, theme: "dark", isMobile: true },
  { id: "phone-390-light", name: "390 px telefon/açık", width: 390, height: 844, theme: "light", isMobile: true },
  { id: "phone-430-dark", name: "430 px büyük telefon/koyu", width: 430, height: 932, theme: "dark", isMobile: true },
  { id: "phone-844-landscape", name: "844 px yatay telefon/koyu", width: 844, height: 390, theme: "dark", isMobile: true },
  { id: "tablet-768-dark", name: "768 px tablet/koyu", width: 768, height: 1024, theme: "dark", isMobile: true },
  { id: "desktop-1440-dark", name: "1440 px masaüstü/koyu", width: 1440, height: 900, theme: "dark" },
  { id: "desktop-1440-light", name: "1440 px masaüstü/açık", width: 1440, height: 900, theme: "light" },
  { id: "desktop-1920-dark", name: "1920 px geniş ekran/koyu", width: 1920, height: 1080, theme: "dark" },
];

try {
  for (const scenario of scenarios) {
    const page = await browser.newPage();
    await page.setViewport({
      width: scenario.width,
      height: scenario.height,
      deviceScaleFactor: 1,
      isMobile: scenario.isMobile ?? false,
      hasTouch: scenario.isMobile ?? false,
    });
    await openHome(page, baseUrl, scenario.theme);

    const layoutState = await page.evaluate(() => {
      const hero = document.querySelector('[data-testid="home-hero"]');
      const heroRect = hero?.getBoundingClientRect();
      const bottomNav = document.querySelector('[data-testid="global-bottom-nav"]');
      const bottomNavStyle = bottomNav ? window.getComputedStyle(bottomNav) : null;
      const bottomNavVisible =
        Boolean(bottomNav) &&
        bottomNavStyle?.display !== "none" &&
        bottomNavStyle?.visibility !== "hidden";
      const bottomNavRect = bottomNav?.getBoundingClientRect();
      const spacer = document.querySelector('[data-testid="global-bottom-nav-spacer"]');
      const dock = document.querySelector('[data-testid="hologram-dock-toggle"]');
      const dockRect = dock?.getBoundingClientRect();
      const dockBottomNavOverlap =
        dockRect && bottomNavVisible && bottomNavRect
          ? Math.max(
              0,
              Math.min(dockRect.bottom, bottomNavRect.bottom) -
                Math.max(dockRect.top, bottomNavRect.top),
            )
          : 0;

      return {
        heroBottom: heroRect ? heroRect.bottom : 0,
        bottomNavHeight: bottomNavVisible && bottomNavRect ? bottomNavRect.height : 0,
        spacerHeight: spacer ? spacer.getBoundingClientRect().height : 0,
        dockBottomNavOverlap,
      };
    });

    const result = await page.evaluate(() => ({
      h1Count: document.querySelectorAll("h1").length,
      featuredCalculationCount: document.querySelectorAll('[data-testid="home-featured-calculation"]').length,
      resourceCount: document.querySelectorAll('[data-testid="home-resource-link"]').length,
      leadArticleCount: document.querySelectorAll('[data-testid="home-lead-article"]').length,
      supportingArticleCount: document.querySelectorAll('[data-testid="home-supporting-article"]').length,
      phaseCount: document.querySelectorAll('[data-testid="home-phase-link"]').length,
      footerCount: document.querySelectorAll("footer").length,
      sectionCount: document.querySelectorAll("main#main-content section:not(#hero)").length,
      rootSectionCount: document.querySelectorAll(".hp-root section:not(#hero)").length,
      deadAnchorCount: document.querySelectorAll(
        'a[href="#hesapla"], a[href="#ogren"], a[href="#uygula"]',
      ).length,
      closingLinkCount: document.querySelectorAll('[data-testid="home-closing"] a').length,
      statusRailCount: document.querySelectorAll(".home-status-rail").length,
      workflowSectionCount: document.querySelectorAll('[data-testid="home-workflow"]').length,
      floatingLogoCount: document.querySelectorAll('[data-testid="home-scroll-logo"]').length,
      navbarLogoOpacity: Number.parseFloat(
        window.getComputedStyle(
          document.querySelector("[data-home-navbar-logo]")?.firstElementChild ??
            document.querySelector("[data-home-navbar-logo]"),
        ).opacity,
      ),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      overflowElements: Array.from(document.querySelectorAll("body *"))
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            element: `${element.tagName.toLowerCase()}.${Array.from(element.classList).join(".")}`,
            left: Math.round(rect.left),
            right: Math.round(rect.right),
          };
        })
        .filter(({ left, right }) => left < -1 || right > window.innerWidth + 1)
        .slice(0, 8),
    }));

    assert(result.h1Count === 1, `${scenario.name}: tek bir h1 bulunmalı.`);
    assert(result.featuredCalculationCount === 0, `${scenario.name}: öne çıkan hesap bölümü kaldırılmış olmalı.`);
    assert(result.resourceCount === 0, `${scenario.name}: hızlı kaynak bağlantıları kaldırılmış olmalı.`);
    assert(result.leadArticleCount === 0, `${scenario.name}: ana teknik içerik kaldırılmış olmalı.`);
    assert(result.supportingArticleCount === 0, `${scenario.name}: destekleyici içerikler kaldırılmış olmalı.`);
    assert(result.phaseCount === 0, `${scenario.name}: bina fazı bölümü kaldırılmış olmalı.`);
    assert(result.footerCount === 0, `${scenario.name}: sayfa alt bilgisi (footer) kaldırılmış olmalı.`);
    assert(result.sectionCount === 0, `${scenario.name}: hero dışında ek bölüm bulunmamalı.`);
    assert(result.rootSectionCount === 0, `${scenario.name}: hero dışında ek bölüm (hero kökü) bulunmamalı.`);
    assert(result.deadAnchorCount === 0, `${scenario.name}: silinen bölümlere giden ölü bağlantı bulunmamalı.`);
    assert(result.closingLinkCount === 0, `${scenario.name}: kapanış yolu kaldırılmış olmalı.`);
    assert(result.statusRailCount === 0, `${scenario.name}: üst sayaç rayı kaldırılmış olmalı.`);
    assert(result.workflowSectionCount === 0, `${scenario.name}: tekrarlayan workflow bandı kaldırılmış olmalı.`);
    assert(result.floatingLogoCount === 0, `${scenario.name}: dekoratif kayan logo kaldırılmış olmalı.`);

    assert(result.navbarLogoOpacity > 0.9, `${scenario.name}: navbar logosu görünür değil.`);
    assert(
      !result.horizontalOverflow,
      `${scenario.name}: yatay taşma oluştu (${JSON.stringify(result.overflowElements)}).`,
    );
    if (scenario.width <= 390) {
      assert(result.scrollHeight < 9000, `${scenario.name}: mobil sayfa hâlâ fazla uzun (${result.scrollHeight}px).`);
    }
    assert(
      result.scrollHeight <= result.viewportHeight + 1,
      `${scenario.name}: hero-only sayfa tek ekran olmalı, kaydırılmamalı (${result.scrollHeight}px > ${result.viewportHeight}px + 1px).`,
    );
    assert(
      layoutState.spacerHeight === 0,
      `${scenario.name}: ana sayfada global alt menü akış spacer'ı olmamalı (${layoutState.spacerHeight}px).`,
    );
    assert(
      layoutState.heroBottom >= result.viewportHeight - layoutState.bottomNavHeight - 2 &&
        layoutState.heroBottom <= result.viewportHeight + 2,
      `${scenario.name}: hero ekranı doldurmalı, altta boş bant kalmamalı (hero alt kenarı ${layoutState.heroBottom}px, viewport ${result.viewportHeight}px, alt menü ${layoutState.bottomNavHeight}px).`,
    );
    assert(
      layoutState.dockBottomNavOverlap === 0,
      `${scenario.name}: hologram dock düğmesi global alt menü ile örtüşmemeli (${layoutState.dockBottomNavOverlap}px).`,
    );

    if (screenshotDirectory) {
      await page.screenshot({
        path: path.join(screenshotDirectory, `${scenario.id}.png`),
        fullPage: true,
      });
    }
    checks.push(`${scenario.name} düzeni (${result.scrollHeight}px)`);
    await page.close();
  }

  const interactionPage = await browser.newPage();
  await interactionPage.setViewport({ width: 1440, height: 900 });
  await openHome(interactionPage, baseUrl, "dark");

  await interactionPage.click('[data-testid="home-hero"] button[aria-controls="command-palette-dialog"]');
  await interactionPage.waitForSelector("#command-palette-dialog", { visible: true, timeout: 10000 });
  await interactionPage.keyboard.press("Escape");
  await interactionPage.waitForSelector("#command-palette-dialog", { hidden: true, timeout: 5000 });

  await interactionPage.click('[data-testid="hologram-dock-toggle"]');
  await interactionPage.waitForSelector('button[aria-label="Açık tema"]', { visible: true, timeout: 8000 });
  await interactionPage.click('button[aria-label="Açık tema"]');
  const switchedAtmosphere = await interactionPage.$eval(
    "[data-home-atmosphere]",
    (element) => element.getAttribute("data-home-atmosphere"),
  );
  assert(switchedAtmosphere === "alabaster", "Hologram atmosfer seçici açık temaya geçmedi.");

  await interactionPage.keyboard.press("Home");
  await interactionPage.keyboard.press("Tab");
  const focusedElement = await interactionPage.evaluate(() => ({
    tag: document.activeElement?.tagName,
    label: document.activeElement?.getAttribute("aria-label"),
    href: document.activeElement?.getAttribute("href"),
  }));
  assert(
    focusedElement.tag === "A" || focusedElement.tag === "BUTTON",
    `Klavye odağı etkileşimli bir öğeye geçmedi (${JSON.stringify(focusedElement)}).`,
  );
  checks.push("arama, hologram atmosfer geçişi ve klavye odağı");
  await interactionPage.close();

  const reducedMotionPage = await browser.newPage();
  await reducedMotionPage.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await reducedMotionPage.setViewport({ width: 1440, height: 900 });
  await openHome(reducedMotionPage, baseUrl, "dark");
  const reducedMotionState = await reducedMotionPage.evaluate(() => ({
    dispersion:
      document.querySelector('[data-testid="hologram-canvas"]')?.getAttribute("data-dispersion") ?? "0.0000",
  }));
  assert(reducedMotionState.dispersion === "0.0000", "Azaltılmış harekette hologram dağılımı sıfır kalmalı.");
  checks.push("azaltılmış hareket tercihi");
  await reducedMotionPage.close();

  console.log(JSON.stringify({ status: "ok", baseUrl, checks }, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}
