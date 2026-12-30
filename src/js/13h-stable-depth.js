// ═══════════════════════════════════════════════
// STABLE DEPTH — gym facilities to build, a choice of offers for each fighter,
// and call-outs on behalf of your fighters (both ways). Stable mode only.
// State: S.fac {sc, med, film, media, build}, S.coIn (incoming call-outs), S.coWins; f.callCd / f.callOpp
// ═══════════════════════════════════════════════
const isStable=()=>!isBoxer()&&!isPromo();
const FAC={
  sc:   {n:'Strength & conditioning',icon:'🏋',d:'Racks, sleds and a conditioning coach on the floor.',eff:l=>`training +${l*10}%`},
  med:  {n:'Medical & recovery room',icon:'🩺',d:'Physio beds, ice baths and a doctor on call.',eff:l=>`injuries heal ${l*12}% faster, punishment fades quicker`},
  film: {n:'Film room',             icon:'🎞',d:'Every opponent broken down on tape before camp.',eff:l=>`+${(l*1.5).toFixed(1)}% punch accuracy on fight night`},
  media:{n:'Media suite',           icon:'🎙',d:'A studio, a social team and a podcast.',eff:l=>`star power grows ${l*12}% faster`},
};
// three levels each: price, weekly upkeep, reputation needed, weeks to build
// priced against the staff who do similar jobs (a head trainer is +25% training for $800/wk): a long-term investment, not a trap
const FAC_LV=[null,{cost:20000,up:150,rep:0,wk:3},{cost:60000,up:350,rep:25,wk:5},{cost:150000,up:700,rep:45,wk:8}];
function facS(){if(!S.fac)S.fac={sc:0,med:0,film:0,media:0,build:null};return S.fac;}
const facLv=k=>isStable()&&S.fac?S.fac[k]||0:0;
function facUpkeep(){if(!isStable()||!S.fac)return 0;return Object.keys(FAC).reduce((t,k)=>t+(S.fac[k]?FAC_LV[S.fac[k]].up:0),0);}
function facWhy(k){
  const F=facS(),nx=FAC_LV[(F[k]||0)+1];
  if(!nx)return 'fully built';
  if(F.build)return `builders are busy on the ${FAC[F.build.k].n.toLowerCase()} until ${wkTxt(F.build.done)}`;
  if(S.rep<nx.rep)return `needs reputation ${nx.rep}`;
  if(S.cash<nx.cost)return `costs ${money(nx.cost)}`;
  return null;
}
function facBuild(k){
  const why=facWhy(k);if(why){toast(`Can't build: ${why}.`,'r',4000);return false;}
  const F=facS(),lv=(F[k]||0)+1,L=FAC_LV[lv];
  ledger(`Building: ${FAC[k].n} (level ${lv})`,-L.cost);
  F.build={k,lv,done:S.week+L.wk};
  log(`🏗 Work starts on the ${FAC[k].n.toLowerCase()} (level ${lv}) — ready on ${wkTxt(F.build.done)}.`,'blue');
  return true;
}
function facTick(evts){
  if(!isStable()||!S.fac)return;const F=S.fac;
  if(F.build&&S.week>=F.build.done){
    const {k,lv}=F.build;F[k]=lv;F.build=null;
    log(`${FAC[k].icon} The ${FAC[k].n.toLowerCase()} is open (level ${lv}): ${FAC[k].eff(lv)}.`,'green');milestone(FAC[k].icon,`Opened the ${FAC[k].n.toLowerCase()} (level ${lv})`);
    if(evts)evts.push(`${FAC[k].icon} ${FAC[k].n} ready`);
  }
  const m=F.med||0;if(m)S.myF.forEach(f=>{if(f.wear)f.wear=Math.max(0,f.wear-.03*m);});
}
// fight night: the film room sharpens your fighters' game plans
function facInit(fs){
  const l=facLv('film');if(l)['a','b'].forEach(k=>{const s=fs.sides[k];if(s.f.myFighter)s.accCamp*=1+.015*l;});
  return fs;
}
function facHTML(){
  const F=facS();
  return `<div class="ptitle" style="margin-bottom:7px">🏗 FACILITIES</div>
    <div class="snote" style="margin:0 0 6px">Build up the gym. Each facility has three levels; one project at a time. Upkeep ${money(facUpkeep())}/wk.${F.build?` <b>Building: ${FAC[F.build.k].n} level ${F.build.lv} — ready ${wkTxt(F.build.done)}.</b>`:''}</div>
    <div class="pr-inv">${Object.entries(FAC).map(([k,X])=>{const lv=F[k]||0,nx=FAC_LV[lv+1],why=facWhy(k),busy=F.build&&F.build.k===k;
      return `<div class="pr-ic${lv?' on':''}"><b>${X.icon} ${X.n} <span class="fac-lv">${'●'.repeat(lv)}${'○'.repeat(3-lv)}</span></b><span>${X.d} ${lv?`Now: ${X.eff(lv)}.`:''}${nx?` Level ${lv+1}: ${X.eff(lv+1)}.`:''}</span>
        ${busy?`<span class="pr-hint">🏗 under construction — ${wkTxt(F.build.done)}</span>`:nx?`<button class="btn ${why?'':'g'}" data-fac="${k}"${why?' disabled':''}>${lv?'UPGRADE':'BUILD'} — ${money(nx.cost)} · ${nx.wk} wks · +${money(nx.up)}/wk</button>${why&&why!=='fully built'?`<span class="pr-hint">${why}</span>`:''}`:'<span class="pos">Fully built</span>'}</div>`;}).join('')}</div>`;
}
function facWire(el){el.querySelectorAll('[data-fac]').forEach(b=>b.onclick=()=>{if(facBuild(b.dataset.fac))renderAll();});}

