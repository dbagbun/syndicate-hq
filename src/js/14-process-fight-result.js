// ═══════════════════════════════════════════════
// PROCESS FIGHT RESULT
// ═══════════════════════════════════════════════
function processFight(fight,result){
  try{recordBout(fight.fa,fight.fb,result,titleContext(fight.fa,fight.fb,fight));}catch(e){console.error(e);}
  if(result.draw)return processDraw(fight,result);
  const{winner,loser,method}=result;const ko=method==='KO';
  const d=fight.fa.dIdx;
  const ctx=titleContext(fight.fa,fight.fb,fight);
  const st=fight.isMine?settleFight(fight,result):null;
  const myF=fight.isMine?(fight.fa.myFighter?fight.fa:fight.fb):null;
  const oppF=myF?(myF===fight.fa?fight.fb:fight.fa):null;
  const myHadBelt=myF?holdsBeltIn(myF,d):false,oppHadBelt=oppF?holdsBeltIn(oppF,d):false;
  homeAfter(fight,result);grudgeAfter(fight,result);commAfter(fight,result);dopeAfter(fight,result);weightAfter(fight,result);campAfter(fight,result);trainerAfter(fight,result);awardCand(result,fight);

  winner.wins++;tallyKO(winner,result.method);loser.losses++;winner.lastR='w';loser.lastR='l';
  winner.streak=(winner.streak||0)+1;loser.streak=0;
  winner.bookedOnCard=false;loser.bookedOnCard=false;winner.campFocus=null;loser.campFocus=null;
  winner.tempFatigue=false;

  // Apply realistic fight damage (each fighter's own final health)
  const last=result.evts[result.evts.length-1];
  const hpOf=f=>last?(f===result.fa?last.hA:last.hB):(f===winner?40:5);
  applyFightDamage(winner,hpOf(winner),method,true);
  applyFightDamage(loser,hpOf(loser),method,false);
  // Punishment accumulates; a worn fighter's chin goes; hard nights cause injuries
  const stopped=method==='KO'||method==='TKO';
  [winner,loser].forEach(f=>{
    const dmg=100-hpOf(f),downs=f===result.fa?(result.kdA||0):(result.kdB||0),lost=f===loser;
    f.wear=Math.min(100,(f.wear||0)+dmg*.1+(lost&&stopped?10:lost?3:0)+downs*2);
    if(f.wear>45&&Math.random()<(f.wear-45)/120){f.chin=Math.max(25,f.chin-1);f.rating=Math.round((f.power+f.speed+f.chin)/3);if(f.myFighter)log(`⚠ ${f.name}'s chin isn't what it was — years of punishment are telling (chin ${f.chin}).`,'red');}
    if(f.myFighter&&f.retinaRisk&&lost&&dmg>55&&Math.random()<.25){f.retinaRisk=false;S.decisions.push({id:++S.decSeq,type:'retina',key:'retina',fid:f.id,created:S.week,exp:S.week+2});injure(f,'retina','— the damaged eye has gone again');}
    else postFightInjury(f,dmg,lost&&stopped,f===winner);
    if(lost)agedOvernight(f,stopped,dmg);
  });

  winner.hist=(winner.hist||[]);loser.hist=(loser.hist||[]);
  winner.hist.unshift({week:S.week,opp:loser.name,r:'W',method});
  loser.hist.unshift({week:S.week,opp:winner.name,r:'L',method});
  if(winner.hist.length>10)winner.hist.pop();if(loser.hist.length>10)loser.hist.pop();

  adjM(winner,ko?20:12);adjM(loser,ko?-25:-15);
  if((winner.streak||0)>=3)adjM(winner,8);
  if(winner.rank>loser.rank)[winner.rank,loser.rank]=[loser.rank,winner.rank];
  if(fight.isMine)resolveTitle(fight,winner,loser);else processBelts(winner,loser,d);
  if(fight.elim)winner.elimFor={d,oi:fight.elim.oi,week:S.week};
  S.totalFights++;if(ko)S.totalKOs++;

  // Star power growth from fights
  boostStar(winner,ctx.title?15:fight.isMine?4:2);
  if(fight.fw){boostStar(winner,fight.fw.hype/15);S.maxHype=Math.max(S.maxHype||0,Math.round(fight.fw.hype));}
  if(fight.shortNotice&&winner.myFighter)S.shortWins=(S.shortWins||0)+1;
  [fight.fa,fight.fb].forEach(x=>{x.fwEdge=0;x.drained=false;});
  boostStar(loser,ctx.title?3:1);

  if(fight.isMine){
    const isWin=winner===myF;
    st.lines.forEach(L=>{if(L.v)ledger(L.k||L.l,L.v);});
    myF.earnings=(myF.earnings||0)+fight.purse*fighterTake(myF);
    recordBroadcast(fight,st,myF);
    storyFightHook(fight,result);
    if(ctx.title&&S.career)S.career.titleShots=(S.career.titleShots||0)+1;
    if(ctx.title)(fight.beltStake||stakeFor(fight.fa,fight.fb,d)).forEach(oi=>orgRelAdj(oi,3));
    if(isWin){
      S.totalWins++;
      if(fight.venue)gainRep(1.5);
      const rg=ctx.title?15:myF.rank<=5?3:myF.rank<=15?1.5:1;gainRep(rg);
      boostStar(myF,ctx.title?20:5);
      if(ctx.title&&!myHadBelt&&holdsBeltIn(myF,d))renegDemand(myF,'title');
      else if(myF.rank<=3&&(myF.streak||0)>=5&&!myF.renegElite){myF.renegElite=true;renegDemand(myF,'elite');}
      if(ctx.unif){S.unificationsWon=(S.unificationsWon||0)+1;gainRep(6);log(`⚔️ UNIFIED! ${myF.name} adds ${oppF.name}'s belt${beltsIn(myF,d).length>2?'s':''} — now holds ${beltsIn(myF,d).map(b=>b.org).join(' · ')}.`,'hot');}
      toast(`✓ ${myF.name} wins by ${method}! ${st.total>=0?'+':''}${money(st.total)} +${rg}Rep`,'g',4000);
      log(`${myF.nat.code} "${myF.nick||''}" ${myF.name} defeats ${loser.nat.code} ${loser.name} by ${method}${cardsTxt(result)}! Rank #${myF.rank}`,'green');
    } else {
      gainRep(-1);
      toast(`✗ ${myF.name} loses to ${winner.name} by ${method} · ${st.total>=0?'+':''}${money(st.total)}`,'r',4000);
      log(`${myF.nat.code} ${myF.name} loses to ${winner.nat.code} ${winner.name} by ${method}${cardsTxt(result)}. Medical: ${myF.coolUntil-S.week}wks.`,'red');
    }
    if(st.ppv){
      S.ppvHeadlined=(S.ppvHeadlined||0)+1;boostStar(myF,8);
      log(`📺 PAY-PER-VIEW: ${fight.fa.name} vs ${fight.fb.name} did ${st.ppv.buys.toLocaleString()} buys (${money(st.ppv.gross)} gross).`,'purple');
    }
    optAfter(fight,result,myF,oppF);
    if(myF.optOwed&&fight._optCharged){myF.optOwed.left--;if(myF.optOwed.left<=0){log(`⚖ ${myF.name}'s option fights for ${myF.optOwed.by} are done.`,'blue');delete myF.optOwed;}}
    // Rematch clauses
    const myHasBelt=holdsBeltIn(myF,d);
    if(fight.rematchClause==='opp'&&isWin&&oppHadBelt&&myHasBelt&&!oppF.myFighter&&S.fighters.includes(oppF)&&Math.random()<.75)makeRematchOffer(myF,oppF,true);
    else if(fight.rematchClause==='mine'&&!isWin&&myHadBelt&&!myHasBelt&&S.fighters.includes(oppF))makeRematchOffer(myF,oppF,false);
  }
  // Contract management
  if(fight.isMine){
    const myF2=fight.fa.myFighter?fight.fa:fight.fb;
    if(myF2.contract){
      myF2.contract.fightsRemaining=Math.max(0,myF2.contract.fightsRemaining-1);
      if(myF2.contract.fightsRemaining===0){
        if(myF2.contract.expiredWeek==null)myF2.contract.expiredWeek=S.week;
        log(`📋 ${myF2.name}'s ${myF2.contract.fightsTotal}-fight deal is complete — 6 weeks to agree a new one (Market tab) or he walks as a free agent.`,'blue');
        toast(`📋 ${myF2.name}'s contract is up — re-sign him!`,'b',5000);
      } else if(myF2.contract.fightsRemaining===1){
        log(`📋 ${myF2.name} has 1 fight left on their contract.`,'blue');
      }
    }
  }
  gpAfter(fight,result);bxAfter(fight,result);
  recalcSp();rebuildR();chkGoals();saveGame();
}

function recalcSp(){S.sponsorInc=S.sponsors.reduce((s,sp)=>s+sp.wk,0);}

