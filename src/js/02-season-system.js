// ═══════════════════════════════════════════════
// SEASON SYSTEM
// ═══════════════════════════════════════════════
// ═══════════════════════════════════════════════
// FIGHTER CAREERS — contracts & negotiation, free agency, poaching,
// injuries, punishment, ageing, endorsements and retirement
// ═══════════════════════════════════════════════
const BASE_CUT=.33;
const pct=v=>Math.round(v*100)+'%';
function cutOf(f){return f&&f.contract&&f.contract.cut!=null?f.contract.cut:BASE_CUT;}
function potOf(f){
  if(f.pot==null)f.pot=Math.min(96,f.rating+(f.age<27?Math.round((27-f.age)*(.8+Math.random()*1.4)):0)+rnd(4));
  return f.pot;
}
// What he can be today. The last of a fighter's ability only comes as he matures, and every man
// matures on his own clock: f.d0 is where his climb started (rating, age).
const TP_BANK=6;
function devCap(f){
  const top=potOf(f),peak=bodyClock(f);
  f.d0=f.d0||[f.rating,f.age];
  if(f.age>=peak-1)return top;
  const [r0,a0]=f.d0,x=Math.min(1,Math.max(0,f.age+1-a0)/Math.max(1,peak-a0));
  return Math.round(r0+Math.max(0,top-r0)*Math.pow(x,.8));
}
function careerPhase(f){
  const a=f.age,drop=(f.peakRating||f.rating)-f.rating;
  if(a<=22&&(f.wins+f.losses)<12)return{l:'PROSPECT',c:'var(--blue)'};
  const pa=bodyClock(f);
  if(drop>=8||(a>=pa+6&&drop>=4)||(f.wear||0)>=80||(f.oldNight&&S.week-f.oldNight<52))return{l:'FADING',c:'var(--red)'};
  if(a<=pa-3)return{l:'RISING',c:'var(--green)'};
  if(a>=pa+4)return{l:'VETERAN',c:'var(--orange)'};
  return{l:'PRIME',c:'var(--gold)'};
}
function phaseBadge(f){const p=careerPhase(f);return `<span class="phase" style="color:${p.c};border-color:${p.c}">${p.l}</span>`;}

// ── What a fighter is worth, and what his agent asks for
function fighterValue(f){
  const pr=DIVS[f.dIdx].prestige||1,rk=Math.max(0,22-(f.rank||22)),sp=f.starPower||0;
  const ageF=f.age<=24?1.15:f.age<=30?1:f.age<=33?.75:f.age<=35?.5:.3;
  const inj=f.injury?.7:1,wear=1-Math.min(.4,(f.wear||0)/250);
  const upside=f.age<=25?Math.max(0,potOf(f)-f.rating)*120:0;
  const v=(1500+rk*rk*30+sp*sp*2+getBelts(f.id).length*10000+Math.max(0,f.rating-50)*250+upside)*pr*ageF*inj*wear;
  return Math.max(1000,Math.round(v/500)*500);
}
function fighterAsk(f,mode){
  const v=fighterValue(f),t=f.trait?.id;
  const loyal=mode==='resign'?((f.morale||60)-55)/100:0;
  const heat=f.rivalInterest&&mode!=='resign'?1.2:1;
  const bonus=Math.round(v*heat*(1-loyal*.5)*(t==='showman'?1.25:1)/500)*500;
  const maxCut=Math.max(.15,Math.min(.4,.4-(22-Math.min(22,f.rank||22))*.006-(f.starPower||0)*.0008-getBelts(f.id).length*.015+loyal*.06+(t==='prospect'?.03:0)));
  const wage=Math.round((120+v/90)*(t==='showman'?1.2:1)/10)*10;
  const fights=t==='veteran'||f.age>=31?5:f.age<=24?3:4;
  return{bonus,maxCut:Math.round(maxCut*100)/100,wage,fights,patience:t==='hothead'?2:t==='veteran'?4:3};
}
function offerScore(ask,o){
  const b=ask.bonus?o.bonus/ask.bonus:1.2;
  const c=o.cut<=ask.maxCut?1+(ask.maxCut-o.cut)*2:1-(o.cut-ask.maxCut)*6;
  const w=o.wage/ask.wage;
  const len=1-Math.abs(o.fights-ask.fights)*.06;
  return (.4*Math.min(1.6,b)+.35*c+.25*Math.min(1.5,w))*len;
}
function acceptChance(score){return Math.max(0,Math.min(.97,(score-.72)/.35));}
function releaseFee(f){
  if(f.myFighter||!f.stable||f.contract?.until==null)return 0;
  const left=f.contract.until-S.week;
  return left<=8?0:Math.round(fighterValue(f)*.5*Math.min(2,left/52)/500)*500;
}
function dealMode(f){
  if(f.myFighter)return 'resign';
  if(!f.stable)return 'sign';
  if(f.stable==='Iron Syndicate'&&releaseFee(f)>0)return 'blocked';
  return 'poach';
}
function giveContract(f,o,fair){
  f.contract={fightsTotal:o.fights,fightsRemaining:o.fights,signedWeek:S.week,cut:o.cut,bonus:o.bonus,wage:o.wage,fairCut:fair,expiredWeek:null};
  f.wage=o.wage;
}

