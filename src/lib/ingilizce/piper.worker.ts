import { prepareLocalNeuralSynthesis, synthesizeWithLocalNeural } from "./local-neural-tts";
import type { PiperRequest, PiperReply } from "./piper-worker-client";

self.addEventListener("message", (event: MessageEvent<PiperRequest>) => {
  const { id, args, warmVoice } = event.data;
  const reply = (data: PiperReply) => self.postMessage(data);
  const task = args
    ? synthesizeWithLocalNeural(args.text, args.voice, args.accent, undefined, false, args.rate, args.partOfSpeech)
    : prepareLocalNeuralSynthesis(warmVoice);
  void task.then(
    (result) => reply({ id, result }),
    (error: unknown) => reply({ id, error: error instanceof Error ? error.message : String(error) }),
  );
});
