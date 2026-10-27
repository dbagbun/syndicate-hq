// ═══════════════════════════════════════════════
// PURSE / CARD / OFFERS
// ═══════════════════════════════════════════════
function calcPurse(rank,dIdx,isTitle){
  const base=5500+S.rep*80+(Math.max(0,22-rank)*700);
  return Math.round(base*(DIVS[dIdx].prestige||1)*(isTitle?1.7:1)*(0.85+Math.random()*.3)*DIFF().purse);
}

function genCard(){
  S.fighters.forEach(f=>f.bookedOnCard=false);
  S.card.forEach(fight=>{if(fight.isMine){fight.fa.bookedOnCard=true;fight.fb.bookedOnCard=true;}});
  const used=new Set([...S.card.flatMap(f=>[f.fa.id,f.fb.id]),...lockedIds()]);
  let ai=S.card.filter(f=>!f.isMine).length,tries=0;
  while(ai<10&&tries<200){
    tries++;const d=Math.floor(Math.random()*DIVS.length);
    const pool=S.rankings[d].filter(f=>!used.has(f.id)&&f.coolUntil<=S.week&&!f.myFighter);
    if(pool.length<2)continue;
    const i1=Math.floor(Math.random()*pool.length);let i2,g=0;do{i2=Math.max(0,Math.min(pool.length-1,i1+Math.floor(Math.random()*13)-6));}while(i2===i1&&++g<20);if(i2===i1)i2=(i1+1)%pool.length;
    const tf=isTF(pool[i1],pool[i2],d);
    S.card.push({fa:pool[i1],fb:pool[i2],purse:tf?5000:900,isMine:false,isTitle:tf,venue:null});
    used.add(pool[i1].id);used.add(pool[i2].id);pool[i1].bookedOnCard=true;pool[i2].bookedOnCard=true;ai++;
  }
}

function genOffers(){
  if(isPromo())return; // a closed league: your fighters only fight on your shows
  const ex=new Set(S.offers.map(o=>o.fighter.id));
  const locked=lockedIds();
  S.myF.forEach(mf=>{
    if(ex.has(mf.id)||mf.boxer&&isBoxer()&&bx().waitWk===S.week)return;
    if(mf.bookedOnCard||gpLocked(mf.id)||mf.weightCamp>S.week||activeOrderFor(mf.id)||mf.injury||(mf.contract&&mf.contract.fightsRemaining===0)||mf.leavingTo&&mf.contract?.fightsRemaining===0)return;
    const wl=Math.max(0,mf.coolUntil-S.week),d=mf.dIdx,myB=beltsIn(mf,d);
    const okOpp=f=>f&&!f.myFighter&&!f.bookedOnCard&&!locked.has(f.id)&&f.id!==mf.id&&f.coolUntil<=S.week+6;
    let opp=null;
    // Champions get unification offers from the other belt-holders
    if(myB.length&&myB.length<4&&Math.random()<.4)opp=S.belts[d].filter(b=>b&&b.hId!==mf.id).map(b=>fById(b.hId)).find(okOpp)||null;
    let devF=false;
    // decorated amateurs skip the long climb: men well above them in the rankings, but beatable
    if(!opp&&!myB.length&&fastTrackOn(mf)){const ft=S.rankings[d].filter(f=>okOpp(f)&&f.rank>=8&&f.rank<=mf.rank-10&&f.rank>=mf.rank-40&&f.rating<=mf.rating+4);if(ft.length)opp=ft[0];}
    if(!opp&&!myB.length&&isProspect(mf)&&Math.random()<.45){const j=S.rankings[d].filter(f=>okOpp(f)&&f.rating<=mf.rating-3&&f.rank>mf.rank).slice(-8);if(j.length){opp=pick(j);devF=true;}}
    if(!opp)opp=S.rankings[d].find(f=>okOpp(f)&&Math.abs(f.rank-mf.rank)<=5);
    if(!opp)return;
    const tf=isTF(mf,opp,d),ctx=titleContext(mf,opp,null),oppB=ctx.orgs.length?beltsIn(opp,d).filter(b=>ctx.orgs.includes(b.org)):[],nonTitle=!tf&&holdsBeltIn(opp,d);
    let purse=calcPurse(mf.rank,d,tf);
    if(ctx.unif)purse=Math.round(purse*1.5);
    if(S.undisputed&&S.undisputed[d]===mf.id)purse=Math.round(purse*1.4);
    const minG=tf?5:3,maxG=tf?10:8;
    const fw=S.week+Math.max(wl,minG)+Math.floor(Math.random()*(maxG-minG+1));
    const elim=!tf&&mf.rank<=4&&opp.rank<=6&&Math.random()<.5?{oi:rnd(4)}:null;
    const dn=DIVS[d].name;
    const desc=ctx.undisputed?`👑 UNDISPUTED CHAMPIONSHIP — ${dn}`
      :ctx.unif?`UNIFICATION — ${ctx.orgs.join(' · ')} ${dn}`
      :myB.length?`TITLE DEFENCE — ${myB.map(b=>b.org).join(' · ')} ${dn}`
      :oppB.length?`WORLD TITLE SHOT — ${oppB.map(b=>b.org).join(' · ')} ${dn}`
      :elim?`${ORGS[elim.oi]} FINAL ELIMINATOR — ${dn}`
      :nonTitle?`NON-TITLE vs ${beltsIn(opp,d).map(b=>b.org).join(' · ')} CHAMPION — ${mf.name.split(' ').pop()} isn't ranked by ${beltsIn(opp,d).length>1?'those bodies':'that body'}`
      :mf.rank<=10?`RANKED — ${dn} #${mf.rank}vs#${opp.rank}`:`UNDERCARD — ${dn}`;
    const o={fighter:mf,opp,purse,desc,wl,eligible:wl===0&&mf.weightCamp<=S.week,isTitle:tf,fw,cw:fw-S.week,exp:S.week+2,counter:false,unif:ctx.unif,elim};
    o.loc=pickLoc(mf,opp,tf||ctx.unif);if(crowdTag(mf,opp,o.loc).tag==='AWAY'){o.purse=Math.round(o.purse*1.15/100)*100;o.awayPrem=true;}
    if(devF){o.desc=`DEVELOPMENT FIGHT — ${dn} #${mf.rank} vs #${opp.rank}`;o.dev=true;o.purse=Math.round(o.purse*.75);}
    if(oppB.length&&!myB.length&&Math.random()<.65)o.rematchClause='opp';
    if(myB.length)o.canRematch=true;
    if(S.tv&&S.tv.deal&&opp.rank<=10&&Math.random()<.3){const n=netById(S.tv.deal.net);o.tvReq={net:n.id,bonus:Math.round(S.tv.deal.fee*.5/500)*500};o.desc=`📺 ${n.name.toUpperCase()} REQUEST — `+o.desc;}
    S.offers.push(o);
  });
  S.offers=S.offers.filter(o=>(o.exp>=S.week||o.counter||o.forced)&&(o.forced||!(o.fighter.contract&&o.fighter.contract.fightsRemaining===0)));
  if(isBoxer())bxOffers();else if(!isPromo())stOffers();
}

