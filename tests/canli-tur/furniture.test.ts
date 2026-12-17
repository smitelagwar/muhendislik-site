import assert from "node:assert/strict";
import test from "node:test";
import { items, origin, removed } from "../../src/app/sanal-tur/layout-data";
import {
  furnitureAnchor,
  furnitureUpdates,
} from "../../src/lib/canli-tur/furniture";
import { roomAt, validate } from "../../src/lib/canli-tur/validate";
import sample from "./example.json";

test("Eşya talimatı hareketi izler, silinince son noktada kalır", () => {
  const d = validate(sample);
  const p = items.find(
    (p) =>
      p.unit === 10 &&
      roomAt(p.center[0], p.center[1]) === d.after.annotations[0].roomId,
  )!;
  assert.ok(p);
  const anchor = furnitureAnchor(p.id, {})!;
  d.after.annotations.push({
    ...d.after.annotations[0],
    id: "item",
    code: "E-01",
    kind: "furniture",
    anchor,
  });
  const checked = validate(d);
  const move = origin(p);
  move[0] += 0.1;
  const updates = furnitureUpdates(checked.after, { [p.id]: move }, roomAt);
  assert.deepEqual(
    (updates[0].value as (typeof d.after.annotations)[number]).anchor.world[0],
    move[0],
  );
  const remove = furnitureUpdates(checked.after, { [p.id]: removed }, roomAt);
  const detached = remove[0].value as (typeof d.after.annotations)[number];
  assert.deepEqual(detached.anchor.world, anchor.world);
  assert.equal(detached.anchor.objectId, undefined);
  assert.match(detached.text, /kaldırıldı/);
  d.after.annotations[1] = detached;
  validate(d);
});
