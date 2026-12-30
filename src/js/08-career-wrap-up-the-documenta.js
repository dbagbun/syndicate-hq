// ═══════════════════════════════════════════════
// CAREER WRAP-UP — the documentary, the Hall of Fame vote, and how you'll be remembered
// ═══════════════════════════════════════════════
const HOF_F_KEY='shq_hof_fighters';
function cstat(k,n=1){S.cstats=S.cstats||{};S.cstats[k]=(S.cstats[k]||0)+n;}
const cs=k=>(S.cstats||{})[k]||0;
function readHOFF(){try{return JSON.parse(localStorage.getItem(HOF_F_KEY)||'[]');}catch(e){return [];}}
function writeHOFF(a){try{localStorage.setItem(HOF_F_KEY,JSON.stringify(a.slice(0,40)));}catch(e){}}
function myAwards(){const A=S.awards;if(!A)return [];const out=[];(A.hist||[]).forEach(h=>{['foty','koty','upset'].forEach(k=>{const c=h[k];if(c&&c.mine)out.push({k,yr:h.yr,c});});if(h.foy&&h.foy.mine)out.push({k:'foy',yr:h.yr,c:h.foy});});return out;}
const awardsOf=name=>myAwards().filter(a=>a.c.wn===name||a.c.name===name).length;

// ── The Hall of Fame vote: every fighter who carried your colours
function hofCandidates(){
  const cur=(isPromo()?S.myF.filter(prFights):S.myF).map(f=>({name:f.name,nat:f.nat.code,w:f.wins,l:f.losses,titles:f.titlesWon||0,peak:f.peakRating||f.rating,sp:f.starPower||0,pos:f.priorPos||0,br:f.bestRank,active:true,life:f.life,persona:persona(f).k}));
  const ret=(S.legends||[]).map(l=>({name:l.name,nat:l.nat,w:l.w,l:l.l,titles:l.titles||0,peak:l.peak||60,sp:l.sp||0,pos:l.pos||0,br:l.br,active:false,bank:l.bank}));
  const seen=new Set();
  return [...ret,...cur].filter(c=>{if(seen.has(c.name))return false;seen.add(c.name);return c.w+c.l>=10||c.titles>0;});
}
function hofVote(c){
  const aw=awardsOf(c.name);
  const sc=c.w+c.titles*15+(c.peak||60)/2-30+aw*8+(c.sp||0)/3-c.l*.6-(c.pos?25:0)+(isBoxer()&&S.career?(S.career.defences||0)*3:0);
  let pct=Math.max(3,Math.min(99,Math.round(20+sc*1.1)));
  if(isBoxer()&&!bxHofWorthy(c))pct=Math.min(pct,55);
  return{pct,in:pct>=75,aw,first:pct>=90};
}

// ── How you'll be remembered
function promoterArchetype(){
  const C=S.career||{},titles=C.titles||0,wins=S.totalWins||0,fights=Math.max(1,S.totalFights||0);
  const heroes=S.myF.filter(f=>persona(f).k==='hero').length,villains=S.myF.filter(f=>persona(f).k==='villain').length;
  const grads=S.myF.filter(f=>f.homegrown).length+(S.legends||[]).filter(l=>l.homegrown).length;
  const opts=[
    {k:'kingmaker',score:titles*12,title:'The Kingmaker',line:'Nobody made more world champions. If you wanted a belt, you went to see this gym.'},
    {k:'showman',score:(S.ppvHeadlined||0)*10+(S.eventsPromoted||0)*3,title:'The Showman',line:'Big nights, big crowds, big money. The sport was louder when this gym was running shows.'},
    {k:'matchmaker',score:fights>=10?(wins/fights)*60:0,title:'The Matchmaker',line:'Always the right fight at the right time. Fighters from this gym rarely lost when it mattered.'},
    {k:'clean',score:cs('cleanWks')/6+(cs('dope')?-40:0),title:'The Clean Operator',line:'Tested year-round, never caught out. When boxing needed someone to point to, it pointed here.'},
    {k:'outlaw',score:cs('laxWks')/5+cs('dope')*15+cs('trash')*2+villains*6,title:'The Outlaw',line:'Villains, positive tests and trash talk — and people still paid to watch every single time.'},
    {k:'people',score:cs('charity')*8+heroes*8,title:'The People\'s Promoter',line:'Fan favourites and charity days. The crowds loved this gym\'s fighters, and the fighters loved the gym.'},
    {k:'factory',score:grads*14,title:'The Talent Factory',line:'Found them as kids, made them into pros. The academy was the heart of everything.'},
    {k:'survivor',score:C.status==='bankrupt'?60:(C.bailout?30:0),title:'The Survivor',line:'Always one bad week from the end. Sometimes the bad week came.'},
  ];
  const top=opts.sort((a,b)=>b.score-a.score)[0];
  return top.score>=15?top:{k:'newcomer',score:0,title:'The Newcomer',line:'Still writing the story. Ask again in a few seasons.'};
}
function quotes(){
  const out=[],t=S.story||{},act=t.act||1,bf=bestFighter(),tier=legacyTier(legacyScore().total).name;
  if(act>=5)out.push(['Cyrus Vane, former head of the Iron Syndicate','"I had the money, the fighters and the officials on speed dial. They beat me anyway. I still don\'t know how."']);
  else if((t.war||{}).iron>(t.war||{}).me)out.push(['Cyrus Vane, Iron Syndicate','"They were a nuisance. A well-dressed nuisance. Nothing more."']);
  else out.push(['Cyrus Vane, Iron Syndicate','"I\'ll admit it — they got under my skin."']);
  if(bf){const f=S.myF.find(x=>x.name===bf.name),L=f&&f.life,leg=(S.legends||[]).find(l=>l.name===bf.name);
    const broke=(L&&L.broke)||(leg&&leg.bank!==undefined&&leg.bank<20000);
    out.push([`${bf.name}, ${bf.t?`${bf.t}× world champion`:'their greatest fighter'}`,broke?'"They made a lot of money off me. I wish someone had made me keep some of mine."':'"They gave a kid from nowhere a shot. Everything I have, I owe to that gym."']);}
  const tr=(S.trainers||[]).filter(x=>x.hired).sort((a,b)=>(b.titles||0)-(a.titles||0)||b.stars-a.stars)[0];
  if(tr)out.push([`${tr.name}, trainer`,tr.titles?`"Trainer of the Year — that's on the wall at home. But it was the fighters who did it."`:'"Good people to work for. They paid on time. You\'d be surprised how rare that is."']);
  out.push(['Boxing writer',{'Hall of Famer':'"One of the great promotional outfits of the era. Full stop."','Kingmaker':'"For a stretch there, they ran the sport."','Power Broker':'"When they called, the networks picked up."','Respected Matchmaker':'"Solid, respected, rarely embarrassed. That\'s more than most."'}[tier]||'"A footnote — but every great era has its footnotes."']);
  return out;
}

