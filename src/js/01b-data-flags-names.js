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

