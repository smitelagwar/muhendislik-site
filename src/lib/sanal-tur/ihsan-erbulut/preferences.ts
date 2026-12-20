export type TourQuality = "otomatik"|"akici"|"detayli";
type Preferences={quality:TourQuality;speed:number};
const key="sanal-tur.ihsan-erbulut.session-controls.v1";
const defaults:Preferences={quality:"otomatik",speed:1};
export function validatedPreferences(input:unknown):Preferences {
  if(!input||typeof input!=="object")return {...defaults};
  const {quality,speed}=input as Partial<Preferences>;
  return {quality:quality==="detayli"||quality==="akici"?quality:"otomatik",
    speed:typeof speed==="number"&&Number.isFinite(speed)?Math.round(Math.max(.65,Math.min(1.65,speed))*20)/20:1};
}
export function readPreferences():Preferences {
  try{return validatedPreferences(JSON.parse(sessionStorage.getItem(key)??"null"));}catch{return {...defaults};}
}
export function storePreferences(value:Preferences):void {
  try{sessionStorage.setItem(key,JSON.stringify(validatedPreferences(value)));}catch{/* Unavailable storage must not prevent a walk. */}
}