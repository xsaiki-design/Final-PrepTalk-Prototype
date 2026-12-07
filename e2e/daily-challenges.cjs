// Browser check: daily challenges (all 7 weekdays) and XP-unlocked avatar looks. Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const URL=BASE,OUT=OUT_DIR;
(async()=>{const b=await chromium.launch();
 for(const day of [0,1,2,3,4,5,6]){
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await ctx.addInitScript(d=>{const R=Date;globalThis.Date=class extends R{constructor(...a){super(...(a.length?a:[2026,10,29+d,10]))}getDay(){return this.constructor===globalThis.Date&&arguments.length==0?super.getDay():super.getDay()}};Date.now=()=>new R(2026,10,29+d,10).getTime()},day);
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);await p.waitForTimeout(400);
 const title=await p.textContent('[data-testid=challenge] b');
 if(day==2)await p.screenshot({path:OUT+'11-challenge.png',clip:await p.locator('.phone').boundingBox()});
 // Avatar before: Hoodie locked at 420 XP
 if(day==0){await p.click('[data-testid=nav-profile]');await p.click('text=Avatar');await p.click('[data-avtab=outfit]');
  ok(await p.isDisabled('[data-testid=avatar-option] >> nth=2')&&(await p.textContent('.opts')).includes('450 XP'),'Hoodie locked at 420 XP, shows 450 XP');
  ok((await p.textContent('[data-testid=xp-note]')).includes('Next:'),'avatar page says what unlocks next');
  await p.screenshot({path:OUT+'12-avatar-locked.png',clip:await p.locator('.phone').boundingBox()});await p.click('[data-testid=nav-home]')}
 await p.click('[data-testid=challenge]');await p.waitForTimeout(300);
 if(await p.locator('[data-testid=talk-research]').count())await p.click('[data-testid=talk-research]');await p.waitForTimeout(300);
 const setting={'Face the questions':'qa-on','Lights, camera, talk':'rec-video','Team effort':'group'}[title];
 if(setting)ok(await p.getAttribute(`[data-testid=${setting}]`,'aria-pressed')=='true',`"${title}" turns on the right setting`);
 await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);
 if(await p.locator('[data-testid=start-qa]').count()){await p.click('[data-testid=start-qa]');await p.click('[data-testid=next-question]');await p.click('[data-testid=next-question]')}
 await p.click('[data-testid=finish-practice]');await p.waitForTimeout(2000);
 const cards=await p.$$eval('[data-testid=celebrate] b',e=>e.map(x=>x.textContent));
 ok(cards.includes('Daily challenge done!')&&cards.some(c=>/New looks? unlocked:.*Hoodie/.test(c)),`day ${day} "${title}": cards ${cards.join(' | ')}`);
 if(day==2)await p.screenshot({path:OUT+'13-results-cards.png',clip:await p.locator('.phone').boundingBox()});
 if(day==0){const i=cards.findIndex(c=>/Hoodie/.test(c));await p.click(`[data-testid=celebrate] >> nth=${i} >> [data-testid=celebrate-go]`);await p.waitForTimeout(300);
  ok(await p.isEnabled('[data-testid=avatar-option] >> nth=2')&&await p.isDisabled('[data-testid=avatar-option] >> nth=4'),'Try it on opens Outfits: Hoodie now open, Blazer still locked');
  await p.click('[data-testid=avatar-option] >> nth=2');await p.screenshot({path:OUT+'14-avatar-hoodie.png',clip:await p.locator('.phone').boundingBox()})}
 await p.click('[data-testid=nav-home]');ok((await p.textContent('[data-testid=challenge]')).includes('Done!'),'home shows challenge done');
 ok(errs.length==0,'no errors '+errs.join('|'));await ctx.close()}
 await b.close()})();
