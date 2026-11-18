// ═══════════════════════════════════════════════
// PERSONALITY TRAITS
// ═══════════════════════════════════════════════
const TRAITS={
  warrior:   {id:'warrior',  name:'Warrior',    cls:'trait-warrior',  desc:'Fights through pain. KO losses less damaging to chin.',  chinBonus:5,  recovBonus:0.8, gateBonus:1.0, trainMult:1.0},
  showman:   {id:'showman',  name:'Showman',    cls:'trait-showman',  desc:'Crowd magnet. Higher gate revenue when they headline.',   chinBonus:0,  recovBonus:1.0, gateBonus:1.4, trainMult:0.9},
  prospect:  {id:'prospect', name:'Prospect',   cls:'trait-prospect', desc:'Learns fast. Training is 40% more effective under 26.',   chinBonus:0,  recovBonus:1.0, gateBonus:1.0, trainMult:1.4},
  veteran:   {id:'veteran',  name:'Veteran',    cls:'trait-veteran',  desc:'Slower decline after 30. Experience beats youth.',        chinBonus:3,  recovBonus:0.9, gateBonus:1.1, trainMult:0.85},
  hothead:   {id:'hothead',  name:'Hothead',    cls:'trait-hothead',  desc:'Volatile morale. Explosive in the ring. Discipline issues.',chinBonus:-3,recovBonus:1.1, gateBonus:1.2, trainMult:1.1},
  journeyman:{id:'journeyman',name:'Journeyman',cls:'trait-journeyman',desc:'Reliable but ceiling is lower. Stat cap at 80.',         chinBonus:0,  recovBonus:1.2, gateBonus:0.9, trainMult:0.75},
};
const TRAIT_KEYS=Object.keys(TRAITS);
function assignTrait(f){
  // Age and style influence trait
  if(f.age<=21&&!f.wins)return TRAITS.prospect;
  if(f.age>=32)return TRAITS.veteran;
  if(f.styleKey==='SLUGGER'&&Math.random()<.4)return TRAITS.hothead;
  if(f.styleKey==='SWARMER'&&Math.random()<.4)return TRAITS.warrior;
  if((f.power||0)>=85||(f.speed||0)>=85)return TRAITS.showman;
  return TRAITS[TRAIT_KEYS[Math.floor(Math.random()*TRAIT_KEYS.length)]];
}
function traitBadge(f){
  const t=f.trait;if(!t)return '';
  return `<span class="trait-badge ${t.cls}">${t.name}</span>`;
}

// ═══════════════════════════════════════════════
// STAR POWER (media profile 0-100)
// ═══════════════════════════════════════════════
function getStarLabel(s){return s>=80?'★★★ SUPERSTAR':s>=60?'★★ CONTENDER':s>=40?'★ RISING':s>=20?'KNOWN':'UNKNOWN';}
// Fame comes slower the more famous you are: a debut win is news, a 30th is expected
const STAR_RATE=.6;
function boostStar(f,amt){if(amt>0)amt*=STAR_RATE*(1-Math.min(100,f.starPower||0)/125)*(f.myFighter?1+.12*facLv('media'):1);f.starPower=Math.min(100,Math.max(0,(f.starPower||0)+amt));}
function starGateMulti(f){return 1+(((f.starPower||0)/100)*0.6);} // up to 60% gate bonus for superstars

// ═══════════════════════════════════════════════
// GYM STAFF SYSTEM
// ═══════════════════════════════════════════════
const GYM_STAFF=[
  {id:'head_trainer',    icon:'🧠', name:'Head Trainer',      role:'General manager of camp',          cost:800,  effect:'All fighters train 25% more efficiently',   bonus:()=>{ S.myF.forEach(f=>{f.trainPts=(f.trainPts||0)+2;});}},
  {id:'strength_coach',  icon:'💪', name:'Strength & Conditioning Coach', role:'Power development specialist', cost:600, effect:'Power develops 30% faster in training',bonus:()=>{}},
  {id:'nutritionist',    icon:'🥗', name:'Nutritionist',       role:'Weight and recovery specialist',   cost:400,  effect:'Recovery time after fights reduced 20%',    bonus:()=>{}},
  {id:'sparring_coach',  icon:'🥊', name:'Sparring Coordinator',role:'Organises elite sparring sessions',cost:500, effect:'Camp training points doubled for top-ranked fighters',bonus:()=>{}},
  {id:'team_doctor',    icon:'⚕️', name:'Team Doctor & Physio', role:'Medical and rehab specialist',    cost:550,  effect:'Injury layoffs 30% shorter, training injuries halved',bonus:()=>{}},
  {id:'sports_psych',   icon:'🧘', name:'Sports Psychologist', role:'Mental performance coach',         cost:450,  effect:'Morale decays slower, recovers faster after losses',bonus:()=>{}},
];
function staffCost(){const c=myCutman();return GYM_STAFF.filter(s=>S.staff&&S.staff.has(s.id)).reduce((t,s)=>t+((staffPerson(s.id)||{}).fee??s.cost),0)+(c?c.cost:0);}
function hasStaff(id){if(id==='cutman')return !!myCutman();return S.staff&&S.staff.has(id);}
function getStaffBonus(){
  const b={trainMult:1,recovMult:1,chinBonus:0,campMult:1,moraleDecayMult:1};
  // a 3★ person gives the standard effect; better staff give more
  if(hasStaff('head_trainer'))b.trainMult+=0.25*staffQf('head_trainer');
  if(hasStaff('strength_coach'))b.trainMult+=0.15*staffQf('strength_coach');
  if(hasStaff('nutritionist'))b.recovMult=1-0.2*staffQf('nutritionist');
  if(hasStaff('sparring_coach'))b.campMult=1+staffQf('sparring_coach');
  if(hasStaff('sports_psych'))b.moraleDecayMult=1-0.4*staffQf('sports_psych');
  b.injMult=hasStaff('team_doctor')?1-.3*staffQf('team_doctor'):1;b.injRisk=hasStaff('team_doctor')?1-.5*staffQf('team_doctor'):1;
  return b;
}

