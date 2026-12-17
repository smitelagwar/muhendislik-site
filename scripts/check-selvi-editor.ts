import assert from "node:assert/strict";
import test from "node:test";
import { catalog, origin, validLayout } from "../src/app/sanal-tur/layout-data";

test("Floor objects must stay on the floor, inside the same apartment", () => {
  for (const id of ["10-08", "10-16", "10-22"]) {
    const [x, y, z] = origin(catalog.get(id)!);
    assert(validLayout({ [id]: [x, y, z, 0] }));
    for (const invalid of [
      [x, y, z + 0.2, 0],
      [x, y, z, 1],
      [9.95, 4, z, 0],
      [12, 19, z, 0],
      [NaN, y, z, 0],
    ]) {
      assert(!validLayout({ [id]: invalid }));
    }
  }
});

test("Pictures require a matching wall face with space for the whole frame", () => {
  assert(validLayout({ "10-32": [10.022, 3.966, 1.68, 0] }));
  for (const pose of [
    [10.022, 3.966, 0, 0],
    [10.022, 3.966, 1.68, 90],
    [11, 4, 1.5, 0],
    [10.022, 3.966, 2.48, 0],
  ]) {
    assert(!validLayout({ "10-32": pose }));
  }
});

test("Unknown item IDs and malformed snapshots are rejected", () => {
  assert(validLayout({}));
  for (const bad of [
    null,
    [],
    { constructor: [1, 1, 1, 0] },
    { "10-08": [1, 1] },
    { "10-08": "invalid" },
  ]) {
    assert(!validLayout(bad));
  }
});

test("Legacy IDs remain addressable and all flats include entry and bathroom fixtures", () => {
  const entries = Array.from(catalog.values());
  assert.equal(entries.filter((p) => !p.id.includes("-x")).length, 296);
  for (let unit = 10; unit <= 15; unit++) {
    for (const label of [
      "Vestiyer",
      "Aynalı anahtarlık",
      "Diafon",
      "Sigorta panosu",
      "Priz",
      "Klozet ve rezervuar",
      "Alaturka tuvalet",
      "Çamaşır makinesi",
      "Buzdolabı",
    ]) {
      assert(
        entries.some((p) => p.unit === unit && p.label === label),
        unit + " " + label,
      );
    }
  }
});

test("Wall attachment uses the item's own thickness, including a turn to a different face", () => {
  for (const p of catalog.values()) {
    if (
      p.unit !== 10 ||
      !["Sigorta panosu", "Tablo", "Priz", "Anahtar"].includes(p.label)
    )
      continue;
    const gap =
      Math.ceil(p.size[p.facing % 180 === 0 ? 0 : 1] * 500) / 1000 + 0.003;
    const turn = (90 - p.facing + 360) % 360;
    assert(validLayout({ [p.id]: [13.215, 6.75 + gap, 1.119, turn] }), p.id);
    assert(!validLayout({ [p.id]: [13.215, 6.75, 1.119, turn] }));
  }
});

test("A table can move from the salon to the entrance, never across apartment boundaries", () => {
  assert(validLayout({ "10-16": [13.35, 8.44, 0.242, 15] }));
  assert(!validLayout({ "10-16": [13.35, 14.86, 0.242, 15] }));
});
import { grounded } from "../src/app/sanal-tur/contact";
import { items, walls, radians } from "../src/app/sanal-tur/layout-data";
import offsets from "../src/app/sanal-tur/contact.json";
const depthMap: Record<string, number> = offsets;
test("All 36 picture backs meet a real wall face within half a millimetre", () => {
  for (const p of items.filter((p) => p.label === "Tablo")) {
    const [x, y] = grounded(p, origin(p), {});
    const nx = Math.round(Math.cos(radians(p.facing))),
      ny = Math.round(Math.sin(radians(p.facing)));
    const rear = x * nx + y * ny - depthMap[p.id];
    assert(
      walls.some((b) => {
        const delta =
          rear - (nx ? nx * b[nx > 0 ? 3 : 0] : ny * b[ny > 0 ? 4 : 1]);
        return (
          (nx ? y >= b[1] && y <= b[4] : x >= b[0] && x <= b[3]) &&
          Math.abs(delta) < 0.0006
        );
      }),
      p.id,
    );
  }
});
test("Carrying a table off its rug or removing the rug lowers its feet", () => {
  const table = catalog.get("10-16")!,
    rug = catalog.get("10-08")!;
  const base = origin(table),
    depth = depthMap[table.id];
  assert(Math.abs(grounded(table, base, {})[2] - depth - 0.02) < 0.0001);
  assert(
    Math.abs(
      grounded(table, base, { [rug.id]: [3, 4, 0.016, 0] })[2] - depth - 0.012,
    ) < 0.0001,
  );
  assert(
    Math.abs(grounded(table, [13.35, 8.44, 0.242, 15], {})[2] - depth - 0.012) <
      0.0001,
  );
});
import { fits } from "../src/app/sanal-tur/layout-data";
test("A chair cannot occupy a coffee table, but can move to an open hall", () => {
  const p = catalog.get("10-22")!;
  assert(!fits(p, [2.59, 3.16, p.center[2], 0], {}));
  assert(fits(p, [13.34, 8.32, p.center[2], 0], {}));
});