// ── The documentary
function docChapters(){
  if(isBoxer())return bxDocChapters();
  if(isPromo())return prDocChapters();
  const C=S.career||{},TL=(C.timeline||[]).slice().reverse(),sc=legacyScore(),tier=legacyTier(sc.total),arch=promoterArchetype();
  const first=re=>TL.find(t=>re.test(t.text)),yrs=getYear();
  const firstTitle=first(/champion|title/i),firstPPV=first(/PPV|pay-per-view/i);
  const cands=hofCandidates().map(c=>({...c,v:hofVote(c)})).sort((a,b)=>b.v.pct-a.v.pct);
  const aw=myAwards();const t=S.story||{},war=t.war?warTotals():null;
  const ch=[];
  ch.push({k:'open',t:C.gym||'Syndicate HQ',sub:`A boxing story · ${yrs} season${yrs>1?'s':''}`,body:`<p class="doc-big">${C.manager?`${C.manager} and `:''}${C.gym||'Syndicate HQ'}</p><p>${DIFF().name} difficulty. ${S.totalWins||0} wins from ${S.totalFights||0} fights. ${C.titles||0} world title${C.titles!==1?'s':''}.</p><p class="doc-dim">This is how it happened.</p>`});
  ch.push({k:'start',t:'Chapter one',sub:'The beginning',body:`<p>It started small: a handful of fighters, a rented gym and a few thousand dollars in the bank.</p>${TL.slice(0,3).map(x=>`<p class="doc-mo"><span>${wkTxt(x.wk)}</span>${x.icon} ${x.text}</p>`).join('')}`});
  ch.push({k:'rise',t:'Chapter two',sub:'The rise',body:`${firstTitle?`<p>The breakthrough came on ${wkLong(firstTitle.wk)}:</p><p class="doc-mo big">${firstTitle.icon} ${firstTitle.text}</p>`:'<p>The world title never came. But the gym kept fighting for it.</p>'}${firstPPV?`<p class="doc-mo"><span>${wkTxt(firstPPV.wk)}</span>${firstPPV.icon} ${firstPPV.text}</p>`:''}${(S.ppvHeadlined||0)?`<p>${S.ppvHeadlined} pay-per-view headliners. ${S.eventsPromoted||0} shows promoted under the gym's own name.</p>`:''}`});
  if(t.act)ch.push({k:'war',t:'Chapter three',sub:'The war',body:`<p>${t.act>=5?'The Iron Syndicate came for them. By the end, the Iron Syndicate was gone.':t.act>=3?'The Iron Syndicate came for them, and the war went the distance.':'The Iron Syndicate never stopped circling.'}</p>${war?`<p class="doc-big">${war.me} – ${war.iron}</p><p class="doc-dim">The war, as it stands</p>`:''}`});
  ch.push({k:'fighters',t:'Chapter four',sub:'The fighters',body:cands.length?cands.slice(0,4).map(c=>`<div class="doc-f"><b>${flag(c.nat)} ${c.name}</b><span>${c.w}-${c.l}${c.titles?` · ${c.titles}× champion`:''}${c.v.aw?` · ${c.v.aw} award${c.v.aw>1?'s':''}`:''}</span><em>${c.active?'Still fighting':'Retired'}${c.life&&c.life.broke?' · broke':''}</em></div>`).join(''):'<p>No fighter stayed long enough to make history. That is its own kind of story.</p>'});
  const contro=[cs('robbed')?`${cs('robbed')} ${cs('robbed')>1?'robberies':'robbery'} suffered`:'',cs('gift')?`${cs('gift')} controversial win${cs('gift')>1?'s':''}`:'',cs('dope')?`${cs('dope')} failed drug test${cs('dope')>1?'s':''}`:'',cs('miss')?`${cs('miss')} missed weight${cs('miss')>1?'s':''}`:'',cs('comeback')?`${cs('comeback')} comeback${cs('comeback')>1?'s':''}`:''].filter(Boolean);
  ch.push({k:'nights',t:'Chapter five',sub:'Great nights, bad nights',body:`${aw.length?aw.slice(0,4).map(a=>`<p class="doc-mo">🏆 ${{foty:'Fight of the Year',koty:'Knockout of the Year',upset:'Upset of the Year',foy:'Fighter of the Year'}[a.k]} ${seasonYear(a.yr)} — ${a.c.wn||a.c.name}${a.c.ln?` vs ${a.c.ln}`:''}</p>`).join(''):'<p>No year-end awards — but plenty of nights worth remembering.</p>'}${contro.length?`<p class="doc-dim" style="margin-top:10px">And the other side: ${contro.join(', ')}.</p>`:'<p class="doc-dim" style="margin-top:10px">Not a single scandal. In boxing, that\'s a story in itself.</p>'}`});
  ch.push({k:'hof',t:'Chapter six',sub:'The Hall of Fame vote',body:cands.length?cands.slice(0,6).map(c=>`<div class="doc-v"><b>${flag(c.nat)} ${c.name}</b><div class="doc-vbar"><div style="width:${c.v.pct}%"></div><i style="left:75%"></i></div><span class="${c.v.in?'in':''}">${c.v.pct}% ${c.v.in?(c.v.first?'— FIRST BALLOT':'— INDUCTED'):'— not enough votes'}</span></div>`).join('')+'<p class="doc-dim">75% of the vote needed for induction.</p>':'<p>No fighter qualified for the ballot (10 fights or a world title).</p>'});
  ch.push({k:'voices',t:'Chapter seven',sub:'What they said',body:quotes().map(([who,q])=>`<blockquote class="doc-q">${q}<cite>— ${who}</cite></blockquote>`).join('')});
  ch.push({k:'verdict',t:'The verdict',sub:'How you\'ll be remembered',body:`<p class="doc-big">${arch.title}</p><p>${arch.line}</p><p class="doc-dim">Legacy score ${sc.total.toLocaleString()} · ${tier.name}</p>`});
  return ch;
}
let docIdx=0,docCh=[];
function openDoc(){docCh=docChapters();docIdx=0;showDoc();document.getElementById('doc-bg').classList.add('on');}
function showDoc(){
  const c=docCh[docIdx];
  document.getElementById('doc-body').innerHTML=`<div class="doc-scene" data-k="${c.k}"><div class="doc-t">${c.t}</div><div class="doc-sub">${c.sub}</div><div class="doc-c">${c.body}</div></div>
    <div class="doc-nav"><button class="btn" id="doc-prev" ${docIdx?'':'disabled'}>◀ BACK</button><span>${docIdx+1} / ${docCh.length}</span>${docIdx<docCh.length-1?'<button class="btn g" id="doc-next">NEXT ▶</button>':'<button class="btn g" id="doc-end">THE END</button>'}</div>`;
  const p=document.getElementById('doc-prev');if(p)p.onclick=()=>{docIdx--;showDoc();};
  const n=document.getElementById('doc-next');if(n)n.onclick=()=>{docIdx++;showDoc();};
  const e=document.getElementById('doc-end');if(e)e.onclick=()=>document.getElementById('doc-bg').classList.remove('on');
}

// ── At the end of a career: hold the vote for real and remember the inductees across careers
function careerWrapUp(){
  const C=S.career;if(!C||C.hofVoted)return;C.hofVoted=true;
  const ins=hofCandidates().map(c=>({c,v:hofVote(c)})).filter(x=>x.v.in);
  const H=readHOFF();
  ins.forEach(({c,v})=>{if(!H.some(h=>h.name===c.name&&h.gym===C.gym))H.push({name:c.name,nat:c.nat,gym:C.gym,w:c.w,l:c.l,titles:c.titles,pct:v.pct,date:new Date().toISOString().slice(0,10)});});
  H.sort((a,b)=>b.pct-a.pct);writeHOFF(H);
  C.inducted=ins.map(x=>x.c.name);C.archetype=(isBoxer()?bxArchetype():isPromo()?prArchetype():promoterArchetype()).title;
}
function wrapHTML(){
  if(isBoxer())return bxWrapHTML();
  if(isPromo())return prWrapHTML();
  const C=S.career,ins=(C&&C.inducted)||[],arch=promoterArchetype();
  return `<div class="wrap-box"><div class="wrap-arch">You'll be remembered as <b>${arch.title}</b></div><p class="doc-dim">${arch.line}</p>
    <p>${ins.length?`🏛 Inducted into the Hall of Fame: <b>${ins.join(', ')}</b>`:'🏛 None of your fighters made the Hall of Fame.'}</p>
    <button class="btn o" id="cs-doc" style="width:100%;padding:9px;font-size:calc(15px * var(--fs,1))">🎬 Watch the documentary</button></div>`;
}
function hofFightersHTML(n){
  const H=readHOFF();if(!H.length)return '';
  return `<div class="hof"><div class="hof-t">Hall of Fame fighters</div>${H.slice(0,n).map(h=>`<div class="hof-r"><span>${flag(h.nat)}</span><b>${h.name}</b><em>${h.gym} · ${h.w}-${h.l}${h.titles?` · ${h.titles}× champion`:''}</em><i>${h.pct}%</i></div>`).join('')}</div>`;
}
function addDocBtn(el){const b=document.createElement('button');b.className='btn o';b.style.cssText='margin:0 0 12px;padding:7px 14px;font-size:calc(14px * var(--fs,1))';b.textContent='🎬 Watch your documentary so far';b.onclick=openDoc;el.prepend(b);}

// Text size: Normal / Large / Extra large, remembered on this device
const FS_STEPS=[[1,'Normal'],[1.15,'Large'],[1.3,'Extra large']];
function applyFS(i){document.documentElement.style.setProperty('--fs',FS_STEPS[i][0]);try{localStorage.setItem('shq_fs',String(i));}catch(e){}}
(function(){let i=0;try{i=Math.min(2,Math.max(0,+(localStorage.getItem('shq_fs')||0)));}catch(e){}applyFS(i);
  const b=document.getElementById('fs-btn');if(b)b.onclick=()=>{let j=0;try{j=+(localStorage.getItem('shq_fs')||0);}catch(e){}j=(j+1)%FS_STEPS.length;applyFS(j);toast(`Text size: ${FS_STEPS[j][1]}`,'',1800);};})();
// The judges' cards, winner's score first: " (116-112, 113-115, 115-113)"
function cardsTxt(res){if(!res||!isDec(res.method)||!res.judges||!res.judges.length)return '';const a=res.draw||res.winner===res.fa;return ' ('+res.judges.map(j=>a?`${j.tA}-${j.tB}`:`${j.tB}-${j.tA}`).join(', ')+')';}
// ═══════════════════════════════════════════════
// SAFETY NETS — banned fighters' contracts, and a fighting chance when the money runs out
// ═══════════════════════════════════════════════
const banLbl=w=>w>=104?'two years':w>=52?'a year':'six months';
// When one of your fighters is banned: release him, freeze his pay, or stand by him
function banDecision(f){S.banQ=S.banQ||[];if(f.boxer||!f.myFighter||S.banQ.some(q=>q.fid===f.id))return;S.banQ.push({id:++S.decSeq,fid:f.id,exp:S.week+2});}
function banChoice(id,k){
  const q=(S.banQ||[]).find(x=>x.id===id);if(!q)return;S.banQ=S.banQ.filter(x=>x!==q);
  const f=fById(q.fid);if(!f||f.boxer||!f.myFighter)return;
  if(k==='release'){
    S.myF=S.myF.filter(x=>x!==f);f.myFighter=false;f.stable=null;f.contract=null;f.trainerId=null;f.payFrozen=false;
    S.offers=S.offers.filter(o=>o.fighter!==f);rebuildR();recalcSp();
    log(`✂ You release ${f.name}. His wages come off the books.`,'');
  } else if(k==='freeze'){f.payFrozen=true;adjM(f,-15);log(`📄 You invoke the morality clause: ${f.name} goes unpaid until his ban ends. He isn't happy.`,'');}
  else{f.payFrozen=false;adjM(f,10);if(f.trainerId)f.trBond=Math.min(100,(f.trBond||0)+10);log(`🤝 You stand by ${f.name} on full pay. He won't forget it.`,'blue');}
}
const payOf=f=>f.payFrozen?0:(f.wage||0);

// Debt: a few weeks' grace, a loan, selling a contract, cutting staff
const RED_WEEKS=4,LOAN_AMT=25000,LOAN_TOTAL=30000,LOAN_WK=1500;
function debtWeek(){S.redWeeks=(S.redWeeks||0)+1;
  if(S.redWeeks===1){log(`🆘 The gym is in the red. Get back above $0 within ${RED_WEEKS} weeks or it goes under.`,'red');toast(`🆘 In the red — ${RED_WEEKS} weeks to recover`,'r',7000);}
  return S.redWeeks>RED_WEEKS||S.cash<-75000;}
function takeLoan(){
  if(S.loan&&S.loan.left>0){toast('You already have a loan to pay off.','r');return;}
  if(S.week<(S.loanCd||0)){toast(`The bank won't lend again until ${wkTxt(S.loanCd)}.`,'r');return;}
  ledger('Bank loan',LOAN_AMT);S.loan={left:LOAN_TOTAL};S.loanCd=S.week+52;
  log(`🏦 The bank lends you ${money(LOAN_AMT)}. You'll repay ${money(LOAN_TOTAL)} at ${money(LOAN_WK)} a week.`,'blue');
}
function loanTick(){if(S.loan&&S.loan.left>0){const p=Math.min(LOAN_WK,S.loan.left);ledger('Loan repayment',-p);S.loan.left-=p;if(S.loan.left<=0)log('🏦 The loan is paid off.','blue');}
  S.myF.forEach(f=>{if(f.payFrozen&&(f.drugBan||0)<=S.week){f.payFrozen=false;log(`📄 ${f.name}'s ban is over and he's back on the payroll.`,'');}});
  (S.banQ||[]).filter(q=>S.week>=q.exp).forEach(q=>banChoice(q.id,'freeze'));}
const saleFee=f=>Math.round(Math.max(3000,fighterValue(f)*.6)/500)*500;
function sellContract(f){
  if(!f||!f.myFighter)return;const fee=saleFee(f),to=pick(RIVALS);
  S.card.filter(c=>c.isMine&&(c.fa===f||c.fb===f)).forEach(c=>{removeFromCard(c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;});
  S.myF=S.myF.filter(x=>x!==f);f.myFighter=false;f.stable=to;f.trainerId=null;f.payFrozen=false;
  S.offers=S.offers.filter(o=>o.fighter!==f);rebuildR();recalcSp();
  ledger(`Sold ${f.name}'s contract to ${to}`,fee);log(`💼 ${to} buy ${f.name}'s contract for ${money(fee)}.`,'purple');
}
function cutStaff(){const n=(S.staff?S.staff.size:0)+(myCutman()?1:0);if(!n)return;S.staff.clear();S.staffP={};S.cutman=null;log(`✂ You let all ${n} staff go to save money.`,'red');}
function safetyInbox(items){
  (S.banQ||[]).forEach(q=>{const f=fById(q.fid);if(!f)return;
    items.push({type:'urg',icon:'⛔',title:`${f.name.toUpperCase()} IS BANNED — WHAT ABOUT HIS CONTRACT?`,desc:`He's out until ${wkTxt(f.drugBan)} and still on ${money(f.wage||0)} a week. Release him, invoke the morality clause and stop his pay until he's back, or stand by him on full pay. Unanswered, your lawyers freeze his pay.`,
      btns:[{l:'📄 STOP HIS PAY',c:'b',fn:()=>banChoice(q.id,'freeze')},{l:'🤝 STAND BY HIM',c:'g',fn:()=>banChoice(q.id,'stand')},{l:'✂ RELEASE HIM',c:'r',fn:()=>banChoice(q.id,'release')}]});});
  const runway=S.cash<0?0:Math.floor(S.cash/Math.max(1,OH()));
  if(S.cash<0||runway<4){
    const b=[];
    if(!(S.loan&&S.loan.left>0)&&S.week>=(S.loanCd||0))b.push({l:`🏦 TAKE A LOAN +${money(LOAN_AMT)}`,c:'g',fn:()=>takeLoan()});
    if((S.staff&&S.staff.size)||myCutman())b.push({l:`✂ CUT STAFF (−${money(staffCost())}/wk)`,c:'r',fn:()=>cutStaff()});
    S.myF.slice().sort((a,b)=>saleFee(b)-saleFee(a)).slice(0,2).forEach(f=>b.push({l:`💼 SELL ${surname(f).toUpperCase()} ${money(saleFee(f))}`,c:'o',fn:()=>sellContract(f)}));
    items.unshift({type:'urg',icon:'🆘',title:S.cash<0?`IN THE RED — ${Math.max(0,RED_WEEKS-(S.redWeeks||0))} WEEK${RED_WEEKS-(S.redWeeks||0)===1?'':'S'} TO RECOVER`:`MONEY IS RUNNING OUT — ${runway} WEEK${runway===1?'':'S'} LEFT`,
      desc:S.cash<0?'Get back above $0 or the gym goes under. A loan, selling a contract or cutting staff can buy you time.':'At this rate the money runs out soon. You have options before it does.',btns:b});
  }
}

// ── KO record ──
const isKO=m=>m==='KO'||m==='TKO';
function koOf(f){if(f.kos==null){const r=Math.max(.1,Math.min(.85,.3+((f.power||65)-65)/60));f.kos=Math.round(Math.max(0,f.wins||0)*r);}return f.kos=Math.min(f.kos,f.wins||0);}
function tallyKO(w,m){if(w.kos==null){w.wins--;koOf(w);w.wins++;}if(isKO(m))w.kos++;koOf(w);}
const recBig=f=>`<b>${f.wins||0}-${f.losses||0}${f.draws?'-'+f.draws:''}</b><span>${koOf(f)} KO${koOf(f)!==1?'s':''}</span>`;
const koPct=f=>f.wins?Math.round(koOf(f)/f.wins*100):0;
const recTxt=f=>`${f.wins||0}-${f.losses||0}${f.draws?'-'+f.draws:''} (${koOf(f)} KO${koOf(f)!==1?'s':''})`;
// ═══════════════════════════════════════════════
// FOULS — warnings, point deductions, disqualifications, headbutts
// ═══════════════════════════════════════════════
const hashU=n=>{let x=Math.sin((n||1)*9301+49297)*233280;return x-Math.floor(x);};
// How rough a fighter is: a fixed personality, nudged by style
function roughOf(f){
  if(f.rough==null)f.rough=+(.6+hashU(f.id)*1.0).toFixed(2);
  const st={SWARMER:1.35,SLUGGER:1.2,BOXER_P:1,COUNTER:.85,OUTBOXER:.7}[f.styleKey||'BOXER_P']||1;
  return f.rough*st;
}
const roughTag=f=>{const r=roughOf(f);return r>=1.45?['Dirty fighter','ct-away']:r>=1.15?['Rough customer','ct-neu']:r<=.75?['Clean fighter','ct-home']:null;};
// Referees: how short their patience is with fouls
function refStrict(R){if(!R)return 1;if(R.strict==null)R.strict=+(.65+hashU(R.id*7+3)*.75).toFixed(2);return R.strict;}
const FOULS={
  hold: {w:3,sev:.45,txt:(o,v)=>`${o.name} grabs and holds — the referee has to prise them apart.`,warn:'for holding'},
  low:  {w:2,sev:1,  txt:(o,v)=>`LOW BLOW! ${o.name} strays south — ${v.name} doubles over in pain!`,warn:'for a low blow'},
  rab:  {w:1,sev:.8, txt:(o,v)=>`${o.name} clubs ${v.name} behind the head — rabbit punch!`,warn:'for hitting behind the head'},
  late: {w:.6,sev:.9,txt:(o,v)=>`${o.name} lands one AFTER the bell! The crowd is furious.`,warn:'for punching after the bell'},
  hb:   {w:1,sev:0,  txt:(o,v)=>`Clash of heads! ${o.name} and ${v.name} come together — ${v.name} is wincing.`,warn:''},
};
function foulInit(fs){
  fs.fouls={a:{pts:0,warn:0,ded:0,n:0},b:{pts:0,warn:0,ded:0,n:0}};
  fs.dedR={a:0,b:0};if(!fs.maxR)fs.maxR=maxRounds(fs.fa);
  {const g=()=>{let u=0;for(let i=0;i<6;i++)u+=Math.random();return (u-3)/.707;};fs.ctrl=((fs.fa.rating||60)-(fs.fb.rating||60))/10+g()*1.2;} // who controls the fight — judges see it round after round
  const R=fs.ref?offById(fs.ref.id):null;fs.strict=refStrict(R);
  fs.sides.a.cm=cmSkillOf(fs.fa);fs.sides.b.cm=cmSkillOf(fs.fb);fs.sides.a.focus=(fs.sides.a.focus||1)*ringIQ(fs.fa);fs.sides.b.focus=(fs.sides.b.focus||1)*ringIQ(fs.fb);fs.sides.a.swell=fs.sides.a.swell||0;fs.sides.b.swell=fs.sides.b.swell||0;
  return fs;
}
// Called once per round, after the exchanges and before the cards are filled in
function foulRound(fs,r,T,push){
  if(fs.winner)return;
  if(!fs.fouls)foulInit(fs);
  fs.dedR={a:0,b:0};
  for(const x of ['a','b']){
    const y=x==='a'?'b':'a',s=fs.sides[x],v=fs.sides[y],o=s.f,vf=v.f;
    const tired=s.h<40||s.sta<35;
    const tac=T[x]?.id;
    let p=.055*roughOf(o)*(tac==='ko'?1.3:tac==='body'?1.45:tac==='box'?.6:1)*(tired?1.5:1)*(fs.foulMult||1);
    if(Math.random()>p)continue;
    // pick the foul
    const W={hold:FOULS.hold.w*(tired?2.2:1),low:FOULS.low.w*(tac==='body'?2.2:1),rab:FOULS.rab.w*(o.styleKey==='SWARMER'?1.6:1),late:FOULS.late.w,hb:FOULS.hb.w*(o.styleKey==='SWARMER'||vf.styleKey==='SWARMER'?1.8:1)};
    let roll=Math.random()*Object.values(W).reduce((t,w)=>t+w,0),k='hold';
    for(const [kk,w] of Object.entries(W)){roll-=w;if(roll<=0){k=kk;break;}}
    const F=FOULS[k],ff=fs.fouls[x];ff.n++;
    push({by:x,type:'foul',thrown:0,landed:0,act:`⚠ ${F.txt(o,vf)}`});
    if(k==='low'){v.h=Math.max(5,v.h-3);v.sta=Math.max(8,v.sta-6);}
    if(k==='hb'){
      const intent=roughOf(o)>1.2&&Math.random()<.18;
      if(!v.cut&&Math.random()<.3){v.cut=true;v.cutSev=1.2;v.cutHB=intent?'int':'acc';v.cutBy=x;
        push({by:x,type:'cut',thrown:0,landed:0,act:`🩸 ${vf.name} is cut from the ${intent?'headbutt':'clash of heads'}! The referee rules it ${intent?'<b>INTENTIONAL</b>':'accidental'}.`});}
      if(intent){ff.ded++;fs.dedR[x]++;ff.pts=0;
        push({by:y,type:'foul',thrown:0,landed:0,act:`🟥 The referee deducts a point from ${o.name} for an intentional headbutt!`});}
      else continue;
    } else {
      ff.pts+=F.sev*fs.strict;
      if(ff.pts>=2.4){
        ff.ded++;fs.dedR[x]++;ff.pts=.6;
        push({by:y,type:'foul',thrown:0,landed:0,act:`🟥 POINT DEDUCTED! ${fs.ref?fs.ref.name:'The referee'} takes a point from ${o.name} ${F.warn}.`});
      } else if(ff.pts>=1){ff.warn++;
        push({by:y,type:'foul',thrown:0,landed:0,act:`🟨 ${fs.ref?fs.ref.name:'The referee'} gives ${o.name} ${ff.warn===1?'a warning':ff.warn===2?'a FINAL warning':'yet another warning'} ${F.warn}.`});}
    }
    // Disqualification: a third deduction, or a flagrant low blow from a man already docked twice
    if(ff.ded>=3||(k==='low'&&ff.ded>=2&&Math.random()<.35*fs.strict)){
      fs.winner=vf;fs.method='DQ';fs.stopReason=`Disqualification — ${(F.warn||'for intentional headbutts').replace(/^for /,'')}`;fs.koRnd=r;fs.dqSide=x;
      push({by:y,type:'stop',thrown:0,landed:0,act:`🛑 THAT'S IT! The referee has had enough — ${o.name} is DISQUALIFIED! ${vf.name} wins by DQ!`});
      return;
    }
  }
}
// The doctor stops it because of a cut: who caused it decides the result
function cutStopResult(fs,k,r,push){
  const s=fs.sides[k],o=fs.sides[k==='a'?'b':'a'];
  if(s.cutHB==='acc'){
    if(r<4){fs.winner=o.f;fs.nc=true;fs.method='No Contest';fs.stopReason='Cut — accidental headbutt before round 4';fs.koRnd=r;
      push({by:k,type:'stop',thrown:0,landed:0,act:`🛑 The doctor stops it — the cut came from an accidental clash of heads in the early rounds. This one is ruled a NO CONTEST.`});return;}
    fs.winner=o.f;fs.tech=true;fs.method='Technical Decision';fs.stopReason='Cut — accidental headbutt';fs.koRnd=r;
    push({by:k,type:'stop',thrown:0,landed:0,act:`🛑 The doctor stops it — the cut was caused by an accidental headbutt, so we go to the scorecards for a TECHNICAL DECISION!`});return;
  }
  if(s.cutHB==='int'){
    fs.winner=s.f;fs.method='DQ';fs.stopReason='Disqualification — intentional headbutt';fs.koRnd=r;fs.dqSide=k==='a'?'b':'a';
    push({by:k,type:'stop',thrown:0,landed:0,act:`🛑 The doctor stops it — and because the cut came from an INTENTIONAL headbutt, ${o.f.name} is DISQUALIFIED!`});return;
  }
  fs.winner=o.f;fs.method='TKO';fs.stopReason='Cut — doctor stoppage';fs.koRnd=r;
  push({by:k==='a'?'b':'a',type:'stop',thrown:0,landed:0,act:`🛑 The ringside doctor is called in to look at the cut on ${s.f.name}... he's waving it off! Fight STOPPED on the doctor's advice!`});
}

// ═══════════════════════════════════════════════
// CUTMEN — cuts, swelling and the men who fix them between rounds
// ═══════════════════════════════════════════════
const CUTMEN=[
  {id:'cm5',name:'Eddie "The Iceman" Malone',skill:5,cost:900,bio:'Forty years in the corner. Has saved more title fights than anyone alive.'},
  {id:'cm4',name:'Rosario Vega',skill:4,cost:600,bio:'Worked world title corners in Vegas and Mexico City.'},
  {id:'cm3',name:'Mick Dunleavy',skill:3,cost:350,bio:'Solid, calm, never panics. A safe pair of hands.'},
  {id:'cm2',name:'Lenny Pratt',skill:2,cost:150,bio:'Learning the trade. Fine with a nick, out of his depth with a bad gash.'},
];
const HOUSE_CM={id:'house',name:'the house cutman',skill:1,cost:0};
function myCutman(){
  if(!S.cutman&&S.staff&&S.staff.has('cutman')){S.staff.delete('cutman');S.cutman='cm3';} // old saves: the old "Elite Cut Man" becomes Mick
  return CUTMEN.find(c=>c.id===S.cutman)||null;
}
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const starsH=n=>`<span style="color:var(--gold)">${'★'.repeat(n)}</span><span style="color:#4a4238">${'★'.repeat(5-n)}</span>`;
function cmSkillOf(f){
  if(f.myFighter){const c=myCutman();return c?c.skill:1;}
  if(holdsBeltIn(f,f.dIdx))return 4;
  return f.rank<=5?3:f.rank<=15?2:1;
}
const cutGrow=s=>Math.max(.15,.95-.15*(s.cm||1));
const cutDoc=s=>Math.max(.025,.16-.026*(s.cm||1));
// Between rounds: the cutman goes to work on cuts and swelling
function cutmanWork(fs,r,push){
  for(const k of ['a','b']){
    const s=fs.sides[k],o=fs.sides[k==='a'?'b':'a'];
    if(fs.winner)return;
    if(s.swell>0){
      s.swell=Math.max(0,s.swell+.25-.08*(s.cm||1));
      if(s.swell>=2&&!s.swellMsg){s.swellMsg=true;push({by:k==='a'?'b':'a',type:'cut',thrown:0,landed:0,act:`👁 ${s.f.name}'s eye is swelling shut — he can barely see the right hand coming!`});}
      if(s.swell>=3.5&&r<(fs.maxR||12)&&Math.random()<.12*(fs.docQ||1)){
        fs.winner=o.f;fs.method='TKO';fs.stopReason='Eye swollen shut — doctor stoppage';fs.koRnd=r;
        push({by:k==='a'?'b':'a',type:'stop',thrown:0,landed:0,act:`🛑 The doctor looks at ${s.f.name}'s eye — it's completely closed. He can't see. Fight STOPPED!`});return;
      }
    }
    if(s.f.myFighter&&(s.cut||s.swell>=1)){
      const c=myCutman(),nm=c?c.name.replace(/ ".*" /,' '):HOUSE_CM.name,bad=s.cutSev>=2.5||s.swell>=2.5;
      const line=(s.cm||1)>=4?(bad?`works furiously on the ${s.cut?'cut':'eye'} — "I've got it. One more round, maybe two."`:`has the ${s.cut?'bleeding stopped':'swelling down'} before the bell. Masterful.`)
        :(s.cm||1)>=3?(bad?`is struggling — "It's getting worse. Keep your guard up on that side."`:`has it under control for now.`)
        :(bad?`can't stop it. "I'm sorry — it's opening up every time he gets hit."`:`dabs at it nervously. It's still leaking.`);
      push({by:k,type:'cm',thrown:0,landed:0,act:`🩹 ${nm.charAt(0).toUpperCase()+nm.slice(1)} ${line}`});
    }
  }
}
function cutmanReport(fs,k){
  const s=fs.sides[k];if(!s.cut&&!(s.swell>=1))return '';
  const c=myCutman(),sev=Math.max(s.cut?s.cutSev:0,s.swell||0);
  const lvl=sev>=3?['CRITICAL — the doctor is watching closely','var(--red)']:sev>=2?['Bad — it could get the fight stopped','var(--orange)']:['Under control','var(--green)'];
  return `<div style="font-size:calc(13px * var(--fs,1));margin-bottom:9px;padding:6px 9px;border-left:3px solid #ff6688;background:#1f0d12">🩹 <b style="color:#ff6688">${c?c.name:'House cutman'}</b> ${starsH(s.cm||1)} — ${s.cut?'cut':''}${s.cut&&s.swell>=1?' and ':''}${s.swell>=1?'swelling':''}: <b style="color:${lvl[1]}">${lvl[0]}</b>${!c?' · <span style="color:var(--dim)">hire a proper cutman in the Staff tab</span>':''}</div>`;
}
function cutmenPanelHTML(){
  const c=myCutman();
  let h=`<div class="ptitle" style="margin:14px 0 6px">🩹 CUTMAN — works your fighters' corners on fight night</div>
  <div class="snote">A good cutman stops cuts getting worse and keeps swelling down between rounds — the difference between a doctor stoppage and getting to the final bell. Without one, your fighters get whoever the venue provides (${starsH(1)}).</div>`;
  CUTMEN.forEach(m=>{const on=c&&c.id===m.id;
    h+=`<div class="staff-card ${on?'hired':''}"><div class="staff-icon">🩹</div><div class="staff-info"><div class="staff-name">${m.name} ${starsH(m.skill)} ${on?'<span style="font-size:calc(12px * var(--fs,1));color:var(--green)">● HIRED</span>':''}</div><div class="staff-effect">${m.bio}</div></div>
    <div style="text-align:right;flex-shrink:0"><div class="staff-cost">$${m.cost.toLocaleString()}/wk</div>${on?`<button class="btn r" style="margin-top:6px" data-cmfire="1">RELEASE</button>`:`<button class="btn g" style="margin-top:6px" data-cmhire="${m.id}">${c?'SWAP':'HIRE'}</button>`}</div></div>`;});
  return h;
}
function bindCutmen(el,rerender){
  el.querySelectorAll('[data-cmhire]').forEach(b=>b.onclick=()=>{const m=CUTMEN.find(x=>x.id===b.dataset.cmhire);S.cutman=m.id;log(`🩹 ${m.name} joins the corner team as your cutman (${stars(m.skill)}).`,'green');toast(`🩹 ${m.name} hired — $${m.cost}/wk`,'g');rerender();renderFin();});
  el.querySelectorAll('[data-cmfire]').forEach(b=>b.onclick=()=>{const m=myCutman();S.cutman=null;if(m)log(`${m.name} leaves the corner team.`,'');rerender();renderFin();});
}

// ═══════════════════════════════════════════════
// FULL FIGHT CARDS — main event, co-main and undercard on your own shows
// ═══════════════════════════════════════════════
const MAX_UNDER=3;
const housePurse=f=>Math.round(Math.max(600,300+(45-Math.min(45,f.rank||45))*60+(f.starPower||0)*25)*DIFF().purse/100)*100;
function houseLocked(){const s=new Set();S.card.forEach(c=>(c.house||[]).forEach(h=>{if(!h.done){s.add(h.a);s.add(h.b);}}));return s;}
// Fighters you can hire for "house fights" to fill out the card — journeymen and other promoters' prospects
function houseOptions(excl){
  const lk=lockedIds(),out=[],used=new Set(excl);
  const ok=f=>f&&!f.myFighter&&!lk.has(f.id)&&!used.has(f.id)&&!f.bookedOnCard&&f.coolUntil<=S.week+3&&!f.injury&&!(f.drugBan>S.week)&&!(f.retired);
  for(let t=0;t<60&&out.length<4;t++){
    const d=Math.floor(Math.random()*DIVS.length),R=S.rankings[d]||[];
    const lo=out.length<2?18:6,hi=out.length<2?45:24;
    const pool=R.filter(f=>ok(f)&&f.rank>=lo&&f.rank<=hi);if(pool.length<2)continue;
    const a=pool[Math.floor(Math.random()*pool.length)],b=pool.filter(x=>x!==a&&Math.abs(x.rank-a.rank)<=5)[0];if(!b)continue;
    used.add(a.id);used.add(b.id);
    out.push({a,b,d,cost:housePurse(a)+housePurse(b)});
  }
  return out;
}
function mineUnderOptions(sf,so,elig){
  const lk=lockedIds(),used=new Set([sf.id,so.id]),out=[];
  elig.forEach(f=>{if(f===sf)return;
    const opp=(S.rankings[f.dIdx]||[]).filter(x=>!x.myFighter&&!x.bookedOnCard&&!lk.has(x.id)&&!used.has(x.id)&&x.coolUntil<=S.week+3&&!x.injury).sort((x,y)=>Math.abs(x.rank-f.rank)-Math.abs(y.rank-f.rank))[0];
    if(opp&&Math.abs(opp.rank-f.rank)<=10){used.add(opp.id);out.push({f,opp});}});
  return out;
}
// How much a deeper card lifts ticket sales
function boutAppeal(a,b,co){const q=.035+((a.starPower||0)+(b.starPower||0))/900+Math.max(0,(30-Math.min(a.rank||40,b.rank||40)))/500;return Math.min(.14,q*(co?1.4:1));}
function cardDepth(bouts){let t=0;bouts.forEach((x,i)=>t+=boutAppeal(x.a,x.b,i===0));return Math.min(.35,t);}
const hCostOf=(o,v)=>Math.round(o.cost*Math.max(.3,Math.min(1.6,Math.sqrt((v?v.cap:5000)/5000)))/100)*100;
const billOrder=f=>f.billing==='under'?0:f.billing==='co'?1:2;
// A bout between two fighters you don't manage
function aiBout(a,b){
  const res=simulate(a,b);recordBout(a,b,res,titleContext(a,b,null));awardCand(res,null);
  if(res.draw){drawRecord(a,b,res);return res;}
  const{winner,loser}=res;
  winner.wins++;tallyKO(winner,res.method);loser.losses++;winner.streak=(winner.streak||0)+1;loser.streak=0;
  [winner,loser].forEach(f=>{f.hist=f.hist||[];});
  winner.hist.unshift({week:S.week,opp:loser.name,r:'W',method:res.method});loser.hist.unshift({week:S.week,opp:winner.name,r:'L',method:res.method});
  [winner,loser].forEach(f=>{if(f.hist.length>10)f.hist.pop();});
  winner.coolUntil=S.week+calcCD(true,false,winner.rank);loser.coolUntil=S.week+calcCD(false,res.method==='KO',loser.rank);
  if(winner.rank>loser.rank&&winner.dIdx===loser.dIdx)[winner.rank,loser.rank]=[loser.rank,winner.rank];
  boostStar(winner,2);agedOvernight(loser,isKO(res.method),70);
  return res;
}
// Fight night: the house fights go on before your fighters walk out
function runHouseBouts(main){
  if(!main.house||main.houseDone)return;
  main.houseDone=true;let paid=0,n=0;
  main.house.forEach(h=>{
    const a=fById(h.a),b=fById(h.b);h.done=true;
    if(!a||!b||a.injury||b.injury||(a.drugBan||0)>S.week||(b.drugBan||0)>S.week||a.retired||b.retired){fnResults.push(`🎟 Undercard: ${a?a.name:'?'} vs ${b?b.name:'?'} — off (a fighter pulled out). No purse owed.`);return;}
    const res=aiBout(a,b);paid+=h.cost;n++;
    fnResults.push(res.draw?`🎟 Undercard: ${a.name} and ${b.name} — ${res.method}${cardsTxt(res)}`:`🎟 Undercard: ${res.winner.name} def. ${res.loser.name} — ${res.method}${cardsTxt(res)}${res.koRnd?' Rd '+res.koRnd:''}`);
  });
  if(paid)ledger(`Undercard purses — ${n} house fight${n>1?'s':''}`,-paid);
  if(main.house.length+((main.unders||0))>=2&&main.venue)gainRep(.5);
}
function underSectionHTML(mineOpts,houseOpts,selM,selH,lic,v){
  const n=selM.size+selH.size;
  return `<div class="ptitle" style="margin:12px 0 6px">BUILD THE CARD — ${n}/${MAX_UNDER} supporting bouts</div>
  <div class="snote">A deeper card sells more tickets — and gets your other fighters out on the same night without paying for another venue. The first bout you add is the co-main event. House fights cost their purses on the night.</div>
  ${mineOpts.length?`<div style="font-size:calc(12.5px * var(--fs,1));color:var(--gold);letter-spacing:1px;margin:6px 0 4px">YOUR FIGHTERS</div>`:''}
  ${mineOpts.map((o,i)=>{const on=selM.has(i),L=lic(o.f);return `<label class="uc-row${on?' on':''}${L.ok?'':' off'}"><input type="checkbox" data-ucm="${i}" ${on?'checked':''} ${(!on&&n>=MAX_UNDER)||!L.ok?'disabled':''}/>
    <span>${nbf(o.f.nat)} <b>${o.f.name}</b> <span class="hs-rec">${recTxt(o.f)}</span> vs ${nbf(o.opp.nat)} ${o.opp.name} <span class="hs-rec">${recTxt(o.opp)}</span><br/><span style="color:var(--dim)">${DIVS[o.f.dIdx].name} · #${o.f.rank} vs #${o.opp.rank}${L.ok?` · +${Math.round(boutAppeal(o.f,o.opp)*100)}% tickets`:` · ⛔ ${L.why}`}</span></span></label>`;}).join('')}
  ${houseOpts.length?`<div style="font-size:calc(12.5px * var(--fs,1));color:var(--gold);letter-spacing:1px;margin:8px 0 4px">HOUSE FIGHTS</div>`:''}
  ${houseOpts.map((o,i)=>{const on=selH.has(i);return `<label class="uc-row${on?' on':''}"><input type="checkbox" data-uch="${i}" ${on?'checked':''} ${!on&&n>=MAX_UNDER?'disabled':''}/>
    <span>${nbf(o.a.nat)} ${o.a.name} <span class="hs-rec">${recTxt(o.a)}</span> vs ${nbf(o.b.nat)} ${o.b.name} <span class="hs-rec">${recTxt(o.b)}</span><br/><span style="color:var(--dim)">${DIVS[o.d].name} · #${o.a.rank} vs #${o.b.rank} · purses <span style="color:var(--red)">${money(hCostOf(o,v))}</span> · +${Math.round(boutAppeal(o.a,o.b)*100)}% tickets</span></span></label>`;}).join('')}`;
}

// ═══════════════════════════════════════════════
// MANAGERS, RENEGOTIATIONS AND OPTION CLAUSES
// ═══════════════════════════════════════════════
const MGR_TYPES={
  shark:  {lbl:'Super-agent',   ask:1.15,cut:-.02,pat:-1,poach:1.5,desc:'Squeezes every dollar. Always shopping his client around.'},
  oldsch: {lbl:'Old-school manager',ask:.95,cut:.01,pat:1,poach:.6,desc:'Values loyalty and a handshake. Remembers how you treat his fighter.'},
  family: {lbl:'Family',        ask:1,  cut:0,  pat:1, poach:.8,desc:'Runs his career from the kitchen table. Emotional — and fiercely protective.'},
  adviser:{lbl:'Powerful adviser',ask:1.08,cut:-.01,pat:0,poach:1.2,desc:'Advises a stable of fighters. Stay on his good side and doors open.'},
};
const MGR_FIRST=['Lou','Sal','Marty','Frank','Dino','Teddy','Ray','Abe','Vince','Gus','Manny','Carl','Ozzie','Hal'];
const MGR_LAST=['Bracco','Finkel','DeLuca','Hargreaves','Mendez','Kaplan','Reilly','Okonkwo','Sato','Brandt','Castellano','Whitlock'];
const ADVISERS=['Arthur Kessel','Mo Saleh','Victor Brandauer'];
function mgrOf(f){
  // a woman's family manager is her father or uncle: "brother" would read as "sister" beside a man's name
  if(f.mgr){if(isFem(f)&&f.mgr.name.startsWith('His brother'))f.mgr.name=f.mgr.name.replace('His brother','Her uncle');return f.mgr;}
  const h=hashU(f.id*13+5),h2=hashU(f.id*29+11),h3=hashU(f.id*41+7);
  const type=h<.25?'shark':h<.5?'oldsch':h<.72?'family':'adviser';
  const sur=f.name.split(' ').slice(-1)[0];
  const name=type==='family'?`${isFem(f)?(h2<.6?'Her father':'Her uncle'):(h2<.6?'His father':'His brother')}, ${MGR_FIRST[Math.floor(h3*MGR_FIRST.length)]} ${sur}`:type==='adviser'?ADVISERS[Math.floor(h2*ADVISERS.length)]:`${MGR_FIRST[Math.floor(h2*MGR_FIRST.length)]} ${MGR_LAST[Math.floor(h3*MGR_LAST.length)]}`;
  return f.mgr={type,name,rel:50};
}
const MT=f=>MGR_TYPES[mgrOf(f).type];
// Advisers share one relationship across all their fighters
function mgrRel(f){const m=mgrOf(f);if(m.type==='adviser'){S.advRel=S.advRel||{};return S.advRel[m.name]??50;}return m.rel??50;}
function mgrRelAdj(f,n){const m=mgrOf(f);if(m.type==='adviser'){S.advRel=S.advRel||{};S.advRel[m.name]=Math.max(0,Math.min(100,(S.advRel[m.name]??50)+n));}else m.rel=Math.max(0,Math.min(100,(m.rel??50)+n));}
const relLbl=r=>r>=75?['Strong','var(--green)']:r>=55?['Good','var(--green)']:r>=40?['Neutral','var(--dim2)']:r>=25?['Strained','var(--orange)']:['Hostile','var(--red)'];
function mgrLine(f){const m=mgrOf(f),T=MT(f),[rl,rc]=relLbl(mgrRel(f));return `<b>${m.name}</b> · <span style="color:var(--dim2)">${T.lbl}</span> · relationship <b style="color:${rc}">${rl}</b>`;}
// Applied on top of the fighter's own asking terms
function mgrAsk(f,a){
  const T=MT(f),r=mgrRel(f),relF=(r-50)/250; // ±0.2
  a.bonus=Math.round(a.bonus*T.ask*(1-relF*.5)/500)*500;
  a.maxCut=Math.max(.12,Math.min(.45,Math.round((a.maxCut+T.cut+relF*.05)*100)/100));
  a.patience=Math.max(1,a.patience+T.pat+(r>=70?1:r<30?-1:0));
  a.mgr=mgrOf(f);
  return a;
}
// ── Renegotiation demands after a breakthrough
function renegDemand(f,why){
  if(f.boxer||isPromo())return;
  S.mgrQ=S.mgrQ||[];if(S.mgrQ.some(q=>q.fid===f.id)||!f.contract||f.contract.fightsRemaining<1)return;
  const c=f.contract,fair=fighterAsk(f,'resign').maxCut;
  if(c.cut<=fair&&why!=='title')return; // already on fair terms
  S.mgrQ.push({id:++S.decSeq,fid:f.id,why,exp:S.week+3,sweet:Math.round(fighterValue(f)*.15/500)*500});
  log(`📞 ${mgrOf(f).name} is on the phone: ${f.name} is ${why==='title'?'a world champion now':'one of the best in the world now'} and wants a better deal.`,'blue');
}
function renegChoice(id,k){
  const q=(S.mgrQ||[]).find(x=>x.id===id);if(!q)return;S.mgrQ=S.mgrQ.filter(x=>x!==q);
  const f=fById(q.fid);if(!f||f.boxer||!f.myFighter)return;
  if(k==='talk'){mgrRelAdj(f,5);openDeal(f,'resign');return;}
  if(k==='sweet'){if(S.cash<q.sweet){toast(`Need ${money(q.sweet)}.`,'r');S.mgrQ.push(q);return;}
    ledger(`Goodwill bonus — ${f.name}`,-q.sweet);mgrRelAdj(f,12);adjM(f,8);
    log(`🤝 You hand ${f.name} a ${money(q.sweet)} goodwill bonus. ${mgrOf(f).name} is satisfied — for now.`,'green');}
  else{mgrRelAdj(f,-18);adjM(f,-12);f.unhappyUntil=S.week+26;
    log(`📄 You hold ${f.name} to his contract. ${mgrOf(f).name} isn't happy — and other promoters will hear about it.`,'red');}
  renderAll();
}
// ── Option clauses
const OPT_FIGHTS=2,OPT_SHARE=.3;
function optLine(o){
  if(!o.opt)return '';
  if(o.opt.side==='theirs')return `<br/><span style="color:var(--orange)">⚖ OPTIONS: if ${o.fighter.name} wins, ${o.opt.by} hold options on his next ${OPT_FIGHTS} fights — they co-promote and take ${Math.round(OPT_SHARE*100)}% of your commission.</span> <label style="font-size:calc(13px * var(--fs,1));cursor:pointer"><input type="checkbox" data-optref="${o._i}" ${o.opt.refused?'checked':''} style="vertical-align:middle"/> Refuse (purse −15%)</label>`;
  return `<br/><label style="font-size:calc(13px * var(--fs,1));color:var(--blue);cursor:pointer"><input type="checkbox" data-optdem="${o._i}" ${o.opt.demand?'checked':''} style="vertical-align:middle"/> Demand options on ${o.opp.name}: if he takes the belt, you co-promote his next ${OPT_FIGHTS} fights (purse −10%)</label>`;
}
function optPurse(o){return o.opt?(o.opt.side==='theirs'&&o.opt.refused?.85:o.opt.side==='mine'&&o.opt.demand?.9:1):1;}
function attachOpt(o){
  if(o.opt!==undefined)return;o.opt=null;
  if(!o.isTitle||!o.opp||o.opp.myFighter)return;
  const champOpp=holdsBeltIn(o.opp,o.opp.dIdx),champMe=holdsBeltIn(o.fighter,o.fighter.dIdx);
  if(champOpp&&o.opp.stable&&!o.forced&&Math.random()<.55)o.opt={side:'theirs',by:o.opp.stable,refused:false};
  else if(champMe&&!champOpp)o.opt={side:'mine',demand:false};
}
// After the fight: options change hands
function optAfter(fight,res,myF,oppF){
  if(!fight.opt||res.draw)return;
  if(fight.opt.side==='theirs'&&!fight.opt.refused&&res.winner===myF){myF.optOwed={by:fight.opt.by,left:OPT_FIGHTS};log(`⚖ ${fight.opt.by} now hold options on ${myF.name}'s next ${OPT_FIGHTS} fights.`,'red');}
  if(fight.opt.side==='mine'&&fight.opt.demand&&res.winner===oppF){S.optHeld=S.optHeld||[];S.optHeld.push({fid:oppF.id,left:OPT_FIGHTS,lastWk:S.week});log(`⚖ ${oppF.name} took the belt — but you hold options on his next ${OPT_FIGHTS} fights.`,'blue');}
}
function mgrTick(){
  if(isBoxer()||isPromo())return;
  // options you hold pay out whenever that fighter fights
  (S.optHeld||[]).slice().forEach(o=>{const f=fById(o.fid);if(!f||f.myFighter||f.retired){S.optHeld=S.optHeld.filter(x=>x!==o);return;}
    const h=(f.hist||[])[0];if(h&&h.week>o.lastWk){o.lastWk=h.week;o.left--;
      const pay=Math.round(calcPurse(f.rank,f.dIdx,holdsBeltIn(f,f.dIdx))*.2/100)*100;ledger(`Option fight — co-promoting ${f.name}`,pay);
      log(`⚖ Option fight: ${f.name} fights on a card you co-promote — ${money(pay)}. ${o.left?`${o.left} option${o.left>1?'s':''} left.`:'Your options are used up.'}`,'blue');
      if(o.left<=0)S.optHeld=S.optHeld.filter(x=>x!==o);}});
  // unanswered renegotiation demands default to "hold him to it"
  (S.mgrQ||[]).slice().forEach(q=>{if(S.week>=q.exp)renegChoice(q.id,'hold');});
  // managers drift: a happy, winning fighter's camp warms to you; an unhappy one cools
  if(S.week%4===0)S.myF.forEach(f=>{const m=(f.morale||60);mgrRelAdj(f,m>=70?1:m<40?-2:0);});
}
function mgrInbox(items){
  if(isBoxer()||isPromo())return;
  (S.mgrQ||[]).forEach(q=>{const f=fById(q.fid);if(!f)return;const m=mgrOf(f);
    items.push({type:'urg',icon:'📞',title:`${m.name.toUpperCase()} WANTS TO RENEGOTIATE — ${f.name.toUpperCase()}`,
      desc:`${q.why==='title'?`${f.name} is a world champion now`:`${f.name} is one of the best in the world now`} and he's on a ${pct(f.contract.cut)} deal. ${MT(f).lbl}: ${MT(f).desc} Ignore it and he's held to his contract.`,
      btns:[{l:'✍️ OPEN NEW TALKS',c:'g',fn:()=>renegChoice(q.id,'talk')},{l:`🤝 GOODWILL BONUS ${money(q.sweet)}`,c:'b',fn:()=>renegChoice(q.id,'sweet')},{l:'📄 HOLD HIM TO IT',c:'r',fn:()=>renegChoice(q.id,'hold')}]});});
}