// ═══════════════════════════════════════════════
// PROFILE MODAL
// ═══════════════════════════════════════════════
function showProfile(f){
  const wl=Math.max(0,f.coolUntil-S.week),wc=Math.max(0,f.weightCamp-S.week);
  const belts=getBelts(f.id);
  document.getElementById('prof-name').innerHTML=`${flag(f.nat.code,'lg')} ${f.name}`;
  // Add avatar to modal header
  const mhdr=document.querySelector('#prof-bg .mhdr');
  if(mhdr&&!mhdr.querySelector('.mhdr-avatar')){
    const av=document.createElement('div');av.className='mhdr-avatar';
    av.style.cssText='width:36px;height:36px;border-radius:50%;overflow:hidden;flex-shrink:0;border:2px solid rgba(0,0,0,.3);';
    av.innerHTML=genAvatar(f,36);mhdr.insertBefore(av,mhdr.firstChild);
  } else if(mhdr){const av=mhdr.querySelector('.mhdr-avatar');if(av)av.innerHTML=genAvatar(f,36);}
  document.getElementById('prof-meta').innerHTML=
    `${nbf(f.nat)} <b>${f.nat.name}</b> · ${hometown(f).city} | Age ${f.age} | ${DIVS[f.dIdx].name} <span class="wt-tag">(${weightTag(f)})</span> | <span class="stbadge">${STYLES[f.styleKey||'BOXER_P'].name}</span> <span class="stbadge">${stanceName(f)}</span> ${traitBadge(f)}<br>`+
    `"${f.nick||'The Fighter'}" | ${f.myFighter?'Syndicate HQ':f.stable||'Free Agent'} | Manager: ${mgrLine(f)}${f.optOwed?` | <span style="color:var(--orange)">⚖ ${f.optOwed.by} hold ${f.optOwed.left} option${f.optOwed.left>1?'s':''}</span>`:''} | Rank <b>#${f.rank}</b>${gpProfileLine(f)}${f.hr?` | Home ${f.hr.hw}-${f.hr.hl} · Away ${f.hr.aw}-${f.hr.al}`:''}${licLine(f)}${trLine(f)}${mediaLine(f)}<br>`+
    `Rating <b>${f.rating}</b>${f.peakRating>f.rating?` | Peak <b>${f.peakRating}</b>`:''}<br><span style="font-size:calc(12.5px * var(--fs,1))">${orgRanksLine(f)}</span><br><span style="font-size:calc(12.5px * var(--fs,1));color:var(--dim2)">🕰 ${ageLine(f)}</span>`+
    (belts.length?`<br>${belts.map(b=>`<span class="fc-belt">${b.org}</span>`).join(' ')} CHAMPION`:'')+(isLineal(f)?` <span class="fc-belt" style="background:#5a3d00">👑 LINEAL</span>`:'')+
    `<div class="star-bar-wrap" style="margin-top:5px">
      <span class="star-label">STAR POWER ${Math.round(f.starPower||0)}/100</span>
      <div class="star-bar-bg"><div class="star-bar-fill" style="width:${f.starPower||0}%"></div></div>
      <span style="font-size:calc(12px * var(--fs,1));color:var(--gold-dim)">${getStarLabel(f.starPower||0)}</span>
    </div>`+
    (f.trait?`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-top:5px;padding:5px 8px;background:#191613;border-radius:3px;border-left:2px solid ${f.trait.cls.includes('warrior')?'var(--red)':f.trait.cls.includes('showman')?'var(--orange)':f.trait.cls.includes('prospect')?'var(--blue)':f.trait.cls.includes('veteran')?'var(--gold)':'var(--dim)'}">
      <b style="color:var(--text)">${f.trait.name}:</b> ${f.trait.desc}
    </div>`:'')+
    (f.tempFatigue?`<div class="weight-warn">⚠ Fighter is carrying fatigue from last bout — higher injury risk</div>`:'')+orderLine(f);
  if(isFem(f)){const pm=document.getElementById('prof-meta');pm.innerHTML=sheify(pm.innerHTML);}
  {const b=bioOf(f);if(b)document.getElementById('prof-meta').insertAdjacentHTML('beforeend',`<div class="fbio">${b}</div>`);}
  const st=document.getElementById('prof-status');
  if(f.injury)st.innerHTML=`<span style="color:var(--red)">🏥 ${f.injury.name}: ${Math.max(0,f.injury.until-S.week)}wk</span>`;
  else if(wc>0)st.innerHTML=`<span style="color:var(--orange)">⚖️ Weight camp: ${wc}wk</span>`;
  else if(f.bookedOnCard)st.innerHTML=`<span style="color:var(--blue)">📅 Fight scheduled</span>`;
  else if(wl>0)st.innerHTML=`<span style="color:var(--red)">⏳ Rest: ${wl}wk${wl!==1?'s':''}</span>`;
  else st.innerHTML=`<span style="color:var(--green)">✓ Available</span>`;
  document.getElementById('prof-rec').textContent=`${recTxt(f)}${(f.streak||0)>=2?`  🔥${f.streak}`:''}`;
  document.getElementById('prof-attrs').innerHTML=
    [['POWER',f.power,'#dd4400'],['SPEED',f.speed,'#0088bb'],['CHIN',f.chin,'#8844cc']].map(([k,v,c])=>
      `<div class="arow"><div class="aname">${k}</div><div class="abg"><div class="afill" style="width:${v}%;background:${c}"></div></div><div class="aval">${v}</div></div>`
    ).join('')+careerHTML(f);
  const morEl=document.getElementById('prof-morale');
  if(f.myFighter){
    const m=f.morale||60;
    morEl.innerHTML=`<div class="msec"><div class="msec-title">MORALE & WAGES</div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px">
        <span style="font-size:calc(13.5px * var(--fs,1));color:var(--dim)">Morale</span>
        <div class="mor-m" style="flex:1"><div class="mor-mf" style="width:${m}%;background:${mCol(m)}"></div></div>
        <span style="font-family:'Share Tech Mono',monospace;font-size:calc(13.5px * var(--fs,1));color:${mCol(m)}">${mLbl(m)}</span>
      </div>
      <div style="font-size:calc(13.5px * var(--fs,1));color:var(--dim);margin-bottom:5px">Wage: <strong style="color:var(--text)">$${f.wage||0}/wk</strong></div>
      <input type="range" class="wage-sl" min="100" max="1000" step="50" value="${f.wage||150}" id="ws-${f.id}"/>
      <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-top:2px">Adjust wage → morale impact. Now: $<span id="wp-${f.id}">${f.wage||150}</span>/wk</div>
    </div>`;
    const sl=document.getElementById(`ws-${f.id}`);
    sl.oninput=()=>document.getElementById(`wp-${f.id}`).textContent=sl.value;
    sl.onchange=()=>{const o=f.wage||0;f.wage=parseInt(sl.value);adjM(f,f.wage>o?10:-8);showProfile(f);};
  } else morEl.innerHTML='';
  const campEl=document.getElementById('prof-camp');
  if(f.myFighter){
    const pts=f.trainPts||0;
    const capped=f.boxer&&isBoxer()&&f.rating>=potOf(f);
    campEl.innerHTML=`<div class="msec"><div class="msec-title">TRAINING — ${pts}pt available${f.boxer&&isBoxer()?` · ceiling ${potOf(f)}`:''}</div>${capped?'<div style="font-size:calc(12px * var(--fs,1));color:var(--gold);margin-bottom:6px">You\'ve reached your ceiling. From here it\'s about experience, ring IQ and picking the right fights.</div>':''}
      <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:6px">Cost: 1pt (≤70) · 2pt (≤85) · 3pt (86+)</div>
      ${[['POWER',f.power,'#dd4400'],['SPEED',f.speed,'#0088bb'],['CHIN',f.chin,'#8844cc']].map(([k,v,c])=>`
        <div class="trow"><div class="tlbl">${k} <b>${v}</b></div>
        <div class="tbg"><div class="tfill" style="width:${v}%;background:${c}"></div></div>
        <button class="tbtn" data-attr="${k.toLowerCase()}" ${pts<(v>=85?3:v>=70?2:1)||capped?'disabled':''}>+1</button></div>`).join('')}
      <div style="margin-top:8px"><div style="font-size:calc(13px * var(--fs,1));color:var(--gold);font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;letter-spacing:1px;margin-bottom:4px">FIGHT CAMP FOCUS</div>
        ${['power','speed','conditioning'].map(fc=>`<button class="cbtn ${f.campFocus===fc?'sel':''}" data-camp="${fc}">${fc.toUpperCase()}</button>`).join('')}
        <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-top:3px">Power +12% · Speed +8% · Conditioning +10% stamina</div>
      </div>
      <div style="margin-top:10px"><button class="btn b" id="wmbtn-${f.id}" style="width:100%">⚖️ CHANGE DIVISION</button></div>
    </div>`;
    campEl.querySelectorAll('[data-attr]').forEach(b=>{b.onclick=()=>{spendTP(f,b.dataset.attr);showProfile(f);};});
    campEl.querySelectorAll('[data-camp]').forEach(b=>{b.onclick=()=>{f.campFocus=f.campFocus===b.dataset.camp?null:b.dataset.camp;showProfile(f);};});
    const wmb=document.getElementById(`wmbtn-${f.id}`);
    if(wmb)wmb.onclick=()=>{document.getElementById('prof-bg').classList.remove('on');openWM(f);};
  } else campEl.innerHTML='';
  const histEl=document.getElementById('prof-hist');
  if(f.hist&&f.hist.length){
    histEl.innerHTML=`<div class="msec"><div class="msec-title">RECENT FIGHTS</div>`+
      f.hist.slice(0,6).map(h=>`<div class="fhi ${h.r==='W'?'w':h.r==='D'||h.r==='NC'?'d':'l'}">Wk${h.week} — ${h.r} ${h.r==='W'?'def.':h.r==='D'?'drew with':h.r==='NC'?'no contest with':'lost to'} ${h.opp} (${h.method})</div>`).join('')+`</div>`;
  } else histEl.innerHTML='';
  const actEl=document.getElementById('prof-acts');actEl.innerHTML='';
  const addBtn=(cls,txt,fn,dis)=>{const b=document.createElement('button');b.className='btn '+cls;b.textContent=txt;if(dis)b.disabled=true;b.onclick=fn;actEl.appendChild(b);};
  const closeP=()=>document.getElementById('prof-bg').classList.remove('on');
  if(isPromo()){
    if(!f.myFighter){const a=prAsk(f),fee=releaseFee(f),P=prState(),ok=P.legit>=a.legit;
      addBtn(ok?'g':'o',`✍️ ${ok?'SIGN':'OVERPAY'} TO ${P.abbr} — ${money(prSignCost(f,!ok))}`,()=>{if(prSign(f,!ok)){closeP();renderAll();}},!!prCanSign(f)||P.legit+20<a.legit);}
    else{addBtn('r','RELEASE (one purse)',()=>{if(!confirm(`Release ${f.name}?`))return;prRelease(f);closeP();renderAll();});
      if(f.age>=30)addBtn('','🏛️ RETIRE',()=>{if(!confirm(`Retire ${f.name}?`))return;retireMine(f);closeP();chkGoals();renderAll();});}
  } else if(isBoxer()&&!f.myFighter){
    if(meF()&&!S.boxerAm&&f.dIdx===meF().dIdx){const why=bxCanCall(f);addBtn(why?'':'o',why?`📣 CALL OUT — ${why}`:`📣 CALL HIM OUT (${Math.round(bxCallChance(meF(),f)*100)}% he says yes)`,()=>{bxCallOut(f);closeP();renderAll();},!!why);}
  } else if(!f.myFighter){
    const m=dealMode(f),fee=releaseFee(f);
    stCallButtons(f,addBtn,()=>{closeP();renderAll();});
    addBtn(m==='blocked'?'r':'g',m==='sign'?'✍️ NEGOTIATE — FREE AGENT':m==='poach'?(fee?`✍️ APPROACH (release fee ${money(fee)})`:'✍️ APPROACH — DEAL ENDING'):`UNDER CONTRACT TO IRON SYNDICATE`,()=>{closeP();openDeal(f);},m==='blocked'||S.myF.length>=8);
  } else if(f.boxer&&isBoxer()){
    addBtn('r','🏛️ RETIRE — END MY CAREER',()=>{if(!confirm(`Retire ${f.name} at ${f.age}? Your career ends and your legacy score is locked.`))return;retireMine(f);closeP();renderAll();});
  } else {
    addBtn('b','✍️ NEGOTIATE NEW DEAL',()=>{closeP();openDeal(f,'resign');});
    stCallButtons(f,addBtn,()=>{closeP();renderAll();});
    addBtn('r','RELEASE (buyout)',()=>{const bo=Math.max(0,(f.wage||0)*4);if(bo>S.cash){toast(`Buyout costs $${bo.toLocaleString()}!`,'r');return;}if(!confirm(`Release ${f.name}? Buyout $${bo.toLocaleString()}.`))return;if(bo>0)ledger(`Buyout: ${f.name}`,-bo);departFighter(f,null);closeP();renderAll();});
    if(f.age>=30)addBtn('','🏛️ RETIRE',()=>{if(!confirm(`Retire ${f.name} and induct him into the Hall of Legends?`))return;retireMine(f);closeP();chkGoals();renderAll();});
  }
  document.getElementById('prof-bg').classList.add('on');
}
document.getElementById('prof-close').onclick=()=>document.getElementById('prof-bg').classList.remove('on');
document.getElementById('prof-bg').onclick=e=>{if(e.target===document.getElementById('prof-bg'))document.getElementById('prof-bg').classList.remove('on');};

