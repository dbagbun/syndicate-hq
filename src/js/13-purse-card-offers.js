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
      log(`❌ ${c.fa.name} vs ${c.fb.name} (${wkTxt(c.fightWeek)}) cancelled — ${dup.name} was already booked to fight on ${wkTxt(S.card.find(x=>x.fa===dup||x.fb===dup)?.fightWeek)}.`,'red');return;}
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
  // a contractual rematch waits out a suspension: the date moves, or no commission could ever license it
  if(o.forced){const clear=Math.max(...[o.fighter,o.opp].map(f=>Math.max(f.medSusp||0,f.drugBan||0)));
    if(clear>=o.fw){o.fw=Math.max(clear,S.week)+4;o.cw=o.fw-S.week;log(`📅 ${o.fighter.name} vs ${o.opp.name} moves to ${wkTxt(o.fw)} while a suspension runs out.`,'blue');}}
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
  if(silent){log(`📅 ${o.fighter.name} vs ${o.opp.name} signed for ${wkTxt(o.fw)} — ${o.desc}.`,'blue');return;}
  toast(`✓ Fight signed: ${o.fighter.name} vs ${o.opp.name} — ${wkTxt(o.fw)} (${contractFights} left on his deal)`,'g',4000);
  log(`Signed: ${o.fighter.nat.code} ${o.fighter.name} vs ${o.opp.nat.code} ${o.opp.name}${o.isTitle?' (TITLE!)':''} — ${wkTxt(o.fw)}`,'blue');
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
      <strong style="color:var(--orange)">${sv.name}, ${sl.city} — ${wkTxt(fw)}</strong>
      <div style="margin:4px 0 6px;padding:6px 8px;background:#120c00;border-radius:3px;line-height:1.6"><div style="color:var(--gold)"><b>MAIN EVENT · ${sf.name} vs ${so.name}</b></div>${running.join('')}</div>
      <span class="${ct.cls}">${ct.txt}</span>${g.sup>0?` · local hero sells tickets: +${Math.round(g.sup*22)}% attendance`:''}${g.vegas?' · Vegas prices: tickets +25%, rent +20%':''}${depth>0?` · <span style="color:var(--green)">card depth: +${Math.round(depth*100)}% tickets</span>`:''}<br/>🩺 ${commOf(sl).name} · ${STRICT_LBL[commOf(sl).strict]} · gate tax ${Math.round(commOf(sl).tax*100)}%${lic(sl).ok?'':` · <span style="color:var(--red)">won't license ${sf.name}: ${lic(sl).why}</span>`}<br/>
      Rent: <span style="color:var(--red)">-$${rent.toLocaleString()}</span> | Revenue: <span style="color:var(--green)">+$${rev.toLocaleString()}</span> (${att.toLocaleString()} fans)${hCost?` | House purses: <span style="color:var(--red)">-$${hCost.toLocaleString()}</span>`:''}<br/>
      Gate net: <strong style="color:${profit>=0?'var(--green)':'var(--red)'}">${profit>=0?'+':''}\$${profit.toLocaleString()}</strong> + your cut of every one of your fighters' purses<br/>
      <span style="color:var(--blue)">Fight Night: ${wkTxt(fw)}</span>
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
      log(`🎪 Event booked at ${sv.name}, ${sl.city} — ${wkTxt(fw)}. Main event: ${sf.name} vs ${so.name}${bouts.length?` · plus ${bouts.length} supporting bout${bouts.length>1?'s':''} (${bouts.map(b=>b.a.name.split(' ').pop()+' v '+b.b.name.split(' ').pop()).join(', ')})`:''}.`,'purple');
      toast(`🎪 ${1+bouts.length}-fight card booked at ${sv.name} — ${wkTxt(fw)}`,'',4000);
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

