// ═══════════════════════════════════════════════
// TRAINING CAMPS — where he trains, who he spars, how hard he goes
// ═══════════════════════════════════════════════
const CAMP_SITES={
  home:{name:'Home gym',icon:'🏠',cost:0,desc:'Free. Familiar, but family, friends and nightlife are never far away.'},
  altitude:{name:'Altitude camp',icon:'⛰',cost:1200,desc:'Thin mountain air builds lungs. Better stamina on fight night.'},
  fighttown:{name:'Fight-town camp',icon:'🏙',cost:1500,desc:'The deepest sparring pool there is. Sharper on the night — and elite sparring partners are available.'},
  retreat:{name:'Secluded retreat',icon:'🌲',cost:500,desc:'Old-school: chopping wood, roadwork, no distractions. Fewer injuries, better morale.'},
};
const SPAR={
  mimic:{name:'Style mimic',cost:700,desc:'A partner who fights like the opponent. Takes the sting out of his style.'},
  power:{name:'Big puncher',cost:500,desc:'Hardens his chin — and hits back. Raises the injury risk a little.'},
  speed:{name:'Fast hands',cost:500,desc:'Sharpens timing and accuracy.'},
  elite:{name:'Ranked contender',cost:2000,desc:'Real rounds against a ranked fighter. Fight-town camps only. The wars in the gym get talked about.'},
};
const CAMP_INT={light:{name:'Light',mult:.6,inj:.5,train:.8},std:{name:'Standard',mult:1,inj:1,train:1},hard:{name:'Hard',mult:1.2,inj:2,train:1.3}};
const CAMP_WINDOW=8;
function campOf(fight){if(!fight.camp)fight.camp={id:++S.decSeq,site:'home',spar:[],int:'std',wks:0,siteWks:0};return fight.camp;}
const inCampWindow=f=>f.isMine&&f.fightWeek>S.week&&f.fightWeek-S.week<=CAMP_WINDOW;
function campCost(c){return CAMP_SITES[c.site].cost+c.spar.reduce((t,k)=>t+SPAR[k].cost,0);}
function campRisk(c,f){
  let r=.007*CAMP_INT[c.int].inj*(c.site==='retreat'?.6:1)*(c.spar.includes('power')?1.3:1)*(c.spar.includes('elite')?1.4:1)*(f.age>=32?1.4:1)*(hasStaff('team_doctor')?.7:1);
  return r;
}
function campTrainMult(fight){return fight&&fight.camp?CAMP_INT[fight.camp.int].train:1;}
function campLabel(fight,me){
  const c=fight.camp;const foc=me.campFocus?me.campFocus.toUpperCase()+' focus':'⚠ No focus set';
  if(!c)return `💪 ${foc}`;
  return `${CAMP_SITES[c.site].icon} ${CAMP_SITES[c.site].name} · ${CAMP_INT[c.int].name}${c.spar.length?` · ${c.spar.length} sparring`:''} · ${foc}${c.inj?' · 🩹 INJURED':c.hurt?' · 🩹 hurt':''}`;
}

// In the ring: what the camp built
function campInit(fs,fight){
  if(!fight||!fight.camp)return fs;
  const c=fight.camp;
  ['a','b'].forEach(k=>{
    const s=fs.sides[k];if(!s.f.myFighter)return;
    const o=fs.sides[k==='a'?'b':'a'];
    const m=Math.min(1,c.wks/6)*CAMP_INT[c.int].mult,ms=Math.min(1,c.siteWks/3)*m;
    if(c.site==='altitude'){s.sta*=1+.06*ms;s.maxSta*=1+.06*ms;}
    if(c.site==='fighttown'){s.camp*=1+.015*ms;s.accCamp*=1+.015*ms;}
    if(c.spar.includes('mimic')&&c.mimicStyle===(o.f.styleKey||'BOXER_P')){s.mm*=1+.04*m;o.mm*=1-.04*m;}
    if(c.spar.includes('power'))s.chinBonus+=3*m;
    if(c.spar.includes('speed'))s.accCamp*=1+.04*m;
    if(c.spar.includes('lefty')&&isLefty(o.f)){s.stPen*=1-.75*m;o.stBon*=1-.4*m;}
    if(c.spar.includes('elite')){s.camp*=1+.02*m;s.accCamp*=1+.02*m;}
    if(c.hurt){s.camp*=.9;s.chinBonus-=2;}
    if(c.shaken)s.camp*=.985;if(c.film)s.accCamp*=.985;
    mateInit(s,c);
  });
  return fs;
}

// Week by week in camp
function campTick(){
  S.card.filter(inCampWindow).forEach(fight=>{
    const c=campOf(fight),me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
    if(c.inj){if(S.week>=c.inj.exp)campInjuryChoice(c.id,'postpone');return;}
    const cost=campCost(c);if(cost)ledger(`Training camp — ${me.name}`,-cost);
    c.wks++;c.siteWks++;
    try{campEvent(fight,c,me,opp);}catch(e){console.error(e);}
    if(c.mate)mateWeek(fight,c,me);
    if(c.site==='retreat')adjM(me,1.5);
    if(c.site==='altitude'&&me.trait?.id==='hothead')adjM(me,-1);
    if(c.site==='home'&&Math.random()<(me.trait?.id==='hothead'?.08:.04)*lifeDistract(me)){adjM(me,-6);c.wks=Math.max(0,c.wks-1);log(`🏠 ${me.name} skips two days of camp — ${pick(['a family drama at home','one night out that became three','a falling-out with his old friends'])}. His trainer is not happy.`,'red');}
    if(c.spar.includes('elite')&&Math.random()<.06){boostStar(me,1);log(`🎥 Footage leaks from ${me.name}'s camp — real wars with a ranked contender. The fans are buzzing.`,'blue');}
    // the injury every trainer dreads
    if(!c.hurt&&fight.fightWeek-S.week>1&&Math.random()<campRisk(c,me)){
      const key=wpick(c.spar.includes('power')||c.spar.includes('elite')?{hand:3,cut:4,ribs:4}:{hand:3,cut:4,ribs:2});
      c.inj={key,exp:S.week+1};
      log(`🩹 ${me.name} picks up an injury in camp — ${INJURIES[key].name.toLowerCase()}. Decide what to do this week.`,'red');
      toast(`🩹 ${me.name} hurt in camp — ${INJURIES[key].name}`,'r',6000);
    }
    // word from the other camp
    if(fight.fightWeek-S.week===3&&!c.report&&Math.random()<.35){c.report=true;
      if(Math.random()<.5){opp.fwEdge=(opp.fwEdge||0)+.02;log(`📰 Word from ${opp.name}'s camp: he's been dropping sparring partners. He looks razor sharp.`,'purple');}
      else{opp.fwEdge=(opp.fwEdge||0)-.02;log(`📰 Whispers from ${opp.name}'s camp: he's been sluggish, and there's talk of a niggling injury.`,'purple');}}
  });
}
function campInjuryChoice(id,k){
  const fight=S.card.find(x=>x.camp&&x.camp.id===id);if(!fight)return;
  const c=fight.camp,me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa,key=c.inj&&c.inj.key;if(!key)return;
  c.inj=null;
  const pull=why=>{injure(me,key,'in sparring');pullFromFights(me);if(S.card.includes(fight)){removeFromCard(fight);fight.fa.bookedOnCard=fight.fb.bookedOnCard=false;}if(why)log(why,'red');};
  if(k==='pull'){gainRep(-1);pull(`❌ ${me.name} pulls out of the ${opp.name} fight. The promoter is not happy.`);}
  else if(k==='postpone'){
    if(Math.random()<.6&&!fight.orderId){fight.fightWeek+=5;fight.campWeeks=(fight.campWeeks||0)+5;fight.fw=null;fight._settle=null;c.wks=Math.max(0,c.wks-2);
      log(`📅 ${opp.name}'s team agrees to postpone. ${me.name} vs ${opp.name} moves to ${wkTxt(fight.fightWeek)}.`,'blue');}
    else pull(`❌ ${opp.name}'s team won't wait — ${me.name} is out and the fight is off.`);
  } else {c.hurt=true;c.hurtKey=key;log(`🩹 ${me.name} will fight through the ${INJURIES[key].name.toLowerCase()}. Nobody outside the camp can know.`,'purple');}
}
function campAfter(fight,res){
  if(!fight.camp||!fight.isMine)return;
  const me=fight.fa.myFighter?fight.fa:fight.fb,c=fight.camp;
  if(c.int==='hard')me.wear=Math.min(100,(me.wear||0)+1);
  if(c.hurt&&!me.injury&&Math.random()<.5)injure(me,c.hurtKey||'hand','— aggravated in the fight');
}
function campInbox(items){
  S.card.filter(x=>x.isMine&&x.camp&&x.camp.inj).forEach(fight=>{
    const c=fight.camp,me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa,I=INJURIES[c.inj.key];
    items.push({type:'urg',icon:'🩹',title:`${me.name.toUpperCase()} HURT IN CAMP — ${I.name.toUpperCase()}`,
      desc:`${fight.fightWeek-S.week} weeks until ${opp.name}. Pull out, ask to postpone (his team may refuse), or fight through it at reduced power. Unanswered, your matchmaker asks to postpone.`,
      btns:[{l:'📅 ASK TO POSTPONE',c:'b',fn:()=>campInjuryChoice(c.id,'postpone')},{l:'🩹 FIGHT THROUGH IT',c:'o',fn:()=>campInjuryChoice(c.id,'fight')},...(fight.orderId?[]:[{l:'❌ PULL OUT',c:'r',fn:()=>campInjuryChoice(c.id,'pull')}])]});
  });
}

