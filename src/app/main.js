import './app.css';
import {hooks} from '../testing/hooks.js';
import {initTestingTriggers} from '../testing/activation.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// One icon set: 24px grid, 1.75 round stroke.
const I=(d,s=18,w=1.75)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const P={right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',play:'M8 5.5v13l10-6.5z',check:'M5 12.5l4.5 4.5L19 7.5',plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
 mic:'M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5V21',
 book:'M3 5.5C5 4.5 8 4.5 12 6.5c4-2 7-2 9-1v13c-2-1-5-1-9 1-4-2-7-2-9-1zM12 6.5v13',
 horn:'M4 10v4h3l7 4V6L7 10zM17.5 9a4 4 0 0 1 0 6',
 screen:'M3 5h18v11H3zM8 20h8M12 16v4',
 lines:'M4 7h16M4 12h10M4 17h13',
 people:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 5.5a3 3 0 0 1 0 5.5M18 14c2 .6 3 2.4 3 5',
 target:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
 clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
 bubble:'M4 5h16v11H9l-5 4z',
 steps:'M4 19h5v-5h5V9h6V4',
 bell:'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
 user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-4 3-6 7-6s7 2 7 6',
 sliders:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6',
 home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
 chart:'M4 19h16M6 15l4-5 4 3 5-7',
 history:'M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4M12 8v4l3 2',
 trophy:'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8',
 // badge emblems
 spark:'M12 3v5M12 16v5M3 12h5M16 12h5M6.5 6.5l2.8 2.8M14.7 14.7l2.8 2.8M6.5 17.5l2.8-2.8M14.7 9.3l2.8-2.8',
 flame:'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5 1 1.5 2 2 3 2 0-2.5-.5-4.5 0-6.5z',
 pause:'M9 6v12M15 6v12',
 eye:'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
 trio:'M12 3.5l3.2 5.5H8.8zM6 13l3.2 5.5H2.8zM18 13l3.2 5.5h-6.4z',
 calendar:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
 mountain:'M2.5 19l6.5-11 4 6.5 3-4 5.5 8.5zM9 8l1.5-2.5L12 8',
 up:'M4 17l6-6 4 4 6-7M14 8h6v6',
 hush:'M4 5h16v11H9l-5 4zM9 8.5l6 5M15 8.5l-6 5',
 metro:'M9 3h6l3 18H6zM12 17l4-10M8 14h8',
 glasses:'M3 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0zM14 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0zM10 11.5h4',
 star:'M12 4l2.4 5 5.6.7-4.1 3.8 1 5.5-4.9-2.7L7.1 19l1-5.5L4 9.7 9.6 9z',
 info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
 shuffle:'M4 7h3c4 0 6 10 10 10h3M4 17h3c1.6 0 2.8-1.6 3.9-3.6M13.1 9.6C14.2 8.1 15.4 7 17 7h3M18 4l3 3-3 3M18 14l3 3-3 3'};
const arrow=`<span class="arrow">${I(P.right)}</span>`;

// Sample content, copied from the sketches. Each kind of talk keeps one dusty colour everywhere.
// Suggestions coach delivery first, with one note on how the talk is organised.
// Feedback that needs video (eye contact, gaze, what's on screen) carries noVideo: the text for an
// audio-only practice, or null to leave it out. Suggestions mark it with a third value, true.
const T={
 research:{name:'Research presentation',short:'Research',tone:'sage',icon:'book',blurb:'Share findings from a study, a project or a paper.',len:5,tip:'After you state a key finding, stay silent for about two seconds.',score:72,
  parts:[['Delivery',78,'mic'],['Message clarity',72,'lines'],['Audience engagement',66,'people']],
  sugg:[['Eye contact','Look up at the room after each figure, then glance back at your notes.',true],['Fillers','Swap the “um” before each result for a one-second pause.'],['Structure','Signpost as you go: “first”, “second”, “finally” before each finding.']],
  detail:[
   {items:[{t:'00:42',label:'Eye contact',text:'You looked at your notes while explaining a key finding. Try looking up after each figure.',replay:'00:42',noVideo:null},
           {t:'01:10',label:'Filler words',text:'Several “um”s before a result. Try a brief pause instead.',replay:'01:10'}]},
   {items:[{text:'Your main finding was clear. State why it is important before moving on to the next result.'}]},
   {items:[{text:'Pause after presenting evidence, to give listeners a chance to absorb it.'}]}]},
 pitch:{name:'Project pitch',short:'Pitch',tone:'rose',icon:'horn',blurb:'Persuade people to back an idea, a product or a plan.',len:5,tip:'Pause before your key takeaway.',score:81,
  parts:[['Delivery',84,'mic'],['Persuasiveness',82,'target'],['Timing and pacing',78,'clock']],
  sugg:[['Pause','Leave a full two-second pause right before the ask.'],['Eye contact','Hold your gaze on the camera for the whole ask.',true],['Voice','Keep your volume steady through the main benefit, and raise it on purpose only.']],
  detail:[
   {meta:'156 WPM (aim for 130–150 WPM) · volume range 8 dB',items:[{t:'00:35',text:'Voice volume rose by 8 dB during the main benefit. Keep measured variation.',replay:'00:35'}]},
   {meta:'Camera-facing gaze: 71% · notes/slides: 29%',metaNoVideo:'Pre-ask pause: 0.4 sec (aim for about 2 sec)',items:[{label:'The ask',text:'Camera gaze 62%; pre-ask pause 0.4 sec. Look toward the audience while making the ask, and leave a longer pause before it.',replay:'03:28',noVideo:'Pre-ask pause 0.4 sec. Leave a longer pause before the ask, and keep your voice level while you make it.'}]},
   {meta:'{actual} actual vs {target} target · problem {p1} · solution {p2} · ask {p3}',items:[{text:'Compare section times with your planned allocation.'}]}]},
 demo:{name:'Project demonstration',short:'Demo',tone:'lav',icon:'screen',blurb:'Walk people through how something works, step by step.',len:5,tip:'Narrate each action as you do it.',score:71,
  parts:[['Delivery',72,'mic'],['Demo narration and orientation',72,'bubble'],['Step pacing',68,'steps',true]],
  sugg:[['Pace','Slow to about 120 words a minute while you click through the demo.'],['Narration','Say what you are about to do before each action, so no silence runs long.'],['Structure','Group the demo into three steps and name each one as you start it.']],
  detail:[
   {meta:'175 WPM (aim for 110–120 WPM) · 5 fillers/min',items:[{t:'00:35',text:'Rate reached 190 WPM during the feature walkthrough, until 00:50. Slow your narration when demonstrating actions.',replay:'00:35'}]},
   {meta:'Actions narrated 50% of demo time.',metaNoVideo:'Longest silence: 12 seconds',items:[{t:'02:10',text:'Demo action ran silently for 12 seconds. Narrate longer actions while they run.',replay:'02:10',noVideo:'You went silent for 12 seconds. Keep narrating while longer actions run.'}]},
   {meta:'8.4 seconds average per step · range 2–21 seconds',items:[{text:'Step 4 stayed on the screen for 21 seconds.',replay:'Step 4'}]}]},
 prompt:{name:'Quick practice',short:'Quick practice',tone:'ochre',icon:'spark',blurb:'No talk ready? Get a fun topic and just start talking.',len:2,tip:'Talk for a minute or two. Shuffle for a new topic.',score:74,
  parts:[['Delivery',76,'mic'],['Flow',72,'bubble'],['Timing and pacing',70,'clock']],
  sugg:[['Fillers','Swap “um” for a short pause while you think of your next point.'],['Opening','Start with one sentence that says what you will talk about.'],['Pace','Slow down a little each time you start a new idea.']],
  detail:[
   {meta:'148 WPM (aim for 130–160 WPM) · 4 fillers/min',items:[{t:'00:20',text:'Three “um”s in a row while you looked for your next point. A short pause sounds more confident.',replay:'00:20'}]},
   {meta:'Longest pause: 3 seconds',items:[{text:'You kept going without long stops. Linking words like “another reason is” helped.'}]},
   {meta:'{actual} actual vs {target} target',items:[{text:'You finished close to your planned length.'}]}]}
};
// Topics for Quick practice, for people without a talk of their own.
const PROMPTS=['Talk about your favourite animal','Describe your perfect weekend','Teach us a hobby you love','Convince us to try your favourite food','Tell the story of a trip you remember','Explain how to make your go-to snack','What would you do with a free day tomorrow?','Describe a film you could watch again and again'];
// What each skill score is built from. Shown by "How we score this" on a session.
const HOW={
 'Delivery':['Your speaking rate in words per minute, against the range for this kind of talk','Filler words such as “um” and “uh” per minute','How much your volume varies, and whether it drops at the end of sentences',{text:'How often you look up at the audience or camera rather than at your notes',noVideo:null}],
 'Message clarity':['Whether each key point is stated plainly before its evidence','Signposting words that tell the audience where you are (“first”, “next”, “finally”)','Long or nested sentences that are hard to follow out loud'],
 'Audience engagement':['Pauses after key points, which give listeners time to absorb them',{text:'Eye contact spread across the room',noVideo:null},'Questions or direct address to the audience'],
 'Persuasiveness':[{text:'Eye contact and a level voice while you make the ask',noVideo:'A level voice while you make the ask'},'A pause before the key takeaway','Whether the benefit is said before the details'],
 'Timing and pacing':['Your total time against your planned length','Time spent in each section (problem, solution, ask)','Speaking rate across the talk'],
 'Demo narration and orientation':[{text:'Share of on-screen actions you describe while they happen',noVideo:null},'Silences longer than 5 seconds during an action','Telling viewers what they are about to see'],
 'Flow':['Pauses longer than 3 seconds','Filler words per minute','How smoothly you move from one point to the next'],
 'Step pacing':['Average time each demo step stays on screen','Steps that run much longer or shorter than the rest','A short hold after each result so viewers can see it']};
