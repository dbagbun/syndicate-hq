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
    return `<div class="fc has-pt ${belts.length?'ch':m<35?'lm':inCamp?'ic':''}" data-id="${f.id}">
      <div class="fc-pt">${genAvatar(f)}</div>
      <div class="fc-top"><span class="fc-name">${nbf(f.nat)} ${f.name}${f.homegrown?' 🎓':''} ${bltBadge}</span><span class="fc-rank">#${f.rank}</span></div>
      <div class="fc-nick">"${f.nick||''}" ${f.trait?`<span class="trait-badge ${f.trait.cls}">${f.trait.name}</span>`:''} ${phaseBadge(f)} <span style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)">${f.age}y</span></div>
      <div class="fc-r2"><span class="fc-meta">${DIVS[f.dIdx].abbr}${tp>0?` · <span style="color:var(--blue)">${tp}pt</span>`:''}</span><span class="fc-rec">${f.wins}W-${f.losses}L${f.draws?'-'+f.draws+'D':''}${(f.streak||0)>=2?` 🔥${f.streak}`:''}</span></div>
      <div class="fc-st ${sc}">${st}</div>${orderLine(f)}
      ${f.contract&&f.contract.promo?`<div style="font-size:calc(11.5px * var(--fs,1));color:${f.contract.fightsRemaining===0?'var(--red)':f.contract.fightsRemaining===1?'var(--gold)':'var(--blue)'};margin-top:2px">📋 ${f.contract.fightsRemaining===0?'EXPIRED — re-sign him':`${f.contract.fightsRemaining} fight${f.contract.fightsRemaining>1?'s':''} left · ${money(f.contract.purse)}/fight`}${prBelt(f.dIdx)&&prBelt(f.dIdx).hId===f.id?' · 🏆 CHAMPION':''}</div>`:''}
      ${f.contract&&!f.contract.boxer&&!f.contract.promo?`<div style="font-size:calc(11.5px * var(--fs,1));color:${f.contract.fightsRemaining===0||f.leavingTo?'var(--red)':f.contract.fightsRemaining===1?'var(--gold)':'var(--blue)'};margin-top:2px">📋 ${f.contract.fightsRemaining===0?`EXPIRED — leaves ${wkShort((f.contract.expiredWeek||S.week)+6)}`:`${f.contract.fightsRemaining}/${f.contract.fightsTotal} fights · ${pct(cutOf(f))} cut`}${f.leavingTo?` · ➜ ${f.leavingTo}`:''}</div>`:''}
      ${f.injury?`<div style="font-size:calc(11.5px * var(--fs,1));color:var(--red);margin-top:1px">🏥 ${f.injury.name} — back ${wkShort(f.injury.until)}</div>`:''}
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
  document.getElementById('bcast-txt').textContent=`GYM STAFF — ${wkTxt(S.week).toUpperCase()}`;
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
  document.getElementById('bcast-txt').textContent=`${wkTxt(S.week).toUpperCase()} — FIGHT CARD`;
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
      let dateLabel=hFW?(ready?'★ FIGHT NIGHT':(wo===1?'FIGHT NEXT WEEK':`${wkTxt(fight.fightWeek).toUpperCase()} · IN ${wo} WEEKS`)):'UNSCHEDULED';
      let dateColor=ready?'var(--green)':wo<=2?'var(--gold)':'var(--dim)';
      html+=`<div class="fight-poster ${bill.title?'title-poster':''} ${fight.venue?'promoted':''}">
        <div class="poster-top">
          <span class="poster-badge ${bill.title?'title':fight.venue?'promo':'main'}">${bill.label||(fight.venue?`🎪 ${fight.venue.name}`:'MAIN EVENT')}</span>
          <span class="poster-date" style="color:${dateColor}">${dateLabel}</span>
        </div>
        ${chips?`<div style="padding:0 12px 4px">${chips}</div>`:''}
        ${beltRowHTML(stakeOrgs(fight),'on-poster')}
        <div class="poster-matchup">
          <div class="poster-fighter blue-corner">
            <div class="f-avatar" style="border-color:var(--blue)">${genAvatar(myF)}</div>
            <div class="poster-name blue-c">${myF.name}</div>
            <div class="poster-nick">"${myF.nick||'The Fighter'}"</div>
            <div class="poster-info">${nb(myF.nat)} · Age ${myF.age}<br/>${myF.wins}W-${myF.losses}L${myF.draws?'-'+myF.draws+'D':''} · Rank #${myF.rank}<br/>${STYLES[myF.styleKey||'BOXER_P'].name}</div>
          </div>
          <div class="poster-vs">VS</div>
          <div class="poster-fighter red-corner">
            <div class="f-avatar" style="border-color:var(--red)">${genAvatar(oppF)}</div>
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
          <button class="btn" data-pst="${i}" style="font-size:calc(13.5px * var(--fs,1));padding:5px 12px">🖼 POSTER</button>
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
  el.querySelectorAll('[data-pst]').forEach(b=>b.onclick=()=>{const f=S.card[+b.dataset.pst];if(f)openPoster(f);});
  el.querySelectorAll('[data-fwk]').forEach(b=>b.onclick=()=>{const f=S.card[+b.dataset.fwk];if(f)openFightWeek(f);});
  el.querySelectorAll('[data-campo]').forEach(b=>b.onclick=()=>{const f=S.card[+b.dataset.campo];if(f)openCamp(f);});
  el.querySelectorAll('[data-fi]').forEach(b=>{
    if(b.disabled)return;
    b.onclick=()=>{const fight=S.card[parseInt(b.dataset.fi)];if(!fight)return;{const m=fight.fa.myFighter?fight.fa:fight.fb,o=m===fight.fa?fight.fb:fight.fa;if(m.coolUntil>S.week||(m.drugBan||0)>S.week||(o.drugBan||0)>S.week||(o.medSusp||0)>S.week){pullFromFights((m.coolUntil>S.week||(m.drugBan||0)>S.week)?m:o,'not cleared to fight');if(S.card.includes(fight)){removeFromCard(fight);fight.fa.bookedOnCard=fight.fb.bookedOnCard=false;}toast('This fight can\'t go ahead — a fighter is suspended.','r',4000);renderAll();return;}}if(!(fight.fw&&fight.fw.done))finishFightWeek(fight);if(!S.card.includes(fight)||fight.fightWeek>S.week){renderAll();return;}runHUD(fight.fa,fight.fb,fight,result=>{processFight(fight,result);removeFromCard(fight);renderAll();});};
  });
}

