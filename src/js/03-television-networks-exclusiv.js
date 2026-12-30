// ═══════════════════════════════════════════════
// TELEVISION — networks, exclusive output deals, spot sales, ratings
// ═══════════════════════════════════════════════
const NETWORKS=[
  {id:'meridian',name:'Meridian TV',      type:'FREE-TO-AIR',reach:4200000,budget:.7, exposure:1.6, ppv:false,minRep:25,minRank:null,
   desc:'Free-to-air. The biggest audience and the smallest cheques — the network that makes stars.'},
  {id:'vanguard',name:'Vanguard Sports',  type:'PREMIUM CABLE',reach:1600000,budget:1.0,exposure:1.25,ppv:true,minRep:15,minRank:15,
   desc:'Premium cable. Solid fees, its own box office for pay-per-view. Only counts fights with a top-15 fighter.'},
  {id:'strike',  name:'StrikeStream',     type:'STREAMING',reach:2400000,budget:1.45,exposure:1.1, ppv:false,minRep:20,minRank:null,
   desc:'The streaming giant. Pays the most and wants volume — but never does pay-per-view. Big fights earn a tentpole fee instead.'},
  {id:'pulse',   name:'Pulse+',           type:'STREAMING',reach:900000, budget:1.15,exposure:.95,ppv:false,minRep:5, minRank:null,
   desc:'A hungry upstart streamer. Takes on smaller gyms and pays above its weight.'},
  {id:'crown',   name:'Crown Box Office', type:'PPV SPECIALIST',reach:1100000,budget:.9,exposure:1.15,ppv:true,minRep:40,minRank:10,
   desc:'The pay-per-view house. Only counts fights with a top-10 fighter — and its marketing lifts every PPV by 25%.'},
];
const netById=id=>NETWORKS.find(n=>n.id===id);
const fmtV=v=>v>=1e6?(v/1e6).toFixed(v>=1e7?0:2).replace(/\.?0+$/,'')+'M':Math.round(v/1000)+'K';

function initTV(){
  if(!S.tv||typeof S.tv!=='object')S.tv={};
  const t=S.tv;
  t.deal=t.deal||null;t.offers=t.offers||[];t.hist=t.hist||[];t.rel=t.rel||{};t.shopCd=t.shopCd||0;t.best=t.best||0;t.deals=t.deals||0;
  NETWORKS.forEach(n=>{if(t.rel[n.id]==null)t.rel[n.id]=50;});
  if(!t.iron)t.iron=pick(['vanguard','strike','meridian']);
}
function netStatus(n){
  const t=S.tv;
  if(t.deal&&t.deal.net===n.id)return{k:'mine',l:'YOUR BROADCAST PARTNER'};
  if(t.iron===n.id)return{k:'iron',l:'EXCLUSIVE WITH IRON SYNDICATE'};
  if(S.story&&S.story.krossNet===n.id&&!(t.deal&&t.deal.net===n.id))return{k:'iron',l:'EXCLUSIVE WITH KROSS PROMOTIONS'};
  if(S.rep<n.minRep)return{k:'rep',l:`NEEDS REP ${n.minRep}`};
  return{k:'open',l:'OPEN TO TALKS'};
}

// How much a single fight is worth to television
function tvValue(fight,ctx){
  ctx=ctx||titleContext(fight.fa,fight.fb,fight);
  return 1000+((fight.fa.starPower||0)+(fight.fb.starPower||0))*40+S.rep*30+(ctx.title?5000:0)+(ctx.unif?6000:0)+((DIVS[fight.fa.dIdx].prestige||1)*800);
}
// Who shows a fight, what they pay, and whether it counts toward the deal
function fightTV(fight,ctx){
  ctx=ctx||titleContext(fight.fa,fight.fb,fight);
  if(fight.promoter&&fight.promoter!=='player'&&fight.promoter!=='Negotiated deal')
    return{kind:'none',label:`${fight.promoter}'s broadcast`,fee:0,reach:0,exposure:1,counts:false};
  const deal=S.tv&&S.tv.deal;
  const ppvCal=ppvScore(fight.fa,fight.fb,ctx)>=PPV_MIN;
  if(deal){
    const n=netById(deal.net);
    const qual=!n.minRank||Math.min(fight.fa.rank,fight.fb.rank)<=n.minRank;
    let fee=Math.round(deal.fee*(ctx.title?1.5:1)*(qual?1:.5));
    const tentpole=ppvCal&&!n.ppv;
    if(tentpole)fee=Math.round(deal.fee*2);
    return{kind:'deal',net:n,label:n.name,fee,reach:n.reach,exposure:n.exposure,counts:qual,tentpole,blockPPV:!n.ppv,ppvMult:n.id==='crown'?1.25:1};
  }
  const pool=NETWORKS.filter(n=>S.rep>=n.minRep&&S.tv.iron!==n.id);
  if(!pool.length)return{kind:'spot',label:'Regional sports channel',fee:Math.round(tvValue(fight,ctx)*.12/100)*100,reach:250000,exposure:.8,counts:false};
  let n=fight.spotNet&&pool.find(x=>x.id===fight.spotNet);
  if(!n){n=pool.slice().sort((a,b)=>b.budget-a.budget)[Math.min(pool.length-1,rnd(2))];fight.spotNet=n.id;}
  return{kind:'spot',net:n,label:n.name,fee:Math.round(tvValue(fight,ctx)*.28*Math.min(1,n.budget)/100)*100,reach:Math.round(n.reach*.5),exposure:(n.exposure+1)/2,counts:false,blockPPV:false,ppvMult:1};
}
function tvViewers(tv,fight,ctx,result){
  if(!tv.reach)return 0;
  const sA=fight.fa.starPower||0,sB=fight.fb.starPower||0;
  const interest=Math.min(1.5,(sA+sB)/200+(ctx.title?.3:0)+(ctx.unif?.4:0)+(ctx.undisputed?.3:0)+(fight.isRematch?.15:0)+(fight.tvReq?.1:0));
  let exc=1;
  if(result){const m=result.method;exc=m==='KO'?1.15:m==='TKO'?1.1:/Split/.test(m)?1.05:/Unanimous/.test(m)?.95:1;exc+=Math.min(.2,((result.kdA||0)+(result.kdB||0))*.05);}
  return Math.round(tv.reach*(.15+interest*.6)*exc*(1+((fight.fw&&fight.fw.hype)||0)/200)*(.9+Math.random()*.2)/1000)*1000;
}
function tvChip(fight){
  const tv=fightTV(fight);
  if(tv.kind==='none')return '';
  return `<span class="chip tv">📺 ${tv.kind==='deal'?'LIVE ON '+tv.label.toUpperCase():'SPOT SALE · '+tv.label.toUpperCase()} · ${money(tv.fee)}${tv.tentpole?' TENTPOLE':''}${tv.kind==='deal'&&!tv.counts?' · DOESN\'T COUNT':''}</span>`+(fight.tvReq?`<span class="chip tv">NETWORK REQUEST +${money(fight.tvReq.bonus)}</span>`:'');
}

// Recorded after a fight: ratings, relationship, exposure, deal delivery
function recordBroadcast(fight,st,myF){
  const tv=st.tv;if(!tv||tv.kind==='none'||!st.viewers)return;
  const t=S.tv,v=st.viewers;
  t.hist.unshift({wk:S.week,net:tv.label,f:`${fight.fa.name.split(' ').pop()} v ${fight.fb.name.split(' ').pop()}`,v,kind:tv.kind});
  if(t.hist.length>30)t.hist.pop();
  if(v>t.best)t.best=v;
  boostStar(myF,Math.max(0,(tv.exposure-1)*8));
  if(v>=2000000)gainRep(2);
  if(tv.kind==='deal'){
    const d=t.deal;
    if(tv.counts)d.delivered++;
    const r=v/d.target;
    t.rel[d.net]=Math.max(0,Math.min(100,t.rel[d.net]+Math.max(-6,Math.min(8,(r-1)*12))+(fight.tvReq?4:0)));
  } else if(tv.net)t.rel[tv.net.id]=Math.min(100,t.rel[tv.net.id]+1);
  log(`📺 ${fight.fa.name} vs ${fight.fb.name} drew ${fmtV(v)} viewers on ${tv.label}.`,v>=1500000?'hot':'blue');
}

