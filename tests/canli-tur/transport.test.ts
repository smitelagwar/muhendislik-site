import test from "node:test";
import assert from "node:assert/strict";
import { receiver, yawBetween, type Transport } from "../../src/lib/canli-tur/transport";
test("üç yerel uç, eski paket, sahte rol ve kopma", async () => {
  const sessionId = crypto.randomUUID(),
    members = new Set(["M", "U1", "U2"]);
  const counts = [0, 0, 0],
    bus = new Set<Parameters<Transport["onEvent"]>[0]>();
  const clients = [...members].map((id, i) => {
    const fn = receiver(sessionId, 1, "M", members, () => counts[i]++);
    const client: Transport = {
      async connect() {
        bus.add(fn);
      },
      disconnect() {
        bus.delete(fn);
      },
      onEvent(cb) {
        bus.add(cb);
        return () => bus.delete(cb);
      },
      send(p) {
        for (const receive of bus) receive(id, structuredClone(p));
      },
    };
    return client;
  });
  for (const c of clients) await c.connect();
  const p = { v: 1, sessionId, epoch: 1, type: "changed", revision: 1, seq: 2 } as const;
  clients[1].send(p);
  clients[0].send(p);
  clients[0].send({ ...p, seq: 1 });
  clients[2].disconnect();
  clients[0].send({ ...p, seq: 3, epoch: 0 });
  clients[0].send({ ...p, seq: 4 });
  assert.deepEqual(counts, [2, 2, 1]);
  assert.ok(Math.abs(yawBetween(3, -3, 0.5) - Math.PI) < 1e-6);
});
