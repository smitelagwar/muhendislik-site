import assert from "node:assert/strict";
import test from "node:test";
import { catalog, origin, validLayout } from "../src/app/sanal-tur/layout-data";

test("Floor objects must stay on the floor, inside the same apartment", () => {
  for (const id of ["10-08", "10-16", "10-22"]) {
    const [x, y, z] = origin(catalog.get(id)!);
    assert(validLayout({ [id]: [x, y, z, 0] }));
    for (const invalid of [[x,y,z+0.2,0], [x,y,z,1], [9.95,4,z,0], [12,19,z,0], [NaN,y,z,0]]) {
      assert(!validLayout({ [id]: invalid }));
    }
  }
});

test("Pictures require a matching wall face with space for the whole frame", () => {
  assert(validLayout({"10-32":[10.022,3.966,1.68,0]}));
  for (const pose of [[10.022,3.966,0,0],[10.022,3.966,1.68,90],[11,4,1.5,0],[10.022,3.966,2.48,0]]) {
    assert(!validLayout({"10-32":pose}));
  }
});

test("Unknown item IDs and malformed snapshots are rejected", () => {
  assert(validLayout({}));
  for(const bad of [null, [], {constructor:[1,1,1,0]}, {"10-08":[1,1]}, {"10-08":"invalid"}]) {
    assert(!validLayout(bad));
  }
});
