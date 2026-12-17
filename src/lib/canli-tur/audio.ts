export type AudioPort = {
  publish: (track: MediaStreamTrack) => Promise<void>;
  unpublish: () => Promise<void>;
};
export class TourAudio {
  private local?: MediaStreamTrack;
  private generation = 0;
  private playing = new Map<string, HTMLAudioElement>();
  constructor(
    private self: string,
    private port: AudioPort,
  ) {}
  async microphone(open: boolean) {
    const attempt = ++this.generation;
    if (!open) {
      this.local?.stop();
      this.local = undefined;
      await this.port.unpublish();
      return "Mikrofon kapalı";
    }
    if (this.local) return "Mikrofon açık";
    if (!navigator.mediaDevices) return "Güvenli bağlantı gerekli";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      const track = stream.getAudioTracks()[0];
      if (attempt !== this.generation) {
        track.stop();
        return "Mikrofon kapalı";
      }
      this.local = track;
      await this.port.publish(track);
      if (attempt !== this.generation) {
        track.stop();
        return "Mikrofon kapalı";
      }
      return "Mikrofon açık";
    } catch (e) {
      if (attempt === this.generation) {
        this.local?.stop();
        this.local = undefined;
      }
      if (e instanceof Error && e.name === "NotFoundError")
        return "Mikrofon bulunamadı";
      if (e instanceof Error && e.name === "NotSupportedError")
        return "Tarayıcı mikrofonu desteklemiyor";
      return e instanceof Error && e.name === "NotAllowedError"
        ? "Mikrofon izni verilmedi"
        : "Mikrofon bağlanamadı";
    }
  }
  async listen(id: string, track: MediaStreamTrack) {
    if (id === this.self || track.kind !== "audio") return;
    const audio = this.playing.get(id) ?? new Audio();
    this.playing.set(id, audio);
    audio.srcObject = new MediaStream([track]);
    try {
      await audio.play();
    } catch {
      return "Sesi başlat";
    }
  }
  remove(id: string) {
    const audio = this.playing.get(id);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
      audio.remove();
      this.playing.delete(id);
    }
  }
  async close() {
    for (const id of this.playing.keys()) this.remove(id);
    return this.microphone(false);
  }
}
