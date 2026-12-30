'use strict';

// ═══════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════
function toast(msg,cls='',dur=3500){
  const c=document.getElementById('toasts');
  const el=document.createElement('div');
  el.className=`toast ${cls}`;el.textContent=typeof gtx==='function'?gtx(msg):msg;
  c.appendChild(el);
  if(window.innerWidth<=600)while(c.children.length>2)c.firstElementChild.remove();
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),350);},dur);
}

// ═══════════════════════════════════════════════
// TITLE CELEBRATION
// ═══════════════════════════════════════════════
function showCelebration(name,org,div){
  document.getElementById('celeb-hl').textContent=`${org} CHAMPION`;
  document.getElementById('celeb-div').textContent=div.toUpperCase();
  document.getElementById('celeb-name').textContent=name;
  const champ=S.fighters.find(x=>x.name===name),prize=document.querySelector('#celeb .celeb-icon'),won=org==='UNDISPUTED'?ORGS:org==='GRAND PRIX'?[]:[org];
  prize.classList.toggle('belts',won.length>0);prize.classList.toggle('four',won.length>1);
  prize.innerHTML=won.length?won.map(beltSVG).join(''):'🏆';
  document.getElementById('celeb-pt').innerHTML=champ?genAvatar(champ):'';
  const conf=document.getElementById('conf');conf.innerHTML='';
  const cols=['#E9B92F','#ffffff','#ff6600','#00ff88','#00cfff'];
  for(let i=0;i<50;i++){
    const p=document.createElement('div');p.className='cp';
    p.style.cssText=`left:${Math.random()*100}%;background:${cols[i%cols.length]};width:${4+Math.random()*6}px;height:${4+Math.random()*6}px;animation-duration:${2+Math.random()*3}s;animation-delay:${Math.random()*2}s;`;
    conf.appendChild(p);
  }
  document.getElementById('celeb').classList.add('on');
  toast(`🏆 ${name} is the new ${org} ${div} Champion!`,'t',5000);
}