// ═══════════════════════════════════════════════
// INBOX + WEEK SUMMARY
// ═══════════════════════════════════════════════
function buildInbox(){
  const items=[];
  dueFights().forEach(f=>{
    const myF=f.fa.myFighter?f.fa:f.fb,bill=fightBill(f);
    items.push({type:'urg',icon:'⭐',title:`FIGHT NIGHT — ${myF.name} vs ${(f.fa===myF?f.fb:f.fa).name}`,desc:`${bill.label?bill.label+' · ':''}${bill.ppv?'📺 PPV · ':''}$${f.purse.toLocaleString()} · WATCH from the Fight Card, or Advance to sim it`,act:'card'});
  });
  S.decisions.forEach(dc=>{
    const f=fById(dc.fid);if(!f)return;
    if(dc.type==='retire')items.push({type:'urg',icon:'💭',title:`${f.name} WANTS TO TALK ABOUT RETIREMENT`,desc:`Age ${f.age} · ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}${f.titlesWon?` · ${f.titlesWon}× world champion`:''} · rating ${f.rating} (peak ${f.peakRating||f.rating}) · punishment ${Math.round(f.wear||0)}/100. Decide by Week ${dc.exp}.`,
      btns:[{l:'🏛️ RETIRE WITH HONOURS',c:'g',fn:()=>{decide(dc,'retire');chkGoals();}},{l:'🥊 ONE MORE RUN',c:'r',fn:()=>decide(dc,'continue')}]});
    else{const cost=surgeryCost(dc);items.push({type:'urg',icon:'🏥',title:`${f.name}: ${(f.injury?.name||'INJURY').toUpperCase()} — YOUR CALL`,desc:dc.type==='retina'?`A detached retina can end a career. Surgery (${money(cost)}) shortens the layoff and repairs the eye — or retire him now. No answer by Week ${dc.exp} means he fights on untreated.`:`Surgery (${money(cost)}) cuts the layoff by a third (12% risk of complications). Natural rehab is free but slower, with a 25% chance of a lasting effect. Decide by Week ${dc.exp}.`,
      btns:dc.type==='retina'?[{l:`SURGERY ${money(cost)}`,c:'g',fn:()=>decide(dc,'surgery')},{l:'RETIRE HIM',c:'r',fn:()=>{decide(dc,'retire');chkGoals();}}]:[{l:`SURGERY ${money(cost)}`,c:'g',fn:()=>decide(dc,'surgery')},{l:'NATURAL REHAB',c:'b',fn:()=>decide(dc,'rehab')}]});}
  });
  S.poach.forEach(p=>{const f=fById(p.fid);if(!f||!f.myFighter)return;
    items.push({type:'urg',icon:'🦈',title:`${p.by.toUpperCase()} WANT ${f.name.toUpperCase()}`,desc:`${money(p.bonus)} up front · ${pct(p.cut)} cut · $${p.wage}/wk. Answer by Week ${p.exp}.`,
      btns:[{l:'BEAT THE OFFER',c:'g',fn:()=>openDeal(f,'resign')},{l:'LET HIM GO',c:'r',fn:()=>resolvePoach(p)}]});});
  S.myF.filter(f=>f.contract&&f.contract.fightsRemaining===0).forEach(f=>{
    items.push({type:'urg',icon:'📋',title:`CONTRACT EXPIRED — ${f.name}`,desc:f.leavingTo?`He's agreed to join ${f.leavingTo}. Beat their offer or he's gone.`:`He walks as a free agent in Week ${(f.contract.expiredWeek||S.week)+6} unless you agree a new deal.`,btns:isPromo()?[{l:`✍️ RE-SIGN ${money(Math.round(prAsk(f).purse*(f.prRaid?f.prRaid.mult:1)/100)*100)}/FIGHT (${money(prResignCost(f))} NOW)`,c:'g',fn:()=>prResign(f)},{l:'LET HIM GO',c:'r',fn:()=>prRelease(f)}]:[{l:'✍️ NEGOTIATE',c:'g',fn:()=>openDeal(f,'resign')}]});});
  disputeInbox(items);commInbox(items);campInbox(items);trInbox(items);mediaInbox(items);lifeInbox(items);safetyInbox(items);mgrInbox(items);chemInbox(items);auctionInbox(items);gpInbox(items);amInbox(items);prInbox(items);staffInbox(items);bxInbox(items);bxStoryInbox(items);sstInbox(items);prsInbox(items);awInbox(items);sfInbox(items);coInbox(items);
  if(S.story)S.story.calls.forEach(c=>items.push({type:'urg',icon:'📞',title:`${callerName(c)} is on the line`,desc:c.text,btns:c.choices.map(x=>({l:x.l,c:'b',fn:()=>storyChoice(c.id,x.k)}))}));
  S.card.filter(c=>c.isMine&&c.fw&&!c.fw.done&&c.fightWeek>S.week).forEach(c=>{const{me,opp}=fwSides(c);
    items.push(c.fw.pullout?{type:'urg',icon:'🚨',title:`OPPONENT PULLED OUT — ${me.name}`,desc:`${opp.name} ${c.fw.pullout.reason}. Pick a replacement, postpone or cancel — or your matchmaker takes the safe option.`,btns:[{l:'🚨 DECIDE',c:'r',fn:()=>openFightWeek(c)}]}
      :{type:'wrn',icon:'📣',title:`FIGHT WEEK — ${me.name} vs ${opp.name}`,desc:`Press conference, face-off and weigh-in. Hype ${Math.round(c.fw.hype)}/100 — your choices move the audience.`,btns:[{l:'📣 OPEN FIGHT WEEK',c:'o',fn:()=>openFightWeek(c)}]});});
  S.offers.filter(o=>o.short).forEach(o=>items.push({type:'wrn',icon:'⚡',title:`SHORT-NOTICE OFFER — ${o.fighter.name} vs #${o.opp.rank} ${o.opp.name}`,desc:`Fight next week for ${money(o.purse)}. No camp. Answer this week.`,act:'offers'}));
  if(S.academy&&S.academy.level){const A=S.academy;
    A.calls.forEach(c=>{const a=A.squad.find(x=>x.id===c.id);if(!a)return;
      items.push(c.type==='poach'?{type:'urg',icon:'🦈',title:`${c.by.toUpperCase()} WANT YOUR AMATEUR ${a.name.toUpperCase()}`,desc:`Turn him pro now, pay a ${money(c.loyalty)} loyalty bonus, or lose him. Decide by Week ${c.exp}.`,act:'academy'}
        :{type:'wrn',icon:'🎓',title:`${a.name} WANTS TO TURN PRO`,desc:`He's ${a.age}. Decide by Week ${c.exp}.`,act:'academy'});});
    if(A.trials.length)items.push({type:'inf',icon:'🥊',title:`${A.trials.length} TRIALISTS AT THE ACADEMY`,desc:`Scout reports waiting — decide by Week ${A.trials[0].exp}.`,act:'academy'});
    amEventsBetween(S.week+1,S.week+3).forEach(ev=>{const n=(A.entries[ev.key]||[]).length,elig=A.squad.filter(a=>!amEligible(a,ev)).length;
      if(n||elig)items.push({type:'inf',icon:ev.tier==='olympics'?'🏅':'🥊',title:`${ev.name.toUpperCase()} — WEEK ${ev.wk}`,desc:n?`${n} of your amateurs entered.`:`${elig} of your amateurs eligible — enter them from the Academy tab.`,act:'academy'});});}
  if(S.tv){const d=S.tv.deal;
    if(d){const owed=d.fights-d.delivered,left=d.end-S.week;if(owed>0&&left<owed*7)items.push({type:'urg',icon:'📺',title:`${netById(d.net).name.toUpperCase()} DEAL BEHIND SCHEDULE`,desc:`${owed} fight${owed>1?'s':''} still owed in ${left} weeks — ${money(d.penalty)} clawed back for each one you miss.`,act:'tv'});}
    if(!d&&S.tv.offers.length)items.push({type:'wrn',icon:'📺',title:`${S.tv.offers.length} TV DEAL OFFER${S.tv.offers.length>1?'S':''} ON THE TABLE`,desc:S.tv.offers.map(o=>`${netById(o.net).name}: ${o.fights} fights × ${money(o.fee)}`).join(' · '),act:'tv'});}
  if(!isBoxer()&&!isPromo()&&!S.myF.length)items.push({type:'urg',icon:'🥊',title:'YOUR GYM HAS NO FIGHTERS',desc:'No fighters, no fights, no money. Sign a free agent or two — cheap ones ask a few thousand up front — or scout a prospect.',btns:[{l:'FIND FIGHTERS',c:'g',fn:()=>setTab('market')},{l:'SCOUT ($1,000)',c:'b',fn:()=>document.getElementById('scout-btn').click()}]});
  S.myF.filter(f=>f.injury).forEach(f=>items.push({type:'inf',icon:'🏥',title:`${f.name} — ${f.injury.name}`,desc:`Back around Week ${f.injury.until}.`,act:null}));
  S.orders.filter(o=>o.status==='negotiating'&&orderPlayerSide(o)).forEach(o=>{
    const A=fById(o.aId),B=fById(o.bId);if(!A||!B)return;
    items.push({type:'urg',icon:'📜',title:`${ORGS[o.oi]} ${ORDER_LABEL[o.type]} — ${A.name} vs ${B.name}`,desc:`Sign, bid or negotiate by Week ${o.negUntil} — otherwise it goes to a purse bid without you.`,act:'offers'});
  });
  S.offers.filter(o=>o.isRematch).forEach(o=>{
    items.push({type:o.forced?'urg':'wrn',icon:'🔁',title:o.forced?`REMATCH CLAUSE — ${o.opp.name} wants ${o.fighter.name} again`:`REMATCH AVAILABLE — ${o.fighter.name} vs ${o.opp.name}`,desc:o.forced?`Accept or buy him out by Week ${o.exp} — or the fight is signed automatically.`:`Run it back for the title — expires Week ${o.exp}.`,act:'offers'});
  });
  S.card.filter(f=>f.isMine&&f.fightWeek>S.week&&f.fightWeek<=S.week+2).forEach(f=>{
    const myF=f.fa.myFighter?f.fa:f.fb;const wo=f.fightWeek-S.week;
    items.push({type:'wrn',icon:'⏰',title:`FIGHT IN ${wo}WK — ${myF.name}`,desc:`vs ${(f.fa===myF?f.fb:f.fa).name}${!myF.campFocus?' · ⚠ No camp focus set — visit profile!':` · Camp: ${myF.campFocus.toUpperCase()}`}`,act:'card'});
  });
  if(!isPromo())S.myF.filter(f=>!f.bookedOnCard&&f.coolUntil<=S.week&&f.weightCamp<=S.week&&!activeOrderFor(f.id)).forEach(f=>{
    const ho=S.offers.find(o=>o.fighter===f);
    items.push({type:'inf',icon:'👊',title:`${f.name} IS AVAILABLE`,desc:ho?`Offer waiting — Fight Week ${ho.fw}`:'No offer yet. Check Offers or Promote Event.',act:'offers'});
  });
  S.offers.filter(o=>o.exp===S.week+1&&!o.counter).forEach(o=>{
    items.push({type:'wrn',icon:'⏳',title:`OFFER EXPIRING — ${o.fighter.name}`,desc:`${o.desc} · $${o.purse.toLocaleString()} · Expires next week.`,act:'offers'});
  });
  S.myF.filter(f=>f.morale<35).forEach(f=>{
    items.push({type:isPromo()?'inf':'urg',icon:'😠',title:`LOW MORALE — ${f.name}`,desc:isPromo()?`Morale ${f.morale||0}/100 — he wants to fight. Put him on a card.`:`Morale ${f.morale||0}/100 — raise wages or organise team event.`,act:isPromo()?'event':null});
  });
  if(S.cash<OH()*3){
    items.push({type:'urg',icon:'💸',title:'CASH RUNNING LOW',desc:`$${S.cash.toLocaleString()} remaining. Burn: $${Math.max(0,OH()-S.sponsorInc).toLocaleString()}/wk. Check Sponsors tab.`,act:'sponsors'});
  }
  S.card.filter(f=>f.isMine&&f.fightWeek>S.week+1).forEach(f=>{
    const myF=f.fa.myFighter?f.fa:f.fb;
    if(!myF.campFocus)items.push({type:'inf',icon:'🏋️',title:`SET CAMP FOCUS — ${myF.name}`,desc:`Fight Week ${f.fightWeek} (${f.fightWeek-S.week}wks). No focus set — visit profile!`,act:null});
  });
  goalList().filter(g=>!S.goals.has(g.id)).forEach(g=>{
    const p=g.pg(S);if(p.m>1&&p.c===p.m-1)items.push({type:'gd',icon:g.icon,title:`ALMOST: ${g.name}`,desc:`${p.c}/${p.m} — one step from +$${g.rw.$.toLocaleString()} +${g.rw.r}Rep`,act:'goals'});
  });
  return items;
}

function renderInbox(el){
  document.getElementById('bcast-txt').textContent=`MANAGER INBOX — WEEK ${S.week}`;
  const items=buildInbox();updInboxBadge(items.length);
  if(!items.length){el.innerHTML='<div class="empty">✓ All clear — no alerts this week.<br>Advance the week to continue.</div>';return;}
  el.innerHTML=`<div class="snote">${items.length} item${items.length!==1?'s':''} need your attention.</div>`
    +items.map((item,ii)=>`<div class="ib ${item.type}">
      <div class="ib-icon">${item.icon}</div>
      <div class="ib-body">
        <div class="ib-title">${gtx(item.title)}</div>
        <div class="ib-desc">${gtx(item.desc)}</div>
        ${item.btns?`<div class="ib-acts">${item.btns.map((b,j)=>`<button class="btn ${b.c||'b'}" data-ib="${ii}:${j}">${b.l}</button>`).join('')}</div>`:item.act?`<div class="ib-acts"><button class="btn ${item.type==='urg'?'r':item.type==='gd'?'g':'b'}" data-go="${item.act}">GO TO ${item.act.toUpperCase()}</button></div>`:''}
      </div>
    </div>`).join('');
  el.querySelectorAll('[data-ib]').forEach(b=>{b.onclick=()=>{const[i,j]=b.dataset.ib.split(':').map(Number);items[i].btns[j].fn();renderAll();};});
  el.querySelectorAll('[data-go]').forEach(b=>{
    b.onclick=()=>{const t=b.dataset.go;activeTab=t;document.querySelectorAll('.tab').forEach(tab=>tab.classList.toggle('on',tab.dataset.tab===t));renderStage();};
  });
}

function updInboxBadge(n){
  const t=document.getElementById('inbox-tab');if(!t)return;
  t.innerHTML=n>0?`Inbox <span class="tbadge">${n}</span>`:'Inbox';
}

function showWSum(){
  const items=buildInbox();if(!items.length)return;
  document.getElementById('wsum-title').textContent=`WEEK ${S.week} — BRIEFING`;
  const urg=items.filter(x=>x.type==='urg'),wrn=items.filter(x=>x.type==='wrn');
  const inf=items.filter(x=>x.type==='inf'),gd=items.filter(x=>x.type==='gd');
  const sec=(title,color,arr)=>arr.length?`<div class="wsec"><div class="wsec-title" style="color:${color}">${title}</div>${arr.map(i=>`<div class="witem"><b>${i.icon}</b> ${i.title}<br><span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${i.desc}</span></div>`).join('')}</div>`:'';
  document.getElementById('wsum-body').innerHTML=
    sec('ACTION REQUIRED','var(--red)',urg)+sec('UPCOMING','var(--gold)',wrn)+sec('INFORMATION','var(--blue)',inf)+sec('NEARLY THERE','var(--green)',gd)+
    `<div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn g" id="wsum-inbox" style="flex:1;padding:7px">VIEW INBOX</button>
      <button class="btn" id="wsum-dismiss" style="flex:1;padding:7px">DISMISS</button>
    </div>`;
  document.getElementById('wsum-bg').classList.add('on');
  document.getElementById('wsum-close').onclick=document.getElementById('wsum-dismiss').onclick=()=>document.getElementById('wsum-bg').classList.remove('on');
  document.getElementById('wsum-inbox').onclick=()=>{document.getElementById('wsum-bg').classList.remove('on');activeTab='inbox';document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.tab==='inbox'));renderStage();};
}

