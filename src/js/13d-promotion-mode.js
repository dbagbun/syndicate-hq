// ═══════════════════════════════════════════════
// PROMOTION MODE — you run a closed league, UFC-style: an exclusive roster,
// numbered events every few weeks, your own champions and rankings, and a
// slow takeover of the sport measured in legitimacy and market share.
// Your roster is S.myF (myFighter), so the world, rankings and P4P see them.
// ═══════════════════════════════════════════════
const isPromo=()=>S.mode==='promo';
const PR_CAP=40,PR_MAX_BOUTS=7,PR_OH=2000,PR_PPV=.08; // promotion's net share of PPV gross, after the platform and the headliners' cut
const PR_HIDE_TABS=new Set(['card','offers','media','tv','staff','trainers','academy','rivalry','team']);
const PR_ONLY_TABS=new Set(['event','roster','company']);
const PR_GOALS=new Set(['r50','wm','lin','wch']);
const PR_TARGETS=[
  {year:1,label:'Get the promotion off the ground'},
  {year:2,label:'Become a regional force'},
  {year:3,label:'Sign real contenders'},
  {year:4,label:'Run pay-per-view events'},
  {year:5,label:'Take over the sport'},
];
const PR_TIERS=[[0,'Small-Hall Promoter'],[200,'Regional Promotion'],[500,'National Promotion'],[1000,'Major League'],[1700,'Premier Promotion'],[2700,'The Home of Boxing'],[4000,'The Only Show in Town']];
const PR_MILESTONES=[
  {legit:15,icon:'📣',text:'Local press starts covering your events.'},
  {legit:30,icon:'📺',text:'A national broadcaster takes your events seriously — TV money grows.'},
  {legit:50,icon:'🏛',text:'The sanctioning bodies start to worry: your champions are talked about as the real ones.'},
  {legit:70,icon:'🌍',text:'Your promotion is where the best want to fight. Top-10 fighters return your calls.'},
  {legit:90,icon:'👑',text:'Your belt is the one that matters. The sport runs through your promotion.'},
];
function prState(){
  if(!S.pr)S.pr={name:'Syndicate Fighting Championship',abbr:'SFC',legit:5,peak:5,seq:0,next:null,events:[],belts:{},titleHist:[],ms:[],
    stats:{events:0,ppv:0,titleFights:0,champs:0,cancelled:0,bouts:0,bestGate:0,bestBuys:0,peakShare:0}};
  return S.pr;
}
const prBelt=d=>prState().belts[d]||null;
const prChamp=d=>{const b=prBelt(d);return b?fById(b.hId):null;};
function prBeltCount(){return Object.values(prState().belts).filter(Boolean).length;}

// ── Contracts: show money per fight, a win bonus, a signing bonus
function prAsk(f){
  const rk=f.rank||80,sp=f.starPower||0,belts=getBelts(f.id).length;
  let purse=600+Math.pow(Math.max(0,50-rk),1.6)*14+Math.pow(sp,3)*.25+Math.max(0,f.rating-55)*70; // stars cost a fortune
  purse*=(belts?1.6:1)*(DIVS[f.dIdx].prestige||1)*(f.myFighter&&(f.morale||60)<40?1.2:1);
  purse=Math.round(purse/100)*100;
  const fights=f.trait?.id==='veteran'||f.age>=31?3:f.age<=24?5:4;
  return{purse,bonus:Math.round(purse*2/500)*500,fights,legit:prLegitReq(f)};
}
// the best won't sign with a nobody
function prLegitReq(f){
  const rk=f.rank||80;let r=rk<=3?55:rk<=10?35:rk<=20?18:0;
  if(getBelts(f.id).length)r+=15;if((f.starPower||0)>=60)r+=10;
  if(getBelts(f.id).some(b=>prBodyCold(b.org)))r+=10; // the body tells its champion not to sign
  return Math.min(90,r);
}
function prCanSign(f){
  if(f.myFighter||f.retired||!S.fighters.includes(f))return 'unavailable';
  if(S.myF.length>=PR_CAP)return `the roster is full (${PR_CAP})`;
  if(f.stable==='Iron Syndicate'&&releaseFee(f)>0)return 'Iron Syndicate won\'t sell';
  return null;
}
function prSign(f,over,silent){
  const why=prCanSign(f);if(why){if(!silent)toast(`Can't sign ${f.name}: ${why}.`,'r');return false;}
  const a=prAsk(f),P=prState(),fee=releaseFee(f),mult=over?1.5:1,from=f.stable;
  if(P.legit+(over?20:0)<a.legit){if(!silent)toast(`${f.name} wants a bigger stage — needs legitimacy ${a.legit}${over?'':` (or overpay: ${a.legit-20})`}.`,'r',4500);return false;}
  const cost=prSignCost(f,over);
  if(!silent&&S.cash<cost){toast(`Signing ${f.name} costs ${money(cost)}.`,'r');return false;}
  if(cost)ledger(`Signed ${f.name}${fee?` (release fee ${money(fee)})`:''}`,-cost);
  getBelts(f.id).forEach(b=>{stripBelt(b.dIdx,ORGS.indexOf(b.org),`vacated — ${f.name} signs exclusively with ${P.name}`);prBodyStrip(b.org);});
  const rv=fee&&prRivals().find(r=>r.n===from);if(rv){rv.grudge++;if(!silent)log(`⚔ ${rv.n} won't forget you bought ${f.name} out of his contract.`,'red');}
  S.orders.filter(o=>o.aId===f.id||o.bId===f.id).forEach(o=>cancelOrder(o));
  S.offers=S.offers.filter(o=>o.opp!==f);
  if(S.rival&&S.rival.fighters)S.rival.fighters=S.rival.fighters.filter(id=>id!==f.id);
  (S.auctions||[]).forEach(x=>{if(x.fid===f.id)x.done=true;});
  if(f.prSignRank==null)f.prSignRank=f.rank;f.myFighter=true;f.stable=P.name;f.wage=0;f.leavingTo=null;f.prSigned=S.week;f.prRaid=f.prDem=f.prHold=null;f.prLow=0;
  f.contract={fightsTotal:a.fights,fightsRemaining:a.fights,signedWeek:S.week,purse:Math.round(a.purse*mult/100)*100,promo:true,expiredWeek:null};
  if(!S.myF.includes(f))S.myF.push(f);
  adjM(f,over?10:5);
  if(!silent){log(`✍️ ${f.name} (#${f.rank} ${DIVS[f.dIdx].name}) signs with ${P.name}: ${money(f.contract.purse)} a fight, ${a.fights} fights.`,'green');toast(`✍️ ${f.name} signs!`,'g',3500);}
  return true;
}
function prResign(f){
  const a=prAsk(f),cost=prResignCost(f),purse=Math.round(a.purse*(f.prRaid?f.prRaid.mult:1)/100)*100,raid=f.prRaid;
  if(S.cash<cost){toast(`Re-signing ${f.name} costs ${money(cost)}.`,'r');return;}
  ledger(`Re-signed ${f.name}`,-cost);
  f.contract={fightsTotal:a.fights,fightsRemaining:a.fights,signedWeek:S.week,purse,promo:true,expiredWeek:null};
  f.leavingTo=null;f.prRaid=null;
  adjM(f,6);log(`✍️ ${f.name} re-signs${raid?`, turning down ${raid.by}`:''}: ${money(purse)} a fight, ${a.fights} more fights.`,'green');
}
function prRelease(f){
  const c=f.contract&&f.contract.purse||0;
  if(c)ledger(`Released ${f.name} (one purse)`,-c);
  prUnbook(f);departFighter(f,null);
}