const WEEKS=['Jun 5','Jun 12','Jun 19','Jun 26'];
const LOOKS={hair:['None','Long','Short','Spiky'],glasses:['None','Round','Shades','Square'],hat:['None','Top hat','Cap','Headphones'],outfit:['Plain top','Hoodie','Blazer','Collar shirt']};
// Avatar colour choices: skin tone, hair, top, background.
const COLS={skin:['#F6DCC7','#E2B48C','#B57D56','#6F4A33'],hairc:['#2B2522','#7A4E2D','#D9A441','#B5462F'],top:['#1F3D33','#D2694A','#5E86B5','#8A79AF'],bgc:['#EFEAE0','#D7E9DF','#F7DCCF','#E2DCF2']};
const COL_NAMES={skin:'Skin',hairc:'Hair',top:'Top',bgc:'Background'};
// Levels: XP needed to reach each one, and what it unlocks.
const LEVELS=[0,100,250,450,700,1000];
const LEVEL_REWARDS=['Your profile and avatar','Glasses for your avatar','Hats for your avatar','An outfit for your avatar','The Rising Speaker badge and a profile background','App colour themes'];
const lvlOf=xp=>{let n=1;LEVELS.forEach((t,i)=>{if(xp>=t)n=i+1});const cur=LEVELS[n-1],next=LEVELS[n]??null;return {n,cur,next,pct:next?(xp-cur)/(next-cur)*100:100,toGo:next?next-xp:0}};

let sid=0;
const sess=(name,type,date,score,len,video=false)=>({id:++sid,name,type,date,score,len,video});
const S={screen:'home',name:'Eiqan Ahmed',xp:420,streak:2,reviews:3,type:null,length:5,video:0,rec:'idle',secs:0,entered:false,
  sessions:[sess('Final research talk','research','Jun 26',77,8,true),sess('App walkthrough','demo','Jun 22',76,5,true),sess('Thesis update','research','Jun 18',72,10),sess('Startup pitch v2','pitch','Jun 17',81,4,true),
   sess('Methods section','research','Jun 15',68,6),sess('Startup pitch v1','pitch','Jun 12',74,4),sess('Sprint demo','demo','Jun 9',71,5),sess('Lit review dry run','research','Jun 3',62,7)],
  cur:null,from:'history',q:'',show:{research:true,pitch:true,demo:true,prompt:true},renaming:false,bonus:false,modal:null,pending:null,leaveOK:false,
  editName:false,rem:{freq:'off',day:'Monday',time:'10:00'},avTab:'hair',hair:0,glasses:0,hat:0,outfit:0,skin:1,hairc:0,top:0,bgc:0,badgeDates:{},prompt:0,celebrate:[]};

// Badges: one challenge each, with its own emblem shape, colour and mark.
const BADGES=[
 {id:'first',name:'First words',desc:'Finish your first practice.',shape:'circle',tone:'forest',icon:'spark',have:()=>S.sessions.length,goal:1,date:'Jun 3'},
 {id:'hattrick',name:'Hat trick',desc:'Practise three days in a row.',shape:'burst',tone:'terra',icon:'flame',have:()=>S.streak,goal:3},
 {id:'trio',name:'Triple threat',desc:'Practise all three kinds of talk.',shape:'hex',tone:'lav',icon:'trio',have:()=>new Set(S.sessions.map(s=>s.type)).size,goal:3,date:'Jun 12'},
 {id:'pace',name:'Steady pace',desc:'Stay between 130 and 150 words a minute for a whole practice.',shape:'shield',tone:'sage',icon:'metro',have:()=>1,goal:1,date:'Jun 17'},
 {id:'comeback',name:'Comeback',desc:'Raise your score on one kind of talk by 10 points.',shape:'diamond',tone:'rose',icon:'up',have:()=>1,goal:1,date:'Jun 26'},
 {id:'critic',name:'Self critic',desc:'Read your detailed feedback five times.',shape:'medal',tone:'ochre',icon:'eye',have:()=>S.reviews,goal:5},
 {id:'pause',name:'The pause',desc:'Hold a two-second pause right before a key point.',shape:'circle',tone:'rose',icon:'pause',have:()=>0,goal:1},
 {id:'hush',name:'No ums',desc:'Finish a practice without a single filler word.',shape:'hex',tone:'sage',icon:'hush',have:()=>0,goal:1},
 {id:'gaze',name:'Eye to eye',desc:'Look up at the audience for 80% of a practice. Your best so far: 71%.',shape:'shield',tone:'lav',icon:'glasses',have:()=>71,goal:80,unit:'%'},
 {id:'week',name:'Week warrior',desc:'Practise seven days in a row.',shape:'burst',tone:'forest',icon:'calendar',have:()=>S.streak,goal:7},
 {id:'marathon',name:'Marathon',desc:'Finish ten practices.',shape:'diamond',tone:'ochre',icon:'mountain',have:()=>S.sessions.length,goal:10},
 {id:'rising',name:'Rising speaker',desc:'Reach Level 5.',shape:'medal',tone:'terra',icon:'star',have:()=>lvlOf(S.xp).n,goal:5}];
