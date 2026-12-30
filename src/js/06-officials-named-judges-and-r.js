// ═══════════════════════════════════════════════
// OFFICIALS — named judges and referees with habits, nationalities and reputations
// ═══════════════════════════════════════════════
// Names to suit each commission's country
const OFF_NAMES={
  anglo:[['Harold','Doreen','Ray','Lucille','Gordon','Evelyn','Burt','Nina','Stan','Agnes','Clive','Dale','Marv','Glenda','Vic','Benny','Phil','Carol','Howard','Maureen'],['Pike','Walsh','Kellerman','Boyd','Asher','Marsh','Calloway','Wexler','Hargreaves','Pemberton','Lockhart','Hollis','Mercer','Brennan','Fitzgerald','Sorensen','Tate','Whitlock','Redding','Coyle']],
  irish:[['Dermot','Siobhan','Seamus','Aoife','Ciaran'],['Fitzgerald','Brennan','Doyle','Gallagher','Keane']],
  latin:[['Arturo','Ignacio','Pilar','Lourdes','Graciela','Rosa','Marco','Tomas','Rafael','Elena'],['Quiroga','Salgado','Ibañez','Cardenas','Navarro','Ocampo','Esposito','Rinaldi','Ferro','Testa','Barrera','Villalobos']],
  jp:[['Kenji','Mariko','Hiroshi','Yoko'],['Tanaka','Yamada','Sato','Fujimoto']],
  slav:[['Yuri','Olga','Dmitri','Irina','Bakhyt'],['Volkov','Sokolov','Kowalczyk','Bondarenko','Abenov']],
  west_af:[['Femi','Ama','Kwesi','Ngozi'],['Adeyemi','Mensah','Achebe','Okoye','Boateng']],
  de:[['Klaus','Heike','Jürgen'],['Brandt','Vogel','Hartmann']],
  fr:[['Pierre','Camille','Lionel'],['Moreau','Duval','Delacroix']],
  th:[['Somchai','Anong'],['Rattanakorn','Srisuk']],
  ph:[['Benny','Marites','Rodel'],['Ocampo','Dizon','Villanueva']],
  jm:[['Winston','Hyacinth','Desmond'],['Campbell','Brown','Thompson']],
};
const OFF_REGION={US:'anglo',UK:'anglo',AU:'anglo',IE:'irish',MX:'latin',PR:'latin',AR:'latin',CO:'latin',DR:'latin',JP:'jp',RU:'slav',UA:'slav',KZ:'slav',NG:'west_af',GH:'west_af',DE:'de',FR:'fr',TH:'th',PH:'ph',JM:'jm'};
// Boxing commissions are not spread evenly: the US, UK and Mexico supply most officials
const OFF_NATS={US:9,UK:6,MX:5,PR:1,JP:2,PH:2,DE:1,FR:1,IE:1,AU:2,RU:1,UA:1,KZ:1,AR:1,CO:1,DR:1,NG:1,GH:1,TH:1,JM:1};
function genOfficials(){
  const used=new Set(),nm=c=>{const P=OFF_NAMES[OFF_REGION[c]||'anglo'];let n,g=0;do{n=pick(P[0])+' '+pick(P[1]);}while(used.has(n)&&g++<50);used.add(n);return n;};
  const natPool=[];Object.entries(OFF_NATS).forEach(([c,w])=>{for(let i=0;i<w;i++)natPool.push(c);});
  const J=[],R=[];let id=1;
  for(let i=0;i<44;i++){const r=Math.random();
    const jn=pick(natPool);J.push({id:id++,role:'J',name:nm(jn),nat:jn,crowd:+(Math.random()<.2?.16+Math.random()*.1:.02+Math.random()*.1).toFixed(3),
      style:r<.25?'power':r<.5?'clean':'even',noise:+(Math.random()<.15?1.3+Math.random()*.3:.8+Math.random()*.35).toFixed(2),contro:0,cards:0,banUntil:0});}
  for(let i=0;i<16;i++){const rn_=pick(natPool);R.push({id:id++,role:'R',name:nm(rn_),nat:rn_,quick:+(Math.random()<.2?1.3+Math.random()*.3:Math.random()<.25?.6+Math.random()*.15:.85+Math.random()*.3).toFixed(2),contro:0,cards:0,banUntil:0});}
  return{judges:J,refs:R};
}
function offPool(){if(!S.officials||!S.officials.judges)S.officials=genOfficials();return S.officials;}
const offById=id=>{const P=offPool();return P.judges.find(x=>x.id===id)||P.refs.find(x=>x.id===id)||null;};
const offByName=n=>{const P=offPool();return P.judges.find(x=>x.name===n)||P.refs.find(x=>x.name===n)||null;};
function judgeTags(j){
  const t=[];
  if(j.crowd>=.15)t.push(['Hometown-friendly','ct-away']);else if(j.crowd<=.05)t.push(['Ignores the crowd','ct-home']);
  if(j.style==='power')t.push(['Rewards aggression','ct-neu']);else if(j.style==='clean')t.push(['Rewards clean boxing','ct-neu']);
  if(j.noise>=1.25)t.push(['Erratic','ct-away']);else if(j.noise<=.9)t.push(['Consistent','ct-home']);
  if(j.contro>=3)t.push(['Infamous','ct-away']);
  return t;
}
function refTags(r){const t=[];const st=refStrict(r);if(st>=1.2)t.push(['Strict on fouls','ct-away']);else if(st<=.8)t.push(['Lenient on fouls','ct-neu']);if(r.quick>=1.25)t.push(['Quick to stop','ct-away']);else if(r.quick<=.8)t.push(['Lets them fight','ct-neu']);else t.push(['By the book','ct-home']);if(r.contro>=2)t.push(['Controversial','ct-away']);return t;}
const tagHTML=t=>t.map(([l,c])=>`<span class="ct ${c}">${l}</span>`).join(' ');
const natOfLoc=loc=>loc?loc.code:'US';