// Deal offers from the networks
function tvOfferFor(n,renewal){
  const top=S.myF.slice().sort((a,b)=>(b.starPower||0)-(a.starPower||0)).slice(0,3);
  const avgStar=top.length?top.reduce((t,f)=>t+(f.starPower||0),0)/top.length:0;
  const ranked=S.myF.filter(f=>f.rank<=15).length;
  const rel=S.tv.rel[n.id];
  const base=(300+S.rep*14+avgStar*11+ranked*110+myBeltCount()*220)*n.budget*(.85+rel/333)*(renewal?1.1:1);
  const fee=Math.max(1500,Math.round(base/500)*500);
  const fights=n.type==='STREAMING'?6+rnd(3):4+rnd(3);
  return{net:n.id,fee,fights,weeks:fights*8+rnd(10),bonus:Math.round(fee*(n.type==='STREAMING'?1.5:.8)/500)*500,
    target:Math.round(n.reach*.32/10000)*10000,ratingsBonus:Math.round(fee*.25/100)*100,penalty:Math.round(fee*.6/100)*100,
    exp:S.week+3,renewal:!!renewal,pushed:false};
}
function openTalks(){
  const t=S.tv;
  if(t.deal){toast('You already have an exclusive deal.','r');return;}
  if(S.week<t.shopCd){toast(`The networks won't take another meeting until ${wkTxt(t.shopCd)}.`,'r');return;}
  t.shopCd=S.week+8;t.offers=t.offers.filter(o=>o.renewal&&o.exp>=S.week);
  const res=[];
  NETWORKS.forEach(n=>{
    const st=netStatus(n);if(st.k!=='open'||t.offers.some(o=>o.net===n.id))return;
    if(Math.random()<.2+t.rel[n.id]/200)t.offers.push(tvOfferFor(n));else res.push(n.name);
  });
  log(`📺 You open talks with the networks — ${t.offers.length} offer${t.offers.length!==1?'s':''} on the table${res.length?` (${res.join(', ')} passed)`:''}.`,'blue');
  renderAll();
}
function acceptTV(o){
  const n=netById(o.net),t=S.tv;
  t.deal={net:o.net,fee:o.fee,fights:o.fights,delivered:0,start:S.week,end:S.week+o.weeks,target:o.target,ratingsBonus:o.ratingsBonus,penalty:o.penalty,bonus:o.bonus};
  t.offers=[];t.deals++;
  if(o.bonus)ledger(`TV signing bonus — ${n.name}`,o.bonus);
  t.rel[o.net]=Math.min(100,t.rel[o.net]+5);
  gainRep(n.id==='meridian'||n.id==='crown'?5:3);
  log(`📺 EXCLUSIVE: Syndicate HQ signs a ${o.fights}-fight output deal with ${n.name} — ${money(o.fee)} a fight, ${money(o.bonus)} up front. Deal runs to ${wkTxt(t.deal.end)}.`,'hot');
  toast(`📺 ${n.name} deal signed — ${o.fights} fights`,'t',5000);
  chkGoals();renderAll();
}
function pushTV(o){
  const n=netById(o.net);
  if(o.pushed){toast(`${n.name} has made its final offer.`,'r');return;}
  if(Math.random()<.45-S.tv.rel[o.net]/400){S.tv.offers=S.tv.offers.filter(x=>x!==o);S.tv.rel[o.net]=Math.max(0,S.tv.rel[o.net]-6);log(`📺 ${n.name} walks away from the table.`,'red');toast(`${n.name} walked away`,'r');}
  else{o.fee=Math.round(o.fee*1.12/500)*500;o.bonus=Math.round(o.bonus*1.15/500)*500;o.ratingsBonus=Math.round(o.fee*.3/100)*100;o.penalty=Math.round(o.fee*.6/100)*100;o.pushed=true;toast(`📺 ${n.name} improves its offer — final terms`,'g');}
  renderAll();
}
function buyoutTV(){
  const d=S.tv.deal;if(!d)return;const n=netById(d.net);
  const cost=d.penalty*Math.max(0,d.fights-d.delivered);
  if(S.cash<cost){toast(`Buying out costs ${money(cost)}.`,'r');return;}
  if(!confirm(`Buy out of the ${n.name} deal for ${money(cost)}?`))return;
  if(cost)ledger(`TV buyout — ${n.name}`,-cost);
  S.tv.rel[d.net]=Math.max(0,S.tv.rel[d.net]-25);S.tv.deal=null;
  log(`📺 Syndicate HQ buys its way out of the ${n.name} deal (${money(cost)}).`,'red');renderAll();
}
function tvTick(evts){
  if(isBoxer()||isPromo())return;
  initTV();const t=S.tv,d=t.deal;
  t.offers=t.offers.filter(o=>o.exp>=S.week);
  if(d&&S.week>=d.end){
    const n=netById(d.net),short=Math.max(0,d.fights-d.delivered);
    if(short){const pen=d.penalty*short;ledger(`TV shortfall — ${n.name} (${short} fight${short>1?'s':''})`,-pen);t.rel[d.net]=Math.max(0,t.rel[d.net]-12*short);
      log(`📺 Your ${n.name} deal ends ${short} fight${short>1?'s':''} short — ${money(pen)} clawed back.`,'red');}
    else{t.rel[d.net]=Math.min(100,t.rel[d.net]+10);log(`📺 Deal delivered in full — ${n.name} is happy.`,'green');}
    t.deal=null;
    if(t.rel[d.net]>=45){t.offers.push(tvOfferFor(n,true));log(`📺 ${n.name} wants to renew — new terms in your TV tab.`,'blue');toast(`📺 ${n.name} offers a renewal`,'b',5000);}
    if(evts)evts.push(`📺 ${n.name} deal ended`);
  }
  // Networks come knocking when you're a free agent on TV
  if(!t.deal&&!t.offers.length&&S.week%6===0&&Math.random()<.35){
    const ns=NETWORKS.filter(n=>netStatus(n).k==='open');
    if(ns.length){const n=pick(ns);t.offers.push(tvOfferFor(n));log(`📺 ${n.name} approaches you about an exclusive deal.`,'blue');toast(`📺 ${n.name} wants to talk`,'b',4000);if(evts)evts.push(`📺 ${n.name} approach`);}
  }
  // Iron Syndicate's network deal rolls over every year
  if(S.week%52===26){
    const opts=NETWORKS.filter(n=>n.id!=='pulse'&&!(t.deal&&t.deal.net===n.id));
    const nn=pick(opts);if(nn.id!==t.iron){t.iron=nn.id;log(`📺 Iron Syndicate moves its fights to ${nn.name} on an exclusive deal.`,'red');}
  }
}

// ── TV tab
function renderTV(el){
  initTV();const t=S.tv,d=t.deal;
  document.getElementById('bcast-txt').textContent=`BROADCAST DEALS & RATINGS — ${wkTxt(S.week).toUpperCase()}`;
  let h=`<div class="snote">Television pays for boxing. Sign an exclusive output deal for steady fees — but you must deliver the fights. Without a deal, each fight is sold on its own for less. Ratings build stars, and networks remember who delivers.</div>`;
  if(d){
    const n=netById(d.net),left=Math.max(0,d.end-S.week),owed=Math.max(0,d.fights-d.delivered),pctD=Math.round(d.delivered/d.fights*100);
    h+=`<div class="tv-deal"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
      <div><div class="tv-name">${n.name}</div><div class="tv-type">${n.type} · EXCLUSIVE OUTPUT DEAL</div></div>
      <div style="text-align:right"><div class="deal-lbl">PER FIGHT</div><div class="deal-big">${money(d.fee)}</div></div></div>
      <div class="tv-terms">
        <div><span>Delivered</span><b>${d.delivered}/${d.fights}</b></div>
        <div><span>Weeks left</span><b style="color:${owed&&left<owed*7?'var(--red)':''}">${left}</b></div>
        <div><span>Ratings target</span><b>${fmtV(d.target)}</b></div>
        <div><span>Ratings bonus</span><b>${money(d.ratingsBonus)}</b></div>
        <div><span>Shortfall penalty</span><b style="color:var(--red)">${money(d.penalty)}/fight</b></div>
        <div><span>Title fights</span><b>×1.5 fee</b></div>
      </div>
      <div class="deal-meter"><div class="deal-meter-fill" style="width:${pctD}%;background:var(--gold)"></div></div>
      <div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">${n.minRank?`Only fights with a top-${n.minRank} fighter count (others air for half the fee). `:''}${n.ppv?(n.id==='crown'?'Pay-per-view through Crown: buys +25%.':'Pay-per-view allowed through their box office.'):'No pay-per-view: PPV-calibre fights earn a tentpole fee (2× the fight fee) instead.'}${owed&&left<owed*7?` <b style="color:var(--red)">You owe ${owed} fight${owed>1?'s':''} in ${left} weeks.</b>`:''}</div>
      <div style="margin-top:8px"><button class="btn r" id="tv-buyout">BUY OUT (${money(d.penalty*owed)})</button></div></div>`;
  } else {
    h+=`<div class="tv-deal" style="border-style:dashed"><div class="tv-name" style="color:var(--dim)">NO BROADCAST DEAL</div>
      <div style="font-size:calc(13.5px * var(--fs,1));color:var(--dim);margin:4px 0 8px">Your fights are sold one at a time on the spot market — about half what a deal pays, with smaller audiences.</div>
      <button class="btn g" id="tv-talks" ${S.week<t.shopCd?'disabled':''}>📺 OPEN TALKS WITH THE NETWORKS${S.week<t.shopCd?` (${wkTxt(t.shopCd)})`:''}</button></div>`;
  }
  if(t.offers.length){
    h+=`<div class="ptitle" style="margin:12px 0 6px">OFFERS ON THE TABLE</div>`+t.offers.map((o,i)=>{const n=netById(o.net);return `<div class="offer tof">
      <div class="of-icon">📺</div><div class="of-text"><strong>${o.renewal?'RENEWAL — ':''}${n.name}</strong> <span class="chip">${n.type}</span><br/>
      <b>${o.fights} fights</b> over ${o.weeks} weeks · <b style="color:var(--green)">${money(o.fee)}</b> per fight · <b style="color:var(--green)">${money(o.bonus)}</b> signing bonus<br/>
      Ratings bonus ${money(o.ratingsBonus)} over ${fmtV(o.target)} viewers · shortfall penalty ${money(o.penalty)}/fight<br/>
      <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${n.desc}</span><br/><span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">Offer stands until ${wkTxt(o.exp)}${o.pushed?' · FINAL OFFER':''}</span></div>
      <div class="of-acts"><button class="btn g" data-tvo="acc:${i}" ${d?'disabled':''}>SIGN</button><button class="btn o" data-tvo="push:${i}" ${o.pushed||d?'disabled':''}>PUSH FOR MORE</button><button class="btn r" data-tvo="dec:${i}">DECLINE</button></div></div>`;}).join('');
  }
  h+=`<div class="ptitle" style="margin:12px 0 6px">THE NETWORKS</div><div class="belt-grid">`+NETWORKS.map(n=>{const st=netStatus(n),rel=Math.round(t.rel[n.id]);
    return `<div class="belt-card ${st.k==='mine'?'mine':''}" style="cursor:default">
      <div class="belt-org" style="font-size:calc(15px * var(--fs,1))">${n.name}</div>
      <div class="belt-meta">${n.type} · reach ${fmtV(n.reach)} · ${n.ppv?'PPV ✓':'no PPV'} · exposure ${n.exposure>=1.4?'★★★':n.exposure>=1.15?'★★':'★'}</div>
      <div class="car-row" style="font-size:calc(13px * var(--fs,1));border:0"><span>Relationship</span><span class="wear-bg"><span class="wear-fill" style="width:${rel}%;background:${rel>=65?'var(--green)':rel>=40?'var(--gold)':'var(--red)'}"></span></span><b>${rel}</b></div>
      <div class="belt-status ${st.k==='mine'?'me':''}" style="${st.k==='iron'?'color:var(--red)':''}">${st.l}</div></div>`;}).join('')+`</div>`;
  h+=`<div class="ptitle" style="margin:12px 0 6px">RATINGS — RECENT BROADCASTS${t.best?` · BEST ${fmtV(t.best)}`:''}</div>`;
  if(t.hist.length){const mx=Math.max(...t.hist.slice(0,12).map(x=>x.v),1);
    h+=t.hist.slice(0,12).map(x=>`<div class="tv-bar"><span class="tv-bl">${wkShort(x.wk)} · ${x.f}</span><span class="tv-bt"><span style="width:${Math.max(2,x.v/mx*100)}%;background:${x.kind==='deal'?'var(--gold)':'var(--blue)'}"></span></span><b>${fmtV(x.v)}</b><span class="tv-bn">${x.net}</span></div>`).join('');}
  else h+=`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">No broadcasts yet.</div>`;
  el.innerHTML=h;
  document.getElementById('tv-talks')&&(document.getElementById('tv-talks').onclick=openTalks);
  document.getElementById('tv-buyout')&&(document.getElementById('tv-buyout').onclick=buyoutTV);
  el.querySelectorAll('[data-tvo]').forEach(b=>{b.onclick=()=>{const[a,i]=b.dataset.tvo.split(':');const o=t.offers[+i];if(!o)return;
    if(a==='acc')acceptTV(o);else if(a==='push')pushTV(o);else{t.offers=t.offers.filter(x=>x!==o);renderAll();}};});
}
function tvLetDown(){if(S.tv&&S.tv.deal)S.tv.rel[S.tv.deal.net]=Math.max(0,S.tv.rel[S.tv.deal.net]-3);}