const won=b=>b.have()>=b.goal;
let recTimer=null,toastTimer=null,toastQ=[];

/* ---------- drawing helpers ---------- */
function badgeArt(b,size){
  const on=won(b),fill=on?`var(--${b.tone})`:'#E4DED3',ink=on?'#fff':'#9B968B',deep=on?'rgba(0,0,0,.18)':'rgba(0,0,0,.05)';
  const star=(n,R,r,cx=32,cy=32)=>Array.from({length:n*2},(_,i)=>{const a=Math.PI*i/n-Math.PI/2,rr=i%2?r:R;return (cx+rr*Math.cos(a)).toFixed(1)+','+(cy+rr*Math.sin(a)).toFixed(1)}).join(' ');
  const shape={circle:`<circle cx="32" cy="32" r="28" fill="${fill}"/><circle cx="32" cy="32" r="23" fill="none" stroke="${ink}" stroke-opacity=".35"/>`,
   hex:`<polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill="${fill}"/><polygon points="32,9 52,20.5 52,43.5 32,55 12,43.5 12,20.5" fill="none" stroke="${ink}" stroke-opacity=".35"/>`,
   shield:`<path d="M32 3l25 8v19c0 16-11 26-25 31C18 56 7 46 7 30V11z" fill="${fill}"/><path d="M32 9l19 6v15c0 12-8 20-19 24-11-4-19-12-19-24V15z" fill="none" stroke="${ink}" stroke-opacity=".35"/>`,
   diamond:`<rect x="12" y="12" width="40" height="40" rx="3" transform="rotate(45 32 32)" fill="${fill}"/><rect x="17" y="17" width="30" height="30" rx="2" transform="rotate(45 32 32)" fill="none" stroke="${ink}" stroke-opacity=".35"/>`,
   burst:`<polygon points="${star(12,30,25)}" fill="${fill}"/><circle cx="32" cy="32" r="19" fill="none" stroke="${ink}" stroke-opacity=".35"/>`,
   medal:`<path d="M21 36l-6 25 9-4 6 6 4-23zM43 36l6 25-9-4-6 6-4-23z" fill="${fill}"/><path d="M21 36l-6 25 9-4 6 6 4-23zM43 36l6 25-9-4-6 6-4-23z" fill="${deep}"/><circle cx="32" cy="27" r="23" fill="${fill}"/><circle cx="32" cy="27" r="18" fill="none" stroke="${ink}" stroke-opacity=".35"/>`}[b.shape];
  const cy=b.shape=='medal'?27:32;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${shape}<g transform="translate(${32-11} ${cy-11}) scale(.917)" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${P[b.icon]}"/></g>
   ${on?'':`<g transform="translate(44 44)"><circle cx="8" cy="8" r="9" fill="var(--surface)" stroke="var(--line)"/><g transform="translate(3 3) scale(.42)" fill="none" stroke="var(--mute)" stroke-width="3" stroke-linecap="round"><path d="${P.lock}"/></g></g>`}</svg>`;
}
function avatar(size,o){
  o=Object.assign({hair:S.hair,glasses:S.glasses,hat:S.hat,outfit:S.outfit,skin:S.skin,hairc:S.hairc,top:S.top,bgc:S.bgc},o);
  const hc=COLS.hairc[o.hairc];
  const hair=['',`<path fill="${hc}" d="M21 30c-3-13 3-20 11-20s14 7 11 20c-1-7-4-11-11-11s-10 4-11 11z"/>`,
    `<path fill="${hc}" d="M22 24c0-7 4-11 10-11s10 4 10 11c-3-4-6-5-10-5s-7 1-10 5z"/>`,
    `<path fill="${hc}" d="M22 24l1-9 4 4 2-8 3 7 3-7 2 8 4-4 1 9c-3-3-6-4-10-4s-7 1-10 4z"/>`][o.hair];
  const top=COLS.top[o.top],out=['',
    '<path class="lt" d="M24 43c1 4 4 6 8 6s7-2 8-6M29 48v5M35 48v5"/>',
    '<path fill="#fff" d="M27 42l5 10 5-10z"/><path class="lt" d="M27 42l4 16M37 42l-4 16"/>',
    '<path fill="#fff" d="M25 41l7 6-4 3zM39 41l-7 6 4 3z"/>'][o.outfit];
  const gl=['','<circle class="st" cx="28" cy="26" r="3.4"/><circle class="st" cx="36" cy="26" r="3.4"/><path class="st" d="M31.4 26h1.2"/>',
    '<circle class="ink" cx="28" cy="26" r="3.6"/><circle class="ink" cx="36" cy="26" r="3.6"/><path class="st" d="M23 25h18"/>',
    '<rect class="st" x="24.5" y="23.5" width="6" height="5"/><rect class="st" x="33.5" y="23.5" width="6" height="5"/><path class="st" d="M30.5 26h3"/>'][o.glasses];
  const hat=['','<rect class="ink" x="25" y="5" width="14" height="11"/><rect class="ink" x="19" y="15" width="26" height="3" rx="1.5"/>',
    '<path class="ink" d="M22 18c0-6 4-9 10-9s10 3 10 9z"/><rect class="ink" x="38" y="15.5" width="11" height="3" rx="1.5"/>',
    '<path class="st" d="M21 27c0-8 5-13 11-13s11 5 11 13"/><rect class="ink" x="18" y="24" width="5" height="8" rx="2"/><rect class="ink" x="41" y="24" width="5" height="8" rx="2"/>'][o.hat];
  return `<svg class="av" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle fill="${COLS.bgc[o.bgc]}" cx="32" cy="32" r="32"/>
   <path class="body" fill="${top}" d="M12 58c0-11 8-17 20-17s20 6 20 17z"/>${out}<circle class="skin" fill="${COLS.skin[o.skin]}" cx="32" cy="26" r="10"/>${hair}${gl}${hat}</svg>`;
}
const noneIcon='<svg width="48" height="48" viewBox="0 0 64 64" aria-hidden="true" class="av"><circle class="st" cx="32" cy="32" r="22"/><path class="st" d="M17 47L47 17"/></svg>';
function lineChart(vals,labels,max,ticks,label){
  const n=vals.length,last=n-1,X=i=>52+i*(n>1?246/last:0),Y=v=>112-v/max*92;
  const pts=vals.map((v,i)=>X(i)+','+Y(v)).join(' ');
  // Many points: every other x label, counted back from the newest so it always shows.
  const lab=i=>n<=5||(last-i)%2==0;
  return `<svg class="chart" viewBox="0 0 320 142" role="img" aria-label="${label}: ${vals.map((v,i)=>labels[i]+' '+v).join(', ')}">`+
   ticks.map(t=>`<line class="grid" x1="34" x2="312" y1="${Y(t)}" y2="${Y(t)}"/><text class="ax" x="28" y="${Y(t)+4}" text-anchor="end">${t}</text>`).join('')+
   `<polygon class="area" points="${X(0)},112 ${pts} ${X(last)},112"/><polyline class="ln" fill="none" points="${pts}"/>`+
   vals.map((v,i)=>`<circle class="dot${i==last?' last':''}" cx="${X(i)}" cy="${Y(v)}" r="4"/><text class="val${n>5?' sm':''}" x="${X(i)}" y="${Y(v)-11}" text-anchor="middle">${v}</text>${lab(i)?`<text class="ax" x="${X(i)}" y="132" text-anchor="middle">${labels[i]}</text>`:''}`).join('')+`</svg>`;
}
function barChart(vals){
  const X=i=>52+i*82,H=v=>v/3*78;
  return `<svg class="chart" viewBox="0 0 320 132" role="img" aria-label="Practices each week: ${vals.map((v,i)=>WEEKS[i]+' '+v).join(', ')}"><line class="grid" x1="20" x2="312" y1="102" y2="102"/>`+
   vals.map((v,i)=>`<rect class="bar${i==3?' last':''}" x="${X(i)-14}" y="${102-H(v)}" width="28" height="${H(v)}"/><text class="val" x="${X(i)}" y="${94-H(v)}" text-anchor="middle">${v}</text><text class="ax" x="${X(i)}" y="122" text-anchor="middle">${WEEKS[i]}</text>`).join('')+`</svg>`;
}
const line=p=>`<div class="line"><i style="width:${Math.min(100,p)}%"></i></div>`;
const score=v=>`<span class="num">${v}<small>/100</small></span>`;
const back=(to,label)=>`<button class="link back" data-go="${to}">${I(P.left,18)}${label}</button>`;
const head=(eyebrow,title,sub)=>`<div class="head">${eyebrow?`<span class="eyebrow">${eyebrow}</span>`:''}<h1>${title}</h1>${sub?`<p class="sub">${sub}</p>`:''}</div>`;
// A row: a dusty tile with a white line icon, a serif title and a sans subtitle.
const nrow=({tone,icon,title,sub='',extra='',right='',attr})=>{const tag=attr?'button':'div';
  return `<${tag} class="nrow" ${attr||''}><span class="tile" style="--tone:var(--${tone||'forest'})">${I(P[icon],20)}</span>
   <span class="t"><b>${title}</b>${sub?`<span class="small">${sub}</span>`:''}${extra}</span><span class="r">${right}${attr?arrow:''}</span></${tag}>`};
const seg=(attr,cur,opts,label)=>`<div class="seg" role="group" aria-label="${label}">${opts.map(([v,l])=>`<button data-${attr}="${v}" aria-pressed="${cur==v}">${l}</button>`).join('')}</div>`;
const field=(label,control)=>`<div class="field"><span class="eyebrow">${label}</span>${control}</div>`;
const clock=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const mss=sec=>Math.floor(sec/60)+':'+String(Math.round(sec%60)).padStart(2,'0');
// Sample timing that fits the planned length: about 84% of it, split problem / solution / ask.
const timing=(text,len)=>{const a=len*60*.84;return text.replace('{target}',len+':00').replace('{actual}',mss(a)).replace('{p1}',mss(a*.16)).replace('{p2}',mss(a*.55)).replace('{p3}',mss(a*.29))};
const fmtTime=v=>{const[h,m]=(v||'10:00').split(':').map(Number);return (h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+' '+(h<12?'AM':'PM')};
const remWhen=()=>{const r=S.rem;return r.freq=='hourly'?'Every hour':(r.freq=='daily'?'Daily':r.day)+' at '+fmtTime(r.time)};
// A session's skill scores follow its overall score.
// [name, score, icon, index into detail]; skills that need video are left out of audio-only sessions.
const partsOf=s=>{const t=T[s.type],d=s.score-t.score;return t.parts.map(([n,v,ic,vid],i)=>[n,Math.max(0,Math.min(100,v+d)),ic,i,vid]).filter(p=>s.video||!p[4])};
// Feedback text for this session: video sessions get it all; audio-only ones get noVideo where set (null hides it).
const fb=(s,text,noVideo)=>s.video||noVideo===undefined?text:noVideo;
const recLabel=s=>s.video?'Audio + video':'Audio only';
const audioNote=s=>s.video?'':`<p class="proto-note" role="note"><b>Audio only:</b> feedback that needs video, like eye contact and gaze, isn't included for this practice.</p>`;
const suggList=(t,s)=>`<ul class="sugg">${t.sugg.filter(x=>s.video||!x[2]).map(([k,v])=>`<li><span class="k">${k}</span><span>${v}</span></li>`).join('')}</ul>`;
const titleRow=s=>S.renaming?`<div class="rename"><input class="text-in" id="renameIn" aria-label="Session name" value="${esc(s.name)}" maxlength="40"><button class="btn primary" data-act="saveRename">Save</button></div>`
  :`<div class="titlerow"><h1>${esc(s.name)}</h1><button class="link" data-act="rename">Rename</button></div>`;
const xpBlock=()=>{const L=lvlOf(S.xp);return `<div class="xp"><div class="rowb"><span class="lvl"><span class="eyebrow">Level</span><span class="num">${L.n}</span></span><span class="small">${S.xp}${L.next?' / '+L.next:''} XP</span></div>
  <div class="xpbar" role="progressbar" aria-label="Experience points toward the next level" aria-valuemin="${L.cur}" aria-valuemax="${L.next||S.xp}" aria-valuenow="${S.xp}"><i style="width:${L.pct}%"></i></div>
  <p class="small">${L.next?`${L.toGo} XP to Level ${L.n+1}: ${LEVEL_REWARDS[L.n].charAt(0).toLowerCase()+LEVEL_REWARDS[L.n].slice(1)}.`:'Top level reached.'}</p></div>`};
const WAVE=[10,22,8,30,18,44,26,36,14,40,20,34,12,46,24,38,16,42,22,30,10,36,18,44,14,28,20,40,12,32,8,24,14,30,10,22];

/* ---------- practice history: search and type filters ---------- */
const visible=()=>{const q=S.q.trim().toLowerCase();return S.sessions.filter(s=>S.show[s.type]&&(!q||(s.name+' '+T[s.type].name+' '+s.date).toLowerCase().includes(q)))};
const histRows=()=>{const v=visible();return v.length?`<div class="rows">${v.map(s=>nrow({tone:T[s.type].tone,icon:T[s.type].icon,title:esc(s.name),sub:`${T[s.type].name} · ${s.date}`,right:score(s.score),attr:`data-open="${s.id}" data-testid="history-session"`})).join('')}</div>`
  :`<p class="empty">No sessions match. Try another word, or tick more types.</p>`};
const filtered=()=>!!S.q.trim()||Object.values(S.show).includes(false);
const histCount=()=>`Showing ${visible().length} of ${S.sessions.length}`;
function refreshHistory(){$('histList').innerHTML=histRows();$('histCount').textContent=histCount();$('histClear').hidden=!filtered();
  document.querySelectorAll('[data-act=toggleType]').forEach(b=>b.setAttribute('aria-pressed',S.show[b.dataset.type]))}

/* ---------- screens ---------- */
const screens={
 home(){
  const first=!S.entered;S.entered=true;
  return `<div class="hero">
    <div class="head"><span class="eyebrow${first?' fade':''}">Welcome back</span>
     <h1>${first?'<span class="rise"><span>Ready to</span></span><span class="rise"><span>rehearse?</span></span>':'Ready to rehearse?'}</h1></div>
    <div class="stat${first?' fade':''}"><span class="num big">${S.streak}</span><span class="small">day streak</span></div></div>
   <p class="about${first?' fade':''}">PrepTalk helps you rehearse a talk out loud and shows you what to improve: your pace, filler words, pauses and more.</p>
   <div class="${first?'fade':''}">${xpBlock()}</div>
   <button class="btn primary" data-go="choose" data-testid="start-practice">${I(P.mic)}Start practice</button>
   <section class="sec"><div class="rowb"><h2 class="eyebrow">Weekly average score</h2><span class="small">Past month</span></div>${lineChart([62,68,65,77],WEEKS,100,[0,50,100],'Weekly average score')}</section>
   <div class="rows">${nrow({icon:'history',title:'Practice history',sub:`${S.sessions.length} sessions`,attr:'data-go="history"'})}${nrow({icon:'trophy',title:'Achievements',sub:`${BADGES.filter(won).length} of ${BADGES.length} badges`,attr:'data-go="achievements"'})}</div>`;
 },
 history(){
  return head(`${S.sessions.length} sessions`,'Practice history')+
  `<div class="filters"><label class="search">${I(P.search)}<input id="histQ" type="search" placeholder="Search sessions" value="${esc(S.q)}" aria-label="Search sessions"></label>
   <div class="chips" role="group" aria-label="Filter by type">${Object.entries(T).map(([k,t])=>`<button data-act="toggleType" data-type="${k}" data-testid="filter-${k}" aria-pressed="${S.show[k]}"><span class="sw" style="--tone:var(--${t.tone})"></span>${t.short}</button>`).join('')}</div>
   <div class="rowb"><p class="small" id="histCount" role="status">${histCount()}</p><button class="link" id="histClear" data-act="clearFilters" ${filtered()?'':'hidden'}>Clear filters</button></div></div>
  <div id="histList">${histRows()}</div>`;
 },
 // One page per session: the score, every skill with its notes, and what to work on.
 session(){
  const s=S.cur,t=T[s.type],parts=partsOf(s);
  return back(S.from,S.from=='results'?'Results':'Practice history')+
  `<div class="head"><span class="eyebrow">${t.name} · ${s.date} · ${recLabel(s)}</span>${titleRow(s)}</div>
  <div class="hero" style="grid-template-columns:auto minmax(0,1fr)"><span class="num" style="font-size:88px;letter-spacing:-.03em">${s.score}</span><p class="small" style="padding-bottom:10px">out of 100, across all skill areas</p></div>`+audioNote(s)+`<p class="small hint">${I(P.info,15)} Tap the info icon next to a skill to see how it's scored.</p>`+
  parts.map(([n,v,ic,i])=>{const d=t.detail[i],meta=fb(s,d.meta,d.metaNoVideo),items=d.items.map(it=>({...it,text:fb(s,it.text,it.noVideo)})).filter(it=>it.text);return `<section class="sec" id="sec-${i}"><div class="rows">${nrow({tone:t.tone,icon:ic,title:`${n}<button class="info" data-act="howScore" data-skill="${n}" data-testid="how-we-score" aria-label="How we score ${n}">${I(P.info,18)}</button>`,extra:line(v),right:score(v)})}</div>
   ${meta?`<p class="small meta">${timing(meta,s.len)}</p>`:''}
   <div class="notes">${items.map(it=>`<div class="note">${it.t?`<span class="tc">${it.t}</span>`:''}<p>${it.label?`<b>${it.label}.</b> `:''}${it.text}</p>${it.replay?`<button class="replay" data-act="replay" data-at="${it.replay}" data-testid="replay-${it.replay.replace(/\W+/g,'')}">${I(P.play,14)}Replay my recording</button>`:''}</div>`).join('')}</div></section>`}).join('')+
  `<section class="sec"><h2 class="eyebrow">What to work on next</h2>${suggList(t,s)}</section>
  <button class="btn primary" data-act="again">Practise this talk again</button>`;
 },
 choose(){
  return back('home','Home')+head('Step 1 of 3','What are you practising?','Feedback is tailored to the kind of talk.')+
  `<div class="rows">${Object.entries(T).map(([k,t])=>nrow({tone:t.tone,icon:t.icon,title:t.name,sub:t.blurb,attr:`data-act="pickType" data-type="${k}" data-testid="talk-${k}"`})).join('')}</div>`;
 },
 practice(){
  const t=T[S.type],r=S.rec,started=r!='idle'||S.secs>0;
  const what=S.video?'video and audio':'audio';
  const say={idle:`Tap to start. PrepTalk will record ${what}.`,on:`Recording ${what}. Tap to pause.`,paused:'Paused. Tap to resume.',review:'Reviewing your practice…'}[r];
  return back('choose','Choose a talk')+head('Step 2 of 3',t.name,t.tip)+
  (S.type=='prompt'?`<div class="prompt-card"><span class="small">Your topic</span><p id="promptText">${PROMPTS[S.prompt]}</p><button class="link" data-act="shuffle" data-testid="shuffle-prompt" ${started?'disabled':''}>${I(P.shuffle,16)}Shuffle</button></div>`:'')+
  `<div class="setup">`+field('Planned length',`<div class="stepper"><button data-act="lenStep" data-d="-1" aria-label="One minute less">${I(P.minus)}</button>
    <label for="lenIn"><input id="lenIn" data-testid="planned-length" type="number" inputmode="numeric" min="1" max="120" step="1" value="${S.length}"><span class="small">min</span></label>
    <button data-act="lenStep" data-d="1" aria-label="One minute more">${I(P.plus)}</button></div>`)+
  field('Recording',`<div class="seg" role="group" aria-label="Recording">${[[0,'Audio only'],[1,'Audio + video']].map(([v,l])=>`<button data-set="video:${v}" data-testid="rec-${v?'video':'audio'}" aria-pressed="${S.video==v}" ${started?'disabled':''}>${l}</button>`).join('')}</div>
    <p class="small">${I(P.mic,14)} Audio is always recorded. ${S.video?'Video adds eye contact and gaze feedback.':'Add video for eye contact and gaze feedback.'}</p>`)+`</div>
  <div class="recorder">${S.video?`<div class="cam${r=='on'?' live':''}" data-testid="camera">${I(P.user,56,1.25)}${r=='on'?'<span class="rec-badge"><i></i>REC · video</span>':`<span class="cam-label">Camera ${r=='paused'?'paused':'preview'}</span>`}</div>`:''}<div class="wave${r=='on'?' on':''}" id="wave">${WAVE.map(h=>`<i style="height:${h}px"></i>`).join('')}</div></div>
  <div class="recbar"><div class="timer" id="timer">${clock(S.secs)}</div>
   ${r=='review'?'<div class="busy"><i></i></div>':`<button class="recbtn ${r}" data-act="rec" data-testid="record-button" aria-label="${r=='on'?'Pause recording':r=='paused'?'Resume recording':'Start recording'}"><i></i></button>`}
   <button class="btn finish" data-act="finish" data-testid="finish-practice" ${started&&r!='review'?'':'disabled'}>Finish</button>
   <p class="small center" role="status">${say}</p></div>
  <p class="proto-note" role="note"><b>Prototype:</b> nothing is recorded or saved. You don't need to present out loud; just tap through.</p>`;
 },
 results(){
  const s=S.cur,t=T[s.type];
  return `<div class="head"><span class="eyebrow">Step 3 of 3 · ${t.name} · ${recLabel(s)}</span>${titleRow(s)}</div>
  <div class="hero" style="grid-template-columns:auto minmax(0,1fr);align-items:end"><span class="num" style="font-size:96px;letter-spacing:-.03em">${s.score}</span>
    <p class="small" style="padding-bottom:10px">out of 100, across all skill areas</p></div>${S.celebrate.map((c,i)=>`<div class="celebrate" role="status" data-testid="celebrate">${c.art}<div><b>${c.title}</b><p>${c.text}</p></div><div class="row">${c.go?`<button class="btn small-btn light" data-act="celebrated" data-i="${i}" data-go2="${c.go}" data-testid="celebrate-go">${c.goLabel}</button>`:''}<button class="btn small-btn" data-act="celebrated" data-i="${i}" data-testid="celebrate-ok">Nice!</button></div></div>`).join('')}${audioNote(s)}
  <section class="sec"><h2 class="eyebrow">Score by skill</h2><div class="rows">${partsOf(s).map(([n,v,ic,i])=>nrow({tone:t.tone,icon:ic,title:n,extra:line(v),right:score(v),attr:`data-act="review" data-sec="${i}"`})).join('')}</div></section>
  <section class="sec"><h2 class="eyebrow">What to work on next</h2>${suggList(t,s)}</section>
  <div class="stack"><button class="btn primary" data-act="review" data-testid="review-feedback">Review feedback</button><button class="btn" data-go="home">Done</button></div>`;
 },
 progress(){
  return head('Past month','Your progress')+
  `<div class="hero" style="grid-template-columns:1fr 1fr;align-items:start">
    <div class="head" style="gap:6px"><span class="num big">${S.sessions.length}</span><span class="small">practices so far</span></div>
    <div class="stat"><span class="num big">${S.streak}</span><span class="small">day streak</span></div></div>
  <section class="sec"><div class="rowb"><h2 class="eyebrow">Score at each practice</h2><span class="small">Out of 100</span></div>${(()=>{const ss=[...S.sessions].reverse();return lineChart(ss.map(s=>s.score),ss.map(s=>s.date),100,[0,50,100],'Score at each practice')})()}</section>
  <section class="sec rule"><h2 class="eyebrow">Change by skill this month</h2><div>${[['Delivery',6],['Message clarity',4],['Persuasiveness',5],['Timing and pacing',3],['Audience engagement',2]].map(([n,d])=>`<div class="kv"><span>${n}</span><span class="up">${I(P.up,16)}+${d}</span></div>`).join('')}</div></section>
  <section class="sec rule"><h2 class="eyebrow">Practices each week</h2>${barChart([1,2,3,2])}</section>`;
 },
 achievements(){
  const L=lvlOf(S.xp),got=BADGES.filter(won).length;
  return head(`Level ${L.n} · ${got} of ${BADGES.length} badges`,'Achievements')+xpBlock()+
  `<section class="sec rule"><div class="rowb"><h2 class="eyebrow">Badges</h2><span class="small">Tap a badge to see its challenge</span></div>
   <div class="badges">${BADGES.map(b=>{const on=won(b);return `<button class="badge" data-badge="${b.id}" data-testid="badge-${b.id}" aria-label="${b.name}, ${on?'unlocked':'locked'}">${badgeArt(b,68)}<b>${b.name}</b>${on?`<span class="small">Unlocked</span>`:`<span class="small">${Math.min(b.have(),b.goal)}${b.unit||''} of ${b.goal}${b.unit||''}</span>${line(b.have()/b.goal*100)}`}</button>`}).join('')}</div></section>
  <section class="sec rule"><h2 class="eyebrow">Level rewards</h2><div style="border-top:1px solid var(--line)">${LEVELS.map((x,i)=>{const n=i+1,ok=L.n>=n;
   return `<div class="prow"><span><span class="eyebrow" style="color:${ok?'var(--terra-text)':'var(--mute)'}">Level ${n} · ${x} XP</span><br><b>${LEVEL_REWARDS[i]}</b></span>
    <span class="small" style="display:flex;align-items:center;gap:6px;color:${ok?'var(--forest)':'var(--mute)'}">${ok?I(P.check,16)+'<b style="font:600 13px var(--sans);color:var(--forest)">Unlocked</b>':I(P.lock,16)+`${x-S.xp} XP to go`}</span></div>`}).join('')}</div></section>
  <section class="sec"><h2 class="eyebrow">How to earn XP</h2><div>${[['Finish a practice','+50'],['Review your feedback','+20'],['Keep your streak, each day','+10']].map(([a,b])=>`<div class="kv"><span>${a}</span><span class="num">${b}</span></div>`).join('')}</div></section>`;
 },
 profile(){
  const acc=[S.glasses&&LOOKS.glasses[S.glasses]+' glasses',S.hat&&LOOKS.hat[S.hat]].filter(Boolean).join(', ')||'None';
  return head('Account','Your profile')+
  `<div class="who"><button class="avbtn" data-go="avatar" data-testid="profile-avatar" aria-label="Change avatar">${avatar(76)}</button><span class="t">${S.editName
    ?`<span style="display:flex;gap:8px"><input class="text-in" style="flex:1" id="nameInput" aria-label="Your name" value="${esc(S.name)}" maxlength="30"><button class="btn primary" style="width:auto" data-act="saveName">Save</button></span>`
    :`<span class="name">${esc(S.name)}</span><span class="small">Level ${lvlOf(S.xp).n} · ${S.xp} XP</span><button class="link edit-name" data-act="editName">Edit name</button>`}</span></div>
  <div class="rows">${nrow({icon:'trophy',title:'Achievements',sub:`${BADGES.filter(won).length} of ${BADGES.length} badges · Level ${lvlOf(S.xp).n}`,attr:'data-go="achievements"'})}
   ${nrow({icon:'user',title:'Avatar',sub:`Hair: ${LOOKS.hair[S.hair]} · Accessory: ${acc}`,attr:'data-go="avatar"'})}
   ${nrow({icon:'bell',title:'Practice reminders',sub:S.rem.freq=='off'?'Off':'On · '+remWhen(),attr:'data-go="reminders"'})}
   ${nrow({icon:'sliders',title:'Account',sub:'Edit name and profile details',attr:'data-act="editName"'})}</div>`;
 },
 // Everything on these two screens applies as you tap, so there is nothing to save or back out of.
 reminders(){
  const r=S.rem;
  return back('profile','Profile')+head('Habit','Practice reminders',r.freq=='off'?'Reminders are off.':'You will be reminded '+(r.freq=='hourly'?'every hour':(r.freq=='daily'?'every day':'every '+r.day)+' at '+fmtTime(r.time))+'.')+
  field('How often',seg('rem','freq:'+r.freq,[['off','Off'],['hourly','Hourly'],['daily','Daily'],['weekly','Weekly']].map(([v,l])=>['freq:'+v,l]),'How often'))+
  (r.freq=='weekly'?field('Day',seg('rem','day:'+r.day,['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d=>['day:'+d,d.slice(0,3)]),'Day')):'')+
  (r.freq=='daily'||r.freq=='weekly'?`<label class="field" for="remTime"><span class="eyebrow">Time</span><input class="text-in" id="remTime" type="time" value="${r.time}"></label>`:'');
 },
 avatar(){
  const k=S.avTab,L=lvlOf(S.xp).n,need={hair:1,glasses:2,hat:3,outfit:4,colours:1}[k];
  return back('profile','Profile')+head('Unlocked with levels','Your avatar')+
  `<div class="avstage">${avatar(132)}</div>`+
  seg('avtab',k,[['colours','Colours'],['hair','Hair'],['glasses','Glasses'],['hat','Hats'],['outfit','Outfits']],'What to change')+
  (L<need?'':k=='colours'?`<div class="swatches">${Object.keys(COLS).map(c=>`<div class="swrow"><span class="small">${COL_NAMES[c]}</span><div>${COLS[c].map((v,i)=>`<button data-set="${c}:${i}" data-testid="colour-${c}" aria-pressed="${S[c]==i}" aria-label="${COL_NAMES[c]} colour ${i+1}" style="--c:${v}"></button>`).join('')}</div></div>`).join('')}</div>`
   :`<div class="opts">${[0,1,2,3].map(i=>`<button data-set="${k}:${i}" data-testid="avatar-option" aria-pressed="${S[k]==i}">${i||k=='outfit'?avatar(48,{hair:0,glasses:0,hat:0,outfit:0,[k]:i}):noneIcon}${LOOKS[k][i]}</button>`).join('')}</div>`)+
  (L>=need?''
   :`<p class="empty">${I(P.lock,16)} Reach Level ${need} to unlock these.</p>`);
 }
};

/* ---------- dialogs ---------- */
const dialogs={
 discard:()=>`<h2 id="dlgT">Discard this session?</h2><p>Are you sure you want to discard this session? Your recording so far will be lost.</p>
  <div class="stack"><button class="btn danger" data-act="discard" data-testid="discard-session">Discard session</button><button class="btn" data-act="closeModal" data-testid="keep-practising">Keep practising</button></div>`,
 howScore:skill=>`<span class="eyebrow">How we score this</span><h2 id="dlgT">${skill}</h2><p>Your score out of 100 comes from:</p>
  <ul class="sugg">${HOW[skill].map(x=>typeof x=='string'?x:fb(S.cur||{video:true},x.text,x.noVideo)).filter(Boolean).map(x=>`<li style="grid-template-columns:1fr"><span>${x}</span></li>`).join('')}</ul>
  <p class="small">Each measure is compared with what works for this kind of talk, then combined into one score.</p>
  <button class="btn" data-act="closeModal" data-testid="how-we-score-close">Close</button>`,
 badge:id=>{const b=BADGES.find(x=>x.id==id),on=won(b);
  return `<div class="bigbadge">${badgeArt(b,112)}</div><span class="eyebrow center">${on?'Unlocked'+(S.badgeDates[b.id]||b.date?' · '+(S.badgeDates[b.id]||b.date):''):'Locked'}</span><h2 id="dlgT" class="center">${b.name}</h2><p class="center">${b.desc}</p>
   ${on?'':`<div class="xp"><div class="xpbar"><i style="width:${Math.min(100,b.have()/b.goal*100)}%"></i></div><p class="small center">${Math.min(b.have(),b.goal)}${b.unit||''} of ${b.goal}${b.unit||''}</p></div>`}
   <button class="btn" data-act="closeModal">Close</button>`}
};

/* ---------- engine ---------- */
const TAB_OF={history:'history',session:'history',progress:'progress',achievements:'achievements',profile:'profile',reminders:'profile',avatar:'profile'};
const TABS={home:['Home','home'],history:['History','history'],progress:['Progress','chart'],achievements:['Achievements','trophy'],profile:['Profile','user']};
function render(){
  $('screen').innerHTML=screens[S.screen]();
  const cur=TAB_OF[S.screen]||'home',tabs=$('tabs'),keys=Object.keys(TABS);
  if(!tabs.firstChild)tabs.innerHTML='<span class="ind" aria-hidden="true"></span>'+keys.map(k=>`<button data-go="${k}" data-testid="nav-${k}">${I(P[TABS[k][1]],22)}${TABS[k][0]}</button>`).join('');
  tabs.querySelectorAll('button').forEach((b,i)=>keys[i]==cur?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  tabs.querySelector('.ind').style.transform=`translateX(${keys.indexOf(cur)*100}%)`;
  renderModal();
  const f=$('nameInput')||$('renameIn'); if(f){f.focus();f.select()}
}
function renderModal(){
  const m=S.modal;$('modal').innerHTML=m?`<div class="scrim" data-act="scrim"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlgT">${dialogs[m.kind](m.id)}</div></div>`:'';
  if(m)$('modal').querySelector('.dialog button').focus();
}
function stopRec(){clearInterval(recTimer);recTimer=null}
function go(screen){
  // Leaving the recorder asks first, unless the practice was just finished.
  if(S.screen=='practice'&&screen!='practice'&&!S.leaveOK&&S.rec!='review'){S.pending=screen;S.modal={kind:'discard'};renderModal();return}
  if(S.celebrate.length&&S.screen=='results'&&screen!='results'){S.celebrate.forEach(c=>hooks.event('points_notification_dismissed',{detail:c.title+' (left screen)'}));S.celebrate=[]}
  const from=S.screen;hideToast();stopRec();S.leaveOK=false;S.rec='idle';S.screen=screen;S.editName=false;S.renaming=false;S.modal=null;render();
  if(from!==screen)hooks.nav(from,screen);
  const el=$('screen');el.scrollTop=0;el.classList.remove('enter');el.offsetWidth;el.classList.add('enter');
}
// A toast is {msg, reward}: reward toasts (level reached, badge unlocked) are logged in testing mode.
function toast(msg,reward=false){toastQ.push({msg,reward});if(toastQ.length==1)showToast()}
function showToast(){const t=$('toast');if(!toastQ.length){t.hidden=true;return}const q=toastQ[0];t.textContent=q.msg;t.hidden=true;t.offsetWidth;t.hidden=false;
  if(q.reward)hooks.event('points_notification_shown',{detail:q.msg});
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{const done=toastQ.shift();if(done&&done.reward)hooks.event('points_notification_dismissed',{detail:done.msg+' (timed out)'});showToast()},3000)}
function hideToast(){clearTimeout(toastTimer);const q=toastQ[0];if(q&&q.reward&&!$('toast').hidden)hooks.event('points_notification_dismissed',{detail:q.msg+' (left screen)'});toastQ=[];$('toast').hidden=true}
function startPractice(type){S.type=type;S.length=T[type].len;S.rec='idle';S.secs=0;S.leaveOK=true;go('practice')}
// Snapshot what is unlocked, apply a change, then announce any new level or badge.
// into: a list to fill with celebration cards (the results page); otherwise a toast each.
function reward(change,into){
  const lv=lvlOf(S.xp).n,had=new Set(BADGES.filter(won).map(b=>b.id));change();
  const now=lvlOf(S.xp).n,star=`<span class="cel-star">${I(P.star,30,1.6)}</span>`;
  if(now>lv)into?into.push({title:`Level ${now} reached!`,text:`You unlocked ${LEVEL_REWARDS[now-1].charAt(0).toLowerCase()+LEVEL_REWARDS[now-1].slice(1)}.`,art:star,...(now==4?{go:'avatar',goLabel:'Try it on'}:{})})
    :toast(`Level ${now} reached · ${LEVEL_REWARDS[now-1]} unlocked`,true);
  BADGES.filter(b=>won(b)&&!had.has(b.id)).forEach(b=>{S.badgeDates[b.id]='Today';into?into.push({title:'Badge unlocked: '+b.name,text:b.desc,art:badgeArt(b,52)}):toast('Badge unlocked: '+b.name,true)});
}
function tick(){ // pretend recording: bars move, clock runs. No microphone involved.
  let n=0;recTimer=setInterval(()=>{
    const w=$('wave');if(!w)return stopRec();
    for(const b of w.children)b.style.height=(6+Math.random()*48)+'px';
    if(++n%8==0){S.secs++;$('timer').textContent=clock(S.secs)}
  },125);
}
const setLen=v=>{v=Math.round(+v);S.length=Math.min(120,Math.max(1,isFinite(v)&&v?v:S.length));const i=$('lenIn');if(i)i.value=S.length};
const acts={
 pickType(el){startPractice(el.dataset.type)},
 shuffle(){S.prompt=(S.prompt+1+Math.floor(Math.random()*(PROMPTS.length-1)))%PROMPTS.length;$('promptText').textContent=PROMPTS[S.prompt]},
 toggleType(el){S.show[el.dataset.type]=!S.show[el.dataset.type];refreshHistory()},
 celebrated(el){const [c]=S.celebrate.splice(+el.dataset.i,1);hooks.event('points_notification_dismissed',{detail:c.title+' (closed)'});   // closes only this card
  if(el.dataset.go2){S.avTab='outfit';go(el.dataset.go2)}else{const sc=$('screen'),y=sc.scrollTop;render();sc.scrollTop=y}},
 lenStep(el){setLen(S.length+ +el.dataset.d)},
 rec(){if(S.rec=='on'){stopRec();S.rec='paused';render();hooks.event('record_pause')}else{const ev=S.rec=='paused'?'record_resume':'record_start';S.rec='on';render();tick();hooks.event(ev,{detail:S.video?'audio + video':'audio only'})}},
 finish(){
  stopRec();S.rec='review';render();hooks.event('record_finish',{detail:`${S.secs}s recorded`});
  setTimeout(()=>{if(S.rec!='review'||S.screen!='practice')return;
   const t=T[S.type],s=sess(S.type=='prompt'?PROMPTS[S.prompt]:`${t.name} practice`,S.type,'Today',t.score,S.length,!!S.video);
   S.cur=s;S.bonus=true;S.leaveOK=true;S.celebrate=[];
   reward(()=>{S.sessions.unshift(s);S.xp+=60;S.streak+=1},S.celebrate);   // +50 for the practice, +10 for the streak day
   go('results');S.celebrate.forEach(c=>hooks.event('points_notification_shown',{detail:c.title}));
  },1500);
 },
 review(el){S.from='results';go('session');if(S.bonus){S.bonus=false;reward(()=>{S.xp+=20;S.reviews+=1})}
  const sec=el?.dataset.sec&&$('sec-'+el.dataset.sec),sc=$('screen');   // a skill row opens the feedback at that skill
  if(sec)sc.scrollTop+=sec.getBoundingClientRect().top-sc.getBoundingClientRect().top-8},
 again(){startPractice(S.cur.type)},
 rename(){S.renaming=true;render()},
 saveRename(){const v=$('renameIn').value.trim();if(v)S.cur.name=v;S.renaming=false;render();toast('Session renamed')},
 clearFilters(){S.q='';Object.keys(S.show).forEach(k=>S.show[k]=true);render()},
 replay(el){if(el.classList.contains('playing'))return;const label=el.innerHTML;el.classList.add('playing');el.textContent='Playing from '+el.dataset.at+'…';
  if(S.cur?.video){const c=document.createElement('div');c.className='clip';c.dataset.testid='replay-clip';c.innerHTML=`${I(P.user,44,1.25)}<span class="clip-t">${I(P.play,12)} ${el.dataset.at}</span><span class="clip-note">Sample clip</span><i></i>`;el.after(c);setTimeout(()=>c.remove(),3000)}
  setTimeout(()=>{el.classList.remove('playing');el.innerHTML=label},3000)},
 editName(){if(S.screen!='profile')go('profile');S.editName=true;render()},
 saveName(){const v=$('nameInput').value.trim();if(v)S.name=v;S.editName=false;render()},
 discard(){hooks.event('record_cancel',{detail:`${S.secs}s recorded`});S.leaveOK=true;S.modal=null;go(S.pending||'choose')},
 howScore(el){S.modal={kind:'howScore',id:el.dataset.skill};renderModal()},
 closeModal(){S.modal=null;renderModal()},
 scrim(){if(S.modal)acts.closeModal()}
};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-go],[data-act],[data-open],[data-badge],[data-set],[data-rem],[data-avtab]');
  if(!el||el.disabled)return;
  if(el.dataset.act=='scrim'&&e.target!==el)return;
  if(el.classList.contains('back'))hooks.event('back',{detail:'in-app back to '+el.dataset.go});
  if(el.dataset.go)go(el.dataset.go);
  else if(el.dataset.act)acts[el.dataset.act](el);
  else if(el.dataset.open){S.cur=S.sessions.find(s=>s.id==el.dataset.open);S.from='history';go('session')}
  else if(el.dataset.badge){S.modal={kind:'badge',id:el.dataset.badge};renderModal()}
  else if(el.dataset.set){const[k,v]=el.dataset.set.split(':');S[k]=+v;render()}
  else if(el.dataset.rem){const[k,v]=el.dataset.rem.split(':');S.rem[k]=v;render()}
  else if(el.dataset.avtab){S.avTab=el.dataset.avtab;render()}
});
document.addEventListener('input',e=>{if(e.target.id=='histQ'){S.q=e.target.value;refreshHistory()}});
document.addEventListener('change',e=>{
  if(e.target.id=='lenIn')setLen(e.target.value);
  else if(e.target.id=='remTime'&&e.target.value){S.rem.time=e.target.value;render();$('remTime').focus()}
});
document.addEventListener('keydown',e=>{
  if(e.key=='Escape'&&S.modal){acts.closeModal();return}
  if(e.key=='Escape'&&S.renaming){S.renaming=false;render();return}
  if(e.key!='Enter')return;
  if(e.target.id=='nameInput')acts.saveName();
  else if(e.target.id=='renameIn')acts.saveRename();
  else if(e.target.id=='lenIn'){setLen(e.target.value);e.target.blur()}
});
hooks.goHome=()=>{S.leaveOK=true;S.modal=null;go('home')};
hooks.state=()=>({screen:S.screen,type:S.type,length:S.length,rec:S.rec,modal:S.modal&&S.modal.kind});
render();
initTestingTriggers();
