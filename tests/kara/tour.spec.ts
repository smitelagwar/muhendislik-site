import { test, expect } from "@playwright/test";

const project = "/sanal-tur/proje/suheyla-kara";
const modeNames = [["normal", "İç mekân"], ["santiye", "Şantiye"], ["elektrik", "Elektrik"]];
test("project entry opens three isolated scenes without Selvi assets", async ({ page }, info) => {
  const thirdParty = new Set<string>();
  const captures: Record<string, string[]> = {};
  const expectedAssets = [
    ["shell", "furniture"], ["structure"], ["structure", "electrical"],
  ];
  const origin = new URL(info.project.use.baseURL!).origin;
  await page.route("**/*", async (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== origin) {
      thirdParty.add(url.hostname);
      return r.abort();
    }
    return r.continue();
  });
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(project);
  await expect(page.getByRole("heading", { name: "Süheyla Kara" })).toBeVisible();
  for (let i = 0; i < modeNames.length; i++) {
    const [mode, label] = modeNames[i];
    const found: string[] = [];
    const onRequest = (r: { url: () => string }) => {
      const p = new URL(r.url()).pathname;
      if (/\/selvi[-/]/.test(p)) found.push(p);
      if (p.startsWith("/suheyla-kara/") && p.endsWith(".glb")) found.push(p);
    };
    page.on("request", onRequest);
    await page.getByRole("link", { name: new RegExp(label, "i") }).first().click();
    const stage = page.locator("[data-kara-state]");
    await expect(stage).toHaveAttribute("data-kara-state", "ready", { timeout: 28_000 });
    await expect(stage).toHaveAttribute("data-kara-mode", mode);
    for (const asset of expectedAssets[i]) {
      expect(found.some((p) => p.startsWith("/suheyla-kara/" + asset + "-"))).toBe(true);
    }
    expect(found.filter((p) => /\/selvi[-/]/.test(p))).toEqual([]);
    captures[mode] = found;
    await page.screenshot({ path: info.outputPath(mode + ".png") });
    await page.getByRole("button", { name: "Kat planını aç" }).click();
    await expect(page.getByRole("heading", { name: "Kat planı" })).toBeVisible();
    if (i === 0) {
      const picker = page.getByLabel("Daire / ortak alan");
      await picker.selectOption("d6");
      const room = page.getByRole("dialog", {name:"Kat planı"}).getByRole("button").nth(1);
      await room.click();
      await expect(page).toHaveURL(/oda=d6-/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      const before = await page.locator("canvas").getAttribute("data-kara-yaw");
      const box = await page.locator("canvas").boundingBox();
      if (box && !info.project.use.isMobile) {
        await page.mouse.move(box.width / 2, box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.width / 2 + 70, box.height / 2, { steps: 8 });
        await page.mouse.up();
        await expect(page.locator("canvas")).not.toHaveAttribute("data-kara-yaw", before ?? "", { timeout: 4_000 });
      }
    } else {
      await page.getByRole("button", { name: "Paneli kapat" }).click();
    }
    if (mode === "santiye") {
      const structure = page.getByRole("button", { name: "Yalnız taşıyıcılar" });
      await structure.click();
      await expect(structure).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("canvas")).toHaveAttribute("data-kara-masonry", "false");
      await expect(page.locator("canvas")).toHaveAttribute("data-kara-masonry-hidden", /^[1-9][0-9]*$/);
      await structure.click();
    }
    if (mode === "elektrik") {
      await page.getByRole("button", { name: /Hatları incele/ }).first().click();
      await page.getByLabel("Hat grubu").selectOption("zayif");
      await expect(page.getByRole("heading", { name: "Hatları incele" })).toBeVisible();
      await expect(page.getByText(/Bu bir pafta izidir/)).toBeVisible();
      await page.getByRole("button", { name:"Paneli kapat" }).click();
    }
    await page.getByRole("link", { name: "Projenin girişine dön" }).click();
    page.off("request", onRequest);
  }
  expect(errors).toEqual([]);
  await info.attach("asset-requests", { body: JSON.stringify({ captures, blockedHosts: [...thirdParty] }, null, 2), contentType: "application/json" });
});

test("missing GLB shows actionable retry; no fallback or cross-project fetch", async ({ page }) => {
  const seen: string[] = [];
  const pattern = "**/suheyla-kara/furniture-d7-*.glb";
  page.on("request", (r) => seen.push(new URL(r.url()).pathname));
  await page.route(pattern, (r) => r.fulfill({ status: 404, body: "Test: missing asset" }));
  await page.goto(project + "/normal");
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state", "error", { timeout: 18_000 });
  await expect(page.locator("[data-kara-state]").getByRole("alert")).toContainText("sahne verileri");
  await page.unroute(pattern);
  await page.getByRole("button", { name: "Yeniden dene" }).click();
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state", "ready", { timeout: 25_000 });
  expect(seen.filter((p) => /\/selvi[-/]/.test(p))).toEqual([]);
});