// ═══════════════════════════════════════════════
// RENDER FUNCTIONS
// ═══════════════════════════════════════════════
function renderStable(){
  const el=document.getElementById('stable-list');
  if(inAmateurs()){el.innerHTML=amPanelHTML();return;}
  if(!S.myF.length){el.innerHTML='<div class="stable-empty" style="padding:20px;text-align:center;color:var(--dim);font-size:calc(13px * var(--fs,1));line-height:1.8">No fighters yet.<br>Sign free agents (Business → Contracts)'+(isPromo()?'':'<br>or scout a prospect')+'.</div>';return;}
  el.innerHTML=S.myF.map(f=>{
    const wl=Math.max(0,f.coolUntil-S.week),wc=Math.max(0,f.weightCamp-S.week);
    const belts=getBelts(f.id),bltBadge=belts.map(b=>`<span class="fc-belt">${b.org}</span>`).join('');
    const m=f.morale||60,inCamp=S.card.some(fight=>fight.isMine&&(fight.fa===f||fight.fb===f)&&fight.fightWeek>S.week);
    let st='',sc='';
    if(f.injury){st='🏥 Injured';sc='cl';}
    else if(wc>0){st='⚖️ Camp: '+wc+'wk';sc='cp';}
    else if(f.bookedOnCard){st='📅 Scheduled';sc='bk';}
    else if(activeOrderFor(f.id)){st='📜 Title order';sc='bk';}
    else if(wl>0){st=`⏳ Rest: ${wl}wk`;sc='cl';}
    else{st='✓ Ready';sc='rd';}
    const tp=f.trainPts||0;
    const sp=Math.round(f.starPower||0);
    return `<div class="fc ${belts.length?'ch':m<35?'lm':inCamp?'ic':''}" data-id="${f.id}">
      <div class="fc-top"><span class="fc-name">${nbf(f.nat)} ${f.name}${f.homegrown?' 🎓':''} ${bltBadge}</span><span class="fc-rank">#${f.rank}</span></div>
      <div class="fc-nick">"${f.nick||''}" ${f.trait?`<span class="trait-badge ${f.trait.cls}">${f.trait.name}</span>`:''} ${phaseBadge(f)} <span style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)">${f.age}y</span></div>
      <div class="fc-r2"><span class="fc-meta">${DIVS[f.dIdx].abbr}${tp>0?` · <span style="color:var(--blue)">${tp}pt</span>`:''}</span><span class="fc-rec">${f.wins}W-${f.losses}L${f.draws?'-'+f.draws+'D':''}${(f.streak||0)>=2?` 🔥${f.streak}`:''}</span></div>
      <div class="fc-st ${sc}">${st}</div>${orderLine(f)}
      ${f.contract&&f.contract.promo?`<div style="font-size:calc(11.5px * var(--fs,1));color:${f.contract.fightsRemaining===0?'var(--red)':f.contract.fightsRemaining===1?'var(--gold)':'var(--blue)'};margin-top:2px">📋 ${f.contract.fightsRemaining===0?'EXPIRED — re-sign him':`${f.contract.fightsRemaining} fight${f.contract.fightsRemaining>1?'s':''} left · ${money(f.contract.purse)}/fight`}${prBelt(f.dIdx)&&prBelt(f.dIdx).hId===f.id?' · 🏆 CHAMPION':''}</div>`:''}
      ${f.contract&&!f.contract.boxer&&!f.contract.promo?`<div style="font-size:calc(11.5px * var(--fs,1));color:${f.contract.fightsRemaining===0||f.leavingTo?'var(--red)':f.contract.fightsRemaining===1?'var(--gold)':'var(--blue)'};margin-top:2px">📋 ${f.contract.fightsRemaining===0?`EXPIRED — leaves Wk ${(f.contract.expiredWeek||S.week)+6}`:`${f.contract.fightsRemaining}/${f.contract.fightsTotal} fights · ${pct(cutOf(f))} cut`}${f.leavingTo?` · ➜ ${f.leavingTo}`:''}</div>`:''}
      ${f.injury?`<div style="font-size:calc(11.5px * var(--fs,1));color:var(--red);margin-top:1px">🏥 ${f.injury.name} — back Wk ${f.injury.until}</div>`:''}
      ${sp>0?`<div class="star-bar-wrap"><span style="font-size:calc(11.5px * var(--fs,1));color:var(--gold-dim)">⭐${sp}</span><div class="star-bar-bg" style="flex:1"><div class="star-bar-fill" style="width:${sp}%"></div></div></div>`:''}
      <div class="fc-mb"><div class="fc-mf" style="width:${m}%;background:${mCol(m)}"></div></div>
    </div>`;
  }).join('');
  el.querySelectorAll('.fc').forEach(c=>{c.onclick=()=>{const f=S.fighters.find(x=>x.id==c.dataset.id);if(f)showProfile(f);};});
}

let activeTab='home';
function renderStage(){
  const el=document.getElementById('stage');
  syncNav();obSeen(activeTab);if(typeof tooltip!=='undefined')tooltip.style.display='none';
  if(activeTab==='home')renderHome(el);
  else if(activeTab==='inbox')renderInbox(el);
  else if(activeTab==='card')renderCard(el);
  else if(activeTab==='rankings')renderRankings(el);
  else if(activeTab==='offers')renderOffers(el);
  else if(activeTab==='media')renderMedia(el);
  else if(activeTab==='market'){if(isPromo())renderPrMarket(el);else renderMarket(el);}
  else if(activeTab==='event')renderPrEvent(el);
  else if(activeTab==='roster')renderPrRoster(el);
  else if(activeTab==='company')renderPrCompany(el);
  else if(activeTab==='team')renderBxTeam(el);
  else if(activeTab==='tv')renderTV(el);
  else if(activeTab==='rivalry')renderRivalry(el);
  else if(activeTab==='officials')renderOfficials(el);
  else if(activeTab==='history')renderHistory(el);
  else if(activeTab==='legacy'){renderLegacy(el);addDocBtn(el);}
  else if(activeTab==='academy')renderAcademy(el);
  else if(activeTab==='belts')renderBelts(el);
  else if(activeTab==='gp')renderGP(el);
  else if(activeTab==='goals')renderGoals(el);
  else if(activeTab==='sponsors')renderSponsors(el);
  else if(activeTab==='staff')renderStaff(el);
  else if(activeTab==='trainers')renderTrainers(el);
  else renderGym(el);
}

function renderStaff(el){
  document.getElementById('bcast-txt').textContent=`GYM STAFF — WEEK ${S.week}`;
  const sb=getStaffBonus();
  const totalStaffCost=staffCost();
  let html=`<div class="snote">Every role is a real person: hire from a shortlist that changes every eight weeks. Better staff (more ★) give bigger bonuses and cost more — and the best get poached. Wages come out of overhead.</div>`;
  if(totalStaffCost>0)html+=`<div style="font-family:'Share Tech Mono',monospace;font-size:calc(13.5px * var(--fs,1));color:var(--red);margin-bottom:10px">Total staff wage bill: $${totalStaffCost.toLocaleString()}/wk (included in overhead)</div>`;
  html+=GYM_STAFF.map(staffCardHTML).join('');
  // Active bonuses summary
  if(S.staff&&S.staff.size>0){
    html+=`<div style="margin-top:12px;background:#0a1a0a;border:1px solid #1a3a1a;border-radius:3px;padding:10px 12px;">
      <div class="ptitle" style="margin-bottom:6px">ACTIVE BONUSES</div>
      <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);line-height:2">
        ${sb.trainMult>1?`<span style="color:var(--green)">+${Math.round((sb.trainMult-1)*100)}%</span> training efficiency<br/>`:''}
        ${sb.recovMult<1?`<span style="color:var(--green)">${Math.round((1-sb.recovMult)*100)}%</span> faster recovery<br/>`:''}
        ${sb.chinBonus>0?`<span style="color:var(--green)">+${sb.chinBonus}</span> effective chin in all fights<br/>`:''}
        ${sb.campMult>1.5?`<span style="color:var(--green)">×${sb.campMult}</span> camp training for ranked fighters<br/>`:''}
        ${sb.moraleDecayMult<1?`<span style="color:var(--green)">${Math.round((1-sb.moraleDecayMult)*100)}%</span> slower morale decay<br/>`:''}
      </div>
    </div>`;
  }
  el.innerHTML=html+gymMoodHTML()+cutmenPanelHTML()+dopePanelHTML();bindDope(el);bindCutmen(el,()=>renderStaff(el));
  el.querySelectorAll('[data-sthire]').forEach(b=>b.onclick=()=>{const[id,i]=b.dataset.sthire.split(':');staffHire(id,+i);renderStaff(el);renderFin();});
  el.querySelectorAll('[data-strel]').forEach(b=>b.onclick=()=>{staffRelease(b.dataset.strel);renderStaff(el);renderFin();});
}