// ── DRAWS ──
const isDec=m=>/Decision|Draw/.test(m||'');
const QD=[n=>`"I thought I did enough. The judges didn't. We go again."`,n=>`"A draw? I'll take it — but everyone watching knows who won."`,n=>`"Nobody lost tonight. Nobody won either. Run it back."`,n=>`"Tough, tough fight. Respect to him. Next time I leave no doubt."`];
function drawRecord(a,b,res){
  [a,b].forEach(f=>{const o=f===a?b:a;if(res.nc)f.ncs=(f.ncs||0)+1;else f.draws=(f.draws||0)+1;f.hist=f.hist||[];f.hist.unshift({week:S.week,opp:o.name,r:res.nc?'NC':'D',method:res.method});if(f.hist.length>10)f.hist.pop();
    f.lastR='d';if(!S.card.some(c=>c.fa===f||c.fb===f))f.bookedOnCard=false;f.coolUntil=Math.max(f.coolUntil||0,S.week+calcCD(true,false,f.rank));});
}
function processDraw(fight,result){
  const fa=fight.fa,fb=fight.fb,d=fa.dIdx,ctx=titleContext(fa,fb,fight),method=result.method;
  const st=fight.isMine?settleFight(fight,result):null;
  const myF=fight.isMine?(fa.myFighter?fa:fb):null,oppF=myF?(myF===fa?fb:fa):null;
  weightAfter(fight,result);campAfter(fight,result);dopeAfter(fight,result);trainerAfter(fight,result);
  drawRecord(fa,fb,result);fa.bookedOnCard=fb.bookedOnCard=false;
  if(fight.fw)S.maxHype=Math.max(S.maxHype||0,Math.round(fight.fw.hype));
  const last=result.evts[result.evts.length-1],hpOf=f=>last?(f===result.fa?last.hA:last.hB):50;
  [fa,fb].forEach(f=>{
    f.campFocus=null;f.tempFatigue=false;f.fwEdge=0;f.drained=false;
    applyFightDamage(f,hpOf(f),method,true);
    const dmg=100-hpOf(f),downs=f===result.fa?(result.kdA||0):(result.kdB||0);
    f.wear=Math.min(100,(f.wear||0)+dmg*.1+1+downs*2);
    postFightInjury(f,dmg,false,false);
    adjM(f,-3);boostStar(f,ctx.title?4:1);
  });
  // Titles: a draw changes nothing — the champion keeps his belt, a vacant belt stays vacant
  const holder=[fa,fb].find(f=>holdsBeltIn(f,d));
  const o=fight.orderId?S.orders.find(x=>x.id===fight.orderId):null;
  if(o){const b=S.belts[d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+16;cancelOrder(o);}
  if(fight.vacantOn)log(`The ${fight.vacantOn.ois.map(i=>ORGS[i]).join(' & ')} ${DIVS[d].name} title${fight.vacantOn.ois.length>1?'s stay':' stays'} vacant after the draw.`,'world');
  S.totalFights++;
  if(fight.isMine){
    st.lines.forEach(L=>{if(L.v)ledger(L.k||L.l,L.v);});
    myF.earnings=(myF.earnings||0)+fight.purse*fighterTake(myF);
    recordBroadcast(fight,st,myF);
    if(ctx.title&&S.career)S.career.titleShots=(S.career.titleShots||0)+1;
    if(holder===myF)gainRep(1);
    addFeud(myF,oppF,25);
    if(myF.optOwed&&fight._optCharged){myF.optOwed.left--;if(myF.optOwed.left<=0)delete myF.optOwed;}
    const retain=holder?` — ${holder.name} ${holder===myF?'keeps his':'keeps the'} ${beltsIn(holder,d).map(b=>b.org).join(' · ')} belt${beltsIn(holder,d).length>1?'s':''}`:'';
    toast(`${result.nc?'🚫':'🤝'} ${myF.name} and ${oppF.name} — ${method.toUpperCase()} · ${st.total>=0?'+':''}${money(st.total)}`,'b',4500);
    log(result.nc?`🚫 ${myF.name} vs ${oppF.name} is ruled a NO CONTEST — ${result.stopReason.replace(/^Cut — /,'a cut from an ')}${retain}.`:`🤝 ${myF.nat.code} ${myF.name} and ${oppF.nat.code} ${oppF.name} fight to a ${method.toLowerCase()}${cardsTxt(result)}${retain}.`,'blue');
    if(st.ppv){S.ppvHeadlined=(S.ppvHeadlined||0)+1;boostStar(myF,4);log(`📺 PAY-PER-VIEW: ${fa.name} vs ${fb.name} did ${st.ppv.buys.toLocaleString()} buys (${money(st.ppv.gross)} gross).`,'purple');}
    // Title draws demand a rematch
    if(ctx.title&&S.fighters.includes(oppF)&&!oppF.myFighter){
      makeRematchOffer(myF,oppF,false);const ro=S.offers[S.offers.length-1];
      if(ro&&ro.fighter===myF)ro.desc=`🤝 RUN IT BACK — the draw settled nothing. ${DIVS[d].name} title rematch`;
    }
    if(myF.contract){
      myF.contract.fightsRemaining=Math.max(0,myF.contract.fightsRemaining-1);
      if(myF.contract.fightsRemaining===0){if(myF.contract.expiredWeek==null)myF.contract.expiredWeek=S.week;
        log(`📋 ${myF.name}'s ${myF.contract.fightsTotal}-fight deal is complete — 6 weeks to agree a new one (Market tab) or he walks as a free agent.`,'blue');
        toast(`📋 ${myF.name}'s contract is up — re-sign him!`,'b',5000);}
      else if(myF.contract.fightsRemaining===1)log(`📋 ${myF.name} has 1 fight left on their contract.`,'blue');
    }
  }
  gpAfter(fight,result);bxAfter(fight,result);
  recalcSp();rebuildR();chkGoals();saveGame();
}
// A fighter (or his opponent) already on a card can't be booked again.
// Fix any double booking (e.g. from older versions): keep the earliest fight, cancel the rest.
function fixDoubleBookings(){
  const seen=new Set();
  S.card.filter(c=>c.isMine||c.fa?.myFighter||c.fb?.myFighter).sort((a,b)=>(a.fightWeek||0)-(b.fightWeek||0)).forEach(c=>{
    const dup=[c.fa,c.fb].find(f=>f&&seen.has(f.id));
    if(dup){removeFromCard(c);[c.fa,c.fb].forEach(f=>{if(f&&f!==dup&&!S.card.some(x=>x.fa===f||x.fb===f))f.bookedOnCard=false;});
      if(c.promoter==='player'&&c.rentPaid&&c.venue){const rent=c.venue.rent||0;if(rent)ledger(`Venue rent refunded: ${c.venue.name}`,rent);}
      log(`❌ ${c.fa.name} vs ${c.fb.name} (Week ${c.fightWeek}) cancelled — ${dup.name} was already booked to fight in Week ${S.card.find(x=>x.fa===dup||x.fb===dup)?.fightWeek}.`,'red');return;}
    [c.fa,c.fb].forEach(f=>{if(f)seen.add(f.id);});
  });
}
function offerClash(o){const busy=f=>f&&(f.bookedOnCard||S.card.some(c=>c.fa===f||c.fb===f));return busy(o.fighter)||busy(o.opp);}
function acceptOffer(o,silent){
  if(offerClash(o)){
    if(o.forced){o.exp=S.week+1;return;} // contractual rematch waits until both men are free
    S.offers=S.offers.filter(x=>x!==o);
    if(!silent){toast(`${o.fighter.bookedOnCard||S.card.some(c=>c.fa===o.fighter||c.fb===o.fighter)?o.fighter.name:o.opp.name} is already booked — offer withdrawn.`,'r',4000);renderAll();}
    return;}
  if(o.fighter.myFighter&&!offerLicensed(o)){if(o.forced){if(!relocate(o))return;}else{if(!silent)toast(`The ${commOf(offerLoc(o)).name} won't license ${o.fighter.name} — get a medical or move the fight.`,'r',4500);return;}}
  o.fighter.bookedOnCard=true;o.opp.bookedOnCard=true;
  // Contract system — offers specify fight count
  if(!o.fighter.contract)o.fighter.contract={fightsTotal:3,fightsRemaining:3,signedWeek:S.week,cut:BASE_CUT,wage:o.fighter.wage};
  const contractFights=o.fighter.contract.fightsRemaining;
  const wantR=!!(o.wantRematch&&o.canRematch);
  S.card.push({fa:o.fighter,fb:o.opp,purse:Math.round((wantR?o.purse*.9:o.purse)*(o.neutralOff?.95:1)*(o.rehyd?.95:1)*optPurse(o)),opt:o.opt&&(o.opt.side==='theirs'?{...o.opt}:o.opt.demand?{...o.opt}:null)||null,neutralOff:!!o.neutralOff,vada:!!o.vada,rehyd:!!o.rehyd,isMine:true,isTitle:o.isTitle,venue:null,fightWeek:o.fw,campWeeks:o.cw,
    unif:!!o.unif,elim:o.elim||null,rounds:schedRounds(o.fighter,o.opp,{isTitle:o.isTitle,elim:o.elim,titleType:o.titleType}),beltStake:stakeFor(o.fighter,o.opp,o.fighter.dIdx),tvReq:o.tvReq||null,loc:o.loc||null,shortNotice:!!o.short,isRematch:!!o.isRematch,grudge:o.grudge||null,rematchClause:wantR?'mine':(o.rematchClause||null)});
  S.offers=S.offers.filter(x=>x.fighter!==o.fighter);
  adjM(o.fighter,o.forced?-4:8);
  if(silent){log(`📅 ${o.fighter.name} vs ${o.opp.name} signed for Week ${o.fw} — ${o.desc}.`,'blue');return;}
  toast(`✓ Fight signed: ${o.fighter.name} vs ${o.opp.name} — Week ${o.fw} (${contractFights} left on his deal)`,'g',4000);
  log(`Signed: ${o.fighter.nat.code} ${o.fighter.name} vs ${o.opp.nat.code} ${o.opp.name}${o.isTitle?' (TITLE!)':''} — Week ${o.fw}`,'blue');
  activeTab='card';document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.tab==='card'));
  renderAll();
}