// ── Your rankings and champions
function prScore(f){return (f.prW||0)*3-(f.prL||0)*3+(f.prD||0)+f.rating*.6+(f.starPower||0)*.15+(f.streak||0);}
function prRanks(d){
  const ch=prChamp(d);
  const R=S.myF.filter(f=>f.dIdx===d&&f!==ch).sort((a,b)=>prScore(b)-prScore(a));
  return ch&&S.myF.includes(ch)?[ch,...R]:R;
}
const prDivs=()=>[...new Set(S.myF.map(f=>f.dIdx))].sort((a,b)=>a-b);
// how much of the world's top 10 fights for you
function prShare(){
  let n=0,tot=0;DIVS.forEach((_,d)=>{const t=(S.rankings[d]||[]).slice(0,10);tot+=t.length;n+=t.filter(f=>f.myFighter).length;});
  return tot?n/tot:0;
}

// ── Events
function prNewEvent(wk){
  const P=prState();P.seq++;
  const vi=Math.max(0,VENUES.filter(v=>S.rep>=v.minRep).length-1);
  P.next={num:P.seq,wk,venue:prArena()?'own':Math.min(vi,Math.max(0,VENUES.findIndex(v=>v.cap>=Math.max(300,S.myF.length*60))) ),bouts:[],ppv:false};
}
const prEv=()=>prState().next;
function prBookedIds(){const e=prEv();return new Set(e?e.bouts.flatMap(b=>[b.a,b.b]):[]);}
function prUnbook(f){const e=prEv();if(e)e.bouts=e.bouts.filter(b=>b.a!==f.id&&b.b!==f.id);}
function prOkFor(f,wk){
  return f&&f.myFighter&&!(f.injury&&f.injury.until>=wk)&&(f.coolUntil||0)<=wk&&(f.drugBan||0)<=wk&&(f.weightCamp||0)<=wk
    &&!(f.contract&&f.contract.fightsRemaining===0)&&!prHolding(f)&&!(f.prDem&&f.prDem.t==='release');
}
function prFree(f,ev){ev=ev||prEv();return prOkFor(f,ev.wk)&&!prBookedIds().has(f.id);}
function prTitleOk(a,b){
  if(a.dIdx!==b.dIdx)return false;
  const ch=prChamp(a.dIdx);
  if(ch)return ch===a||ch===b;
  const top=prRanks(a.dIdx).slice(0,3);return top.includes(a)&&top.includes(b); // vacant: two of the top three
}
function prAddBout(aId,bId,title,silent){
  const e=prEv(),A=fById(aId),B=fById(bId);
  if(!e||!A||!B||A===B)return false;
  if(e.bouts.length>=PR_MAX_BOUTS){toast(`${PR_MAX_BOUTS} bouts is a full card.`,'r');return false;}
  if(A.dIdx!==B.dIdx){toast('Same division only.','r');return false;}
  if(!prFree(A,e)||!prFree(B,e)){toast('One of them isn\'t available for that date.','r');return false;}
  const ch=prChamp(A.dIdx),t=(ch===A||ch===B)?true:!!title&&prTitleOk(A,B);
  const why=prRefuses(A,B,t)||prRefuses(B,A,t);if(why){if(!silent)toast(why,'r',4500);return false;}
  e.bouts.push({a:A.id,b:B.id,title:t});
  if(t&&e.bouts.length>1){const b=e.bouts.pop();e.bouts.unshift(b);} // title fights headline
  return true;
}
function prRemoveBout(i){const e=prEv();if(e)e.bouts.splice(i,1);}
function prMain(i){const e=prEv();if(!e||!e.bouts[i])return;const b=e.bouts.splice(i,1)[0];e.bouts.unshift(b);}
// the matchmaker: title fights first, then the best available pairings in each division
function prAutoFill(){
  const e=prEv();if(!e)return;
  prDivs().forEach(d=>{
    if(e.bouts.length>=PR_MAX_BOUTS)return;
    const R=prRanks(d).filter(f=>prFree(f,e));
    const ch=prChamp(d);
    if(ch&&R[0]===ch&&R[1])prAddBout(ch.id,R[1].id,true,true);
    else if(!ch&&R.length>=2&&prTitleOk(R[0],R[1]))prAddBout(R[0].id,R[1].id,true,true);
  });
  for(let pass=0;pass<3&&e.bouts.length<PR_MAX_BOUTS;pass++)prDivs().forEach(d=>{
    if(e.bouts.length>=PR_MAX_BOUTS)return;
    const R=prRanks(d).filter(f=>prFree(f,e));
    // the best available pairing nobody refuses
    for(let i=0;i<R.length-1;i++){const j=R.findIndex((x,k)=>k>i&&!prRefuses(R[i],x,false)&&!prRefuses(x,R[i],false));if(j>0&&prAddBout(R[i].id,R[j].id,false,true))return;}
  });
  e.bouts.sort((x,y)=>(y.title-x.title)||(prDraw(y)-prDraw(x)));
}
// how much a fighter is worth to a card: world standing plus fame
const prRq=f=>Math.max(0,100-((f.rank||80)-1)*1.6);
const prDraw=b=>{const A=fById(b.a),B=fById(b.b);if(!A||!B)return 0;
  return ((A.starPower||0)+(B.starPower||0))*.6+(prRq(A)+prRq(B))*.25+(b.title?(prRecog()?27:15):0)+([A,B].filter(f=>p4pPos(f)).length*8)+(A.prsFarewell==='yes'||B.prsFarewell==='yes'?10:0);};
