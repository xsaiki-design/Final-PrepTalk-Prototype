// Browser check: level-up and badge cards close one at a time. Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});await p.goto(BASE);
 await p.click('[data-testid=start-practice]');await p.click('[data-testid=talk-pitch]');await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);
 const n=await p.locator('[data-testid=celebrate]').count();ok(n>=3,'several cards: '+n);
 ok(await p.locator('[data-testid=celebrate-ok]').count()==n,'each card has its own Nice!');
 await p.click('[data-testid=celebrate-ok] >> nth=-1');ok(await p.locator('[data-testid=celebrate]').count()==n-1&&(await p.textContent('#screen')).includes('Level 4'),'closing the badge card leaves the others');
 while(await p.locator('[data-testid=celebrate-ok]').count())await p.click('[data-testid=celebrate-ok] >> nth=0');ok(await p.locator('[data-testid=celebrate]').count()==0,'closing the rest one by one');
 await b.close()})();