// ═══════════════════════════════════════════════
// PROMOTE EVENT
// ═══════════════════════════════════════════════
function openPromote(){
  const elig=S.myF.filter(f=>!f.bookedOnCard&&!gpLocked(f.id)&&!S.card.some(c=>c.fa===f||c.fb===f)&&!S.offers.some(o=>o.fighter===f&&o.forced)&&f.coolUntil<=S.week&&f.weightCamp<=S.week&&!activeOrderFor(f.id)&&!(f.contract&&f.contract.fightsRemaining===0));
  if(!elig.length){toast('No available fighters.','r');return;}
  const locked=lockedIds();
  const body=document.getElementById('promo-body');
  const avV=VENUES.filter(v=>S.rep>=v.minRep&&!storyVenueBlocked(v));
  let html=`<div class="snote">You pay venue rent upfront. Gate revenue + your 33% purse cut.</div><div class="ptitle" style="margin-bottom:6px">SELECT VENUE</div>`;
  avV.forEach((v,vi)=>{
    const fill=Math.min(.95,.3+(S.rep/100)*.6);
    const att=Math.round(v.cap*fill),rev=att*v.tick,profit=rev-v.rent;
    html+=`<div class="vc" data-vi="${vi}"><div class="vc-name">${v.name}</div>
      <div class="vc-meta">Cap: ${v.cap.toLocaleString()} | Rent: $${v.rent.toLocaleString()} | Ticket: $${v.tick}<br/>Est. gate net: <span style="color:${profit>=0?'var(--green)':'var(--red)'}">${profit>=0?'+':''}<strong>$${profit.toLocaleString()}</strong></span></div>
    </div>`;
  });
  html+=`<div class="ptitle" style="margin-bottom:6px;margin-top:12px">SELECT FIGHT</div>`;
  elig.forEach((f,fi)=>{
    const opp=S.rankings[f.dIdx].find(x=>!x.myFighter&&!x.bookedOnCard&&!locked.has(x.id)&&Math.abs(x.rank-f.rank)<=6);
    if(!opp)return;
    html+=`<div class="vc" data-fi="${fi}" data-oid="${opp.id}"><div class="vc-name">${nbf(f.nat)} ${f.name} vs ${nbf(opp.nat)} ${opp.name}</div><div class="vc-meta">${DIVS[f.dIdx].name} | #${f.rank} vs #${opp.rank}</div></div>`;
  });
  html+=`<div id="promo-confirm" style="margin-top:12px"></div>`;
  body.innerHTML=html;
  let sv=null,sf=null,so=null,sl=null,slKey='',mOpts=[],hOpts=null,selM=new Set(),selH=new Set(),optKey='';
  const fw=S.week+4+Math.floor(Math.random()*4),jit=Math.random()*.08;
  function updConf(){
    const area=document.getElementById('promo-confirm');if(!sv||!sf)return;
    const opts=[hometown(sf),hometown(so),{code:'US',city:'Las Vegas'}].filter((l,i,a)=>a.findIndex(x=>x.city===l.city)===i);
    const lic=l=>licence(sf,l,fw);
    if(!opts.some(l=>lic(l).ok)){const lx=laxLoc(sf,fw);if(lx)opts.push(lx);}
    const key=sf.id+'|'+so.id;if(slKey!==key){sl=opts.find(l=>lic(l).ok)||opts[0];slKey=key;}
    if(optKey!==key){optKey=key;mOpts=mineUnderOptions(sf,so,elig);hOpts=houseOptions([sf.id,so.id,...mOpts.flatMap(o=>[o.f.id,o.opp.id])]);selM=new Set();selH=new Set();}
    const licU=f=>licence(f,sl,fw);
    [...selM].forEach(i=>{if(!licU(mOpts[i].f).ok)selM.delete(i);});
    const bouts=[...[...selM].map(i=>({a:mOpts[i].f,b:mOpts[i].opp,mine:true,i})),...[...selH].map(i=>({a:hOpts[i].a,b:hOpts[i].b,house:true,i}))];
    const g=crowdGate(sv,sl,sf,so,jit),ct=crowdTag(sf,so,sl);
    const depth=cardDepth(bouts),att=Math.min(Math.round(sv.cap*.98),Math.round(g.att*(1+depth))),tick=g.att?g.rev/g.att:sv.tick;
    const rev=Math.round(att*tick),rent=g.rent,hCost=[...selH].reduce((t,i)=>t+hCostOf(hOpts[i],sv),0),profit=rev-rent-hCost;
    const where=`<div class="ptitle" style="margin-bottom:6px">WHERE</div><div class="loc-opts">${opts.map((l,i)=>{const c=crowdTag(sf,so,l);const ok=lic(l).ok;return `<button class="loc-o${l.city===sl.city?' on':''}" data-loc="${i}" ${ok?'':`disabled title="${lic(l).why}"`}>${flag(l.code)} <b>${l.city}</b><span class="ct ${ok?c.cls:'ct-away'}">${ok?c.short:'⛔ No licence'}</span></button>`;}).join('')}</div>`;
    const running=[...bouts.map((b,i)=>`<div>${i===0?'CO-MAIN':'UNDERCARD'} · ${b.a.name} vs ${b.b.name}${b.house?' <span style="color:var(--dim)">(house fight)</span>':''}</div>`)];
    area.innerHTML=where+underSectionHTML(mOpts,hOpts,selM,selH,licU,sv)+`<div style="background:#1a1000;border:1px solid var(--orange);border-radius:3px;padding:10px;font-size:calc(13.5px * var(--fs,1));line-height:1.9;margin:10px 0 8px">
      <strong style="color:var(--orange)">${sv.name}, ${sl.city} — Week ${fw}</strong>
      <div style="margin:4px 0 6px;padding:6px 8px;background:#120c00;border-radius:3px;line-height:1.6"><div style="color:var(--gold)"><b>MAIN EVENT · ${sf.name} vs ${so.name}</b></div>${running.join('')}</div>
      <span class="${ct.cls}">${ct.txt}</span>${g.sup>0?` · local hero sells tickets: +${Math.round(g.sup*22)}% attendance`:''}${g.vegas?' · Vegas prices: tickets +25%, rent +20%':''}${depth>0?` · <span style="color:var(--green)">card depth: +${Math.round(depth*100)}% tickets</span>`:''}<br/>🩺 ${commOf(sl).name} · ${STRICT_LBL[commOf(sl).strict]} · gate tax ${Math.round(commOf(sl).tax*100)}%${lic(sl).ok?'':` · <span style="color:var(--red)">won't license ${sf.name}: ${lic(sl).why}</span>`}<br/>
      Rent: <span style="color:var(--red)">-$${rent.toLocaleString()}</span> | Revenue: <span style="color:var(--green)">+$${rev.toLocaleString()}</span> (${att.toLocaleString()} fans)${hCost?` | House purses: <span style="color:var(--red)">-$${hCost.toLocaleString()}</span>`:''}<br/>
      Gate net: <strong style="color:${profit>=0?'var(--green)':'var(--red)'}">${profit>=0?'+':''}\$${profit.toLocaleString()}</strong> + your cut of every one of your fighters' purses<br/>
      <span style="color:var(--blue)">Fight Night: Week ${fw}</span>
    </div>
    <button class="btn o" id="promo-go" style="width:100%;padding:8px;font-size:calc(15px * var(--fs,1))">CONFIRM &amp; BOOK ${1+bouts.length}-FIGHT CARD</button>`;
    area.querySelectorAll('[data-loc]').forEach(b=>b.onclick=()=>{sl=opts[+b.dataset.loc];updConf();});
    area.querySelectorAll('[data-ucm]').forEach(b=>b.onchange=()=>{const i=+b.dataset.ucm;b.checked?selM.add(i):selM.delete(i);updConf();});
    area.querySelectorAll('[data-uch]').forEach(b=>b.onchange=()=>{const i=+b.dataset.uch;b.checked?selH.add(i):selH.delete(i);updConf();});
    document.getElementById('promo-go').onclick=()=>{
      if(!licence(sf,sl,fw).ok){toast(`The ${commOf(sl).name} won't license ${sf.name}.`,'r');return;}if(S.cash<rent){toast(`Need $${rent.toLocaleString()} for venue rent.`,'r');return;}
      ledger(`Venue rent: ${sv.name}`,-rent);
      const evId=(S.eventSeq=(S.eventSeq||0)+1);
      const book=(a,b)=>{a.bookedOnCard=true;b.bookedOnCard=true;S.offers=S.offers.filter(o=>o.forced||(o.fighter!==a&&o.opp!==b&&o.fighter!==b&&o.opp!==a));};
      book(sf,so);
      const tf=isTF(sf,so,sf.dIdx);const purse=calcPurse(sf.rank,sf.dIdx,tf);
      const mineB=bouts.filter(b=>b.mine),houseB=bouts.filter(b=>b.house);
      S.card.push({fa:sf,fb:so,purse,isMine:true,isTitle:tf,beltStake:stakeFor(sf,so,sf.dIdx),venue:sv,attend:att,revenue:rev,rentPaid:true,promoter:'player',loc:sl,fightWeek:fw,campWeeks:fw-S.week,
        eventId:evId,eventMain:bouts.length>0,rounds:schedRounds(sf,so,{eventMain:true}),unders:mineB.length,house:houseB.map(b=>({a:b.a.id,b:b.b.id,cost:hCostOf(hOpts[b.i],sv)}))});
      bouts.forEach((b,i)=>{if(!b.mine)return;book(b.a,b.b);
        S.card.push({fa:b.a,fb:b.b,purse:calcPurse(b.a.rank,b.a.dIdx,false),isMine:true,isTitle:false,venue:null,promoter:'player',loc:sl,fightWeek:fw,campWeeks:fw-S.week,eventId:evId,billing:i===0?'co':'under',rounds:schedRounds(b.a,b.b,{billing:i===0?'co':'under'})});});
      S.eventsPromoted=(S.eventsPromoted||0)+1;
      log(`🎪 Event booked at ${sv.name}, ${sl.city} — Week ${fw}. Main event: ${sf.name} vs ${so.name}${bouts.length?` · plus ${bouts.length} supporting bout${bouts.length>1?'s':''} (${bouts.map(b=>b.a.name.split(' ').pop()+' v '+b.b.name.split(' ').pop()).join(', ')})`:''}.`,'purple');
      toast(`🎪 ${1+bouts.length}-fight card booked at ${sv.name} — Week ${fw}`,'',4000);
      document.getElementById('promo-bg').classList.remove('on');
      activeTab='card';document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.tab==='card'));
      chkGoals();renderAll();
    };
  }
  body.querySelectorAll('[data-vi]').forEach(c=>{c.onclick=()=>{body.querySelectorAll('[data-vi]').forEach(x=>x.classList.remove('sel'));c.classList.add('sel');sv=avV[parseInt(c.dataset.vi)];updConf();};});
  body.querySelectorAll('[data-fi]').forEach(c=>{c.onclick=()=>{body.querySelectorAll('[data-fi]').forEach(x=>x.classList.remove('sel'));c.classList.add('sel');sf=elig[parseInt(c.dataset.fi)];so=S.fighters.find(f=>f.id===parseInt(c.dataset.oid));updConf();};});
  document.getElementById('promo-bg').classList.add('on');
}
document.getElementById('promo-close').onclick=()=>document.getElementById('promo-bg').classList.remove('on');
document.getElementById('promote-btn').onclick=openPromote;