// ═══════════════════════════════════════════════
// AMATEUR ACADEMY & PROSPECT PIPELINE — trials, development, the amateur
// calendar up to the Olympics, turning pro, and prospects in the pro ranks
// ═══════════════════════════════════════════════
const ACAD=[
  {name:'No academy',cap:0,upkeep:0,dev:0,potLo:0,potHi:0,fuzz:0,cost:0,rep:0},
  {name:'Community Boxing Program',cap:4,upkeep:400,dev:.35,potLo:55,potHi:80,fuzz:12,cost:15000,rep:0},
  {name:'Regional Academy',cap:6,upkeep:900,dev:.5,potLo:60,potHi:88,fuzz:8,cost:40000,rep:20},
  {name:'Elite Performance Centre',cap:9,upkeep:1800,dev:.65,potLo:65,potHi:95,fuzz:4,cost:100000,rep:40},
];
const AM_TIERS={
  regional:   {name:'Regional Championships',   fee:300, size:8, lo:34,hi:50,med:[2,1,1]},
  national:   {name:'National Championships',   fee:800, size:16,lo:42,hi:58,med:[6,3,2]},
  continental:{name:'Continental Championships',fee:2000,size:16,lo:50,hi:64,med:[10,6,4], req:'a National medal'},
  world:      {name:'World Championships',      fee:4000,size:32,lo:55,hi:70,med:[18,10,7],req:'a National gold or a Continental medal'},
  olyq:       {name:'Olympic Qualifier',        fee:3000,size:16,lo:55,hi:70,med:[4,3,3],  req:'a Continental or World medal'},
  olympics:   {name:'OLYMPIC GAMES',            fee:0,   size:16,lo:60,hi:74,med:[30,18,12],req:'Olympic qualification'},
};
const MEDAL_ICON={gold:'🥇',silver:'🥈',bronze:'🥉'};
function academyUpkeep(){return S.academy?ACAD[S.academy.level].upkeep:0;}
function initAcademy(){
  if(!S.academy||typeof S.academy!=='object')S.academy={};
  const a=S.academy;
  if(a.level==null)a.level=0;
  ['squad','trials','entries','calls','results','awards','alumni'].forEach(k=>{if(k==='entries'){if(!a.entries||Array.isArray(a.entries))a.entries={};}else if(!Array.isArray(a[k]))a[k]=[];});
  a.seq=a.seq||0;a.trialCd=a.trialCd||0;a.graduates=a.graduates||0;a.medalCount=a.medalCount||{gold:0,silver:0,bronze:0};a.oly=a.oly||0;a.golds=a.golds||0;
}
const amR=a=>Math.round((a.power+a.speed+a.chin)/3);
function amPotEst(a){const fz=ACAD[Math.max(1,S.academy.level)].fuzz;return[Math.max(a.rating||amR(a),a.potEst-fz),Math.min(99,a.potEst+fz)];}
function potStars(p){return Math.max(1,Math.min(5,Math.round((p-50)/9)));}

function newAmateur(){
  const L=ACAD[Math.max(1,S.academy.level)];
  const _ad=rnd(DIVS.length);
  const _an=rn(),a={id:100000+(++S.academy.seq),name:fighterName(_an.code,isW(_ad)),nat:_an,styleKey:SK[rnd(SK.length)],age:17+rnd(3),dIdx:_ad,
    power:28+rnd(24),speed:28+rnd(24),chin:28+rnd(24),bday:rnd(52),amW:0,amL:0,medals:[],star:0,joined:null,injUntil:0,
    traitId:Math.random()<.4?'prospect':TRAIT_KEYS[rnd(TRAIT_KEYS.length)]};
  a.rating=amR(a);
  a.pot=Math.max(a.rating+12,Math.min(96,L.potLo+rnd(L.potHi-L.potLo+1)));
  a.potEst=Math.max(a.rating+4,Math.min(99,a.pot+rnd(2*L.fuzz+1)-L.fuzz));
  a.nick=genNick(a);
  return a;
}
function holdTrials(free){
  const A=S.academy;if(!A.level)return;
  if(!free){if(S.week<A.trialCd){toast(`Next open trials available ${wkTxt(A.trialCd)}.`,'r');return;}if(S.cash<1500){toast('Trials cost $1,500.','r');return;}ledger('Academy open trials',-1500);A.trialCd=S.week+6;}
  A.trials=[newAmateur(),newAmateur(),newAmateur()].map(t=>({...t,exp:S.week+3}));
  log(`🥊 ${A.trials.length} young amateurs at your ${ACAD[A.level].name} trials — scout reports in the Academy tab.`,'blue');
  if(!free)renderAll();
}
function takeTrialist(i){
  const A=S.academy,t=A.trials[i];if(!t)return;
  if(A.squad.length>=ACAD[A.level].cap){toast(`The academy is full (${ACAD[A.level].cap}). Upgrade it or turn someone pro.`,'r',4000);return;}
  delete t.exp;t.joined=S.week;A.squad.push(t);A.trials.splice(i,1);
  log(`🥊 ${t.name} (${t.age}, ${DIVS[t.dIdx].name}) joins the academy.`,'green');renderAll();
}
function upgradeAcademy(){
  const A=S.academy,n=ACAD[A.level+1];if(!n)return;
  if(S.rep<n.rep){toast(`Needs Rep ${n.rep}.`,'r');return;}
  if(S.cash<n.cost){toast(`Needs ${money(n.cost)}.`,'r');return;}
  if(!confirm(`${A.level?'Upgrade to':'Open'} ${n.name} for ${money(n.cost)}? Upkeep ${money(n.upkeep)}/wk.`))return;
  ledger(`Academy: ${n.name}`,-n.cost);A.level++;gainRep(A.level*2);
  log(`🏫 Syndicate HQ ${A.level===1?'opens':'upgrades to'} a ${n.name} — room for ${n.cap} amateurs.`,'hot');
  if(A.level===1)holdTrials(true);
  chkGoals();renderAll();
}

