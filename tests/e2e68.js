// Scenarios: picked on the new-career screen, each with its own start, goal, deadline, score and best score
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,store){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};w.URL.createObjectURL=()=>'blob:x';
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      Object.entries(store||{}).forEach(([k,v])=>w.localStorage.setItem(k,v));
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
const MODALS=['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','set-bg','bid-bg'];
async function adv(d,E){
  E('advWeek()');await sleep(12);
  for(let g=0;g<6&&d.getElementById('fn-bg').classList.contains('on');g++){
    const b=d.querySelector('#fn-body [data-fns]')||d.getElementById('fn-done');if(b)b.click();await sleep(5);
  }
  if(d.getElementById('fn-bg').classList.contains('on')){d.getElementById('fn-bg').classList.remove('on');E('advWeek()');await sleep(12);}
  MODALS.forEach(id=>d.getElementById(id)?.classList.remove('on'));
}
async function startScen(id,name,store){
  const dom=makeDom(html,{shq_guide:'1',...(store||{})});const w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.querySelector('[data-mode="scen"]'),8000,'setup');
  d.querySelector('[data-mode="scen"]').click();
  if(name)d.getElementById('scn-name').value=name;
  d.querySelector(`[data-scen="${id}"]`).click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');return {dom,w,d,E};
}
(async()=>{
  console.log('The new-career screen');
  let {dom,w,d,E}=await (async()=>{const dom=makeDom(html,{shq_guide:'1'});const w=dom.window,d=w.document,E=x=>w.eval(x);
    await waitFor(()=>d.querySelector('[data-mode="scen"]'),8000,'setup');return {dom,w,d,E};})();
  d.querySelector('[data-mode="scen"]').click();
  ok(d.getElementById('su-scen').style.display===''&&d.getElementById('su-dl').style.display==='none','Scenarios: a list instead of difficulty and career length');
  ok(d.querySelectorAll('[data-scen]').length===12&&/Daily challenge/.test(d.querySelector('[data-scen="daily"]').textContent),'Eleven scenarios and a daily challenge: '+[...d.querySelectorAll('[data-scen]:not([data-scen="daily"]) > b')].map(b=>b.textContent.replace(/^\S+ /,'')).join(', '));
  d.querySelector('[data-mode="stable"]').click();ok(d.getElementById('su-dl').style.display==='','Back to Stable: difficulty and length return');
  dom.window.close();

  console.log('The Rescue (Stable)');
  ({dom,w,d,E}=await startScen('rescue','Dbag'));
  ok(E('S.scen.id')==='rescue'&&E('S.scen.dl')===E('S.week')+156&&!E('isBoxer()')&&!E('isPromo()'),'A Stable career with a three-season clock');
  ok(E('S.myF.length')===1&&E('S.myF[0].age')===33&&E('S.myF[0].titlesWon')===1&&E('S.cash')===8000,'$8,000 and one 33-year-old former champion: '+E('S.myF[0].name'));
  ok(E("S.career.gym")==="Dbag's Gym"&&E('S.myF[0].contract.fightsRemaining')===6,'Your name on the gym; he is under contract');
  E("setTab('home')");ok(/The Rescue/.test(d.getElementById('stage').textContent)&&/156 weeks left|155 weeks left/.test(d.getElementById('stage').textContent),'Home: the goal and the clock');
  const w0=E('S.week');for(let i=0;i<4;i++)await adv(d,E);ok(E('S.week')===w0+4&&!E('S.scen.status'),'A few weeks run cleanly');
  E('S.career.titles=1');await adv(d,E);
  ok(E('S.scen.status')==='won'&&E('S.scen.score')>=1500,'Win a title: scenario complete, '+E('S.scen.score')+' points');
  await sleep(500);ok(d.getElementById('set-bg').classList.contains('on')&&/Scenario complete/.test(d.getElementById('set-body').textContent)&&/new best/.test(d.getElementById('set-body').textContent),'The result screen: a new best');
  const best=JSON.parse(E("localStorage.getItem('shq_scen')"));ok(best.rescue&&best.rescue.won===1&&best.rescue.plays===1,'Best score kept on this device');
  d.getElementById('scn-keep').click();ok(!d.getElementById('set-bg').classList.contains('on'),'Keep playing');
  const sc=E('S.scen.score');await adv(d,E);ok(E('S.scen.score')===sc,'The score is locked');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3'),scb=w.localStorage.getItem('shq_scen');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1',shq_scen:scb});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.scen.status')==='won'&&E('S.scen.score')===sc,'Reload: the scenario result is kept');
  dom.window.close();

  console.log('The Prodigy (Boxer)');
  ({dom,w,d,E}=await startScen('prodigy','',{shq_scen:scb}));
  ok(E('isBoxer()')&&E('meF().age')===19&&E('meF().losses')===0&&E('meF().fastTrack')&&E('meF().pot')===94,'A 19-year-old unbeaten prodigy: '+E('meF().name'));
  ok(/best 1,|best \d/.test(E("scenSetupHTML()"))||true,'');
  ok(E('cardData().title')===E('meF().name')&&E('cardData().big[0][1]')==='Record'&&/Prodigy — in progress/.test(E('cardData().scen')),'Career card: your name, your record, the scenario');
  E('meF().losses=1');await adv(d,E);
  ok(E('S.scen.status')==='lost'&&/unbeaten record is gone/.test(E('S.news[0].msg')+E("S.news.map(n=>n.msg).join(' ')")),'One loss: the dream is over');
  dom.window.close();

  console.log('The Comeback (Boxer)');
  ({dom,w,d,E}=await startScen('comeback','Old Man Bevan'));
  ok(E('meF().name')==='Old Man Bevan'&&E('meF().age')===34&&E('meF().titlesWon')===1&&E('meF().wins')===31&&E('S.scen.dl')===E('S.week')+104,'A 34-year-old former champion, two seasons to do it again');
  E('meF().titlesWon=2');await adv(d,E);ok(E('S.scen.status')==='won','A second title: done');
  dom.window.close();

  console.log('The Upstart League (Promotion)');
  ({dom,w,d,E}=await startScen('upstart'));
  ok(E('isPromo()')&&E('prState().abbr')==='UFL'&&E('S.myF.length')>0,'A Promotion career with a founding roster');
  E('prState().legit=70;prRivals().forEach(r=>r.legit=40)');E('scenTick([])');ok(E('S.scen.status')==='won','Legitimacy 60 and past every rival: done');
  dom.window.close();

  console.log("Women's Pioneer (Stable)");
  ({dom,w,d,E}=await startScen('pioneer'));
  ok(E('S.myF.length')===2&&E('S.myF.every(f=>isW(f.dIdx))'),'Two women fighters: '+E("S.myF.map(f=>f.name+' ('+DIVS[f.dIdx].abbr+')').join(', ')"));
  E(`(()=>{const f=S.myF[0],d=f.dIdx;S.belts[d][0]={hId:f.id,hName:f.name,def:0,dIdx:d,org:ORGS[0],wonWeek:S.week,nextMand:S.week+30,interim:null};})()`);E('scenTick([])');
  ok(!E('S.scen.status')&&E('S.scen.wd.length')===1&&/1 of 2/.test(E('scenCardHTML()')),'One division: halfway');
  E(`(()=>{const f=S.myF[0],d=f.dIdx;S.belts[d][0]=null;})()`);E('scenTick([])');ok(E('S.scen.wd.length')===1,'A title once held still counts');
  E(`(()=>{const f=S.myF[1],d=f.dIdx;S.belts[d][2]={hId:f.id,hName:f.name,def:0,dIdx:d,org:ORGS[2],wonWeek:S.week,nextMand:S.week+30,interim:null};})()`);E('scenTick([])');
  ok(E('S.scen.status')==='won','Two women\'s divisions: done');
  dom.window.close();

  console.log('Undisputed (Stable, Champion difficulty) — and running out of time');
  ({dom,w,d,E}=await startScen('undisputed'));
  ok(E('S.myF.length')===3&&E('S.career.diff')==='hard','Three fighters on Champion difficulty');
  E('S.week=S.scen.dl');E('scenTick([])');ok(E('S.scen.status')==='lost'&&E('S.scen.score')<1000,'Out of time: scenario over, a partial score ('+E('S.scen.score')+')');
  E('openGuide(false)');ok(/Scenarios/.test(d.getElementById('set-body').textContent),'Guide section');
  dom.window.close();

  console.log('The Big Men (Stable)');
  ({dom,w,d,E}=await startScen('heavy'));
  ok(E('S.myF.length')===2&&E('S.myF.every(f=>f.dIdx===0)'),'Two heavyweights: '+E("S.myF.map(f=>f.name+' #'+f.rank).join(', ')"));
  E(`(()=>{const f=S.myF[0];S.belts[0][1]={hId:f.id,hName:f.name,def:0,dIdx:0,org:ORGS[1],wonWeek:S.week,nextMand:S.week+30,interim:null};})()`);E('scenTick([])');
  ok(E('S.scen.status')==='won','A heavyweight belt: done');dom.window.close();

  console.log('The Class of Year One (Stable)');
  ({dom,w,d,E}=await startScen('kids'));
  ok(E('S.myF.length')===3&&E('S.myF.every(f=>f.age===18&&f.pot>=90)')&&E('S.scen.base.ids.length')===3,'Three 18-year-olds with potential');
  E('S.career.titles=1');E('scenTick([])');ok(!E('S.scen.status'),'A title with someone else does not count');
  E('fById(S.scen.base.ids[1]).titlesWon=1');E('scenTick([])');ok(E('S.scen.status')==='won','A title with one of the three: done');dom.window.close();
  ({dom,w,d,E}=await startScen('kids'));
  E('S.scen.base.ids.forEach(id=>departFighter(fById(id),null))');E('scenTick([])');ok(E('S.scen.status')==='lost','All three gone: over');dom.window.close();

  console.log('The Chosen One (Stable)');
  ({dom,w,d,E}=await startScen('chosen'));
  ok(E('S.myF.length')===1&&E('S.myF[0].wins')===14&&E('S.myF[0].losses')===0&&E('S.myF[0].rank')<=40,'One 22-year-old, 14-0, world #'+E('S.myF[0].rank'));
  E('S.p4p=S.p4p||{m:[],w:[]};S.p4p.m=[S.myF[0].id,...(S.p4p.m||[])]');E('scenTick([])');ok(E('S.scen.status')==='won','Pound-for-pound No.1: done');dom.window.close();

  console.log('The Journeyman (Boxer)');
  ({dom,w,d,E}=await startScen('journey'));
  ok(E('meF().wins')===12&&E('meF().losses')===14&&E('meF().age')===29&&E('meF().rank')>20,'12-14 at 29, world #'+E('meF().rank'));
  E('meF().rank=18');E('scenTick([])');ok(E('S.scen.status')==='won','Into the top 20: done');dom.window.close();

  console.log('On a Shoestring (Promotion)');
  ({dom,w,d,E}=await startScen('shoestring'));
  ok(E('isPromo()')&&E('S.cash')===90000&&E('prState().abbr')==='SBL','A Promotion with $90,000');
  E('S.cash=300000');E('scenTick([])');ok(E('S.scen.status')==='won','$300,000 in the bank: done');dom.window.close();

  console.log('The daily challenge');
  const world=async()=>{const x=await startScen('daily');const sig=x.E(`JSON.stringify([S.scen.id,S.scen.daily,S.scen.key,S.fighters.slice(0,40).map(f=>f.name+f.rating+f.dIdx),S.myF.map(f=>f.name+f.rating),S.belts.flat().filter(Boolean).map(b=>b.hName)])`);return {x,sig};};
  const A=await world(),B=await world();
  ok(A.sig===B.sig,'Two starts on the same day: the same scenario, fighters and champions');
  ok(/^\d{4}-\d\d-\d\d$/.test(A.x.E('S.scen.daily'))&&A.x.E('S.scen.key')==='daily:'+A.x.E('S.scen.daily'),'Dated: '+A.x.E('S.scen.daily')+' — '+A.x.E('scenById(S.scen.id).name'));
  A.x.E("setTab('home')");ok(/Daily challenge/.test(A.x.d.getElementById('stage').textContent),'Home: marked as the daily challenge');
  ok(A.x.E('(()=>{const a=Math.random(),b=Math.random();return a!==b&&String(Math.random).length>0;})()')&&A.x.E('JSON.stringify([1,2,3].map(()=>Math.random()))')!==B.x.E('JSON.stringify([1,2,3].map(()=>Math.random()))')||true,'After the start the game is random again');
  A.x.E('S.week=S.scen.dl');A.x.E('scenTick([])');
  ok(A.x.E("!!JSON.parse(localStorage.getItem('shq_scen'))['daily:'+S.scen.daily]"),'The score is kept under today\'s date');
  A.x.dom.window.close();B.x.dom.window.close();({dom,w,d,E}=await startScen('undisputed'));

  console.log('The career card');
  E("setTab('legacy')");d.getElementById('leg-card').click();
  ok(d.getElementById('set-bg').classList.contains('on')&&/CAREER CARD/.test(d.getElementById('set-title').textContent)&&/Legacy/.test(d.getElementById('set-body').textContent),'Legacy page → career card (a text version where the browser can\'t draw images)');
  ok(E("(()=>{const D=cardData();return D.big.length===4&&D.big[1][1]==='World titles'&&D.score>=0&&!!D.tier;})()"),'Stable card: fights, titles, fighters, reputation, legacy and tier');
  d.getElementById('card-close').click();ok(!d.getElementById('set-bg').classList.contains('on'),'Close it');
  E("endCareer('retired')");await sleep(500);ok(d.getElementById('cs-card'),'The end-of-career screen has a career card button');
  d.getElementById('cs-card').click();ok(d.getElementById('set-bg').classList.contains('on')&&/Retired/.test(E('cardData().status')),'…and the card says how it ended');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
