import assert from "node:assert/strict";
import test from "node:test";
import { createPiperQueue } from "../../src/lib/ingilizce/piper-queue";

test("foreground overtakes a queued prefetch and outdated work is dropped", async () => {
  const queue = createPiperQueue<string>();
  const started: string[] = [];
  let finish!: (value: string) => void;
  const first = queue("first", "prefetch", () => new Promise((resolve) => {
    finish = resolve;
    started.push("first");
  }));
  const dropped = queue("dropped", "prefetch", async () => "unexpected");
  const rejected = assert.rejects(dropped, { name: "AbortError" });
  const abort = new AbortController();
  const cancelled = queue("cancelled", "prefetch", async () => "unexpected", abort.signal);
  const aborted = assert.rejects(cancelled, { name: "AbortError" });
  const current = queue("current", "foreground", async () => {
    started.push("current");
    return "current";
  });
  abort.abort();
  await Promise.resolve();
  finish("first");
  await Promise.all([first, current, rejected, aborted]);
  assert.deepEqual(started, ["first", "current"]);
});

test("a foreground request promotes the matching queued prefetch without another synthesis", async () => {
  const queue = createPiperQueue<number>();
  const first = queue("active", "foreground", async () => 0);
  const prefetch = new AbortController();
  const next = queue("next", "prefetch", async () => 1, prefetch.signal);
  const current = queue("next", "foreground", async () => 2);
  prefetch.abort();
  assert.equal(current, next);
  assert.equal(await first, 0);
  assert.equal(await current, 1);
});