// Who works the fight. Local commissions use local officials; sanctioning bodies send neutrals for titles.
function pickOfficials(fa,fb,loc,opts={}){
  const P=offPool(),host=natOfLoc(loc),natA=fa.nat.code==='CU'?'US':fa.nat.code,natB=fb.nat.code==='CU'?'US':fb.nat.code;
  const ok=x=>(x.banUntil||0)<=S.week&&!(opts.skip||[]).includes(x.id);
  const neutral=x=>x.nat!==natA&&x.nat!==natB&&x.nat!==fa.nat.code&&x.nat!==fb.nat.code;
  const take=(arr,n,chosen)=>{const out=[];const a=arr.filter(x=>!chosen.includes(x));while(out.length<n&&a.length){out.push(a.splice(Math.floor(Math.random()*a.length),1)[0]);}return out;};
  const J=P.judges.filter(ok),R=P.refs.filter(ok);
  let js=[];
  if(opts.neutral){js=take(J.filter(neutral).sort((x,y)=>x.crowd-y.crowd).slice(0,14),3,js);}
  else if(opts.title){js=take(J.filter(x=>x.nat===host),1,js);js=js.concat(take(J.filter(neutral),3-js.length,js));}
  else{js=take(J.filter(x=>x.nat===host),2,js);}
  js=js.concat(take(J,3-js.length,js));
  const rPool=opts.neutral||opts.title?R.filter(neutral):R.filter(x=>x.nat===host);
  const ref=take(rPool.length?rPool:R,1,[])[0];
  return{j:js.map(x=>x.id),r:ref?ref.id:null};
}
function fightOfficials(fight){
  if(!fight.off){const L=fightLoc(fight);fight.off=pickOfficials(fight.fa,fight.fb,L,{neutral:!!fight.neutralOff,title:!!fight.isTitle});}
  return fight.off;
}
// Turn the officials into in-ring numbers for one fight
function officialsInit(fs,fight){
  const off=fight?fightOfficials(fight):pickOfficials(fs.fa,fs.fb,fs.loc,{});
  const nA=fs.fa.nat.code==='CU'?'US':fs.fa.nat.code,nB=fs.fb.nat.code==='CU'?'US':fs.fb.nat.code;
  const tie=n=>nA===nB?0:n===nA?1:n===nB?-1:0;
  fs.judges=off.j.map(id=>offById(id)).filter(Boolean).map(J=>({id:J.id,name:J.name,
    lean:tie(J.nat)*.1+(fs.lean||0)*J.crowd+(J.grudge===fs.fa.id?-.08:J.grudge===fs.fb.id?.08:0),noise:J.noise,
    wd:J.style==='power'?1.2:J.style==='clean'?.8:1,wl:J.style==='clean'?.2:J.style==='power'?0:.05}));
  const R=off.r?offById(off.r):null;
  if(R){fs.ref={id:R.id,name:R.name};fs.refQ={a:R.quick*(R.nat===nA?.75:1),b:R.quick*(R.nat===nB?.75:1)};}
  return fs;
}

// Scorecard footer: who scored what
function officialsSC(res){
  if(!res.judges||!res.judges.some(j=>offByName(j.name)))return '';
  const row=(lab,o,extra)=>o?`<div class="off-sc"><b>${lab}</b> ${flag(o.nat)} ${o.name}${extra?` <span class="off-score">${extra}</span>`:''}</div>`:'';
  return `<div class="off-scs">${res.judges.map((j,i)=>row('J.'+'ABC'[i],offByName(j.name),`${Math.max(j.tA,j.tB)}–${Math.min(j.tA,j.tB)} ${j.tA>j.tB?surname(res.fa):j.tB>j.tA?surname(res.fb):'even'}`)).join('')}${res.ref?row('REF',offByName(res.ref)):''}</div>`;
}

// Pre-fight panel, with one objection per fight
const objectCost=f=>2000+Math.round((f.purse||0)*.02/500)*500;
function offPF(fight,fa,fb){
  if(!fight)return '';
  const off=fightOfficials(fight),me=fa.myFighter?fa:fb.myFighter?fb:null;
  const myN=me?(me.nat.code==='CU'?'US':me.nat.code):null,opN=me?((me===fa?fb:fa).nat.code==='CU'?'US':(me===fa?fb:fa).nat.code):null;
  const rows=off.j.map((id,i)=>{const J=offById(id);if(!J)return '';
    const vs=me&&J.nat===opN&&myN!==opN?' <span class="ct ct-away">His countryman</span>':me&&J.nat===myN&&myN!==opN?' <span class="ct ct-home">Your countryman</span>':'';
    const btn=me&&fight.isMine&&!fight.objected?` <button class="btn r off-obj" data-obj="${i}">OBJECT</button>`:'';
    return `<div class="off-row"><span>${flag(J.nat)} <b>${J.name}</b>${vs} ${tagHTML(judgeTags(J))}${J.contro?` <span class="off-c">${J.contro} disputed card${J.contro>1?'s':''}</span>`:''}</span>${btn}</div>`;}).join('');
  const R=off.r?offById(off.r):null;
  return `<div class="pf-sec"><div class="pf-sec-title">OFFICIALS${fight.neutralOff?' — NEUTRAL, AS AGREED':''}</div>${rows}
    ${R?`<div class="off-row"><span>${flag(R.nat)} <b>${R.name}</b> <span class="off-role">referee</span> ${tagHTML(refTags(R))}</span></div>`:''}
    ${me&&fight.isMine&&!fight.objected?`<div class="pf-row"><span class="pf-lbl" style="color:var(--dim)">One objection per fight: ${money(objectCost(fight))}. The commission decides.</span></div>`:fight.objected?`<div class="pf-row"><span class="pf-lbl" style="color:var(--dim)">${fight.objected}</span></div>`:''}</div>`;
}
function objectJudge(fight,i){
  const off=fightOfficials(fight),J=offById(off.j[i]);if(!J||fight.objected)return false;
  const c=objectCost(fight);if(S.cash<c){toast(`An objection costs ${money(c)}.`,'r');return false;}
  ledger(`Objection to Judge ${J.name}`,-c);
  const me=fight.fa.myFighter?fight.fa:fight.fb,opp=me===fight.fa?fight.fb:fight.fa;
  const strong=J.nat===(opp.nat.code==='CU'?'US':opp.nat.code)||J.contro>=2||J.crowd>=.15;
  if(Math.random()<(strong?.7:.35)){
    const rep=pickOfficials(fight.fa,fight.fb,fightLoc(fight),{neutral:true,skip:off.j}).j[0];
    off.j[i]=rep;const N=offById(rep);
    fight.objected=`Objection upheld — ${J.name} replaced by ${N?N.name:'a neutral judge'}.`;
    log(`⚖ Objection upheld: Judge ${J.name} is off ${me.name} vs ${opp.name}. ${N?N.name+' ('+natName(N.nat)+')':'A neutral judge'} steps in.`,'blue');
  } else {
    fight.objected=`Objection rejected — ${J.name} stays on.`;
    log(`⚖ The commission rejects your objection to Judge ${J.name}. That judge will be at ringside — and knows you tried.`,'red');
    J.grudge=me.id;
  }
  return true;
}

