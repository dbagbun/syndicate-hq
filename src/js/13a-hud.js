// ═══════════════════════════════════════════════
// HUD
// ═══════════════════════════════════════════════
let hudIv=null,hudSpd=1800,hudStep=null;

// matchup breakdown as a tale of the tape: each man's value either side of the label; the edge is lit in his corner's colour
function tapeHTML(fa,fb,myF,mmA){
  const row=(lbl,va,vb,edge)=>`<div class="tp-row"><span class="tp-v tp-a${edge===1?' on':''}">${va}</span><span class="tp-l">${lbl}</span><span class="tp-v tp-b${edge===2?' on':''}">${vb}</span></div>`;
  const cmp=(x,y)=>x>y?1:y>x?2:0,st=f=>STYLES[f.styleKey||'BOXER_P'].name,disc=f=>(roughTag(f)||['Average'])[0];
  // an opponent you haven't seen much of is an estimate
  const est=(f,k)=>estVal(f,f[k],k==='power'?3:k==='speed'?4:5,4),rough=fogOf(fa)||fogOf(fb)?'≈':'';
  const diff=k=>{const x=est(fa,k),y=est(fb,k),d=x-y;return row(k[0].toUpperCase()+k.slice(1),d>0?rough+'+'+d:'',d<0?rough+'+'+(-d):'',cmp(x,y));};
  const mor=f=>f===myF?`<span style="color:${mCol(f.morale||60)}">${mLbl(f.morale||60)} ${f.morale||60}</span>`:'—';
  const note=stanceNote(fa,fb);
  return `<div class="tp-pts"><span class="tp-pt" style="border-color:var(--blue)">${genAvatar(fa)}</span><span class="tp-pt" style="border-color:var(--red)">${genAvatar(fb)}</span></div>
    <div class="tp-head"><span style="color:var(--blue)">${surname(fa)}</span><span></span><span style="color:var(--red)">${surname(fb)}</span></div>
    ${row('Style',st(fa),st(fb),mmA>1.05?1:mmA<.95?2:0)}
    ${row('Stance',stanceName(fa),stanceName(fb),stanceLead(fa,fb))}
    ${row('Discipline',disc(fa),disc(fb),0)}
    ${row('KO ratio',koPct(fa)+'%',koPct(fb)+'%',cmp(koPct(fa),koPct(fb)))}
    ${diff('power')}${diff('speed')}${diff('chin')}
    ${myF?row('Morale',mor(fa),mor(fb),0):''}
    ${note?`<div class="tp-note">${note}</div>`:''}`;
}
function showPreFight(fa,fb,fight,onOK){
  const odds=calcOdds(fa,fb,fight);
  const myF=fa.myFighter?fa:fb.myFighter?fb:null;
  const mmA=SM[fa.styleKey||'BOXER_P'][fb.styleKey||'BOXER_P'];
  const dots=f=>(f.hist||[]).slice(0,5).map(x=>`<span class="fdot ${x.r==='W'?'w':x.r==='D'||x.r==='NC'?'d':'l'}"></span>`).join('')||'<span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">No fights yet</span>';
  const hdr=document.getElementById('pf-hdr');
  hdr.textContent=`${fight.isTitle?'★ TITLE FIGHT — ':''}${DIVS[fa.dIdx].name.toUpperCase()} · ${schedRounds(fa,fb,fight)} ROUNDS`;
  hdr.style.background=fight.isTitle?'linear-gradient(90deg,#a07800,#E9B92F)':'var(--gold)';
  document.getElementById('pf-body').innerHTML=`
    ${beltRowHTML(stakeOrgs(fight),'on-pf')}
    <div class="pf-vs">
      <div class="pf-f">
        <div class="pf-fname" style="color:var(--blue)">${fa.name}</div>
        <div class="pf-nick">"${fa.nick||'The Fighter'}"</div>
        <div class="hf-rec">${recBig(fa)}</div>
        <div class="pf-meta">${nbf(fa.nat)} ${fa.nat.name} | Age ${fa.age} | Rank #${fa.rank}<br/>${STYLES[fa.styleKey||'BOXER_P'].name} · ${stanceName(fa)}<br/>Form: ${dots(fa)}${fa.myFighter&&fa.campFocus?`<br/>Camp: <span style="color:var(--orange)">${fa.campFocus.toUpperCase()}</span>`:''}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
        <div class="pf-odds"><div class="pf-odds-n" style="color:var(--blue)">${odds.oA}</div><div class="pf-odds-l">BLUE CORNER</div></div>
        <div style="text-align:center;font-family:'Bebas Neue',Impact,'Arial Narrow Bold','Arial Narrow',sans-serif;font-size:calc(16px * var(--fs,1));color:var(--dim)">VS</div>
        <div class="pf-odds"><div class="pf-odds-n" style="color:var(--red)">${odds.oB}</div><div class="pf-odds-l">RED CORNER</div></div>
      </div>
      <div class="pf-f">
        <div class="pf-fname" style="color:var(--red)">${fb.name}</div>
        <div class="pf-nick">"${fb.nick||'The Fighter'}"</div>
        <div class="hf-rec">${recBig(fb)}</div>
        <div class="pf-meta">${nbf(fb.nat)} ${fb.nat.name} | Age ${fb.age} | Rank #${fb.rank}<br/>${STYLES[fb.styleKey||'BOXER_P'].name} · ${stanceName(fb)}<br/>Form: ${dots(fb)}</div>
      </div>
    </div>
    <div class="pf-sec">
      <div class="pf-sec-title">WIN PROBABILITY</div>
      <div style="display:flex;justify-content:space-between;font-size:calc(13px * var(--fs,1));margin-bottom:4px">
        <span style="color:var(--blue)">${fa.name.split(' ').pop()||fa.name} ${odds.pA}%</span>
        <span style="color:var(--red)">${odds.pB}% ${fb.name.split(' ').pop()||fb.name}</span>
      </div>
      <div class="pf-bar"><div class="pf-a" style="width:${odds.pA}%"></div><div class="pf-b" style="width:${odds.pB}%"></div></div>
    </div>
    <div class="pf-sec">
      <div class="pf-sec-title">MATCHUP BREAKDOWN</div>
      ${tapeHTML(fa,fb,myF,mmA)}
    </div>
    ${locPF(fight,fa,fb)}${commPF(fight)}${offPF(fight,fa,fb)}${fight.venue?`<div class="pf-sec"><div class="pf-sec-title">VENUE</div>
      <div class="pf-row"><span class="pf-lbl">${fight.venue.name}</span><span class="pf-val" style="color:var(--orange)">${fight.attend.toLocaleString()} fans</span></div>
      <div class="pf-row"><span class="pf-lbl">Gate Revenue</span><span class="pf-val" style="color:var(--green)">+$${fight.revenue.toLocaleString()}</span></div>
    </div>`:''}
    ${myF&&!fight.neutral&&!isPromo()?planHTML(myF):''}
    <div style="display:flex;gap:8px;margin-top:6px">
      <button class="btn g" id="pf-go" style="flex:1;padding:10px;font-size:calc(15px * var(--fs,1))">▶ LET'S FIGHT</button>
      <button class="btn" id="pf-cancel" style="padding:10px">CANCEL</button>
    </div>`;
  if(isW(fa.dIdx)){const pb=document.getElementById('pf-body');pb.innerHTML=sheify(pb.innerHTML);}
  if(myF)planWire(document.getElementById('pf-body'),myF);
  document.getElementById('pf-bg').classList.add('on');
  document.getElementById('pf-go').onclick=()=>{document.getElementById('pf-bg').classList.remove('on');onOK();};
  document.getElementById('pf-cancel').onclick=()=>document.getElementById('pf-bg').classList.remove('on');
  document.querySelectorAll('#pf-body [data-obj]').forEach(b=>b.onclick=()=>{if(objectJudge(fight,+b.dataset.obj)){renderFin();showPreFight(fa,fb,fight,onOK);}});
}