// ── Leaving the stable
function departFighter(f,to){
  S.card.filter(c=>c.isMine&&(c.fa===f||c.fb===f)).forEach(c=>{
    removeFromCard(c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;
    if(c.orderId){const o=S.orders.find(x=>x.id===c.orderId);if(o){o.status='scheduled';o.fightWeek=c.fightWeek;}}
  });
  S.offers=S.offers.filter(o=>o.fighter!==f);
  S.poach=S.poach.filter(p=>p.fid!==f.id);S.decisions=S.decisions.filter(d=>d.fid!==f.id);
  f.myFighter=false;f.campFocus=null;f.leavingTo=null;f.stable=to||null;
  f.contract=to?{until:S.week+52+rnd(52)}:null;
  if(!to)f.rivalInterest=fighterValue(f)>8000&&Math.random()<.6;
  S.myF=S.myF.filter(x=>x!==f);
  if(!to)try{auctionOpen(f);}catch(e){}
  storyLost(f,to);
  if(to==='Iron Syndicate'&&S.rival){S.rival.fighters.push(f.id);S.rival.power=Math.min(95,(S.rival.power||50)+2);}
  const belts=getBelts(f.id);
  log(`👋 ${f.name} leaves Syndicate HQ${to?` and signs with ${to}`:' as a free agent'}${belts.length?` — taking his ${belts.map(b=>b.org).join(' & ')} title${belts.length>1?'s':''} with him`:''}.`,'red');
  toast(`👋 ${f.name} has left the gym${to?' for '+to:''}`,'r',5000);
  recalcSp();
}
function resolvePoach(p){
  const f=fById(p.fid);S.poach=S.poach.filter(x=>x!==p);if(!f||!f.myFighter)return;
  if(f.contract&&f.contract.fightsRemaining===0)departFighter(f,p.by);
  else{f.leavingTo=p.by;adjM(f,-10);log(`✍️ ${f.name} has agreed terms with ${p.by} — he leaves when his contract runs out unless you beat their offer.`,'red');}
}

// ── Retirement
function retireMine(f){
  if(f.boxer)boxerSnap(f);
  hofPoolAdd(f,true);
  const titles=f.titlesWon||0;
  getBelts(f.id).forEach(b=>stripBelt(b.dIdx,ORGS.indexOf(b.org),`vacated — ${f.name} retires`));
  S.orders.filter(o=>o.aId===f.id||o.bId===f.id).forEach(o=>cancelOrder(o,`${f.name} has retired`));
  S.card.filter(c=>c.fa===f||c.fb===f).forEach(c=>{removeFromCard(c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;});
  S.offers=S.offers.filter(o=>o.fighter!==f&&o.opp!==f);
  S.poach=S.poach.filter(p=>p.fid!==f.id);S.decisions=S.decisions.filter(d=>d.fid!==f.id);
  lifeRetire(f);
  S.myF=S.myF.filter(x=>x!==f);S.fighters=S.fighters.filter(x=>x!==f);
  const rep=Math.min(18,Math.round(2+f.wins/4+titles*3+(f.starPower||0)/20));gainRep(rep);
  const mine=f.boxer&&isBoxer();
  milestone('🏛️',`${f.name} retires (${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}${titles?`, ${titles}× champion`:''})${mine?'':' and enters the Hall of Legends'}.`);
  S.legends.unshift({br:f.bestRank,prW:f.prW,prL:f.prL,prD:f.prD,sp:f.starPower||0,pos:f.priorPos||0,bank:f.life?f.life.bank:undefined,homegrown:!!f.homegrown,name:f.name,nick:f.nick||'',nat:f.nat.code,w:f.wins,l:f.losses,titles,peak:f.peakRating||f.rating,earn:Math.round(f.earnings||0),wk:S.week,div:DIVS[f.dIdx].name,age:f.age});
  log(`🏛️ ${f.name} retires at ${f.age} — ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}${titles?`, ${titles}× world champion`:''}.${mine?'':` Inducted into the Syndicate Hall of Legends. Rep +${rep}.`}`,'hot');
  toast(mine?`🏛️ ${f.name} retires`:`🏛️ ${f.name} retires — Hall of Legends`,'t',5000);
  rebuildR();recalcSp();
  if(mine&&S.career){   // your fighter has hung them up: that's the end of this career
    if(!S.career.ended)endCareer('retired');else{S.career.status='retired';saveGame();showCareerSummary();}
  }
}

// ── Injuries
const INJURIES={
  cut:     {name:'Deep cut over the eye',  wk:[4,7]},
  hand:    {name:'Broken hand',            wk:[8,14], perm:['power'],pp:.4},
  ribs:    {name:'Cracked ribs',           wk:[5,9]},
  jaw:     {name:'Broken jaw',             wk:[12,20],perm:['chin','chin'],pp:.7},
  conc:    {name:'Concussion',             wk:[8,12], wear:10},
  shoulder:{name:'Torn rotator cuff',      wk:[18,30],perm:['power','speed'],pp:1,surgery:9000},
  knee:    {name:'Knee ligament damage',   wk:[14,24],perm:['speed','speed'],pp:1,surgery:9000},
  retina:  {name:'Detached retina',        wk:[26,40],perm:['speed'],pp:1,surgery:15000,threat:true},
};
function wpick(w){const t=Object.values(w).reduce((a,b)=>a+b,0);let r=Math.random()*t;for(const k in w){r-=w[k];if(r<=0)return k;}return Object.keys(w)[0];}
function permHit(f,attrs){attrs.forEach(a=>{f[a]=Math.max(25,f[a]-1);});f.rating=Math.round((f.power+f.speed+f.chin)/3);}
function pullFromFights(f,why){
  const until=f.injury?f.injury.until:f.coolUntil;
  S.card.filter(c=>c.isMine&&(c.fa===f||c.fb===f)&&(c.fightWeek||0)<=until).forEach(c=>{
    removeFromCard(c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;
    if(c.orderId){const o=S.orders.find(x=>x.id===c.orderId);if(o){const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory'&&b.hId===f.id)b.nextMand=until+3;cancelOrder(o);}}
    log(`❌ ${f.name} pulls out of the ${c.fa.name} vs ${c.fb.name} fight — ${why||'injured'}.`,'red');tvLetDown();
  });
  S.orders.filter(o=>o.status==='negotiating'&&(o.aId===f.id||o.bId===f.id)).forEach(o=>{const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory'&&b.hId===f.id)b.nextMand=until+3;cancelOrder(o);});
  S.offers=S.offers.filter(o=>o.fighter!==f||o.forced);
}
function injure(f,key,where){
  const I=INJURIES[key],sb=getStaffBonus();
  const wk=Math.max(2,Math.round((I.wk[0]+rnd(I.wk[1]-I.wk[0]+1))*(sb.injMult||1)*(f.trait?.recovBonus||1)*(f.myFighter?1-.12*facLv('med'):1)));
  f.injury={key,name:I.name,until:S.week+wk,since:S.week};if(key==='retina')f.eyeHist=true;
  scarNote(f,key);
  f.coolUntil=Math.max(f.coolUntil||0,f.injury.until);
  if(I.perm&&Math.random()<I.pp)permHit(f,I.perm);
  if(I.wear)f.wear=Math.min(100,(f.wear||0)+I.wear);
  if(!f.myFighter)return;
  log(`🏥 ${f.name}: ${I.name.toLowerCase()} ${where} — out ~${wk} weeks.`,'red');
  toast(`🏥 ${f.name} — ${I.name} (${wk} wks)`,'r',5000);
  pullFromFights(f);
  if(I.surgery)S.decisions.push({id:++S.decSeq,type:I.threat?'retina':'surgery',fid:f.id,key,created:S.week,exp:S.week+2});
}
function postFightInjury(f,dmg,lostKO,won){
  const ch=(dmg/450+(lostKO?.18:0))*(f.myFighter?DIFF().inj:1);
  if(Math.random()>=ch)return;
  const w=lostKO?{conc:5,jaw:2,cut:2,ribs:1,retina:.3}:won?{hand:4,cut:3,ribs:1,shoulder:.6}:{cut:4,ribs:2,hand:2,jaw:1,knee:.5,retina:.25};
  Object.keys(w).forEach(k=>{w[k]*=scarMult(f,k);});
  injure(f,wpick(w),'from the fight');
}
function surgeryCost(dc){return (INJURIES[dc.key]?.surgery)||9000;}
function decide(dc,choice){
  const f=fById(dc.fid);S.decisions=S.decisions.filter(x=>x!==dc);if(!f)return;
  if(dc.type==='retire'){
    if(choice==='retire')retireMine(f);
    else{adjM(f,6);f.retireTalk=S.week+20;log(`🥊 ${f.name}: "Not yet. One more run." He goes again.`,'blue');}
  } else if(choice==='retire')retireMine(f);
  else if(choice==='surgery'){
    const cost=surgeryCost(dc);
    if(S.cash<cost){toast(`Surgery costs ${money(cost)}.`,'r');S.decisions.push(dc);return;}
    ledger(`Surgery — ${f.name}`,-cost);
    if(f.injury){
      const left=Math.max(1,f.injury.until-S.week);
      if(Math.random()<.12){f.injury.until+=6;permHit(f,['speed']);log(`⚠ Complications in ${f.name}'s surgery — another 6 weeks out and he's lost a step.`,'red');}
      else{f.injury.until=S.week+Math.round(left*.65);log(`✓ ${f.name}'s surgery went well — back around ${wkTxt(f.injury.until)}.`,'green');}
      f.coolUntil=f.injury.until;
    }
    f.retinaRisk=false;
  } else {
    if(dc.type==='retina'){f.retinaRisk=true;log(`⚠ ${f.name} will fight on without retina surgery. Every hard fight is now a risk.`,'red');}
    else if(Math.random()<.25){permHit(f,[pick(['power','speed','chin'])]);log(`${f.name}'s rehab is slow — the injury leaves a lasting mark.`,'red');}
    else log(`${f.name} will rehab naturally.`,'');
  }
}

// a known name is paid each week just for being one
function endorsePay(f){
  const sp=f.starPower||0;
  return sp>=35&&!f.injury&&!isPromo()?Math.round(Math.pow(sp-30,1.6)*1.5*personaEndorse(f)):0;
}

// ── Weekly: ageing, contracts, poaching, free agency, injuries, endorsements
function newProspect(d){
  const f=newF({dIdx:d});
  ['power','speed','chin'].forEach(k=>f[k]=38+rnd(32));
  f.age=19+rnd(5);f.wins=rnd(5);f.losses=rnd(2);f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;
  f.pot=Math.min(95,f.rating+10+rnd(26));f.rH=[f.rating];f.nick=genNick(f);f.starPower=rnd(6);
  if(Math.random()<.14){amStar(f);f.nick=genNick(f);}
  if(Math.random()<.55){f.stable=RIVALS[rnd(RIVALS.length)];f.contract={until:S.week+40+rnd(60)};}
  else{f.stable=null;f.contract=null;}
  S.fighters.push(f);
  if(f.pot>=82&&!f.stable){log(`📰 Blue-chip prospect ${f.nat.code} ${f.name} (${f.age}) turns pro at ${DIVS[d].name} — unsigned.`,'blue');try{auctionOpen(f);}catch(e){}}
  return f;
}
function careerTick(evts){
  const sb=getStaffBonus(),locked=lockedIds();
  // Birthdays, development & decline, rating history
  S.fighters.forEach(f=>{
    if(f.bday==null)f.bday=rnd(52);
    if(S.week%52===f.bday)f.age++;
    if((S.week+f.id)%4===0)ageTick(f);
    if(S.week%8===0){f.rH=f.rH||[];f.rH.push(f.rating);if(f.rH.length>40)f.rH.shift();}
    if(f.wear)f.wear=Math.max(0,f.wear-.02);
    if(f.rating>(f.peakRating||0))f.peakRating=f.rating;
  });
  // New pros keep every division stocked
  if(S.week%4===0)for(let d=0;d<DIVS.length;d++){let n=S.fighters.filter(f=>f.dIdx===d).length;while(n<poolTarget(d)){if(Math.random()<.35)newImport(d);else newProspect(d);n++;}}
  if(S.week%52===0)S.fighters.forEach(f=>{if(f.qw>0)f.qw--;if(f.rq!=null)f.rq=f.rq>0?Math.round(f.rq*.75*10)/10:f.rq;});
  // AI promoters: contracts run out, free agents get signed
  S.fighters.forEach(f=>{
    if(f.myFighter)return;
    if(f.stable&&f.contract?.until==null)f.contract={until:S.week+20+rnd(80)};
    if(f.stable&&f.contract.until<=S.week){
      if(locked.has(f.id)||f.heir||getBelts(f.id).length||Math.random()<.65){f.contract.until=S.week+52+rnd(52);return;}
      const old=f.stable;f.stable=null;f.contract=null;
      if(old==='Iron Syndicate'&&S.rival)S.rival.fighters=S.rival.fighters.filter(id=>id!==f.id);
      f.rivalInterest=fighterValue(f)>8000&&Math.random()<.6;
      try{auctionOpen(f);}catch(e){}
      if(f.rank<=10||(f.starPower||0)>=40){log(`📰 ${f.name} (#${f.rank} ${DIVS[f.dIdx].name}) leaves ${old} — now a free agent.`,'blue');if(evts&&f.rank<=5)evts.push(`📰 Free agent: ${f.name}`);}
    } else if(!f.stable&&!locked.has(f.id)&&!auctionOf(f)&&fighterValue(f)>3000&&Math.random()<(getBelts(f.id).length?.25:.02)){
      const to=S.rival&&S.rival.power>=55&&Math.random()<.3?'Iron Syndicate':RIVALS[rnd(RIVALS.length)];
      f.stable=to;f.contract={until:S.week+52+rnd(70)};f.rivalInterest=false;
      if(to==='Iron Syndicate'&&S.rival)S.rival.fighters.push(f.id);
      if(f.rank<=10)log(`✍️ Free agent ${f.name} signs with ${to}.`,'world');
    }
  });
  // Your fighters: injuries, contracts, morale over money, endorsements, retirement talk
  let endorse=0;
  S.myF.slice().forEach(f=>{
    if(f.injury&&f.injury.until<=S.week){log(`✓ ${f.name} is cleared — back from his ${f.injury.name.toLowerCase()}.`,'green');f.injury=null;}
    const c=f.contract;
    if(c){
      if(c.fightsRemaining===0){
        if(c.expiredWeek==null)c.expiredWeek=S.week;
        if(!f.bookedOnCard&&!activeOrderFor(f.id)){
          if(f.leavingTo){departFighter(f,f.leavingTo);return;}
          if(S.week>=c.expiredWeek+6){departFighter(f,null);return;}
        }
      }
      if(c.fairCut!=null&&c.cut>c.fairCut+.04)adjM(f,-.3);
    }
    if(!f.injury&&f.coolUntil<=S.week+2){
      const inCamp=S.card.some(x=>x.isMine&&(x.fa===f||x.fb===f)&&x.fightWeek>S.week&&x.fightWeek-S.week<=8);
      const risk=DIFF().inj*(inCamp?.006:.002)*(sb.injRisk||1)*(f.trait?.id==='warrior'?1.3:1)*(1+(f.wear||0)/100);
      if(Math.random()<risk)injure(f,wpick({hand:3,ribs:3,cut:2,knee:.6,shoulder:.6}),inCamp?'in camp':'in training');
    }
    const sp=f.starPower||0;
    {const e=endorsePay(f);if(e){endorse+=Math.round(e*cutOf(f));f.earnings=(f.earnings||0)+e*fighterTake(f);}}
    if(!f.bookedOnCard&&!activeOrderFor(f.id)&&!S.decisions.some(d=>d.fid===f.id)&&S.week>=(f.retireTalk||0)){
      const drop=(f.peakRating||f.rating)-f.rating;
      if((f.age>=38||(f.wear||0)>=85||(f.age>=34&&drop>=8)||(f.age>=33&&f.life&&f.life.fam==='married+kids'&&Math.random()<.03))&&!(f.life&&f.life.broke&&f.age<40)){
        f.retireTalk=S.week+20;S.decisions.push({id:++S.decSeq,type:'retire',fid:f.id,created:S.week,exp:S.week+4});
        log(`💭 ${f.name} (${f.age}, ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}) wants to talk about his future.`,'blue');
      }
    }
  });
  if(endorse>0)ledger('Endorsements — your cut',endorse);
  // Rival promoters circle your fighters in the last fight of their deal
  S.myF.forEach(f=>{
    const c=f.contract;if(isPromo()||!c||c.fightsRemaining>1||f.leavingTo||S.poach.some(p=>p.fid===f.id))return;
    const v=fighterValue(f);if(v<4000)return;
    const p=(.025+((f.morale||60)<50?.04:0)+(c.fairCut!=null&&c.cut>c.fairCut+.03?.04:0)+Math.min(.04,(f.starPower||0)/2500)+((f.unhappyUntil||0)>S.week?.05:0))*MT(f).poach*(1+(50-mgrRel(f))/100);
    if(Math.random()>=p)return;
    const by=S.rival&&Math.random()<.55?'Iron Syndicate':RIVALS[rnd(RIVALS.length)];
    const a=fighterAsk(f,'sign');
    const o={fid:f.id,by,bonus:Math.round(a.bonus*1.15/500)*500,cut:Math.max(.12,Math.round((a.maxCut-.03)*100)/100),wage:Math.round(a.wage*1.1/10)*10,fights:a.fights,week:S.week,exp:S.week+3};
    S.poach.push(o);
    log(`🦈 ${by} offer ${f.name} ${money(o.bonus)} up front, a ${pct(o.cut)} cut and $${o.wage}/wk. ${c.fightsRemaining?'He has one fight left on his deal.':'His contract has expired.'}`,'red');
    toast(`🦈 ${by} are trying to sign ${f.name}`,'r',6000);
    if(evts)evts.push(`🦈 ${by} want ${f.name}`);
  });
  S.poach.slice().forEach(p=>{if(S.week>=p.exp)resolvePoach(p);});
  // Unanswered decisions take their default
  S.decisions.slice().forEach(dc=>{if(S.week>=dc.exp)decide(dc,dc.type==='retire'?'continue':'rehab');});
}

// One-off setup for new careers, and for saves from before this system existed
function initCareers(){
  const first=!S.careersV;
  S.fighters.forEach(f=>{
    if(f.bday==null)f.bday=rnd(52);
    potOf(f);
    if(f.wear==null||(first&&!f.myFighter))f.wear=Math.max(0,Math.round((f.age-22)*2.2+Math.min(f.losses||0,12)*2+rnd(8)));
    if(!f.rH)f.rH=[f.rating];
    if(f.earnings==null)f.earnings=0;
    if(f.myFighter){
      if(!f.contract)f.contract={fightsTotal:3,fightsRemaining:3,signedWeek:S.week};
      const c=f.contract;if(c.cut==null)c.cut=BASE_CUT;if(c.wage==null)c.wage=f.wage;
      if(c.fairCut==null)c.fairCut=fighterAsk(f,'resign').maxCut;
      if(c.fightsRemaining===0&&c.expiredWeek==null)c.expiredWeek=S.week;
    } else {
      if(first&&!f.stable&&(getBelts(f.id).length||Math.random()<.7))f.stable=RIVALS[rnd(RIVALS.length)];
      if(f.stable&&f.contract?.until==null)f.contract={until:S.week+8+rnd(90)};
      if(!f.stable)f.contract=null;
    }
  });
  ['legends','poach','decisions'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[];});
  S.careersV=1;
}

// ── Contract talks
let dealState=null;
function dealAsk(f,mode){
  const a=mgrAsk(f,fighterAsk(f,mode));
  if(mode==='poach')a.bonus=Math.round(a.bonus*1.1/500)*500;
  const p=f.myFighter&&S.poach.find(x=>x.fid===f.id);
  if(p){a.bonus=Math.max(a.bonus,Math.round(p.bonus*1.05/500)*500);a.maxCut=Math.min(a.maxCut,p.cut);a.wage=Math.max(a.wage,Math.round(p.wage*1.05/10)*10);a.rival=p;}
  auctionAsk(f,a);
  if(f.leavingTo&&!p){a.bonus=Math.round(a.bonus*1.25/500)*500;a.maxCut=Math.max(.12,a.maxCut-.03);}
  if(f.myFighter&&f.life&&f.life.broke&&!p){a.bonus=Math.round(a.bonus*.6/500)*500;a.maxCut=Math.min(.5,a.maxCut+.04);a.broke=true;}
  return a;
}
function openDeal(f,mode){
  if(isBoxer()&&!f.myFighter)return;
  mode=mode||dealMode(f);
  if(mode==='blocked'){toast(`Iron Syndicate won't release ${f.name}. Wait until his deal is nearly up (${wkTxt(f.contract.until-8)}).`,'r',5000);return;}
  if(!f.myFighter&&S.myF.length>=8){toast('Your stable is full — 8 fighters max.','r');return;}
  if((f.noTalksUntil||0)>S.week){toast(`${f.name}'s camp won't take your calls until ${wkTxt(f.noTalksUntil)}.`,'r',4000);return;}
  const ask=dealAsk(f,mode);
  dealState={f,mode,ask,fee:releaseFee(f),patience:ask.patience,msg:'',done:false,
    offer:{bonus:ask.bonus,cut:Math.min(BASE_CUT,ask.maxCut),wage:ask.wage,fights:ask.fights}};
  renderDeal();
  document.getElementById('deal-bg').classList.add('on');
}
function agentLine(st){
  const{f,mode,ask}=st;
  if(ask.rival)return `${ask.rival.by} have offered ${money(ask.rival.bonus)} up front, a ${pct(ask.rival.cut)} cut and $${ask.rival.wage}/wk. You'll have to beat that.`;
  if(f.leavingTo)return `He's already shaken hands with ${f.leavingTo}. It'll take something special to change his mind.`;
  if(mode==='resign')return (f.morale||60)>=65?`He's happy here — but loyalty still has a price.`:`He's frustrated. This won't be cheap.`;
  if(mode==='poach')return st.fee?`He's under contract with ${f.stable}. Pay the release fee and we'll talk.`:`His deal with ${f.stable} is nearly up and he's listening — if the numbers are right.`;
  if(f.rivalInterest)return `Iron Syndicate have already called. Move quickly.`;
  return `He's a free agent and he knows what he's worth.`;
}
function renderDeal(){
  const st=dealState,{f,ask,offer:o}=st,body=document.getElementById('deal-body');
  document.getElementById('deal-title').textContent=st.mode==='resign'?'CONTRACT TALKS — NEW DEAL':st.mode==='poach'?'CONTRACT TALKS — APPROACH':'CONTRACT TALKS — FREE AGENT';
  const bMax=Math.max(2000,Math.round(ask.bonus*2/500)*500),wMax=Math.max(600,Math.round(ask.wage*2/10)*10);
  body.innerHTML=`
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px">
      <div style="width:44px;height:44px;border-radius:50%;overflow:hidden;flex-shrink:0">${genAvatar(f,44)}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:calc(15px * var(--fs,1))">${f.name} ${phaseBadge(f)}</div>
        <div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">${nbf(f.nat)} ${f.nat.name} · Age ${f.age} · ${DIVS[f.dIdx].name} #${f.rank} · ${recTxt(f)} · Rtg ${rtgTxt(f)}${f.trait?' · '+f.trait.name:''}</div></div>
      <div style="text-align:right"><div class="deal-lbl">MARKET VALUE</div><div class="deal-big">${money(fighterValue(f))}</div></div>
    </div>
    <div class="deal-agent">🗣 <b>${mgrOf(f).name}</b> <span style="color:var(--dim2)">(${MT(f).lbl}${mgrOf(f).type==='adviser'?' · advises several fighters':''})</span>: ${agentLine(st)}<div style="font-size:calc(12.5px * var(--fs,1));color:var(--dim);margin-top:3px">${MT(f).desc} Relationship: <b style="color:${relLbl(mgrRel(f))[1]}">${relLbl(mgrRel(f))[0]}</b></div></div>
    <div class="deal-asks">Asking: <b>${money(ask.bonus)}</b> up front · cut no higher than <b>${pct(ask.maxCut)}</b> · <b>$${ask.wage}/wk</b> · <b>${ask.fights}</b>-fight deal</div>
    ${st.fee?`<div class="deal-asks" style="border-left-color:var(--red)">Release fee to ${f.stable}: <b style="color:var(--red)">${money(st.fee)}</b></div>`:''}
    <div class="deal-sl"><span>Signing bonus</span><input type="range" class="wage-sl" id="dl-bonus" min="0" max="${bMax}" step="500" value="${o.bonus}"/><b id="dv-bonus"></b></div>
    <div class="deal-sl"><span>Your cut</span><input type="range" class="wage-sl" id="dl-cut" min="10" max="40" step="1" value="${Math.round(o.cut*100)}"/><b id="dv-cut"></b></div>
    <div class="deal-sl"><span>Weekly wage</span><input type="range" class="wage-sl" id="dl-wage" min="100" max="${wMax}" step="10" value="${o.wage}"/><b id="dv-wage"></b></div>
    <div class="deal-sl"><span>Length</span><input type="range" class="wage-sl" id="dl-fights" min="1" max="6" step="1" value="${o.fights}"/><b id="dv-fights"></b></div>
    <div style="display:flex;justify-content:space-between;font-size:calc(13px * var(--fs,1));margin-top:8px"><span>Agent's read: <b id="dv-read"></b></span><span style="color:var(--dim)">Patience <span id="dv-pat" style="color:var(--gold)"></span></span></div>
    <div class="deal-meter"><div class="deal-meter-fill" id="dv-meter"></div></div>
    <div class="deal-sum" id="dv-sum"></div>
    <div id="dv-msg"></div>
    <div style="display:flex;gap:8px;margin-top:10px" id="dv-btns">
      <button class="btn g" id="dl-go" style="flex:1;padding:9px;font-size:calc(15px * var(--fs,1))">✍️ SUBMIT OFFER</button>
      <button class="btn" id="dl-walk" style="flex:1;padding:9px">WALK AWAY</button>
    </div>`;
  if(isFem(f))body.innerHTML=sheify(body.innerHTML);
  const upd=()=>{
    o.bonus=+document.getElementById('dl-bonus').value;o.cut=+document.getElementById('dl-cut').value/100;
    o.wage=+document.getElementById('dl-wage').value;o.fights=+document.getElementById('dl-fights').value;
    const ch=acceptChance(offerScore(st.ask,o));
    document.getElementById('dv-bonus').textContent=money(o.bonus);
    document.getElementById('dv-cut').textContent=pct(o.cut);
    document.getElementById('dv-wage').textContent=`$${o.wage}/wk`;
    document.getElementById('dv-fights').textContent=`${o.fights} fight${o.fights>1?'s':''}`;
    const col=ch>=.6?'var(--green)':ch>=.3?'var(--gold)':'var(--red)';
    document.getElementById('dv-read').innerHTML=`<span style="color:${col}">${ch>=.8?'He signs':ch>=.6?'Likely':ch>=.3?'Could go either way':ch>0?'Unlikely':'No chance'} (${Math.round(ch*100)}%)</span>`;
    const m=document.getElementById('dv-meter');m.style.width=Math.round(ch*100)+'%';m.style.background=col;
    document.getElementById('dv-pat').textContent='●'.repeat(Math.max(0,st.patience))+'○'.repeat(Math.max(0,st.ask.patience-st.patience));
    const typ=Math.round(calcPurse(f.rank,f.dIdx,holdsBeltIn(f,f.dIdx)));
    document.getElementById('dv-sum').innerHTML=`Up front: <b style="color:var(--red)">${money(o.bonus+st.fee)}</b> · Wages: <b>$${o.wage}/wk</b> · On a typical ${money(typ)} purse you take <b style="color:var(--green)">${money(typ*o.cut)}</b>${o.cut>st.ask.maxCut+.04?' · <span style="color:var(--red)">he\'ll feel underpaid</span>':''}`;
  };
  ['bonus','cut','wage','fights'].forEach(k=>document.getElementById('dl-'+k).oninput=upd);upd();
  document.getElementById('dl-go').onclick=submitDeal;
  document.getElementById('dl-walk').onclick=closeDeal;
  document.getElementById('deal-x').onclick=closeDeal;
}
function closeDeal(){document.getElementById('deal-bg').classList.remove('on');dealState=null;renderAll();}
function submitDeal(){
  const st=dealState;if(!st||st.done)return;const{f,offer:o}=st;
  const cost=o.bonus+st.fee;
  if(S.cash<cost){toast(`You need ${money(cost)} up front.`,'r');return;}
  const msg=document.getElementById('dv-msg');
  if(Math.random()<acceptChance(offerScore(st.ask,o))){
    st.done=true;
    const prev=f.stable,wasFree=!f.myFighter&&!prev;
    if(st.fee)ledger(`Release fee — ${prev}`,-st.fee);
    if(o.bonus)ledger(`Signing bonus — ${f.name}`,-o.bonus);
    giveContract(f,{...o},fighterAsk(f,'resign').maxCut);
    if(!f.myFighter)auctionWon(f);
    if(!f.myFighter){
      if(prev==='Iron Syndicate'){if(S.rival)S.rival.fighters=S.rival.fighters.filter(id=>id!==f.id);storyStolen(f);}
      f.myFighter=true;f.stable='Syndicate HQ';f.rivalInterest=false;S.myF.push(f);gainRep(1);
      fMile(f,'✍️',`Signed with ${(S.career&&S.career.gym)||'Syndicate HQ'}${prev?' from '+prev:' as a free agent'}`);
      if(f.rank<=10&&(wasFree||st.mode==='poach'))S.coups=(S.coups||0)+1;
      log(`✍️ SIGNED: ${f.nat.code} ${f.name} (${DIVS[f.dIdx].name} #${f.rank})${prev?` from ${prev}`:''} — ${money(o.bonus)} bonus, ${pct(o.cut)} cut, $${o.wage}/wk, ${o.fights} fights.`,'hot');
    } else log(`✍️ ${f.name} signs a new ${o.fights}-fight deal — ${money(o.bonus)} bonus, ${pct(o.cut)} cut, $${o.wage}/wk.`,'green');
    f.leavingTo=null;S.poach=S.poach.filter(p=>p.fid!==f.id);adjM(f,12);mgrRelAdj(f,o.cut<=fighterAsk(f,'resign').maxCut?8:2);f.unhappyUntil=0;
    msg.innerHTML=`<div class="snote" style="border-left-color:var(--green);margin-top:10px"><b style="color:var(--green)">DEAL DONE.</b> ${f.name} puts pen to paper.</div>`;
    document.getElementById('dv-btns').innerHTML='<button class="btn g" id="dl-done" style="flex:1;padding:9px">DONE</button>';
    document.getElementById('dl-done').onclick=closeDeal;
    toast(`✍️ ${f.name} signed — ${o.fights}-fight deal`,'g',4000);chkGoals();
    return;
  }
  st.patience--;
  const a=st.ask,gaps=[
    {g:a.bonus?(a.bonus-o.bonus)/a.bonus:0,t:`We need ${money(a.bonus)} up front, minimum.`},
    {g:(o.cut-a.maxCut)*4,t:`He won't give up more than ${pct(a.maxCut)} of his purses.`},
    {g:(a.wage-o.wage)/a.wage,t:`$${a.wage} a week. That's not negotiable.`},
    {g:Math.abs(o.fights-a.fights)*.15,t:`He wants a ${a.fights}-fight deal.`},
  ].sort((x,y)=>y.g-x.g);
  if(st.patience<=0){
    st.done=true;f.noTalksUntil=S.week+6;mgrRelAdj(f,-6);
    msg.innerHTML=`<div class="snote" style="border-left-color:var(--red);margin-top:10px"><b style="color:var(--red)">TALKS COLLAPSE.</b> His agent hangs up — no more talks until ${wkTxt(f.noTalksUntil)}.</div>`;
    document.getElementById('dv-btns').innerHTML='<button class="btn" id="dl-done" style="flex:1;padding:9px">CLOSE</button>';
    document.getElementById('dl-done').onclick=closeDeal;
    if(f.myFighter)adjM(f,-6);
    return;
  }
  a.bonus=Math.round(a.bonus*1.04/500)*500;
  msg.innerHTML=`<div class="snote" style="border-left-color:var(--orange);margin-top:10px"><b style="color:var(--orange)">REJECTED.</b> "${gaps[0].g>0?gaps[0].t:'Not good enough. Sweeten it.'}"</div>`;
  document.getElementById('dl-bonus').dispatchEvent(new Event('input'));
}

// ── Contracts & free agency tab
function renderMarket(el){
  document.getElementById('bcast-txt').textContent=`CONTRACTS & FREE AGENCY — ${wkTxt(S.week).toUpperCase()}`;
  let h=`<div class="snote">Every deal has four terms: the signing bonus, your cut of his purses, his weekly wage and the number of fights. Better fighters accept a smaller cut. When a contract runs out you have 6 weeks to agree a new one — and rival promoters circle fighters in the last fight of a deal.</div>`;
  const myP=S.poach.filter(p=>{const f=fById(p.fid);return f&&f.myFighter;});
  if(myP.length){
    h+=`<div class="ptitle" style="margin-bottom:6px">🦈 RIVAL OFFERS FOR YOUR FIGHTERS</div>`+myP.map(p=>{const f=fById(p.fid);return gtxF(`<div class="offer order-card" style="border-left-color:var(--red)">
      <div class="of-icon">🦈</div><div class="of-text"><strong>${p.by} want ${f.name}</strong><br/>
      ${money(p.bonus)} up front · ${pct(p.cut)} cut · $${p.wage}/wk · ${p.fights} fights<br/>
      <span class="of-warn">Answer by ${wkTxt(p.exp)} — or he agrees terms with them.</span></div>
      <div class="of-acts"><button class="btn g" data-mk="match:${f.id}">BEAT THE OFFER</button><button class="btn r" data-mk="letgo:${p.fid}">LET HIM GO</button></div></div>`,f);}).join('');
  }
  h+=`<div class="ptitle" style="margin:6px 0">YOUR STABLE — CONTRACTS</div><div class="mk-wrap"><table class="srt mk-table"><thead><tr><th>FIGHTER</th><th>CUT</th><th>FIGHTS</th><th>WAGE</th><th>VALUE</th><th>STATUS</th><th></th></tr></thead><tbody>`+
    (S.myF.map(f=>{const c=f.contract||{};const exp=c.fightsRemaining===0;
      const status=f.leavingTo?`<span style="color:var(--red)">➜ ${f.leavingTo}</span>`:exp?`<span style="color:var(--red)">EXPIRED · leaves ${wkShort((c.expiredWeek||S.week)+6)}</span>`:S.poach.some(p=>p.fid===f.id)?'<span style="color:var(--red)">Rival offer</span>':c.fairCut!=null&&c.cut>c.fairCut+.04?'<span style="color:var(--orange)">Feels underpaid</span>':c.fightsRemaining===1?'<span style="color:var(--gold)">Last fight</span>':'<span style="color:var(--green)">Settled</span>';
      return `<tr><td><a data-pf="${f.id}">${f.name}</a> ${phaseBadge(f)}</td><td>${pct(cutOf(f))}</td><td>${c.fightsRemaining??'—'}/${c.fightsTotal??'—'}</td><td>$${f.wage||0}</td><td>${money(fighterValue(f))}</td><td>${status}</td><td><button class="btn ${exp||f.leavingTo?'r':'b'}" data-mk="deal:${f.id}">${exp?'RE-SIGN':'NEW DEAL'}</button></td></tr>`;}).join('')||'<tr><td colspan="7" style="color:var(--dim)">No fighters signed.</td></tr>')+`</tbody></table></div>`;
  h+=auctionHTML();
  mktInit();
  const mdivs=mktF.div==='all'?DIVS.map((_,i)=>i):[+mktF.div];
  const allF=mktList(mdivs,f=>fighterAsk(f,'sign').bonus+releaseFee(f)).filter(f=>!auctionOf(f)),fas=allF.slice(0,mktF.n);
  h+=`<div class="ptitle" style="margin:12px 0 6px">THE MARKET — ${S.fighters.filter(f=>!f.myFighter&&!f.stable).length} FREE AGENTS IN THE WORLD</div>${mktBarHTML([['all','ALL'],...DIVS.map((d,i)=>[String(i),d.abbr])])}
    <div class="snote" style="margin:4px 0">${allF.length} fighter${allF.length===1?'':'s'} match. Fighters still under contract can be approached — you pay their promoter a release fee unless the deal is nearly up.</div>
    <div class="mk-wrap"><table class="mk-table"><thead><tr>${mktTh('name','FIGHTER')}${mktTh('rank','DIV')}${mktTh('young','AGE')}${mktTh('rtg','RTG')}${mktTh('pot','POT')}<th>CONTRACT</th>${mktTh('cheap','ASKING')}<th></th></tr></thead><tbody>`+
    (fas.map(f=>{const a=fighterAsk(f,'sign'),fee=releaseFee(f),m=dealMode(f);
      return `<tr><td>${nb(f.nat)} <a data-pf="${f.id}">${f.name}</a> ${phaseBadge(f)}${f.rivalInterest?' 🔥':''}${f.injury?' 🏥':''}</td><td>${DIVS[f.dIdx].abbr} #${f.rank}</td><td>${f.age}</td><td>${rtgTxt(f)}</td><td style="color:var(--gold)">${potTxt(f)}</td>
        <td style="font-size:calc(12px * var(--fs,1))">${f.stable?`${f.stable}${fee?` · release ${money(fee)}`:' · deal ending'}`:'<span style="color:var(--green)">free agent</span>'}</td><td>${money(a.bonus)} · ≤${pct(a.maxCut)}</td>
        <td><button class="btn ${f.stable?'o':'g'}" data-mk="deal:${f.id}" ${(f.noTalksUntil||0)>S.week||m==='blocked'?'disabled':''}>${f.stable?'APPROACH':'NEGOTIATE'}</button></td></tr>`;}).join('')||'<tr><td colspan="8" style="color:var(--dim)">Nobody matches — widen the filters.</td></tr>')+`</tbody></table></div>${mktMoreHTML(allF.length)}`;
  h+=promoterHTML();
  el.innerHTML=h;mktWire(el,()=>renderMarket(el));
  el.querySelectorAll('[data-pf]').forEach(a=>{a.onclick=()=>{const f=fById(+a.dataset.pf);if(f)showProfile(f);};});
  el.querySelectorAll('[data-mk]').forEach(b=>{b.onclick=()=>{
    const[act,id]=b.dataset.mk.split(':'),f=fById(+id);if(!f)return;
    if(act==='letgo'){const p=S.poach.find(x=>x.fid===f.id);if(p)resolvePoach(p);renderAll();}
    else openDeal(f,act==='match'?'resign':undefined);
  };});
}
function sparkSVG(arr,w=240,h=40){
  if(arr.length<2)return '';
  const mn=Math.min(...arr)-2,mx=Math.max(...arr)+2;
  const pts=arr.map((v,i)=>`${(i/(arr.length-1)*w).toFixed(1)},${(h-(v-mn)/(mx-mn)*h).toFixed(1)}`).join(' ');
  return `<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block"><polyline points="${pts}" fill="none" stroke="var(--gold)" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
}
function careerHTML(f){
  const ph=careerPhase(f),w=Math.round(f.wear||0),st=Math.max(1,Math.min(5,Math.round((potOf(f)-50)/9)));
  let con='';
  if(f.myFighter&&f.contract&&f.contract.promo){const c=f.contract;con=c.fightsRemaining===0?`<span style="color:var(--red)">Expired — re-sign him from the inbox or he leaves</span>`:`${c.fightsRemaining}/${c.fightsTotal} fights left · ${money(c.purse)} a fight`;}
  else if(f.myFighter&&f.contract&&f.contract.boxer)con=`You keep ${pct(cutOf(f))} of every purse — your manager & trainer take ${pct(1-cutOf(f))}`;
  else if(f.myFighter&&f.contract){const c=f.contract;
    con=c.fightsRemaining===0?`<span style="color:var(--red)">Expired — leaves ${wkTxt((c.expiredWeek||S.week)+6)} unless re-signed</span>`:`${c.fightsRemaining}/${c.fightsTotal} fights · ${pct(cutOf(f))} cut · $${f.wage||0}/wk`;
    if(f.leavingTo)con+=`<br><span style="color:var(--red)">Agreed to join ${f.leavingTo} when this deal ends</span>`;}
  else if(f.stable&&f.contract?.until!=null){const fee=releaseFee(f);con=`${f.stable} · to ${wkTxt(f.contract.until)}${fee?` · release fee ${money(fee)}`:' · <span style="color:var(--green)">open to offers</span>'}`;}
  else if(!f.myFighter){const a=fighterAsk(f,'sign');con=`<span style="color:var(--green)">FREE AGENT</span> — asking ~${money(a.bonus)}, ≤${pct(a.maxCut)} cut${f.rivalInterest?' · 🔥 rival interest':''}`;}
  const hist=(f.rH||[]).concat(f.rating);
  return `<div class="msec"><div class="msec-title">CAREER</div>
    <div class="car-row"><span>Phase</span><b style="color:${ph.c}">${ph.l}</b></div>
    <div class="car-row"><span>Potential</span><b style="color:var(--gold)">${fogOf(f)?potTxt(f):'★'.repeat(st)+'☆'.repeat(5-st)}</b></div>
    <div class="car-row"><span>Punishment taken</span><span class="wear-bg"><span class="wear-fill" style="width:${w}%;background:${w>=70?'var(--red)':w>=45?'var(--orange)':'var(--green)'}"></span></span><b>${w}</b></div>
    ${f.injury?`<div class="car-row" style="color:var(--red)"><span>🏥 ${f.injury.name}</span><b>back ${wkShort(f.injury.until)}</b></div>`:''}
    ${f.retinaRisk?`<div class="car-row" style="color:var(--red)"><span>⚠ Fighting on with a damaged retina</span></div>`:''}
    ${(()=>{const L=layoffOf(f),rl=rustLbl(rustOf(f,null,0)),sc=Object.entries(f.scars||{}).filter(([k,n])=>n>0&&INJURIES[k]).map(([k,n])=>`${INJURIES[k].name.toLowerCase()}${n>1?' ×'+n:''}`);
      return (rl?`<div class="car-row" style="color:${rl[1]}"><span>🕸 ${rl[0]} — ${L} weeks since his last fight</span></div>`:'')+(sc.length?`<div class="car-row" style="font-size:calc(13px * var(--fs,1));color:var(--dim)"><span>🩹 Medical history: ${sc.join(', ')}${(f.scars&&f.scars.hand>=2)?' · <b style="color:var(--orange)">brittle hands</b>':''}</span></div>`:'')+timelineHTML(f);})()}
    <div class="car-row"><span>Contract</span><span style="text-align:right">${con||'—'}</span></div>
    ${f.amRecord||(f.medals&&f.medals.length)?`<div class="car-row"><span>${f.homegrown?'🎓 Academy graduate · amateur':'Amateur pedigree'}</span><b>${f.amRecord||''} ${(f.medals||[]).map(m=>MEDAL_ICON[m.medal]).join('')}</b></div>`:''}
    <div class="car-row"><span>Market value</span><b>${money(fighterValue(f))}</b></div>
    ${f.myFighter?`<div class="car-row"><span>Career earnings (his take-home)</span><b>${money(f.earnings||0)}</b></div>`:''}${lifePanel(f)}
    ${(f.titlesWon||0)?`<div class="car-row"><span>World titles won</span><b style="color:var(--gold)">${f.titlesWon}</b></div>`:''}
    ${hist.length>=3&&!fogOf(f)?`<div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin:6px 0 2px">RATING OVER TIME · peak ${f.peakRating||f.rating}</div>${sparkSVG(hist)}`:''}
  </div>`;
}

