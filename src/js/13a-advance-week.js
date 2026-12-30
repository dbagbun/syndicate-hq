// ═══════════════════════════════════════════════
// ADVANCE WEEK
// ═══════════════════════════════════════════════
function advWeek(){
  if(document.getElementById('hud')?.classList.contains('on'))return;
  if(bxDone()){showCareerSummary();return;}   // a retired fighter has no next week
  // Fight night: your fighters' bouts must be settled before the week moves on
  if(dueFights().length){openFightNight();return;}
  if(prEventDue()){openPrEvent();return;}
  // Show overlay
  const overlay=document.getElementById('advance-overlay');
  const eventsEl=document.getElementById('adv-events');
  const wkEl=document.getElementById('adv-wk-num');
  overlay.classList.add('on');
  wkEl.textContent=wkShort(S.week+1);
  eventsEl.innerHTML='';
  const addEvt=(msg)=>{const d=document.createElement('div');d.textContent=msg;eventsEl.appendChild(d);};

  setTimeout(()=>{
    S.week++;
    // Track cash history for sparkline
    if(!S.cashHistory)S.cashHistory=[];
    S.cashHistory.push(S.cash);
    if(S.cashHistory.length>20)S.cashHistory.shift();

    const oh=OH();
    ledger(`Weekly overhead (${wkTiny(S.week)})`,-oh);
    if(S.sponsorInc>0)ledger('Sponsor income',S.sponsorInc);
    if(!isBoxer())ledger('Gym memberships',memberIncome());
    weeklyTrain();fireWorldTicker();

    const weekEvents=[];
    careerTick(weekEvents);tvTick(weekEvents);academyTick(weekEvents);boxerAmTick(weekEvents);fightWeekTick(weekEvents);storyTick(weekEvents);careerModeTick();disputeTick();dopeTick();weightTick();campTick();trainerTick();staffTick();mediaTick();lifeTick();loanTick();repTick();fixDoubleBookings();mgrTick();chemTick();linealTick();scarTick();rivalryTick();promoTick();
    const used=lockedIds();
    S.fighters.forEach(f=>{
      if(f.myFighter||used.has(f.id)||f.coolUntil>S.week)return;
      const champ=holdsBeltIn(f,f.dIdx);
      if(Math.random()<(champ?.025:.1)){
        const pool=S.rankings[f.dIdx].filter(x=>x!==f&&!used.has(x.id)&&!x.myFighter&&x.coolUntil<=S.week&&!holdsBeltIn(x,f.dIdx)&&(!champ||x.rank<=12));
        if(!pool.length)return;
        let near=pool.filter(x=>Math.abs((x.rank||0)-(f.rank||0))<=8);
        if(fastTrackOn(f)){const ft=pool.filter(x=>x.rank>=6&&x.rank<=((f.wins||0)<3?30:18));if(ft.length)near=ft;}
        const pk=near.length?near:pool;
        const opp=aiPickOpp(f,pk,champ);
        const res=simulate(f,opp);recordBout(f,opp,res,titleContext(f,opp,null));awardCand(res,null);
        if(res.draw){drawRecord(f,opp,res);used.add(f.id);used.add(opp.id);return;}
        res.winner.wins++;tallyKO(res.winner,res.method);res.loser.losses++;
        [res.winner,res.loser].forEach((x,i)=>{x.hist=x.hist||[];x.hist.unshift({week:S.week,opp:(i?res.winner:res.loser).name,r:i?'L':'W',method:res.method});if(x.hist.length>10)x.hist.pop();});
        res.winner.streak=(res.winner.streak||0)+1;res.loser.streak=0;
        const ko=res.method==='KO';
        res.winner.coolUntil=S.week+calcCD(true,false,res.winner.rank);
        res.loser.coolUntil=S.week+calcCD(false,ko,res.loser.rank);
        if(res.winner.rank>res.loser.rank)[res.winner.rank,res.loser.rank]=[res.loser.rank,res.winner.rank];
        processBelts(res.winner,res.loser,f.dIdx);
        used.add(f.id);used.add(opp.id);
        if(ko&&Math.min(res.winner.rank||999,res.loser.rank||999)<=10)weekEvents.push(`KO: ${res.winner.name} knocks out ${res.loser.name}`);   // only the ones people talk about
      }
    });
    processRetirements();
    rivalTick();

    // Weight miss check — fighters on fight night may fail to make weight
    S.card.filter(f=>f.isMine&&f.fightWeek===S.week).forEach(fight=>{
      const myF=fight.fa.myFighter?fight.fa:fight.fb;
      oppWeightMiss(fight,myF);
      if(rollWeightMiss(myF,fight)){
        const overBy=(Math.random()*2+0.2).toFixed(1);
        fight.weightMiss=true;cstat('miss');if(myF===fight.fa)fight.missA=true;else fight.missB=true;
        fight.purse=Math.round(fight.purse*0.85); // 15% purse penalty
        adjM(myF,-15);
        log(`⚠ WEIGHT MISS: ${myF.name} came in ${overBy}lbs heavy for ${DIVS[myF.dIdx].name} bout. Purse cut 15%. Morale -15.`,'red');
        toast(`⚖️ ${myF.name} missed weight by ${overBy}lbs! Purse docked.`,'r',6000);
        // Title rules at the scale: a champion is stripped; a challenger can't win the belt
        const d=myF.dIdx,myB=beltsIn(myF,d),opp=fight.fa===myF?fight.fb:fight.fa;
        if(myB.length){
          if(fight.orderId){S.orders=S.orders.filter(x=>x.id!==fight.orderId);fight.orderId=null;}
          const ois=myB.map(b=>ORGS.indexOf(b.org));
          ois.forEach(oi=>stripBelt(d,oi,'stripped at the scale'));
          fight.vacantOn={ois,eligible:opp.id};
          toast(`⛔ ${myF.name} stripped at the weigh-in — only ${opp.name} can win the belt`,'r',6000);
        } else if(titleContext(fight.fa,fight.fb,fight).title){
          fight.titleBlockedFor=myF.id;
          log(`⚖️ ${myF.name} is no longer eligible to win the title — only ${opp.name} can leave with a belt.`,'red');
        }
      }
    });
    S.card=S.card.filter(f=>f.isMine);
    rebuildR();sanctionTick(weekEvents);gpTick(weekEvents);p4pTick(weekEvents);prTick(weekEvents);bxTick(weekEvents);bxStoryTick(weekEvents);facTick(weekEvents);sstTick(weekEvents);prsTick(weekEvents);sfTick(weekEvents);recTick(weekEvents);scenTick(weekEvents);eraTick(weekEvents);wmTick(weekEvents);coTick(weekEvents);genCard();genOffers();dashRankTick();
    // Rematch clauses that weren't answered are enforced
    S.offers.filter(o=>o.forced&&o.exp<=S.week).forEach(o=>{acceptOffer(o,true);weekEvents.push(`🔁 Rematch enforced: ${o.fighter.name} vs ${o.opp.name}`);});

    // Show events in overlay
    const fightNights=dueFights();
    if(fightNights.length)weekEvents.unshift(`⭐ FIGHT NIGHT — ${fightNights.map(f=>(f.fa.myFighter?f.fa:f.fb).name).join(', ')}`);
    const newOffers=S.offers.filter(o=>o.exp===S.week+2);
    if(newOffers.length)weekEvents.push(`📋 New offer: ${newOffers[0].fighter.name}`);
    if(S.sponsorInc>0)weekEvents.push(`💰 Sponsor income: +$${S.sponsorInc.toLocaleString()}`);
    weekEvents.slice(0,4).forEach(e=>addEvt(e));
    if(!weekEvents.length)addEvt('Quiet week in the boxing world...');

    if(S.cash<0&&!(S.career&&S.career.ended)){
      if(DIFF().bailout&&!S.career.bailout){
        S.career.bailout=true;ledger('Investor bailout',Math.abs(S.cash)+25000);gainRep(-10);
        milestone('🆘','Broke — an investor bails the gym out. It only happens once.');
        log('🆘 You ran out of money. An investor covers the debt and adds $25,000 — but there won\'t be a second time. Reputation −10.','red');
        toast('🆘 Investor bailout — this only happens once','r',7000);
      } else if(debtWeek()){overlay.classList.remove('on');renderAll();endCareer('bankrupt');return;}
    }
    if(S.cash>=0)S.redWeeks=0;
    if(careerOver())setTimeout(()=>endCareer('complete'),1600);

    chkGoals();triggerEvent();saveGame();
    updateSeasonBar();

    // Year-end review (fires at end of each 52-week year)
    if(S.week%YEAR_WEEKS===0)setTimeout(triggerYearEnd,1200);

    setTimeout(()=>{
      overlay.classList.remove('on');
      renderAll();
      setTimeout(()=>{if(S.academy&&S.academy.pending)showAmResults();else showWSum();},300);
    },900);
  },400);
}
function calcCD(win,ko,rank){const rm=rank<=3?1.5:rank<=8?1.2:rank<=15?.9:.55;let b=win?4+Math.floor(Math.random()*7):ko?14+Math.floor(Math.random()*10):8+Math.floor(Math.random()*8);return Math.max(1,Math.round(b*rm));}

