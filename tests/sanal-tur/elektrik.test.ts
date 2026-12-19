import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import {
  middle,
  title,
  names,
  type Layout,
} from "../../src/app/sanal-tur/elektrik/system";

const data: Layout = JSON.parse(
  readFileSync(
    new URL("../../public/selvi-santiye/elektrik.json", import.meta.url),
    "utf8",
  ),
);
const rooms = JSON.parse(
  readFileSync(
    new URL("../../public/selvi/rooms.json", import.meta.url),
    "utf8",
  ),
);
const point = (x: number, y: number) => x + "," + y;

test("Her kuvvetli akım ucu kendi linyesine, TV ve veri grupları kendi DTK kutusuna bağlı", () => {
  for (let u = 10; u <= 15; u++) {
    const items = data.objects.filter((o) => o[0] === u);
    for (const o of items) assert.equal(rooms[o[8] - 1].unit, u);
    const count = (...k: string[]) =>
      items.filter((o) => k.includes(o[2])).length;
    assert.equal(count("panel"), 1);
    assert.equal(count("dtk"), 1);
    assert.equal(count("socket", "dish", "oven", "wash"), middle(u) ? 25 : 29);
    assert.equal(count("switch", "double"), 13);
    assert.equal(count("C", "J", "B", "N"), middle(u) ? 15 : 17);
    assert.equal(count("data"), 4);
    assert.equal(count("fiber"), 1);
    for (const k of ["dish", "oven", "wash"]) {
      const o = items.find((o) => o[2] === k)!;
      assert.equal(title(u, o[1]), names[k]);
      assert.equal(items.filter((it) => it[1] === o[1]).length, 1);
    }
    for (let i = 1; i <= 11; i++) {
      if (i === 10 && middle(u)) continue;
      const src = items.find((o) => o[2] === (i === 11 ? "dtk" : "panel"))!;
      const reached = new Set([point(src[9], src[10])]);
      const edges = data.paths
        .filter((e) => e[0] === u && e[1] === i)
        .map((e) => [point(e[2], e[3]), point(e[4], e[5])]);
      for (let last = -1; last !== reached.size; ) {
        last = reached.size;
        for (const [a, b] of edges)
          if (reached.has(a) || reached.has(b)) {
            reached.add(a);
            reached.add(b);
          }
      }
      assert.ok(edges.length > 0);
      assert.ok(edges.every(([a, b]) => reached.has(a) && reached.has(b)));
      for (const o of items.filter((o) => o[1] === i))
        assert.ok(reached.has(point(o[9], o[10])), JSON.stringify(o));
    }
  }
});