const prW=i=>i===0?1:i===1?.6:.25;
function prRounds(b){const A=fById(b.a);return b.title?(isW(A.dIdx)?10:12):schedRounds(A,fById(b.b),null);}
// the quality of a card, 0-100: the level legitimacy drifts towards
function prQuality(e){
  const bs=e.bouts.filter(b=>fById(b.a)&&fById(b.b));if(!bs.length)return 0;
  let t=0,w=0;bs.forEach((b,i)=>{const A=fById(b.a),B=fById(b.b),ww=i===0?3:i===1?2:1;
    t+=((prRq(A)+prRq(B))/2*.75+((A.starPower||0)+(B.starPower||0))/2*.35+(b.title&&(prRq(A)+prRq(B))/2>40?6:0)+(b.title&&prRecog()?4:0))*ww;w+=ww;});
  return Math.min(100,t/w+Math.min(8,bs.length));
}
// what the night should bring in
function prProject(e){
  const P=prState(),v=prVenue(e),bs=e.bouts.filter(b=>fById(b.a)&&fById(b.b)),T=prTvT(),cl=prClash(e.wk),cut=prClashCut(cl);
  const draw=bs.reduce((t,b,i)=>t+prDraw(b)*prW(i),0)+(e.hype||0);
  const demand=(400+Math.pow(draw,1.7)*3)*(.5+P.legit/100);
  const att=Math.round(Math.min(v.cap*.97,demand)),fill=att/v.cap;
  const gate=Math.round(att*(15+draw*.35)*(v.own?PR_OWN_GATE:1)*(1-cut));
  const tv=Math.round((10000+P.legit*P.legit*18+draw*120)*T.m*prsTvMult()*(1-cut)/500)*500;
  const main=bs[0],A=main&&fById(main.a),B=main&&fById(main.b);
  const ppvScore_=main?ppvScore(A,B,{title:main.title,unif:false,undisputed:false,rematch:false})+Math.round(P.legit/3):0;
  const ppvOk=!!main&&T.ppv&&ppvScore_>=PPV_MIN&&A.rank<=15&&B.rank<=15;
  const buys=e.ppv&&ppvOk?Math.round(ppvBuys(ppvScore_)*(.15+P.legit/200)/1000)*1000:0;
  const ppv=Math.round(buys*PPV_PRICE*PR_PPV);
  const purses=bs.reduce((t,b)=>t+[b.a,b.b].reduce((s,id)=>s+((fById(id).contract||{}).purse||0),0),0);
  const bonus=Math.round(purses/2*.5);
  const prod=1000+800*bs.length+Math.round(v.cap*10)+(e.ppv&&ppvOk?60000:0); // crew, lighting, officials, commission, travel
  return{v,att,fill,gate,tv,buys,clash:cl,cut,ppv,ppvOk,ppvScore:ppvScore_,purses,bonus,prod,rent:v.rent,draw,q:prQuality(e),
    net:gate+(e.ppv&&ppvOk?Math.round(tv*.5):tv)+ppv-purses-bonus-prod-v.rent};
}
function prEventDue(){const e=isPromo()&&prEv();return !!e&&e.wk<=S.week;}

