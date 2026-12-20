/** Shareable, project-local camera handoff. Old or malformed links fall back to the room's authored view. */
export type WalkPose = { x:number; z:number; y:number; yaw:number; pitch:number; fov:number };
export function decodePose(hash:string):WalkPose|null {
  if(!hash.startsWith("#bakis=")||hash.length>115)return null;
  const split=hash.slice(7).split(",");
  if(split.length!==6||split.some(n=>!/^[-+]?\d{1,3}(?:\.\d{1,5})?$/.test(n)))return null;
  const [x,z,y,yaw,pitch,fov]=split.map(Number);
  if(Math.abs(x)>150||Math.abs(z)>150||y<.95||y>2.2||Math.abs(yaw)>6.29||Math.abs(pitch)>1.361||fov<35||fov>85)return null;
  return {x,z,y,yaw,pitch,fov};
}
export function encodePose(pose:WalkPose|null|undefined):string {
  return pose?"#bakis="+[pose.x,pose.z,pose.y,pose.yaw,pose.pitch,pose.fov].map(n=>String(Number(n.toFixed(4)))).join(","):"";
}