// ── A choice of offers: each fresh offer comes with an alternative (two at reputation 60+)
function stOffers(){
  const want=S.rep>=60?3:2;
  S.myF.forEach(f=>{
    const mine=()=>S.offers.filter(o=>o.fighter===f);
    if(!mine().length||mine().length>=want||mine().some(o=>o.forced||o.isRematch||o.callout)||!mine().some(o=>o.exp===S.week+2))return;
    const base=mine()[0],bk=base.dev||base.opp.rank>f.rank+5?'safe':base.opp.rank<f.rank-2?'step':'level';
    for(const k of {safe:['level','step'],step:['level','safe'],level:['step','safe']}[bk]){
      if(mine().length>=want)break;
      const opp=bxPickOpp(f,k);if(!opp)continue;
      const o=bxMakeOffer(f,opp,k,1);o.stAlt=true;o.exp=base.exp;if(k==='level'&&!o.isTitle)o.desc='ANOTHER OPTION — '+o.desc;
      const at=S.offers.lastIndexOf(mine()[mine().length-1]);S.offers.splice(at+1,0,o);
    }
  });
}

// ── Call-outs for your fighters, both ways
function stCallTargets(f,n){
  return (S.rankings[f.dIdx]||[]).filter(o=>o.rank<f.rank+8&&o.rank>=f.rank-20&&!bxCanCall(o,f)).map(o=>({o,p:bxCallChance(f,o)})).sort((a,b)=>(a.o.rank-b.o.rank)).slice(0,n);
}
function coTick(evts){
  if(!isStable())return;
  S.coIn=(S.coIn||[]).filter(c=>{if(c.exp>=S.week)return true;const f=fById(c.fid),o=fById(c.oid);
    if(f&&f.myFighter){f.starPower=Math.max(0,(f.starPower||0)-1.5);if(o)log(`📣 ${f.name} never answered ${o.name}'s call-out. "He's ducking me."`,'red');}return false;});
  if(S.coIn.length>=2)return;
  S.myF.forEach(f=>{
    if(S.coIn.length>=2||f.rank>60||f.bookedOnCard||S.card.some(c=>c.fa===f||c.fb===f)||S.coIn.some(c=>c.fid===f.id)||f.injury||Math.random()>.03)return;
    const c=(S.rankings[f.dIdx]||[]).filter(o=>bxOkOpp(f,o)&&Math.abs(o.rank-f.rank)<=12&&!holdsBeltIn(o,o.dIdx));
    if(!c.length)return;const o=c[rnd(c.length)];
    S.coIn.push({fid:f.id,oid:o.id,exp:S.week+2});
    log(`📣 ${o.name} (#${o.rank}) calls out your ${f.name}: "Bring him to me."`,'hot');if(evts)evts.push(`📣 ${o.name} calls out ${f.name}`);
  });
}
function coAnswer(c,yes){
  S.coIn=(S.coIn||[]).filter(x=>x!==c);const f=fById(c.fid),o=fById(c.oid);if(!f||!o)return;
  if(!yes){f.starPower=Math.max(0,(f.starPower||0)-1.5);log(`📣 ${f.name} ignores ${o.name}'s call-out.`,'red');return;}
  if(!f.myFighter||!bxOkOpp(f,o)||f.bookedOnCard){toast('That fight is off.','r');return;}
  const of=bxMakeOffer(f,o,o.rank<f.rank?'step':'level',1);of.purse=Math.round(of.purse*1.15/100)*100;of.desc='📣 CHALLENGE ACCEPTED — '+of.desc;of.callout=true;
  S.offers=S.offers.filter(x=>!(x.fighter===f&&!x.forced));S.offers.unshift(of);f.callOpp=o.id;boostStar(f,2);
  log(`📣 ${f.name} accepts ${o.name}'s challenge — the offer is on the table.`,'hot');
}
function coInbox(items){
  if(!isStable())return;
  (S.coIn||[]).forEach(c=>{const f=fById(c.fid),o=fById(c.oid);if(!f||!o)return;
    items.push({type:'urg',icon:'📣',title:`${o.name.toUpperCase()} (#${o.rank}) CALLS OUT ${f.name.toUpperCase()}`,desc:`${recTxt(o)} · rating ${rtgTxt(o)} vs your #${f.rank}, rating ${f.rating}. Answer by ${wkTxt(c.exp)} — ignoring him costs ${f.name.split(' ').pop()} with the fans.`,
      btns:[{l:'ACCEPT THE CHALLENGE',c:'g',fn:()=>coAnswer(c,true)},{l:'IGNORE',c:'r',fn:()=>coAnswer(c,false)}]});});
}
function stCallAfter(fight,result){
  const me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
  if(me.callOpp!==opp.id)return;me.callOpp=null;
  if(!result.draw&&result.winner===me)S.coWins=(S.coWins||0)+1;
}
// profile buttons: one of your fighters calls this man out, or your fighter picks a target
function stCallButtons(f,addBtn,done){
  if(!isStable())return;
  if(!f.myFighter){
    const mine=S.myF.filter(m=>m.dIdx===f.dIdx);if(!mine.length)return;
    const ok=mine.filter(m=>!bxCanCall(f,m));
    if(!ok.length){addBtn('',`📣 CALL-OUT — ${bxCanCall(f,mine[0])}`,()=>{},true);return;}
    ok.slice(0,3).forEach(m=>addBtn('o',`📣 ${m.name.split(' ').pop().toUpperCase()} CALLS HIM OUT (${Math.round(bxCallChance(m,f)*100)}% yes)`,()=>{bxCallOut(f,m);done();}));
  } else stCallTargets(f,3).forEach(({o,p})=>addBtn('o',`📣 CALL OUT #${o.rank} ${o.name} (${Math.round(p*100)}% yes)`,()=>{bxCallOut(o,f);done();}));
}

