// ═══════════════════════════════════════════════
// REP / BELTS
// ═══════════════════════════════════════════════
const REP_MS=[
  {rep:10,name:'Local Gym',     desc:'Recognized in local boxing circles'},
  {rep:25,name:'Regional Power',desc:'Promoters and managers know your name'},
  {rep:45,name:'National Stable',desc:'TV deals and top prospects available'},
  {rep:65,name:'World Stage',   desc:'Elite venues and global sponsors'},
  {rep:80,name:'Powerhouse',    desc:'Premium scouting and best prospects'},
  {rep:95,name:'LEGENDARY',     desc:'Your gym is the gold standard worldwide'},
];
// Reputation is earned, not ground out: gains shrink as the gym climbs, the top tiers are locked
// behind real achievements, and a gym that can't pay its bills loses standing.
const REP_GATES=[
  {rep:65,ok:C=>repShots()>=1,need:'Fight for a world title'},
  {rep:80,ok:C=>(C.titles||0)>=1,need:'Win a world title'},
  {rep:95,ok:C=>(C.titles||0)>=3&&(C.defences||0)>=3,need:'Win 3 world titles and make 3 successful defences'},
];
function repShots(){const C=S.career||{};return Math.max(C.titleShots||0,C.titles||0);}
function repCap(){const C=S.career||{};for(const g of REP_GATES)if(!g.ok(C))return g.rep-1;return 100;}
const repGate=m=>REP_GATES.find(g=>g.rep===m.rep&&!g.ok(S.career||{}));
const repScale=r=>r<25?1:r<45?.75:r<65?.5:r<80?.35:.25;
function gainRep(n){
  if(n>0){n*=repScale(S.rep)*(S.cash<0?.5:1);S.repFrac=(S.repFrac||0)+n;n=Math.floor(S.repFrac);S.repFrac-=n;
    n=Math.min(n,Math.max(0,repCap()-S.rep));}
  S.rep=Math.min(100,Math.max(0,S.rep+n));renderFin();}
function repTick(){
  const cap=repCap();
  if(S.rep>cap){S.rep--;if(!S._repCapMsg||S.week-S._repCapMsg>12){S._repCapMsg=S.week;const g=REP_GATES.find(x=>x.rep===cap+1);log(`📉 The boxing world isn't buying the hype — Syndicate HQ's standing slips. To stay at the top table: ${g?g.need.toLowerCase():'win titles'}.`,'red');}}
  if(S.cash<0&&S.week%4===0&&S.rep>0){S.rep--;if((S.redWeeks||0)===1)log('📉 Word gets around that Syndicate HQ can\'t pay its bills. Reputation suffers while you\'re in the red.','red');}
}
function getRepTier(){if(isBoxer())return BOXER_REP.slice().reverse().find(m=>S.rep>=m.rep)||{name:'Unknown',desc:'Nobody knows your name yet'};return REP_MS.slice().reverse().find(m=>S.rep>=m.rep)||{name:'Unknown Gym',desc:'Just getting started'};}

function initBelts(){
  S.belts=[];
  for(let d=0;d<DIVS.length;d++){
    S.belts.push(ORGS.map(()=>null));
    ORGS.forEach((org,oi)=>{
      const h=S.rankings[d][oi]||S.rankings[d][0];
      if(h)S.belts[d][oi]={hId:h.id,hName:h.name,def:Math.floor(Math.random()*3),dIdx:d,org,wonWeek:1,nextMand:S.week+8+Math.floor(Math.random()*36),interim:null};
    });
  }
}
function getBelts(id){const r=[];S.belts.forEach(div=>div.forEach(b=>{if(b&&b.hId===id)r.push(b);}));return r;}
function myBeltCount(){let c=0;S.belts.forEach(div=>div.forEach(b=>{if(b&&S.myF.find(f=>f.id===b.hId))c++;}));return c;}
function isTF(fa,fb,d){return stakeFor(fa,fb,d).length>0;}
function processBelts(win,los,d,stake){
  let changed=false;stake=stake||stakeFor(win,los,d);
  S.belts[d].forEach((b,oi)=>{
    if(!b||!stake.includes(oi))return;
    if(b.hId===los.id){
      b.hId=win.id;b.hName=win.name;b.def=0;b.wonWeek=S.week;if(!changed){win.titlesWon=(win.titlesWon||0)+1;wmTitleDiv(win,d);if(win.myFighter&&S.career)S.career.titles++;}b.nextMand=S.week+30+rnd(12);b.stepAsides=0;changed=true;
      if(b.interim&&b.interim.hId===win.id)b.interim=null;
      if(win.myFighter){gainRep(15);log(`CHAMPION! ${win.nat.code} ${win.name} wins the ${b.org} ${DIVS[d].name} title!`,'hot');showCelebration(win.name,b.org,DIVS[d].name);}
      else log(`NEW CHAMP: ${win.nat.code} ${win.name} takes the ${b.org} ${DIVS[d].name} belt!`,'world');
    } else if(b.hId===win.id){b.def++;if(win.myFighter&&S.career)S.career.defences++;if(win.myFighter&&b.def%3===0)gainRep(5);}
  });
  if(changed)checkUndisputed(d);
}
// ═══════════════════════════════════════════════
// SANCTIONING BODIES — mandatories, purse bids, vacant & interim titles,
// unification, undisputed, pay-per-view and rematch clauses
// ═══════════════════════════════════════════════
const ORDER_LABEL={mandatory:'MANDATORY',vacant:'VACANT TITLE',interim:'INTERIM TITLE'};
const ORG_POLICY={WBA:'top4',WBC:'star',IBF:'strict',WBO:'top2'}; // how each body picks its contender
const PPV_MIN=125,PPV_PRICE=69.99,PPV_PROMOTER=0.004,PPV_ASIDE=0.0015,SANCTION_FEE=0.03; // PPV shares are net of distributor & broadcaster cuts
const rnd=n=>Math.floor(Math.random()*n);
const fById=id=>S.fighters.find(f=>f.id===id);
function beltsIn(f,d){return f?S.belts[d].filter(b=>b&&b.hId===f.id):[];}
function holdsBeltIn(f,d){return beltsIn(f,d).length>0;}
function activeOrderFor(id){return S.orders.find(o=>o.aId===id||o.bId===id);}
function orderOf(d,oi){return S.orders.find(o=>o.d===d&&o.oi===oi);}
function myCardIds(){const s=new Set();S.card.forEach(c=>{if(c.isMine){s.add(c.fa.id);s.add(c.fb.id);}});return s;}
function lockedIds(){const s=myCardIds();houseLocked().forEach(x=>s.add(x));S.orders.forEach(o=>{s.add(o.aId);s.add(o.bId);});S.offers.forEach(o=>{if(o.isRematch)s.add(o.opp.id);});(S.sf&&S.sf.ann?[S.sf.ann.a,S.sf.ann.b]:[]).forEach(x=>s.add(x));gpAlive(gpCur()).forEach(x=>s.add(x));return s;}
function orderPlayerSide(o){const A=fById(o.aId),B=fById(o.bId);return A&&A.myFighter?'a':B&&B.myFighter?'b':null;}
function bestVenue(){return VENUES.filter(v=>S.rep>=v.minRep).slice(-1)[0];}
function venueGate(v){const fill=Math.min(.95,.3+(S.rep/100)*.6);const att=Math.round(v.cap*fill);return{att,rev:att*v.tick};}
function money(v){return (v<0?'-':'')+'$'+Math.abs(Math.round(v)).toLocaleString();}

// Market-rate total purse for a sanctioned fight (both fighters' shares combined)
function marketPurse(d,A,B,type){
  const base=(3500+S.rep*80+21*700)*(DIVS[d].prestige||1)*1.7;
  const draw=1+((A.starPower||0)+(B.starPower||0))/250;
  const t=type==='mandatory'?1.45:type==='vacant'?1.25:1.1;
  return Math.round(base*draw*t/500)*500;
}

