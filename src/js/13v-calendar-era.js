// ═══════════════════════════════════════════════
// CALENDAR & ERA RULES — real dates instead of week numbers (fight nights are
// Saturdays), a starting year, and the rules of the era: 15- or 12-round
// title fights, the three-knockdown rule, the standing eight count and being
// saved by the bell. "Follow history" changes the rules as the years go by.
// State: S.cal {y0} (week 1 = the first Saturday of y0), S.era {mode, r}
// ═══════════════════════════════════════════════
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WDAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const REAL_YEAR=new Date().getFullYear();
function calState(){
  if(!S.cal){const yr=typeof getYear==='function'&&S.week?getYear():1;S.cal={y0:REAL_YEAR-(yr-1)};}   // old saves: this season is this year
  return S.cal;
}
// the Saturday a game week falls on (52 weeks a season, kept in step with the real calendar)
function wkDate(w){
  const y0=calState().y0,j1=Date.UTC(y0,0,1),dow=new Date(j1).getUTCDay(),d0=j1+((6-dow+7)%7)*864e5;
  const t=new Date(d0+Math.round(((w||1)-1)*365.2425/52)*864e5);
  let diff=6-t.getUTCDay();if(diff>3)diff-=7;
  return new Date(t.getTime()+diff*864e5);
}
const ordSfx=n=>{const v=n%100;return n+(v>=11&&v<=13?'th':['th','st','nd','rd'][n%10]||'th');};
// "Saturday 21st June 1999"
function wkLong(w){const d=wkDate(w);return `${WDAYS[d.getUTCDay()]} ${ordSfx(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;}
// "Sat 21 Jun 1999"
function wkTxt(w){const d=wkDate(w);return `${WDAYS[d.getUTCDay()].slice(0,3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0,3)} ${d.getUTCFullYear()}`;}
// "21 Jun 1999" / "21 Jun"
function wkShort(w){const d=wkDate(w);return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0,3)} ${d.getUTCFullYear()}`;}
function wkTiny(w){const d=wkDate(w);return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0,3)}`;}
const calYearOf=w=>wkDate(w).getUTCFullYear();
const seasonYear=s=>calYearOf((s-1)*YEAR_WEEKS+1);   // the calendar year a season mostly falls in

// ── The rules of the era
const ERA_RULES={
  modern: {n:'Modern rules',r:{tr:12,kd3:false,s8:false,bell:false}},
  classic:{n:'Classic rules',r:{tr:15,kd3:true,s8:true,bell:true}},
};
// following history: when each change came (the game's version of it)
const ERA_HIST=[
  {y:1983,org:'WBC',t:'The WBC cuts its world title fights from 15 rounds to 12.'},
  {y:1985,k:'bell',t:'Commissions do away with "saved by the bell" — a knockdown at the end of a round is counted out like any other.'},
  {y:1988,org:'WBA',t:'The WBA follows the WBC: title fights are now 12 rounds.'},
  {y:1988,org:'WBO',t:'The new WBO sanctions 12-round title fights from the start.'},
  {y:1989,org:'IBF',t:'The IBF moves to 12 rounds. The 15-round championship fight is history.'},
  {y:1998,k:'s8',t:'The standing eight count is dropped in professional title fights.'},
  {y:2000,k:'kd3',t:'The three-knockdown rule is dropped for world title fights — the referee decides when it\'s over.'},
];
function eraState(){if(!S.era)S.era={mode:'history'};return S.era;}
function eraRulesFor(y){
  const tr={};ORGS.forEach(o=>{const ev=ERA_HIST.find(e=>e.org===o);tr[o]=ev&&y>=ev.y?12:15;});
  const by=k=>{const ev=ERA_HIST.find(e=>e.k===k);return !(ev&&y>=ev.y);};
  return {tr,kd3:by('kd3'),s8:by('s8'),bell:by('bell')};
}
function eraRules(){
  const E=eraState();
  if(E.mode==='history')return eraRulesFor(calYearOf(S.week||1));
  const R=E.mode==='custom'?{...ERA_RULES.modern.r,...(E.r||{})}:(ERA_RULES[E.mode]||ERA_RULES.modern).r;
  const tr={};ORGS.forEach(o=>tr[o]=R.tr);return {tr,kd3:!!R.kd3,s8:!!R.s8,bell:!!R.bell};
}
// how long a men's world title fight is, given the belts on the line
function eraTitleRounds(orgs){const R=eraRules(),os=(orgs&&orgs.length?orgs:ORGS);return Math.max(...os.map(o=>R.tr[o]||12));}
function eraSummary(R,short){
  const vals=[...new Set(Object.values(R.tr))],tr=vals.length===1?`${vals[0]}-round title fights`:`title fights: ${ORGS.map(o=>`${o} ${R.tr[o]}`).join(', ')}`;
  return [tr,R.kd3?'three-knockdown rule':short?'':'no three-knockdown rule',R.s8?'standing eight count':'',R.bell?'saved by the bell':''].filter(Boolean).join(' · ');
}
function eraLabel(){const E=eraState();return E.mode==='history'?'Following history':E.mode==='custom'?'Custom rules':ERA_RULES[E.mode].n;}
// a new season: the history of the rules moves on
function eraTick(evts){
  const E=eraState();if(E.mode!=='history'||S.week%YEAR_WEEKS!==1||S.week<2)return;
  const y=calYearOf(S.week);
  ERA_HIST.filter(e=>e.y===y).forEach(e=>{log(`📜 ${y}: ${e.t}`,'hot');milestone('📜',`${y}: ${e.t}`);if(evts)evts.push(`📜 ${e.t}`);});
}
// new-career screen: start year and rules
function eraSetupHTML(){
  return `<div class="su-l">When &amp; rules</div>
    <div class="su-f"><label>Starting year<input id="su-year" type="number" min="1960" max="2040" value="${REAL_YEAR}"></label></div>
    <div class="su-d su-m era-modes">${[['history','📜 Follow history','The rules of the day, changing as the years go by.'],['modern','Modern rules','12-round title fights, no three-knockdown rule.'],['classic','Classic rules','15 rounds, three-knockdown rule, standing eight, saved by the bell.'],['custom','Custom','Pick each rule yourself.']]
      .map(([k,n,dsc],i)=>`<button class="su-o${i?'':' on'}" data-era="${k}"><b>${n}</b><span>${dsc}</span></button>`).join('')}</div>
    <div id="era-custom" class="era-custom" style="display:none">${eraCustomHTML(ERA_RULES.modern.r)}</div>
    <div class="snote" id="era-sum" style="margin-top:4px"></div>`;
}
function eraCustomHTML(r){
  return `<label>Title fights<select data-erak="tr"><option value="12"${r.tr===12?' selected':''}>12 rounds</option><option value="15"${r.tr===15?' selected':''}>15 rounds</option></select></label>
    ${[['kd3','Three-knockdown rule'],['s8','Standing eight count'],['bell','Saved by the bell']].map(([k,l])=>`<label class="era-chk"><input type="checkbox" data-erak="${k}"${r[k]?' checked':''}> ${l}</label>`).join('')}`;
}
const eraReadCustom=box=>{const r={};box.querySelectorAll('[data-erak]').forEach(el=>{r[el.dataset.erak]=el.type==='checkbox'?el.checked:+el.value;});return r;};
function eraSetupWire(box){
  let mode='history';
  const sum=()=>{const y=Math.max(1960,Math.min(2040,+box.querySelector('#su-year').value||REAL_YEAR));
    const R=mode==='history'?eraRulesFor(y):mode==='custom'?(()=>{const r=eraReadCustom(box.querySelector('#era-custom'));const tr={};ORGS.forEach(o=>tr[o]=r.tr);return {...r,tr};})():(()=>{const r=ERA_RULES[mode].r,tr={};ORGS.forEach(o=>tr[o]=r.tr);return {...r,tr};})();
    box.querySelector('#era-sum').textContent=`${mode==='history'?`In ${y}: `:''}${eraSummary(R)}.${mode==='history'&&y<2000?' The rules change as the years go by.':''}`;};
  box.querySelectorAll('[data-era]').forEach(b=>b.onclick=()=>{mode=b.dataset.era;box.querySelectorAll('[data-era]').forEach(x=>x.classList.toggle('on',x===b));box.querySelector('#era-custom').style.display=mode==='custom'?'':'none';sum();});
  box.querySelector('#su-year').oninput=sum;box.querySelectorAll('#era-custom [data-erak]').forEach(el=>el.onchange=sum);sum();
  return ()=>({year:Math.max(1960,Math.min(2040,+box.querySelector('#su-year').value||REAL_YEAR)),rules:mode==='custom'?{mode,r:eraReadCustom(box.querySelector('#era-custom'))}:{mode}});
}
// settings: change the rules mid-career
function eraSettingsHTML(){
  const E=eraState();
  return `<div style="display:flex;gap:5px;flex-wrap:wrap">${[['history','📜 Follow history'],['modern','Modern'],['classic','Classic'],['custom','Custom']].map(([k,n])=>`<button class="btn ${E.mode===k?'g':''}" data-setera="${k}" style="flex:1;min-width:70px">${n}</button>`).join('')}</div>
    ${E.mode==='custom'?`<div class="era-custom" id="st-era-custom" style="margin-top:6px">${eraCustomHTML({...ERA_RULES.modern.r,...(E.r||{})})}</div>`:''}
    <div style="font-size:calc(12.5px * var(--fs,1));color:var(--dim);margin-top:4px">Now (${calYearOf(S.week||1)}): ${eraSummary(eraRules())}.</div>`;
}
function eraSettingsWire(body,re){
  body.querySelectorAll('[data-setera]').forEach(b=>b.onclick=()=>{const E=eraState();E.mode=b.dataset.setera;if(E.mode==='custom'&&!E.r)E.r={...eraRulesNow()};re();});
  body.querySelectorAll('#st-era-custom [data-erak]').forEach(el=>el.onchange=()=>{eraState().r=eraReadCustom(body.querySelector('#st-era-custom'));re();});
}
function eraRulesNow(){const R=eraRules();return {tr:Math.max(...Object.values(R.tr)),kd3:R.kd3,s8:R.s8,bell:R.bell};}
GUIDE.splice(2,0,['📅 Dates, eras and rules',`The calendar runs on real dates — fight nights are Saturdays — starting in the year you pick on the new-career screen. Pick <b>Follow history</b> and the rules move with the years: 15-round title fights until the WBC goes to 12 in 1983 (the WBA and IBF follow by 1989), being <b>saved by the bell</b> until 1985, the <b>standing eight count</b> until 1998 and the <b>three-knockdown rule</b> until 2000 — the news reports each change. Or fix the rules (Modern, Classic or Custom) on the new-career screen and in Settings.`]);
// a date in a saved game that isn't loaded yet (the start menu)
function wkTxtFor(w,y0){const keep=S.cal;S.cal={y0};try{return wkTxt(w);}finally{S.cal=keep;}}