// ── Fight night
let prNight=null;
function openPrEvent(){
  const P=prState(),e=prEv();
  const body=document.getElementById('fn-body');
  if(!e.bouts.length){
    P.stats.cancelled++;P.legit=Math.max(0,P.legit-6);
    log(`❌ ${P.abbr} ${e.num} is cancelled — nobody was booked. The TV partner is furious. Legitimacy −6.`,'red');
    toast(`❌ ${P.abbr} ${e.num} cancelled — no fights booked`,'r',5000);
    prNewEvent(S.week+(P.interval||4));renderAll();return;
  }
  // anyone who got hurt or suspended since booking drops off the card
  e.bouts=e.bouts.filter(b=>{const A=fById(b.a),B=fById(b.b);const ok=A&&B&&A.myFighter&&B.myFighter&&!(A.injury)&&!(B.injury)&&(A.drugBan||0)<=S.week&&(B.drugBan||0)<=S.week;
    if(!ok)log(`❌ ${A?A.name:'?'} vs ${B?B.name:'?'} falls off ${P.abbr} ${e.num}.`,'red');return ok;});
  if(!e.bouts.length){openPrEvent();return;}
  const pj=prProject(e);
  body.innerHTML=`<div class="snote"><b>${P.abbr} ${e.num}</b> — ${pj.v.name}, about ${pj.att.toLocaleString()} fans${e.ppv&&pj.ppvOk?' · 📺 pay-per-view':''}. ${e.bouts.length} bout${e.bouts.length>1?'s':''} on the card.</div>
    ${e.bouts.map((b,i)=>{const A=fById(b.a),B=fById(b.b);return `<div class="fn-fight"><div style="flex:1"><div class="pr-bill">${i===0?'MAIN EVENT':i===1?'CO-MAIN':'UNDERCARD'}${b.title?' · 🏆 '+P.abbr+' '+DIVS[A.dIdx].name.toUpperCase()+' TITLE':''}</div>
      <div style="font-weight:700">${A.name} <span class="hs-rec">${recTxt(A)}</span> <span style="color:var(--dim)">vs</span> ${B.name} <span class="hs-rec">${recTxt(B)}</span></div></div></div>`;}).join('')}
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn p" id="pr-watch" style="flex:1">▶ WATCH THE MAIN EVENT LIVE</button><button class="btn g" id="pr-sim" style="flex:1">⏩ SIM THE WHOLE CARD</button></div>`;
  document.getElementById('fn-bg').classList.add('on');
  document.getElementById('pr-sim').onclick=()=>{prRunCard(false);};
  document.getElementById('pr-watch').onclick=()=>{prRunCard(true);};
}
function prRunCard(watch){
  const e=prEv(),res=[];prNight={e,res};
  e.bouts.slice(1).reverse().forEach(b=>res.unshift({b,r:prFight(b)}));
  const m=e.bouts[0];
  if(!watch){res.unshift({b:m,r:prFight(m)});prFinish();return;}
  document.getElementById('fn-bg').classList.remove('on');
  const A=fById(m.a),B=fById(m.b);
  const fight={fa:A,fb:B,neutral:true,isMine:false,isTitle:false,rounds:prRounds(m),beltStake:[],venue:null,sceneVenue:prVenue(e),promoTitle:m.title?prState().abbr:null,fightWeek:S.week};
  runHUD(A,B,fight,r=>{res.unshift({b:m,r:prApply(m,r)});prFinish();});
}
function prFight(b){
  const A=fById(b.a),B=fById(b.b);
  const fs=createFight(A,B,null);fs.maxR=prRounds(b);
  while(!fs.winner&&fs.round<fs.maxR)fightRound(fs,aiTactic(fs,'a'),aiTactic(fs,'b'));
  return prApply(b,finalizeFight(fs));
}
// a bout on your card has been fought: records, damage, your belt, contracts
function prApply(b,res){
  const A=fById(b.a),B=fById(b.b),P=prState(),d=A.dIdx;
  recordBout(A,B,res,titleContext(A,B,{beltStake:[]}));awardCand(res,null);
  const last=res.evts[res.evts.length-1],hpOf=f=>last?(f===res.fa?last.hA:last.hB):50;
  P.stats.bouts++;S.totalFights++;
  if(res.draw){drawRecord(A,B,res);[A,B].forEach(f=>{f.prD=(f.prD||0)+1;applyFightDamage(f,hpOf(f),res.method,true);boostStar(f,b.title?3:1);});}
  else{
    const w=res.winner,l=res.loser;
    w.wins++;tallyKO(w,res.method);l.losses++;w.streak=(w.streak||0)+1;l.streak=0;w.prW=(w.prW||0)+1;l.prL=(l.prL||0)+1;
    [w,l].forEach((x,i)=>{x.hist=x.hist||[];x.hist.unshift({week:S.week,opp:(i?w:l).name,r:i?'L':'W',method:res.method});if(x.hist.length>10)x.hist.pop();});
    applyFightDamage(w,hpOf(w),res.method,true);applyFightDamage(l,hpOf(l),res.method,false);
    w.coolUntil=Math.max(w.coolUntil,S.week+calcCD(true,false,w.rank));l.coolUntil=Math.max(l.coolUntil,S.week+calcCD(false,res.method==='KO',l.rank));
    adjM(w,10);adjM(l,-10);boostStar(w,b.title?10:4);boostStar(l,1);
    if(isKO(res.method))S.totalKOs++;S.totalWins++;
  }
  const stopped=/KO/.test(res.method||'');
  [A,B].forEach(f=>{const dmg=100-hpOf(f),lost=!res.draw&&f===res.loser;
    f.wear=Math.min(100,(f.wear||0)+dmg*.1+(lost&&stopped?10:lost?3:0));postFightInjury(f,dmg,lost&&stopped,!lost);
    f.lastFightWk=S.week;if(f.contract&&f.contract.fightsRemaining>0){f.contract.fightsRemaining--;if(!f.contract.fightsRemaining)f.contract.expiredWeek=S.week;}});
  if(b.title){
    P.stats.titleFights++;const old=prBelt(d);
    if(res.draw){if(old)old.def++;}
    else if(old&&old.hId===res.winner.id){old.def++;}
    else{P.belts[d]={hId:res.winner.id,hName:res.winner.name,def:0,wonWeek:S.week};P.stats.champs++;
      P.titleHist.unshift({wk:S.week,d,w:res.winner.name,l:res.loser.name,m:res.method});if(P.titleHist.length>40)P.titleHist.pop();
      log(`🏆 NEW ${P.abbr} ${DIVS[d].name.toUpperCase()} CHAMPION: ${res.winner.name} beats ${res.loser.name} by ${res.method}.`,'hot');}
  }
  return res;
}
function prFinish(){
  const P=prState(),{e,res}=prNight,pj=prProject(e);
  const ppvOn=e.ppv&&pj.ppvOk,buys=ppvOn?Math.max(20000,Math.round(pj.buys*(.8+Math.random()*.4)/1000)*1000):0,ppvRev=Math.round(buys*PPV_PRICE*PR_PPV);
  let bonus=0;res.forEach(x=>{if(!x.r.draw){const w=x.r.winner;bonus+=Math.round(((w.contract||{}).purse||0)*.5);}});
  const lines=[['Gate',pj.gate],['TV rights',ppvOn?Math.round(pj.tv*.5):pj.tv],['Pay-per-view',ppvRev],['Fighter purses',-pj.purses],['Win bonuses',-bonus],['Production',-pj.prod],['Venue rent',-pj.rent]];
  const stk=prsStakeLine(lines);if(stk)lines.push(stk);
  lines.forEach(([k,v])=>{if(v)ledger(`${P.abbr} ${e.num} — ${k}`,v);});
  const net=lines.reduce((t,x)=>t+x[1],0);
  // how good was the night?
  const comp=res.filter(x=>isDec(x.r.method)||(x.r.koRnd||0)>=6).length;
  const score=pj.q+comp+(ppvOn?5:0)+(pj.fill>.85?3:0);
  const before=P.legit;P.legit=Math.max(0,Math.min(100,P.legit+(Math.min(100,score)-P.legit)*.09));P.peak=Math.max(P.peak,P.legit);
  P.stats.events++;if(ppvOn){P.stats.ppv++;S.ppvHeadlined=(S.ppvHeadlined||0)+1;}P.stats.bestGate=Math.max(P.stats.bestGate,pj.gate);P.stats.bestBuys=Math.max(P.stats.bestBuys,buys);
  S.eventsPromoted=(S.eventsPromoted||0)+1;
  const sum={num:e.num,wk:S.week,venue:pj.v.name,att:pj.att,net,buys,legit:Math.round(P.legit),main:res[0]?`${res[0].r.fa.name} v ${res[0].r.fb.name}`:'',bouts:res.map(x=>({t:x.b.title,a:x.r.fa.name,b:x.r.fb.name,w:x.r.draw?null:x.r.winner.name,m:x.r.method,r:x.r.koRnd||null}))};
  P.events.unshift(sum);if(P.events.length>30)P.events.pop();
  log(`🎪 ${P.abbr} ${e.num} at ${pj.v.name}: ${pj.att.toLocaleString()} fans${buys?`, ${buys.toLocaleString()} PPV buys`:''} — ${net>=0?'profit':'loss'} ${money(Math.abs(net))}. Legitimacy ${Math.round(before)} → ${Math.round(P.legit)}.`,net>=0?'green':'red');
  prBizAfter(e,pj,res,Math.min(100,score));prsAfter(e,pj,res);
  prNewEvent(S.week+(P.interval||4));prNight=null;
  rebuildR();chkGoals();saveGame();
  const body=document.getElementById('fn-body');
  body.innerHTML=`<div class="snote"><b>${P.abbr} ${sum.num} — results</b> · ${sum.att.toLocaleString()} fans${buys?` · ${buys.toLocaleString()} PPV buys`:''} · legitimacy ${Math.round(before)} → ${Math.round(P.legit)}</div>
    <div class="fn-results">${sum.bouts.map(x=>`<div>${x.t?'🏆 ':''}${x.w?`<b>${x.w}</b> def. ${x.w===x.a?x.b:x.a}`:`${x.a} and ${x.b} draw`} — ${x.m}${x.r?' Rd '+x.r:''}</div>`).join('')}</div>
    <div class="pr-money">${lines.filter(x=>x[1]).map(([k,v])=>`<div class="kv"><span>${k}</span><b class="${v<0?'neg':'pos'}">${v<0?'−':'+'}${money(Math.abs(v))}</b></div>`).join('')}<div class="kv"><span><b>Night's result</b></span><b class="${net<0?'neg':'pos'}">${net<0?'−':'+'}${money(Math.abs(net))}</b></div></div>
    <button class="btn g" id="fn-done" style="width:100%;padding:9px;margin-top:8px">CONTINUE</button>`;
  document.getElementById('fn-bg').classList.add('on');
  document.getElementById('fn-done').onclick=()=>{document.getElementById('fn-bg').classList.remove('on');renderAll();};
}