// What is actually on the line in a fight
function titleContext(fa,fb,fight){
  const d=fa.dIdx,st=fight&&Array.isArray(fight.beltStake)?fight.beltStake:stakeFor(fa,fb,d),inSt=b=>st.includes(ORGS.indexOf(b.org)),bA=beltsIn(fa,d).filter(inSt),bB=beltsIn(fb,d).filter(inSt);
  const unif=bA.length>0&&bB.length>0;
  return{
    title:!!(fight&&(fight.titleType||fight.vacantOn))||bA.length+bB.length>0,
    unif,undisputed:bA.length===4||bB.length===4||(unif&&bA.length+bB.length===4),
    rematch:!!(fight&&fight.isRematch),orgs:[...bA,...bB].map(b=>b.org),
  };
}
function ppvScore(fa,fb,ctx){
  let s=(fa.starPower||0)+(fb.starPower||0)+personaDraw(fa)+personaDraw(fb)+((DIVS[fa.dIdx].prestige||1)-1)*40;
  if(ctx.title)s+=15;if(ctx.unif)s+=25;if(ctx.undisputed)s+=45;if(ctx.rematch)s+=10;
  s+=rivalBonus(fa,fb)*2;
  return Math.round(s);
}
function ppvBuys(score){return Math.min(2500000,Math.round((100000+6000*Math.pow(Math.max(0,score-PPV_MIN),1.15))/1000)*1000);}
function ppvRoll(score){
  if(score<PPV_MIN)return null;
  const buys=Math.max(60000,Math.round(ppvBuys(score)*(.8+Math.random()*.4)/1000)*1000);
  return{buys,gross:Math.round(buys*PPV_PRICE)};
}
function fightBill(fight){
  const ctx=titleContext(fight.fa,fight.fb,fight);
  const org=fight.orgIdx!=null?ORGS[fight.orgIdx]:'';
  let label=null;
  if(fight.vacantOn)label=`★ VACANT ${fight.vacantOn.ois.map(i=>ORGS[i]).join(' · ')} TITLE`;
  else if(fight.titleType==='interim')label=`★ INTERIM ${org} TITLE`;
  else if(fight.titleType==='vacant')label=`★ VACANT ${org} TITLE`;
  else if(ctx.undisputed)label='👑 UNDISPUTED CHAMPIONSHIP';
  else if(ctx.unif)label=`★ UNIFICATION — ${ctx.orgs.join(' · ')}`;
  else if(ctx.orgs.length)label=`★ ${ctx.orgs.join(' · ')} WORLD TITLE`;
  else if(fight.gpId)label=`🏆 GRAND PRIX ${GP_RND[fight.gpR]?GP_RND[fight.gpR].toUpperCase():''}`;
  else if(fight.elim)label=`${ORGS[fight.elim.oi]} FINAL ELIMINATOR`;
  if(!label&&fight.billing)label=fight.billing==='co'?'CO-MAIN EVENT':'UNDERCARD';
  else if(!label&&fight.eventMain)label='MAIN EVENT';
  const score=ppvScore(fight.fa,fight.fb,ctx);
  return{ctx,label,title:ctx.title,ppv:score>=PPV_MIN,score};
}
function fightChips(fight,bill){
  const c=[`<span class="chip">${schedRounds(fight.fa,fight.fb,fight)} ROUNDS</span>`];
  [fight.fa,fight.fb].forEach(f=>{const r=rustOf(f,fight.fightWeek||S.week,f.myFighter&&fight.camp?fight.camp.wks:0),l=rustLbl(r);if(l)c.push(`<span class="chip" style="color:${l[1]};border-color:${l[1]}">🕸 ${f.name.split(' ').pop().toUpperCase()}: ${l[0]} (${layoffOf(f,fight.fightWeek||S.week)} wks out)</span>`);});
  if(fight.mandatory)c.push('<span class="chip mand">MANDATORY</span>');
  if(bill.ppv)c.push(`<span class="chip ppv">📺 PPV · ~${ppvBuys(bill.score).toLocaleString()} buys</span>`);
  if(fight.isRematch)c.push('<span class="chip rem">REMATCH</span>');
  {const rv=rivalryOf(fight.fa,fight.fb);if(rv)c.push(`<span class="chip rem">🔥 ${rv.lbl}${rv.n?' · '+rv.wa+'–'+rv.wb+(rv.dr?'–'+rv.dr:''):''}</span>`);}
  if(fight.rematchClause==='opp')c.push('<span class="chip rem">OPP. HAS REMATCH CLAUSE</span>');
  if(fight.rematchClause==='mine')c.push('<span class="chip rem">YOUR REMATCH CLAUSE</span>');
  if(fight.promoter==='player')c.push('<span class="chip int">YOUR PROMOTION</span>');
  else if(fight.promoter&&fight.promoter!=='Negotiated deal')c.push(`<span class="chip">PROMOTER: ${fight.promoter.toUpperCase()}</span>`);
  if(fight.showdown)c.push(`<span class="chip unif">⚔ THE SHOWDOWN · ${money(fight.stake||0)} SIDE BET</span>`);
  else if(isIronFight(fight))c.push('<span class="chip wm">⚔ SYNDICATE WAR</span>');
  if(fight.coPromo)c.push('<span class="chip">CO-PROMOTED WITH IRON SYNDICATE</span>');
  if(fight.heirFight)c.push(`<span class="chip unif">👑 THE HEIR${fight.catchweight?' · CATCHWEIGHT':''}</span>`);
  else if(isKrossFight(fight))c.push('<span class="chip rem">⚔ KROSS RIVALRY</span>');
  if(fight.isMine)c.push(tvChip(fight));
  if(fight.fw)c.push(`<span class="chip hype">🔥 HYPE ${Math.round(fight.fw.hype)}</span>`);
  if(feudHeat(fight.fa,fight.fb)>0)c.push('<span class="chip wm">😤 BAD BLOOD</span>');
  if(fight.shortNotice)c.push('<span class="chip int">⚡ SHORT NOTICE</span>');
  if(fight.lateSub)c.push('<span class="chip int">🔄 LATE REPLACEMENT</span>');
  if(fight.fw&&fight.fw.pullout)c.push('<span class="chip wm">🚨 OPPONENT PULLED OUT</span>');
  if(fight.vacantOn)c.push('<span class="chip wm">⚖ CHAMPION STRIPPED AT WEIGH-IN</span>');
  if(fight.titleBlockedFor)c.push('<span class="chip wm">⚖ MISSED WEIGHT — CAN’T WIN THE TITLE</span>');
  return c.join('');
}

// Each body picks its contender its own way
function orgPick(d,oi,exclude=new Set()){
  const b=S.belts[d][oi];
  if(b&&b.interim){const ic=fById(b.interim.hId);if(ic&&!exclude.has(ic.id)&&ic.id!==b.hId&&!activeOrderFor(ic.id))return ic;}
  const mine=myCardIds();
  if(!S.orgR||!S.orgR[d])orgRebuild();
  const remat=new Set(S.offers.filter(o=>o.isRematch).flatMap(o=>[o.fighter.id,o.opp.id]));
  const pool=S.orgR[d][oi].map(fById).filter(Boolean).filter(f=>!exclude.has(f.id)&&!remat.has(f.id)&&!holdsBeltIn(f,d)&&!activeOrderFor(f.id)
    &&!(mine.has(f.id)&&!f.myFighter)&&f.coolUntil<=S.week+8&&(f.weightCamp||0)<=S.week
    &&!(f.vacatedWeek&&S.week-f.vacatedWeek<20)&&f.age<38&&!gpLocked(f.id)&&!(isPromo()&&f.myFighter));
  if(!pool.length)return null;
  const elim=pool.find(f=>f.elimFor&&f.elimFor.d===d&&f.elimFor.oi===oi&&S.week-f.elimFor.week<40);
  if(elim)return elim;
  switch(ORG_POLICY[ORGS[oi]]){
    case 'strict':return pool[0];
    case 'top2':return pool[rnd(Math.min(2,pool.length))];
    case 'top4':return pool[rnd(Math.min(4,pool.length))];
    default:{const top=pool.slice(0,6);let best=top[0],bs=-1;top.forEach((f,i)=>{const sc=(f.starPower||0)*.6+(12-i)*4;if(sc>bs){bs=sc;best=f;}});return best;}
  }
}

