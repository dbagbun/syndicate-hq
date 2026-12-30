// ═══════════════════════════════════════════════
// AWARDS NIGHT, THE RECORD BOOK AND THE HALL OF FAME
// More year-end awards (Prospect, Women's Fighter, Comeback, Gym/Promoter of the Year)
// and an awards night to watch; a world record book kept week by week; and a
// Hall of Fame that votes every year on the retired greats of the whole sport.
// State: S.awards (+ cb, ko, gym), S.awNight {yr, wk}, S.recs {key: holder}, S.hof {pool, ind}
// fighters: f.bestRank (when ≤30), f.champWks, f.maxDef
// ═══════════════════════════════════════════════
const AW_CATS=[['foty','🥊 Fight of the Year'],['koty','💥 Knockout of the Year'],['upset','😱 Upset of the Year'],['cb','🔁 Comeback of the Year'],
  ['pros','🌱 Prospect of the Year'],['wfoy','👑 Women\'s Fighter of the Year'],['gym','🏢 Gym of the Year'],['foy','🏆 Fighter of the Year']];
const awGymLabel=()=>isPromo()?'🏢 Promotion of the Year':'🏢 Gym of the Year';
const awMyName=()=>isPromo()?prState().name:((S.career&&S.career.gym)||'Syndicate HQ');
// every fight: comebacks (a win over a top-15 man after being stopped) and the gym table
function awardCandExtra(res,fight){
  if(!res||!res.winner||!res.loser||res.draw)return;
  const A=awardsState(),w=res.winner,l=res.loser,title=!!(fight&&fight.isTitle)||holdsBeltIn(w,w.dIdx);
  A.ko=A.ko||{};A.cb=A.cb||[];A.gym=A.gym||{};
  const k0=A.ko[w.id];
  if(k0!=null&&k0<S.week&&S.week-k0<=78&&((l.rank||99)<=15||title)){
    A.cb.push({wk:S.week,w:w.id,l:l.id,wn:w.name,ln:l.name,method:res.method,rnd:res.koRnd||12,mine:!!(w.myFighter||l.myFighter),score:Math.round((100-Math.min(99,l.rank||99))/4+(title?15:0)+(isKO(res.method)?5:0))});
    A.cb.sort((a,b)=>b.score-a.score);A.cb.length=Math.min(A.cb.length,5);delete A.ko[w.id];}
  if(/KO/.test(res.method||'')&&((l.rank||99)<=40||l.myFighter))A.ko[l.id]=S.week;   // only men who could plausibly come back to beat a top-15 fighter
  if(!isBoxer()){const key=w.myFighter?'__me':w.stable;if(key)A.gym[key]=(A.gym[key]||0)+((l.rank||99)<=10?2:1)+(title?2:0);}
}
// the extra categories, decided just before the year's race is reset
function awardsExtra(A,out){
  const nm=arr=>arr.slice(0,3).map(c=>c.wn?`${c.wn} vs ${c.ln}`:c.name);
  out.nom={foty:nm(A.foty),koty:nm(A.koty),upset:nm(A.upset),cb:nm(A.cb||[])};
  const W=Object.entries(A.wins).map(([id,v])=>({f:fById(+id),v})).filter(x=>x.f).sort((a,b)=>b.v-a.v);
  out.nom.foy=W.slice(0,3).map(x=>x.f.name);
  const pick1=(k,arr,label,star)=>{out.nom[k]=arr.slice(0,3).map(x=>x.f.name);const x=arr[0];if(!x)return;
    out[k]={id:x.f.id,name:x.f.name,mine:!!x.f.myFighter};
    log(`🏆 ${label} ${seasonYear(out.yr)}: ${x.f.name}.`,x.f.myFighter?'blue':'world');if(x.f.myFighter){boostStar(x.f,star);gainRep(1);}};
  pick1('pros',W.filter(x=>x.f.age<=24),'Prospect of the Year',5);
  pick1('wfoy',W.filter(x=>isW(x.f.dIdx)),'Women\'s Fighter of the Year',6);
  const cb=(A.cb||[])[0];
  if(cb){out.cb=cb;log(`🏆 Comeback of the Year ${seasonYear(out.yr)}: ${cb.wn} — back from a stoppage to beat ${cb.ln}.`,cb.mine?'blue':'world');
    const f=fById(cb.w);if(f&&f.myFighter){boostStar(f,5);adjM(f,8);}}
  const G=Object.entries(A.gym||{}).sort((a,b)=>b[1]-a[1]);
  out.nom.gym=G.slice(0,3).map(([k])=>k==='__me'?awMyName():k);
  if(G[0]){const mine=G[0][0]==='__me';out.gym={name:mine?awMyName():G[0][0],mine,pts:G[0][1],promo:isPromo()};
    log(`🏆 ${isPromo()?'Promotion':'Gym'} of the Year ${seasonYear(out.yr)}: ${out.gym.name}.`,mine?'hot':'world');
    if(mine){if(isPromo())prState().legit=Math.min(100,prState().legit+2);else gainRep(3);milestone('🏢',`${out.gym.name}: ${isPromo()?'Promotion':'Gym'} of the Year ${seasonYear(out.yr)}`);}}
  Object.keys(A.ko||{}).forEach(id=>{if(S.week-A.ko[id]>78)delete A.ko[id];});
  A.cb=[];A.gym={};
  S.awNight={yr:out.yr,wk:S.week};
}
function awMineCount(h){return AW_CATS.filter(([k])=>h[k]&&h[k].mine).length;}