// ── The amateur calendar
function amEventsBetween(from,to){
  const out=[];
  for(let wk=Math.max(1,from);wk<=to;wk++){
    const yw=((wk-1)%52)+1,yr=Math.ceil(wk/52);
    const add=t=>out.push({key:t+'-'+wk,tier:t,wk,yr,...AM_TIERS[t]});
    if([4,20,36,48].includes(yw))add('regional');
    if([10,30].includes(yw))add('national');
    if(yw===16)add('continental');
    if(yr%2===1&&yw===40)add('world');
    if(yr%4===0&&yw===22)add('olyq');
    if(yr%4===0&&yw===32)add('olympics');
  }
  return out;
}
function amEligible(a,ev){
  if(a.age<17)return 'too young';
  if(a.injUntil>ev.wk)return 'injured';
  const m=a.medals,has=(tiers,col)=>m.some(x=>tiers.includes(x.tier)&&(!col||col.includes(x.medal)));
  if(ev.tier==='continental'&&!has(['national','continental','world','olympics']))return 'needs a National medal';
  if(ev.tier==='world'&&!(has(['national'],['gold'])||has(['continental','world','olympics'])))return 'needs National gold or a Continental medal';
  if(ev.tier==='olyq'&&!has(['continental','world','olympics']))return 'needs a Continental or World medal';
  if(ev.tier==='olympics'&&a.olyQ!==ev.yr)return 'not qualified';
  return null;
}
function enterAm(key,id){
  const A=S.academy,ev=amEventsBetween(S.week,S.week+60).find(e=>e.key===key),a=A.squad.find(x=>x.id===id);if(!ev||!a)return;
  const why=amEligible(a,ev);if(why){toast(`${a.name}: ${why}.`,'r');return;}
  A.entries[key]=A.entries[key]||[];if(A.entries[key].includes(id))return;
  if(S.cash<ev.fee){toast(`Entry costs ${money(ev.fee)}.`,'r');return;}
  if(ev.fee)ledger(`${ev.name} entry — ${a.name}`,-ev.fee);
  A.entries[key].push(id);renderAll();
}
const AM_SCORE=['3-0','3-0','2-1','2-1','RSC'];
function runTournament(ev){
  const A=S.academy,ids=A.entries[ev.key]||[];delete A.entries[ev.key];
  const rounds=Math.round(Math.log2(ev.size)),names=r=>['Final','Semi-final','Quarter-final','Last 16','Last 32'][r]||'Round';
  const report={name:ev.name,tier:ev.tier,wk:S.week,rows:[]};
  ids.forEach(id=>{
    const a=A.squad.find(x=>x.id===id);if(!a||amEligible(a,ev)==='injured')return;
    const bouts=[];let won=0;
    for(let r=0;r<rounds;r++){
      const stage=rounds-1-r,oppR=ev.lo+(ev.hi-ev.lo)*(r/rounds)*.6+Math.random()*(ev.hi-ev.lo)*.5;
      const p=1/(1+Math.exp(-(amR(a)+(a.medals.length?1:0)-oppR)/5));
      const w=Math.random()<p,on=rn(),sc=pick(AM_SCORE);
      bouts.push({stage:names(stage),opp:fighterName(on.code,isW(a.dIdx)),nat:on.code,w,sc:sc==='RSC'?`RSC R${1+rnd(3)}`:(w?sc:sc.split('-').reverse().join('-'))});
      if(Math.random()<.5){const k=pick(['power','speed','chin']);a[k]=Math.min(99,a[k]+1);}
      if(Math.random()<.03)a.injUntil=S.week+3+rnd(4);
      if(w){won++;a.amW++;}else{a.amL++;break;}
    }
    a.rating=amR(a);
    const medal=won===rounds?'gold':won===rounds-1?'silver':won===rounds-2&&rounds>=3?'bronze':null;
    if(medal){
      a.medals.push({tier:ev.tier,medal,yr:ev.yr,wk:S.week});
      a.star+=ev.med[['gold','silver','bronze'].indexOf(medal)];
      A.medalCount[medal]++;
      if(ev.tier==='olyq')a.olyQ=ev.yr;
      if(ev.tier==='olympics'){A.oly++;if(medal==='gold')A.olyGold=(A.olyGold||0)+1;gainRep(medal==='gold'?12:6);}
      if(medal==='gold'&&['national','continental','world','olympics'].includes(ev.tier))A.golds++;
      if(['world','olympics'].includes(ev.tier)&&medal)gainRep(medal==='gold'?6:3);
    }
    report.rows.push({id:a.id,name:a.name,div:DIVS[a.dIdx].abbr,bouts,medal,qual:ev.tier==='olyq'&&!!medal});
    log(`${medal?MEDAL_ICON[medal]:'🥊'} ${ev.name}: ${a.name} ${medal?`wins ${medal.toUpperCase()}`:`goes out in the ${bouts[bouts.length-1].stage.toLowerCase()}`}${ev.tier==='olyq'&&medal?' — QUALIFIED FOR THE OLYMPICS':''}.`,medal?'hot':'blue');
  });
  if(report.rows.length){A.results.unshift(report);if(A.results.length>12)A.results.pop();A.pending=report;}
  return report;
}
function showAmResults(rep){
  rep=rep||S.academy.pending;if(!rep)return;S.academy.pending=null;
  document.getElementById('am-title').textContent=`${rep.tier==='olympics'?'🏅 ':'🥊 '}${rep.name.toUpperCase()} — RESULTS`;
  document.getElementById('am-body').innerHTML=rep.rows.map(r=>`<div class="am-res">
    <div style="display:flex;justify-content:space-between;align-items:center"><b>${r.name} <span style="color:var(--dim);font-weight:400">${r.div}</span></b><span style="font-size:20px">${r.medal?MEDAL_ICON[r.medal]:''}</span></div>
    ${r.bouts.map(b=>`<div class="am-bout ${b.w?'w':'l'}"><span>${b.stage}</span><span>${b.w?'def.':'lost to'} ${b.nat} ${b.opp}</span><b>${b.sc}</b></div>`).join('')}
    ${r.qual?'<div style="color:var(--gold);font-size:calc(13px * var(--fs,1));margin-top:3px">✈ QUALIFIED FOR THE OLYMPIC GAMES</div>':''}</div>`).join('')+
    `<button class="btn g" id="am-close" style="width:100%;padding:8px;margin-top:6px">CONTINUE</button>`;
  document.getElementById('am-bg').classList.add('on');
  document.getElementById('am-close').onclick=()=>{document.getElementById('am-bg').classList.remove('on');chkGoals();renderAll();};
}

// ── Turning pro
function turnPro(id,quiet){
  const A=S.academy,a=A.squad.find(x=>x.id===id);if(!a)return;
  if(a.age<18){toast(`${a.name} must be 18 to turn pro.`,'r');return;}
  if(S.myF.length>=8){toast('Your pro stable is full — 8 fighters max.','r',4000);return;}
  const f=newF({dIdx:a.dIdx,mine:true});
  Object.assign(f,{name:a.name,nat:NATIONS.find(n=>n.code===a.nat.code)||a.nat,styleKey:a.styleKey,age:a.age,bday:a.bday,power:a.power,speed:a.speed,chin:a.chin,
    wins:0,losses:0,pot:a.pot,trait:TRAITS[a.traitId]||f.trait,homegrown:true,amRecord:`${a.amW}-${a.amL}`,medals:a.medals.slice(),stable:'Syndicate HQ',myFighter:true,morale:82,wear:0,earnings:0,hist:[],streak:0});
  f.rating=amR(f);f.peakRating=f.rating;f.rH=[f.rating];f.nick=a.nick||genNick(f);f.starPower=Math.min(70,a.star+3);
  f.wage=150+Math.round(f.starPower*5);
  S.fighters.push(f);S.myF.push(f);rebuildR();
  f.contract={fightsTotal:5,fightsRemaining:5,signedWeek:S.week,cut:.3,bonus:0,wage:f.wage,fairCut:fighterAsk(f,'resign').maxCut,expiredWeek:null};
  A.squad=A.squad.filter(x=>x!==a);A.calls=A.calls.filter(c=>c.id!==a.id);A.graduates++;
  Object.keys(A.entries).forEach(k=>A.entries[k]=A.entries[k].filter(x=>x!==a.id));
  A.alumni.unshift({name:a.name,id:f.id,wk:S.week,am:`${a.amW}-${a.amL}`,medals:a.medals.map(m=>MEDAL_ICON[m.medal]).join('')});
  const opp=S.rankings[f.dIdx].filter(x=>!x.myFighter&&!lockedIds().has(x.id)&&!x.bookedOnCard&&x.rating<f.rating).slice(-5);
  const o=opp.length?pick(opp):null;
  if(o)S.offers.push({fighter:f,opp:o,purse:Math.round(calcPurse(f.rank,f.dIdx,false)*.6*(1+f.starPower/40)),desc:`PRO DEBUT — ${DIVS[f.dIdx].name}`,wl:0,eligible:true,isTitle:false,fw:S.week+4,cw:4,exp:S.week+3,counter:false,debut:true});
  const med=a.medals.filter(m=>['world','olympics'].includes(m.tier));
  log(`🎓 ${a.name} turns professional with Syndicate HQ — amateur record ${a.amW}-${a.amL}${a.medals.length?` ${a.medals.map(m=>MEDAL_ICON[m.medal]).join('')}`:''}. ${o?`Pro debut lined up against ${o.name}.`:''}`,'hot');
  if(med.length)gainRep(4);
  if(!quiet)toast(`🎓 ${a.name} turns pro!`,'t',4000);
  chkGoals();renderAll();
}
function releaseAm(id,toRival){
  const A=S.academy,a=A.squad.find(x=>x.id===id);if(!a)return;
  A.squad=A.squad.filter(x=>x!==a);A.calls=A.calls.filter(c=>c.id!==id);
  Object.keys(A.entries).forEach(k=>A.entries[k]=A.entries[k].filter(x=>x!==id));
  if(toRival){
    const f=newF({dIdx:a.dIdx});
    Object.assign(f,{name:a.name,nat:NATIONS.find(n=>n.code===a.nat.code)||a.nat,styleKey:a.styleKey,age:a.age,bday:a.bday,power:a.power,speed:a.speed,chin:a.chin,wins:0,losses:0,pot:a.pot,stable:toRival,contract:{until:S.week+104},medals:a.medals.slice(),wear:0,hist:[]});
    f.rating=amR(f);f.peakRating=f.rating;f.rH=[f.rating];f.starPower=Math.min(70,a.star+3);
    S.fighters.push(f);if(toRival==='Iron Syndicate'&&S.rival)S.rival.fighters.push(f.id);rebuildR();
    log(`💔 ${a.name} turns pro with ${toRival} instead. One that got away.`,'red');
  } else log(`${a.name} leaves the academy.`,'');
}
function amCall(c,choice){
  const A=S.academy,a=A.squad.find(x=>x.id===c.id);A.calls=A.calls.filter(x=>x!==c);if(!a)return;
  if(choice==='pro'){if(S.myF.length>=8||a.age<18){toast(S.myF.length>=8?'Your pro stable is full — 8 fighters max.':`${a.name} must be 18.`,'r');A.calls.push(c);return;}turnPro(a.id);}
  else if(choice==='loyal'){if(S.cash<c.loyalty){toast(`Need ${money(c.loyalty)}.`,'r');A.calls.push(c);return;}ledger(`Loyalty bonus — ${a.name}`,-c.loyalty);a.loyalUntil=S.week+26;log(`🤝 ${a.name} stays in the amateurs — for now.`,'green');}
  else if(choice==='go')releaseAm(a.id,c.by);
  else if(choice==='wait'){a.loyalUntil=S.week+12;}
}

