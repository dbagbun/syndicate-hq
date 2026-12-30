// ═══════════════════════════════════════════════
// ONBOARDING — a short welcome for each mode, a "Getting started" checklist on
// the Home page that ticks itself off from real game state, "Show me" buttons
// that jump to the right screen and highlight what to press, and a mode-aware guide.
// State: S.ob {hidden, finished, flags, seen}
// ═══════════════════════════════════════════════
function obState(){if(!S.ob)S.ob={hidden:S.week>12,finished:false,flags:{},seen:{}};return S.ob;}   // careers already under way don't get the checklist
const obMark=k=>{if(S)obState().flags[k]=1;};
const obSeen=t=>{if(S&&gameReady)obState().seen[t]=1;};
const obModeKey=()=>isPromo()?'promo':inAmateurs()?'am':isBoxer()?'boxer':'stable';
// highlight something on screen (after the screen has rendered)
let obLastFlash=null;   // the element most recently highlighted (the tests check it)
function obFlash(sel,miss){
  setTimeout(()=>{
    const el=[...document.querySelectorAll(sel)].find(e=>e.offsetParent!==null||e.getClientRects().length)||document.querySelector(sel);
    if(!el){if(miss)toast(miss,'b',4500);return;}
    obLastFlash=el;el.classList.add('ob-flash');try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}
    setTimeout(()=>el.classList.remove('ob-flash'),4200);
  },80);
}
const obGo=(tab,sel,miss)=>()=>{setTab(tab);if(sel)obFlash(sel,miss);};
const OB_STEPS={
  stable:[
    {id:'sign', t:'Sign a fighter',               d:'No fighters, no fights. Free agents want a signing bonus, a cut of their purses and a weekly wage — cheap ones are fine to start.',done:()=>S.myF.length>0,go:()=>{mktInit();mktF.sort='cheap';mktF.rev=false;mktF.n=40;obGo('market','[data-mk]')();}},
    {id:'offer',t:'Accept a fight offer',         d:'Every fighter gets offers — usually a choice of two. Pick an opponent he can beat; the fight date and camp length are on the offer.',done:()=>S.card.some(c=>c.isMine)||S.totalFights>0,go:obGo('offers','[data-acc]','No offers yet — advance a week (Space) and they\'ll come in.')},
    {id:'staff',t:'Hire your first staff member', d:'A coach, a cutman or a sparring coach makes training, camps and corners better.',done:()=>!!(S.staff&&S.staff.size),go:obGo('staff','[data-sthire]')},
    {id:'win',  t:'Win a fight',                  d:'Press Advance week (or Space) until fight night. Watch live and make the corner calls between rounds — or simulate it.',done:()=>S.totalWins>0,go:obGo('card',null)},
    {id:'fac',  t:'Start building a gym facility',d:'Facilities make every fighter better. Strength & conditioning is the cheapest place to start.',done:()=>!!S.fac&&(!!S.fac.build||Object.keys(FAC).some(k=>S.fac[k])),go:obGo('gym','[data-fac]')},
  ],
  am:[
    {id:'enter',t:'Enter a tournament',           d:'Amateurs fight in tournaments, not single fights. Start with a Regional Championships.',done:()=>!!S.boxerAm&&(S.boxerAm.entered.length>0||S.boxerAm.results.length>0),go:obGo('home','[data-ame]')},
    {id:'train',t:'Spend your training points',   d:'Points come in every week. Put them into power, speed or chin.',done:()=>!!obState().flags.amtrain,go:obGo('home','[data-amt]','No points yet — they build up week by week.')},
    {id:'bout', t:'Fight your first bout',        d:'Advance the weeks (Space) until the tournament comes round.',done:()=>!!S.boxerAm&&S.boxerAm.amW+S.boxerAm.amL>0,go:obGo('home',null)},
    {id:'medal',t:'Win a medal',                  d:'Medals bring a bigger stipend, star power and a fast track in the pros.',done:()=>!!S.boxerAm&&S.boxerAm.medals.length>0,go:obGo('home','[data-ame]')},
  ],
  boxer:[
    {id:'offer',t:'Pick your first fight',        d:'You get several offers: a level fight, a step-up, a tune-up. Start with one you can win.',done:()=>S.card.some(c=>c.isMine)||S.totalFights>0,go:obGo('offers','[data-acc]','No offers yet — advance a week (Space).')},
    {id:'train',t:'Spend your training points',   d:'Open your profile (your card on the left) and put points into power, speed or chin.',done:()=>!!obState().flags.train,go:()=>{const f=meF();if(f){profTab='camp';showProfile(f);obFlash('[data-attr]','No points yet — they build up week by week.');}}},
    {id:'team', t:'Meet your team',               d:'Your manager, promoter pitches and call-outs live on Fights → Team.',done:()=>!!obState().seen.team,go:obGo('team',null)},
    {id:'win',  t:'Win a fight',                  d:'Advance to fight night, then fight it round by round: tactics, pace and the clinch are your calls.',done:()=>S.totalWins>0,go:obGo('card',null)},
    {id:'call', t:'Call someone out',             d:'Pick a fight in public — it builds your name even when they say no.',done:()=>!!S.bx&&(S.bx.callCd>0||S.bx.callWins>0),go:obGo('team','[data-bxc]')},
  ],
  promo:[
    {id:'sign', t:'Sign four fighters',           d:'Two in the same division make a fight. Anyone outside the world top 20 will sign with a new promotion.',done:()=>S.myF.length>=4||(S.pr&&S.pr.stats.events>0),go:()=>{mktInit();mktF.sort='cheap';mktF.rev=false;mktF.n=40;obGo('market','[data-prs]')();}},
    {id:'card', t:'Book your first card',         d:'Put two or more bouts on the Event page — or let the matchmaker fill it.',done:()=>!!S.pr&&((S.pr.next&&S.pr.next.bouts.length>=2)||S.pr.stats.events>0),go:obGo('event','#pr-auto')},
    {id:'tv',   t:'Look at your TV deal',         d:'Business → Company: your TV partner, the calendar, investments and the rival promotions.',done:()=>!!obState().seen.company,go:obGo('company','[data-prtv]')},
    {id:'event',t:'Run your first event',         d:'Advance the weeks (Space) to fight night, then watch the main event or simulate the card.',done:()=>!!S.pr&&S.pr.stats.events>0,go:obGo('event',null)},
    {id:'champ',t:'Crown a champion',             d:'Two of a division\'s top three can fight for your vacant title — tick "title" when you add the bout.',done:()=>!!S.pr&&S.pr.stats.champs>0,go:obGo('event','#pr-t')},
  ],
};
const obSteps=()=>OB_STEPS[obModeKey()]||[];
// the next thing to do: the next checklist step, then a sensible default
function obHint(){
  const n=obSteps().find(s=>!s.done());if(n&&!obState().hidden)return n.t;
  const it=buildInbox().find(i=>i.type==='urg');if(it)return `Deal with: ${gtx(it.title)}`;
  return 'Advance the week when you\'re ready (Space)';
}
function obCardHTML(){
  const O=obState();if(O.hidden)return '';
  const st=obSteps();if(!st.length)return '';
  const done=st.filter(s=>s.done()).length,next=st.find(s=>!s.done());
  if(!next&&!O.finished){O.finished=true;log('🎓 Getting started: all done. You know your way around — the rest is up to you.','green');toast('🎓 Getting started: complete!','g',4000);}
  return `<section class="ob-card"><div class="ob-top"><b>🎓 Getting started</b><span>${done}/${st.length}</span><button class="linkbtn" id="ob-hide">${next?'hide':'done — hide'}</button></div>
    <div class="ob-bar"><i style="width:${Math.round(done/st.length*100)}%"></i></div>
    <ol class="ob-list">${st.map(s=>{const ok=s.done(),cur=s===next;
      return `<li class="${ok?'ok':cur?'cur':''}"><span class="ob-tick">${ok?'✓':cur?'➜':'○'}</span><div><div class="ob-t">${s.t}</div>${cur?`<div class="ob-d">${s.d}</div>`:''}</div>${cur?`<button class="btn g" data-obgo="${s.id}">Show me</button>`:''}</li>`;}).join('')}</ol></section>`;
}
function obWire(el){
  const h=el.querySelector('#ob-hide');if(h)h.onclick=()=>{obState().hidden=true;renderAll();};
  el.querySelectorAll('[data-obgo]').forEach(b=>b.onclick=()=>{const s=obSteps().find(x=>x.id===b.dataset.obgo);if(s)s.go();});
}
// "Next:" strip for the top of the Home page
function obNextHTML(){return `<div class="ob-next"><span>Next:</span> ${obHint()}</div>`;}