// ── Awards night: one envelope at a time
let awIdx=0;
function openAwards(yr){
  const A=awardsState(),h=(A.hist||[]).find(x=>x.yr===yr);if(!h)return;
  const cats=AW_CATS.filter(([k])=>h[k]);awIdx=0;
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent=`THE ${seasonYear(yr)} AWARDS`;
  const show=()=>{
    if(awIdx>=cats.length){const n=awMineCount(h);
      body.innerHTML=`<div class="aw-env"><div class="aw-cat">That's a wrap</div><div class="aw-win">${n?`${n} award${n>1?'s':''} for your ${isBoxer()?'career':isPromo()?'promotion':'gym'}`:'Nothing for you this year'}</div><p class="doc-dim">${n?'The trophies go in the cabinet.':'There\'s always next year.'}</p><button class="btn g" id="aw-close" style="width:100%;margin-top:10px">CLOSE</button></div>`;
      document.getElementById('aw-close').onclick=()=>bg.classList.remove('on');return;}
    const [k,label]=cats[awIdx],c=h[k],win=c.wn?`${c.wn}${c.ln?` vs ${c.ln}`:''}`:c.name,nom=((h.nom||{})[k]||[]);
    const lab=k==='gym'?(c.promo?'🏢 Promotion of the Year':'🏢 Gym of the Year'):label;
    body.innerHTML=`<div class="aw-env"><div class="aw-step">${awIdx+1} / ${cats.length}</div><div class="aw-cat">${lab}</div>
      ${nom.length>1?`<div class="aw-nom">The nominees: ${nom.map(n=>`<span>${n}</span>`).join(' · ')}</div>`:''}
      <div class="aw-and">…and the winner is</div><div class="aw-win${c.mine?' mine':''}">${win}</div>
      ${c.method?`<div class="doc-dim">${c.method}${/KO/.test(c.method)?' in round '+c.rnd:''}${c.wk?` · ${wkTxt(c.wk)}`:''}</div>`:''}
      ${c.mine?'<div class="aw-yours">🎉 That\'s one of yours!</div>':''}
      <button class="btn g" id="aw-next" style="width:100%;margin-top:12px">${awIdx<cats.length-1?'NEXT ENVELOPE ▶':'FINISH'}</button></div>`;
    if(c.mine)try{SFX.roar(.8);}catch(e){}
    document.getElementById('aw-next').onclick=()=>{awIdx++;show();};
  };
  show();bg.classList.add('on');
  if(S.awNight&&S.awNight.yr===yr)S.awNight.seen=true;
}
function awInbox(items){
  const N=S.awNight;if(!N||N.seen||S.week-N.wk>3)return;
  const h=((S.awards||{}).hist||[]).find(x=>x.yr===N.yr);if(!h)return;const n=awMineCount(h);
  items.push({type:n?'gd':'inf',icon:'🏆',title:`THE ${seasonYear(N.yr)} AWARDS NIGHT`,desc:n?`Your ${isBoxer()?'name is':'people are'} on ${n} of the envelopes. Put on a suit.`:'The sport hands out its year-end awards. Fight, Knockout, Upset, Comeback, Prospect and Fighter of the Year.',
    btns:[{l:'🏆 WATCH THE AWARDS',c:'g',fn:()=>openAwards(N.yr)}]});
}

