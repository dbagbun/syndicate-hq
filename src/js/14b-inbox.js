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
    if(dc.type==='retire')items.push({type:'urg',icon:'💭',title:`${f.name} WANTS TO TALK ABOUT RETIREMENT`,desc:`Age ${f.age} · ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}${f.titlesWon?` · ${f.titlesWon}× world champion`:''} · rating ${f.rating} (peak ${f.peakRating||f.rating}) · punishment ${Math.round(f.wear||0)}/100. Decide by ${wkTxt(dc.exp)}.`,
      btns:[{l:'🏛️ RETIRE WITH HONOURS',c:'g',fn:()=>{decide(dc,'retire');chkGoals();}},{l:'🥊 ONE MORE RUN',c:'r',fn:()=>decide(dc,'continue')}]});
    else{const cost=surgeryCost(dc);items.push({type:'urg',icon:'🏥',title:`${f.name}: ${(f.injury?.name||'INJURY').toUpperCase()} — YOUR CALL`,desc:dc.type==='retina'?`A detached retina can end a career. Surgery (${money(cost)}) shortens the layoff and repairs the eye — or retire him now. No answer by ${wkTxt(dc.exp)} means he fights on untreated.`:`Surgery (${money(cost)}) cuts the layoff by a third (12% risk of complications). Natural rehab is free but slower, with a 25% chance of a lasting effect. Decide by ${wkTxt(dc.exp)}.`,
      btns:dc.type==='retina'?[{l:`SURGERY ${money(cost)}`,c:'g',fn:()=>decide(dc,'surgery')},{l:'RETIRE HIM',c:'r',fn:()=>{decide(dc,'retire');chkGoals();}}]:[{l:`SURGERY ${money(cost)}`,c:'g',fn:()=>decide(dc,'surgery')},{l:'NATURAL REHAB',c:'b',fn:()=>decide(dc,'rehab')}]});}
  });
  S.poach.forEach(p=>{const f=fById(p.fid);if(!f||!f.myFighter)return;
    items.push({type:'urg',icon:'🦈',title:`${p.by.toUpperCase()} WANT ${f.name.toUpperCase()}`,desc:`${money(p.bonus)} up front · ${pct(p.cut)} cut · $${p.wage}/wk. Answer by ${wkTxt(p.exp)}.`,
      btns:[{l:'BEAT THE OFFER',c:'g',fn:()=>openDeal(f,'resign')},{l:'LET HIM GO',c:'r',fn:()=>resolvePoach(p)}]});});
  S.myF.filter(f=>f.contract&&f.contract.fightsRemaining===0).forEach(f=>{
    items.push({type:'urg',icon:'📋',title:`CONTRACT EXPIRED — ${f.name}`,desc:f.leavingTo?`He's agreed to join ${f.leavingTo}. Beat their offer or he's gone.`:`He walks as a free agent on ${wkTxt((f.contract.expiredWeek||S.week)+6)} unless you agree a new deal.`,btns:isPromo()?[{l:`✍️ RE-SIGN ${money(Math.round(prAsk(f).purse*(f.prRaid?f.prRaid.mult:1)/100)*100)}/FIGHT (${money(prResignCost(f))} NOW)`,c:'g',fn:()=>prResign(f)},{l:'LET HIM GO',c:'r',fn:()=>prRelease(f)}]:[{l:'✍️ NEGOTIATE',c:'g',fn:()=>openDeal(f,'resign')}]});});
  disputeInbox(items);commInbox(items);campInbox(items);trInbox(items);mediaInbox(items);lifeInbox(items);safetyInbox(items);mgrInbox(items);chemInbox(items);auctionInbox(items);gpInbox(items);amInbox(items);prInbox(items);staffInbox(items);bxInbox(items);bxStoryInbox(items);sstInbox(items);prsInbox(items);awInbox(items);bkInbox(items);sfInbox(items);coInbox(items);
  if(S.story)S.story.calls.forEach(c=>items.push({type:'urg',icon:'📞',title:`${callerName(c)} is on the line`,desc:c.text,btns:c.choices.map(x=>({l:x.l,c:'b',fn:()=>storyChoice(c.id,x.k)}))}));
  S.card.filter(c=>c.isMine&&c.fw&&!c.fw.done&&c.fightWeek>S.week).forEach(c=>{const{me,opp}=fwSides(c);
    items.push(c.fw.pullout?{type:'urg',icon:'🚨',title:`OPPONENT PULLED OUT — ${me.name}`,desc:`${opp.name} ${c.fw.pullout.reason}. Pick a replacement, postpone or cancel — or your matchmaker takes the safe option.`,btns:[{l:'🚨 DECIDE',c:'r',fn:()=>openFightWeek(c)}]}
      :{type:'wrn',icon:'📣',title:`FIGHT WEEK — ${me.name} vs ${opp.name}`,desc:`Press conference, face-off and weigh-in. Hype ${Math.round(c.fw.hype)}/100 — your choices move the audience.`,btns:[{l:'📣 OPEN FIGHT WEEK',c:'o',fn:()=>openFightWeek(c)}]});});
  S.offers.filter(o=>o.short).forEach(o=>items.push({type:'wrn',icon:'⚡',title:`SHORT-NOTICE OFFER — ${o.fighter.name} vs #${o.opp.rank} ${o.opp.name}`,desc:`Fight next week for ${money(o.purse)}. No camp. Answer this week.`,act:'offers'}));
  if(S.academy&&S.academy.level){const A=S.academy;
    A.calls.forEach(c=>{const a=A.squad.find(x=>x.id===c.id);if(!a)return;
      items.push(c.type==='poach'?{type:'urg',icon:'🦈',title:`${c.by.toUpperCase()} WANT YOUR AMATEUR ${a.name.toUpperCase()}`,desc:`Turn him pro now, pay a ${money(c.loyalty)} loyalty bonus, or lose him. Decide by ${wkTxt(c.exp)}.`,act:'academy'}
        :{type:'wrn',icon:'🎓',title:`${a.name} WANTS TO TURN PRO`,desc:`He's ${a.age}. Decide by ${wkTxt(c.exp)}.`,act:'academy'});});
    if(A.trials.length)items.push({type:'inf',icon:'🥊',title:`${A.trials.length} TRIALISTS AT THE ACADEMY`,desc:`Scout reports waiting — decide by ${wkTxt(A.trials[0].exp)}.`,act:'academy'});
    amEventsBetween(S.week+1,S.week+3).forEach(ev=>{const n=(A.entries[ev.key]||[]).length,elig=A.squad.filter(a=>!amEligible(a,ev)).length;
      if(n||elig)items.push({type:'inf',icon:ev.tier==='olympics'?'🏅':'🥊',title:`${ev.name.toUpperCase()} — ${wkTxt(ev.wk).toUpperCase()}`,desc:n?`${n} of your amateurs entered.`:`${elig} of your amateurs eligible — enter them from the Academy tab.`,act:'academy'});});}
  if(S.tv){const d=S.tv.deal;
    if(d){const owed=d.fights-d.delivered,left=d.end-S.week;if(owed>0&&left<owed*7)items.push({type:'urg',icon:'📺',title:`${netById(d.net).name.toUpperCase()} DEAL BEHIND SCHEDULE`,desc:`${owed} fight${owed>1?'s':''} still owed in ${left} weeks — ${money(d.penalty)} clawed back for each one you miss.`,act:'tv'});}
    if(!d&&S.tv.offers.length)items.push({type:'wrn',icon:'📺',title:`${S.tv.offers.length} TV DEAL OFFER${S.tv.offers.length>1?'S':''} ON THE TABLE`,desc:S.tv.offers.map(o=>`${netById(o.net).name}: ${o.fights} fights × ${money(o.fee)}`).join(' · '),act:'tv'});}
  if(!isBoxer()&&!isPromo()&&!S.myF.length)items.push({type:'urg',icon:'🥊',title:'YOUR GYM HAS NO FIGHTERS',desc:'No fighters, no fights, no money. Sign a free agent or two — cheap ones ask a few thousand up front — or scout a prospect.',btns:[{l:'FIND FIGHTERS',c:'g',fn:()=>setTab('market')},{l:'SCOUT ($1,000)',c:'b',fn:()=>document.getElementById('scout-btn').click()}]});
  S.myF.filter(f=>f.injury).forEach(f=>items.push({type:'inf',icon:'🏥',title:`${f.name} — ${f.injury.name}`,desc:`Back around ${wkTxt(f.injury.until)}.`,act:null}));
  S.orders.filter(o=>o.status==='negotiating'&&orderPlayerSide(o)).forEach(o=>{
    const A=fById(o.aId),B=fById(o.bId);if(!A||!B)return;
    items.push({type:'urg',icon:'📜',title:`${ORGS[o.oi]} ${ORDER_LABEL[o.type]} — ${A.name} vs ${B.name}`,desc:`Sign, bid or negotiate by ${wkTxt(o.negUntil)} — otherwise it goes to a purse bid without you.`,act:'offers'});
  });
  S.offers.filter(o=>o.isRematch).forEach(o=>{
    items.push({type:o.forced?'urg':'wrn',icon:'🔁',title:o.forced?`REMATCH CLAUSE — ${o.opp.name} wants ${o.fighter.name} again`:`REMATCH AVAILABLE — ${o.fighter.name} vs ${o.opp.name}`,desc:o.forced?`Accept or buy him out by ${wkTxt(o.exp)} — or the fight is signed automatically.`:`Run it back for the title — expires ${wkTxt(o.exp)}.`,act:'offers'});
  });
  S.card.filter(f=>f.isMine&&f.fightWeek>S.week&&f.fightWeek<=S.week+2).forEach(f=>{
    const myF=f.fa.myFighter?f.fa:f.fb;const wo=f.fightWeek-S.week;
    items.push({type:'wrn',icon:'⏰',title:`FIGHT IN ${wo}WK — ${myF.name}`,desc:`vs ${(f.fa===myF?f.fb:f.fa).name}${!myF.campFocus?' · ⚠ No camp focus set — visit profile!':` · Camp: ${myF.campFocus.toUpperCase()}`}`,act:'card'});
  });
  if(!isPromo())S.myF.filter(f=>!f.bookedOnCard&&f.coolUntil<=S.week&&f.weightCamp<=S.week&&!activeOrderFor(f.id)).forEach(f=>{
    const ho=S.offers.find(o=>o.fighter===f);
    items.push({type:'inf',icon:'👊',title:`${f.name} IS AVAILABLE`,desc:ho?`Offer waiting — Fight ${wkTxt(ho.fw)}`:'No offer yet. Check Offers or Promote Event.',act:'offers'});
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
    if(!myF.campFocus)items.push({type:'inf',icon:'🏋️',title:`SET CAMP FOCUS — ${myF.name}`,desc:`Fight ${wkTxt(f.fightWeek)} (${f.fightWeek-S.week}wks). No focus set — visit profile!`,act:null});
  });
  goalList().filter(g=>!S.goals.has(g.id)).forEach(g=>{
    const p=g.pg(S);if(p.m>1&&p.c===p.m-1)items.push({type:'gd',icon:g.icon,title:`ALMOST: ${g.name}`,desc:`${p.c}/${p.m} — one step from +$${g.rw.$.toLocaleString()} +${g.rw.r}Rep`,act:'goals'});
  });
  return items;
}

