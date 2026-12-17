import { TourAudio } from "../../src/lib/canli-tur/audio";
import test from "node:test";
import assert from "node:assert/strict";
test("izin reddi, yapay mikrofon ve çıkış", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let calls = 0,
    stopped = 0,
    published = 0;
  const mic = new TourAudio("a", {
    async publish() {
      published++;
    },
    async unpublish() {
      published = 0;
    },
  });
  try {
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          async getUserMedia(input: MediaStreamConstraints) {
            assert.deepEqual(input, { audio: true, video: false });
            if (!calls++) throw new DOMException("", "NotAllowedError");
            return {
              getAudioTracks: () => [
                {
                  stop() {
                    stopped++;
                  },
                },
              ],
            };
          },
        },
      },
    });
    assert.equal(calls, 0);
    assert.equal(await mic.microphone(true), "Mikrofon izni verilmedi");
    await mic.microphone(true);
    await mic.microphone(true);
    assert.equal(published, 1);
    await mic.close();
    assert.equal(stopped, 1);
    assert.equal(published, 0);
  } finally {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else Reflect.deleteProperty(globalThis, "navigator");
  }
});
