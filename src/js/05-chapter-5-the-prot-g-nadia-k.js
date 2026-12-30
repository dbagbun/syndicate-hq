// ═══════════════════════════════════════════════
// CHAPTER 5 — THE PROTÉGÉ: Nadia Kross and Kross Promotions
// ═══════════════════════════════════════════════
const NADIA='Nadia Kross',KROSS='Kross Promotions';
ACTS[5]={name:'The Protégé',desc:'Vane\'s old matchmaker has gone out on her own. Nadia Kross is younger, smarter and patient — and she is building a fighter to take your place.'};
ACTS[6]={name:'Empire',desc:'Two rival empires have come at you and both have fallen. The sport is yours — for now.'};
const isKross=f=>f&&f.stable===KROSS&&!f.myFighter;
const krossFighters=()=>S.fighters.filter(isKross);
function krossBelts(){return krossFighters().reduce((c,f)=>c+getBelts(f.id).length,0);}
function krossTotals(){const k=S.story.kross||{me:0,kr:0};return{me:Math.round(k.me+myBeltCount()*3),kr:Math.round(k.kr+krossBelts()*3)};}
function isKrossFight(fight){return fight&&fight.isMine&&(isKross(fight.fa)||isKross(fight.fb));}
const heir=()=>S.story&&S.story.heirId?fById(S.story.heirId):null;
function callerName(c){return c&&c.caller==='nadia'?NADIA:VANE;}
function krossCall(type,text,choices,data={},expIn=3){
  const t=S.story;if(t.calls.some(c=>c.type===type))return null;
  const c={id:++t.seq,caller:'nadia',type,wk:S.week,exp:S.week+expIn,text,choices,data};
  t.calls.push(c);log(`📞 ${NADIA} is on the phone.`,'red');toast(`📞 ${NADIA} is calling…`,'r',5000);return c;
}
const krossHeat=n=>{const k=S.story.kross;k.heat=Math.max(0,Math.min(100,(k.heat||0)+n));};

