// ═══════════════════════════════════════════════
// CONTROLS
// ═══════════════════════════════════════════════
document.querySelectorAll('.tab').forEach(tab=>{
  tab.onclick=()=>{document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));tab.classList.add('on');activeTab=tab.dataset.tab;renderStage();};
});
// one press, one week: a second press while the calendar is turning is ignored
const advBusy=()=>document.getElementById('advance-overlay').classList.contains('on');
document.getElementById('adv-btn').onclick=()=>{if(!advBusy())advWeek();};
document.getElementById('scout-btn').onclick=()=>{
  if(S.cash<1000){toast('Need $1,000 to scout!','r');return;}
  const d=Math.floor(Math.random()*DIVS.length);
  const minR=S.rep>=50?60:S.rep>=25?45:30;
  const prospects=S.rankings[d].filter(f=>!f.myFighter&&!f.apex&&f.rating>=minR&&f.age<=26&&!getBelts(f.id).length&&potOf(f)-f.rating>=6).sort((a,b)=>prospectScore(b)-prospectScore(a)).slice(0,6);
  if(!prospects.length){toast('No prospects found. Try next week.','');return;}
  const p=prospects[Math.floor(Math.random()*prospects.length)];
  ledger('Scouting fee',-1000);
  toast(`Scout: ${p.nat.code} "${p.nick||''}" ${p.name} — ${DIVS[d].name} #${p.rank}`,'',4000);
  log(`Scout: ${p.nat.code} "${p.nick||''}" ${p.name} — ${DIVS[d].name} #${p.rank} | ${STYLES[p.styleKey||'BOXER_P'].name}`,'');
  showProfile(p);renderFin();
};
document.querySelectorAll('.nfb').forEach(b=>{
  b.onclick=()=>{S.newsFilter=b.dataset.nf;document.querySelectorAll('.nfb').forEach(x=>x.classList.remove('on'));b.classList.add('on');renderNews();};
});

