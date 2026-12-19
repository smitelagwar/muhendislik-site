// Strip source-authoring annotations without re-encoding pixels, normals or roughness.
const pngMagic = Buffer.from([137,80,78,71,13,10,26,10]);
const readTag = (b: Buffer,off: number) => b.toString("ascii",off,off+4);
const concat = (parts: Buffer[]) => Buffer.concat(parts);

function verifyExifOrientation(exif: Buffer) {
  if (exif.toString("binary",0,6) !== "Exif\0\0") return;
  const data=exif.subarray(6);
  if (data.length < 8) throw Error("EXIF basligi eksik");
  const endian=data.toString("ascii",0,2);
  if (endian!=="II" && endian!=="MM") throw Error("EXIF endian eksik");
  const u16=(p:number)=>endian==="II"?data.readUInt16LE(p):data.readUInt16BE(p);
  const u32=(p:number)=>endian==="II"?data.readUInt32LE(p):data.readUInt32BE(p);
  if (u16(2)!==42) throw Error("EXIF tipi bilinmiyor");
  const offset=u32(4);
  if (offset+2>data.length) throw Error("EXIF dizini eksik");
  const entries=u16(offset);
  if (offset+2+entries*12>data.length) throw Error("EXIF dizini bozuk");
  for(let i=0;i<entries;i++){
    const at=offset+2+i*12;
    if(u16(at)!==0x112)continue;
    if(u16(at+2)!==3||u32(at+4)!==1||u16(at+8)!==1)throw Error("Texture orientation must be applied before stripping EXIF");
  }
}

function filterJpeg(b: Buffer) {
  const parts:Buffer[]=[b.subarray(0,2)];
  let p=2, removed=false;
  while(p<b.length){
    const start=p;
    if(b[p++]!==0xff)throw Error("Invalid JPEG marker");
    while(p<b.length && b[p]===0xff)p++;
    const tag=b[p++];
    if(tag===0xd9){
      parts.push(b.subarray(start,p));
      return removed||p!==b.length?concat(parts):b;
    }
    if(tag===0xd0||tag===0xd1||tag===0xd2||tag===0xd3||tag===0xd4||tag===0xd5||tag===0xd6||tag===0xd7||tag===1){
      parts.push(b.subarray(start,p));continue;
    }
    if(p+2>b.length)throw Error("Missing JPEG segment");
    const n=b.readUInt16BE(p);
    if(n<2 || p+n>b.length)throw Error("Invalid JPEG segment size");
    const payload=b.subarray(p+2,p+n);
    if(tag===0xe1)verifyExifOrientation(payload);
    if(tag===0xe0&&payload.toString("binary",0,5)==="JFIF\0"&&payload.length>14){
      // Standard JFIF resolution may stay; source-authored preview thumbnails may not.
      const bare=Buffer.from(b.subarray(start,p+16));
      bare.writeUInt16BE(16,p-start);bare.fill(0,bare.length-2);parts.push(bare);removed=true;
    } else if((tag>=0xe0&&tag<=0xef)&&!(tag===0xe0&&payload.toString("binary",0,5)==="JFIF\0")&&
       !(tag===0xe2&&payload.toString("binary",0,12)==="ICC_PROFILE\0")&&
       !(tag===0xee&&payload.toString("ascii",0,5)==="Adobe") || tag===0xfe){
      removed=true;
    } else parts.push(b.subarray(start,p+n));
    p+=n;
    if(tag===0xda){
      // Keep the compressed scan byte-for-byte, including escaped markers and restart tags.
      const scan=p;
      while(p<b.length-1){
        if(b[p]!==0xff){p++;continue;}
        let f=p+1;while(f<b.length&&b[f]===0xff)f++;
        if(f>=b.length)throw Error("Invalid JPEG scan");
        if(b[f]===0||b[f]>=0xd0&&b[f]<=0xd7){p=f+1;continue;}
        break;
      }
      parts.push(b.subarray(scan,p));
    }
  }
  throw Error("Missing JPEG end marker");
}

function filterPng(b: Buffer) {
  const parts=[b.subarray(0,8)];let changed=false;
  for(let at=8;at+12<=b.length;){
    const n=b.readUInt32BE(at), tag=readTag(b,at+4), next=at+12+n;
    if(next>b.length)throw Error("Invalid PNG chunk");
    if(tag==="eXIf")verifyExifOrientation(concat([Buffer.from("Exif\0\0"),b.subarray(at+8,at+8+n)]));
    if(/^(eXIf|iTXt|zTXt|tEXt|tIME)$/.test(tag))changed=true;else parts.push(b.subarray(at,next));
    at=next;
    if(tag==="IEND")return changed||at!==b.length?concat(parts):b;
  }
  throw Error("Missing PNG end marker");
}