function createOrder(type,d,oi){
  const b=S.belts[d][oi];let A,B;
  if(type==='mandatory'){A=fById(b.hId);B=A&&orgPick(d,oi,new Set([A.id]));}
  else{const ex=new Set(b?[b.hId]:[]);A=orgPick(d,oi,ex);if(A){ex.add(A.id);B=orgPick(d,oi,ex);}}
  if(!A||!B)return null;
  const o={id:++S.orderSeq,type,d,oi,aId:A.id,bId:B.id,created:S.week,negUntil:S.week+3,status:'negotiating',
    split:type==='mandatory'?[.75,.25]:[.5,.5],purseTotal:marketPurse(d,A,B,type),postponed:0};
  if(type==='mandatory'&&B.myFighter&&!A.myFighter){
    if(Math.random()<.35)o.stepAsideOffer=Math.round(o.purseTotal*.18/500)*500; // champ wants a bigger fight
    if(Math.random()<.6)o.champClause=true;                                    // and protects himself
  }
  S.orders.push(o);
  if(A.myFighter&&B.myFighter&&stablemateClash(o))return o;
  const org=ORGS[oi],div=DIVS[d].name;
  if(orderPlayerSide(o)){
    const me=A.myFighter?A:B,them=A.myFighter?B:A;
    const what=type==='mandatory'?(A.myFighter?`${org} orders your champion ${A.name} to face mandatory challenger ${B.name}`:`${org} names ${B.name} mandatory challenger to ${div} champion ${A.name}`)
      :type==='vacant'?`${org} orders ${A.name} vs ${B.name} for the VACANT ${div} title`:`${org} sanctions an INTERIM ${div} title: ${A.name} vs ${B.name}`;
    log(`📜 ${what}. Make a deal by ${wkTxt(o.negUntil)} or it goes to a purse bid.`,'hot');
    toast(`📜 ${org} ${ORDER_LABEL[type]} ORDERED — ${me.name} vs ${them.name}`,'t',6000);
  } else if(b&&fById(b.hId)?.myFighter&&type==='interim'){
    log(`📜 ${org} sanctions an INTERIM ${div} title (${A.name} vs ${B.name}) while your champion ${b.hName} is sidelined.`,'red');
  } else if(type!=='mandatory'||Math.random()<.35){
    log(type==='mandatory'?`${org} orders ${div} champ ${A.name} to face mandatory ${B.name}.`:type==='vacant'?`${org} orders ${A.name} v ${B.name} for the vacant ${div} title.`:`${org} creates interim ${div} title: ${A.name} v ${B.name}.`,'world');
  }
  return o;
}

