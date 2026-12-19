import { strict as assert } from "node:assert";
import { test } from "node:test";
import sharp from "sharp";
import { embeddedImages, scrubGlb, scrubTexture } from "../../scripts/kara/texture-metadata";

const sceneImage=()=>sharp({create:{width:12,height:6,channels:3,background:"#a58664"}});

test("source texture annotations disappear while all decoded pixels stay exact",async()=>{
  for(const create of [
    ()=>sceneImage().jpeg().withMetadata({orientation:1}).toBuffer(),
    ()=>sceneImage().png().withMetadata({orientation:1}).toBuffer(),
    ()=>sceneImage().webp().withMetadata({orientation:1}).toBuffer(),
  ]){
    const original=await create(), clean=scrubTexture(original);
    assert.ok((await sharp(original).metadata()).exif);
    const out=await sharp(clean).metadata();
    assert.ok(!out.exif&&!out.iptc&&!out.xmp);
    assert.deepEqual(await sharp(clean).raw().toBuffer(),await sharp(original).raw().toBuffer());
    assert.strictEqual(scrubTexture(clean),clean);
  }
});

test("an unapplied EXIF transform is never silently discarded",async()=>{
  const bytes=await sceneImage().jpeg().withMetadata({orientation:6}).toBuffer();
  assert.throws(()=>scrubTexture(bytes),/orientation/);
});

function synthetic(texture:Buffer, vertexAt:number) {
  const byteLength=Math.max((texture.length+3)&~3,vertexAt+4);
  const encoded=Buffer.from(JSON.stringify({
    asset:{version:"2.0"}, images:[{bufferView:0,mimeType:"image/jpeg"}],
    bufferViews:[{buffer:0,byteOffset:0,byteLength:texture.length},{buffer:0,byteOffset:vertexAt,byteLength:4}],
    buffers:[{byteLength}],
  }));
  const pad=Buffer.alloc((4-encoded.length%4)%4,32),json=Buffer.concat([encoded,pad]);
  const bin=Buffer.alloc(byteLength);
  texture.copy(bin);bin.writeUInt32LE(0xaabbccdd,vertexAt);
  const head=Buffer.alloc(20),binHead=Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+bin.length,8);
  head.writeUInt32LE(json.length,12);head.writeUInt32LE(0x4e4f534a,16);
  binHead.writeUInt32LE(bin.length,0);binHead.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([head,json,binHead,bin]);
}

test("embedded GLB repack zero-fills discarded bytes and leaves geometry untouched",async()=>{
  const source=await sceneImage().jpeg().withMetadata({orientation:1}).toBuffer();
  const end=(source.length+3)&~3;
  const out=embeddedImages(scrubGlb(synthetic(source,end)));
  assert.equal(out.bin.readUInt32LE(end),0xaabbccdd);
  const view=out.doc.bufferViews![0];
  assert.ok(view.byteLength<source.length && out.bin.subarray(view.byteLength,end).every(x=>x===0));
  assert.deepEqual(await sharp(out.slices.get(0)!).raw().toBuffer(),await sharp(source).raw().toBuffer());
  assert.throws(()=>scrubGlb(synthetic(source,end-8)),/overlap/);
});
