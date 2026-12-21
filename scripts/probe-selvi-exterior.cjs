const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),sharp=require('sharp');
const [base,d]=process.argv.slice(2);if(!base||!d)throw Error('Usage: node scripts/probe-selvi-exterior.cjs URL OUTPUT_FOLDER');
fs.mkdirSync(d,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext(path.join(d,'profile'),{channel:'chrome',headless:true,reducedMotion:'reduce',viewport:{width:1100,height:740},args:['--use-angle=d3d11','--disable-background-networking','--disk-cache-dir='+path.join(d,'cache')]});
 try{
 const p=ctx.pages()[0],errors=[],res={};p.on('pageerror',err=>errors.push(err.message));const nav=p.locator('nav[aria-label] button'),can=p.locator('canvas').first(),dt=p.getByRole('button',{name:'Gündüz ışığına geç'}),retry=p.getByRole('button',{name:'Yeniden aç'});
 let sky;const gate=new Promise(r=>{sky=r});await p.route('**/selvi-cephe/*.hdr',async r=>{await gate;await r.continue().catch(()=>{})});
 try{const resp=await p.goto(base+'/sanal-tur/proje/mustafa-selvi/dis-cephe?bakis=cati',{waitUntil:'domcontentloaded'});assert.notEqual(resp.status(),403,'Vercel Checkpoint: decline further attempts');await nav.first().waitFor({timeout:45000});assert.equal(await nav.count(),11);res.optionalSkyDoesNotBlock=true;console.log('loaded despite delayed HDR');} finally{sky()}
 await p.unroute('**/selvi-cephe/*.hdr');await p.waitForTimeout(1500); const b=await can.boundingBox(),x=b.x+b.width*.54,y=b.y+b.height*.45;
 await p.mouse.click(x,y);assert.equal(new URL(p.url()).searchParams.get('bakis'),'cati');assert.equal(await nav.nth(5).getAttribute('aria-pressed'),'true');res.tapKeepsNamedView=true;
 await p.getByRole('button',{name:'Akşam ışığına geç'}).click();await can.focus();await p.keyboard.press('ArrowRight');assert.equal(new URL(p.url()).searchParams.get('bakis'),null);await p.waitForTimeout(400);
 const image=()=>p.screenshot({clip:{x:250,y:170,width:510,height:390}}),sample=async b=>sharp(b).resize(180,129).removeAlpha().raw().toBuffer();
 const before=await image();await can.evaluate(el=>el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());await retry.waitFor();
 for(const label of ['Gündüz ışığına geç','Yaklaş','Uzaklaş','Sağa döndür','Genel görünüme dön'])assert.equal(await p.getByRole('button',{name:label,exact:true}).isDisabled(),true);
 assert.equal(await nav.evaluateAll(all=>all.every(x=>x.disabled)),true);res.failedSceneDisablesMotion=true;
 await retry.click();await nav.first().waitFor();await dt.waitFor();assert.equal(await nav.evaluateAll(all=>all.every(n=>n.getAttribute('aria-pressed')==='false')),true);
 await p.waitForTimeout(1400);const after=await image(), a=await sample(before),z=await sample(after);let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-z[i]);const mae=s/a.length;assert.ok(mae<1.6,'saved free pose and evening must match prior pixels: '+mae);res.recoveredEveningFreeEyeMAE=mae;
 await can.focus();await p.keyboard.press('Home');await nav.nth(6).click();
 const re=await p.getByRole('button',{name:'Model bilgisi'}).click();await p.getByRole('dialog').waitFor();await p.keyboard.press('Escape');assert.equal(await p.getByRole('dialog').isVisible(),false);assert.equal(await p.getByRole('button',{name:'Model bilgisi'}).evaluate(e=>e===document.activeElement),true);
 assert.equal(errors.length,0,JSON.stringify(errors));res.errors=errors;fs.writeFileSync(path.join(d,'recovery-before.png'),before);fs.writeFileSync(path.join(d,'recovery-after.png'),after);fs.writeFileSync(path.join(d,'result.json'),JSON.stringify(res,null,2));console.log('PASS',JSON.stringify(res));
 }finally{await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1})