// ── Prospects in the pro ranks
const isProspect=f=>f.age<=24&&(f.wins+f.losses)<=15;
function prospectScore(f){return Math.round(f.rating+(potOf(f)-f.rating)*.5+f.wins*1.2-f.losses*4+(f.starPower||0)*.1);}
function topProspects(n=10){return S.fighters.filter(isProspect).sort((a,b)=>prospectScore(b)-prospectScore(a)).slice(0,n);}

// ── Weekly
function academyTick(evts){
  initAcademy();const A=S.academy,L=ACAD[A.level];
  // Prospect of the Year — every 52 weeks, academy or not
  if(S.week%52===0){
    const p=topProspects(20).filter(f=>f.wins+f.losses>=3)[0];
    if(p){A.awards.unshift({yr:getYear(),name:p.name,mine:!!p.myFighter,rec:`${p.wins}-${p.losses}${p.draws?'-'+p.draws:''}`});boostStar(p,10);
      if(p.myFighter){gainRep(6);ledger('Prospect of the Year award',10000);log(`🏆 PROSPECT OF THE YEAR: ${p.name} (${p.wins}-${p.losses}${p.draws?'-'+p.draws:''}) — Syndicate HQ's young gun is the best in the sport.`,'hot');}
      else log(`🏆 Prospect of the Year: ${p.name} (${p.wins}-${p.losses}${p.draws?'-'+p.draws:''}, ${p.stable||'free agent'}).`,'world');
      if(evts)evts.push(`🏆 Prospect of the Year: ${p.name}`);}
  }
  if(!A.level)return;
  A.trials=A.trials.filter(t=>t.exp>=S.week);
  if(S.week%13===0&&!A.trials.length)holdTrials(true);
  A.squad.slice().forEach(a=>{
    if(S.week%52===a.bday)a.age++;
    if(a.injUntil<=S.week&&amR(a)<a.pot&&Math.random()<L.dev*(a.age<=19?1.2:1)*(hasStaff('head_trainer')?1.15:1)){const k=pick(['power','speed','chin']);a[k]=Math.min(99,a[k]+1);}
    a.rating=amR(a);
    const busy=A.calls.some(c=>c.id===a.id);
    if(!busy&&a.age>=19&&a.star>=12&&(a.loyalUntil||0)<=S.week&&Math.random()<.012*a.star/12){
      const by=S.rival&&Math.random()<.5?'Iron Syndicate':RIVALS[rnd(RIVALS.length)];
      A.calls.push({id:a.id,type:'poach',by,loyalty:Math.round((2000+a.star*400)/500)*500,exp:S.week+3});
      log(`🦈 ${by} want to sign your amateur ${a.name} as a professional.`,'red');toast(`🦈 ${by} are courting ${a.name}`,'r',5000);
      if(evts)evts.push(`🦈 ${by} court ${a.name}`);
    } else if(!busy&&a.age>=23&&(a.loyalUntil||0)<=S.week){
      A.calls.push({id:a.id,type:'age',exp:S.week+4});log(`${a.name} (23) says it's time to turn professional.`,'blue');
    }
  });
  A.calls.slice().forEach(c=>{if(S.week>=c.exp)amCall(c,c.type==='poach'?'go':'wait');});
  amEventsBetween(S.week,S.week).forEach(ev=>{if((A.entries[ev.key]||[]).length){runTournament(ev);if(evts)evts.push(`🥊 ${ev.name}`);}});
  Object.keys(A.entries).forEach(k=>{if(+k.split('-')[1]<S.week)delete A.entries[k];});
}

// ── Academy tab
function amCard(a){
  const est=amPotEst(a),st=potStars((est[0]+est[1])/2),r=amR(a),ready=a.age>=18;
  return `<div class="am-card">
    <div style="display:flex;gap:9px;align-items:center">
      <div style="width:40px;height:40px;border-radius:50%;overflow:hidden;flex-shrink:0">${genAvatar(a,40)}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:700">${nb(a.nat)} ${a.name}</div>
        <div style="font-size:calc(12px * var(--fs,1));color:var(--dim)">Age ${a.age} · ${DIVS[a.dIdx].name} · ${STYLES[a.styleKey].name}${TRAITS[a.traitId]?' · '+TRAITS[a.traitId].name:''}</div></div>
      <div style="text-align:right"><div style="font-family:'Share Tech Mono',monospace;font-size:calc(18px * var(--fs,1));color:var(--gold)">${r}</div><div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)">RATING</div></div>
    </div>
    <div class="am-attrs">${['power','speed','chin'].map(k=>`<span>${k.toUpperCase()} <b>${a[k]}</b></span>`).join('')}</div>
    <div style="font-size:calc(13px * var(--fs,1));display:flex;justify-content:space-between;margin-top:4px"><span>Potential <b style="color:var(--gold)">${'★'.repeat(st)}${'☆'.repeat(5-st)}</b> <span style="color:var(--dim)">est. ${est[0]}–${est[1]}</span></span><span>Amateur <b>${a.amW}-${a.amL}</b> ${a.medals.map(m=>MEDAL_ICON[m.medal]).join('')}</span></div>
    ${a.olyQ&&a.olyQ>=getYear()?'<div style="font-size:calc(12px * var(--fs,1));color:var(--gold);margin-top:2px">✈ OLYMPIC QUALIFIED</div>':''}
    ${a.injUntil>S.week?`<div style="font-size:calc(12px * var(--fs,1));color:var(--red);margin-top:2px">🏥 Injured until ${wkShort(a.injUntil)}</div>`:''}
    <div style="display:flex;gap:6px;margin-top:7px">
      <button class="btn ${ready&&r>=50?'g':'b'}" data-am="pro:${a.id}" ${!ready?'disabled':''} title="${ready?'':'Must be 18'}">🎓 TURN PRO${ready&&r<50?' (raw)':''}</button>
      <button class="btn r" data-am="rel:${a.id}">RELEASE</button>
    </div></div>`;
}
function renderAcademy(el){
  initAcademy();const A=S.academy,L=ACAD[A.level],nx=ACAD[A.level+1];
  document.getElementById('bcast-txt').textContent=`AMATEUR ACADEMY — ${wkTxt(S.week).toUpperCase()}`;
  let h=`<div class="snote">Find them young, develop them in the amateurs, win medals — then turn them pro. Medals build a pedigree that fans, networks and rival promoters notice. Fighters can turn pro at 18, and by 23 they won't wait any longer.</div>`;
  h+=`<div class="tv-deal" style="border-color:var(--gold-dim);background:linear-gradient(135deg,#171100,#15120F)"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
    <div><div class="tv-name" style="color:var(--gold)">${A.level?L.name.toUpperCase():'NO ACADEMY'}</div>
    <div class="tv-type">${A.level?`${A.squad.length}/${L.cap} AMATEURS · UPKEEP ${money(L.upkeep)}/WK · ${A.graduates} GRADUATE${A.graduates!==1?'S':''}`:'START A PIPELINE OF HOME-GROWN TALENT'}</div></div>
    <div style="text-align:right;font-size:calc(13.5px * var(--fs,1))">🥇${A.medalCount.gold} 🥈${A.medalCount.silver} 🥉${A.medalCount.bronze}${A.oly?`<br><span style="color:var(--gold)">${A.oly} Olympic medal${A.oly>1?'s':''}</span>`:''}</div></div>
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
      ${nx?`<button class="btn g" id="am-up" ${S.rep<nx.rep||S.cash<nx.cost?'disabled':''}>${A.level?'⬆ UPGRADE':'🏫 OPEN'}: ${nx.name} — ${money(nx.cost)}${nx.rep?` · Rep ${nx.rep}`:''}</button>`:''}
      ${A.level?`<button class="btn b" id="am-trial" ${S.week<A.trialCd?'disabled':''}>OPEN TRIALS $1,500${S.week<A.trialCd?` (${wkShort(A.trialCd)})`:''}</button>`:''}
    </div>
    ${nx?`<div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-top:5px">${nx.name}: ${nx.cap} places · faster development · better trialists (potential ${nx.potLo}–${nx.potHi}) · sharper scouting (±${nx.fuzz})</div>`:''}</div>`;
  if(A.level){
    const calls=A.calls.map(c=>{const a=A.squad.find(x=>x.id===c.id);if(!a)return '';
      return c.type==='poach'?`<div class="offer order-card" style="border-left-color:var(--red)"><div class="of-icon">🦈</div><div class="of-text"><strong>${c.by} want to turn ${a.name} pro</strong><br/>Pedigree ${a.medals.map(m=>MEDAL_ICON[m.medal]).join('')} · decide by ${wkTxt(c.exp)} or he goes.</div>
        <div class="of-acts"><button class="btn g" data-amc="pro:${a.id}" ${a.age<18?'disabled':''}>TURN HIM PRO NOW</button><button class="btn b" data-amc="loyal:${a.id}">LOYALTY BONUS ${money(c.loyalty)}</button><button class="btn r" data-amc="go:${a.id}">LET HIM GO</button></div></div>`
      :`<div class="offer order-card"><div class="of-icon">🎓</div><div class="of-text"><strong>${a.name} wants to turn professional</strong><br/>He's ${a.age}. Turn him pro or he'll be unsettled.</div>
        <div class="of-acts"><button class="btn g" data-amc="pro:${a.id}">TURN PRO</button><button class="btn" data-amc="wait:${a.id}">ASK HIM TO WAIT</button></div></div>`;}).join('');
    h+=calls;
    if(A.trials.length)h+=`<div class="ptitle" style="margin:10px 0 6px">TRIALISTS — SCOUT REPORTS (decide by ${wkTxt(A.trials[0].exp)})</div><div class="am-grid">`+A.trials.map((t,i)=>{const est=amPotEst(t),st=potStars((est[0]+est[1])/2);
      return `<div class="am-card"><div style="font-weight:700">${nb(t.nat)} ${t.name}</div><div style="font-size:calc(12px * var(--fs,1));color:var(--dim)">Age ${t.age} · ${DIVS[t.dIdx].name} · ${STYLES[t.styleKey].name}</div>
        <div class="am-attrs">${['power','speed','chin'].map(k=>`<span>${k.toUpperCase()} <b>${t[k]}</b></span>`).join('')}</div>
        <div style="font-size:calc(13px * var(--fs,1));margin-top:4px">Potential <b style="color:var(--gold)">${'★'.repeat(st)}${'☆'.repeat(5-st)}</b> <span style="color:var(--dim)">est. ${est[0]}–${est[1]}</span></div>
        <div style="display:flex;gap:6px;margin-top:6px"><button class="btn g" data-tr="take:${i}">TAKE HIM ON</button><button class="btn" data-tr="pass:${i}">PASS</button></div></div>`;}).join('')+`</div>`;
    h+=`<div class="ptitle" style="margin:10px 0 6px">SQUAD</div>`+(A.squad.length?`<div class="am-grid">${A.squad.map(amCard).join('')}</div>`:'<div style="font-size:calc(13px * var(--fs,1));color:var(--dim)">No amateurs yet — hold trials.</div>');
    const evs=amEventsBetween(S.week,S.week+40).slice(0,6);
    h+=`<div class="ptitle" style="margin:12px 0 6px">AMATEUR CALENDAR</div>`+evs.map(ev=>{const ent=A.entries[ev.key]||[];
      const opts=A.squad.filter(a=>!ent.includes(a.id)).map(a=>{const why=amEligible(a,ev);return `<option value="${a.id}" ${why?'disabled':''}>${a.name} (${DIVS[a.dIdx].abbr}, ${amR(a)})${why?' — '+why:''}</option>`;}).join('');
      return `<div class="am-ev ${ev.tier==='olympics'?'oly':''}"><div style="flex:1;min-width:0"><b>${ev.name}</b> <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${wkTxt(ev.wk)} · ${ev.size}-man brackets · ${ev.fee?money(ev.fee)+' per entry':'funded'}</span>
        ${ev.req?`<div style="font-size:calc(12px * var(--fs,1));color:var(--dim)">Entry requires ${ev.req}</div>`:''}
        ${ent.length?`<div style="font-size:calc(13px * var(--fs,1));color:var(--green)">Entered: ${ent.map(id=>A.squad.find(a=>a.id===id)?.name).filter(Boolean).join(', ')}</div>`:''}</div>
        ${opts?`<select class="am-sel" data-ev="${ev.key}"><option value="">Enter…</option>${opts}</select>`:''}</div>`;}).join('');
    if(A.results.length)h+=`<div class="ptitle" style="margin:12px 0 6px">RECENT RESULTS</div>`+A.results.slice(0,4).map((r,i)=>`<div class="am-ev" style="cursor:pointer" data-res="${i}"><div style="flex:1">${r.name} <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">${wkShort(r.wk)}</span></div><div>${r.rows.map(x=>x.medal?MEDAL_ICON[x.medal]:'·').join(' ')}</div></div>`).join('');
  }
  const tp=topProspects(10);
  h+=`<div class="ptitle" style="margin:12px 0 6px">PROSPECT WATCH — THE BEST YOUNG PROS IN THE SPORT</div><div class="mk-wrap"><table class="srt mk-table"><thead><tr><th>#</th><th>PROSPECT</th><th>DIV</th><th>AGE</th><th>REC</th><th>RTG</th><th>POT</th><th>PROMOTER</th></tr></thead><tbody>`+
    tp.map((f,i)=>`<tr style="${f.myFighter?'background:#1a1300':''}"><td>${i+1}</td><td>${nb(f.nat)} <a data-pf="${f.id}">${f.name}</a>${f.homegrown?' 🎓':''}${f.medals&&f.medals.length?' '+f.medals.slice(0,3).map(m=>MEDAL_ICON[m.medal]).join(''):''}</td><td>${DIVS[f.dIdx].abbr} #${f.rank}</td><td>${f.age}</td><td>${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</td><td>${rtgTxt(f)}</td><td style="color:var(--gold)">${fogOf(f)?potTxt(f):'★'.repeat(potStars(potOf(f)))}</td><td>${f.myFighter?'<b style="color:var(--gold)">YOU</b>':f.stable||'<span style="color:var(--green)">free agent</span>'}</td></tr>`).join('')+`</tbody></table></div>`;
  if(A.awards.length)h+=`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-top:4px">🏆 Prospect of the Year: ${A.awards.slice(0,5).map(x=>`Y${x.yr} ${x.name}${x.mine?' (yours)':''}`).join(' · ')}</div>`;
  el.innerHTML=h;
  const on=(sel,fn)=>el.querySelectorAll(sel).forEach(fn);
  document.getElementById('am-up')&&(document.getElementById('am-up').onclick=upgradeAcademy);
  document.getElementById('am-trial')&&(document.getElementById('am-trial').onclick=()=>holdTrials(false));
  on('[data-tr]',b=>b.onclick=()=>{const[a,i]=b.dataset.tr.split(':');if(a==='take')takeTrialist(+i);else{S.academy.trials.splice(+i,1);renderAll();}});
  on('[data-am]',b=>b.onclick=()=>{const[a,id]=b.dataset.am.split(':');if(a==='pro')turnPro(+id);else if(confirm('Release this amateur?')){releaseAm(+id);renderAll();}});
  on('[data-amc]',b=>b.onclick=()=>{const[a,id]=b.dataset.amc.split(':');const c=S.academy.calls.find(x=>x.id===+id);if(c){amCall(c,a);renderAll();}});
  on('.am-sel',s=>s.onchange=()=>{if(s.value)enterAm(s.dataset.ev,+s.value);});
  on('[data-res]',r=>r.onclick=()=>showAmResults(S.academy.results[+r.dataset.res]));
  on('[data-pf]',a=>a.onclick=()=>{const f=fById(+a.dataset.pf);if(f)showProfile(f);});
}