function showPressConf(result,fight){
  const myF=result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;if(!myF)return;
  const win=result.winner===myF&&!result.draw,ko=result.method==='KO';
  const opp=result.fa===myF?result.fb:result.fa;
  document.getElementById('press-body').innerHTML=`
    <div class="press-f">${nbf(myF.nat)} "${myF.nick||myF.name}" ${myF.name}</div>
    <div class="press-q">${result.draw?QD[Math.floor(Math.random()*QD.length)](myF.name):getQ(myF,win,ko)}</div>
    <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-bottom:14px">
      ${result.nc?`No contest with ${opp.name} — ${result.stopReason}. Rest: ${myF.coolUntil-S.week}wks.`:result.draw?`${result.method} with ${opp.name}${cardsTxt(result)}. Rest: ${myF.coolUntil-S.week}wks.`:win?`Victory over ${opp.name} by ${result.method}. Now ranked #${myF.rank}.`:`Defeat to ${opp.name} by ${result.method}. Rest: ${myF.coolUntil-S.week}wks.`}
      ${(myF.streak||0)>=3?`<br/>🔥 Win streak: ${myF.streak}`:''}
    </div>
    <button class="btn ${win?'g':'r'}" onclick="document.getElementById('press-bg').classList.remove('on')" style="width:100%;padding:8px">CLOSE</button>`;
  if(isFem(myF)){const pb=document.getElementById('press-body');pb.innerHTML=sheify(pb.innerHTML);}
  document.getElementById('press-bg').classList.add('on');
}

function runHUD(fa,fb,fight,onDone){
  showPreFight(fa,fb,fight,()=>startHUD(fa,fb,fight,onDone));
}

// Trainer advice — the same read the AI corner makes, explained in plain words
function cornerAdvice(fs,side){
  const s=fs.sides[side],o=fs.sides[side==='a'?'b':'a'];
  const next=fs.round+1;
  const mine=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.a:x.b),0);
  const theirs=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.b:x.a),0);
  const oName=o.f.name.split(' ').pop();
  if(fs.round===0){
    const t={SWARMER:'body',SLUGGER:'ko',OUTBOXER:'box',COUNTER:'box'}[s.f.styleKey]||'balanced';
    const why={body:`Get inside and break ${oName} down early — it pays off late.`,ko:`Your power is the weapon. Let your hands go and test his chin.`,box:`Use your skills, make him miss, bank the early rounds.`,balanced:`Settle in, find your range, fight your fight.`}[t];
    return{t,why};
  }
  if(next>=10&&theirs-mine>=3)return{t:'ko',why:`We're well behind on the cards. You need the knockout.`};
  if(s.h<32)return mine<theirs&&next>=9?{t:'ko',why:`You're hurt AND behind — it's now or never.`}:{t:'box',why:`You're hurt. Tighten up, hold if you need to, survive this round.`};
  if(o.h<38)return{t:'ko',why:`${oName} is hurt! Step on the gas and finish him.`};
  if(o.kd>0&&o.h<55)return{t:'ko',why:`He's been down — he's there to be taken.`};
  if(next>=9&&mine-theirs>=2)return{t:'box',why:`We're ahead. Don't get careless — box and bank the rounds.`};
  if(o.sta<45)return{t:'body',why:`He's tiring. Go downstairs and take what's left of his legs.`};
  if(s.sta<40)return{t:'box',why:`You're gassed. Box smart and get your wind back.`};
  if(next<=4&&s.f.styleKey==='SWARMER')return{t:'body',why:`Keep investing in the body — it'll pay off late.`};
  return{t:'balanced',why:`It's close. Stick to the plan and keep working.`};
}