// ── Weekly: careers measured, records kept
const REC_DEFS=[
  ['reign','Longest title reign','wks',1],['defs','Most defences in one reign','',1],['titles','Most world titles won','',1],
  ['young','Youngest world champion','yrs',-1],['old','Oldest world champion','yrs',1],['streak','Longest winning streak','',1],
  ['wins','Most career wins','',1],['kos','Most career knockouts','',1],['unbeaten','Best unbeaten record','wins',1]];
function recTick(evts){
  const R=S.recs=S.recs||{},ready=!!R._ready;
  const hold=new Map();
  S.belts.forEach((div,d)=>(div||[]).forEach(b=>{if(!b||!b.hId)return;const f=fById(b.hId);if(!f)return;
    if(!f.titlesWon)f.titlesWon=1;   // champions of the world as it was when the game began
    f.champWks=(f.champWks||0)+(hold.has(f.id)?0:1);hold.set(f.id,1);f.maxDef=Math.max(f.maxDef||0,b.def||0);
    try2('reign',f,S.week-(b.wonWeek||S.week),d);try2('defs',f,b.def||0,d);try2('old',f,f.age,d);
    if(S.week-(b.wonWeek||-99)<=1)try2('young',f,f.age,d);}));
  S.fighters.forEach(f=>{
    if(f.rank&&f.rank<=30&&(f.bestRank==null||f.rank<f.bestRank))f.bestRank=f.rank;
    if(f.titlesWon)try2('titles',f,f.titlesWon);
    if((f.streak||0)>=10)try2('streak',f,f.streak);
    if(f.wins>=25){try2('wins',f,f.wins);try2('kos',f,koOf(f));}
    if(!f.losses&&f.wins>=12)try2('unbeaten',f,f.wins);
    if((f.tDivs||[]).length>=2)try2('divs',f,f.tDivs.length);
  });
  R._ready=true;
  function try2(k,f,v,d){
    const def=REC_DEFS.find(x=>x[0]===k),cur=R[k],better=!cur||(def[3]>0?v>cur.v:v<cur.v);if(!better)return;
    const newMan=!cur||cur.id!==f.id;
    R[k]={v,id:f.id,name:f.name,nat:f.nat.code,div:DIVS[d!=null?d:f.dIdx].abbr,wk:S.week,mine:!!f.myFighter};
    if(ready&&newMan){log(`📕 RECORD: ${f.name} — ${def[1].toLowerCase()} (${v}${def[2]?' '+def[2]:''})${cur?`, passing ${cur.name}`:''}.`,f.myFighter?'hot':'world');
      if(f.myFighter){S.recMine=(S.recMine||0)+1;milestone('📕',`${f.name} sets a record: ${def[1].toLowerCase()} (${v})`);if(evts)evts.push(`📕 ${f.name} sets a record`);}}
  }
}

