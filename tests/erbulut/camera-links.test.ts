import { test } from "node:test";
import assert from "node:assert/strict";
import { decodePose, encodePose } from "../../src/lib/sanal-tur/ihsan-erbulut/view-link";

test("Erbulut camera links retain the walker's eye and angle across modes",()=>{
  const pose={x:-10.23456,z:2.4567,y:1.64,yaw:-2.3141,pitch:.207,fov:63};
  const h=encodePose(pose);
  assert.deepEqual(decodePose(h),{...pose,x:-10.2346});
  assert.equal(encodePose(null),"");
});
test("malformed and impossible camera links fall back to the authored view",()=>{
  for(const h of ["","#x","#bakis=,0,1.64,0,0,63","#bakis=NaN,0,1.64,0,0,63","#bakis=155,0,1.64,0,0,63","#bakis=0,0,8,0,0,63","#bakis=0,0,1.5,0,2.2,63","#bakis=0,0,1.5,0,0,120","#bakis=0,0,1.5,0,0,63,9"])assert.equal(decodePose(h),null,h);
});