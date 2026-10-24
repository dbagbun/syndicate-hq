// Boxer career choices: several offers, waiting for better, call-outs both ways, managers and promoters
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
  await waitFor(()=>d.querySelector('[data-mode="boxer"]'),8000,'setup');
  console.log('A pro career');
  d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();
  d.getElementById('bx-name').value='Danny Bevan';d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  ok(E('isBoxer()')&&!E('S.boxerAm'),'Boxer mode, straight into the pros');
  ok(E("navTabs(NAV[1]).includes('team')")&&E('bx().mgr')==='pro'&&E('cutOf(meF())')===.75,'Team tab; a pro manager; you keep 75%');
  E("setTab('team')");ok(/YOUR TEAM/.test(d.getElementById('bcast-txt').textContent)&&/Call someone out/.test(d.getElementById('stage').textContent),'Team screen: manager, promoter, call-outs');

  console.log('Several offers at once');
  E('meF().coolUntil=0;meF().injury=null;S.offers=[];bx().genWk=-1;genOffers()');
  const kinds=JSON.parse(E('JSON.stringify(S.offers.filter(o=>o.fighter===meF()).map(o=>o.bx))'));
  ok(kinds.length===3&&new Set(kinds).size>=2,'Three offers of different kinds: '+kinds.join(', '));
  E("setTab('offers')");ok(!!d.getElementById('bx-wait')&&/3 offers on the table/.test(d.getElementById('stage').textContent),'Offers page: the count and a wait button');
  ok(E('S.offers.every(o=>o.bxP)'),'Every offer priced by your team');

  console.log('Waiting for better');
  const sp0=E('meF().starPower');
  d.getElementById('bx-wait').click();
  ok(E('S.offers.filter(o=>o.fighter===meF()).length')===0&&E('bx().wait')===1&&E('meF().starPower')<sp0,'Turned them all down: no offers, a little momentum lost');
  E('genOffers()');ok(E('S.offers.filter(o=>o.fighter===meF()).length')===0,'Nothing more this week');
  ok(Math.abs(E('bxPurseMult()')-1.1)<1e-9,'Next offers pay 10% more');
  E('bx().genWk=-1;genOffers()');
  ok(E('S.offers.filter(o=>o.fighter===meF()).some(o=>o.bx==="step")'),'…and a step-up is on the table');

  console.log('Managers');
  ok(!E("bxSetMgr('broker')"),'The power broker won\'t take on a nobody');
  E('meF().starPower=30;S.cash+=50000');const c0=E('S.cash');
  ok(E("bxSetMgr('broker')")&&E('cutOf(meF())')===.7&&E('S.cash')===c0-15000,'Hired the power broker: buy-out paid, you keep 70%');
  ok(!E("bxSetMgr('uncle')"),'Can\'t change again for 13 weeks');
  E('S.offers=[];bx().wait=0;bx().genWk=-1;genOffers()');
  ok(E('S.offers.filter(o=>o.fighter===meF()).length')===4,'Four offers a week with a power broker');

  console.log('Call-outs');
  const me=E('meF().rank');
  const opp=E(`(()=>{const f=S.rankings[meF().dIdx].find(f=>f.rank>meF().rank&&f.rank<=meF().rank+10&&bxOkOpp(meF(),f));return f&&f.id;})()`);
  ok(E(`bxCallChance(meF(),fById(${opp}))`)>E(`bxCallChance(meF(),S.rankings[meF().dIdx].find(f=>f.rank<meF().rank-10&&!f.myFighter)||fById(${opp}))`),'Men below you are keener than men above you');
  let r=null;for(let i=0;i<40&&r!==true;i++){E('bx().callCd=0');r=E(`bxCallOut(fById(${opp}))`);}
  ok(r===true&&E(`S.offers[0].opp.id`)===opp&&E('S.offers[0].callout')&&E('bx().callOpp')===opp,'Call-out accepted: the fight is first on the offers page');
  ok(!!E(`bxCanCall(fById(${opp}))`)&&!E(`bxCallOut(fById(${opp}))`),'One call-out every six weeks');
  E(`bx().inCall={fid:S.rankings[meF().dIdx].find(f=>f.id!==${opp}&&bxOkOpp(meF(),f)).id,exp:S.week+2}`);
  const ci=E("buildInbox().findIndex(i=>/CALLS YOU OUT/.test(i.title))");ok(ci>=0,'Someone calls you out — it\'s in the inbox');
  const n0=E('S.offers.length');E(`buildInbox()[${ci}].btns[0].fn()`);ok(E('S.offers.length')===n0+1&&!E('bx().inCall'),'Accepted: another offer');
  E(`bx().inCall={fid:S.rankings[meF().dIdx].find(f=>bxOkOpp(meF(),f)).id,exp:S.week-1}`);const s1=E('meF().starPower');E('bxTick([])');
  ok(!E('bx().inCall')&&E('meF().starPower')<s1,'Ignoring a call-out costs you with the fans');

  console.log('Promoters');
  E('bx().pitches=[];bxPitch()');ok(E('bx().pitches.length')>=1,'Promoters pitch: '+E('bx().pitches.map(p=>p.n+" "+money(p.bonus)).join(", ")'));
  const pi=E("buildInbox().findIndex(i=>/WANT TO PROMOTE YOU/.test(i.title))");ok(pi>=0,'Pitch in the inbox');
  const pn=E('bx().pitches[0].n'),bonus=E('bx().pitches[0].bonus'),c1=E('S.cash');
  E(`buildInbox()[${pi}].btns[0].fn()`);
  ok(E('bx().prom&&bx().prom.n')===pn&&E('S.cash')===c1+bonus&&E('meF().stable')===pn,'Signed with '+pn+': bonus paid');
  ok(E('bxPurseMult()>BX_MGR[bx().mgr].purse'),'Promoter adds to every purse');
  E('S.offers=[];bx().genWk=-1;genOffers()');ok(E('S.offers.filter(o=>o.fighter===meF()).length')===5,'An extra offer every week');
  E('bxPromAfter(false,false)');ok(E('bx().prom.losses')===1,'A loss counts');
  E('bxPromAfter(false,false)');ok(!E('bx().prom')&&!E('meF().stable'),'Two straight losses: dropped');

  console.log('Fight night');
  E('S.offers=[];bx().genWk=-1;bx().wait=2;genOffers()');
  const o=E('S.offers.findIndex(o=>o.fighter===meF()&&o.eligible)');E(`acceptOffer(S.offers[${o}],true)`);
  ok(E('S.card.some(c=>c.fa===meF()||c.fb===meF())')&&E('S.offers.filter(o=>o.fighter===meF()).length')===0,'Accepted one: the rest are gone');
  E('genOffers()');ok(E('bx().wait')===0,'Booked: the wait is over');
  const w0=E('meF().wins+meF().losses+(meF().draws||0)');
  for(let i=0;i<14&&E('meF().wins+meF().losses+(meF().draws||0)')===w0;i++)await adv(d,E);
  ok(E('meF().wins+meF().losses+(meF().draws||0)')===w0+1,'The fight happened');

  // save & reload
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('bx().mgr')==='broker'&&E('cutOf(meF())')===.7&&E('bx().callCd')>0,'Reload: your team is kept');
  for(let i=0;i<8;i++)await adv(d,E);
  E("setTab('team')");E("setTab('offers')");
  ok(E('isBoxer()'),'Eight more weeks run cleanly');
  ok(!E("goalList().some(g=>g.id==='bxprom')")===false,'Boxer goals in Boxer mode');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