// ═══════════════════════════════════════════════
// ADVANCE WEEK
// ═══════════════════════════════════════════════
function advWeek(){
  if(document.getElementById('hud')?.classList.contains('on'))return;
  // Fight night: your fighters' bouts must be settled before the week moves on
  if(dueFights().length){openFightNight();return;}
  if(prEventDue()){openPrEvent();return;}
  // Show overlay
  const overlay=document.getElementById('advance-overlay');
  const eventsEl=document.getElementById('adv-events');
  const wkEl=document.getElementById('adv-wk-num');
  overlay.classList.add('on');
  wkEl.textContent=S.week+1;
  eventsEl.innerHTML='';
  const addEvt=(msg)=>{const d=document.createElement('div');d.textContent=msg;eventsEl.appendChild(d);};

  setTimeout(()=>{
    S.week++;
    // Track cash history for sparkline
    if(!S.cashHistory)S.cashHistory=[];
    S.cashHistory.push(S.cash);
    if(S.cashHistory.length>20)S.cashHistory.shift();

    const oh=OH();
    ledger(`Wk${S.week} overhead`,-oh);
    if(S.sponsorInc>0)ledger('Sponsor income',S.sponsorInc);
    if(!isBoxer())ledger('Gym memberships',memberIncome());
    weeklyTrain();fireWorldTicker();

    const weekEvents=[];
    careerTick(weekEvents);tvTick(weekEvents);academyTick(weekEvents);boxerAmTick(weekEvents);fightWeekTick(weekEvents);storyTick(weekEvents);careerModeTick();disputeTick();dopeTick();weightTick();campTick();trainerTick();staffTick();mediaTick();lifeTick();loanTick();repTick();fixDoubleBookings();mgrTick();chemTick();linealTick();scarTick();rivalryTick();promoTick();
    const used=lockedIds();
    S.fighters.forEach(f=>{
      if(f.myFighter||used.has(f.id)||f.coolUntil>S.week)return;
      const champ=holdsBeltIn(f,f.dIdx);
      if(Math.random()<(champ?.025:.1)){
        const pool=S.rankings[f.dIdx].filter(x=>x!==f&&!used.has(x.id)&&!x.myFighter&&x.coolUntil<=S.week&&!holdsBeltIn(x,f.dIdx)&&(!champ||x.rank<=12));
        if(!pool.length)return;
        let near=pool.filter(x=>Math.abs((x.rank||0)-(f.rank||0))<=8);
        if(fastTrackOn(f)){const ft=pool.filter(x=>x.rank>=6&&x.rank<=((f.wins||0)<3?30:18));if(ft.length)near=ft;}
        const pk=near.length?near:pool;
        const opp=pk[Math.floor(Math.random()*pk.length)];
        const res=simulate(f,opp);recordBout(f,opp,res,titleContext(f,opp,null));awardCand(res,null);
        if(res.draw){drawRecord(f,opp,res);used.add(f.id);used.add(opp.id);return;}
        res.winner.wins++;tallyKO(res.winner,res.method);res.loser.losses++;
        [res.winner,res.loser].forEach((x,i)=>{x.hist=x.hist||[];x.hist.unshift({week:S.week,opp:(i?res.winner:res.loser).name,r:i?'L':'W',method:res.method});if(x.hist.length>10)x.hist.pop();});
        res.winner.streak=(res.winner.streak||0)+1;res.loser.streak=0;
        const ko=res.method==='KO';
        res.winner.coolUntil=S.week+calcCD(true,false,res.winner.rank);
        res.loser.coolUntil=S.week+calcCD(false,ko,res.loser.rank);
        if(res.winner.rank>res.loser.rank)[res.winner.rank,res.loser.rank]=[res.loser.rank,res.winner.rank];
        processBelts(res.winner,res.loser,f.dIdx);
        used.add(f.id);used.add(opp.id);
        if(ko)weekEvents.push(`KO: ${res.winner.name} stops ${res.loser.name}`);
      }
    });
    processRetirements();
    rivalTick();

    // Weight miss check — fighters on fight night may fail to make weight
    S.card.filter(f=>f.isMine&&f.fightWeek===S.week).forEach(fight=>{
      const myF=fight.fa.myFighter?fight.fa:fight.fb;
      oppWeightMiss(fight,myF);
      if(rollWeightMiss(myF,fight)){
        const overBy=(Math.random()*2+0.2).toFixed(1);
        fight.weightMiss=true;cstat('miss');if(myF===fight.fa)fight.missA=true;else fight.missB=true;
        fight.purse=Math.round(fight.purse*0.85); // 15% purse penalty
        adjM(myF,-15);
        log(`⚠ WEIGHT MISS: ${myF.name} came in ${overBy}lbs heavy for ${DIVS[myF.dIdx].name} bout. Purse cut 15%. Morale -15.`,'red');
        toast(`⚖️ ${myF.name} missed weight by ${overBy}lbs! Purse docked.`,'r',6000);
        // Title rules at the scale: a champion is stripped; a challenger can't win the belt
        const d=myF.dIdx,myB=beltsIn(myF,d),opp=fight.fa===myF?fight.fb:fight.fa;
        if(myB.length){
          if(fight.orderId){S.orders=S.orders.filter(x=>x.id!==fight.orderId);fight.orderId=null;}
          const ois=myB.map(b=>ORGS.indexOf(b.org));
          ois.forEach(oi=>stripBelt(d,oi,'stripped at the scale'));
          fight.vacantOn={ois,eligible:opp.id};
          toast(`⛔ ${myF.name} stripped at the weigh-in — only ${opp.name} can win the belt`,'r',6000);
        } else if(titleContext(fight.fa,fight.fb,fight).title){
          fight.titleBlockedFor=myF.id;
          log(`⚖️ ${myF.name} is no longer eligible to win the title — only ${opp.name} can leave with a belt.`,'red');
        }
      }
    });
    S.card=S.card.filter(f=>f.isMine);
    rebuildR();sanctionTick(weekEvents);gpTick(weekEvents);p4pTick(weekEvents);prTick(weekEvents);bxTick(weekEvents);bxStoryTick(weekEvents);facTick(weekEvents);sstTick(weekEvents);prsTick(weekEvents);sfTick(weekEvents);recTick(weekEvents);wmTick(weekEvents);coTick(weekEvents);genCard();genOffers();
    // Rematch clauses that weren't answered are enforced
    S.offers.filter(o=>o.forced&&o.exp<=S.week).forEach(o=>{acceptOffer(o,true);weekEvents.push(`🔁 Rematch enforced: ${o.fighter.name} vs ${o.opp.name}`);});

    // Show events in overlay
    const fightNights=dueFights();
    if(fightNights.length)weekEvents.unshift(`⭐ FIGHT NIGHT — ${fightNights.map(f=>(f.fa.myFighter?f.fa:f.fb).name).join(', ')}`);
    const newOffers=S.offers.filter(o=>o.exp===S.week+2);
    if(newOffers.length)weekEvents.push(`📋 New offer: ${newOffers[0].fighter.name}`);
    if(S.sponsorInc>0)weekEvents.push(`💰 Sponsor income: +$${S.sponsorInc.toLocaleString()}`);
    weekEvents.slice(0,4).forEach(e=>addEvt(e));
    if(!weekEvents.length)addEvt('Quiet week in the boxing world...');

    if(S.cash<0&&!(S.career&&S.career.ended)){
      if(DIFF().bailout&&!S.career.bailout){
        S.career.bailout=true;ledger('Investor bailout',Math.abs(S.cash)+25000);gainRep(-10);
        milestone('🆘','Broke — an investor bails the gym out. It only happens once.');
        log('🆘 You ran out of money. An investor covers the debt and adds $25,000 — but there won\'t be a second time. Reputation −10.','red');
        toast('🆘 Investor bailout — this only happens once','r',7000);
      } else if(debtWeek()){overlay.classList.remove('on');renderAll();endCareer('bankrupt');return;}
    }
    if(S.cash>=0)S.redWeeks=0;
    if(careerOver())setTimeout(()=>endCareer('complete'),1600);

    chkGoals();triggerEvent();saveGame();
    updateSeasonBar();

    // Year-end review (fires at end of each 52-week year)
    if(S.week%YEAR_WEEKS===0)setTimeout(triggerYearEnd,1200);

    setTimeout(()=>{
      overlay.classList.remove('on');
      renderAll();
      setTimeout(()=>{if(S.academy&&S.academy.pending)showAmResults();else showWSum();},300);
    },900);
  },400);
}
function calcCD(win,ko,rank){const rm=rank<=3?1.5:rank<=8?1.2:rank<=15?.9:.55;let b=win?4+Math.floor(Math.random()*7):ko?14+Math.floor(Math.random()*10):8+Math.floor(Math.random()*8);return Math.max(1,Math.round(b*rm));}

// ═══════════════════════════════════════════════
// HUD
// ═══════════════════════════════════════════════
let hudIv=null,hudSpd=1800,hudStep=null;