// The camp planner
function openCamp(fight){
  const c=campOf(fight),me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
  const oppStyle=STYLES[opp.styleKey||'BOXER_P'].name,wo=fight.fightWeek-S.week;
  const card=(attr,k,o,on,extra,dis)=>`<button class="camp-o${on?' on':''}" data-${attr}="${k}" ${dis?'disabled':''}><b>${o.icon?o.icon+' ':''}${o.name}</b>${o.cost!==undefined?`<span class="camp-c">${o.cost?money(o.cost)+'/wk':'Free'}</span>`:''}<span class="camp-d">${extra||o.desc}</span></button>`;
  const risk=1-Math.pow(1-campRisk(c,me),Math.max(1,Math.min(CAMP_WINDOW,wo)-1));
  document.getElementById('camp-title').textContent=`CAMP — ${me.name.toUpperCase()} vs ${opp.name.toUpperCase()}`;
  document.getElementById('camp-body').innerHTML=`
    <div class="camp-top">Fight in <b>${wo} week${wo!==1?'s':''}</b> · camp runs the last ${CAMP_WINDOW} weeks · ${c.wks} week${c.wks!==1?'s':''} done${c.wks<6?` (full effect at 6)`:''}. ${opp.name} is a <b>${oppStyle}</b>.</div>
    <div class="ptitle">WHERE</div><div class="camp-grid">${Object.entries(CAMP_SITES).map(([k,o])=>card('csite',k,o,c.site===k)).join('')}</div>
    <div class="ptitle">SPARRING PARTNERS <span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">— up to two</span></div><div class="camp-grid">${Object.entries(SPAR).map(([k,o])=>card('cspar',k,o,c.spar.includes(k),k==='mimic'?`Fights like ${/^[AEIOU]/i.test(oppStyle)?'an':'a'} ${oppStyle}. Takes the sting out of ${surname(opp)}'s style.`:null,k==='elite'&&c.site!=='fighttown')).join('')}</div>
    <div class="ptitle">IN-HOUSE SPARRING <span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">— one of your own fighters</span></div>${mateCardsHTML(c,me,fight)}
    <div class="ptitle">INTENSITY</div><div class="camp-grid three">${Object.entries(CAMP_INT).map(([k,o])=>card('cint',k,o,c.int===k,k==='light'?'Half the injury risk, a softer edge.':k==='hard'?'Double the injury risk, the sharpest edge, extra wear.':'The usual.')).join('')}</div>
    <div class="ptitle">FOCUS</div><div class="camp-grid three">${['power','speed','conditioning'].map(k=>card('cfoc',k,{name:k[0].toUpperCase()+k.slice(1)},me.campFocus===k,k==='power'?'+12% power output':k==='speed'?'+8% speed and accuracy':'+10% stamina')).join('')}</div>
    <div class="camp-sum">Camp costs <b>${money(campCost(c))}</b> a week · injury risk over the rest of camp about <b style="color:${risk>.08?'var(--red)':'var(--green)'}">${Math.round(risk*100)}%</b></div>
    <button class="btn g" id="camp-done" style="width:100%;padding:8px;margin-top:8px">DONE</button>`;
  if(isFem(me)){const cb=document.getElementById('camp-body');cb.innerHTML=sheify(cb.innerHTML);}
  const re=()=>{openCamp(fight);renderAll();};
  document.querySelectorAll('#camp-body [data-csite]').forEach(b=>b.onclick=()=>{if(c.site!==b.dataset.csite){c.site=b.dataset.csite;c.siteWks=0;if(c.site!=='fighttown')c.spar=c.spar.filter(x=>x!=='elite');}re();});
  document.querySelectorAll('#camp-body [data-cspar]').forEach(b=>b.onclick=()=>{const k=b.dataset.cspar;if(c.spar.includes(k))c.spar=c.spar.filter(x=>x!==k);else{if(c.spar.length>=2){toast('Two sparring partners at most.','r');return;}c.spar.push(k);if(k==='mimic')c.mimicStyle=opp.styleKey||'BOXER_P';}re();});
  document.querySelectorAll('#camp-body [data-cmate]').forEach(b=>b.onclick=()=>{const id=+b.dataset.cmate;c.mate=c.mate===id?null:id;re();});
  document.querySelectorAll('#camp-body [data-cint]').forEach(b=>b.onclick=()=>{c.int=b.dataset.cint;re();});
  document.querySelectorAll('#camp-body [data-cfoc]').forEach(b=>b.onclick=()=>{me.campFocus=b.dataset.cfoc;re();});
  document.getElementById('camp-done').onclick=()=>document.getElementById('camp-bg').classList.remove('on');
  document.getElementById('camp-bg').classList.add('on');
}

// ═══════════════════════════════════════════════
// TRAINERS — named corners with philosophies, reputations and bonds with their fighters
// ═══════════════════════════════════════════════
const TR_PHIL={
  technician:{name:'Technician',icon:'🎯',desc:'Defence, timing, clean punching. Best with boxers, out-boxers and counter-punchers.',fits:['BOXER_P','OUTBOXER','COUNTER']},
  pressure:{name:'Pressure man',icon:'🔥',desc:'Cut the ring off and break them down. Best with swarmers and sluggers.',fits:['SWARMER','SLUGGER']},
  body:{name:'Body snatcher',icon:'🫁',desc:'Goes to the body. Drains the other man\'s gas tank.',fits:[]},
  motivator:{name:'Motivator',icon:'📣',desc:'Gets inside his fighter\'s head — for the better. Lifts morale and belief.',fits:[]},
  strategist:{name:'Strategist',icon:'♟',desc:'Reads fights and fixes problems between rounds. Better recovery in the corner.',fits:[]},
};
const TR_FEE=[0,150,300,600,1100,2000];
const TR_CAP=3;
function genTrainers(){
  const natPool=[];Object.entries(OFF_NATS).forEach(([c,w])=>{for(let i=0;i<w;i++)natPool.push(c);});
  const FEM=new Set(['Doreen','Lucille','Evelyn','Nina','Agnes','Glenda','Carol','Maureen','Siobhan','Aoife','Pilar','Lourdes','Graciela','Rosa','Elena','Mariko','Yoko','Olga','Irina','Ama','Ngozi','Heike','Camille','Anong','Marites','Hyacinth']);
  const used=new Set(),nm=c=>{let n,g=0;do{n=fighterName(c,false);}while(used.has(n)&&g++<50);used.add(n);return n;};
  const stars=[...Array(5).fill(5),...Array(10).fill(4),...Array(18).fill(3),...Array(15).fill(2),...Array(12).fill(1)];
  const phils=Object.keys(TR_PHIL);
  const T=stars.map((s,i)=>{const nat=pick(natPool);return{id:i+1,name:nm(nat),nat,stars:s,phil:phils[i%phils.length],caution:+(.1+Math.random()*.5).toFixed(2),age:38+rnd(32),fee:TR_FEE[s],hired:false,aiId:null,yw:0,titles:0,spec:TR_SPEC_KEYS[rnd(TR_SPEC_KEYS.length)]};});
  T.forEach(trRecordSeed);
  // the famous corners already work with the best fighters in the world
  const top=S.fighters.filter(f=>!f.myFighter).sort((a,b)=>b.rating-a.rating);
  T.filter(t=>t.stars>=4).forEach((t,i)=>{const f=top[i*2];if(f){t.aiId=f.id;f.trainerId=t.id;f.trBond=60+rnd(30);}});
  return T;
}
function trPool(){if(!S.trainers||!S.trainers.length)S.trainers=genTrainers();return S.trainers;}
const trById=id=>trPool().find(t=>t.id===id)||null;
const trOf=f=>f&&f.trainerId?trById(f.trainerId):null;
const starStr=n=>'★'.repeat(n)+'☆'.repeat(5-n);
function trFit(t,f){const P=TR_PHIL[t.phil];return P.fits.length?(P.fits.includes(f.styleKey||'BOXER_P')?1:.5):.8;}
const fitLbl=v=>v>=1?['Perfect fit','ct-home']:v>=.8?['Good fit','ct-neu']:['Poor fit','ct-away'];
function trainerTitle(f){const t=trOf(f);return t?`${t.name}`:'Trainer';}

// In the ring
function trainerInit(fs){
  ['a','b'].forEach(k=>{
    const s=fs.sides[k],o=fs.sides[k==='a'?'b':'a'],t=trOf(s.f);
    s.towel=t?t.caution:.2;
    if(!t)return;
    const eff=(t.stars/5)*trFit(t,s.f)*(.7+Math.min(100,s.f.trBond||30)/200);
    s.trRec=.4*eff;
    if(t.phil==='technician')s.accCamp*=1+.045*eff;
    else if(t.phil==='pressure')s.camp*=1+.04*eff;
    else if(t.phil==='body'){s.camp*=1+.02*eff;o.maxSta*=1-.03*eff;o.sta=Math.min(o.sta,o.maxSta);}
    else if(t.phil==='motivator')s.morale*=1+.04*eff;
    else if(t.phil==='strategist')s.trRec+=1.2*eff;
    const sp=trSpec(t);
    if(sp==='power')s.camp*=1+.02*eff;else if(sp==='speed')s.accCamp*=1+.02*eff;else if(sp==='defence')s.chinBonus+=2*eff;
    else if(sp==='conditioning'){s.sta*=1+.04*eff;s.maxSta*=1+.04*eff;}else if(sp==='corner')s.trRec+=.6*eff;
  });
  return fs;
}
// Between rounds: a caring corner pulls a beaten fighter out
function cornerRetire(fs,push,r){
  if(fs.winner||r<5||r>=(fs.maxR||12))return;
  for(const k of ['a','b']){
    const s=fs.sides[k],o=fs.sides[k==='a'?'b':'a'];
    if(s.h>=45)continue;
    const mine=fs.jR[0].reduce((t,x)=>t+(k==='a'?x.a:x.b),0),theirs=fs.jR[0].reduce((t,x)=>t+(k==='a'?x.b:x.a),0);
    const p=FK.towel*(s.towel||.2)*(theirs-mine>=3?1:.2)*(s.h<30?1.6:1)*(s.kd>=1?1.3:1);
    if(Math.random()<p){
      fs.winner=o.f;fs.method='TKO';fs.stopReason='Corner retirement';fs.koRnd=r;
      const t=trOf(s.f);
      push({by:k==='a'?'b':'a',type:'stop',thrown:0,landed:0,act:`🏳 ${t?t.name:`${s.f.name}'s corner`} has seen enough — ${s.f.name} won't come out for round ${r+1}. Retired on his stool!`});
      return;
    }
  }
}
function trainerDevMult(f){const t=trOf(f);return t&&f.myFighter?(1+.04*t.stars*trFit(t,f))*(trSpec(t)==='prospects'&&f.age<=24?1.15:1):1;}