// ═══════════════════════════════════════════════
// RICHER BOXING WORLD NEWS TEMPLATES
// ═══════════════════════════════════════════════
const BOXING_NEWS=[
  (f,d)=>`WBC orders ${f.name} to make mandatory defence or be stripped of ${DIVS[d].name} title.`,
  (f,d)=>`${f.name} calls out all ${DIVS[d].name} champions — "No one wants to fight me."`,
  (f,d)=>`Purse bid for ${DIVS[d].name} title shot: rival promoter wins right to stage fight.`,
  (f,d)=>`${f.name} signs 3-fight deal with major US broadcaster. Profile surging.`,
  (f,d)=>`Rematch clause activated — ${f.name} demands return clause in next contract.`,
  (f,d)=>`${f.name} tests positive for banned substance — facing 9-month suspension.`,
  (f,d)=>`Unification talks between ${DIVS[d].name} champions stall over purse split dispute.`,
  (f,d)=>`"${f.nat.code}" ${f.name} targeted for UK super-fight — TV deal could be worth millions.`,
  (f,d)=>`${f.name} parts ways with trainer after ${DIVS[d].name} loss — overhaul underway.`,
  (f,d)=>`${DIVS[d].name} rankings reshuffle: three fighters stripped, vacancies created.`,
  (f,d)=>`${f.name} lawsuit filed against promoter for $${(Math.floor(Math.random()*5)+1)*100}k unpaid purse money.`,
  (f,d)=>`${f.name} misses weight by ${(Math.random()*2+0.2).toFixed(1)}lbs — opponent takes fight at catchweight.`,
  (f,d)=>`Pay-per-view event headlined by ${f.name} sells ${(Math.floor(Math.random()*200)+100)}k buys — record for ${DIVS[d].name}.`,
  (f,d)=>`UPSET SPECIAL: ${f.name} given just +${Math.floor(Math.random()*200)+100} odds — analysts stunned.`,
  (f,d)=>`${f.name} spotted at ${['a rival champion\'s camp','a heavyweight sparring session','a mountain training base'][Math.floor(Math.random()*3)]} — source of rumours.`,
  (f,d)=>`"I don't need the WBA belt," says ${f.name}. "I want the REAL champion."`,
  (f,d)=>`${RIVALS[Math.floor(Math.random()*RIVALS.length)]} offers ${f.name} 5-fight deal — could trigger bidding war.`,
  (f,d)=>`${f.name} KO of the Year candidate after brutal stoppage goes viral.`,
];
function fireWorldTicker(){
  if(Math.random()>.5)return;
  const pool=S.fighters.filter(f=>!f.myFighter&&f.rank<=12);
  if(!pool.length)return;
  const f=pool[Math.floor(Math.random()*pool.length)];
  const d=f.dIdx;
  const m=BOXING_NEWS[Math.floor(Math.random()*BOXING_NEWS.length)](f,d);
  log(isW(d)?sheify(m):m,'world');
}

// ═══════════════════════════════════════════════
// WEIGHT MISS SYSTEM
// ═══════════════════════════════════════════════
function rollWeightMiss(f,fight){return Math.random()<weightMissChance(f,fight);}

// ═══════════════════════════════════════════════
// FIGHT DAMAGE SYSTEM
// ═══════════════════════════════════════════════
function applyFightDamage(f,finalHP,method,isWinner){
  const damageTaken=100-finalHP;
  // Medical suspension based on damage
  const baseSusp=isWinner?2:4;
  const koSusp=method==='KO'?8:0;
  const dmgSusp=damageTaken>70?6:damageTaken>50?3:0;
  const recovBonus=getStaffBonus().recovMult;
  const traitBonus=f.trait?.recovBonus||1;
  const susp=Math.round((baseSusp+koSusp+dmgSusp)*recovBonus*traitBonus);
  f.coolUntil=Math.max(f.coolUntil||0,S.week+susp);

  // KO chin damage (permanent, cumulative)
  if(method==='KO'&&!isWinner){
    const chinDmg=f.trait?.id==='warrior'?1:2;
    f.chin=Math.max(20,f.chin-chinDmg);
    f.rating=Math.round((f.power+f.speed+f.chin)/3);
    if(f.myFighter)log(`⚠ ${f.name} took serious punishment — chin rating -${chinDmg} (now ${f.chin})`,  'red');
  }
  // Temporary fatigue (cleared next fight)
  if(damageTaken>60)f.tempFatigue=true;
}

// ═══════════════════════════════════════════════
// MORALE — redeclared after new systems
// ═══════════════════════════════════════════════
const mCol=m=>m>=70?'var(--green)':m>=40?'var(--gold)':'var(--red)';
const mLbl=m=>m>=80?'GREAT':m>=60?'GOOD':m>=40?'NEUTRAL':m>=20?'LOW':'MISERABLE';
const mMod=m=>0.85+(m/100)*0.3;
const adjM=(f,d)=>{if(f.morale!==undefined)f.morale=Math.max(0,Math.min(100,(f.morale||60)+d));};

