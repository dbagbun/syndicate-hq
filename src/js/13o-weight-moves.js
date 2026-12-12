// ═══════════════════════════════════════════════
// MOVING WEIGHT — young fighters fill out, cuts get harder, and sooner or later
// the question comes: move up? The world's fighters move too. Titles won in more
// than one division make a multi-weight champion.
// fighters: f.walkLb grows on birthdays, f.tDivs (divisions he's won a world title in), f.wtAsk
// ═══════════════════════════════════════════════
// the next division up the scale (same code), if it isn't a giant leap
function wmUp(d){
  const u=d-1;if(u<0||!sameCode(u,d))return null;
  const a=divLimit(d),b=divLimit(u);if(b&&a&&b/a>1.12)return null;
  return u;
}
// change a fighter's division (the weight-move modal, story moments and the AI all come here)
function wmMove(f,nd,silent){
  const myB=getBelts(f.id);
  myB.forEach(b=>stripBelt(b.dIdx,ORGS.indexOf(b.org),'vacated — champion moving divisions'));
  S.belts.forEach(dv=>dv.forEach(b=>{if(b&&b.interim&&b.interim.hId===f.id)b.interim=null;}));   // interim titles stay behind too
  f.elimFor=null;S.offers=S.offers.filter(o=>o.fighter!==f&&o.opp!==f);
  const from=f.dIdx;f.dIdx=nd;f.weightCamp=S.week+2;f.coolUntil=Math.max(f.coolUntil||0,S.week+2);
  if(f.myFighter)S.divisionMoves=(S.divisionMoves||0)+1;
  f.wtMoves=(f.wtMoves||0)+1;
  if(!silent){log(`${f.name} moving ${nd<from?'up':'down'} to ${DIVS[nd].name} — 2-week weight camp.`,'blue');rebuildR();}
  return true;
}
// birthdays: the body keeps growing into the mid-twenties
const wmGrow=age=>age<=20?.012:age<=23?.008:age<=26?.004:0;
function wmTick(evts){
  const locked=lockedIds();let moved=0;
  S.fighters.forEach(f=>{
    if(S.week%52!==f.bday)return;
    const g=wmGrow(f.age);if(!g)return;
    const lim=divLimit(f.dIdx),up=wmUp(f.dIdx);
    if(lim&&up==null&&cutPct(f)>=13)return;   // nowhere to go: he stays as he is
    f.walkLb=Math.round(walkLb(f)*(1+g)*2)/2;
    if(f.myFighter||!lim||up==null||locked.has(f.id)||getBelts(f.id).length||f.bookedOnCard)return;
    if(cutPct(f)>=15&&cutPct(f,up)>=-4&&Math.random()<.6){wmMove(f,up,true);moved++;
      if(f.rank<=15)log(`⚖ ${f.name} (#${f.rank} ${DIVS[up+1].name}) can't make the weight any more and moves up to ${DIVS[up].name}.`,'world');}
  });
  if(moved)rebuildR();
}
// a world title in a division he hadn't won one in before
function wmTitleDiv(f,d){
  f.tDivs=f.tDivs||[];if(f.tDivs.includes(d))return;f.tDivs.push(d);
  if(f.tDivs.length>=2){
    log(`🏆 ${f.name} is now a ${f.tDivs.length}-weight world champion.`,f.myFighter?'hot':'world');
    if(f.myFighter){S.multiWeight=Math.max(S.multiWeight||0,f.tDivs.length);milestone('⚖️',`${f.name}: ${f.tDivs.length}-weight world champion`);boostStar(f,5);}
  }
}
const wmCutTxt=f=>{const p=cutPct(f);return divLimit(f.dIdx)?`walks ${walkLb(f)} lbs · ${p<0?'under the limit':`${p}% cut (${cutLbl(p)[0].toLowerCase()})`}`:`walks ${walkLb(f)} lbs — no limit at heavyweight`;};
const wmNutri=f=>Math.round((3000+(f.starPower||0)*80)/500)*500;
function wmNutriFx(f){const c=wmNutri(f);if(S.cash<c)return false;ledger(`Nutritionist — ${f.name}`,-c);f.walkLb=Math.round(walkLb(f)*.975*2)/2;return true;}

// ── the moment it can't go on: Boxer story
BXS_BEATS.weight={when:(me,B)=>!!divLimit(me.dIdx)&&cutPct(me)>=11&&wmUp(me.dIdx)!=null&&(B.wtAsk||0)<=S.week&&!me.bookedOnCard&&!S.card.some(c=>c.fa===me||c.fb===me),
  title:()=>'THE SCALES DON\'T LIE',
  text:me=>`Fight week used to be hard. Now it's frightening: you're ${wmCutTxt(me)}. ${bxTrName()} wants a decision — move up to ${DIVS[wmUp(me.dIdx)].name}, or keep killing yourself to make ${divLimit(me.dIdx)}.`,
  opts:[
    {l:'Move up a division',fx:(me,B)=>{const u=wmUp(me.dIdx);if(u!=null)wmMove(me,u);B.wtAsk=S.week+52;B.done.weight=false;adjM(me,6);},r:'Two weeks to settle at the new weight. You feel stronger already.'},
    {l:'Hire a nutritionist',fx:(me,B)=>{wmNutriFx(me);B.wtAsk=S.week+26;B.done.weight=false;},r:'Meal plans, sauna sessions, early nights. It buys you a little time.'},
    {l:'Stay and make the weight',fx:(me,B)=>{adjM(me,-4);B.wtAsk=S.week+26;B.done.weight=false;},r:'You\'ll make it. You always do. Somehow.'},
  ]};