// ═══════════════════════════════════════════════
// AUTO-SAVE
// ═══════════════════════════════════════════════
// The full world is saved: every fighter, belt, contract, offer, the fight
// card, sponsors, staff, goals, the rival and the news feed.
const SLOT_KEYS=['shq_save_v3','shq_save_v3_s2','shq_save_v3_s3'];
let SAVE_SLOT=0;
try{const _s=+localStorage.getItem('shq_slot');if(_s>=0&&_s<3)SAVE_SLOT=_s;}catch(e){}
let SAVE_KEY=SLOT_KEYS[SAVE_SLOT];
function setSlot(i){SAVE_SLOT=i;SAVE_KEY=SLOT_KEYS[i];try{localStorage.setItem('shq_slot',String(i));}catch(e){}}
// Saves are compressed: LZW over the UTF-8 bytes, codes packed 15 bits to a character
// (always below the surrogate range), so a long career fits in localStorage.
// "LZ1:<codes>:<data>"; anything else is an old plain-JSON save.
const LZ_TAG='LZ1:',LZ_MAX=1<<22;
const lzW=k=>32-Math.clz32(Math.min(LZ_MAX,256+k));
function lzPack(str){
  const s=unescape(encodeURIComponent(str)),dict=new Map(),out=[];
  let next=256,w=-1,k=0,acc=0,nb=0;   // w: code of the current phrase; dictionary keyed by phrase code×256 + next byte
  const emit=code=>{const W=lzW(k++);acc=acc*2**W+code;nb+=W;
    while(nb>=15){const sh=2**(nb-15),hi=Math.floor(acc/sh);out.push(String.fromCharCode(hi+32));acc-=hi*sh;nb-=15;}};
  for(let i=0;i<s.length;i++){
    const c=s.charCodeAt(i);if(w<0){w=c;continue;}
    const key=w*256+c,nx=dict.get(key);
    if(nx!==undefined){w=nx;continue;}
    emit(w);if(next<LZ_MAX)dict.set(key,next++);w=c;
  }
  if(w>=0)emit(w);
  if(nb)out.push(String.fromCharCode(acc*2**(15-nb)+32));
  return LZ_TAG+k+':'+out.join('');
}
function lzUnpack(z){
  const i=z.indexOf(':',LZ_TAG.length),n=+z.slice(LZ_TAG.length,i),dict=[],out=[];
  for(let c=0;c<256;c++)dict.push(String.fromCharCode(c));
  let p=i+1,acc=0,nb=0,prev=null;
  for(let k=0;k<n;k++){
    const W=lzW(k);
    while(nb<W){acc=acc*32768+(z.charCodeAt(p++)-32);nb+=15;}
    const sh=2**(nb-W),code=Math.floor(acc/sh);acc-=code*sh;nb-=W;
    const e=code<dict.length?dict[code]:code===dict.length&&prev!=null?prev+prev[0]:null;
    if(e==null)throw new Error('bad save data');
    out.push(e);if(prev!=null&&dict.length<LZ_MAX)dict.push(prev+e[0]);prev=e;
  }
  return decodeURIComponent(escape(out.join('')));
}
const saveText=raw=>raw&&raw.startsWith(LZ_TAG)?lzUnpack(raw):raw;
function parseSave(raw){try{const d=JSON.parse(saveText(raw));return d&&d.v===3&&Array.isArray(d.fighters)?d:null;}catch(e){return null;}}
function readSlot(i){try{return parseSave(localStorage.getItem(SLOT_KEYS[i]));}catch(e){return null;}}
function serializeGame(){
  const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
  return{
    v:3,savedAt:Date.now(),uid:UID,
    st:pick(S,['cash','week','scout','fog','baseOH','news','finLog','sponsorInc','rep','repFrac','poolV','rivQ','trilogyWins','rustWins','lateKOs','promo','auctions','warsWon','cutman','eventSeq','mgrQ','optHeld','advRel','orgRel','orgConv','chem','stableQ','h2h','tHist','lineal','belts','totalWins','totalKOs','totalFights','eventsPromoted','divisionMoves','counterAccepted','newsFilter','rival','cashHistory','orders','orderSeq','undisputed','ppvHeadlined','bidsWon','unificationsWon','undisputedWon','legends','poach','decisions','decSeq','coups','careersV','tv','academy','feuds','maxHype','shortWins','story','career','disputes','officials','dope','dopeQ','trainers','trCalls','awards','mediaQ','lifeQ','exMine','cstats','banQ','loan','loanCd','redWeeks','gp','gpWon','p4p','mode','boxerId','boxerSnap','boxerAm','proWeek','amSnap','pr','trQueue','staffP','staffMkt','stCalls','bx','fac','coIn','coWins','ob','bxs','sst','sf','prs','awNight','recs','hof','recMine','hofMine','multiWeight','scen','dream','cal','era','customF','lastBackup','reports']),
    fighters:S.fighters.map(f=>({...f,nat:f.nat?.code||'US',trait:f.trait?.id||null,hist:(!f.myFighter&&f.hist&&f.hist.length>4)?f.hist.slice(0,4):f.hist,rH:(!f.myFighter&&f.rH&&f.rH.length>10)?f.rH.slice(-10):f.rH,bl:(!f.myFighter&&f.bl&&f.bl.length>4)?f.bl.slice(0,4):f.bl})),
    myF:S.myF.map(f=>f.id),
    card:S.card.map(c=>({...c,_settle:undefined,fa:c.fa.id,fb:c.fb.id,venue:c.venue?.name||null})),
    offers:S.offers.map(o=>({...o,fighter:o.fighter.id,opp:o.opp.id})),
    sponsors:S.sponsors.map(x=>x.name),goals:[...S.goals],staff:[...S.staff],
  };
}
let saveTimer=null;
function saveGame(){
  try{
    localStorage.setItem(SAVE_KEY,lzPack(JSON.stringify(serializeGame())));
    const ind=document.getElementById('save-ind');
    if(ind){ind.style.color='';ind.textContent=`✓ Saved · ${SAVE_SLOT?'Slot '+(SAVE_SLOT+1)+' · ':''}${wkShort(S.week)}`;}
    return true;
  }catch(e){
    // storage full: trim the oldest records and try once more
    try{
      if(S.news&&S.news.length>60)S.news=S.news.slice(0,60);
      if(S.tHist&&S.tHist.length>200)S.tHist=S.tHist.slice(0,200);
      if(S.reports&&S.reports.length>20)S.reports=S.reports.slice(0,20);
      if(S.h2h){const ks=Object.keys(S.h2h);if(ks.length>700)ks.slice(0,ks.length-700).forEach(k=>delete S.h2h[k]);}
      localStorage.setItem(SAVE_KEY,lzPack(JSON.stringify(serializeGame())));
      const ind=document.getElementById('save-ind');if(ind){ind.style.color='';ind.textContent=`✓ Saved (trimmed) · ${wkShort(S.week)}`;}
      return true;
    }catch(e2){}
    const ind=document.getElementById('save-ind');
    if(ind){ind.style.color='var(--red)';ind.textContent='⚠ Save failed';}
    console.warn('Save failed',e);return false;
  }
}
function queueSave(){if(!gameReady)return;clearTimeout(saveTimer);saveTimer=setTimeout(saveGame,400);}
function readSave(){
  try{return parseSave(localStorage.getItem(SAVE_KEY));}catch(e){return null;}
}
function loadGame(d){
  const natBy=Object.fromEntries(NATIONS.map(n=>[n.code,n]));
  const byId=new Map();
  S.fighters=d.fighters.map(o=>{const f={...o,nat:natBy[o.nat]||NATIONS[0],trait:o.trait?TRAITS[o.trait]||null:null};byId.set(f.id,f);return f;});
  Object.assign(S,d.st);
  S.myF=d.myF.map(id=>byId.get(id)).filter(Boolean);
  S.card=d.card.map(c=>({...c,fa:byId.get(c.fa),fb:byId.get(c.fb),venue:c.venue?VENUES.find(v=>v.name===c.venue)||null:null})).filter(c=>c.fa&&c.fb);
  S.offers=d.offers.map(o=>({...o,fighter:byId.get(o.fighter),opp:byId.get(o.opp)})).filter(o=>o.fighter&&o.opp);
  S.sponsors=d.sponsors.map(n=>SPONSOR_TIERS.find(t=>t.name===n)).filter(Boolean);
  S.goals=new Set(d.goals);S.staff=new Set(d.staff);
  UID=Math.max(d.uid||1,...S.fighters.map(f=>f.id+1));
  // Rebuild ranking tables in their saved order (not re-sorted by rating)
  S.rankings=DIVS.map((_,dv)=>S.fighters.filter(f=>f.dIdx===dv).sort((x,y)=>(x.rank||999)-(y.rank||999)));
  S.rankings.forEach(pool=>pool.forEach((f,i)=>f.rank=i+1));
  recalcSp();
}

