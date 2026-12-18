import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import test from "node:test";

const read = (name) => readFileSync(new URL("../public/selvi/" + name, import.meta.url));
const rooms = JSON.parse(read("rooms.json"));
const units = [0, 10, 11, 12, 13, 14, 15];

test("All 77 room starts are connected to the shared landing", () => {
  const grid = gunzipSync(read("map.bin"));
  const width = 1190;
  assert.equal(grid.length, width * 590);
  assert.equal(rooms.length, 77);
  assert.deepEqual(units.map((u) => rooms.filter((r) => r.unit === u).length), [1,13,13,12,13,13,12]);
  const index = (r) => Math.round(r.y * 25) * width + Math.round(r.x * 25);
  const hall = rooms.find((r) => r.unit === 0);
  const queue = [index(hall)];
  const visited = new Uint8Array(grid.length);
  visited[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) {
    for (const off of [-1, 1, -width, width]) {
      const next = queue[q] + off;
      if (grid[next] >= 128 && !visited[next]) {
        visited[next] = 1;
        queue.push(next);
      }
    }
  }
  for (const [i, room] of rooms.entries()) {
    assert.equal(room.id, i + 1);
    assert.equal(visited[index(room)], 1, room.unit + " / " + room.label);
    assert.equal(grid[index(room)] - 128, room.id);
    assert.ok(Number.isFinite(room.yaw) && room.area > 0);
  }
});

test("Mesh packets contain complete vertex records and valid triangle indices", () => {
  for (const unit of units) {
    const data = gunzipSync(read("kat-" + unit + ".bin"));
    let cursor = 16;
    for (const pass of [0,1]) {
      const vertices = data.readUInt32LE(8*pass);
      const indices = data.readUInt32LE(8*pass+4);
      assert.equal(indices % 3, 0);
      cursor += vertices * 24;
      for(let k=0;k<indices;k++, cursor+=4) {
        if (data.readUInt32LE(cursor) >= vertices) assert.fail("Invalid triangle in unit " + unit);
      }
    }
    assert.equal(cursor, data.length);
  }
});

test("Furniture footprints stay open, architectural boundaries stay solid", () => {
  const grid = gunzipSync(read("map.bin"));
  const at = (x, y) => grid[y * 1190 + x];
  // Interior sample points from the Blender floor and obstacle masks at 25 px/m.
  assert.equal(at(86, 63), 128 + 9);
  assert.equal(at(70, 259), 128 + 12);
  assert.equal(at(1032, 289), 99);
  assert.equal(at(0, 291), 99);
  assert.ok(grid.filter(cell => cell >= 128).length / 625 > 770);
});

test("Lift finishes and measured wet-room ceilings are in the delivered packets", () => {
  for (const unit of units) {
    const data = gunzipSync(read("kat-" + unit + ".bin"));
    const vertices = data.readUInt32LE(0);
    const kinds = data.subarray(16 + 12 * vertices, 16 + 13 * vertices);
    for (const channel of unit ? [13, 14] : [11, 12]) {
      assert.ok(kinds.includes(channel), unit + " missing material " + channel);
    }
  }
});

test("All six units have distinct parquet, cabinet, steel and appliance panel surfaces", () => {
  for (const unit of units.slice(1)) {
    const data = gunzipSync(read("kat-" + unit + ".bin"));
    const count = data.readUInt32LE(0);
    const kinds = data.subarray(16 + count * 12, 16 + count * 13);
    for (const k of [2, 3, 6, 15, 16, 17, 18, 19, 20, 21]) {
      assert.ok(kinds.includes(k), unit + " missing surface " + k);
    }
    for (let i = 0; i < count; i++) {
      if (kinds[i] !== 2) continue;
      const z = data[16 + 4 * count + i] + 256 * data[16 + 5 * count + i];
      assert.ok(Math.abs(z / 1250 - 2) <= .022, "Parquet above floor level");
    }
  }
  for (const name of ["oakN", "walnutN", "wallN", "stoneN", "linenN", "panels", "hillside"]) {
    assert.equal(read(name + ".webp").toString("ascii", 8, 12), "WEBP", name);
  }
});

