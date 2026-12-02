import './app.css';
import {hooks} from '../testing/hooks.js';
import {initTestingTriggers} from '../testing/activation.js';
import {HEADS,BOLD_HEADS,CLOTH,HAIRC,OPTS} from './avatar/catalog.js';
import {faceSwatch,featureSwatch} from './avatar/face2d.js';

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
   {items:[{t:'00:15',good:1,label:'Strong opening',text:'You stated your research question in your first sentence. Listeners know what to listen for, so keep opening this way.',replay:'00:15'},{t:'00:42',label:'Eye contact',text:'You looked at your notes while explaining a key finding. Try looking up after each figure.',replay:'00:42',noVideo:null},
           {t:'01:10',label:'Filler words',text:'Several “um”s before a result. Try a brief pause instead.',replay:'01:10'}]},
   {items:[{good:1,label:'Clear takeaway',text:'You repeated your main finding at the end. Saying the key point twice helps people remember it.'},{text:'Your main finding was clear. State why it is important before moving on to the next result.'}]},
   {items:[{t:'02:30',good:1,label:'Question to the room',text:'You asked the audience a question before your second result. Questions like this keep people listening.',replay:'02:30'},{text:'Pause after presenting evidence, to give listeners a chance to absorb it.'}]}]},
 pitch:{name:'Project pitch',short:'Pitch',tone:'rose',icon:'horn',blurb:'Persuade people to back an idea, a product or a plan.',len:5,tip:'Pause before your key takeaway.',score:81,
  parts:[['Delivery',84,'mic'],['Persuasiveness',82,'target'],['Timing and pacing',78,'clock']],
  sugg:[['Pause','Leave a full two-second pause right before the ask.'],['Eye contact','Hold your gaze on the camera for the whole ask.',true],['Voice','Keep your volume steady through the main benefit, and raise it on purpose only.']],
  detail:[
   {meta:'156 WPM (aim for 130–150 WPM) · volume range 8 dB',items:[{t:'00:08',good:1,label:'Confident start',text:'Steady pace and volume in your first 30 seconds. A calm start makes people trust you, so keep it.',replay:'00:08'},{t:'00:35',text:'Voice volume rose by 8 dB during the main benefit. Keep measured variation.',replay:'00:35'}]},
   {meta:'Camera-facing gaze: 71% · notes/slides: 29%',metaNoVideo:'Pre-ask pause: 0.4 sec (aim for about 2 sec)',items:[{t:'01:40',good:1,label:'Concrete benefit',text:'You backed your main benefit with a number. Specific figures persuade more than general claims.',replay:'01:40'},{label:'The ask',text:'Camera gaze 62%; pre-ask pause 0.4 sec. Look toward the audience while making the ask, and leave a longer pause before it.',replay:'03:28',noVideo:'Pre-ask pause 0.4 sec. Leave a longer pause before the ask, and keep your voice level while you make it.'}]},
   {meta:'{actual} actual vs {target} target · problem {p1} · solution {p2} · ask {p3}',items:[{good:1,label:'Balanced sections',text:'Your problem section took about a fifth of the talk. That leaves plenty of room for your solution.'},{text:'Compare section times with your planned allocation.'}]}]},
 demo:{name:'Project demonstration',short:'Demo',tone:'lav',icon:'screen',blurb:'Walk people through how something works, step by step.',len:5,tip:'Narrate each action as you do it.',score:71,
  parts:[['Delivery',72,'mic'],['Demo narration and orientation',72,'bubble'],['Step pacing',68,'steps',true]],
  sugg:[['Pace','Slow to about 120 words a minute while you click through the demo.'],['Narration','Say what you are about to do before each action, so no silence runs long.'],['Structure','Group the demo into three steps and name each one as you start it.']],
  detail:[
   {meta:'175 WPM (aim for 110–120 WPM) · 5 fillers/min',items:[{t:'00:05',good:1,label:'Clear goal',text:'You said what the demo would show before you started. People follow steps better when they know the goal.',replay:'00:05'},{t:'00:35',text:'Rate reached 190 WPM during the feature walkthrough, until 00:50. Slow your narration when demonstrating actions.',replay:'00:35'}]},
   {meta:'Actions narrated 50% of demo time.',metaNoVideo:'Longest silence: 12 seconds',items:[{t:'01:00',good:1,label:'Signposting',text:'You named each step as you started it (“first, sign-up”). Keep doing this: it helps people keep their place.',replay:'01:00'},{t:'02:10',text:'Demo action ran silently for 12 seconds. Narrate longer actions while they run.',replay:'02:10',noVideo:'You went silent for 12 seconds. Keep narrating while longer actions run.'}]},
   {meta:'8.4 seconds average per step · range 2–21 seconds',items:[{good:1,label:'Steady steps',text:'Steps 1 to 3 each took under 8 seconds on screen. That pace is easy to follow.'},{text:'Step 4 stayed on the screen for 21 seconds.',replay:'Step 4'}]}]},
 prompt:{name:'Quick practice',short:'Quick practice',tone:'ochre',icon:'spark',blurb:'No talk ready? Get a fun topic and just start talking.',len:2,tip:'Talk for a minute or two. Shuffle for a new topic.',score:74,
  parts:[['Delivery',76,'mic'],['Flow',72,'bubble'],['Timing and pacing',70,'clock']],
  sugg:[['Fillers','Swap “um” for a short pause while you think of your next point.'],['Opening','Start with one sentence that says what you will talk about.'],['Pace','Slow down a little each time you start a new idea.']],
  detail:[
   {meta:'148 WPM (aim for 130–160 WPM) · 4 fillers/min',items:[{t:'00:05',good:1,label:'Quick start',text:'You started talking within 3 seconds of seeing the topic. Jumping in like this builds confidence fast.',replay:'00:05'},{t:'00:20',text:'Three “um”s in a row while you looked for your next point. A short pause sounds more confident.',replay:'00:20'}]},
   {meta:'Longest pause: 3 seconds',items:[{good:1,label:'Smooth links',text:'You kept going without long stops. Linking words like “another reason is” carried you from one point to the next.'}]},
   {meta:'{actual} actual vs {target} target',items:[{good:1,label:'On time',text:'You finished close to your planned length. Ending on time keeps your audience on your side.'}]}]}
};
// Q&A practice: questions asked after the talk, by kind of talk (sample content).
const QA={research:['How did you choose who took part in your study?','What would you do differently if you ran it again?','How do your findings compare with earlier work?'],
 pitch:['Who would be your very first customer?','What would it cost to build the first version?','What happens if a bigger company copies your idea?'],
 demo:['Does this work on a phone as well?','What happens if someone makes a mistake halfway through?','What would you build next?'],
 prompt:['Why does this topic matter to you?','What would surprise people most about it?','Can you give one more example?']};
const QA_NOTES=['Answered in 34 sec. You opened with a direct answer, which is what the audience wants.','Answered in 61 sec. Lead with your answer, then the reason: you started with background.','You paused for 2 sec before answering. That reads as thoughtful, not unsure.'];
// Group practice: a colour per presenter, and sample speaking shares (%) and score offsets.
const PCOL=['#2F6F5E','#D2694A','#5E86B5','#8A79AF','#B8892A'];
const SHARE={2:[56,44],3:[45,30,25],4:[34,24,22,20],5:[28,22,18,17,15]};
const POFF=[4,-3,1,-5,2];
const PNOTES=[{t:'00:35',text:'Clear opening: you said what the talk is about in one sentence.'},{t:'01:50',text:'Your pace rose to 172 WPM in the results. Slow down when you show numbers.'},
 {t:'02:40',text:'Two “um”s before your demo step. A one-second pause sounds more confident.'},{t:'03:30',text:'Strong close: you summed up your part and named the next speaker.'},{t:'04:05',text:'You read from the slide for 20 seconds. Look up after each line.'}];
const pname=i=>`Presenter ${i+1}`;
const ptag=i=>`<span class="ptag" style="--pc:${PCOL[i]}"><i></i>${pname(i)}</span>`;
const speakBar=n=>`<div class="speakbar" role="img" aria-label="Speaking time: ${SHARE[n].map((v,i)=>pname(i)+' '+v+'%').join(', ')}">${SHARE[n].map((v,i)=>`<i style="flex:${v};background:${PCOL[i]}"></i>`).join('')}</div>`;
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
 'Cohesiveness':['How smoothly each presenter hands over to the next','Whether everyone uses the same words for the main ideas','Gaps or repeats between sections'],
 'Speaking balance':['Each presenter’s share of the speaking time','Whether one person answers most of the questions'],
 'Q&A':['How quickly you get to a direct answer','Answer length: 20 to 45 seconds works best','Pauses and filler words while you think'],
 'Step pacing':['Average time each demo step stays on screen','Steps that run much longer or shorter than the rest','A short hold after each result so viewers can see it']};
