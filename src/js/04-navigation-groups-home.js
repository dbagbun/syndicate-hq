// ═══════════════════════════════════════════════
// NAVIGATION GROUPS & HOME
// ═══════════════════════════════════════════════
const NAV=[
  {id:'home',   label:'Home',     tabs:['home','inbox']},
  {id:'fights', label:'Fights',   tabs:['event','roster','card','offers','team','media']},
  {id:'world',  label:'World',    tabs:['rankings','belts','gp','history','rivalry','officials']},
  {id:'biz',    label:'Business', tabs:['market','company','tv','sponsors','staff','trainers']},
  {id:'academy',label:'Academy',  tabs:['academy']},
  {id:'gym',    label:'Gym',      tabs:['gym','goals','legacy']},
];
const navLast={};
const ACT_GROUP={event:'fights',roster:'fights',card:'fights',offers:'fights',tv:'biz',market:'biz',sponsors:'biz',academy:'academy',goals:'gym'};
function navGroupOf(t){return NAV.find(n=>n.tabs.includes(t))||NAV[0];}
function setTab(t){activeTab=t;renderStage();}
// the groups this mode shows; each opens where you last were in it, or else its first tab you can see
const navShown=()=>NAV.filter(n=>navTabs(n).length);
const navTarget=n=>{const t=navTabs(n);return t.includes(navLast[n.id])?navLast[n.id]:t[0];};
function syncNav(){
  if(isBoxer()&&!navTabs(navGroupOf(activeTab)).includes(activeTab))activeTab='home';
  const g=navGroupOf(activeTab);navLast[g.id]=activeTab;
  const items=buildInbox(),cnt={};
  items.forEach(i=>{if(i.type!=='urg'&&i.type!=='wrn')return;const k=i.act?ACT_GROUP[i.act]||'home':'home';cnt[k]=(cnt[k]||0)+1;});
  const bar=document.getElementById('nav-groups');
  if(bar){
    bar.innerHTML=navShown().map((n,i)=>`<button class="ng${n===g?' on':''}" data-ng="${n.id}" title="Key ${i+1}">${n.label}${cnt[n.id]?`<span class="ng-n">${cnt[n.id]}</span>`:''}</button>`).join('');
    bar.querySelectorAll('[data-ng]').forEach(b=>b.onclick=()=>{const n=NAV.find(x=>x.id===b.dataset.ng);setTab(navTarget(n));});
  }
  const sub=document.getElementById('subtabs');
  if(sub)sub.style.display=navTabs(g).length>1?'':'none';
  document.querySelectorAll('.tab').forEach(t=>{t.style.display=navTabs(g).includes(t.dataset.tab)?'':'none';t.classList.toggle('on',t.dataset.tab===activeTab);});
  // on narrow screens the rows scroll sideways: fade the edge while there's more to see, keep the current tab in view
  const atEnd=x=>x.scrollLeft+x.clientWidth>=x.scrollWidth-2;
  [bar,sub].forEach(x=>{if(!x)return;x.classList.toggle('ovf',x.scrollWidth>x.clientWidth+2);x.classList.toggle('ovf-end',atEnd(x));
    if(!x._ovf){x._ovf=1;x.addEventListener('scroll',()=>x.classList.toggle('ovf-end',atEnd(x)),{passive:true});}});
  const cur=[bar&&bar.querySelector('.ng.on'),sub&&sub.querySelector('.tab.on')];
  cur.forEach(e=>{const p=e&&e.parentElement;if(p&&p.scrollWidth>p.clientWidth&&e.scrollIntoView)e.scrollIntoView({inline:'nearest',block:'nearest'});});
}