// ═══════════════════════════════════════════════
// SPLASH + INIT
// ═══════════════════════════════════════════════
const TIPS=['Loading world fighters...','Building 10 divisions...','Generating rankings...','Setting up title belts...','Preparing your stable...','Applying sponsorships...','Almost ready...','Fight night awaits.'];
let gameReady=false;
function splash(){
  const bar=document.getElementById('splash-bar'),tip=document.getElementById('splash-tip');
  let pct=0,ti=0;
  const iv=setInterval(()=>{
    pct+=Math.random()*11+4;if(pct>100)pct=100;
    bar.style.width=pct+'%';
    ti=Math.min(TIPS.length-1,Math.floor((pct/100)*TIPS.length));tip.textContent=TIPS[ti];
    if(pct>=100){clearInterval(iv);setTimeout(showStartMenu,300);}
  },80);
}
function closeSplash(cb){document.getElementById('splash').classList.add('out');setTimeout(cb,700);}
function showStartMenu(){
  try{localStorage.removeItem('shq');}catch(e){} // old, broken save format
  const d=readSave();
  const others=[0,1,2].some(i=>readSlot(i));
  if(!d&&!others){showSetup();return;}
  document.getElementById('splash-hof').innerHTML=hofHTML(3);
  slotRow();
  if(!d){
    document.getElementById('splash-tip').style.display='none';
    document.getElementById('splash-save').innerHTML=`SLOT ${SAVE_SLOT+1} IS EMPTY`;
    document.getElementById('splash-menu').classList.add('on');
    document.getElementById('btn-continue').style.display='none';
    const nb_=document.getElementById('btn-newgame');nb_.textContent='START A NEW CAREER HERE';nb_.onclick=()=>showSetup();
    return;
  }
  document.getElementById('btn-continue').style.display='';
  document.getElementById('btn-newgame').textContent='NEW GAME';
  const st=d.st,yr=Math.ceil(st.week/52),yw=((st.week-1)%52)+1;
  const n=d.myF.length,belts=(st.belts||[]).flat().filter(b=>b&&d.myF.includes(b.hId)).length;
  const ago=Math.round((Date.now()-d.savedAt)/60000);
  document.getElementById('splash-tip').style.display='none';
  document.getElementById('splash-save').innerHTML=`SAVED CAREER FOUND<br><b>${wkTxtFor(st.week,st.cal&&st.cal.y0?st.cal.y0:REAL_YEAR-(yr-1)).toUpperCase()}</b> &nbsp;·&nbsp; <b>$${st.cash.toLocaleString()}</b> &nbsp;·&nbsp; <b>${n}</b> fighter${n!==1?'s':''} &nbsp;·&nbsp; <b>${belts}</b> belt${belts!==1?'s':''} &nbsp;·&nbsp; Rep <b>${st.rep}</b><br><span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">Saved ${ago<1?'just now':ago<60?ago+' min ago':ago<1440?Math.round(ago/60)+' hr ago':Math.round(ago/1440)+' days ago'}</span>`;
  document.getElementById('splash-menu').classList.add('on');
  document.getElementById('btn-continue').onclick=()=>closeSplash(()=>continueGame(d));
  document.getElementById('btn-newgame').onclick=()=>{
    if(!confirm(`Start a new career in slot ${SAVE_SLOT+1}? The saved career in this slot will be overwritten.`))return;
    try{localStorage.removeItem(SAVE_KEY);}catch(e){}
    showSetup();
  };
}
function slotRow(){
  let el=document.getElementById('splash-slots');
  if(!el){el=document.createElement('div');el.id='splash-slots';el.className='slot-row';const m=document.getElementById('splash-menu');m.insertBefore(el,m.firstChild);}
  el.innerHTML=[0,1,2].map(i=>{const d=readSlot(i),on=i===SAVE_SLOT;
    const t=d?`${wkTxtFor(d.st.week,d.st.cal&&d.st.cal.y0?d.st.cal.y0:REAL_YEAR-(Math.ceil(d.st.week/52)-1))} · $${Math.round(d.st.cash/1000)}k · ${d.myF.length} ftr${d.st.career&&d.st.career.gym?' · '+d.st.career.gym:''}`:'empty';
    return `<button class="slot-c${on?' on':''}${d?'':' empty'}" data-slot="${i}"><b>SLOT ${i+1}</b><span>${t}</span></button>`;}).join('')+
    `<div class="slot-tools"><a id="slot-exp">⬇ export this slot</a><a id="slot-imp">⬆ import into this slot</a><a id="slot-paste">📥 paste a save code</a><a id="slot-del">🗑 clear this slot</a></div>`;
  el.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{setSlot(+b.dataset.slot);showStartMenu();});
  const ex=el.querySelector('#slot-exp');ex.onclick=()=>{const raw=localStorage.getItem(SAVE_KEY);if(!raw){toast('Nothing in this slot to export.','r');return;}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([saveText(raw)],{type:'application/json'}));a.download=`syndicate-hq-slot${SAVE_SLOT+1}.json`;a.click();};
  el.querySelector('#slot-imp').onclick=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';
    inp.onchange=()=>{const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const R=bkRead(String(r.result));if(!R){alert('That file is not a Syndicate HQ save.');return;}
      if(readSlot(SAVE_SLOT)&&!confirm(`Overwrite the career in slot ${SAVE_SLOT+1} with ${bkDescribe(R.d)}?`))return;try{localStorage.setItem(SAVE_KEY,lzPack(R.json));}catch(e){alert('Not enough storage space for that save.');return;}showStartMenu();};r.readAsText(f);};inp.click();};
  el.querySelector('#slot-paste').onclick=()=>{const old=el.querySelector('#slot-pastebox');if(old){old.style.display=old.style.display==='none'?'':'none';return;}
    el.insertAdjacentHTML('beforeend',`<div id="slot-pastebox" class="slot-paste"><textarea class="bk-ta" placeholder="Paste a save code (it starts SHQ1:)"></textarea><button class="btn g" id="slot-pastego">LOAD INTO SLOT ${SAVE_SLOT+1}</button></div>`);
    el.querySelector('#slot-pastego').onclick=()=>{const R=bkRead(el.querySelector('#slot-pastebox textarea').value);if(!R){alert('That is not a Syndicate HQ save code.');return;}
      if(readSlot(SAVE_SLOT)&&!confirm(`Overwrite the career in slot ${SAVE_SLOT+1} with ${bkDescribe(R.d)}?`))return;try{localStorage.setItem(SAVE_KEY,lzPack(R.json));}catch(e){alert('Not enough storage space for that save.');return;}showStartMenu();};};
  el.querySelector('#slot-del').onclick=()=>{if(!readSlot(SAVE_SLOT))return;if(!confirm(`Delete the career in slot ${SAVE_SLOT+1}? This cannot be undone.`))return;try{localStorage.removeItem(SAVE_KEY);}catch(e){}showStartMenu();};
}
function continueGame(d){
  try{loadGame(d);}catch(e){
    console.error('Load failed',e);
    toast('⚠ Save file could not be loaded — starting a new career','r',6000);
    location.reload();return;
  }
  initCareers();initTV();initAcademy();initStory();initCareerMode();
  try{womenMigrate();}catch(e){console.error(e);}
  try{poolMigrate();}catch(e){console.error(e);}
  try{poolMigrate4();}catch(e){console.error(e);}
  try{fixDoubleBookings();}catch(e){console.error(e);}
  try{boxerStrayFix();}catch(e){console.error(e);}
  gameReady=true;
  updGoalBadge();updateSeasonBar();
  log(`Welcome back. It's ${wkLong(S.week)} — the gym is as you left it.`,'hot');
  renderAll();
  toast(`🥊 Career resumed — ${wkLong(S.week)}`,'t',4000);
  if(bxDone())showCareerSummary();
}
document.getElementById('newgame-link').onclick=()=>{
  if(!confirm('Start a new career? Your current career will be wiped.'))return;
  gameReady=false;clearTimeout(saveTimer);
  try{localStorage.removeItem(SAVE_KEY);}catch(e){}
  location.reload();
};