function cancelOrder(o,reason){
  S.orders=S.orders.filter(x=>x!==o);
  const c=S.card.find(x=>x.orderId===o.id);
  if(c&&reason){S.card=S.card.filter(x=>x!==c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;log(`❌ ${c.fa.name} vs ${c.fb.name} cancelled — ${reason}.`,'red');}
}

function scheduleOrderFight(o,terms){
  const A=fById(o.aId),B=fById(o.bId);if(!A||!B){cancelOrder(o);return;}
  o.status='scheduled';o.purseTotal=terms.total;o.promoter=terms.promoter;o.byBid=!!terms.byBid;
  let fw=Math.max(S.week+6+rnd(4),A.coolUntil+3,B.coolUntil+3);
  const side=orderPlayerSide(o);
  if(!side){o.fightWeek=fw;return;}
  const me=side==='a'?A:B,them=side==='a'?B:A;
  S.card.filter(c=>c.isMine&&(c.fa===me||c.fb===me)).forEach(c=>{fw=Math.max(fw,(c.fightWeek||S.week)+6);});
  o.fightWeek=fw;
  const share=side==='a'?o.split[0]:o.split[1];
  const fight={fa:me,fb:them,purse:Math.round(terms.total*share),isMine:true,isTitle:true,titleType:o.type,orgIdx:o.oi,orderId:o.id,
    fightWeek:fw,campWeeks:fw-S.week,venue:null,promoter:terms.playerPromotes?'player':terms.promoter,bidTotal:terms.playerPromotes?terms.total:0,
    rematchClause:o.champClause?'opp':null,mandatory:o.type==='mandatory'};
  if(terms.playerPromotes){const v=bestVenue(),L=hometown(me),g=crowdGate(v,L,me,them);Object.assign(fight,{venue:v,loc:L,attend:g.att,revenue:g.rev,rentPaid:false});S.eventsPromoted=(S.eventsPromoted||0)+1;}
  S.card.push(fight);me.bookedOnCard=them.bookedOnCard=true;
  S.offers=S.offers.filter(x=>x.fighter!==me);
  log(`📅 ${ORGS[o.oi]} ${ORDER_LABEL[o.type]}: ${me.name} vs ${them.name} — ${wkTxt(fw)}. Total purse ${money(terms.total)} (${terms.playerPromotes?'you promote':terms.promoter}). ${me.name}'s share: ${money(fight.purse)}.`,'blue');
}

// ── Purse bids: sealed envelopes, highest bid wins the right to promote
function bidMinimum(o){return Math.round(o.purseTotal*.75/1000)*1000;}
function rivalBids(o){
  const A=fById(o.aId),B=fById(o.bId);
  const draw=1+((A.starPower||0)+(B.starPower||0))/300;
  const names=[...RIVALS].sort(()=>Math.random()-.5).slice(0,3);
  if(S.rival&&(S.rival.power>=50||storyBidWar()))names.push('Iron Syndicate');
  const min=bidMinimum(o);
  const sc=ppvScore(A,B,titleContext(A,B,{titleType:o.type}));
  const ppvVal=sc>=PPV_MIN?ppvBuys(sc)*PPV_PRICE*PPV_PROMOTER:0;
  return names.map(n=>{
    if(Math.random()<.3&&!(n==='Iron Syndicate'&&storyBidWar()))return null;
    const iron=n==='Iron Syndicate'?(1+((S.rival.power||45)-45)/120)*(storyBidWar()?1.25:1):1;
    return{name:n,amt:Math.max(min,Math.round((o.purseTotal*(.8+Math.random()*.7)*draw+ppvVal*(.4+Math.random()*.5))*iron/1000)*1000)};
  }).filter(Boolean);
}
function runPurseBid(o,playerBid){
  const bids=rivalBids(o);
  if(playerBid)bids.push({name:'SYNDICATE HQ (you)',amt:playerBid,me:true});
  if(!bids.length)bids.push({name:`${ORGS[o.oi]}-appointed promoter`,amt:bidMinimum(o)});
  const order=bids.slice().sort(()=>Math.random()-.5); // envelopes opened in random order
  const w=bids.slice().sort((x,y)=>y.amt-x.amt||(x.me?-1:y.me?1:0))[0];
  return{order,w};
}
function applyBidResult(o,res){
  const w=res.w;
  scheduleOrderFight(o,{total:w.amt,promoter:w.me?'Syndicate HQ':w.name,playerPromotes:!!w.me,byBid:true});
  if(w.me){S.bidsWon=(S.bidsWon||0)+1;log(`🔨 PURSE BID WON — Syndicate HQ will promote ${fById(o.aId).name} vs ${fById(o.bId).name} with a ${money(w.amt)} bid.`,'hot');}
  else if(orderPlayerSide(o))log(`🔨 Purse bid: ${w.name} wins the rights to ${fById(o.aId).name} vs ${fById(o.bId).name} with ${money(w.amt)}.`,'blue');
  else if(Math.random()<.5)log(`🔨 Purse bid: ${w.name} wins ${ORGS[o.oi]} ${DIVS[o.d].name} rights with ${money(w.amt)}.`,'world');
}

// ── Title changes
function grantBelt(d,oi,f){
  f.titlesWon=(f.titlesWon||0)+1;wmTitleDiv(f,d);if(f.myFighter&&S.career)S.career.titles++;
  S.belts[d][oi]={hId:f.id,hName:f.name,def:0,dIdx:d,org:ORGS[oi],wonWeek:S.week,nextMand:S.week+32+rnd(12),interim:null};
  if(f.myFighter){gainRep(15);log(`CHAMPION! ${f.nat.code} ${f.name} wins the vacant ${ORGS[oi]} ${DIVS[d].name} title!`,'hot');showCelebration(f.name,ORGS[oi],DIVS[d].name);}
  else log(`NEW CHAMP: ${f.name} claims the vacant ${ORGS[oi]} ${DIVS[d].name} title.`,'world');
  S.orders=S.orders.filter(o=>!(o.type==='vacant'&&o.d===d&&o.oi===oi&&o.status!=='scheduled'));
}
function awardTitle(o,winner,loser){
  const d=o.d,b=S.belts[d][o.oi];
  if(o.type==='vacant'){if(!b)grantBelt(d,o.oi,winner);processBelts(winner,loser,d);}
  else if(o.type==='interim'){
    if(b){
      b.interim={hId:winner.id,hName:winner.name,week:S.week};
      if(winner.myFighter){gainRep(8);boostStar(winner,8);toast(`🏅 ${winner.name} wins the INTERIM ${b.org} ${DIVS[d].name} title!`,'t',5000);log(`INTERIM CHAMPION! ${winner.name} wins the interim ${b.org} ${DIVS[d].name} title — first in line for the full champion.`,'hot');}
      else log(`${winner.name} wins the interim ${b.org} ${DIVS[d].name} title.`,'world');
    } else grantBelt(d,o.oi,winner);
  } else {
    processBelts(winner,loser,d,[...new Set([...stakeFor(winner,loser,d),o.oi])]);
    const nb=S.belts[d][o.oi];
    if(nb){nb.nextMand=S.week+30+rnd(14);nb.stepAsides=0;if(nb.interim&&(nb.interim.hId===winner.id||nb.interim.hId===loser.id))nb.interim=null;}
  }
  checkUndisputed(d);
}
function checkUndisputed(d){
  if(!S.undisputed)S.undisputed={};
  const bs=S.belts[d];const h=bs[0]&&bs.every(b=>b&&b.hId===bs[0].hId)?bs[0].hId:null;
  const prev=S.undisputed[d]||null;
  if(h&&h!==prev){
    S.undisputed[d]=h;const f=fById(h);if(!f)return;
    if(f.myFighter){gainRep(20);boostStar(f,25);S.undisputedWon=(S.undisputedWon||0)+1;
      log(`👑 UNDISPUTED! ${f.name} holds all four belts — the ${DIVS[d].name} division has one king.`,'hot');
      setTimeout(()=>showCelebration(f.name,'UNDISPUTED',DIVS[d].name),900);}
    else log(`👑 ${f.name} becomes UNDISPUTED ${DIVS[d].name} champion — WBA, WBC, IBF and WBO.`,'world');
  } else if(!h&&prev){
    delete S.undisputed[d];const f=fById(prev);
    if(f&&holdsBeltIn(f,d))log(`${f.name} is no longer the undisputed ${DIVS[d].name} champion.`,f.myFighter?'red':'world');
  }
}
function stripBelt(d,oi,why){
  const b=S.belts[d][oi];if(!b)return;
  const f=fById(b.hId);S.belts[d][oi]=null;
  if(f)f.vacatedWeek=S.week;if(f&&f.myFighter)orgRelAdj(oi,-6);
  log(`⛔ ${b.org} ${DIVS[d].name} title ${why}: ${b.hName}.`,f&&f.myFighter?'red':'world');
  checkUndisputed(d);
}

// A player title fight settles: who leaves with what
function resolveTitle(fight,winner,loser){
  const d=fight.fa.dIdx;
  const o=fight.orderId?S.orders.find(x=>x.id===fight.orderId):null;
  if(fight.titleBlockedFor&&fight.titleBlockedFor===winner.id){
    log(`⚖️ ${winner.name} won — but missed weight, so no title could change hands.`,'red');
    if(o){const b=S.belts[d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+8;cancelOrder(o);}
    return;
  }
  if(fight.vacantOn){
    if(winner.id===fight.vacantOn.eligible)fight.vacantOn.ois.forEach(oi=>{if(!S.belts[d][oi])grantBelt(d,oi,winner);});
    else log(`The ${fight.vacantOn.ois.map(i=>ORGS[i]).join(' & ')} title${fight.vacantOn.ois.length>1?'s stay':' stays'} vacant — ${winner.name} was stripped at the weigh-in.`,'red');
    if(o)cancelOrder(o);
    checkUndisputed(d);return;
  }
  if(o){awardTitle(o,winner,loser);cancelOrder(o);}
  else processBelts(winner,loser,d,fight.beltStake);
}

// AI-only sanctioned fight happens in the world
function resolveAIOrder(o,evts){
  const A=fById(o.aId),B=fById(o.bId);
  if(!A||!B){cancelOrder(o);return;}
  if(A.coolUntil>S.week||B.coolUntil>S.week){
    o.postponed++;o.fightWeek=S.week+4;
    if(o.postponed>=3){cancelOrder(o);const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+6;log(`${ORGS[o.oi]} ${DIVS[o.d].name} ${ORDER_LABEL[o.type].toLowerCase()} bout called off after repeated postponements.`,'world');}
    else if(Math.random()<.5)log(`${ORGS[o.oi]} title fight ${A.name} v ${B.name} postponed — injury.`,'world');
    return;
  }
  const ctx=titleContext(A,B,{titleType:o.type});
  const ppv=ppvRoll(ppvScore(A,B,ctx));
  const holderBefore=S.belts[o.d][o.oi]?.hId;
  const res=simulate(A,B);const{winner,loser}=res;worldRobbery(res);awardCand(res,null);
  recordBout(A,B,res,{...ctx,title:true,orgs:ctx.orgs.length?ctx.orgs:[ORGS[o.oi]]});
  if(res.draw){drawRecord(A,B,res);boostStar(A,3);boostStar(B,3);const h=S.belts[o.d][o.oi];if(h&&o.type==='mandatory')h.nextMand=S.week+16;
    log(`🤝 ${ORGS[o.oi]} ${DIVS[o.d].name}${o.type==='interim'?' INTERIM':o.type==='vacant'?' (vacant)':''}: ${A.name} and ${B.name} fight to a ${res.method.toLowerCase()}${cardsTxt(res)}${o.type==='mandatory'&&h?` — ${h.hName} retains`:' — the title stays vacant'}.`,'world');
    if(evts)evts.push(`🤝 ${ORGS[o.oi]} ${DIVS[o.d].abbr}: ${A.name} v ${B.name} — ${res.method}`);cancelOrder(o);return;}
  winner.wins++;tallyKO(winner,res.method);loser.losses++;winner.streak=(winner.streak||0)+1;loser.streak=0;
  winner.hist=winner.hist||[];loser.hist=loser.hist||[];
  winner.hist.unshift({week:S.week,opp:loser.name,r:'W',method:res.method});loser.hist.unshift({week:S.week,opp:winner.name,r:'L',method:res.method});
  if(winner.hist.length>10)winner.hist.pop();if(loser.hist.length>10)loser.hist.pop();
  winner.coolUntil=S.week+calcCD(true,false,winner.rank);loser.coolUntil=S.week+calcCD(false,res.method==='KO',loser.rank);
  boostStar(winner,ppv?10:6);boostStar(loser,1);
  awardTitle(o,winner,loser);
  const retained=o.type==='mandatory'&&holderBefore===winner.id;
  const how=`${res.method}${res.koRnd?' (Rd '+res.koRnd+')':''}`;
  log(`🏆 ${ORGS[o.oi]} ${DIVS[o.d].name}${o.type==='interim'?' INTERIM':o.type==='vacant'?' (vacant)':''}: ${winner.name} def. ${loser.name} by ${how}${o.type==='mandatory'?(retained?' — retains':' — NEW CHAMPION'):''}${ppv?` · ${ppv.buys.toLocaleString()} PPV buys`:''}`,'world');
  if(evts&&(ppv||!retained))evts.push(`🏆 ${ORGS[o.oi]} ${DIVS[o.d].abbr}: ${winner.name} by ${res.method}`);
  cancelOrder(o);
}

function aiUnification(A,B,d,evts){
  const ctx=titleContext(A,B,null),ppv=ppvRoll(ppvScore(A,B,ctx));
  const res=simulate(A,B),{winner,loser}=res;worldRobbery(res);awardCand(res,null);
  recordBout(A,B,res,ctx);
  if(res.draw){drawRecord(A,B,res);boostStar(A,5);boostStar(B,5);log(`🤝 UNIFICATION — ${DIVS[d].name}: ${A.name} and ${B.name} fight to a ${res.method.toLowerCase()}${cardsTxt(res)}. Both keep their belts.`,'world');if(evts)evts.push(`🤝 Unification draw: ${A.name} v ${B.name}`);return;}
  winner.wins++;tallyKO(winner,res.method);loser.losses++;winner.streak=(winner.streak||0)+1;loser.streak=0;
  [winner,loser].forEach(f=>{f.hist=f.hist||[];});
  winner.hist.unshift({week:S.week,opp:loser.name,r:'W',method:res.method});loser.hist.unshift({week:S.week,opp:winner.name,r:'L',method:res.method});
  winner.coolUntil=S.week+calcCD(true,false,winner.rank);loser.coolUntil=S.week+calcCD(false,res.method==='KO',loser.rank);
  boostStar(winner,ppv?14:8);
  log(`⚔️ UNIFICATION — ${DIVS[d].name}: ${winner.name} def. ${loser.name} by ${res.method}${res.koRnd?' (Rd '+res.koRnd+')':''}${ppv?` · ${ppv.buys.toLocaleString()} PPV buys`:''}.`,'world');
  processBelts(winner,loser,d);
  if(evts)evts.push(`⚔️ Unification: ${winner.name} by ${res.method}`);
}

// Weekly tick: injuries, order validation, new orders, deadlines, world title fights
function sanctionTick(evts){
  // a belt (or interim belt) belongs to that division: anyone now boxing at another weight gives it up (also repairs older saves)
  S.belts.forEach((div,d)=>div.forEach((b,oi)=>{
    if(!b)return;const c=fById(b.hId);
    if(c&&c.dIdx!==d){S.belts[d][oi]=null;log(`⛔ ${b.org} ${DIVS[d].name} title vacated — ${c.name} now boxes at ${DIVS[c.dIdx].name}.`,c.myFighter?'red':'world');checkUndisputed(d);return;}
    if(b.interim){const ic=fById(b.interim.hId);if(!ic||ic.dIdx!==d)b.interim=null;}
  }));
  // Champions get hurt in camp — that's how interim titles happen
  S.belts.forEach((div,d)=>div.forEach(b=>{
    if(!b)return;const c=fById(b.hId);
    if(c&&!c.myFighter&&!activeOrderFor(c.id)&&c.coolUntil<=S.week&&Math.random()<.004){
      const out=14+rnd(16);c.coolUntil=S.week+out;
      log(`🩹 ${b.org} ${DIVS[d].name} champion ${c.name} injured in camp — out ~${out} weeks.`,'world');
    }
  }));
  // Validate open orders
  S.orders.slice().forEach(o=>{
    const A=fById(o.aId),B=fById(o.bId),b=S.belts[o.d][o.oi];
    if(o.type==='mandatory'&&(!b||b.hId!==o.aId)){cancelOrder(o,'the champion no longer holds the belt');if(b)b.nextMand=S.week+2;return;}
    if(o.type==='vacant'&&b&&o.status!=='scheduled'){cancelOrder(o);return;}
    if(!A||!B)cancelOrder(o,'a fighter is no longer active');
  });
  // New orders
  const mine=myCardIds();
  for(let d=0;d<DIVS.length;d++)for(let oi=0;oi<ORGS.length;oi++){
    if(orderOf(d,oi))continue;
    const b=S.belts[d][oi];
    if(!b){if(!S.card.some(c=>c.vacantOn&&c.fa.dIdx===d&&c.vacantOn.ois.includes(oi)))createOrder('vacant',d,oi);continue;}
    const c=fById(b.hId);if(!c){S.belts[d][oi]=null;continue;}
    if(b.nextMand==null)b.nextMand=S.week+8+rnd(36);
    if(b.interim){
      const ic=fById(b.interim.hId);
      if(!ic||ic.id===b.hId)b.interim=null;
      else if(c.coolUntil>S.week&&S.week-b.interim.week>=26){
        log(`${b.org} elevates interim champion ${ic.name} to full ${DIVS[d].name} champion — ${c.name} stripped after a long layoff.`,c.myFighter?'red':ic.myFighter?'hot':'world');
        b.hId=ic.id;b.hName=ic.name;b.def=0;b.wonWeek=S.week;b.nextMand=S.week+30+rnd(12);b.interim=null;
        if(ic.myFighter){gainRep(10);showCelebration(ic.name,b.org,DIVS[d].name);}
        checkUndisputed(d);continue;
      }
    }
    if(c.coolUntil-S.week>=16&&!b.interim){createOrder('interim',d,oi);continue;}
    if(S.week>=b.nextMand&&!activeOrderFor(c.id)&&c.coolUntil<=S.week+4&&!(mine.has(c.id)&&!c.myFighter))createOrder('mandatory',d,oi);
  }
  // Occasionally two AI champions in a division meet to unify
  const lk=lockedIds();
  for(let d=0;d<DIVS.length;d++){
    if(Math.random()>=.012)continue;
    const hs=[...new Set(S.belts[d].filter(Boolean).map(b=>b.hId))].map(fById)
      .filter(f=>f&&!f.myFighter&&!lk.has(f.id)&&!activeOrderFor(f.id)&&f.coolUntil<=S.week).sort(()=>Math.random()-.5);
    if(hs.length>=2)aiUnification(hs[0],hs[1],d,evts);
  }
  // Deadlines and world title fights
  S.orders.slice().forEach(o=>{
    if(!S.orders.includes(o))return;
    const side=orderPlayerSide(o);
    if(o.status==='negotiating'&&S.week>=o.negUntil){
      if(side){
        const res=runPurseBid(o,null);applyBidResult(o,res);
        toast(`🔨 Deadline passed — purse bid won by ${res.w.name} (${money(res.w.amt)})`,'b',6000);
        if(evts)evts.push(`🔨 Purse bid: ${res.w.name} ${money(res.w.amt)}`);
      } else if(Math.random()<.25)applyBidResult(o,runPurseBid(o,null));
      else scheduleOrderFight(o,{total:o.purseTotal,promoter:'Negotiated deal'});
    }
    if(!side&&o.status==='scheduled'&&S.week>=o.fightWeek)resolveAIOrder(o,evts);
  });
}

// ── Money from a player fight, shown before it hits the ledger
function settleFight(fight,result){
  if(fight._settle)return fight._settle;
  const myF=fight.fa.myFighter?fight.fa:fight.fb,opp=myF===fight.fa?fight.fb:fight.fa;
  const win=result.winner===myF&&!result.draw;
  const ctx=titleContext(fight.fa,fight.fb,fight);
  let tv=fightTV(fight,ctx);if(fight.billing)tv={...tv,fee:Math.round((tv.fee||0)*.25),counts:false,tentpole:false,blockPPV:true};const ppvCal=!fight.billing&&ppvScore(fight.fa,fight.fb,ctx)>=PPV_MIN;
  const ppv0=tv.blockPPV?null:ppvRoll(ppvScore(fight.fa,fight.fb,ctx));
  const ppv=ppv0&&(tv.ppvMult||1)>1?{buys:Math.round(ppv0.buys*tv.ppvMult/1000)*1000,gross:Math.round(ppv0.gross*tv.ppvMult)}:ppv0;
  const hype=fight.fw?Math.round(fight.fw.hype):0;
  if(ppv&&hype){ppv.buys=Math.round(ppv.buys*(1+hype/250)/1000)*1000;ppv.gross=Math.round(ppv.buys*PPV_PRICE);}
  const promoter=fight.promoter==='player'||(fight.venue&&!fight.promoter);
  const L=[],p=fight.purse;
  const cut=cutOf(myF);
  if(isBoxer()&&myF.boxer)return fight._settle=boxerSettle(fight,result,{myF,opp,win,cut,ppv,tv,ctx,hype});
  if(win&&!result.draw)L.push({l:`Commission — ${pct(cut)} of ${myF.name}'s ${money(p)} purse`,v:Math.round(p*cut),k:`${myF.name} WIN (${pct(cut)})`});
  else if(result.draw)L.push({l:`Commission — ${pct(cut)} of ${myF.name}'s ${money(p)} purse (draw)`,v:Math.round(p*cut),k:`${myF.name} DRAW (${pct(cut)})`});
  else{L.push({l:`Commission — ${pct(cut)} of ${myF.name}'s ${money(p)} purse (paid win or lose)`,v:Math.round(p*cut),k:`${myF.name} purse (${pct(cut)})`});L.push({l:`Loss — camp & medical costs (10% of purse)`,v:-Math.round(p*.1),k:`${myF.name} loss costs`});}
  if(myF.optOwed&&myF.optOwed.left>0){fight._optCharged=true;L.push({l:`Option fight — ${myF.optOwed.by} co-promote: ${Math.round(OPT_SHARE*100)}% of your commission`,v:-Math.round(p*cut*OPT_SHARE),k:`Option fight share — ${myF.optOwed.by}`});}
  if(promoter){
    if(fight.bidTotal){
      L.push({l:'Purse bid — full purse paid to both fighters',v:-fight.bidTotal,k:'Purse bid payout'});
      if(ctx.title)L.push({l:`${fight.orgIdx!=null?ORGS[fight.orgIdx]:'Sanctioning'} sanctioning fee (3% of purse)`,v:-Math.round(fight.bidTotal*SANCTION_FEE),k:'Sanctioning fee'});
    }
    if(fight.venue){
      const mult=(myF.trait?.gateBonus||1)*starGateMulti(myF)*(1+hype/300);
      L.push({l:`Gate — ${fight.attend.toLocaleString()} fans at ${fight.venue.name}`,v:Math.round(fight.revenue*mult),k:`Gate: ${fight.venue.name}`});
      {const C=commOf(fightLoc(fight)),t=Math.round(fight.revenue*mult*C.tax);if(t)L.push({l:`${C.name} — gate tax ${Math.round(C.tax*100)}%`,v:-t,k:'Commission gate tax'});}
      if(fight.rentPaid===false)L.push({l:`Venue rent — ${fight.venue.name}`,v:-fight.venue.rent,k:`Rent: ${fight.venue.name}`});
    }
    if(ppv)L.push({l:`PPV — ${ppv.buys.toLocaleString()} buys × $${PPV_PRICE} · promoter net 0.4%`,v:Math.round(ppv.gross*PPV_PROMOTER),k:'PPV revenue'});
  } else if(ppv&&(myF.starPower||0)>=(opp.starPower||0)){
    L.push({l:`PPV upside — A-side bonus on ${money(ppv.gross)} gross · your ${pct(cut)}`,v:Math.round(ppv.gross*PPV_ASIDE*cut),k:`PPV upside (${pct(cut)})`});
  } else if(ppv)L.push({l:`PPV — ${ppv.buys.toLocaleString()} buys (B-side: no PPV share)`,v:0});
  const viewers=tvViewers(tv,fight,ctx,result);
  if(hype>=10)L.push({l:`Fight-week hype ${hype} — audience +${Math.round(hype/2)}%${ppv?`, PPV buys +${Math.round(hype/2.5)}%`:''}${fight.venue?`, gate +${Math.round(hype/3)}%`:''}`,v:0});
  if(ppvCal&&tv.blockPPV)L.push({l:`No pay-per-view — streamed to ${tv.label} subscribers`,v:0});
  if(tv.fee)L.push({l:tv.kind==='deal'?`Broadcast rights — ${tv.label}${fight.billing?' · undercard slot':''}${tv.tentpole?' · tentpole event (2× fee)':''}${!tv.counts&&!fight.billing?' · below deal standard (half fee)':''}`:`Broadcast rights — spot sale to ${tv.label}`,v:tv.fee,k:`TV rights: ${tv.label}`});
  if(tv.kind==='deal'&&!fight.billing&&viewers>=S.tv.deal.target)L.push({l:`Ratings bonus — ${fmtV(viewers)} viewers beat the ${fmtV(S.tv.deal.target)} target`,v:S.tv.deal.ratingsBonus,k:'TV ratings bonus'});
  if(fight.tvReq&&tv.kind==='deal'&&tv.net.id===fight.tvReq.net)L.push({l:`Network request bonus — ${tv.label} got the fight it asked for`,v:fight.tvReq.bonus,k:'TV request bonus'});
  if(fight.coPromo)L.push({l:'Co-promotion — your half of the event revenue',v:Math.round(fight.purse*.3),k:'Co-promotion share'});
  if(fight.showdown&&fight.stake&&!result.draw)L.push({l:`Side bet with Cyrus Vane`,v:win?fight.stake:-fight.stake,k:'Showdown side bet'});
  {const iv=sstInvLine(L);if(iv)L.push(iv);}
  return fight._settle={lines:L,total:L.reduce((t,x)=>t+x.v,0),ppv,win,ctx,tv,viewers};
}

// ── Rematch clauses
function makeRematchOffer(me,them,forced){
  const d=me.dIdx;const fw=Math.max(S.week+10,me.coolUntil+4,them.coolUntil+4);
  const purse=Math.round(calcPurse(Math.min(me.rank,them.rank),d,true)*(forced?1.2:1.15));
  S.offers=S.offers.filter(o=>o.fighter!==me);
  S.offers.push({fighter:me,opp:them,purse,desc:forced?`IMMEDIATE REMATCH — ${them.name} exercises his rematch clause`:`REMATCH CLAUSE — run it back for the ${DIVS[d].name} title`,
    wl:0,eligible:true,isTitle:true,fw,cw:fw-S.week,exp:S.week+(forced?4:3),counter:false,isRematch:true,forced:!!forced});
  if(forced){log(`🔁 ${them.name} triggers his rematch clause — ${me.name} must face him again (or buy him out).`,'red');toast(`🔁 Rematch clause exercised — ${me.name} vs ${them.name}`,'r',6000);}
  else{log(`🔁 Your rematch clause is live — ${me.name} can run it back with ${them.name} for the belt.`,'blue');toast(`🔁 Rematch clause available for ${me.name}`,'b',5000);}
}

// ── Fight night: fights must be settled before the week moves on
function dueFights(){return S.card.filter(f=>f.isMine&&f.fightWeek!=null&&f.fightWeek<=S.week);}
function removeFromCard(f){const i=S.card.indexOf(f);if(i>=0)S.card.splice(i,1);[f.fa,f.fb].forEach(x=>{if(x){x.fwEdge=0;x.drained=false;}});}
let fnResults=[];
function openFightNight(){
  dueFights().forEach(f=>{if(!(f.fw&&f.fw.done))finishFightWeek(f);});
  // Fighters who are suspended or injured are withdrawn
  dueFights().forEach(f=>{
    const me=f.fa.myFighter?f.fa:f.fb,opp0=me===f.fa?f.fb:f.fa;
    if(me.coolUntil>S.week||(me.drugBan||0)>S.week||(opp0.drugBan||0)>S.week||(opp0.medSusp||0)>S.week){
      removeFromCard(f);f.fa.bookedOnCard=f.fb.bookedOnCard=false;
      if(f.orderId){const o=S.orders.find(x=>x.id===f.orderId);if(o){const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+4;cancelOrder(o);}}
      log(`❌ ${me.name} withdraws from the ${f.fa.name} vs ${f.fb.name} fight — not medically cleared.`,'red');
      fnResults.push(`❌ ${me.name} withdrawn — not medically cleared`);tvLetDown();
    }
  });
  dueFights().forEach(f=>runHouseBouts(f));
  const due=dueFights().sort((x,y)=>billOrder(x)-billOrder(y)),body=document.getElementById('fn-body');
  let html=fnResults.length?`<div class="fn-results">${fnResults.map(r=>`<div>${r}</div>`).join('')}</div>`:'';
  if(!due.length){
    html+=`<div class="snote">All of tonight's fights are settled. Advance when you're ready.</div><button class="btn g" id="fn-done" style="width:100%;padding:9px;font-size:calc(15px * var(--fs,1))">CONTINUE</button>`;
    body.innerHTML=html;fnResults=[];
    document.getElementById('fn-done').onclick=()=>{document.getElementById('fn-bg').classList.remove('on');renderAll();};
    body.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>openReport(+b.dataset.rep));
    document.getElementById('fn-bg').classList.add('on');return;
  }
  html+=`<div class="snote">Your fighters are on tonight. Watch it live and work the corner — or let your trainer handle it and get the result.</div>`;
  html+=due.map((f,i)=>{
    const bill=fightBill(f);
    return `<div class="fn-fight">
      <div style="flex:1"><div style="font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;font-size:calc(13px * var(--fs,1));letter-spacing:1px;color:var(--gold)">${bill.label||DIVS[f.fa.dIdx].name.toUpperCase()}</div>
        <div style="font-weight:700;font-size:calc(15px * var(--fs,1))">${f.fa.name} <span class="hs-rec">${recTxt(f.fa)}</span> <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">vs</span> ${f.fb.name} <span class="hs-rec">${recTxt(f.fb)}</span></div>
        <div style="margin-top:3px">${fightChips(f,bill)}</div></div>
      <div style="display:flex;flex-direction:column;gap:5px"><button class="btn p" data-fnw="${i}">▶ WATCH LIVE</button><button class="btn" data-fns="${i}">⏩ SIM RESULT</button></div>
    </div>`;}).join('');
  body.innerHTML=html;
  body.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>openReport(+b.dataset.rep));
  body.querySelectorAll('[data-fnw]').forEach(b=>b.onclick=()=>{
    const f=due[+b.dataset.fnw];document.getElementById('fn-bg').classList.remove('on');
    runHUD(f.fa,f.fb,f,res=>{processFight(f,res);removeFromCard(f);renderAll();});
  });
  body.querySelectorAll('[data-fns]').forEach(b=>b.onclick=()=>{
    const f=due[+b.dataset.fns];const me=f.fa.myFighter?f.fa:f.fb;
    const res=simulate(f.fa,f.fb,f);const st=settleFight(f,res);
    processFight(f,res);removeFromCard(f);
    const rp=repOf(S.week,f.fa.id,f.fb.id),more=rp?` <button class="linkbtn" data-rep="${rp.id}">📊 Round by round</button>`:'';
    fnResults.push(res.draw?`🤝 ${res.fa.name} and ${res.fb.name} — ${res.method}${cardsTxt(res)} · ${st.total>=0?'+':''}${money(st.total)}`:`${res.winner===me?'✅':'❌'} ${res.winner.name} def. ${res.loser.name} — ${res.method}${cardsTxt(res)}${res.koRnd?' Rd '+res.koRnd:''} · ${st.total>=0?'+':''}${money(st.total)}${st.ppv?` · ${st.ppv.buys.toLocaleString()} PPV buys`:''}${st.viewers?` · 📺 ${fmtV(st.viewers)} viewers`:''}`+more);
    openFightNight();
  });
  document.getElementById('fn-bg').classList.add('on');
}

