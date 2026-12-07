// Browser check: the avatar on History, Progress and Achievements, and its voice rules. Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const URL=BASE,OUT=OUT_DIR;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,3).join(' / ')));await p.goto(URL);await p.waitForTimeout(400);
 const ph=async n=>p.screenshot({path:OUT+n+'.png',clip:await p.locator('.phone').boundingBox()});
 ok(await p.locator('#screen .av').count()==0,'no avatar on Home');
 const run=async(type,group,qa)=>{await p.click('[data-testid=nav-home]');await p.click('[data-testid=start-practice]');await p.click(`[data-testid=talk-${type}]`);await p.waitForTimeout(200);
  await p.click(group?'[data-testid=group]':'[data-testid=solo]');await p.click(qa?'[data-testid=qa-on]':'[data-testid=qa-off]');
  await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);
  if(qa){await p.click('[data-testid=start-qa]');await p.click('[data-testid=next-question]');await p.click('[data-testid=next-question]')}
  await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);while(await p.locator('[data-testid=celebrate-ok]').count())await p.click('[data-testid=celebrate-ok] >> nth=0')};
 await run('pitch');ok(await p.locator('#screen .av').count()==0,'no talking avatar on the results page');
 await p.click('[data-testid=review-feedback]');await p.waitForTimeout(400);
 ok(await p.locator('[data-testid=av-react]').count()==1,'feedback page (History tab) has the avatar');
 ok(await p.locator('.note.good .av').count()==0,'feedback cards stay neutral (no avatar in them)');
 await p.evaluate(()=>document.getElementById('screen').scrollTop=0);await p.waitForTimeout(1500);await ph('19-feedback-avatar');
 await run('pitch',true,true);
 // Every practice in History: check voice rules and variety
 await p.click('[data-testid=nav-history]');const n=await p.locator('#histList .nrow').count();const said=[];
 for(let i=0;i<n;i++){await p.click('[data-testid=nav-history]');await p.click(`#histList .nrow >> nth=${i}`);await p.waitForTimeout(150);
  said.push((await p.locator('[data-testid=av-react] .bubble').count())?await p.textContent('[data-testid=av-react] .bubble'):'(thumbs up)')}
 console.log(said.map((x,i)=>'   '+i+': '+x).join('\n'));
 const lines=said.filter(x=>x!='(thumbs up)');
 ok(lines.every(x=>(x.match(/!/g)||[]).length<=1),'at most one "!" per line');
 ok(lines.every(x=>x.split(/\s+/).length<=14),'every line about 12 words or fewer');
 ok(lines.every(x=>!/[“"]/.test(x)),'no quoted metric names');
 ok(said.filter(x=>x=='(thumbs up)').length>=2,'some practices get a thumbs up and no words');
 ok(said.every((x,i)=>x=='(thumbs up)'||!said.slice(i+1,i+5).includes(x)),'no line repeats within 5 practices');
 await p.click('[data-testid=nav-progress]');await p.waitForTimeout(300);const pl=await p.textContent('[data-testid=av-progress]');ok(pl.length>5,'Progress avatar: '+pl.trim());
 await p.evaluate(()=>document.getElementById('screen').scrollTop=0);await p.waitForTimeout(1300);await ph('20-progress-avatar');
 await p.click('[data-testid=nav-achievements]');await p.waitForTimeout(300);const al=await p.textContent('[data-testid=av-achieve]');ok(/XP to the/.test(al),'Achievements avatar: '+al.trim());
 await p.waitForTimeout(1300);await ph('21-achievements-avatar');
 await p.click('[data-testid=nav-profile]');await p.click('text=Avatar');await p.waitForTimeout(300);await ph('22-avatar-editor');
 // group awards still there
 await run('pitch',true,true);const aw=await p.$$eval('[data-testid=award] b',e=>e.map(x=>x.textContent));ok(aw.length==3&&aw[0]=='Q&A hero','group awards still shown');
 ok(errs.length==0,'no errors '+errs.join('|'));await b.close()})();