function renderCard(el){
  ensureFightWeeks();
  document.getElementById('bcast-txt').textContent=`WEEK ${S.week} — FIGHT CARD`;
  if(!S.card.length){el.innerHTML='<div class="empty">No fights scheduled.<br>Accept an Offer or Promote your own Event.</div>';return;}

  const myFights=S.card.filter(f=>f.isMine);
  const aiFights=S.card.filter(f=>!f.isMine);

  let html='';

  // MY FIGHTS — shown as posters
  if(myFights.length){
    myFights.forEach((fight,fi)=>{
      const i=S.card.indexOf(fight);
      const hFW=fight.fightWeek!=null,wo=hFW?fight.fightWeek-S.week:0,ready=!hFW||wo<=0;
      const cT=fight.campWeeks||0,cE=cT-Math.max(0,wo),cPct=cT>0?Math.min(100,Math.round((cE/cT)*100)):100;
      const myF=fight.fa.myFighter?fight.fa:fight.fb;
      const oppF=fight.fa===myF?fight.fb:fight.fa;
      const bill=fightBill(fight),chips=fightChips(fight,bill);
      let dateLabel=hFW?(ready?'★ FIGHT NIGHT':(wo===1?'FIGHT NEXT WEEK':`WEEK ${fight.fightWeek} · IN ${wo} WEEKS`)):'UNSCHEDULED';
      let dateColor=ready?'var(--green)':wo<=2?'var(--gold)':'var(--dim)';
      html+=`<div class="fight-poster ${bill.title?'title-poster':''} ${fight.venue?'promoted':''}">
        <div class="poster-top">
          <span class="poster-badge ${bill.title?'title':fight.venue?'promo':'main'}">${bill.label||(fight.venue?`🎪 ${fight.venue.name}`:'MAIN EVENT')}</span>
          <span class="poster-date" style="color:${dateColor}">${dateLabel}</span>
        </div>
        ${chips?`<div style="padding:0 12px 4px">${chips}</div>`:''}
        <div class="poster-matchup">
          <div class="poster-fighter blue-corner">
            <div class="f-avatar" style="border-color:var(--blue)">${genAvatar(myF,52)}</div>
            <div class="poster-name blue-c">${myF.name}</div>
            <div class="poster-nick">"${myF.nick||'The Fighter'}"</div>
            <div class="poster-info">${nb(myF.nat)} · Age ${myF.age}<br/>${myF.wins}W-${myF.losses}L${myF.draws?'-'+myF.draws+'D':''} · Rank #${myF.rank}<br/>${STYLES[myF.styleKey||'BOXER_P'].name}</div>
          </div>
          <div class="poster-vs">VS</div>
          <div class="poster-fighter red-corner">
            <div class="f-avatar" style="border-color:var(--red)">${genAvatar(oppF,52)}</div>
            <div class="poster-name red-c">${oppF.name}</div>
            <div class="poster-nick">"${oppF.nick||'The Fighter'}"</div>
            <div class="poster-info">${nb(oppF.nat)} · Age ${oppF.age}<br/>${oppF.wins}W-${oppF.losses}L${oppF.draws?'-'+oppF.draws+'D':''} · Rank #${oppF.rank}<br/>${STYLES[oppF.styleKey||'BOXER_P'].name}</div>
          </div>
        </div>
        <div class="poster-bottom">
          <span class="poster-purse">$${fight.purse.toLocaleString()} purse${fight.bidTotal?`<br/><span style="font-size:calc(12px * var(--fs,1));color:var(--orange)">You pay ${money(fight.bidTotal)} total</span>`:fight.promoter&&fight.promoter!=='player'&&fight.promoter!=='Negotiated deal'?`<br/><span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${fight.promoter}</span>`:''}</span>
          ${!ready&&cT>0?`<div class="camp-prog-wrap">
            <div class="camp-prog-label"><span style="color:var(--orange)">${campLabel(fight,myF)}</span><span style="color:var(--dim)">${cPct}%</span></div>
            <div class="camp-prog-bar"><div class="camp-prog-fill" style="width:${cPct}%"></div></div>
          </div>`:'<div style="flex:1"></div>'}
          <span class="poster-venue">${locChip(fight)}${fight.venue?`<br/>${fight.attend.toLocaleString()} fans · $${fight.revenue.toLocaleString()} gate`:''}</span>
          ${wo>1?`<button class="btn ${fight.camp&&fight.camp.inj?'r':''}" data-campo="${i}" style="font-size:calc(13.5px * var(--fs,1));padding:5px 12px">🏕 CAMP</button>`:''}
          ${fight.fw&&!fight.fw.done&&wo>0?`<button class="btn ${fight.fw.pullout?'r':'o'}" data-fwk="${i}" style="font-size:calc(13.5px * var(--fs,1));padding:5px 12px">${fight.fw.pullout?'🚨 PULL-OUT':'📣 FIGHT WEEK'}</button>`:''}
          <button class="btn ${bill.title?'p':fight.venue?'o':''}" data-fi="${i}" ${!ready?'disabled':''} style="font-size:calc(13.5px * var(--fs,1));padding:5px 16px">${ready?'▶ WATCH':'🔒 '+wo+'wk'}</button>
        </div>
      </div>`;
    });
  }

  // AI FIGHTS — compact rows
  if(aiFights.length){
    html+=`<div class="ptitle" style="margin:${myFights.length?'14px':0} 0 6px">OTHER BOUTS THIS WEEK</div>`;
    aiFights.forEach((fight,fi)=>{
      html+=`<div class="ai-fight-row">
        <span style="color:var(--dim);font-family:'Share Tech Mono',monospace;font-size:calc(12px * var(--fs,1));width:18px">${myFights.length+fi+1}</span>
        ${nb(fight.fa.nat)} ${fight.fa.name} ${fight.fa.apex?'<span class="tag tag-apex">APEX</span>':''}
        <span class="vs">VS</span>
        ${nb(fight.fb.nat)} ${fight.fb.name} ${fight.fb.apex?'<span class="tag tag-apex">APEX</span>':''}
        ${fight.isTitle?'<span class="tag tag-ch">TITLE</span>':''}
        <span style="flex:1"></span>
        <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${DIVS[fight.fa.dIdx].abbr}</span>
      </div>`;
    });
  }

  el.innerHTML=html;
  el.querySelectorAll('[data-fwk]').forEach(b=>b.onclick=()=>{const f=S.card[+b.dataset.fwk];if(f)openFightWeek(f);});
  el.querySelectorAll('[data-campo]').forEach(b=>b.onclick=()=>{const f=S.card[+b.dataset.campo];if(f)openCamp(f);});
  el.querySelectorAll('[data-fi]').forEach(b=>{
    if(b.disabled)return;
    b.onclick=()=>{const fight=S.card[parseInt(b.dataset.fi)];if(!fight)return;{const m=fight.fa.myFighter?fight.fa:fight.fb,o=m===fight.fa?fight.fb:fight.fa;if(m.coolUntil>S.week||(m.drugBan||0)>S.week||(o.drugBan||0)>S.week||(o.medSusp||0)>S.week){pullFromFights((m.coolUntil>S.week||(m.drugBan||0)>S.week)?m:o,'not cleared to fight');if(S.card.includes(fight)){removeFromCard(fight);fight.fa.bookedOnCard=fight.fb.bookedOnCard=false;}toast('This fight can\'t go ahead — a fighter is suspended.','r',4000);renderAll();return;}}if(!(fight.fw&&fight.fw.done))finishFightWeek(fight);if(!S.card.includes(fight)||fight.fightWeek>S.week){renderAll();return;}runHUD(fight.fa,fight.fb,fight,result=>{processFight(fight,result);removeFromCard(fight);renderAll();});};
  });
}

let rankDivFilter='all',rankAll=false;
function renderRankings(el){
  document.getElementById('bcast-txt').textContent=`WORLD RANKINGS — WEEK ${S.week}`;
  // Division filter buttons
  let orgBar=`<div class="div-filter"><button class="dft-btn ${rankOrgFilter==='all'?'on':''}" data-of="all">OVERALL</button>${ORGS.map((o,oi)=>`<button class="dft-btn ${rankOrgFilter===String(oi)?'on':''}" data-of="${oi}">${o}</button>`).join('')}<button class="dft-btn ${rankOrgFilter==='p4p'?'on':''}" data-of="p4p">POUND FOR POUND</button></div>`;
  if(rankOrgFilter==='p4p'){
    el.innerHTML=orgBar+p4pHTML();
    el.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>{rankOrgFilter=b.dataset.of;renderRankings(el);});
    el.querySelectorAll('[data-fid]').forEach(r=>{const f=fById(+r.dataset.fid);if(f)r.onclick=()=>showProfile(f);});
    return;
  }
  let filterHtml=`<div class="div-filter">
    <button class="dft-btn ${rankDivFilter==='all'?'on':''}" data-df="all">ALL</button>
    ${DIVS.map((d,i)=>`<button class="dft-btn ${rankDivFilter===String(i)?'on':''}" data-df="${i}">${d.abbr}</button>`).join('')}
  </div>`;

  const divsToShow=rankDivFilter==='all'?DIVS.map((_,i)=>i):[parseInt(rankDivFilter)];

  let tableHtml=divsToShow.map(d=>{
    const div=DIVS[d];
    const divB=S.belts[d].filter(Boolean);
    const bB=divB.map(b=>`<span class="div-blt">${b.org}: ${b.hName.split(' ').pop()||b.hName}</span>`).join(' ');
    const rows=S.rankings[d].slice(0,rankAll?99:16).map((f,i)=>{
      const wl=Math.max(0,f.coolUntil-S.week),fB=getBelts(f.id).filter(b=>b.dIdx===d);
      const m=f.myFighter?f.morale||60:null;
      // Trend: based on last 3 fights
      const recent=(f.hist||[]).slice(0,3);
      const wins=recent.filter(h=>h.r==='W').length;
      const trendHtml=recent.length<2?'<span class="trend-flat">→</span>':
        wins>=2?'<span class="trend-up">↑</span>':
        wins===0?'<span class="trend-dn">↓</span>':
        '<span class="trend-flat">→</span>';
      return `<tr class="${i===0?'rch':''} ${f.myFighter?'mr':''}" data-fid="${f.id}">
        <td class="rnum">${i===0?'♛':i+1}</td>
        <td>
          ${nb(f.nat)} ${f.name}
          ${f.myFighter?'<span class="tag tag-my">MY</span>':''}
          ${f.apex&&!f.myFighter?'<span class="tag tag-apex">APEX</span>':''}
          ${fB.map(b=>`<span class="tag tag-ch">${b.org}</span>`).join('')}
          ${(f.streak||0)>=3?'🔥':''}
        </td>
        <td style="color:var(--purple);font-size:calc(12px * var(--fs,1))">${STYLES[f.styleKey||'BOXER_P'].name.split('-')[0]} ${stanceTag(f)}</td>
        <td style="font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</td>
        <td style="color:var(--gold);font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${f.rating}</td>
        <td>${m!==null?`<div class="mb-bg"><div class="mb-fill" style="width:${m}%;background:${mCol(m)}"></div></div>`:''}</td>
        <td>${trendHtml}</td>
        <td style="font-size:calc(12px * var(--fs,1));color:${f.bookedOnCard?'var(--blue)':wl>0?'var(--red)':'var(--green)'}">${f.bookedOnCard?'BOOKED':wl>0?wl+'wk':''}</td>
      </tr>`;
    }).join('');
    return `<div class="div-hdr">${div.name} <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${div.prestige}× prestige · ${S.rankings[d].length} fighters</span> ${bB} <button class="btn" data-rall="1" style="float:right;padding:1px 8px;font-size:calc(11.5px * var(--fs,1))">${rankAll?'TOP 16':'SHOW ALL'}</button></div>
      <table class="rtable rk-table"><thead><tr><th>#</th><th>FIGHTER</th><th>STYLE</th><th>REC</th><th>RTG</th><th>MOR</th><th>FORM</th><th>STATUS</th></tr></thead><tbody>${rows}</tbody></table>`;
  }).join('');

  if(rankOrgFilter==='all')tableHtml=`<div class="snote">Rankings are built on résumés — record, quality wins, recent form and activity — not just rating. Who you beat counts most: a young fighter with a couple of wins over top-10 men can climb fast, and decorated amateurs who turn pro at 23+ get fast-tracked into ranked company. Otherwise a fighter with few bouts is discounted until he has a body of work.</div>`+tableHtml;
  if(rankOrgFilter!=='all'){const oi=+rankOrgFilter;tableHtml=orgPoliticsHTML()+divsToShow.map(d=>orgTableHTML(d,oi)).join('');}
  el.innerHTML=orgBar+filterHtml+tableHtml;
  el.querySelectorAll('[data-rall]').forEach(b=>b.onclick=()=>{rankAll=!rankAll;renderRankings(el);});
  el.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>{rankOrgFilter=b.dataset.of;renderRankings(el);});
  el.querySelectorAll('[data-orgconv]').forEach(b=>b.onclick=()=>{orgConvention(+b.dataset.orgconv);renderRankings(el);renderFin();});

  // Filter buttons
  el.querySelectorAll('[data-df]').forEach(b=>{
    b.onclick=()=>{rankDivFilter=b.dataset.df;renderRankings(el);};
  });

  // Click to profile
  el.querySelectorAll('[data-fid]').forEach(r=>{
    const f=S.fighters.find(x=>x.id==r.dataset.fid);if(!f)return;
    r.onclick=()=>showProfile(f);
    r.addEventListener('mouseenter',e=>showTooltip(f,e));
    r.addEventListener('mousemove',e=>positionTooltip(e));
    r.addEventListener('mouseleave',hideTooltip);
  });
}

function offerRefresh(o){ // rest/camp status is live, not frozen at the moment the offer arrived
  if(o.eligible||o.counter)return o;const f=o.fighter;
  o.wl=Math.max(0,(f.coolUntil||0)-S.week);o.wc=Math.max(0,(f.weightCamp||0)-S.week);
  if(o.wl===0&&o.wc===0){o.eligible=true;if(o.fw<S.week+2){o.fw=S.week+2;o.cw=2;}}
  return o;}
