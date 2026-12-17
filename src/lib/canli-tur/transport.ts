import { z } from "zod";
import { pose } from "./document";

const layer = z.enum(["electrical", "decor", "site"]);
const seq = z.int().nonnegative();
const base = z.strictObject({
  v: z.literal(1),
  sessionId: z.uuid(),
  epoch: seq,
  seq,
});
const event = z.discriminatedUnion("type", [
  base.extend({
    type: z.literal("pose"),
    layer: layer.optional(),
    camera: pose.extend({
      unit: z.int(),
      roomId: z.int(),
      night: z.boolean(),
      seq,
    }),
  }),
  base.extend({
    type: z.literal("laser"),
    world: z.tuple([z.number(), z.number(), z.number()]),
    roomId: z.int(),
    poseSeq: seq,
  }),
  base.extend({ type: z.literal("changed"), revision: seq }),
  base.extend({ type: z.literal("preview"), layout: z.unknown(), layer }),
  base.extend({ type: z.literal("sync") }),
  base.extend({ type: z.literal("ready"), revision: seq, poseSeq: seq }),
]);
export type Packet = z.infer<typeof event>;
type Listener = (sender: string, p: Packet) => void;
export interface Transport {
  connect(): Promise<void>;
  onEvent(fn: Listener): () => void;
  send(packet: Packet): void;
  disconnect(): void;
}
export function receiver(
  sessionId: string,
  epoch: number,
  host: string,
  members: Set<string>,
  listen: Listener,
) {
  const last = new Map<string, number>();
  return (sender: string, data: unknown) => {
    if (!members.has(sender)) return;
    const parsed = event.safeParse(data);
    if (!parsed.success) return;
    const p = parsed.data;
    if (p.sessionId !== sessionId || p.epoch !== epoch) return;
    if (
      sender !== host &&
      (p.type === "pose" || p.type === "changed" || p.type === "preview")
    )
      return;
    const key = sender + ":" + p.type;
    if (p.seq <= (last.get(key) ?? -1)) return;
    last.set(key, p.seq);
    listen(sender, p);
  };
}
export function yawBetween(a: number, b: number, t: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
}