BXS_BEATS.conquer={when:me=>{const b=getBelts(me.id);return b.length&&b.some(x=>(x.def||0)>=3)&&me.age>=25&&wmUp(me.dIdx)!=null&&!me.bookedOnCard&&!(me.tDivs||[]).includes(wmUp(me.dIdx));},
  title:()=>'ANOTHER DIVISION?',
  text:me=>`Three defences and nobody left who wants it. The talk is of ${DIVS[wmUp(me.dIdx)].name} — new belts, new money, and a place in history as a two-weight champion. Moving up means giving up your titles.`,
  opts:[
    {l:'Give up the belts and move up',fx:me=>{const u=wmUp(me.dIdx);if(u!=null)wmMove(me,u);boostStar(me,4);},r:'You vacate the titles and go looking for more.'},
    {l:'Stay and keep defending',fx:me=>{adjM(me,3);},r:'Unfinished business here first.'},
  ]};
BXS_ORDER.splice(BXS_ORDER.indexOf('family'),0,'weight','conquer');

// ── Stable: one of your fighters can't make the weight
SST_F.weight={when:f=>!!divLimit(f.dIdx)&&cutPct(f)>=11&&wmUp(f.dIdx)!=null&&(f.sty.wtAsk||0)<=S.week&&!f.bookedOnCard&&!S.card.some(c=>c.isMine&&(c.fa===f||c.fb===f)),
  title:f=>`${f.name.toUpperCase()} IS STRUGGLING TO MAKE WEIGHT`,
  text:f=>`He ${wmCutTxt(f)}, and ${sTr(f)} says the last cut nearly put him in hospital. Time to move him up to ${DIVS[wmUp(f.dIdx)].name}?`,
  opts:[{l:'Move him up',fx:f=>{const u=wmUp(f.dIdx);if(u!=null)wmMove(f,u);adjM(f,6);},r:'Two weeks to settle at the new weight.'},
        {l:`Hire a nutritionist`,fx:f=>{wmNutriFx(f);},r:'Meal plans and a sauna. It buys a little time.'},
        {l:'He makes the weight',fx:f=>{adjM(f,-5);},r:'He goes quiet. Fight weeks are going to be grim.'}],
  after:f=>{f.sty.wtAsk=S.week+26;f.sty.done.weight=false;}};
SST_ORDER.splice(SST_ORDER.indexOf('slump'),0,'weight');

REC_DEFS.push(['divs','World titles in most divisions','',1]);
GOALS.push({id:'twoweight',icon:'⚖️',name:'Two-Weight World Champion',desc:'Win world titles in two divisions with the same fighter',rw:{$:30000,r:5},chk:s=>(s.multiWeight||0)>=2,pg:s=>({c:Math.min(2,s.multiWeight||0),m:2})});
GUIDE.splice(6,0,['⚖️ Moving weight',`Fighters keep filling out until their mid-twenties, so a cut that was easy at 20 can be brutal at 25. Check the cut on a fighter's profile — a <b>big or brutal cut</b> drains stamina and chin on fight night. Move up a division (profile → Change division; it takes a two-week weight camp and vacates any belts), hire a nutritionist to buy time, or keep suffering. Win world titles in two divisions with the same fighter and he's a <b>multi-weight champion</b>. The rest of the world moves up too.`]);
function wmTeamHTML(me){
  const u=wmUp(me.dIdx),p=cutPct(me);
  return `<div class="div-hdr">⚖️ Your weight</div><div class="snote" style="margin:2px 0">${DIVS[me.dIdx].name}: you ${wmCutTxt(me)}.${u!=null&&divLimit(me.dIdx)?` Up at ${DIVS[u].name} (${divLimit(u)||'no limit'}) you'd ${cutPct(me,u)<0?'be giving away size':`cut ${cutPct(me,u)}%`}.`:''}${p>=11?' <b>The cut is getting dangerous.</b>':''}${(me.tDivs||[]).length?` World titles won at ${me.tDivs.map(d=>DIVS[d].abbr).join(', ')}.`:''}
    <button class="btn b" id="bx-wm" style="margin-left:6px;padding:1px 10px">CHANGE DIVISION</button></div>`;
}

// ═══════════════════════════════════════════════
// WORLD MATCHMAKING — the AI's weekly fights: close in rank and rating, no
// re-runs of last year's fight, and champions who go looking for the best.
// ═══════════════════════════════════════════════
function aiPickOpp(f,pk,champ){
  const recent=x=>{const L=(S.h2h||{})[pairKey(f,x)];return !!(L&&L.length&&S.week-L[L.length-1].wk<52);};
  let c=pk.filter(x=>!recent(x));if(!c.length)c=pk;
  const wt=c.map(x=>{const dr=Math.abs((x.rank||99)-(f.rank||99)),dq=Math.abs((x.rating||60)-(f.rating||60));
    return 1/(1+dr/3)*(dq>12?.3:1)*(champ&&x.rank<=5?2.5:1);});
  let r=Math.random()*wt.reduce((t,v)=>t+v,0);
  for(let i=0;i<c.length;i++){r-=wt[i];if(r<=0)return c[i];}
  return c[c.length-1];
}