function launchKross(evts){
  const t=S.story;t.act=5;t.act5Week=S.week;t.kross={me:0,kr:0,heat:0,cd:S.week+8};
  // she signs the best free agents and buys a couple of contracts
  const lk=lockedIds();
  const fa=S.fighters.filter(f=>!f.myFighter&&!f.stable&&!lk.has(f.id)).sort((a,b)=>fighterValue(b)-fighterValue(a)).slice(0,3);
  const bought=S.fighters.filter(f=>!f.myFighter&&f.stable&&f.stable!=='Iron Syndicate'&&!lk.has(f.id)&&!getBelts(f.id).length&&f.age<=28).sort((a,b)=>fighterValue(b)-fighterValue(a)).slice(0,2);
  [...fa,...bought].forEach(f=>{f.stable=KROSS;f.contract={until:S.week+80+rnd(60)};f.rivalInterest=false;});
  // the Heir: a hand-picked young star, in a division you care about
  const d=(S.myF.slice().sort((a,b)=>b.rating-a.rating)[0]||{dIdx:rnd(DIVS.length)}).dIdx;
  const h=newF({dIdx:d});
  ['power','speed','chin'].forEach(k=>h[k]=64+rnd(10));h.age=20;h.wins=8+rnd(4);h.losses=0;h.rating=Math.round((h.power+h.speed+h.chin)/3);h.peakRating=h.rating;
  h.pot=93+rnd(3);h.starPower=28;h.nick='The Heir';h.stable=KROSS;h.contract={until:S.week+400};h.heir=true;h.rH=[h.rating];h.wear=0;h.trait=TRAITS.prospect||h.trait;
  S.fighters.push(h);t.heirId=h.id;rebuildR();
  log(`📖 THE IRON SYNDICATE STORY — Chapter 5: The Protégé. ${NADIA} launches ${KROSS} and unveils her golden boy: ${h.name} (${h.wins}-0, ${DIVS[d].name}).`,'hot');
  if(evts)evts.push('📖 Chapter 5: The Protégé');
  krossCall('intro',`"${NADIA}. I ran Cyrus's matchmaking for nine years — every fight that made him money, I made. He's done. I'm not. I've signed ${[...fa,...bought].length} fighters this week, and I've got a kid called ${h.name} you're going to be hearing a lot about."`,
    [{k:'welcome',l:'"Welcome to the business."',d:'Cordial. Keeps things cool.'},{k:'scraps',l:'"Vane\'s leftovers. Good luck."',d:'Starts the heat.'},{k:'job',l:'"Come and work for me instead."',d:'Worth a try.'}],{},4);
}
function bookKrossFight(me,kf,kind){
  const d=me.dIdx,wk=S.week+(kind==='heir'?8:6);
  const purse=Math.round(calcPurse(Math.min(me.rank,kf.rank),d,kind==='heir'||isTF(me,kf,d))*(kind==='heir'?2:1.5));
  const fight={fa:me,fb:kf,purse,isMine:true,isTitle:isTF(me,kf,d),venue:null,fightWeek:wk,campWeeks:wk-S.week,heirFight:kind==='heir',krossCallout:kind==='callout',catchweight:me.dIdx!==kf.dIdx};
  S.card.push(fight);me.bookedOnCard=kf.bookedOnCard=true;S.offers=S.offers.filter(o=>o.fighter!==me);
  log(kind==='heir'?`👑 THE HEIR: ${me.name} vs ${kf.name}, ${wkTxt(wk)}${fight.catchweight?' (catchweight)':''}. Kross Promotions' future on the line.`:`⚔ ${KROSS} call-out accepted: ${me.name} vs ${kf.name}, ${wkTxt(wk)} — ${money(purse)} purse.`,'hot');
  return fight;
}
function krossChoice(c,k){
  const t=S.story,K=t.kross;const ch=c.choices.find(x=>x.k===k)||c.choices[0];let reply='';
  switch(c.type){
    case 'intro':
      if(k==='welcome')reply='"Polite. Cyrus said you would be."';
      else if(k==='scraps'){reply='"Leftovers win titles when someone knows what to do with them."';krossHeat(12);}
      else{reply=Math.random()<.5?'"Tempting. No."':'"Ask me again when you can afford me."';krossHeat(2);}
      break;
    case 'sweep':{
      const ids=c.data.ids.map(fById).filter(Boolean);
      if(k==='counter'&&ids[0]&&!ids[0].stable&&!ids[0].myFighter){ids.slice(1).forEach(f=>{if(!f.stable&&!f.myFighter){f.stable=KROSS;f.contract={until:S.week+90};}});reply='"Go on then. Outbid me."';setTimeout(()=>openDeal(ids[0],'sign'),50);}
      else{ids.forEach(f=>{if(!f.stable&&!f.myFighter){f.stable=KROSS;f.contract={until:S.week+90};}});K.kr+=3;reply='"Thank you for your cooperation."';}
      break;}
    case 'network':
      if(k==='add'&&S.tv&&S.tv.deal){S.tv.deal.fights++;S.tv.rel[S.tv.deal.net]=Math.min(100,S.tv.rel[S.tv.deal.net]+5);reply='"Matched me. Clever."';}
      else if(S.tv&&S.tv.deal){S.tv.rel[S.tv.deal.net]=Math.max(0,S.tv.rel[S.tv.deal.net]-15);reply='"They\'ll remember you didn\'t."';krossHeat(4);}
      else reply='"Noted."';
      break;
    case 'raid':
      reply=k==='fight'?'"Then pay him what he\'s worth."':'"He\'ll do well with us."';
      if(k==='fight'){const f=fById(c.data.fid);if(f&&f.myFighter)setTimeout(()=>openDeal(f,'resign'),50);}
      break;
    case 'callout':{
      const me=fById(c.data.me),kf=fById(c.data.kf);
      if(k==='yes'&&me&&kf&&freeMine(me)&&!kf.bookedOnCard){bookKrossFight(me,kf,'callout');reply='"Good. I\'ll bring the cameras."';}
      else if(k==='yes')reply='"Your man\'s busy. Another time."';
      else{reply='"I\'ll tell the press you ducked us."';gainRep(-2);krossHeat(6);}
      break;}
    case 'heir':{
      const me=fById(c.data.me),h=heir();
      if(k==='accept'&&me&&h&&freeMine(me)&&!h.bookedOnCard){t.heirFightOn=true;bookKrossFight(me,h,'heir');reply='"Then we\'ll find out together."';}
      else if(k==='accept'){reply='"Your man\'s not ready? I\'ll call back."';K.cdHeir=S.week+4;}
      else{reply='"Scared of a twenty-year-old. I\'ll make sure everyone knows."';gainRep(-6);krossHeat(10);K.cdHeir=S.week+16;}
      break;}
    case 'vanetip':reply=k==='thanks'?'"Don\'t thank me. Beat her."':'"Suit yourself."';break;
    default:reply='';
  }
  t.calls=t.calls.filter(x=>x!==c);
  S.story.log.unshift({wk:S.week,who:c.caller==='nadia'?'Kross':'Vane',vane:c.text,you:ch.l,reply});if(S.story.log.length>30)S.story.log.pop();
  log(`📞 You to ${callerName(c)}: ${ch.l} — ${reply}`,'blue');
  chkGoals();
}
function krossFightHook(fight,result){
  const t=S.story,K=t.kross;const me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
  const won=result.winner===me;
  if(won)K.me+=5+(fight.heirFight?20:0);else K.kr+=5+(fight.heirFight?20:0);
  t.results.unshift({wk:S.week,me:me.name,ir:opp.name,won,method:result.method,showdown:!!fight.heirFight,rival:'Kross'});if(t.results.length>20)t.results.pop();
  if(!fight.heirFight){if(won&&Math.random()<.6)krossCall('loss1',`"That one's on me — wrong fight, wrong night. I don't make the same mistake twice."`,[{k:'a',l:'"You just did."',d:''},{k:'b',l:'Say nothing',d:''}]);return;}
  t.heirFightOn=false;
  if(won){
    t.act=6;t.flags.heirBeaten=true;
    const fs=krossFighters();fs.forEach(f=>{f.stable=null;f.contract=null;f.rivalInterest=true;f.heir=false;});
    gainRep(12);
    log(`👑 ${me.name} beats ${opp.name}. ${KROSS} folds — all ${fs.length} of its fighters are free agents, ${opp.name} included.`,'hot');
    krossCall('fold',`"You beat him. Clean. I built that kid for three years and you took him apart in one night. ${KROSS} is done — the contracts are released, all of them. ${opp.name} included. If I were you, I'd sign him before somebody smarter does."`,[{k:'a',l:'"I will. Thank you, Nadia."',d:''},{k:'b',l:'"Tell Cyrus I said hello."',d:''}],{},4);
  } else {
    K.cdHeir=S.week+26;gainRep(-5);
    log(`💔 ${opp.name} beats ${me.name}. ${NADIA}'s Heir is the real thing.`,'red');
    krossCall('heirwin',`"Now everyone knows. Give him six months and he'll be a world champion. Give me a year and so will half my stable. When you want to try again, call."`,[{k:'a',l:'"Six months."',d:''},{k:'b',l:'Hang up',d:''}],{},4);
  }
}
function chapter5Tick(evts){
  const t=S.story;
  if(t.act===4){
    const base=t.act4Week||((t.cd&&t.cd.vane)?t.cd.vane-20:S.week);
    if(!t.flags.vaneTip&&S.week>=base+16){t.flags.vaneTip=1;
      t.calls.push({id:++t.seq,type:'vanetip',wk:S.week,exp:S.week+4,text:'"One more phone call from an old man. My matchmaker — Nadia Kross — is going out on her own. She learned everything from me, including the things I never had the stomach for. Watch your back."',choices:[{k:'thanks',l:'"Thanks for the warning, Cyrus."',d:''},{k:'ignore',l:'Hang up',d:''}],data:{},caller:'vane'});
      toast(`📞 ${VANE} is calling…`,'r',5000);}
    if(S.week>=base+22)launchKross(evts);
    return;
  }
  if(t.act!==5)return;
  const K=t.kross,h=heir();
  if(h&&S.week%4===0&&h.rating<h.pot&&Math.random()<.6){const k=pick(['power','speed','chin']);h[k]=Math.min(99,h[k]+1);h.rating=Math.round((h.power+h.speed+h.chin)/3);}
  // her moves
  if(!t.heirFightOn&&S.week>=(K.cd||0)&&Math.random()<.3+(K.heat||0)/300){
    K.cd=S.week+8+rnd(5);
    const moves=['sweep','callout'];if(S.tv)moves.push('network');
    const A=S.academy,am=A&&A.level?A.squad.filter(a=>a.age>=18&&!A.calls.some(c=>c.id===a.id)).sort((a,b)=>(b.star-a.star)||(amR(b)-amR(a)))[0]:null;
    const yp=S.myF.filter(f=>isProspect(f)&&f.contract&&!S.poach.some(p=>p.fid===f.id)).sort((a,b)=>potOf(b)-potOf(a))[0];
    if(am||yp)moves.push('raid','raid');
    const m=pick(moves);
    if(m==='sweep'){const lk=lockedIds();const ids=S.fighters.filter(f=>!f.myFighter&&!f.stable&&!lk.has(f.id)).sort((a,b)=>fighterValue(b)-fighterValue(a)).slice(0,2).map(f=>f.id);
      if(ids.length)krossCall('sweep',`"I'm signing ${ids.map(i=>fById(i).name).join(' and ')} this week. Just so you hear it from me first."`,[{k:'counter',l:`Make ${fById(ids[0]).name} a counter-offer`,d:'Opens contract talks. She takes the other one.'},{k:'let',l:'"Go ahead."',d:'She signs both.'}],{ids});}
    else if(m==='network'){
      if(S.tv.deal){const n=netById(S.tv.deal.net);krossCall('network',`"${n.name} want more fights than you're giving them. I've offered to fill the gap. Unless you'd like to?"`,[{k:'add',l:'Add a fight to your deal',d:'One more fight owed; relationship +5.'},{k:'ignore',l:'"They\'re happy with us."',d:`${n.name} relationship −15.`}]);}
      else{const ns=NETWORKS.filter(n=>netStatus(n).k==='open'&&n.id!=='pulse');if(ns.length){const n=pick(ns);t.krossNet=n.id;log(`📺 ${KROSS} signs an exclusive deal with ${n.name}.`,'red');}}
    }
    else if(m==='raid'){
      if(am){A.calls.push({id:am.id,type:'poach',by:KROSS,loyalty:Math.round((2500+am.star*450)/500)*500,exp:S.week+3});
        krossCall('raid',`"Your amateur ${am.name} has a future. I've told him it's with me. He's thinking about it."`,[{k:'leave',l:'"He\'s staying put."',d:'Answer him from the Academy tab.'}],{});}
      else if(yp){const a=fighterAsk(yp,'sign');S.poach.push({fid:yp.id,by:KROSS,bonus:Math.round(a.bonus*1.35/500)*500,cut:Math.max(.12,Math.round((a.maxCut-.05)*100)/100),wage:Math.round(a.wage*1.2/10)*10,fights:a.fights,week:S.week,exp:S.week+3});
        krossCall('raid',`"${yp.name} is the best young fighter you've got. I've made him an offer that says so."`,[{k:'fight',l:'Beat her offer',d:'Opens contract talks.'},{k:'leave',l:'"Good luck."',d:'Answer it from the Market tab.'}],{fid:yp.id});}
    }
    else if(m==='callout'){
      let pair=null;S.myF.filter(freeMine).forEach(me=>krossFighters().filter(k=>!k.heir&&k.dIdx===me.dIdx&&!k.bookedOnCard&&!lockedIds().has(k.id)).forEach(k=>{if(!pair||Math.abs(me.rating-k.rating)<Math.abs(pair.me.rating-pair.k.rating))pair={me,k};}));
      if(pair)krossCall('callout',`"${pair.k.name} wants ${pair.me.name}. Half again on the usual purse, my cameras, your fighter. Yes or no?"`,[{k:'yes',l:'"Make it."',d:`${pair.me.name} vs ${pair.k.name} in 6 weeks, purse ×1.5.`},{k:'no',l:'"No."',d:'She tells the press you ducked her.'}],{me:pair.me.id,kf:pair.k.id});
    }
  }
  // the Heir is ready
  if(h&&!t.heirFightOn&&S.week>=(K.cdHeir||0)&&(h.rank<=3||S.week>=(t.act5Week||0)+80)&&!t.calls.some(c=>c.type==='heir')){
    const me=S.myF.filter(f=>freeMine(f)&&f.dIdx===h.dIdx).sort((a,b)=>b.rating-a.rating)[0]||S.myF.filter(freeMine).sort((a,b)=>b.rating-a.rating)[0];
    if(me&&!h.bookedOnCard&&!lockedIds().has(h.id))krossCall('heir',`"Everyone wants to know if my kid is real. Let's find out. ${h.name} against ${me.name}${me.dIdx!==h.dIdx?' at a catchweight':''}. If he wins, the sport knows who's next. If he loses — I fold ${KROSS} and release every contract I own."`,
      [{k:'accept',l:'"You\'re on."',d:`${me.name} vs ${h.name} in 8 weeks. Win and ${KROSS} folds.`},{k:'decline',l:'"Not yet."',d:'Reputation −6. She\'ll ask again.'}],{me:me.id},4);
    else K.cdHeir=S.week+3;
  }
  if(t.heirFightOn&&!S.card.some(c=>c.heirFight)){t.heirFightOn=false;K.cdHeir=S.week+10;log(`The Heir fight is off — ${NADIA} will set it up again.`,'red');}
}
function renderKross(){
  const t=S.story,K=t.kross||{},T=krossTotals(),h=heir(),tot=Math.max(1,T.me+T.kr),mp=Math.round(T.me/tot*100);
  return `<section class="vane" style="background:linear-gradient(135deg,#0f1a2a,var(--panel));border-color:#1d3a5a">
    <div class="vane-mono" style="background:#183a63;border-color:#3B8FE0">NK</div>
    <div style="flex:1;min-width:0"><div class="vane-ch">Chapter ${t.act}: ${ACTS[t.act].name}</div><div class="vane-desc">${ACTS[t.act].desc}</div>
      ${t.act===5?`<div class="vane-heat"><span>Heat between you and ${NADIA}</span><div><i style="width:${Math.round(K.heat||0)}%"></i></div><b>${Math.round(K.heat||0)}</b></div>`:''}</div></section>
  ${t.calls.length?`<h3 class="hh">On the line</h3>`+t.calls.map(c=>`<div class="call"${c.caller==='nadia'?' style="border-left-color:#3B8FE0;border-color:#1d3a5a"':''}><div class="call-who"${c.caller==='nadia'?' style="color:#6fb0f0"':''}>📞 ${callerName(c)} · answer by ${wkTxt(c.exp)}</div><div class="call-q">${c.text}</div><div class="call-ch">${c.choices.map(x=>`<button class="evch-btn" data-sc="${c.id}:${x.k}"><b>${x.l}</b>${x.d?`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim2)">${x.d}</div>`:''}</button>`).join('')}</div></div>`).join(''):''}
  ${t.act===5?`<h3 class="hh">The new war</h3>
  <div class="war"><div class="war-side me"><b>${T.me}</b>You</div><div class="war-bar" style="background:#3B8FE0"><i style="width:${mp}%"></i></div><div class="war-side ir"><b style="color:#6fb0f0">${T.kr}</b>${KROSS}</div></div>
  ${h?`<div class="call" style="border-left-color:#3B8FE0;border-color:#1d3a5a;margin-top:12px"><div class="call-who" style="color:#6fb0f0">👑 The Heir</div><div class="call-q" style="font-style:normal"><b>${h.name}</b> — ${h.wins}-${h.losses}${h.draws?'-'+h.draws:''}, ${DIVS[h.dIdx].name} #${h.rank}, rating ${rtgTxt(h)}, age ${h.age}. ${h.rank<=3?'He\'s ready. She\'ll call.':`She'll put him in with your best once he's top 3 (or by ${wkTxt((t.act5Week||0)+80)}).`}</div></div>`:''}
  <h3 class="hh" style="margin-top:12px">${KROSS} fighters</h3>${krossFighters().sort((a,b)=>a.rank-b.rank).map(f=>`<button class="hs-row" data-hf="${f.id}"><span class="hs-n">${nbf(f.nat)} ${f.name}${f.heir?' <em style="background:#3B8FE0">THE HEIR</em>':''}${getBelts(f.id).length?` <em>${getBelts(f.id).map(b=>b.org).join(' ')}</em>`:''}</span><span class="hs-m">${DIVS[f.dIdx].abbr} #${f.rank} · ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</span><span class="hs-s">${rtgTxt(f)}</span></button>`).join('')}`:''}
  <h3 class="hh" style="margin-top:18px">Before her: Iron Syndicate</h3>`;
}

// ═══════════════════════════════════════════════
// HOME CROWDS — every fight happens somewhere, and the crowd picks a side
// ═══════════════════════════════════════════════
const CITIES={
  US:['Las Vegas','New York','Los Angeles','Atlantic City','Houston','Philadelphia'],MX:['Mexico City','Guadalajara','Monterrey','Tijuana','Culiacán'],
  UK:['London','Manchester','Cardiff','Glasgow','Sheffield','Liverpool'],RU:['Moscow','Yekaterinburg','St Petersburg'],UA:['Kyiv','Lviv','Kharkiv'],
  KZ:['Astana','Almaty'],PH:['Manila','Cebu','General Santos'],JP:['Tokyo','Osaka','Yokohama'],NG:['Lagos','Abuja'],GH:['Accra','Kumasi'],
  AU:['Sydney','Melbourne','Brisbane','Perth'],BR:['São Paulo','Rio de Janeiro'],PR:['San Juan','Bayamón'],IE:['Dublin','Cork','Limerick'],
  DE:['Berlin','Hamburg','Munich'],FR:['Paris','Marseille','Lyon'],CO:['Barranquilla','Cartagena','Medellín'],DR:['Santo Domingo','Santiago'],
  VE:['Caracas','Maracaibo'],JM:['Kingston','Montego Bay'],TH:['Bangkok','Pattaya'],CM:['Yaoundé','Douala'],AR:['Buenos Aires','Córdoba'],
};
// Cuban pros can't box at home — Miami is their home crowd. Others travel with big communities behind them.
const DIASPORA={
  'Miami':{CU:1,VE:.4,CO:.4,PR:.3,DR:.3},'New York':{PR:.7,DR:.6,IE:.4,JM:.3},'Los Angeles':{MX:.6,PH:.2},'Las Vegas':{MX:.4,PH:.2},
  'Houston':{MX:.5},'Philadelphia':{PR:.3},'London':{IE:.35,GH:.3,NG:.3,JM:.3},'Liverpool':{IE:.3},'Glasgow':{IE:.2},
};
const FIGHT_CAPITALS=[{code:'US',city:'Las Vegas'},{code:'US',city:'Las Vegas'},{code:'US',city:'New York'},{code:'UK',city:'London'}];
const natName=c=>(NATIONS.find(n=>n.code===c)||{}).name||c;
const surname=f=>f.name.split(' ').slice(-1)[0];

function hometown(f){
  const c=f.nat.code;
  if(!f.hometown||(c!=='CU'&&CITIES[c]&&!CITIES[c].includes(f.hometown)))f.hometown=c==='CU'?'Miami':pick(CITIES[c]||['Las Vegas']);
  return{code:c==='CU'||!CITIES[c]?'US':c,city:f.hometown};
}
function support(f,loc){
  if(!f||!loc)return 0;
  if(hometown(f).city===loc.city)return 1;
  const c=f.nat.code;
  if(c!=="CU"&&loc.code===c)return .7;
  return (DIASPORA[loc.city]||{})[c]||0;
}
const crowdLean=(fa,fb,loc)=>Math.max(-1,Math.min(1,support(fa,loc)-support(fb,loc)));
function drawOf(f){return (f.starPower||0)+f.rating*.4+(holdsBeltIn(f,f.dIdx)?25:0)+(f.myFighter?S.rep*.15:0);}
function pickLoc(a,b,big){
  if(big&&Math.random()<.35)return{...pick(FIGHT_CAPITALS)};
  const da=drawOf(a),db=drawOf(b);
  const host=Math.random()<(da>db?.72:da<db?.28:.5)?a:b;
  return hometown(host);
}
function fightLoc(fight){
  if(!fight.loc){
    const me=fight.fa.myFighter?fight.fa:fight.fb.myFighter?fight.fb:null;
    fight.loc=(fight.promoter==='player'||fight.venue&&!fight.promoter)&&me?hometown(me):pickLoc(fight.fa,fight.fb,fight.isTitle);
  }
  return fight.loc;
}
// How the crowd sees it from one fighter's side
function crowdTag(me,opp,loc){
  const sm=support(me,loc),so=support(opp,loc),lean=Math.round((sm-so)*100)/100;
  const pct=Math.round(50+Math.max(-1,Math.min(1,lean))*42);
  if(sm>=.7&&lean>=.3)return{tag:'HOME',short:'Home crowd',cls:'ct-home',txt:`${sm>=1?'Hometown':'Home'} crowd — ${pct}% behind ${surname(me)}`,pct};
  if(so>=.7&&lean<=-.3)return{tag:'AWAY',short:'Away — hostile',cls:'ct-away',txt:`Hostile crowd — ${100-pct}% behind ${surname(opp)}`,pct};
  if(lean>=.2)return{tag:'FRIENDLY',short:'Friendly crowd',cls:'ct-home',txt:`Friendly crowd — ${pct}% behind ${surname(me)}`,pct};
  if(lean<=-.2)return{tag:'UNFRIENDLY',short:'Leans his way',cls:'ct-away',txt:`Crowd leans to ${surname(opp)} — ${100-pct}% for him`,pct};
  return{tag:'NEUTRAL',short:loc&&loc.city==='Las Vegas'?'Fight capital':'Neutral',cls:'ct-neu',txt:'Neutral crowd — split down the middle',pct};
}
function locLabel(loc){return `${flag(loc.code)} <b>${loc.city}</b><span class="loc-cty">${natName(loc.code)}</span>`;}

// Gate for a promoted show: a local hero sells tickets; Vegas sells them dearer but costs more
function crowdGate(v,loc,fa,fb,jit=0){
  const vegas=!!loc&&loc.city==='Las Vegas';
  const sup=loc?Math.max(support(fa,loc),support(fb,loc)):0;
  const fill=Math.min(.98,(.3+(S.rep/100)*.6)*(1+.22*sup)+jit);
  const att=Math.round(v.cap*fill),tick=Math.round(v.tick*(vegas?1.25:1));
  return{att,rev:att*tick,rent:Math.round(v.rent*(vegas?1.2:1)),sup,vegas};
}

// In the ring
function crowdInit(fs,fight){
  const loc=fight?fightLoc(fight):pickLoc(fs.fa,fs.fb,false);
  const pk=f=>persona(f).k,sa=support(fs.fa,loc)+(pk(fs.fa)==='hero'?.15:pk(fs.fa)==='villain'?-.1:0),sb=support(fs.fb,loc)+(pk(fs.fb)==='hero'?.15:pk(fs.fb)==='villain'?-.1:0),lean=Math.max(-1,Math.min(1,sa-sb));
  fs.loc=loc;fs.lean=lean;
  fs.sides.a.homeEdge=Math.max(0,lean);fs.sides.b.homeEdge=Math.max(0,-lean);
  ['a','b'].forEach(k=>{fs.sides[k].morale*=1+.01*fs.sides[k].homeEdge;});
  return fs;
}
const CROWD_HOME=[
  (a,c)=>`The ${c} crowd erupts — every shot ${a} lands brings the house down!`,
  (a,c)=>`"${a.toUpperCase()}! ${a.toUpperCase()}!" — the chant rolls round the arena in ${c}.`,
  (a,c)=>`${a} feeds off the noise and walks forward behind the jab. ${c} is loving this.`,
  (a,c)=>`Flags waving all over ${c} as ${a} lets his hands go!`,
];
const CROWD_AWAY=[
  (a,c)=>`Boos rain down on ${a} — ${c} didn't pay to watch him do well.`,
  (a,c)=>`${a} lands clean and the arena goes quiet. Nobody in ${c} came to see that.`,
  (a,c)=>`Whistles and jeers every time ${a} throws. He's boxing the crowd as well as the man.`,
];
function crowdLine(fs,x,comm){
  if(!fs.loc||Math.abs(fs.lean||0)<.3||Math.random()>.14)return comm;
  const att=fs.sides[x],nm=surname(att.f);
  return att.homeEdge>0?pick(CROWD_HOME)(nm,fs.loc.city):pick(CROWD_AWAY)(nm,fs.loc.city);
}
function crowdHUD(fs){
  if(!fs.loc)return '';
  const l=fs.lean||0;if(Math.abs(l)<.2)return ' · NEUTRAL CROWD';
  const f=l>0?fs.fa:fs.fb;return ` · CROWD ${Math.round(50+Math.abs(l)*42)}% ${surname(f).toUpperCase()}`;
}

// Offers and the pre-fight screen
function offerLoc(o){if(!o.loc)o.loc=pickLoc(o.fighter,o.opp,o.isTitle);return o.loc;}
function offerLocHTML(o,i){
  const L=offerLoc(o),c=crowdTag(o.fighter,o.opp,L);
  const canHome=c.tag==='AWAY'&&!o.counter&&!o.forced&&!o.isRematch&&!o.homeTried;
  return `<span class="of-loc">📍 ${locLabel(L)} <span class="ct ${c.cls}">${c.tag}</span> <span class="loc-txt">${c.txt}${o.awayPrem?' · +15% to go into his backyard':''}${o.homeSwap?' · moved to your fighter\'s hometown':''}</span>${canHome?` <button class="btn b" data-home="${i}" style="font-size:calc(12px * var(--fs,1));padding:2px 8px">BRING IT HOME</button>`:''}</span><br/>`;
}
function bringHome(o){
  o.homeTried=true;
  const mine=drawOf(o.fighter),theirs=drawOf(o.opp);
  if(mine<theirs*.7){toast(`${o.opp.name}'s people won't travel — he's the bigger draw.`,'r',3500);return;}
  o.loc=hometown(o.fighter);
  o.purse=Math.round(o.purse/(o.awayPrem?1.15:1)*.85/100)*100;o.awayPrem=false;o.homeSwap=true;
  toast(`They'll come to ${o.loc.city} — for a smaller purse.`,'g',3500);
  log(`📍 ${o.fighter.name} vs ${o.opp.name} moved to ${o.loc.city} — purse cut to ${money(o.purse)}.`,'blue');
}
function locPF(fight,fa,fb){
  const L=fightLoc(fight),me=fa.myFighter?fa:fb.myFighter?fb:fa,opp=me===fa?fb:fa,c=crowdTag(me,opp,L);
  const note=c.tag==='AWAY'?'Close rounds lean his way. Win clearly — or stop him.'
    :c.tag==='HOME'?'Close rounds lean your way, and the noise lifts him.'
    :c.tag==='UNFRIENDLY'?'The crowd and the judges lean slightly his way.':c.tag==='FRIENDLY'?'A friendly crowd — a small edge in close rounds.':'Nobody gets a gift tonight.';
  return `<div class="pf-sec"><div class="pf-sec-title">LOCATION</div>
    <div class="pf-row"><span class="pf-lbl">${locLabel(L)}</span><span class="pf-val ${c.cls}">${c.tag}</span></div>
    <div class="crowd-bar"><div class="cb-a" style="width:${me===fa?c.pct:100-c.pct}%"></div></div>
    <div class="pf-row"><span class="pf-lbl">${c.txt}</span></div>
    <div class="pf-row"><span class="pf-lbl" style="color:var(--dim)">${note}</span></div></div>`;
}
function locChip(fight){
  const L=fightLoc(fight),me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa,c=crowdTag(me,opp,L);
  return `<span class="loc-chip">${flag(L.code)} ${L.city} <span class="ct ${c.cls}">${c.tag}</span></span>`;
}

// After the fight: hero's welcomes, silenced crowds and hometown decisions
function homeAfter(fight,res){
  if(res&&res.draw)return;
  if(!fight.isMine||!res||!res.loc)return;
  const me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
  const L=res.loc,city=L.city,sm=support(me,L),so=support(opp,L),won=res.winner===me;
  const home=sm>=.7&&sm-so>=.29,away=so>=.7&&so-sm>=.29;
  me.hr=me.hr||{hw:0,hl:0,aw:0,al:0};
  if(home){won?me.hr.hw++:me.hr.hl++;}else if(away){won?me.hr.aw++:me.hr.al++;}
  if(home&&won){boostStar(me,3);adjM(me,5);log(`🏠 Hero's welcome — ${city} goes wild for ${me.name}.`,'blue');}
  else if(home){adjM(me,-6);log(`🏠 Heartbreak in ${city} — ${me.name} loses in front of his own people.`,'red');}
  else if(away&&won){boostStar(me,4);adjM(me,4);gainRep(1);log(`✈ ${me.name} silences ${city} — a win in ${opp.name}'s backyard.`,'blue');}
  if(/Decision/.test(res.method)){
    const w=res.winner,l=res.loser,pW=w===res.fa?res.punchesA:res.punchesB,pL=l===res.fa?res.punchesA:res.punchesB;
    const uL=pL.units??pL.landed,uW=pW.units??pW.landed;   // the cleaner work, not just the busier hands
    if(pL.landed>pW.landed*1.15&&((support(w,L)-support(l,L)>=.5&&uL>uW*1.3&&res.method!=='Unanimous Decision')||uL>uW*1.6)){
      boostStar(l,3);res.robbery=true;robberyAfter(fight,res,me,l===me);
      if(l===me){adjM(me,-5);gainRep(1);log(`⚖ ROBBERY IN ${city.toUpperCase()}! ${me.name} out-landed ${w.name} ${pL.landed}–${pW.landed} and still lost the ${res.method.toLowerCase()}. The fans saw it — his stock rises anyway.`,'red');}
      else log(`⚖ ${support(w,L)>support(l,L)?'Hometown':'Controversial'} decision in ${city} — ${l.name} out-landed ${me.name} ${pL.landed}–${pW.landed} but the cards went our way. Nobody's calling it clean.`,'purple');
    }
  }
}

// ═══════════════════════════════════════════════
// ROBBERY FALLOUT — protests, call-outs, ducked rematches and grudge fights
// ═══════════════════════════════════════════════
const JUDGE_NAMES=['Harold Pike','Doreen Walsh','Marco Testa','Ray Kellerman','Lucille Boyd','Tomas Rinaldi','Gordon Asher','Evelyn Marsh','Burt Calloway','Nina Ferro','Stan Wexler','Agnes Delacroix'];
function wideCard(res){
  const w=res.winner===res.fa?'a':'b',l=w==='a'?'b':'a';
  const j=(res.judges||[]).map(j=>({a:j.tA,b:j.tB,n:j.name})).sort((x,y)=>(y[w]-y[l])-(x[w]-x[l]))[0];
  if(!j)return null;
  const J=offByName(j.n);if(J)J.contro=(J.contro||0)+1;
  return{hi:j[w],lo:j[l],judge:J?J.name:pick(JUDGE_NAMES),jid:J?J.id:null};
}
const landedOf=(res,f)=>(f===res.fa?res.punchesA:res.punchesB)?.landed||0;
const protestCost=d=>Math.max(3000,Math.round((d.purse||0)*.08/500)*500);

function robberyAfter(fight,res,me,mineRobbed){
  S.disputes=S.disputes||[];
  const opp=me===fight.fa?fight.fb:fight.fa,wc=wideCard(res);
  addFeud(me,opp,40);
  if(wc)log(`📋 Judge ${wc.judge} scored it ${wc.hi}–${wc.lo} for ${res.winner.name}.`,mineRobbed?'red':'purple');
  S.disputes=S.disputes.filter(d=>d.fid!==me.id);
  cstat(mineRobbed?'robbed':'gift');
  S.disputes.push({id:++S.decSeq,type:mineRobbed?'robbed':'gift',fid:me.id,oid:opp.id,city:res.loc.city,title:!!fight.isTitle,
    card:wc,landed:[landedOf(res,me),landedOf(res,opp)],method:res.method,purse:fight.purse||0,created:S.week,exp:S.week+3,stage:'open'});
}
function worldRobbery(res){
  if(!res||!/Decision/.test(res.method)||!res.loc)return;
  const w=res.winner,l=res.loser,lw=landedOf(res,w),ll=landedOf(res,l);
  if(!(ll>lw*1.15&&support(w,res.loc)-support(l,res.loc)>=.5||ll>lw*1.35))return;
  boostStar(l,2);addFeud(w,l,25);
  const J=blameJudge(res);
  log(`⚖ Controversy in ${res.loc.city}: ${w.name} gets the ${res.method.toLowerCase()} over ${l.name}, who out-landed him ${ll}–${lw}.${J?` Judge ${J.name}'s card is the talk of boxing.`:''}`,'world');
  if(J&&J.contro>=3&&Math.random()<.4){standDown(J,26);log(`⚖ ${J.name} is stood down for six months after another disputed card.`,'world');}
}

// A rematch offer with bad blood behind it. Returns false if the fighter can't take it yet.
function grudgeOffer(me,opp,where,mult,why,forced,tag){
  if(!opp||opp.retired||!S.fighters.includes(opp)||!me.myFighter)return true;
  if(me.bookedOnCard||me.injury||opp.bookedOnCard)return false;
  const d=me.dIdx,isT=me.dIdx===opp.dIdx&&isTF(me,opp,d);
  const fw=Math.max(S.week+8,me.coolUntil+3,opp.coolUntil+3);
  const purse=Math.round(calcPurse(Math.min(me.rank||40,opp.rank||40),d,isT)*mult/100)*100;
  // a rematch already on the table (a clause, or an order) just picks up the bad blood
  const ex=S.offers.find(o=>o.fighter===me&&o.isRematch&&o.opp===opp);
  if(ex){ex.grudge=ex.grudge||why;ex.purse=Math.max(ex.purse,purse);return true;}
  if(S.offers.some(o=>o.fighter===me&&o.forced))return false;
  const loc=where==='home'?hometown(me):{...pick(FIGHT_CAPITALS)};
  S.offers=S.offers.filter(o=>o.fighter!==me);
  S.offers.push({fighter:me,opp,purse,desc:`${forced?'COMMISSION-ORDERED':(tag||'GRUDGE')}${tag?'':' REMATCH'} — ${me.name} vs ${opp.name} ${tag?'III':'II'}${isT?' · '+DIVS[d].name+' title':''}`,
    wl:0,eligible:true,isTitle:isT,fw,cw:fw-S.week,exp:S.week+4,counter:false,isRematch:true,grudge:why,loc,forced:!!forced});
  toast(`🔥 Grudge rematch on the table: ${me.name} vs ${opp.name} II`,'o',5000);
  return true;
}

function disputeChoice(id,k){
  const d=(S.disputes||[]).find(x=>x.id===id);if(!d)return;
  const me=fById(d.fid),opp=fById(d.oid);if(!me){S.disputes=S.disputes.filter(x=>x!==d);return;}
  const done=()=>{S.disputes=S.disputes.filter(x=>x!==d);};
  const later=(stage,wks=1)=>{d.stage=stage;d.resolve=S.week+wks;};
  if(d.type==='robbed'){
    if(k==='protest'){const c=protestCost(d);if(S.cash<c){toast(`A formal protest costs ${money(c)} in legal fees.`,'r');return;}
      ledger(`Protest to the commission — ${me.name}`,-c);later('protest');log(`⚖ You file a formal protest over ${me.name}'s loss in ${d.city}. The commission will review the cards.`,'blue');}
    else if(k==='public'){later('public');boostStar(me,2);log(`📣 ${me.name} goes public: "Everybody saw it. Give me the rematch, ${opp?surname(opp):'champ'}. Anywhere but ${d.city}."`,'blue');}
    else{adjM(me,-3);done();log(`${me.name} swallows it and moves on. It still stings.`,'');}
  } else {
    if(k==='grant'){gainRep(1);if(grudgeOffer(me,opp,'neutral',1.3,'gift'))done();else later('await',0);d.where='neutral';d.mult=1.3;log(`🤝 You give ${opp?opp.name:'them'} the rematch on neutral ground. Classy — and it'll sell.`,'blue');}
    else if(k==='home'){
      if(Math.random()<.5){if(grudgeOffer(me,opp,'home',1.15,'gift'))done();else{later('await',0);d.where='home';d.mult=1.15;}log(`${opp?opp.name:'They'} will come to ${hometown(me).city} for the rematch. Bold of him.`,'blue');}
      else{boostStar(me,-2);done();log(`${opp?opp.name:'They'} won't come to ${hometown(me).city}: "He knows he lost. Neutral ground or nothing." The press sides with him.`,'red');}}
    else{boostStar(me,-4);gainRep(-1);if(opp)boostStar(opp,3);
      log(`🦆 ${me.name} won't give ${opp?opp.name:'him'} a rematch. "Ducking" is the word on every boxing show this week.`,'red');
      if(d.title&&opp&&Math.random()<.5){if(grudgeOffer(me,opp,'neutral',1.2,'gift',true)){log(`⚖ The sanctioning body steps in and orders an immediate rematch.`,'red');}}
      done();}
  }
}

function disputeTick(){
  S.disputes=S.disputes||[];
  S.disputes.slice().forEach(d=>{
    const me=fById(d.fid),opp=fById(d.oid);
    if(!me||!me.myFighter){S.disputes=S.disputes.filter(x=>x!==d);return;}
    if(d.stage==='open'&&S.week>=d.exp){disputeChoice(d.id,d.type==='robbed'?'move':'grant');return;}
    if(d.stage==='await'){if(grudgeOffer(me,opp,d.where||'neutral',d.mult||1.3,d.type)||S.week>d.created+14)S.disputes=S.disputes.filter(x=>x!==d);return;}
    if(d.stage==='protest'&&S.week>=d.resolve){
      const r=Math.random(),jn=d.card?d.card.judge:'one of the judges';
      if(!d.title&&r<.12){
        me.losses=Math.max(0,me.losses-1);if(opp){const hk=(opp.hist||[]).find(x=>x.r==='W'&&x.opp===me.name);if(hk&&isKO(hk.method))opp.kos=Math.max(0,koOf(opp)-1);opp.wins=Math.max(0,opp.wins-1);koOf(opp);}
        const h=(me.hist||[]).find(x=>x.r==='L'&&opp&&x.opp===opp.name);if(h){h.r='NC';h.method='No Contest';}
        const ho=opp&&(opp.hist||[]).find(x=>x.r==='W'&&x.opp===me.name);if(ho){ho.r='NC';ho.method='No Contest';}
        adjM(me,6);gainRep(1);log(`⚖ OVERTURNED. The commission rules ${me.name}'s loss in ${d.city} a No Contest — the scorecards were added up wrong. It almost never happens.`,'blue');
        S.disputes=S.disputes.filter(x=>x!==d);
      } else if(r<(d.title?.6:.5)){
        standDown(d.card&&offById(d.card.jid),26);
        log(`⚖ The commission finds the scoring "inconsistent" — Judge ${jn} is stood down for six months and an immediate rematch is ordered.`,'blue');
        d.type='robbed';d.where='neutral';d.mult=1.3;d.stage='await';disputeTick1(d);
      } else {
        const quiet=Math.random()<.5;if(quiet)standDown(d.card&&offById(d.card.jid),10);
        adjM(me,-3);log(`⚖ Protest rejected. The commission says the result stands${quiet?`, though Judge ${jn} is quietly left off the rota for a while`:''}.`,'red');
        S.disputes=S.disputes.filter(x=>x!==d);
      }
      return;
    }
    if(d.stage==='public'&&S.week>=d.resolve){
      if(!opp||opp.retired){S.disputes=S.disputes.filter(x=>x!==d);return;}
      if(Math.random()<.65){log(`🔥 ${opp.name} takes the bait: "Fine. I'll beat him twice." The rematch is on.`,'blue');d.where='neutral';d.mult=1.3;d.stage='await';disputeTick1(d);}
      else{boostStar(opp,-5);boostStar(me,3);log(`🦆 ${opp.name}'s team won't take the rematch. The fans have made up their minds — ${me.name} is the people's champion.`,'blue');S.disputes=S.disputes.filter(x=>x!==d);}
    }
  });
}
function disputeTick1(d){const me=fById(d.fid),opp=fById(d.oid);if(grudgeOffer(me,opp,d.where,d.mult,d.type))S.disputes=S.disputes.filter(x=>x!==d);}

function disputeInbox(items){
  (S.disputes||[]).forEach(d=>{
    const me=fById(d.fid),opp=fById(d.oid);if(!me)return;
    const on=opp?opp.name:'his opponent',cardTxt=d.card?` Judge ${d.card.judge} had it ${d.card.hi}–${d.card.lo}.`:'';
    if(d.stage==='open'&&d.type==='robbed')items.push({type:'urg',icon:'⚖',title:`${me.name.toUpperCase()} WAS ROBBED IN ${d.city.toUpperCase()}`,
      desc:`He out-landed ${on} ${d.landed[0]}–${d.landed[1]} and lost the ${d.method.toLowerCase()}.${cardTxt} How do you respond? Decide by ${wkTxt(d.exp)}.`,
      btns:[{l:`⚖ PROTEST ${money(protestCost(d))}`,c:'b',fn:()=>disputeChoice(d.id,'protest')},{l:'📣 GO PUBLIC',c:'o',fn:()=>disputeChoice(d.id,'public')},{l:'MOVE ON',c:'r',fn:()=>disputeChoice(d.id,'move')}]});
    else if(d.stage==='open')items.push({type:'urg',icon:'⚖',title:`${on.toUpperCase()}'S CAMP IS CRYING ROBBERY`,
      desc:`${on} out-landed ${me.name} ${d.landed[1]}–${d.landed[0]} in ${d.city}.${cardTxt} They want a rematch, and the press is with them. Decide by ${wkTxt(d.exp)}.`,
      btns:[{l:'🤝 REMATCH — NEUTRAL',c:'g',fn:()=>disputeChoice(d.id,'grant')},{l:'🏠 REMATCH — AT HOME',c:'b',fn:()=>disputeChoice(d.id,'home')},{l:'REFUSE',c:'r',fn:()=>disputeChoice(d.id,'refuse')}]});
    else if(d.stage==='protest')items.push({type:'inf',icon:'⚖',title:`PROTEST UNDER REVIEW — ${me.name}`,desc:`The commission rules on the ${d.city} scorecards on ${wkTxt(d.resolve)}.`});
    else if(d.stage==='public')items.push({type:'inf',icon:'📣',title:`WAITING ON ${on.toUpperCase()}`,desc:`${me.name} has called him out. An answer is due by ${wkTxt(d.resolve)}.`});
    else if(d.stage==='await')items.push({type:'inf',icon:'🔥',title:`GRUDGE REMATCH WAITING — ${me.name}`,desc:`The offer comes through once ${me.name} and ${on} are both free to fight.`});
  });
}

// The rematch settles it — one way or the other
function grudgeAfter(fight,res){
  if(res&&res.draw)return;
  if(!fight.grudge||!fight.isMine)return;
  const me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa,won=res.winner===me;
  const f=(S.feuds||[]).find(z=>(z.a===me.id&&z.b===opp.id)||(z.a===opp.id&&z.b===me.id));if(f)f.heat=Math.max(0,f.heat-35);
  if(fight.grudge==='robbed'){
    if(won){boostStar(me,5);adjM(me,8);log(`✊ JUSTICE. ${me.name} beats ${opp.name} in the rematch — ${res.method}${res.koRnd?' in round '+res.koRnd:''}. ${/Decision/.test(res.method)?'This time the judges got it right.':'No judges needed.'}`,'blue');}
    else{adjM(me,-4);log(`${opp.name} does it again — and this time nobody can argue.`,'red');}
  } else if(fight.grudge==='trilogy'){
    if(won){S.trilogyWins=(S.trilogyWins||0)+1;fMile(me,'🏆',`Won the trilogy against ${opp.name}`);boostStar(me,8);adjM(me,10);log(`🏆 ${me.name} wins the trilogy! ${me.name} 2–1 over ${opp.name} — the argument is settled.`,'hot');}
    else{adjM(me,-8);log(`${opp.name} takes the trilogy 2–1. ${me.name} has no excuses left.`,'red');}
  } else {
    if(won){boostStar(me,4);adjM(me,5);log(`${me.name} answers the doubters — he beats ${opp.name} again, and there's no controversy this time.`,'blue');}
    else log(`${opp.name} gets his revenge on ${me.name}. The record's straight now.`,'red');
  }
}

