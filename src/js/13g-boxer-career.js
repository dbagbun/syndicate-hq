// ═══════════════════════════════════════════════
// BOXER CAREER CHOICES — your team (a manager, maybe a promoter), several offers
// on the table at once, turning them all down to wait for better, and call-outs
// both ways. State: S.bx {mgr, prom, wait, callCd, callOpp, inCall, pitches ...}
// ═══════════════════════════════════════════════
const BX_TRAINER=.10;
const BX_MGR={
  uncle: {n:'Family manager',cut:.05,offers:2,purse:.92,call:-.1,fee:0,    d:'Your uncle looks after things. Cheap and loyal — but he doesn\'t know anybody, so fewer and smaller offers.'},
  pro:   {n:'Pro manager',   cut:.15,offers:3,purse:1,  call:0,  fee:3000, d:'A proper manager with a contacts book.'},
  broker:{n:'Power broker',  cut:.20,offers:4,purse:1.1,call:.15,fee:15000,sp:25,rank:30,d:'The man every promoter calls first: bigger purses, more offers, and fighters take his calls — for the biggest cut.'},
};
const BX_PROM={
  stars:    {purse:1.15,extra:'step',d:'They want you in with the best — big fights, big purses.'},
  prospects:{purse:1.05,extra:'safe',star:1,d:'They build you slowly: winnable fights and plenty of TV.'},
  balanced: {purse:1.1, extra:null,  d:'A bit of both.'},
};
const BX_KINDS={
  level:{l:'',        mult:1},
  step: {l:'STEP-UP', mult:1.15},   // the purse is already priced on his (better) ranking
  safe: {l:'TUNE-UP', mult:.8},
  away: {l:'AWAY DAY',mult:1.3},
};
function bx(){if(!S.bx)S.bx={mgr:'pro',prom:null,wait:0,callCd:0,callOpp:null,callWins:0,inCall:null,pitches:[],lastPitch:S.week,mgrWk:-99,genWk:-1,promos:0};return S.bx;}
const bxKeep=()=>Math.round((1-BX_TRAINER-BX_MGR[bx().mgr].cut)*100)/100;
function bxSync(){const me=meF();if(me&&me.contract)me.contract.cut=bxKeep();}
const bxPurseMult=()=>{const B=bx();return BX_MGR[B.mgr].purse*(B.prom?BX_PROM[B.prom.focus].purse:1)*(1+.1*Math.min(3,B.wait));};

