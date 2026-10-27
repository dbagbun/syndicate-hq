'use strict';

// ═══════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════
function toast(msg,cls='',dur=3500){
  const c=document.getElementById('toasts');
  const el=document.createElement('div');
  el.className=`toast ${cls}`;el.textContent=typeof gtx==='function'?gtx(msg):msg;
  c.appendChild(el);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),350);},dur);
}

// ═══════════════════════════════════════════════
// TITLE CELEBRATION
// ═══════════════════════════════════════════════
function showCelebration(name,org,div){
  document.getElementById('celeb-hl').textContent=`${org} CHAMPION`;
  document.getElementById('celeb-div').textContent=div.toUpperCase();
  document.getElementById('celeb-name').textContent=name;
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
    st:pick(S,['cash','week','baseOH','news','finLog','sponsorInc','rep','repFrac','poolV','rivQ','trilogyWins','rustWins','lateKOs','promo','auctions','warsWon','cutman','eventSeq','mgrQ','optHeld','advRel','orgRel','orgConv','chem','stableQ','h2h','tHist','lineal','belts','totalWins','totalKOs','totalFights','eventsPromoted','divisionMoves','counterAccepted','newsFilter','rival','cashHistory','orders','orderSeq','undisputed','ppvHeadlined','bidsWon','unificationsWon','undisputedWon','legends','poach','decisions','decSeq','coups','careersV','tv','academy','feuds','maxHype','shortWins','story','career','disputes','officials','dope','dopeQ','trainers','trCalls','awards','mediaQ','lifeQ','exMine','cstats','banQ','loan','loanCd','redWeeks','gp','gpWon','p4p','mode','boxerId','boxerSnap','boxerAm','proWeek','amSnap','pr','trQueue','staffP','staffMkt','stCalls','bx','fac','coIn','coWins','ob','bxs','sst','sf','prs','awNight','recs','hof','recMine','hofMine','multiWeight']),
    fighters:S.fighters.map(f=>({...f,nat:f.nat?.code||'US',trait:f.trait?.id||null,hist:(!f.myFighter&&f.hist&&f.hist.length>4)?f.hist.slice(0,4):f.hist,rH:(!f.myFighter&&f.rH&&f.rH.length>10)?f.rH.slice(-10):f.rH})),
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
    if(ind){ind.style.color='';ind.textContent=`✓ Saved · ${SAVE_SLOT?'Slot '+(SAVE_SLOT+1)+' · ':''}Wk ${S.week}`;}
    return true;
  }catch(e){
    // storage full: trim the oldest records and try once more
    try{
      if(S.news&&S.news.length>60)S.news=S.news.slice(0,60);
      if(S.tHist&&S.tHist.length>200)S.tHist=S.tHist.slice(0,200);
      if(S.h2h){const ks=Object.keys(S.h2h);if(ks.length>700)ks.slice(0,ks.length-700).forEach(k=>delete S.h2h[k]);}
      localStorage.setItem(SAVE_KEY,lzPack(JSON.stringify(serializeGame())));
      const ind=document.getElementById('save-ind');if(ind){ind.style.color='';ind.textContent=`✓ Saved (trimmed) · Wk ${S.week}`;}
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

// ═══════════════════════════════════════════════
// DATA TABLES
// ═══════════════════════════════════════════════
const NATIONS=[
  {name:'USA',code:'US',w:18},{name:'Mexico',code:'MX',w:12},{name:'UK',code:'UK',w:8},
  {name:'Cuba',code:'CU',w:6},{name:'Russia',code:'RU',w:6},{name:'Ukraine',code:'UA',w:5},
  {name:'Kazakhstan',code:'KZ',w:4},{name:'Philippines',code:'PH',w:4},{name:'Japan',code:'JP',w:4},
  {name:'Nigeria',code:'NG',w:3},{name:'Ghana',code:'GH',w:3},{name:'Australia',code:'AU',w:3},
  {name:'Brazil',code:'BR',w:3},{name:'Puerto Rico',code:'PR',w:3},{name:'Ireland',code:'IE',w:2},
  {name:'Germany',code:'DE',w:2},{name:'France',code:'FR',w:2},{name:'Colombia',code:'CO',w:2},
  {name:'Dominican Rep',code:'DR',w:2},{name:'Venezuela',code:'VE',w:2},{name:'Jamaica',code:'JM',w:2},
  {name:'Thailand',code:'TH',w:1},{name:'Cameroon',code:'CM',w:1},{name:'Argentina',code:'AR',w:2},
];
const NAT_POOL=[];NATIONS.forEach(n=>{for(let i=0;i<n.w;i++)NAT_POOL.push(n);});
const rn=()=>NAT_POOL[Math.floor(Math.random()*NAT_POOL.length)];
// ═══════════════════════════════════════════════
// COUNTRY FLAGS — drawn as small SVGs so they look the same on every system
// ═══════════════════════════════════════════════
function starPts(cx,cy,r,rot=-90){let p=[];for(let i=0;i<10;i++){const a=(rot+i*36)*Math.PI/180,rr=i%2?r*.42:r;p.push((cx+rr*Math.cos(a)).toFixed(2)+','+(cy+rr*Math.sin(a)).toFixed(2));}return p.join(' ');}
const fSt=(cx,cy,r,c)=>`<polygon points="${starPts(cx,cy,r)}" fill="${c}"/>`;
const fHz=(cols)=>{const h=20/cols.length;return cols.map((c,i)=>`<rect y="${(i*h).toFixed(3)}" width="30" height="${(h+.05).toFixed(3)}" fill="${c}"/>`).join('');};
const fVt=(cols)=>{const w=30/cols.length;return cols.map((c,i)=>`<rect x="${(i*w).toFixed(3)}" width="${(w+.05).toFixed(3)}" height="20" fill="${c}"/>`).join('');};
const UNION=(w,h)=>`<g transform="scale(${w/30},${h/20})"><rect width="30" height="20" fill="#012169"/><path d="M0,0L30,20M30,0L0,20" stroke="#fff" stroke-width="4"/><path d="M0,0L30,20M30,0L0,20" stroke="#C8102E" stroke-width="1.4"/><path d="M15,0V20M0,10H30" stroke="#fff" stroke-width="6"/><path d="M15,0V20M0,10H30" stroke="#C8102E" stroke-width="3.4"/></g>`;
const FLAGS={
  US:()=>fHz(['#B22234','#fff','#B22234','#fff','#B22234','#fff','#B22234','#fff','#B22234','#fff','#B22234','#fff','#B22234'])+`<rect width="13" height="10.8" fill="#3C3B6E"/>`+[...Array(12)].map((_,i)=>`<circle cx="${1.6+(i%4)*3.2}" cy="${1.8+Math.floor(i/4)*3.4}" r=".7" fill="#fff"/>`).join(''),
  MX:()=>fVt(['#006847','#fff','#CE1126'])+`<circle cx="15" cy="10" r="2.6" fill="#8C5B2B" opacity=".85"/><path d="M12.6,11.6Q15,13.6 17.4,11.6" stroke="#006847" stroke-width=".7" fill="none"/>`,
  UK:()=>UNION(30,20),
  CU:()=>fHz(['#002A8F','#fff','#002A8F','#fff','#002A8F'])+`<path d="M0,0L13,10L0,20Z" fill="#CF142B"/>`+fSt(4.6,10,3,'#fff'),
  RU:()=>fHz(['#fff','#0039A6','#D52B1E']),
  UA:()=>fHz(['#0057B7','#FFD700']),
  KZ:()=>`<rect width="30" height="20" fill="#00AFCA"/><circle cx="15" cy="9" r="3.6" fill="#FEC50C"/><path d="M10.5,13.6Q15,11.6 19.5,13.6" stroke="#FEC50C" stroke-width="1" fill="none"/><rect x="1.4" width="1.6" height="20" fill="#FEC50C" opacity=".85"/>`,
  PH:()=>fHz(['#0038A8','#CE1126'])+`<path d="M0,0L17.3,10L0,20Z" fill="#fff"/><circle cx="5.6" cy="10" r="2.4" fill="#FCD116"/>`+fSt(1.8,2.6,1,'#FCD116')+fSt(1.8,17.4,1,'#FCD116')+fSt(13.2,10,1,'#FCD116'),
  JP:()=>`<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#BC002D"/>`,
  NG:()=>fVt(['#008751','#fff','#008751']),
  GH:()=>fHz(['#CE1126','#FCD116','#006B3F'])+fSt(15,10,3.2,'#000'),
  AU:()=>`<rect width="30" height="20" fill="#012169"/>`+UNION(15,10)+fSt(7.5,15.4,2.4,'#fff')+fSt(23,4,1.2,'#fff')+fSt(19.5,9,1.2,'#fff')+fSt(23,16.5,1.2,'#fff')+fSt(26.4,8,1.2,'#fff')+fSt(24.6,11.2,.7,'#fff'),
  BR:()=>`<rect width="30" height="20" fill="#009C3B"/><path d="M15,2.2L27.4,10L15,17.8L2.6,10Z" fill="#FFDF00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/><path d="M10.6,9Q15,7.6 19.4,10.8" stroke="#fff" stroke-width=".7" fill="none"/>`,
  PR:()=>fHz(['#ED0000','#fff','#ED0000','#fff','#ED0000'])+`<path d="M0,0L14,10L0,20Z" fill="#0050F0"/>`+fSt(4.8,10,2.8,'#fff'),
  IE:()=>fVt(['#169B62','#fff','#FF883E']),
  DE:()=>fHz(['#000','#DD0000','#FFCE00']),
  FR:()=>fVt(['#0055A4','#fff','#EF4135']),
  CO:()=>`<rect width="30" height="10" fill="#FCD116"/><rect y="10" width="30" height="5" fill="#003893"/><rect y="15" width="30" height="5" fill="#CE1126"/>`,
  DR:()=>`<rect width="30" height="20" fill="#fff"/><rect width="12.5" height="8" fill="#002D62"/><rect x="17.5" width="12.5" height="8" fill="#CE1126"/><rect y="12" width="12.5" height="8" fill="#CE1126"/><rect x="17.5" y="12" width="12.5" height="8" fill="#002D62"/><rect x="13.6" y="8.9" width="2.8" height="2.2" fill="#006300" opacity=".8"/>`,
  VE:()=>fHz(['#FFCC00','#00247D','#CF142B'])+[...Array(8)].map((_,i)=>{const a=(200+i*20)*Math.PI/180;return fSt(15+6*Math.cos(a),13.4+6*Math.sin(a),.75,'#fff');}).join(''),
  JM:()=>`<rect width="30" height="20" fill="#009B3A"/><path d="M0,0L15,10L0,20Z M30,0L15,10L30,20Z" fill="#000"/><path d="M0,0L30,20M30,0L0,20" stroke="#FED100" stroke-width="2.6"/>`,
  TH:()=>`<rect width="30" height="20" fill="#A51931"/><rect y="3.33" width="30" height="13.34" fill="#F4F5F8"/><rect y="6.67" width="30" height="6.66" fill="#2D2A4A"/>`,
  CM:()=>fVt(['#007A5E','#CE1126','#FCD116'])+fSt(15,10,2.6,'#FCD116'),
  AR:()=>fHz(['#74ACDF','#fff','#74ACDF'])+`<circle cx="15" cy="10" r="2" fill="#F6B40E"/>`,
};
const FLAG_CACHE={};
function flag(code,size){
  const k=code+'|'+(size||'');if(FLAG_CACHE[k])return FLAG_CACHE[k];
  const draw=FLAGS[code];const n=(NATIONS.find(x=>x.code===code)||{}).name||code;
  return FLAG_CACHE[k]=draw?`<svg class="flag${size?' '+size:''}" viewBox="0 0 30 20" role="img" aria-label="${n}"><title>${n}</title>${draw()}</svg>`:`<span class="nat-txt">${code}</span>`;
}
const nbf=n=>flag(n.code);

const nb=n=>`<span class="nat">${flag(n.code)}<b>${n.code}</b></span>`;

const STYLES={
  SWARMER:   {name:'Swarmer',     pM:1.15,sM:1.1, cM:0.95,stM:0.9},
  SLUGGER:   {name:'Slugger',     pM:1.3, sM:0.85,cM:1.05,stM:0.85},
  OUTBOXER:  {name:'Out-Boxer',   pM:0.85,sM:1.25,cM:1.0, stM:1.1},
  COUNTER:   {name:'Counter',     pM:1.05,sM:1.1, cM:1.1, stM:1.05},
  BOXER_P:   {name:'Boxer-Puncher',pM:1.1,sM:1.05,cM:1.0,stM:1.0},
};
const SK=Object.keys(STYLES);
const SM={
  SWARMER: {SWARMER:1.0,SLUGGER:1.1,OUTBOXER:0.85,COUNTER:0.9,BOXER_P:1.0},
  SLUGGER: {SWARMER:0.9,SLUGGER:1.0,OUTBOXER:1.15,COUNTER:0.85,BOXER_P:0.95},
  OUTBOXER:{SWARMER:1.15,SLUGGER:0.9,OUTBOXER:1.0,COUNTER:0.95,BOXER_P:1.0},
  COUNTER: {SWARMER:1.1,SLUGGER:1.15,OUTBOXER:1.0,COUNTER:1.0,BOXER_P:1.0},
  BOXER_P: {SWARMER:1.0,SLUGGER:1.05,OUTBOXER:1.0,COUNTER:1.0,BOXER_P:1.0},
};

const DIVS=[
  {name:'Heavyweight',abbr:'HW',prestige:1.5},
  {name:'Cruiserweight',abbr:'CW',prestige:1.2},
  {name:'Light Heavyweight',abbr:'LHW',prestige:1.2},
  {name:'Super Middleweight',abbr:'SMW',prestige:1.1},
  {name:'Middleweight',abbr:'MW',prestige:1.15},
  {name:'Super Welterweight',abbr:'SWW',prestige:1.0},
  {name:'Welterweight',abbr:'WW',prestige:1.1},
  {name:'Super Lightweight',abbr:'SLW',prestige:1.0},
  {name:'Lightweight',abbr:'LW',prestige:1.05},
  {name:'Strawweight',abbr:'SW',prestige:0.85},
  {name:"Women's Welterweight",abbr:'W-WW',prestige:0.8,w:true},
  {name:"Women's Lightweight",abbr:'W-LW',prestige:0.85,w:true},
  {name:"Women's Featherweight",abbr:'W-FW',prestige:0.8,w:true},
  {name:"Women's Bantamweight",abbr:'W-BW',prestige:0.75,w:true},
];
const ORGS=['WBA','WBC','IBF','WBO'];

const VENUES=[
  {name:'Local Fight Club',    cap:300,   rent:1500, tick:25, minRep:0},
  {name:'Regional Sportsbar',  cap:800,   rent:3500, tick:35, minRep:10},
  {name:'City Auditorium',     cap:2500,  rent:8000, tick:55, minRep:20},
  {name:'Convention Centre',   cap:5000,  rent:16000,tick:75, minRep:35},
  {name:'Municipal Arena',     cap:10000, rent:30000,tick:95, minRep:50},
  {name:'Major Arena',         cap:18000, rent:55000,tick:125,minRep:65},
  {name:'National Stadium',    cap:45000, rent:120000,tick:180,minRep:85},
];

const RIVALS=['Apex Boxing','Iron Fist Gym','Golden Gloves Acad.','Pinnacle Fight Co','Dynasty MX','Ironclad Sports','Thunder Gym'];

// ═══════════════════════════════════════════════
// NAMES & NICKNAMES
// ═══════════════════════════════════════════════
const FN=['Marcus','Darnell','Tony','Luis','Carlos','Javier','Mike','DeShawn','Ray','Kwame','Andre','Ivan','Sergei','Dmitri','Olu','Kofi','Jake','Hector','Miguel','Rafael','Jose','Tyrone','Malik','Quincy','Dante','Nico','Viktor','Alexei','Patrick','Emeka','Ryota','Pablo','Frankie','Bobby','Elijah','Curtis','Terrence','Shawn','Diego','Leandro','Solomon','Reginald','Winston','Yusuf','Mateo','Kieran','Jamal','Anton','Blessing','Alejandro','Emmanuel','Rodrigo','Felix','Beau','Khalid','Cody','Rasheed'];
const LN=['Jones','Williams','Rivera','Santos','Cruz','Garcia','Smith','Brown','Jackson','Thompson','Davis','Martinez','Wilson','Moore','Taylor','Anderson','Thomas','Hernandez','White','Lopez','Lewis','Lee','Walker','Hall','Allen','Young','Scott','Green','Adams','Baker','Okafor','Nakamura','Petrov','Reyes','Murphy','Flynn','Diaz','Castillo','Romano','Dupont','Mbeki','Hassan','Ferreira','Boateng','Kowalski','Nwosu','Vasquez','Cortez','Delgado','Ibarra','Kamara','Mensah','Da Silva','Espinoza','Nkosi','Popov','Laurent','Eze'];
const rname=()=>FN[Math.floor(Math.random()*FN.length)]+' '+LN[Math.floor(Math.random()*LN.length)];

const NICKS_P=['Iron','Stone','Thunder','The Hammer','Dynamite','Steel','The Punisher'];
const NICKS_S=['Flash','Lightning','The Bullet','Shadow','The Ghost','Electric'];
const NICKS_C=['The Rock','Granite','Diamond','Unbreakable','The Tank','Fortress'];
const NICKS_ST={SWARMER:['Pitbull','El Toro','The Hunter','The Machine'],SLUGGER:['One Punch','The Cannon','KO King','El Matador'],OUTBOXER:['The Surgeon','The Artist','Pretty Boy','The Maestro'],COUNTER:['The Cobra','The Spider','The Fox','The Trap'],BOXER_P:['The General','The Boss','The Professor','The Complete']};
function genNick(f){
  const p=[];
  if((f.power||0)>=80)p.push(...NICKS_P);
  if((f.speed||0)>=80)p.push(...NICKS_S);
  if((f.chin||0)>=80)p.push(...NICKS_C);
  p.push(...(NICKS_ST[f.styleKey]||[]));
  if(!p.length)p.push('The Fighter');
  return p[Math.floor(Math.random()*p.length)];
}

// Press quotes
const QW=[n=>`"I told everyone I was ready. Now they have to listen."`,n=>`"The gym every day. The early mornings. Tonight was just the payoff."`,n=>`"He was tough. But not tough enough."`,n=>`"I want the champions. Every belt. I'm coming for all of them."`,n=>`"This is just the start. We're going all the way."`];
const QWK=[n=>`"One shot. That's all "${n}" needs."`,n=>`"When I landed it, I knew. Lights out."`,n=>`"I felt that power in camp. Tonight it showed."`];
const QL=[n=>`"No excuses. He was better tonight. I'll be back."`,n=>`"This isn't over. Watch what I do next."`,n=>`"I want a rematch. We're not done."`];
const QLK=[n=>`"He caught me clean. That's boxing. I'll rest and come back stronger."`,n=>`"I got dropped before and came back. Another chapter."`];
function getQ(f,win,ko){const p=ko?(win?QWK:QLK):(win?QW:QL);return p[Math.floor(Math.random()*p.length)](f.nickname||f.name);}

function calcOdds(fa,fb,fight){
  const cl=fight?crowdLean(fa,fb,fightLoc(fight)):0;
  const ra=fa.rating*(0.9+(fa.morale||60)/600)*(1+.05*cl)*(1+(stanceMult(fa,fb)-1)*.5),rb=fb.rating*(0.9+(fb.morale||60)/600)*(1-.05*cl)*(1+(stanceMult(fb,fa)-1)*.5);
  const pA=Math.round((ra/(ra+rb))*100),pB=100-pA;
  const ods=p=>p>=50?`-${Math.round((p/(100-p))*100)}`:`+${Math.round(((100-p)/p)*100)}`;
  return{pA,pB,oA:ods(pA),oB:ods(pB)};
}

// ═══════════════════════════════════════════════
// REP / BELTS
// ═══════════════════════════════════════════════
const REP_MS=[
  {rep:10,name:'Local Gym',     desc:'Recognized in local boxing circles'},
  {rep:25,name:'Regional Power',desc:'Promoters and managers know your name'},
  {rep:45,name:'National Stable',desc:'TV deals and top prospects available'},
  {rep:65,name:'World Stage',   desc:'Elite venues and global sponsors'},
  {rep:80,name:'Powerhouse',    desc:'Premium scouting and best prospects'},
  {rep:95,name:'LEGENDARY',     desc:'Your gym is the gold standard worldwide'},
];
// Reputation is earned, not ground out: gains shrink as the gym climbs, the top tiers are locked
// behind real achievements, and a gym that can't pay its bills loses standing.
const REP_GATES=[
  {rep:65,ok:C=>repShots()>=1,need:'Fight for a world title'},
  {rep:80,ok:C=>(C.titles||0)>=1,need:'Win a world title'},
  {rep:95,ok:C=>(C.titles||0)>=3&&(C.defences||0)>=3,need:'Win 3 world titles and make 3 successful defences'},
];
function repShots(){const C=S.career||{};return Math.max(C.titleShots||0,C.titles||0);}
function repCap(){const C=S.career||{};for(const g of REP_GATES)if(!g.ok(C))return g.rep-1;return 100;}
const repGate=m=>REP_GATES.find(g=>g.rep===m.rep&&!g.ok(S.career||{}));
const repScale=r=>r<25?1:r<45?.75:r<65?.5:r<80?.35:.25;
function gainRep(n){
  if(n>0){n*=repScale(S.rep)*(S.cash<0?.5:1);S.repFrac=(S.repFrac||0)+n;n=Math.floor(S.repFrac);S.repFrac-=n;
    n=Math.min(n,Math.max(0,repCap()-S.rep));}
  S.rep=Math.min(100,Math.max(0,S.rep+n));renderFin();}
function repTick(){
  const cap=repCap();
  if(S.rep>cap){S.rep--;if(!S._repCapMsg||S.week-S._repCapMsg>12){S._repCapMsg=S.week;const g=REP_GATES.find(x=>x.rep===cap+1);log(`📉 The boxing world isn't buying the hype — Syndicate HQ's standing slips. To stay at the top table: ${g?g.need.toLowerCase():'win titles'}.`,'red');}}
  if(S.cash<0&&S.week%4===0&&S.rep>0){S.rep--;if((S.redWeeks||0)===1)log('📉 Word gets around that Syndicate HQ can\'t pay its bills. Reputation suffers while you\'re in the red.','red');}
}
function getRepTier(){if(isBoxer())return BOXER_REP.slice().reverse().find(m=>S.rep>=m.rep)||{name:'Unknown',desc:'Nobody knows your name yet'};return REP_MS.slice().reverse().find(m=>S.rep>=m.rep)||{name:'Unknown Gym',desc:'Just getting started'};}

function initBelts(){
  S.belts=[];
  for(let d=0;d<DIVS.length;d++){
    S.belts.push(ORGS.map(()=>null));
    ORGS.forEach((org,oi)=>{
      const h=S.rankings[d][oi]||S.rankings[d][0];
      if(h)S.belts[d][oi]={hId:h.id,hName:h.name,def:Math.floor(Math.random()*3),dIdx:d,org,wonWeek:1,nextMand:S.week+8+Math.floor(Math.random()*36),interim:null};
    });
  }
}
function getBelts(id){const r=[];S.belts.forEach(div=>div.forEach(b=>{if(b&&b.hId===id)r.push(b);}));return r;}
function myBeltCount(){let c=0;S.belts.forEach(div=>div.forEach(b=>{if(b&&S.myF.find(f=>f.id===b.hId))c++;}));return c;}
function isTF(fa,fb,d){return stakeFor(fa,fb,d).length>0;}
function processBelts(win,los,d,stake){
  let changed=false;stake=stake||stakeFor(win,los,d);
  S.belts[d].forEach((b,oi)=>{
    if(!b||!stake.includes(oi))return;
    if(b.hId===los.id){
      b.hId=win.id;b.hName=win.name;b.def=0;b.wonWeek=S.week;if(!changed){win.titlesWon=(win.titlesWon||0)+1;wmTitleDiv(win,d);if(win.myFighter&&S.career)S.career.titles++;}b.nextMand=S.week+30+rnd(12);b.stepAsides=0;changed=true;
      if(b.interim&&b.interim.hId===win.id)b.interim=null;
      if(win.myFighter){gainRep(15);log(`CHAMPION! ${win.nat.code} ${win.name} wins the ${b.org} ${DIVS[d].name} title!`,'hot');showCelebration(win.name,b.org,DIVS[d].name);}
      else log(`NEW CHAMP: ${win.nat.code} ${win.name} takes the ${b.org} ${DIVS[d].name} belt!`,'world');
    } else if(b.hId===win.id){b.def++;if(win.myFighter&&S.career)S.career.defences++;if(win.myFighter&&b.def%3===0)gainRep(5);}
  });
  if(changed)checkUndisputed(d);
}
// ═══════════════════════════════════════════════
// SANCTIONING BODIES — mandatories, purse bids, vacant & interim titles,
// unification, undisputed, pay-per-view and rematch clauses
// ═══════════════════════════════════════════════
const ORDER_LABEL={mandatory:'MANDATORY',vacant:'VACANT TITLE',interim:'INTERIM TITLE'};
const ORG_POLICY={WBA:'top4',WBC:'star',IBF:'strict',WBO:'top2'}; // how each body picks its contender
const PPV_MIN=125,PPV_PRICE=69.99,PPV_PROMOTER=0.004,PPV_ASIDE=0.0015,SANCTION_FEE=0.03; // PPV shares are net of distributor & broadcaster cuts
const rnd=n=>Math.floor(Math.random()*n);
const fById=id=>S.fighters.find(f=>f.id===id);
function beltsIn(f,d){return f?S.belts[d].filter(b=>b&&b.hId===f.id):[];}
function holdsBeltIn(f,d){return beltsIn(f,d).length>0;}
function activeOrderFor(id){return S.orders.find(o=>o.aId===id||o.bId===id);}
function orderOf(d,oi){return S.orders.find(o=>o.d===d&&o.oi===oi);}
function myCardIds(){const s=new Set();S.card.forEach(c=>{if(c.isMine){s.add(c.fa.id);s.add(c.fb.id);}});return s;}
function lockedIds(){const s=myCardIds();houseLocked().forEach(x=>s.add(x));S.orders.forEach(o=>{s.add(o.aId);s.add(o.bId);});S.offers.forEach(o=>{if(o.isRematch)s.add(o.opp.id);});(S.sf&&S.sf.ann?[S.sf.ann.a,S.sf.ann.b]:[]).forEach(x=>s.add(x));gpAlive(gpCur()).forEach(x=>s.add(x));return s;}
function orderPlayerSide(o){const A=fById(o.aId),B=fById(o.bId);return A&&A.myFighter?'a':B&&B.myFighter?'b':null;}
function bestVenue(){return VENUES.filter(v=>S.rep>=v.minRep).slice(-1)[0];}
function venueGate(v){const fill=Math.min(.95,.3+(S.rep/100)*.6);const att=Math.round(v.cap*fill);return{att,rev:att*v.tick};}
function money(v){return (v<0?'-':'')+'$'+Math.abs(Math.round(v)).toLocaleString();}

// Market-rate total purse for a sanctioned fight (both fighters' shares combined)
function marketPurse(d,A,B,type){
  const base=(3500+S.rep*80+21*700)*(DIVS[d].prestige||1)*1.7;
  const draw=1+((A.starPower||0)+(B.starPower||0))/250;
  const t=type==='mandatory'?1.45:type==='vacant'?1.25:1.1;
  return Math.round(base*draw*t/500)*500;
}

// What is actually on the line in a fight
function titleContext(fa,fb,fight){
  const d=fa.dIdx,st=fight&&Array.isArray(fight.beltStake)?fight.beltStake:stakeFor(fa,fb,d),inSt=b=>st.includes(ORGS.indexOf(b.org)),bA=beltsIn(fa,d).filter(inSt),bB=beltsIn(fb,d).filter(inSt);
  const unif=bA.length>0&&bB.length>0;
  return{
    title:!!(fight&&(fight.titleType||fight.vacantOn))||bA.length+bB.length>0,
    unif,undisputed:bA.length===4||bB.length===4||(unif&&bA.length+bB.length===4),
    rematch:!!(fight&&fight.isRematch),orgs:[...bA,...bB].map(b=>b.org),
  };
}
function ppvScore(fa,fb,ctx){
  let s=(fa.starPower||0)+(fb.starPower||0)+personaDraw(fa)+personaDraw(fb)+((DIVS[fa.dIdx].prestige||1)-1)*40;
  if(ctx.title)s+=15;if(ctx.unif)s+=25;if(ctx.undisputed)s+=45;if(ctx.rematch)s+=10;
  s+=rivalBonus(fa,fb)*2;
  return Math.round(s);
}
function ppvBuys(score){return Math.min(2500000,Math.round((100000+6000*Math.pow(Math.max(0,score-PPV_MIN),1.15))/1000)*1000);}
function ppvRoll(score){
  if(score<PPV_MIN)return null;
  const buys=Math.max(60000,Math.round(ppvBuys(score)*(.8+Math.random()*.4)/1000)*1000);
  return{buys,gross:Math.round(buys*PPV_PRICE)};
}
function fightBill(fight){
  const ctx=titleContext(fight.fa,fight.fb,fight);
  const org=fight.orgIdx!=null?ORGS[fight.orgIdx]:'';
  let label=null;
  if(fight.vacantOn)label=`★ VACANT ${fight.vacantOn.ois.map(i=>ORGS[i]).join(' · ')} TITLE`;
  else if(fight.titleType==='interim')label=`★ INTERIM ${org} TITLE`;
  else if(fight.titleType==='vacant')label=`★ VACANT ${org} TITLE`;
  else if(ctx.undisputed)label='👑 UNDISPUTED CHAMPIONSHIP';
  else if(ctx.unif)label=`★ UNIFICATION — ${ctx.orgs.join(' · ')}`;
  else if(ctx.orgs.length)label=`★ ${ctx.orgs.join(' · ')} WORLD TITLE`;
  else if(fight.gpId)label=`🏆 GRAND PRIX ${GP_RND[fight.gpR]?GP_RND[fight.gpR].toUpperCase():''}`;
  else if(fight.elim)label=`${ORGS[fight.elim.oi]} FINAL ELIMINATOR`;
  if(!label&&fight.billing)label=fight.billing==='co'?'CO-MAIN EVENT':'UNDERCARD';
  else if(!label&&fight.eventMain)label='MAIN EVENT';
  const score=ppvScore(fight.fa,fight.fb,ctx);
  return{ctx,label,title:ctx.title,ppv:score>=PPV_MIN,score};
}
function fightChips(fight,bill){
  const c=[`<span class="chip">${schedRounds(fight.fa,fight.fb,fight)} ROUNDS</span>`];
  [fight.fa,fight.fb].forEach(f=>{const r=rustOf(f,fight.fightWeek||S.week,f.myFighter&&fight.camp?fight.camp.wks:0),l=rustLbl(r);if(l)c.push(`<span class="chip" style="color:${l[1]};border-color:${l[1]}">🕸 ${f.name.split(' ').pop().toUpperCase()}: ${l[0]} (${layoffOf(f,fight.fightWeek||S.week)} wks out)</span>`);});
  if(fight.mandatory)c.push('<span class="chip mand">MANDATORY</span>');
  if(bill.ppv)c.push(`<span class="chip ppv">📺 PPV · ~${ppvBuys(bill.score).toLocaleString()} buys</span>`);
  if(fight.isRematch)c.push('<span class="chip rem">REMATCH</span>');
  {const rv=rivalryOf(fight.fa,fight.fb);if(rv)c.push(`<span class="chip rem">🔥 ${rv.lbl}${rv.n?' · '+rv.wa+'–'+rv.wb+(rv.dr?'–'+rv.dr:''):''}</span>`);}
  if(fight.rematchClause==='opp')c.push('<span class="chip rem">OPP. HAS REMATCH CLAUSE</span>');
  if(fight.rematchClause==='mine')c.push('<span class="chip rem">YOUR REMATCH CLAUSE</span>');
  if(fight.promoter==='player')c.push('<span class="chip int">YOUR PROMOTION</span>');
  else if(fight.promoter&&fight.promoter!=='Negotiated deal')c.push(`<span class="chip">PROMOTER: ${fight.promoter.toUpperCase()}</span>`);
  if(fight.showdown)c.push(`<span class="chip unif">⚔ THE SHOWDOWN · ${money(fight.stake||0)} SIDE BET</span>`);
  else if(isIronFight(fight))c.push('<span class="chip wm">⚔ SYNDICATE WAR</span>');
  if(fight.coPromo)c.push('<span class="chip">CO-PROMOTED WITH IRON SYNDICATE</span>');
  if(fight.heirFight)c.push(`<span class="chip unif">👑 THE HEIR${fight.catchweight?' · CATCHWEIGHT':''}</span>`);
  else if(isKrossFight(fight))c.push('<span class="chip rem">⚔ KROSS RIVALRY</span>');
  if(fight.isMine)c.push(tvChip(fight));
  if(fight.fw)c.push(`<span class="chip hype">🔥 HYPE ${Math.round(fight.fw.hype)}</span>`);
  if(feudHeat(fight.fa,fight.fb)>0)c.push('<span class="chip wm">😤 BAD BLOOD</span>');
  if(fight.shortNotice)c.push('<span class="chip int">⚡ SHORT NOTICE</span>');
  if(fight.lateSub)c.push('<span class="chip int">🔄 LATE REPLACEMENT</span>');
  if(fight.fw&&fight.fw.pullout)c.push('<span class="chip wm">🚨 OPPONENT PULLED OUT</span>');
  if(fight.vacantOn)c.push('<span class="chip wm">⚖ CHAMPION STRIPPED AT WEIGH-IN</span>');
  if(fight.titleBlockedFor)c.push('<span class="chip wm">⚖ MISSED WEIGHT — CAN’T WIN THE TITLE</span>');
  return c.join('');
}

// Each body picks its contender its own way
function orgPick(d,oi,exclude=new Set()){
  const b=S.belts[d][oi];
  if(b&&b.interim){const ic=fById(b.interim.hId);if(ic&&!exclude.has(ic.id)&&ic.id!==b.hId&&!activeOrderFor(ic.id))return ic;}
  const mine=myCardIds();
  if(!S.orgR||!S.orgR[d])orgRebuild();
  const remat=new Set(S.offers.filter(o=>o.isRematch).flatMap(o=>[o.fighter.id,o.opp.id]));
  const pool=S.orgR[d][oi].map(fById).filter(Boolean).filter(f=>!exclude.has(f.id)&&!remat.has(f.id)&&!holdsBeltIn(f,d)&&!activeOrderFor(f.id)
    &&!(mine.has(f.id)&&!f.myFighter)&&f.coolUntil<=S.week+8&&(f.weightCamp||0)<=S.week
    &&!(f.vacatedWeek&&S.week-f.vacatedWeek<20)&&f.age<38&&!gpLocked(f.id)&&!(isPromo()&&f.myFighter));
  if(!pool.length)return null;
  const elim=pool.find(f=>f.elimFor&&f.elimFor.d===d&&f.elimFor.oi===oi&&S.week-f.elimFor.week<40);
  if(elim)return elim;
  switch(ORG_POLICY[ORGS[oi]]){
    case 'strict':return pool[0];
    case 'top2':return pool[rnd(Math.min(2,pool.length))];
    case 'top4':return pool[rnd(Math.min(4,pool.length))];
    default:{const top=pool.slice(0,6);let best=top[0],bs=-1;top.forEach((f,i)=>{const sc=(f.starPower||0)*.6+(12-i)*4;if(sc>bs){bs=sc;best=f;}});return best;}
  }
}

function createOrder(type,d,oi){
  const b=S.belts[d][oi];let A,B;
  if(type==='mandatory'){A=fById(b.hId);B=A&&orgPick(d,oi,new Set([A.id]));}
  else{const ex=new Set(b?[b.hId]:[]);A=orgPick(d,oi,ex);if(A){ex.add(A.id);B=orgPick(d,oi,ex);}}
  if(!A||!B)return null;
  const o={id:++S.orderSeq,type,d,oi,aId:A.id,bId:B.id,created:S.week,negUntil:S.week+3,status:'negotiating',
    split:type==='mandatory'?[.75,.25]:[.5,.5],purseTotal:marketPurse(d,A,B,type),postponed:0};
  if(type==='mandatory'&&B.myFighter&&!A.myFighter){
    if(Math.random()<.35)o.stepAsideOffer=Math.round(o.purseTotal*.18/500)*500; // champ wants a bigger fight
    if(Math.random()<.6)o.champClause=true;                                    // and protects himself
  }
  S.orders.push(o);
  if(A.myFighter&&B.myFighter&&stablemateClash(o))return o;
  const org=ORGS[oi],div=DIVS[d].name;
  if(orderPlayerSide(o)){
    const me=A.myFighter?A:B,them=A.myFighter?B:A;
    const what=type==='mandatory'?(A.myFighter?`${org} orders your champion ${A.name} to face mandatory challenger ${B.name}`:`${org} names ${B.name} mandatory challenger to ${div} champion ${A.name}`)
      :type==='vacant'?`${org} orders ${A.name} vs ${B.name} for the VACANT ${div} title`:`${org} sanctions an INTERIM ${div} title: ${A.name} vs ${B.name}`;
    log(`📜 ${what}. Make a deal by Week ${o.negUntil} or it goes to a purse bid.`,'hot');
    toast(`📜 ${org} ${ORDER_LABEL[type]} ORDERED — ${me.name} vs ${them.name}`,'t',6000);
  } else if(b&&fById(b.hId)?.myFighter&&type==='interim'){
    log(`📜 ${org} sanctions an INTERIM ${div} title (${A.name} vs ${B.name}) while your champion ${b.hName} is sidelined.`,'red');
  } else if(type!=='mandatory'||Math.random()<.35){
    log(type==='mandatory'?`${org} orders ${div} champ ${A.name} to face mandatory ${B.name}.`:type==='vacant'?`${org} orders ${A.name} v ${B.name} for the vacant ${div} title.`:`${org} creates interim ${div} title: ${A.name} v ${B.name}.`,'world');
  }
  return o;
}

function cancelOrder(o,reason){
  S.orders=S.orders.filter(x=>x!==o);
  const c=S.card.find(x=>x.orderId===o.id);
  if(c&&reason){S.card=S.card.filter(x=>x!==c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;log(`❌ ${c.fa.name} vs ${c.fb.name} cancelled — ${reason}.`,'red');}
}

function scheduleOrderFight(o,terms){
  const A=fById(o.aId),B=fById(o.bId);if(!A||!B){cancelOrder(o);return;}
  o.status='scheduled';o.purseTotal=terms.total;o.promoter=terms.promoter;o.byBid=!!terms.byBid;
  let fw=Math.max(S.week+6+rnd(4),A.coolUntil+3,B.coolUntil+3);
  const side=orderPlayerSide(o);
  if(!side){o.fightWeek=fw;return;}
  const me=side==='a'?A:B,them=side==='a'?B:A;
  S.card.filter(c=>c.isMine&&(c.fa===me||c.fb===me)).forEach(c=>{fw=Math.max(fw,(c.fightWeek||S.week)+6);});
  o.fightWeek=fw;
  const share=side==='a'?o.split[0]:o.split[1];
  const fight={fa:me,fb:them,purse:Math.round(terms.total*share),isMine:true,isTitle:true,titleType:o.type,orgIdx:o.oi,orderId:o.id,
    fightWeek:fw,campWeeks:fw-S.week,venue:null,promoter:terms.playerPromotes?'player':terms.promoter,bidTotal:terms.playerPromotes?terms.total:0,
    rematchClause:o.champClause?'opp':null,mandatory:o.type==='mandatory'};
  if(terms.playerPromotes){const v=bestVenue(),L=hometown(me),g=crowdGate(v,L,me,them);Object.assign(fight,{venue:v,loc:L,attend:g.att,revenue:g.rev,rentPaid:false});S.eventsPromoted=(S.eventsPromoted||0)+1;}
  S.card.push(fight);me.bookedOnCard=them.bookedOnCard=true;
  S.offers=S.offers.filter(x=>x.fighter!==me);
  log(`📅 ${ORGS[o.oi]} ${ORDER_LABEL[o.type]}: ${me.name} vs ${them.name} — Week ${fw}. Total purse ${money(terms.total)} (${terms.playerPromotes?'you promote':terms.promoter}). ${me.name}'s share: ${money(fight.purse)}.`,'blue');
}

// ── Purse bids: sealed envelopes, highest bid wins the right to promote
function bidMinimum(o){return Math.round(o.purseTotal*.75/1000)*1000;}
function rivalBids(o){
  const A=fById(o.aId),B=fById(o.bId);
  const draw=1+((A.starPower||0)+(B.starPower||0))/300;
  const names=[...RIVALS].sort(()=>Math.random()-.5).slice(0,3);
  if(S.rival&&(S.rival.power>=50||storyBidWar()))names.push('Iron Syndicate');
  const min=bidMinimum(o);
  const sc=ppvScore(A,B,titleContext(A,B,{titleType:o.type}));
  const ppvVal=sc>=PPV_MIN?ppvBuys(sc)*PPV_PRICE*PPV_PROMOTER:0;
  return names.map(n=>{
    if(Math.random()<.3&&!(n==='Iron Syndicate'&&storyBidWar()))return null;
    const iron=n==='Iron Syndicate'?(1+((S.rival.power||45)-45)/120)*(storyBidWar()?1.25:1):1;
    return{name:n,amt:Math.max(min,Math.round((o.purseTotal*(.8+Math.random()*.7)*draw+ppvVal*(.4+Math.random()*.5))*iron/1000)*1000)};
  }).filter(Boolean);
}
function runPurseBid(o,playerBid){
  const bids=rivalBids(o);
  if(playerBid)bids.push({name:'SYNDICATE HQ (you)',amt:playerBid,me:true});
  if(!bids.length)bids.push({name:`${ORGS[o.oi]}-appointed promoter`,amt:bidMinimum(o)});
  const order=bids.slice().sort(()=>Math.random()-.5); // envelopes opened in random order
  const w=bids.slice().sort((x,y)=>y.amt-x.amt||(x.me?-1:y.me?1:0))[0];
  return{order,w};
}
function applyBidResult(o,res){
  const w=res.w;
  scheduleOrderFight(o,{total:w.amt,promoter:w.me?'Syndicate HQ':w.name,playerPromotes:!!w.me,byBid:true});
  if(w.me){S.bidsWon=(S.bidsWon||0)+1;log(`🔨 PURSE BID WON — Syndicate HQ will promote ${fById(o.aId).name} vs ${fById(o.bId).name} with a ${money(w.amt)} bid.`,'hot');}
  else if(orderPlayerSide(o))log(`🔨 Purse bid: ${w.name} wins the rights to ${fById(o.aId).name} vs ${fById(o.bId).name} with ${money(w.amt)}.`,'blue');
  else if(Math.random()<.5)log(`🔨 Purse bid: ${w.name} wins ${ORGS[o.oi]} ${DIVS[o.d].name} rights with ${money(w.amt)}.`,'world');
}

// ── Title changes
function grantBelt(d,oi,f){
  f.titlesWon=(f.titlesWon||0)+1;wmTitleDiv(f,d);if(f.myFighter&&S.career)S.career.titles++;
  S.belts[d][oi]={hId:f.id,hName:f.name,def:0,dIdx:d,org:ORGS[oi],wonWeek:S.week,nextMand:S.week+32+rnd(12),interim:null};
  if(f.myFighter){gainRep(15);log(`CHAMPION! ${f.nat.code} ${f.name} wins the vacant ${ORGS[oi]} ${DIVS[d].name} title!`,'hot');showCelebration(f.name,ORGS[oi],DIVS[d].name);}
  else log(`NEW CHAMP: ${f.name} claims the vacant ${ORGS[oi]} ${DIVS[d].name} title.`,'world');
  S.orders=S.orders.filter(o=>!(o.type==='vacant'&&o.d===d&&o.oi===oi&&o.status!=='scheduled'));
}
function awardTitle(o,winner,loser){
  const d=o.d,b=S.belts[d][o.oi];
  if(o.type==='vacant'){if(!b)grantBelt(d,o.oi,winner);processBelts(winner,loser,d);}
  else if(o.type==='interim'){
    if(b){
      b.interim={hId:winner.id,hName:winner.name,week:S.week};
      if(winner.myFighter){gainRep(8);boostStar(winner,8);toast(`🏅 ${winner.name} wins the INTERIM ${b.org} ${DIVS[d].name} title!`,'t',5000);log(`INTERIM CHAMPION! ${winner.name} wins the interim ${b.org} ${DIVS[d].name} title — first in line for the full champion.`,'hot');}
      else log(`${winner.name} wins the interim ${b.org} ${DIVS[d].name} title.`,'world');
    } else grantBelt(d,o.oi,winner);
  } else {
    processBelts(winner,loser,d,[...new Set([...stakeFor(winner,loser,d),o.oi])]);
    const nb=S.belts[d][o.oi];
    if(nb){nb.nextMand=S.week+30+rnd(14);nb.stepAsides=0;if(nb.interim&&(nb.interim.hId===winner.id||nb.interim.hId===loser.id))nb.interim=null;}
  }
  checkUndisputed(d);
}
function checkUndisputed(d){
  if(!S.undisputed)S.undisputed={};
  const bs=S.belts[d];const h=bs[0]&&bs.every(b=>b&&b.hId===bs[0].hId)?bs[0].hId:null;
  const prev=S.undisputed[d]||null;
  if(h&&h!==prev){
    S.undisputed[d]=h;const f=fById(h);if(!f)return;
    if(f.myFighter){gainRep(20);boostStar(f,25);S.undisputedWon=(S.undisputedWon||0)+1;
      log(`👑 UNDISPUTED! ${f.name} holds all four belts — the ${DIVS[d].name} division has one king.`,'hot');
      setTimeout(()=>showCelebration(f.name,'UNDISPUTED',DIVS[d].name),900);}
    else log(`👑 ${f.name} becomes UNDISPUTED ${DIVS[d].name} champion — WBA, WBC, IBF and WBO.`,'world');
  } else if(!h&&prev){
    delete S.undisputed[d];const f=fById(prev);
    if(f&&holdsBeltIn(f,d))log(`${f.name} is no longer the undisputed ${DIVS[d].name} champion.`,f.myFighter?'red':'world');
  }
}
function stripBelt(d,oi,why){
  const b=S.belts[d][oi];if(!b)return;
  const f=fById(b.hId);S.belts[d][oi]=null;
  if(f)f.vacatedWeek=S.week;if(f&&f.myFighter)orgRelAdj(oi,-6);
  log(`⛔ ${b.org} ${DIVS[d].name} title ${why}: ${b.hName}.`,f&&f.myFighter?'red':'world');
  checkUndisputed(d);
}

// A player title fight settles: who leaves with what
function resolveTitle(fight,winner,loser){
  const d=fight.fa.dIdx;
  const o=fight.orderId?S.orders.find(x=>x.id===fight.orderId):null;
  if(fight.titleBlockedFor&&fight.titleBlockedFor===winner.id){
    log(`⚖️ ${winner.name} won — but missed weight, so no title could change hands.`,'red');
    if(o){const b=S.belts[d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+8;cancelOrder(o);}
    return;
  }
  if(fight.vacantOn){
    if(winner.id===fight.vacantOn.eligible)fight.vacantOn.ois.forEach(oi=>{if(!S.belts[d][oi])grantBelt(d,oi,winner);});
    else log(`The ${fight.vacantOn.ois.map(i=>ORGS[i]).join(' & ')} title${fight.vacantOn.ois.length>1?'s stay':' stays'} vacant — ${winner.name} was stripped at the weigh-in.`,'red');
    if(o)cancelOrder(o);
    checkUndisputed(d);return;
  }
  if(o){awardTitle(o,winner,loser);cancelOrder(o);}
  else processBelts(winner,loser,d,fight.beltStake);
}

// AI-only sanctioned fight happens in the world
function resolveAIOrder(o,evts){
  const A=fById(o.aId),B=fById(o.bId);
  if(!A||!B){cancelOrder(o);return;}
  if(A.coolUntil>S.week||B.coolUntil>S.week){
    o.postponed++;o.fightWeek=S.week+4;
    if(o.postponed>=3){cancelOrder(o);const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+6;log(`${ORGS[o.oi]} ${DIVS[o.d].name} ${ORDER_LABEL[o.type].toLowerCase()} bout called off after repeated postponements.`,'world');}
    else if(Math.random()<.5)log(`${ORGS[o.oi]} title fight ${A.name} v ${B.name} postponed — injury.`,'world');
    return;
  }
  const ctx=titleContext(A,B,{titleType:o.type});
  const ppv=ppvRoll(ppvScore(A,B,ctx));
  const holderBefore=S.belts[o.d][o.oi]?.hId;
  const res=simulate(A,B);const{winner,loser}=res;worldRobbery(res);awardCand(res,null);
  recordBout(A,B,res,{...ctx,title:true,orgs:ctx.orgs.length?ctx.orgs:[ORGS[o.oi]]});
  if(res.draw){drawRecord(A,B,res);boostStar(A,3);boostStar(B,3);const h=S.belts[o.d][o.oi];if(h&&o.type==='mandatory')h.nextMand=S.week+16;
    log(`🤝 ${ORGS[o.oi]} ${DIVS[o.d].name}${o.type==='interim'?' INTERIM':o.type==='vacant'?' (vacant)':''}: ${A.name} and ${B.name} fight to a ${res.method.toLowerCase()}${cardsTxt(res)}${o.type==='mandatory'&&h?` — ${h.hName} retains`:' — the title stays vacant'}.`,'world');
    if(evts)evts.push(`🤝 ${ORGS[o.oi]} ${DIVS[o.d].abbr}: ${A.name} v ${B.name} — ${res.method}`);cancelOrder(o);return;}
  winner.wins++;tallyKO(winner,res.method);loser.losses++;winner.streak=(winner.streak||0)+1;loser.streak=0;
  winner.hist=winner.hist||[];loser.hist=loser.hist||[];
  winner.hist.unshift({week:S.week,opp:loser.name,r:'W',method:res.method});loser.hist.unshift({week:S.week,opp:winner.name,r:'L',method:res.method});
  if(winner.hist.length>10)winner.hist.pop();if(loser.hist.length>10)loser.hist.pop();
  winner.coolUntil=S.week+calcCD(true,false,winner.rank);loser.coolUntil=S.week+calcCD(false,res.method==='KO',loser.rank);
  boostStar(winner,ppv?10:6);boostStar(loser,1);
  awardTitle(o,winner,loser);
  const retained=o.type==='mandatory'&&holderBefore===winner.id;
  const how=`${res.method}${res.koRnd?' (Rd '+res.koRnd+')':''}`;
  log(`🏆 ${ORGS[o.oi]} ${DIVS[o.d].name}${o.type==='interim'?' INTERIM':o.type==='vacant'?' (vacant)':''}: ${winner.name} def. ${loser.name} by ${how}${o.type==='mandatory'?(retained?' — retains':' — NEW CHAMPION'):''}${ppv?` · ${ppv.buys.toLocaleString()} PPV buys`:''}`,'world');
  if(evts&&(ppv||!retained))evts.push(`🏆 ${ORGS[o.oi]} ${DIVS[o.d].abbr}: ${winner.name} by ${res.method}`);
  cancelOrder(o);
}

function aiUnification(A,B,d,evts){
  const ctx=titleContext(A,B,null),ppv=ppvRoll(ppvScore(A,B,ctx));
  const res=simulate(A,B),{winner,loser}=res;worldRobbery(res);awardCand(res,null);
  recordBout(A,B,res,ctx);
  if(res.draw){drawRecord(A,B,res);boostStar(A,5);boostStar(B,5);log(`🤝 UNIFICATION — ${DIVS[d].name}: ${A.name} and ${B.name} fight to a ${res.method.toLowerCase()}${cardsTxt(res)}. Both keep their belts.`,'world');if(evts)evts.push(`🤝 Unification draw: ${A.name} v ${B.name}`);return;}
  winner.wins++;tallyKO(winner,res.method);loser.losses++;winner.streak=(winner.streak||0)+1;loser.streak=0;
  [winner,loser].forEach(f=>{f.hist=f.hist||[];});
  winner.hist.unshift({week:S.week,opp:loser.name,r:'W',method:res.method});loser.hist.unshift({week:S.week,opp:winner.name,r:'L',method:res.method});
  winner.coolUntil=S.week+calcCD(true,false,winner.rank);loser.coolUntil=S.week+calcCD(false,res.method==='KO',loser.rank);
  boostStar(winner,ppv?14:8);
  log(`⚔️ UNIFICATION — ${DIVS[d].name}: ${winner.name} def. ${loser.name} by ${res.method}${res.koRnd?' (Rd '+res.koRnd+')':''}${ppv?` · ${ppv.buys.toLocaleString()} PPV buys`:''}.`,'world');
  processBelts(winner,loser,d);
  if(evts)evts.push(`⚔️ Unification: ${winner.name} by ${res.method}`);
}

// Weekly tick: injuries, order validation, new orders, deadlines, world title fights
function sanctionTick(evts){
  // Champions get hurt in camp — that's how interim titles happen
  S.belts.forEach((div,d)=>div.forEach(b=>{
    if(!b)return;const c=fById(b.hId);
    if(c&&!c.myFighter&&!activeOrderFor(c.id)&&c.coolUntil<=S.week&&Math.random()<.004){
      const out=14+rnd(16);c.coolUntil=S.week+out;
      log(`🩹 ${b.org} ${DIVS[d].name} champion ${c.name} injured in camp — out ~${out} weeks.`,'world');
    }
  }));
  // Validate open orders
  S.orders.slice().forEach(o=>{
    const A=fById(o.aId),B=fById(o.bId),b=S.belts[o.d][o.oi];
    if(o.type==='mandatory'&&(!b||b.hId!==o.aId)){cancelOrder(o,'the champion no longer holds the belt');if(b)b.nextMand=S.week+2;return;}
    if(o.type==='vacant'&&b&&o.status!=='scheduled'){cancelOrder(o);return;}
    if(!A||!B)cancelOrder(o,'a fighter is no longer active');
  });
  // New orders
  const mine=myCardIds();
  for(let d=0;d<DIVS.length;d++)for(let oi=0;oi<ORGS.length;oi++){
    if(orderOf(d,oi))continue;
    const b=S.belts[d][oi];
    if(!b){if(!S.card.some(c=>c.vacantOn&&c.fa.dIdx===d&&c.vacantOn.ois.includes(oi)))createOrder('vacant',d,oi);continue;}
    const c=fById(b.hId);if(!c){S.belts[d][oi]=null;continue;}
    if(b.nextMand==null)b.nextMand=S.week+8+rnd(36);
    if(b.interim){
      const ic=fById(b.interim.hId);
      if(!ic||ic.id===b.hId)b.interim=null;
      else if(c.coolUntil>S.week&&S.week-b.interim.week>=26){
        log(`${b.org} elevates interim champion ${ic.name} to full ${DIVS[d].name} champion — ${c.name} stripped after a long layoff.`,c.myFighter?'red':ic.myFighter?'hot':'world');
        b.hId=ic.id;b.hName=ic.name;b.def=0;b.wonWeek=S.week;b.nextMand=S.week+30+rnd(12);b.interim=null;
        if(ic.myFighter){gainRep(10);showCelebration(ic.name,b.org,DIVS[d].name);}
        checkUndisputed(d);continue;
      }
    }
    if(c.coolUntil-S.week>=16&&!b.interim){createOrder('interim',d,oi);continue;}
    if(S.week>=b.nextMand&&!activeOrderFor(c.id)&&c.coolUntil<=S.week+4&&!(mine.has(c.id)&&!c.myFighter))createOrder('mandatory',d,oi);
  }
  // Occasionally two AI champions in a division meet to unify
  const lk=lockedIds();
  for(let d=0;d<DIVS.length;d++){
    if(Math.random()>=.012)continue;
    const hs=[...new Set(S.belts[d].filter(Boolean).map(b=>b.hId))].map(fById)
      .filter(f=>f&&!f.myFighter&&!lk.has(f.id)&&!activeOrderFor(f.id)&&f.coolUntil<=S.week).sort(()=>Math.random()-.5);
    if(hs.length>=2)aiUnification(hs[0],hs[1],d,evts);
  }
  // Deadlines and world title fights
  S.orders.slice().forEach(o=>{
    if(!S.orders.includes(o))return;
    const side=orderPlayerSide(o);
    if(o.status==='negotiating'&&S.week>=o.negUntil){
      if(side){
        const res=runPurseBid(o,null);applyBidResult(o,res);
        toast(`🔨 Deadline passed — purse bid won by ${res.w.name} (${money(res.w.amt)})`,'b',6000);
        if(evts)evts.push(`🔨 Purse bid: ${res.w.name} ${money(res.w.amt)}`);
      } else if(Math.random()<.25)applyBidResult(o,runPurseBid(o,null));
      else scheduleOrderFight(o,{total:o.purseTotal,promoter:'Negotiated deal'});
    }
    if(!side&&o.status==='scheduled'&&S.week>=o.fightWeek)resolveAIOrder(o,evts);
  });
}

// ── Money from a player fight, shown before it hits the ledger
function settleFight(fight,result){
  if(fight._settle)return fight._settle;
  const myF=fight.fa.myFighter?fight.fa:fight.fb,opp=myF===fight.fa?fight.fb:fight.fa;
  const win=result.winner===myF&&!result.draw;
  const ctx=titleContext(fight.fa,fight.fb,fight);
  let tv=fightTV(fight,ctx);if(fight.billing)tv={...tv,fee:Math.round((tv.fee||0)*.25),counts:false,tentpole:false,blockPPV:true};const ppvCal=!fight.billing&&ppvScore(fight.fa,fight.fb,ctx)>=PPV_MIN;
  const ppv0=tv.blockPPV?null:ppvRoll(ppvScore(fight.fa,fight.fb,ctx));
  const ppv=ppv0&&(tv.ppvMult||1)>1?{buys:Math.round(ppv0.buys*tv.ppvMult/1000)*1000,gross:Math.round(ppv0.gross*tv.ppvMult)}:ppv0;
  const hype=fight.fw?Math.round(fight.fw.hype):0;
  if(ppv&&hype){ppv.buys=Math.round(ppv.buys*(1+hype/250)/1000)*1000;ppv.gross=Math.round(ppv.buys*PPV_PRICE);}
  const promoter=fight.promoter==='player'||(fight.venue&&!fight.promoter);
  const L=[],p=fight.purse;
  const cut=cutOf(myF);
  if(isBoxer()&&myF.boxer)return fight._settle=boxerSettle(fight,result,{myF,opp,win,cut,ppv,tv,ctx,hype});
  if(win&&!result.draw)L.push({l:`Commission — ${pct(cut)} of ${myF.name}'s ${money(p)} purse`,v:Math.round(p*cut),k:`${myF.name} WIN (${pct(cut)})`});
  else if(result.draw)L.push({l:`Commission — ${pct(cut)} of ${myF.name}'s ${money(p)} purse (draw)`,v:Math.round(p*cut),k:`${myF.name} DRAW (${pct(cut)})`});
  else{L.push({l:`Commission — ${pct(cut)} of ${myF.name}'s ${money(p)} purse (paid win or lose)`,v:Math.round(p*cut),k:`${myF.name} purse (${pct(cut)})`});L.push({l:`Loss — camp & medical costs (10% of purse)`,v:-Math.round(p*.1),k:`${myF.name} loss costs`});}
  if(myF.optOwed&&myF.optOwed.left>0){fight._optCharged=true;L.push({l:`Option fight — ${myF.optOwed.by} co-promote: ${Math.round(OPT_SHARE*100)}% of your commission`,v:-Math.round(p*cut*OPT_SHARE),k:`Option fight share — ${myF.optOwed.by}`});}
  if(promoter){
    if(fight.bidTotal){
      L.push({l:'Purse bid — full purse paid to both fighters',v:-fight.bidTotal,k:'Purse bid payout'});
      if(ctx.title)L.push({l:`${fight.orgIdx!=null?ORGS[fight.orgIdx]:'Sanctioning'} sanctioning fee (3% of purse)`,v:-Math.round(fight.bidTotal*SANCTION_FEE),k:'Sanctioning fee'});
    }
    if(fight.venue){
      const mult=(myF.trait?.gateBonus||1)*starGateMulti(myF)*(1+hype/300);
      L.push({l:`Gate — ${fight.attend.toLocaleString()} fans at ${fight.venue.name}`,v:Math.round(fight.revenue*mult),k:`Gate: ${fight.venue.name}`});
      {const C=commOf(fightLoc(fight)),t=Math.round(fight.revenue*mult*C.tax);if(t)L.push({l:`${C.name} — gate tax ${Math.round(C.tax*100)}%`,v:-t,k:'Commission gate tax'});}
      if(fight.rentPaid===false)L.push({l:`Venue rent — ${fight.venue.name}`,v:-fight.venue.rent,k:`Rent: ${fight.venue.name}`});
    }
    if(ppv)L.push({l:`PPV — ${ppv.buys.toLocaleString()} buys × $${PPV_PRICE} · promoter net 0.4%`,v:Math.round(ppv.gross*PPV_PROMOTER),k:'PPV revenue'});
  } else if(ppv&&(myF.starPower||0)>=(opp.starPower||0)){
    L.push({l:`PPV upside — A-side bonus on ${money(ppv.gross)} gross · your ${pct(cut)}`,v:Math.round(ppv.gross*PPV_ASIDE*cut),k:`PPV upside (${pct(cut)})`});
  } else if(ppv)L.push({l:`PPV — ${ppv.buys.toLocaleString()} buys (B-side: no PPV share)`,v:0});
  const viewers=tvViewers(tv,fight,ctx,result);
  if(hype>=10)L.push({l:`Fight-week hype ${hype} — audience +${Math.round(hype/2)}%${ppv?`, PPV buys +${Math.round(hype/2.5)}%`:''}${fight.venue?`, gate +${Math.round(hype/3)}%`:''}`,v:0});
  if(ppvCal&&tv.blockPPV)L.push({l:`No pay-per-view — streamed to ${tv.label} subscribers`,v:0});
  if(tv.fee)L.push({l:tv.kind==='deal'?`Broadcast rights — ${tv.label}${fight.billing?' · undercard slot':''}${tv.tentpole?' · tentpole event (2× fee)':''}${!tv.counts&&!fight.billing?' · below deal standard (half fee)':''}`:`Broadcast rights — spot sale to ${tv.label}`,v:tv.fee,k:`TV rights: ${tv.label}`});
  if(tv.kind==='deal'&&!fight.billing&&viewers>=S.tv.deal.target)L.push({l:`Ratings bonus — ${fmtV(viewers)} viewers beat the ${fmtV(S.tv.deal.target)} target`,v:S.tv.deal.ratingsBonus,k:'TV ratings bonus'});
  if(fight.tvReq&&tv.kind==='deal'&&tv.net.id===fight.tvReq.net)L.push({l:`Network request bonus — ${tv.label} got the fight it asked for`,v:fight.tvReq.bonus,k:'TV request bonus'});
  if(fight.coPromo)L.push({l:'Co-promotion — your half of the event revenue',v:Math.round(fight.purse*.3),k:'Co-promotion share'});
  if(fight.showdown&&fight.stake&&!result.draw)L.push({l:`Side bet with Cyrus Vane`,v:win?fight.stake:-fight.stake,k:'Showdown side bet'});
  {const iv=sstInvLine(L);if(iv)L.push(iv);}
  return fight._settle={lines:L,total:L.reduce((t,x)=>t+x.v,0),ppv,win,ctx,tv,viewers};
}

// ── Rematch clauses
function makeRematchOffer(me,them,forced){
  const d=me.dIdx;const fw=Math.max(S.week+10,me.coolUntil+4,them.coolUntil+4);
  const purse=Math.round(calcPurse(Math.min(me.rank,them.rank),d,true)*(forced?1.2:1.15));
  S.offers=S.offers.filter(o=>o.fighter!==me);
  S.offers.push({fighter:me,opp:them,purse,desc:forced?`IMMEDIATE REMATCH — ${them.name} exercises his rematch clause`:`REMATCH CLAUSE — run it back for the ${DIVS[d].name} title`,
    wl:0,eligible:true,isTitle:true,fw,cw:fw-S.week,exp:S.week+(forced?4:3),counter:false,isRematch:true,forced:!!forced});
  if(forced){log(`🔁 ${them.name} triggers his rematch clause — ${me.name} must face him again (or buy him out).`,'red');toast(`🔁 Rematch clause exercised — ${me.name} vs ${them.name}`,'r',6000);}
  else{log(`🔁 Your rematch clause is live — ${me.name} can run it back with ${them.name} for the belt.`,'blue');toast(`🔁 Rematch clause available for ${me.name}`,'b',5000);}
}

// ── Fight night: fights must be settled before the week moves on
function dueFights(){return S.card.filter(f=>f.isMine&&f.fightWeek!=null&&f.fightWeek<=S.week);}
function removeFromCard(f){const i=S.card.indexOf(f);if(i>=0)S.card.splice(i,1);[f.fa,f.fb].forEach(x=>{if(x){x.fwEdge=0;x.drained=false;}});}
let fnResults=[];
function openFightNight(){
  dueFights().forEach(f=>{if(!(f.fw&&f.fw.done))finishFightWeek(f);});
  // Fighters who are suspended or injured are withdrawn
  dueFights().forEach(f=>{
    const me=f.fa.myFighter?f.fa:f.fb,opp0=me===f.fa?f.fb:f.fa;
    if(me.coolUntil>S.week||(me.drugBan||0)>S.week||(opp0.drugBan||0)>S.week||(opp0.medSusp||0)>S.week){
      removeFromCard(f);f.fa.bookedOnCard=f.fb.bookedOnCard=false;
      if(f.orderId){const o=S.orders.find(x=>x.id===f.orderId);if(o){const b=S.belts[o.d][o.oi];if(b&&o.type==='mandatory')b.nextMand=S.week+4;cancelOrder(o);}}
      log(`❌ ${me.name} withdraws from the ${f.fa.name} vs ${f.fb.name} fight — not medically cleared.`,'red');
      fnResults.push(`❌ ${me.name} withdrawn — not medically cleared`);tvLetDown();
    }
  });
  dueFights().forEach(f=>runHouseBouts(f));
  const due=dueFights().sort((x,y)=>billOrder(x)-billOrder(y)),body=document.getElementById('fn-body');
  let html=fnResults.length?`<div class="fn-results">${fnResults.map(r=>`<div>${r}</div>`).join('')}</div>`:'';
  if(!due.length){
    html+=`<div class="snote">All of tonight's fights are settled. Advance when you're ready.</div><button class="btn g" id="fn-done" style="width:100%;padding:9px;font-size:calc(15px * var(--fs,1))">CONTINUE</button>`;
    body.innerHTML=html;fnResults=[];
    document.getElementById('fn-done').onclick=()=>{document.getElementById('fn-bg').classList.remove('on');renderAll();};
    document.getElementById('fn-bg').classList.add('on');return;
  }
  html+=`<div class="snote">Your fighters are on tonight. Watch it live and work the corner — or let your trainer handle it and get the result.</div>`;
  html+=due.map((f,i)=>{
    const bill=fightBill(f);
    return `<div class="fn-fight">
      <div style="flex:1"><div style="font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;font-size:calc(13px * var(--fs,1));letter-spacing:1px;color:var(--gold)">${bill.label||DIVS[f.fa.dIdx].name.toUpperCase()}</div>
        <div style="font-weight:700;font-size:calc(15px * var(--fs,1))">${f.fa.name} <span class="hs-rec">${recTxt(f.fa)}</span> <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">vs</span> ${f.fb.name} <span class="hs-rec">${recTxt(f.fb)}</span></div>
        <div style="margin-top:3px">${fightChips(f,bill)}</div></div>
      <div style="display:flex;flex-direction:column;gap:5px"><button class="btn p" data-fnw="${i}">▶ WATCH LIVE</button><button class="btn" data-fns="${i}">⏩ SIM RESULT</button></div>
    </div>`;}).join('');
  body.innerHTML=html;
  body.querySelectorAll('[data-fnw]').forEach(b=>b.onclick=()=>{
    const f=due[+b.dataset.fnw];document.getElementById('fn-bg').classList.remove('on');
    runHUD(f.fa,f.fb,f,res=>{processFight(f,res);removeFromCard(f);renderAll();});
  });
  body.querySelectorAll('[data-fns]').forEach(b=>b.onclick=()=>{
    const f=due[+b.dataset.fns];const me=f.fa.myFighter?f.fa:f.fb;
    const res=simulate(f.fa,f.fb,f);const st=settleFight(f,res);
    processFight(f,res);removeFromCard(f);
    fnResults.push(res.draw?`🤝 ${res.fa.name} and ${res.fb.name} — ${res.method}${cardsTxt(res)} · ${st.total>=0?'+':''}${money(st.total)}`:`${res.winner===me?'✅':'❌'} ${res.winner.name} def. ${res.loser.name} — ${res.method}${cardsTxt(res)}${res.koRnd?' Rd '+res.koRnd:''} · ${st.total>=0?'+':''}${money(st.total)}${st.ppv?` · ${st.ppv.buys.toLocaleString()} PPV buys`:''}${st.viewers?` · 📺 ${fmtV(st.viewers)} viewers`:''}`);
    openFightNight();
  });
  document.getElementById('fn-bg').classList.add('on');
}

// ── Purse bid screen
function openPurseBid(o){
  const A=fById(o.aId),B=fById(o.bId),side=orderPlayerSide(o);if(!side)return;
  const me=side==='a'?A:B,share=side==='a'?o.split[0]:o.split[1];
  const min=bidMinimum(o),maxAff=Math.floor(S.cash*4/1000)*1000;
  const max=Math.max(min,Math.min(Math.round(o.purseTotal*3/1000)*1000,maxAff));
  const canBid=maxAff>=min;
  const v=bestVenue(),g=crowdGate(v,hometown(me),A,B);
  const ctx=titleContext(A,B,{titleType:o.type});const sc=ppvScore(A,B,ctx);
  const gate=Math.round(g.rev*(me.trait?.gateBonus||1)*starGateMulti(me));
  const ppvShare=sc>=PPV_MIN?Math.round(ppvBuys(sc)*PPV_PRICE*PPV_PROMOTER):0;
  document.getElementById('bid-hdr').textContent=`🔨 PURSE BID — ${ORGS[o.oi]} ${DIVS[o.d].name} ${ORDER_LABEL[o.type]}`;
  const body=document.getElementById('bid-body');
  body.innerHTML=`
    <div style="font-weight:700;font-size:calc(15px * var(--fs,1));margin-bottom:2px">${A.name} <span style="color:var(--dim);font-size:calc(13px * var(--fs,1))">vs</span> ${B.name}</div>
    <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-bottom:10px">Sealed bids. Highest bid wins the right to promote — and pays the whole purse. Split ${Math.round(o.split[0]*100)}/${Math.round(o.split[1]*100)} (${me.name}: ${Math.round(share*100)}%). Minimum bid ${money(min)} · market value ${money(o.purseTotal)}.</div>
    <div class="bid-proj">
      <div class="ptitle" style="margin-bottom:4px">IF YOU WIN THE BID</div>
      <div class="pf-row"><span class="pf-lbl">Gate — ${g.att.toLocaleString()} fans at ${v.name}</span><span class="pf-val" style="color:var(--green)">+${money(gate)}</span></div>
      <div class="pf-row"><span class="pf-lbl">Venue rent</span><span class="pf-val" style="color:var(--red)">-${money(v.rent)}</span></div>
      <div class="pf-row"><span class="pf-lbl">${sc>=PPV_MIN?`PPV — est. ${ppvBuys(sc).toLocaleString()} buys (promoter net)`:'PPV — not big enough for pay-per-view yet'}</span><span class="pf-val" style="color:var(--green)">${ppvShare?'+'+money(ppvShare):'—'}</span></div>
      <div class="pf-row"><span class="pf-lbl">Your bid (whole purse) + 3% sanctioning fee</span><span class="pf-val" style="color:var(--red)" id="bid-cost"></span></div>
      <div class="pf-row"><span class="pf-lbl">Your ${pct(cutOf(me))} of ${me.name}'s share</span><span class="pf-val" style="color:var(--green)" id="bid-comm"></span></div>
      <div class="pf-row" style="border-top:1px solid var(--border);margin-top:4px;padding-top:4px"><span class="pf-lbl"><b>Projected result — win / loss</b></span><span class="pf-val" id="bid-net"></span></div>
    </div>
    ${canBid?`<div style="margin:12px 0 4px;display:flex;justify-content:space-between;font-size:calc(13.5px * var(--fs,1))"><span>Your sealed bid</span><b style="font-family:'Share Tech Mono',monospace;color:var(--gold);font-size:calc(16px * var(--fs,1))" id="bid-amt"></b></div>
      <input type="range" class="wage-sl" id="bid-sl" min="${min}" max="${max}" step="1000" value="${min}"/>
      <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:10px">You must be able to lodge a 25% deposit — max bid ${money(max)}.</div>`
      :`<div class="snote" style="border-left-color:var(--red);margin-top:10px">You can't cover the 25% deposit on the minimum bid (${money(min)}). You can still let the rivals bid.</div>`}
    <div style="display:flex;gap:8px" id="bid-btns">
      ${canBid?'<button class="btn g" id="bid-go" style="flex:1;padding:9px;font-size:calc(15px * var(--fs,1))">🔨 SUBMIT SEALED BID</button>':''}
      <button class="btn" id="bid-pass" style="flex:1;padding:9px">DON'T BID — OPEN THE ENVELOPES</button>
    </div>
    <div id="bid-reveal"></div>`;
  const upd=()=>{
    const x=+document.getElementById('bid-sl').value,comm=Math.round(x*share*cutOf(me)),cost=x+Math.round(x*SANCTION_FEE);
    const base=gate-v.rent+ppvShare-cost;
    document.getElementById('bid-amt').textContent=money(x);
    document.getElementById('bid-cost').textContent='-'+money(cost);
    document.getElementById('bid-comm').textContent='+'+money(comm);
    const w=base+comm,l=base+comm-Math.round(x*share*.1);
    document.getElementById('bid-net').innerHTML=`<span style="color:${w>=0?'var(--green)':'var(--red)'}">${w>=0?'+':''}${money(w)}</span> / <span style="color:${l>=0?'var(--green)':'var(--red)'}">${l>=0?'+':''}${money(l)}</span>`;
  };
  if(canBid){document.getElementById('bid-sl').oninput=upd;upd();}
  const go=amt=>{
    const res=runPurseBid(o,amt);applyBidResult(o,res);
    document.getElementById('bid-btns').remove();document.getElementById('bid-sl')?.setAttribute('disabled','');
    const rv=document.getElementById('bid-reveal');rv.innerHTML='<div class="ptitle" style="margin:12px 0 6px">OPENING THE ENVELOPES…</div>';
    res.order.forEach((bd,i)=>setTimeout(()=>{
      const r=document.createElement('div');r.className='bid-row'+(bd.me?' me':'');
      r.innerHTML=`<span>✉ ${bd.name}</span><b>${money(bd.amt)}</b>`;rv.appendChild(r);
    },500*(i+1)));
    setTimeout(()=>{
      rv.querySelectorAll('.bid-row').forEach(r=>{if(r.querySelector('b').textContent===money(res.w.amt)&&r.textContent.includes(res.w.name))r.classList.add('win');});
      const out=document.createElement('div');out.style.cssText='margin-top:10px';
      out.innerHTML=`<div class="snote" style="border-left-color:${res.w.me?'var(--green)':'var(--blue)'}">${res.w.me?`<b style="color:var(--green)">YOU WIN THE PURSE BID.</b> Syndicate HQ promotes this fight at ${v.name}. You pay ${money(res.w.amt)} on fight night.`:`<b>${res.w.name}</b> wins with ${money(res.w.amt)}. ${me.name}'s share: ${money(res.w.amt*share)}.`}</div>
        <button class="btn g" id="bid-close" style="width:100%;padding:8px">DONE</button>`;
      rv.appendChild(out);
      document.getElementById('bid-close').onclick=()=>{document.getElementById('bid-bg').classList.remove('on');chkGoals();renderAll();};
    },500*(res.order.length+1)+300);
  };
  document.getElementById('bid-go')&&(document.getElementById('bid-go').onclick=()=>go(+document.getElementById('bid-sl').value));
  document.getElementById('bid-pass').onclick=()=>go(null);
  document.getElementById('bid-bg').classList.add('on');
}

// ── Orders panel (Offers tab) and player decisions
function orderCardsHTML(){
  const mine=S.orders.filter(o=>o.status==='negotiating'&&orderPlayerSide(o));
  if(!mine.length)return '';
  return `<div class="ptitle" style="margin-bottom:6px">📜 SANCTIONING BODY ORDERS</div>`+mine.map(o=>{
    const A=fById(o.aId),B=fById(o.bId),side=orderPlayerSide(o),me=side==='a'?A:B,them=side==='a'?B:A;
    const share=side==='a'?o.split[0]:o.split[1],b=S.belts[o.d][o.oi];
    const champMine=o.type==='mandatory'&&side==='a';
    const fee=Math.round(o.purseTotal*.2/500)*500;
    const role=o.type==='mandatory'?(champMine?'Your champion must defend against the mandatory challenger.':`${me.name} is the mandatory challenger — a guaranteed title shot.`)
      :o.type==='vacant'?'The belt is vacant — the winner is champion.':`The full champion is sidelined — the winner becomes interim champion and his mandatory.`;
    return `<div class="offer order-card">
      <div class="of-icon">📜</div>
      <div class="of-text">
        <strong>${ORGS[o.oi]} ${ORDER_LABEL[o.type]} ORDERED — ${DIVS[o.d].name}</strong><br/>
        ${nb(me.nat)} ${me.name} <span style="color:var(--dim)">vs</span> ${nb(them.nat)} ${them.name}${o.type==='mandatory'?` <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">(champion: ${A.name})</span>`:''}<br/>
        <span style="color:var(--dim)">${role}</span><br/>
        Market purse ${money(o.purseTotal)} · split ${Math.round(o.split[0]*100)}/${Math.round(o.split[1]*100)} · <b style="color:var(--green)">${me.name}: ${money(o.purseTotal*share)}</b> (your ${pct(cutOf(me))}: ${money(o.purseTotal*share*cutOf(me))})<br/>
        ${o.champClause?`<span style="color:var(--blue)">⚖ Champion's terms include an immediate rematch clause.</span><br/>`:''}
        ${o.stepAsideOffer?`<span style="color:var(--orange)">💼 ${A.name}'s team offers ${money(o.stepAsideOffer)} for ${me.name} to step aside.</span><br/>`:''}
        <span class="of-warn">⏳ Deal by Week ${o.negUntil} — after that it goes to a purse bid automatically.</span>
      </div>
      <div class="of-acts" style="min-width:150px">
        <button class="btn g" data-oact="sign" data-oid="${o.id}">SIGN AT MARKET</button>
        ${isBoxer()?'':`<button class="btn o" data-oact="bid" data-oid="${o.id}">🔨 PURSE BID</button>`}
        ${champMine&&!(b&&b.stepAsides>=2)?`<button class="btn b" data-oact="stepaside" data-oid="${o.id}">PAY STEP-ASIDE ${money(fee)}</button>`:''}
        ${o.stepAsideOffer?`<button class="btn b" data-oact="takestep" data-oid="${o.id}">TAKE STEP-ASIDE ${money(o.stepAsideOffer)}</button>`:''}
        ${champMine?`<button class="btn r" data-oact="vacate" data-oid="${o.id}">VACATE BELT</button>`:''}
        ${o.type!=='mandatory'?`<button class="btn r" data-oact="withdraw" data-oid="${o.id}">WITHDRAW</button>`:''}
      </div>
    </div>`;}).join('')+'<div style="height:8px"></div>';
}
function orderAction(o,act){
  const A=fById(o.aId),B=fById(o.bId),side=orderPlayerSide(o),me=side==='a'?A:B;
  const b=S.belts[o.d][o.oi],org=ORGS[o.oi];
  if(act==='sign'){scheduleOrderFight(o,{total:o.purseTotal,promoter:'Negotiated deal'});adjM(me,6);toast(`✓ ${org} fight signed — ${A.name} vs ${B.name}`,'g',4000);}
  else if(act==='bid'){openPurseBid(o);return;}
  else if(act==='stepaside'){
    const fee=Math.round(o.purseTotal*.2/500)*500;
    if(S.cash<fee){toast(`Need ${money(fee)} to pay the step-aside fee.`,'r');return;}
    ledger(`Step-aside fee to ${B.name}`,-fee);if(b){b.nextMand=S.week+16;b.stepAsides=(b.stepAsides||0)+1;}
    cancelOrder(o);log(`💼 ${A.name} pays ${B.name} ${money(fee)} to step aside — ${org} mandatory pushed back 16 weeks.`,'blue');
    toast(`💼 Step-aside paid — mandatory delayed to ~Week ${S.week+16}`,'b',4000);
  }
  else if(act==='takestep'){
    const cut=Math.round(o.stepAsideOffer*cutOf(me));ledger(`Step-aside money — ${me.name} (${pct(cutOf(me))})`,cut);
    if(b)b.nextMand=S.week+12;me.elimFor={d:o.d,oi:o.oi,week:S.week};
    cancelOrder(o);log(`💼 ${me.name} takes ${money(o.stepAsideOffer)} to step aside — stays first in line for the ${org} title.`,'blue');
  }
  else if(act==='vacate'){
    if(!confirm(`Vacate ${me.name}'s ${org} ${DIVS[o.d].name} title?`))return;
    cancelOrder(o);stripBelt(o.d,o.oi,'vacated');gainRep(-4);adjM(me,-8);
  }
  else if(act==='withdraw'){
    me.vacatedWeek=S.week;adjM(me,-5);
    const repl=orgPick(o.d,o.oi,new Set([A.id,B.id,...(b?[b.hId]:[])]));
    if(repl){if(side==='a')o.aId=repl.id;else o.bId=repl.id;o.negUntil=S.week+2;}else cancelOrder(o);
    log(`${me.name} withdraws from the ${org} ${ORDER_LABEL[o.type].toLowerCase()} fight.`,'');
  }
  chkGoals();renderAll();
}
function orderLine(f){
  const o=activeOrderFor(f.id);if(!o)return '';
  const other=fById(o.aId===f.id?o.bId:o.aId);
  return `<div style="margin-top:4px;font-size:calc(13px * var(--fs,1));color:var(--gold)">📜 ${ORGS[o.oi]} ${ORDER_LABEL[o.type]} vs ${other?other.name:'?'} — ${o.status==='negotiating'?`deal by Wk ${o.negUntil}`:`Wk ${o.fightWeek}`}</div>`;
}


