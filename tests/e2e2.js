const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const WEEKS=+process.argv[3]||150;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(seed){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,4).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a); // fast clock
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);

(async()=>{
  let dom=makeDom();let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  // counters
  E(`window.T={orders:{mandatory:0,vacant:0,interim:0},aiTitleFights:0,bids:0,stripped:0,undisputed:0,ppv:0,elevated:0,myOrders:0};
    const _co=createOrder;window.createOrder=function(t,d,oi){const o=_co(t,d,oi);if(o){T.orders[t]++;if(orderPlayerSide(o))T.myOrders++;}return o;};
    const _ra=resolveAIOrder;window.resolveAIOrder=function(o,e){T.aiTitleFights++;return _ra(o,e);};
    const _rb=runPurseBid;window.runPurseBid=function(o,p){T.bids++;return _rb(o,p);};
    const _cu=checkUndisputed;window.checkUndisputed=function(d){const b=S.undisputed[d];_cu(d);if(S.undisputed[d]&&S.undisputed[d]!==b)T.undisputed++;};
    window.health=()=>{const p=[];
      S.belts.forEach((div,d)=>div.forEach((b,oi)=>{if(!b)return;const h=fById(b.hId);if(!h)p.push('belt holder missing '+d+'/'+oi);else if(h.dIdx!==d)p.push('belt holder wrong div '+h.name);
        if(b.interim&&!fById(b.interim.hId))p.push('interim missing');}));
      const seen=new Map();S.orders.forEach(o=>{const A=fById(o.aId),B=fById(o.bId);if(!A||!B)p.push('order fighter missing');if(o.aId===o.bId)p.push('order self');
        [o.aId,o.bId].forEach(id=>{if(seen.has(id))p.push('fighter in 2 orders '+id);seen.set(id,1);});
        if(o.type==='mandatory'&&(!S.belts[o.d][o.oi]||S.belts[o.d][o.oi].hId!==o.aId))p.push('mandatory but A not champ');
        if(orderOf(o.d,o.oi)!==o)p.push('dup order per belt');});
      S.card.filter(c=>c.isMine).forEach(c=>{if(!S.fighters.includes(c.fa)||!S.fighters.includes(c.fb))p.push('card fighter retired');});
      S.offers.forEach(o=>{if(!S.fighters.includes(o.opp))p.push('offer opp gone');});
      if(!Number.isFinite(S.cash))p.push('cash NaN');
      return p;};`);

  console.log(`1. Long world sim — ${WEEKS} weeks with the fight-night gate`);
  let fn=0,problems=[],titleChanges=0,vacancies=0;
  const beltSig=()=>E('JSON.stringify(S.belts.map(dv=>dv.map(b=>b?b.hId:0)))');
  for(let i=0;i<WEEKS;i++){
    E('S.cash=Math.max(S.cash,250000)');
    E(`S.myF.forEach(f=>{if(f.contract&&f.contract.fightsRemaining<=1){giveContract(f,{bonus:0,cut:.3,wage:f.wage||200,fights:4},.3);f.leavingTo=null;}});S.poach=[];`);
    // auto-accept offers sometimes so the player is active in the world
    E(`S.offers.filter(o=>o.eligible&&!o.counter&&Math.random()<.5).slice(0,2).forEach(o=>acceptOffer(o,true));`);
    // answer player orders: mixture of sign, bid and step-aside
    E(`S.orders.filter(o=>o.status==='negotiating'&&orderPlayerSide(o)).forEach(o=>{const r=Math.random();if(r<.4)orderAction(o,'sign');});`);
    const before=beltSig();
    const wk=E('S.week');
    E('advWeek()');
    await waitFor(()=>E('S.week')>wk||d.getElementById('fn-bg').classList.contains('on')||d.getElementById('gameover').classList.contains('on'),8000,'adv '+i);
    if(d.getElementById('fn-bg').classList.contains('on')){
      fn++;
      while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}
      d.getElementById('fn-done').click();
      E('advWeek()');
      await waitFor(()=>E('S.week')>wk,8000,'adv after fn '+i);
    }
    await sleep(30);closeAll();
    const after=beltSig();const A=JSON.parse(before),B=JSON.parse(after);
    A.forEach((dv,di)=>dv.forEach((h,oi)=>{if(h!==B[di][oi]){if(B[di][oi]===0)vacancies++;else titleChanges++;}}));
    const p=E('health()');if(p.length)problems.push('wk'+E('S.week')+': '+p.join('; '));
  }
  const T=JSON.parse(E('JSON.stringify(T)'));
  console.log('   Reached week',E('S.week'),'| fight nights',fn,'| belts held now',E('S.belts.flat().filter(Boolean).length')+'/40','| open orders',E('S.orders.length'));
  console.log('   Orders created:',JSON.stringify(T.orders),'| for my fighters',T.myOrders,'| AI title fights',T.aiTitleFights,'| purse bids',T.bids);
  console.log('   Title changes',titleChanges,'| vacancies',vacancies,'| undisputed kings crowned',T.undisputed,'| interims now',E('S.belts.flat().filter(b=>b&&b.interim).length'));
  console.log('   My record: fights',E('S.totalFights'),'wins',E('S.totalWins'),'| PPV headlined',E('S.ppvHeadlined'),'| bids won',E('S.bidsWon'));
  ok(!problems.length,'world stays consistent every week'+(problems.length?' → '+problems.slice(0,5).join(' | '):''));
  ok(T.orders.mandatory>0&&T.orders.vacant>=0&&T.aiTitleFights>0,'mandatories ordered and title fights happen in the world');

  // ── 2. Player champion: mandatory order, sign / bid / step-aside / vacate
  console.log('2. Your champion gets a mandatory order');
  E(`window.me=S.myF.find(f=>!f.bookedOnCard&&!activeOrderFor(f.id))||S.myF[0];me.coolUntil=0;me.weightCamp=0;me.contract.fightsRemaining=20;me.contract.expiredWeek=null; /* a deal running out mid-test lets a rival poach him */
     S.card=S.card.filter(c=>!(c.isMine&&(c.fa===me||c.fb===me)));me.bookedOnCard=false;S.offers=S.offers.filter(o=>o.fighter!==me);
     window.D=me.dIdx;S.orders.filter(o=>o.d===D).forEach(o=>cancelOrder(o,'test'));
     getBelts(me.id).forEach(b=>{S.belts[b.dIdx][ORGS.indexOf(b.org)]=null;});
     S.belts[D][1]={hId:me.id,hName:me.name,def:2,dIdx:D,org:'WBC',wonWeek:S.week-30,nextMand:S.week,interim:null};
     S.cash=500000;sanctionTick([]);`);
  ok(E(`(o=>o&&o.type==='mandatory'&&orderPlayerSide(o)==='a')(orderOf(D,1))`),'WBC orders '+E('me.name')+' to face '+E('fById(orderOf(D,1).bId)?.name'));
  E(`activeTab='offers';renderAll();`);
  ok(!!d.querySelector('.order-card [data-oact="sign"]'),'order card shows SIGN / BID / STEP-ASIDE / VACATE: '+[...d.querySelectorAll('.order-card [data-oact]')].map(b=>b.textContent.trim()).join(' | '));
  ok(/WBC MANDATORY/.test(d.getElementById('stage').textContent),'Offers tab headline mentions the WBC mandatory');
  E(`activeTab='inbox';renderAll();`);ok(/WBC MANDATORY/.test(d.getElementById('stage').textContent),'Inbox flags the order');
  E(`activeTab='belts';renderAll();`);ok(/MANDATORY:/.test(d.getElementById('stage').textContent)&&d.querySelectorAll('.belt-card').length===E('DIVS.length*4'),'Belts tab: '+E('DIVS.length*4')+' belt cards with order status');
  // step-aside
  E(`activeTab='offers';renderAll();`);
  d.querySelector('[data-oact="stepaside"]').click();
  ok(E('!orderOf(D,1)&&S.belts[D][1].nextMand>=S.week+16&&S.belts[D][1].stepAsides===1'),'Step-aside paid → order cancelled, mandatory pushed back 16 weeks');
  // sign
  E(`S.belts[D][1].nextMand=S.week;sanctionTick([]);activeTab='offers';renderAll();`);
  d.querySelector('[data-oact="sign"][data-oid="'+E('orderOf(D,1).id')+'"]').click();
  ok(E(`S.card.some(c=>c.isMine&&c.mandatory&&c.titleType==='mandatory'&&(c.fa===me))`),'Signed at market → mandatory on the fight card, split 75/25 ($'+E('S.card.find(c=>c.mandatory&&c.fa===me).purse')+' to champion)');
  E(`activeTab='card';renderAll();`);
  ok(/WBC WORLD TITLE/.test(d.getElementById('stage').textContent)&&/MANDATORY/.test(d.getElementById('stage').textContent),'Poster shows "★ WBC WORLD TITLE" + MANDATORY chip');
  // purse bid
  E(`(()=>{const c=S.card.find(c=>c.mandatory&&c.fa===me);removeFromCard(c);cancelOrder(orderOf(D,1));me.bookedOnCard=false;S.belts[D][1].nextMand=S.week;sanctionTick([]);})()`);
  E(`orderAction(orderOf(D,1),'bid')`);
  ok(d.getElementById('bid-bg').classList.contains('on'),'Purse bid screen opens: '+d.getElementById('bid-hdr').textContent);
  const sl=d.getElementById('bid-sl');sl.value=sl.max;sl.dispatchEvent(new w.Event('input'));
  console.log('     projection at max bid',d.getElementById('bid-amt').textContent,'→ win/loss',d.getElementById('bid-net').textContent);
  d.getElementById('bid-go').click();
  await waitFor(()=>d.getElementById('bid-close'),5000,'bid reveal');
  console.log('     envelopes:',[...d.querySelectorAll('.bid-row')].map(r=>r.textContent.replace(/\s+/g,' ')+(r.classList.contains('win')?' ★':'')).join(' | '));
  d.getElementById('bid-close').click();
  const won=E('S.card.some(c=>c.fa===me&&c.promoter==="player")');
  ok(E('S.card.some(c=>c.fa===me&&c.titleType==="mandatory")'),'Bid settled → fight scheduled'+(won?' — WE PROMOTE IT (bid '+E('S.card.find(c=>c.fa===me).bidTotal')+', gate + PPV ours)':' — rival promoter '+E('S.card.find(c=>c.fa===me).promoter')));
  // vacate
  E(`(()=>{const c=S.card.find(c=>c.fa===me&&c.titleType);removeFromCard(c);cancelOrder(orderOf(D,1));me.bookedOnCard=false;S.belts[D][1].nextMand=S.week;sanctionTick([]);})()`);
  E(`orderAction(orderOf(D,1),'vacate')`);
  ok(E('S.belts[D][1]===null'),'Vacate → WBC belt vacant');
  E('sanctionTick([])');
  ok(E(`(o=>o&&o.type==='vacant')(orderOf(D,1))`),'WBC immediately orders a VACANT title fight: '+E(`(o=>fById(o.aId).name+' v '+fById(o.bId).name)(orderOf(D,1))`));

  // ── 3. Weight-miss stripping
  console.log('3. Champion misses weight');
  E(`(()=>{S.orders.filter(o=>o.d===D).forEach(o=>cancelOrder(o,'t'));
     S.belts[D][2]={hId:me.id,hName:me.name,def:0,dIdx:D,org:'IBF',wonWeek:S.week,nextMand:S.week+40,interim:null};
     window.opp=S.rankings[D].find(f=>!f.myFighter&&!lockedIds().has(f.id)&&!holdsBeltIn(f,D));
     S.card.filter(c=>c.isMine).forEach(c=>{c.fa.bookedOnCard=c.fb.bookedOnCard=false;});S.card=[];
     S.card.push({fa:me,fb:opp,purse:40000,isMine:true,isTitle:true,beltStake:[0,1,2,3],venue:null,fightWeek:S.week+1,campWeeks:4});me.bookedOnCard=opp.bookedOnCard=true;
     window._rwm=rollWeightMiss;window.rollWeightMiss=f=>f===me;})()`);
  const wk=E('S.week');E('advWeek()');await waitFor(()=>E('S.week')>wk,5000,'wm adv');await sleep(40);closeAll();
  E('window.rollWeightMiss=_rwm');
  ok(E('S.belts[D][2]===null&&S.card[0]&&S.card[0].vacantOn&&S.card[0].vacantOn.eligible===opp.id'),'Stripped at the scale — IBF belt vacant, only '+E('opp.name')+' can win it');
  E(`activeTab='card';renderAll();`);ok(/STRIPPED AT WEIGH-IN/.test(d.getElementById('stage').textContent),'Poster carries the weigh-in chip');
  E('advWeek()');
  ok(d.getElementById('fn-bg').classList.contains('on'),'Advance is gated → Fight Night screen');
  d.querySelector('[data-fns]').click();await sleep(10);
  console.log('     result:',d.querySelector('.fn-results').textContent.trim());
  ok(E('S.card.filter(c=>c.isMine).length===0'),'Fight settled from Fight Night');
  ok(E('(S.belts[D][2]&&S.belts[D][2].hId===opp.id)||(S.belts[D][2]===null&&opp.losses>=0)'),'Title outcome: '+E('S.belts[D][2]?"IBF to "+S.belts[D][2].hName:"stays vacant (stripped champ won)"'));
  d.getElementById('fn-done').click();

  // ── 4. Unification → Undisputed, with PPV
  console.log('4. Unification for all four belts');
  E(`(()=>{S.orders.filter(o=>o.d===D).forEach(o=>cancelOrder(o,'t'));
     window.king=S.rankings[D].find(f=>!f.myFighter&&f!==opp&&!lockedIds().has(f.id));
     [0,1,2].forEach(oi=>S.belts[D][oi]={hId:me.id,hName:me.name,def:1,dIdx:D,org:ORGS[oi],wonWeek:S.week,nextMand:S.week+40,interim:null});
     S.belts[D][3]={hId:king.id,hName:king.name,def:3,dIdx:D,org:'WBO',wonWeek:S.week,nextMand:S.week+40,interim:null};
     me.starPower=70;king.starPower=60;me.coolUntil=0;
     window.uf={fa:me,fb:king,purse:120000,isMine:true,isTitle:true,beltStake:[0,1,2,3],venue:null,fightWeek:S.week,campWeeks:6,unif:true};S.card.push(uf);})()`);
  const bill=JSON.parse(E('JSON.stringify(fightBill(uf))'));
  ok(bill.ctx.unif&&bill.ctx.undisputed&&bill.ppv,`Billed as "${bill.label}" · PPV score ${bill.score} (~${E('ppvBuys(fightBill(uf).score).toLocaleString()')} buys)`);
  const cash0=E('S.cash');E('window.FL0=S.finLog[0]');
  E(`(()=>{let r=simulate(me,king);r={...r,draw:false,nc:false};if(r.winner!==me)r={...r,winner:me,loser:king};window.ures=r;console.log;processFight(uf,r);removeFromCard(uf);})()`);
  const st=JSON.parse(E('JSON.stringify(uf._settle.lines)'));
  st.forEach(l=>console.log('     ',l.l.padEnd(62),(l.v>=0?'+':'')+l.v));
  ok(E('S.undisputed[D]===me.id&&S.undisputedWon>=1&&S.unificationsWon>=1&&S.goals.has("undisp")&&S.goals.has("unif")'),'UNDISPUTED crowned — goals Unifier + Undisputed paid');
  ok(E('S.ppvHeadlined>=1&&S.goals.has("ppv")'),'PPV headlined goal');
  ok(E(`(()=>{const i=S.finLog.indexOf(FL0);const add=S.finLog.slice(0,i<0?S.finLog.length:i);const fight=add.filter(f=>!/^Goal:/.test(f.msg)).reduce((t,f)=>t+f.amt,0);return Math.abs(fight-uf._settle.total)<2&&Math.abs(add.reduce((t,f)=>t+f.amt,0)-(S.cash-${cash0}))<2;})()`),'Ledger matches the settlement breakdown');
  E(`activeTab='belts';renderAll();`);ok(/UNDISPUTED —/.test(d.getElementById('stage').textContent),'Belts tab shows the undisputed banner');

  // ── 5. Rematch clauses
  console.log('5. Rematch clauses');
  E('window.injure=()=>{};window.campRisk=()=>0;me.injury=null;me.coolUntil=0;king.injury=null;');
  E(`(()=>{const champ=king;S.belts[D][3]={hId:champ.id,hName:champ.name,def:0,dIdx:D,org:'WBO',wonWeek:S.week,nextMand:S.week+40,interim:null};
     [0,1,2].forEach(oi=>S.belts[D][oi]=null);checkUndisputed(D);
     S.offers=S.offers.filter(o=>o.fighter!==me);
     window.rf={fa:me,fb:champ,purse:60000,isMine:true,isTitle:true,beltStake:[0,1,2,3],venue:null,fightWeek:S.week,campWeeks:6,rematchClause:'opp'};S.card.push(rf);
     let r=simulate(me,champ);r={...r,draw:false,nc:false};if(r.winner!==me)r={...r,winner:me,loser:champ};
     const R=Math.random;Math.random=()=>0.1;try{processFight(rf,r);}finally{Math.random=R;}removeFromCard(rf);})()`);
  ok(E('S.offers.some(o=>o.fighter===me&&o.forced&&o.opp===king)'),'Won the WBO belt → '+E('king.name')+' exercises his rematch clause (forced offer)');
  E(`activeTab='offers';renderAll();`);
  ok(!!d.querySelector('[data-buy]'),'Forced offer shows ACCEPT / '+d.querySelector('[data-buy]')?.textContent.trim());
  const exp=E('S.offers.find(o=>o.forced).exp');
  for(let i=0;E('S.week')<exp&&i<8;i++){const wk2=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk2,5000,'rem adv');await sleep(30);closeAll();}
  ok(E('S.card.some(c=>c.isMine&&c.isRematch&&c.fa===me&&c.fb===king)'),'Unanswered → rematch signed automatically');
  // 'mine' clause
  E(`(()=>{S.card.filter(c=>c.isMine&&c.fa===me).forEach(c=>{removeFromCard(c);});me.bookedOnCard=false;king.bookedOnCard=false;
     S.orders.filter(o=>o.d===D).forEach(o=>cancelOrder(o));
     S.belts[D][3]={hId:me.id,hName:me.name,def:0,dIdx:D,org:'WBO',wonWeek:S.week,nextMand:S.week+40,interim:null};
     window.mf={fa:me,fb:king,purse:60000,isMine:true,isTitle:true,beltStake:[0,1,2,3],venue:null,fightWeek:S.week,campWeeks:6,rematchClause:'mine'};S.card.push(mf);
     let r=simulate(me,king);r={...r,draw:false,nc:false};if(r.winner!==king)r={...r,winner:king,loser:me};processFight(mf,r);removeFromCard(mf);})()`);
  ok(E('S.belts[D][3].hId===king.id&&S.offers.some(o=>o.fighter===me&&o.isRematch&&!o.forced)'),'Lost the belt with our clause → optional rematch offer');

  // ── 6. Save / reload with orders and the new state
  console.log('6. Save and reload');
  E('S.belts[D][0]=null;sanctionTick([]);saveGame()');
  const snap=E(`JSON.stringify({orders:S.orders.map(o=>[o.type,o.aId,o.bId,o.status]),belts:S.belts.map(dv=>dv.map(b=>b&&[b.hId,b.nextMand,b.interim&&b.interim.hId])),und:S.undisputed,c:[S.ppvHeadlined,S.bidsWon,S.unificationsWon,S.undisputedWon,S.orderSeq],offers:S.offers.map(o=>[o.fighter.id,o.opp.id,!!o.isRematch,!!o.forced]),card:S.card.filter(c=>c.isMine).map(c=>[c.fa.id,c.fb.id,c.titleType||'',c.orderId||0,c.promoter||''])})`);
  const saved=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(saved);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'continue');
  const snap2=E(`JSON.stringify({orders:S.orders.map(o=>[o.type,o.aId,o.bId,o.status]),belts:S.belts.map(dv=>dv.map(b=>b&&[b.hId,b.nextMand,b.interim&&b.interim.hId])),und:S.undisputed,c:[S.ppvHeadlined,S.bidsWon,S.unificationsWon,S.undisputedWon,S.orderSeq],offers:S.offers.map(o=>[o.fighter.id,o.opp.id,!!o.isRematch,!!o.forced]),card:S.card.filter(c=>c.isMine).map(c=>[c.fa.id,c.fb.id,c.titleType||'',c.orderId||0,c.promoter||''])})`);
  ok(snap===snap2,'Orders, belts, mandatory clocks, interims, undisputed, counters, rematch offers and card all restored'+(snap===snap2?'':'\n'+snap+'\n'+snap2));
  for(let i=0;i<10;i++){const wk3=E('S.week');E('S.cash=Math.max(S.cash,250000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk3,5000,'post-load adv');await sleep(30);['ev-bg','wsum-bg','review-bg','press-bg','celeb'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  ok(true,'Played 10 more weeks after reload → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