function showPreFight(fa,fb,fight,onOK){
  const odds=calcOdds(fa,fb,fight);
  const myF=fa.myFighter?fa:fb.myFighter?fb:null;
  const mmA=SM[fa.styleKey||'BOXER_P'][fb.styleKey||'BOXER_P'];
  const stEdge=mmA>1.05?`${STYLES[fa.styleKey||'BOXER_P'].name} has edge`:mmA<.95?`${STYLES[fb.styleKey||'BOXER_P'].name} has edge`:'Even matchup';
  const dots=f=>(f.hist||[]).slice(0,5).map(x=>`<span class="fdot ${x.r==='W'?'w':x.r==='D'||x.r==='NC'?'d':'l'}"></span>`).join('')||'<span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">No fights yet</span>';
  const hdr=document.getElementById('pf-hdr');
  hdr.textContent=`${fight.isTitle?'★ TITLE FIGHT — ':''}${DIVS[fa.dIdx].name.toUpperCase()} · ${schedRounds(fa,fb,fight)} ROUNDS`;
  hdr.style.background=fight.isTitle?'linear-gradient(90deg,#a07800,#E9B92F)':'var(--gold)';
  document.getElementById('pf-body').innerHTML=`
    <div class="pf-vs">
      <div class="pf-f">
        <div class="pf-fname" style="color:var(--blue)">${fa.name}</div>
        <div class="pf-nick">"${fa.nick||'The Fighter'}"</div>
        <div class="hf-rec">${recBig(fa)}</div>
        <div class="pf-meta">${nbf(fa.nat)} ${fa.nat.name} | Age ${fa.age} | Rank #${fa.rank}<br/>${STYLES[fa.styleKey||'BOXER_P'].name} · ${stanceName(fa)}<br/>Form: ${dots(fa)}${fa.myFighter&&fa.campFocus?`<br/>Camp: <span style="color:var(--orange)">${fa.campFocus.toUpperCase()}</span>`:''}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
        <div class="pf-odds"><div class="pf-odds-n" style="color:var(--blue)">${odds.oA}</div><div class="pf-odds-l">BLUE CORNER</div></div>
        <div style="text-align:center;font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;font-size:calc(16px * var(--fs,1));color:var(--dim)">VS</div>
        <div class="pf-odds"><div class="pf-odds-n" style="color:var(--red)">${odds.oB}</div><div class="pf-odds-l">RED CORNER</div></div>
      </div>
      <div class="pf-f">
        <div class="pf-fname" style="color:var(--red)">${fb.name}</div>
        <div class="pf-nick">"${fb.nick||'The Fighter'}"</div>
        <div class="hf-rec">${recBig(fb)}</div>
        <div class="pf-meta">${nbf(fb.nat)} ${fb.nat.name} | Age ${fb.age} | Rank #${fb.rank}<br/>${STYLES[fb.styleKey||'BOXER_P'].name} · ${stanceName(fb)}<br/>Form: ${dots(fb)}</div>
      </div>
    </div>
    <div class="pf-sec">
      <div class="pf-sec-title">WIN PROBABILITY</div>
      <div style="display:flex;justify-content:space-between;font-size:calc(13px * var(--fs,1));margin-bottom:4px">
        <span style="color:var(--blue)">${fa.name.split(' ').pop()||fa.name} ${odds.pA}%</span>
        <span style="color:var(--red)">${odds.pB}% ${fb.name.split(' ').pop()||fb.name}</span>
      </div>
      <div class="pf-bar"><div class="pf-a" style="width:${odds.pA}%"></div><div class="pf-b" style="width:${odds.pB}%"></div></div>
    </div>
    <div class="pf-sec">
      <div class="pf-sec-title">MATCHUP BREAKDOWN</div>
      <div class="pf-row"><span class="pf-lbl">Style Edge</span><span class="pf-val">${stEdge}</span></div>
      <div class="pf-row"><span class="pf-lbl">Stance</span><span class="pf-val">${stanceLine(fa,fb)}</span></div>
      <div class="pf-row"><span class="pf-lbl">Discipline</span><span class="pf-val">${[fa,fb].map(f=>`${f.name.split(' ')[0]} ${(roughTag(f)||['Average'])[0]}`).join(' · ')}</span></div>
      <div class="pf-row"><span class="pf-lbl">KO Ratio</span><span class="pf-val">${fa.name.split(' ')[0]} ${koPct(fa)}% · ${fb.name.split(' ')[0]} ${koPct(fb)}%</span></div>
      <div class="pf-row"><span class="pf-lbl">Power</span><span class="pf-val">${fa.power>fb.power?fa.name.split(' ')[0]:fb.name.split(' ')[0]} +${Math.abs(fa.power-fb.power)}</span></div>
      <div class="pf-row"><span class="pf-lbl">Speed</span><span class="pf-val">${fa.speed>fb.speed?fa.name.split(' ')[0]:fb.name.split(' ')[0]} +${Math.abs(fa.speed-fb.speed)}</span></div>
      <div class="pf-row"><span class="pf-lbl">Chin</span><span class="pf-val">${fa.chin>fb.chin?fa.name.split(' ')[0]:fb.name.split(' ')[0]} +${Math.abs(fa.chin-fb.chin)}</span></div>
      ${myF?`<div class="pf-row"><span class="pf-lbl">Morale</span><span class="pf-val" style="color:${mCol(myF.morale||60)}">${mLbl(myF.morale||60)} (${myF.morale||60}/100)</span></div>`:''}
    </div>
    ${locPF(fight,fa,fb)}${commPF(fight)}${offPF(fight,fa,fb)}${fight.venue?`<div class="pf-sec"><div class="pf-sec-title">VENUE</div>
      <div class="pf-row"><span class="pf-lbl">${fight.venue.name}</span><span class="pf-val" style="color:var(--orange)">${fight.attend.toLocaleString()} fans</span></div>
      <div class="pf-row"><span class="pf-lbl">Gate Revenue</span><span class="pf-val" style="color:var(--green)">+$${fight.revenue.toLocaleString()}</span></div>
    </div>`:''}
    <div style="display:flex;gap:8px;margin-top:6px">
      <button class="btn g" id="pf-go" style="flex:1;padding:10px;font-size:calc(15px * var(--fs,1))">▶ LET'S FIGHT</button>
      <button class="btn" id="pf-cancel" style="padding:10px">CANCEL</button>
    </div>`;
  if(isW(fa.dIdx)){const pb=document.getElementById('pf-body');pb.innerHTML=sheify(pb.innerHTML);}
  document.getElementById('pf-bg').classList.add('on');
  document.getElementById('pf-go').onclick=()=>{document.getElementById('pf-bg').classList.remove('on');onOK();};
  document.getElementById('pf-cancel').onclick=()=>document.getElementById('pf-bg').classList.remove('on');
  document.querySelectorAll('#pf-body [data-obj]').forEach(b=>b.onclick=()=>{if(objectJudge(fight,+b.dataset.obj)){renderFin();showPreFight(fa,fb,fight,onOK);}});
}

function showPressConf(result,fight){
  const myF=result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;if(!myF)return;
  const win=result.winner===myF&&!result.draw,ko=result.method==='KO';
  const opp=result.fa===myF?result.fb:result.fa;
  document.getElementById('press-body').innerHTML=`
    <div class="press-f">${nbf(myF.nat)} "${myF.nick||myF.name}" ${myF.name}</div>
    <div class="press-q">${result.draw?QD[Math.floor(Math.random()*QD.length)](myF.name):getQ(myF,win,ko)}</div>
    <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-bottom:14px">
      ${result.nc?`No contest with ${opp.name} — ${result.stopReason}. Rest: ${myF.coolUntil-S.week}wks.`:result.draw?`${result.method} with ${opp.name}${cardsTxt(result)}. Rest: ${myF.coolUntil-S.week}wks.`:win?`Victory over ${opp.name} by ${result.method}. Now ranked #${myF.rank}.`:`Defeat to ${opp.name} by ${result.method}. Rest: ${myF.coolUntil-S.week}wks.`}
      ${(myF.streak||0)>=3?`<br/>🔥 Win streak: ${myF.streak}`:''}
    </div>
    <button class="btn ${win?'g':'r'}" onclick="document.getElementById('press-bg').classList.remove('on')" style="width:100%;padding:8px">CLOSE</button>`;
  if(isFem(myF)){const pb=document.getElementById('press-body');pb.innerHTML=sheify(pb.innerHTML);}
  document.getElementById('press-bg').classList.add('on');
}

function runHUD(fa,fb,fight,onDone){
  showPreFight(fa,fb,fight,()=>startHUD(fa,fb,fight,onDone));
}

// Trainer advice — the same read the AI corner makes, explained in plain words
function cornerAdvice(fs,side){
  const s=fs.sides[side],o=fs.sides[side==='a'?'b':'a'];
  const next=fs.round+1;
  const mine=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.a:x.b),0);
  const theirs=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.b:x.a),0);
  const oName=o.f.name.split(' ').pop();
  if(fs.round===0){
    const t={SWARMER:'body',SLUGGER:'ko',OUTBOXER:'box',COUNTER:'box'}[s.f.styleKey]||'balanced';
    const why={body:`Get inside and break ${oName} down early — it pays off late.`,ko:`Your power is the weapon. Let your hands go and test his chin.`,box:`Use your skills, make him miss, bank the early rounds.`,balanced:`Settle in, find your range, fight your fight.`}[t];
    return{t,why};
  }
  if(next>=10&&theirs-mine>=3)return{t:'ko',why:`We're well behind on the cards. You need the knockout.`};
  if(s.h<32)return mine<theirs&&next>=9?{t:'ko',why:`You're hurt AND behind — it's now or never.`}:{t:'box',why:`You're hurt. Tighten up, hold if you need to, survive this round.`};
  if(o.h<38)return{t:'ko',why:`${oName} is hurt! Step on the gas and finish him.`};
  if(o.kd>0&&o.h<55)return{t:'ko',why:`He's been down — he's there to be taken.`};
  if(next>=9&&mine-theirs>=2)return{t:'box',why:`We're ahead. Don't get careless — box and bank the rounds.`};
  if(o.sta<45)return{t:'body',why:`He's tiring. Go downstairs and take what's left of his legs.`};
  if(s.sta<40)return{t:'box',why:`You're gassed. Box smart and get your wind back.`};
  if(next<=4&&s.f.styleKey==='SWARMER')return{t:'body',why:`Keep investing in the body — it'll pay off late.`};
  return{t:'balanced',why:`It's close. Stick to the plan and keep working.`};
}