// ── Purse bid screen
function openPurseBid(o){
  const A=fById(o.aId),B=fById(o.bId),side=orderPlayerSide(o);if(!side)return;
  const me=side==='a'?A:B,share=side==='a'?o.split[0]:o.split[1];
  const min=bidMinimum(o),maxAff=Math.floor(S.cash*4/1000)*1000;
  const max=Math.max(min,Math.min(Math.round(o.purseTotal*3/1000)*1000,maxAff));
  const canBid=maxAff>=min;
  const v=bestVenue(),g=crowdGate(v,hometown(me),A,B);
  const ctx=titleContext(A,B,{titleType:o.type});const sc=ppvScore(A,B,ctx);
  const gate=Math.round(g.rev*(me.trait?.gateBonus||1)*starGateMulti(me));
  const ppvShare=sc>=PPV_MIN?Math.round(ppvBuys(sc)*PPV_PRICE*PPV_PROMOTER):0;
  document.getElementById('bid-hdr').textContent=`🔨 PURSE BID — ${ORGS[o.oi]} ${DIVS[o.d].name} ${ORDER_LABEL[o.type]}`;
  const body=document.getElementById('bid-body');
  body.innerHTML=`
    <div style="font-weight:700;font-size:calc(15px * var(--fs,1));margin-bottom:2px">${A.name} <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">vs</span> ${B.name}</div>
    <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-bottom:10px">Sealed bids. Highest bid wins the right to promote — and pays the whole purse. Split ${Math.round(o.split[0]*100)}/${Math.round(o.split[1]*100)} (${me.name}: ${Math.round(share*100)}%). Minimum bid ${money(min)} · market value ${money(o.purseTotal)}.</div>
    <div class="bid-proj">
      <div class="ptitle" style="margin-bottom:4px">IF YOU WIN THE BID</div>
      <div class="pf-row"><span class="pf-lbl">Gate — ${g.att.toLocaleString()} fans at ${v.name}</span><span class="pf-val" style="color:var(--green)">+${money(gate)}</span></div>
      <div class="pf-row"><span class="pf-lbl">Venue rent</span><span class="pf-val" style="color:var(--red)">-${money(v.rent)}</span></div>
      <div class="pf-row"><span class="pf-lbl">${sc>=PPV_MIN?`PPV — est. ${ppvBuys(sc).toLocaleString()} buys (promoter net)`:'PPV — not big enough for pay-per-view yet'}</span><span class="pf-val" style="color:var(--green)">${ppvShare?'+'+money(ppvShare):'—'}</span></div>
      <div class="pf-row"><span class="pf-lbl">Your bid (whole purse) + 3% sanctioning fee</span><span class="pf-val" style="color:var(--red)" id="bid-cost"></span></div>
      <div class="pf-row"><span class="pf-lbl">Your ${pct(cutOf(me))} of ${me.name}'s share</span><span class="pf-val" style="color:var(--green)" id="bid-comm"></span></div>
      <div class="pf-row" style="border-top:1px solid var(--border);margin-top:4px;padding-top:4px"><span class="pf-lbl"><b>Projected result — win / loss</b></span><span class="pf-val" id="bid-net"></span></div>
    </div>
    ${canBid?`<div style="margin:12px 0 4px;display:flex;justify-content:space-between;font-size:calc(13.5px * var(--fs,1))"><span>Your sealed bid</span><b style="font-family:'Share Tech Mono',monospace;color:var(--gold);font-size:calc(16px * var(--fs,1))" id="bid-amt"></b></div>
      <input type="range" class="wage-sl" id="bid-sl" min="${min}" max="${max}" step="1000" value="${min}"/>
      <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:10px">You must be able to lodge a 25% deposit — max bid ${money(max)}.</div>`
      :`<div class="snote" style="border-left-color:var(--red);margin-top:10px">You can't cover the 25% deposit on the minimum bid (${money(min)}). You can still let the rivals bid.</div>`}
    <div style="display:flex;gap:8px" id="bid-btns">
      ${canBid?'<button class="btn g" id="bid-go" style="flex:1;padding:9px;font-size:calc(15px * var(--fs,1))">🔨 SUBMIT SEALED BID</button>':''}
      <button class="btn" id="bid-pass" style="flex:1;padding:9px">DON'T BID — OPEN THE ENVELOPES</button>
    </div>
    <div id="bid-reveal"></div>`;
  const upd=()=>{
    const x=+document.getElementById('bid-sl').value,comm=Math.round(x*share*cutOf(me)),cost=x+Math.round(x*SANCTION_FEE);
    const base=gate-v.rent+ppvShare-cost;
    document.getElementById('bid-amt').textContent=money(x);
    document.getElementById('bid-cost').textContent='-'+money(cost);
    document.getElementById('bid-comm').textContent='+'+money(comm);
    const w=base+comm,l=base+comm-Math.round(x*share*.1);
    document.getElementById('bid-net').innerHTML=`<span style="color:${w>=0?'var(--green)':'var(--red)'}">${w>=0?'+':''}${money(w)}</span> / <span style="color:${l>=0?'var(--green)':'var(--red)'}">${l>=0?'+':''}${money(l)}</span>`;
  };
  if(canBid){document.getElementById('bid-sl').oninput=upd;upd();}
  const go=amt=>{
    const res=runPurseBid(o,amt);applyBidResult(o,res);
    document.getElementById('bid-btns').remove();document.getElementById('bid-sl')?.setAttribute('disabled','');
    const rv=document.getElementById('bid-reveal');rv.innerHTML='<div class="ptitle" style="margin:12px 0 6px">OPENING THE ENVELOPES…</div>';
    res.order.forEach((bd,i)=>setTimeout(()=>{
      const r=document.createElement('div');r.className='bid-row'+(bd.me?' me':'');
      r.innerHTML=`<span>✉ ${bd.name}</span><b>${money(bd.amt)}</b>`;rv.appendChild(r);
    },500*(i+1)));
    setTimeout(()=>{
      rv.querySelectorAll('.bid-row').forEach(r=>{if(r.querySelector('b').textContent===money(res.w.amt)&&r.textContent.includes(res.w.name))r.classList.add('win');});
      const out=document.createElement('div');out.style.cssText='margin-top:10px';
      out.innerHTML=`<div class="snote" style="border-left-color:${res.w.me?'var(--green)':'var(--blue)'}">${res.w.me?`<b style="color:var(--green)">YOU WIN THE PURSE BID.</b> Syndicate HQ promotes this fight at ${v.name}. You pay ${money(res.w.amt)} on fight night.`:`<b>${res.w.name}</b> wins with ${money(res.w.amt)}. ${me.name}'s share: ${money(res.w.amt*share)}.`}</div>
        <button class="btn g" id="bid-close" style="width:100%;padding:8px">DONE</button>`;
      rv.appendChild(out);
      document.getElementById('bid-close').onclick=()=>{document.getElementById('bid-bg').classList.remove('on');chkGoals();renderAll();};
    },500*(res.order.length+1)+300);
  };
  document.getElementById('bid-go')&&(document.getElementById('bid-go').onclick=()=>go(+document.getElementById('bid-sl').value));
  document.getElementById('bid-pass').onclick=()=>go(null);
  document.getElementById('bid-bg').classList.add('on');
}

// ── Orders panel (Offers tab) and player decisions
function orderCardsHTML(){
  const mine=S.orders.filter(o=>o.status==='negotiating'&&orderPlayerSide(o));
  if(!mine.length)return '';
  return `<div class="ptitle" style="margin-bottom:6px">📜 SANCTIONING BODY ORDERS</div>`+mine.map(o=>{
    const A=fById(o.aId),B=fById(o.bId),side=orderPlayerSide(o),me=side==='a'?A:B,them=side==='a'?B:A;
    const share=side==='a'?o.split[0]:o.split[1],b=S.belts[o.d][o.oi];
    const champMine=o.type==='mandatory'&&side==='a';
    const fee=Math.round(o.purseTotal*.2/500)*500;
    const role=o.type==='mandatory'?(champMine?'Your champion must defend against the mandatory challenger.':`${me.name} is the mandatory challenger — a guaranteed title shot.`)
      :o.type==='vacant'?'The belt is vacant — the winner is champion.':`The full champion is sidelined — the winner becomes interim champion and his mandatory.`;
    return `<div class="offer order-card">
      <div class="of-icon">📜</div>
      <div class="of-text">
        <strong>${ORGS[o.oi]} ${ORDER_LABEL[o.type]} ORDERED — ${DIVS[o.d].name}</strong><br/>
        ${nb(me.nat)} ${me.name} <span style="color:var(--dim)">vs</span> ${nb(them.nat)} ${them.name}${o.type==='mandatory'?` <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">(champion: ${A.name})</span>`:''}<br/>
        <span style="color:var(--dim)">${role}</span><br/>
        Market purse ${money(o.purseTotal)} · split ${Math.round(o.split[0]*100)}/${Math.round(o.split[1]*100)} · <b style="color:var(--green)">${me.name}: ${money(o.purseTotal*share)}</b> (your ${pct(cutOf(me))}: ${money(o.purseTotal*share*cutOf(me))})<br/>
        ${o.champClause?`<span style="color:var(--blue)">⚖ Champion's terms include an immediate rematch clause.</span><br/>`:''}
        ${o.stepAsideOffer?`<span style="color:var(--orange)">💼 ${A.name}'s team offers ${money(o.stepAsideOffer)} for ${me.name} to step aside.</span><br/>`:''}
        <span class="of-warn">⏳ Deal by ${wkTxt(o.negUntil)} — after that it goes to a purse bid automatically.</span>
      </div>
      <div class="of-acts" style="min-width:150px">
        <button class="btn g" data-oact="sign" data-oid="${o.id}">SIGN AT MARKET</button>
        ${isBoxer()?'':`<button class="btn o" data-oact="bid" data-oid="${o.id}">🔨 PURSE BID</button>`}
        ${champMine&&!(b&&b.stepAsides>=2)?`<button class="btn b" data-oact="stepaside" data-oid="${o.id}">PAY STEP-ASIDE ${money(fee)}</button>`:''}
        ${o.stepAsideOffer?`<button class="btn b" data-oact="takestep" data-oid="${o.id}">TAKE STEP-ASIDE ${money(o.stepAsideOffer)}</button>`:''}
        ${champMine?`<button class="btn r" data-oact="vacate" data-oid="${o.id}">VACATE BELT</button>`:''}
        ${o.type!=='mandatory'?`<button class="btn r" data-oact="withdraw" data-oid="${o.id}">WITHDRAW</button>`:''}
      </div>
    </div>`;}).join('')+'<div style="height:8px"></div>';
}
function orderAction(o,act){
  const A=fById(o.aId),B=fById(o.bId),side=orderPlayerSide(o),me=side==='a'?A:B;
  const b=S.belts[o.d][o.oi],org=ORGS[o.oi];
  if(act==='sign'){scheduleOrderFight(o,{total:o.purseTotal,promoter:'Negotiated deal'});adjM(me,6);toast(`✓ ${org} fight signed — ${A.name} vs ${B.name}`,'g',4000);}
  else if(act==='bid'){openPurseBid(o);return;}
  else if(act==='stepaside'){
    const fee=Math.round(o.purseTotal*.2/500)*500;
    if(S.cash<fee){toast(`Need ${money(fee)} to pay the step-aside fee.`,'r');return;}
    ledger(`Step-aside fee to ${B.name}`,-fee);if(b){b.nextMand=S.week+16;b.stepAsides=(b.stepAsides||0)+1;}
    cancelOrder(o);log(`💼 ${A.name} pays ${B.name} ${money(fee)} to step aside — ${org} mandatory pushed back 16 weeks.`,'blue');
    toast(`💼 Step-aside paid — mandatory delayed to ~${wkTxt(S.week+16)}`,'b',4000);
  }
  else if(act==='takestep'){
    const cut=Math.round(o.stepAsideOffer*cutOf(me));ledger(`Step-aside money — ${me.name} (${pct(cutOf(me))})`,cut);
    if(b)b.nextMand=S.week+12;me.elimFor={d:o.d,oi:o.oi,week:S.week};
    cancelOrder(o);log(`💼 ${me.name} takes ${money(o.stepAsideOffer)} to step aside — stays first in line for the ${org} title.`,'blue');
  }
  else if(act==='vacate'){
    if(!confirm(`Vacate ${me.name}'s ${org} ${DIVS[o.d].name} title?`))return;
    cancelOrder(o);stripBelt(o.d,o.oi,'vacated');gainRep(-4);adjM(me,-8);
  }
  else if(act==='withdraw'){
    me.vacatedWeek=S.week;adjM(me,-5);
    const repl=orgPick(o.d,o.oi,new Set([A.id,B.id,...(b?[b.hId]:[])]));
    if(repl){if(side==='a')o.aId=repl.id;else o.bId=repl.id;o.negUntil=S.week+2;}else cancelOrder(o);
    log(`${me.name} withdraws from the ${org} ${ORDER_LABEL[o.type].toLowerCase()} fight.`,'');
  }
  chkGoals();renderAll();
}
function orderLine(f){
  const o=activeOrderFor(f.id);if(!o)return '';
  const other=fById(o.aId===f.id?o.bId:o.aId);
  return `<div style="margin-top:4px;font-size:calc(13px * var(--fs,1));color:var(--gold)">📜 ${ORGS[o.oi]} ${ORDER_LABEL[o.type]} vs ${other?other.name:'?'} — ${o.status==='negotiating'?`deal by ${wkShort(o.negUntil)}`:`${wkShort(o.fightWeek)}`}</div>`;
}