function startHUD(fa,fb,fight,onDone){
  const fsx=createFight(fa,fb,fight);
  const hud=document.getElementById('hud');hud.classList.add('on');hud.scrollTop=0;
  hud.dataset.live='1';
  const bill=fightBill(fight);
  const tf=bill.title;
  const mySide=fight.neutral?null:fa.myFighter?'a':fb.myFighter?'b':null;
  const myF=mySide?fsx.sides[mySide].f:null;
  let myTactic='balanced',myPace='steady',planAuto=false;
  const tKeys=isBoxer()?[...TACTIC_KEYS,'clinch']:TACTIC_KEYS;

  const titleEl=document.getElementById('hud-title');
  titleEl.textContent=(bill.label?bill.label+'  ·  ':'')+DIVS[fa.dIdx].name.toUpperCase()+' BOUT'+(bill.ppv?'  ·  📺 PPV':'');
  titleEl.className='hud-title'+(tf?' tg':'');
  document.getElementById('hud-sub').innerHTML=`${nbf(fa.nat)} "${fa.nick||''}" ${fa.name} <span class="hs-rec">(${recTxt(fa)})</span> &nbsp;vs&nbsp; ${nbf(fb.nat)} "${fb.nick||''}" ${fb.name} <span class="hs-rec">(${recTxt(fb)})</span>`;
  const tvx=fight.isMine?fightTV(fight):null;
  document.getElementById('hud-venue').textContent=(fight.venue?`★ ${fight.venue.name.toUpperCase()} — ${fight.attend.toLocaleString()} FANS`:'')+(tvx&&tvx.kind!=='none'?`${fight.venue?'  ·  ':''}📺 LIVE ON ${tvx.label.toUpperCase()}`:'');
  {const L=fsx.loc;if(L){const hv=document.getElementById('hud-venue');hv.innerHTML=`${flag(L.code)} LIVE FROM ${L.city.toUpperCase()}${crowdHUD(fsx)}`+(hv.textContent?'  ·  '+hv.innerHTML:'');}}
  document.getElementById('h-att').textContent=fight.venue?`${fight.attend.toLocaleString()} in attendance`:'';
  ['hnat-a','hnat-b'].forEach((id,i)=>document.getElementById(id).innerHTML=`${flag([fa,fb][i].nat.code,'lg')}${[fa,fb][i].nat.name.toUpperCase()}`);
  ['hpt-a','hpt-b'].forEach((id,i)=>document.getElementById(id).innerHTML=genAvatar([fa,fb][i]));
  ['hname-a','hname-b'].forEach((id,i)=>document.getElementById(id).textContent=[fa,fb][i].name);
  ['hrec-a','hrec-b'].forEach((id,i)=>{const f=[fa,fb][i];document.getElementById(id).innerHTML=recBig(f);});
  ['hnick-a','hnick-b'].forEach((id,i)=>document.getElementById(id).textContent=`"${[fa,fb][i].nick||''}"`);
  ['hmeta-a','hmeta-b'].forEach((id,i)=>{const f=[fa,fb][i];document.getElementById(id).textContent=`${STYLES[f.styleKey||'BOXER_P'].name}${f.campFocus?' · '+f.campFocus.toUpperCase()+' CAMP':''}`;});
  ['hmor-a','hmor-b'].forEach((id,i)=>{const f=[fa,fb][i];document.getElementById(id).textContent=f.myFighter?`Morale: ${mLbl(f.morale||60)}`:''});
  document.getElementById('hlog').innerHTML='';
  document.getElementById('h-result').style.display='none';
  document.getElementById('h-close').style.display='none';
  document.getElementById('scorecard').style.display='none';
  document.getElementById('pfs').style.display='none';
  document.getElementById('hsc-a').textContent='—';document.getElementById('hsc-b').textContent='—';
  document.getElementById('hrnd').textContent='1';
  ['hhp-a','hhp-b'].forEach(id=>document.getElementById(id).style.width='100%');
  document.getElementById('hst-a').style.width=fsx.sides.a.sta+'%';
  document.getElementById('hst-b').style.width=fsx.sides.b.sta+'%';

  ['corner-panel-wrap','momentum-display','punch-counter','analytics-wrap','ring-wrap'].forEach(id=>document.getElementById(id)?.remove());
  if(window.__ring){try{window.__ring.stop();}catch(e){}window.__ring=null;}
  try{bigFightLines(fa,fb,fight).forEach(l=>logLine('intro',l));}catch(e){}
  try{broadcastIntro(fsx,fight,bill).forEach(l=>logLine('intro',l));}catch(e){console.error(e);}
  try{SFX.walkout(!!tf||fnBig(fa,fb,fight));}catch(e){}

  const last=f=>f.name.split(' ').pop();
  const momWrap=document.createElement('div');
  momWrap.id='momentum-display';momWrap.className='momentum-wrap';
  momWrap.innerHTML=`<div class="momentum-title"><span style="color:var(--blue)">${last(fa)}</span><span style="color:var(--dim)">ROUND MOMENTUM</span><span style="color:var(--red)">${last(fb)}</span></div><div class="momentum-row" id="mom-row"></div>`;
  hud.insertBefore(momWrap,document.getElementById('hlog'));
  let ring=null;
  if(lsGet('shq_ring','1')!=='0'){try{ring=makeRing(fa,fb,fight);window.__ring=ring;hud.insertBefore(ring.el,momWrap);ring.start();}catch(e){console.error(e);ring=null;}}

  const pcWrap=document.createElement('div');pcWrap.id='punch-counter';pcWrap.className='punch-counter';
  pcWrap.innerHTML=`<div class="pc-side left"><div class="pc-name">${last(fa)}</div><div class="pc-stat blue" id="pc-landed-a">0</div><div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)" id="pc-acc-a">0%</div></div>
    <div class="pc-center"><div class="pc-label">LANDED</div><div class="pc-bar"><div class="pc-bar-a" id="pc-bar-a" style="width:50%"></div><div class="pc-bar-b" id="pc-bar-b" style="width:50%"></div></div><div class="pc-label" style="margin-top:4px">ACCURACY</div></div>
    <div class="pc-side right"><div class="pc-name">${last(fb)}</div><div class="pc-stat red" id="pc-landed-b">0</div><div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim)" id="pc-acc-b">0%</div></div>`;
  hud.insertBefore(pcWrap,document.getElementById('hlog'));

  const run={a:{thrown:0,landed:0},b:{thrown:0,landed:0}};
  function updatePunchCounter(){
    const total=run.a.landed+run.b.landed||1;
    const pA=Math.round((run.a.landed/total)*100);
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
    set('pc-landed-a',run.a.landed);set('pc-landed-b',run.b.landed);
    set('pc-acc-a',run.a.thrown?Math.round(run.a.landed/run.a.thrown*100)+'%':'0%');
    set('pc-acc-b',run.b.thrown?Math.round(run.b.landed/run.b.thrown*100)+'%':'0%');
    const ba=document.getElementById('pc-bar-a'),bb=document.getElementById('pc-bar-b');
    if(ba)ba.style.width=pA+'%';if(bb)bb.style.width=(100-pA)+'%';
  }
  function logLine(cls,text,html){
    const el=document.createElement('div');el.className=cls;
    if(html)el.innerHTML=html;else el.textContent=text;
    document.getElementById('hlog').prepend(el);
  }

  function beginRound(){
    const tA=mySide==='a'?myTactic:aiTactic(fsx,'a');
    const tB=mySide==='b'?myTactic:aiTactic(fsx,'b');
    if(mySide&&isBoxer())fsx.sides[mySide].pace=myPace;
    const ev=fightRound(fsx,tA,tB);
    if(!ev){endFight();return;}
    document.getElementById('hrnd').textContent=ev.round;
    try{SFX.roundStart();}catch(e){}
    try{ring&&ring.bell(ev.round);}catch(e){}
    document.getElementById('hud-sub').textContent=`ROUND ${ev.round} OF ${fsx.maxR||12}`;
    logLine('','',`<div style="border-top:1px solid #2a2a2a;margin-top:4px;padding-top:4px;font-size:calc(12px * var(--fs,1));letter-spacing:.5px;color:var(--gold)">🔔 ROUND ${ev.round} &nbsp;·&nbsp; <span style="color:var(--blue)">${last(fa)}: ${TACTICS[tA].name}</span> &nbsp;·&nbsp; <span style="color:var(--red)">${last(fb)}: ${TACTICS[tB].name}</span></div>`);
    let i=0;
    (function step(){
      if(i>=ev.exchanges.length){endRound(ev);return;}
      const ex=ev.exchanges[i++];
      const cls={kd:'kd',cut:'cut',stop:'stop',swing:'swing',foul:'foul',cm:'cm'}[ex.type]||((ex.act||'').includes('!')?'big':'norm');
      logLine(cls,`RD ${ev.round}: ${isW(fa.dIdx)?sheify(ex.act):ex.act}`);
      run[ex.by].thrown+=ex.thrown||0;run[ex.by].landed+=ex.landed||0;
      updatePunchCounter();
      try{SFX.hit(ex);}catch(e){}
      try{ring&&ring.exch(ex,hudSpd/5);}catch(e){}
      document.getElementById('hhp-a').style.width=ex.hA+'%';document.getElementById('hhp-b').style.width=ex.hB+'%';
      document.getElementById('hst-a').style.width=ex.stA+'%';document.getElementById('hst-b').style.width=ex.stB+'%';
      setTimeout(step,hudSpd/(ex.type==='kd'||ex.type==='stop'?2:5));
    })();
  }

  function endRound(ev){
    document.getElementById('hhp-a').style.width=ev.hA+'%';document.getElementById('hst-a').style.width=ev.stA+'%';
    document.getElementById('hhp-b').style.width=ev.hB+'%';document.getElementById('hst-b').style.width=ev.stB+'%';
    if(ev.judgeA){document.getElementById('hsc-a').textContent=ev.cA;document.getElementById('hsc-b').textContent=ev.cB;}
    if(ev.judgeA){
      const aWon=ev.judgeA>ev.judgeB;
      logLine('','',`<div style="font-size:calc(12px * var(--fs,1));color:var(--dim);display:flex;justify-content:space-between"><span style="color:${ev.judgeA===ev.judgeB?'var(--dim2)':aWon?'var(--blue)':'var(--red)'}">${ev.judgeA===ev.judgeB?'Even round on the cards':`${aWon?last(fa):last(fb)} takes the round${Math.abs(ev.judgeA-ev.judgeB)>1?' — '+Math.max(ev.judgeA,ev.judgeB)+'-'+Math.min(ev.judgeA,ev.judgeB)+'!':''}`}${ev.ded?` <span style="color:#ff9200">(point deducted from ${ev.ded.a?last(fa):last(fb)})</span>`:''}</span><span>Judge A: ${ev.judgeA}-${ev.judgeB}</span></div>`);
    }
    updateMomentum();
    try{ring&&ring.rest();}catch(e){}
    if(fsx.winner||fsx.round>=(fsx.maxR||12)){setTimeout(endFight,fsx.winner?1400:800);return;}
    showCornerPanel(ev);
  }

  function endFight(){
    hud.dataset.live='';if(mySide)ftAfter();
    try{SFX.finish(fsx,!!(myF&&fsx.winner===myF));}catch(e){}
    try{ring&&ring.finish(fsx.winner?(fsx.winner===fa?'a':'b'):null,/KO/.test(fsx.method||''));}catch(e){}
    finishHUD(finalizeFight(fsx),fight,onDone);
  }

  function updateMomentum(){
    const row=document.getElementById('mom-row');if(!row)return;
    row.innerHTML=fsx.evts.filter(ev=>ev.judgeA).map(ev=>`<div class="momentum-seg ${ev.judgeA>ev.judgeB?'a-dom':ev.judgeB>ev.judgeA?'b-dom':'even'}" title="Round ${ev.round}"></div>`).join('');
  }

  function statusLine(k){
    const s=fsx.sides[k];
    const hp=Math.round(s.h),st=Math.round(s.sta);
    const tag=hp<35?'<span style="color:var(--red)">HURT</span>':hp<60?'<span style="color:var(--gold)">WORN</span>':'<span style="color:var(--green)">FRESH</span>';
    return `${tag} · HP ${hp} · Stamina ${st}${s.cut?` · <span style="color:#ff6688">🩸 ${s.cutSev>=3?'BAD CUT':'CUT'}</span>`:''}${s.swell>=2?' · <span style="color:#ff6688">👁 EYE CLOSING</span>':s.swell>=1?' · <span style="color:#ff6688">👁 SWELLING</span>':''}${s.kd?` · <span style="color:#ffcc00">${s.kd} KD</span>`:''}${fsx.fouls&&fsx.fouls[k].ded?` · <span style="color:#ff9200">−${fsx.fouls[k].ded} PT</span>`:fsx.fouls&&fsx.fouls[k].warn?` · <span style="color:#ff9200">⚠ WARNED</span>`:''}${s.body>12?' · body hurting':''}`;
  }

  function cornerCall(){return TACTICS[myTactic].name+(isBoxer()&&myPace!=='steady'?' · '+PACE[myPace].name:'');}
  function showCornerPanel(ev){
    document.getElementById('corner-panel-wrap')?.remove();
    const wrap=document.createElement('div');wrap.id='corner-panel-wrap';
    const pre=!ev;
    const nextRd=fsx.round+1;
    let cardStatus='';
    if(ev){
      const aHead=ev.cA>ev.cB,bHead=ev.cB>ev.cA;
      cardStatus=aHead?`<span style="color:var(--blue)">${last(fa)} ahead ${ev.cA}-${ev.cB}</span>`:bHead?`<span style="color:var(--red)">${last(fb)} ahead ${ev.cB}-${ev.cA}</span>`:'<span style="color:var(--dim)">Even on Judge A\'s card</span>';
    }
    if(!mySide){
      wrap.innerHTML=`<div class="corner-panel"><div class="corner-title">END OF ROUND ${ev.round}</div>
        <div class="corner-round-score">${cardStatus}</div>
        ${roundReport(fsx,ev,null)}
        <button class="corner-next" id="corner-next-btn">NEXT ROUND →</button></div>`;
    } else {
      const oppK=mySide==='a'?'b':'a';
      const adv=cornerAdvice(fsx,mySide);
      const hasPlan=planOn(myF),planT=hasPlan?planTactic(fsx,mySide):null;
      if(hasPlan)myTactic=planT;else if(pre)myTactic=adv.t;
      const oppLast=ev?TACTICS[fsx.sides[oppK].tactics[fsx.sides[oppK].tactics.length-1]]:null;
      wrap.innerHTML=`<div class="corner-panel">
        <div class="corner-title">${pre?'GAME PLAN':'CORNER'} — ${last(myF).toUpperCase()}</div>
        <div class="corner-round-score">${pre?'Before the opening bell':`After Round ${ev.round} of ${fsx.maxR||12} · ${cardStatus}`}</div>
        <div style="font-size:calc(13px * var(--fs,1));line-height:1.7;margin-bottom:8px;background:#191613;border-radius:3px;padding:6px 9px">
          <div><span style="color:var(--blue)">YOU</span> — ${statusLine(mySide)}</div>
          <div><span style="color:var(--red)">${last(fsx.sides[oppK].f).toUpperCase()}</span> — ${statusLine(oppK)}${oppLast?` · <span style="color:var(--dim)">his corner: ${oppLast.name}</span>`:''}</div>
        </div>
        ${ev?roundReport(fsx,ev,mySide):''}${ftTip(fsx,ev,mySide)}
        ${cutmanReport(fsx,mySide)}
        <div style="font-size:calc(13.5px * var(--fs,1));margin-bottom:9px;padding:6px 9px;border-left:3px solid var(--gold);background:#1a1400">🗣 <b style="color:var(--gold)">${trainerTitle(myF)}:</b> "${adv.why}" <span style="color:var(--dim)">— suggests ${TACTICS[adv.t].name}</span></div>
        ${hasPlan?`<div class="plan-line">📋 The plan (${PLAN_KEYS.find(x=>x[0]===planSlot(fsx,mySide))[1].toLowerCase()}): <b>${TACTICS[planT].name}</b> <button class="btn" id="plan-run">⏩ LET THE PLAN RUN</button></div>`:''}
        <div class="corner-choices cc${tKeys.length}">
          ${tKeys.map((k,i)=>{const t=TACTICS[k];return `<div class="corner-btn ${k===myTactic?'selected':''}" data-corner="${k}">
            <span class="corner-btn-icon">${t.icon}</span>
            <div class="corner-btn-name">${t.name}</div>
            <div class="corner-btn-desc">${t.desc}</div>
            <div class="corner-btn-effect ${k==='ko'?'neg':'pos'}">${t.fx}</div>
            <div style="font-size:calc(11.5px * var(--fs,1));color:var(--dim);margin-top:4px">Key ${i+1}</div>
          </div>`;}).join('')}
        </div>
        ${isBoxer()?`<div class="pace-row"><span class="pace-lbl">PACE</span>${Object.entries(PACE).map(([k,p])=>`<button class="pace-btn ${k===myPace?'selected':''}" data-pace="${k}" title="${p.desc}">${p.icon} ${p.name}</button>`).join('')}<span class="pace-desc" id="pace-desc">${PACE[myPace].desc}</span></div>`:''}
        <button class="corner-next" id="corner-next-btn">${pre?'🔔 RING THE BELL':'NEXT ROUND'} → <span style="font-size:calc(13px * var(--fs,1));opacity:.7">(${cornerCall()})</span></button>
      </div>`;
    }
    hud.appendChild(wrap);ftWire(wrap);
    hud.scrollTop=hud.scrollHeight;
    // the ring stays pinned at the top: don't let it cover the start of the corner panel
    const rw=document.getElementById('ring-wrap');
    if(rw){const over=rw.getBoundingClientRect().bottom-wrap.getBoundingClientRect().top;if(over>-6)hud.scrollTop-=over+6;}
    wrap.querySelectorAll('.corner-btn').forEach(btn=>{
      btn.onclick=()=>{
        myTactic=btn.dataset.corner;
        wrap.querySelectorAll('.corner-btn').forEach(b=>b.classList.toggle('selected',b===btn));
        document.getElementById('corner-next-btn').innerHTML=`${pre?'🔔 RING THE BELL':'NEXT ROUND'} → <span style="font-size:calc(13px * var(--fs,1));opacity:.7">(${cornerCall()})</span>`;
      };
    });
    wrap.querySelectorAll('.pace-btn').forEach(btn=>{
      btn.onclick=()=>{
        myPace=btn.dataset.pace;
        wrap.querySelectorAll('.pace-btn').forEach(b=>b.classList.toggle('selected',b===btn));
        document.getElementById('pace-desc').textContent=PACE[myPace].desc;
        document.getElementById('corner-next-btn').innerHTML=`${pre?'🔔 RING THE BELL':'NEXT ROUND'} → <span style="font-size:calc(13px * var(--fs,1));opacity:.7">(${cornerCall()})</span>`;
      };
    });
    document.getElementById('corner-next-btn').onclick=()=>{wrap.remove();beginRound();};
    const pr=document.getElementById('plan-run');if(pr)pr.onclick=()=>{planAuto=true;myTactic=planTactic(fsx,mySide);wrap.remove();beginRound();};
    if(planAuto&&mySide&&planOn(myF)){myTactic=planTactic(fsx,mySide);wrap.remove();setTimeout(beginRound,hudSpd/3);}
  }

  if(mySide)showCornerPanel(null);else beginRound();
}

