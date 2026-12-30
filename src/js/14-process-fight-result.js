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
  S.totalFights++;if(isKO(method))S.totalKOs++;   // a TKO is a knockout on the record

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
    av.style.cssText='width:56px;height:56px;border-radius:50%;overflow:hidden;flex-shrink:0;border:2px solid rgba(0,0,0,.3);';
    av.innerHTML=genAvatar(f);mhdr.insertBefore(av,mhdr.firstChild);
  } else if(mhdr){const av=mhdr.querySelector('.mhdr-avatar');if(av)av.innerHTML=genAvatar(f);}
  const fem=h=>isFem(f)?sheify(h):h,$p=id=>document.getElementById(id);
  document.getElementById('prof-name').insertAdjacentHTML('beforeend',fem(`<small>${DIVS[f.dIdx].name} · ${f.rank?'#'+f.rank:'unranked'} · ${f.myFighter?'Syndicate HQ':f.stable||'Free agent'}</small>`));
  const fact=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`,p=persona(f),bare=s=>s.replace(/^\s*\|\s*/,'');
  $p('prof-meta').innerHTML=fem(
    (belts.length?`<div class="pf-champ">${belts.map(b=>`<span class="fc-belt">${b.org}</span>`).join(' ')} CHAMPION${isLineal(f)?` <span class="fc-belt" style="background:#5a3d00">👑 LINEAL</span>`:''}</div>`:isLineal(f)?`<div class="pf-champ"><span class="fc-belt" style="background:#5a3d00">👑 LINEAL</span></div>`:'')+beltRowHTML(belts.map(b=>b.org),'on-prof')+
    `<div class="pf-h">Profile</div><div class="pf-grid">`+
    fact('Nationality',`${nbf(f.nat)} ${f.nat.name}`)+fact('Home town',hometown(f).city)+fact('Age',f.age)+fact('Nickname',`"${f.nick||'The Fighter'}"`)+
    fact('Weight',`${DIVS[f.dIdx].name} <span class="wt-tag">(${weightTag(f)})</span>`)+fact('Style',STYLES[f.styleKey||'BOXER_P'].name)+fact('Stance',stanceName(f))+
    fact('Rating',fogOf(f)?rtgTxt(f)+' (estimate)':`${f.rating}${f.peakRating>f.rating?` · peak ${f.peakRating}`:''}`)+fact('Rank',`#${f.rank||'—'}${gpProfileLine(f)}`)+
    (f.hr?fact('Home / away',`${f.hr.hw}-${f.hr.hl} · ${f.hr.aw}-${f.hr.al}`):'')+
    fact('Manager',mgrLine(f)+(f.optOwed?` <span style="color:var(--orange)">· ⚖ ${f.optOwed.by} hold ${f.optOwed.left} option${f.optOwed.left>1?'s':''}</span>`:''))+
    (licLine(f)?fact('Licence',bare(licLine(f))):'')+(trLine(f)?fact('Corner',bare(trLine(f))):'')+
    fact('Public',`📱 ${fmtK(followers(f))} · ${p.k==='neutral'?'':p.icon+' '}${p.name}`)+`</div>`+
    `<div class="pf-h">World rankings</div><div class="pf-ranks">${orgRanksLine(f)}</div><div class="pf-clock">🕰 ${ageLine(f)}</div>`+
    `<div class="star-bar-wrap" style="margin-top:8px">
      <span class="star-label">STAR POWER ${Math.round(f.starPower||0)}/100</span>
      <div class="star-bar-bg"><div class="star-bar-fill" style="width:${f.starPower||0}%"></div></div>
      <span style="font-size:calc(12px * var(--fs,1));color:var(--gold-dim)">${getStarLabel(f.starPower||0)}</span>
    </div>`+
    (f.trait?`<div class="pf-trait">${traitBadge(f)} ${f.trait.desc}</div>`:'')+
    (f.tempFatigue?`<div class="weight-warn">⚠ Fighter is carrying fatigue from last bout — higher injury risk</div>`:'')+orderLine(f));
  {const b=bioOf(f);if(b)$p('prof-meta').insertAdjacentHTML('beforeend',`<div class="fbio">${b}</div>`);}
  $p('prof-scout').innerHTML=fem(pfKnowHTML(f)+pfScoutHTML(f));
  {const sc=$p('prof-scout').querySelector('[data-scout]');if(sc)sc.onclick=()=>{if(payScout(f)){renderAll();showProfile(f);}};}
  const st=document.getElementById('prof-status');
  if(f.injury)st.innerHTML=`<span style="color:var(--red)">🏥 ${f.injury.name}: ${Math.max(0,f.injury.until-S.week)}wk</span>`;
  else if(wc>0)st.innerHTML=`<span style="color:var(--orange)">⚖️ Weight camp: ${wc}wk</span>`;
  else if(f.bookedOnCard)st.innerHTML=`<span style="color:var(--blue)">📅 Fight scheduled</span>`;
  else if(wl>0)st.innerHTML=`<span style="color:var(--red)">⏳ Rest: ${wl}wk${wl!==1?'s':''}</span>`;
  else st.innerHTML=`<span style="color:var(--green)">✓ Available</span>`;
  document.getElementById('prof-rec').textContent=`${recTxt(f)}${(f.streak||0)>=2?`  🔥${f.streak}`:''}`;
  $p('prof-form').innerHTML=pfForm(f);
  $p('prof-attrs').innerHTML=fem(pfKnowHTML(f)+pfCoreHTML(f)+tbCardHTML(f));
  {const sc=$p('prof-attrs').querySelector('[data-scout]');if(sc)sc.onclick=()=>{if(payScout(f)){renderAll();showProfile(f);}};}
  $p('prof-career').innerHTML=fem(careerHTML(f));
  $p('prof-hist').innerHTML=fem(pfRecordHTML(f));
  $p('prof-hist').querySelectorAll('[data-pf]').forEach(a=>{a.onclick=()=>{const o=fById(+a.dataset.pf);if(o)showProfile(o);};});
  $p('prof-hist').querySelectorAll('[data-rep]').forEach(b=>{b.onclick=()=>openReport(+b.dataset.rep);});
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
    const cap=devCap(f),capped=f.rating>=cap,me=f.boxer&&isBoxer(),spare=pts?` ${pts} spare point${pts>1?'s are':' is'} saved.`:'';
    const why=f.rating>=potOf(f)?`${me?'You\'ve reached your':`${f.name} has reached their`} ceiling. From here it's about experience, ring IQ and picking the right fights.${spare} Spare points can go into ring skills below.`
      :`As good as ${me?'you':f.name} can be at ${f.age} (${cap}). There's more to come with maturity, up to around ${bodyClock(f)}: every fighter gets there at their own pace.${spare} Up to ${TP_BANK} are stored meanwhile, and ring skills can be worked on now.`;
    campEl.innerHTML=`<div class="msec"><div class="msec-title">TRAINING — ${pts}pt available · ceiling ${potOf(f)}</div>${capped?`<div style="font-size:calc(12px * var(--fs,1));color:var(--gold);margin-bottom:6px">${why}</div>`:''}
      <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:6px">Cost: 1pt (≤70) · 2pt (≤85) · 3pt (86+)</div>
      ${[['POWER',f.power,'#dd4400'],['SPEED',f.speed,'#0088bb'],['CHIN',f.chin,'#8844cc']].map(([k,v,c])=>`
        <div class="trow"><div class="tlbl">${k} <b>${v}</b></div>
        <div class="tbg"><div class="tfill" style="width:${v}%;background:${c}"></div></div>
        <button class="tbtn" data-attr="${k.toLowerCase()}" ${pts<(v>=85?3:v>=70?2:1)||capped?'disabled':''}>+1</button></div>`).join('')}
      ${skillTrainHTML(f)}
      <div style="margin-top:8px"><div style="font-size:calc(13px * var(--fs,1));color:var(--gold);font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;letter-spacing:1px;margin-bottom:4px">FIGHT CAMP FOCUS</div>
        ${['power','speed','conditioning'].map(fc=>`<button class="cbtn ${f.campFocus===fc?'sel':''}" data-camp="${fc}">${fc.toUpperCase()}</button>`).join('')}
        <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-top:3px">Power +12% · Speed +8% · Conditioning +10% stamina</div>
      </div>
      <div style="margin-top:10px"><button class="btn b" id="wmbtn-${f.id}" style="width:100%">⚖️ CHANGE DIVISION</button></div>
      ${isPromo()?'':planHTML(f)}
    </div>`;
    campEl.querySelectorAll('[data-attr]').forEach(b=>{b.onclick=()=>{spendTP(f,b.dataset.attr);showProfile(f);};});
    campEl.querySelectorAll('[data-skill]').forEach(b=>{b.onclick=()=>{spendSkill(f,b.dataset.skill);showProfile(f);};});
    campEl.querySelectorAll('[data-camp]').forEach(b=>{b.onclick=()=>{f.campFocus=f.campFocus===b.dataset.camp?null:b.dataset.camp;showProfile(f);};});
    planWire(campEl,f);
    const wmb=document.getElementById(`wmbtn-${f.id}`);
    if(wmb)wmb.onclick=()=>{document.getElementById('prof-bg').classList.remove('on');openWM(f);};
  } else campEl.innerHTML='';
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
  addBtn('','⚖ COMPARE',()=>{closeP();openFind(f);});
  pfTabs(f);
  document.getElementById('prof-bg').classList.add('on');
}
document.getElementById('prof-close').onclick=()=>document.getElementById('prof-bg').classList.remove('on');
document.getElementById('prof-bg').onclick=e=>{if(e.target===document.getElementById('prof-bg'))document.getElementById('prof-bg').classList.remove('on');};