import {
  copies,
  dimensions,
  family,
  hidden,
  kitchenPositions,
  lookup,
  parkingZ,
  positionOf,
  quarterTurn,
  removed,
  supportAt,
  type Layout,
  type Move,
} from "../src/app/sanal-tur/layout-data";
test("One input per quarter turn, including the first turn of a legacy layout", () => {
  for (const [a, left, right] of [
    [0, 90, 270],
    [90, 180, 0],
    [180, 270, 90],
    [270, 0, 180],
    [15, 90, 0],
    [345, 0, 270],
  ]) {
    assert.equal(quarterTurn(a, 1), left);
    assert.equal(quarterTurn(a, -1), right);
  }
});
test("The opposite kitchen wall and former boiler bay work in every mirrored flat", () => {
  for (let unit = 10; unit <= 15; unit++) {
    const { cabinet, opposite, fridge, slot } = kitchenPositions(unit);
    const plan: Layout = { [cabinet.id]: opposite, [fridge.id]: slot };
    assert(validLayout(plan));
    assert(fits(cabinet, opposite, plan));
    assert(fits(fridge, slot, plan));
    assert(!fits(fridge, slot, {}));
    assert.equal(dimensions(fridge, slot)[0], 0.58);
    const [boiler] = family(cabinet);
    assert.equal(boiler.label, "Kombi");
    assert.equal(positionOf(boiler, plan)[3], 180);
    for (const label of [
      "Evye bataryası",
      "Sabunluk",
      "Antre sarkıtı",
      "Kombi şalteri",
      "Ocak",
      "Abajur",
      "Ankastre fırın",
    ])
      assert(
        items.some((q) => q.unit === unit && q.label === label),
        label,
      );
  }
});
test("Boiler can park on the kitchen floor, attach to the opposite wall and be copied or deleted", () => {
  const p = catalog.get("10-xs4697")!,
    id = p.id + "~10abcdef123456",
    copy = lookup(id)!;
  const floor: Move = [7.08, 3.8, parkingZ(p), 0],
    wall: Move = [9.732, 4.659, 1.34, 180];
  assert(fits(p, floor, {}));
  assert(fits(p, wall, {}));
  assert(!fits(copy, floor, { [p.id]: floor }));
  assert(validLayout({ [p.id]: removed, [id]: floor }));
  assert(!validLayout({ [p.id]: [7.08, 3.8, 0.93, 0] }));
  assert(!validLayout({ [id + "x"]: floor }));
  assert.equal(copies({ [id]: floor }).length, 1);
  assert(hidden(p, { "10-x4697": removed }));
  assert(!hidden(p, { "10-x4697": removed, [p.id]: wall }));
});
test("Detached accessories need support, even after storage and reload", () => {
  const p = catalog.get("10-xs4725")!,
    mount = supportAt(p, 5.886, 3.897, {})!;
  const pose: Move = [5.886, 3.897, mount.z, 90];
  assert.equal(mount.base.label, "Mutfak tezgâhı");
  assert(validLayout({ [p.id]: pose }));
  assert(!validLayout({ [p.id]: pose, [mount.base.id]: removed }));
  assert(!validLayout({ [p.id]: [7.08, 3.8, mount.z, 90] }));
  assert(validLayout({ [p.id]: [7.08, 3.8, parkingZ(p), 90] }));
});
