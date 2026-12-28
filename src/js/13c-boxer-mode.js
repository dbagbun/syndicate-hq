// ═══════════════════════════════════════════════
// BOXER MODE — you are the fighter: one career, debut to retirement.
// Your fighter is the only one in S.myF, S.cash is your own bank, and
// cutOf() is your share of every purse once the team has been paid.
// ═══════════════════════════════════════════════
const isBoxer=()=>S.mode==='boxer';
const meF=()=>isBoxer()&&S.myF[0]||null;
const BOXER_KEEP=.75;                       // manager and trainer take the rest
const BOXER_BASE=42,BOXER_POINTS=45,BOXER_CAP=75;
const AM_START_AGE=17,AM_BASE=32,AM_CAP=62;
const BOXER_HIDE_TABS=new Set(['market','tv','academy']);
const BOXER_SKIP_EV=new Set(['HOT PROSPECT AVAILABLE','WAGE DISPUTE','LOCKER ROOM TENSION','OLYMPIC MEDALLIST']);
const BOXER_SKIP_GOALS=new Set(['3f','7f','prom','coup','legend','acad','homegrown','tvdeal','bid','war','war3','tri3','vane1','heir','slayer']);
const BOXER_TARGETS=[
  {year:1,wins:3, cash:12000, rep:10,belts:0,label:'Win your first fights'},
  {year:2,wins:7, cash:25000, rep:22,belts:0,label:'Break into the rankings'},
  {year:3,wins:11,cash:50000, rep:40,belts:0,label:'Become a contender'},
  {year:4,wins:15,cash:100000,rep:60,belts:1,label:'Win a world title'},
  {year:5,wins:19,cash:180000,rep:75,belts:1,label:'Defend it — and get paid'},
];
const BOXER_REP=[
  {rep:10,name:'Local Name',     desc:'Known around your local fight scene'},
  {rep:25,name:'Regional Draw',  desc:'Promoters know you can sell a few tickets'},
  {rep:45,name:'National Name',  desc:'TV wants you on its cards'},
  {rep:65,name:'World Contender',desc:'The big fights start calling'},
  {rep:80,name:'Star',           desc:'Your name sells the show'},
  {rep:95,name:'Legend',         desc:'One of the faces of the sport'},
];
const BOXER_TIERS=[[0,'Club Fighter'],[200,'Prospect'],[500,'Contender'],[1000,'World Champion'],[1700,'Elite Champion'],[2700,'Hall of Famer'],[4000,'All-Time Great']];
function seasonT(){return isPromo()?PR_TARGETS:isBoxer()?BOXER_TARGETS:SEASON_TARGETS;}
// for a boxer, season 1 is the year he turned pro
function seasonIdx(year){return isBoxer()&&S.proWeek?year-Math.ceil(S.proWeek/52)+1:year;}
function goalList(){return isPromo()?GOALS.filter(g=>g.mode==='promo'||PR_GOALS.has(g.id)):isBoxer()?GOALS.filter(g=>!BOXER_SKIP_GOALS.has(g.id)&&(!g.mode||g.mode==='boxer')):GOALS.filter(g=>!g.mode||g.mode==='stable');}
const navTabs=n=>n.tabs.filter(t=>isPromo()?!PR_HIDE_TABS.has(t):!PR_ONLY_TABS.has(t)&&!(t==='team'&&!isBoxer())&&!(isBoxer()&&(BOXER_HIDE_TABS.has(t)||S.boxerAm&&AM_HIDE_TABS.has(t))));
// a boxer signs nobody. An old weekly event let him, so careers that took it up release them.
function boxerStrayFix(){
  if(!isBoxer()||S.boxerAm)return;
  S.myF.filter(f=>!f.boxer).forEach(f=>departFighter(f,null));
}
// what the fighter himself keeps of money paid to him: in Boxer mode that's you
const fighterTake=f=>f&&f.boxer&&isBoxer()?cutOf(f):1-cutOf(f);