import { TourAudio } from "./audio";
export type Peer = {
  id: string;
  username: string;
  host: boolean;
  connected: boolean;
  muted: boolean;
};
type Remote = Peer & {
  description?: RTCSessionDescriptionInit & { generation?: string };
  fallback?: unknown[];
};
type Options = {
  sessionId: string;
  epoch: number;
  host?: string;
  post: (action: string, body: unknown) => Promise<unknown>;
  onPeers: (p: Peer[]) => void;
  onStatus: (s: string) => void;
  onAudio: (s: string) => void;
  onExit: (s: string) => void;
  onRevision: (n: number) => void;
  onEvent: Listener;
};
type Access = { id: string; token: string; iceServers: RTCIceServer[] };
type Link = {
  peer: Peer;
  receive: ReturnType<typeof receiver>;
  pc?: RTCPeerConnection;
  channel?: RTCDataChannel;
  sender?: RTCRtpSender;
  track?: MediaStreamTrack;
  seen?: string;
  description?: RTCSessionDescriptionInit & { generation?: string };
  generation: string;
  started: number;
};
export class LiveRoom {
  private links = new Map<string, Link>();
  private access?: Access;
  private closed = false;
  private listening = false;
  private muted = false;
  private local?: MediaStreamTrack;
  private audio: TourAudio;
  private timer?: ReturnType<typeof setTimeout>;
  private watchdog?: ReturnType<typeof setTimeout>;
  private pendingMute?: { id: string; muted: boolean };
  private last = new Map<string, Packet>();
  constructor(private o: Options) {
    this.audio = new TourAudio("self", {
      publish: (track) => this.publish(track),
      unpublish: () => this.publish(),
    });
  }
  private async publish(track?: MediaStreamTrack) {
    this.local = track;
    if (track)
      track.onended = () => {
        if (this.local === track) void this.microphone(false);
      };
    await Promise.all(
      [...this.links.values()].map((l) =>
        l.sender?.replaceTrack(track ?? null).catch(() => {
          if (this.links.get(l.peer.id) === l) this.drop(l.peer.id);
        }),
      ),
    );
  }
  async microphone(open: boolean) {
    if (this.closed) return;
    if (open && !this.access) return this.o.onAudio("Bağlantı bekleniyor");
    if (open && this.muted) return this.o.onAudio("Mühendis mikrofonu kapattı");
    const status = await this.audio.microphone(open);
    if (!this.closed && !this.muted) this.o.onAudio(status);
  }
  private async play(l: Link) {
    if (this.listening && l.track && !l.peer.muted) {
      const error = await this.audio.listen(l.peer.id, l.track);
      if (error && this.listening) this.o.onAudio(error);
    }
  }
  async listen() {
    if (this.closed) return;
    this.listening = true;
    this.o.onAudio(this.local ? "Mikrofon açık" : "Ses açık");
    await Promise.all([...this.links.values()].map((l) => this.play(l)));
  }
  leaveAudio() {
    this.listening = false;
    void this.audio.close();
    this.o.onAudio("Ses kapalı");
  }
  mute(id: string, muted: boolean) {
    if (this.o.host) this.pendingMute = { id, muted };
  }
  private drop(id: string) {
    this.audio.remove(id);
    const l = this.links.get(id);
    this.links.delete(id);
    l?.channel?.close();
    l?.pc?.close();
  }
  send(p: Packet) {
    if (this.closed) return;
    const json = JSON.stringify(p);
    if (json.length > 32000) return;
    if (p.type !== "preview") this.last.set(p.type, p);
    if (p.type === "laser")
      setTimeout(() => {
        if (this.last.get("laser") === p) this.last.delete("laser");
      }, 1800);
    for (const l of this.links.values()) {
      const c = l.channel;
      if (c?.readyState === "open" && c.bufferedAmount < 65536) {
        try {
          c.send(json);
        } catch {
          /* polling continues */
        }
      }
    }
  }
  private link(p: Remote) {
    const { id, host, username, muted } = p;
    const l: Link = {
      peer: { id, host, username, muted, connected: false },
      generation: crypto.randomUUID(),
      started: Date.now(),
      receive: receiver(
        this.o.sessionId,
        this.o.epoch,
        host ? id : "",
        new Set([id]),
        this.o.onEvent,
      ),
    };
    this.links.set(id, l);
    if (typeof RTCPeerConnection === "undefined") return l;
    try {
      const pc = (l.pc = new RTCPeerConnection({
        iceServers: this.access!.iceServers,
      }));
      const current = () => this.links.get(id) === l;
      const attach = (channel: RTCDataChannel) => {
        if (!current() || l.channel) {
          channel.close();
          return;
        }
        l.channel = channel;
        channel.onmessage = (e) => {
          if (!current() || typeof e.data !== "string" || e.data.length > 32000)
            return;
          try {
            l.receive(id, JSON.parse(e.data));
          } catch {
            /* malformed peer packet */
          }
        };
      };
      pc.ondatachannel = (e) => attach(e.channel);
      pc.ontrack = (e) => {
        if (!current() || e.track.kind !== "audio" || l.track) {
          e.track.stop();
          return;
        }
        l.track = e.track;
        void this.play(l);
      };
      l.sender = pc.addTransceiver("audio", { direction: "sendrecv" }).sender;
      if (this.local) void l.sender.replaceTrack(this.local).catch(() => {});
      if (this.access!.id < id) {
        attach(
          pc.createDataChannel("tour", { ordered: false, maxRetransmits: 0 }),
        );
        void this.describe(l).catch(() => pc.close());
      }
    } catch {
      l.pc?.close();
    }
    return l;
  }
  // Exchange one SDP snapshot per endpoint, including gathered ICE candidates.
  private async describe(l: Link) {
    const pc = l.pc!;
    await pc.setLocalDescription();
    if (pc.iceGatheringState !== "complete")
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 1800);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === "complete") {
            clearTimeout(timer);
            resolve();
          }
        };
      });
    if (pc.localDescription)
      l.description = {
        ...pc.localDescription.toJSON(),
        generation: l.generation,
      };
  }
  private update(p: Remote) {
    const id = p.id;
    let l = this.links.get(id);
    if (
      l &&
      this.access!.id < id &&
      Date.now() - l.started > 30000 &&
      l.channel?.readyState !== "open"
    ) {
      this.drop(id);
      l = undefined;
    }
    const d = p.description;
    if (l && d?.type === "offer" && l.seen && l.seen !== d.sdp) {
      this.drop(id);
      l = undefined;
    }
    l ??= this.link(p);
    if (l.peer.muted !== p.muted) {
      l.peer.muted = p.muted;
      if (p.muted) this.audio.remove(id);
      else void this.play(l);
    }
    l.peer.connected = l.channel?.readyState === "open";
    if (
      d &&
      l.pc &&
      d.sdp !== l.seen &&
      ((d.type === "offer" && this.access!.id > id) ||
        (d.type === "answer" &&
          l.pc.signalingState === "have-local-offer" &&
          l.description))
    ) {
      if (d.type === "answer" && d.generation !== l.generation) return;
      if (d.type === "offer" && d.generation) l.generation = d.generation;
      l.seen = d.sdp;
      const link = l;
      void l.pc
        .setRemoteDescription(d)
        .then(async () => {
          if (d.type === "offer") await this.describe(link);
        })
        .catch(() => {
          link.seen = undefined;
        });
    }
    for (const data of p.fallback ?? []) l.receive(id, data);
  }
  async connect() {
    await this.poll();
  }
  private reset() {
    clearTimeout(this.watchdog);
    for (const id of this.links.keys()) this.drop(id);
    this.access = undefined;
    this.leaveAudio();
    this.o.onPeers([]);
  }
  private async poll() {
    if (this.closed) return;
    let delay = 400;
    try {
      const epoch = this.o.epoch;
      if (!this.access) {
        const access = (await this.o.post("access", {
          epoch,
          host: this.o.host,
        })) as Access;
        if (this.closed) return;
        this.access = access;
      }
      const { id, token } = this.access;
      const links = [...this.links.values()];
      const mute = this.pendingMute;
      const result = (await this.o.post("signal", {
        id,
        token,
        epoch,
        mute,
        messages: links
          .filter((l) => l.description && !l.peer.connected)
          .map((l) => ({ to: l.peer.id, description: l.description })),
        fallback: links.some((l) => !l.peer.connected)
          ? [...this.last.values()]
          : [],
      })) as { revision: number; peers: Remote[]; muted: boolean };
      if (this.closed || this.access?.id !== id) return;
      if (mute === this.pendingMute) this.pendingMute = undefined;
      clearTimeout(this.watchdog);
      this.watchdog = setTimeout(() => {
        this.reset();
        this.o.onStatus("Bağlantı bekleniyor");
      }, 12000);
      if (result.muted && !this.muted) {
        void this.audio.microphone(false);
        this.o.onAudio("Mühendis mikrofonu kapattı");
      }
      this.muted = result.muted;
      const ids = new Set(result.peers.map((p) => p.id));
      for (const key of this.links.keys()) if (!ids.has(key)) this.drop(key);
      for (const p of result.peers) this.update(p);
      const peers = [...this.links.values()].map((l) => ({ ...l.peer }));
      this.o.onPeers(peers);
      this.o.onRevision(result.revision);
      const direct = peers.every((p) => p.connected);
      this.o.onStatus(
        !this.o.host && !peers.some((p) => p.host)
          ? "Mühendis bekleniyor"
          : !peers.length
            ? "Katılımcı bekleniyor"
            : direct
              ? "Canlı"
              : "Sunucu üzerinden · ses bağlantısı bekleniyor",
      );
      delay = direct ? 1500 : 400;
    } catch (e) {
      if (this.closed) return;
      const status = (e as { status?: number })?.status;
      if (status && [401, 403, 404, 409].includes(status)) {
        this.disconnect();
        this.o.onExit(
          status === 409 ? "Yönetici değişti" : "Canlı erişim sona erdi",
        );
        return;
      }
      if (status === 410) this.reset();
      this.o.onStatus("Bağlantı bekleniyor");
      delay = status === 429 ? 10000 : 1300;
    } finally {
      if (!this.closed) this.timer = setTimeout(() => void this.poll(), delay);
    }
  }
  disconnect() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timer);
    if (this.access) {
      const { id, token } = this.access;
      void this.o
        .post("signal", {
          id,
          token,
          epoch: this.o.epoch,
          messages: [],
          leave: true,
        })
        .catch(() => {});
    }
    this.reset();
  }
}