// ═══════════════════════════════════════════════
// SPONSORS / GOALS
// ═══════════════════════════════════════════════
const SPONSOR_TIERS=[
  {name:'Local Gym Equipment Co.',  mF:1,wk:200,  fee:0,    mR:0},
  {name:'Regional Sports Drink',    mF:2,wk:300,  fee:2000, mR:10},
  {name:'National Boxing Apparel',  mF:3,wk:450,  fee:6000, mR:25},
  {name:'Premium Fight Gear',       mF:4,wk:650,  fee:12000,mR:45},
  {name:'Major Sports Network',     mF:5,wk:900,  fee:25000,mR:65},
  {name:'Global Brand Partnership', mF:6,wk:1300, fee:45000,mR:80},
];
const getSponsors=()=>SPONSOR_TIERS.filter(s=>S.myF.length>=s.mF&&S.rep>=s.mR&&!S.sponsors.find(a=>a.name===s.name));

const GOALS=[
  {id:'fw',   icon:'🥊',name:'First Blood',          desc:'Win your first fight',              rw:{$:2000,r:3},  chk:s=>s.totalWins>=1,               pg:s=>({c:Math.min(1,s.totalWins),m:1})},
  {id:'fko',  icon:'💥',name:'Lights Out',            desc:'Win by KO for the first time',      rw:{$:3000,r:5},  chk:s=>s.totalKOs>=1,                pg:s=>({c:Math.min(1,s.totalKOs),m:1})},
  {id:'5w',   icon:'🏅',name:'On a Roll',             desc:'Achieve 5 total wins',              rw:{$:8000,r:8},  chk:s=>s.totalWins>=5,               pg:s=>({c:Math.min(5,s.totalWins),m:5})},
  {id:'3f',   icon:'👥',name:'Building a Stable',     desc:'Sign 3 fighters',                   rw:{$:5000,r:5},  chk:s=>s.myF.length>=3,              pg:s=>({c:Math.min(3,s.myF.length),m:3})},
  {id:'belt', icon:'🏆',name:'Belt Around the Waist', desc:'Win a world title',                 rw:{$:25000,r:20},chk:s=>myBeltCount()>=1,             pg:s=>({c:Math.min(1,myBeltCount()),m:1})},
  {id:'top5', icon:'⭐',name:'Top Contender',         desc:'Get a fighter into top 5',          rw:{$:10000,r:10},chk:s=>s.myF.some(f=>f.rank<=5),     pg:s=>({c:s.myF.some(f=>f.rank<=5)?1:0,m:1})},
  {id:'str3', icon:'🔥',name:'On Fire',               desc:'Win 3 fights in a row',             rw:{$:6000,r:7},  chk:s=>s.myF.some(f=>(f.streak||0)>=3),pg:s=>({c:Math.min(3,Math.max(0,...s.myF.map(f=>f.streak||0),0)),m:3})},
  {id:'prom', icon:'🎪',name:'Showbiz',               desc:'Promote your own event',            rw:{$:4000,r:5},  chk:s=>s.eventsPromoted>=1,          pg:s=>({c:Math.min(1,s.eventsPromoted||0),m:1})},
  {id:'sp3',  icon:'💰',name:'Money Talks',           desc:'Sign 3 sponsorship deals',          rw:{$:7000,r:8},  chk:s=>s.sponsors.length>=3,         pg:s=>({c:Math.min(3,s.sponsors.length),m:3})},
  {id:'10w',  icon:'🏆',name:'Established Power',     desc:'Achieve 10 total wins',             rw:{$:20000,r:15},chk:s=>s.totalWins>=10,              pg:s=>({c:Math.min(10,s.totalWins),m:10})},
  {id:'2b',   icon:'🏆',name:'Multi-Division Boss',   desc:'Hold 2 world titles',               rw:{$:50000,r:25},chk:s=>myBeltCount()>=2,             pg:s=>({c:Math.min(2,myBeltCount()),m:2})},
  {id:'wm',   icon:'⚖️',name:'Tactical Genius',       desc:'Move a fighter up or down a division',rw:{$:3000,r:4},chk:s=>s.divisionMoves>=1,          pg:s=>({c:Math.min(1,s.divisionMoves||0),m:1})},
  {id:'un5',  icon:'🔥',name:'Unbeaten Prospect',     desc:'Get a fighter to 5-0 undefeated',   rw:{$:12000,r:10},chk:s=>s.myF.some(f=>f.wins>=5&&f.losses===0),pg:s=>({c:Math.min(5,Math.max(0,...s.myF.filter(f=>!f.losses).map(f=>f.wins),0)),m:5})},
  {id:'5ko',  icon:'💥',name:'Executioner',           desc:'Win 5 fights by KO',                rw:{$:10000,r:8}, chk:s=>s.totalKOs>=5,               pg:s=>({c:Math.min(5,s.totalKOs),m:5})},
  {id:'7f',   icon:'🏟️',name:'Full House',            desc:'Sign 7 fighters',                   rw:{$:20000,r:15},chk:s=>s.myF.length>=7,             pg:s=>({c:Math.min(7,s.myF.length),m:7})},
  {id:'r50',  icon:'⭐',name:'National Name',         desc:'Reach 50 reputation',               rw:{$:15000,r:0}, chk:s=>s.rep>=50,                    pg:s=>({c:Math.min(50,s.rep),m:50})},
  {id:'ctr',  icon:'🤝',name:'Hard Bargainer',        desc:'Successfully counter an offer',     rw:{$:5000,r:3},  chk:s=>s.counterAccepted>=1,         pg:s=>({c:Math.min(1,s.counterAccepted||0),m:1})},
  {id:'coup', icon:'✍️',name:'Free Agent Coup',       desc:'Sign a top-10 fighter on the open market',rw:{$:12000,r:8},chk:s=>(s.coups||0)>=1,            pg:s=>({c:Math.min(1,s.coups||0),m:1})},
  {id:'legend',icon:'🏛️',name:'Hall of Legends',      desc:'Retire a fighter with honours (15+ wins)',rw:{$:20000,r:10},chk:s=>(s.legends||[]).some(l=>l.w>=15),pg:s=>({c:(s.legends||[]).some(l=>l.w>=15)?1:0,m:1})},
  {id:'vane1',icon:'⚔️',name:'Message Sent',          desc:'Beat an Iron Syndicate fighter',     rw:{$:10000,r:6}, chk:s=>(s.story?.flags?.beatIron||0)>=1,pg:s=>({c:Math.min(1,s.story?.flags?.beatIron||0),m:1})},
  {id:'heir', icon:'👑',name:'The Protégé Falls',     desc:'Beat Nadia Kross\'s Heir',             rw:{$:60000,r:20},chk:s=>!!s.story?.flags?.heirBeaten,pg:s=>({c:s.story?.flags?.heirBeaten?1:0,m:1})},
  {id:'slayer',icon:'🗡️',name:'Syndicate Slayer',      desc:'Win the Showdown against Iron Syndicate',rw:{$:75000,r:25},chk:s=>!!s.story?.flags?.slayer,pg:s=>({c:s.story?.flags?.slayer?1:0,m:1})},
  {id:'hype', icon:'📣',name:'Box Office Build-Up',   desc:'Take a fight into fight night with hype of 80+',rw:{$:10000,r:6},chk:s=>(s.maxHype||0)>=80,pg:s=>({c:Math.min(80,s.maxHype||0),m:80})},
  {id:'short',icon:'⚡',name:'Short Notice Hero',      desc:'Win a fight taken on short notice',  rw:{$:8000,r:6}, chk:s=>(s.shortWins||0)>=1,           pg:s=>({c:Math.min(1,s.shortWins||0),m:1})},
  {id:'acad', icon:'🏫',name:'Grassroots',            desc:'Open an amateur academy',           rw:{$:5000,r:4},  chk:s=>(s.academy?.level||0)>=1,       pg:s=>({c:Math.min(1,s.academy?.level||0),m:1})},
  {id:'amgold',icon:'🥇',name:'Gold Standard',         desc:'Win an amateur gold at Nationals or higher',rw:{$:8000,r:5},chk:s=>(s.academy?.golds||0)>=1,pg:s=>({c:Math.min(1,s.academy?.golds||0),m:1})},
  {id:'olygold',icon:'🏅',name:'Olympic Glory',        desc:'Win Olympic gold',                  rw:{$:60000,r:20},chk:s=>(s.academy?.olyGold||0)>=1,     pg:s=>({c:Math.min(1,s.academy?.olyGold||0),m:1})},
  {id:'homegrown',icon:'🎓',name:'Home Grown',         desc:'An academy graduate wins a world title',rw:{$:40000,r:15},chk:s=>s.myF.some(f=>f.homegrown&&getBelts(f.id).length),pg:s=>({c:s.myF.some(f=>f.homegrown&&getBelts(f.id).length)?1:0,m:1})},
  {id:'tvdeal',icon:'📺',name:'Prime Time',            desc:'Sign an exclusive TV output deal',  rw:{$:10000,r:6}, chk:s=>(s.tv?.deals||0)>=1,             pg:s=>({c:Math.min(1,s.tv?.deals||0),m:1})},
  {id:'rating',icon:'📡',name:'Ratings Monster',       desc:'Draw 2,500,000 viewers for one fight',rw:{$:20000,r:10},chk:s=>(s.tv?.best||0)>=2500000,   pg:s=>({c:Math.min(2500000,s.tv?.best||0),m:2500000})},
  {id:'bid',  icon:'🔨',name:'Winning Bid',           desc:'Win a purse bid for a title fight', rw:{$:15000,r:5}, chk:s=>(s.bidsWon||0)>=1,            pg:s=>({c:Math.min(1,s.bidsWon||0),m:1})},
  {id:'ppv',  icon:'📺',name:'Pay-Per-View Star',     desc:'Headline a pay-per-view event',     rw:{$:25000,r:10},chk:s=>(s.ppvHeadlined||0)>=1,       pg:s=>({c:Math.min(1,s.ppvHeadlined||0),m:1})},
  {id:'unif', icon:'⚔️',name:'Unifier',               desc:'Win a unification fight',           rw:{$:30000,r:12},chk:s=>(s.unificationsWon||0)>=1,    pg:s=>({c:Math.min(1,s.unificationsWon||0),m:1})},
  {id:'undisp',icon:'👑',name:'Undisputed',           desc:'Hold all four belts in a division', rw:{$:100000,r:25},chk:s=>(s.undisputedWon||0)>=1,     pg:s=>({c:Math.min(1,s.undisputedWon||0),m:1})},
  {id:'war',   icon:'🔨',name:'Auction House',          desc:'Win a free-agent bidding war',        rw:{$:10000,r:4}, chk:s=>(s.warsWon||0)>=1,       pg:s=>({c:Math.min(1,s.warsWon||0),m:1})},
  {id:'war3',  icon:'💸',name:'Deep Pockets',           desc:'Win 3 bidding wars',                  rw:{$:25000,r:6}, chk:s=>(s.warsWon||0)>=3,       pg:s=>({c:Math.min(3,s.warsWon||0),m:3})},
  {id:'tril',  icon:'🔥',name:'Settled in the Ring',    desc:'Win a rivalry decider (III)',         rw:{$:20000,r:6}, chk:s=>(s.trilogyWins||0)>=1,   pg:s=>({c:Math.min(1,s.trilogyWins||0),m:1})},
  {id:'lin',   icon:'👑',name:'The Man Who Beat the Man', desc:'Have a lineal champion in your gym', rw:{$:30000,r:8}, chk:s=>S.myF.some(f=>isLineal(f)), pg:s=>({c:S.myF.some(f=>isLineal(f))?1:0,m:1})},
  {id:'wch',   icon:'👊',name:"Women's World Champion", desc:"Have a women's world champion",       rw:{$:30000,r:8}, chk:s=>S.myF.some(f=>isFem(f)&&getBelts(f.id).length>0), pg:s=>({c:S.myF.some(f=>isFem(f)&&getBelts(f.id).length>0)?1:0,m:1})},
  {id:'tri3',  icon:'🏆',name:'Three at the Top',       desc:'Have three world champions at once',  rw:{$:60000,r:12},chk:s=>S.myF.filter(f=>getBelts(f.id).length>0).length>=3, pg:s=>({c:Math.min(3,S.myF.filter(f=>getBelts(f.id).length>0).length),m:3})},
  {id:'rust',  icon:'🕸',name:'Shaking Off the Rust',   desc:'Win after a layoff of a year or more', rw:{$:8000,r:3}, chk:s=>(s.rustWins||0)>=1,      pg:s=>({c:Math.min(1,s.rustWins||0),m:1})},
  {id:'late',  icon:'🌙',name:'Late Show',              desc:'Win by stoppage in round 10 or later', rw:{$:10000,r:4}, chk:s=>(s.lateKOs||0)>=1,       pg:s=>({c:Math.min(1,s.lateKOs||0),m:1})},
];
function chkGoals(){
  let any=false;
  goalList().forEach(g=>{
    if(S.goals.has(g.id))return;
    if(g.chk(S)){
      S.goals.add(g.id);milestone(g.icon,`${g.name} — ${g.desc.charAt(0).toLowerCase()+g.desc.slice(1)}.`);
      ledger(`Goal: ${g.name}`,g.rw.$);gainRep(g.rw.r);
      toast(`${g.icon} GOAL: "${g.name}" — +$${g.rw.$.toLocaleString()}${g.rw.r>0?` +${g.rw.r}Rep`:''}!`,'g',5000);
      log(`GOAL: "${g.name}" — +$${g.rw.$.toLocaleString()} +${g.rw.r}Rep`,'hot');
      any=true;
    }
  });
  if(any)updGoalBadge();
}
function updGoalBadge(){
  const G=goalList(),n=G.filter(g=>!S.goals.has(g.id)).length;
  const t=document.getElementById('goals-tab');
  if(t)t.textContent=`Goals (${G.length-n}/${G.length})`;
}