function startBoxer(spec){
  S.mode='boxer';S.baseOH=0;
  if(spec.start==='am')return startAmateur(spec);
  const pw={power:BOXER_BASE+spec.pts.power,speed:BOXER_BASE+spec.pts.speed,chin:BOXER_BASE+spec.pts.chin};
  const r=Math.round((pw.power+pw.speed+pw.chin)/3);
  return boxerPro({...spec,natCode:spec.nat,age:20,...pw,pot:Math.min(96,r+26+rnd(8)+DIFFS[(pendingCareer&&pendingCareer.diff)||'pro'].stat),star:3});
}
// your pro fighter, whether you start in the pros or come up through the amateurs
function boxerPro(o){
  const f=newF({mine:true,dIdx:o.d});
  Object.assign(f,{name:o.name,nat:NATIONS.find(n=>n.code===o.natCode)||f.nat,styleKey:o.style,stance:o.stance,age:o.age,wins:0,losses:0,draws:0,kos:0,hist:[],streak:0,
    power:o.power,speed:o.speed,chin:o.chin,wage:0,boxer:true,starPower:o.star,morale:75,pot:o.pot});
  if(o.bday!=null)f.bday=o.bday;
  f.trait=assignTrait(f);f.chin=Math.min(99,f.chin+(f.trait.chinBonus||0));
  f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;f.rH=[f.rating];
  f.nick=o.nick||genNick(f);
  f.contract={fightsTotal:999,fightsRemaining:999,signedWeek:S.week,cut:BOXER_KEEP,wage:0,boxer:true};
  f.life={style:'modest',ent:0,fam:'single',adv:false,bank:0,lastEarn:0,broke:false};
  S.fighters.push(f);S.myF=[f];S.boxerId=f.id;S.proWeek=S.week;
  rebuildR();
  return f;
}
// a snapshot so the legacy page still knows who you were after you retire
function boxerSnap(f){S.boxerSnap={name:f.name,nick:f.nick||'',w:f.wins,l:f.losses,d:f.draws||0,peak:f.peakRating||f.rating,earn:Math.round(f.earnings||0),
  ko:koOf(f),titles:f.titlesWon||0,br:f.bestRank||(f.rank&&f.rank<=30?f.rank:null),sp:f.starPower||0,age:f.age,div:DIVS[f.dIdx].name,nat:f.nat.code,fem:isW(f.dIdx),tr:(trOf(f)||{}).name,broke:!!(f.life&&f.life.broke)};}