function init(){
  const _dr=pendingCareer&&pendingCareer.daily?dailySeedOn(pendingCareer.daily):null;
  try{initWorld_();}finally{dailySeedOff(_dr);}
}
function initWorld_(){
  S.cal={y0:(pendingCareer&&pendingCareer.year)||REAL_YEAR};S.era=(pendingCareer&&pendingCareer.rules)||{mode:'history'};
  buildWorld();if(pendingCareer&&pendingCareer.mode==='boxer')startBoxer(pendingCareer.boxer);else if(pendingCareer&&pendingCareer.mode==='promo')S.mode='promo';else if(!pendingCareer||pendingCareer.roster!=='none')buildStable();initBelts();initRival();initCareers();initTV();initAcademy();initStory();
  if(pendingCareer)S.career={...pendingCareer,startWeek:1,titles:0,defences:0,timeline:[],ended:false,bailout:false};
  initCareerMode();applyDifficultyStart();if(isPromo())prStart(pendingCareer.promo);scenStart();genCard();genOffers();recalcSp();updGoalBadge();
  S.cashHistory=[S.cash];
  updateSeasonBar();
  if(!isBoxer()&&!isPromo())log('Welcome to Syndicate HQ. Build your stable. Win titles. Dominate boxing.','hot');
  if(lsGet('shq_guide','0')!=='1')setTimeout(()=>{try{openWelcome();}catch(e){}},900);
  if(inAmateurs()){const a=S.boxerAm;log(`${a.name}, ${a.age}, laces up as an amateur ${DIVS[a.dIdx].name.toLowerCase()}. Enter tournaments, win medals — and turn pro when you're ready (18 or older).`,'hot');log('Your first step: enter a Regional Championships from the Overview page. Press SPACE to advance.','blue');}
  else if(isPromo()){const P=prState();log(S.myF.length?`🏟 ${P.name} is open for business: ${S.myF.length} fighters signed, ${P.abbr} ${P.next.num} on ${wkTxt(P.next.wk)}. Build the card on the Event page.`:`🏟 ${P.name} is open for business — with an empty roster. ${P.abbr} ${P.next.num} is on ${wkTxt(P.next.wk)}: sign fighters in Business → Contracts & free agents, then build the card on the Event page.`,'hot');log('Sign better fighters as your legitimacy grows. Press SPACE to advance.','blue');}
  else if(isBoxer()){const f=meF(),t=seasonT()[0];log(`${f.name} turns pro: a 20-year-old ${DIVS[f.dIdx].name.toLowerCase()} with everything to prove. Take an offer, set your camp, and fight every round yourself.`,'hot');
    log(`Year 1 target: ${t.wins} wins · ${money(t.cash)} in the bank · Rep ${t.rep}. Press SPACE to begin.`,'blue');}
  else{log('⚔ IRON SYNDICATE has entered the sport — your rival grows stronger each year.','red');
  log('Year 1 target: 3 wins · $30k cash · Rep 15 · Survive. Press SPACE to begin.','blue');}
  gameReady=true;
  renderAll();
  saveGame();
  toast(`Welcome to ${S.career?S.career.gym:'Syndicate HQ'} 🥊 — ${DIFF().name} difficulty${S.career&&S.career.years?`, ${S.career.years} seasons`:''}.`,'t',5000);
}

try{const sp=+lsGet('shq_spd',1800);if(SPEEDS.some(x=>x[0]===sp))applySpeed(sp);}catch(e){}
splash();
