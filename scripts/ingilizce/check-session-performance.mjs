import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:3197";
const baseline = process.argv.includes("--baseline");
const flow = process.argv.includes("--flow");
const long = process.argv.includes("--long");
const stress = process.argv.includes("--stress");
const network = process.argv.includes("--network");
const engine = process.env.ENGLISH_PERF_BROWSER ?? "chromium";
const browserType = { chromium, firefox, webkit }[engine];
const voice = "en_US-lessac-medium";
const viewport = process.env.ENGLISH_PERF_VIEWPORT === "tablet"
  ? { width: 820, height: 1180 }
  : process.env.ENGLISH_PERF_VIEWPORT === "desktop"
    ? { width: 1366, height: 900 }
    : { width: 390, height: 844 };
const tracePath = process.env.ENGLISH_PERF_TRACE;
const rounds = Number(process.env.ENGLISH_PERF_ROUNDS ?? (long || stress || flow || network ? 1 : 3));

async function installVoice(page, requested = voice) {
  const id = (value) => page.getByTestId(value);
  await id("voice-download-" + requested).click();
  const modelVisible = async () =>
    await id("voice-select-" + requested).isVisible() || await id("voice-active-" + requested).isVisible();
  const deadline = Date.now() + 75000;
  while (!await modelVisible() && Date.now() < deadline) await page.waitForTimeout(500);
  assert.ok(await modelVisible(), "download completed for " + requested);
  if (await id("voice-select-" + requested).isVisible()) await id("voice-select-" + requested).click();
}

async function advance(page) {
  const id = (value) => page.getByTestId(value);
  const old = (await id("study-position").innerText()).trim();
  await id("btn-known").click();
  await page.waitForFunction((pos) =>
    document.querySelector('[data-testid="study-position"]')?.textContent.trim() !== pos,
  old, { timeout: 8000 });
}

const percentile = (values, ratio = 0.95) => values.length
  ? values.toSorted((a, b) => a - b)[Math.ceil(values.length * ratio) - 1]
  : null;