const WEEKS=['Jun 5','Jun 12','Jun 19','Jun 26'];
// Avatar: every choice is an index into OPTS (catalog.js). Option names, and the XP each look needs.
const LOOKS=Object.fromEntries(Object.entries(OPTS).map(([k,v])=>[k,v.map(x=>x[1])]));
const AV_SLOTS={eyes:['eyes','brows','glasses'],hair:['hair','beard'],smiles:['mouth','makeup'],outfit:['outfit'],hats:['hat','mask']};
const TAB_OF_SLOT=Object.fromEntries(Object.entries(AV_SLOTS).flatMap(([t,ks])=>ks.map(k=>[k,t])));
// Levels: XP needed to reach each one, and what it unlocks.
const LEVELS=[0,100,250,450,700,1000];
// Avatar looks unlock one by one with XP (index matches LOOKS); colours are always free.
const UNLOCK=Object.fromEntries(Object.entries(OPTS).map(([k,v])=>[k,v.map(x=>x[2])]));
const isOpen=(k,i)=>S.xp>=UNLOCK[k][i];
const openLooks=()=>Object.keys(UNLOCK).flatMap(k=>UNLOCK[k].map((x,i)=>isOpen(k,i)?k+':'+i:null)).filter(Boolean);
// Daily challenges: one a day, +30 XP when a finished practice meets it. start presets the practice.
const CHALLENGES=[
 {title:'Quick-fire topic',text:'Do a Quick practice on a random topic.',test:s=>s.type=='prompt',start:{type:'prompt'}},
 {title:'Face the questions',text:'Finish a practice with Q&A practice turned on.',test:s=>s.qa,start:{qa:1}},
 {title:'Show and tell',text:'Walk us through something in a Project demonstration.',test:s=>s.type=='demo',start:{type:'demo'}},
 {title:'Team effort',text:'Practise as a group of 2 or more presenters.',test:s=>s.group>1,start:{group:1}},
 {title:'Pitch perfect',text:'Score 80 or more on a project pitch.',test:s=>s.type=='pitch'&&s.score>=80,start:{type:'pitch'}}];
const CH_XP=30;
const LEVEL_REWARDS=['Your profile and avatar','Round glasses for your avatar','A cap and shades for your avatar','The Hoodie outfit for your avatar','The Rising Speaker badge and a profile background','App colour themes'];
const lvlOf=xp=>{let n=1;LEVELS.forEach((t,i)=>{if(xp>=t)n=i+1});const cur=LEVELS[n-1],next=LEVELS[n]??null;return {n,cur,next,pct:next?(xp-cur)/(next-cur)*100:100,toGo:next?next-xp:0}};

let sid=0;
const sess=(name,type,date,score,len,video=false,more)=>({id:++sid,name,type,date,score,len,video,group:1,qa:false,...more});
const S={screen:'home',name:'Eiqan Ahmed',xp:420,streak:2,reviews:3,type:null,length:5,video:0,group:1,groupN:3,qa:0,phase:'talk',qn:0,speaker:0,segs:[],mode:'all',rec:'idle',secs:0,entered:false,
  sessions:[sess('Final research talk','research','Jun 26',77,8,true),sess('Capstone group pitch','pitch','Jun 24',79,6,true,{group:3,qa:true}),sess('App walkthrough','demo','Jun 22',76,5,true),sess('Team demo rehearsal','demo','Jun 20',74,8,false,{group:2}),sess('Thesis update','research','Jun 18',72,10),sess('Startup pitch v2','pitch','Jun 17',81,4,true),
   sess('Methods section','research','Jun 15',68,6),sess('Thesis Q&A run','research','Jun 14',70,8,false,{qa:true}),sess('Startup pitch v1','pitch','Jun 12',74,4),sess('Sprint demo','demo','Jun 9',71,5),sess('Lit review dry run','research','Jun 3',62,7)],
  cur:null,from:'history',q:'',show:{research:true,pitch:true,demo:true,prompt:true},renaming:false,bonus:false,modal:null,pending:null,leaveOK:false,
  editName:false,rem:{freq:'off',day:'Monday',time:'10:00'},avTab:'eyes',avHop:false,head:5,eyes:4,mouth:7,brows:0,makeup:0,mask:0,hat:6,hair:0,beard:0,glasses:0,outfit:3,topc:0,botc:1,hatc:4,hairc:1,badgeDates:{},prompt:0,celebrate:[],chal:new Date().getDay()%5,chDone:false};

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
// The avatar as a config for the drawing code. o overrides any choice by index.
const avCfg=(o={})=>{const v={...S,...o},id=k=>OPTS[k][v[k]][0];
  return {head:HEADS[v.head][2],eyes:id('eyes'),mouth:id('mouth'),brows:id('brows'),cheeks:'none',marks:'none',makeup:id('makeup'),mask:id('mask'),hat:id('hat'),hair:id('hair'),beard:id('beard'),glasses:id('glasses'),outfit:id('outfit'),
   topColor:CLOTH[v.topc][2],bottomColor:CLOTH[v.botc][2],hatColor:CLOTH[v.hatc][2],hairColor:HAIRC[v.hairc][2]}};
// The 3D module (Three.js) loads in the background. Until it arrives, a flat face stands in.
let A3=null;
const loadA3=()=>import('./avatar/avatar3d.js').then(async m=>{await m.init();A3=m;if(['home','profile','avatar','results'].includes(S.screen)){const sc=$('screen'),y=sc.scrollTop;render();sc.scrollTop=y}else{paintTabAvatar();pumpSnaps()}})
  .catch(()=>{A3fail=true;snapQ.forEach(([id,c,o])=>{const el=document.querySelector(`img[data-snap="${id}"]`);if(el)el.src=faceSwatch(c.head,c,o.size*2)});snapQ=[];if(S.screen=='avatar')render()});   // no 3D: fall back to the flat face
// While a 3D picture renders, a small spinning circle holds its place.
const SPIN='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="7" fill="none" stroke="#D6D0C4" stroke-width="3"/><path d="M20 13a7 7 0 0 1 7 7" fill="none" stroke="#2F6F5E" stroke-width="3" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 20 20" to="360 20 20" dur=".8s" repeatCount="indefinite"/></path></svg>');
let A3fail=false;
// A still image of the avatar. view: bust, head, body or full. 3D renders that aren't cached yet
// show the flat face first and are filled in one per frame, so screens never stall.
let snapQ=[],snapBusy=false,snapId=0;
function avImg(o={},{size=76,view='bust',pose='rest',expr,cls='',blank=false}={}){
  const c=avCfg(o);if(blank)Object.assign(c,{eyes:'-',mouth:'-',brows:'none'});   // a plain head, to show hair on
  const opts={view,size,pose,expr};let src=A3&&A3.cachedSnapshot(c,opts),attr='';
  if(!src){if(A3fail)src=faceSwatch(c.head,c,size*2);else{src=SPIN;const id='s'+(++snapId);snapQ.push([id,c,opts]);attr=` data-snap="${id}"`}}   // queued even before the 3D code arrives
  return `<img class="avimg ${cls}" src="${src}"${attr} width="${size}" height="${size}" alt="" aria-hidden="true" draggable="false">`;
}
function pumpSnaps(){
  if(snapBusy||!snapQ.length||!A3)return;snapBusy=true;
  const step=()=>{const job=snapQ.shift();if(!job){snapBusy=false;return}
    const el=document.querySelector(`img[data-snap="${job[0]}"]`);if(el){el.src=A3.snapshot(job[1],job[2]);el.removeAttribute('data-snap')}
    requestAnimationFrame(step)};
  requestAnimationFrame(step);
}
/* The avatar's voice. Character brief: the friend in the front row. They've sat through a lot of talks,
   they're on your side, and they get a little excited when you do well. They notice small things; their
   warmth shows in paying attention first, and a bit of cheer second.
   Rules: at most one "!" per line, on about half the lines (good news gets one, bad runs rarely do).
   Specifics, not adjectives. Never quote metric names. About 12 words. No fake feelings. Honest about
   bad runs. Compare people with themselves. Some moments get a nod and no words.
   The feedback cards stay neutral: the avatar reacts, it doesn't grade. */
const SAY={
 first:['First {kind} on record. Now there’s something to beat!','Nothing to compare this {kind} to yet. Next time there will be.','New one for you. Good place to start!','Your first {kind}! The next one gets measured against it.'],
 better:['Up {d} points on your last {kind}!','{D} points better than last time. Noticed!','That beat your last {kind} by {d}.','Last {kind} was {p}. This one was {v}!','Tighter than last time. Up {d}!'],
 worse:['Down {d} from your last {kind}. The start still held up.','A bit behind last time. It happens.','{D} points under last time. Same talk tomorrow?','Last time was {p}. This was {v}. One off day.'],
 even:['Same score as last time. Steady!','Right where you were last time.','Level with your last {kind}. Consistent!'],
 rough:['That one got away from you a bit. Same talk again?','Rough one. The opening was fine, though.','Not your best run. Everyone has those.','Shaky in the middle. Worth one more go!'],
 again:['Second time through this one. The tricky bit went smoother!','Same talk again. You sounded surer of it.','You’ve done this one before. It shows in the pace!','Back to this talk. Fewer stumbles this time!'],
 group:['Handoffs were quicker than I expected!','You all told one story. That’s the hard part.','Nobody talked over anybody. Rarer than you’d think!','Sounded like a group that had practised together.'],
 notice:{research:['You stated the question in your first sentence!','You asked the room a question. People look up for that.','You paused after the main finding. It landed!'],
  pitch:['You got to the point in 15 seconds. Nice!','You backed the main benefit with a number.','The pause before the ask really helped!'],
  demo:['You said what the demo would show before starting!','You named each step as you went. Easy to follow.','Steps one to three moved at a good clip!'],
  prompt:['You started talking within three seconds. Bold!','You kept going without long stops.','You finished right around your planned length!']}};
