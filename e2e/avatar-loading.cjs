// Browser check: loading circles while the 3D avatar renders, and the 2D fallback. Run all checks with `npm run e2e` (see e2e/README.md).
const BASE=process.env.URL||'http://localhost:5199/';
const OUT_DIR=require('path').join(__dirname,'screenshots')+'/';require('fs').mkdirSync(OUT_DIR,{recursive:true});
const {chromium}=require('playwright');const OUT=OUT_DIR;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const spinners=p=>p.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>i.src.startsWith('data:image/svg')).length);
 const flat=p=>p.evaluate(()=>[...document.querySelectorAll('img.avimg')].filter(i=>i.src.startsWith('data:image/png')).length);
 // 1) slow 3D code: spinners first, then pictures
 let p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/avatar3d\.js/,async r=>{await new Promise(z=>setTimeout(z,4000));r.continue()});
 await p.goto(BASE);await p.waitForTimeout(1200);
 const s0=await spinners(p);ok(s0>=2,'while the 3D code loads, '+s0+' spinners show (Home avatar + tab icon)');
 await p.screenshot({path:OUT+'spin-home.png',clip:await p.locator('.phone').boundingBox()});
 await p.click('[data-testid=nav-history]');await p.waitForTimeout(300);ok(await spinners(p)>=2,'History while loading: spinners');
 await p.waitForTimeout(12000);ok(await spinners(p)==0,'after loading on a screen that is not re-rendered, every spinner is replaced');
 await p.click('[data-testid=nav-profile]');await p.click('[data-testid=profile-avatar]');await p.waitForTimeout(8000);ok(await spinners(p)==0,'avatar editor: no spinners left once rendered');
 ok(errs.length==0,'no errors '+errs.join('|'));await p.close();
 // 2) editor opened before the 3D code arrives
 p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 await p.route(/avatar3d\.js/,async r=>{await new Promise(z=>setTimeout(z,5000));r.continue()});
 await p.goto(BASE);await p.waitForTimeout(500);await p.click('[data-testid=nav-profile]');await p.click('[data-testid=profile-avatar]');await p.waitForTimeout(500);
 ok(await p.locator('.av3d-wait .spin').count()==1,'editor stage shows a loading circle, no flat face');
 await p.screenshot({path:OUT+'spin-editor.png',clip:await p.locator('.phone').boundingBox()});await p.close();
 // 3) 3D code fails: flat faces come back
 p=await b.newPage({viewport:{width:390,height:844}});await p.route(/avatar3d\.js/,r=>r.abort());
 await p.goto(BASE);await p.waitForTimeout(2500);ok(await spinners(p)==0&&await flat(p)>=1,'if 3D fails to load, spinners turn back into flat faces');
 await p.click('[data-testid=nav-history]');await p.waitForTimeout(300);ok(await spinners(p)==0,'and later screens use flat faces, not endless spinners');
 await b.close()})();
