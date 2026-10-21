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
  console.log('Managers, renegotiation, options');
  const types=JSON.parse(E(`JSON.stringify(S.fighters.slice(0,200).reduce((t,f)=>{const k=mgrOf(f).type;t[k]=(t[k]||0)+1;return t;},{}))`));
  ok(Object.keys(types).length===4,'Every fighter has a manager: '+JSON.stringify(types));
  ok(E('mgrOf(S.fighters[3]).name===mgrOf(S.fighters[3]).name'),'Manager is stable: '+E('mgrLine(S.fighters[3])').replace(/<[^>]+>/g,''));
  // shark asks more than old-school for the same fighter
  const cmp=JSON.parse(E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&!x.stable);f.mgr={type:'shark',name:'X',rel:50};const a1=dealAsk(f,'sign');f.mgr={type:'oldsch',name:'Y',rel:50};const a2=dealAsk(f,'sign');f.mgr={type:'oldsch',name:'Y',rel:90};const a3=dealAsk(f,'sign');return JSON.stringify({shark:a1.bonus,old:a2.bonus,oldGood:a3.bonus,pS:a1.patience,pO:a2.patience});})()`));
  ok(cmp.shark>cmp.old&&cmp.oldGood<cmp.old&&cmp.pS<cmp.pO,`Super-agent asks ${cmp.shark}, old-school ${cmp.old}, old-school who likes you ${cmp.oldGood}`);
  // deal screen shows manager
  E(`openDeal(S.myF[0],'resign')`);ok(/relationship|Relationship/.test(d.getElementById('deal-body').textContent)&&d.getElementById('deal-body').textContent.includes(E('mgrOf(S.myF[0]).name')),'Contract talks are with the manager');E('closeDeal()');
  // renegotiation demand after winning a title
  E(`window.me=S.myF[0];me.contract.cut=.35;me.contract.fightsRemaining=3;S.mgrQ=[];renegDemand(me,'title');`);
  ok(E('S.mgrQ.length')===1,'Title win → manager demands a new deal');
  E(`activeTab='inbox';renderAll();`);ok(/WANTS TO RENEGOTIATE/.test(d.body.textContent),'Shows in the inbox with 3 choices');
  const r0=E('mgrRel(me)');E(`renegChoice(S.mgrQ[0].id,'hold')`);
  ok(E('mgrRel(me)')<r0&&E('me.unhappyUntil')>E('S.week'),'Holding him to it hurts the relationship and makes him unhappy');
  // options: theirs
  E(`window.op=S.fighters.find(f=>!f.myFighter&&f.stable&&!f.bookedOnCard&&!S.card.some(c=>c.fa===f||c.fb===f)&&!lockedIds().has(f.id));me.bookedOnCard=false;S.card=S.card.filter(c=>c.fa!==me&&c.fb!==me);S.offers=[];S.offers.push({fighter:me,opp:op,purse:100000,desc:'OPTTEST',wl:0,eligible:true,isTitle:true,beltStake:[0,1,2,3],fw:S.week+6,cw:6,exp:S.week+2,counter:false,opt:{side:'theirs',by:op.stable,refused:false}});activeTab='offers';renderAll();`);
  ok(/hold options on (his|her) next 2 fights/.test(d.body.textContent),'Offer shows the option clause');
  const ref=d.querySelector('[data-optref]');ref.checked=true;ref.dispatchEvent(new w.Event('change'));
  ok(E('S.offers[0].opt.refused')&&/\$85,000/.test(d.body.textContent),'Refusing options cuts the purse 15%');
  ref.checked=false;ref.dispatchEvent(new w.Event('change'));
  E(`me.bookedOnCard=false;op.bookedOnCard=false;S.card=S.card.filter(c=>c.fa!==me&&c.fb!==me&&c.fa!==op&&c.fb!==op);acceptOffer(S.offers[0],true);window.FX=S.card.find(c=>c.fa===me&&c.fb===op);`);
  ok(E('!!FX&&FX.opt&&FX.opt.side==="theirs"'),'Clause carried into the signed fight');
  E(`let r=simulate(me,op,FX);r={...r,draw:false,nc:false,winner:me,loser:op};removeFromCard(FX);processFight(FX,r);`);
  ok(E('me.optOwed&&me.optOwed.left===2'),'Win → '+E('me.optOwed&&me.optOwed.by')+' hold 2 options');
  E(`window.o2=S.fighters.find(f=>!f.myFighter&&f!==op&&f.dIdx===me.dIdx);window.F2={fa:me,fb:o2,isMine:true,purse:40000,loc:hometown(o2),fightWeek:S.week};let r=simulate(me,o2,F2);r={...r,draw:false,nc:false,winner:me,loser:o2};window.ST2=settleFight(F2,r);processFight(F2,r);`);
  ok(E('ST2.lines.some(l=>/Option fight/.test(l.l)&&l.v<0)')&&E('me.optOwed.left')===1,'Next fight: 30% of commission goes to the option holder; 1 left');
  // options: mine
  E(`S.optHeld=[{fid:o2.id,left:2,lastWk:S.week}];o2.hist=o2.hist||[];window.c0=S.cash;o2.hist.unshift({week:S.week+1,opp:'X',r:'W',method:'KO'});S.week++;mgrTick();S.week--;`);
  ok(E('S.cash')>E('c0')&&E('S.optHeld[0].left')===1,'Options you hold pay out when that fighter fights ('+E('S.cash-c0')+')');
  for(let i=0;i<3;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