const KIND={research:'research talk',pitch:'pitch',demo:'demo',prompt:'quick practice'};
const lookName=(k,i)=>(LOOKS[k][i]+({glasses:' glasses',hair:' hair',eyes:' eyes',mouth:' mouth',brows:' eyebrows'}[k]||'')).toLowerCase();
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const word=n=>n<=10?NUM[n]:String(n);
const fill=(line,v)=>line.replace(/\{(\w+)\}/g,(m,k)=>k=='D'?(w=>w[0].toUpperCase()+w.slice(1))(word(v.d)):k=='d'?word(v.d):v[k]);
// What the avatar says about one practice: rotates through variants by practice number, and every
// fourth practice it just gives a thumbs up. null line = no bubble.
function sayFor(s){
  const i=S.sessions.indexOf(s),n=S.sessions.length-i,older=S.sessions.slice(i+1),kind=KIND[s.type];
  if(n%4==0)return {pose:'wave',face:'soft',line:null};
  const prev=older.find(x=>x.type==s.type),again=s.type!='prompt'&&older.find(x=>x.name==s.name),d=prev?s.score-prev.score:0;
  const [pool,pose,fc]=s.score<65?[SAY.rough,'idle','flat']:again?[SAY.again,'wave','soft']:!prev?[SAY.first,'wave','soft']
   :d<0?[SAY.worse,'idle','soft']:n%2==0?[s.group>1?SAY.group:SAY.notice[s.type],'wave','soft']
   :[d>0?SAY.better:SAY.even,d>=5?'cheer':'wave',d>=5?'grin':'soft'];
  return {pose,face:fc,line:fill(pool[n%pool.length],{kind,d:Math.abs(d),p:prev?.score,v:s.score})};
}
const avSpot=({pose,face:fc,line},id)=>`<div class="avreact ${pose}" data-testid="${id}" data-pose="${pose}">${avImg({},{size:72,view:'full',pose,expr:{grin:'happy',flat:'flat'}[fc]||'neutral'})}${line?`<p class="bubble">${line}</p>`:'<span class="sr-only">Your avatar gives a thumbs up.</span>'}</div>`;
// Home and History: a greeting that notices your streak, and what your history says about you.
const cap1=w=>w[0].toUpperCase()+w.slice(1);
const sayHome=()=>S.streak>=2?{pose:'wave',face:'soft',line:`${cap1(word(S.streak))} days in a row. Today makes ${word(S.streak+1)}!`}:{pose:'wave',face:'soft',line:'Pick a talk. I’ll be in the front row!'};
const PLURAL={research:'research talks',pitch:'pitches',demo:'demos',prompt:'quick practices'};
const sayHistory=()=>{const by={};S.sessions.forEach(x=>(by[x.type]=by[x.type]||[]).push(x.score));
  const best=Object.entries(by).filter(([,v])=>v.length>1).sort((a,b)=>b[1].reduce((x,y)=>x+y)/b[1].length-a[1].reduce((x,y)=>x+y)/a[1].length)[0];
  return {pose:'idle',face:'soft',line:`${cap1(word(S.sessions.length))} practices so far.${best?` Your ${PLURAL[best[0]]} score highest!`:''}`}};
// Progress and Achievements: one line about you over time, or what's next.
const sayProgress=()=>{const ss=S.sessions,first=ss.at(-1),last=ss[0],d=last.score-first.score;
  return S.streak>=2&&ss.length%2==0?{pose:'wave',face:'soft',line:`${(w=>w[0].toUpperCase()+w.slice(1))(word(S.streak))} days in a row. That’s how it gets easy!`}
   :d>0?{pose:'cheer',face:'grin',line:`Your latest practice beat your first by ${word(d)} points!`}:{pose:'idle',face:'soft',line:'Your first practice is still the one to beat. Not for long.'}};
const nextLook=()=>Object.keys(UNLOCK).flatMap(c=>UNLOCK[c].map((x,i)=>[x,c,i])).filter(([x])=>x>S.xp).sort((a,b)=>a[0]-b[0])[0];
const sayAchieve=()=>{const nx=nextLook();if(!nx)return {pose:'cheer',face:'grin',line:'Everything’s unlocked. Now you’re just showing off.'};
  const go=nx[0]-S.xp;return {pose:'wave',face:'soft',line:`${go} XP to the ${lookName(nx[1],nx[2])}. ${go<=60?'One more practice covers it!':'A few more practices.'}`}};