function boxerRows(){
  const C=S.career,f=meF(),snap=f?{name:f.name,peak:f.peakRating||f.rating}:S.boxerSnap||{peak:0};
  const rows=[
    ['Wins',S.totalWins||0,3],['Knockouts',S.totalKOs||0,2],
    ['World titles won',C.titles,40],['Successful title defences',C.defences,10],
    ['Unification wins',S.unificationsWon||0,40],['Became undisputed champion',S.undisputedWon||0,100],
    ['Pay-per-view headliners',S.ppvHeadlined||0,12],['Grand Prix wins',S.gpWon||0,30],
    ['Weeks as pound-for-pound No.1',(S.p4p&&S.p4p.topWks)||0,2],
    ['Amateur medals',S.academy?(S.academy.medalCount?.gold||0)+(S.academy.medalCount?.silver||0)+(S.academy.medalCount?.bronze||0):0,4],['Olympic medals',(S.academy&&S.academy.oly)||0,25],['Peak rating',snap.peak||0,2],
    ['Goals completed',S.goals.size,3],['Peak bank balance (per $25,000)',Math.floor((C.peakCash||0)/25000),2],
  ];
  return rows.map(r=>({l:r[0],n:r[1],each:r[2],pts:r[1]*r[2]}));
}
// Life outside the ring keeps its own bank for fighters; in Boxer mode that bank is yours
function boxerBankSync(){
  const f=meF();if(!f||!f.life)return;const L=f.life;
  if(L.sync!=null&&L.bank!==L.sync)ledger('Life outside the ring',Math.round(L.bank-L.sync));
  L.bank=S.cash;L.sync=S.cash;L.lastEarn=f.earnings||0;
}
function boxerSettle(fight,result,o){
  const{myF,opp,win,cut,ppv,tv,ctx,hype}=o,p=fight.purse,L=[];
  L.push({l:`Purse ${money(p)} — you keep ${pct(cut)}, your manager & trainer take ${pct(1-cut)}`,v:Math.round(p*cut),k:`Fight purse (${pct(cut)})`});
  if(!win&&!result.draw)L.push({l:'Loss — medical & recovery costs (10% of purse)',v:-Math.round(p*.1),k:'Medical costs'});
  if(myF.optOwed&&myF.optOwed.left>0)fight._optCharged=true;
  if(ppv&&(myF.starPower||0)>=(opp.starPower||0))L.push({l:`PPV upside — A-side bonus on ${money(ppv.gross)} gross`,v:Math.round(ppv.gross*PPV_ASIDE*cut),k:'PPV bonus'});
  else if(ppv)L.push({l:`PPV — ${ppv.buys.toLocaleString()} buys (B-side: no PPV share)`,v:0});
  if(hype>=10)L.push({l:`Fight-week hype ${hype} — a bigger audience for you`,v:0});
  const viewers=tvViewers(tv,fight,ctx,result);
  return{lines:L,total:L.reduce((t,x)=>t+x.v,0),ppv,win,ctx,tv,viewers};
}
function boxerChrome(){
  const b=isBoxer();
  ['scout-btn','promote-btn'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display=b||isPromo()?'none':'';});
  const t=document.querySelector('.left .ptitle');if(t)t.textContent=b?'YOUR BOXER':isPromo()?`${prState().abbr} ROSTER`:'MY STABLE';
}

// ── In the ring: how hard you go this round (Boxer mode corner)
const PACE={
  easy:  {name:'CONSERVE',      icon:'🫁',vol:.75,sta:.6, rec:4, desc:'Fewer punches, bank some energy. Likely to lose the round.'},
  steady:{name:'STEADY',        icon:'⏱',vol:1,  sta:1,  rec:0, desc:'Your normal work rate.'},
  all:   {name:'EMPTY THE TANK',icon:'🔥',vol:1.3,sta:1.6,rec:-2,desc:'Throw everything. Wins rounds, drains you fast.'},
};
TACTICS.clinch={id:'clinch',name:'CLINCH & SURVIVE',icon:'🤼',dmg:.55,def:1.25,staCost:.7,bodyDrain:.8,acc:.8,kdMult:.5,bigDef:.55,heal:3,
  desc:'Tie him up, smother his work, buy time to clear your head.',fx:'+25% defence · far fewer big shots land · recover between rounds · lose the round'};