// ═══════════════════════════════════════════════
// FIGHT WEEK — press conference, face-off, weigh-in, hype, bad blood,
// late pull-outs, short-notice replacements and short-notice call-ups
// ═══════════════════════════════════════════════
const sur=f=>f.name.split(' ').slice(-1)[0];
const PRESS={
  respectful:{label:'🤝 RESPECTFUL',desc:'Credit the opponent, stay composed.',lines:[
    (m,o)=>`"${sur(o)} is a serious fighter and I respect what he's built. Saturday I'll just be better."`,
    (m,o)=>`"No trash talk from me. I let my work speak — and it's been speaking loud in camp."`,
    (m,o)=>`"Hats off to ${sur(o)} for taking this fight. Not many would."`]},
  confident:{label:'😎 CONFIDENT',desc:'Back yourself. A few headlines, little risk.',lines:[
    (m,o)=>`"I've seen everything ${sur(o)} does. There's nothing there I haven't solved already."`,
    (m,o)=>`"Write it down: ${sur(m)} inside the distance. I'm not here to go twelve."`,
    (m,o)=>`"He's good. I'm on another level. Simple as that."`]},
  trash:{label:'🗣 TRASH TALK',desc:'Sell the fight hard. Big hype — but he\'ll be fired up.',lines:[
    (m,o)=>`"${sur(o)}? I've had tougher rounds with my sparring partners' little brothers."`,
    (m,o)=>`"Look at him. He knows. He's been scared since the day this was signed."`,
    (m,o)=>`"Enjoy the cameras, ${sur(o)}. After Saturday nobody's pointing them at you again."`]},
  personal:{label:'🔥 GET PERSONAL',desc:'Cross the line. Huge hype, bad blood, fines likely.',lines:[
    (m,o)=>`"Everyone in this sport knows what ${sur(o)} really is — a fraud who's been protected his whole career."`,
    (m,o)=>`"You quit in the gym, you quit in your last fight, and you'll quit again on Saturday."`,
    (m,o)=>`"I'm not just beating ${sur(o)}. I'm ending him. That's personal now."`]},
};
const REPLY={
  hothead:[o=>`${o.name} leaps out of his chair: "Say that again to my face!" Security steps in.`,o=>`${o.name} is fuming: "You're going to regret every word of that."`],
  veteran:[o=>`${o.name} barely blinks: "I've heard all this before, son. Talk is cheap."`,o=>`${o.name}, calm: "I've been in with better than him. Saturday he learns."`],
  showman:[o=>`${o.name} grins for the cameras: "I love it! Keep talking — sell my fight for me."`,o=>`${o.name} stands and flexes for the photographers. The room loves it.`],
  def:[o=>`${o.name}: "We'll see what he says when he's on the canvas."`,o=>`${o.name} shrugs: "I'm not here to talk. I'm here to win."`,o=>`${o.name}: "He can say what he wants. I've trained for every version of him."`],
};
const PULLOUT=['injured his hand in sparring','is ill and has been ordered to rest','has visa problems and can\'t travel','failed a pre-fight drug test','suffered a cut in sparring','has withdrawn for family reasons'];

