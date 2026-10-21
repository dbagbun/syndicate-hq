// ═══════════════════════════════════════════════
// BOXER MODE — you are the fighter: one career, debut to retirement.
// Your fighter is the only one in S.myF, S.cash is your own bank, and
// cutOf() is your share of every purse once the team has been paid.
// ═══════════════════════════════════════════════
const isBoxer=()=>S.mode==='boxer';
const meF=()=>isBoxer()&&S.myF[0]||null;
const BOXER_KEEP=.75;                       // manager and trainer take the rest
const BOXER_BASE=42,BOXER_POINTS=45,BOXER_CAP=75;
const BOXER_HIDE_TABS=new Set(['market','tv','academy']);
const BOXER_SKIP_EV=new Set(['HOT PROSPECT AVAILABLE','WAGE DISPUTE','LOCKER ROOM TENSION']);
const BOXER_SKIP_GOALS=new Set(['3f','7f','prom','coup','legend','acad','amgold','olygold','homegrown','tvdeal','bid','war','war3','tri3','vane1','heir','slayer']);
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
function seasonT(){return isBoxer()?BOXER_TARGETS:SEASON_TARGETS;}
function goalList(){return isBoxer()?GOALS.filter(g=>!BOXER_SKIP_GOALS.has(g.id)):GOALS;}
const navTabs=n=>n.tabs.filter(t=>!(isBoxer()&&BOXER_HIDE_TABS.has(t)));
// what the fighter himself keeps of money paid to him: in Boxer mode that's you
const fighterTake=f=>f&&f.boxer&&isBoxer()?cutOf(f):1-cutOf(f);

function startBoxer(spec){
  S.mode='boxer';
  const f=newF({mine:true,dIdx:spec.d});
  const nat=NATIONS.find(n=>n.code===spec.nat)||f.nat;
  Object.assign(f,{name:spec.name,nat,styleKey:spec.style,stance:spec.stance,age:20,wins:0,losses:0,draws:0,kos:0,hist:[],streak:0,
    power:BOXER_BASE+spec.pts.power,speed:BOXER_BASE+spec.pts.speed,chin:BOXER_BASE+spec.pts.chin,wage:0,boxer:true,starPower:3,morale:75,pot:null});
  f.trait=assignTrait(f);f.chin=Math.min(99,f.chin+(f.trait.chinBonus||0));
  f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;f.rH=[f.rating];
  f.pot=Math.min(96,f.rating+26+rnd(8)+(DIFFS[(pendingCareer&&pendingCareer.diff)||'pro']||DIFFS.pro).stat);
  f.nick=spec.nick||genNick(f);
  f.contract={fightsTotal:999,fightsRemaining:999,signedWeek:S.week,cut:BOXER_KEEP,wage:0,boxer:true};
  f.life={style:'modest',ent:0,fam:'single',adv:false,bank:0,lastEarn:0,broke:false};
  S.fighters.push(f);S.myF=[f];S.baseOH=0;S.boxerId=f.id;
  rebuildR();
  return f;
}
// a snapshot so the legacy page still knows who you were after you retire
function boxerSnap(f){S.boxerSnap={name:f.name,nick:f.nick||'',w:f.wins,l:f.losses,d:f.draws||0,peak:f.peakRating||f.rating,earn:Math.round(f.earnings||0)};}
function boxerRows(){
  const C=S.career,f=meF(),snap=f?{name:f.name,peak:f.peakRating||f.rating}:S.boxerSnap||{peak:0};
  const rows=[
    ['Wins',S.totalWins||0,3],['Knockouts',S.totalKOs||0,2],
    ['World titles won',C.titles,40],['Successful title defences',C.defences,10],
    ['Unification wins',S.unificationsWon||0,40],['Became undisputed champion',S.undisputedWon||0,100],
    ['Pay-per-view headliners',S.ppvHeadlined||0,12],['Grand Prix wins',S.gpWon||0,30],
    ['Weeks as pound-for-pound No.1',(S.p4p&&S.p4p.topWks)||0,2],['Peak rating',snap.peak||0,2],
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
  ['scout-btn','promote-btn'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display=b?'none':'';});
  const t=document.querySelector('.left .ptitle');if(t)t.textContent=b?'YOUR BOXER':'MY STABLE';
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
    <div class="su-l">Ability — <span id="bx-left">${BOXER_POINTS}</span> points to spend <span style="color:var(--dim)">(each starts at ${BOXER_BASE}, max ${BOXER_CAP})</span></div>
    <div class="bx-pts">${['power','speed','chin'].map(k=>`<div class="bx-pt"><span>${k.toUpperCase()}</span><button class="btn" data-bx="${k}:-5">−5</button><button class="btn" data-bx="${k}:-1">−</button><b id="bx-v-${k}">${BOXER_BASE+15}</b><button class="btn" data-bx="${k}:1">+</button><button class="btn" data-bx="${k}:5">+5</button></div>`).join('')}</div>
    <div class="snote" style="margin-top:6px">You start at 20 with no pro fights. Train between fights, pick your opponents, and fight every round yourself. Retire when you choose — your career ends when you do.</div>`;
}
function boxerSetupWire(box){
  const pts={power:15,speed:15,chin:15};
  const upd=()=>{const used=pts.power+pts.speed+pts.chin;box.querySelector('#bx-left').textContent=BOXER_POINTS-used;['power','speed','chin'].forEach(k=>box.querySelector('#bx-v-'+k).textContent=BOXER_BASE+pts[k]);};
  box.querySelectorAll('[data-bx]').forEach(b=>b.onclick=()=>{const[k,dv]=b.dataset.bx.split(':');const used=pts.power+pts.speed+pts.chin;
    let n=+dv;if(n>0)n=Math.min(n,BOXER_POINTS-used,BOXER_CAP-BOXER_BASE-pts[k]);else n=Math.max(n,-pts[k]);pts[k]+=n;upd();});
  upd();
  return()=>({name:box.querySelector('#bx-name').value.trim(),nick:box.querySelector('#bx-nick').value.trim(),nat:box.querySelector('#bx-nat').value,
    d:+box.querySelector('#bx-div').value,style:box.querySelector('#bx-style').value,stance:box.querySelector('#bx-stance').value,pts:{...pts}});
}
GUIDE.splice(1,0,['🥊 Game modes',`<b>Stable</b>: you run a gym — sign fighters, book their fights, promote shows. <b>Boxer</b>: you are the fighter. Create him (or her), spend your ability points, then live one career. You keep 75% of every purse (your manager and trainer take the rest) and pay your own way — your team and your lifestyle. Train between fights up to your potential, choose your offers, and fight every round: pick a game plan and a <b>pace</b> each round, and <b>clinch</b> to survive when you're hurt. Your career ends when you retire.`]);
