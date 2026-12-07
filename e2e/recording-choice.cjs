// Browser check: audio-only vs audio + video recording. Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const ph=async()=>p.locator('.phone').boundingBox();
 await p.goto(BASE);
 // audio only, research
 await p.click('[data-testid=start-practice]');await p.click('[data-testid=talk-research]');await p.waitForTimeout(400);
 ok(await p.getAttribute('[data-testid=rec-audio]','aria-pressed')=='true','audio only is the default');
 ok((await p.textContent('#screen')).includes('Audio is always recorded'),'says audio is always recorded');
 ok(await p.locator('[data-testid=camera]').count()==0,'no camera preview for audio only');
 let b1=await ph();await p.screenshot({path:OUT_DIR+'rec-audio.png',clip:{...b1,height:b1.height}});
 await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);
 ok(await p.isDisabled('[data-testid=rec-video]'),'choice is locked once recording starts');
 ok((await p.textContent('.recbar p[role=status]')).includes('Recording audio'),'status: recording audio');
 await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);
 let txt=await p.textContent('#screen');
 ok(txt.includes('Audio only')&&!txt.includes('Look up at the room'),'results: audio only, no eye-contact suggestion');
 await p.click('[data-testid=review-feedback]');await p.waitForTimeout(300);txt=await p.textContent('#screen');
 ok(!/eye contact\./i.test(txt.replace('like eye contact and gaze',''))&&txt.includes('Filler words'),'feedback page: no eye-contact note, audio notes kept');
 await p.click('[data-testid=how-we-score] >> nth=0');await p.waitForTimeout(200);
 ok(!(await p.textContent('.dialog')).includes('look up at the audience'),'how we score Delivery: no gaze measure for audio only');
 await p.click('[data-testid=how-we-score-close]');
 // video, pitch
 await p.click('[data-testid=nav-home]');await p.click('[data-testid=start-practice]');await p.click('[data-testid=talk-pitch]');await p.waitForTimeout(300);
 await p.click('[data-testid=rec-video]');
 ok(await p.locator('[data-testid=camera]').count()==1,'video shows a camera preview');
 await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);
 ok(await p.isVisible('.rec-badge')&&await p.evaluate(()=>getComputedStyle(document.querySelector('.cam')).borderTopColor)=='rgb(211, 48, 47)','recording video: red frame and REC badge');
 ok((await p.textContent('.recbar p[role=status]')).includes('Recording video and audio'),'status: recording video and audio');
 b1=await ph();await p.screenshot({path:OUT_DIR+'rec-video-live.png',clip:{...b1,height:b1.height}});
 await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);txt=await p.textContent('#screen');
 ok(txt.includes('Audio + video')&&txt.includes('Hold your gaze on the camera'),'video results keep gaze feedback');
 await p.click('[data-testid=review-feedback]');await p.waitForTimeout(300);
 ok((await p.textContent('#screen')).includes('Camera-facing gaze'),'video feedback page shows gaze');
 // demo, audio only: no Step pacing skill
 await p.click('[data-testid=nav-home]');await p.click('[data-testid=start-practice]');await p.click('[data-testid=talk-demo]');await p.click('[data-testid=rec-audio]');
 await p.click('[data-testid=record-button]');await p.waitForTimeout(1100);await p.click('[data-testid=finish-practice]');await p.waitForTimeout(1900);
 txt=await p.textContent('#screen');ok(!txt.includes('Step pacing'),'audio-only demo: no Step pacing (needs video)');
 b1=await ph();await p.screenshot({path:OUT_DIR+'results-audio.png',clip:{...b1,height:b1.height}});
 await p.click('[data-testid=review-feedback]');await p.waitForTimeout(300);txt=await p.textContent('#screen');
 ok(txt.includes('You went silent for 12 seconds')&&!txt.includes('Actions narrated'),'audio-only demo feedback uses audio wording');
 ok(errs.length==0,'no errors '+errs.join('|'));await b.close()})();
