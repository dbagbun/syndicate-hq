// Fighter profile: tabs, scouting report, ratings out of 20, the full fight record and its saving; she/her
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  const w=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.localStorage.setItem('shq_guide','1');}}).window;
  const d=w.document,E=x=>w.eval(x);
  const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
  await waitFor(()=>d.getElementById('su-go'),'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init');

  const prof=id=>d.getElementById(id),txt=id=>prof(id).textContent,tab=t=>d.querySelector(`[data-pt="${t}"]`).click(),shown=()=>d.querySelector('#prof-bg .ppane.on').dataset.p;

  console.log('The tabbed profile');
  E(`window.me=S.myF.find(f=>!isFem(f))||S.myF[0];window.them=S.rankings[me.dIdx].find(f=>!f.myFighter);showProfile(me)`);
  ok([...d.querySelectorAll('#prof-tabs button')].map(b=>b.textContent).join()==='Overview,Attributes,Record,Career,Training','Your fighter has five tabs');
  ok(shown()==='overview'&&/Scouting report/.test(txt('prof-scout'))&&/Strengths/.test(txt('prof-scout'))&&/Weaknesses/.test(txt('prof-scout')),'Overview opens on the scouting report');
  tab('career');ok(shown()==='career'&&/Market value/.test(txt('prof-career')),'Career tab');
  tab('camp');E('showProfile(me)');ok(shown()==='camp','The tab is remembered when the profile is redrawn');
  E('showProfile(them)');
  ok(!d.querySelector('[data-pt="camp"]')&&shown()==='overview'&&/How to beat/.test(txt('prof-scout'))===E('pfScout(them).plan.length>0'),'Someone else\'s fighter: no training tab, advice on beating him');

  console.log('Ratings out of 20');
  ok(E('Object.values(pfAttrs(me)).every(v=>v>=1&&v<=20)')&&E('Object.keys(pfAttrs(me)).length===10'),'Ten ratings, all 1 to 20');
  E(`window.weak=JSON.parse(JSON.stringify({...them,nat:them.nat,id:-5}));weak.nat=them.nat;weak.chin=25;weak.power=30`);
  ok(E("pfScout(weak).bad.includes('KD')&&pfScout(weak).plan.some(p=>/dropped/.test(p))"),'A weak chin shows as a weakness, with how to use it');
  ok(d.querySelectorAll('#prof-attrs .tb-r').length===10&&d.querySelectorAll('#prof-attrs .tb-bar em').length===10,'Each with the division average marked');

  console.log('The fight record');
  E(`me.bl=[];me.hist=[];window.before=[them.wins,them.losses];window.res=simulate(me,them);recordBout(me,them,res,{title:true,orgs:['WBA']})`);
  ok(E('me.bl.length===1&&me.bl[0][1]===them.name&&them.bl[0][1]===me.name'),'Both men get the bout');
  ok(E('me.bl[0][3]===before[0]&&me.bl[0][4]===before[1]'),'With the opponent\'s record going in');
  ok(E("me.bl[0][6]==='D'?them.bl[0][6]==='D':me.bl[0][6]!==them.bl[0][6]"),'One result each');
  E('showProfile(me)');tab('record');
  ok(shown()==='record'&&txt('prof-hist').includes(E('them.name'))&&/WBA title/.test(txt('prof-hist')),'The record tab lists it, title and all');
  d.querySelector('#prof-hist [data-pf]').click();ok(txt('prof-name').includes(E('them.name')),'An opponent\'s name opens their profile');
  E(`me.bl=[];me.hist=[{week:1,opp:'Old Opponent',r:'W',method:'UNANIMOUS DECISION'}];showProfile(me)`);
  ok(/Old Opponent/.test(txt('prof-hist'))&&/UD/.test(txt('prof-hist')),'Saves from before the log still show their recent fights');
  E(`them.bl=Array.from({length:40},(_,i)=>[i+1,'X'+i,0,1,1,0,'W','KO',1,'',0]);me.bl=them.bl.slice();window.sv=JSON.parse(JSON.stringify(serializeGame()))`);
  ok(E('sv.fighters.find(f=>f.id===them.id).bl.length===4&&sv.fighters.find(f=>f.id===me.id).bl.length===40'),'Saves keep your fighters\' full record and the last four of anyone else\'s');

  console.log('Women read she and her');
  E(`window.w=S.fighters.find(f=>isFem(f)&&!f.myFighter)`);
  ok(E("gtx(w.name.toUpperCase()+' WANTS HIM')").endsWith('WANTS HER'),'Headings in capitals too');
  E('showProfile(w)');ok(!/\b(he|his|him)\b/i.test(txt('prof-scout')+txt('prof-meta')),'Her profile');
  ok(E("mgrOf(Object.assign({},w,{mgr:{type:'family',name:'His brother, Sam Cole',rel:50}})).name")==='Her uncle, Sam Cole','Her manager is never a "sister" with a man\'s name');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