// ── Offers: several at once, of different kinds
function bxOkOpp(me,f){const locked=lockedIds();return f&&!f.myFighter&&!f.bookedOnCard&&!locked.has(f.id)&&f.id!==me.id&&f.coolUntil<=S.week+6&&!f.retired;}
function bxPickOpp(me,kind){
  const R=(S.rankings[me.dIdx]||[]).filter(f=>bxOkOpp(me,f)&&!S.offers.some(o=>o.fighter===me&&o.opp===f));
  const pool=kind==='step'?R.filter(f=>f.rank<me.rank-2&&f.rank>=me.rank-25)
    :kind==='safe'?R.filter(f=>f.rank>me.rank+5&&f.rank<=me.rank+35&&f.rating<=me.rating-2)
    :R.filter(f=>Math.abs(f.rank-me.rank)<=7);
  return pool.length?pool[rnd(Math.min(pool.length,kind==='step'?6:pool.length))]:null;
}
function bxMakeOffer(me,opp,kind,mult){ // also used for Stable fighters' second offers and call-outs (mult 1)
  const d=me.dIdx,tf=isTF(me,opp,d),ctx=titleContext(me,opp,null),wl=Math.max(0,me.coolUntil-S.week),K=BX_KINDS[kind]||BX_KINDS.level;
  const purse=calcPurse(Math.min(me.rank,opp.rank),d,tf)*(tf?1:K.mult)*(mult??bxPurseMult());
  const fw=S.week+Math.max(wl,tf?5:3)+rnd(6),oppB=beltsIn(opp,d);
  const desc=tf?`WORLD TITLE SHOT — ${oppB.map(b=>b.org).join(' · ')} ${DIVS[d].name}`:`${K.l?K.l+' — ':''}${DIVS[d].name} #${me.rank} vs #${opp.rank}`;
  const o={fighter:me,opp,purse:Math.round(purse/100)*100,desc,wl,eligible:wl===0&&me.weightCamp<=S.week,isTitle:tf,fw,cw:fw-S.week,exp:S.week+2,counter:false,unif:ctx.unif,elim:null,bx:kind,bxP:true};
  o.loc=kind==='away'?hometown(opp):pickLoc(me,opp,tf||ctx.unif);
  if(kind!=='away'&&crowdTag(me,opp,o.loc).tag==='AWAY'){o.purse=Math.round(o.purse*1.15/100)*100;o.awayPrem=true;}
  if(kind==='safe')o.dev=true;
  return o;
}
// called at the end of genOffers: top your offers up to what your team can bring in
function bxOffers(){
  const me=meF(),B=bx();if(!me||S.boxerAm)return;
  if(me.bookedOnCard||S.card.some(c=>c.fa===me||c.fb===me)){B.wait=0;return;}
  if(B.genWk===S.week||gpLocked(me.id)||me.weightCamp>S.week||activeOrderFor(me.id)||me.injury)return;
  B.genWk=S.week;
  const mine=()=>S.offers.filter(o=>o.fighter===me);
  mine().forEach(o=>{if(!o.bxP&&!o.forced&&!o.isRematch){o.purse=Math.round(o.purse*bxPurseMult()/100)*100;o.bxP=true;o.bx='level';}});
  const want=BX_MGR[B.mgr].offers+(B.prom?1:0);
  // one of each kind first (your promoter's taste, then a step-up if you've waited), then more of the main ones
  const order=[...new Set([B.prom&&BX_PROM[B.prom.focus].extra,B.wait?'step':null,'level','step','safe','away'].filter(Boolean))];
  const add=k=>{if(mine().length>=want)return;const opp=bxPickOpp(me,k);if(opp)S.offers.push(bxMakeOffer(me,opp,k));};
  order.forEach(k=>{if(!mine().some(o=>o.bx===k))add(k);});
  ['level','step','level'].forEach(add);
}
// turn everything down: next week's offers are better, but the clock and the fans don't wait
function bxWait(){
  const me=meF(),B=bx();if(!me)return;
  S.offers=S.offers.filter(o=>o.fighter!==me||o.forced);
  B.wait=Math.min(3,B.wait+1);B.genWk=B.waitWk=S.week;
  adjM(me,-3);me.starPower=Math.max(0,(me.starPower||0)-.5);
  log(`🕰 ${me.name} turns down every offer on the table. ${wkTxt(S.week+1)} should bring better money — ${B.wait>1?`that's ${B.wait} weeks of waiting; `:''}the fans won't wait for ever.`,'blue');
}

// ── Call-outs
function bxCallChance(me,opp){
  const B=isBoxer()?bx():null;   // in Stable mode your gym's reputation opens the doors instead of a manager
  let p=.3+((me.starPower||0)-(opp.starPower||0))*.012+(B?BX_MGR[B.mgr].call:(S.rep-40)/400);
  if(opp.rank>me.rank)p+=.3;else p-=Math.max(0,me.rank-opp.rank)*.012;
  if(holdsBeltIn(opp,opp.dIdx))p-=.15;
  if(B&&B.prom&&opp.stable&&opp.stable!==B.prom.n&&RIVALS.includes(opp.stable))p-=.15; // the promoters don't do business
  if(['hothead','showman'].includes(opp.trait?.id))p+=.15;
  return Math.max(.05,Math.min(.9,p));
}
function bxCanCall(opp,me=meF()){
  if(!me||!opp)return 'no';
  const you=isBoxer(),cd=you?bx().callCd:(me.callCd||0);
  if(opp.dIdx!==me.dIdx)return 'Call-outs are for your own division.';
  if(cd>S.week)return `${you?'You':me.name} called someone out recently — try again on ${wkTxt(cd)}.`;
  if(me.bookedOnCard||S.card.some(c=>c.fa===me||c.fb===me))return `${you?'You already have':me.name+' already has'} a fight booked.`;
  if(me.injury)return `${you?'You\'re':me.name+' is'} injured.`;
  if(!you&&(me.contract&&me.contract.fightsRemaining===0||me.weightCamp>S.week||gpLocked(me.id)))return `${me.name} can't take a new fight right now.`;
  if(!bxOkOpp(me,opp))return `${opp.name} isn't available.`;
  if(opp.rank>me.rank+40)return `Calling out the world #${opp.rank} does nothing for you.`;
  if(holdsBeltIn(opp,opp.dIdx)&&me.rank>15)return 'Champions only answer contenders — get into the top 15.';
  return null;
}
function bxCallOut(opp,me=meF()){
  const you=isBoxer(),why=bxCanCall(opp,me);if(why){toast(why,'r',4000);return false;}
  if(you)bx().callCd=S.week+6;else me.callCd=S.week+6;
  if(Math.random()<bxCallChance(me,opp)){
    S.offers=S.offers.filter(o=>!(o.fighter===me&&o.opp===opp));
    const o=bxMakeOffer(me,opp,opp.rank<me.rank?'step':'level',you?undefined:1);o.purse=Math.round(o.purse*1.2/100)*100;o.desc='📣 CALL-OUT ACCEPTED — '+o.desc;o.callout=true;
    S.offers.unshift(o);if(you)bx().callOpp=opp.id;else me.callOpp=opp.id;boostStar(me,3);
    log(`📣 ${me.name} calls out ${opp.name} — and he says yes. ${wkTxt(o.fw)}, ${money(o.purse)}.`,'hot');toast(`📣 ${opp.name} accepts! The fight is on the Offers page.`,'g',4500);
    return true;
  }
  boostStar(me,1);
  log(`📣 ${me.name} calls out ${opp.name}, who isn't interested. The fans have noticed who's ducking whom.`,'blue');toast(`📣 ${opp.name} won't take the fight.`,'r',4000);
  return 'no';
}
// someone calls you out
function bxCallAccept(){
  const me=meF(),B=bx(),c=B.inCall,opp=c&&fById(c.fid);B.inCall=null;
  if(!me||!opp||!bxOkOpp(me,opp)||me.bookedOnCard){toast('That fight is off.','r');return;}
  const o=bxMakeOffer(me,opp,opp.rank<me.rank?'step':'level');o.purse=Math.round(o.purse*1.2/100)*100;o.desc='📣 YOU ANSWER THE CALL — '+o.desc;o.callout=true;
  S.offers.unshift(o);boostStar(me,2);log(`📣 ${me.name} accepts ${opp.name}'s challenge.`,'hot');
}
function bxCallIgnore(){
  const me=meF(),B=bx(),opp=B.inCall&&fById(B.inCall.fid);B.inCall=null;if(!me)return;
  me.starPower=Math.max(0,(me.starPower||0)-1.5);
  if(opp)log(`📣 ${me.name} ignores ${opp.name}'s call-out. "He's ducking me," says ${opp.name.split(' ').pop()}.`,'red');
}

// ── Promoters
function bxPitch(){
  const me=meF(),B=bx();promoInit();
  const val=Math.round((500+Math.max(0,100-me.rank)*50+(me.starPower||0)*120+(me.fastTrack?2500:0))*(B.droppedWk!=null&&S.week-B.droppedWk<52?.5:1)/500)*500;   // dropped recently: they know it
  const names=Object.keys(S.promo).filter(n=>S.promo[n].cash>val&&!B.pitches.some(p=>p.n===n)).sort(()=>Math.random()-.5).slice(0,1+rnd(2));
  names.forEach(n=>{const P=S.promo[n];B.pitches.push({n,focus:P.focus,bonus:Math.round(val*(.8+Math.random()*.5)/500)*500,fights:3+rnd(3),exp:S.week+3});});
  if(names.length)log(`✉️ ${names.join(' and ')} ${names.length>1?'want':'wants'} to promote ${me.name}.`,'hot');
}
function bxSignProm(i){
  const B=bx(),p=B.pitches[i],me=meF();if(!p||!me||B.prom)return false;
  B.prom={n:p.n,focus:p.focus,left:p.fights,total:p.fights,since:S.week,losses:0};B.pitches=[];B.promos++;
  ledger(`Signing bonus — ${p.n}`,p.bonus);if(S.promo[p.n])S.promo[p.n].cash-=p.bonus;
  me.stable=p.n;S.offers=S.offers.filter(o=>o.fighter!==me||o.forced);B.genWk=-1;
  log(`✍️ ${me.name} signs a ${p.fights}-fight deal with ${p.n} (${money(p.bonus)} up front).`,'green');milestone('✍️',`Signed with ${p.n}`);
  return true;
}
function bxPromAfter(win,draw){
  const B=bx(),P=B.prom,me=meF();if(!P||!me)return;
  P.left--;P.losses=win||draw?0:P.losses+1;
  if(win&&P.focus==='prospects')boostStar(me,BX_PROM.prospects.star);
  if(P.losses>=2&&P.left>0){B.droppedWk=S.week;log(`✂️ ${P.n} drop ${me.name} after two straight losses.`,'red');B.prom=null;me.stable=null;B.lastPitch=S.week+8;return;}  // word gets round: a while before anyone else calls
  if(P.left<=0){log(`📋 ${me.name}'s deal with ${P.n} is done. Free agent — promoters will call.`,'blue');B.prom=null;me.stable=null;B.lastPitch=S.week-6;}
}
// ── Manager
function bxCanMgr(id){
  const M=BX_MGR[id],me=meF(),B=bx();if(!M||!me||B.mgr===id)return 'current';
  if(S.week-B.mgrWk<13)return `You changed manager on ${wkTxt(B.mgrWk)} — wait until ${wkTxt(B.mgrWk+13)}.`;
  if(M.sp&&(me.starPower||0)<M.sp&&me.rank>M.rank)return `He only takes on stars (star power ${M.sp}) or the world top ${M.rank}.`;
  if(S.cash<M.fee)return `Buying out your old manager costs ${money(M.fee)}.`;
  return null;
}
function bxSetMgr(id){
  const why=bxCanMgr(id);if(why){if(why!=='current')toast(why,'r',4000);return false;}
  const B=bx(),M=BX_MGR[id];if(M.fee)ledger(`New manager — ${M.n}`,-M.fee);
  B.mgr=id;B.mgrWk=S.week;bxSync();log(`🤝 ${meF().name} hires a new team: ${M.n}, ${pct(M.cut)} of every purse.`,'blue');
  return true;
}

// ── Weekly and after each fight
function bxTick(evts){
  if(!isBoxer()||S.boxerAm)return;const me=meF();if(!me)return;
  const B=bx();bxSync();
  B.pitches=B.pitches.filter(p=>p.exp>=S.week);
  if(B.inCall&&B.inCall.exp<S.week)bxCallIgnore();
  if(!B.prom&&!B.pitches.length&&S.week-B.lastPitch>=8&&(me.rank<=70||(me.starPower||0)>=12||me.fastTrack)){B.lastPitch=S.week;bxPitch();if(B.pitches.length&&evts)evts.push('✉️ Promoters want you');}
  if(!B.inCall&&me.rank<=80&&!me.bookedOnCard&&!S.card.some(c=>c.fa===me||c.fb===me)&&Math.random()<.05){
    const c=(S.rankings[me.dIdx]||[]).filter(f=>bxOkOpp(me,f)&&Math.abs(f.rank-me.rank)<=12&&!holdsBeltIn(f,f.dIdx));
    if(c.length){const o=c[rnd(c.length)];B.inCall={fid:o.id,exp:S.week+2};log(`📣 ${o.name} (#${o.rank}) calls out ${me.name}: "Any time, any place."`,'hot');if(evts)evts.push(`📣 ${o.name} calls you out`);}
  }
}
function bxAfter(fight,result){
  if(!fight.isMine)return;
  sfAfter(fight,result);
  if(!isBoxer()&&!isPromo()){stCallAfter(fight,result);return;}
  if(!isBoxer())return;const me=meF(),B=bx();if(!me)return;
  const opp=fight.fa===me?fight.fb:fight.fa,win=!result.draw&&result.winner===me;
  B.wait=0;
  if(B.callOpp===opp.id){if(win)B.callWins++;B.callOpp=null;}
  bxPromAfter(win,!!result.draw);bxStoryAfter(fight,result);
}
function bxInbox(items){
  if(!isBoxer()||S.boxerAm)return;const me=meF(),B=bx();if(!me)return;
  B.pitches.forEach((p,i)=>items.push({type:'urg',icon:'✉️',title:`${p.n.toUpperCase()} WANT TO PROMOTE YOU`,desc:`${money(p.bonus)} up front, ${p.fights} fights. ${BX_PROM[p.focus].d} Purses +${Math.round((BX_PROM[p.focus].purse-1)*100)}% and an extra offer each week. Answer by ${wkTxt(p.exp)}.`,
    btns:[{l:`✍️ SIGN (${money(p.bonus)})`,c:'g',fn:()=>bxSignProm(i)},{l:'NOT NOW',c:'r',fn:()=>{B.pitches.splice(i,1);}}]}));
  const c=B.inCall&&fById(B.inCall.fid);
  if(c)items.push({type:'urg',icon:'📣',title:`${c.name.toUpperCase()} (#${c.rank}) CALLS YOU OUT`,desc:`${recTxt(c)} · rating ${rtgTxt(c)}. Answer by ${wkTxt(B.inCall.exp)} — ignoring him costs you with the fans.`,
    btns:[{l:'ACCEPT THE CHALLENGE',c:'g',fn:()=>bxCallAccept()},{l:'IGNORE',c:'r',fn:()=>bxCallIgnore()}]});
}

// ── The Team screen
function renderBxTeam(el){
  const me=meF(),B=bx();if(!me){el.innerHTML='';return;}
  document.getElementById('bcast-txt').textContent=`${me.name.toUpperCase()} — YOUR TEAM`;
  const mgrs=Object.entries(BX_MGR).map(([id,M])=>{const why=bxCanMgr(id),cur=B.mgr===id;
    return `<div class="pr-ic${cur?' on':''}"><b>${M.n} — ${pct(M.cut)}</b><span>${M.d} ${M.offers} offers a week, purses ${M.purse>=1?'+':'−'}${Math.round(Math.abs(M.purse-1)*100)}%. You'd keep ${pct(Math.round((1-BX_TRAINER-M.cut)*100)/100)} of every purse.</span>
      ${cur?'<span class="pos">Your manager</span>':`<button class="btn ${why?'':'g'}" data-bxm="${id}"${why?` disabled title="${why}"`:''}>HIRE${M.fee?` — ${money(M.fee)} buy-out`:''}</button>${why?`<span class="pr-hint">${why}</span>`:''}`}</div>`;}).join('');
  const P=B.prom;
  const prom=P?`<div class="snote">Signed with <b>${P.n}</b> — ${P.left} of ${P.total} fights left. ${BX_PROM[P.focus].d} Purses +${Math.round((BX_PROM[P.focus].purse-1)*100)}% and an extra offer every week. Two losses in a row and they'll drop you.</div>`
    :`<div class="snote">No promoter: you take whatever offers your manager finds. ${B.pitches.length?'<b>Promoters are calling — see your inbox.</b>':me.rank<=70||(me.starPower||0)>=12?`Promoters look at free agents every couple of months.`:'Get into the world top 70 (or make a name) and promoters will call.'}</div>`;
  const R=(S.rankings[me.dIdx]||[]).filter(f=>f!==me&&f.rank>=Math.max(1,me.rank-20)&&f.rank<=me.rank+12).slice(0,20);
  el.innerHTML=bxStoryHTML()+wmTeamHTML(me)+`<div class="snote">Your gym takes ${pct(BX_TRAINER)} of every purse and your manager takes his cut — you keep <b>${pct(bxKeep())}</b>. Better teams bring more and bigger offers. A trainer, cutman and staff of your own are paid weekly on top.</div>
    ${bxCornerHTML(me)}
    <div class="div-hdr">🤝 Manager</div><div class="pr-inv">${mgrs}</div>
    <div class="div-hdr">✍️ Promoter</div>${prom}
    <div class="div-hdr">📣 Call someone out</div>
    <div class="snote" style="margin:2px 0">Pick a fight in public. Men above you are less keen; stars, a good manager and a loud-mouthed opponent help. Accepted call-outs pay 20% more and build your name; refusals still get you noticed. One every six weeks${B.callCd>S.week?` — next on ${wkTxt(B.callCd)}`:''}.</div>
    <table class="srt rtable"><thead><tr><th>#</th><th>FIGHTER</th><th>REC</th><th>RTG</th><th>⭐</th><th>CHANCE</th><th></th></tr></thead><tbody>${R.map(f=>{const why=bxCanCall(f);
      return `<tr data-fid="${f.id}"><td>${f.rank}</td><td>${nb(f.nat)} ${f.name}${beltsIn(f,f.dIdx).map(b=>` <span class="tag tag-ch">${b.org}</span>`).join('')}${f.stable?` <span style="color:var(--dim);font-size:calc(11px * var(--fs,1))">${f.stable}</span>`:''}</td><td>${recTxt(f)}</td><td style="color:var(--gold)">${rtgTxt(f)}</td><td>${Math.round(f.starPower||0)}</td>
        <td>${why?'—':Math.round(bxCallChance(me,f)*100)+'%'}</td><td>${why?`<span class="pr-hint" title="${why}">${f.bookedOnCard?'booked':'—'}</span>`:`<button class="btn o" data-bxc="${f.id}" style="padding:1px 8px">CALL OUT</button>`}</td></tr>`;}).join('')}</tbody></table>
    <div class="div-hdr">🕰 Waiting for better</div>
    <div class="snote" style="margin:2px 0">On the Offers page you can turn everything down: each week you wait adds 10% to the next offers (up to 30%) and makes a step-up more likely — but you lose a little momentum with the fans. ${B.wait?`<b>You've waited ${B.wait} week${B.wait>1?'s':''}: offers +${B.wait*10}%.</b>`:''}</div>`;
  bxCornerWire(el);
  el.querySelectorAll('[data-bxm]').forEach(b=>b.onclick=()=>{if(bxSetMgr(b.dataset.bxm))renderAll();});
  const wmb=el.querySelector('#bx-wm');if(wmb)wmb.onclick=()=>openWM(me);
  el.querySelectorAll('[data-bxc]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();bxCallOut(fById(+b.dataset.bxc));renderAll();});
  el.querySelectorAll('tr[data-fid]').forEach(r=>{const f=fById(+r.dataset.fid);if(f)r.onclick=()=>showProfile(f);});
}
// who's in your corner, with the way to the screens where you hire them
function bxCornerHTML(me){
  const t=trOf(me),cm=myCutman(),crew=GYM_STAFF.filter(x=>S.staff&&S.staff.has(x.id));
  const card=(title,text,go,label)=>`<div class="pr-ic${go[1]?' on':''}"><b>${title}</b><span>${text}</span><button class="btn g" data-bxgo="${go[0]}">${label}</button></div>`;
  return `<div class="div-hdr">🧢 Your corner</div><div class="pr-inv">
    ${card('Trainer',t?`${t.name} ${starStr(t.stars)} · ${TR_PHIL[t.phil].name} · ${money(t.fee)}/wk`:'No trainer of your own yet: the gym coaches look after you.',['trainers',!!t],t?'CHANGE TRAINER':'HIRE A TRAINER')}
    ${card('Cutman',cm?`${cm.name} ${stars(cm.skill)} · ${money(cm.cost)}/wk`:'Whoever the venue provides on the night.',['cutman',!!cm],cm?'CHANGE CUTMAN':'HIRE A CUTMAN')}
    ${card('Support staff',crew.length?crew.map(x=>`${x.name}: ${(staffPerson(x.id)||{}).name||'hired'}`).join(' · '):'Fitness coach, nutritionist, doctor and more.',['staff',crew.length>0],'HIRE STAFF')}
  </div>`;
}
function bxCornerWire(el){
  el.querySelectorAll('[data-bxgo]').forEach(b=>b.onclick=()=>{const k=b.dataset.bxgo;setTab(k==='cutman'?'staff':k);if(k==='cutman')obFlash('[data-cmhire],[data-cmfire]');});
}
// the Sponsors page doubles as a boxer's weekly books
function bxMoneyHTML(){
  const me=meF();if(!me)return '';
  const tr=trainerFees(),crew=Math.round(staffCost()*DIFF().oh),living=OH()-crew,endorse=endorseIncome(),net=weekIn()-weekOut();
  const row=(l,v,c)=>`<div class="kv"><span>${l}</span><b class="${c}">${v}</b></div>`,out=v=>v?`−${money(v)}`:money(0);
  return `<div class="ptitle" style="margin-bottom:6px">YOUR WEEK</div><div class="snote">
    ${row('Sponsors',`+${money(S.sponsorInc)}`,'pos')}
    ${row(`Endorsements${endorse?'':(me.starPower||0)<35?` (from 35 star power, you have ${Math.round(me.starPower||0)})`:' (none while injured)'}`,`+${money(endorse)}`,'pos')}
    ${row('Living and lifestyle',out(living),'neg')}
    ${row('Cutman and staff',out(crew),'neg')}
    ${row('Trainer',out(tr),'neg')}
    ${row('<b>Each week</b>',`${net>=0?'+':'−'}${money(Math.abs(net))}`,net>=0?'pos':'neg')}
  </div>
  <div class="snote">Fight purses are the big money, and exhibition and broadcast offers turn up now and then. Wins, knockouts and the Media page build the star power that sponsors pay for.</div>`;
}
function bxSponsorGoalsHTML(){
  const later=SPONSOR_TIERS.filter(s=>!sponsorOpen(s)&&!S.sponsors.find(a=>a.name===s.name));
  return later.length?`<div class="ptitle" style="margin:10px 0 6px">STILL TO EARN</div>`+later.map(s=>`<div class="sp-bar later"><span class="sp-name">${s.name}<br><span style="color:var(--dim)">${s.bx.need}</span></span><span class="sp-inc">+$${s.wk.toLocaleString()}/wk</span></div>`).join(''):'';
}
// the strip at the top of the Offers page
function bxOffersHead(){
  if(!isBoxer()||S.boxerAm||!meF())return '';const me=meF(),B=bx(),n=S.offers.filter(o=>o.fighter===me&&!o.forced).length;
  return `<div class="bx-head"><span>${n?`${n} offer${n>1?'s':''} on the table${B.wait?` · waited ${B.wait} wk (+${B.wait*10}%)`:''}${B.prom?` · promoted by ${B.prom.n}`:''}`:`No offers this week${B.wait?` — waiting for better (+${B.wait*10}%)`:''}.`}</span>
    ${n?`<button class="btn" id="bx-wait">🕰 TURN THEM ALL DOWN — WAIT FOR BETTER</button>`:''}<button class="btn o" id="bx-team">📣 CALL SOMEONE OUT</button></div>`;
}
function bxOffersWire(el){
  const w=el.querySelector('#bx-wait');if(w)w.onclick=()=>{bxWait();renderAll();};
  const t=el.querySelector('#bx-team');if(t)t.onclick=()=>setTab('team');
}
GOALS.push(
  {id:'bxprom',icon:'✍️',name:'Promoted',        desc:'Sign with a promoter',                 mode:'boxer',rw:{$:5000,r:0},chk:s=>(s.bx?.promos||0)>=1,pg:s=>({c:Math.min(1,s.bx?.promos||0),m:1})},
  {id:'bxcall',icon:'📣',name:'Said It, Did It', desc:'Win a fight against a man you called out',mode:'boxer',rw:{$:10000,r:0},chk:s=>(s.bx?.callWins||0)>=1,pg:s=>({c:Math.min(1,s.bx?.callWins||0),m:1})},
);
GUIDE.splice(3,0,['🥊 Your team (Boxer mode)',`<b>Fights → Team</b> is your corner of the business. Your <b>manager</b> takes a cut of every purse — a family manager takes little but finds little; a power broker takes the most but brings more and bigger offers and gets calls answered. Once you're ranked, <b>promoters</b> pitch you a deal: a signing bonus, bigger purses and an extra offer every week, but two straight losses and they drop you. Each week you get <b>several offers</b> — a level fight, a step-up, a tune-up, an away day — or you can <b>turn them all down</b> and wait: the next ones pay 10% more a week (up to 30%), at a small cost in momentum. You can <b>call out</b> anyone near you in the rankings, and others will call you out — ignore them and the fans notice.`]);