// ═══════════════════════════════════════════════
// FIGHTER AVATAR SVG GENERATOR
// ═══════════════════════════════════════════════
const STYLE_COLORS={SWARMER:'#ff6600',SLUGGER:'#ff0033',OUTBOXER:'#00c8ff',COUNTER:'#b06ef3',BOXER_P:'#E9B92F'};
const STANCE_SHAPES={
  SWARMER:  [[26,14],[22,34],[30,34],[26,14]], // aggressive forward lean
  SLUGGER:  [[26,12],[20,36],[32,36],[26,12]],
  OUTBOXER: [[26,15],[24,34],[28,34],[26,15]],
  COUNTER:  [[26,14],[23,35],[29,35],[26,14]],
  BOXER_P:  [[26,13],[22,35],[30,35],[26,13]],
};
function genAvatar(f,size=48){
  const c=STYLE_COLORS[f.styleKey||'BOXER_P']||'#E9B92F';
  const seed=f.id%7;
  const skinTones=['#f5c8a0','#e8a87c','#c68642','#a0522d','#8b4513','#6b3410','#4a2008'];
  const skin=skinTones[f.nat.code==='US'?seed%4:f.nat.code==='MX'||f.nat.code==='BR'||f.nat.code==='CO'?2+seed%3:f.nat.code==='NG'||f.nat.code==='GH'||f.nat.code==='CM'?5+seed%2:seed%5];
  const hairColors=['#191613','#222','#8B4513','#DAA520','#CC0000','#000'];
  const hair=hairColors[seed%hairColors.length];
  const w=size,h=size,cx=w/2;
  // body proportions
  const pw=f.power/100,sp=f.speed/100;
  const bodyW=16+pw*8,torsoH=16+pw*4;
  const legW=bodyW*0.45;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bg-${f.id}" cx="50%" cy="40%">
        <stop offset="0%" stop-color="${c}" stop-opacity=".15"/>
        <stop offset="100%" stop-color="#000" stop-opacity=".8"/>
      </radialGradient>
    </defs>
    <circle cx="${cx}" cy="${h/2}" r="${h/2}" fill="url(#bg-${f.id})"/>
    <!-- legs -->
    <rect x="${cx-legW-1}" y="${h*.58}" width="${legW}" height="${h*.32}" rx="3" fill="${skin}"/>
    <rect x="${cx+1}" y="${h*.58}" width="${legW}" height="${h*.32}" rx="3" fill="${skin}"/>
    <!-- shorts -->
    <rect x="${cx-bodyW/2-1}" y="${h*.47}" width="${bodyW+2}" height="${h*.15}" rx="2" fill="${c}" opacity=".9"/>
    <!-- torso -->
    <rect x="${cx-bodyW/2}" y="${h*.27}" width="${bodyW}" height="${torsoH}" rx="3" fill="${skin}"/>
    <!-- gloves -->
    <circle cx="${cx-bodyW/2-4}" cy="${h*.38}" r="5" fill="${c}" opacity=".95"/>
    <circle cx="${cx+bodyW/2+4}" cy="${h*.36}" r="5" fill="${c}" opacity=".95"/>
    <!-- head -->
    <circle cx="${cx}" cy="${h*.19}" r="${h*.13}" fill="${skin}"/>
    <!-- hair -->
    <ellipse cx="${cx}" cy="${h*.09}" rx="${h*.1}" ry="${h*.07}" fill="${hair}"/>${isFem(f)?`<ellipse cx="${cx+h*.12}" cy="${h*.2}" rx="${h*.04}" ry="${h*.1}" fill="${hair}"/><rect x="${cx-bodyW/2}" y="${h*.27}" width="${bodyW}" height="${torsoH*.45}" rx="3" fill="${c}" opacity=".85"/>`:''}
    <!-- eyes -->
    <circle cx="${cx-3}" cy="${h*.18}" r="1.2" fill="#191613"/>
    <circle cx="${cx+3}" cy="${h*.18}" r="1.2" fill="#191613"/>
    <!-- corner colour dot -->
    <circle cx="${w-6}" cy="6" r="4" fill="${c}" opacity=".8"/>
  </svg>`;
}

// ═══════════════════════════════════════════════
// TOOLTIP
// ═══════════════════════════════════════════════
const tooltip=document.getElementById('ftooltip');
let tooltipTimeout=null;
const noHover=()=>{try{return matchMedia('(hover: none)').matches;}catch(e){return false;}};
function showTooltip(f,e){
  if(noHover())return;   // on a touch screen a tap would leave the card stuck over everything
  clearTimeout(tooltipTimeout);
  const wl=Math.max(0,f.coolUntil-S.week);
  const m=f.morale||60;
  tooltip.innerHTML=`
    <div class="ftooltip-name">${f.name}</div>
    <div style="font-size:calc(11.5px * var(--fs,1));color:var(--gold);font-style:italic;margin-bottom:5px">"${f.nick||'The Fighter'}"</div>
    <div class="ftooltip-row"><span>Record</span><span>${f.wins}W-${f.losses}L${f.draws?'-'+f.draws+'D':''}</span></div>
    <div class="ftooltip-row"><span>Rating</span><span>${f.rating}</span></div>
    <div class="ftooltip-row"><span>Style</span><span>${STYLES[f.styleKey||'BOXER_P'].name}</span></div>
    <div class="ftooltip-row"><span>Age</span><span>${f.age}</span></div>
    <div style="margin-top:5px;font-size:calc(11.5px * var(--fs,1));color:var(--dim)">ATTRIBUTES</div>
    <div class="ftooltip-bar"><div class="ftooltip-fill" style="width:${f.power}%;background:#dd4400"></div></div>
    <div class="ftooltip-bar"><div class="ftooltip-fill" style="width:${f.speed}%;background:#0088bb"></div></div>
    <div class="ftooltip-bar"><div class="ftooltip-fill" style="width:${f.chin}%;background:#8844cc"></div></div>
    ${f.myFighter?`<div class="ftooltip-row" style="margin-top:5px"><span>Morale</span><span style="color:${mCol(m)}">${mLbl(m)}</span></div>`:''}
    ${wl>0?`<div class="ftooltip-row"><span>Rest</span><span style="color:var(--red)">${wl}wks</span></div>`:''}
  `;
  tooltip.style.display='block';
  positionTooltip(e);
}
function positionTooltip(e){
  const x=e.clientX+12,y=e.clientY-60;
  tooltip.style.left=Math.min(x,window.innerWidth-220)+'px';
  tooltip.style.top=Math.max(y,8)+'px';
}
function hideTooltip(){
  tooltipTimeout=setTimeout(()=>{tooltip.style.display='none';},80);
}

// ═══════════════════════════════════════════════
// SPARKLINE
// ═══════════════════════════════════════════════
function drawSparkline(canvasId,data,posColor,negColor){
  const canvas=document.getElementById(canvasId);if(!canvas)return;
  const ctx=canvas.getContext('2d');
  const w=canvas.offsetWidth||canvas.width;const h=canvas.offsetHeight||canvas.height;
  canvas.width=w;canvas.height=h;
  if(!data.length)return;
  const max=Math.max(...data,1),min=Math.min(...data,-1);
  const range=max-min||1;
  const pts=data.map((v,i)=>({x:i/(data.length-1||1)*w,y:h-(v-min)/range*h*0.85-h*0.075}));
  // Zero line
  const zeroY=h-(0-min)/range*h*0.85-h*0.075;
  ctx.strokeStyle='rgba(255,255,255,.06)';ctx.lineWidth=1;ctx.setLineDash([4,4]);
  ctx.beginPath();ctx.moveTo(0,zeroY);ctx.lineTo(w,zeroY);ctx.stroke();ctx.setLineDash([]);
  // Fill gradient
  const grad=ctx.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,data[data.length-1]>=0?'rgba(0,232,90,.2)':'rgba(255,51,51,.2)');
  grad.addColorStop(1,'rgba(0,0,0,0)');
  ctx.beginPath();ctx.moveTo(pts[0].x,h);pts.forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineTo(pts[pts.length-1].x,h);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
  // Line
  ctx.beginPath();pts.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
  ctx.strokeStyle=data[data.length-1]>=0?posColor:negColor;ctx.lineWidth=2;ctx.stroke();
  // Dots at first/last
  [pts[0],pts[pts.length-1]].forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fillStyle=data[data.length-1]>=0?posColor:negColor;ctx.fill();});
}

// ═══════════════════════════════════════════════
// KEYBOARD SHORTCUTS
// ═══════════════════════════════════════════════
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;
  const modals=['prof-bg','pf-bg','press-bg','wsum-bg','ev-bg','promo-bg','wm-bg','bid-bg','fn-bg','deal-bg','am-bg','fw-bg'];
  const anyOpen=modals.some(id=>document.getElementById(id)?.classList.contains('on'));
  const hudEl=document.getElementById('hud');
  if(hudEl?.classList.contains('on')){
    // In-fight controls: 1-4 pick a corner call, Space/Enter rings the bell
    const btns=document.querySelectorAll('#corner-panel-wrap .corner-btn');
    if(btns.length&&e.key>='1'&&e.key<=String(btns.length)){btns[parseInt(e.key)-1]?.click();return;}
    if(e.key===' '||e.key==='Enter'){
      e.preventDefault();
      const nb2=document.getElementById('corner-next-btn');
      if(nb2&&!nb2.disabled){nb2.click();return;}
      const hc=document.getElementById('h-close');
      if(hc&&hc.style.display!=='none'){hc.click();}
    }
    return;
  }
  if(e.key==='Escape'){
    modals.forEach(id=>{document.getElementById(id)?.classList.remove('on');});
    return;
  }
  if(anyOpen)return;
  if(e.key>='1'&&e.key<='6'){
    const g=NAV[parseInt(e.key)-1],t=g&&(navLast[g.id]||g.tabs[0]);
    if(t){activeTab=t;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.dataset.tab===t));renderStage();}
    return;
  }
  if(e.key===' '||e.key==='Enter'){
    if(e.key===' ')e.preventDefault();
    advWeek();
  }
});

// ═══════════════════════════════════════════════
// RANDOM EVENTS
// ═══════════════════════════════════════════════
const EVENTS=[
  {id:'inj',title:'SPARRING INCIDENT',cond:s=>s.myF.some(f=>!f.bookedOnCard&&f.coolUntil<=s.week),
   desc:f=>`${f.name} suffered a hand injury in sparring. Minor — but your call.`,
   who:s=>s.myF.find(x=>!x.bookedOnCard&&x.coolUntil<=s.week)||s.myF[0],choices:(s,f)=>{return[
     {t:`Rest ${f.name} — 3 weeks`,a:()=>{f.coolUntil=s.week+3;adjM(f,5);log(`${f.name} resting.`,'');}},
     {t:`Medical push-through ($2,500)`,cost:2500,a:()=>{if(S.cash<2500){alert('Need $2,500!');return;}ledger(`${f.name} medical`,-2500);log(`${f.name} pushed through.`,'');}},
   ];}},
  {id:'tv',title:'BROADCAST OPPORTUNITY',cond:s=>s.rep>=15,
   desc:()=>`A regional sports network wants to broadcast your next fight night. Big exposure, rep boost on offer.`,
   choices:s=>[
     {t:'Sign deal (+Rep, +$5,000)',a:()=>{ledger('Broadcast bonus',5000);gainRep(8);S.myF.forEach(f=>adjM(f,10));log('Broadcast deal signed!','hot');}},
     {t:'Decline',a:()=>log('Declined broadcast.','')}
   ]},
  {id:'mc',title:'LOCKER ROOM TENSION',cond:s=>s.myF.some(f=>f.morale<35),
   desc:f=>`Team atmosphere is toxic. ${f.name} and others are disgruntled — it's affecting training.`,
   who:s=>s.myF.find(x=>x.morale<35)||s.myF[0],choices:(s,f)=>{return[
     {t:'Team dinner and bonus ($4,000)',cost:4000,a:()=>{if(S.cash<4000){alert('Need $4,000!');return;}ledger('Team event',-4000);S.myF.forEach(x=>adjM(x,25));log('Morale boost across stable.','green');}},
     {t:'Tough love — train harder',a:()=>{S.myF.forEach(x=>adjM(x,-5));log('Team dissatisfied.','red');}},
   ];}},
  {id:'pros',title:'HOT PROSPECT AVAILABLE',cond:s=>s.myF.length<7&&s.cash>=3000,
   desc:()=>`Your network has flagged a talented young amateur. Undefeated, exceptional potential.`,
   choices:s=>{
     const dIdx=Math.floor(Math.random()*DIVS.length);
     const p=newF({dIdx});p.power=55+Math.floor(Math.random()*20);p.speed=55+Math.floor(Math.random()*20);p.chin=50+Math.floor(Math.random()*15);p.age=18+Math.floor(Math.random()*4);p.wins=0;p.losses=0;p.morale=82;p.rating=Math.round((p.power+p.speed+p.chin)/3);p.nick=genNick(p);
     S.fighters.push(p);rebuildR();
     return[
       {t:`Open contract talks with ${p.name} "${p.nick}"`,a:()=>{p.stable=null;p.contract=null;p.pot=Math.min(95,p.rating+14+rnd(16));setTimeout(()=>openDeal(p,'sign'),50);}},
       {t:'Pass',a:()=>{S.fighters=S.fighters.filter(x=>x!==p);rebuildR();}},
     ];}},
  {id:'wd',title:'WAGE DISPUTE',cond:s=>s.myF.some(f=>f.morale<50&&(f.wage||0)<300),
   desc:f=>`${f.name} is unhappy with $${f.wage}/wk and threatening to force a release.`,
   who:s=>s.myF.find(x=>x.morale<50&&(x.wage||0)<300)||s.myF[0],choices:(s,f)=>{return[
     {t:`Raise ${f.name}'s wage +$150/wk`,a:()=>{f.wage=(f.wage||0)+150;adjM(f,25);log(`${f.name} raised — morale restored.`,'green');}},
     {t:'Hold firm',a:()=>{adjM(f,-20);log(`${f.name} furious.`,'red');}},
   ];}},
  {id:'drug',title:'FAILED DRUG TEST',cond:s=>false,
   desc:f=>`${f.name} has returned an adverse finding from a routine test. Commission investigating.`,
   choices:s=>{const f=s.myF[Math.floor(Math.random()*s.myF.length)];return[
     {t:'Fight the ban — $12,000 legal fees',cost:12000,a:()=>{if(S.cash<12000){alert('Need $12,000!');return;}ledger(`${f.name} legal`,-12000);if(Math.random()<.55)log(`${f.name} cleared.`,'green');else{f.coolUntil=S.week+12;gainRep(-8);log(`${f.name} suspended 12wks. Rep -8.`,'red');}}},
     {t:'Accept suspension',a:()=>{f.coolUntil=S.week+16;gainRep(-5);log(`${f.name} suspended 16wks.`,'red');}},
   ];}},
  {id:'olym',title:'OLYMPIC MEDALLIST',cond:s=>s.myF.length<7&&s.cash>=8000&&s.rep>=20,
   desc:()=>`An Olympic medallist has turned professional and is seeking management.`,
   choices:s=>{
     const dIdx=Math.floor(Math.random()*DIVS.length);
     const p=newF({dIdx});p.power=70+Math.floor(Math.random()*15);p.speed=72+Math.floor(Math.random()*15);p.chin=68+Math.floor(Math.random()*12);p.age=20+Math.floor(Math.random()*4);p.wins=0;p.losses=0;p.morale=90;p.rating=Math.round((p.power+p.speed+p.chin)/3);p.nick=genNick(p);
     S.fighters.push(p);rebuildR();
     return[
       {t:`Open contract talks with ${p.name}`,a:()=>{p.stable=null;p.contract=null;p.starPower=Math.max(p.starPower||0,25);p.rivalInterest=true;p.pot=Math.min(96,p.rating+8+rnd(10));setTimeout(()=>openDeal(p,'sign'),50);}},
       {t:'Pass',a:()=>{S.fighters=S.fighters.filter(x=>x!==p);rebuildR();}},
     ];}},
  {id:'exh',title:'EXHIBITION OFFER',cond:s=>s.myF.some(f=>!f.bookedOnCard&&f.coolUntil<=s.week)&&s.rep>=15,
   desc:()=>`A promoter wants your fighter for an exhibition bout — no ranking implications, solid money.`,
   choices:s=>{
     const f=s.myF.find(x=>!x.bookedOnCard&&x.coolUntil<=s.week)||s.myF[0];
     const pay=8000+Math.floor(Math.random()*6000);
     return[
       {t:`Accept — flat fee $${pay.toLocaleString()}`,a:()=>{ledger(`Exhibition: ${f.name}`,pay);adjM(f,15);gainRep(2);f.coolUntil=S.week+3;log(`${f.name} earned $${pay.toLocaleString()} from exhibition.`,'green');}},
       {t:'Decline',a:()=>log('Exhibition declined.','')}
     ];}},
];