function renderOffers(el){
  S.offers=S.offers.filter(o=>o.forced||!offerClash(o));
  document.getElementById('bcast-txt').textContent=`PROMOTER OFFERS — WEEK ${S.week}`;
  const oh=orderCardsHTML();
  const bindOrders=()=>el.querySelectorAll('[data-oact]').forEach(b=>{b.onclick=()=>{const o=S.orders.find(x=>x.id===+b.dataset.oid);if(o)orderAction(o,b.dataset.oact);};});
  if(!S.offers.length){el.innerHTML=bxOffersHead()+(oh||'<div class="empty">No offers available.<br>Fighters resting, in weight camp, or already booked.<br>Advance week for new offers, or Promote your own Event.</div>');bindOrders();bxOffersWire(el);return;}
  S.offers.forEach((o,i)=>{o._i=i;if(o.fighter.myFighter)attachOpt(o);});
  el.innerHTML=bxOffersHead()+oh+`<div class="snote">Offers expire in 2 weeks. Accept to lock in fight date. Counter for +22%. Decline to pass.</div>`
    +S.offers.map((o,i)=>{
    offerRefresh(o);const wo=o.fw-S.week;
    const ctx=titleContext(o.fighter,o.opp,{isRematch:o.isRematch}),sc=ppvScore(o.fighter,o.opp,ctx);
    const chips=[ctx.undisputed?'<span class="chip unif">👑 UNDISPUTED</span>':ctx.unif?'<span class="chip unif">⚔ UNIFICATION</span>':'',
      sc>=PPV_MIN?`<span class="chip ppv">📺 PPV · ~${ppvBuys(sc).toLocaleString()} buys</span>`:'',
      o.isRematch?(o.grudge?'<span class="chip rem">🔥 GRUDGE REMATCH</span>':'<span class="chip rem">🔁 REMATCH</span>'):'',o.dev?'<span class="chip">LOW RISK · BUILDS THE RECORD</span>':'',o.short?'<span class="chip int">⚡ FIGHT NEXT WEEK · NO CAMP · +40% PURSE</span>':'',o.debut?'<span class="chip int">🎓 PRO DEBUT</span>':'',o.tvReq?`<span class="chip tv">📺 NETWORK REQUEST · +${money(o.tvReq.bonus)} bonus</span>`:'',o.elim?'<span class="chip mand">ELIMINATOR — WINNER IS NEXT IN LINE</span>':''].join('');
    const purseShown=Math.round((o.wantRematch&&o.canRematch?o.purse*.9:o.purse)*(o.neutralOff?.95:1)*(o.rehyd?.95:1)*optPurse(o));
    let acts;
    if(o.forced)acts=`<button class="btn p" data-acc="${i}">ACCEPT</button><button class="btn r" data-buy="${i}">BUY OUT ${money(o.purse*.35)}</button>`;
    else if(o.isRematch)acts=`<button class="btn p" data-acc="${i}">ACCEPT</button><button class="btn r" data-dec="${i}">DECLINE</button>`;
    else if(!o.counter)acts=`
          <button class="btn ${o.eligible?(o.isTitle?'p':'g'):'r'}" data-acc="${i}" ${!o.eligible||!offerLicensed(o)?'disabled':''}>ACCEPT</button>
          <button class="btn b" data-ctr="${i}" ${!o.eligible?'disabled':''}>COUNTER</button>
          <button class="btn r" data-dec="${i}">DECLINE</button>`;
    else acts=`<button class="btn r" data-dec="${i}">WITHDRAW</button>`;
    return `<div class="offer ${o.isTitle?'tof':''}" id="ofr-${i}">
      <div class="of-icon">${o.isRematch?'🔁':o.isTitle?'🏆':'🥊'}</div>
      <div class="of-text">
        <strong>${o.desc}</strong>${chips?'<br/>'+chips:''}<br/>
        ${nb(o.fighter.nat)} ${o.fighter.name} <span class="stbadge">${STYLES[o.fighter.styleKey||'BOXER_P'].name}</span>
        <span style="color:var(--dim)"> vs </span>
        ${nb(o.opp.nat)} ${o.opp.name} <span class="stbadge">${STYLES[o.opp.styleKey||'BOXER_P'].name}</span><br/>${offerLocHTML(o,i)}${offerOffHTML(o,i)}${offerLicHTML(o,i)}${offerDopeHTML(o,i)}${offerWeightHTML(o,i)}
        Purse: <strong>$${purseShown.toLocaleString()}</strong> → Your ${pct(cutOf(o.fighter))}: <strong style="color:var(--green)">$${Math.round(purseShown*cutOf(o.fighter)).toLocaleString()}</strong>
        ${o.rematchClause==='opp'?`<br/><span style="color:var(--blue)">⚖ The champion's contract includes an immediate rematch clause if he loses.</span>`:''}${optLine(o)}
        ${o.canRematch&&!o.isRematch?`<br/><label style="font-size:calc(13px * var(--fs,1));color:var(--blue);cursor:pointer"><input type="checkbox" data-rcl="${i}" ${o.wantRematch?'checked':''} style="vertical-align:middle"/> Insist on a rematch clause if ${o.fighter.name} loses the belt (purse −10%)</label>`:''}
        ${o.counter?`<br/><span style="color:var(--orange)">⏳ Counter-offer pending...</span>`:
          o.eligible?`<br/><span style="color:var(--blue)">📅 Fight date: Week ${o.fw} · ${schedRounds(o.fighter,o.opp,{elim:o.elim})} rounds · ${wo}wk camp window</span>`:
          `<br/><span class="of-warn">⏳ ${o.fighter.name} ${o.wl>0?`needs ${o.wl} more wk${o.wl!==1?'s':''} rest`:`is in weight camp for ${o.wc} more wk${o.wc!==1?'s':''}`}</span>`}
        <br/><span style="font-size:calc(12px * var(--fs,1));color:${o.forced?'var(--red)':'var(--dim)'}">${o.forced?`Signed automatically in Week ${o.exp} unless you buy him out`:`Offer expires: Week ${o.exp}`}</span>
        <div id="neg-${i}"></div>
      </div>
      <div class="of-acts">
        ${acts}
        <div class="of-note">${o.eligible?'Wk'+o.fw:'camp first'}</div>
      </div>
    </div>`;
  }).join('');
  bindOrders();bxOffersWire(el);
  S.offers.forEach((o,i)=>{if(isFem(o.fighter)){const n=document.getElementById('ofr-'+i);if(n)n.innerHTML=sheify(n.innerHTML);}});
  el.querySelectorAll('[data-optref]').forEach(b=>b.onchange=()=>{const o=S.offers[+b.dataset.optref];if(o&&o.opt){o.opt.refused=b.checked;renderAll();}});
  el.querySelectorAll('[data-optdem]').forEach(b=>b.onchange=()=>{const o=S.offers[+b.dataset.optdem];if(o&&o.opt){o.opt.demand=b.checked;renderAll();}});
  el.querySelectorAll('[data-acc]').forEach(b=>{b.onclick=()=>{const o=S.offers[parseInt(b.dataset.acc)];if(o)offerRefresh(o);if(o&&(o.eligible||o.isRematch))acceptOffer(o);};});
  el.querySelectorAll('[data-rehyd]').forEach(cb=>{cb.onchange=()=>{const o=S.offers[parseInt(cb.dataset.rehyd)];if(o){o.rehyd=cb.checked;renderOffers(el);}};});
  el.querySelectorAll('[data-vada]').forEach(cb=>{cb.onchange=()=>{const o=S.offers[parseInt(cb.dataset.vada)];if(o){demandTesting(o);renderOffers(el);}};});
  el.querySelectorAll('[data-med]').forEach(b=>{b.onclick=()=>{const o=S.offers[parseInt(b.dataset.med)];if(o){takeMedical(o.fighter,offerLoc(o));renderFin();renderOffers(el);}};});
  el.querySelectorAll('[data-reloc]').forEach(b=>{b.onclick=()=>{const o=S.offers[parseInt(b.dataset.reloc)];if(o){relocate(o);renderOffers(el);}};});
  el.querySelectorAll('[data-nof]').forEach(cb=>{cb.onchange=()=>{const o=S.offers[parseInt(cb.dataset.nof)];if(o){o.neutralOff=cb.checked;renderOffers(el);}};});
  el.querySelectorAll('[data-home]').forEach(b=>{b.onclick=()=>{const o=S.offers[parseInt(b.dataset.home)];if(o){bringHome(o);renderOffers(el);}};});
  el.querySelectorAll('[data-rcl]').forEach(cb=>{cb.onchange=()=>{const o=S.offers[parseInt(cb.dataset.rcl)];if(o){o.wantRematch=cb.checked;renderOffers(el);}};});
  el.querySelectorAll('[data-buy]').forEach(b=>{b.onclick=()=>{
    const o=S.offers[parseInt(b.dataset.buy)];if(!o)return;const cost=Math.round(o.purse*.35);
    if(S.cash<cost){toast(`Need ${money(cost)} to buy out the rematch clause.`,'r');return;}
    ledger(`Rematch buy-out — ${o.opp.name}`,-cost);S.offers=S.offers.filter(x=>x!==o);
    log(`💼 ${o.fighter.name}'s team pays ${o.opp.name} ${money(cost)} to waive his rematch clause.`,'blue');
    toast(`💼 Rematch clause bought out — ${money(cost)}`,'b',4000);renderAll();
  };});
  el.querySelectorAll('[data-ctr]').forEach(b=>{
    b.onclick=()=>{
      const i=parseInt(b.dataset.ctr);const o=S.offers[i];if(!o||o.counter)return;
      const cP=Math.round(o.purse*1.22);const panel=document.getElementById(`neg-${i}`);
      panel.innerHTML=`<div class="neg-panel"><div class="neg-title">COUNTER-OFFER</div>
        <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-bottom:8px">Demand $${cP.toLocaleString()} purse (+22%). ~60% acceptance rate.</div>
        <div style="display:flex;gap:6px">
          <button class="btn o" data-send="${i}">SEND ($${cP.toLocaleString()})</button>
          <button class="btn" data-canc="${i}">CANCEL</button>
        </div></div>`;
      panel.querySelector(`[data-send]`).onclick=()=>{
        if(Math.random()<.6){o.purse=cP;o.counter=false;S.counterAccepted=(S.counterAccepted||0)+1;toast('✓ Counter accepted! Purse raised.','g',3500);renderOffers(el);}
        else{S.offers.splice(S.offers.indexOf(o),1);toast('✗ Counter rejected — promoter walked.','r',3500);renderOffers(el);}
      };
      panel.querySelector(`[data-canc]`).onclick=()=>{panel.innerHTML='';};
    };
  });
  el.querySelectorAll('[data-dec]').forEach(b=>{
    b.onclick=()=>{const o=S.offers[parseInt(b.dataset.dec)];S.offers.splice(S.offers.indexOf(o),1);adjM(o.fighter,-5);if(o.tvReq&&S.tv.rel[o.tvReq.net]!=null)S.tv.rel[o.tvReq.net]=Math.max(0,S.tv.rel[o.tvReq.net]-4);toast(`Declined offer for ${o.fighter.name}.`,'',3000);renderOffers(el);};
  });
}

function renderBelts(el){
  document.getElementById('bcast-txt').textContent=`WORLD TITLE BELTS — WEEK ${S.week}`;
  let html=`<div class="snote">Four sanctioning bodies, four belts per division. The <b>WBA</b> picks its contender from its top 4, the <b>WBC</b> favours the biggest names, the <b>IBF</b> always orders its highest-ranked contender and the <b>WBO</b> its top 2. Champions must face a mandatory challenger every 30–40 weeks — or pay him to step aside, or vacate.</div>`;
  DIVS.forEach((div,d)=>{
    const ud=S.undisputed&&S.undisputed[d],uf=ud&&fById(ud);
    html+=`<div class="div-hdr">${div.name}${uf?`<span class="undisp-tag">👑 UNDISPUTED — ${uf.name}</span>`:''}</div><div class="belt-grid">`;
    S.belts[d].forEach((b,oi)=>{
      const o=orderOf(d,oi);let status='';
      if(o){const A=fById(o.aId),B=fById(o.bId),me=orderPlayerSide(o);
        status=`<div class="belt-status ${me?'me':''}">📜 ${ORDER_LABEL[o.type]}: ${A?A.name:'?'} v ${B?B.name:'?'} — ${o.status==='negotiating'?'deal by Wk '+o.negUntil:'Wk '+o.fightWeek}${o.status==='scheduled'&&o.promoter?' · '+o.promoter:''}</div>`;}
      if(!b){html+=`<div class="belt-card vacant"><div class="belt-org">${ORGS[oi]}<span>🏆</span></div><div class="belt-holder">VACANT</div>${status||'<div class="belt-status">Awaiting a sanctioned fight</div>'}</div>`;return;}
      const h=fById(b.hId),mine=h&&h.myFighter,mi=b.nextMand!=null?b.nextMand-S.week:null;
      html+=`<div class="belt-card ${mine?'mine':''}" data-bh="${b.hId}">
        <div class="belt-org">${b.org}<span>🏆</span></div>
        <div class="belt-holder">${h?nb(h.nat)+' '+h.name:b.hName}${mine?' <span class="tag tag-my">MY</span>':''}</div>
        <div class="belt-meta">${b.def} defence${b.def!==1?'s':''}${b.wonWeek?' · champ since Wk '+b.wonWeek:''}${h&&h.coolUntil>S.week?` · <span style="color:var(--red)">out ${h.coolUntil-S.week}wk</span>`:''}</div>
        ${b.interim?`<div class="belt-interim">INTERIM CHAMPION: ${b.interim.hName}</div>`:''}
        ${status||(mi!=null?`<div class="belt-status ${mine&&mi<=6?'me':''}">${mi>0?`Mandatory due in ~${mi}wk`:'Mandatory overdue'}</div>`:'')}
      </div>`;
    });
    html+='</div>';
  });
  el.innerHTML=html;
  el.querySelectorAll('[data-bh]').forEach(c=>{c.onclick=()=>{const f=fById(+c.dataset.bh);if(f)showProfile(f);};});
}