function finishHUD(result,fight,onDone){
  // Remove stale corner panel
  document.getElementById('corner-panel-wrap')?.remove();
  // Show scorecard first
  buildSC(result);
  // Analytics below scorecard
  buildAnalytics(result,fight);
  try{document.querySelector('#analytics-wrap .analytics-panel')?.insertAdjacentHTML('beforeend',punchStatsHTML(result));
    const hl=document.getElementById('hlog');broadcastResult(result,fight).forEach(l=>{const el=document.createElement('div');el.className='intro ann';el.textContent=l;hl.prepend(el);});}catch(e){console.error(e);}
  buildPFS(result,fight);
  const myF=fight.neutral?null:result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;
  const tw=myF&&!result.draw&&result.winner===myF&&S.belts[myF.dIdx].some(b=>b&&b.hId===result.loser.id);
  const resEl=document.getElementById('h-result');
  if(result.nc){resEl.textContent=`🚫 NO CONTEST — ${(result.stopReason||'').toUpperCase()} · RD ${result.koRnd}`;resEl.className='h-result draw';}
  else if(result.draw){resEl.textContent=`🤝 IT'S A ${result.tech?'TECHNICAL ':''}DRAW — ${result.method.toUpperCase()}${cardsTxt(result)}${[result.fa,result.fb].some(f=>holdsBeltIn(f,f.dIdx))?' · THE CHAMPION RETAINS':''}`;resEl.className='h-result draw';}
  else{resEl.textContent=`${result.winner.nat.code} ${result.winner.name.toUpperCase()} WINS — ${result.method.toUpperCase()}${cardsTxt(result)}${result.koRnd?` · RD ${result.koRnd}`:''}${result.stopReason&&result.method==='TKO'?` (${result.stopReason.toUpperCase()})`:''}`;
  resEl.className='h-result '+(tw?'tw':result.winner===result.fa?'win':'loss');}
  resEl.style.display='block';
  const cl=document.getElementById('h-close');cl.style.display='block';
  cl.onclick=()=>{
    document.getElementById('hud').classList.remove('on');
    document.getElementById('corner-panel-wrap')?.remove();
    document.getElementById('momentum-display')?.remove();
    document.getElementById('punch-counter')?.remove();
    document.getElementById('analytics-wrap')?.remove();
    if(myF&&!fight.dream)setTimeout(()=>showPressConf(result,fight),200);
    onDone(result);
  };
  // Scroll to show result + scorecard
  setTimeout(()=>{const h=document.getElementById('hud'),dec=isDec(result.method),t=dec?document.getElementById('scorecard'):document.getElementById('h-result'),rw=document.getElementById('ring-wrap');
    if(rw)rw.classList.add('done');   // unpin: the result and scorecards need the whole screen
    h.scrollTop=Math.max(0,h.scrollTop+t.getBoundingClientRect().top-h.getBoundingClientRect().top-(dec?10:40));},100);
}