// ── First launch: a short welcome for the mode you picked (the full guide is one click away)
const OB_WELCOME={
  stable:['Your gym','You run a boxing stable: sign fighters, take their fights, and climb the rankings to world titles.',['Sign fighters in <b>Business → Contracts &amp; free agents</b> .','Each week, accept <b>offers</b> for your fighters — you choose the opponent.','<b>Advance the week</b> with the button or Space. Fight night pauses the game.','Money runs everything: purses and sponsors in, wages and upkeep out.']],
  boxer:['Your career','You are the fighter. Every decision — and every round — is yours.',['Pick fights from your <b>offers</b>; turn them down to wait for better.','Spend <b>training points</b> from your profile (your card on the left).','In the ring you choose tactics, pace and when to clinch, round by round.','Your <b>team</b> (manager, promoter, call-outs) is on Fights → Team.']],
  am:['The amateurs','Every pro starts here: tournaments, medals, and a decision about when to turn pro.',['<b>Enter tournaments</b> from the Overview page — regional first, then bigger.','<b>Spend training points</b> as they come in.','Medals mean a bigger stipend and a fast track once you turn pro.','You can turn pro from 18 — and you must by 25.']],
  promo:['Your promotion','You run a closed league: your fighters only fight each other, on your shows.',['<b>Sign fighters</b> in Business → Contracts &amp; free agents — two per division make a fight.','<b>Build each card</b> on Fights → Next event, or let the matchmaker do it.','Legitimacy grows with good cards and lets you sign better fighters.','Your TV deal, calendar and investments are on <b>Business → Company</b>.']],
};
function openWelcome(){
  const k=obModeKey(),W=OB_WELCOME[k]||OB_WELCOME.stable;
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent=`WELCOME — ${W[0].toUpperCase()}`;
  body.innerHTML=`<div class="ob-w"><p>${W[1]}</p><ul>${W[2].map(x=>`<li>${x}</li>`).join('')}</ul>
    <p class="ob-wn">A <b>Getting started</b> checklist on the Home page walks you through your first weeks — press <b>Show me</b> on any step.</p></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" id="ob-go" style="flex:1;padding:9px">LET'S GO</button><button class="btn" id="ob-guide" style="flex:1;padding:9px">READ THE FULL GUIDE</button></div>`;
  const close=()=>{lsSet('shq_guide','1');bg.classList.remove('on');};
  document.getElementById('ob-go').onclick=()=>{close();obState().hidden=false;setTab('home');};
  document.getElementById('ob-guide').onclick=()=>{lsSet('shq_guide','1');openGuide(true);};
  bg.classList.add('on');
}
// guide sections that only make sense in one mode (the rest show everywhere)
const GUIDE_MODES={'🥊 Build a stable':'stable','🏗 Building the gym (Stable)':'stable','🏟 Promotion mode':'promo','🏢 Running the promotion':'promo','🥊 Your team (Boxer mode)':'boxer'};
GUIDE.unshift(['🎓 Getting started',`The <b>Getting started</b> checklist on the Home page walks you through your first weeks in whichever mode you're playing — each step has a <b>Show me</b> button. Hid it by mistake? <button class="linkbtn" id="ob-again">Bring the checklist back</button>.`]);
