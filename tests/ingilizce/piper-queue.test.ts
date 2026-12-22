import assert from "node:assert/strict";
import test from "node:test";
import { createPiperQueue } from "../../src/lib/ingilizce/piper-queue";
import {
  preparePiperWorker,
  synthesizeWithLocalNeuralInWorker,
} from "../../src/lib/ingilizce/piper-worker-client";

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

interface FakePiperRequest {
  id: number;
  args?: {
    text: string;
    voice: string;
    accent: string;
    rate: number;
    partOfSpeech?: string;
    delivery: string;
    breathGroups?: readonly string[];
    allowAutoDownload: boolean;
  };
  warmVoice?: string;
}

/** Gerçek Worker'ın yerini alan sahte Piper worker'ı. */
class FakePiperWorker {
  static instances: FakePiperWorker[] = [];
  readonly requests: FakePiperRequest[] = [];
  terminated = false;
  private readonly listeners = new Map<string, ((event: unknown) => void)[]>();

  constructor() {
    FakePiperWorker.instances.push(this);
  }

  addEventListener(type: string, listener: (event: unknown) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }

  postMessage(payload: FakePiperRequest): void {
    this.requests.push(payload);
  }

  terminate(): void {
    this.terminated = true;
  }

  reply(data: unknown): void {
    for (const listener of this.listeners.get("message") ?? []) {
      listener({ data });
    }
  }
}

test("Piper worker köprüsü delivery/breathGroups parametrelerini ve model ısıtmayı worker'a taşır", async () => {
  const scope = globalThis as Record<string, unknown>;
  const prevWorker = scope.Worker;
  scope.Worker = FakePiperWorker;
  try {
    const pending = synthesizeWithLocalNeuralInWorker(
      "Hello there, friend.",
      "en_US-amy-medium",
      "en-US",
      undefined,
      false,
      1.08,
      "noun",
      "articulated",
      ["Hello there,", "friend."]
    );

    const worker = FakePiperWorker.instances[0];
    assert.ok(worker, "Piper worker oluşturulmalı");

    const request = worker.requests[0];
    const args = request.args;
    assert.ok(args, "sentez parametreleri worker'a taşınmalı");
    assert.equal(args.text, "Hello there, friend.");
    assert.equal(args.voice, "en_US-amy-medium");
    assert.equal(args.accent, "en-US");
    assert.equal(args.rate, 1.08);
    assert.equal(args.partOfSpeech, "noun");
    assert.equal(args.delivery, "articulated");
    assert.deepEqual(args.breathGroups, ["Hello there,", "friend."]);
    assert.equal(args.allowAutoDownload, false);

    const blob = new Blob([new Uint8Array([82, 73, 70, 70])], {
      type: "audio/wav",
    });
    worker.reply({
      id: request.id,
      result: {
        blob,
        resolvedVoiceId: "en_US-amy-medium",
        lengthScale: 1,
        durationMs: 1200,
        voicedDurationMs: 1100,
      },
    });
    const result = await pending;
    assert.equal(result.blob, blob);
    assert.equal(result.resolvedVoiceId, "en_US-amy-medium");

    // Model ısıtma (warmVoice) isteği de worker üzerinden gitmeli.
    const warming = preparePiperWorker("en_US-amy-medium");
    await Promise.resolve();
    const warmRequest = worker.requests[worker.requests.length - 1];
    assert.equal(warmRequest.warmVoice, "en_US-amy-medium");
    assert.equal(warmRequest.args, undefined);
    worker.reply({ id: warmRequest.id, result: undefined });
    await warming;
  } finally {
    if (prevWorker === undefined) {
      delete scope.Worker;
    } else {
      scope.Worker = prevWorker;
    }
  }
});