// ── Character creation on the setup screen
function boxerSetupHTML(){
  const nats=NATIONS.slice().sort((a,b)=>a.name.localeCompare(b.name));
  const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${l}</option>`).join('')}</select>`;
  return `<div class="su-f"><label>Fighter name<input id="bx-name" maxlength="24" placeholder="e.g. Danny Bevan"></label><label>Nickname (optional)<input id="bx-nick" maxlength="20" placeholder="leave blank and the press will pick one"></label></div>
    <div class="su-f"><label>Country${sel('bx-nat',nats.map(n=>[n.code,n.name]),'UK')}</label><label>Division${sel('bx-div',DIVS.map((d,i)=>[String(i),d.name]),'6')}</label></div>
    <div class="su-f"><label>Style${sel('bx-style',SK.map(k=>[k,STYLES[k].name]),'BOXER_P')}</label><label>Stance${sel('bx-stance',Object.entries(STANCES).map(([k,s])=>[k,s.name]),'O')}</label></div>
    <div class="su-l">Where you start</div>
    <div class="su-d su-m"><button class="su-o on" data-bxstart="am"><b>🥇 Amateur</b><span>Start at ${AM_START_AGE}: tournaments, medals, maybe the Olympics. Turn pro when you're ready — medals make you a bigger name.</span></button><button class="su-o" data-bxstart="pro"><b>💼 Straight to the pros</b><span>Start at 20 with a 0-0 record and a stronger body, but nobody knows your name.</span></button></div>
    <div class="su-l">Ability — <span id="bx-left">${BOXER_POINTS}</span> points to spend <span style="color:var(--dim)" id="bx-rule"></span></div>
    <div class="bx-pts">${['power','speed','chin'].map(k=>`<div class="bx-pt"><span>${k.toUpperCase()}</span><button class="btn" data-bx="${k}:-5">−5</button><button class="btn" data-bx="${k}:-1">−</button><b id="bx-v-${k}">${AM_BASE+15}</b><button class="btn" data-bx="${k}:1">+</button><button class="btn" data-bx="${k}:5">+5</button></div>`).join('')}</div>
    <div class="snote" style="margin-top:6px">Train between fights, pick your opponents, and fight every round of your pro fights yourself. Retire when you choose — your career ends when you do.</div>`;
}
function boxerSetupWire(box){
  const pts={power:15,speed:15,chin:15};let start='am';
  const base=()=>start==='am'?AM_BASE:BOXER_BASE,cap=()=>start==='am'?AM_CAP:BOXER_CAP;
  const upd=()=>{const used=pts.power+pts.speed+pts.chin;box.querySelector('#bx-left').textContent=BOXER_POINTS-used;
    box.querySelector('#bx-rule').textContent=`(each starts at ${base()}, max ${cap()})`;
    ['power','speed','chin'].forEach(k=>box.querySelector('#bx-v-'+k).textContent=base()+pts[k]);};
  box.querySelectorAll('[data-bx]').forEach(b=>b.onclick=()=>{const[k,dv]=b.dataset.bx.split(':');const used=pts.power+pts.speed+pts.chin;
    let n=+dv;if(n>0)n=Math.min(n,BOXER_POINTS-used,cap()-base()-pts[k]);else n=Math.max(n,-pts[k]);pts[k]+=n;upd();});
  box.querySelectorAll('[data-bxstart]').forEach(b=>b.onclick=()=>{start=b.dataset.bxstart;box.querySelectorAll('[data-bxstart]').forEach(x=>x.classList.toggle('on',x===b));
    ['power','speed','chin'].forEach(k=>pts[k]=Math.min(pts[k],cap()-base()));upd();});
  upd();
  return()=>({start,name:box.querySelector('#bx-name').value.trim(),nick:box.querySelector('#bx-nick').value.trim(),nat:box.querySelector('#bx-nat').value,
    d:+box.querySelector('#bx-div').value,style:box.querySelector('#bx-style').value,stance:box.querySelector('#bx-stance').value,pts:{...pts}});
}
GUIDE.splice(1,0,['🥊 Game modes',`<b>Stable</b>: you run a gym — sign fighters, book their fights, promote shows. <b>Boxer</b>: you are the fighter. Create him (or her), spend your ability points, then live one career — starting as a 17-year-old <b>amateur</b> (tournaments, medals, the Olympics; turn pro from 18, and medals make you a bigger name) or straight in the pros at 20. You keep 75% of every purse (your manager and trainer take the rest) and pay your own way — your team and your lifestyle. Train between fights up to your potential, choose your offers, and fight every round: pick a game plan and a <b>pace</b> each round, and <b>clinch</b> to survive when you're hurt. Your career ends when you retire.`]);