// ── The Hall of Fame: retired greats of the whole sport, voted on every year
function hofState(){if(!S.hof){S.hof={pool:[],ind:[]};hofSeed();}return S.hof;}
// the greats from before your time, so the Hall is never empty
function hofSeed(){
  const H=S.hof,men=DIVS.map((x,i)=>i).filter(d=>!isW(d)),wom=DIVS.map((x,i)=>i).filter(d=>isW(d));
  for(let i=0;i<6;i++){const fem=i===5,d=pick(fem?wom:men),n=pick(NAT_POOL),w=34+rnd(18),l=rnd(5),t=2+rnd(3);
    H.ind.push({id:-1-i,name:fighterName(n.code,fem),nat:n.code,w,l,d:rnd(3),ko:Math.round(w*(.45+Math.random()*.35)),t,def:4+rnd(10),cw:150+rnd(250),br:1,div:DIVS[d].abbr,fem,ret:-999,mine:false,yrs:0,yr:0,pct:80+rnd(20),past:true});}
  H.ind.sort((a,b)=>b.pct-a.pct);
}
function hofPoolAdd(f,mine){
  const t=f.titlesWon||0;if(!(t>0||f.wins>=30||(f.bestRank||99)<=3))return;
  const H=hofState();if(H.pool.some(c=>c.id===f.id)||H.ind.some(c=>c.id===f.id))return;
  const c={id:f.id,name:f.name,nat:f.nat.code,w:f.wins,l:f.losses,d:f.draws||0,ko:koOf(f),t,def:f.maxDef||0,cw:f.champWks||0,br:f.bestRank||null,
    div:DIVS[f.dIdx].abbr,fem:isW(f.dIdx),ret:S.week,mine:!!mine,yrs:0,p4p:!!(f.p4pBest&&f.p4pBest<=3)};
  {const k=Math.max(1,(f.peakRating||f.rating)/Math.max(1,f.rating));c.pk={p:Math.min(99,Math.round(f.power*k)),s:Math.min(99,Math.round(f.speed*k)),c:Math.min(99,Math.round(f.chin*k)),st:f.styleKey,sn:f.stance,pr:f.peakRating||f.rating};}   // at his best, for dream fights
  if(hofScore(c)<32&&!mine)return;   // no hope of 75%: not worth a place on the ballot
  H.pool.push(c);
}
function hofScore(c){return c.t*14+c.w*.8-c.l*.6+c.def*3+c.cw/10+(c.br&&c.br<=3?8:c.br&&c.br<=10?3:0)+(c.p4p?10:0)+(c.w&&c.ko/c.w>=.7?4:0);}
function hofPct(c){return Math.round(Math.max(2,Math.min(99,hofScore(c)*1.35-8+c.yrs*2)));}
function hofVoteYear(){
  const H=hofState(),yr=Math.floor(S.week/52);
  const bal=H.pool.filter(c=>S.week-c.ret>=104).map(c=>({c,p:hofPct(c)})).sort((a,b)=>b.p-a.p);
  const cls=bal.filter(x=>x.p>=75).slice(0,4);
  cls.forEach(({c,p})=>{H.ind.unshift({...c,yr,pct:p});H.pool=H.pool.filter(x=>x!==c);
    log(`🏛 ${c.name} (${c.w}-${c.l}${c.d?'-'+c.d:''}${c.t?`, ${c.t}× world champion`:''}) is voted into the Hall of Fame with ${p}% — class of ${seasonYear(yr)}.`,c.mine?'hot':'world');
    if(c.mine){gainRep(4);milestone('🏛',`${c.name} inducted into the Hall of Fame (${p}%)`);S.hofMine=(S.hofMine||0)+1;}});
  bal.forEach(x=>{if(!cls.includes(x)){x.c.yrs++;x.c.last=x.p;}});
  H.pool=H.pool.filter(c=>c.yrs<6&&!(c.yrs>0&&c.last<10));
  if(H.ind.length>80)H.ind.length=80;
  if(H.pool.length>120)H.pool=H.pool.sort((a,b)=>hofScore(b)-hofScore(a)).slice(0,120);
  if(!cls.length&&bal.length)log(`🏛 The Hall of Fame voters meet — nobody reaches 75% this year. ${bal[0].c.name} came closest (${bal[0].p}%).`,'world');
}