test("Editor metadata matches floor cells and isolates all movable vertices", () => {
  const metadata = name => JSON.parse(readFileSync(new URL("../src/app/sanal-tur/"+name+".json", import.meta.url)));
  const {items} = metadata("pieces");
  const rows = metadata("floor");
  const grid = gunzipSync(read("map.bin"));
  assert.equal(new Set(items.map(p=>p.id)).size,1168);
  assert.equal(rows.length*1190,grid.length);
  rows.forEach((row,y)=>{
    for(let i=0;i<row.length;i+=2){
      for(let x=row[i];x<(row[i+2]??1190);x++){
        assert.equal(row[i+1],rooms[(grid[y*1190+x]&127)-1]?.unit??0);
      }
    }
  });
  for(const unit of units.slice(1)){
    const raw=gunzipSync(read("kat-"+unit+".bin"));
    let start=16;
    for(const pass of [0,1]){
      const vertices=raw.readUInt32LE(pass*8),length=raw.readUInt32LE(pass*8+4);
      start+=vertices*24;
      const index=new Uint32Array(raw.buffer,raw.byteOffset+start,length);
      start+=length*4;
      const triangles=new Uint16Array(length/3),owner=new Uint16Array(vertices);
      items.forEach((p,i)=>{
        if(p.unit!==unit)return;
        for(const [k,first,count] of p.ranges){
          if(k!==pass)continue;
          assert(first>=0&&count>0&&first+count<=triangles.length);
          assert(!triangles.subarray(first,first+count).some(Boolean));
          triangles.fill(i+1,first,first+count);
        }
      });
      for(let i=0;i<length;i++){
        const id=triangles[Math.floor(i/3)]+1,v=index[i];
        if(owner[v]&&owner[v]!==id)assert.fail("Shared vertex "+[unit,pass,v]);
        owner[v]=id;
      }
    }
  }
});

test("The normal tour exposes the original shell and keeps the wet-room ceilings", () => {
  // Triangle offsets are also the persistent furniture and joint references.
  // The normal export reserves removed gypsum faces with an empty index triplet.
  const reserved = [2244, 9136, 9414, 9991, 9872, 9815, 10067];
  function inspect(packet, unit) {
    const data = gunzipSync(packet);
    const count = data.readUInt32LE(0), length = data.readUInt32LE(4);
    const faces = new Uint32Array(data.buffer, data.byteOffset + 16 + 24 * count, length);
    const protectedVertices = [];
    let empty = 0;
    for (let i = 0; i < length; i += 3) {
      if (faces[i] === faces[i + 1] && faces[i] === faces[i + 2]) empty++;
      // First 2,650 shell triangles are slabs, shear walls and beams.
      // Material 13 carries the clip-in grid, its UVs and LED alignment.
      if (unit === 0 ? i < 2650 * 3 : data[16 + 12 * count + faces[i]] === 13) {
        for (let j = i; j < i + 3; j++)
          for (let k = 0; k < 24; k++)
            protectedVertices.push(data[16 + k * count + faces[j]]);
      }
    }
    return { length, empty, bytes: Buffer.from(protectedVertices) };
  }
  for (const [i, unit] of units.entries()) {
    const name = "kat-" + unit + ".bin";
    const original = inspect(readFileSync(new URL("../public/selvi-8ee10db5/" + name, import.meta.url)), unit);
    const current = inspect(read(name), unit);
    assert.equal(current.length, original.length, name);
    assert.equal(current.empty - original.empty, reserved[i], name);
    assert.ok(current.bytes.length > 0 && current.bytes.equals(original.bytes), name);
  }
});

test("Construction mesh includes only known surfaces and all 113 beam identifiers", () => {
  const spans = JSON.parse(readFileSync(new URL("../src/app/sanal-tur/santiye/beams.json", import.meta.url)));
  const bytes = gunzipSync(read("../selvi-santiye/kat.bin"));
  const mesh = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const kinds = new Set();
  const beams = new Set();
  assert.equal(mesh.length % 18, 0);
  assert.ok(mesh.every(Number.isFinite));
  for (let i = 0; i < mesh.length; i += 18) {
    const kind = mesh[i + 5];
    kinds.add(kind);
    for (let j = i; j < i + 18; j += 6) {
      assert.equal(mesh[j + 5], kind);
      for (const t of [mesh[j + 3], mesh[j + 4]]) assert.ok(t >= 0 && t <= 1);
    }
    if (kind !== 5) continue;
    const x = (mesh[i] + mesh[i + 6] + mesh[i + 12]) / 3;
    const y = (mesh[i + 1] + mesh[i + 7] + mesh[i + 13]) / 3;
    const matches = spans.filter(([, a, b, c, d]) =>
      x >= a - 0.001 && x <= c + 0.001 && y >= b - 0.001 && y <= d + 0.001);
    assert.ok(matches.length, "Unidentified beam at " + x + ", " + y);
    for (const [name] of matches) beams.add(name);
  }
  assert.deepEqual([...kinds].sort(), [0,1,2,3,4,5,6,7,8]);
  assert.equal(beams.size, 113);
  assert.deepEqual(beams, new Set(spans.map(([name]) => name)));
});