function lineChart(vals,labels,max,ticks,label,cols){   // cols: optional colour per point
  const n=vals.length,last=n-1,X=i=>52+i*(n>1?246/last:0),Y=v=>112-v/max*92;
  const pts=vals.map((v,i)=>X(i)+','+Y(v)).join(' ');
  // Many points: every other x label, counted back from the newest so it always shows.
  const lab=i=>n<=5||(last-i)%2==0;
  return `<svg class="chart" viewBox="0 0 320 142" role="img" aria-label="${label}: ${vals.map((v,i)=>labels[i]+' '+v).join(', ')}">`+
   ticks.map(t=>`<line class="grid" x1="34" x2="312" y1="${Y(t)}" y2="${Y(t)}"/><text class="ax" x="28" y="${Y(t)+4}" text-anchor="end">${t}</text>`).join('')+
   `<polygon class="area" points="${X(0)},112 ${pts} ${X(last)},112"/><polyline class="ln" fill="none" points="${pts}"/>`+
   vals.map((v,i)=>`<circle class="dot${i==last?' last':''}" cx="${X(i)}" cy="${Y(v)}" r="${cols?5:4}"${cols?` style="fill:${cols[i]};stroke:${cols[i]}"`:''}/><text class="val${n>5?' sm':''}" x="${X(i)}" y="${Y(v)-11}" text-anchor="middle">${v}</text>${lab(i)?`<text class="ax" x="${X(i)}" y="132" text-anchor="middle">${labels[i]}</text>`:''}`).join('')+`</svg>`;
}
function barChart(vals){
  const X=i=>52+i*82,H=v=>v/3*78;
  return `<svg class="chart" viewBox="0 0 320 132" role="img" aria-label="Practices each week: ${vals.map((v,i)=>WEEKS[i]+' '+v).join(', ')}"><line class="grid" x1="20" x2="312" y1="102" y2="102"/>`+
   vals.map((v,i)=>`<rect class="bar${i==3?' last':''}" x="${X(i)-14}" y="${102-H(v)}" width="28" height="${H(v)}"/><text class="val" x="${X(i)}" y="${94-H(v)}" text-anchor="middle">${v}</text><text class="ax" x="${X(i)}" y="122" text-anchor="middle">${WEEKS[i]}</text>`).join('')+`</svg>`;
}
const line=p=>`<div class="line"><i style="width:${Math.min(100,p)}%"></i></div>`;
// Playful bits: a short cheer for a score, a level per skill, a filling score ring.
const react=v=>v>=85?'Nailed it!':v>=75?'Solid work!':v>=65?'Nice progress!':'Getting there!';
const lv=v=>`<span class="lv">Lv ${Math.max(1,Math.floor(v/10))}</span>`;
const ring=v=>`<div class="ring" role="img" aria-label="Score ${v} out of 100"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ringg"><stop offset="0" stop-color="#F6B93B"/><stop offset="1" stop-color="#D2694A"/></linearGradient></defs><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" stroke-dasharray="326.7" stroke-dashoffset="326.7" data-ring="${326.7*(1-v/100)}"/></svg><span class="num" data-count="${v}">${v}</span></div>`;
const confetti=()=>{const cols=['#F6B93B','#D2694A','#4A9BE6','#3E9A78','#E2557E','#7A68CF'];return `<div class="confetti" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="left:${(i*37)%100}%;background:${cols[i%6]};animation-delay:${(i%9)*70}ms;animation-duration:${1.4+(i%5)*.25}s"></i>`).join('')}</div>`};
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
const cl=v=>Math.max(0,Math.min(100,v));
const partsOf=s=>{const t=T[s.type],d=s.score-t.score;return [...t.parts.map(([n,v,ic,vid],i)=>[n,cl(v+d),ic,i,vid]).filter(p=>s.video||!p[4]),
  ...(s.group>1?[['Cohesiveness',cl(s.score-2),'people','coh'],['Speaking balance',s.group==2?84:cl(s.score-8),'steps','bal']]:[]),
  ...(s.qa?[['Q&A',cl(s.score-4),'bubble','qa']]:[])]};
// Notes for the group and Q&A skills; the talk's own skills keep theirs in T.
const detOf=(s,i)=>typeof i=='number'?T[s.type].detail[i]:{
  qa:{meta:`${QA[s.type].length} questions · average answer 41 sec`,items:QA[s.type].map((q,j)=>({t:`Q${j+1}`,label:`“${q}”`,text:QA_NOTES[j%3],good:j%3!=1,who:s.group>1?j%s.group:null}))},
  coh:{meta:`${s.group-1} handoff${s.group>2?'s':''} · longest gap 4 sec`,items:[{t:'02:10',text:`The handoff from ${pname(0)} to ${pname(1)} had a 4-second silence. Name the next speaker and their part as you hand over.`},{good:1,label:'One story',text:'Everyone used the same words for the main idea, so the talk felt like one story.'}]},
  bal:{meta:(SHARE[s.group]||[]).map((v,j)=>`${pname(j)} ${v}%`).join(' · '),items:[{text:s.group==2?'A fairly even split. Keep it that way.':`${pname(0)} spoke for ${(SHARE[s.group]||[])[0]}% of the talk. Aim for a more even split, or give one section to someone else.`}]}}[i];
const modeLabel=s=>(s.group>1?` · Group of ${s.group}`:'')+(s.qa?' · Q&A':'');
// Group awards: one for every presenter, so everyone gets celebrated. Q&A hero goes to whoever answered first.
const AWARDS=[['Best opener','Hooked the room in the first 30 seconds.','star'],['Smoothest handoff','Passed to the next speaker with no awkward gap.','people'],
 ['Clearest explainer','Made the hardest part easy to follow.','lines'],['Strongest finish','Ended their part with a clear takeaway.','target'],['Steadiest pace','Kept a calm, even pace the whole time.','clock']];
const QA_HERO=['Q&A hero','Gave the most direct answers in Q&A.','bubble'];
const awardsOf=s=>(s.qa?[QA_HERO,...AWARDS]:AWARDS).slice(0,s.group);
const awardList=s=>`<div class="awards">${awardsOf(s).map(([n,why,ic],k)=>`<div class="award" style="--pc:${PCOL[k]}" data-testid="award"><span class="medal">${I(P[ic],22,2)}</span><div><b>${n}</b>${ptag(k)}<p class="small">${why}</p></div></div>`).join('')}</div>`;
const pscore=(s,k)=>cl(s.score+POFF[k]);
// Group and Q&A practices are compared with the last practice of the same kind.
const cmpLine=s=>{const f=s.group>1?x=>x.group>1:s.qa?x=>x.qa:null,p=f&&S.sessions.find(x=>x!==s&&f(x));if(!p)return '';const d=s.score-p.score;
  return `<p class="small cmp" data-testid="compare">${s.group>1?'Compared with your last group practice':'Compared with your last practice with Q&A'} (${esc(p.name)}): <b>${d>=0?'+':''}${d}</b></p>`};
// One presenter's score and note for each of the talk's own skills (group skills stay whole-group).
const PSKILL=['Your strongest part of the talk here. Keep doing what you did.','You spoke fastest in your section. Take a breath before each new point.',
 'Two filler words in your first minute. A short pause works better.','Good use of an example: it made your point easy to follow.',
 'Your key point came late. Say it in your first sentence.','Your voice dropped at the end of sentences. Keep it up until the last word.',
 'Clear handover: you named the next speaker and their part.'];
const poff=(k,i)=>POFF[k]+((k+1)*(i+3)*7)%11-5;
const presSkills=(s,k)=>partsOf(s).filter(p=>typeof p[3]=='number').map(([n,v,ic,i])=>{const ps=cl(v+poff(k,i));
  return `<div class="pskill"><div class="rowb"><b>${n}</b>${score(ps)}</div>${line(ps)}<p class="small">${PSKILL[(k*3+i)%PSKILL.length]}</p></div>`}).join('');
const presRows=(s,notes)=>`<div class="pres">${SHARE[s.group].map((v,k)=>`<div class="prow2" style="--pc:${PCOL[k]}"><div class="rowb">${ptag(k)}${score(pscore(s,k))}</div><span class="small">Spoke for ${v}% of the talk</span>${notes?`<p><span class="tc">${PNOTES[k].t}</span> ${PNOTES[k].text}</p>`:''}
  <details class="pdet" data-testid="pres-detail-${k}"><summary>${pname(k)}'s feedback by skill</summary>${presSkills(s,k)}</details></div>`).join('')}</div>`;
// Feedback text for this session: video sessions get it all; audio-only ones get noVideo where set (null hides it).
const fb=(s,text,noVideo)=>s.video||noVideo===undefined?text:noVideo;
const recLabel=s=>s.video?'Audio + video':'Audio only';
const audioNote=s=>s.video?'':`<p class="proto-note" role="note"><b>Audio only:</b> feedback that needs video, like eye contact and gaze, isn't included for this practice.</p>`;
// High points: the 'went well' notes from each skill, for the results page.
const winsOf=s=>partsOf(s).filter(p=>p[3]!='qa').flatMap(([n,v,ic,i])=>detOf(s,i).items.filter(it=>it.good&&it.label&&fb(s,it.text,it.noVideo)).map(it=>[it.label,fb(s,it.text,it.noVideo)]));
const winList=s=>`<ul class="sugg wins">${winsOf(s).slice(0,3).map(([k,v])=>`<li><span class="k">${I(P.check,14)}${k}</span><span>${v}</span></li>`).join('')}</ul>`;
const suggList=(t,s)=>`<ul class="sugg">${t.sugg.filter(x=>s.video||!x[2]).map(([k,v])=>`<li><span class="k">${k}</span><span>${v}</span></li>`).join('')}</ul>`;
const titleRow=s=>S.renaming?`<div class="rename"><input class="text-in" id="renameIn" aria-label="Session name" value="${esc(s.name)}" maxlength="40"><button class="btn primary" data-act="saveRename">Save</button></div>`
  :`<div class="titlerow"><h1>${esc(s.name)}</h1><button class="link" data-act="rename">Rename</button></div>`;
// Today's challenge: a slim row under Start practice, so the main action stays the obvious one.
const chalCard=()=>{const c=CHALLENGES[S.chal],h=24-new Date().getHours();
  const inner=`<span class="tile" style="--tone:var(--ochre)">${I(S.chDone?P.check:P.target,20)}</span><span class="t"><span class="small">Today’s challenge${S.chDone?' · done':` <span class="xppill">+${CH_XP} XP</span>`}</span><b>${c.title}</b><span class="small">${S.chDone?`Done! A new one arrives in ${h} hour${h==1?'':'s'}.`:c.text}</span></span>`;
  return S.chDone?`<div class="chal done" data-testid="challenge" role="status">${inner}</div>`
   :`<button class="chal" data-act="startChallenge" data-testid="challenge" aria-label="Today’s challenge: ${c.title}. ${c.text} Earns ${CH_XP} bonus XP.">${inner}${I(P.right)}</button>`};
const xpBlock=()=>{const L=lvlOf(S.xp);return `<div class="xp"><div class="rowb"><span class="lvl"><span class="eyebrow">Level</span><span class="num">${L.n}</span></span><span class="small">${S.xp}${L.next?' / '+L.next:''} XP</span></div>
  <div class="xpbar" role="progressbar" aria-label="Experience points toward the next level" aria-valuemin="${L.cur}" aria-valuemax="${L.next||S.xp}" aria-valuenow="${S.xp}"><i style="width:${L.pct}%"></i></div>
  <p class="small">${L.next?`${L.toGo} XP to Level ${L.n+1}: ${LEVEL_REWARDS[L.n].charAt(0).toLowerCase()+LEVEL_REWARDS[L.n].slice(1)}.`:'Top level reached.'}</p></div>`};
const WAVE=[10,22,8,30,18,44,26,36,14,40,20,34,12,46,24,38,16,42,22,30,10,36,18,44,14,28,20,40,12,32,8,24,14,30,10,22];

/* ---------- practice history: search and type filters ---------- */
const MODES={all:['All',()=>true],solo:['Solo',s=>s.group<2],group:['Group',s=>s.group>1],qa:['With Q&A',s=>s.qa]};
const visible=()=>{const q=S.q.trim().toLowerCase();return S.sessions.filter(s=>S.show[s.type]&&MODES[S.mode][1](s)&&(!q||(s.name+' '+T[s.type].name+' '+s.date+modeLabel(s)).toLowerCase().includes(q)))};
const histRows=()=>{const v=visible();return v.length?`<div class="rows">${v.map(s=>nrow({tone:T[s.type].tone,icon:T[s.type].icon,title:esc(s.name),sub:`${T[s.type].name} · ${s.date}${modeLabel(s)}`,right:score(s.score),attr:`data-open="${s.id}" data-testid="history-session"`})).join('')}</div>`
  :`<p class="empty">No sessions match. Try another word, or tick more types.</p>`};
const filtered=()=>!!S.q.trim()||S.mode!='all'||Object.values(S.show).includes(false);
const histCount=()=>`Showing ${visible().length} of ${S.sessions.length}`;
function refreshHistory(){$('histList').innerHTML=histRows();$('histCount').textContent=histCount();$('histClear').hidden=!filtered();
  document.querySelectorAll('[data-act=toggleType]').forEach(b=>b.setAttribute('aria-pressed',S.show[b.dataset.type]));
  document.querySelectorAll('[data-act=setMode]').forEach(b=>b.setAttribute('aria-pressed',S.mode==b.dataset.m))}

