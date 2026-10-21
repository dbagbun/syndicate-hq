// Chapter 5 tests
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const oldHtml=fs.readFileSync(process.argv[3],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,seed){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,4).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk||E('S.career.ended'),6000,'adv');await sleep(30);closeAll();};
  console.log('Gym chemistry');
  E(`window.A=S.myF[0];window.B=S.myF[1];window.C=S.myF[2];[A,B,C].forEach(f=>{f.dIdx=A.dIdx;f.injury=null;});rebuildR();`);
  ok(E('gymMood()')===55,'Fresh gym: neutral chemistry (55)');
  // camp with a stablemate
  E(`S.card=S.card.filter(c=>!c.isMine);window.op=S.fighters.find(f=>!f.myFighter&&f.dIdx===A.dIdx&&!f.bookedOnCard);window.FT={fa:A,fb:op,isMine:true,purse:20000,loc:hometown(op),fightWeek:S.week+6,campWeeks:6};S.card.push(FT);openCamp(FT);`);
  const mb=d.querySelector('#camp-body [data-cmate]');ok(!!mb,'Camp planner offers in-house sparring with stablemates');mb.click();
  ok(E('FT.camp.mate')===E('B.id')||E('FT.camp.mate')===E('C.id'),'Stablemate picked');
  E(`const R=Math.random;Math.random=()=>0.9;try{for(let i=0;i<4;i++)mateWeek(FT,FT.camp,A);}finally{Math.random=R;}`);
  ok(E('chemOf(A,fById(FT.camp.mate))')>55,'Good sparring builds chemistry: '+E('chemOf(A,fById(FT.camp.mate))'));
  const fs=JSON.parse(E(`(()=>{const fs=createFight(A,op,FT);return JSON.stringify({acc:fs.sides.a.accCamp});})()`));
  ok(fs.acc>1,'In-house sparring sharpens him on the night (accuracy ×'+fs.acc.toFixed(3)+')');
  // a gym war
  E(`A.trait=TRAITS.hothead||A.trait;const m=fById(FT.camp.mate);m.trait=TRAITS.hothead||m.trait;S.chem[pairKey(A,m)]=20;const R=Math.random;Math.random=()=>0.001;try{mateWeek(FT,FT.camp,A);}finally{Math.random=R;}`);
  ok(E('chemOf(A,fById(FT.camp.mate))')<20&&E('S.news.slice(0,5).some(n=>/GYM WAR/.test(n.msg))'),'Two hotheads with bad blood: GYM WAR in the news');
  // mood effects
  E(`Object.keys(S.chem).forEach(k=>S.chem[k]=20);S.chem[pairKey(A,B)]=20;S.chem[pairKey(A,C)]=20;S.chem[pairKey(B,C)]=20;`);
  ok(E('gymTrainMult()')<1,'Toxic gym: training ×'+E('gymTrainMult()'));
  E(`[A,B,C].forEach(f=>f.morale=60);S.week+=(S.week%2);chemTick();`);
  ok(E('A.morale<60'),'Toxic gym drags morale down');
  // stablemates ordered to fight
  E(`const d=A.dIdx;S.orders=S.orders.filter(o=>o.d!==d);const oi=0;S.belts[d][oi]={hId:A.id,hName:A.name,def:0,dIdx:d,org:'WBA',wonWeek:S.week,nextMand:S.week,interim:null};
     window.O={id:++S.orderSeq,type:'mandatory',d,oi,aId:A.id,bId:B.id,created:S.week,negUntil:S.week+3,status:'negotiating',split:[.75,.25],purseTotal:200000,postponed:0};S.orders.push(O);S.stableQ=[];stablemateClash(O);activeTab='inbox';renderAll();`);
  ok(/STABLEMATES ORDERED TO FIGHT/.test(d.body.textContent),'Inbox: stablemates ordered to fight');
  const c0=E('S.cash');E(`stableChoice(S.stableQ[0].id,'aside')`);
  ok(!E('S.orders.includes(O)')&&E('S.cash')<c0,'Step aside: order cancelled, fee paid');
  E(`activeTab='staff';renderAll();`);if(!/GYM CHEMISTRY/.test(d.body.textContent))E(`renderStaff(document.getElementById('stage'))`);
  ok(/GYM CHEMISTRY/.test(d.body.textContent),'Staff screen shows gym chemistry');
  d.getElementById('camp-bg').classList.remove('on');closeAll();for(let i=0;i<4;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