function filterWebp(b: Buffer) {
  const parts:Buffer[]=[];let changed=false,extended=-1;
  const end=b.readUInt32LE(4)+8;
  if(end>b.length)throw Error("Invalid WebP header");
  for(let at=12;at<end;){
    if(at+8>end)throw Error("Missing WebP header");
    const n=b.readUInt32LE(at+4),type=readTag(b,at),next=at+8+n+(n&1);
    if(next>end)throw Error("Invalid WebP chunk");
    if(type==="EXIF"){
      const exif=b.subarray(at+8,at+8+n);
      verifyExifOrientation(exif.toString("binary",0,6)==="Exif\0\0"?exif:concat([Buffer.from("Exif\0\0"),exif]));
    }
    if(type==="EXIF"||type==="XMP ")changed=true;
    else {
      if(type==="VP8X"){
        if(n!==10)throw Error("Invalid extended WebP flags");
        extended=parts.length;
      }
      parts.push(b.subarray(at,next));
    }
    at=next;
  }
  if(!changed&&end===b.length)return b;
  if(extended>=0){parts[extended]=Buffer.from(parts[extended]);parts[extended][8]&=~0x0c;}
  const head=Buffer.from(b.subarray(0,12));
  head.writeUInt32LE(4+parts.reduce((n,p)=>n+p.length,0),4);
  return concat([head,...parts]);
}

export function scrubTexture(bytes: Buffer) {
  if(bytes.length<12)throw Error("Unexpected short texture");
  if(bytes[0]===0xff&&bytes[1]===0xd8)return filterJpeg(bytes);
  if(bytes.subarray(0,8).equals(pngMagic))return filterPng(bytes);
  if(readTag(bytes,0)==="RIFF"&&readTag(bytes,8)==="WEBP")return filterWebp(bytes);
  throw Error("Unsupported texture format when checking private metadata");
}

type Range={buffer:number;byteLength:number;byteOffset?:number};
type View=Range&{extensions?:{EXT_meshopt_compression?:Range}};
export function embeddedImages(bytes: Buffer) {
  if(bytes.length<28||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||
     bytes.readUInt32LE(8)!==bytes.length||bytes.readUInt32LE(16)!==0x4e4f534a) throw Error("Invalid GLB 2");
  const jsonEnd=20+bytes.readUInt32LE(12);
  const doc=JSON.parse(bytes.toString("utf8",20,jsonEnd)) as {
    images?:{bufferView?:number;uri?:string}[];bufferViews?:View[];
  };
  const slices=new Map<number,Buffer>();
  if(!doc.images?.length)return {doc,slices,bin:Buffer.alloc(0)};
  if(jsonEnd+8>bytes.length||bytes.readUInt32LE(jsonEnd+4)!==0x004e4942)throw Error("GLB requires embedded BIN");
  const bin=bytes.subarray(jsonEnd+8,jsonEnd+8+bytes.readUInt32LE(jsonEnd));
  if(jsonEnd+8+bin.length!==bytes.length)throw Error("Unexpected trailing GLB chunks");
  for(const i of doc.images){
    if(typeof i.bufferView!=="number"||i.uri)throw Error("Only inspectable GLB textures may be published");
    const view=doc.bufferViews?.[i.bufferView];
    if(!view||view.buffer!==0||typeof view.byteLength!=="number")throw Error("Missing GLB image view");
    const start=view.byteOffset??0,end=start+view.byteLength;
    if(start<0||end>bin.length||end<=start)throw Error("Invalid GLB image bounds");
    if(slices.has(i.bufferView))continue;
    const overlaps=(v:Range)=>{
      const a=v.byteOffset??0;return v.buffer===0&&a<end&&a+v.byteLength>start;
    };
    for(const [id,v] of (doc.bufferViews??[]).entries()){
      const ext=v.extensions?.EXT_meshopt_compression;
      if((id!==i.bufferView&&overlaps(v))||(ext&&overlaps(ext)))throw Error("Texture bytes overlap other GLB buffers");
    }
    slices.set(i.bufferView,bin.subarray(start,end));
  }
  return {doc,slices,bin};
}

export function scrubGlb(bytes: Buffer) {
  const {doc,slices,bin}=embeddedImages(bytes);
  let payload:Buffer|undefined;
  for(const [id,image] of slices){
    const clean=scrubTexture(image);
    if(clean===image)continue;
    const view=doc.bufferViews![id],start=view.byteOffset??0;
    if(clean.length>view.byteLength)throw Error("A scrubbed texture cannot grow");
    if(!payload)payload=Buffer.from(bin);
    payload.fill(0,start,start+view.byteLength);
    clean.copy(payload,start);view.byteLength=clean.length;
  }
  if(!payload)return bytes;
  const json=Buffer.from(JSON.stringify(doc));
  const padding=Buffer.alloc((4-json.length%4)%4,32),head=Buffer.from(bytes.subarray(0,20));
  const binHead=Buffer.alloc(8);
  const jsonLen=json.length+padding.length;
  head.writeUInt32LE(28+jsonLen+payload.length,8);head.writeUInt32LE(jsonLen,12);
  binHead.writeUInt32LE(payload.length,0);binHead.writeUInt32LE(0x004e4942,4);
  return concat([head,json,padding,binHead,payload]);
}