function triggerEvent(){
  const elig=EVENTS.filter(e=>e.cond(S)&&!((isBoxer()||isPromo())&&BOXER_SKIP_EV.has(e.title)));
  if(!elig.length||Math.random()>.3)return;
  const ev=elig[Math.floor(Math.random()*elig.length)];
  const tF=ev.who?ev.who(S):S.myF.length?S.myF[Math.floor(Math.random()*S.myF.length)]:null;   // the fighter the story is about, for the text and the buttons alike
  document.getElementById('ev-title').textContent=ev.title;
  document.getElementById('ev-desc').textContent=ev.desc(tF||{name:'your fighter',wage:0,nick:''});
  const ch=ev.choices(S,tF);
  document.getElementById('ev-choices').innerHTML=ch.map((c,i)=>`
    <button class="evch-btn" data-ci="${i}">${c.t}${c.cost?`<div class="evch-cost">Cost: $${c.cost.toLocaleString()}</div>`:''}</button>`).join('');
  document.getElementById('ev-bg').classList.add('on');
  document.querySelectorAll('[data-ci]').forEach(b=>{
    b.onclick=()=>{ch[parseInt(b.dataset.ci)].a();document.getElementById('ev-bg').classList.remove('on');chkGoals();renderAll();};
  });
}

// ═══════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════
let UID=1;
const S={
  cash:15000,week:1,baseOH:1000,
  fighters:[],myF:[],rankings:[],
  news:[],finLog:[],
  offers:[],card:[],
  sponsors:[],sponsorInc:0,
  rep:2,belts:[],
  totalWins:0,totalKOs:0,totalFights:0,
  eventsPromoted:0,divisionMoves:0,counterAccepted:0,
  goals:new Set(),
  newsFilter:'all',
  rival:null,
  cashHistory:[],
  staff:new Set(), // hired gym staff IDs
  orders:[],orderSeq:0,undisputed:{},tv:null,academy:null,story:null,career:null,feuds:[],maxHype:0,shortWins:0,legends:[],poach:[],decisions:[],decSeq:0,coups:0,careersV:0,ppvHeadlined:0,bidsWon:0,unificationsWon:0,undisputedWon:0,
};
const wages=()=>S.myF.reduce((s,f)=>s+payOf(f),0);
const OH=()=>Math.round((S.baseOH+(Math.max(0,S.myF.length-1))*250+wages()+staffCost()+academyUpkeep()+prUpkeep()+facUpkeep()+(meF()?lifeSpend(lifeOf(meF())):0))*DIFF().oh);
function log(msg,type=''){msg=gtx(msg);S.news.unshift({msg,type,week:S.week});if(S.news.length>120)S.news.pop();}
function ledger(msg,amt){S.finLog.unshift({msg,amt,week:S.week});S.cash+=amt;if(S.finLog.length>60)S.finLog.pop();}