// Hiring, firing, assigning
function hireCost(t){return t.aiId?t.fee*12:t.fee;}
function hireTrainer(t){
  const c=hireCost(t);if(S.cash<c){toast(`You need ${money(c)}.`,'r');return false;}
  ledger(t.aiId?`Prising ${t.name} away`:`Hired trainer ${t.name}`,-c);
  if(t.aiId){const f=fById(t.aiId);if(f){f.trainerId=null;f.trBond=0;log(`🧢 ${t.name} leaves ${f.name}'s corner to join your gym. ${f.name} is not happy about it.`,'blue');}t.aiId=null;}
  else log(`🧢 ${t.name} joins the gym — ${starStr(t.stars)} ${TR_PHIL[t.phil].name}.`,'blue');
  t.hired=true;
  // a boxer has one trainer: the new one takes over the corner at once
  if(isBoxer()&&meF()){assignTrainer(meF(),t.id);trPool().filter(x=>x.hired&&x!==t).forEach(fireTrainer);}
  return true;
}
function fireTrainer(t){t.hired=false;S.myF.filter(f=>f.trainerId===t.id).forEach(f=>{f.trainerId=null;f.trBond=0;adjM(f,-3);});log(`🧢 ${t.name} leaves the gym.`,'');}
function assignTrainer(f,tid){
  if(!tid){if(f.trainerId){f.trainerId=null;f.trBond=0;}return true;}
  const t=trById(tid);if(!t||!t.hired)return false;
  if(S.myF.filter(x=>x.trainerId===tid&&x!==f).length>=TR_CAP){toast(`${t.name} already has ${TR_CAP} fighters.`,'r');return false;}
  if(f.trainerId!==tid){f.trainerId=tid;f.trBond=30+(t.nat===(f.nat.code==='CU'?'US':f.nat.code)?10:0);log(`🧢 ${t.name} takes over ${f.name}'s corner.`,'blue');}
  return true;
}