// Reputations: disputed cards follow a judge around
function blameJudge(res,loserSide){
  const w=res.winner===res.fa?'a':'b';
  const worst=(res.judges||[]).map(j=>({j,m:w==='a'?j.tA-j.tB:j.tB-j.tA})).sort((x,y)=>y.m-x.m)[0];
  const J=worst&&offByName(worst.j.name);if(!J)return null;
  J.contro=(J.contro||0)+1;
  return J;
}
function standDown(J,wks){if(J){J.banUntil=S.week+wks;}}

// Officials tab
function renderOfficials(el){
  document.getElementById('bcast-txt').textContent=`OFFICIALS — ${wkTxt(S.week).toUpperCase()}`;
  const P=offPool();
  const jRows=P.judges.slice().sort((a,b)=>(b.contro||0)-(a.contro||0)||a.name.localeCompare(b.name)).map(j=>`<tr><td>${flag(j.nat)} <b>${j.name}</b></td><td>${natName(j.nat)}</td><td>${tagHTML(judgeTags(j))}</td><td class="num">${j.contro||0}</td><td>${(j.banUntil||0)>S.week?`<span class="ct ct-away">Stood down to ${wkShort(j.banUntil)}</span>`:'<span style="color:var(--dim)">Active</span>'}</td></tr>`).join('');
  const rRows=P.refs.map(r=>`<tr><td>${flag(r.nat)} <b>${r.name}</b></td><td>${natName(r.nat)}</td><td>${tagHTML(refTags(r))}</td><td class="num">${r.contro||0}</td><td>${(r.banUntil||0)>S.week?`<span class="ct ct-away">Stood down</span>`:'<span style="color:var(--dim)">Active</span>'}</td></tr>`).join('');
  el.innerHTML=`<div class="snote">Three judges and a referee work every fight. Local commissions use local officials; the sanctioning bodies send at least two neutral judges to title fights. Away from home you can ask for neutral officials when you sign, and before the first bell you get one objection per fight.</div>
    <div class="ptitle off-h">JUDGES</div><div class="off-wrap"><table class="srt mk-table off-t"><thead><tr><th>Judge</th><th>Country</th><th>Known for</th><th class="num">Disputed cards</th><th>Status</th></tr></thead><tbody>${jRows}</tbody></table></div>
    <div class="ptitle off-h">REFEREES</div><div class="off-wrap"><table class="srt mk-table off-t"><thead><tr><th>Referee</th><th>Country</th><th>Known for</th><th class="num">Controversies</th><th>Status</th></tr></thead><tbody>${rRows}</tbody></table></div>${commTableHTML()}`;
}

// Offers: ask for neutral officials when you're the away fighter
function offerOffHTML(o,i){
  if(o.forced)return '';
  if(o.isTitle)return `<span class="of-off">⚖ Title fight — the sanctioning body sends neutral judges</span><br/>`;
  const c=crowdTag(o.fighter,o.opp,offerLoc(o));
  if(!['AWAY','UNFRIENDLY'].includes(c.tag))return '';
  return `<label class="of-off" style="cursor:pointer"><input type="checkbox" data-nof="${i}" ${o.neutralOff?'checked':''} style="vertical-align:middle"/> ⚖ Demand neutral officials — no judges from his country (purse −5%)</label><br/>`;
}