GOALS.push(
  {id:'fac1',  icon:'🏗',name:'Breaking Ground', desc:'Open your first gym facility',          mode:'stable',rw:{$:10000,r:1},chk:s=>Object.keys(FAC).some(k=>(s.fac?.[k]||0)>=1),pg:s=>({c:Object.keys(FAC).some(k=>(s.fac?.[k]||0)>=1)?1:0,m:1})},
  {id:'facall',icon:'🏟',name:'State of the Art', desc:'Every facility at level 3',             mode:'stable',rw:{$:50000,r:3},chk:s=>Object.keys(FAC).every(k=>(s.fac?.[k]||0)>=3),pg:s=>({c:Object.keys(FAC).reduce((t,k)=>t+(s.fac?.[k]||0),0),m:12})},
  {id:'stcall',icon:'📣',name:'Fighting Words',   desc:'Win a fight your fighter called for — or answered', mode:'stable',rw:{$:8000,r:1},chk:s=>(s.coWins||0)>=1,pg:s=>({c:Math.min(1,s.coWins||0),m:1})},
);
GUIDE.splice(3,0,['🏗 Building the gym (Stable)',`On the <b>Gym</b> page you can build four <b>facilities</b>, three levels each: strength & conditioning (faster training), a medical room (shorter injuries, less wear), a film room (sharper on fight night) and a media suite (star power grows faster). They cost money up front, take weeks to build, add upkeep, and the bigger levels need reputation. Each fresh <b>offer</b> now comes with an alternative — a step-up, a tune-up or another level fight — so you choose the opponent. And your fighters can <b>call people out</b> (from either fighter's profile), while rivals will call out yours: answer, or the fans notice.`]);
