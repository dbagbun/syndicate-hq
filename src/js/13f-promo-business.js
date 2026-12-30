// ═══════════════════════════════════════════════
// PROMOTION BUSINESS — rival leagues that counter-program and raid your roster,
// bidding wars, sanctioning-body politics, fighters with demands, the TV
// partner, the event calendar and things to spend the money on.
// State lives in S.pr (rivals, tvd, inv, bodies) and on fighters (prDem, prHold, prRaid, prPush, prLow).
// ═══════════════════════════════════════════════

// ── Rival promotions: three leagues run by the rival promoters
const prAbbrOf=n=>n.replace(/[^A-Za-z ]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').toUpperCase().slice(0,4);
function prRivals(){
  const P=prState();
  if(!P.rivals){
    P.rivals=RIVALS.slice().sort(()=>Math.random()-.5).slice(0,3).map(n=>({n,abbr:prAbbrOf(n),legit:16+rnd(20),seq:8+rnd(40),wk:S.week+2+rnd(5),last:null,grudge:0}));
    P.rivals.forEach(r=>{if(P.next&&r.wk===P.next.wk)r.wk++;});   // nobody counter-programmes a promotion they've never heard of
  }
  return P.rivals;
}
const prRivalRoster=r=>S.fighters.filter(f=>f.stable===r.n&&!f.retired);
// what a rival's own cards are worth — legitimacy drifts towards it
function prRivalQ(r){
  const R=prRivalRoster(r).sort((a,b)=>a.rank-b.rank).slice(0,8);if(!R.length)return 10;
  return Math.min(90,R.reduce((t,f)=>t+prRq(f)*.7+(f.starPower||0)*.3,0)/R.length+R.filter(f=>f.rank<=10).length*2);
}
// a rival show in the same week takes a slice of your crowd and TV audience
function prClash(wk){return prRivals().filter(r=>r.wk===wk).sort((a,b)=>b.legit-a.legit)[0]||null;}
const prClashCut=r=>r?Math.min(.25,.05+r.legit/400):0;
function prRivalTick(evts){
  const P=prState(),ev=P.next;
  prRivals().forEach(r=>{
    if(S.week<r.wk)return;
    r.seq++;
    const R=prRivalRoster(r).filter(f=>!f.injury).sort((a,b)=>a.rank-b.rank);
    const A=R[0],B=R.find(f=>f!==A&&f.dIdx===(A&&A.dIdx))||R[1];
    r.last={num:r.seq,wk:S.week,main:A&&B?`${A.name} v ${B.name}`:''};
    r.legit=Math.max(5,Math.min(95,r.legit+(prRivalQ(r)-r.legit)*.08));
    if(A&&B&&(r.legit>=P.legit-10||A.rank<=10))log(`📺 ${r.abbr} ${r.seq} (${r.n}): ${A.name} vs ${B.name} tops the bill.`,'world');
    // the next show — and when you're the bigger draw, they go head to head with you
    let nx=S.week+4+rnd(3);
    if(ev&&ev.wk>S.week&&Math.abs(ev.wk-nx)<=2&&P.legit>=r.legit-5&&!prsTruce(r)&&Math.random()<.3+r.grudge*.1){
      nx=ev.wk;r.clashWk=S.week;log(`⚔ ${r.n} schedule ${r.abbr} ${r.seq+1} on the same night as ${P.abbr} ${ev.num} (${wkTxt(ev.wk)}).`,'red');
      if(evts)evts.push(`⚔ ${r.abbr} counter-programme ${P.abbr} ${ev.num}`);
    } else if(ev&&nx===ev.wk)nx++;   // otherwise they keep out of your way
    r.wk=nx;
  });
}

// ── Bidding: a free agent with a rival bid on the table costs more
function prSignCost(f,over){
  const a=prAsk(f),inv=prInv(),A=auctionOf(f);
  let bonus=a.bonus*(over?1.5:1);
  if(f.age<=24&&inv.scout)bonus*=1-.1*inv.scout; // your scouts found him first
  if(A&&A.top)bonus=Math.max(bonus,A.top.bonus*1.15);
  return Math.round(bonus/500)*500+releaseFee(f);
}
function prBidNote(f){const A=auctionOf(f);return A&&A.top?`🔨 ${A.top.by} bid ${money(A.top.bonus)} · closes ${wkShort(A.closes)}`:A?`🔨 bidding open · closes ${wkShort(A.closes)}`:'';}

// ── Raids: rivals go after your fighters as their deals run down
function prRaidTick(evts){
  const P=prState(),rv=prRivals();
  S.myF.forEach(f=>{
    const c=f.contract;if(!c||!c.promo)return;
    if(f.prRaid&&c.fightsRemaining===0&&!f.leavingTo&&S.week>=(c.expiredWeek||S.week)+2){
      f.leavingTo=f.prRaid.by;log(`🦈 ${f.name} agrees terms with ${f.prRaid.by}. Match their offer this week or he's gone.`,'red');return;}
    if(f.prRaid||c.fightsRemaining>1||(f.prsLoyal||0)>S.week)return;
    const ch=Object.values(P.belts).some(b=>b&&b.hId===f.id);
    if(!(f.rank<=40||(f.starPower||0)>=30))return;   // they only want fighters the world rates
    if(Math.random()>(ch?.2:.1))return;
    const pool=rv.filter(r=>!prsTruce(r)).sort((a,b)=>(b.legit+b.grudge*8)-(a.legit+a.grudge*8));
    if(!pool.length)return;
    const r=pool[Math.random()<.7?0:rnd(pool.length)];
    f.prRaid={by:r.n,wk:S.week,mult:Math.round((1.15+Math.random()*.25+(ch?.1:0))*100)/100};
    adjM(f,-3);
    log(`🦈 ${r.n} are talking to ${f.name}${ch?` — your ${DIVS[f.dIdx].name} champion`:''}. Re-signing him will cost ${Math.round((f.prRaid.mult-1)*100)}% more.`,'red');
    if(evts)evts.push(`🦈 ${r.abbr} chase ${f.name}`);
  });
}

// ── Sanctioning bodies: they hate losing champions, and they sell recognition
function prBodies(){const P=prState();if(!P.bodies)P.bodies={rel:Object.fromEntries(ORGS.map(o=>[o,0])),deal:null,offer:null};return P.bodies;}
function prBodyStrip(org){const B=prBodies();B.rel[org]=(B.rel[org]||0)-15;
  if(B.rel[org]<=-25)log(`🏛 The ${org} condemn ${prState().name} and tell their champions not to take your calls.`,'red');}
const prBodyCold=org=>(prBodies().rel[org]||0)<=-25&&!(prBodies().deal&&prBodies().deal.org===org);
const prRecog=()=>{const d=prBodies().deal;return !!d&&d.until>S.week;};
function prBodyTick(){
  const P=prState(),B=prBodies();
  ORGS.forEach(o=>{if(B.rel[o]<0)B.rel[o]=Math.min(0,B.rel[o]+.15);});
  if(B.deal&&B.deal.until<=S.week){log(`🏛 Your recognition deal with the ${B.deal.org} has run out.`,'blue');B.deal=null;}
  if(B.offer&&B.offer.exp<S.week)B.offer=null;
  if(!B.deal&&!B.offer&&P.legit>=40&&S.week%13===0){
    const org=ORGS.slice().sort((a,b)=>(B.rel[b]||0)-(B.rel[a]||0))[0];
    B.offer={org,fee:Math.round((60000+P.legit*1800-(B.rel[org]||0)*1500)/5000)*5000,exp:S.week+4};
    log(`🏛 The ${org} offer to recognise ${P.abbr} titles for a year — for ${money(B.offer.fee)}.`,'hot');
  }
}
function prBodyAccept(){
  const B=prBodies(),o=B.offer;if(!o)return;
  if(S.cash<o.fee){toast(`The ${o.org} want ${money(o.fee)}.`,'r');return;}
  ledger(`${o.org} recognition deal`,-o.fee);B.deal={org:o.org,until:S.week+52};B.rel[o.org]=Math.max(B.rel[o.org]||0,0)+10;B.offer=null;
  log(`🏛 Done: the ${o.org} recognise ${prState().abbr} champions for a year. Title fights draw bigger.`,'green');
}
function prBodyDecline(){const B=prBodies();if(!B.offer)return;B.rel[B.offer.org]=(B.rel[B.offer.org]||0)-5;B.offer=null;}

// ── TV partner: who shows your events, what they pay, and what they demand
const PR_TV={
  spot:    {n:'No deal — sell each show',  m:.6, gap:99,bouts:0,legit:0, ppv:true, sign:0,     d:'Freedom, but one-off rights fees are low.'},
  regional:{n:'Regional sports channel',   m:1,  gap:7, bouts:2,legit:0, ppv:true, sign:0,     d:'Standard money, rolls over every 26 weeks. A show at least every 7 weeks, 2+ bouts.'},
  stream:  {n:'StreamMax',                 m:1.2,gap:5, bouts:4,legit:20,ppv:false,sign:40000, d:'Pays well, every show goes on the app — no pay-per-view. A show every 5 weeks, 4+ bouts.'},
  network: {n:'National network',          m:1.45,gap:4,bouts:5,legit:35,ppv:true, sign:90000, d:'The big money and the big audience. A show every 4 weeks, 5+ bouts.'},
};
function prTv(){const P=prState();if(!P.tvd)P.tvd={id:'regional',until:S.week+26,strikes:0};return P.tvd;}
const prTvT=()=>PR_TV[prTv().id]||PR_TV.spot;
const prTvOpen=()=>{const t=prTv();return t.id==='spot'||t.until-S.week<=6;};
function prTvSign(id){
  const T=PR_TV[id],P=prState();if(!T)return false;
  if(P.legit<T.legit){toast(`${T.n} want legitimacy ${T.legit}.`,'r');return false;}
  if(!prTvOpen()&&id!==prTv().id){toast('You are tied to your current partner until the last six weeks of the deal.','r');return false;}
  P.tvd={id,until:id==='spot'?S.week:S.week+26,strikes:0};
  if(T.sign)ledger(`${T.n} — signing fee`,T.sign);
  log(id==='spot'?`📺 ${P.abbr} goes it alone — each show sold on its own.`:`📺 ${P.abbr} signs a 26-week deal with ${T.n}.`,'green');
  return true;
}
function prTvTick(){
  const t=prTv();
  if(t.id==='spot'||t.until>S.week)return;
  // the regional channel always renews; the big partners make you choose again
  if(t.id==='regional'){t.until=S.week+26;t.strikes=0;log(`📺 ${PR_TV.regional.n} rolls your deal over for another 26 weeks.`,'blue');return;}
  log(`📺 Your deal with ${PR_TV[t.id].n} has ended — back on the ${PR_TV.regional.n} until you sign another.`,'red');prState().tvd={id:'regional',until:S.week+26,strikes:0};
}
// after each show: did you keep your side of the deal?
function prTvCheck(e,pj){
  const P=prState(),t=prTv(),T=prTvT();if(t.id==='spot')return;
  const gap=P.lastEv!=null?S.week-P.lastEv:0,short=e.bouts.length<T.bouts,late=gap>T.gap;
  if(!short&&!late){if(t.strikes>0)t.strikes--;return;}   // a clean show wipes a breach
  t.strikes++;const why=late?`${gap} weeks since your last show (deal says ${T.gap})`:`only ${e.bouts.length} bouts (deal says ${T.bouts})`;
  if(t.strikes===1){log(`📺 A warning from ${T.n}: ${why}. Next time it costs you.`,'red');return;}
  const fine=Math.round(pj.tv*.25/500)*500;if(fine)ledger(`${T.n} — penalty`,-fine);
  log(`📺 ${T.n} fine you ${money(fine)}: ${why}.`,'red');
  if(t.strikes>=3){P.legit=Math.max(0,P.legit-3);log(`📺 ${T.n} walk away from the deal. Legitimacy −3.`,'red');P.tvd={id:'spot',until:S.week,strikes:0};}
}

// ── Investments: your own arena, a streaming channel, a scouting network, marketing
const PR_ARENA=[null,{n:'Hall',cap:4000,cost:175000,up:1000,legit:20},{n:'Arena',cap:15000,cost:1200000,up:4000,legit:45}];
const PR_OWN_GATE=1.15; // bars, merch and no middleman
const PR_SCOUT=[{cost:0,up:0},{cost:40000,up:800},{cost:120000,up:2000},{cost:300000,up:4500}];
const PR_STREAM={cost:250000,up:6000,per:.3};
function prInv(){const P=prState();if(!P.inv)P.inv={arena:0,stream:null,scout:0,finds:[]};return P.inv;}
function prUpkeep(){if(!isPromo())return 0;const I=prInv();return (I.arena?PR_ARENA[I.arena].up:0)+(I.stream?PR_STREAM.up:0)+PR_SCOUT[I.scout].up;}
const prArena=()=>{const I=prInv();return I.arena?{...PR_ARENA[I.arena],name:`${prState().abbr} ${PR_ARENA[I.arena].n}`,rent:0,own:true}:null;};
const prVenue=e=>e.venue==='own'&&prArena()||VENUES[e.venue==='own'?0:e.venue]||VENUES[0];
function prBuy(kind){
  const P=prState(),I=prInv();let cost=0,what='';
  if(kind==='arena'){const nx=PR_ARENA[I.arena+1];if(!nx)return false;
    if(P.legit<nx.legit){toast(`Building an arena needs legitimacy ${nx.legit}.`,'r');return false;}cost=nx.cost-(I.arena?Math.round(PR_ARENA[I.arena].cost*.5):0);what=`${P.abbr} ${nx.n}`;}
  else if(kind==='stream'){if(I.stream)return false;cost=PR_STREAM.cost;what=`${P.abbr} streaming channel`;}
  else if(kind==='scout'){if(I.scout>=3)return false;cost=PR_SCOUT[I.scout+1].cost;what=`scouting network (level ${I.scout+1})`;}
  if(S.cash<cost){toast(`That costs ${money(cost)}.`,'r');return false;}
  ledger(`Built: ${what}`,-cost);
  if(kind==='arena'){I.arena++;if(P.next)P.next.venue='own';}
  else if(kind==='stream')I.stream={subs:0,since:S.week,peak:0};
  else I.scout++;
  log(`🏗 ${P.name} invests ${money(cost)}: ${what}.`,'green');milestone('🏗',`Invested in ${what}`);
  return true;
}
function prStreamTick(){
  const I=prInv();if(!I.stream)return;const s=I.stream;
  s.subs=Math.max(0,Math.round(s.subs*.99));
  const inc=Math.round(s.subs*PR_STREAM.per);if(inc>0)S.cash+=inc,s.earned=(s.earned||0)+inc;
}
const prStreamGain=(q,att)=>Math.round(q*q+att*.15);
function prScoutTick(evts){
  const P=prState(),I=prInv();if(!I.scout||S.myF.length>=PR_CAP)return;
  I.finds=(I.finds||[]).filter(id=>{const f=fById(id);return f&&!f.myFighter&&!f.stable&&!f.retired;});
  if(Math.random()>.06*I.scout)return;
  const home=prDivs().length?prDivs():(P.home||[6,8,4]),d=home[rnd(home.length)];
  const f=newProspect(d);f.stable=null;f.contract=null;f.pot=Math.min(95,f.pot+4*I.scout);f.prScout=S.week;
  S.scout=S.scout||{};S.scout[f.id]=S.week;   // your own people watched him
  I.finds.unshift(f.id);if(I.finds.length>6)I.finds.pop();
  log(`🔭 Your scouts find ${f.name} (${f.age}, ${DIVS[d].name}) — unsigned, and the rivals haven't seen him yet.`,'blue');
  if(evts)evts.push(`🔭 Scouts find ${f.name}`);
}
const prPushCost=f=>Math.round((5000+(f.starPower||0)*600)/500)*500;
function prPush(f){
  if(!f||!f.myFighter)return false;
  if(S.week<(f.prPush||-99)+8){toast(`${f.name} had a media push on ${wkTxt(f.prPush)} — wait until ${wkTxt(f.prPush+8)}.`,'r');return false;}
  const c=prPushCost(f);if(S.cash<c){toast(`A media push costs ${money(c)}.`,'r');return false;}
  ledger(`Media push — ${f.name}`,-c);f.prPush=S.week;const b=f.starPower||0;boostStar(f,9);adjM(f,4);
  log(`📣 ${prState().abbr} put money behind ${f.name}: star power ${Math.round(b)} → ${Math.round(f.starPower)}.`,'green');
  return true;
}

// ── Fighter demands: title shots, holdouts, release requests, refusals
const prHolding=f=>!!f.prHold&&(f.prHold.until==null||f.prHold.until>S.week);
function prRefuses(A,B,title){
  if(prHolding(A))return `${A.name} is holding out — he won't fight until you sort out his deal.`;
  if(A.prDem&&A.prDem.t==='release')return `${A.name} wants out of his contract and won't fight.`;
  if(title)return null;
  if(A.prDem&&A.prDem.t==='title')return `${A.name} is owed a title shot and won't take anything less.`;
  if(A.rank<=15&&B.rank>A.rank+60&&S.week-(A.lastFightWk||A.prSigned||0)<12)return `${A.name} (world #${A.rank}) won't fight ${B.name} (#${B.rank}) — beneath him.`; // idle long enough, he'll take anything
  return null;
}
function prDemandTick(evts){
  const P=prState();
  prDivs().forEach(d=>{const ch=prChamp(d),R=prRanks(d),c=ch&&R[0]===ch?R[1]:null;
    if(c&&!c.prDem&&(c.streak||0)>=3&&(c.prW||0)>=3){c.prDem={t:'title',wk:S.week,miss:0};
      log(`📢 ${c.name} (${c.streak} straight wins) demands a shot at ${ch.name}'s ${P.abbr} title.`,'hot');if(evts)evts.push(`📢 ${c.name} wants a title shot`);}});
  S.myF.slice().forEach(f=>{
    const c=f.contract;
    if(f.prHold&&f.prHold.until!=null&&f.prHold.until<=S.week){f.prHold=null;adjM(f,-5);log(`${f.name} ends his holdout and reports back — not happily.`,'blue');}
    if(f.prDem&&f.prDem.t==='title'&&prChamp(f.dIdx)&&prRanks(f.dIdx)[1]!==f)f.prDem=null;   // lost his place
    f.prLow=(f.morale||60)<20?(f.prLow||0)+1:0;
    // (he won't ask again for half a year after you've said no)
    if(f.prLow>=10&&!f.prDem&&!prHolding(f)&&S.week-(f.prRelWk??-99)>=26){f.prDem={t:'release',wk:S.week};prUnbook(f);
      log(`😠 ${f.name} has had enough and asks to be released.`,'red');if(evts)evts.push(`😠 ${f.name} wants out`);return;}
    if(c&&c.promo&&c.purse&&c.fightsRemaining>0&&!f.prHold&&!f.prDem){
      const ask=prAsk(f).purse;
      if(ask>=c.purse*2.5&&ask-c.purse>=4000&&Math.random()<.06){f.prHold={wk:S.week,until:null,ask};prUnbook(f);
        log(`💼 ${f.name} is holding out: he's worth ${money(ask)} a fight now, not ${money(c.purse)}.`,'red');if(evts)evts.push(`💼 ${f.name} holds out`);}
    }
  });
}
function prHoldPay(f){
  const ask=f.prHold&&f.prHold.ask||prAsk(f).purse;
  f.contract.purse=ask;f.prHold=null;adjM(f,8);log(`💼 ${f.name}'s new deal: ${money(ask)} a fight. He's back in camp.`,'green');
}
function prHoldFirm(f){f.prHold.until=S.week+8;adjM(f,-15);log(`💼 You won't budge. ${f.name} sits out until ${wkTxt(f.prHold.until)}.`,'red');}
function prDemRelease(f){f.prDem=null;log(`${f.name} is released at his request.`,'blue');prUnbook(f);departFighter(f,null);}
function prDemRefuse(f){f.prDem=null;f.prLow=0;f.prRelWk=S.week;f.prHold={wk:S.week,until:S.week+3,ask:prAsk(f).purse};adjM(f,8);log(`You refuse to release ${f.name}. He stays — grudgingly — and sits out until ${wkTxt(S.week+3)}.`,'red');}
// after a show: owed title shots that didn't happen
function prDemandAfter(res){
  const titled=new Set(res.filter(x=>x.b.title).flatMap(x=>[x.b.a,x.b.b]));
  S.myF.forEach(f=>{const D=f.prDem;if(!D||D.t!=='title'||D.wk>=S.week)return;
    if(titled.has(f.id)){f.prDem=null;return;}
    D.miss++;adjM(f,-6);
    if(D.miss>=3){f.prDem={t:'release',wk:S.week};log(`😠 Passed over three times for his title shot, ${f.name} asks for his release.`,'red');}
    else log(`📢 ${f.name} was left off the title fight again. He's not happy.`,'red');});
}

// ── Weekly
function prBizTick(evts){
  if(!isPromo())return;
  prRivalTick(evts);prRaidTick(evts);prBodyTick();prTvTick();prStreamTick();prScoutTick(evts);prDemandTick(evts);
}
// after each show
function prBizAfter(e,pj,res,q){
  const P=prState(),I=prInv();
  prTvCheck(e,pj);prDemandAfter(res);
  if(I.stream){const g=prStreamGain(q,pj.att);I.stream.subs+=g;I.stream.peak=Math.max(I.stream.peak||0,I.stream.subs);}
  P.lastEv=S.week;
}
function prBizInbox(items){
  if(!isPromo())return;
  const P=prState(),B=prBodies(),t=prTv();
  S.myF.forEach(f=>{
    if(f.prHold&&f.prHold.until==null)items.push({type:'urg',icon:'💼',title:`${f.name.toUpperCase()} IS HOLDING OUT`,desc:`He's on ${money(f.contract.purse)} a fight and says he's worth ${money(f.prHold.ask)}. He won't be booked until it's settled.`,
      btns:[{l:`PAY HIM ${money(f.prHold.ask)}/FIGHT`,c:'g',fn:()=>prHoldPay(f)},{l:'HOLD FIRM (out 8 weeks)',c:'r',fn:()=>prHoldFirm(f)}]});
    if(f.prDem&&f.prDem.t==='release')items.push({type:'urg',icon:'😠',title:`${f.name.toUpperCase()} WANTS HIS RELEASE`,desc:`Morale ${Math.round(f.morale||0)}/100. Let him go for nothing, or refuse and he sits out six weeks.`,
      btns:[{l:'RELEASE HIM',c:'r',fn:()=>prDemRelease(f)},{l:'REFUSE',c:'b',fn:()=>prDemRefuse(f)}]});
    if(f.prDem&&f.prDem.t==='title')items.push({type:'wrn',icon:'📢',title:`${f.name.toUpperCase()} WANTS HIS TITLE SHOT`,desc:`${f.streak} straight wins. He won't take any other fight${f.prDem.miss?` — passed over ${f.prDem.miss}× already`:''}. Book him against ${prChamp(f.dIdx)?.name||'the champion'}.`,act:'event'});
    if(f.prRaid&&f.contract&&f.contract.fightsRemaining<=1&&!f.leavingTo)items.push({type:'wrn',icon:'🦈',title:`${f.prRaid.by.toUpperCase()} WANT ${f.name.toUpperCase()}`,desc:`His deal ends after ${f.contract.fightsRemaining?'his next fight':'this week'}. To keep him you'll pay ${Math.round((f.prRaid.mult-1)*100)}% over his asking price.`,
      btns:f.contract.fightsRemaining?[]:[{l:`✍️ MATCH IT — ${money(prResignCost(f))}`,c:'g',fn:()=>prResign(f)}]});
  });
  if(B.offer)items.push({type:'urg',icon:'🏛',title:`THE ${B.offer.org} OFFER RECOGNITION`,desc:`For ${money(B.offer.fee)} they recognise your champions for a year: title fights draw bigger crowds and count for more. Answer by ${wkTxt(B.offer.exp)}.`,
    btns:[{l:`ACCEPT ${money(B.offer.fee)}`,c:'g',fn:()=>prBodyAccept()},{l:'DECLINE',c:'r',fn:()=>prBodyDecline()}]});
  if(t.id!=='spot'&&t.until-S.week<=4&&t.until>S.week)items.push({type:'wrn',icon:'📺',title:`YOUR TV DEAL ENDS IN ${wkTxt(t.until).toUpperCase()}`,desc:`Pick a partner for the next 26 weeks or your shows are sold one at a time.`,act:'company'});
  const cl=P.next&&P.next.wk-S.week<=3&&prClash(P.next.wk);
  if(cl)items.push({type:'wrn',icon:'⚔',title:`${cl.abbr} RUN A SHOW THE SAME NIGHT AS ${P.abbr} ${P.next.num}`,desc:`Expect about ${Math.round(prClashCut(cl)*100)}% less at the gate and on TV — or move your date.`,act:'event'});
}
function prResignCost(f){return Math.round(prAsk(f).bonus*(f.prRaid?f.prRaid.mult:1)/500)*500;}

// ── The Company screen
function renderPrCompany(el){
  const P=prState(),I=prInv(),B=prBodies(),t=prTv(),T=prTvT(),rv=prRivals();
  document.getElementById('bcast-txt').textContent=`${P.name} — THE COMPANY`;
  const nxA=PR_ARENA[I.arena+1],nxS=PR_SCOUT[I.scout+1];
  const tvRows=Object.entries(PR_TV).map(([id,x])=>{const cur=t.id===id,can=P.legit>=x.legit&&prTvOpen()&&!cur;
    return `<tr class="${cur?'rch':''}"><td><b>${x.n}</b><div style="color:var(--dim);font-size:calc(12px * var(--fs,1))">${x.d}</div></td><td>×${x.m}</td><td>${x.ppv?'yes':'no'}</td><td>${x.legit||'—'}</td><td>${x.sign?money(x.sign):'—'}</td>
      <td>${cur?`<span class="pos">${id==='spot'?'current':`until ${wkShort(t.until)}`}</span>`:can?`<button class="btn g" data-prtv="${id}" style="padding:1px 8px">SIGN</button>`:`<span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">${P.legit<x.legit?'needs legitimacy '+x.legit:'locked in'}</span>`}</td></tr>`;}).join('');
  const rel=o=>{const v=Math.round(B.rel[o]||0);return `<span style="color:${v<=-25?'var(--red)':v<0?'var(--gold)':'var(--green)'}">${v<=-25?'hostile':v<0?'cool':'neutral'}${v?` (${v})`:''}</span>`;};
  const finds=(I.finds||[]).map(fById).filter(f=>f&&!f.myFighter&&!f.stable);
  el.innerHTML=`<div class="snote">Run the business: who shows your events, when you run them, and what you build. Rival promotions are watching — they'll run shows against yours and chase your fighters when their deals run down.</div>
    ${prsHTML()}
    <div class="div-hdr">📺 TV partner</div>
    <div class="snote" style="margin:2px 0">Current: <b>${T.n}</b>${t.id!=='spot'?` until ${wkTxt(t.until)} · ${t.strikes} breach${t.strikes===1?'':'es'} (1st is a warning, 2nd a fine, 3rd they walk)`:''}. You can change partner when you have no deal or in the last six weeks of one.</div>
    <table class="rtable"><thead><tr><th>PARTNER</th><th>RIGHTS</th><th>PPV</th><th>LEGIT</th><th>SIGNING</th><th></th></tr></thead><tbody>${tvRows}</tbody></table>
    <div class="div-hdr">🗓 Calendar</div>
    <div class="snote" style="margin:2px 0">Gap between shows after each event: <select id="pr-gap">${[3,4,5,6,8].map(g=>`<option value="${g}"${(P.interval||4)===g?' selected':''}>${g} weeks</option>`).join('')}</select> · move a single show on the Event page.</div>
    <div class="div-hdr">🏗 Investments</div>
    <div class="pr-inv">
      <div class="pr-ic"><b>🏟 Your own venue</b><span>${I.arena?`${P.abbr} ${PR_ARENA[I.arena].n} — ${PR_ARENA[I.arena].cap.toLocaleString()} seats, no rent, +${Math.round((PR_OWN_GATE-1)*100)}% gate from bars and merch. Upkeep ${money(PR_ARENA[I.arena].up)}/wk.`:'Stop paying rent: your own building, your bars, your merch.'}</span>
        ${nxA?`<button class="btn g" data-prbuy="arena"${P.legit<nxA.legit?' disabled':''}>${I.arena?'UPGRADE TO':'BUILD'} ${P.abbr} ${nxA.n.toUpperCase()} (${nxA.cap.toLocaleString()}) — ${money(nxA.cost-(I.arena?Math.round(PR_ARENA[I.arena].cost*.5):0))}${P.legit<nxA.legit?` · legit ${nxA.legit}`:''}</button>`:''}</div>
      <div class="pr-ic"><b>📡 Streaming channel</b><span>${I.stream?`${I.stream.subs.toLocaleString()} subscribers (peak ${(I.stream.peak||0).toLocaleString()}) → ${money(Math.round(I.stream.subs*PR_STREAM.per))}/wk. ${I.stream.earned?`Earned ${money(I.stream.earned)} so far. `:''}Costs ${money(PR_STREAM.up)}/wk. Good cards bring subscribers; they drift away between shows.`:`Your own app: subscribers sign up after every good show and pay every week. Costs ${money(PR_STREAM.up)}/wk to run.`}</span>
        ${I.stream?'':`<button class="btn g" data-prbuy="stream">LAUNCH — ${money(PR_STREAM.cost)}</button>`}</div>
      <div class="pr-ic"><b>🔭 Scouting network</b><span>Level ${I.scout}/3. ${I.scout?`Finds unsigned prospects in your divisions (${I.scout*6}% a week) and cuts young fighters' signing bonuses by ${I.scout*10}%. Upkeep ${money(PR_SCOUT[I.scout].up)}/wk.`:'Scouts find unsigned prospects before the rivals do, and young fighters sign for less.'}</span>
        ${nxS?`<button class="btn g" data-prbuy="scout">LEVEL ${I.scout+1} — ${money(nxS.cost)}</button>`:''}
        ${finds.length?`<div class="pr-finds">${finds.map(f=>`<button class="linkbtn" data-fid="${f.id}">${nb(f.nat)} ${f.name} (${f.age}, ${DIVS[f.dIdx].abbr}, ${f.rating}→${f.pot})</button>`).join(' ')}</div>`:''}</div>
      <div class="pr-ic"><b>📣 Media pushes</b><span>Put money behind a fighter (Roster → promote): star power sells tickets and PPVs. Once every 8 weeks per fighter.</span></div>
    </div>
    <div class="div-hdr">🏛 Sanctioning bodies</div>
    <div class="snote" style="margin:2px 0">They lose a champion every time you sign one, and they don't forget. Hostile bodies tell their champions not to sign (+10 legitimacy needed). ${prRecog()?`<b>The ${B.deal.org} recognise your titles until ${wkTxt(B.deal.until)}</b> — title fights draw more.`:P.legit<40?'At legitimacy 40 they start offering recognition deals.':'Recognition offers come every quarter.'}</div>
    <div class="kv-row">${ORGS.map(o=>`<div class="kv"><span>${o}</span><b>${rel(o)}</b></div>`).join('')}</div>
    <div class="div-hdr">⚔ Rival promotions</div>
    <table class="srt rtable"><thead><tr><th>PROMOTION</th><th>LEGIT</th><th>FIGHTERS</th><th>WORLD TOP 10</th><th>LAST SHOW</th><th>NEXT</th></tr></thead><tbody>${rv.map(r=>{const R=prRivalRoster(r);
      return `<tr><td><b>${r.n}</b> (${r.abbr})</td><td>${Math.round(r.legit)}</td><td>${R.length}</td><td>${R.filter(f=>f.rank<=10).length}</td><td>${r.last?`${r.abbr} ${r.last.num}: ${r.last.main}`:'—'}</td><td style="color:${P.next&&r.wk===P.next.wk?'var(--red)':'inherit'}">${wkShort(r.wk)}${P.next&&r.wk===P.next.wk?' ⚔':''}</td></tr>`;}).join('')}
      <tr class="rch"><td><b>${P.name}</b> (${P.abbr})</td><td>${Math.round(P.legit)}</td><td>${S.myF.length}</td><td>${S.myF.filter(f=>f.rank<=10).length}</td><td>${P.events[0]?`${P.abbr} ${P.events[0].num}: ${P.events[0].main}`:'—'}</td><td>${P.next?'Wk '+P.next.wk:'—'}</td></tr></tbody></table>`;
  el.querySelectorAll('[data-prtv]').forEach(b=>b.onclick=()=>{if(prTvSign(b.dataset.prtv))renderAll();});
  el.querySelectorAll('[data-prbuy]').forEach(b=>b.onclick=()=>{if(prBuy(b.dataset.prbuy))renderAll();});
  const g=el.querySelector('#pr-gap');if(g)g.onchange=()=>{P.interval=+g.value;};
  el.querySelectorAll('.pr-finds [data-fid]').forEach(b=>{const f=fById(+b.dataset.fid);if(f)b.onclick=()=>showProfile(f);});
}
// the event date: anywhere from two weeks after the last show to ten
function prDateOpts(){
  const P=prState(),lo=Math.max(S.week+1,(P.lastEv!=null?P.lastEv:S.week-1)+2),hi=(P.lastEv!=null?P.lastEv:S.week)+10;
  const o=[];for(let w=lo;w<=Math.max(lo,hi);w++)o.push(w);return o;
}
function prSetDate(wk){
  const e=prEv();if(!e)return;e.wk=wk;
  e.bouts=e.bouts.filter(b=>{const A=fById(b.a),B=fById(b.b),ok=[A,B].every(f=>f&&prOkFor(f,wk));
    if(!ok)toast(`${A?.name} vs ${B?.name} comes off — not available for ${wkTxt(wk)}.`,'r',3500);return ok;});
}
GOALS.push(
  {id:'prtv', icon:'📺',name:'Prime Time',      desc:'Sign with the national network', mode:'promo',rw:{$:30000,r:0},chk:s=>s.pr?.tvd?.id==='network',pg:s=>({c:s.pr?.tvd?.id==='network'?1:0,m:1})},
  {id:'prar', icon:'🏟',name:'Bricks and Mortar',desc:'Build your own venue',           mode:'promo',rw:{$:25000,r:0},chk:s=>(s.pr?.inv?.arena||0)>=1,pg:s=>({c:Math.min(1,s.pr?.inv?.arena||0),m:1})},
  {id:'prsub',icon:'📡',name:'Subscribe Now',   desc:'Reach 50,000 streaming subscribers',mode:'promo',rw:{$:40000,r:0},chk:s=>(s.pr?.inv?.stream?.subs||0)>=50000,pg:s=>({c:Math.min(50000,s.pr?.inv?.stream?.subs||0),m:50000})},
);
GUIDE.splice(3,0,['🏢 Running the promotion',`On <b>Business → Company</b> you pick your <b>TV partner</b> (better deals pay more but demand a show every few weeks with a full card; StreamMax pays well but rules out PPV), set the gap between shows, and invest: your own <b>venue</b> (no rent, more from the gate), a <b>streaming channel</b> (subscribers sign up after good shows and pay weekly), a <b>scouting network</b> and <b>media pushes</b> for your stars. Three <b>rival promotions</b> run their own shows — sometimes on your night, which costs you crowd and TV — and go after your fighters as their deals run down. The best free agents go to <b>bidding wars</b>. Fighters make <b>demands</b>: an unbeaten contender wants his title shot, a fighter who has outgrown his deal holds out, a miserable one asks to leave, and ranked men won't fight nobodies. The <b>sanctioning bodies</b> resent losing their champions, and once you're big enough they'll sell you recognition.`]);