// ── Weekly
function prTick(evts){
  if(!isPromo())return;
  const P=prState();
  S.rep=Math.max(1,Math.round(P.legit));
  if(!P.next)prNewEvent(S.week+(P.interval||4));
  Object.keys(P.belts).forEach(d=>{const b=P.belts[d];if(b&&!S.myF.some(f=>f.id===b.hId)){log(`The ${P.abbr} ${DIVS[d].name} title is vacant — ${b.hName} has left the promotion.`,'red');delete P.belts[d];}});
  S.myF.forEach(f=>{if(S.week-(f.lastFightWk||f.prSigned||0)>20)adjM(f,-.8);});
  prBizTick(evts);
  const sh=prShare();P.stats.peakShare=Math.max(P.stats.peakShare,sh);
  PR_MILESTONES.forEach(m=>{if(P.legit>=m.legit&&!P.ms.includes(m.legit)){P.ms.push(m.legit);milestone(m.icon,m.text);log(`${m.icon} ${m.text}`,'hot');if(evts)evts.push(`${m.icon} Legitimacy ${m.legit}`);}});
}
function prInbox(items){
  if(!isPromo())return;const e=prEv(),P=prState();if(!e)return;
  const wo=e.wk-S.week;
  if(S.myF.length<4)items.push({type:'urg',icon:'✍️',title:S.myF.length?`ONLY ${S.myF.length} FIGHTER${S.myF.length>1?'S':''} ON YOUR ROSTER`:'YOUR ROSTER IS EMPTY',desc:`${P.abbr} ${e.num} is on ${wkTxt(e.wk)}. Sign at least two fighters in the same division to make a fight — free agents and journeymen come cheap.`,btns:[{l:'SIGN FIGHTERS',c:'g',fn:()=>setTab('market')}]});
  if(!e.bouts.length&&wo<=2)items.push({type:'urg',icon:'🎪',title:`${P.abbr} ${e.num} HAS NO FIGHTS — ${wkTxt(e.wk).toUpperCase()}`,desc:'Book a card or the event is cancelled and your legitimacy takes a hit.',btns:[{l:'🤖 LET THE MATCHMAKER FILL IT',c:'g',fn:()=>prAutoFill()},{l:'OPEN THE EVENT',c:'b',fn:()=>setTab('event')}]});
  else if(wo<=0)items.push({type:'urg',icon:'🎪',title:`FIGHT NIGHT — ${P.abbr} ${e.num}`,desc:'Advance the week to put the show on.',act:'event'});
  prBizInbox(items);
  if(e.bouts.length&&wo>0&&e.bouts.length<3&&wo<=3)items.push({type:'wrn',icon:'🎪',title:`${P.abbr} ${e.num} — ONLY ${e.bouts.length} BOUT${e.bouts.length>1?'S':''}`,desc:'A thin card draws a thin crowd.',act:'event'});
}
function prStart(spec){
  S.mode='promo';const P=prState();
  P.name=spec.name||P.name;P.abbr=(spec.abbr||P.abbr).toUpperCase().slice(0,5);P.interval=4;
  S.baseOH=PR_OH;
  // the founding roster (optional): four journeymen and prospects in each of your home divisions
  P.home=(spec.divs||[6,8,4]).slice();
  if(spec.founding)P.home.forEach(d=>{
    S.rankings[d].filter(f=>!f.myFighter&&f.rank>=45&&f.rank<=100&&!getBelts(f.id).length&&!f.apex&&f.age<34&&f.stable!=='Iron Syndicate').sort(()=>Math.random()-.5).slice(0,4)
      .forEach(f=>{prSign(f,false,true);});
  });
  S.rep=P.legit;prNewEvent(S.week+(spec.founding?4:6));rebuildR();
}