// ── History page sections
function histExtraHTML(){
  const R=S.recs||{},A=awardsState(),H=hofState();
  const recRows=REC_DEFS.filter(([k])=>R[k]&&R[k].v>0).map(([k,label,unit])=>{const r=R[k],f=fById(r.id);
    return `<tr class="${r.mine||(f&&f.myFighter)?'mr':''}"><td>${label}</td><td><b>${r.v}${unit?' '+unit:''}</b></td><td>${flag(r.nat)} ${f?`<a data-pf="${f.id}">${r.name}</a>`:r.name} <span style="color:var(--dim)">${r.div}${f?'':' · retired'}</span></td><td style="white-space:nowrap">${wkShort(r.wk)}</td></tr>`;}).join('');
  const mine=[...S.myF.map(f=>({n:f.name,w:f.wins,t:f.titlesWon||0,e:f.earnings||0,p:f.peakRating||f.rating})),...(S.legends||[]).map(l=>({n:l.name,w:l.w,t:l.titles||0,e:l.earn||0,p:l.peak||0}))];
  const best=(k,lab,fmt)=>{const x=mine.slice().sort((a,b)=>b[k]-a[k])[0];return x&&x[k]?`<div class="kv"><span>${lab}</span><b>${x.n} · ${fmt?fmt(x[k]):x[k]}</b></div>`:'';};
  const yours=isBoxer()?'':`<div class="ptitle" style="margin-top:14px">🏠 ${isPromo()?'YOUR PROMOTION\'S':'YOUR GYM\'S'} BEST</div><div class="kv-row">${best('w','Most wins')}${best('t','Most world titles')}${isPromo()?'':best('e','Highest earnings',money)}${best('p','Highest peak rating')}</div>`;
  const awRows=(A.hist||[]).map(h=>`<tr><td><b>${seasonYear(h.yr)}</b></td>${AW_CATS.map(([k])=>{const c=h[k];return `<td class="${c&&c.mine?'aw-mine':''}">${c?(c.wn||c.name):'—'}</td>`;}).join('')}</tr>`).join('');
  const hof=H.ind.slice(0,30).map(c=>`<tr class="${c.mine?'mr':''}"><td style="white-space:nowrap">${c.past?'Before your time':`Class of ${seasonYear(c.yr)}`}</td><td>${flag(c.nat)} <b>${c.name}</b> <span style="color:var(--dim)">${c.div}</span></td><td>${c.w}-${c.l}${c.d?'-'+c.d:''} (${c.ko} KO)</td><td>${c.t?`${c.t}× champ`:'—'}${c.def?` · ${c.def} def`:''}</td><td>${c.pct}%</td></tr>`).join('');
  const ballot=H.pool.filter(c=>S.week-c.ret>=104).map(c=>({c,p:hofPct(c)})).sort((a,b)=>b.p-a.p).slice(0,5);
  return `<div class="ptitle" style="margin-top:14px">📕 THE RECORD BOOK</div>${recRows?`<table class="rtable rec-table"><thead><tr><th>RECORD</th><th></th><th>HELD BY</th><th>SET</th></tr></thead><tbody>${recRows}</tbody></table>`:'<div class="snote">The record book opens next week.</div>'}
    ${yours}
    <div class="ptitle" style="margin-top:14px">🏆 YEAR-END AWARDS</div>${awRows?`<div class="aw-scroll"><table class="rtable"><thead><tr><th></th>${AW_CATS.map(([k,l])=>`<th>${k==='gym'?awGymLabel():l}</th>`).join('')}</tr></thead><tbody>${awRows}</tbody></table></div>`:'<div class="snote">The first awards are handed out at the end of Year 1.</div>'}
    ${(A.hist||[]).length?`<button class="btn" data-awreplay="${A.hist[0].yr}" style="margin-top:6px">🏆 Watch the ${seasonYear(A.hist[0].yr)} awards again</button>`:''}
    <div class="ptitle" style="margin-top:14px">🏛 HALL OF FAME</div>${hof?`<table class="srt rtable rec-table hof-table"><thead><tr><th>CLASS</th><th>FIGHTER</th><th>RECORD</th><th>TITLES</th><th>VOTE</th></tr></thead><tbody>${hof}</tbody></table>`:'<div class="snote">Retired greats become eligible two years after their last fight. The voters meet at the end of every year and need 75%.</div>'}
    <button class="btn" id="dr-open" style="margin-top:6px">🌙 Dream fights — who'd win?</button>
    ${ballot.length?`<div class="snote" style="margin-top:6px">On the next ballot: ${ballot.map(x=>`${x.c.name} (${x.p}%)`).join(' · ')}</div>`:''}`;
}
function histExtraWire(el){
  el.querySelectorAll('[data-awreplay]').forEach(b=>b.onclick=()=>openAwards(+b.dataset.awreplay));
  const dr=el.querySelector('#dr-open');if(dr)dr.onclick=()=>openDream();
}
GOALS.push({id:'recbook',icon:'📕',name:'For the Record Books',desc:'One of your fighters sets a world record',rw:{$:20000,r:2},chk:s=>(s.recMine||0)>=1,pg:s=>({c:Math.min(1,s.recMine||0),m:1})});
PR_GOALS.add('recbook');
GUIDE.splice(5,0,['🏛 Awards, records and the Hall of Fame',`At the end of every year the sport hands out its <b>awards</b> — Fight, Knockout, Upset and Comeback of the Year, Prospect, Women's Fighter, ${'Gym/Promotion'} and Fighter of the Year — and you can watch the awards night from your inbox. The <b>record book</b> (History page) tracks the longest reigns, most defences, youngest and oldest champions, streaks and more. Retired greats go to the <b>Hall of Fame</b> ballot two years after their last fight; the voters meet every year and need 75%.`]);