async function run(browser) {
  const context = await browser.newContext({ viewport, hasTouch: viewport.width < 1000, reducedMotion: "reduce" });
  try {
    await context.addInitScript(() => {
      const durations = { long: [], inputs: [], sounds: [] };
      window.englishPerf = durations;
      let pointerAt = 0;
      document.addEventListener("pointerdown", () => { pointerAt = performance.now(); }, true);
      if (typeof AudioBufferSourceNode !== "undefined") {
        const bufferStart = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          const result = bufferStart.apply(this, args);
          if (this.context.state === "running" && this.buffer?.duration > 0.1) {
            durations.sounds.push(Math.round(performance.now() - pointerAt));
          }
          return result;
        };
      }
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.addEventListener("playing", () => {
          if (this.currentSrc.startsWith("blob:")) durations.sounds.push(Math.round(performance.now() - pointerAt));
        }, { once: true });
        return play.call(this);
      };
      if (PerformanceObserver.supportedEntryTypes.includes("longtask")) {
        new PerformanceObserver((entries) => durations.long.push(...entries.getEntries().map((e) => Math.round(e.duration)))).observe({ type: "longtask", buffered: true });
      }
      if (PerformanceObserver.supportedEntryTypes.includes("event")) {
        new PerformanceObserver((entries) => {
          for (const entry of entries.getEntries()) {
            if (entry.name === "click" && entry.interactionId) durations.inputs.push(entry.duration);
          }
        }).observe({ type: "event", durationThreshold: 16 });
      }
    });
    if (process.argv.includes("--no-worker")) {
      await context.addInitScript(() => { window.Worker = undefined; });
    }
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    const workers = [];
    const failedRequests = [];
    context.on("requestfailed", (req) => failedRequests.push(req.url()));
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("worker", (worker) => workers.push(worker.url()));
    const id = (value) => page.getByTestId(value);
    const open = async (suffix = "") => {
      await page.goto(base + "/ingilizce?autostart=1" + suffix, {timeout: 40000});
    };
    await open();
    await id("decks-screen").waitFor();
    if (network) {
      await id("open-word-list-btn").or(id("open-word-list-btn-desktop")).filter({ visible: true }).click();
      await id("word-list-search").fill("retirement");
      await id("word-list-row").filter({ hasText: /^retirement/i }).first().click();
      await id("word-detail-sheet").waitFor();
      const cdp = engine === "chromium" ? await context.newCDPSession(page) : null;
      if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.evaluate(() => {
        const selector = '[data-testid="card-network-disclosure"]';
        document.addEventListener("pointerdown", function mark(event) {
          if (!event.target?.closest(selector)) return;
          document.removeEventListener("pointerdown", mark, true);
          const start = performance.now();
          window.englishPerf.long.length = 0;
          const measurement = {};
          window.englishPerf.network = measurement;
          const observer = new MutationObserver(() => {
            const elapsed = Math.round(performance.now() - start);
            if (measurement.panelMs === undefined && document.querySelector('[data-testid="card-network-inline"],[data-testid="card-network-overlay"]')) {
              measurement.panelMs = elapsed;
            }
            if (document.querySelector('[data-testid="network-family-card"]')) {
              measurement.resultsMs = elapsed;
              observer.disconnect();
            }
          });
          observer.observe(document, { childList: true, subtree: true });
        }, true);
      });
      await id("card-network-disclosure").first().click();
      const panel = id("card-network-inline").or(id("card-network-overlay"));
      await panel.waitFor();
      await panel.getByTestId("network-family-card").first().waitFor();
      const measurement = await page.evaluate(() => ({ ...window.englishPerf.network, longTasks: window.englishPerf.long }));
      await panel.getByTestId("network-family-card").first().click();
      await id("network-breadcrumb-bar").waitFor();
      await id("network-crumb-anchor").click();
      await id("study-card-word").filter({ hasText: /retirement/i }).first().waitFor();
      assert.deepEqual(errors, []);
      return { engine, viewport, ...measurement };
    }
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), {timeout: 8000});
    await id("decks-screen").getByTestId("settings-open-btn").click();
    if (!process.argv.includes("--device-voice")) await installVoice(page);
    if (flow) {
      await id("voice-tab-tr").click();
      await installVoice(page, "tr_TR-dfki-medium");
      if (process.argv.includes("--voice-cycle")) {
        await id("voice-tab-en").click();
        await installVoice(page, "en_US-ryan-medium");
        await id("voice-select-" + voice).click();
        await id("voice-active-" + voice).waitFor();
      }
    }
    await id("settings-close-btn").click();
    await id("deck-row-B2").click();
    await id("btn-known").waitFor();
    const cdp = engine === "chromium" ? await context.newCDPSession(page) : null;
    if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4});

    async function sample(count, pause) {
      await page.evaluate(() => { window.englishPerf.long.length = 0; window.englishPerf.inputs.length = 0; });
      const fileCount = () => page.evaluate(() =>
        performance.getEntriesByType("resource").filter(e => e.name.includes("/piper_phonemize.data")).length);
      const audioCount = () => page.evaluate(async () => {
        const name = "ingilizce-tts-audio-v4";
        return await caches.has(name) ? (await (await caches.open(name)).keys()).length : 0;
      });
      const [before, audioBefore] = await Promise.all([fileCount(), audioCount()]);
      for (let i = 0; i < count; i++) {
        await advance(page);
        await page.waitForTimeout(pause);
      }
      const stats = await page.evaluate(() => ({
        long: window.englishPerf.long,
        inputs: window.englishPerf.inputs,
        dom: document.querySelectorAll("*").length,
      }));
      const heap = cdp && await cdp.send("HeapProfiler.collectGarbage").then(() => cdp.send("Runtime.getHeapUsage"));
      return {
        cards: count, ...stats, measuredClickP95Ms: percentile(stats.inputs),
        clickSamples: stats.inputs.length, piperDataEntries: await fileCount() - before,
        newCachedAudio: await audioCount() - audioBefore,
        pageHeapMiB: heap ? Math.round(heap.usedSize / 104857.6) / 10 : null,
      };
    }

    await page.waitForTimeout(2500);
    if (cdp && tracePath) {
      await cdp.send("Tracing.start", {
        categories: "devtools.timeline,v8,blink.user_timing",
        transferMode: "ReturnAsStream",
      });
    }
    const first = await sample(12, 950);
    if (cdp && tracePath) {
      const completed = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve));
      await cdp.send("Tracing.end");
      const { stream } = await completed;
      const chunks = [];
      try {
        let eof = false;
        while (!eof) {
          const chunk = await cdp.send("IO.read", { handle: stream });
          chunks.push(Buffer.from(chunk.data, chunk.base64Encoded ? "base64" : "utf8"));
          eof = chunk.eof;
        }
        await writeFile(tracePath, Buffer.concat(chunks));
      } finally {
        await cdp.send("IO.close", { handle: stream });
      }
    }
    assert.equal(await page.evaluate(() => window.englishPerf.sounds.length), 0);
    if (!baseline && engine === "chromium") {
      assert.equal(first.newCachedAudio, 0, "silent cards created no WAV entries");
      assert.equal(first.piperDataEntries, 0, "no foreground phonemizer data requests during silent cards");
      assert.ok(!first.long.some((duration) => duration > 200), JSON.stringify(first));
    }
    const result = { engine, viewport, baseline, first };
    if (long || flow) console.log(JSON.stringify({checkpoint: "silent", ...first}));

    if (long || stress) {
      const endAt = Date.now() + 30 * 60 * 1000 - 12 * 950;
      let advanced = 12;
      const windows = [];
      for (let i = 0; i < 5; i++) {
        const batch = await sample(30, long ? 10800 : 250);
        windows.push(batch);
        assert.equal(batch.newCachedAudio, 0);
        console.log(JSON.stringify({ checkpoint: "long", ...batch, totalCards: advanced + 30 }));
        advanced += 30;
      }
      if (long) await page.waitForTimeout(Math.max(0, endAt - Date.now()));
      result.last = await sample(12, 950);
      result.totalCards = advanced + 12;
      result.middle = windows;
    }

    if (flow) {
      async function waitForPlayback(count) {
        try {
          await page.waitForFunction((n) => window.englishPerf.sounds.length >= n, count, { timeout: 8000 });
        } catch (error) {
          throw new Error(JSON.stringify({ count, workers, failedRequests, errors }), { cause: error });
        }
      }
      const play = id("study-card-active").getByTestId("speak-btn").first();
      await context.setOffline(true);
      await play.click();
      await waitForPlayback(1);
      await play.click();
      await waitForPlayback(2);
      await play.click();
      await waitForPlayback(3);
      result.manual = await page.evaluate(() => window.englishPerf.sounds.slice());
      assert.ok(workers.length > 0 || engine !== "chromium" || process.argv.includes("--no-worker"), "worker started");
      await id("study-screen").getByTestId("settings-open-btn").click();
      await id("setting-auto-speak").click();
      await id("settings-close-btn").click();
      await advance(page);
      await waitForPlayback(4);
      await id("study-screen").getByTestId("settings-open-btn").click();
      await id("setting-auto-speak").click();
      await id("setting-listening-mode").click();
      await id("settings-close-btn").click();
      const beforeListening = await page.evaluate(() => window.englishPerf.sounds.length);
      await id("listening-toggle-btn").click();
      await waitForPlayback(beforeListening + 1);
      if (engine === "chromium") await waitForPlayback(beforeListening + 2);
      await id("listening-toggle-btn").click();
      await id("study-back-btn").click();
      await id("home-mode-audio-quiz").click();
      const beforeQuiz = await page.evaluate(() => window.englishPerf.sounds.length);
      await id("audio-quiz-quick-start").click();
      await waitForPlayback(beforeQuiz + 1);
      await id("audio-quiz-option-0").click();
      await id("audio-quiz-feedback").waitFor();
      console.log("PASS offline manual speech, automatic reading, listening and quiz");
      await context.setOffline(false);
      await open();
      await id("decks-screen").waitFor();
      await context.setOffline(true);
      await open("&deck=B2");
      await id("study-card-active").waitFor();
      await id("study-card-active").getByTestId("speak-btn").first().click();
      await waitForPlayback(1);
    }

    assert.deepEqual(errors, []);
    return result;
  } finally {
    await context.close();
  }
}

async function main() {
  let browser;
  const watchdog = setTimeout(() => {
    void Promise.resolve(browser?.close()).finally(() => process.exit(2));
  }, long ? 2100000 : 520000);
  try {
    browser = await browserType.launch({ args: engine === "chromium" ? ["--autoplay-policy=no-user-gesture-required"] : undefined });
    const results = [];
    for (let index = 0; index < rounds; index++) {
      const sample = await run(browser);
      results.push(sample);
      console.log(JSON.stringify(sample));
    }
    if (process.env.ENGLISH_PERF_REPORT) {
      await writeFile(process.env.ENGLISH_PERF_REPORT, JSON.stringify(results, null, 2) + "\n");
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    clearTimeout(watchdog);
    process.exit(process.exitCode || 0);
  }
}

await main();