function buildAnalytics(result,fight){
  // Remove existing analytics
  document.getElementById('analytics-wrap')?.remove();
  const myF=result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;
  const wrap=document.createElement('div');wrap.id='analytics-wrap';

  const fa=result.fa,fb=result.fb;
  const pA=result.punchesA,pB=result.punchesB;
  const accA=pA.thrown>0?Math.round((pA.landed/pA.thrown)*100):0;
  const accB=pB.thrown>0?Math.round((pB.landed/pB.thrown)*100):0;
  const aLandedMore=pA.landed>pB.landed;
  const bLandedMore=pB.landed>pA.landed;

  // Camp contribution note
  let campNote='';
  if(myF?.campFocus){
    const contrib=myF.campFocus==='power'?'+12% power output':myF.campFocus==='speed'?'+8% speed / accuracy':'+10% stamina retention';
    campNote=`<div class="camp-contribution">💪 <strong>${myF.campFocus.toUpperCase()} CAMP</strong> active — ${contrib} for ${myF.name}.</div>`;
  }
  // Corner calls made during the fight
  let callsNote='';
  if(myF){
    const calls=(myF===fa?result.tacticsA:result.tacticsB)||[];
    if(calls.length){
      const counts={};calls.forEach(c=>counts[c]=(counts[c]||0)+1);
      callsNote=`<div class="camp-contribution" style="margin-top:6px">🗣 <strong>YOUR CORNER CALLS</strong> — ${Object.entries(counts).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`${v}× ${TACTICS[k].name}`).join(' · ')}</div>`;
    }
  }

  wrap.innerHTML=`<div class="analytics-panel">
    <div class="analytics-title">
      <span>FIGHT ANALYTICS</span>
      <span style="font-size:calc(13px * var(--fs,1));color:var(--dim);letter-spacing:1px">${result.method.toUpperCase()}</span>
    </div>
    <!-- Momentum chart -->
    <div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;font-size:calc(12px * var(--fs,1));color:var(--dim);margin-bottom:4px">
        <span style="color:var(--blue)">${fa.name.split(' ').pop()}</span>
        <span>ROUND DOMINANCE</span>
        <span style="color:var(--red)">${fb.name.split(' ').pop()}</span>
      </div>
      <canvas class="momentum-canvas" id="analytics-momentum" width="460" height="60"></canvas>
    </div>
    <!-- Punch stats -->
    <div class="analytics-cols">
      <div class="analytics-col">
        <div class="analytics-col-name" style="color:var(--blue)">${fa.name} ${fa.myFighter?'(YOUR FIGHTER)':''}</div>
        <div class="analytics-stat"><span>Punches thrown</span><span class="analytics-stat-val">${pA.thrown}</span></div>
        <div class="analytics-stat"><span>Punches landed</span><span class="analytics-stat-val ${aLandedMore?'better':''}">${pA.landed}</span></div>
        <div class="analytics-stat"><span>Accuracy</span><span class="analytics-stat-val ${accA>accB?'better':''}">${accA}%</span></div>
        <div class="analytics-stat"><span>Rounds won (Judge A)</span><span class="analytics-stat-val">${result.evts.filter(ev=>ev.judgeA>ev.judgeB).length}</span></div>
        <div class="analytics-stat"><span>Knockdowns scored</span><span class="analytics-stat-val">${result.kdB||0}</span></div>
      </div>
      <div class="analytics-col">
        <div class="analytics-col-name" style="color:var(--red)">${fb.name} ${fb.myFighter?'(YOUR FIGHTER)':''}</div>
        <div class="analytics-stat"><span>Punches thrown</span><span class="analytics-stat-val">${pB.thrown}</span></div>
        <div class="analytics-stat"><span>Punches landed</span><span class="analytics-stat-val ${bLandedMore?'better':''}">${pB.landed}</span></div>
        <div class="analytics-stat"><span>Accuracy</span><span class="analytics-stat-val ${accB>accA?'better':''}">${accB}%</span></div>
        <div class="analytics-stat"><span>Rounds won (Judge A)</span><span class="analytics-stat-val">${result.evts.filter(ev=>ev.judgeB>ev.judgeA).length}</span></div>
        <div class="analytics-stat"><span>Knockdowns scored</span><span class="analytics-stat-val">${result.kdA||0}</span></div>
      </div>
    </div>
    ${campNote}
    ${callsNote}
  </div>`;

  // Insert after scorecard so order is: scorecard → analytics
  const sc=document.getElementById('scorecard');
  if(sc&&sc.nextSibling){sc.parentNode.insertBefore(wrap,sc.nextSibling);}
  else{document.getElementById('hud').appendChild(wrap);}

  // Draw momentum canvas
  requestAnimationFrame(()=>{
    const canvas=document.getElementById('analytics-momentum');if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const w=canvas.offsetWidth||460,h=60;canvas.width=w;canvas.height=h;
    const evts=result.evts;const segW=w/Math.max(evts.length,1);
    evts.forEach((ev,i)=>{
      const aWon=ev.judgeA>ev.judgeB,bWon=ev.judgeB>ev.judgeA;
      const x=i*segW;const bh=h*0.85;
      if(aWon){ctx.fillStyle='rgba(0,200,255,.65)';ctx.fillRect(x,h-bh,segW-1,bh);}
      else if(bWon){ctx.fillStyle='rgba(255,51,51,.65)';ctx.fillRect(x,h-bh,segW-1,bh);}
      else{ctx.fillStyle='rgba(100,100,100,.3)';ctx.fillRect(x,h*.3,segW-1,h*.4);}
      // Round number
      ctx.fillStyle='rgba(255,255,255,.4)';ctx.font='11px monospace';ctx.textAlign='center';
      ctx.fillText(ev.round,x+segW/2,h-2);
    });
  });
}