// ── Screens
function prEventHTML(){
  const P=prState(),e=prEv();if(!e)return '';
  const pj=prProject(e),avail=VENUES.map((v,i)=>({v,i})).filter(x=>S.rep>=x.v.minRep),own=prArena(),T=prTvT();
  const rows=e.bouts.map((b,i)=>{const A=fById(b.a),B=fById(b.b);if(!A||!B)return '';return `<div class="pr-bout">
      <div class="pr-bill">${i===0?'MAIN EVENT':i===1?'CO-MAIN':'UNDERCARD'} · ${DIVS[A.dIdx].abbr} · ${prRounds(b)} RDS${b.title?` · 🏆 ${prChamp(A.dIdx)?'TITLE':'VACANT TITLE'}`:''}</div>
      <div class="pr-vs"><span>${nb(A.nat)} ${A.name} <span class="hs-rec">${recTxt(A)}</span> ${stanceTag(A)}</span><em>vs</em><span>${nb(B.nat)} ${B.name} <span class="hs-rec">${recTxt(B)}</span> ${stanceTag(B)}</span></div>
      <div class="pr-bacts">${i?`<button class="linkbtn" data-prmain="${i}">make main event</button>`:''}<button class="linkbtn" data-prdel="${i}">remove</button></div></div>`;}).join('');
  const divOpts=prDivs().map(d=>`<option value="${d}">${DIVS[d].name}</option>`).join('');
  return `<section class="hero-poster${e.bouts.some(b=>b.title)?' title':''}"><div class="hp-top"><span class="hp-bill">${P.abbr} ${e.num}</span><span class="hp-when">${e.wk-S.week<=0?'Fight night is this week':`${wkTxt(e.wk)} · in ${e.wk-S.week} week${e.wk-S.week>1?'s':''}`}</span></div>
    <div class="pr-venue">Date <select id="pr-date">${prDateOpts().map(w=>{const c=prClash(w);return `<option value="${w}"${w===e.wk?' selected':''}>${wkTxt(w)}${c?` — ⚔ ${c.abbr} show`:''}</option>`;}).join('')}</select>
      Venue <select id="pr-venue">${own?`<option value="own"${e.venue==='own'?' selected':''}>🏟 ${own.name} — ${own.cap.toLocaleString()} seats, yours</option>`:''}${avail.map(x=>`<option value="${x.i}"${x.i===e.venue?' selected':''}>${x.v.name} — ${x.v.cap.toLocaleString()} seats, rent ${money(x.v.rent)}</option>`).join('')}</select>
      ${pj.ppvOk?`<label class="pr-ppv"><input type="checkbox" id="pr-ppv"${e.ppv?' checked':''}> 📺 Pay-per-view</label>`:`<span class="pr-hint">${T.ppv?'PPV needs two world top-15 fighters and a big draw in the main event':`No pay-per-view on ${T.n}`}</span>`}</div>
    ${pj.clash?`<div class="pr-warn">⚔ ${pj.clash.n} run ${pj.clash.abbr} on the same night — about ${Math.round(pj.cut*100)}% off your gate and TV. Move the date to avoid it.</div>`:''}
    ${T.gap<99?`<div class="pr-hint" style="margin:2px 0 6px">📺 ${T.n}: ${T.bouts}+ bouts${prState().lastEv!=null?`, no later than ${wkTxt(prState().lastEv+T.gap)}`:''}${(e.bouts.length<T.bouts&&(e.bouts.length||e.wk-S.week<=2))||prState().lastEv!=null&&e.wk>prState().lastEv+T.gap?' — <b style="color:var(--red)">you\'ll be fined</b>':''}.</div>`:''}
    ${rows||'<div class="hp-empty">No fights booked yet.</div>'}
    <div class="pr-add">${e.bouts.length<PR_MAX_BOUTS?`<select id="pr-d">${divOpts}</select><select id="pr-a"></select><span>vs</span><select id="pr-b"></select><label class="pr-tt"><input type="checkbox" id="pr-t"> title</label><button class="btn g" id="pr-addb">ADD BOUT</button>`:''}<button class="btn" id="pr-auto">🤖 MATCHMAKER: FILL THE CARD</button>${e.bouts.length?'<button class="btn" id="pr-poster">🖼 EVENT POSTER</button>':''}</div>
    <div class="pr-proj"><div class="kv"><span>Card quality</span><b>${Math.round(pj.q)} <span style="color:var(--dim)">(legitimacy drifts towards it)</span></b></div><div class="kv"><span>Crowd</span><b>~${pj.att.toLocaleString()} (${Math.round(pj.fill*100)}%)</b></div><div class="kv"><span>Gate</span><b class="pos">+${money(pj.gate)}</b></div>
      <div class="kv"><span>TV rights</span><b class="pos">+${money(e.ppv&&pj.ppvOk?pj.tv*.5:pj.tv)}</b></div>${e.ppv&&pj.ppvOk?`<div class="kv"><span>PPV (~${pj.buys.toLocaleString()} buys)</span><b class="pos">+${money(Math.round(pj.buys*PPV_PRICE*PR_PPV))}</b></div>`:''}
      <div class="kv"><span>Purses (+ win bonuses ~${money(pj.bonus)})</span><b class="neg">−${money(pj.purses+pj.bonus)}</b></div><div class="kv"><span>Production & rent</span><b class="neg">−${money(pj.prod+pj.rent)}</b></div>
      <div class="kv"><span><b>Projected</b></span><b class="${pj.net<0?'neg':'pos'}">${pj.net<0?'−':'+'}${money(Math.abs(pj.net))}</b></div></div></section>`;
}
// the main event of your next show, as a fight the poster can draw
function prPosterFight(e){
  const m=e.bouts[0];
  return {fa:fById(m.a),fb:fById(m.b),neutral:true,rounds:prRounds(m),beltStake:[],venue:null,sceneVenue:prVenue(e),promoTitle:m.title?prState().abbr:null,posterNum:e.num,fightWeek:e.wk};
}
function wirePrEvent(el,re){
  const e=prEv();if(!e)return;
  const v=el.querySelector('#pr-venue');if(v)v.onchange=()=>{e.venue=v.value==='own'?'own':+v.value;re();};
  const dt=el.querySelector('#pr-date');if(dt)dt.onchange=()=>{prSetDate(+dt.value);re();};
  const pp=el.querySelector('#pr-ppv');if(pp)pp.onchange=()=>{e.ppv=pp.checked;re();};
  el.querySelectorAll('[data-prdel]').forEach(b=>b.onclick=()=>{prRemoveBout(+b.dataset.prdel);re();});
  el.querySelectorAll('[data-prmain]').forEach(b=>b.onclick=()=>{prMain(+b.dataset.prmain);re();});
  const po=el.querySelector('#pr-poster');if(po)po.onclick=()=>openPoster(prPosterFight(e));
  const au=el.querySelector('#pr-auto');if(au)au.onclick=()=>{prAutoFill();re();};
  const ds=el.querySelector('#pr-d');if(!ds)return;
  const fill=()=>{const d=+ds.value,R=prRanks(d).filter(f=>prFree(f,e));
    const opt=R.map((f,i)=>`<option value="${f.id}">${prChamp(d)===f?'(C)':'#'+(prRanks(d).indexOf(f)+(prChamp(d)?0:1))} ${f.name} ${f.wins}-${f.losses}</option>`).join('');
    el.querySelector('#pr-a').innerHTML=opt;el.querySelector('#pr-b').innerHTML=opt;if(R[1])el.querySelector('#pr-b').value=R[1].id;};
  ds.onchange=fill;fill();
  el.querySelector('#pr-addb').onclick=()=>{if(prAddBout(+el.querySelector('#pr-a').value,+el.querySelector('#pr-b').value,el.querySelector('#pr-t').checked))re();};
}
function renderPrEvent(el){
  const P=prState();
  document.getElementById('bcast-txt').textContent=`${P.abbr} ${prEv()?prEv().num:''} — MATCHMAKING`;
  el.innerHTML=`<div class="snote">Build the card: the first bout is the main event. Champions can only defend against their own division; with no champion, two of the top three can fight for the vacant title. Stars and title fights sell tickets — and only a big main event can go on pay-per-view.</div>`+prEventHTML()+
    (P.events.length?`<div class="div-hdr" style="margin-top:14px">Past events</div><table class="srt rtable"><thead><tr><th>EVENT</th><th>MAIN EVENT</th><th>CROWD</th><th>PPV</th><th>RESULT</th></tr></thead><tbody>${P.events.slice(0,12).map(x=>`<tr><td>${P.abbr} ${x.num}</td><td>${x.main}</td><td>${x.att.toLocaleString()}</td><td>${x.buys?x.buys.toLocaleString():'—'}</td><td class="${x.net<0?'neg':'pos'}">${x.net<0?'−':'+'}${money(Math.abs(x.net))}</td></tr>`).join('')}</tbody></table>`:'');
  wirePrEvent(el,()=>renderPrEvent(el));
}
function renderPrRoster(el){
  const P=prState();
  document.getElementById('bcast-txt').textContent=`${P.abbr} ROSTER — ${S.myF.length}/${PR_CAP}`;
  el.innerHTML=`<div class="snote">Your rankings are built inside the promotion: wins over your own roster, ability and star power. The champion sits on top. Fighters who sit idle for months get unhappy — keep them busy.</div>`+
    prDivs().map(d=>{const R=prRanks(d),ch=prChamp(d),b=prBelt(d),wt=(S.rankings[d]||[]).slice(0,10).filter(f=>f.myFighter).length;
      return `<div class="div-hdr">${DIVS[d].name} <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${R.length} fighters · ${wt} of the world top 10${b?` · champion ${b.hName} (${b.def} defence${b.def===1?'':'s'})`:' · title vacant'}</span></div>
      <table class="srt rtable"><thead><tr><th>#</th><th>FIGHTER</th><th>IN ${P.abbr}</th><th>RECORD</th><th>WORLD</th><th>RTG</th><th>⭐</th><th>PURSE</th><th>DEAL</th><th>STATUS</th><th></th></tr></thead><tbody>${R.map((f,i)=>{const c=f.contract||{},wl=Math.max(0,(f.coolUntil||0)-S.week);
        return `<tr class="${f===ch?'rch':''}" data-fid="${f.id}"><td class="rnum">${f===ch?'♛':ch?i:i+1}</td><td>${nb(f.nat)} ${f.name} ${stanceTag(f)}${(f.p4pBest||99)<=10&&p4pPos(f)?` <span class="tag tag-ch">P4P ${p4pPos(f)}</span>`:''}</td>
        <td style="font-family:'Share Tech Mono',monospace">${f.prW||0}-${f.prL||0}${f.prD?'-'+f.prD:''}</td><td style="font-family:'Share Tech Mono',monospace">${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</td><td>#${f.rank}</td><td style="color:var(--gold)">${f.rating}</td><td>${Math.round(f.starPower||0)}</td>
        <td>${money(c.purse||0)}</td><td style="color:${c.fightsRemaining===0?'var(--red)':c.fightsRemaining===1?'var(--gold)':'inherit'}">${c.fightsRemaining===0?'EXPIRED':`${c.fightsRemaining} left`}</td>
        <td style="font-size:calc(12px * var(--fs,1));color:${f.injury||prHolding(f)||f.prDem?'var(--red)':prBookedIds().has(f.id)?'var(--blue)':wl?'var(--dim)':'var(--green)'}">${f.injury?'🏥 '+f.injury.name:prHolding(f)?'💼 holding out':f.prDem?.t==='release'?'😠 wants out':f.prDem?.t==='title'?'📢 wants title':prBookedIds().has(f.id)?'BOOKED':wl?wl+'wk rest':'Ready'}${f.prRaid?` <span title="${f.prRaid.by}">🦈</span>`:''}</td>
        <td style="white-space:nowrap"><button class="linkbtn" data-prpush="${f.id}" title="Media push: ${money(prPushCost(f))}"${S.week<(f.prPush||-99)+8?' disabled':''}>promote</button> <button class="linkbtn" data-prrel="${f.id}">release</button></td></tr>`;}).join('')}</tbody></table>`;}).join('')+
    (P.titleHist.length?`<div class="div-hdr">Title history</div>${P.titleHist.slice(0,10).map(t=>`<div class="kv"><span>${wkShort(t.wk)} · ${DIVS[t.d].name}</span><b>${t.w} def. ${t.l} (${t.m})</b></div>`).join('')}`:'');
  el.querySelectorAll('[data-prpush]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();if(prPush(fById(+b.dataset.prpush)))renderAll();});
  el.querySelectorAll('[data-prrel]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const f=fById(+b.dataset.prrel);if(f&&confirm(`Release ${f.name}? You pay one purse (${money((f.contract||{}).purse||0)}).`)){prRelease(f);renderAll();}});
  el.querySelectorAll('tr[data-fid]').forEach(r=>{const f=fById(+r.dataset.fid);if(f)r.onclick=()=>showProfile(f);});
}
function renderPrMarket(el){
  const P=prState();
  document.getElementById('bcast-txt').textContent=`SIGN FIGHTERS — ${P.abbr}`;
  mktInit();
  const home=prDivs().length?prDivs():(P.home||[6,8,4]);
  const divs=mktF.div==='home'?home:mktF.div==='all'?DIVS.map((_,i)=>i):[+mktF.div];
  const all=mktList(divs,f=>prSignCost(f)),pool=all.slice(0,mktF.n);
  el.innerHTML=`<div class="snote">Your legitimacy is <b>${Math.round(P.legit)}</b>. Anyone outside the world top 20 will sign with you; contenders want a bigger stage — if your legitimacy is too low they'll only sign if you overpay (50% more, and it counts for 20 legitimacy). Signing a sanctioning-body champion costs him his belt. Roster ${S.myF.length}/${PR_CAP}.</div>
    ${mktBarHTML([['home','YOUR DIVISIONS'],['all','ALL'],...DIVS.map((d,i)=>[String(i),d.abbr])])}
    <div class="snote" style="margin:4px 0">${all.length} fighter${all.length===1?'':'s'} match.</div>
    <table class="rtable"><thead><tr>${mktTh('rank','DIV')}<th>#</th>${mktTh('name','FIGHTER')}${mktTh('young','AGE')}${mktTh('rec','REC')}${mktTh('rtg','RTG')}${mktTh('star','⭐')}<th>CONTRACT</th>${mktTh('cheap','ASKS')}<th>NEEDS</th><th></th></tr></thead><tbody>${pool.map(f=>{const a=prAsk(f),fee=releaseFee(f),why=prCanSign(f),ok=P.legit>=a.legit,okO=P.legit+20>=a.legit;
      return `<tr data-fid="${f.id}"><td>${DIVS[f.dIdx].abbr}</td><td>${f.rank}</td><td>${nb(f.nat)} ${f.name}${getBelts(f.id).map(b=>` <span class="tag tag-ch">${b.org}</span>`).join('')}</td><td>${f.age}</td><td>${recTxt(f)}</td><td style="color:var(--gold)">${rtgTxt(f)}</td><td>${Math.round(f.starPower||0)}</td>
      <td style="font-size:calc(12px * var(--fs,1))">${f.stable?`${f.stable}${fee?` · buy-out ${money(fee)}`:' · deal ending'}`:'<span class="pos">free agent</span>'}</td><td>${money(a.purse)}/fight · ${money(prSignCost(f,!ok))} now${prBidNote(f)?`<div style="color:var(--orange);font-size:calc(11px * var(--fs,1))">${prBidNote(f)}</div>`:''}</td>
      <td style="color:${ok?'var(--green)':okO?'var(--gold)':'var(--red)'}">${a.legit?'legit '+a.legit:'—'}</td>
      <td>${why?`<span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">${why}</span>`:ok?`<button class="btn g" data-prs="${f.id}" style="padding:1px 8px">SIGN</button>`:okO?`<button class="btn o" data-pro="${f.id}" style="padding:1px 8px">OVERPAY</button>`:''}</td></tr>`;}).join('')||'<tr><td colspan="11" style="color:var(--dim)">Nobody matches — widen the filters.</td></tr>'}</tbody></table>${mktMoreHTML(all.length)}`;
  mktWire(el,()=>renderPrMarket(el));
  el.querySelectorAll('[data-prs],[data-pro]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const f=fById(+(b.dataset.prs||b.dataset.pro));if(f&&prSign(f,!!b.dataset.pro))renderAll();});
  el.querySelectorAll('tr[data-fid]').forEach(r=>{const f=fById(+r.dataset.fid);if(f)r.onclick=()=>showProfile(f);});
}
function renderPrHome(el){
  const P=prState(),e=prEv(),items=buildInbox(),acts=items.filter(i=>i.type==='urg'||i.type==='wrn'||i.btns),sh=prShare();
  document.getElementById('bcast-txt').textContent=`${wkLong(S.week)} — ${P.name}`;
  const net=S.sponsorInc-OH();
  el.innerHTML=scenCardHTML()+(obCardHTML()||obNextHTML())+prEventHTML()+`<div class="home-grid"><section class="hcol"><h3 class="hh">This week</h3>
      ${acts.length?acts.slice(0,6).map(i=>homeAction(i,items.indexOf(i))).join(''):'<div class="ha-empty">Nothing needs you this week.</div>'}
      ${diaryHTML()}
      <h3 class="hh" style="margin-top:16px">Champions</h3>
      ${prDivs().map(d=>{const b=prBelt(d);return `<div class="kv"><span>${DIVS[d].name}</span><b>${b?`🏆 ${b.hName} <span style="color:var(--dim)">(${b.def})</span>`:'<span style="color:var(--dim)">vacant</span>'}</b></div>`;}).join('')||'<div class="ha-empty">No roster yet.</div>'}
    </section><section class="hcol"><h3 class="hh">The takeover</h3>
      <div class="kv"><span>Legitimacy</span><b>${Math.round(P.legit)}/100</b></div><div class="pr-bar"><i style="width:${Math.round(P.legit)}%"></i></div>
      <div class="kv"><span>World top-10 fighters on your roster</span><b>${Math.round(sh*100)}%</b></div>
      <div class="kv"><span>Next milestone</span><b>${(PR_MILESTONES.find(m=>P.legit<m.legit)||{legit:'—'}).legit}</b></div>
      <div class="kv"><span>Events run</span><b>${P.stats.events}${P.stats.ppv?` · ${P.stats.ppv} on PPV`:''}</b></div>
      <h3 class="hh" style="margin-top:16px">Money</h3>
      <div class="kv"><span>Cash</span><b class="${S.cash<0?'neg':''}">${money(S.cash)}</b></div><div class="kv"><span>Office & staff each week</span><b class="${net<0?'neg':'pos'}">${net>=0?'+':''}${money(net)}</b></div>
      <div class="kv"><span>Roster</span><b>${S.myF.length}/${PR_CAP} fighters</b></div>
      <h3 class="hh" style="margin-top:16px">Latest</h3>${S.news.slice(0,4).map(n=>`<div class="hn ${n.type}">${n.msg}</div>`).join('')}
    </section></div>`;
  wirePrEvent(el,()=>renderPrHome(el));obWire(el);
  el.querySelectorAll('[data-hb]').forEach(b=>b.onclick=()=>{const[i,j]=b.dataset.hb.split(':').map(Number);items[i].btns[j].fn();renderAll();});
  el.querySelectorAll('[data-hgo]').forEach(b=>b.onclick=()=>setTab(b.dataset.hgo));
  el.querySelectorAll('[data-hf]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.hf);if(f)showProfile(f);});
}
function prRows(){
  const P=prState(),C=S.career;
  const rows=[
    ['Events run',P.stats.events,4],['Pay-per-view events',P.stats.ppv,25],['Title fights',P.stats.titleFights,6],['Champions crowned',P.stats.champs,15],
    ['Peak legitimacy',Math.round(P.peak),10],['Peak share of the world top 10 (per %)',Math.round(P.stats.peakShare*100),8],
    ['Weeks with the pound-for-pound No.1',(S.p4p&&S.p4p.topWks)||0,1],['Goals completed',S.goals.size,3],['Peak bank balance (per $250,000)',Math.floor((C.peakCash||0)/250000),2],
  ];
  return rows.map(r=>({l:r[0],n:r[1],each:r[2],pts:r[1]*r[2]}));
}
// setup screen
function promoSetupHTML(){
  return `<div class="su-f"><label>Promotion name<input id="pr-name" maxlength="36" value="Syndicate Fighting Championship"></label><label>Short name<input id="pr-abbr" maxlength="5" value="SFC"></label></div>
    <div class="su-l">Home divisions — where you'll build first</div>
    <div class="pr-hd">${DIVS.map((d,i)=>`<button class="dft-btn ${[6,8,4].includes(i)?'on':''}" data-prhd="${i}">${d.abbr}</button>`).join('')}</div>
    <div class="su-l">Starting roster</div>
    <div class="su-d su-m"><button class="su-o on" data-prroster="none"><b>Nobody — sign them yourself</b><span>An empty roster and six weeks until your first event. Every fighter on it is one you chose.</span></button><button class="su-o" data-prroster="founding"><b>A founding roster</b><span>Quick start: four fighters already signed in each home division (paid for out of your $200,000).</span></button></div>
    <div class="snote" style="margin-top:6px">You start with $200,000 and your first event a few weeks away. Book cards, sign better fighters as your legitimacy grows, crown your own champions — and take over the sport.</div>`;
}
function promoSetupWire(box){
  let divs=[6,8,4],founding=false;
  box.querySelectorAll('[data-prroster]').forEach(b=>b.onclick=()=>{founding=b.dataset.prroster==='founding';box.querySelectorAll('[data-prroster]').forEach(x=>x.classList.toggle('on',x===b));});
  box.querySelectorAll('[data-prhd]').forEach(b=>b.onclick=()=>{const d=+b.dataset.prhd;
    if(divs.includes(d)){if(divs.length>1)divs=divs.filter(x=>x!==d);}else if(divs.length<5)divs.push(d);else{toast('Five home divisions at most.','r');return;}
    box.querySelectorAll('[data-prhd]').forEach(x=>x.classList.toggle('on',divs.includes(+x.dataset.prhd)));});
  return()=>({name:box.querySelector('#pr-name').value.trim(),abbr:box.querySelector('#pr-abbr').value.trim(),divs:divs.slice(),founding});
}
GOALS.push(
  {id:'pr1',  icon:'🎪',name:'Lights, Camera',       desc:'Run your first event',               mode:'promo',rw:{$:10000,r:0},chk:s=>(s.pr?.stats?.events||0)>=1, pg:s=>({c:Math.min(1,s.pr?.stats?.events||0),m:1})},
  {id:'pr10', icon:'🎟️',name:'Regular Fixture',      desc:'Run 10 events',                      mode:'promo',rw:{$:40000,r:0},chk:s=>(s.pr?.stats?.events||0)>=10,pg:s=>({c:Math.min(10,s.pr?.stats?.events||0),m:10})},
  {id:'prch', icon:'🏆',name:'Crowned',              desc:'Crown your first promotion champion',mode:'promo',rw:{$:20000,r:0},chk:s=>(s.pr?.stats?.champs||0)>=1, pg:s=>({c:Math.min(1,s.pr?.stats?.champs||0),m:1})},
  {id:'prppv',icon:'📺',name:'Pay to Watch',         desc:'Put an event on pay-per-view',      mode:'promo',rw:{$:50000,r:0},chk:s=>(s.pr?.stats?.ppv||0)>=1,    pg:s=>({c:Math.min(1,s.pr?.stats?.ppv||0),m:1})},
  {id:'prl50',icon:'🏛',name:'Taken Seriously',      desc:'Reach legitimacy 50',               mode:'promo',rw:{$:50000,r:0},chk:s=>(s.pr?.legit||0)>=50,        pg:s=>({c:Math.min(50,Math.round(s.pr?.legit||0)),m:50})},
  {id:'prl90',icon:'👑',name:'The Only Show in Town',desc:'Reach legitimacy 90',               mode:'promo',rw:{$:150000,r:0},chk:s=>(s.pr?.legit||0)>=90,       pg:s=>({c:Math.min(90,Math.round(s.pr?.legit||0)),m:90})},
  {id:'prtop',icon:'🌍',name:'Where the Best Fight', desc:'Have 25% of the world top 10s on your roster',mode:'promo',rw:{$:75000,r:0},chk:s=>prShare()>=.25,pg:s=>({c:Math.min(25,Math.round(prShare()*100)),m:25})},
  {id:'prp4p',icon:'💎',name:'Pound-for-Pound Promotion',desc:'Have the P4P No.1 on your roster', mode:'promo',rw:{$:60000,r:0},chk:s=>S.myF.some(f=>p4pPos(f)===1),pg:s=>({c:S.myF.some(f=>p4pPos(f)===1)?1:0,m:1})},
);
GUIDE.splice(2,0,['🏟 Promotion mode',`Run your own league. Your fighters are under exclusive contract and only fight each other, on your numbered events every four weeks. Build each card on the <b>Event</b> page (or let the matchmaker fill it), pick a venue, and put big main events on pay-per-view. You pay show money and win bonuses; you keep the gate, TV and PPV. Crown your own champions, sign better fighters as your <b>legitimacy</b> grows, and see how much of the world's top 10 you can bring under one roof.`]);
