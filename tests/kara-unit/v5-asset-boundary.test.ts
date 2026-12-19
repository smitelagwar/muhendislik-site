import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { brotliCompressSync, constants } from "node:zlib";
import { parseManifest, type Asset } from "../../src/lib/sanal-tur/suheyla-kara/manifest";
import { verifyDetails } from "../../src/lib/sanal-tur/suheyla-kara/details";

const folder = join(process.cwd(), "public", "suheyla-kara");
const stage = parseManifest(JSON.parse(readFileSync(join(folder, "manifest.json"), "utf8")));
const bytes = (a: Asset) => readFileSync(join(folder, a.file));

test("V5: sahnenin işaret ettiği her dosya sunulan boyut ve parmak izine sahip", () => {
  const items = new Map<string, Asset>();
  function visit(x: unknown) {
    if (!x || typeof x !== "object") return;
    const v = x as Partial<Asset>;
    if (v.file && v.sha256 && typeof v.bytes === "number") items.set(v.file, v as Asset);
    for (const y of Object.values(x)) visit(y);
  }
  visit(stage);
  assert.ok(items.size >= 27);
  for (const a of items.values()) {
    assert.match(a.file,/^[a-z0-9-]+\.(?:glb|json|webp)$/);
    const b = bytes(a);
    assert.equal(b.length, a.bytes, a.file);
    assert.equal(createHash("sha256").update(b).digest("hex"), a.sha256, a.file);
  }
});

test("V5: yoğun tefriş tek daireden yüklenebilir, sıkıştırılmış aktarım sınırlandırılır", () => {
  assert.deepEqual(Object.keys(stage.furnitureSectors ?? {}).sort(), ["d10","d6","d7","d8","d9"]);
  for (const [id, a] of Object.entries(stage.furnitureSectors ?? {})) {
    const buf=bytes(a);
    assert.ok(brotliCompressSync(buf,{params:{[constants.BROTLI_PARAM_QUALITY]:4}}).length<=4*1024*1024, id);
    const glb=JSON.parse(buf.toString("utf8",20,20+buf.readUInt32LE(12)));
    assert.ok(glb.meshes.length>12 && glb.materials.length>12,id);
    assert.ok((glb.images??[]).every((x:{uri?:string;bufferView?:number})=>!x.uri&&Number.isInteger(x.bufferView)),id);
  }
});

test("V5: elektrik işaretinin pafta yeri ile temsili gövde konumu birbirine karışmaz", () => {
  const all=stage.electrical.devices;
  assert.equal(all.length,401);
  assert.equal(all.filter(x=>x.render3D).length,210);
  const source=all.map(x=>x.id);
  assert.equal(new Set(source).size,401);
  assert.ok(stage.electricalDetails);
  const details=verifyDetails(JSON.parse(bytes(stage.electricalDetails).toString("utf8")),all);
  for (const d of all.filter(x=>x.heightNote?.includes("9 cm"))) {
    assert.ok(d.planPosition && details.devices[d.id]?.focus?.target,d.id);
    assert.deepEqual(d.position,details.devices[d.id].focus?.target,d.id);
  }
});