function homeAction(i,idx){
  const b=i.btns?i.btns.map((x,j)=>`<button class="btn ${x.c||'b'}" data-hb="${idx}:${j}">${x.l}</button>`).join(''):i.act?`<button class="btn" data-hgo="${i.act}">Open</button>`:'';
  return `<div class="ha ${i.type}"><div class="ha-i">${i.icon}</div><div class="ha-b"><div class="ha-t">${gtx(i.title)}</div><div class="ha-d">${gtx(i.desc)}</div></div><div class="ha-x">${b}</div></div>`;
}
function posterName(f){const p=f.name.split(' ');const last=p.pop();return `<span class="pn-first">${p.join(' ')}</span><span class="pn-last" style="--n:${Math.max(4,last.length)}">${last}</span>`;}
function renderHome(el){
  if(isPromo()){renderPrHome(el);return;}
  if(inAmateurs()){renderAmHome(el);return;}
  document.getElementById('bcast-txt').textContent=wkLong(S.week);
  const items=buildInbox();
  const mine=S.card.filter(c=>c.isMine).sort((a,b)=>(a.fightWeek||0)-(b.fightWeek||0));
  const next=mine[0];
  let h=scenCardHTML()+(obCardHTML()||obNextHTML());
  if(next){
    const{me,opp}=fwSides(next),bill=fightBill(next),wo=(next.fightWeek||S.week)-S.week;
    const blueIsMe=next.fa===me;
    const sideHTML=(f,cls)=>`<div class="hp-f ${cls}"><div class="hp-name">${posterName(f)}</div>
      <div class="hp-rec">${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}${f.rank?` · #${f.rank} ${DIVS[f.dIdx].abbr}`:''}${getBelts(f.id).length?` · ${getBelts(f.id).map(b=>b.org).join(' ')} champion`:''}</div>
      <div class="hp-nat">${flag(f.nat.code,'lg')} ${f.nat.name}${f.myFighter?' · your fighter':''}</div></div>`;
    const fwBtn=next.fw&&!next.fw.done&&wo>0?`<button class="btn ${next.fw.pullout?'r':'o'}" id="hp-fw">${next.fw.pullout?'Opponent pulled out — decide':'Open fight week'}</button>`:'';
    const watch=wo<=0?`<button class="btn g" id="hp-watch">Watch fight</button>`:'';
    h+=`<section class="hero-poster${bill.title?' title':''}">
      <div class="hp-top"><span class="hp-bill">${bill.label?bill.label.replace(/^★\s*/,''):(next.venue?next.venue.name:DIVS[me.dIdx].name+' bout')}</span>
        <span class="hp-when">${wo<=0?'Fight night is tonight':wo===1?'Fight night next week':`Fight night in ${wo} weeks`} · ${wkTxt(next.fightWeek)} · ${fightLoc(next).city}</span></div>
      <div class="hp-match">${sideHTML(next.fa,'blue')}<div class="hp-vs">vs</div>${sideHTML(next.fb,'red')}</div>
      <div class="hp-foot"><div class="hp-chips">${fightChips(next,bill).replace(/<span class="chip hype">.*?<\/span>/,'')}</div>
        <div class="hp-purse">${money(next.purse)} purse · ${isBoxer()?'you keep':'your'} ${pct(cutOf(me))}</div></div>
      ${next.fw?`<div class="hp-hype"><span>Hype ${Math.round(next.fw.hype)}</span><div><i style="width:${Math.round(next.fw.hype)}%"></i></div></div>`:''}
      <div class="hp-acts">${watch}${fwBtn}<button class="btn" id="hp-card">Fight card${mine.length>1?` (${mine.length} fights)`:''}</button></div>
    </section>`;
  } else {
    const ready=S.myF.filter(f=>!f.bookedOnCard&&f.coolUntil<=S.week&&!f.injury);
    h+=`<section class="hero-poster empty"><div class="hp-top"><span class="hp-bill">No fight booked</span><span class="hp-when">${wkTxt(S.week)}</span></div>
      <div class="hp-empty">${!isBoxer()&&!S.myF.length?'Your gym is empty. Sign free agents in Business → Contracts & free agents, or pay a scout to find a prospect nobody else has spotted.':isBoxer()?(ready.length?'You\'re fit and ready. Fights pay the bills — pick an offer that moves you up the rankings.':meF()&&meF().injury?`You\'re injured — back around ${wkTxt(meF().injury.until)}.`:'You\'re resting between fights. Train, and wait for the right offer.'):`${ready.length?`${ready.length} of your fighters ${ready.length===1?'is':'are'} ready to fight.`:'Your fighters are resting.'} Fights pay the bills — take an offer or put on your own show.`}</div>
      <div class="hp-acts">${!isBoxer()&&!S.myF.length?'<button class="btn g" id="hp-market">Find fighters</button><button class="btn" id="hp-scout">Scout a prospect ($1,000)</button>':`<button class="btn g" id="hp-offers">See offers (${S.offers.length})</button>`}${isBoxer()?(meF()?'<button class="btn" id="hp-me">Your profile & training</button>':''):S.myF.length?'<button class="btn o" id="hp-promote">Promote your own event</button>':''}</div></section>`;
  }
  const acts=items.filter(i=>i.type==='urg'||i.type==='wrn'||i.btns);
  const rest=items.length-Math.min(6,acts.length);
  const net=weekIn()-weekOut(),runway=net<0?Math.floor(S.cash/Math.abs(net)):null;
  const d=S.tv&&S.tv.deal,A=S.academy;
  const nextAm=A&&A.level?amEventsBetween(S.week,S.week+20)[0]:null;
  h+=`<div class="home-grid">
    <section class="hcol"><h3 class="hh">This week</h3>
      ${acts.length?acts.slice(0,6).map(i=>homeAction(i,items.indexOf(i))).join(''):'<div class="ha-empty">Nothing needs you this week. Advance when you\'re ready.</div>'}
      ${rest>0?`<button class="linkbtn" data-hgo="inbox">${rest} more item${rest>1?'s':''} in the inbox</button>`:''}
    </section>
    <section class="hcol">
      <h3 class="hh">${isBoxer()?'Money':'Business'}</h3>
      <div class="kv"><span>Cash</span><b class="${S.cash<OH()*4?'neg':''}">${money(S.cash)}</b></div>
      <div class="kv"><span>Each week</span><b class="${net<0?'neg':'pos'}">${net>=0?'+':''}${money(net)}</b></div>
      ${runway!=null?`<div class="kv"><span>Runway without fights</span><b class="${runway<8?'neg':''}">${runway} weeks</b></div>`:''}
      <div class="kv"><span>Reputation</span><b>${S.rep} · ${getRepTier().name}</b></div>
      ${isBoxer()?'':`<div class="kv"><span>TV</span><b>${d?`${netById(d.net).name}: ${d.delivered}/${d.fights} fights`:'No deal — fights sold one at a time'}</b></div>
      <div class="kv"><span>Academy</span><b>${A&&A.level?`${A.squad.length} amateurs${nextAm?` · ${nextAm.name} wk ${nextAm.wk}`:''}`:'Not open'}</b></div>`}
      ${S.story&&!isBoxer()?`<div class="kv"><span>Rivals</span><b><button class="linkbtn" style="padding:0" data-hgo="rivalry">Chapter ${S.story.act}: ${ACTS[S.story.act].name}${S.story.act===5?` · vs Kross ${krossTotals().me}–${krossTotals().kr}`:S.story.act<4?` · war ${warTotals().me}–${warTotals().iron}`:''}</button></b></div>`:''}
      <h3 class="hh" style="margin-top:16px">${isBoxer()?'You':'Stable <span class="hh-btns"><button class="linkbtn" id="hs-scout">Scout ($1k)</button><button class="linkbtn" id="hs-promo">Promote</button></span>'}</h3>
      ${S.myF.map(f=>{const bl=getBelts(f.id);const st=f.injury?['Injured','neg']:f.bookedOnCard?['Booked','']:f.coolUntil>S.week?[`Rest ${f.coolUntil-S.week}w`,'']:f.contract&&f.contract.fightsRemaining===0?['Contract up','neg']:['Ready','pos'];
        return `<button class="hs-row" data-hf="${f.id}"><span class="hs-n">${nbf(f.nat)} ${f.name}${f.homegrown?' 🎓':''}${bl.length?` <em>${bl.map(b=>b.org).join(' ')}</em>`:''}</span><span class="hs-m">${DIVS[f.dIdx].abbr} #${f.rank} · ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</span><span class="hs-s ${st[1]}">${st[0]}</span></button>`;}).join('')||'<div class="ha-empty">No fighters signed. Find free agents in Business → Market.</div>'}
      <h3 class="hh" style="margin-top:16px">Latest</h3>
      ${S.news.slice(0,4).map(n=>`<div class="hn ${n.type}">${n.msg}</div>`).join('')}
    </section></div>`;
  el.innerHTML=h;obWire(el);
  const on=(id,fn)=>{const b=document.getElementById(id);if(b)b.onclick=fn;};
  on('hp-card',()=>setTab('card'));on('hp-market',()=>setTab('market'));on('hp-scout',()=>document.getElementById('scout-btn').click());on('hp-me',()=>{const f=meF();if(f)showProfile(f);});on('hp-offers',()=>setTab('offers'));on('hp-promote',openPromote);
  on('hs-scout',()=>document.getElementById('scout-btn').click());on('hs-promo',openPromote);
  on('hp-fw',()=>openFightWeek(next));
  on('hp-watch',()=>{setTab('card');const i=S.card.indexOf(next);const b=document.querySelector(`[data-fi="${i}"]`);if(b&&!b.disabled)b.click();});
  el.querySelectorAll('[data-hb]').forEach(b=>b.onclick=()=>{const[i,j]=b.dataset.hb.split(':').map(Number);items[i].btns[j].fn();renderAll();});
  el.querySelectorAll('[data-hgo]').forEach(b=>b.onclick=()=>setTab(b.dataset.hgo));
  el.querySelectorAll('[data-hf]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.hf);if(f)showProfile(f);});
}

// ═══════════════════════════════════════════════
// THE IRON SYNDICATE STORY — Cyrus Vane, the promotional war, the Showdown
// ═══════════════════════════════════════════════
const VANE='Cyrus Vane';
const ACTS={
  1:{name:'The Newcomer',desc:'Cyrus Vane runs Iron Syndicate and has never heard of you. Change that: beat one of his fighters.'},
  2:{name:'Cold War',desc:'Vane knows your name now. Expect him to play dirty — and to try to make money off you at the same time.'},
  3:{name:'The Showdown',desc:'Vane wants it settled: your best fighter against his best, with money on the side.'},
  4:{name:'After the Fall',desc:'You beat Iron Syndicate when it mattered. Vane is selling off contracts — but he never stays down for long.'},
};
function initStory(){
  if(!S.story||typeof S.story!=='object')S.story={};
  const t=S.story;
  t.act=t.act||1;t.heat=t.heat||0;t.war=t.war||{me:0,iron:0};t.calls=t.calls||[];t.log=t.log||[];t.flags=t.flags||{};t.cd=t.cd||{};
  t.blocks=t.blocks||{};t.seq=t.seq||0;t.results=t.results||[];
}
const isIron=f=>f&&f.stable==='Iron Syndicate'&&!f.myFighter;
const ironFighters=()=>S.fighters.filter(isIron);
function ironBelts(){return ironFighters().reduce((c,f)=>c+getBelts(f.id).length,0);}
function warTotals(){const t=S.story;return{me:Math.round(t.war.me+myBeltCount()*3),iron:Math.round(t.war.iron+ironBelts()*3)};}
function isIronFight(fight){return fight&&fight.isMine&&(isIron(fight.fa)||isIron(fight.fb));}
function storyHype(fight){return (isIronFight(fight)?12:0)+(fight.coPromo?8:0)+(fight.showdown?30:0)+(typeof isKrossFight==='function'&&isKrossFight(fight)?10:0)+(fight.heirFight?30:0);}
const heatUp=n=>{S.story.heat=Math.max(0,Math.min(100,S.story.heat+n));};
function storyVenueBlocked(v){const b=S.story&&S.story.blocks;return !!(b&&b.venueUntil>S.week&&b.venue===v.name);}
function storyBidWar(){return !!(S.story&&S.story.blocks.bidUntil>S.week);}

// Calls
function vaneCall(type,text,choices,data={},expIn=3){
  const t=S.story;if(t.calls.some(c=>c.type===type))return null;
  const c={id:++t.seq,type,wk:S.week,exp:S.week+expIn,text,choices,data};
  t.calls.push(c);
  log(`📞 ${VANE} is on the phone.`,'red');toast(`📞 ${VANE} is calling…`,'r',5000);
  return c;
}
function callLog(c,you,reply){S.story.log.unshift({wk:S.week,vane:c.text,you,reply});if(S.story.log.length>30)S.story.log.pop();}

// Who could fight whom
function freeMine(f){return f.myFighter&&!f.bookedOnCard&&!f.injury&&f.coolUntil<=S.week+2&&!activeOrderFor(f.id)&&!(f.contract&&f.contract.fightsRemaining===0)&&f.weightCamp<=S.week;}
function freeIron(f){const lk=lockedIds();return isIron(f)&&!lk.has(f.id)&&!f.bookedOnCard&&f.coolUntil<=S.week+4&&!f.injury;}
function pairIron(best){
  let pairs=[];
  S.myF.filter(freeMine).forEach(m=>ironFighters().filter(i=>i.dIdx===m.dIdx&&freeIron(i)).forEach(i=>pairs.push({me:m,ir:i})));
  if(!pairs.length)return null;
  pairs.sort(best?(a,b)=>(b.me.rating+b.ir.rating)-(a.me.rating+a.ir.rating):(a,b)=>Math.abs(a.me.rating-a.ir.rating)-Math.abs(b.me.rating-b.ir.rating));
  return pairs[0];
}
function showdownPair(){
  const p=pairIron(true);if(p)return p;
  const m=S.myF.filter(freeMine).sort((a,b)=>b.rating-a.rating)[0];if(!m)return null;
  const lk=lockedIds(),cand=S.rankings[m.dIdx].filter(x=>!x.myFighter&&!lk.has(x.id)&&!x.bookedOnCard&&!x.injury&&x.coolUntil<=S.week+4&&x!==m)[0];
  if(!cand)return null;
  return{me:m,ir:cand,buy:true};
}
function bookIronFight(me,ir,kind){
  const d=me.dIdx,wk=S.week+(kind==='showdown'?8:6);
  if(kind==='showdown'&&!isIron(ir)){const old=ir.stable;ir.stable='Iron Syndicate';ir.contract={until:S.week+104};if(S.rival)S.rival.fighters.push(ir.id);log(`💰 Iron Syndicate buys out ${ir.name}'s contract${old?` from ${old}`:''} for the Showdown.`,'red');}
  const purse=Math.round(calcPurse(Math.min(me.rank,ir.rank),d,kind==='showdown'||isTF(me,ir,d))*(kind==='showdown'?2:1.4));
  const fight={fa:me,fb:ir,purse,isMine:true,isTitle:isTF(me,ir,d),venue:null,fightWeek:wk,campWeeks:wk-S.week,coPromo:kind==='copromo',showdown:kind==='showdown'};
  if(kind==='showdown')fight.stake=S.story.stake;
  S.card.push(fight);me.bookedOnCard=ir.bookedOnCard=true;S.offers=S.offers.filter(o=>o.fighter!==me);
  log(kind==='showdown'?`⚔ THE SHOWDOWN IS ON: ${me.name} vs ${ir.name}, ${wkTxt(wk)}. ${money(fight.stake)} side bet with ${VANE}.`:`🤝 Co-promotion with Iron Syndicate: ${me.name} vs ${ir.name}, ${wkTxt(wk)} — ${money(purse)} purse.`,'hot');
  return fight;
}

// Answering
function storyChoice(id,k){
  const t=S.story,c=t.calls.find(x=>x.id===id);if(!c)return;
  if(c.caller==='nadia'||c.type==='vanetip'){krossChoice(c,k);return;}
  const ch=c.choices.find(x=>x.k===k)||c.choices[0];
  let reply='';
  switch(c.type){
    case 'intro':
      if(k==='respect'){reply='"There never is room for both. But I like manners."';gainRep(1);}
      else if(k==='fire'){reply='"Ha! Write that down. I\'ll frame it."';heatUp(12);gainRep(2);}
      else{reply='The line goes dead.';heatUp(5);}
      break;
    case 'beaten':
      if(k==='gracious'){reply='"…Fruit. Cute."';heatUp(-3);}
      else{reply='"We\'ll see."';heatUp(6);t.flags.trash=(t.flags.trash||0)+1;}
      break;
    case 'gloat':
      if(k==='rematch'){reply='"Any time? Careful what you offer."';heatUp(4);}
      else{reply='"Gracious in defeat. You\'ll get plenty of practice."';heatUp(-2);}
      break;
    case 'copromo':{
      const me=fById(c.data.me),ir=fById(c.data.ir);
      const ok=me&&ir&&freeMine(me)&&freeIron(ir);
      if(k==='yes'&&ok){bookIronFight(me,ir,'copromo');reply='"Now we\'re talking. Pleasure doing business."';}
      else if(k==='sixty'&&ok){if(Math.random()<.5){const f=bookIronFight(me,ir,'copromo');f.purse=Math.round(f.purse*1.2);reply='"Sixty. Fine. You\'re learning."';}else{reply='"Sixty? Enjoy your small shows." He hangs up.';heatUp(8);}}
      else if(k!=='no'&&!ok){reply='"One of them\'s not available? Shame. Another time."';}
      else{reply='"Your loss. Literally."';heatUp(6);}
      break;}
    case 'venue':
      if(k==='pay'){const cost=c.data.cost;if(S.cash<cost){toast(`That costs ${money(cost)}.`,'r');return;}ledger(`Breaking Vane's booking at ${c.data.venue}`,-cost);reply=`"You paid them off? Bold."`;heatUp(4);}
      else{t.blocks.venue=c.data.venue;t.blocks.venueUntil=S.week+6;reply='"Sensible."';}
      break;
    case 'smear':
      if(k==='fight'){gainRep(-1);heatUp(8);reply='"Ooh, feisty. The papers loved it."';}
      else if(k==='law'){if(S.cash<6000){toast('Lawyers cost $6,000.','r');return;}ledger('Lawyers — Vane smear',-6000);reply='"Lawyers. How dull."';}
      else{gainRep(-4);reply='"Silence. Smart — or scared."';}
      break;
    case 'bidwar':
      t.blocks.bidUntil=S.week+12;reply=k==='bring'?'"Oh, I will."':'"Good."';if(k==='bring')heatUp(3);
      break;
    case 'network':
      if(k==='gift'){if(S.cash<4000){toast('That costs $4,000.','r');return;}ledger('Hospitality for your TV partner',-4000);reply='"Champagne? Classy."';}
      else{if(S.tv&&S.tv.deal)S.tv.rel[S.tv.deal.net]=Math.max(0,S.tv.rel[S.tv.deal.net]-12);reply='"They\'ll come round to my way of thinking."';}
      break;
    case 'poach':{
      const f=fById(c.data.fid);
      if(k==='match'&&f&&f.myFighter){reply='"Bidding war. My favourite."';setTimeout(()=>openDeal(f,'resign'),50);}
      else reply='"I\'ll take that as a yes."';
      break;}
    case 'stolen':
      reply=k==='calm'?'"Business. Of course."':'"Then you understand exactly what happens next."';heatUp(k==='calm'?2:8);
      break;
    case 'showdown':{
      const me=fById(c.data.me),ir=fById(c.data.ir);
      if(k==='shake'){
        if(!me||!ir||!freeMine(me)||(!c.data.buy&&!freeIron(ir))){reply='"Your man\'s busy? I\'ll call back."';t.cd.showdown=S.week+4;break;}
        if(S.cash<t.stake){toast(`You need ${money(t.stake)} to cover the side bet.`,'r');return;}
        t.showdownFight=true;bookIronFight(me,ir,'showdown');reply='"Then it\'s settled. May the best promoter win."';
      } else {reply='"Scared. I\'ll tell the papers."';gainRep(-6);heatUp(10);t.cd.showdown=S.week+16;}
      break;}
    case 'aftermath':case 'loss':reply=k==='a'?'"…"':'He laughs.';break;
  }
  t.calls=t.calls.filter(x=>x!==c);
  callLog(c,ch.l,reply);
  log(`📞 You to ${VANE}: ${ch.l} — ${reply}`,'blue');
  chkGoals();
}

// Fight hooks
function storyFightHook(fight,result){
  initStory();const t=S.story;const me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
  if(isKross(opp)){krossFightHook(fight,result);return;}
  if(!isIron(opp))return;
  const won=result.winner===me,title=titleContext(fight.fa,fight.fb,fight).title;
  if(won){t.war.me+=5+(title?5:0)+(fight.showdown?15:0);t.flags.beatIron=(t.flags.beatIron||0)+1;}
  else t.war.iron+=5+(title?5:0)+(fight.showdown?15:0);
  t.results.unshift({wk:S.week,me:me.name,ir:opp.name,won,method:result.method,showdown:!!fight.showdown});if(t.results.length>20)t.results.pop();
  if(fight.showdown){
    t.showdownFight=false;
    if(won){
      t.act=4;t.act4Week=S.week;t.flags.slayer=true;t.cd.vane=S.week+20;
      if(S.rival)S.rival.power=Math.max(20,(S.rival.power||50)-30);
      const sale=ironFighters().filter(f=>!lockedIds().has(f.id)&&f!==opp).sort((a,b)=>b.rating-a.rating).slice(0,2);
      sale.forEach(f=>{f.stable=null;f.contract=null;f.rivalInterest=false;if(S.rival)S.rival.fighters=S.rival.fighters.filter(id=>id!==f.id);});
      gainRep(10);
      log(`🏆 ${me.name} wins THE SHOWDOWN. Iron Syndicate is finished as a force — ${sale.length?`${sale.map(f=>f.name).join(' and ')} released into free agency.`:'Vane is selling up.'}`,'hot');
      t.calls=[];vaneCall('aftermath',`"…Congratulations. I mean it — that's the part that hurts. I'm selling some contracts. ${sale.length?`You'll see ${sale.map(f=>f.name).join(' and ')} in the free-agent lists by morning. `:''}Don't get comfortable. Nobody stays on top in this business. Not even me."`,[{k:'a',l:'Say nothing',d:''},{k:'b',l:'"Enjoy retirement, Cyrus."',d:''}],{},4);
    } else {
      t.cd.showdown=S.week+26;if(S.rival)S.rival.power=Math.min(95,(S.rival.power||50)+10);gainRep(-5);
      log(`💔 ${opp.name} wins THE SHOWDOWN for Iron Syndicate. ${VANE} collects.`,'red');
      t.calls=[];vaneCall('loss',`"Stay. Small. When you want a chance to win your money back, you know my number. Give it six months — I'll make it worth both our whiles."`,[{k:'a',l:'Hang up',d:''},{k:'b',l:'"Six months. Count on it."',d:''}],{},4);
    }
    return;
  }
  if(t.act>=4)return;
  if(won&&Math.random()<.7)vaneCall('beaten',`"Lucky night for ${me.name}. Enjoy it. I've got a dozen more like ${opp.name.split(' ').slice(-1)[0]} — and they're all hungrier than yours."`,
    [{k:'gracious',l:'"Send him a fruit basket from us."',d:'Cool things down a little.'},{k:'trash',l:'"Send the next one. Same result."',d:'Turn up the heat.'}]);
  else if(!won&&Math.random()<.7)vaneCall('gloat',`"Told you. Stay small. It suits you."`,
    [{k:'rematch',l:'"Rematch. Any time, any place."',d:'Heat up the rivalry.'},{k:'grace',l:'"Congratulations to your fighter."',d:'Take the high road.'}]);
}
function storyStolen(f){initStory();S.story.war.me+=4;if(S.story.act<4)vaneCall('stolen',`"You took ${f.name} off my books. That's not boxing — that's theft. You know I'll return the favour."`,[{k:'calm',l:'"It\'s business, Cyrus."',d:''},{k:'dare',l:'"Try it."',d:'Turn up the heat.'}]);}
function storyLost(f,to){initStory();if(to==='Iron Syndicate'){S.story.war.iron+=4;log(`⚔ Iron Syndicate scores: ${f.name} defects.`,'red');}}

// Weekly
function storyTick(evts){
  if(isBoxer()||isPromo())return;
  initStory();const t=S.story,W=warTotals();
  t.calls.slice().forEach(c=>{if(S.week>=c.exp)storyChoice(c.id,c.def||c.choices[c.choices.length-1].k);});
  if(t.act===1&&!t.flags.intro&&S.week>=2){t.flags.intro=1;
    vaneCall('intro',`"${VANE}. You'll have heard of me. I've been promoting fights since you were in nappies, so here's some free advice: stay small. Small gyms live long lives."`,
      [{k:'respect',l:'"With respect, Mr Vane — there\'s room for both of us."',d:'Polite. A little reputation.'},{k:'fire',l:'"We\'ll see who\'s small when we take your belts."',d:'The press will love it. So will he.'},{k:'hang',l:'Hang up',d:''}]);}
  if(t.act===1&&(t.flags.beatIron||S.week>=40)){
    t.act=2;t.act2Week=S.week;t.cd.move=S.week+6;
    log(`📖 THE IRON SYNDICATE STORY — Chapter 2: Cold War.`,'hot');if(evts)evts.push('📖 Chapter 2: Cold War');
    const p=pairIron(false);
    if(p)vaneCall('copromo',`"Here's the thing. We hate each other — fine. But hate sells. ${p.me.name} against my ${p.ir.name}, one card, we split everything down the middle. Television will eat it up."`,
      [{k:'yes',l:'"Make the fight."',d:`Co-promoted: ${p.me.name} vs ${p.ir.name}, 40% bigger purse, extra hype.`},{k:'sixty',l:'"Only if my fighter gets 60%."',d:'Even bigger purse — if he agrees.'},{k:'no',l:'"Not interested."',d:'Turn up the heat.'}],{me:p.me.id,ir:p.ir.id},4);
  }
  if((t.act===2||t.act===3)&&!t.showdownFight&&S.week>=(t.cd.move||0)&&Math.random()<(.25+t.heat/300)*DIFF().vane){
    t.cd.move=S.week+8+rnd(5);
    const moves=['venue','smear','bidwar'];if(S.tv&&S.tv.deal)moves.push('network');
    const target=S.myF.filter(f=>f.contract&&!f.leavingTo&&!S.poach.some(p=>p.fid===f.id)).sort((a,b)=>fighterValue(b)-fighterValue(a))[0];
    if(target&&fighterValue(target)>6000)moves.push('poach');
    const m=pick(moves);
    if(m==='venue'){const v=bestVenue();vaneCall('venue',`"I've booked out ${v.name} for the next six weeks. Shame — I hear it's the only room in town worth filling."`,
      [{k:'pay',l:`Pay the venue to break his booking (${money(Math.round(v.rent*1.5))})`,d:''},{k:'fine',l:'"Fine. We\'ll go elsewhere."',d:`${v.name} is off-limits for 6 weeks.`}],{venue:v.name,cost:Math.round(v.rent*1.5)});}
    else if(m==='smear')vaneCall('smear',`"Funny what reporters will print if you buy them lunch. Read the papers tomorrow."`,
      [{k:'fight',l:'Hit back in the press',d:'Small reputation dip, much more heat.'},{k:'law',l:'Lawyer up ($6,000)',d:'No damage.'},{k:'ignore',l:'Ignore it',d:'Reputation −4.'}]);
    else if(m==='bidwar')vaneCall('bidwar',`"Every purse bid you enter for the next three months, I'm entering too. Let's see how deep your pockets are."`,
      [{k:'bring',l:'"Bring it on."',d:'Iron Syndicate bids hard on every purse bid for 12 weeks.'},{k:'noted',l:'"Noted."',d:'Same outcome, less heat.'}]);
    else if(m==='network'){const n=netById(S.tv.deal.net);vaneCall('network',`"Had dinner with the people at ${n.name} last night. Lovely people. They're wondering why they pay for your fights."`,
      [{k:'gift',l:`Send ${n.name} some hospitality ($4,000)`,d:'Protects the relationship.'},{k:'ignore',l:'Ignore him',d:`${n.name} relationship −12.`}]);}
    else if(m==='poach'){const a=fighterAsk(target,'sign');S.poach=S.poach.filter(p=>p.fid!==target.id);
      S.poach.push({fid:target.id,by:'Iron Syndicate',bonus:Math.round(a.bonus*1.3/500)*500,cut:Math.max(.12,Math.round((a.maxCut-.04)*100)/100),wage:Math.round(a.wage*1.15/10)*10,fights:a.fights,week:S.week,exp:S.week+3});
      vaneCall('poach',`"Your boy ${target.name} — I made him an offer this morning. Generous one. Thought you should hear it from me."`,
        [{k:'match',l:'Beat his offer',d:'Opens contract talks.'},{k:'leave',l:'"Good luck with that."',d:'Answer it from the Market tab before Week '+(S.week+3)+'.'}],{fid:target.id});}
  }
  if(t.act===2&&!t.showdownFight&&(W.me>=30||W.iron>=40||S.week>=(t.act2Week||0)+70)){t.act=3;log('📖 THE IRON SYNDICATE STORY — Chapter 3: The Showdown.','hot');if(evts)evts.push('📖 Chapter 3: The Showdown');t.cd.showdown=S.week;}
  if(t.act===3&&!t.showdownFight&&S.week>=(t.cd.showdown||0)&&!t.calls.some(c=>c.type==='showdown')){
    const p=showdownPair();
    if(p){t.stake=Math.round((25000+S.rep*600)/5000)*5000;
      vaneCall('showdown',`"Enough of this. Your best against my best — ${p.me.name} and ${p.ir.name}, ${DIVS[p.me.dIdx].name}. Winner's promoter takes ${money(t.stake)} off the other. Loser's fighter… well, that's his problem. Shake on it?"`,
        [{k:'shake',l:'Shake on it',d:`Book the Showdown in 8 weeks. ${money(t.stake)} side bet. Win and Iron Syndicate falls.`},{k:'not',l:'"Not yet."',d:'Reputation −6. He\'ll ask again.'}],{me:p.me.id,ir:p.ir.id,buy:!!p.buy},4);}
    else t.cd.showdown=S.week+3;
  }
  if(t.showdownFight&&!S.card.some(c=>c.showdown)){t.showdownFight=false;t.cd.showdown=S.week+10;log(`The Showdown is off — ${VANE} says he'll set it up again.`,'red');}
  chapter5Tick(evts);
}

// The rivalry page
function renderRivalry(el){
  initStory();const t=S.story,W=warTotals(),A=ACTS[t.act];
  document.getElementById('bcast-txt').textContent=t.act>=5?'Rivals':'Iron Syndicate';
  const tot=Math.max(1,W.me+W.iron),mp=Math.round(W.me/tot*100);
  let h=(t.act>=5?renderKross():'')+`<section class="vane">
    <div class="vane-mono">CV</div>
    <div style="flex:1;min-width:0"><div class="vane-ch">${t.act>=5?'Iron Syndicate — fallen':`Chapter ${t.act}: ${A.name}`}</div><div class="vane-desc">${t.act>=5?'Vane sold up after losing the Showdown. He still picks up the phone now and then.':A.desc}</div>
      <div class="vane-heat"><span>Heat between you and ${VANE}</span><div><i style="width:${Math.round(t.heat)}%"></i></div><b>${Math.round(t.heat)}</b></div></div>
  </section>
  <h3 class="hh">The promotional war</h3>
  <div class="war"><div class="war-side me"><b>${W.me}</b>Syndicate HQ</div><div class="war-bar"><i style="width:${mp}%"></i></div><div class="war-side ir"><b>${W.iron}</b>Iron Syndicate</div></div>
  <div class="war-note">Points come from beating each other's fighters (more for title fights), stealing fighters, and every world title held (3 each).${t.act===2?` The Showdown comes when either side pulls clear — or by ${wkTxt((t.act2Week||S.week)+70)}.`:''}</div>`;
  if(t.calls.length&&t.act<5)h+=`<h3 class="hh" style="margin-top:14px">On the line</h3>`+t.calls.map(c=>`<div class="call"><div class="call-who">📞 ${callerName(c)} · answer by ${wkTxt(c.exp)}</div><div class="call-q">${c.text}</div>
    <div class="call-ch">${c.choices.map(x=>`<button class="evch-btn" data-sc="${c.id}:${x.k}"><b>${x.l}</b>${x.d?`<div style="font-size:calc(13px * var(--fs,1));color:var(--dim2)">${x.d}</div>`:''}</button>`).join('')}</div></div>`).join('');
  const sd=S.card.find(c=>c.showdown);
  if(sd)h+=`<div class="call" style="border-color:var(--gold)"><div class="call-who" style="color:var(--gold)">⚔ The Showdown — ${wkTxt(sd.fightWeek)}</div><div class="call-q" style="font-style:normal">${sd.fa.name} vs ${sd.fb.name} · ${money(sd.stake||0)} side bet</div></div>`;
  h+=`<div class="home-grid" style="margin-top:14px"><section class="hcol"><h3 class="hh">Conversations</h3>${t.log.length?t.log.slice(0,8).map(l=>`<div class="convo"><div class="cv-v"><span>${wkShort(l.wk)} · ${l.who||'Vane'}</span>${l.vane}</div><div class="cv-y"><span>You</span>${l.you}</div>${l.reply?`<div class="cv-r">${l.reply}</div>`:''}</div>`).join(''):'<div class="ha-empty">He hasn\'t called yet.</div>'}</section>
    <section class="hcol"><h3 class="hh">Iron Syndicate fighters</h3>${ironFighters().sort((a,b)=>a.rank-b.rank).map(f=>`<button class="hs-row" data-hf="${f.id}"><span class="hs-n">${nbf(f.nat)} ${f.name}${getBelts(f.id).length?` <em>${getBelts(f.id).map(b=>b.org).join(' ')}</em>`:''}</span><span class="hs-m">${DIVS[f.dIdx].abbr} #${f.rank} · ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}</span><span class="hs-s">${f.rating}</span></button>`).join('')||'<div class="ha-empty">None left.</div>'}
      <h3 class="hh" style="margin-top:14px">Head to head</h3>${t.results.length?t.results.slice(0,8).map(r=>`<div class="kv"><span>${wkShort(r.wk)}${r.showdown?' · SHOWDOWN':''}</span><b class="${r.won?'pos':'neg'}">${r.won?`${r.me} beat ${r.ir}`:`${r.ir} beat ${r.me}`}</b></div>`).join(''):'<div class="ha-empty">Your fighters haven\'t met his yet.</div>'}</section></div>`;
  el.innerHTML=h;
  el.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{const[i,k]=b.dataset.sc.split(':');storyChoice(+i,k);renderAll();});
  el.querySelectorAll('[data-hf]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.hf);if(f)showProfile(f);});
}

// ═══════════════════════════════════════════════
// CAREER MODE — setup, difficulty, legacy score, timeline, career end, Hall of Fame
// ═══════════════════════════════════════════════
const DIFFS={
  easy:  {name:'Contender',    desc:'More cash, kinder costs, a softer rival. One investor bailout if you go broke.',cash:40000,stat:6, oh:.8, purse:1.15,rival:35,vane:.6,inj:.7, mult:.75,bailout:true},
  pro:   {name:'Pro',          desc:'The game as designed.',cash:15000,stat:0, oh:1,  purse:1,   rival:45,vane:1, inj:1,  mult:1},
  hard:  {name:'Champion',     desc:'Thin margins, weaker starting fighters, a ruthless rival.',cash:13000,stat:-4,oh:1.08,purse:.9, rival:55,vane:1.4,inj:1.25,mult:1.35},
  legend:{name:'Hall of Famer',desc:'Next to nothing to start with. Every mistake costs you.',cash:13000, stat:-7,oh:1.25, purse:.8, rival:65,vane:1.8,inj:1.5,mult:1.75},
};
const TIERS=[[0,'Journeyman Promoter'],[200,'Local Operator'],[500,'Respected Matchmaker'],[1000,'Power Broker'],[1700,'Kingmaker'],[2700,'Hall of Famer'],[4000,'Immortal']];
const HOF_KEY='shq_hof';
const STABLE_EMPTY_CASH=12000; // replaces the three fighters a quick start hands you
const memberIncome=()=>isPromo()?0:isBoxer()?(S.boxerAm?amStipend(S.boxerAm):0):Math.round((400+S.rep*12)*DIFF().purse/10)*10;
const DIFF=()=>DIFFS[(S.career&&S.career.diff)||'pro']||DIFFS.pro;
let pendingCareer=null;

function initCareerMode(){
  if(!S.career||typeof S.career!=='object'){
    S.career={diff:'pro',manager:'',gym:'Syndicate HQ',years:0,startWeek:S.week,titles:S.myF.reduce((t,f)=>t+(f.titlesWon||0),0)+(S.legends||[]).reduce((t,l)=>t+(l.titles||0),0),defences:0,timeline:[],ended:false,bailout:false};
  }
  const C=S.career;C.timeline=C.timeline||[];C.peakRep=Math.max(C.peakRep||0,S.rep);C.peakCash=Math.max(C.peakCash||0,S.cash);C.titles=C.titles||0;C.defences=C.defences||0;
  const sm=document.querySelector('.logo small');if(sm)sm.textContent=`${C.gym!=='Syndicate HQ'?C.gym+' · ':''}${DIFF().name}${C.years?` · ${C.years} seasons`:''}`;
}
function milestone(icon,text){if(!S.career)return;S.career.timeline.unshift({wk:S.week,icon,text});if(S.career.timeline.length>80)S.career.timeline.pop();}
function applyDifficultyStart(){
  const d=DIFF();S.cash=pendingCareer&&pendingCareer.mode==='promo'?Math.round(200000*(d.purse||1)/1000)*1000:isBoxer()?(S.boxerAm?Math.round(d.cash*.2):Math.round(d.cash*.6)):d.cash+(pendingCareer&&pendingCareer.roster==='none'?STABLE_EMPTY_CASH:0);S.cashHistory=[S.cash];
  if(d.stat)S.myF.forEach(f=>{['power','speed','chin'].forEach(k=>f[k]=Math.max(25,Math.min(95,f[k]+d.stat)));f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;f.rH=[f.rating];});
  if(S.rival)S.rival.power=d.rival;
  rebuildR();
  milestone('🥊',S.boxerAm?`${S.career.gym} starts out as an amateur — ${d.name} difficulty.`:isBoxer()?`${S.career.gym} turns pro — ${d.name} difficulty${S.career.years?`, a ${S.career.years}-season career`:''}.`:`${S.career.manager?S.career.manager+' opens':'You open'} ${S.career.gym} — ${d.name} difficulty${S.career.years?`, a ${S.career.years}-season career`:''}.`);
}

// ── Legacy score
function legacyRows(){
  if(isPromo())return prRows();
  if(isBoxer())return boxerRows();
  const A=S.academy||{},L=S.legends||[],C=S.career;
  const rows=[
    ['Fight wins',S.totalWins||0,2],['Knockouts',S.totalKOs||0,1],
    ['World titles won',C.titles,25],['Successful title defences',C.defences,5],
    ['Unification wins',S.unificationsWon||0,30],['Undisputed champions crowned',S.undisputedWon||0,80],
    ['Pay-per-view headliners',S.ppvHeadlined||0,10],
    ['Grand Prix wins',S.gpWon||0,25],['Weeks with the pound-for-pound No.1',(S.p4p&&S.p4p.topWks)||0,1],
    ['Olympic medals',A.oly||0,15],['Amateur golds at Nationals or higher',A.golds||0,5],
    ['Academy graduates turned pro',A.graduates||0,5],['Prospect of the Year awards',(A.awards||[]).filter(a=>a.mine).length,20],
    ['Hall of Legends inductees',L.length,10],
    ['Beat Iron Syndicate in the Showdown',S.story&&S.story.flags&&S.story.flags.slayer?1:0,60],
    ['Beat Kross Promotions\' Heir',S.story&&S.story.flags&&S.story.flags.heirBeaten?1:0,70],
    ['Goals completed',S.goals.size,3],
    ['Peak reputation',C.peakRep||S.rep,1],['Peak bank balance (per $25,000)',Math.floor((C.peakCash||0)/25000),2],
  ];
  return rows.map(r=>({l:r[0],n:r[1],each:r[2],pts:r[1]*r[2]}));
}
function legacyScore(){if(S.career&&S.career.ended&&S.career.final)return S.career.final;const base=legacyRows().reduce((t,r)=>t+r.pts,0);return{base,total:Math.round(base*DIFF().mult)};}
function legacyTier(sc){const T=isPromo()?PR_TIERS:isBoxer()?BOXER_TIERS:TIERS;let t=T[0];T.forEach(x=>{if(sc>=x[0])t=x;});const i=T.indexOf(t),nx=T[i+1];return{name:t[1],floor:t[0],next:nx?nx[0]:null,nextName:nx?nx[1]:null};}

// ── Weekly
function careerModeTick(){
  initCareerMode();const C=S.career;
  C.peakRep=Math.max(C.peakRep||0,S.rep);C.peakCash=Math.max(C.peakCash||0,S.cash);
  if(S.week%52===1&&S.week>1)milestone('📅',`Season ${getYear()} begins. Legacy ${legacyScore().total}.`);
}
function careerOver(){const C=S.career;if(inAmateurs())return false;return C&&C.years&&!C.ended&&S.week-((isBoxer()&&S.proWeek)?S.proWeek-1:0)>C.years*52;}

// ── Hall of Fame (kept outside the save, across careers)
function readHOF(){try{return JSON.parse(localStorage.getItem(HOF_KEY))||[];}catch(e){return[];}}
function writeHOF(list){try{localStorage.setItem(HOF_KEY,JSON.stringify(list.slice(0,25)));}catch(e){}}
function bestFighter(){
  const pool=[...S.myF.map(f=>({name:f.name,w:f.wins,l:f.losses,t:f.titlesWon||0})),...(S.legends||[]).map(l=>({name:l.name,w:l.w,l:l.l,t:l.titles||0}))];
  return pool.sort((a,b)=>(b.t*10+b.w)-(a.t*10+a.w))[0]||null;
}
function endCareer(status){
  const C=S.career;if(!C||C.ended)return;
  if(S.scen&&!S.scen.status&&status!=='complete')scenFinish('lost');
  const sc=legacyScore();C.final=sc;C.ended=true;C.status=status;
  const sc2=sc,tier=legacyTier(sc.total),bf=bestFighter();
  milestone(status==='bankrupt'?'💸':'🏁',status==='bankrupt'?`${C.gym} goes bankrupt in season ${getYear()}.`:status==='retired'?`You retire from the sport after ${getYear()} season${getYear()>1?'s':''}.`:`Career complete after ${C.years} seasons.`);
  const entry={gym:C.gym,manager:C.manager,diff:C.diff,score:sc.total,tier:tier.name,seasons:getYear(),status,wins:S.totalWins,titles:C.titles,best:bf?bf.name:'',date:new Date().toISOString().slice(0,10)};
  const hof=readHOF();hof.push(entry);hof.sort((a,b)=>b.score-a.score);writeHOF(hof);
  C.hofRank=hof.indexOf(entry)+1;
  careerWrapUp();
  saveGame();
  showCareerSummary();
}
function showCareerSummary(){
  const C=S.career,sc=legacyScore(),tier=legacyTier(sc.total),bf=bestFighter(),broke=C.status==='bankrupt';
  const rows=legacyRows().filter(r=>r.n),D=isBoxer()?bxLife():null,over=bxDone();
  document.getElementById('cs-body').innerHTML=`
    <div class="cs-top"><div class="cs-status ${broke?'neg':''}">${broke?'Bankrupt':C.status==='retired'?'Retired':'Career complete'}</div>
      <div class="cs-gym">${C.gym}</div><div class="cs-sub">${D?[D.nick?`"${D.nick}"`:'',D.div].filter(Boolean).map(x=>x+' · ').join(''):C.manager?C.manager+' · ':''}${DIFF().name} · ${getYear()} season${getYear()>1?'s':''}</div></div>
    <div class="cs-score"><div><b>${sc.total.toLocaleString()}</b><span>Legacy score</span></div><div><b class="cs-tier">${tier.name}</b><span>${C.hofRank?`#${C.hofRank} in your Hall of Fame`:''}</span></div></div>
    <div class="cs-grid">
      <div><h4>Record</h4>${D?`<p>${bxRecTxt(D)} as a pro${D.ko!=null?` · ${D.ko} KO${D.ko!==1?'s':''}`:''}</p><p>${C.titles} world title${C.titles!==1?'s':''} · ${C.defences} defences</p>${D.br?`<p>Best world ranking: <b>#${D.br}</b></p>`:''}${D.earn?`<p>Career purses: <b>${money(D.earn)}</b></p>`:''}`
        :isPromo()?`<p>${prState().stats.events} shows · ${prState().stats.bouts} bouts</p><p>${prState().stats.champs} champions crowned · ${prState().stats.titleFights} title fights</p><p>Peak legitimacy: <b>${Math.round(prState().peak)}</b></p>${prState().stats.bestGate?`<p>Biggest gate: <b>${money(prState().stats.bestGate)}</b></p>`:''}${prState().stats.ppv?`<p>${prState().stats.ppv} on pay-per-view</p>`:''}`
        :`<p>${S.totalWins}-${Math.max(0,S.totalFights-S.totalWins)} as a promoter · ${S.totalKOs} KOs</p><p>${C.titles} world title${C.titles!==1?'s':''} · ${C.defences} defences</p>${bf?`<p>Greatest fighter: <b>${bf.name}</b> (${bf.w}-${bf.l}${bf.t?`, ${bf.t}× champion`:''})</p>`:''}`}</div>
      <div><h4>Where the points came from</h4>${rows.sort((a,b)=>b.pts-a.pts).slice(0,6).map(r=>`<p class="cs-row"><span>${r.l} (${r.n})</span><b>${r.pts}</b></p>`).join('')}${DIFF().mult!==1?`<p class="cs-row"><span>${DIFF().name} difficulty</span><b>×${DIFF().mult}</b></p>`:''}</div>
    </div>
    ${wrapHTML()}<h4 style="margin-top:12px">Moments</h4>
    <div class="cs-tl">${C.timeline.slice(0,10).map(t=>`<div><span>${wkShort(t.wk)}</span>${t.icon} ${isBoxer()?t.text.replace(/ and enters the Hall of Legends/,''):t.text}</div>`).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
      ${broke||over?'':'<button class="btn g" id="cs-cont" style="flex:1;padding:9px;font-size:calc(15px * var(--fs,1))">Keep playing (score is locked)</button>'}
 <button class="btn" id="cs-card" style="flex:1;padding:9px;font-size:calc(15px * var(--fs,1))">🖼 Career card</button>
      <button class="btn ${broke?'g':''}" id="cs-new" style="flex:1;padding:9px;font-size:calc(15px * var(--fs,1))">Start a new career</button>
    </div>`;
  document.getElementById('cs-bg').classList.add('on');
  {const dz=document.getElementById('cs-doc');if(dz)dz.onclick=openDoc;}
  {const cc=document.getElementById('cs-card');if(cc)cc.onclick=()=>{
    // a finished fighter's career stays on the final screen: the card opens over it
    if(over)document.getElementById('set-bg').style.zIndex=9600;else document.getElementById('cs-bg').classList.remove('on');
    cardOpen();};}
  const c=document.getElementById('cs-cont');if(c)c.onclick=()=>{document.getElementById('cs-bg').classList.remove('on');renderAll();};
  document.getElementById('cs-new').onclick=()=>{gameReady=false;clearTimeout(saveTimer);try{localStorage.removeItem(SAVE_KEY);}catch(e){}location.reload();};
}

// ── Setup screen on the splash
function hofHTML(n){return hofHTML0(n)+hofFightersHTML(n);}
function hofHTML0(n){
  const h=readHOF();if(!h.length)return '';
  return `<div class="hof"><div class="hof-t">Your Hall of Fame</div>${h.slice(0,n).map((e,i)=>`<div class="hof-r"><span>${i+1}</span><b>${e.gym}</b><em>${e.tier} · ${DIFFS[e.diff]?.name||''} · ${e.seasons} season${e.seasons>1?'s':''}${e.status==='bankrupt'?' · bankrupt':''}</em><i>${e.score.toLocaleString()}</i></div>`).join('')}</div>`;
}
function showSetup(){
  const box=document.getElementById('splash-setup');
  document.getElementById('splash-menu').classList.remove('on');
  document.getElementById('splash-tip').style.display='none';
  let diff='pro',years=0,mode='stable',roster='none';
  box.innerHTML=`<div class="su-t">New career</div>
    <div class="su-l">Game mode</div>
    <div class="su-d su-m"><button class="su-o on" data-mode="stable"><b>🏢 Stable</b><span>Run a gym: sign fighters, book their fights, promote shows, build a dynasty.</span></button><button class="su-o" data-mode="boxer"><b>🥊 Boxer</b><span>Be the fighter: one career from your pro debut to retirement. You fight every round.</span></button><button class="su-o" data-mode="promo"><b>🏟 Promotion</b><span>Run your own league: an exclusive roster, your own events and champions — take over the sport.</span></button><button class="su-o" data-mode="scen"><b>🎯 Scenarios</b><span>A ready-made start with one goal and a deadline. Beat your best score.</span></button></div>
    <div id="su-stable"><div class="su-f"><label>Your name<input id="su-man" maxlength="24" placeholder="e.g. Dbag"></label><label>Gym name<input id="su-gym" maxlength="28" value="Syndicate HQ"></label></div>
      <div class="su-l">Starting fighters</div>
      <div class="su-d su-m"><button class="su-o on" data-roster="none"><b>Nobody — build it yourself</b><span>An empty gym and $${(STABLE_EMPTY_CASH).toLocaleString()} extra. Sign free agents or scout a prospect to get going.</span></button><button class="su-o" data-roster="classic"><b>Three fighters</b><span>Quick start: three fighters already signed to your gym.</span></button></div></div>
    <div id="su-boxer" style="display:none">${boxerSetupHTML()}</div>
    <div id="su-promo" style="display:none">${promoSetupHTML()}</div>
    <div id="su-scen" style="display:none">${scenSetupHTML()}</div>
    <div id="su-dl">${eraSetupHTML()}<div class="su-l">Difficulty</div>
    <div class="su-d">${Object.entries(DIFFS).map(([k,v])=>`<button class="su-o${k===diff?' on':''}" data-diff="${k}"><b>${v.name}</b><span>${v.desc}</span><em>$${v.cash.toLocaleString()} to start · score ×${v.mult}</em></button>`).join('')}</div>
    <div class="su-l">Career length</div>
    <div class="su-y">${[[0,'Open-ended','Play as long as you like and retire when you choose.'],[5,'5 seasons','A focused career. Final score after year 5.'],[10,'10 seasons','Build a dynasty. Final score after year 10.']].map(([y,l,dsc])=>`<button class="su-o${y===years?' on':''}" data-yrs="${y}"><b>${l}</b><span>${dsc}</span></button>`).join('')}</div></div>
    <button class="splash-btn main" id="su-go" style="margin-top:14px;width:100%">Start career</button>
    ${[0,1,2].some(i=>readSlot(i))?'<button class="splash-btn alt" id="su-back" style="margin-top:8px;width:100%">‹ BACK TO SAVE SLOTS</button>':''}
    <div class="su-restore"><a id="su-restore">📥 Moving a career from another device? Paste its save code</a>
      <div id="su-restorebox" style="display:none"><textarea class="bk-ta" placeholder="Paste a save code (it starts SHQ1:) or the contents of a backup file"></textarea><div class="snote" id="su-restoreprev"></div><button class="splash-btn alt" id="su-restorego" style="width:100%">LOAD INTO SLOT ${SAVE_SLOT+1}</button></div></div>
    ${hofHTML(5)}`;
  box.classList.add('on');
  {const bk=document.getElementById('su-back');if(bk)bk.onclick=()=>{box.classList.remove('on');showStartMenu();};}
  {const rb=box.querySelector('#su-restorebox'),ta=rb.querySelector('textarea'),pv=rb.querySelector('#su-restoreprev');
    box.querySelector('#su-restore').onclick=()=>{rb.style.display=rb.style.display==='none'?'':'none';};
    ta.oninput=()=>{const R=ta.value.trim().length>20?bkRead(ta.value):null;pv.textContent=ta.value.trim().length>20?(R?`Found: ${bkDescribe(R.d)}.`:'That is not a Syndicate HQ save.'):'';};
    rb.querySelector('#su-restorego').onclick=()=>{const R=bkRead(ta.value);if(!R){alert('That is not a Syndicate HQ save code.');return;}
      try{localStorage.setItem(SAVE_KEY,lzPack(R.json));}catch(e){alert('Not enough storage space for that save.');return;}box.classList.remove('on');showStartMenu();};}
  const bxSpec=boxerSetupWire(box),prSpec=promoSetupWire(box),scSpec=scenSetupWire(box),erSpec=eraSetupWire(box);
  box.querySelectorAll('[data-roster]').forEach(b=>b.onclick=()=>{roster=b.dataset.roster;box.querySelectorAll('[data-roster]').forEach(x=>x.classList.toggle('on',x===b));});
  box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;box.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('on',x===b));
    box.querySelector('#su-stable').style.display=mode==='stable'?'':'none';box.querySelector('#su-boxer').style.display=mode==='boxer'?'':'none';box.querySelector('#su-promo').style.display=mode==='promo'?'':'none';
    box.querySelector('#su-scen').style.display=mode==='scen'?'':'none';box.querySelector('#su-dl').style.display=mode==='scen'?'none':'';});
  box.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{diff=b.dataset.diff;box.querySelectorAll('[data-diff]').forEach(x=>x.classList.toggle('on',x===b));});
  box.querySelectorAll('[data-yrs]').forEach(b=>b.onclick=()=>{years=+b.dataset.yrs;box.querySelectorAll('[data-yrs]').forEach(x=>x.classList.toggle('on',x===b));});
  document.getElementById('su-go').onclick=()=>{
    if(pendingCareer)return;
    if(mode==='scen'){const sp=scSpec();document.getElementById('su-go').disabled=true;pendingCareer=scenCareer(sp.id,sp.name);}
    else if(mode==='promo'){const sp=prSpec();if(!sp.name){toast('Name your promotion.','r');return;}
      document.getElementById('su-go').disabled=true;
      pendingCareer={diff,years,mode:'promo',promo:sp,manager:'',gym:sp.name,...erSpec()};}
    else if(mode==='boxer'){const sp=bxSpec();if(!sp.name){toast('Give your fighter a name.','r');return;}
      if(sp.pts.power+sp.pts.speed+sp.pts.chin<BOXER_POINTS){toast(`You still have ${BOXER_POINTS-sp.pts.power-sp.pts.speed-sp.pts.chin} ability points to spend.`,'r');return;}
      document.getElementById('su-go').disabled=true;
      pendingCareer={diff,years,mode:'boxer',boxer:sp,manager:sp.name,gym:sp.name,...erSpec()};}
    else{
    document.getElementById('su-go').disabled=true;
    pendingCareer={diff,years,roster,manager:document.getElementById('su-man').value.trim(),gym:document.getElementById('su-gym').value.trim()||'Syndicate HQ',...erSpec()};}
    try{localStorage.removeItem(SAVE_KEY);}catch(e){}
    closeSplash(()=>init());
  };
}

// ── Legacy page (Gym → Legacy)
function renderLegacy(el){
  initCareerMode();const C=S.career,sc=legacyScore(),tier=legacyTier(sc.total),rows=legacyRows();
  document.getElementById('bcast-txt').textContent='Legacy';
  const pctNext=tier.next?Math.round((sc.total-tier.floor)/(tier.next-tier.floor)*100):100;
  let h=`<section class="leg-hero"><div><div class="leg-score">${sc.total.toLocaleString()}</div><div class="leg-lbl">Legacy score${DIFF().mult!==1?` (${sc.base.toLocaleString()} × ${DIFF().mult} for ${DIFF().name})`:''}</div></div>
    <div style="flex:1;min-width:220px"><div class="leg-tier">${tier.name}</div>
      ${tier.next?`<div class="leg-next"><div><i style="width:${pctNext}%"></i></div><span>${(tier.next-sc.total).toLocaleString()} to ${tier.nextName}</span></div>`:'<div class="leg-next"><span>The highest tier there is.</span></div>'}
      <button class="btn" id="leg-card" style="margin-top:8px">🖼 Career card</button>
      <div class="leg-meta">${C.gym}${C.manager?` · ${C.manager}`:''} · ${DIFF().name} · ${C.years?`Season ${Math.min(getYear(),C.years)} of ${C.years}`:'Open-ended career'}${C.ended?' · career finished (score locked)':''}</div></div></section>
  <div class="home-grid"><section class="hcol"><h3 class="hh">Where the points come from</h3>
    ${rows.map(r=>`<div class="kv ${r.n?'':'zero'}"><span>${r.l}${r.n?` — ${r.n}`:''}</span><b>${r.pts?r.pts.toLocaleString():`${r.each} each`}</b></div>`).join('')}
  </section><section class="hcol"><h3 class="hh">Career timeline</h3>
    ${C.timeline.length?C.timeline.slice(0,18).map(t=>`<div class="tl"><span>${wkShort(t.wk)}</span><div>${t.icon} ${isBoxer()?t.text.replace(/ and enters the Hall of Legends/,''):t.text}</div></div>`).join(''):'<div class="ha-empty">Your story starts here.</div>'}
    ${hofHTML(10)}
    ${!C.ended?`<button class="btn r" id="leg-retire" style="margin-top:14px">${C.years?'Retire early':'Retire from the sport'} — lock in my score</button>`:''}
  </section></div>`;
  el.innerHTML=h;
  const lc=document.getElementById('leg-card');if(lc)lc.onclick=()=>cardOpen();
  const r=document.getElementById('leg-retire');
  if(r)r.onclick=()=>{const me=meF();
    if(!confirm(`Retire now with a legacy score of ${sc.total.toLocaleString()}? ${isBoxer()?'That is the end of this career.':'You can keep playing afterwards, but the score is locked.'}`))return;
    if(me){retireMine(me);chkGoals();renderAll();}else endCareer('retired');};
}

