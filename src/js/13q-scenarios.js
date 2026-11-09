// ═══════════════════════════════════════════════
// SCENARIOS — ready-made starts with one goal, a deadline and a score to beat.
// Picked on the new-career screen; they reuse the three modes. Best scores are
// kept on this device (shq_scen). State: S.scen {id, start, dl, base, status, score, endWk}
// ═══════════════════════════════════════════════
const SCEN_KEY='shq_scen';
const scenMyContract=f=>({fightsTotal:6,fightsRemaining:6,signedWeek:S.week,cut:.3,bonus:0,wage:f.wage||150,fairCut:.3,expiredWeek:null});
function scenAddFighter(o){
  const f=newF({mine:true,dIdx:o.d});
  Object.assign(f,{age:o.age,power:o.p,speed:o.s,chin:o.c,wins:o.w,losses:o.l,draws:0,streak:o.streak||0,starPower:o.sp||5,pot:o.pot||Math.max(o.p,o.s,o.c)+4,wear:o.wear||0,titlesWon:o.t||0,morale:o.morale||65,stable:null});
  if(o.fem!=null&&o.fem!==isW(o.d))f.name=fighterName(f.nat.code,isW(o.d));
  f.kos=Math.round(o.w*.5);f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=o.peak||f.rating;f.rH=[f.rating];f.contract=scenMyContract(f);
  if(divLimit(f.dIdx))f.walkLb=Math.round(divLimit(f.dIdx)*1.06*2)/2;
  S.fighters.push(f);S.myF.push(f);return f;
}
const scenWDivs=()=>{const s=S.scen,set=new Set((s&&s.wd)||[]);S.myF.forEach(f=>getBelts(f.id).forEach(b=>{if(isW(b.dIdx))set.add(b.dIdx);}));return [...set];};
// each scenario: mode, wks (deadline), setup (career fields), start() after the world is built, win(), fail(), prog() → [0..1, text], bonus()
const SCEN=[
  {id:'rescue',icon:'🛠',name:'The Rescue',mode:'stable',wks:156,diff:'pro',
    blurb:'The gym is bankrupt in all but name: $8,000 in the bank and one fighter left — a 33-year-old former world champion everyone has written off.',
    goal:'Win a world title with any fighter within 3 seasons. Go bankrupt and it\'s over.',
    start(){S.cash=8000;S.cashHistory=[S.cash];const f=scenAddFighter({d:pick([3,4,5,6]),age:33,p:78,s:70,c:74,w:28,l:6,t:1,peak:81,wear:30,sp:30,morale:55});f.nick=f.nick||'The Old Lion';rebuildR();},
    win:()=>(S.career.titles||0)>=1,
    prog(){const f=S.myF.slice().sort((a,b)=>a.rank-b.rank)[0];return [f?Math.max(0,Math.min(.95,(60-f.rank)/60)):0,f?`Best-ranked fighter: ${f.name}, world #${f.rank}`:'Nobody on the books'];},
    bonus:()=>S.myF.reduce((t,f)=>t+getBelts(f.id).length,0)*150},
  {id:'prodigy',icon:'🌟',name:'The Prodigy',mode:'boxer',wks:312,diff:'pro',
    blurb:'You were the best amateur of your generation. Every promoter wants you, every critic is waiting for you to fail. 19 years old, unbeaten — so far.',
    goal:'Win a world title without losing a fight, within 6 seasons. One loss and the dream is over.',
    boxer:{d:6,pts:{power:15,speed:22,chin:13}},
    start(){const f=meF();Object.assign(f,{age:19,power:66,speed:72,chin:66,pot:94,starPower:15,fastTrack:true});f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;f.rH=[f.rating];rebuildR();},
    win:()=>{const f=meF();return !!f&&f.losses===0&&(f.titlesWon||0)>=1;},
    fail:()=>{const f=meF();return !f||f.losses>0;},
    prog(){const f=meF();return f?[Math.max(0,Math.min(.95,(60-f.rank)/60)),`${recTxt(f)} · world #${f.rank}`]:[0,''];},
    bonus:()=>{const f=meF();return f?f.wins*15+koOf(f)*5:0;}},
  {id:'comeback',icon:'🔁',name:'The Comeback',mode:'boxer',wks:104,diff:'pro',
    blurb:'Four years ago you were champion of the world. Then the losses, the layoff, the money trouble. You\'re 34, ranked #30-something, and you want it back.',
    goal:'Win a world title again within 2 seasons.',
    boxer:{d:4,pts:{power:20,speed:12,chin:18}},
    start(){const f=meF();Object.assign(f,{age:34,power:81,speed:72,chin:76,pot:82,starPower:38,wins:31,losses:4,kos:22,titlesWon:1,peakRating:82,wear:35,streak:0});
      f.rating=Math.round((f.power+f.speed+f.chin)/3);f.rH=[f.rating];f.hist=[{week:-30,opp:'—',r:'L',method:'UD'},{week:-60,opp:'—',r:'L',method:'TKO'},{week:-90,opp:'—',r:'W',method:'KO'}];S.scen.base.t=1;rebuildR();},
    win:()=>{const f=meF();return !!f&&(f.titlesWon||0)>S.scen.base.t;},
    fail:()=>!meF(),
    prog(){const f=meF();return f?[Math.max(0,Math.min(.95,(50-f.rank)/50)),`${recTxt(f)} · world #${f.rank}`]:[0,''];},
    bonus:()=>{const f=meF();return f?getBelts(f.id).length*200:0;}},
  {id:'upstart',icon:'🏟',name:'The Upstart League',mode:'promo',wks:208,diff:'pro',
    blurb:'Three established leagues, all bigger than you, all happy to bury you. You have a founding roster, $200,000 and a name nobody knows.',
    goal:'Reach legitimacy 60 and pass every rival league within 4 seasons.',
    promo:{name:'Upstart Fighting League',abbr:'UFL',divs:[6,8,4],founding:true},
    start(){},
    win:()=>{const P=prState();return P.legit>=60&&prRivals().every(r=>P.legit>r.legit);},
    prog(){const P=prState(),top=Math.max(...prRivals().map(r=>r.legit));return [Math.min(.95,P.legit/Math.max(60,top+1)),`Legitimacy ${Math.round(P.legit)} · best rival ${Math.round(top)}`];},
    bonus:()=>prBeltCount()*100+prState().stats.events*10},
  {id:'pioneer',icon:'👑',name:'Women\'s Pioneer',mode:'stable',wks:208,diff:'pro',
    blurb:'A gym built for women\'s boxing, from day one. Two young fighters, a little money and a lot of people who think it won\'t work.',
    goal:'Hold or win world titles in two different women\'s divisions within 4 seasons.',
    start(){S.cash+=10000;S.cashHistory=[S.cash];const W=DIVS.map((x,i)=>i).filter(isW);
      scenAddFighter({d:W[1],age:21,p:66,s:68,c:64,w:5,l:0,pot:86,sp:8,fem:true});scenAddFighter({d:W[3],age:20,p:63,s:69,c:63,w:3,l:0,pot:88,sp:6,fem:true});rebuildR();},
    win:()=>scenWDivs().length>=2,
    tick(){S.scen.wd=scenWDivs();},
    prog(){const n=scenWDivs().length,f=S.myF.filter(x=>isW(x.dIdx)).sort((a,b)=>a.rank-b.rank)[0];return [Math.min(.95,n/2+(f&&!n?Math.max(0,(30-f.rank)/60):0)),`${n} of 2 divisions${f?` · best: ${f.name}, #${f.rank}`:''}`];},
    bonus:()=>scenWDivs().length*250},
  {id:'undisputed',icon:'💎',name:'Undisputed',mode:'stable',wks:312,diff:'hard',
    blurb:'Four belts in a division, one fighter holding them all. It hasn\'t been done in years. You start with three fighters on Champion difficulty.',
    goal:'Make an undisputed world champion within 6 seasons.',
    roster:'classic',
    start(){},
    win:()=>(S.undisputedWon||0)>=1,
    prog(){let best=0,txt='No belts yet';S.myF.forEach(f=>{const n=getBelts(f.id).length;if(n>best){best=n;txt=`${f.name} holds ${n} of 4 belts`;}});return [Math.min(.95,best/4),txt];},
    bonus:()=>(S.career.titles||0)*100},
];
const scenById=id=>SCEN.find(s=>s.id===id)||null;
function scenBests(){try{return JSON.parse(localStorage.getItem(SCEN_KEY)||'{}');}catch(e){return {};}}
function scenSaveBest(id,score,won){const B=scenBests(),b=B[id]||{best:0,won:0,plays:0};b.plays++;if(won)b.won++;const nb=score>b.best;if(nb){b.best=score;b.date=new Date().toISOString().slice(0,10);}B[id]=b;try{localStorage.setItem(SCEN_KEY,JSON.stringify(B));}catch(e){}return nb;}
// the career fields a scenario sets on the new-career screen
function scenCareer(id,name){
  const s=scenById(id);if(!s)return null;
  const base={diff:s.diff,years:0,scen:id,manager:name||'',gym:s.name};
  if(s.mode==='boxer'){const nat=pick(NAT_POOL);
    return {...base,mode:'boxer',manager:name||fighterName(nat.code,false),gym:name||'',boxer:{start:'pro',name:name||fighterName(nat.code,isW(s.boxer.d)),nick:'',nat:nat.code,d:s.boxer.d,style:pick(SK),stance:'O',pts:s.boxer.pts}};}
  if(s.mode==='promo')return {...base,mode:'promo',promo:{...s.promo},gym:s.promo.name};
  return {...base,roster:s.roster||'none',gym:name?`${name}'s Gym`:s.name};
}
// called from init() once the world and the career exist
function scenStart(){
  const id=pendingCareer&&pendingCareer.scen,s=scenById(id);if(!s)return;
  if(isBoxer()&&!S.career.gym)S.career.gym=meF().name;
  S.scen={id,start:S.week,dl:S.week+s.wks,base:{},status:null,score:0};
  s.start();
  milestone(s.icon,`Scenario: ${s.name}. ${s.goal}`);
  log(`${s.icon} SCENARIO — ${s.name.toUpperCase()}: ${s.goal}`,'hot');
}
function scenTick(evts){
  const S2=S.scen;if(!S2||S2.status)return;const s=scenById(S2.id);if(!s)return;
  if(s.tick)s.tick();
  if(s.win())scenFinish('won',evts);
  else if((s.fail&&s.fail())||S.week>=S2.dl)scenFinish('lost',evts);
}
function scenScore(won){
  const S2=S.scen,s=scenById(S2.id),left=Math.max(0,S2.dl-S.week),bonus=Math.round(s.bonus?s.bonus():0);
  if(won)return 1000+Math.round(1000*left/s.wks)+bonus;
  const p=s.prog()[0];return Math.round(400*p)+Math.round(bonus/2);
}
function scenFinish(status,evts){
  const S2=S.scen;if(!S2||S2.status)return;const s=scenById(S2.id);
  S2.status=status;S2.endWk=S.week;S2.score=scenScore(status==='won');S2.newBest=scenSaveBest(S2.id,S2.score,status==='won');
  const msg=status==='won'?`${s.icon} SCENARIO COMPLETE — ${s.name}: done in ${S.week-S2.start} weeks. Score ${S2.score.toLocaleString()}.`:`${s.icon} SCENARIO OVER — ${s.name}: ${scenWhy()}. Score ${S2.score.toLocaleString()}.`;
  log(msg,status==='won'?'hot':'red');milestone(status==='won'?'🏁':'⛔',msg.replace(/^\S+ /,''));if(evts)evts.push(msg);
  saveGame();setTimeout(()=>{try{openScenResult();}catch(e){}},400);
}
function scenWhy(){const S2=S.scen,s=scenById(S2.id);if(S2.status==='won')return 'goal reached';if(S.career&&S.career.status==='bankrupt')return 'the gym went bankrupt';if(s.fail&&s.fail())return s.id==='prodigy'?'the unbeaten record is gone':'the career is over';return 'time ran out';}
function openScenResult(){
  const S2=S.scen;if(!S2||!S2.status)return;const s=scenById(S2.id),B=scenBests()[S2.id]||{};
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent=`${s.icon} ${s.name.toUpperCase()}`;
  body.innerHTML=`<div class="aw-env"><div class="aw-cat">${S2.status==='won'?'Scenario complete':'Scenario over'}</div>
    <p class="doc-dim">${S2.status==='won'?`Done in ${S2.endWk-S2.start} weeks of ${s.wks}.`:`${scenWhy()[0].toUpperCase()+scenWhy().slice(1)}.`}</p>
    <div class="aw-win${S2.status==='won'?' mine':''}">${S2.score.toLocaleString()} points</div>
    <p>${S2.newBest?'🎉 A new best for this scenario!':`Your best: ${(B.best||0).toLocaleString()}`} · completed ${B.won||0} of ${B.plays||0} attempts</p>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn g" id="scn-keep" style="flex:1">KEEP PLAYING</button>${typeof cardOpen==='function'?'<button class="btn" id="scn-card" style="flex:1">🖼 CAREER CARD</button>':''}<button class="btn" id="scn-new" style="flex:1">ANOTHER SCENARIO</button></div></div>`;
  bg.classList.add('on');
  document.getElementById('scn-keep').onclick=()=>bg.classList.remove('on');
  const cc=document.getElementById('scn-card');if(cc)cc.onclick=()=>cardOpen();
  document.getElementById('scn-new').onclick=()=>{gameReady=false;clearTimeout(saveTimer);try{localStorage.removeItem(SAVE_KEY);}catch(e){}location.reload();};
}
// Home pages: the goal, the clock and how close you are
function scenCardHTML(){
  const S2=S.scen;if(!S2)return '';const s=scenById(S2.id);if(!s)return '';
  const [p,txt]=s.prog(),left=Math.max(0,S2.dl-S.week);
  return `<section class="scn-card${S2.status?' done':''}"><div class="scn-h">${s.icon} <b>${s.name}</b><span>${S2.status?(S2.status==='won'?`Complete · ${S2.score.toLocaleString()} pts`:`Over · ${S2.score.toLocaleString()} pts`):`${left} week${left===1?'':'s'} left`}</span></div>
    <div class="scn-g">${s.goal}</div>${S2.status?'':`<div class="scn-bar"><i style="width:${Math.round(p*100)}%"></i></div><div class="scn-p">${txt}</div>`}</section>`;
}
// the new-career screen's list
function scenSetupHTML(){
  const B=scenBests();
  return `<div class="su-f"><label>Your name (optional)<input id="scn-name" maxlength="24" placeholder="e.g. Dbag"></label></div>
    <div class="su-d su-m scn-list">${SCEN.map((s,i)=>{const b=B[s.id];return `<button class="su-o${i?'':' on'}" data-scen="${s.id}"><b>${s.icon} ${s.name}</b><span>${s.blurb}</span><em>🎯 ${s.goal} · ${{stable:'Stable',boxer:'Boxer',promo:'Promotion'}[s.mode]} · ${DIFFS[s.diff].name}${b?` · best ${b.best.toLocaleString()} (${b.won}/${b.plays} won)`:''}</em></button>`;}).join('')}</div>`;
}
function scenSetupWire(box){
  let id=SCEN[0].id;
  box.querySelectorAll('[data-scen]').forEach(b=>b.onclick=()=>{id=b.dataset.scen;box.querySelectorAll('[data-scen]').forEach(x=>x.classList.toggle('on',x===b));});
  return ()=>({id,name:(box.querySelector('#scn-name')||{}).value?.trim()||''});
}
GUIDE.splice(1,0,['🎯 Scenarios',`Pick <b>Scenarios</b> on the new-career screen for a ready-made start with one goal and a deadline: rescue a bankrupt gym, keep a prodigy unbeaten all the way to a title, win a belt back at 34, take an upstart league past its rivals, build a women's champion stable, or make an undisputed champion. Finish early for a bigger score; your best score for each one is kept on this device.`]);