// After the fight: bonds grow and break
function trainerAfter(fight,res){
  [fight.fa,fight.fb].forEach(f=>{
    const won=res.winner===f&&!res.draw,stopped=!won&&(res.method==='KO'||res.method==='TKO');
    if(res.draw)return;
    f.lstreak=won?0:(f.lstreak||0)+1;
    const t=trOf(f);if(!t)return;
    trRecordSeed(t);if(won){t.w++;if(titleContext(fight.fa,fight.fb,fight).title&&!holdsBeltIn(f,f.dIdx))t.champs++;}else t.l++;
    f.trBond=Math.max(0,Math.min(100,(f.trBond||30)+(won?(res.method==='KO'||res.method==='TKO'?8:6):stopped?-10:-6)));
    if(f.myFighter&&won)t.yw=(t.yw||0)+1;
    if(f.myFighter&&!won&&f.lstreak>=2&&f.trBond<40&&Math.random()<.45&&!(S.trCalls||[]).some(c=>c.fid===f.id)){
      S.trCalls=S.trCalls||[];S.trCalls.push({id:++S.decSeq,type:'split',fid:f.id,tid:t.id,exp:S.week+2});
      log(`🧢 After ${f.lstreak} defeats in a row, ${f.name} wants a new trainer.`,'red');
    }
  });
}
function trCall(id,k){
  const c=(S.trCalls||[]).find(x=>x.id===id);if(!c)return;S.trCalls=S.trCalls.filter(x=>x!==c);
  const t=trById(c.tid),f=c.fid?fById(c.fid):null;
  if(c.type==='split'){
    if(!f)return;
    if(k==='back'){adjM(f,-8);f.trBond=Math.min(100,(f.trBond||0)+10);log(`🧢 You back ${t?t.name:'his trainer'}. ${f.name} isn't happy, but they go again together.`,'');}
    else{f.trainerId=null;f.trBond=0;adjM(f,5);log(`🧢 ${f.name} and ${t?t.name:'his trainer'} part ways. Find him a new corner on the Trainers page.`,'purple');}
  } else if(c.type==='poach'&&t){
    if(k==='match'){if(S.cash<t.fee*2){toast(`You need ${money(t.fee*2)} on hand.`,'r');S.trCalls.push(c);return;}t.fee=Math.round(t.fee*1.5/50)*50;log(`🧢 You match ${c.by}'s offer. ${t.name} stays — now on ${money(t.fee)} a week.`,'blue');}
    else{fireTrainer(t);log(`🧢 ${t.name} leaves for ${c.by}.`,'red');}
  }
}
function trainerTick(){
  const P=trPool();
  if(P.length<45)while(S.trainers.length<60)newTrainer({stars:pick([1,1,2,2,3,3,4])}); // old saves: a bigger market
  trTurnover(null);
  const fees=P.filter(t=>t.hired).reduce((s,t)=>s+t.fee,0);if(fees)ledger('Trainers',-fees);
  S.myF.forEach(f=>{if(f.trainerId)f.trBond=Math.min(100,(f.trBond||30)+.5);});
  P.filter(t=>t.hired&&t.stars>=3).forEach(t=>{
    if(Math.random()<.006&&!(S.trCalls||[]).some(c=>c.tid===t.id)){
      S.trCalls=S.trCalls||[];const by=pick(RIVALS);S.trCalls.push({id:++S.decSeq,type:'poach',tid:t.id,by,exp:S.week+2});
      log(`🧢 ${by} want ${t.name} — and they're offering him a big raise.`,'red');}
  });
  (S.trCalls||[]).slice().forEach(c=>{if(S.week>=c.exp)trCall(c.id,c.type==='split'?'back':'leave');});
  // Trainer of the Year
  if(S.week%52===0){
    const best=P.filter(t=>t.hired).sort((a,b)=>(b.yw||0)-(a.yw||0))[0];
    if(best&&(best.yw||0)>=4){gainRep(2);best.titles=(best.titles||0)+1;cstat('toty');
      if(best.stars<5&&best.yw>=6){best.stars++;best.fee=Math.max(best.fee,TR_FEE[best.stars]);}
      S.myF.filter(f=>f.trainerId===best.id).forEach(f=>f.trBond=Math.min(100,(f.trBond||0)+10));
      log(`🏅 ${best.name} is named Trainer of the Year after ${best.yw} wins with your fighters.${best.yw>=6?` He's now a ${best.stars}★ name.`:''}`,'blue');}
    P.forEach(t=>t.yw=0);
  }
}
function trInbox(items){
  (S.trCalls||[]).forEach(c=>{const t=trById(c.tid),f=c.fid?fById(c.fid):null;
    if(c.type==='split'&&f)items.push({type:'urg',icon:'🧢',title:`${f.name.toUpperCase()} WANTS A NEW TRAINER`,desc:`${f.lstreak||2} defeats in a row and a bond of ${Math.round(f.trBond||0)} with ${t?t.name:'his trainer'}. Back the trainer, or make the change?`,
      btns:[{l:'BACK THE TRAINER',c:'b',fn:()=>trCall(c.id,'back')},{l:'MAKE THE CHANGE',c:'o',fn:()=>trCall(c.id,'change')}]});
    else if(c.type==='poach'&&t)items.push({type:'urg',icon:'🧢',title:`${c.by.toUpperCase()} WANT ${t.name.toUpperCase()}`,desc:`They're offering your ${starStr(t.stars)} trainer a big raise. Match it (his fee rises 50% to ${money(Math.round(t.fee*1.5/50)*50)} a week) or let him go — and his fighters lose their corner.`,
      btns:[{l:'MATCH IT',c:'g',fn:()=>trCall(c.id,'match')},{l:'LET HIM GO',c:'r',fn:()=>trCall(c.id,'leave')}]});
  });
}
function trLine(f){
  const t=trOf(f);if(!t)return f.myFighter?' | 🧢 <span style="color:var(--dim)">Gym coaches</span>':'';
  return ` | 🧢 ${t.name} ${starStr(t.stars)} (${TR_PHIL[t.phil].name}) · bond ${Math.round(f.trBond||0)}`;
}

// Trainers page
function renderTrainers(el){
  document.getElementById('bcast-txt').textContent=`TRAINERS — ${wkTxt(S.week).toUpperCase()}`;
  const P=trPool(),hired=P.filter(t=>t.hired);
  const opts=f=>`<option value="">Gym coaches</option>`+hired.map(t=>`<option value="${t.id}" ${f.trainerId===t.id?'selected':''}>${t.name} ${starStr(t.stars)}</option>`).join('');
  const rows=S.myF.map(f=>{const t=trOf(f),fit=t?fitLbl(trFit(t,f)):null;
    return `<tr><td>${nbf(f.nat)} <b>${f.name}</b><br><span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">${STYLES[f.styleKey||'BOXER_P'].name}</span></td>
      <td><select class="tr-sel" data-trsel="${f.id}">${opts(f)}</select></td>
      <td>${fit?`<span class="ct ${fit[1]}">${fit[0]}</span>`:'—'}</td>
      <td>${t?`<div class="tr-bond"><div style="width:${Math.round(f.trBond||0)}%"></div></div><span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${Math.round(f.trBond||0)}</span>`:'—'}</td></tr>`;}).join('');
  const card=t=>{const P2=TR_PHIL[t.phil],n=S.myF.filter(f=>f.trainerId===t.id).length,ai=t.aiId?fById(t.aiId):null;
    return `<div class="tr-card${t.hired?' on':''}"><div class="tr-h">${flag(t.nat)} <b>${t.name}</b> <span class="tr-st">${starStr(t.stars)}</span></div>
      <div class="tr-p">${P2.icon} ${P2.name} · ${TR_SPEC[trSpec(t)].name} · age ${t.age} · ${t.caution>=.45?'protective corner':t.caution<=.2?'lets his fighters go out on their shields':'sensible corner'}${t.titles?` · 🏅 ${t.titles}× Trainer of the Year`:''}</div>
      <div class="tr-d">${P2.desc} ${TR_SPEC[trSpec(t)].desc}</div>
      <div class="tr-r">${(trRecordSeed(t),`Record with his fighters ${t.w}-${t.l}${t.champs?` · ${t.champs} world champion${t.champs>1?'s':''}`:''}`)}${t.exF?` · former fighter (${t.exF})`:''}</div>
      <div class="tr-f">${money(t.fee)}/wk${t.hired?` · ${n}/${TR_CAP} fighters`:ai?` · works with ${nbf(ai.nat)} ${ai.name}`:''}</div>
      ${t.hired?`<button class="btn r" data-trfire="${t.id}" style="font-size:calc(13px * var(--fs,1));padding:3px 10px">LET GO</button>`:`<button class="btn g" data-trhire="${t.id}" style="font-size:calc(13px * var(--fs,1));padding:3px 10px">${t.aiId?`PRISE AWAY ${money(hireCost(t))}`:`HIRE ${money(hireCost(t))}`}</button>`}</div>`;};
  el.innerHTML=`<div class="snote">Every fighter needs a corner. A trainer's philosophy suits some styles better than others, and the bond between them grows with time and wins — and breaks with losses. Good trainers develop fighters faster, fix problems between rounds and know when to pull a beaten man out. Each trainer can handle ${TR_CAP} of your fighters.</div>
    <div class="ptitle">YOUR CORNERS</div><div class="off-wrap"><table class="mk-table tr-t"><thead><tr><th>Fighter</th><th>Trainer</th><th>Fit</th><th>Bond</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="ptitle" style="margin-top:14px">YOUR TRAINERS</div>${hired.length?`<div class="tr-grid">${hired.map(card).join('')}</div>`:'<div class="snote">No trainers yet — your fighters work with the gym coaches.</div>'}
    <div class="ptitle" style="margin-top:14px">THE MARKET — ${P.filter(t=>!t.hired).length} TRAINERS</div>${trFilterHTML()}<div class="tr-grid">${P.filter(t=>!t.hired&&trShown(t)).sort((a,b)=>b.stars-a.stars||(b.w||0)-(a.w||0)).map(card).join('')}</div>`;
  el.querySelectorAll('[data-trf]').forEach(b=>b.onclick=()=>{trFilter=b.dataset.trf;renderTrainers(el);});
  el.querySelectorAll('[data-trsel]').forEach(s=>s.onchange=()=>{const f=fById(+s.dataset.trsel);if(f)assignTrainer(f,s.value?+s.value:null);renderTrainers(el);renderFin();});
  el.querySelectorAll('[data-trhire]').forEach(b=>b.onclick=()=>{const t=trById(+b.dataset.trhire);if(t&&hireTrainer(t)){renderTrainers(el);renderFin();}});
  el.querySelectorAll('[data-trfire]').forEach(b=>b.onclick=()=>{const t=trById(+b.dataset.trfire);if(t){fireTrainer(t);renderTrainers(el);}});
}

// ═══════════════════════════════════════════════
// MEDIA & FANS — followers, hero or villain, call-outs, media days and the year-end awards
// ═══════════════════════════════════════════════
const MEDIA_SHOWS=['The Ringside Hour','Boxing Weekly podcast','a late-night talk show','Fight Talk Live','The Sweet Science Show','a sports-network documentary crew'];
const align=f=>Math.max(-100,Math.min(100,f.align||0));
function personaShift(f,n){f.align=Math.max(-100,Math.min(100,(f.align||0)+n));}
function persona(f){const a=align(f);return a>=40?{k:'hero',name:'Fan favourite',icon:'💙',cls:'ct-home'}:a<=-40?{k:'villain',name:'Villain',icon:'😈',cls:'ct-away'}:{k:'neutral',name:'Neither loved nor hated',icon:'·',cls:'ct-neu'};}
function followers(f){return Math.round((800*Math.pow(2,(f.starPower||0)/10)*(1+Math.abs(align(f))/200)+(f.socialBoost||0))/100)*100;}
const fmtK=n=>n>=1e6?(n/1e6).toFixed(n>=1e7?0:1)+'M':n>=1e3?Math.round(n/1e3)+'K':String(n);
// Both heroes and villains sell — people pay to see a villain lose
const personaDraw=f=>Math.abs(align(f))>=40?6:0;
const personaEndorse=f=>{const p=persona(f).k;return p==='hero'?1.25:p==='villain'?.8:1;};

// Press conferences move the needle
function mediaPress(me,k){personaShift(me,{respectful:4,confident:0,trash:-6,personal:-10}[k]||0);}

// Social media and appearances (from the Media page)
const MEDIA_CD=3;
function mediaReady(f){return S.week>=(f.mediaCd||0);}
function callOut(f,target,tone){
  if(!mediaReady(f)||!target)return false;
  f.mediaCd=S.week+MEDIA_CD;
  const trash=tone==='trash';
  addFeud(f,target,trash?25:10);if(trash)cstat('trash');boostStar(f,trash?3:1);personaShift(f,trash?-12:5);f.socialBoost=(f.socialBoost||0)+(trash?6000:2000);
  log(`📱 ${f.name} ${trash?`goes after ${target.name} online: "${pick([`You've been ducking me for a year, ${surname(target)}.`,`Name the date, ${surname(target)}. Oh wait — you won't.`,`${surname(target)} is a paper champion and everyone knows it.`])}"`:`calls out ${target.name}: "Respect to him — but I want that fight next."`}`,'blue');
  if(trash&&Math.random()<.1){personaShift(f,-10);ledger(`Fine for social media conduct — ${f.name}`,-5000);log(`⚖ ${f.name}'s posts go too far. The commission fines him $5,000.`,'red');}
  S.mediaQ=S.mediaQ||[];S.mediaQ.push({id:++S.decSeq,type:'callout',fid:f.id,tid:target.id,tone,due:S.week+1});
  return true;
}
function highlightReel(f){
  if(!mediaReady(f))return false;const c=1500;if(S.cash<c){toast(`A highlight reel costs ${money(c)}.`,'r');return false;}
  ledger(`Highlight reel — ${f.name}`,-c);f.mediaCd=S.week+MEDIA_CD;
  const ko=(f.hist||[]).slice(0,3).some(h=>h.r==='W'&&/KO/.test(h.method||''));
  boostStar(f,ko?3:1);f.socialBoost=(f.socialBoost||0)+(ko?15000:4000);
  log(`🎬 ${f.name}'s highlight reel ${ko?'goes viral — those knockouts do numbers':'does steady business'}.`,'blue');return true;
}
function charityEvent(f){
  if(!mediaReady(f))return false;const c=3000;if(S.cash<c){toast(`The event costs ${money(c)}.`,'r');return false;}
  ledger(`Charity event — ${f.name}`,-c);f.mediaCd=S.week+MEDIA_CD;
  personaShift(f,15);boostStar(f,1);adjM(f,4);cstat('charity');f.socialBoost=(f.socialBoost||0)+3000;
  log(`💙 ${f.name} spends the day at a youth boxing club in ${hometown(f).city}. The local papers love it.`,'blue');return true;
}
// A call-out answered: a fight offer, or silence
function calloutAnswer(q){
  const f=fById(q.fid),t=fById(q.tid);if(!f||!t||!f.myFighter)return;
  if(t.retired||t.bookedOnCard||f.bookedOnCard||f.injury||(f.coolUntil||0)>S.week+4){log(`📱 ${t.name} doesn't respond to ${f.name}'s call-out.`,'');return;}
  const p=(drawOf(f)>=drawOf(t)*.8?.6:.3)+(q.tone==='trash'?.15:0);
  if(Math.random()<p){
    const d=f.dIdx,isT=t.dIdx===d&&isTF(f,t,d),fw=Math.max(S.week+6,(f.coolUntil||0)+2,(t.coolUntil||0)+2);
    S.offers=S.offers.filter(o=>o.fighter!==f||o.forced);
    S.offers.push({fighter:f,opp:t,purse:Math.round(calcPurse(Math.min(f.rank||40,t.rank||40),d,isT)*1.2/100)*100,desc:`📣 CALL-OUT ACCEPTED — ${f.name} vs ${t.name}${isT?' · '+DIVS[d].name+' title':''}`,
      wl:0,eligible:true,isTitle:isT,fw,cw:fw-S.week,exp:S.week+3,counter:false,callout:true});
    log(`📱 ${t.name} answers: "${q.tone==='trash'?'You want it? You got it.':'Fine. Let\'s do it.'}" — a fight offer is on the table.`,'blue');
    toast(`📣 ${t.name} accepts the call-out!`,'g',5000);
  } else {if(q.tone==='trash'){boostStar(f,-1);personaShift(f,-3);}log(`📱 ${t.name} ignores ${f.name}. ${q.tone==='trash'?'The replies call it clout-chasing.':'Nothing doing — for now.'}`,'');}
}
function mediaReq(id,k){
  const q=(S.mediaQ||[]).find(x=>x.id===id);if(!q)return;S.mediaQ=S.mediaQ.filter(x=>x!==q);
  const f=fById(q.fid);if(!f)return;
  if(k==='yes'){boostStar(f,2);personaShift(f,3);f.socialBoost=(f.socialBoost||0)+5000;
    const camp=S.card.find(c=>inCampWindow(c)&&(c.fa===f||c.fb===f)&&c.camp);if(camp)camp.camp.wks=Math.max(0,camp.camp.wks-.5);
    log(`🎙 ${f.name} sits down with ${q.show}. Good TV — ${camp?'though his trainer grumbles about the lost camp day.':'and the clips are everywhere.'}`,'blue');}
  else{personaShift(f,-2);log(`🎙 ${f.name} turns down ${q.show}.`,'');}
}
function mediaTick(){
  S.mediaQ=S.mediaQ||[];
  S.mediaQ.filter(q=>q.type==='callout'&&S.week>=q.due).forEach(q=>{S.mediaQ=S.mediaQ.filter(x=>x!==q);calloutAnswer(q);});
  S.mediaQ.filter(q=>q.type==='req'&&S.week>=q.exp).forEach(q=>mediaReq(q.id,'no'));
  S.myF.forEach(f=>{
    if((f.starPower||0)>=15&&Math.random()<.06&&!S.mediaQ.some(q=>q.type==='req'&&q.fid===f.id))
      S.mediaQ.push({id:++S.decSeq,type:'req',fid:f.id,show:pick(MEDIA_SHOWS),exp:S.week+2});
    f.socialBoost=Math.max(0,Math.round((f.socialBoost||0)*.985));
  });
  if(S.week%52===0){awardsYear();hofVoteYear();}
}
function mediaInbox(items){
  (S.mediaQ||[]).filter(q=>q.type==='req').forEach(q=>{const f=fById(q.fid);if(!f)return;
    const camp=S.card.some(c=>inCampWindow(c)&&(c.fa===f||c.fb===f));
    items.push({type:'inf',icon:'🎙',title:`${q.show.toUpperCase()} WANTS ${f.name.toUpperCase()}`,desc:`A sit-down interview. Star power and followers${camp?' — but he\'s in camp, and it costs half a day of training':''}. Answer by ${wkTxt(q.exp)}.`,
      btns:[{l:'🎙 SAY YES',c:'g',fn:()=>mediaReq(q.id,'yes')},{l:'NO THANKS',c:'r',fn:()=>mediaReq(q.id,'no')}]});});
}

// ── Awards: every notable fight is a candidate
function awardsState(){S.awards=S.awards||{yr:Math.floor(S.week/52)+1,foty:[],koty:[],upset:[],wins:{},hist:[]};return S.awards;}
function awardCand(res,fight){
  if(!res||!res.winner||!res.loser||res.draw)return;
  const A=awardsState(),w=res.winner,l=res.loser,ko=res.method==='KO'||res.method==='TKO';
  const kA=res.kdA||0,kB=res.kdB||0,wKd=w===res.fa?kA:kB;
  const title=!!(fight&&fight.isTitle)||holdsBeltIn(w,w.dIdx);
  const close=res.judges&&res.judges.length?res.judges.reduce((t,j)=>t+Math.abs(j.tA-j.tB),0)/3:0;
  const u=p=>(p&&(p.units??p.landed))||0,landed=u(res.punchesA)+u(res.punchesB);
  const tag={wk:S.week,w:w.id,l:l.id,wn:w.name,ln:l.name,method:res.method,rnd:res.koRnd||12,mine:!!(w.myFighter||l.myFighter)};
  const fs=(kA+kB)*8+(kA&&kB?20:0)+(ko?(res.koRnd>=8?15:5):Math.max(0,10-close)*2)+landed/40+(title?5:0)+(wKd&&ko?12:0);
  const push=(arr,score)=>{arr.push({...tag,score:Math.round(score)});arr.sort((a,b)=>b.score-a.score);arr.length=Math.min(arr.length,5);};
  push(A.foty,fs);
  if(ko)push(A.koty,(res.koRnd>=10?15:res.koRnd)+(wKd?20:0)+(res.method==='KO'?10:0)+(l.rating||0)/10+(title?5:0));
  if((l.rating||0)-(w.rating||0)>=6)push(A.upset,(l.rating-w.rating)*2+(title?8:0)+(l.rank&&l.rank<=5?6:0));
  A.wins[w.id]=(A.wins[w.id]||0)+((l.rank&&l.rank<=10)?2:1)+(title?2:0);
  awardCandExtra(res,fight);
}
function awardsYear(){
  const A=awardsState(),yr=A.yr,out={yr};
  const give=(k,label,c)=>{if(!c)return;out[k]=c;
    const mine=[fById(c.w),fById(c.l)].filter(f=>f&&f.myFighter);
    log(`🏆 ${label} ${seasonYear(yr)}: ${c.wn} vs ${c.ln} — ${c.method}${c.method==='KO'||c.method==='TKO'?' in round '+c.rnd:''}.`,mine.length?'blue':'world');
    mine.forEach(f=>{boostStar(f,f.id===c.w?6:3);f.socialBoost=(f.socialBoost||0)+20000;});if(mine.length)gainRep(2);};
  give('foty','Fight of the Year',A.foty[0]);give('koty','Knockout of the Year',A.koty[0]);give('upset','Upset of the Year',A.upset[0]);
  const top=Object.entries(A.wins).sort((a,b)=>b[1]-a[1])[0];
  if(top){const f=fById(+top[0]);if(f){out.foy={id:f.id,name:f.name,mine:!!f.myFighter};log(`🏆 Fighter of the Year ${seasonYear(yr)}: ${f.name}.`,f.myFighter?'blue':'world');if(f.myFighter){boostStar(f,8);personaShift(f,5);gainRep(3);}}}
  awardsExtra(A,out);
  A.hist.unshift(out);A.hist.length=Math.min(A.hist.length,10);
  A.yr=yr+1;A.foty=[];A.koty=[];A.upset=[];A.wins={};
}

// ── Media page
function renderMedia(el){
  document.getElementById('bcast-txt').textContent=`MEDIA & FANS — ${wkTxt(S.week).toUpperCase()}`;
  const A=awardsState();
  const rows=S.myF.map(f=>{const p=persona(f),a=align(f),targets=S.rankings[f.dIdx].filter(x=>!x.myFighter&&x.rank&&x.rank<=15&&x!==f).slice(0,10),ready=mediaReady(f);
    return `<div class="md-card"><div class="md-h">${nbf(f.nat)} <b>${f.name}</b> <span class="md-fol">📱 ${fmtK(followers(f))} followers</span> <span class="ct ${p.cls}">${p.icon} ${p.name}</span></div>
      <div class="md-bar"><span>😈 Villain</span><div class="md-track"><div class="md-pin" style="left:${(a+100)/2}%"></div></div><span>Hero 💙</span></div>
      <div class="md-row">⭐ Star power ${Math.round(f.starPower||0)} ${ready?'':`<span style="color:var(--dim)"> · next post ${wkTxt(f.mediaCd)}</span>`}</div>
      <div class="md-acts">
        <select class="tr-sel" data-mdt="${f.id}" ${ready?'':'disabled'}>${targets.map(t=>`<option value="${t.id}">#${t.rank} ${t.name}</option>`).join('')}</select>
        <button class="btn b" data-mdco="${f.id}" data-tone="respect" ${ready&&targets.length?'':'disabled'}>📣 CALL OUT</button>
        <button class="btn r" data-mdco="${f.id}" data-tone="trash" ${ready&&targets.length?'':'disabled'}>😈 TRASH TALK</button>
        <button class="btn" data-mdhl="${f.id}" ${ready?'':'disabled'}>🎬 HIGHLIGHT REEL $1,500</button>
        <button class="btn g" data-mdch="${f.id}" ${ready?'':'disabled'}>💙 CHARITY EVENT $3,000</button>
      </div></div>`;}).join('');
  const race=(arr,lbl)=>`<div class="md-aw"><div class="md-awh">${lbl}</div>${arr.length?arr.slice(0,3).map((c,i)=>`<div class="md-awr${c.mine?' mine':''}"><span>${i+1}.</span> ${c.wn} vs ${c.ln} <em>${c.method}${c.method==='KO'||c.method==='TKO'?' R'+c.rnd:''} · ${wkShort(c.wk)}</em></div>`).join(''):'<div class="md-awr" style="color:var(--dim)">No contenders yet</div>'}</div>`;
  const foy=Object.entries(A.wins).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,v],i)=>{const f=fById(+id);return f?`<div class="md-awr${f.myFighter?' mine':''}"><span>${i+1}.</span> ${f.name} <em>${v} pts</em></div>`:'';}).join('')||'<div class="md-awr" style="color:var(--dim)">No contenders yet</div>';
  el.innerHTML=`<div class="snote">Every fighter has a following — and a reputation. Fan favourites earn more from sponsors and get the crowd on their side; villains sell just as many tickets, because people pay to see them lose. One post or appearance per fighter every ${MEDIA_CD} weeks.</div>
    <div class="ptitle">YOUR FIGHTERS</div>${rows}
    <div class="ptitle" style="margin-top:14px">AWARDS RACE — ${seasonYear(A.yr)}</div>
    <div class="md-aws">${race(A.foty,'🥊 Fight of the Year')}${race(A.koty,'💥 Knockout of the Year')}${race(A.upset,'😱 Upset of the Year')}<div class="md-aw"><div class="md-awh">🏆 Fighter of the Year</div>${foy}</div></div>
    ${A.hist.length?`<div class="ptitle" style="margin-top:14px">PAST WINNERS</div>${A.hist.map(h=>`<div class="md-hist"><b>${seasonYear(h.yr)}</b> · FOTY ${h.foty?`${h.foty.wn} vs ${h.foty.ln}`:'—'} · KOTY ${h.koty?h.koty.wn:'—'} · Upset ${h.upset?h.upset.wn:'—'} · Fighter ${h.foy?h.foy.name:'—'}</div>`).join('')}`:''}`;
  const re=()=>{renderMedia(el);renderFin();};
  el.querySelectorAll('[data-mdco]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.mdco),s=el.querySelector(`[data-mdt="${b.dataset.mdco}"]`),t=s&&fById(+s.value);if(f&&t&&callOut(f,t,b.dataset.tone))re();});
  el.querySelectorAll('[data-mdhl]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.mdhl);if(f&&highlightReel(f))re();});
  el.querySelectorAll('[data-mdch]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.mdch);if(f&&charityEvent(f))re();});
}
function mediaLine(f){return ` | 📱 ${fmtK(followers(f))} · ${persona(f).icon} ${persona(f).name}`;}

// ═══════════════════════════════════════════════
// LIFE OUTSIDE THE RING — money, lifestyle, entourage, family, and the comeback nobody needed
// ═══════════════════════════════════════════════
const LIFESTYLE={modest:{name:'Modest',spend:250},flashy:{name:'Flashy',spend:1200},lavish:{name:'Lavish',spend:4000}};
const FAMILY={single:'Single',partner:'In a relationship',married:'Married','married+kids':'Married, with kids'};
const ADVISER_FEE=250;
function lifeOf(f){
  if(!f.life){const sp=f.starPower||0;
    f.life={style:sp>=50?'flashy':'modest',ent:rnd(3)+(sp>=40?2:0),fam:f.age>=30?pick(['partner','married','married+kids','married+kids']):pick(['single','single','partner','married']),adv:false,
      bank:Math.round(3000+(f.earnings||0)*.3+sp*500),lastEarn:f.earnings||0,broke:false};}
  return f.life;
}
const lifeSpend=L=>LIFESTYLE[L.style].spend+L.ent*150;
function lifeDistract(f){const L=f.life;if(!L)return 1;return (L.ent>=5?1.5:1)*(L.style==='lavish'?1.5:1)*(L.fam==='married+kids'?.8:1);}
function lifeWeightGain(f){const L=f.life;return L?(L.style==='lavish'?1.6:L.style==='flashy'?1.25:1):1;}
const styleUp=s=>s==='modest'?'flashy':'lavish';

function lifeTick(){
  S.lifeQ=S.lifeQ||[];boxerBankSync();
  const adv=S.myF.filter(f=>lifeOf(f).adv).length;if(adv)ledger('Financial advisers',-adv*ADVISER_FEE);
  S.myF.forEach(f=>{
    const L=lifeOf(f);
    // money in, money out
    const inc=Math.max(0,(f.earnings||0)-L.lastEarn);L.lastEarn=f.earnings||0;
    if(!(f.boxer&&isBoxer()))L.bank+=Math.round(inc*.7+payOf(f)*.8-lifeSpend(L)); // a boxer's living costs are in OH()
    if(L.adv&&L.bank>0)L.bank=Math.round(L.bank*1.0015);
    // fame changes how a man lives
    const sp=f.starPower||0,drift=L.adv?.5:1;
    if(f.boxer&&isBoxer()){if(L.style!=='modest'){boostStar(f,L.style==='lavish'?.6:.25);adjM(f,L.style==='lavish'?.6:.3);}} // you choose how you live
    else{
    if(L.style==='modest'&&sp>=45&&Math.random()<.02*drift)L.style='flashy';
    else if(L.style==='flashy'&&sp>=70&&Math.random()<.015*drift)L.style='lavish';
    if(sp>=40&&L.ent<8&&Math.random()<.01*drift)L.ent++;}
    // the tax man
    if(!L.adv&&L.style!=='modest'&&Math.random()<.01){const t=Math.round(Math.max(8000,(f.earnings||0)*.08)/500)*500;L.bank-=t;log(`🧾 ${f.name} gets a tax bill for ${money(t)}. Nobody told him to put money aside.`,'red');}
    // broke
    if(!L.broke&&L.bank<-2000){L.broke=true;adjM(f,-8);log(`💸 ${f.name} is broke. He needs fights — and he'll take whatever's offered.`,'red');}
    else if(L.broke&&L.bank>15000){L.broke=false;log(`💰 ${f.name} is back in the black.`,'blue');}
    if(L.broke){adjM(f,f.bookedOnCard?-.3:-1);}
    // life happens
    if(Math.random()<.025&&!S.lifeQ.some(q=>q.fid===f.id))lifeEvent(f);
  });
  // ventures pay off or don't
  S.lifeQ.filter(q=>q.type==='ventureDue'&&S.week>=q.due).forEach(q=>{S.lifeQ=S.lifeQ.filter(x=>x!==q);const f=fById(q.fid);if(!f||!f.life)return;
    if(Math.random()<.55){f.life.bank+=Math.round(q.amt*1.6);log(`📈 ${f.name}'s ${q.what} is a hit — he makes ${money(Math.round(q.amt*.6))} on it.`,'blue');}
    else log(`📉 ${f.name}'s ${q.what} goes under. The ${money(q.amt)} he put in is gone.`,'red');});
  // unanswered choices
  S.lifeQ.filter(q=>q.exp&&S.week>=q.exp).forEach(q=>lifeChoice(q.id,LIFE_EV[q.type].auto));
  // retired fighters with empty pockets start thinking about one more run
  (S.exMine||[]).slice().forEach(x=>{
    if(S.week-x.retWk<26||(S.lifeQ||[]).some(q=>q.type==='comeback'&&q.xid===x.id))return;
    const broke=(x.life&&x.life.bank<20000);
    if(Math.random()<(broke?.03:.003))S.lifeQ.push({id:++S.decSeq,type:'comeback',xid:x.id,exp:S.week+3});
  });
  boxerBankSync();
}
const LIFE_EV={
  splurge:{auto:'talk'},trouble:{auto:'leave'},cousin:{auto:'no'},circus:{auto:'keep'},wedding:{auto:'congrats'},baby:{auto:'congrats'},venture:{auto:'talk'},comeback:{auto:'no'},
};
function lifeEvent(f){
  const L=f.life,opts=[];
  if(L.bank>20000||(f.starPower||0)>=40)opts.push('splurge');
  if(L.ent>=3||L.style==='lavish')opts.push('trouble','trouble');
  if(L.ent<8)opts.push('cousin');
  if(L.ent>=5)opts.push('circus');
  if(L.fam==='single'||L.fam==='partner')opts.push('wedding');
  if(L.fam==='married')opts.push('baby');
  if(L.bank>25000)opts.push('venture');
  if(!opts.length)return;
  const type=pick(opts),q={id:++S.decSeq,type,fid:f.id,exp:S.week+2};
  if(type==='splurge'){q.what=pick(['a mansion with a gym in the basement','a supercar','a diamond watch collection','a yacht','a second house for his mother']);q.cost=Math.round(Math.max(15000,L.bank*.5)/1000)*1000;}
  if(type==='venture'){q.what=pick(['restaurant','clothing line','boxing gym','energy drink brand','nightclub']);q.amt=Math.round(Math.min(100000,L.bank*.4)/1000)*1000;}
  S.lifeQ.push(q);
}
function lifeChoice(id,k){
  const q=(S.lifeQ||[]).find(x=>x.id===id);if(!q)return;S.lifeQ=S.lifeQ.filter(x=>x!==q);
  if(q.type==='comeback')return comebackChoice(q,k);
  const f=fById(q.fid);if(!f||!f.life)return;const L=f.life;
  switch(q.type){
    case 'splurge':
      if(k==='let'){L.bank-=q.cost;L.style=L.style==='lavish'?'lavish':styleUp(L.style);adjM(f,5);log(`💎 ${f.name} buys ${q.what} for ${money(q.cost)}.`,'purple');}
      else{adjM(f,-4);log(`${f.name} grumbles, but ${q.what} can wait.`,'');}break;
    case 'trouble':
      if(k==='lawyer'){if(S.cash<5000){toast('The lawyer wants $5,000.','r');S.lifeQ.push(q);return;}ledger(`Lawyer — ${f.name}`,-5000);boostStar(f,-1);log(`⚖ Your lawyer makes ${f.name}'s night-club incident go away. Mostly.`,'');}
      else{boostStar(f,-3);personaShift(f,-8);
        if(Math.random()<.3){L.bank-=3000;log(`⚖ ${f.name} is fined $3,000 by the commission after a night-club brawl involving his entourage.`,'red');}
        if(Math.random()<.2&&!f.bookedOnCard){f.medSusp=Math.max(f.medSusp||0,S.week+4);f.coolUntil=Math.max(f.coolUntil||0,f.medSusp);log(`⛔ The commission suspends ${f.name} for four weeks.`,'red');pullFromFights(f,'suspended by the commission');}
        else log(`📰 Footage of ${f.name}'s entourage in a night-club fight is everywhere.`,'red');}break;
    case 'cousin':
      if(k==='yes'){L.ent++;adjM(f,3);log(`${f.name}'s cousin joins the team. Nobody is sure what he does.`,'');}else{adjM(f,-2);}break;
    case 'circus':
      if(k==='cut'){L.ent=Math.max(1,L.ent-3);adjM(f,-6);log(`✂ ${f.name} trims his entourage. Fewer friends, fewer distractions.`,'blue');}break;
    case 'wedding':
      L.fam='married';adjM(f,10);if(k==='gift'){if(S.cash>=2000){ledger(`Wedding gift — ${f.name}`,-2000);adjM(f,5);}}
      log(`💍 ${f.name} gets married.${k==='gift'?' Your gift goes down well.':''}`,'blue');break;
    case 'baby':
      L.fam='married+kids';adjM(f,8);if(k==='gift'){if(S.cash>=2000){ledger(`Gift for ${f.name}'s baby`,-2000);adjM(f,5);}}
      log(`👶 ${f.name} becomes a father.`,'blue');break;
    case 'venture':
      if(k==='back'){L.bank-=q.amt;S.lifeQ.push({id:++S.decSeq,type:'ventureDue',fid:f.id,amt:q.amt,what:q.what,due:S.week+8});log(`📊 ${f.name} puts ${money(q.amt)} into a ${q.what}.`,'purple');}
      else{adjM(f,-2);}break;
  }
  boxerBankSync();
}
function lifeInbox(items){
  (S.lifeQ||[]).forEach(q=>{
    if(q.type==='ventureDue')return;
    if(q.type==='comeback'){const x=(S.exMine||[]).find(y=>y.id===q.xid);if(!x)return;const yrs=Math.floor((S.week-x.retWk)/52),age=x.age+yrs;
      items.push({type:'urg',icon:'🔙',title:`${x.name.toUpperCase()} WANTS A COMEBACK`,desc:`He retired ${S.week-x.retWk} weeks ago at ${x.age}. He's ${age} now, ${x.wins}-${x.losses}${x.draws?'-'+x.draws:''}${x.life&&x.life.bank<20000?', and the money has run out':''}. Bring him back (he'll be rusty), or he'll find someone who will.`,
        btns:[{l:'🔙 BRING HIM BACK',c:'g',fn:()=>lifeChoice(q.id,'yes')},{l:'NOT WITH US',c:'r',fn:()=>lifeChoice(q.id,'no')}]});return;}
    const f=fById(q.fid);if(!f)return;const L=lifeOf(f);
    const E={
      splurge:[`💎 ${f.name.toUpperCase()} WANTS TO BUY ${q.what&&q.what.toUpperCase()}`,`${money(q.cost||0)} from his own account, which has ${money(L.bank)} in it.`,[['LET HIM ENJOY IT','o','let'],['TALK HIM OUT OF IT','b','talk']]],
      trouble:[`📰 ${f.name.toUpperCase()}'S ENTOURAGE IN A NIGHT-CLUB FIGHT`,`Pay a lawyer $5,000 to make it go away, or let it play out — a fine, bad headlines, maybe a suspension.`,[['PAY THE LAWYER $5,000','b','lawyer'],['LET IT PLAY OUT','r','leave']]],
      cousin:[`👥 ${f.name.toUpperCase()}'S COUSIN WANTS TO JOIN THE TEAM`,`Another man on the payroll — his payroll. He has ${L.ent} hangers-on already.`,[['WELCOME HIM','o','yes'],['SAY NO','b','no']]],
      circus:[`🎪 HIS TRAINER SAYS THE ENTOURAGE IS A CIRCUS`,`${L.ent} people follow ${f.name} everywhere. Cut it down — he won't like it — or keep the peace.`,[['CUT THE ENTOURAGE','g','cut'],['KEEP THE PEACE','r','keep']]],
      wedding:[`💍 ${f.name.toUpperCase()} IS GETTING MARRIED`,`Send a gift, or just your congratulations.`,[['SEND A GIFT $2,000','g','gift'],['CONGRATULATE HIM','b','congrats']]],
      baby:[`👶 ${f.name.toUpperCase()} IS GOING TO BE A FATHER`,`Send a gift, or just your congratulations.`,[['SEND A GIFT $2,000','g','gift'],['CONGRATULATE HIM','b','congrats']]],
      venture:[`📊 ${f.name.toUpperCase()} WANTS TO START A ${q.what&&q.what.toUpperCase()}`,`He'd put in ${money(q.amt||0)} of his own money. Some fighters' businesses take off; most don't.`,[['BACK HIM','o','back'],['TALK HIM OUT OF IT','b','talk']]],
    }[q.type];if(!E)return;
    items.push({type:'wrn',icon:'🏠',title:E[0],desc:E[1]+` Answer by ${wkTxt(q.exp)}.`,btns:E[2].map(([l,c,k])=>({l,c,fn:()=>lifeChoice(q.id,k)}))});
  });
}

// Retirement — and the way back
function lifeRetire(f){
  const L=lifeOf(f);
  if(L.bank>=200000)log(`🏖 ${f.name} retires comfortably — ${money(L.bank)} in the bank.`,'blue');
  else if(L.bank<20000)log(`💸 ${f.name} retires with almost nothing to show for it. People are already asking when he'll be back.`,'red');
  S.exMine=S.exMine||[];S.exMine.push({...f,nat:f.nat.code,trait:f.trait?f.trait.id:null,retWk:S.week,myFighter:false,bookedOnCard:false});
  if(S.exMine.length>12)S.exMine.shift();
}
function comebackChoice(q,k){
  const x=(S.exMine||[]).find(y=>y.id===q.xid);if(!x)return;
  S.exMine=S.exMine.filter(y=>y!==x);
  const yrs=Math.floor((S.week-x.retWk)/52);
  const f={...x,nat:NATIONS.find(n=>n.code===x.nat)||NATIONS[0],trait:x.trait?TRAITS[x.trait]||null:null};
  f.age=x.age+yrs;['power','speed','chin'].forEach(s=>f[s]=Math.max(30,f[s]-2-yrs*2));f.rating=Math.round((f.power+f.speed+f.chin)/3);
  f.injury=null;f.coolUntil=S.week+4;f.bookedOnCard=false;f.trainerId=null;f.trBond=0;f.medSusp=0;f.koStreak=0;f.scanPending=false;delete f.retWk;
  if(k==='yes'){
    if(S.myF.length>=8){toast('Your stable is full — 8 fighters max.','r');S.exMine.push(x);S.lifeQ.push(q);return;}
    f.myFighter=true;f.stable='Syndicate HQ';f.contract={fightsTotal:3,fightsRemaining:3,signedWeek:S.week,cut:BASE_CUT,wage:f.wage||150};
    S.fighters.push(f);S.myF.push(f);rebuildR();
    cstat('comeback');log(`🔙 ${f.name} is back. ${f.age} years old, ${yrs?`${yrs} year${yrs>1?'s':''} out, `:''}rusty — and hungry.`,'blue');
  } else {
    f.myFighter=false;f.stable=pick(RIVALS);f.contract=null;S.fighters.push(f);rebuildR();
    log(`🔙 ${f.name} comes out of retirement with ${f.stable.replace(/\.$/,'')}.`,'purple');
  }
}

// Profile panel
function lifePanel(f){
  if(!f.myFighter)return '';
  const L=lifeOf(f);
  return `<div class="life-box"><div class="life-h">LIFE OUTSIDE THE RING</div>
    <div class="life-r"><span>Bank</span><b style="color:${L.broke?'var(--red)':L.bank>100000?'var(--green)':'inherit'}">${money(L.bank)}${L.broke?' — BROKE':''}</b></div>
    <div class="life-r"><span>Lifestyle</span><b>${LIFESTYLE[L.style].name} · spends ${money(lifeSpend(L))}/wk</b></div>
    ${f.boxer&&isBoxer()?`<div class="life-r"><span></span><span>${Object.entries(LIFESTYLE).map(([k,s])=>`<button class="btn ${k===L.style?'g':''}" data-lstyle="${k}" style="font-size:calc(12px * var(--fs,1));padding:2px 8px">${s.name} ${money(s.spend)}/wk</button>`).join(' ')}</span></div>
    <div class="life-r" style="color:var(--dim);font-size:calc(12px * var(--fs,1))"><span></span><span>Flashy and lavish living builds your star power and mood — and costs money and focus in camp.</span></div>`:''}
    <div class="life-r"><span>Entourage</span><b>${L.ent} ${L.ent>=5?'— a distraction':''}</b>${f.boxer&&isBoxer()&&L.ent>0?` <button class="btn" data-lent="${f.id}" style="font-size:calc(12px * var(--fs,1));padding:2px 8px">CUT ONE LOOSE</button>`:''}</div>
    <div class="life-r"><span>Family</span><b>${FAMILY[L.fam]}</b></div>
    <div class="life-r"><span>Financial adviser</span><b>${L.adv?`Yes · ${money(ADVISER_FEE)}/wk`:'None'}</b> <button class="btn ${L.adv?'r':'g'}" data-adv="${f.id}" style="font-size:calc(12px * var(--fs,1));padding:2px 8px">${L.adv?'DROP':`HIRE ${money(ADVISER_FEE)}/WK`}</button></div>
  </div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lstyle],[data-lent]');if(!b)return;const f=meF();if(!f)return;const L=lifeOf(f);
  if(b.dataset.lstyle){L.style=b.dataset.lstyle;log(`🏠 ${f.name} goes ${LIFESTYLE[L.style].name.toLowerCase()} — ${money(lifeSpend(L))} a week.`,'blue');}
  else if(L.ent>0){L.ent--;adjM(f,-1);log(`${f.name} trims the entourage.`,'blue');}
  showProfile(f);renderAll();});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-adv]');if(!b)return;const f=fById(+b.dataset.adv);if(!f)return;const L=lifeOf(f);L.adv=!L.adv;log(L.adv?`💼 ${f.name} gets a financial adviser. Fewer impulse buys, no surprise tax bills, and his savings earn interest.`:`💼 ${f.name}'s financial adviser is let go.`,'');showProfile(f);});