// ═══════════════════════════════════════════════
// COMMISSIONS & LICENSING — whoever runs boxing where the fight is held sets the rules
// strict: 0 lax · 1 standard · 2 strict. susp: weeks out after a KO. ref/doc: stoppage tendencies. tax: share of the gate.
// ═══════════════════════════════════════════════
const COMMISSIONS={
  NV:{name:'Nevada commission',strict:2,susp:9,tax:.06,ref:1.05,doc:1.1,note:'The fight capital. Thorough medicals, experienced officials.'},
  NY:{name:'New York commission',strict:2,susp:9,tax:.05,ref:1.15,doc:1.3,note:'The toughest in America — quick stoppages and demanding medicals.'},
  CA:{name:'California commission',strict:2,susp:9,tax:.05,ref:1.1,doc:1.2,note:'Strict on medicals, especially for older fighters.'},
  NJ:{name:'New Jersey commission',strict:1,susp:6,tax:.04,ref:1,doc:1,note:'Atlantic City\'s regulator. Fair and steady.'},
  TX:{name:'Texas commission',strict:1,susp:6,tax:.04,ref:.95,doc:.95,note:'Lets fighters fight.'},
  PA:{name:'Pennsylvania commission',strict:1,susp:6,tax:.04,ref:1,doc:1,note:'Old-school fight town, standard rules.'},
  FL:{name:'Florida commission',strict:1,susp:6,tax:.04,ref:1,doc:1,note:'Miami\'s regulator. Standard rules.'},
  UK:{name:'British Boxing Board',strict:2,susp:9,tax:.04,ref:1.15,doc:1.2,note:'Annual brain scans and referees who step in early.'},
  JP:{name:'Japan Boxing Commission',strict:2,susp:13,tax:.03,ref:1.15,doc:1.4,note:'Famously strict — a retina injury has ended careers here.'},
  DE:{name:'German federation',strict:2,susp:9,tax:.04,ref:1.1,doc:1.2,note:'Strict medicals, cautious referees.'},
  AU:{name:'Australian commission',strict:1,susp:6,tax:.04,ref:1,doc:1,note:'Standard rules, state by state.'},
  IE:{name:'Irish board',strict:1,susp:6,tax:.03,ref:1,doc:1,note:'Standard rules.'},
  FR:{name:'French federation',strict:1,susp:6,tax:.03,ref:1.05,doc:1.1,note:'Standard rules.'},
  RU:{name:'Russian federation',strict:1,susp:6,tax:.03,ref:.95,doc:.95,note:'Standard rules.'},
  UA:{name:'Ukrainian federation',strict:1,susp:6,tax:.03,ref:1,doc:1,note:'Standard rules.'},
  KZ:{name:'Kazakh federation',strict:1,susp:6,tax:.03,ref:1,doc:1,note:'Standard rules.'},
  AR:{name:'Argentine federation',strict:1,susp:6,tax:.03,ref:.95,doc:.95,note:'Standard rules.'},
  PH:{name:'Philippine games board',strict:1,susp:6,tax:.03,ref:.95,doc:.95,note:'Standard rules.'},
  MX:{name:'Mexican commission',strict:0,susp:4,tax:.02,ref:.88,doc:.8,note:'Will license fighters others won\'t — and lets fights go on.'},
  PR:{name:'Puerto Rico commission',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  DR:{name:'Dominican commission',strict:0,susp:4,tax:.02,ref:.9,doc:.8,note:'Relaxed licensing.'},
  CO:{name:'Colombian commission',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  VE:{name:'Venezuelan commission',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  BR:{name:'Brazilian commission',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  NG:{name:'Nigerian board',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  GH:{name:'Ghana commission',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  CM:{name:'Cameroon federation',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  JM:{name:'Jamaica commission',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
  TH:{name:'Thai board',strict:0,susp:4,tax:.02,ref:.9,doc:.85,note:'Relaxed licensing.'},
};
const US_CITY_COMM={'Las Vegas':'NV','New York':'NY','Los Angeles':'CA','Atlantic City':'NJ','Houston':'TX','Philadelphia':'PA','Miami':'FL'};
const LAX_CITIES=[{code:'MX',city:'Tijuana'},{code:'MX',city:'Mexico City'},{code:'PR',city:'San Juan'},{code:'DR',city:'Santo Domingo'},{code:'CO',city:'Barranquilla'}];
const STRICT_LBL=['Lax','Standard','Strict'];
function commOf(loc){
  const id=!loc?'NV':loc.code==='US'?(US_CITY_COMM[loc.city]||'NV'):loc.code;
  return{...(COMMISSIONS[id]||COMMISSIONS.NV),id};
}
const medCost=C=>[2000,3500,6000][C.strict];

// Can this fighter get a licence from the commission running this fight (in week wk)?
function licence(f,loc,wk){
  const C=commOf(loc),s=C.strict,w=wk||S.week;
  const no=(why,fix)=>({ok:false,hard:!fix,why,fix:fix||null,cost:fix?medCost(C):0,C});
  if((f.drugBan||0)>w)return no(`Banned for a failed drug test until ${wkTxt(f.drugBan)}`);
  if((f.medSusp||0)>w)return no(`Medical suspension until ${wkTxt(f.medSusp)}`);
  if(f.scanPending&&s>=1)return no('Suspended until he has a brain scan');
  if(f.strictBan&&s>=1)return no('Failed brain scan — only lax commissions will license him');
  if(f.retinaRisk&&s>=1)return no('Fails the eye exam — untreated retina');
  if(f.eyeHist&&s>=2)return no('Retina history — this commission won\'t license him');
  if(((f.licFail||{})[C.id]||0)>w)return no(`Failed this commission's medical — can't reapply until ${wkTxt(f.licFail[C.id])}`);
  if(f.age>=45&&s>=1)return no('Too old for this commission (45+)');
  const need=(f.age>=40&&s>=2)||(f.age>=42&&s>=1)||((f.koStreak||0)>=3&&s>=1);
  if(need&&!(((f.lic||{})[C.id]||0)>w))return no(f.age>=40?'Over-40 medical required':'Extra medical after repeated knockouts','medical');
  return{ok:true,C};
}
function takeMedical(f,loc){
  const C=commOf(loc),c=medCost(C);
  if(S.cash<c){toast(`The medical costs ${money(c)}.`,'r');return false;}
  ledger(`${C.name} medical — ${f.name}`,-c);
  const p=Math.max(.3,.9-Math.max(0,f.age-39)*.06-(f.koStreak||0)*.08-(f.wear||0)/400);
  if(Math.random()<p){f.lic=f.lic||{};f.lic[C.id]=S.week+52;log(`🩺 ${f.name} passes the ${C.name} medical — licensed for a year.`,'blue');return true;}
  f.licFail=f.licFail||{};f.licFail[C.id]=S.week+26;log(`🩺 ${f.name} fails the ${C.name} medical. He can't reapply for six months.`,'red');return true;
}
// A city where he can fight, for when the planned venue won't have him
function laxLoc(f,wk){const ok=LAX_CITIES.filter(l=>licence(f,l,wk).ok);return ok.length?{...pick(ok)}:null;}
function relocate(o){
  const L=laxLoc(o.fighter,o.fw);if(!L){toast(`No commission will license ${o.fighter.name} right now.`,'r');return false;}
  o.loc=L;o.purse=Math.round(o.purse*.9/100)*100;o.relocated=true;o.awayPrem=false;
  log(`📍 ${o.fighter.name} vs ${o.opp.name} moves to ${L.city}, where the ${commOf(L).name} will license him. Purse cut to ${money(o.purse)}.`,'blue');
  return true;
}

// Offers
function offerLicHTML(o,i){
  if(!o.fighter.myFighter)return '';
  const L=offerLoc(o),r=licence(o.fighter,L,o.fw);
  if(r.ok)return `<span class="of-lic">🩺 ${r.C.name} · ${STRICT_LBL[r.C.strict]}</span><br/>`;
  return `<span class="of-lic bad">⛔ ${r.C.name} won't license ${o.fighter.name}: ${r.why}
    ${r.fix?` <button class="btn b" data-med="${i}" style="font-size:calc(12px * var(--fs,1));padding:2px 8px">MEDICAL ${money(r.cost)}</button>`:''}
    <button class="btn o" data-reloc="${i}" style="font-size:calc(12px * var(--fs,1));padding:2px 8px">MOVE THE FIGHT (−10%)</button></span><br/>`;
}
function offerLicensed(o){return licence(o.fighter,offerLoc(o),o.fw).ok;}

// In the ring: the local commission's referees and doctors
function commInit(fs){
  const C=commOf(fs.loc);fs.comm=C.id;fs.docQ=C.doc;
  if(fs.refQ){fs.refQ.a*=C.ref;fs.refQ.b*=C.ref;}else fs.refQ={a:C.ref,b:C.ref};
  return fs;
}

// After the fight: suspensions and scans
function commAfter(fight,res){
  const L=res.loc||fightLoc(fight),C=commOf(L),w=res.winner,l=res.loser;
  w.koStreak=0;
  if(res.method!=='KO'&&res.method!=='TKO')return;
  l.koStreak=(l.koStreak||0)+1;
  const wk=C.susp+(res.method==='KO'?2:0);
  l.medSusp=Math.max(l.medSusp||0,S.week+wk);l.coolUntil=Math.max(l.coolUntil||0,l.medSusp);
  if(!l.myFighter)return;
  log(`🩺 ${C.name}: ${wk}-week medical suspension for ${l.name}. Every commission honours it.`,'red');
  if(l.koStreak>=2&&C.strict>=1&&!l.scanPending){
    l.scanPending=true;
    log(`🩺 Two knockouts in a row — ${l.name} is suspended indefinitely until he has a brain scan.`,'red');
  }
}
const scanCost=()=>4000;
function takeScan(f){
  const c=scanCost();if(S.cash<c){toast(`The scan costs ${money(c)}.`,'r');return;}
  ledger(`Brain scan — ${f.name}`,-c);f.scanPending=false;
  if(Math.random()<.85){log(`🩺 ${f.name}'s scan is clear. He's licensed again.`,'blue');}
  else{f.strictBan=true;log(`🩺 ${f.name}'s scan shows an abnormality. The major commissions won't license him again — only the lax ones will.`,'red');}
}
function commInbox(items){
  S.myF.filter(f=>f.scanPending).forEach(f=>items.push({type:'urg',icon:'🩺',title:`${f.name.toUpperCase()} NEEDS A BRAIN SCAN`,
    desc:`After two knockouts in a row, standard and strict commissions won't license him until he's scanned. Lax commissions will still let him fight.`,
    btns:[{l:`🩺 PAY FOR THE SCAN ${money(scanCost())}`,c:'g',fn:()=>takeScan(f)},{l:'RETIRE HIM',c:'r',fn:()=>{retireMine(f);chkGoals();}}]}));
}

// Display helpers
function licLine(f){
  if(!f.myFighter)return '';
  const t=[];
  if((f.medSusp||0)>S.week)t.push(`<span style="color:var(--red)">🩺 Suspended to ${wkShort(f.medSusp)}</span>`);
  if(f.scanPending)t.push('<span style="color:var(--red)">🩺 Brain scan needed</span>');
  if(f.strictBan)t.push('<span style="color:var(--red)">🩺 Lax commissions only</span>');
  else if(f.retinaRisk)t.push('<span style="color:var(--red)">🩺 Fails eye exams — lax commissions only</span>');
  else if(f.eyeHist)t.push('<span style="color:var(--orange)">🩺 Retina history — no strict commissions</span>');
  if((f.drugBan||0)>S.week)t.unshift(`<span style="color:var(--red)">🧪 Banned to ${wkShort(f.drugBan)}</span>`);
  if(f.dirty&&dopePolicy()==='lax')t.push('<span style="color:var(--orange)">💉 Using — and you know it</span>');
  if(!t.length)t.push('<span style="color:var(--green)">🩺 Licensed</span>');
  return ' | '+t.join(' · ');
}
function commPF(fight){
  if(!fight)return '';
  const C=commOf(fightLoc(fight));
  const refT=C.ref>=1.1?'Referees stop fights early':C.ref<=.92?'Referees let fights go on':'Referees by the book';
  const docT=C.doc>=1.2?'ringside doctors are cautious with cuts':C.doc<=.85?'doctors rarely stop for cuts':'standard cut rules';
  return `<div class="pf-sec"><div class="pf-sec-title">COMMISSION</div>
    <div class="pf-row"><span class="pf-lbl"><b>${C.name}</b></span><span class="pf-val">${STRICT_LBL[C.strict]}</span></div>
    <div class="pf-row"><span class="pf-lbl" style="color:var(--dim)">${refT}; ${docT}. ${C.susp}-week suspension after a stoppage loss.</span></div></div>`;
}
function commTableHTML(){
  const rows=Object.entries(COMMISSIONS).map(([id,C])=>{const where=id.length===2&&!['NV','NY','CA','NJ','TX','PA','FL'].includes(id)?`${flag(id)} ${natName(id)}`:`${flag('US')} ${Object.keys(US_CITY_COMM).find(k=>US_CITY_COMM[k]===id)}`;
    return `<tr><td><b>${C.name}</b></td><td>${where}</td><td><span class="ct ${['ct-home','ct-neu','ct-away'][C.strict]}">${STRICT_LBL[C.strict]}</span></td><td class="num">${C.susp} wks</td><td class="num">${Math.round(C.tax*100)}%</td><td>${C.note}</td></tr>`;}).join('');
  return `<div class="ptitle off-h">COMMISSIONS</div><div class="snote">The commission where the fight is held licenses the fighters and sets the rules. Strict commissions refuse fighters with eye damage or a failed brain scan, and want extra medicals for fighters over 40. Lax ones will license almost anyone. Medical suspensions are honoured everywhere.</div>
    <div class="off-wrap"><table class="srt mk-table off-t comm-t"><thead><tr><th>Commission</th><th>Where</th><th>Licensing</th><th class="num">KO suspension</th><th class="num">Gate tax</th><th>Known for</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

// ═══════════════════════════════════════════════
// DRUG TESTING — your gym's policy, fight-night samples, enhanced testing, and the fallout
// ═══════════════════════════════════════════════
const DOPE_POL={
  clean:{name:'Year-round testing',icon:'🧪',cost:60,desc:'$60 per fighter a week. Your fighters stay clean, and the programme catches anyone who slips before a commission does. You can demand enhanced testing in negotiations, and the clean image earns +1 reputation every quarter.'},
  standard:{name:'Commission tests only',icon:'📋',cost:0,desc:'Free. Fight-night tests are easy to beat, and now and then a fighter cheats behind your back. You find out when he\'s caught.'},
  lax:{name:'Look the other way',icon:'🙈',cost:0,desc:'Free. Your fighters get an edge in the ring, and many will take it. When one is caught: the win is overturned, belts are stripped, the purse is withheld, sponsors walk, and the commission investigates your gym.'},
};
const dopePolicy=()=>(S.dope&&S.dope.policy)||'standard';
function isDirty(f){if(f.dirty===undefined)f.dirty=!f.myFighter&&Math.random()<.05;return !!f.dirty;}
const banned=f=>(f.drugBan||0)>S.week;

// In the ring: a fighter using gets a little more of everything
function dopeInit(fs){
  ['a','b'].forEach(k=>{const s=fs.sides[k];if(isDirty(s.f)){s.morale*=1.05;s.sta+=5;s.maxSta+=5;}});
  return fs;
}

// Fight night: samples go to the lab; results come back in a week or two
function dopeAfter(fight,res){
  const L=res.loc||fightLoc(fight),C=commOf(L),p=fight.vada?.75:[.12,.25,.35][C.strict];
  const d=fight.fa.dIdx;
  [fight.fa,fight.fb].forEach(f=>{
    if(!isDirty(f)||Math.random()>=p)return;
    const o=f===fight.fa?fight.fb:fight.fa;
    S.dopeQ=S.dopeQ||[];
    S.dopeQ.push({fid:f.id,oid:o.id,won:res.winner===f&&!res.draw,week:S.week,due:S.week+1+rnd(2),d,title:!!fight.isTitle,
      oHeld:beltsIn(o,d).map(b=>b.org),purse:fight.purse||0,mine:!!f.myFighter,city:L.city,comm:C.name,vada:!!fight.vada});
  });
}
function overturn(w,l){
  {const hk=(w.hist||[]).find(x=>x.r==='W'&&x.opp===l.name);if(hk&&isKO(hk.method))w.kos=Math.max(0,koOf(w)-1);}
  w.wins=Math.max(0,w.wins-1);koOf(w);l.losses=Math.max(0,l.losses-1);
  const hw=(w.hist||[]).find(x=>x.r==='W'&&x.opp===l.name);if(hw){hw.r='NC';hw.method='No Contest';}
  const hl=(l.hist||[]).find(x=>x.r==='L'&&x.opp===w.name);if(hl){hl.r='NC';hl.method='No Contest';}
  if(w.myFighter)S.totalWins=Math.max(0,(S.totalWins||0)-1);
}
function banFighter(f,why){
  f.priorPos=(f.priorPos||0)+1;
  const wks=f.priorPos>2?104:f.priorPos>1?52:26;
  f.drugBan=S.week+wks;f.coolUntil=Math.max(f.coolUntil||0,f.drugBan);f.dirty=false;
  pullFromFights(f,'banned for a failed drug test');
  if(f.myFighter)banDecision(f);
  boostStar(f,-12);
  return wks;
}
function gymFallout(f,big){
  const lax=dopePolicy()==='lax';
  gainRep(lax?-10:big?-6:-3);adjM(f,-10);
  const walk=(S.sponsors||[]).filter(()=>Math.random()<(lax?.5:big?.3:.1));
  if(walk.length){S.sponsors=S.sponsors.filter(s=>!walk.includes(s));recalcSp();log(`💼 ${walk.map(s=>s.name).join(', ')} ${walk.length>1?'pull their sponsorships':'pulls its sponsorship'} from the gym.`,'red');}
  if(lax){const fine=15000;ledger('Commission investigation — fine',-fine);log(`⚖ The commission opens an investigation into your gym and fines you ${money(fine)}. Everyone knows how you run things now.`,'red');}
}
function resolvePositive(q){
  const f=fById(q.fid),o=fById(q.oid);if(!f)return;
  const wks=banFighter(f);
  if(q.mine){
    log(`🧪 POSITIVE TEST: ${f.name}'s sample from ${q.city} came back positive for a banned substance. Banned for ${banLbl(wks)}.`,'red');
    toast(`🧪 ${f.name} has failed a drug test`,'r',6000);cstat('dope');
    if(q.purse){const c=Math.round(q.purse*cutOf(f));ledger(`Purse withheld — ${f.name}`,-c);}
    gymFallout(f,true);
  } else log(`🧪 ${f.name} fails his drug test from ${q.city}${o&&o.myFighter?` against ${o.name}`:''} and is banned for ${banLbl(wks)}.`,o&&o.myFighter?'blue':'world');
  if(q.won&&o){
    overturn(f,o);
    log(`⚖ The ${q.comm} changes ${f.name}'s win over ${o.name} to a No Contest.`,o.myFighter?'blue':f.myFighter?'red':'world');
    if(o.myFighter){adjM(o,6);boostStar(o,3);}
    for(let oi=0;oi<4;oi++){const b=S.belts[q.d]&&S.belts[q.d][oi];
      if(!b||b.hId!==f.id||(b.wonWeek||0)<q.week)continue;
      if(q.oHeld.includes(b.org)&&o.dIdx===q.d){b.hId=o.id;b.hName=o.name;b.wonWeek=S.week;log(`🏆 The ${b.org} reinstates ${o.name} as ${DIVS[q.d].name} champion.`,o.myFighter?'blue':'world');}
      else stripBelt(q.d,oi,'stripped after a failed drug test');}
    checkUndisputed(q.d);
  }
}

// Pre-fight: enhanced testing through camp catches most cheats before the bell
function prefightTests(){
  S.card.filter(c=>c.isMine&&c.vada&&!c.vadaDone&&c.fightWeek-S.week<=2).slice().forEach(c=>{
    c.vadaDone=true;
    const me=c.fa.myFighter?c.fa:c.fb,opp=me===c.fa?c.fb:c.fa;
    for(const f of [opp,me]){
      if(!isDirty(f)||Math.random()>=.75)continue;
      removeFromCard(c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;
      const wks=banFighter(f);
      if(f===opp){const comp=Math.round(c.purse*.25*cutOf(me));if(comp)ledger(`Compensation — ${opp.name} failed testing`,comp);
        log(`🧪 ${opp.name} fails enhanced testing before the fight and is banned for ${banLbl(wks)}. The fight is off. You get ${money(comp)} compensation.`,'blue');adjM(me,-3);}
      else{log(`🧪 ${me.name} fails enhanced testing before the fight. The fight is off and he's banned for ${banLbl(wks)}.`,'red');gymFallout(me,false);}
      break;
    }
  });
}

function dopeTick(){
  S.dope=S.dope||{policy:'standard',since:S.week,repWk:S.week};
  const pol=dopePolicy();if(pol==='lax')cstat('laxWks');
  // the programme bill, and the reputation that comes with it
  if(pol==='clean'){cstat('cleanWks');const c=DOPE_POL.clean.cost*S.myF.length;if(c)ledger('Year-round testing programme',-c);
    if(S.week-(S.dope.repWk||0)>=13){S.dope.repWk=S.week;gainRep(1);}}
  // fighters decide for themselves how far to go
  S.myF.forEach(f=>{
    if(banned(f))return;
    if(!f.dirty){const p=pol==='clean'?0:pol==='lax'?.003:(f.age>=32?.0008:.0003);if(Math.random()<p)f.dirty=true;}
    else if(pol==='clean'&&Math.random()<.1){const wks=banFighter(f);log(`🧪 The testing programme catches ${f.name} out of competition. Banned for ${banLbl(wks)} — but the system worked, and the press says so.`,'red');gainRep(-2);}
  });
  prefightTests();
  // lab results come back
  (S.dopeQ||[]).filter(q=>S.week>=q.due).forEach(q=>{S.dopeQ=S.dopeQ.filter(x=>x!==q);resolvePositive(q);});
  // the wider sport: random out-of-competition busts
  if(Math.random()<.04){const d=rnd(DIVS.length),f=(S.rankings[d]||[]).slice(0,15).find(x=>!x.myFighter&&!x.bookedOnCard&&!banned(x)&&isDirty(x));
    if(f){const wks=banFighter(f);log(`🧪 #${f.rank} ${DIVS[d].abbr} ${f.name} fails an out-of-competition test — banned for ${banLbl(wks)}.`,'world');
      for(let oi=0;oi<4;oi++){const b=S.belts[d][oi];if(b&&b.hId===f.id)stripBelt(d,oi,'stripped after a failed drug test');}}}
}

// Offers: demand enhanced testing (only if your own gym is in a programme)
function offerDopeHTML(o,i){
  if(o.forced||!o.fighter.myFighter)return '';
  if(o.vadaAsk===undefined){o.vadaAsk=o.opp.rank<=15&&Math.random()<.2;if(o.vadaAsk)o.vada=true;}
  if(o.vada)return `<span class="of-dope">🧪 Enhanced testing for both camps${o.vadaAsk?' — his camp insisted':''}</span><br/>`;
  if(dopePolicy()!=='clean')return '';
  return `<label class="of-dope" style="cursor:pointer"><input type="checkbox" data-vada="${i}" style="vertical-align:middle"/> 🧪 Demand enhanced testing for both camps through training camp</label><br/>`;
}
function demandTesting(o){
  if(isDirty(o.opp)&&Math.random()<.6){S.offers=S.offers.filter(x=>x!==o);log(`🧪 ${o.opp.name}'s team won't agree to enhanced testing. The offer is withdrawn — make of that what you will.`,'purple');toast(`${o.opp.name}'s team walked away from testing`,'o',4000);return;}
  o.vada=true;log(`🧪 ${o.opp.name}'s camp agrees to enhanced testing for ${o.fighter.name} vs ${o.opp.name}.`,'blue');
}

// Staff tab panel
function dopePanelHTML(){
  const pol=dopePolicy();
  return `<div class="ptitle" style="margin-top:18px">ANTI-DOPING POLICY</div>
    <div class="snote">Every commission tests on fight night. How much further you go is up to you.</div>
    <div class="dope-opts">${Object.entries(DOPE_POL).map(([k,p])=>`<div class="dope-o${k===pol?' on':''}"><div class="dope-h">${p.icon} ${p.name}</div><div class="dope-d">${p.desc}</div>${k===pol?'<span class="ct ct-home">CURRENT POLICY</span>':`<button class="btn ${k==='lax'?'r':k==='clean'?'g':'b'}" data-dope="${k}" style="font-size:calc(13px * var(--fs,1));padding:4px 10px">ADOPT</button>`}</div>`).join('')}</div>`;
}
function bindDope(el){
  el.querySelectorAll('[data-dope]').forEach(b=>b.onclick=()=>{
    S.dope=S.dope||{};S.dope.policy=b.dataset.dope;S.dope.since=S.week;S.dope.repWk=S.week;
    log(`${DOPE_POL[b.dataset.dope].icon} New gym policy: ${DOPE_POL[b.dataset.dope].name}.`,b.dataset.dope==='lax'?'red':'blue');
    renderStaff(el);});
}

// ═══════════════════════════════════════════════
// WEIGHT CUTTING — walk-around weights, the cut, rehydration and the scales
// ═══════════════════════════════════════════════
const DIV_LB=[null,200,175,168,160,154,147,140,135,105,147,135,126,118]; // heavyweight has no limit
const divLimit=d=>DIV_LB[d];
function walkLb(f){
  if(f.walkLb===undefined){
    const lim=divLimit(f.dIdx);
    if(!lim)f.walkLb=Math.round((212+Math.random()*40)*2)/2;
    else{const r=Math.random(),c=r<.7?.06+Math.random()*.04:r<.9?.10+Math.random()*.03:.13+Math.random()*.03;f.walkLb=Math.round(lim*(1+c)*2)/2;}
  }
  return f.walkLb;
}
// The cut needed for a division, as a % of the limit (negative = he'd be small there)
function cutPct(f,d){d=d===undefined?f.dIdx:d;const lim=divLimit(d);if(!lim)return 0;return Math.round((walkLb(f)-lim)/lim*1000)/10;}
function cutLbl(p){return p<0?['Undersized','ct-away']:p<6?['Easy cut','ct-home']:p<10?['Normal cut','ct-neu']:p<13?['Big cut','ct-away']:['Brutal cut','ct-away'];}
function weightTag(f){const p=cutPct(f);if(!divLimit(f.dIdx))return `walks ${walkLb(f)} lbs`;return `walks ${walkLb(f)} · cuts ${Math.max(0,p)}%`;}
function divCutTxt(f,d){const lim=divLimit(d);if(!lim)return `No limit — he'd be giving away size at ${walkLb(f)} lbs`;const p=cutPct(f,d),[l]=cutLbl(p);return p<0?`${lim} lbs — no cut, but he'd be ${Math.abs(p)}% under the limit against bigger men`:p>=20?`${lim} lbs — a ${p}% cut. Not happening.`:`${lim} lbs — a ${p}% cut (${l.toLowerCase()})`;}
// Rehydration clause: IBF title fights always have one; otherwise it's negotiated
function rehydOn(fight){if(!fight)return false;if(fight.rehyd)return true;const ctx=fight.fa&&fight.fb?titleContext(fight.fa,fight.fb,fight):null;return !!(ctx&&ctx.title&&((ctx.orgs||[]).includes('IBF')||(fight.orgIdx!=null&&ORGS[fight.orgIdx]==='IBF')));}

// In the ring: a sensible cut means a bigger man on fight night; a brutal one drains him
function weightInit(fs,fight){
  const clause=rehydOn(fight);
  ['a','b'].forEach(k=>{
    const s=fs.sides[k],f=s.f,p=cutPct(f);
    if(!divLimit(f.dIdx))return;
    if(p<0){s.camp*=Math.max(.92,1+p*.006);s.chinBonus-=Math.min(6,-p*.6);return;}           // fighting above his natural weight
    let bonus=Math.min(.05,Math.max(0,p-5)*.008),drain=Math.max(0,p-10)*.012,chin=Math.max(0,p-11)*1.4;
    if(clause&&p>9){bonus=Math.min(bonus,.01);drain*=1.5;chin*=1.3;}
    s.camp*=1+bonus;s.sta*=1-drain;s.maxSta*=1-drain;s.chinBonus-=chin;
    if(fight&&(fight.missA&&k==='a'||fight.missB&&k==='b'))s.camp*=1.03;              // came in heavy — and bigger for it
  });
  return fs;
}

// The scales
function cutMissAdd(f){return Math.max(0,cutPct(f)-9)*.015;}
function oppWeightMiss(fight,myF){
  if(fight.oppMissRolled)return;fight.oppMissRolled=true;
  const opp=fight.fa===myF?fight.fb:fight.fa;
  if(!divLimit(opp.dIdx))return;
  if(Math.random()>=.03+cutMissAdd(opp))return;
  const over=(Math.random()*2+.3).toFixed(1),fine=Math.round(fight.purse*.2/100)*100,share=Math.round(fine*cutOf(myF));
  fight.oppMiss=true;if(opp===fight.fa)fight.missA=true;else fight.missB=true;
  if(share)ledger(`Weight fine — ${opp.name} came in heavy`,share);
  adjM(myF,4);
  log(`⚖ ${opp.name} misses weight by ${over} lbs. 20% of his purse goes to ${myF.name}${share?` — your share ${money(share)}`:''}.`,'blue');
  toast(`⚖ ${opp.name} missed weight by ${over} lbs`,'g',5000);
  const d=myF.dIdx,oppB=beltsIn(opp,d);
  if(oppB.length){
    if(fight.orderId){S.orders=S.orders.filter(x=>x.id!==fight.orderId);fight.orderId=null;}
    const ois=oppB.map(b=>ORGS.indexOf(b.org));ois.forEach(oi=>stripBelt(d,oi,'stripped at the scale'));
    fight.vacantOn={ois,eligible:myF.id};
    log(`⛔ ${opp.name} is stripped at the weigh-in — only ${myF.name} can win the belt.`,'blue');
  } else if(titleContext(fight.fa,fight.fb,fight).title&&!fight.titleBlockedFor)fight.titleBlockedFor=opp.id;
}
function weighText(me,fight){
  const opp=me===fight.fa?fight.fb:fight.fa,lim=divLimit(me.dIdx);
  if(!lim)return `Heavyweights have no limit — ${me.name} walks in at ${walkLb(me)} lbs, ${opp.name} at ${walkLb(opp)}.`;
  const pm=cutPct(me),po=cutPct(opp),[lm]=cutLbl(pm),[lo]=cutLbl(po);
  return `${me.name} walks around at ${walkLb(me)} lbs and has to make ${lim} — ${pm<0?'no cut at all':`a ${pm}% cut (${lm.toLowerCase()})`}. ${opp.name} is cutting ${Math.max(0,po)}% (${lo.toLowerCase()}).${rehydOn(fight)?' A rehydration clause is in force: no more than 10 lbs back by fight morning.':''}`;
}

// Offers: see both cuts, and insist on a rehydration clause against a big cutter
function offerWeightHTML(o,i){
  if(!divLimit(o.fighter.dIdx))return '';
  const pm=cutPct(o.fighter),po=cutPct(o.opp),[lm,cm]=cutLbl(pm),[lo,co]=cutLbl(po);
  let h=`<span class="of-wt">⚖ ${surname(o.fighter)}: <span class="ct ${cm}">${lm} ${Math.max(0,pm)}%</span> · ${surname(o.opp)}: <span class="ct ${co}">${lo} ${Math.max(0,po)}%</span></span><br/>`;
  if(po>=10&&!o.forced&&!o.isTitle)h+=`<label class="of-wt" style="cursor:pointer"><input type="checkbox" data-rehyd="${i}" ${o.rehyd?'checked':''} style="vertical-align:middle"/> Insist on a rehydration clause — no more than 10 lbs back by fight morning (purse −5%)</label><br/>`;
  return h;
}

// After the fight and week to week
function weightAfter(fight,res){
  [fight.fa,fight.fb].forEach(f=>{if(f.myFighter&&cutPct(f)>=13)f.wear=Math.min(100,(f.wear||0)+2);});
}
function weightTick(){
  S.myF.forEach(f=>{
    if(f.age>=26&&Math.random()<lifeWeightGain(f)/40)f.walkLb=Math.round((walkLb(f)+.5+Math.random())*2)/2;   // fighters fill out as they age
    const p=cutPct(f);
    if(p>=14&&!f.bookedOnCard&&S.week>=(f.wtNag||0)){f.wtNag=S.week+16;log(`⚖ ${f.name} now walks around at ${walkLb(f)} lbs — a ${p}% cut to make ${divLimit(f.dIdx)}. It's time to think about moving up.`,'purple');}
  });
}

