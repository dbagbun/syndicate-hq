// Stable stories: first win, slump, rival gyms circling, title shot, the belt, last dance, the mentor, the money crunch and the investor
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
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  w.localStorage.setItem('shq_guide','1');
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  const tick=()=>E('S.sst&&(S.sst.pend=S.sst.pend);S.week+=3;sstTick([])');
  const pend=()=>E('S.sst.pend&&S.sst.pend.id');
  E('sst();S.myF.forEach(f=>fsty(f));S.cash=200000');
  const F=E('S.myF[0].id'),G=E('S.myF[1].id');
  E(`S.myF.forEach(f=>{f.age=Math.min(f.age,29);if(divLimit(f.dIdx))f.walkLb=divLimit(f.dIdx)*1.05;});`); // no veteran/kid pairing yet

  console.log('First win for the gym');
  E(`(()=>{const f=fById(${F});f.wins++;f.hist=[{week:S.week,opp:'X',r:'W',method:'UD'},...(f.hist||[])];})()`);
  tick();ok(pend()==='firstwin'&&E('S.sst.pend.fid')===F,'First win in your colours: a story moment');
  const ci=E("buildInbox().findIndex(i=>/FIRST WIN FOR THE GYM/.test(i.title))");ok(ci>=0&&E(`buildInbox()[${ci}].btns.length`)===2,'In the inbox with two choices');
  const tp=E(`fById(${F}).trainPts||0`);E(`buildInbox()[${ci}].btns[1].fn()`);
  ok(E(`fById(${F}).trainPts`)===tp+3&&!E('S.sst.pend')&&E('S.sst.log.length')===1,'"Keep him humble": three training points, written into the story');
  E('sstTick([])');ok(!E('S.sst.pend'),'Three weeks between moments');

  console.log('The slump');
  E(`(()=>{const f=fById(${F});f.losses+=3;f.hist=[{r:'L'},{r:'L'},{r:'L'},...f.hist];f.morale=40;f.sty.base-=3;})()`);
  tick();ok(pend()==='slump'&&E('S.sst.pend.fid')===F,'Three losses in four: the slump');
  E('sstChoose(0)');ok(E(`fById(${F}).sty.stood`)&&E(`fById(${F}).morale`)>=54,'"Stand by him": his morale comes back, and you stood by him');
  tick();ok(pend()!=='slump','Not again straight away');E('S.sst.pend=null');

  console.log('Rival gyms circling');
  E(`(()=>{const g=fById(${G});g.streak=5;g.rank=18;g.contract.fightsRemaining=3;g.contract.cut=.33;})()`);
  tick();ok(pend()==='tempted'&&E('S.sst.pend.fid')===G,'Four straight wins and top 25: rival gyms circling');
  E('sstChoose(0)');ok(E(`fById(${G}).contract.cut`)===.3,'"A better deal": his cut drops to 30%');

  console.log('The belt');
  E(`(()=>{const f=fById(${F}),d=f.dIdx;S.belts[d][0]={hId:f.id,hName:f.name,def:0,dIdx:d,org:ORGS[0],wonWeek:S.week,nextMand:S.week+40,interim:null};})()`);
  tick();ok(pend()==='champ','World champion');
  E('sstChoose(1)');ok(E('S.sst.loyalTitle')===1&&E("goalList().some(g=>g.id==='stloyal')"),'He was the fighter you stood by: Loyalty Pays');
  E(`(()=>{const f=fById(${F});f.age=34;f.wear=60;})()`);tick();ok(pend()==='lastdance','34 and slowing: the last dance');
  E('sstChoose(0)');ok(E(`fById(${F}).myFighter&&fById(${F}).retireTalk>S.week`),'"One more run"');

  console.log('The veteran and the kid');
  E(`(()=>{const v=fById(${F}),k=fById(${G});k.age=21;k.dIdx=v.dIdx;v.rank=30;if(divLimit(k.dIdx))k.walkLb=divLimit(k.dIdx)*1.05;})()`);
  tick();ok(pend()==='mentor','A veteran and a kid in the same weight: the mentor moment');
  const kt=E(`fById(${G}).trainPts||0`);E('sstChoose(0)');ok(E(`fById(${G}).trainPts`)===kt+6,'Paired up: the kid gets six training points');

  console.log('Money');
  E('S.cash=4000;S.sponsorInc=0');tick();ok(pend()==='crunch','Cash running out: money is tight');
  const c0=E('S.cash'),inv=E('sstInvest()');E('sstChoose(0)');
  ok(E('S.cash')===c0+inv&&E('S.sst.inv.share')===.15,'Took the investor\'s money: '+E('money(sstInvest())'));
  ok(E('JSON.stringify(sstInvLine([{v:10000},{v:-2000}]))').includes('-1500'),'He takes 15% of fight-night income');
  E('S.sst.inv.until=S.week;sstTick([])');ok(!E('S.sst.inv'),'…for a year');

  console.log('Loose ends');
  E(`S.sst.pend={id:'firstwin',fid:${G}};departFighter(fById(${G}),null)`);
  ok(!E("buildInbox().some(i=>i.icon==='📖')")&&!E('S.sst.pend'),'A fighter who leaves takes his pending moment with him');
  E("setTab('gym')");ok(/STORIES FROM THE GYM/.test(d.getElementById('stage').textContent),'Gym page: stories from the gym');
  E('openGuide(false)');ok(/Stories from the gym/.test(d.getElementById('set-body').textContent)&&!/Your story \(Boxer mode\)/.test(d.getElementById('set-body').textContent),'Guide: the Stable section, not the Boxer one');
  d.getElementById('set-bg').classList.remove('on');

  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.sst.log.length')>=6&&E(`fById(${F}).sty.stood`)&&E('S.sst.loyalTitle')===1,'Reload: the stories are kept');
  const w0=E('S.week');for(let i=0;i<14&&E('S.week')<w0+6;i++)await adv(d,E);
  ok(E('S.week')>=w0+6,'Six more weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