function startHUD(fa,fb,fight,onDone){
  const fsx=createFight(fa,fb,fight);
  const hud=document.getElementById('hud');hud.classList.add('on');hud.scrollTop=0;
  hud.dataset.live='1';
  const bill=fightBill(fight);
  const tf=bill.title;
  const mySide=fight.neutral?null:fa.myFighter?'a':fb.myFighter?'b':null;
  const myF=mySide?fsx.sides[mySide].f:null;
  let myTactic='balanced',myPace='steady';
  const tKeys=isBoxer()?[...TACTIC_KEYS,'clinch']:TACTIC_KEYS;

  const titleEl=document.getElementById('hud-title');
  titleEl.textContent=(bill.label?bill.label+'  ·  ':'')+DIVS[fa.dIdx].name.toUpperCase()+' BOUT'+(bill.ppv?'  ·  📺 PPV':'');
  titleEl.className='hud-title'+(tf?' tg':'');
  document.getElementById('hud-sub').innerHTML=`${nbf(fa.nat)} "${fa.nick||''}" ${fa.name} <span class="hs-rec">(${recTxt(fa)})</span> &nbsp;vs&nbsp; ${nbf(fb.nat)} "${fb.nick||''}" ${fb.name} <span class="hs-rec">(${recTxt(fb)})</span>`;
  const tvx=fight.isMine?fightTV(fight):null;
  document.getElementById('hud-venue').textContent=(fight.venue?`★ ${fight.venue.name.toUpperCase()} — ${fight.attend.toLocaleString()} FANS`:'')+(tvx&&tvx.kind!=='none'?`${fight.venue?'  ·  ':''}📺 LIVE ON ${tvx.label.toUpperCase()}`:'');
  {const L=fsx.loc;if(L){const hv=document.getElementById('hud-venue');hv.innerHTML=`${flag(L.code)} LIVE FROM ${L.city.toUpperCase()}${crowdHUD(fsx)}`+(hv.textContent?'  ·  '+hv.innerHTML:'');}}
  document.getElementById('h-att').textContent=fight.venue?`${fight.attend.toLocaleString()} in attendance`:'';
  ['hnat-a','hnat-b'].forEach((id,i)=>document.getElementById(id).innerHTML=`${flag([fa,fb][i].nat.code,'lg')}${[fa,fb][i].nat.name.toUpperCase()}`);
  ['hname-a','hname-b'].forEach((id,i)=>document.getElementById(id).textContent=[fa,fb][i].name);
  ['hrec-a','hrec-b'].forEach((id,i)=>{const f=[fa,fb][i];document.getElementById(id).innerHTML=recBig(f);});
  ['hnick-a','hnick-b'].forEach((id,i)=>document.getElementById(id).textContent=`"${[fa,fb][i].nick||''}"`);
  ['hmeta-a','hmeta-b'].forEach((id,i)=>{const f=[fa,fb][i];document.getElementById(id).textContent=`${STYLES[f.styleKey||'BOXER_P'].name}${f.campFocus?' · '+f.campFocus.toUpperCase()+' CAMP':''}`;});
  ['hmor-a','hmor-b'].forEach((id,i)=>{const f=[fa,fb][i];document.getElementById(id).textContent=f.myFighter?`Morale: ${mLbl(f.morale||60)}`:''});
  document.getElementById('hlog').innerHTML='';
  document.getElementById('h-result').style.display='none';
  document.getElementById('h-close').style.display='none';
  document.getElementById('scorecard').style.display='none';
  document.getElementById('pfs').style.display='none';
  document.getElementById('hsc-a').textContent='—';document.getElementById('hsc-b').textContent='—';
  document.getElementById('hrnd').textContent='1';
  ['hhp-a','hhp-b'].forEach(id=>document.getElementById(id).style.width='100%');
  document.getElementById('hst-a').style.width=fsx.sides.a.sta+'%';
  document.getElementById('hst-b').style.width=fsx.sides.b.sta+'%';

  ['corner-panel-wrap','momentum-display','punch-counter','analytics-wrap','ring-wrap'].forEach(id=>document.getElementById(id)?.remove());
  if(window.__ring){try{window.__ring.stop();}catch(e){}window.__ring=null;}
  try{broadcastIntro(fsx,fight,bill).forEach(l=>logLine('intro',l));}catch(e){console.error(e);}

  const last=f=>f.name.split(' ').pop();
  const momWrap=document.createElement('div');
  momWrap.id='momentum-display';momWrap.className='momentum-wrap';
  momWrap.innerHTML=`<div class="momentum-title"><span style="color:var(--blue)">${last(fa)}</span><span style="color:var(--dim)">ROUND MOMENTUM</span><span style="color:var(--red)">${last(fb)}</span></div><div class="momentum-row" id="mom-row"></div>`;
  hud.insertBefore(momWrap,document.getElementById('hlog'));
  let ring=null;
  if(lsGet('shq_ring','1')!=='0'){try{ring=makeRing(fa,fb);window.__ring=ring;hud.insertBefore(ring.el,momWrap);ring.start();}catch(e){console.error(e);ring=null;}}

  const pcWrap=document.createElement('div');pcWrap.id='punch-counter';pcWrap.className='punch-counter';
  pcWrap.innerHTML=`<div class="pc-side left"><div class="pc-name">${last(fa)}</div><div class="pc-stat blue" id="pc-landed-a">0</div><div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)" id="pc-acc-a">0%</div></div>
    <div class="pc-center"><div class="pc-label">LANDED</div><div class="pc-bar"><div class="pc-bar-a" id="pc-bar-a" style="width:50%"></div><div class="pc-bar-b" id="pc-bar-b" style="width:50%"></div></div><div class="pc-label" style="margin-top:4px">ACCURACY</div></div>
    <div class="pc-side right"><div class="pc-name">${last(fb)}</div><div class="pc-stat red" id="pc-landed-b">0</div><div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)" id="pc-acc-b">0%</div></div>`;
  hud.insertBefore(pcWrap,document.getElementById('hlog'));

  const run={a:{thrown:0,landed:0},b:{thrown:0,landed:0}};
  function updatePunchCounter(){
    const total=run.a.landed+run.b.landed||1;
    const pA=Math.round((run.a.landed/total)*100);
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
    set('pc-landed-a',run.a.landed);set('pc-landed-b',run.b.landed);
    set('pc-acc-a',run.a.thrown?Math.round(run.a.landed/run.a.thrown*100)+'%':'0%');
    set('pc-acc-b',run.b.thrown?Math.round(run.b.landed/run.b.thrown*100)+'%':'0%');
    const ba=document.getElementById('pc-bar-a'),bb=document.getElementById('pc-bar-b');
    if(ba)ba.style.width=pA+'%';if(bb)bb.style.width=(100-pA)+'%';
  }
  function logLine(cls,text,html){
    const el=document.createElement('div');el.className=cls;
    if(html)el.innerHTML=html;else el.textContent=text;
    document.getElementById('hlog').prepend(el);
  }

  function beginRound(){
    const tA=mySide==='a'?myTactic:aiTactic(fsx,'a');
    const tB=mySide==='b'?myTactic:aiTactic(fsx,'b');
    if(mySide&&isBoxer())fsx.sides[mySide].pace=myPace;
    const ev=fightRound(fsx,tA,tB);
    if(!ev){endFight();return;}
    document.getElementById('hrnd').textContent=ev.round;
    try{SFX.roundStart();}catch(e){}
    try{ring&&ring.bell(ev.round);}catch(e){}
    document.getElementById('hud-sub').textContent=`ROUND ${ev.round} OF ${fsx.maxR||12}`;
    logLine('','',`<div style="border-top:1px solid #2a2a2a;margin-top:4px;padding-top:4px;font-size:calc(12px * var(--fs,1));letter-spacing:.5px;color:var(--gold)">🔔 ROUND ${ev.round} &nbsp;·&nbsp; <span style="color:var(--blue)">${last(fa)}: ${TACTICS[tA].name}</span> &nbsp;·&nbsp; <span style="color:var(--red)">${last(fb)}: ${TACTICS[tB].name}</span></div>`);
    let i=0;
    (function step(){
      if(i>=ev.exchanges.length){endRound(ev);return;}
      const ex=ev.exchanges[i++];
      const cls={kd:'kd',cut:'cut',stop:'stop',swing:'swing',foul:'foul',cm:'cm'}[ex.type]||((ex.act||'').includes('!')?'big':'norm');
      logLine(cls,`RD ${ev.round}: ${isW(fa.dIdx)?sheify(ex.act):ex.act}`);
      run[ex.by].thrown+=ex.thrown||0;run[ex.by].landed+=ex.landed||0;
      updatePunchCounter();
      try{SFX.hit(ex);}catch(e){}
      try{ring&&ring.exch(ex,hudSpd/5);}catch(e){}
      document.getElementById('hhp-a').style.width=ex.hA+'%';document.getElementById('hhp-b').style.width=ex.hB+'%';
      document.getElementById('hst-a').style.width=ex.stA+'%';document.getElementById('hst-b').style.width=ex.stB+'%';
      setTimeout(step,hudSpd/(ex.type==='kd'||ex.type==='stop'?2:5));
    })();
  }

  function endRound(ev){
    document.getElementById('hhp-a').style.width=ev.hA+'%';document.getElementById('hst-a').style.width=ev.stA+'%';
    document.getElementById('hhp-b').style.width=ev.hB+'%';document.getElementById('hst-b').style.width=ev.stB+'%';
    if(ev.judgeA){document.getElementById('hsc-a').textContent=ev.cA;document.getElementById('hsc-b').textContent=ev.cB;}
    if(ev.judgeA){
      const aWon=ev.judgeA>ev.judgeB;
      logLine('','',`<div style="font-size:calc(12px * var(--fs,1));color:var(--dim);display:flex;justify-content:space-between"><span style="color:${ev.judgeA===ev.judgeB?'var(--dim2)':aWon?'var(--blue)':'var(--red)'}">${ev.judgeA===ev.judgeB?'Even round on the cards':`${aWon?last(fa):last(fb)} takes the round${Math.abs(ev.judgeA-ev.judgeB)>1?' — '+Math.max(ev.judgeA,ev.judgeB)+'-'+Math.min(ev.judgeA,ev.judgeB)+'!':''}`}${ev.ded?` <span style="color:#ff9200">(point deducted from ${ev.ded.a?last(fa):last(fb)})</span>`:''}</span><span>Judge A: ${ev.judgeA}-${ev.judgeB}</span></div>`);
    }
    updateMomentum();
    try{ring&&ring.rest();}catch(e){}
    if(fsx.winner||fsx.round>=(fsx.maxR||12)){setTimeout(endFight,fsx.winner?1400:800);return;}
    showCornerPanel(ev);
  }

  function endFight(){
    hud.dataset.live='';
    try{SFX.finish(fsx,!!(myF&&fsx.winner===myF));}catch(e){}
    try{ring&&ring.finish(fsx.winner?(fsx.winner===fa?'a':'b'):null,/KO/.test(fsx.method||''));}catch(e){}
    finishHUD(finalizeFight(fsx),fight,onDone);
  }

  function updateMomentum(){
    const row=document.getElementById('mom-row');if(!row)return;
    row.innerHTML=fsx.evts.filter(ev=>ev.judgeA).map(ev=>`<div class="momentum-seg ${ev.judgeA>ev.judgeB?'a-dom':ev.judgeB>ev.judgeA?'b-dom':'even'}" title="Round ${ev.round}"></div>`).join('');
  }

  function statusLine(k){
    const s=fsx.sides[k];
    const hp=Math.round(s.h),st=Math.round(s.sta);
    const tag=hp<35?'<span style="color:var(--red)">HURT</span>':hp<60?'<span style="color:var(--gold)">WORN</span>':'<span style="color:var(--green)">FRESH</span>';
    return `${tag} · HP ${hp} · Stamina ${st}${s.cut?` · <span style="color:#ff6688">🩸 ${s.cutSev>=3?'BAD CUT':'CUT'}</span>`:''}${s.swell>=2?' · <span style="color:#ff6688">👁 EYE CLOSING</span>':s.swell>=1?' · <span style="color:#ff6688">👁 SWELLING</span>':''}${s.kd?` · <span style="color:#ffcc00">${s.kd} KD</span>`:''}${fsx.fouls&&fsx.fouls[k].ded?` · <span style="color:#ff9200">−${fsx.fouls[k].ded} PT</span>`:fsx.fouls&&fsx.fouls[k].warn?` · <span style="color:#ff9200">⚠ WARNED</span>`:''}${s.body>12?' · body hurting':''}`;
  }

  function cornerCall(){return TACTICS[myTactic].name+(isBoxer()&&myPace!=='steady'?' · '+PACE[myPace].name:'');}
  function showCornerPanel(ev){
    document.getElementById('corner-panel-wrap')?.remove();
    const wrap=document.createElement('div');wrap.id='corner-panel-wrap';
    const pre=!ev;
    const nextRd=fsx.round+1;
    let cardStatus='';
    if(ev){
      const aHead=ev.cA>ev.cB,bHead=ev.cB>ev.cA;
      cardStatus=aHead?`<span style="color:var(--blue)">${last(fa)} ahead ${ev.cA}-${ev.cB}</span>`:bHead?`<span style="color:var(--red)">${last(fb)} ahead ${ev.cB}-${ev.cA}</span>`:'<span style="color:var(--dim)">Even on Judge A\'s card</span>';
    }
    if(!mySide){
      wrap.innerHTML=`<div class="corner-panel"><div class="corner-title">END OF ROUND ${ev.round}</div>
        <div class="corner-round-score">${cardStatus}</div>
        <button class="corner-next" id="corner-next-btn">NEXT ROUND →</button></div>`;
    } else {
      const oppK=mySide==='a'?'b':'a';
      const adv=cornerAdvice(fsx,mySide);
      if(pre)myTactic=adv.t;
      const oppLast=ev?TACTICS[fsx.sides[oppK].tactics[fsx.sides[oppK].tactics.length-1]]:null;
      wrap.innerHTML=`<div class="corner-panel">
        <div class="corner-title">${pre?'GAME PLAN':'CORNER'} — ${last(myF).toUpperCase()}</div>
        <div class="corner-round-score">${pre?'Before the opening bell':`After Round ${ev.round} of ${fsx.maxR||12} · ${cardStatus}`}</div>
        <div style="font-size:calc(13px * var(--fs,1));line-height:1.7;margin-bottom:8px;background:#191613;border-radius:3px;padding:6px 9px">
          <div><span style="color:var(--blue)">YOU</span> — ${statusLine(mySide)}</div>
          <div><span style="color:var(--red)">${last(fsx.sides[oppK].f).toUpperCase()}</span> — ${statusLine(oppK)}${oppLast?` · <span style="color:var(--dim)">his corner: ${oppLast.name}</span>`:''}</div>
        </div>
        ${cutmanReport(fsx,mySide)}
        <div style="font-size:calc(13.5px * var(--fs,1));margin-bottom:9px;padding:6px 9px;border-left:3px solid var(--gold);background:#1a1400">🗣 <b style="color:var(--gold)">${trainerTitle(myF)}:</b> "${adv.why}" <span style="color:var(--dim)">— suggests ${TACTICS[adv.t].name}</span></div>
        <div class="corner-choices cc${tKeys.length}">
          ${tKeys.map((k,i)=>{const t=TACTICS[k];return `<div class="corner-btn ${k===myTactic?'selected':''}" data-corner="${k}">
            <span class="corner-btn-icon">${t.icon}</span>
            <div class="corner-btn-name">${t.name}</div>
            <div class="corner-btn-desc">${t.desc}</div>
            <div class="corner-btn-effect ${k==='ko'?'neg':'pos'}">${t.fx}</div>
            <div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim);margin-top:4px">Key ${i+1}</div>
          </div>`;}).join('')}
        </div>
        ${isBoxer()?`<div class="pace-row"><span class="pace-lbl">PACE</span>${Object.entries(PACE).map(([k,p])=>`<button class="pace-btn ${k===myPace?'selected':''}" data-pace="${k}" title="${p.desc}">${p.icon} ${p.name}</button>`).join('')}<span class="pace-desc" id="pace-desc">${PACE[myPace].desc}</span></div>`:''}
        <button class="corner-next" id="corner-next-btn">${pre?'🔔 RING THE BELL':'NEXT ROUND'} → <span style="font-size:calc(13px * var(--fs,1));opacity:.7">(${cornerCall()})</span></button>
      </div>`;
    }
    hud.appendChild(wrap);
    hud.scrollTop=hud.scrollHeight;
    wrap.querySelectorAll('.corner-btn').forEach(btn=>{
      btn.onclick=()=>{
        myTactic=btn.dataset.corner;
        wrap.querySelectorAll('.corner-btn').forEach(b=>b.classList.toggle('selected',b===btn));
        document.getElementById('corner-next-btn').innerHTML=`${pre?'🔔 RING THE BELL':'NEXT ROUND'} → <span style="font-size:calc(13px * var(--fs,1));opacity:.7">(${cornerCall()})</span>`;
      };
    });
    wrap.querySelectorAll('.pace-btn').forEach(btn=>{
      btn.onclick=()=>{
        myPace=btn.dataset.pace;
        wrap.querySelectorAll('.pace-btn').forEach(b=>b.classList.toggle('selected',b===btn));
        document.getElementById('pace-desc').textContent=PACE[myPace].desc;
        document.getElementById('corner-next-btn').innerHTML=`${pre?'🔔 RING THE BELL':'NEXT ROUND'} → <span style="font-size:calc(13px * var(--fs,1));opacity:.7">(${cornerCall()})</span>`;
      };
    });
    document.getElementById('corner-next-btn').onclick=()=>{wrap.remove();beginRound();};
  }

  if(mySide)showCornerPanel(null);else beginRound();
}