function feudHeat(a,b){const x=(S.feuds||[]).find(z=>(z.a===a.id&&z.b===b.id)||(z.a===b.id&&z.b===a.id));return x?x.heat:0;}
function addFeud(a,b,n){S.feuds=S.feuds||[];let x=S.feuds.find(z=>(z.a===a.id&&z.b===b.id)||(z.a===b.id&&z.b===a.id));if(!x){x={a:a.id,b:b.id,heat:0};S.feuds.push(x);}x.heat=Math.min(100,x.heat+n);x.wk=S.week;}
const fwSides=fight=>{const me=fight.fa.myFighter?fight.fa:fight.fb;return{me,opp:me===fight.fa?fight.fb:fight.fa};};
function baseHype(fight){
  const ctx=titleContext(fight.fa,fight.fb,fight);
  return Math.min(70,Math.round(ppvScore(fight.fa,fight.fb,ctx)/4)+(fight.isRematch?8:0)+(fight.grudge?10:0)+(persona(fight.fa).k==='villain'||persona(fight.fb).k==='villain'?6:0)+Math.round(feudHeat(fight.fa,fight.fb)/2)+rivalBonus(fight.fa,fight.fb)+storyHype(fight));
}
function startFightWeek(fight,rollPullout){
  if(fight.fw)return;
  const{me,opp}=fwSides(fight);
  fight.fw={hype:baseHype(fight),press:null,faceoff:null,weighin:null,done:false,notes:[]};
  if(fight.shortNotice){me.drained=true;fight.fw.notes.push(`${me.name} took this fight on short notice — no full camp.`);}
  if(rollPullout&&!fight.vacantOn&&!fight.showdown&&!fight.heirFight&&!fight.gpId){
    const p=.05+(opp.age>=33?.03:0)+(opp.wear||0)/1000;
    if(Math.random()<p)fight.fw.pullout={reason:pick(PULLOUT),opts:replacementOpts(fight)};
  }
}
function replacementOpts(fight){
  const{me,opp}=fwSides(fight),lk=lockedIds(),d=me.dIdx;
  const pool=S.rankings[d].filter(f=>!f.myFighter&&f!==opp&&!lk.has(f.id)&&!f.bookedOnCard&&f.coolUntil<=S.week+1&&!(f.injury));
  const big=pool.filter(f=>f.rank<me.rank).slice(-3).reverse()[0]||pool.filter(f=>Math.abs(f.rank-me.rank)<=4)[0];
  const safe=pool.filter(f=>f.rank>me.rank&&f.rating<me.rating).slice(-4)[0]||pool.slice(-1)[0];
  const out=[];
  if(big)out.push({id:big.id,kind:'big',purse:Math.round(fight.purse*1.0)});
  if(safe&&safe!==big)out.push({id:safe.id,kind:'safe',purse:Math.round(fight.purse*.8)});
  return out;
}
function detachOrder(fight,me,opp){
  if(!fight.orderId)return;
  const o=S.orders.find(x=>x.id===fight.orderId);
  if(o){const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+(b.hId===me.id?12:8);S.orders=S.orders.filter(x=>x!==o);}
  fight.orderId=null;fight.titleType=null;fight.mandatory=false;
}
function resolvePullout(fight,choice,optIdx){
  const{me,opp}=fwSides(fight),po=fight.fw.pullout;if(!po)return;
  opp.bookedOnCard=false;opp.coolUntil=Math.max(opp.coolUntil,S.week+3+rnd(5));opp.fwEdge=0;
  if(choice==='replace'){
    const op=po.opts[optIdx],nf=op&&fById(op.id);
    if(!nf||nf.bookedOnCard||lockedIds().has(nf.id)){toast('That replacement is no longer available.','r');return;}
    detachOrder(fight,me,opp);
    if(fight.fa===opp)fight.fa=nf;else fight.fb=nf;
    nf.bookedOnCard=true;nf.drained=true;fight.purse=op.purse;fight._settle=null;fight.rematchClause=null;fight.isRematch=false;fight.tvReq=null;
    fight.fw.hype=Math.round(baseHype(fight)*.7);fight.fw.press=fight.fw.faceoff=null;fight.lateSub=true;
    log(`🔄 ${opp.name} ${po.reason} — ${nf.name} (#${nf.rank}) steps in on short notice against ${me.name}.`,'blue');
  } else if(choice==='postpone'){
    fight.fightWeek=S.week+5+rnd(3);fight.campWeeks=(fight.campWeeks||0)+5;fight.fw=null;fight._settle=null;
    opp.bookedOnCard=true;opp.coolUntil=Math.min(opp.coolUntil,fight.fightWeek-1);adjM(me,-5);tvLetDown();
    if(fight.orderId){const o=S.orders.find(x=>x.id===fight.orderId);if(o)o.fightWeek=fight.fightWeek;}
    log(`📅 ${me.name} vs ${opp.name} postponed to ${wkTxt(fight.fightWeek)} — ${opp.name} ${po.reason}.`,'blue');return;
  } else {
    if(fight.orderId){const o=S.orders.find(x=>x.id===fight.orderId);if(o){const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+8;S.orders=S.orders.filter(x=>x!==o);}}
    removeFromCard(fight);me.bookedOnCard=false;adjM(me,-8);tvLetDown();
    log(`❌ ${me.name}'s fight is off — ${opp.name} ${po.reason}.`,'red');return;
  }
  fight.fw.pullout=null;
}

// Scenes
function doPress(fight,k){
  const{me,opp}=fwSides(fight),fw=fight.fw;if(fw.press)return;
  const t=me.trait?.id,P=PRESS[k];let hype={respectful:4,confident:10,trash:18,personal:30}[k],out=[];
  const myLine=pick(P.lines)(me,opp),rep=pick(REPLY[opp.trait?.id]||REPLY.def)(opp);
  if(t==='showman')hype=Math.round(hype*1.4);
  if(k==='respectful'){me.fwEdge=(me.fwEdge||0)+.03;out.push(`${me.name} looks calm and focused.`);}
  if(k==='trash'||k==='personal'){
    opp.fwEdge=(opp.fwEdge||0)+(k==='personal'?.05:.03);out.push(`${opp.name} is fired up.`);
    if(k==='trash'&&t!=='showman'&&Math.random()<.25){me.fwEdge=(me.fwEdge||0)-.03;hype+=4;out.push(`${opp.name}'s comeback goes viral — ${me.name} looks rattled.`);}
    if(k==='personal'){addFeud(me,opp,30);gainRep(-2);if(Math.random()<.35){const fine=5000;ledger(`Commission fine — ${me.name}`,-fine);out.push(`The commission fines ${me.name} ${money(fine)} for his remarks.`);}}
    if(t==='hothead'&&Math.random()<(k==='personal'?.4:.2)){hype+=8;const fine=2500;ledger(`Commission fine — ${me.name}`,-fine);addFeud(me,opp,15);out.push(`It boils over — a scuffle on stage. ${money(fine)} fine.`);}
  }
  fw.hype=Math.min(100,fw.hype+hype);fw.press={k,myLine,rep,out,hype};mediaPress(me,k);
  log(`📣 PRESS CONFERENCE: ${me.name} — ${myLine}`,k==='personal'||k==='trash'?'hot':'blue');
}
function doFaceoff(fight,k){
  const{me,opp}=fwSides(fight),fw=fight.fw;if(fw.faceoff)return;
  let hype=0,out=[];
  if(k==='walk'){hype=2;me.fwEdge=(me.fwEdge||0)+.02;out.push(`${me.name} turns and walks off. Ice cold.`);}
  else if(k==='stare'){hype=6;out.push(`Nose to nose for a full minute. Neither blinks.`);
    if(opp.trait?.id==='hothead'&&Math.random()<.25){hype+=8;out.push(`${opp.name} shoves him — the security team piles in.`);addFeud(me,opp,10);}}
  else{hype=14;out.push(`${me.name} gets right in his face.`);
    if(Math.random()<.3){hype+=10;const fine=3000;ledger(`Commission fine — face-off melee`,-fine);addFeud(me,opp,20);out.push(`It turns into a melee. Both teams separated. ${money(fine)} fine.`);if(me.trait?.id!=='warrior'&&me.trait?.id!=='hothead'){me.fwEdge=(me.fwEdge||0)-.02;out.push(`${me.name} looks shaken afterwards.`);}}
    else{opp.fwEdge=(opp.fwEdge||0)-.02;out.push(`${opp.name} looks away first. Advantage ${sur(me)}.`);}}
  fw.hype=Math.min(100,fw.hype+hype);fw.faceoff={k,out,hype};
}
function weightMissChance(f,fight){
  if(!divLimit(f.dIdx))return 0;
  let p=.06+(f.morale<40?.08:0)+(f.trait?.id==='hothead'?.06:0)+(f.campFocus==='conditioning'?-.04:0)+(hasStaff('nutritionist')?-.03:0);
  p+=cutMissAdd(f);if(fight&&fight.shortNotice)p+=.06;
  if(fight&&fight.hardCut)p*=.35;
  return Math.max(.01,Math.min(.5,p));
}
function doWeighin(fight,k){
  const{me}=fwSides(fight),fw=fight.fw;if(fw.weighin)return;
  const out=[];
  if(k==='cut'){fight.hardCut=true;me.drained=true;out.push(`A brutal final cut in the sauna. ${me.name} will make it — but he's drained.`);}
  else out.push(divLimit(me.dIdx)?`${me.name} trusts the process.`:`${me.name} weighs in at ${walkLb(me)} lbs — there's no limit at heavyweight.`);
  fw.weighin={k,out,risk:Math.round(weightMissChance(me,fight)*100)};
}
function finishFightWeek(fight){
  if(!fight.fw)startFightWeek(fight,false);
  const fw=fight.fw,{me}=fwSides(fight);
  if(fw.pullout){const o=fw.pullout.opts.find(x=>x.kind==='safe')||fw.pullout.opts[0];
    if(o)resolvePullout(fight,'replace',fw.pullout.opts.indexOf(o));
    if(fight.fw&&fight.fw.pullout){resolvePullout(fight,'postpone');return;}
    if(!S.card.includes(fight)||!fight.fw)return;}
  if(!fw.press)doPress(fight,me.trait?.id==='showman'?'confident':'respectful');
  if(!fw.faceoff)doFaceoff(fight,'stare');
  if(!fw.weighin)doWeighin(fight,'trust');
  fw.done=true;
}
function ensureFightWeeks(){S.card.forEach(c=>{if(c.isMine&&c.fightWeek>S.week&&c.fightWeek-S.week<=1&&!c.fw)startFightWeek(c,false);});}
function fightWeekTick(evts){
  ensureFightWeeks.call();
  S.card.slice().forEach(c=>{
    if(!c.isMine)return;
    if(c.fightWeek===S.week&&!(c.fw&&c.fw.done))finishFightWeek(c);
    else if(c.fightWeek-S.week===1&&!c.fw){startFightWeek(c,true);
      const{me,opp}=fwSides(c);
      if(c.fw.pullout){log(`🚨 LATE PULL-OUT: ${opp.name} ${c.fw.pullout.reason}. ${me.name}'s fight is in doubt — find a replacement, postpone or cancel.`,'red');toast(`🚨 ${opp.name} has pulled out!`,'r',6000);if(evts)evts.push(`🚨 ${opp.name} pulls out`);}
      else if(evts)evts.push(`📣 Fight week: ${me.name} vs ${opp.name}`);}
  });
  // Short-notice call-ups for your free fighters
  S.myF.forEach(f=>{
    if(f.bookedOnCard||f.coolUntil>S.week||f.injury||f.weightCamp>S.week||activeOrderFor(f.id)||(f.contract&&f.contract.fightsRemaining===0)||S.offers.some(o=>o.fighter===f&&o.short))return;
    if(Math.random()>=.05)return;
    const lk=lockedIds(),opp=S.rankings[f.dIdx].filter(x=>!x.myFighter&&!lk.has(x.id)&&!x.bookedOnCard&&x.rank<f.rank&&x.rank>=f.rank-7&&x.coolUntil<=S.week).slice(-1)[0];
    if(!opp)return;
    const purse=Math.round(calcPurse(f.rank,f.dIdx,isTF(f,opp,f.dIdx))*1.4);
    S.offers.push({fighter:f,opp,purse,desc:`⚡ SHORT NOTICE — ${opp.name}'s opponent pulled out. Fight NEXT WEEK`,wl:0,eligible:true,isTitle:isTF(f,opp,f.dIdx),fw:S.week+1,cw:1,exp:S.week,counter:false,short:true});
    log(`⚡ Short-notice call: ${f.name} offered #${opp.rank} ${opp.name} next week — ${money(purse)} purse.`,'blue');
    if(evts)evts.push(`⚡ Short-notice offer for ${f.name}`);
  });
  S.feuds=(S.feuds||[]).filter(x=>{x.heat-=.4;return x.heat>0&&fById(x.a)&&fById(x.b);});
}

