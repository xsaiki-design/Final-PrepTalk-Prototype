// Browser check: "Went well" high points on results and feedback. Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const URL=BASE,OUT=OUT_DIR;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);
 const run=async(type,video)=>{await p.click('[data-testid=nav-home]');await p.click('[data-testid=start-practice]');await p.click(`[data-testid=talk-${type}]`);await p.waitForTimeout(200);
  await p.click('[data-testid=solo]');await p.click('[data-testid=qa-off]');if(video)await p.click('[data-testid=rec-video]').catch(()=>{});
  await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);
  while(await p.locator('[data-testid=celebrate-ok]').count())await p.click('[data-testid=celebrate-ok] >> nth=0')};
 for(const ty of ['research','pitch','demo','prompt']){await run(ty);const w=await p.locator('[data-testid=went-well] li').count();
  const ww=await p.textContent('[data-testid=went-well]');ok(w>=2&&w<=3&&!/eye contact|gaze|camera|on screen/i.test(ww),ty+': results show '+w+' high points, none needing video');
  if(ty=='pitch'){await p.locator('[data-testid=went-well]').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'09-went-well.png'})}
  await p.click('[data-testid=review-feedback]');await p.waitForTimeout(300);const g=await p.locator('.note.good').count();ok(g>=2,ty+': feedback page has '+g+' "Went well" notes');
  if(ty=='pitch'){await p.locator('.note.good >> nth=0').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'10-went-well-note.png'});
   const rp=await p.locator('.note.good .replay').count();ok(rp>=1,'high points can be replayed')}}
 ok(errs.length==0,'no errors '+errs.join('|'));await b.close()})();