function renderInbox(el){
  document.getElementById('bcast-txt').textContent=`MANAGER INBOX — ${wkTxt(S.week).toUpperCase()}`;
  const items=buildInbox();updInboxBadge(items.length);
  if(!items.length){el.innerHTML='<div class="empty">✓ All clear — no alerts this week.<br>Advance the week to continue.</div>';return;}
  // the whole item decides he or she: the name is often only in the heading
  const she=items.map(it=>aboutWoman(`${it.title} ${it.desc}`)),g=(i,t)=>she[i]?sheify(t):t;
  el.innerHTML=`<div class="snote">${items.length} item${items.length!==1?'s':''} need your attention.</div>`
    +items.map((item,ii)=>`<div class="ib ${item.type}">
      <div class="ib-icon">${item.icon}</div>
      <div class="ib-body">
        <div class="ib-title">${g(ii,item.title)}</div>
        <div class="ib-desc">${g(ii,item.desc)}</div>
        ${item.btns?`<div class="ib-acts">${item.btns.map((b,j)=>`<button class="btn ${b.c||'b'}" data-ib="${ii}:${j}">${g(ii,b.l)}</button>`).join('')}</div>`:item.act?`<div class="ib-acts"><button class="btn ${item.type==='urg'?'r':item.type==='gd'?'g':'b'}" data-go="${item.act}">GO TO ${item.act.toUpperCase()}</button></div>`:''}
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
  document.getElementById('wsum-title').textContent=`${wkTxt(S.week).toUpperCase()} — BRIEFING`;
  const urg=items.filter(x=>x.type==='urg'),wrn=items.filter(x=>x.type==='wrn');
  const inf=items.filter(x=>x.type==='inf'),gd=items.filter(x=>x.type==='gd');
  const sec=(title,color,arr)=>arr.length?`<div class="wsec"><div class="wsec-title" style="color:${color}">${title}</div>${arr.map(i=>gtx(`<div class="witem"><b>${i.icon}</b> ${i.title}<br><span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${i.desc}</span></div>`)).join('')}</div>`:'';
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