// The fight-week screen
function fwStageName(fw){return fw.pullout?'pullout':!fw.press?'press':!fw.faceoff?'faceoff':!fw.weighin?'weighin':'done';}
function openFightWeek(fight){ensureFightWeeks();if(!fight.fw)startFightWeek(fight,false);window._fwFight=fight;renderFW();document.getElementById('fw-bg').classList.add('on');}
function renderFW(last){
  const fight=window._fwFight;if(!fight||!fight.fw){document.getElementById('fw-bg').classList.remove('on');renderAll();return;}
  const fw=fight.fw,{me,opp}=fwSides(fight),st=fwStageName(fw),heat=feudHeat(me,opp);
  document.getElementById('fw-title').textContent=`📣 FIGHT WEEK — ${me.name.toUpperCase()} vs ${opp.name.toUpperCase()}`;
  let h=`<div style="display:flex;justify-content:space-between;align-items:center;font-size:calc(13px * var(--fs,1));margin-bottom:4px"><span>HYPE <b style="color:var(--orange);font-family:'Share Tech Mono',monospace;font-size:calc(15px * var(--fs,1))">${Math.round(fw.hype)}</b>/100${heat?` · <span style="color:var(--red)">🔥 BAD BLOOD</span>`:''}</span><span style="color:var(--dim)">Fight night: ${wkTxt(fight.fightWeek)}</span></div>
    <div class="deal-meter"><div class="deal-meter-fill" style="width:${Math.round(fw.hype)}%;background:linear-gradient(90deg,var(--gold),var(--orange),var(--red))"></div></div>
    <div class="fw-steps">${['PRESS','FACE-OFF','WEIGH-IN'].map((n,i)=>`<span class="${[fw.press,fw.faceoff,fw.weighin][i]?'done':st===['press','faceoff','weighin'][i]?'now':''}">${n}</span>`).join('')}</div>`;
  if(last)h+=`<div class="fw-out">${last}</div>`;
  fw.notes.forEach(n=>h+=`<div style="font-size:calc(13px * var(--fs,1));color:var(--orange);margin-bottom:6px">⚠ ${n}</div>`);
  const btns=(arr)=>`<div class="fw-choices">${arr.map(([k,l,d])=>`<button class="evch-btn" data-fw="${k}"><b>${l}</b><div style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${d}</div></button>`).join('')}</div>`;
  if(st==='pullout'){
    const po=fw.pullout;
    h+=`<div class="fw-scene" style="border-color:var(--red)"><div class="fw-sh" style="color:var(--red)">🚨 LATE PULL-OUT</div><p>${opp.name} ${po.reason}. Fight week is under way. What do you do?</p>${fight.orderId||holdsBeltIn(opp,opp.dIdx)?'<p style="font-size:calc(13px * var(--fs,1));color:var(--orange)">A replacement means the sanctioned fight is off — any title on the line depends on who holds the belts.</p>':''}</div>`+
      btns([...po.opts.map((o,i)=>{const f=fById(o.id);return[`rep:${i}`,`${o.kind==='big'?'⚔ STEP UP':'🛡 SAFE OPTION'}: #${f.rank} ${f.name} (${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}, rtg ${rtgTxt(f)})`,`${o.kind==='big'?'Higher-ranked and dangerous — but he has had no camp.':'Lower-ranked, low risk, 20% smaller purse.'} Purse ${money(o.purse)}.`];}),
        ['post',`📅 POSTPONE`,`Wait for ${sur(opp)} — 5–7 weeks. Morale and your TV partner take a hit.`],
        ['cancel',`❌ CANCEL`,`Call it off. Morale −8.`]]);
  } else if(st==='press'){
    h+=`<div class="fw-scene"><div class="fw-sh">🎤 THE FINAL PRESS CONFERENCE</div><p>Cameras, a packed room, both teams on the top table. ${me.name}${me.trait?` (${me.trait.name})`:''} takes the mic. How does he play it?</p></div>`+btns(Object.entries(PRESS).map(([k,p])=>[`press:${k}`,p.label,p.desc]));
  } else if(st==='faceoff'){
    h+=`<div class="fw-scene"><div class="fw-sh">👁 THE FACE-OFF</div><p>They step off the stage and go head to head for the photographers.</p></div>`+btns([['fo:walk','🚶 WALK AWAY','Stay composed. Small edge, little hype.'],['fo:stare','👁 STARE HIM DOWN','The classic. Solid hype.'],['fo:face','😤 GET IN HIS FACE','Big hype — could turn into a melee.']]);
  } else if(st==='weighin'&&!divLimit(me.dIdx)){
    const opp=fight.fa===me?fight.fb:fight.fa;
    h+=`<div class="fw-scene"><div class="fw-sh">⚖ THE WEIGH-IN</div><p>Heavyweights have no limit, so this one is for the cameras. ${me.name} tips the scales at <b>${walkLb(me)} lbs</b>; ${opp.name} comes in at <b>${walkLb(opp)} lbs</b>.</p></div>`+
      btns([['wi:trust','⚖ STEP ON THE SCALES','No weight to make, no risk.']]);
  } else if(st==='weighin'){
    const risk=Math.round(weightMissChance(me,fight)*100);
    h+=`<div class="fw-scene"><div class="fw-sh">⚖ THE WEIGH-IN</div><p>${weighText(me,fight)} ${risk>=12?`${me.name} is still ${(risk/8).toFixed(1)}lbs over on Thursday morning. His team is worried.`:`${me.name} is close to the limit and looks in shape.`} Estimated chance of missing weight: <b style="color:${risk>=12?'var(--red)':'var(--green)'}">${risk}%</b>${holdsBeltIn(me,me.dIdx)?' — a champion who misses is stripped.':'.'}</p></div>`+
      btns([['wi:trust','✅ TRUST THE PROCESS',`Keep the ${risk}% risk. Full strength on fight night.`],['wi:cut','🔥 HARD CUT',`Risk drops to ~${Math.round(risk*.35)}% — but he's drained (less stamina).`]]);
  } else {
    fw.done=true;
    h+=`<div class="fw-scene" style="border-color:var(--green)"><div class="fw-sh" style="color:var(--green)">✓ FIGHT WEEK DONE</div><p>All that's left is fight night. Hype at <b>${Math.round(fw.hype)}</b> — that means ${fw.hype>=60?'a huge audience':fw.hype>=35?'a strong audience':'a modest audience'} and more ${fight.venue?'tickets, ':''}views and buys.</p></div><button class="btn g" id="fw-close2" style="width:100%;padding:8px">CLOSE</button>`;
  }
  document.getElementById('fw-body').innerHTML=h;
  document.querySelectorAll('[data-fw]').forEach(b=>b.onclick=()=>{
    const[a,k]=b.dataset.fw.split(':');let msg='';
    if(a==='rep'){resolvePullout(fight,'replace',+k);msg=fight.fw&&!fight.fw.pullout?`🔄 ${fwSides(fight).opp.name} steps in on short notice.`:'';}
    else if(a==='post'){resolvePullout(fight,'postpone');document.getElementById('fw-bg').classList.remove('on');renderAll();return;}
    else if(a==='cancel'){resolvePullout(fight,'cancel');document.getElementById('fw-bg').classList.remove('on');renderAll();return;}
    else if(a==='press'){doPress(fight,k);const p=fight.fw.press;msg=`<b>${me.name}:</b> ${p.myLine}<br><span style="color:var(--dim)">${p.rep}</span>${p.out.length?'<br>'+p.out.join(' '):''}<br><b style="color:var(--orange)">Hype +${p.hype}</b>`;}
    else if(a==='fo'){doFaceoff(fight,k);const p=fight.fw.faceoff;msg=`${p.out.join(' ')}<br><b style="color:var(--orange)">Hype +${p.hype}</b>`;}
    else if(a==='wi'){doWeighin(fight,k);msg=fight.fw.weighin.out.join(' ');}
    renderFW(msg);renderStable();
  });
  document.getElementById('fw-close2')&&(document.getElementById('fw-close2').onclick=()=>{document.getElementById('fw-bg').classList.remove('on');renderAll();});
}