test("old Mustafa Selvi entry and 3D modes remain independent", async ({ page }) => {
  await page.goto("/sanal-tur");
  await expect(page.getByText("Mustafa Selvi", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Projeler", exact: true }).first().click();
  await expect(page.getByRole("link", { name: /Süheyla Kara/ })).toHaveAttribute("href", project);
  for (const route of ["/sanal-tur/santiye", "/sanal-tur/elektrik"]) {
    await page.goto(route);
    await expect(page.locator("[data-walk]")).toHaveAttribute("data-walk", "ready", { timeout: 25_000 });
    await expect(page.locator("canvas")).toHaveAccessibleName(/Mustafa Selvi/);
  }
  await page.goto("/sanal-tur/proje/mustafa-selvi?mod=orijinal", { waitUntil:"domcontentloaded" });
  await expect(page.getByRole("navigation",{name:"Tur konumu"})).toBeVisible({ timeout: 28_000 });
});

test("quality setting and active rendering; mobile touch stick moves the camera", async ({ page, context }, info) => {
  await page.goto(project + "/normal?oda=ortak-kat-holu");
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state", "ready", { timeout: 28_000 });
  const canv = page.locator("canvas");
  const warm = await page.evaluate(() =>
    performance.getEntriesByType("resource").filter((r) => r.name.endsWith(".glb"))
      .map((r) => ({ name: new URL(r.name).pathname, ms: +(r as PerformanceResourceTiming).duration.toFixed(1), bytes: (r as PerformanceResourceTiming).transferSize })),
  );
  await page.getByRole("button", { name: "Tur ayarları" }).click();
  const quality = page.getByLabel("Görüntü kalitesi");
  await quality.selectOption("detayli");
  await expect(quality).toHaveValue("detayli");
  const detailed = await canv.evaluate((c: HTMLCanvasElement) => c.width);
  await quality.selectOption("akici");
  await expect(quality).toHaveValue("akici");
  const smooth = await canv.evaluate((c: HTMLCanvasElement) => c.width);
  expect(smooth).toBeLessThan(detailed);
  const pace = page.getByRole("slider", { name: "Yürüme hızı" });
  await pace.press("End");
  for (let i = 0; i < 3; i++) await pace.press("ArrowLeft");
  await expect(pace).toHaveValue("1.5");
  await page.getByRole("button", { name: "Paneli kapat" }).click();
  await canv.focus();
  const before = await canv.getAttribute("data-kara-x");
  const zBefore = await canv.getAttribute("data-kara-z");
  if (info.project.use.isMobile) {
    const joystick = await page.locator("[data-kara-stick]").boundingBox();
    expect(joystick).toBeTruthy();
    if (!joystick) throw Error("Touch stick missing");
    const x = joystick.x + joystick.width / 2, y = joystick.y + joystick.height / 2;
    const cdp = await context.newCDPSession(page);
    const touch = (id: "touchStart" | "touchMove" | "touchEnd", coords: { x: number; y: number }[]) =>
      cdp.send("Input.dispatchTouchEvent", { type: id, touchPoints: coords });
    await touch("touchStart", [{ x, y }]);
    await touch("touchMove", [{ x, y: y - 26 }]);
    await page.waitForTimeout(620);
    await touch("touchEnd", []);
    await cdp.detach();
  } else {
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(620);
    await page.keyboard.up("KeyW");
  }
  const after = await Promise.all([canv.getAttribute("data-kara-x"), canv.getAttribute("data-kara-z")]);
  expect(Math.hypot(Number(after[0]) - Number(before), Number(after[1]) - Number(zBefore))).toBeGreaterThan(.2);
  await page.keyboard.down("KeyQ");
  const motion = await canv.evaluate(async (c: HTMLCanvasElement) => {
    const gl = c.getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_debug_renderer_info");
    const renderer = extension ? String(gl?.getParameter(extension.UNMASKED_RENDERER_WEBGL)) : "Unknown";
    const deltas = await new Promise<number[]>((resolve) => {
      const values: number[] = [];
      let start = 0, last = 0;
      function sample(now: number) {
        if (!start) start = now;
        if (last) values.push(now - last);
        last = now;
        if (now - start < 2700) requestAnimationFrame(sample); else resolve(values);
      }
      requestAnimationFrame(sample);
    });
    const sorted = [...deltas].sort((a, b) => a - b);
    return { renderer, frames: deltas.length, p95ms: +(sorted[Math.floor(sorted.length * .95)] ?? 0).toFixed(2) };
  });
  await page.keyboard.up("KeyQ");
  expect(motion.frames).toBeGreaterThan(5);
  await info.attach("performance", { body: JSON.stringify({ detailed, smooth, motion, resource: warm }, null, 2), contentType: "application/json" });
});