function finishHUD(result,fight,onDone){
  // Remove stale corner panel
  document.getElementById('corner-panel-wrap')?.remove();
  // Show scorecard first
  buildSC(result);
  // Analytics below scorecard
  buildAnalytics(result,fight);
  try{document.querySelector('#analytics-wrap .analytics-panel')?.insertAdjacentHTML('beforeend',punchStatsHTML(result));
    const hl=document.getElementById('hlog');broadcastResult(result,fight).forEach(l=>{const el=document.createElement('div');el.className='intro ann';el.textContent=l;hl.prepend(el);});}catch(e){console.error(e);}
  buildPFS(result,fight);
  const myF=fight.neutral?null:result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;
  const tw=myF&&!result.draw&&result.winner===myF&&S.belts[myF.dIdx].some(b=>b&&b.hId===result.loser.id);
  const resEl=document.getElementById('h-result');
  if(result.nc){resEl.textContent=`🚫 NO CONTEST — ${(result.stopReason||'').toUpperCase()} · RD ${result.koRnd}`;resEl.className='h-result draw';}
  else if(result.draw){resEl.textContent=`🤝 IT'S A ${result.tech?'TECHNICAL ':''}DRAW — ${result.method.toUpperCase()}${cardsTxt(result)}${[result.fa,result.fb].some(f=>holdsBeltIn(f,f.dIdx))?' · THE CHAMPION RETAINS':''}`;resEl.className='h-result draw';}
  else{resEl.textContent=`${result.winner.nat.code} ${result.winner.name.toUpperCase()} WINS — ${result.method.toUpperCase()}${cardsTxt(result)}${result.koRnd?` · RD ${result.koRnd}`:''}${result.stopReason&&result.method==='TKO'?` (${result.stopReason.toUpperCase()})`:''}`;
  resEl.className='h-result '+(tw?'tw':result.winner===result.fa?'win':'loss');}
  resEl.style.display='block';
  const cl=document.getElementById('h-close');cl.style.display='block';
  cl.onclick=()=>{
    document.getElementById('hud').classList.remove('on');
    document.getElementById('corner-panel-wrap')?.remove();
    document.getElementById('momentum-display')?.remove();
    document.getElementById('punch-counter')?.remove();
    document.getElementById('analytics-wrap')?.remove();
    if(myF)setTimeout(()=>showPressConf(result,fight),200);
    onDone(result);
  };
  // Scroll to show result + scorecard
  setTimeout(()=>{const h=document.getElementById('hud'),dec=isDec(result.method),t=dec?document.getElementById('scorecard'):document.getElementById('h-result');h.scrollTop=Math.max(0,h.scrollTop+t.getBoundingClientRect().top-h.getBoundingClientRect().top-(dec?10:40));},100);
}