function buildPFS(result,fight){
  const myF=result.fa.myFighter?result.fa:result.fb.myFighter?result.fb:null;
  if(!myF||!fight.isMine){document.getElementById('pfs').style.display='none';return;}
  const st=settleFight(fight,result);
  const sg=v=>v>0?'+'+money(v):v<0?money(v):'—';
  const rows=[{l:`${myF.name}'s purse${fight.weightMiss?' (docked 15% — missed weight)':''}`,v:money(fight.purse),c:''}];
  st.lines.forEach(L=>rows.push({l:L.l,v:sg(L.v),c:L.v>0?'e':L.v<0?'s':''}));
  rows.push({l:'TOTAL TO SYNDICATE HQ',v:sg(st.total),c:st.total>=0?'e':'s'});
  document.getElementById('pfs-rows').innerHTML=rows.map(r=>`<div class="pfs-row"><span class="pfs-l">${r.l}</span><span class="pfs-v ${r.c}">${r.v}</span></div>`).join('');
  document.getElementById('pfs').style.display='block';
}

function buildSC(result){
  document.getElementById('sc-method').textContent=result.method.toUpperCase();
  const{judges,fa,fb,koRnd}=result;
  const aS=fa.name.split(' ').pop()||fa.name,bS=fb.name.split(' ').pop()||fb.name;
  let html=`<div class="sc-row head"><div class="rd">RD</div>
    <div style="color:var(--blue)">J.A</div><div style="color:var(--blue)">J.B</div><div style="color:var(--blue)">J.C</div>
    <div style="color:var(--red)">J.A</div><div style="color:var(--red)">J.B</div><div style="color:var(--red)">J.C</div></div>
  <div class="sc-row head" style="font-size:calc(11.5px * var(--fs,1));background:#191613"><div></div>
    <div style="color:var(--blue)">${aS}</div><div style="color:var(--blue)">${aS}</div><div style="color:var(--blue)">${aS}</div>
    <div style="color:var(--red)">${bS}</div><div style="color:var(--red)">${bS}</div><div style="color:var(--red)">${bS}</div></div>`;
  judges[0].rounds.forEach((_,r)=>{
    html+=`<div class="sc-row data"><div class="rd">${r+1}</div>`;
    for(let j=0;j<3;j++){const s=judges[j].rounds[r].a;html+=`<div class="${s===10?'w':''}">${s}</div>`;}
    for(let j=0;j<3;j++){const s=judges[j].rounds[r].b;html+=`<div class="${s===10?'w':''}">${s}</div>`;}
    html+=`</div>`;
  });
  const wA=result.winner===fa,dr=!!result.draw;
  html+=`<div class="sc-row tot"><div class="rd">TOT</div>`;
  for(let j=0;j<3;j++)html+=`<div class="${dr?(judges[j].tA>judges[j].tB?'wt':'lt'):wA?'wt':'lt'}">${judges[j].tA}</div>`;
  for(let j=0;j<3;j++)html+=`<div class="${dr?(judges[j].tB>judges[j].tA?'wt':'lt'):!wA?'wt':'lt'}">${judges[j].tB}</div>`;
  html+=`</div>`;
  html+=officialsSC(result);
  if(koRnd)html+=`<div style="padding:5px 10px;font-size:calc(12px * var(--fs,1));color:var(--gold);font-family:'Share Tech Mono',monospace">★ Stopped Round ${koRnd}</div>`;
  document.getElementById('sc-grid').innerHTML=html;
  document.getElementById('scorecard').style.display='block';
}

document.querySelectorAll('.spd-btn').forEach(btn=>{
  btn.onclick=()=>{
    applySpeed(parseInt(btn.dataset.spd));
  };
});