function renderGoals(el){
  document.getElementById('bcast-txt').textContent=`MANAGER GOALS — WEEK ${S.week}`;
  const G=goalList(),act=G.filter(g=>!S.goals.has(g.id)),done=G.filter(g=>S.goals.has(g.id));
  let html=`<div class="snote">${done.length}/${G.length} completed. Each goal rewards cash and reputation.</div>`;
  if(act.length){
    html+=`<div class="ptitle" style="margin-bottom:8px">IN PROGRESS (${act.length})</div>`;
    act.forEach(g=>{const p=g.pg(S);const pct=Math.round((p.c/p.m)*100);
      html+=`<div class="goal act"><div class="goal-icon">${g.icon}</div><div class="goal-info">
        <div class="goal-name">${g.name}</div><div class="goal-desc">${g.desc}</div>
        <div class="goal-prog"><div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:2px">${p.c}/${p.m}</div><div class="goal-pb"><div class="goal-pf" style="width:${pct}%"></div></div></div>
        <div class="goal-rwd">+$${g.rw.$.toLocaleString()}${g.rw.r>0?` +${g.rw.r}Rep`:''} on completion</div>
      </div></div>`;
    });
  }
  if(done.length){
    html+=`<div class="ptitle" style="margin-bottom:8px;margin-top:14px">COMPLETED (${done.length})</div>`;
    done.forEach(g=>{html+=`<div class="goal cmp"><div class="goal-icon">${g.icon}</div><div class="goal-info"><div class="goal-name">${g.name}</div><div class="goal-desc">${g.desc}</div><div class="goal-done">✓ COMPLETE — $${g.rw.$.toLocaleString()} ${g.rw.r>0?`+${g.rw.r}Rep`:''} claimed</div></div></div>`;});
  }
  el.innerHTML=html;
}

function renderSponsors(el){
  document.getElementById('bcast-txt').textContent=`SPONSORSHIPS — WEEK ${S.week}`;
  const avail=getSponsors();
  let html=`<div class="snote">Passive weekly income. Grow stable size and rep to unlock higher tiers.</div>`;
  if(S.sponsors.length){
    html+=`<div class="ptitle" style="margin-bottom:6px">ACTIVE — +$${S.sponsorInc.toLocaleString()}/wk</div>`;
    S.sponsors.forEach(s=>{html+=`<div class="sp-bar"><span class="sp-name">${s.name}</span><span class="sp-inc">+$${s.wk.toLocaleString()}/wk</span></div>`;});html+=`<br>`;
  }
  if(avail.length){
    html+=`<div class="ptitle" style="margin-bottom:6px">AVAILABLE</div>`;
    avail.forEach((s,i)=>{
      const ok=S.cash>=s.fee&&S.rep>=s.mR;
      html+=`<div class="offer"><div class="of-icon">💰</div>
        <div class="of-text"><strong>${s.name}</strong><br/>+$${s.wk.toLocaleString()}/wk passive income<br/>Requires: ${s.mF} fighters | Rep ${s.mR}+${s.fee?`<br/>Fee: $${s.fee.toLocaleString()}`:''}
          ${S.rep<s.mR?`<br/><span class="of-warn">Need Rep ${s.mR} (have ${S.rep})</span>`:''}
        </div>
        <div class="of-acts"><button class="btn ${ok?'g':'r'}" data-si="${i}" ${!ok?'disabled':''}>SIGN</button></div>
      </div>`;
    });
  }
  if(!S.sponsors.length&&!avail.length)html+=`<div class="empty">No sponsors available yet.<br>Build stable and reputation.</div>`;
  el.innerHTML=html;
  el.querySelectorAll('[data-si]').forEach(b=>{
    if(b.disabled)return;
    b.onclick=()=>{
      const s=getSponsors()[parseInt(b.dataset.si)];if(!s||S.cash<s.fee)return;
      if(s.fee>0)ledger(`Signed: ${s.name}`,-s.fee);
      S.sponsors.push(s);recalcSp();
      toast(`✓ Sponsor: ${s.name} +$${s.wk.toLocaleString()}/wk`,'g',4000);
      log(`Sponsor signed: ${s.name} — +$${s.wk.toLocaleString()}/wk`,'green');
      chkGoals();renderAll();
    };
  });
}

function renderGym(el){
  document.getElementById('bcast-txt').textContent=`GYM & REPUTATION — WEEK ${S.week}`;
  const tier=getRepTier();const next=REP_MS.find(m=>S.rep<m.rep);
  const winRate=S.totalFights>0?Math.round((S.totalWins/S.totalFights)*100):0;
  const netPerWeek=S.sponsorInc-OH();
  const weeksLeft=netPerWeek<0?Math.floor(S.cash/Math.abs(netPerWeek)):999;

  let html=`
  <!-- REP CARD -->
  <div style="background:linear-gradient(135deg,#1a1200,#0F0D0B);border:1px solid var(--gold-dim);border-radius:4px;padding:14px;margin-bottom:10px;">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;">
      <div>
        <div style="font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;font-size:26px;letter-spacing:2px;color:var(--gold)">${tier.name}</div>
        <div style="font-size:calc(13.5px * var(--fs,1));color:var(--dim);margin-bottom:8px">${tier.desc}</div>
      </div>
      <div style="text-align:right">
        <div style="font-family:'Share Tech Mono',monospace;font-size:22px;color:var(--gold)">${S.rep}<span style="font-size:calc(15px * var(--fs,1));color:var(--gold-dim)">/100</span></div>
        <div style="font-size:calc(12px * var(--fs,1));color:var(--dim)">REPUTATION</div>
      </div>
    </div>
    <div style="background:#191613;height:8px;border-radius:4px;overflow:hidden;margin-bottom:6px">
      <div style="height:100%;width:${S.rep}%;background:linear-gradient(90deg,var(--gold-dim),var(--gold));border-radius:4px;transition:width .6s"></div>
    </div>
    ${next?`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">Next milestone: <b style="color:var(--text)">${next.name}</b> at Rep ${next.rep} — <b style="color:var(--gold)">${next.rep-S.rep} more</b>${repGate(next)?`<br/>🔒 <span style="color:var(--orange)">Locked: ${repGate(next).need}</span>`:''}${S.cash<0?`<br/><span style="color:var(--red)">In the red: reputation is slipping and gains are halved</span>`:''}</div>`:'<div style="font-size:calc(13px * var(--fs,1));color:var(--gold)">★ MAX REPUTATION ACHIEVED</div>'}
  </div>

  <!-- CASH FLOW CHART -->
  <div class="sparkline-wrap">
    <div class="sparkline-title">
      <span>CASH FLOW HISTORY</span>
      <span style="font-family:'Share Tech Mono',monospace;font-size:calc(13.5px * var(--fs,1));color:${netPerWeek>=0?'var(--green)':'var(--red)'}">${netPerWeek>=0?'+':''}$${netPerWeek.toLocaleString()}/wk</span>
    </div>
    <canvas class="sparkline-canvas" id="cash-sparkline" width="400" height="80"></canvas>
    <div style="display:flex;justify-content:space-between;font-size:calc(12px * var(--fs,1));color:var(--dim);margin-top:4px">
      <span>${S.cashHistory&&S.cashHistory.length?'Wk'+(S.week-S.cashHistory.length+1):''}</span>
      <span style="color:${weeksLeft<8?'var(--red)':weeksLeft<16?'var(--gold)':'var(--dim)'}">
        ${netPerWeek<0?`⚠ ${weeksLeft} weeks of runway`:'Positive cash flow'}
      </span>
      <span>Wk${S.week}</span>
    </div>
  </div>

  <!-- STATS GRID -->
  <div class="ptitle" style="margin-bottom:7px">GYM STATISTICS</div>
  <div class="stat-grid">
    ${[
      ['Total Fights',S.totalFights],
      ['Win Rate',`${winRate}%`],
      ['KOs Delivered',S.totalKOs],
      ['Belts Held',myBeltCount()],
      ['Weekly Income',`$${S.sponsorInc.toLocaleString()}`],
      ['Weekly Overhead',`$${OH().toLocaleString()}`],
      ['Events Promoted',S.eventsPromoted||0],
      ['Weeks Active',S.week],
    ].map(([l,v])=>`<div class="stat-box"><div class="stat-box-l">${l}</div><div class="stat-box-v" style="font-size:${String(v).length>6?'14px':'18px'}">${v}</div></div>`).join('')}
  </div>

  <!-- REPUTATION MILESTONES -->
  <div class="ptitle" style="margin-top:12px;margin-bottom:7px">REPUTATION MILESTONES</div>`;
  REP_MS.forEach(m=>{const r=S.rep>=m.rep;html+=`<div class="rep-ms ${r?'rch':''}"><div class="rdot ${r?'rch':''}"></div>
    <div style="flex:1"><div style="font-weight:700;font-size:calc(14px * var(--fs,1));color:${r?'var(--gold)':'var(--dim)'}">${m.name} <span style="font-size:calc(13px * var(--fs,1))">(Rep ${m.rep})</span></div>
    <div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">${m.desc}</div>${!r&&repGate(m)?`<div style="font-size:calc(13px * var(--fs,1));color:var(--orange)">🔒 ${repGate(m).need}</div>`:''}</div>
    ${r?'<span style="font-size:calc(13px * var(--fs,1));color:var(--gold)">✓</span>':'<span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${m.rep-S.rep} more</span>'}
  </div>`.replace('${m.rep-S.rep}',m.rep-S.rep);});

  html+=`<div class="ptitle" style="margin-top:12px;margin-bottom:7px">WEEKLY OVERHEAD BREAKDOWN</div>
  <div style="font-size:calc(13.5px * var(--fs,1));color:var(--dim);line-height:2.2;padding:8px 10px;background:#191613;border-radius:3px">
    Base gym costs: <b style="color:var(--text)">$${S.baseOH.toLocaleString()}/wk</b><br/>
    Fighter wages: <b style="color:var(--text)">$${wages().toLocaleString()}/wk</b><br/>
    Per-fighter overhead: <b style="color:var(--text)">$${(Math.max(0,S.myF.length-1)*250).toLocaleString()}/wk</b><br/>
    Academy upkeep: <b style="color:${academyUpkeep()>0?'var(--red)':'var(--dim)'}">$${academyUpkeep().toLocaleString()}/wk</b><br/>
    Gym staff: <b style="color:${staffCost()>0?'var(--red)':'var(--dim)'}">$${staffCost().toLocaleString()}/wk</b><br/>
    <span style="border-top:1px solid var(--border);display:block;padding-top:4px;margin-top:4px">
      Total overhead: <b style="color:var(--text)">$${OH().toLocaleString()}/wk</b> &nbsp;|&nbsp;
      Sponsor income: <b style="color:var(--green)">+$${S.sponsorInc.toLocaleString()}/wk</b> &nbsp;|&nbsp;
      Net: <b style="color:${S.sponsorInc-OH()>=0?'var(--green)':'var(--red)'}">${S.sponsorInc-OH()>=0?'+':''}\$${(S.sponsorInc-OH()).toLocaleString()}/wk</b>
    </span>
  </div>`;
  html+=`<div class="ptitle" style="margin-top:12px;margin-bottom:7px">🏛️ SYNDICATE HALL OF LEGENDS</div>`+((S.legends||[]).length?S.legends.map(l=>`<div class="legend"><div style="font-size:22px">🏛️</div><div style="flex:1"><b>${flag(l.nat)} ${l.name}</b> <span style="color:var(--dim)">"${l.nick}"</span><br><span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${l.div} · retired Wk ${l.wk} at ${l.age||'?'} · peak rating ${l.peak} · earned ${money(l.earn)}</span></div><div style="text-align:right;font-family:'Share Tech Mono',monospace">${l.w}-${l.l}${l.titles?`<br><span style="color:var(--gold)">${l.titles}× champ</span>`:''}</div></div>`).join(''):'<div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">No legends yet. Fighters you retire with honours are remembered here.</div>');
  if(isStable())html=facHTML()+sstHTML()+html;
  el.innerHTML=html;facWire(el);

  // Draw sparkline after DOM update
  requestAnimationFrame(()=>{
    const history=S.cashHistory||[S.cash];
    // Convert to net change per week for the chart
    const netChanges=history.map((v,i)=>i===0?0:v-history[i-1]);
    if(netChanges.length>1)drawSparkline('cash-sparkline',netChanges,'var(--green)','var(--red)');
  });
}

function renderNews(){
  const f=S.newsFilter||'all';
  const items=S.news.filter(n=>{
    if(f==='all')return true;
    if(f==='my')return ['green','red','blue','purple','hot'].includes(n.type);
    if(f==='world')return n.type==='world'||n.type==='';
    return true;
  });
  document.getElementById('news-list').innerHTML=items.slice(0,35).map(n=>`<div class="ni ${n.type}">Wk${n.week}: ${n.msg}</div>`).join('')||'<div class="ni">No news yet.</div>';
}

function renderFin(){
  document.getElementById('fin-log').innerHTML=S.finLog.slice(0,15).map(e=>`<div class="fe ${e.amt>=0?'e':'s'}">${e.amt>=0?'+':'-'}$${Math.abs(e.amt).toLocaleString()} ${e.msg}</div>`).join('');
  const oh=OH();const net=S.sponsorInc+memberIncome()-oh;
  document.getElementById('net-d').textContent=`${net>=0?'+':'-'}$${Math.abs(net).toLocaleString()}/wk`;
  document.getElementById('net-d').className='sv'+(net<0?' d':net===0?' w':'');
  document.getElementById('wages-d').textContent=`$${wages().toLocaleString()}/wk`;
  document.getElementById('cash-d').textContent=`$${S.cash.toLocaleString()}`;
  document.getElementById('week-d').textContent=S.week;
  document.getElementById('cash-d').className='sv'+(S.cash<3000?' d':S.cash<8000?' w':'');
  document.getElementById('rep-d').textContent=S.rep;
  document.getElementById('rep-bar').style.width=S.rep+'%';
  document.getElementById('belts-d').textContent=isPromo()?prBeltCount():myBeltCount();
  if(S.career)document.getElementById('legacy-d').textContent=legacyScore().total.toLocaleString();
}

function renderAll(){
  boxerChrome();renderStable();renderStage();renderNews();renderFin();
  updInboxBadge(buildInbox().length);
  queueSave();
}
window.addEventListener('beforeunload',()=>{if(gameReady&&!document.getElementById('hud')?.dataset.live)saveGame();});

// ═══════════════════════════════════════════════
// CONTROLS
// ═══════════════════════════════════════════════
document.querySelectorAll('.tab').forEach(tab=>{
  tab.onclick=()=>{document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));tab.classList.add('on');activeTab=tab.dataset.tab;renderStage();};
});
document.getElementById('adv-btn').onclick=advWeek;
document.getElementById('scout-btn').onclick=()=>{
  if(S.cash<1000){toast('Need $1,000 to scout!','r');return;}
  const d=Math.floor(Math.random()*DIVS.length);
  const minR=S.rep>=50?60:S.rep>=25?45:30;
  const prospects=S.rankings[d].filter(f=>!f.myFighter&&!f.apex&&f.rating>=minR&&f.age<=26&&!getBelts(f.id).length&&potOf(f)-f.rating>=6).sort((a,b)=>prospectScore(b)-prospectScore(a)).slice(0,6);
  if(!prospects.length){toast('No prospects found. Try next week.','');return;}
  const p=prospects[Math.floor(Math.random()*prospects.length)];
  ledger('Scouting fee',-1000);
  toast(`Scout: ${p.nat.code} "${p.nick||''}" ${p.name} — ${DIVS[d].name} #${p.rank}`,'',4000);
  log(`Scout: ${p.nat.code} "${p.nick||''}" ${p.name} — ${DIVS[d].name} #${p.rank} | ${STYLES[p.styleKey||'BOXER_P'].name}`,'');
  showProfile(p);renderFin();
};
document.querySelectorAll('.nfb').forEach(b=>{
  b.onclick=()=>{S.newsFilter=b.dataset.nf;document.querySelectorAll('.nfb').forEach(x=>x.classList.remove('on'));b.classList.add('on');renderNews();};
});