function buildAnalytics(result,fight){
  // Remove existing analytics
  document.getElementById('analytics-wrap')?.remove();
  const myF=result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;
  const wrap=document.createElement('div');wrap.id='analytics-wrap';

  const fa=result.fa,fb=result.fb;
  const pA=result.punchesA,pB=result.punchesB;
  const accA=pA.thrown>0?Math.round((pA.landed/pA.thrown)*100):0;
  const accB=pB.thrown>0?Math.round((pB.landed/pB.thrown)*100):0;
  const aLandedMore=pA.landed>pB.landed;
  const bLandedMore=pB.landed>pA.landed;

  // Camp contribution note
  let campNote='';
  if(myF?.campFocus){
    const contrib=myF.campFocus==='power'?'+12% power output':myF.campFocus==='speed'?'+8% speed / accuracy':'+10% stamina retention';
    campNote=`<div class="camp-contribution">💪 <strong>${myF.campFocus.toUpperCase()} CAMP</strong> active — ${contrib} for ${myF.name}.</div>`;
  }
  // Corner calls made during the fight
  let callsNote='';
  if(myF){
    const calls=(myF===fa?result.tacticsA:result.tacticsB)||[];
    if(calls.length){
      const counts={};calls.forEach(c=>counts[c]=(counts[c]||0)+1);
      callsNote=`<div class="camp-contribution" style="margin-top:6px">🗣 <strong>YOUR CORNER CALLS</strong> — ${Object.entries(counts).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`${v}× ${TACTICS[k].name}`).join(' · ')}</div>`;
    }
  }

  wrap.innerHTML=`<div class="analytics-panel">
    <div class="analytics-title">
      <span>FIGHT ANALYTICS</span>
      <span style="font-size:calc(13px * var(--fs,1));color:var(--dim);letter-spacing:1px">${result.method.toUpperCase()}</span>
    </div>
    <!-- Momentum chart -->
    <div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:4px">
        <span style="color:var(--blue)">${fa.name.split(' ').pop()}</span>
        <span>ROUND DOMINANCE</span>
        <span style="color:var(--red)">${fb.name.split(' ').pop()}</span>
      </div>
      <canvas class="momentum-canvas" id="analytics-momentum" width="460" height="60"></canvas>
    </div>
    <!-- Punch stats -->
    <div class="analytics-cols">
      <div class="analytics-col">
        <div class="analytics-col-name" style="color:var(--blue)">${fa.name} ${fa.myFighter?'(YOUR FIGHTER)':''}</div>
        <div class="analytics-stat"><span>Punches thrown</span><span class="analytics-stat-val">${pA.thrown}</span></div>
        <div class="analytics-stat"><span>Punches landed</span><span class="analytics-stat-val ${aLandedMore?'better':''}">${pA.landed}</span></div>
        <div class="analytics-stat"><span>Accuracy</span><span class="analytics-stat-val ${accA>accB?'better':''}">${accA}%</span></div>
        <div class="analytics-stat"><span>Rounds won (Judge A)</span><span class="analytics-stat-val">${result.evts.filter(ev=>ev.judgeA>ev.judgeB).length}</span></div>
        <div class="analytics-stat"><span>Knockdowns scored</span><span class="analytics-stat-val">${result.kdB||0}</span></div>
      </div>
      <div class="analytics-col">
        <div class="analytics-col-name" style="color:var(--red)">${fb.name} ${fb.myFighter?'(YOUR FIGHTER)':''}</div>
        <div class="analytics-stat"><span>Punches thrown</span><span class="analytics-stat-val">${pB.thrown}</span></div>
        <div class="analytics-stat"><span>Punches landed</span><span class="analytics-stat-val ${bLandedMore?'better':''}">${pB.landed}</span></div>
        <div class="analytics-stat"><span>Accuracy</span><span class="analytics-stat-val ${accB>accA?'better':''}">${accB}%</span></div>
        <div class="analytics-stat"><span>Rounds won (Judge A)</span><span class="analytics-stat-val">${result.evts.filter(ev=>ev.judgeB>ev.judgeA).length}</span></div>
        <div class="analytics-stat"><span>Knockdowns scored</span><span class="analytics-stat-val">${result.kdA||0}</span></div>
      </div>
    </div>
    ${campNote}
    ${callsNote}
  </div>`;

  // Insert after scorecard so order is: scorecard → analytics
  const sc=document.getElementById('scorecard');
  if(sc&&sc.nextSibling){sc.parentNode.insertBefore(wrap,sc.nextSibling);}
  else{document.getElementById('hud').appendChild(wrap);}

  // Draw momentum canvas
  requestAnimationFrame(()=>{
    const canvas=document.getElementById('analytics-momentum');if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const w=canvas.offsetWidth||460,h=60;canvas.width=w;canvas.height=h;
    const evts=result.evts;const segW=w/Math.max(evts.length,1);
    evts.forEach((ev,i)=>{
      const aWon=ev.judgeA>ev.judgeB,bWon=ev.judgeB>ev.judgeA;
      const x=i*segW;const bh=h*0.85;
      if(aWon){ctx.fillStyle='rgba(0,200,255,.65)';ctx.fillRect(x,h-bh,segW-1,bh);}
      else if(bWon){ctx.fillStyle='rgba(255,51,51,.65)';ctx.fillRect(x,h-bh,segW-1,bh);}
      else{ctx.fillStyle='rgba(100,100,100,.3)';ctx.fillRect(x,h*.3,segW-1,h*.4);}
      // Round number
      ctx.fillStyle='rgba(255,255,255,.4)';ctx.font='11px monospace';ctx.textAlign='center';
      ctx.fillText(ev.round,x+segW/2,h-2);
    });
  });
}

function buildPFS(result,fight){
  const myF=result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;
  if(!myF||!fight.isMine){document.getElementById('pfs').style.display='none';return;}
  const st=settleFight(fight,result);
  const sg=v=>v>0?'+'+money(v):v<0?money(v):'—';
  const rows=[{l:`${myF.name}'s purse${fight.weightMiss?' (docked 15% — missed weight)':''}`,v:money(fight.purse),c:''}];
  st.lines.forEach(L=>rows.push({l:L.l,v:sg(L.v),c:L.v>0?'e':L.v<0?'s':''}));
  rows.push({l:'TOTAL TO SYNDICATE HQ',v:sg(st.total),c:st.total>=0?'e':'s'});
  document.getElementById('pfs-rows').innerHTML=rows.map(r=>`<div class="pfs-row"><span class="pfs-l">${r.l}</span><span class="pfs-v ${r.c}">${r.v}</span></div>`).join('');
  document.getElementById('pfs').style.display='block';
}

function buildSC(result){
  document.getElementById('sc-method').textContent=result.method.toUpperCase();
  const{judges,fa,fb,koRnd}=result;
  const aS=fa.name.split(' ').pop()||fa.name,bS=fb.name.split(' ').pop()||fb.name;
  let html=`<div class="sc-row head"><div class="rd">RD</div>
    <div style="color:var(--blue)">J.A</div><div style="color:var(--blue)">J.B</div><div style="color:var(--blue)">J.C</div>
    <div style="color:var(--red)">J.A</div><div style="color:var(--red)">J.B</div><div style="color:var(--red)">J.C</div></div>
  <div class="sc-row head" style="font-size:calc(11.5px * var(--fs,1));background:#191613"><div></div>
    <div style="color:var(--blue)">${aS}</div><div style="color:var(--blue)">${aS}</div><div style="color:var(--blue)">${aS}</div>
    <div style="color:var(--red)">${bS}</div><div style="color:var(--red)">${bS}</div><div style="color:var(--red)">${bS}</div></div>`;
  judges[0].rounds.forEach((_,r)=>{
    html+=`<div class="sc-row data"><div class="rd">${r+1}</div>`;
    for(let j=0;j<3;j++){const s=judges[j].rounds[r].a;html+=`<div class="${s===10?'w':''}">${s}</div>`;}
    for(let j=0;j<3;j++){const s=judges[j].rounds[r].b;html+=`<div class="${s===10?'w':''}">${s}</div>`;}
    html+=`</div>`;
  });
  const wA=result.winner===fa,dr=!!result.draw;
  html+=`<div class="sc-row tot"><div class="rd">TOT</div>`;
  for(let j=0;j<3;j++)html+=`<div class="${dr?(judges[j].tA>judges[j].tB?'wt':'lt'):wA?'wt':'lt'}">${judges[j].tA}</div>`;
  for(let j=0;j<3;j++)html+=`<div class="${dr?(judges[j].tB>judges[j].tA?'wt':'lt'):!wA?'wt':'lt'}">${judges[j].tB}</div>`;
  html+=`</div>`;
  html+=officialsSC(result);
  if(koRnd)html+=`<div style="padding:5px 10px;font-size:calc(12px * var(--fs,1));color:var(--gold);font-family:'Share Tech Mono',monospace">★ Stopped Round ${koRnd}</div>`;
  document.getElementById('sc-grid').innerHTML=html;
  document.getElementById('scorecard').style.display='block';
}

document.querySelectorAll('.spd-btn').forEach(btn=>{
  btn.onclick=()=>{
    applySpeed(parseInt(btn.dataset.spd));
  };
});