/* ---------- screens ---------- */
const screens={
 home(){
  const first=!S.entered;S.entered=true;
  return `<div class="hero">
    <div class="head"><span class="eyebrow${first?' fade':''}">Welcome back</span>
     <h1>${first?'<span class="rise"><span>Ready to</span></span><span class="rise"><span>rehearse?</span></span>':'Ready to rehearse?'}</h1></div>
    <div class="stat${first?' fade':''}"><span class="num big">${S.streak}</span><span class="small">day streak</span></div></div>
   <p class="about${first?' fade':''}">PrepTalk helps you rehearse a talk out loud and shows you what to improve: your pace, filler words, pauses and more.</p>
   <div class="${first?'fade':''}">${avSpot(sayHome(),'av-home')}</div>
   <div class="${first?'fade':''}">${xpBlock()}</div>
   <button class="btn primary" data-go="choose" data-testid="start-practice">${I(P.mic)}Start practice</button>
   ${chalCard()}
   <section class="sec"><div class="rowb"><h2 class="eyebrow">Weekly average score</h2><span class="small">Past month</span></div>${lineChart([62,68,65,77],WEEKS,100,[0,50,100],'Weekly average score')}</section>
   <div class="rows">${nrow({icon:'history',title:'Practice history',sub:`${S.sessions.length} sessions`,attr:'data-go="history"'})}${nrow({icon:'trophy',title:'Achievements',sub:`${BADGES.filter(won).length} of ${BADGES.length} badges`,attr:'data-go="achievements"'})}</div>`;
 },
 history(){
  return head(`${S.sessions.length} sessions`,'Practice history')+avSpot(sayHistory(),'av-history')+
  `<div class="filters"><label class="search">${I(P.search)}<input id="histQ" type="search" placeholder="Search sessions" value="${esc(S.q)}" aria-label="Search sessions"></label>
   <div class="chips" role="group" aria-label="Filter by type">${Object.entries(T).map(([k,t])=>`<button data-act="toggleType" data-type="${k}" data-testid="filter-${k}" aria-pressed="${S.show[k]}"><span class="sw" style="--tone:var(--${t.tone})"></span>${t.short}</button>`).join('')}</div>
   <div class="seg" role="group" aria-label="Practice mode">${Object.entries(MODES).map(([k,[l]])=>`<button data-act="setMode" data-m="${k}" data-testid="mode-${k}" aria-pressed="${S.mode==k}">${l}</button>`).join('')}</div>
   <div class="rowb"><p class="small" id="histCount" role="status">${histCount()}</p><button class="link" id="histClear" data-act="clearFilters" ${filtered()?'':'hidden'}>Clear filters</button></div></div>
  <div id="histList">${histRows()}</div>`;
 },
 // One page per session: the score, every skill with its notes, and what to work on.
 session(){
  const s=S.cur,t=T[s.type],parts=partsOf(s);
  return back(S.from,S.from=='results'?'Results':'Practice history')+
  `<div class="head"><span class="eyebrow">${t.name} · ${s.date}${modeLabel(s)} · ${recLabel(s)}</span>${titleRow(s)}</div>
  <div class="hero" style="grid-template-columns:auto minmax(0,1fr)"><span class="num" style="font-size:88px;letter-spacing:-.03em">${s.score}</span><p class="small" style="padding-bottom:10px">${s.group>1?'group grade out of 100, for the whole talk':'out of 100, across all skill areas'}</p></div>`+avSpot(sayFor(s),'av-react')+cmpLine(s)+audioNote(s)+
  (s.group>1?`<section class="sec"><h2 class="eyebrow">Group awards</h2>${awardList(s)}</section><section class="sec"><h2 class="eyebrow">Who spoke when</h2>${speakBar(s.group)}<div class="rowb small"><span>0:00</span><span>${timing('{actual}',s.len)}</span></div>${presRows(s,true)}</section>`:'')+`<p class="small hint">${I(P.info,15)} Tap the info icon next to a skill to see how it's scored.</p>`+
  parts.map(([n,v,ic,i])=>{const d=detOf(s,i),meta=fb(s,d.meta,d.metaNoVideo),items=d.items.map(it=>({...it,text:fb(s,it.text,it.noVideo)})).filter(it=>it.text);return `<section class="sec" id="sec-${i}"><div class="rows">${nrow({tone:t.tone,icon:ic,title:`${n}<button class="info" data-act="howScore" data-skill="${n}" data-testid="how-we-score" aria-label="How we score ${n}">${I(P.info,18)}</button>`,extra:line(v),right:score(v)})}</div>
   ${meta?`<p class="small meta">${timing(meta,s.len)}</p>`:''}
   <div class="notes">${items.map(it=>`<div class="note ${it.good?'good':'fix'}">${it.good?`<span class="wl">${I(P.check,14)}Went well</span>`:`<span class="wl">${I(P.up,14)}To work on</span>`}${it.t?`<span class="tc">${it.t}</span>`:''}<p>${it.label?`<b>${it.label}${/[?”]$/.test(it.label)?'':'.'}</b> `:''}${it.who!=null?ptag(it.who)+' ':''}${it.text}</p>${it.replay?`<button class="replay" data-act="replay" data-at="${it.replay}" data-testid="replay-${it.replay.replace(/\W+/g,'')}">${I(P.play,14)}Replay my recording</button>`:''}</div>`).join('')}</div></section>`}).join('')+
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
  const qaNow=S.phase=='qa',say=qaNow&&r!='review'?`Q&A: question ${S.qn+1} of 3. Answer out loud, then tap ${S.qn<2?'Next question':'Finish'}.`
    :{idle:`Tap to start. PrepTalk will record ${what}.`,on:`Recording ${what}. Tap to pause.`,paused:'Paused. Tap to resume.',review:'Reviewing your practice…'}[r];
  // The right-hand button: Finish, or with Q&A on, Start Q&A (the talk is over), then Next question.
  const nextBtn=S.qa&&!qaNow?['startQa','start-qa','Start Q&A']:qaNow&&S.qn<2?['nextQ','next-question','Next question']:['finish','finish-practice','Finish'];
  return back('choose','Choose a talk')+head('Step 2 of 3',t.name,t.tip)+
  (S.type=='prompt'?`<div class="prompt-card"><span class="small">Your topic</span><p id="promptText">${PROMPTS[S.prompt]}</p><button class="link" data-act="shuffle" data-testid="shuffle-prompt" ${started?'disabled':''}>${I(P.shuffle,16)}Shuffle</button></div>`:'')+
  `<div class="setup">`+field('Planned length',`<div class="stepper"><button data-act="lenStep" data-d="-1" aria-label="One minute less">${I(P.minus)}</button>
    <label for="lenIn"><input id="lenIn" data-testid="planned-length" type="number" inputmode="numeric" min="1" max="120" step="1" value="${S.length}"><span class="small">min</span></label>
    <button data-act="lenStep" data-d="1" aria-label="One minute more">${I(P.plus)}</button></div>`)+
  field('Recording',`<div class="seg" role="group" aria-label="Recording">${[[0,'Audio only'],[1,'Audio + video']].map(([v,l])=>`<button data-set="video:${v}" data-testid="rec-${v?'video':'audio'}" aria-pressed="${S.video==v}" ${started?'disabled':''}>${l}</button>`).join('')}</div>
    <p class="small">${I(P.mic,14)} Audio is always recorded. ${S.video?'Video adds eye contact and gaze feedback.':'Add video for eye contact and gaze feedback.'}</p>`)+
  field('Who’s presenting',`<div class="seg" role="group" aria-label="Who’s presenting"><button data-set="group:1" data-testid="solo" aria-pressed="${S.group<2}" ${started?'disabled':''}>Just me</button><button data-set="group:${S.groupN}" data-testid="group" aria-pressed="${S.group>1}" ${started?'disabled':''}>Group</button></div>
    ${S.group>1?`<div class="grp"><span class="small">Presenters</span><div class="mini-step"><button data-act="grpStep" data-d="-1" aria-label="One presenter fewer" ${started||S.group<=2?'disabled':''}>${I(P.minus,16)}</button><b data-testid="group-size">${S.group}</b><button data-act="grpStep" data-d="1" aria-label="One presenter more" ${started||S.group>=5?'disabled':''}>${I(P.plus,16)}</button></div></div>
    <div class="ptags">${Array.from({length:S.group},(_,i)=>ptag(i)).join('')}</div>
    <p class="small">PrepTalk tells voices apart and colours each presenter’s part. Tap a name while recording if it gets one wrong.</p>`:''}`)+
  field('Q&A practice',`<div class="seg" role="group" aria-label="Q&A practice"><button data-set="qa:0" data-testid="qa-off" aria-pressed="${!S.qa}" ${started?'disabled':''}>Off</button><button data-set="qa:1" data-testid="qa-on" aria-pressed="${!!S.qa}" ${started?'disabled':''}>On</button></div>
    <p class="small">${S.qa?'When your talk is over, tap <b>Start Q&A</b>. PrepTalk asks 3 questions about it.':'Turn on to answer audience questions after your talk.'}</p>`)+`</div>
  <div class="recorder">${qaNow?`<div class="qa-card" id="qaCard" data-testid="qa-question"><span class="small">Question ${S.qn+1} of 3 · about your talk</span><p>${QA[S.type][S.qn]}</p></div>`:''}${S.group>1&&r!='idle'?`<div class="speakers"><span class="small">Speaking now</span><div>${Array.from({length:S.group},(_,i)=>`<button data-act="speaker" data-i="${i}" data-testid="speaker" aria-pressed="${S.speaker==i}" style="--pc:${PCOL[i]}">${pname(i)}</button>`).join('')}</div></div>`:''}${S.video?`<div class="cam${r=='on'?' live':''}" data-testid="camera">${I(P.user,56,1.25)}${r=='on'?'<span class="rec-badge"><i></i>REC · video</span>':`<span class="cam-label">Camera ${r=='paused'?'paused':'preview'}</span>`}</div>`:''}<div class="wave${r=='on'?' on':''}" id="wave" style="--pc:${S.group>1?PCOL[S.speaker]:'var(--terra)'}">${WAVE.map(h=>`<i style="height:${h}px"></i>`).join('')}</div>${S.group>1?`<div class="segline" id="segline" aria-hidden="true">${segHTML()}</div>`:''}</div>
  <div class="recbar"><div class="timer" id="timer">${clock(S.secs)}</div>
   ${r=='review'?'<div class="busy"><i></i></div>':`<button class="recbtn ${r}" data-act="rec" data-testid="record-button" aria-label="${r=='on'?'Pause recording':r=='paused'?'Resume recording':'Start recording'}"><i></i></button>`}
   <button class="btn finish" data-act="${nextBtn[0]}" data-testid="${nextBtn[1]}" ${started&&r!='review'?'':'disabled'}>${nextBtn[2]}</button>
   <p class="small center" role="status">${say}</p></div>
  <p class="proto-note" role="note"><b>Prototype:</b> nothing is recorded or saved. You don't need to present out loud; just tap through.</p>`;
 },
 results(){
  const s=S.cur,t=T[s.type];
  return `<div class="head"><span class="eyebrow">Step 3 of 3 · ${t.name}${modeLabel(s)} · ${recLabel(s)}</span>${titleRow(s)}</div>
  <div class="scorehero">${ring(s.score)}<div><span class="react" data-testid="react">${react(s.score)}</span>
    <p class="small" style="margin:0">${s.group>1?'Group grade out of 100, for the whole talk':'Out of 100, across all your skills'}</p></div></div>${S.celebrate.length?confetti():''}${cmpLine(s)}${S.celebrate.map((c,i)=>`<div class="celebrate" role="status" data-testid="celebrate">${c.art}<div><b>${c.title}</b><p>${c.text}</p></div><div class="row">${c.go?`<button class="btn small-btn light" data-act="celebrated" data-i="${i}" data-go2="${c.go}" data-tab="${c.tab||'outfit'}" data-testid="celebrate-go">${c.goLabel}</button>`:''}<button class="btn small-btn" data-act="celebrated" data-i="${i}" data-testid="celebrate-ok">Nice!</button></div></div>`).join('')}${audioNote(s)}
  ${s.group>1?`<section class="sec" data-testid="group-awards"><h2 class="eyebrow">Group awards</h2>${awardList(s)}</section>`:''}
  ${s.group>1?`<section class="sec"><h2 class="eyebrow">Each presenter</h2>${speakBar(s.group)}${presRows(s)}</section>`:''}
  <section class="sec"><h2 class="eyebrow">Your skills${s.group>1?' (whole group)':''}</h2><div class="rows">${partsOf(s).map(([n,v,ic,i])=>nrow({tone:t.tone,icon:ic,title:n+lv(v),extra:line(v),right:score(v),attr:`data-act="review" data-sec="${i}"`})).join('')}</div></section>
  <section class="sec" data-testid="went-well"><h2 class="eyebrow">What went well</h2>${winList(s)}</section>
  <section class="sec"><h2 class="eyebrow">Your next level-up</h2>${suggList(t,s)}</section>
  <div class="stack"><button class="btn primary" data-act="review" data-testid="review-feedback">See all my feedback</button><button class="btn" data-go="home">Done</button></div>`;
 },
 progress(){
  const ss=[...S.sessions].reverse(),tone=t=>`var(--${T[t].tone})`,types=[...new Set(ss.map(x=>x.type))];
  const MODE_COL={solo:'var(--sky)',group:'var(--berry)',qa:'var(--lav)'};
  return head('Past month','Your progress')+avSpot(sayProgress(),'av-progress')+
  `<div class="ptiles"><div class="ptile" style="--c:var(--sky)">${I(P.mic,20)}<span class="num big">${S.sessions.length}</span><span class="small">practices so far</span></div>
    <div class="ptile" style="--c:var(--sun)">${I(P.flame,20)}<span class="num big">${S.streak}</span><span class="small">day streak</span></div></div>
  <section class="sec"><div class="rowb"><h2 class="eyebrow">Score at each practice</h2><span class="small">Out of 100</span></div>${lineChart(ss.map(x=>x.score),ss.map(x=>x.date),100,[0,50,100],'Score at each practice',ss.map(x=>tone(x.type)))}
   <div class="legend">${types.map(t=>`<span><i style="background:${tone(t)}"></i>${T[t].short}</span>`).join('')}</div></section>
  <section class="sec rule"><h2 class="eyebrow">Compare practice modes</h2><p class="small">Average score out of 100. Every mode uses the same scale, so you can compare them.</p><div>${Object.entries(MODES).filter(([k])=>k!='all').map(([k,[l,f]])=>{const ms=S.sessions.filter(f),avg=ms.length?Math.round(ms.reduce((a,x)=>a+x.score,0)/ms.length):0;
    return `<div class="mrow" data-testid="compare-${k}" style="--c:${MODE_COL[k]}"><div class="rowb"><span><b>${l}</b><span class="small"> · ${ms.length} practice${ms.length==1?'':'s'}</span></span><span class="num">${ms.length?avg:'–'}</span></div><div class="mbar"><i style="width:${avg}%"></i></div></div>`}).join('')}</div></section>
  <section class="sec rule"><h2 class="eyebrow">Change by skill this month</h2><div>${[['Delivery',6],['Message clarity',4],['Persuasiveness',5],['Timing and pacing',3],['Audience engagement',2]].map(([n,d])=>`<div class="kv"><span>${n}</span><span class="uppill">${I(P.up,14)}+${d}</span></div>`).join('')}</div></section>
  <section class="sec rule"><div class="rowb"><h2 class="eyebrow">Practices each week</h2><span class="small"><i class="wkey"></i>This week</span></div>${barChart([1,2,3,2])}</section>`;
 },
 achievements(){
  const L=lvlOf(S.xp),got=BADGES.filter(won).length;
  return head(`Level ${L.n} · ${got} of ${BADGES.length} badges`,'Achievements')+avSpot(sayAchieve(),'av-achieve')+xpBlock()+
  `<section class="sec rule"><div class="rowb"><h2 class="eyebrow">Badges</h2><span class="small">Tap a badge to see its challenge</span></div>
   <div class="badges">${BADGES.map(b=>{const on=won(b);return `<button class="badge" data-badge="${b.id}" data-testid="badge-${b.id}" aria-label="${b.name}, ${on?'unlocked':'locked'}">${badgeArt(b,68)}<b>${b.name}</b>${on?`<span class="small">Unlocked</span>`:`<span class="small">${Math.min(b.have(),b.goal)}${b.unit||''} of ${b.goal}${b.unit||''}</span>${line(b.have()/b.goal*100)}`}</button>`}).join('')}</div></section>
  <section class="sec rule"><h2 class="eyebrow">Level rewards</h2><div style="border-top:1px solid var(--line)">${LEVELS.map((x,i)=>{const n=i+1,ok=L.n>=n;
   return `<div class="prow"><span><span class="eyebrow" style="color:${ok?'var(--terra-text)':'var(--mute)'}">Level ${n} · ${x} XP</span><br><b>${LEVEL_REWARDS[i]}</b></span>
    <span class="small" style="display:flex;align-items:center;gap:6px;color:${ok?'var(--forest)':'var(--mute)'}">${ok?I(P.check,16)+'<b style="font:600 13px var(--sans);color:var(--forest)">Unlocked</b>':I(P.lock,16)+`${x-S.xp} XP to go`}</span></div>`}).join('')}</div></section>
  <section class="sec"><h2 class="eyebrow">How to earn XP</h2><div>${[['Finish a practice','+50'],['Review your feedback','+20'],['Keep your streak, each day','+10']].map(([a,b])=>`<div class="kv"><span>${a}</span><span class="num">${b}</span></div>`).join('')}</div></section>`;
 },
 profile(){
  const wear=[S.hat&&LOOKS.hat[S.hat],LOOKS.outfit[S.outfit],S.beard&&LOOKS.beard[S.beard],S.glasses&&LOOKS.glasses[S.glasses]+' glasses'].filter(Boolean).join(' · ');
  return head('Account','Your profile')+
  `<div class="who"><button class="avbtn" data-go="avatar" data-testid="profile-avatar" aria-label="Change avatar">${avImg({},{size:76,cls:'round'})}</button><span class="t">${S.editName
    ?`<span style="display:flex;gap:8px"><input class="text-in" style="flex:1" id="nameInput" aria-label="Your name" value="${esc(S.name)}" maxlength="30"><button class="btn primary" style="width:auto" data-act="saveName">Save</button></span>`
    :`<span class="name">${esc(S.name)}</span><span class="small">Level ${lvlOf(S.xp).n} · ${S.xp} XP</span><button class="link edit-name" data-act="editName">Edit name</button>`}</span></div>
  <div class="rows">${nrow({icon:'trophy',title:'Achievements',sub:`${BADGES.filter(won).length} of ${BADGES.length} badges · Level ${lvlOf(S.xp).n}`,attr:'data-go="achievements"'})}
   ${nrow({icon:'user',title:'Avatar',sub:`${HEADS[S.head][1]} · ${wear}`,attr:'data-go="avatar"'})}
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
  const k=S.avTab,nextUp=Object.keys(UNLOCK).flatMap(c=>UNLOCK[c].map((x,i)=>[x,c,i])).filter(([x])=>x>S.xp).sort((a,b)=>a[0]-b[0])[0];
  const prevXp=Math.max(0,...Object.values(UNLOCK).flat().filter(x=>x<=S.xp)),pct=nextUp?Math.round((S.xp-prevXp)/(nextUp[0]-prevXp)*100):100;
  const optBtn=(slot,i,art)=>{const open=isOpen(slot,i),name=LOOKS[slot][i];
    return `<button ${open?`data-set="${slot}:${i}"`:'disabled class="locked"'} data-testid="avatar-option" aria-pressed="${S[slot]==i}" ${open?'':`aria-label="${name}, locked until ${UNLOCK[slot][i]} XP"`}>${art}<span>${name}</span>${open?'':`<span class="lockxp">${I(P.lock,12)}${UNLOCK[slot][i]} XP</span>`}</button>`};
  // eyes, eyebrows and smiles show just the feature; hair shows on a blank head with no hat
  const faceOpts=slot=>`<div class="opts feat">${OPTS[slot].map((x,i)=>optBtn(slot,i,`<img class="avimg feat" src="${featureSwatch(slot,x[0],112)}" width="56" height="56" alt="" aria-hidden="true">`)).join('')}</div>`;
  const wearOpts=(slot,view)=>`<div class="opts">${OPTS[slot].map((x,i)=>optBtn(slot,i,avImg(slot=='hair'?{hair:i,hat:0,beard:0,glasses:0}:slot=='beard'?{beard:i,hat:0,hair:0,glasses:0}:{[slot]:i},{size:56,view,blank:slot=='hair'||slot=='beard'}))).join('')}</div>`;
  const dots=(key,list,label,from=0,to=list.length)=>`<div class="swrow"><span class="small">${label}</span><div>${list.slice(from,to).map((v,j)=>{const i=j+from;return `<button data-set="${key}:${i}" data-testid="colour-${key}" aria-pressed="${S[key]==i}" aria-label="${label}: ${v[1]}" style="--c:${v[2]}"></button>`}).join('')}</div></div>`;
  let body='';
  const sub=t=>`<h2 class="eyebrow avsub">${t}</h2>`;
  if(k=='eyes')body=sub('Eyes')+faceOpts('eyes')+sub('Eyebrows')+faceOpts('brows')+sub('Glasses')+wearOpts('glasses','head')+`<div class="swatches">${dots('head',HEADS,'Head: bold',0,BOLD_HEADS)}${dots('head',HEADS,'Head: natural',BOLD_HEADS)}</div>`;
  if(k=='hair')body=sub('Hair')+wearOpts('hair','head')+sub('Facial hair')+wearOpts('beard','head')+`<div class="swatches">${dots('hairc',HAIRC,'Hair colour')}</div>`;
  if(k=='smiles')body=sub('Smiles')+faceOpts('mouth')+sub('Makeup')+faceOpts('makeup');
  if(k=='outfit')body=sub('Outfits')+wearOpts('outfit','body')+`<div class="swatches">${dots('topc',CLOTH,'Top')}${dots('botc',CLOTH,'Trousers')}</div><p class="small">Costumes like the Santa suit and Wizard robe come in their own colours.</p>`;
  if(k=='hats')body=sub('Hats')+wearOpts('hat','head')+sub('Masks')+wearOpts('mask','head')+`<div class="swatches">${dots('hatc',CLOTH,'Hat colour')}</div>`;
  return back('profile','Profile')+head('Unlocked with XP','Your avatar')+
  `<div class="avstage3d"><div class="av3d" id="av3d">${A3?'':A3fail?`<div class="av3d-wait">${avImg({},{size:120})}</div>`:`<div class="av3d-wait"><span class="spin" role="status" aria-label="Loading your avatar"></span></div>`}</div>
    <button class="avdice" data-act="avRandom" aria-label="Random look">${I(P.shuffle,20,2)}</button></div>`+
  (nextUp?`<div class="avxp" data-testid="xp-note"><div class="rowb"><span class="small"><b>${S.xp}</b> / ${nextUp[0]} XP</span><span class="small">Next: <b>${LOOKS[nextUp[1]][nextUp[2]]}</b></span></div>
    <div class="xpbar" role="progressbar" aria-label="XP toward your next avatar unlock" aria-valuemin="${prevXp}" aria-valuemax="${nextUp[0]}" aria-valuenow="${S.xp}"><i style="width:${pct}%"></i></div></div>`
   :`<p class="small" data-testid="xp-note">You have <b>${S.xp} XP</b>. Everything is unlocked!</p>`)+
  seg('avtab',k,[['eyes','Eyes'],['hair','Hair'],['smiles','Smiles'],['outfit','Outfits'],['hats','Hats']],'What to change')+body+
  `<button class="btn primary" data-go="profile">Done</button>`;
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
  snapQ=snapQ.filter(j=>!$('screen').querySelector(`img[data-snap="${j[0]}"]`));
  $('screen').innerHTML=screens[S.screen]();
  const cur=TAB_OF[S.screen]||'home',tabs=$('tabs'),keys=Object.keys(TABS);
  if(!tabs.firstChild)tabs.innerHTML='<span class="ind" aria-hidden="true"></span>'+keys.map(k=>`<button data-go="${k}" data-testid="nav-${k}">${k=='profile'?'<span class="tabav"></span>':I(P[TABS[k][1]],22)}${TABS[k][0]}</button>`).join('');
  tabs.querySelectorAll('button').forEach((b,i)=>keys[i]==cur?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  tabs.querySelector('.ind').style.transform=`translateX(${keys.indexOf(cur)*100}%)`;
  paintTabAvatar();
  if(S.screen=='avatar'&&A3&&$('av3d'))A3.mountStage($('av3d'),avCfg(),{hop:S.avHop});else if(A3)A3.unmountStage();
  S.avHop=false;
  pumpSnaps();
  renderModal();
  animateScore();
  const f=$('nameInput')||$('renameIn'); if(f){f.focus();f.select()}
}
// The Profile tab shows your avatar's head instead of a person icon.
let tabAvKey='';
function paintTabAvatar(){const el=document.querySelector('#tabs .tabav');if(!el)return;const key=(A3?'3':'2')+JSON.stringify(avCfg());if(key==tabAvKey)return;tabAvKey=key;el.innerHTML=avImg({},{size:26,view:'head'})}
function animateScore(){
  const n=document.querySelector('[data-count]'),c=document.querySelector('[data-ring]');if(!n)return;
  const end=+n.dataset.count;if(matchMedia('(prefers-reduced-motion: reduce)').matches){c.style.strokeDashoffset=c.dataset.ring;return}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.strokeDashoffset=c.dataset.ring}));
  const t0=performance.now(),step=t=>{const k=Math.min(1,(t-t0)/1100);n.textContent=Math.round(end*(1-Math.pow(1-k,3)));if(k<1&&n.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)}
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
function startPractice(type){S.type=type;S.length=T[type].len;S.phase='talk';S.qn=0;S.speaker=0;S.segs=[];S.auto=true;S.rec='idle';S.secs=0;S.leaveOK=true;go('practice')}
// Snapshot what is unlocked, apply a change, then announce any new level or badge.
// into: a list to fill with celebration cards (the results page); otherwise a toast each.
function reward(change,into){
  const lv=lvlOf(S.xp).n,had=new Set(BADGES.filter(won).map(b=>b.id)),looks=new Set(openLooks());change();
  const now=lvlOf(S.xp).n,star=`<span class="cel-star">${I(P.star,30,1.6)}</span>`;
  if(now>lv)into?into.push({title:`Level ${now} reached!`,text:`You unlocked ${LEVEL_REWARDS[now-1].charAt(0).toLowerCase()+LEVEL_REWARDS[now-1].slice(1)}.`,art:star})
    :toast(`Level ${now} reached · ${LEVEL_REWARDS[now-1]} unlocked`,true);
  const fresh=openLooks().filter(x=>!looks.has(x)).map(x=>{const [k,i]=x.split(':');return [k,+i]});   // one card for all new looks
  const order=['outfit','hat','hair','glasses','beard'],rank=c=>(order.indexOf(c)+1||9);fresh.sort((x,y)=>rank(x[0])-rank(y[0]));   // outfits first
  const names=fresh.map(([c,j])=>LOOKS[c][j]),list=names.length>2?`${names[0]}, ${names[1]} and ${names.length-2} more`:names.join(' and ');
  if(fresh.length){const [k,i]=fresh[0],title=`New look${fresh.length>1?'s':''} unlocked: `+list;
    into?into.push({title,text:'Your XP paid off. Try it on your avatar.',art:avImg({[k]:i},{size:52,view:k=='outfit'?'body':k=='eyes'?'bust':'head',cls:'round light'}),go:'avatar',goLabel:'Try it on',tab:TAB_OF_SLOT[k]||'eyes'}):toast(title,true)}
  BADGES.filter(b=>won(b)&&!had.has(b.id)).forEach(b=>{S.badgeDates[b.id]='Today';into?into.push({title:'Badge unlocked: '+b.name,text:b.desc,art:badgeArt(b,52)}):toast('Badge unlocked: '+b.name,true)});
}
function tick(){ // pretend recording: bars move, clock runs. No microphone involved.
  let n=0;recTimer=setInterval(()=>{
    const w=$('wave');if(!w)return stopRec();
    for(const b of w.children)b.style.height=(6+Math.random()*48)+'px';
    if(++n%8==0){S.secs++;$('timer').textContent=clock(S.secs);if(S.group>1)speakSecond()}
  },125);
}
// Group: pretend speaker detection hands over every 6 seconds of the talk; a tap corrects it.
function speakSecond(){
  if(S.auto&&S.phase=='talk'&&S.secs%6==0&&S.speaker<S.group-1){S.speaker++;hooks.event('speaker_change',{detail:pname(S.speaker)+' (detected)'})}
  const last=S.segs[S.segs.length-1];last&&last[0]==S.speaker?last[1]++:S.segs.push([S.speaker,1]);showSpeaker();
}
const segHTML=()=>S.segs.map(([k,n])=>`<i style="flex:${n};background:${PCOL[k]}"></i>`).join('');
function showSpeaker(){
  document.querySelectorAll('[data-act=speaker]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i==S.speaker));
  const w=$('wave'),l=$('segline');if(w)w.style.setProperty('--pc',PCOL[S.speaker]);if(l)l.innerHTML=segHTML();
}
function toQa(){const c=$('qaCard'),sc=$('screen');if(c)sc.scrollTop+=c.getBoundingClientRect().top-sc.getBoundingClientRect().top-12}
const setLen=v=>{v=Math.round(+v);S.length=Math.min(120,Math.max(1,isFinite(v)&&v?v:S.length));const i=$('lenIn');if(i)i.value=S.length};
const acts={
 pickType(el){startPractice(el.dataset.type)},
 startChallenge(){const c=CHALLENGES[S.chal].start;if(c.qa)S.qa=1;if(c.video)S.video=1;if(c.group)S.group=S.groupN;hooks.event('challenge_start',{detail:CHALLENGES[S.chal].title});c.type?startPractice(c.type):go('choose')},
 shuffle(){S.prompt=(S.prompt+1+Math.floor(Math.random()*(PROMPTS.length-1)))%PROMPTS.length;$('promptText').textContent=PROMPTS[S.prompt]},
 grpStep(el){S.group=S.groupN=Math.min(5,Math.max(2,S.group+ +el.dataset.d));render()},
 setMode(el){S.mode=el.dataset.m;refreshHistory()},
 speaker(el){S.speaker=+el.dataset.i;S.auto=false;showSpeaker();hooks.event('speaker_change',{detail:pname(S.speaker)+' (tapped)'})},
 startQa(){S.phase='qa';S.qn=0;render();hooks.event('qa_start');toQa()},
 nextQ(){S.qn++;render();hooks.event('qa_next',{detail:'question '+(S.qn+1)});toQa()},
 toggleType(el){S.show[el.dataset.type]=!S.show[el.dataset.type];refreshHistory()},
 celebrated(el){const [c]=S.celebrate.splice(+el.dataset.i,1);hooks.event('points_notification_dismissed',{detail:c.title+' (closed)'});   // closes only this card
  if(el.dataset.go2){S.avTab=el.dataset.tab;go(el.dataset.go2)}else{const sc=$('screen'),y=sc.scrollTop;render();sc.scrollTop=y}},
 lenStep(el){setLen(S.length+ +el.dataset.d)},
 rec(){if(S.rec=='on'){stopRec();S.rec='paused';render();hooks.event('record_pause')}else{const ev=S.rec=='paused'?'record_resume':'record_start';S.rec='on';render();tick();hooks.event(ev,{detail:(S.video?'audio + video':'audio only')+(S.group>1?`, group of ${S.group}`:'')+(S.qa?', Q&A on':'')})}},
 finish(){
  stopRec();S.rec='review';render();hooks.event('record_finish',{detail:`${S.secs}s recorded`});
  setTimeout(()=>{if(S.rec!='review'||S.screen!='practice')return;
   const t=T[S.type],s=sess(S.type=='prompt'?PROMPTS[S.prompt]:`${t.name} ${S.group>1?'group ':''}practice`,S.type,'Today',t.score,S.length,!!S.video,{group:S.group,qa:!!S.qa});
   S.cur=s;S.bonus=true;S.leaveOK=true;S.celebrate=[];
   const ch=!S.chDone&&CHALLENGES[S.chal].test(s);
   if(ch){S.celebrate.push({title:'Daily challenge done!',text:`${CHALLENGES[S.chal].title}: +${CH_XP} bonus XP.`,art:`<span class="cel-star">${I(P.target,30,1.6)}</span>`});hooks.event('challenge_complete',{detail:CHALLENGES[S.chal].title})}
   reward(()=>{S.sessions.unshift(s);S.xp+=60+(ch?CH_XP:0);S.streak+=1;if(ch)S.chDone=true},S.celebrate);   // +50 for the practice, +10 for the streak day
   go('results');S.celebrate.forEach(c=>hooks.event('points_notification_shown',{detail:c.title}));
  },1500);
 },
 review(el){S.from='results';go('session');if(S.bonus){S.bonus=false;reward(()=>{S.xp+=20;S.reviews+=1})}
  const sec=el?.dataset.sec&&$('sec-'+el.dataset.sec),sc=$('screen');   // a skill row opens the feedback at that skill
  if(sec)sc.scrollTop+=sec.getBoundingClientRect().top-sc.getBoundingClientRect().top-8},
 again(){startPractice(S.cur.type)},
 rename(){S.renaming=true;render()},
 saveRename(){const v=$('renameIn').value.trim();if(v)S.cur.name=v;S.renaming=false;render();toast('Session renamed')},
 clearFilters(){S.q='';S.mode='all';Object.keys(S.show).forEach(k=>S.show[k]=true);render()},
 replay(el){if(el.classList.contains('playing'))return;const label=el.innerHTML;el.classList.add('playing');el.textContent='Playing from '+el.dataset.at+'…';
  if(S.cur?.video){const c=document.createElement('div');c.className='clip';c.dataset.testid='replay-clip';c.innerHTML=`${I(P.user,44,1.25)}<span class="clip-t">${I(P.play,12)} ${el.dataset.at}</span><span class="clip-note">Sample clip</span><i></i>`;el.after(c);setTimeout(()=>c.remove(),3000)}
  setTimeout(()=>{el.classList.remove('playing');el.innerHTML=label},3000)},
 editName(){if(S.screen!='profile')go('profile');S.editName=true;render()},
 saveName(){const v=$('nameInput').value.trim();if(v)S.name=v;S.editName=false;render()},
 discard(){hooks.event('record_cancel',{detail:`${S.secs}s recorded`});S.leaveOK=true;S.modal=null;go(S.pending||'choose')},
 howScore(el){S.modal={kind:'howScore',id:el.dataset.skill};renderModal()},
 closeModal(){S.modal=null;renderModal()},
 scrim(){if(S.modal)acts.closeModal()},
 avRandom(){const pick=k=>{const ok=OPTS[k].map((x,i)=>i).filter(i=>isOpen(k,i));return ok[Math.floor(Math.random()*ok.length)]},rnd=n=>Math.floor(Math.random()*n);
  Object.keys(OPTS).forEach(k=>S[k]=pick(k));Object.assign(S,{head:rnd(HEADS.length),topc:rnd(CLOTH.length),botc:rnd(CLOTH.length),hatc:rnd(CLOTH.length),hairc:rnd(HAIRC.length)});
  S.avHop=true;keepScroll(render)}
};
const keepScroll=fn=>{const sc=$('screen'),y=sc.scrollTop;fn();sc.scrollTop=y};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-go],[data-act],[data-open],[data-badge],[data-set],[data-rem],[data-avtab]');
  if(!el||el.disabled)return;
  if(el.dataset.act=='scrim'&&e.target!==el)return;
  if(el.classList.contains('back'))hooks.event('back',{detail:'in-app back to '+el.dataset.go});
  if(el.dataset.go)go(el.dataset.go);
  else if(el.dataset.act)acts[el.dataset.act](el);
  else if(el.dataset.open){S.cur=S.sessions.find(s=>s.id==el.dataset.open);S.from='history';go('session')}
  else if(el.dataset.badge){S.modal={kind:'badge',id:el.dataset.badge};renderModal()}
  else if(el.dataset.set){const[k,v]=el.dataset.set.split(':');S[k]=+v;if(S.screen=='avatar'){S.avHop=true;keepScroll(render)}else render()}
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
setTimeout(loadA3,250);   // the 3D avatar code arrives after the first paint