// ═══════════════════════════════════════════════
// SPLASH + INIT
// ═══════════════════════════════════════════════
const TIPS=['Loading world fighters...','Building 10 divisions...','Generating rankings...','Setting up title belts...','Preparing your stable...','Applying sponsorships...','Almost ready...','Fight night awaits.'];
let gameReady=false;
function splash(){
  const bar=document.getElementById('splash-bar'),tip=document.getElementById('splash-tip');
  let pct=0,ti=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*11+4;if(pct>100)pct=100;
    bar.style.width=pct+'%';
    ti=Math.min(TIPS.length-1,Math.floor((pct/100)*TIPS.length));tip.textContent=TIPS[ti];
    if(pct>=100){clearInterval(iv);setTimeout(showStartMenu,300);}
  },80);
}
function closeSplash(cb){document.getElementById('splash').classList.add('out');setTimeout(cb,700);}
function showStartMenu(){
  try{localStorage.removeItem('shq');}catch(e){} // old, broken save format
  const d=readSave();
  const others=[0,1,2].some(i=>readSlot(i));
  if(!d&&!others){showSetup();return;}
  document.getElementById('splash-hof').innerHTML=hofHTML(3);
  slotRow();
  if(!d){
    document.getElementById('splash-tip').style.display='none';
    document.getElementById('splash-save').innerHTML=`SLOT ${SAVE_SLOT+1} IS EMPTY`;
    document.getElementById('splash-menu').classList.add('on');
    document.getElementById('btn-continue').style.display='none';
    const nb_=document.getElementById('btn-newgame');nb_.textContent='START A NEW CAREER HERE';nb_.onclick=()=>showSetup();
    return;
  }
  document.getElementById('btn-continue').style.display='';
  document.getElementById('btn-newgame').textContent='NEW GAME';
  const st=d.st,yr=Math.ceil(st.week/52),yw=((st.week-1)%52)+1;
  const n=d.myF.length,belts=(st.belts||[]).flat().filter(b=>b&&d.myF.includes(b.hId)).length;
  const ago=Math.round((Date.now()-d.savedAt)/60000);
  document.getElementById('splash-tip').style.display='none';
  document.getElementById('splash-save').innerHTML=`SAVED CAREER FOUND<br><b>YEAR ${yr} · WEEK ${yw}</b> &nbsp;·&nbsp; <b>$${st.cash.toLocaleString()}</b> &nbsp;·&nbsp; <b>${n}</b> fighter${n!==1?'s':''} &nbsp;·&nbsp; <b>${belts}</b> belt${belts!==1?'s':''} &nbsp;·&nbsp; Rep <b>${st.rep}</b><br><span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">Saved ${ago<1?'just now':ago<60?ago+' min ago':ago<1440?Math.round(ago/60)+' hr ago':Math.round(ago/1440)+' days ago'}</span>`;
  document.getElementById('splash-menu').classList.add('on');
  document.getElementById('btn-continue').onclick=()=>closeSplash(()=>continueGame(d));
  document.getElementById('btn-newgame').onclick=()=>{
    if(!confirm(`Start a new career in slot ${SAVE_SLOT+1}? The saved career in this slot will be overwritten.`))return;
    try{localStorage.removeItem(SAVE_KEY);}catch(e){}
    showSetup();
  };
}
function slotRow(){
  let el=document.getElementById('splash-slots');
  if(!el){el=document.createElement('div');el.id='splash-slots';el.className='slot-row';const m=document.getElementById('splash-menu');m.insertBefore(el,m.firstChild);}
  el.innerHTML=[0,1,2].map(i=>{const d=readSlot(i),on=i===SAVE_SLOT;
    const t=d?`Y${Math.ceil(d.st.week/52)} W${((d.st.week-1)%52)+1} · $${Math.round(d.st.cash/1000)}k · ${d.myF.length} ftr${d.st.career&&d.st.career.gym?' · '+d.st.career.gym:''}`:'empty';
    return `<button class="slot-c${on?' on':''}${d?'':' empty'}" data-slot="${i}"><b>SLOT ${i+1}</b><span>${t}</span></button>`;}).join('')+
    `<div class="slot-tools"><a id="slot-exp">⬇ export this slot</a><a id="slot-imp">⬆ import into this slot</a><a id="slot-del">🗑 clear this slot</a></div>`;
  el.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{setSlot(+b.dataset.slot);showStartMenu();});
  const ex=el.querySelector('#slot-exp');ex.onclick=()=>{const raw=localStorage.getItem(SAVE_KEY);if(!raw){toast('Nothing in this slot to export.','r');return;}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([saveText(raw)],{type:'application/json'}));a.download=`syndicate-hq-slot${SAVE_SLOT+1}.json`;a.click();};
  el.querySelector('#slot-imp').onclick=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';
    inp.onchange=()=>{const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!(d&&d.v===3&&Array.isArray(d.fighters)))throw 0;
      if(readSlot(SAVE_SLOT)&&!confirm(`Overwrite the career in slot ${SAVE_SLOT+1}?`))return;localStorage.setItem(SAVE_KEY,r.result);showStartMenu();}catch(e){alert('That file is not a Syndicate HQ save.');}};r.readAsText(f);};inp.click();};
  el.querySelector('#slot-del').onclick=()=>{if(!readSlot(SAVE_SLOT))return;if(!confirm(`Delete the career in slot ${SAVE_SLOT+1}? This cannot be undone.`))return;try{localStorage.removeItem(SAVE_KEY);}catch(e){}showStartMenu();};
}
function continueGame(d){
  try{loadGame(d);}catch(e){
    console.error('Load failed',e);
    toast('⚠ Save file could not be loaded — starting a new career','r',6000);
    location.reload();return;
  }
  initCareers();initTV();initAcademy();initStory();initCareerMode();
  try{womenMigrate();}catch(e){console.error(e);}
  try{poolMigrate();}catch(e){console.error(e);}
  try{poolMigrate4();}catch(e){console.error(e);}
  try{fixDoubleBookings();}catch(e){console.error(e);}
  gameReady=true;
  updGoalBadge();updateSeasonBar();
  log(`Welcome back. Year ${getYear()}, Week ${getYearWeek()} — the gym is as you left it.`,'hot');
  renderAll();
  toast(`🥊 Career resumed — Year ${getYear()} · Week ${getYearWeek()}`,'t',4000);
}
document.getElementById('newgame-link').onclick=()=>{
  if(!confirm('Start a new career? Your current career will be wiped.'))return;
  gameReady=false;clearTimeout(saveTimer);
  try{localStorage.removeItem(SAVE_KEY);}catch(e){}
  location.reload();
};

function init(){
  buildWorld();if(pendingCareer&&pendingCareer.mode==='boxer')startBoxer(pendingCareer.boxer);else if(pendingCareer&&pendingCareer.mode==='promo')S.mode='promo';else if(!pendingCareer||pendingCareer.roster!=='none')buildStable();initBelts();initRival();initCareers();initTV();initAcademy();initStory();
  if(pendingCareer)S.career={...pendingCareer,startWeek:1,titles:0,defences:0,timeline:[],ended:false,bailout:false};
  initCareerMode();applyDifficultyStart();if(isPromo())prStart(pendingCareer.promo);genCard();genOffers();recalcSp();updGoalBadge();
  S.cashHistory=[S.cash];
  updateSeasonBar();
  if(!isBoxer()&&!isPromo())log('Welcome to Syndicate HQ. Build your stable. Win titles. Dominate boxing.','hot');
  if(lsGet('shq_guide','0')!=='1')setTimeout(()=>{try{openWelcome();}catch(e){}},900);
  if(inAmateurs()){const a=S.boxerAm;log(`${a.name}, ${a.age}, laces up as an amateur ${DIVS[a.dIdx].name.toLowerCase()}. Enter tournaments, win medals — and turn pro when you're ready (18 or older).`,'hot');log('Your first step: enter a Regional Championships from the Overview page. Press SPACE to advance.','blue');}
  else if(isPromo()){const P=prState();log(S.myF.length?`🏟 ${P.name} is open for business: ${S.myF.length} fighters signed, ${P.abbr} ${P.next.num} in Week ${P.next.wk}. Build the card on the Event page.`:`🏟 ${P.name} is open for business — with an empty roster. ${P.abbr} ${P.next.num} is in Week ${P.next.wk}: sign fighters in Business → Contracts & free agents, then build the card on the Event page.`,'hot');log('Sign better fighters as your legitimacy grows. Press SPACE to advance.','blue');}
  else if(isBoxer()){const f=meF(),t=seasonT()[0];log(`${f.name} turns pro: a 20-year-old ${DIVS[f.dIdx].name.toLowerCase()} with everything to prove. Take an offer, set your camp, and fight every round yourself.`,'hot');
    log(`Year 1 target: ${t.wins} wins · ${money(t.cash)} in the bank · Rep ${t.rep}. Press SPACE to begin.`,'blue');}
  else{log('⚔ IRON SYNDICATE has entered the sport — your rival grows stronger each year.','red');
  log('Year 1 target: 3 wins · $30k cash · Rep 15 · Survive. Press SPACE to begin.','blue');}
  gameReady=true;
  renderAll();
  saveGame();
  toast(`Welcome to ${S.career?S.career.gym:'Syndicate HQ'} 🥊 — ${DIFF().name} difficulty${S.career&&S.career.years?`, ${S.career.years} seasons`:''}.`,'t',5000);
}

try{const sp=+lsGet('shq_spd',1800);if(SPEEDS.some(x=>x[0]===sp))applySpeed(sp);}catch(e){}
splash();