// ═══════════════════════════════════════════════
// BOXER MODE — THE AMATEUR YEARS: a stipend, the tournament calendar up to the
// Olympics, and the day you decide to turn professional
// ═══════════════════════════════════════════════
const inAmateurs=()=>isBoxer()&&!!S.boxerAm;
const AM_HIDE_TABS=new Set(['card','offers','media','sponsors','staff','trainers','team']);
const AM_FEE={regional:150,national:300}; // the national team pays for everything above that
function startAmateur(spec){
  const a={id:-1,name:spec.name,nick:spec.nick||'',nat:NATIONS.find(n=>n.code===spec.nat)||NATIONS[0],dIdx:spec.d,styleKey:spec.style,stance:spec.stance,
    age:AM_START_AGE,bday:rnd(52),power:AM_BASE+spec.pts.power,speed:AM_BASE+spec.pts.speed,chin:AM_BASE+spec.pts.chin,
    amW:0,amL:0,medals:[],star:0,trainPts:0,injUntil:0,entered:[],results:[]};
  a.rating=amR(a);
  a.pot=Math.min(96,a.rating+34+rnd(8)+DIFFS[(pendingCareer&&pendingCareer.diff)||'pro'].stat);
  S.boxerAm=a;S.proWeek=null;
  return a;
}
function amStipend(a){
  const has=t=>a.medals.some(m=>t.includes(m.tier));
  return a.olyQ?500:has(['continental','world','olympics','olyq'])?350:has(['national'])?200:100;
}
function amSpend(attr){
  const a=S.boxerAm;if(!a)return;
  const v=a[attr],cost=v>=85?3:v>=70?2:1;
  if(a.trainPts<cost||v>=99||a.rating>=a.pot)return;
  a.trainPts-=cost;a[attr]++;a.rating=amR(a);obMark('amtrain');
}
function amEnter(key){
  const a=S.boxerAm,ev=amEventsBetween(S.week,S.week+60).find(e=>e.key===key);if(!a||!ev)return;
  const why=amEligible(a,ev);if(why){toast(`You can't enter: ${why}.`,'r');return;}
  if(a.entered.includes(key))return;
  const fee=AM_FEE[ev.tier]||0;if(S.cash<fee){toast(`Entry costs ${money(fee)}.`,'r');return;}
  if(fee)ledger(`${ev.name} entry`,-fee);
  a.entered.push(key);log(`✍️ You're entered in the ${ev.name} — ${wkTxt(ev.wk)}.`,'blue');
}
function amBouts(a,ev,evts){
  initAcademy();const A=S.academy;
  const rounds=Math.round(Math.log2(ev.size)),names=r=>['Final','Semi-final','Quarter-final','Last 16','Last 32'][r]||'Round';
  const bouts=[];let won=0;
  for(let r=0;r<rounds;r++){
    const stage=rounds-1-r,oppR=ev.lo+(ev.hi-ev.lo)*(r/rounds)*.6+Math.random()*(ev.hi-ev.lo)*.5;
    const p=1/(1+Math.exp(-(amR(a)+(a.medals.length?1:0)+(isLefty(a)?1:0)-oppR)/5));
    const w=Math.random()<p,on=rn(),sc=pick(AM_SCORE);
    bouts.push({stage:names(stage),opp:fighterName(on.code,isW(a.dIdx)),nat:on.code,w,sc:sc==='RSC'?`RSC R${1+rnd(3)}`:(w?sc:sc.split('-').reverse().join('-'))});
    if(Math.random()<.25&&a.rating<a.pot){const k=pick(['power','speed','chin']);a[k]=Math.min(99,a[k]+1);}
    if(Math.random()<.03)a.injUntil=S.week+3+rnd(4);
    if(w){won++;a.amW++;}else{a.amL++;break;}
  }
  a.rating=amR(a);
  const medal=won===rounds?'gold':won===rounds-1?'silver':won===rounds-2&&rounds>=3?'bronze':null;
  if(medal){
    a.medals.push({tier:ev.tier,medal,yr:ev.yr,wk:S.week});a.star+=ev.med[['gold','silver','bronze'].indexOf(medal)];A.medalCount[medal]++;
    if(ev.tier==='olyq')a.olyQ=ev.yr;
    if(ev.tier==='olympics'){A.oly++;if(medal==='gold')A.olyGold=(A.olyGold||0)+1;gainRep(medal==='gold'?12:6);milestone('🏅',`Olympic ${medal} in ${DIVS[a.dIdx].name}.`);}
    else if(['world','continental'].includes(ev.tier))milestone(MEDAL_ICON[medal],`${ev.name} ${medal}.`);
    if(medal==='gold'&&['national','continental','world','olympics'].includes(ev.tier))A.golds++;
    if(['world','olympics'].includes(ev.tier))gainRep(medal==='gold'?6:3);else gainRep(medal==='gold'?2:1);
  }
  const row={id:a.id,name:a.name,div:DIVS[a.dIdx].abbr,bouts,medal,qual:ev.tier==='olyq'&&!!medal};
  a.results.unshift({name:ev.name,wk:S.week,medal,rec:`${won}-${bouts.length-won}`});if(a.results.length>12)a.results.pop();
  log(`${medal?MEDAL_ICON[medal]:'🥊'} ${ev.name}: you ${medal?`win ${medal.toUpperCase()}`:`go out in the ${bouts[bouts.length-1].stage.toLowerCase()}`}${row.qual?' — QUALIFIED FOR THE OLYMPICS':''}.`,medal?'hot':'blue');
  A.pending={name:ev.name,tier:ev.tier,wk:S.week,rows:[row]};
  if(evts)evts.push(`${medal?MEDAL_ICON[medal]:'🥊'} ${ev.name}`);
}
function boxerAmTick(evts){
  const a=S.boxerAm;if(!isBoxer()||!a)return;
  if(S.week%52===a.bday){a.age++;if(a.age===18)log('🎂 You turn 18 — old enough to turn professional whenever you choose.','blue');}
  if(Math.random()<.35)a.trainPts++; // you grow up slowly in the amateurs
  ledger('Amateur stipend',amStipend(a));
  amEventsBetween(S.week,S.week).forEach(ev=>{if(a.entered.includes(ev.key)&&amEligible(a,ev)!=='injured')amBouts(a,ev,evts);});
  a.entered=a.entered.filter(k=>+k.split('-')[1]>S.week);
  if(a.age>=23&&!a.told){a.told=true;log(`You're ${a.age}. The pros won't wait forever — most amateurs turn over by now.`,'blue');}
  if(a.age>=25)turnBoxerPro(true);
}
// medals count for something: star power, and the fast-track to ranked opponents
function amPedigree(a){
  const has=(t,c)=>a.medals.some(m=>t.includes(m.tier)&&(!c||c.includes(m.medal)));
  return has(['olympics','world'])||has(['continental'])||has(['national'],['gold']);
}
function turnBoxerPro(auto){
  const a=S.boxerAm;if(!a)return;
  if(a.age<18){toast('You must be 18 to turn professional.','r');return;}
  const f=boxerPro({name:a.name,nick:a.nick,natCode:a.nat.code,d:a.dIdx,style:a.styleKey,stance:a.stance,age:a.age,bday:a.bday,power:a.power,speed:a.speed,chin:a.chin,pot:a.pot,star:Math.min(60,a.star+3),am:true});
  f.amRecord=`${a.amW}-${a.amL}`;f.medals=a.medals.slice();f.trainPts=a.trainPts;
  if(amPedigree(a))f.fastTrack=true;
  S.amSnap={w:a.amW,l:a.amL,medals:a.medals.map(m=>MEDAL_ICON[m.medal]).join(''),wk:S.week};
  S.boxerAm=null;
  const opp=S.rankings[f.dIdx].filter(x=>!x.myFighter&&!lockedIds().has(x.id)&&!x.bookedOnCard&&x.rating<f.rating).slice(-5);
  const o=opp.length?pick(opp):null;
  if(o)S.offers.push({fighter:f,opp:o,purse:Math.round(calcPurse(f.rank,f.dIdx,false)*.6*(1+f.starPower/40)),desc:`PRO DEBUT — ${DIVS[f.dIdx].name}`,wl:0,eligible:true,isTitle:false,fw:S.week+4,cw:4,exp:S.week+3,counter:false,debut:true});
  milestone('💼',`Turns professional at ${f.age} — amateur record ${f.amRecord}${S.amSnap.medals?' '+S.amSnap.medals:''}.`);
  log(`💼 ${f.name} turns professional${auto?' — at 25 it was now or never':''}. Amateur record ${f.amRecord}${S.amSnap.medals?' '+S.amSnap.medals:''}.${f.fastTrack?' A decorated amateur: promoters will put you in with ranked men early.':''} ${o?`Pro debut offered against ${o.name}.`:''}`,'hot');
  toast(`💼 You're a professional! ${o?'Your debut offer is waiting.':''}`,'t',5000);
  chkGoals();renderAll();
}
function amInbox(items){
  const a=S.boxerAm;if(!isBoxer()||!a)return;
  amEventsBetween(S.week+1,S.week+4).forEach(ev=>{if(!a.entered.includes(ev.key)&&!amEligible(a,ev))items.push({type:'wrn',icon:ev.tier==='olympics'?'🏅':'🥊',title:`${ev.name.toUpperCase()} — ${wkTxt(ev.wk).toUpperCase()}`,desc:`You're eligible${AM_FEE[ev.tier]?` · entry ${money(AM_FEE[ev.tier])}`:' · the national team pays'}.`,btns:[{l:'ENTER',c:'g',fn:()=>amEnter(ev.key)}]});});
  if(a.trainPts>=3)items.push({type:'inf',icon:'🏋️',title:`${a.trainPts} TRAINING POINTS TO SPEND`,desc:'Spend them on the Overview page.',act:null});
  if(a.age>=23)items.push({type:'wrn',icon:'💼',title:'TIME TO TURN PRO?',desc:`You're ${a.age}. At 25 you turn over whether you like it or not.`,btns:[{l:'💼 TURN PRO',c:'g',fn:()=>turnBoxerPro()}]});
}
function renderAmHome(el){
  const a=S.boxerAm,r=amR(a),cost=v=>v>=85?3:v>=70?2:1;
  document.getElementById('bcast-txt').textContent=`${wkLong(S.week)} — amateur`;
  const evs=amEventsBetween(S.week+1,S.week+40);
  const all=buildInbox(),items=all.filter(i=>i.btns);
  el.innerHTML=scenCardHTML()+(obCardHTML()||obNextHTML())+`<section class="hero-poster empty"><div class="hp-top"><span class="hp-bill">🥇 Amateur career</span><span class="hp-when">Age ${a.age} · ${DIVS[a.dIdx].name}</span></div>
      <div class="am-me">
        <div><div class="hp-name">${posterName(a)}</div><div class="hp-nat">${flag(a.nat.code,'lg')} ${a.nat.name} · ${STYLES[a.styleKey].name} · ${STANCES[a.stance||'O'].name}</div>
          <div class="hp-rec">Amateur record ${a.amW}-${a.amL} ${a.medals.map(m=>MEDAL_ICON[m.medal]).join('')}${a.olyQ&&a.olyQ>=getYear()?' · ✈ Olympic qualified':''}${a.injUntil>S.week?` · 🏥 injured to ${wkShort(a.injUntil)}`:''}</div></div>
        <div class="am-train"><div class="msec-title">TRAINING — ${a.trainPts}pt · rating ${r} · ceiling ~${a.pot}</div>
          ${['power','speed','chin'].map(k=>`<div class="trow"><div class="tlbl">${k.toUpperCase()} <b>${a[k]}</b></div><div class="tbg"><div class="tfill" style="width:${a[k]}%;background:${k==='power'?'#dd4400':k==='speed'?'#0088bb':'#8844cc'}"></div></div><button class="tbtn" data-amt="${k}" ${a.trainPts<cost(a[k])||r>=a.pot?'disabled':''}>+1</button></div>`).join('')}</div>
      </div>
      <div class="hp-acts">${a.age>=18?`<button class="btn g" id="am-pro">💼 Turn professional</button>`:`<span style="color:var(--dim)">You can turn pro at 18.</span>`}<span style="color:var(--dim);font-size:calc(12.5px * var(--fs,1))">Stipend ${money(amStipend(a))}/wk${amPedigree(a)?' · decorated amateur: you\'ll be fast-tracked as a pro':''} · medals so far bring ⭐${Math.min(60,a.star+3)} star power to the pros</span></div></section>
    <div class="home-grid"><section class="hcol"><h3 class="hh">Tournaments</h3>
      ${evs.map(ev=>{const why=amEligible({...a,age:a.age+(ev.wk-S.week>=52?1:0)},ev),inn=a.entered.includes(ev.key);
        return `<div class="kv"><span>${ev.tier==='olympics'?'🏅':'🥊'} ${ev.name} <span style="color:var(--dim)">${wkShort(ev.wk)}${AM_FEE[ev.tier]?' · '+money(AM_FEE[ev.tier]):''}</span></span><b>${inn?'<span class="pos">Entered</span>':why?`<span style="color:var(--dim)">${why}</span>`:`<button class="btn g" data-ame="${ev.key}" style="padding:1px 9px">Enter</button>`}</b></div>`;}).join('')||'<div class="ha-empty">No tournaments in the next few months.</div>'}
      ${items.length?`<h3 class="hh" style="margin-top:16px">This week</h3>${items.map(i=>homeAction(i,all.indexOf(i))).join('')}`:''}
    </section><section class="hcol"><h3 class="hh">Results</h3>
      ${a.results.length?a.results.map(x=>`<div class="kv"><span>${x.name} <span style="color:var(--dim)">${wkShort(x.wk)}</span></span><b>${x.medal?MEDAL_ICON[x.medal]+' '+x.medal:x.rec}</b></div>`).join(''):'<div class="ha-empty">No tournaments yet. Enter one to start your amateur record.</div>'}
      <h3 class="hh" style="margin-top:16px">Money</h3>
      <div class="kv"><span>Cash</span><b>${money(S.cash)}</b></div><div class="kv"><span>Stipend</span><b class="pos">+${money(amStipend(a))}/wk</b></div>
      <h3 class="hh" style="margin-top:16px">Latest</h3>${S.news.slice(0,4).map(n=>`<div class="hn ${n.type}">${n.msg}</div>`).join('')}
    </section></div>`;
  el.querySelectorAll('[data-amt]').forEach(b=>b.onclick=()=>{amSpend(b.dataset.amt);renderAll();});
  obWire(el);el.querySelectorAll('[data-ame]').forEach(b=>b.onclick=()=>{amEnter(b.dataset.ame);renderAll();});
  const p=document.getElementById('am-pro');if(p)p.onclick=()=>{if(confirm('Turn professional now? There\'s no going back to the amateurs.'))turnBoxerPro();};
  el.querySelectorAll('[data-hb]').forEach(b=>b.onclick=()=>{const[i,j]=b.dataset.hb.split(':').map(Number);all[i].btns[j].fn();renderAll();});
}
function amPanelHTML(){
  const a=S.boxerAm;
  return `<div class="fc"><div class="fc-top"><span class="fc-name">${nbf(a.nat)} ${a.name}</span><span class="fc-rank">AM</span></div>
    <div class="fc-nick">Age ${a.age} · ${DIVS[a.dIdx].abbr} · ${STANCES[a.stance||'O'].name}</div>
    <div class="fc-r2"><span class="fc-meta">Rating ${amR(a)}${a.trainPts?` · <span style="color:var(--blue)">${a.trainPts}pt</span>`:''}</span><span class="fc-rec">${a.amW}-${a.amL} ${a.medals.map(m=>MEDAL_ICON[m.medal]).join('')}</span></div>
    <div class="fc-st ${a.injUntil>S.week?'cl':'rd'}">${a.injUntil>S.week?'🏥 Injured':'🥇 Amateur'}</div></div>`;
}