let rankDivFilter='all',rankAll=false;
function renderRankings(el){
  document.getElementById('bcast-txt').textContent=`WORLD RANKINGS — ${wkTxt(S.week).toUpperCase()}`;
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
        <td class="rnum" data-sv="${i+1}">${i===0?'♛':i+1}</td>
        <td data-sv="${f.name}">
          ${nb(f.nat)} ${f.name}
          ${f.myFighter?'<span class="tag tag-my">MY</span>':''}
          ${f.apex&&!f.myFighter?'<span class="tag tag-apex">APEX</span>':''}
          ${fB.map(b=>`<span class="tag tag-ch">${b.org}</span>`).join('')}
          ${(f.streak||0)>=3?'🔥':''}
        </td>
        <td style="color:var(--purple);font-size:calc(12px * var(--fs,1))">${STYLES[f.styleKey||'BOXER_P'].name.split('-')[0]} ${stanceTag(f)}</td>
        <td style="font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</td>
        <td style="color:var(--gold);font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${rtgTxt(f)}</td>
        <td data-sv="${m??''}">${m!==null?`<div class="mb-bg"><div class="mb-fill" style="width:${m}%;background:${mCol(m)}"></div></div>`:''}</td>
        <td data-sv="${recent.length?wins-recent.filter(h=>h.r==='L').length:''}">${trendHtml}</td>
        <td style="font-size:calc(12px * var(--fs,1));color:${f.bookedOnCard?'var(--blue)':wl>0?'var(--red)':'var(--green)'}" data-sv="${f.bookedOnCard?999:wl}">${f.bookedOnCard?'BOOKED':wl>0?wl+'wk':''}</td>
      </tr>`;
    }).join('');
    return `<div class="div-hdr">${div.name} <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${div.prestige}× prestige · ${S.rankings[d].length} fighters</span> ${bB} <button class="btn" data-rall="1" style="float:right;padding:1px 8px;font-size:calc(11.5px * var(--fs,1))">${rankAll?'TOP 16':'SHOW ALL'}</button></div>
      <table class="srt rtable rk-table"><thead><tr><th>#</th><th>FIGHTER</th><th>STYLE</th><th>REC</th><th>RTG</th><th>MOR</th><th>FORM</th><th>STATUS</th></tr></thead><tbody>${rows}</tbody></table>`;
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
  document.getElementById('bcast-txt').textContent=`PROMOTER OFFERS — ${wkTxt(S.week).toUpperCase()}`;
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
          o.eligible?`<br/><span style="color:var(--blue)">📅 Fight date: ${wkTxt(o.fw)} · ${schedRounds(o.fighter,o.opp,{elim:o.elim})} rounds · ${wo}wk camp window</span>`:
          `<br/><span class="of-warn">⏳ ${o.fighter.name} ${o.wl>0?`needs ${o.wl} more wk${o.wl!==1?'s':''} rest`:`is in weight camp for ${o.wc} more wk${o.wc!==1?'s':''}`}</span>`}
        <br/><span style="font-size:calc(12px * var(--fs,1));color:${o.forced?'var(--red)':'var(--dim)'}">${o.forced?`Signed automatically on ${wkTxt(o.exp)} unless you buy him out`:`Offer expires: ${wkTxt(o.exp)}`}</span>
        <div id="neg-${i}"></div>
      </div>
      <div class="of-acts">
        ${acts}
        <div class="of-note">${o.eligible?wkTiny(o.fw):'camp first'}</div>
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
  document.getElementById('bcast-txt').textContent=`WORLD TITLE BELTS — ${wkTxt(S.week).toUpperCase()}`;
  let html=`<div class="snote">Four sanctioning bodies, four belts per division. The <b>WBA</b> picks its contender from its top 4, the <b>WBC</b> favours the biggest names, the <b>IBF</b> always orders its highest-ranked contender and the <b>WBO</b> its top 2. Champions must face a mandatory challenger every 30–40 weeks — or pay him to step aside, or vacate.</div>`;
  DIVS.forEach((div,d)=>{
    const ud=S.undisputed&&S.undisputed[d],uf=ud&&fById(ud);
    html+=`<div class="div-hdr">${div.name}${uf?`<span class="undisp-tag">👑 UNDISPUTED — ${uf.name}</span>`:''}</div><div class="belt-grid">`;
    S.belts[d].forEach((b,oi)=>{
      const o=orderOf(d,oi);let status='';
      if(o){const A=fById(o.aId),B=fById(o.bId),me=orderPlayerSide(o);
        status=`<div class="belt-status ${me?'me':''}">📜 ${ORDER_LABEL[o.type]}: ${A?A.name:'?'} v ${B?B.name:'?'} — ${o.status==='negotiating'?'deal by '+wkShort(o.negUntil):wkShort(o.fightWeek)}${o.status==='scheduled'&&o.promoter?' · '+o.promoter:''}</div>`;}
      if(!b){html+=`<div class="belt-card vacant"><div class="belt-art vacant">${beltSVG(ORGS[oi])}</div><div class="belt-org">${ORGS[oi]}</div><div class="belt-holder">VACANT</div>${status||'<div class="belt-status">Awaiting a sanctioned fight</div>'}</div>`;return;}
      const h=fById(b.hId),mine=h&&h.myFighter,mi=b.nextMand!=null?b.nextMand-S.week:null;
      html+=`<div class="belt-card ${mine?'mine':''}" data-bh="${b.hId}">
        <div class="belt-art">${beltSVG(b.org)}</div>
        <div class="belt-org">${b.org}</div>
        <div class="belt-holder">${h?nb(h.nat)+' '+h.name:b.hName}${mine?' <span class="tag tag-my">MY</span>':''}</div>
        <div class="belt-meta">${b.def} defence${b.def!==1?'s':''}${b.wonWeek?' · champ since '+wkTxt(b.wonWeek):''}${h&&h.coolUntil>S.week?` · <span style="color:var(--red)">out ${h.coolUntil-S.week}wk</span>`:''}</div>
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
  document.getElementById('bcast-txt').textContent=`MANAGER GOALS — ${wkTxt(S.week).toUpperCase()}`;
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
  document.getElementById('bcast-txt').textContent=`SPONSORSHIPS — ${wkTxt(S.week).toUpperCase()}`;
  const avail=getSponsors();
  let html=isBoxer()?bxMoneyHTML():`<div class="snote">Passive weekly income. Grow stable size and rep to unlock higher tiers.</div>`;
  if(S.sponsors.length){
    html+=`<div class="ptitle" style="margin-bottom:6px">ACTIVE — +$${S.sponsorInc.toLocaleString()}/wk</div>`;
    S.sponsors.forEach(s=>{html+=`<div class="sp-bar"><span class="sp-name">${s.name}</span><span class="sp-inc">+$${s.wk.toLocaleString()}/wk</span></div>`;});html+=`<br>`;
  }
  if(avail.length){
    html+=`<div class="ptitle" style="margin-bottom:6px">AVAILABLE</div>`;
    avail.forEach((s,i)=>{
      const fee=sponsorFee(s),ok=S.cash>=fee;
      html+=`<div class="offer"><div class="of-icon">💰</div>
        <div class="of-text"><strong>${s.name}</strong><br/>+$${s.wk.toLocaleString()}/wk passive income<br/>${isBoxer()?s.bx.need:`Requires: ${s.mF} fighters | Rep ${s.mR}+`}${fee?`<br/>Fee: $${fee.toLocaleString()}`:''}
        </div>
        <div class="of-acts"><button class="btn ${ok?'g':'r'}" data-si="${i}" ${!ok?'disabled':''}>SIGN</button></div>
      </div>`;
    });
  }
  if(isBoxer())html+=bxSponsorGoalsHTML();
  else if(!S.sponsors.length&&!avail.length)html+=`<div class="empty">No sponsors available yet.<br>Build stable and reputation.</div>`;
  el.innerHTML=html;
  el.querySelectorAll('[data-si]').forEach(b=>{
    if(b.disabled)return;
    b.onclick=()=>{
      const s=getSponsors()[parseInt(b.dataset.si)];if(!s||S.cash<sponsorFee(s))return;
      if(sponsorFee(s))ledger(`Signed: ${s.name}`,-sponsorFee(s));
      S.sponsors.push(s);recalcSp();
      toast(`✓ Sponsor: ${s.name} +$${s.wk.toLocaleString()}/wk`,'g',4000);
      log(`Sponsor signed: ${s.name} — +$${s.wk.toLocaleString()}/wk`,'green');
      chkGoals();renderAll();
    };
  });
}

function renderGym(el){
  document.getElementById('bcast-txt').textContent=`GYM & REPUTATION — ${wkTxt(S.week).toUpperCase()}`;
  const tier=getRepTier();const next=REP_MS.find(m=>S.rep<m.rep);
  const winRate=S.totalFights>0?Math.round((S.totalWins/S.totalFights)*100):0;
  const netPerWeek=weekIn()-weekOut();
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
      <span>${S.cashHistory&&S.cashHistory.length?wkTiny(S.week-S.cashHistory.length+1):''}</span>
      <span style="color:${weeksLeft<8?'var(--red)':weeksLeft<16?'var(--gold)':'var(--dim)'}">
        ${netPerWeek<0?`⚠ ${weeksLeft} weeks of runway`:'Positive cash flow'}
      </span>
      <span>${wkTiny(S.week)}</span>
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
      ['Weekly Income',`$${weekIn().toLocaleString()}`],
      ['Weekly Overhead',`$${weekOut().toLocaleString()}`],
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
      Trainers: <b style="color:var(--text)">$${trainerFees().toLocaleString()}/wk</b> &nbsp;|&nbsp;
      Total going out: <b style="color:var(--text)">$${weekOut().toLocaleString()}/wk</b> &nbsp;|&nbsp;
      Coming in: <b style="color:var(--green)">+$${weekIn().toLocaleString()}/wk</b> &nbsp;|&nbsp;
      Net: <b style="color:${netPerWeek>=0?'var(--green)':'var(--red)'}">${netPerWeek>=0?'+':'-'}$${Math.abs(netPerWeek).toLocaleString()}/wk</b>
    </span>
  </div>`;
  html+=`<div class="ptitle" style="margin-top:12px;margin-bottom:7px">🏛️ SYNDICATE HALL OF LEGENDS</div>`+((S.legends||[]).length?S.legends.map(l=>`<div class="legend"><div style="font-size:22px">🏛️</div><div style="flex:1"><b>${flag(l.nat)} ${l.name}</b> <span style="color:var(--dim)">"${l.nick}"</span><br><span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${l.div} · retired ${wkShort(l.wk)} at ${l.age||'?'} · peak rating ${l.peak} · earned ${money(l.earn)}</span></div><div style="text-align:right;font-family:'Share Tech Mono',monospace">${l.w}-${l.l}${l.titles?`<br><span style="color:var(--gold)">${l.titles}× champ</span>`:''}</div></div>`).join(''):'<div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">No legends yet. Fighters you retire with honours are remembered here.</div>');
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
  document.getElementById('news-list').innerHTML=items.slice(0,35).map(n=>`<div class="ni ${n.type}"><span class="ni-d">${wkTiny(n.week)}</span> ${n.msg}</div>`).join('')||'<div class="ni">No news yet.</div>';
}

function renderFin(){
  document.getElementById('fin-log').innerHTML=S.finLog.slice(0,15).map(e=>`<div class="fe ${e.amt>=0?'e':'s'}">${e.amt>=0?'+':'-'}$${Math.abs(e.amt).toLocaleString()} ${e.msg}</div>`).join('');
  const net=weekIn()-weekOut();
  document.getElementById('net-d').textContent=`${net>=0?'+':'-'}$${Math.abs(net).toLocaleString()}/wk`;
  document.getElementById('net-d').className='sv'+(net<0?' d':net===0?' w':'');
  document.getElementById('wages-d').textContent=`$${wages().toLocaleString()}/wk`;
  document.getElementById('cash-d').textContent=`$${S.cash.toLocaleString()}`;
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

