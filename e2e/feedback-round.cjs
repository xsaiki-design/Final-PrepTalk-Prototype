// Browser check: the reviewer-feedback round (talk types, recorder, results, feedback, history, progress, avatar editor). Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const URL=BASE,OUT=OUT_DIR;
(async()=>{const b=await chromium.launch();
 const mk=async(w,h)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;await p.goto(URL);return p};
 const shot=async(p,n,full)=>{await p.waitForTimeout(350);if(full){const h=await p.evaluate(()=>document.querySelector('#screen').scrollHeight);const v=p.viewportSize();await p.setViewportSize({width:v.width,height:Math.min(h+150,2400)});await p.screenshot({path:OUT+n+'.png'});await p.setViewportSize(v)}else await p.screenshot({path:OUT+n+'.png'})};
 const p=await mk(390,844);
 // Home
 const home=await p.textContent('#screen');ok(home.includes('Welcome back')&&!home.includes('Eiqan')&&home.includes('PrepTalk helps you rehearse'),'home: "Welcome back", no name, says what PrepTalk is');
 const lab=await p.evaluate(()=>{const e=getComputedStyle(document.querySelector('.eyebrow')),t=getComputedStyle(document.querySelector('.tabs button'));return [e.fontSize,e.textTransform,t.fontSize]});
 ok(lab[0]=='13px'&&lab[1]=='none'&&lab[2]=='12px','labels 13px sentence case, tab labels 12px: '+lab.join(' '));
 await shot(p,'01-home',true);
 // Choose
 await p.click('[data-testid=start-practice]');const ch=await p.textContent('#screen');
 ok(ch.includes('Share findings from a study')&&ch.includes('Persuade people')&&ch.includes('Walk people through')&&ch.includes('No talk ready?'),'choose: a description for each kind, plus Quick practice');
 await shot(p,'02-choose');
 // Quick practice with prompt
 await p.click('[data-testid=talk-prompt]');await p.waitForTimeout(300);
 const t1=await p.textContent('#promptText');await p.click('[data-testid=shuffle-prompt]');const t2=await p.textContent('#promptText');
 ok(t1!=t2&&t2.length>5,'shuffle gives a new topic: "'+t1+'" -> "'+t2+'"');
 ok(await p.inputValue('[data-testid=planned-length]')=='2','quick practice defaults to 2 minutes');
 const rb=await p.locator('[data-testid=record-button]').boundingBox(),tabs=await p.locator('#tabs').boundingBox();
 ok(rb.y+rb.height<=tabs.y,'390x844: record button visible without scrolling (bottom '+Math.round(rb.y+rb.height)+' vs tabs '+Math.round(tabs.y)+')');
 await shot(p,'03-quick-practice');
 await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);
 // Results: celebration card, not a toast over the title
 ok(await p.locator('[data-testid=celebrate]').count()>=1&&await p.isHidden('#toast'),'results: level-up shown as a card, no toast over the title');
 ok((await p.textContent('#screen h1')).includes(t2),'session is named after the topic');
 await shot(p,'04-results',true);
 while(await p.locator('[data-testid=celebrate-ok]').count())await p.click('[data-testid=celebrate-ok] >> nth=0');ok(await p.locator('[data-testid=celebrate]').count()==0,'Nice! closes each card');
 // skill row jumps to its section
 await p.click('#screen .rows button.nrow >> nth=2');await p.waitForTimeout(400);
 const pos=await p.evaluate(()=>{const s=document.getElementById('sec-2'),sc=document.getElementById('screen');return sc.scrollTop>=sc.scrollHeight-sc.clientHeight-2&&sc.scrollTop>0?1:Math.round(s.getBoundingClientRect().top-sc.getBoundingClientRect().top)});
 ok(pos>=0&&pos<40,'third skill row opens feedback at that skill (offset '+pos+'px)');
 const fbt=await p.textContent('#screen');ok(fbt.includes('1:41 actual vs 2:00 target')&&!fbt.includes('How we score this'),'timing fits the 2-minute plan; no repeated "How we score this" links');
 await p.click('[data-testid=how-we-score] >> nth=0');await p.waitForTimeout(200);ok((await p.textContent('.dialog')).includes('Your score out of 100 comes from'),'info icon opens How we score this');
 await p.click('[data-testid=how-we-score-close]');
 await p.evaluate(()=>document.getElementById('screen').scrollTop=0);await shot(p,'05-feedback',true);
 // Video session replay shows a pretend clip
 await p.click('[data-testid=nav-history]');await p.waitForTimeout(300);
 const firstRow=await p.locator('[data-testid=history-session]').first().boundingBox();ok(firstRow.y<380,'history: first session starts near the top, under the avatar line (y='+Math.round(firstRow.y)+')');
 await shot(p,'06-history');
 await p.click('[data-testid=filter-research]');const cnt=await p.textContent('#histCount');ok(/Showing \d+ of \d+/.test(cnt)&&!(await p.textContent('#histList')).includes('Research presentation'),'chip filter hides research: '+cnt);
 await p.click('[data-testid=filter-research]');
 await p.click('text=Final research talk');await p.waitForTimeout(300);
 await p.click('[data-testid=replay-0042]');await p.waitForTimeout(300);ok(await p.locator('[data-testid=replay-clip]').count()==1,'video session: replay shows a sample clip');
 await shot(p,'07-replay-video');
 await p.click('[data-testid=nav-history]');await p.click('text=Thesis update');await p.waitForTimeout(300);
 const rp=p.locator('.replay').first();await rp.click();await p.waitForTimeout(200);ok(await p.locator('[data-testid=replay-clip]').count()==0,'audio session: replay stays text only');
 // Progress
 await p.click('[data-testid=nav-progress]');const pr=await p.textContent('#screen');
 const dots=await p.locator('.chart').first().locator('circle.dot').count(),n=await p.evaluate(()=>0);
 ok(!pr.includes('XP earned')&&pr.includes('Score at each practice')&&dots==12,'progress: score at each practice ('+dots+' points), no XP chart');
 await shot(p,'08-progress',true);
 // Avatar
 await p.click('[data-testid=nav-profile]');await p.click('[data-testid=profile-avatar]');await p.click('[data-avtab=outfit]');
 await p.click('[data-testid=colour-topc] >> nth=1');ok(await p.getAttribute('[data-testid=colour-topc] >> nth=1','aria-pressed')=='true','colours can be picked');
 await p.click('[data-avtab=outfit]');ok(await p.locator('[data-testid=avatar-option]').count()>=6,'outfits tab lists every outfit');
 await p.click('[data-testid=avatar-option] >> nth=1');await shot(p,'10-avatar-outfits');
 ok(p.errs.length==0,'no errors '+p.errs.join('|'));
 // small phone: record button still visible
 const q=await mk(375,667);await q.click('[data-testid=start-practice]');await q.click('[data-testid=talk-research]');await q.waitForTimeout(300);
 const rb2=await q.locator('[data-testid=record-button]').boundingBox(),tb2=await q.locator('#tabs').boundingBox();
 ok(rb2.y+rb2.height<=tb2.y,'375x667: record button visible without scrolling (bottom '+Math.round(rb2.y+rb2.height)+' vs tabs '+Math.round(tb2.y)+')');
 // desktop
 const d=await b.newPage({viewport:{width:1366,height:768},deviceScaleFactor:2});await d.goto(URL);await d.waitForTimeout(500);
 ok(!(await d.textContent('aside')).includes('Studio 2a')&&await d.locator('aside .map').count()==0,'desktop: side instructions removed');await d.screenshot({path:OUT+'00-desktop.png'});
 await b.close()})();
