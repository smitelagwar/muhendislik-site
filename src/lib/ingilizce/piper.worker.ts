import { prepareLocalNeuralSynthesis, synthesizeWithLocalNeural } from "./local-neural-tts";
import type { PiperReply, PiperRequest } from "./piper-worker-client";

self.addEventListener("message", (event: MessageEvent<PiperRequest>) => {
  const { id, args, warmVoice } = event.data;
  const reply = (data: PiperReply) => self.postMessage(data);
  const task = args
    ? synthesizeWithLocalNeural(
        args.text,
        args.voice,
        args.accent,
        (progress) => reply({ id, progress }),
        args.allowAutoDownload,
        args.rate,
        args.partOfSpeech,
        args.delivery,
        args.breathGroups
      )
    : prepareLocalNeuralSynthesis(warmVoice);
  void task.then(
    (result) => reply({ id, result }),
    (error: unknown) => reply({ id, error: error instanceof Error ? error.message : String(error) }),
  );
});
