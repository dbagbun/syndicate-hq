// ═══════════════════════════════════════════════
// RIVALRIES — great fights breed hatred; one apiece demands a decider
// ═══════════════════════════════════════════════
function rivalryOf(a,b){
  const r=h2hOf(a,b),heat=feudHeat(a,b);
  let lbl=null;
  if(r.n>=3&&r.wa&&r.wb)lbl='TRILOGY';
  else if(r.n===2&&r.wa===1&&r.wb===1)lbl='ONE APIECE';
  else if(r.n>=2||heat>=40)lbl='RIVALRY';
  else if(heat>=10)lbl='BAD BLOOD';
  return lbl?{lbl,n:r.n,wa:r.wa,wb:r.wb,dr:r.dr,heat}:null;
}
const rivalBonus=(a,b)=>{const r=h2hOf(a,b);if(!r.n)return 0;return Math.min(14,r.n*3+(r.wa&&r.wb?5:0)+(r.dr?2:0));};
// how much did that fight add to the hatred?
function rivalAfter(fa,fb,res){
  if(!res||res.nc)return;
  let q=0;
  if(res.kdA&&res.kdB)q+=12;                                   // down and up, both of them
  if((res.kdA||0)+(res.kdB||0)>=3)q+=5;
  if(res.draw)q+=14;
  if(isDec(res.method)&&!res.draw&&res.judges&&res.judges.length>=3){
    const sg=res.judges.map(j=>Math.sign(j.tA-j.tB));if(new Set(sg).size>1)q+=10;      // a split card
  }
  if(!res.draw&&(res.method==='KO'||res.method==='TKO')&&(res.koRnd||0)>=10)q+=8;     // late drama
  if(res.deductions&&(res.deductions.a||res.deductions.b))q+=4;
  const n=rivalNo(fa,fb);if(n>=2)q+=6;
  if(!q)return;
  const before=feudHeat(fa,fb);addFeud(fa,fb,q);
  const x=(S.feuds||[]).find(z=>(z.a===fa.id&&z.b===fb.id)||(z.a===fb.id&&z.b===fa.id));
  if(x&&!x.born&&x.heat>=30){x.born=true;fMile(fa,'🔥',`Rivalry with ${fb.name} ignites`);fMile(fb,'🔥',`Rivalry with ${fa.name} ignites`);log(`🔥 It's becoming a RIVALRY — ${fa.name} and ${fb.name} can't stand each other, and everyone in boxing wants to see them again.`,(fa.myFighter||fb.myFighter)?'hot':'world');}
  // one apiece: the decider
  const r=h2hOf(fa,fb);
  if(r.n===2&&r.wa===1&&r.wb===1&&(fa.myFighter!==fb.myFighter)){
    const me=fa.myFighter?fa:fb,opp=me===fa?fb:fa;
    S.rivQ=S.rivQ||[];if(!S.rivQ.some(z=>z.me===me.id&&z.opp===opp.id)){
      S.rivQ.push({me:me.id,opp:opp.id,exp:S.week+30});
      log(`⚖ ONE APIECE. ${me.name} vs ${opp.name} is 1–1 — the public demands the decider.`,(me.myFighter)?'hot':'world');}
  }
}
const rivalNo=(a,b)=>((S.h2h||{})[pairKey(a,b)]||[]).length;
function rivalryTick(){
  S.rivQ=(S.rivQ||[]).filter(z=>{
    const me=fById(z.me),opp=fById(z.opp);if(!me||!opp||me.retired||opp.retired||!me.myFighter||S.week>z.exp)return false;
    if(S.week<(z.wait||0))return true;
    if(opp.stable===me.stable)return false;
    const done=grudgeOffer(me,opp,'neutral',1.45,'trilogy',false,'DECIDER');
    if(done)log(`🔥 The decider is on the table: ${me.name} vs ${opp.name} III. Both sides want it.`,'hot');
    else z.wait=S.week+2;
    return !done;
  });
}
function rivalTable(){
  const seen=new Set(),rows=[];
  Object.keys(S.h2h||{}).forEach(k=>{const[a,b]=k.split('-').map(Number),A=fById(a),B=fById(b);if(!A||!B||A.retired&&B.retired)return;
    const rv=rivalryOf(A,B);if(rv&&rv.n>=1&&!seen.has(k)){seen.add(k);rows.push({A,B,rv,mine:A.myFighter||B.myFighter,score:rv.n*10+rv.heat+((A.myFighter||B.myFighter)?100:0)});}});
  (S.feuds||[]).forEach(x=>{const A=fById(x.a),B=fById(x.b);if(!A||!B)return;const k=pairKey(A,B);if(seen.has(k))return;const rv=rivalryOf(A,B);if(rv){seen.add(k);rows.push({A,B,rv,mine:A.myFighter||B.myFighter,score:rv.heat+((A.myFighter||B.myFighter)?100:0)});}});
  return rows.sort((x,y)=>y.score-x.score).slice(0,10);
}

// ═══════════════════════════════════════════════
// RIVAL PROMOTERS & BIDDING WARS — the big free agents go to auction
// ═══════════════════════════════════════════════
const PROMO_FOCUS=['stars','prospects','balanced'],PROMO_GREED={stars:1.45,prospects:1.0,balanced:1.2};
function promoInit(){
  if(S.promo&&Object.keys(S.promo).length)return;
  S.promo={};
  RIVALS.forEach((n,i)=>{const fc=PROMO_FOCUS[i%3];S.promo[n]={cash:140000+rnd(360000),focus:fc,greed:PROMO_GREED[fc]*(.9+Math.random()*.25),signed:0,spent:0};});
}
const auctionOf=f=>(S.auctions||[]).find(a=>a.fid===f.id&&!a.done);
function bidScore(f,b){return offerScore(fighterAsk(f,'sign'),b);}
function auctionOpen(f){
  promoInit();S.auctions=S.auctions||[];
  if(!f||f.myFighter||f.stable||f.retired||auctionOf(f))return;
  const v=fighterValue(f);
  if(!(v>=7000||(f.age<=24&&potOf(f)>=80)))return;
  const ask=fighterAsk(f,'sign');
  const pool=Object.keys(S.promo).filter(n=>{const P=S.promo[n];
    return P.cash>=ask.bonus*.7&&(P.focus!=='prospects'||f.age<=25)&&(P.focus!=='stars'||f.rank<=15||(f.starPower||0)>=20);});
  if(!pool.length)return;
  const bidders=pool.sort(()=>Math.random()-.5).slice(0,Math.min(pool.length,2+rnd(2)));
  const A={id:++S.decSeq,fid:f.id,open:S.week,closes:S.week+3+rnd(2),bidders,top:null,bids:[],done:false,engaged:false};
  S.auctions.push(A);
  auctionRound(A);
  log(`🔨 BIDDING WAR: ${f.name} (${DIVS[f.dIdx].name} #${f.rank}, age ${f.age}) is a free agent — ${bidders.join(', ')} ${bidders.length>1?'are':'is'} circling. Bids close ${wkTxt(A.closes)}.`,'hot');
}
function auctionRound(A){
  const f=fById(A.fid);if(!f)return;const ask=fighterAsk(f,'sign');
  A.bidders.slice().sort(()=>Math.random()-.5).forEach(n=>{
    const P=S.promo[n];if(!P||(A.top&&A.top.by===n)||Math.random()<.25)return;
    const cap=Math.min(P.cash*.55,ask.bonus*P.greed);
    let bid={by:n,bonus:Math.round(ask.bonus*(.72+Math.random()*.18)/500)*500,cut:Math.max(.12,Math.round((ask.maxCut-.005-Math.random()*.03)*100)/100),wage:Math.round(ask.wage*(.92+Math.random()*.2)/10)*10,fights:ask.fights};
    if(A.top){let tries=0;bid.bonus=Math.max(bid.bonus,Math.round(A.top.bonus*1.05/500)*500);
      while(bidScore(f,bid)<=bidScore(f,A.top)&&tries++<8)bid.bonus=Math.round(bid.bonus*1.06/500)*500;
      if(bidScore(f,bid)<=bidScore(f,A.top))return;}
    if(bid.bonus>cap){A.bidders=A.bidders.filter(x=>x!==n);return;}      // priced out
    A.top=bid;A.bids.unshift({...bid,wk:S.week});
  });
}
function auctionClose(A,why){
  A.done=true;const f=fById(A.fid);if(!f)return;
  if(f.stable||f.myFighter)return;                                  // signed elsewhere in the meantime
  if(!A.top){log(`🔨 Nobody met ${f.name}'s price. He stays on the market.`,'world');return;}
  const P=S.promo[A.top.by];
  f.stable=A.top.by;f.contract={until:S.week+40+A.top.fights*14};f.rivalInterest=false;
  if(P){P.cash=Math.max(0,P.cash-A.top.bonus);P.signed++;P.spent+=A.top.bonus;}
  const lost=A.engaged;
  log(`🔨 ${f.name} signs with ${A.top.by} for ${money(A.top.bonus)} up front${lost?' — you were outbid':''}.`,lost?'red':f.rank<=10?'blue':'world');
  if(lost)toast(`🔨 Outbid — ${f.name} goes to ${A.top.by}`,'r',5000);
}
function auctionWon(f){
  const A=auctionOf(f);if(!A)return;
  A.done=true;
  log(`🔨 YOU WIN THE BIDDING WAR for ${f.name}${A.bidders.length?`, beating ${A.bidders.join(' and ')}`:''}${A.top?` (their best: ${money(A.top.bonus)})`:''}.`,'hot');
  gainRep(1);S.warsWon=(S.warsWon||0)+1;fMile(f,'🔨',`Won in a bidding war${A.top?' (best rival bid '+money(A.top.bonus)+')':''}`);
}
function promoTick(){
  promoInit();
  Object.values(S.promo).forEach(P=>{P.cash=Math.min(900000,P.cash+3000+rnd(7000));if(Math.random()<.02)P.cash+=60000+rnd(60000);});
  (S.auctions||[]).forEach(A=>{if(A.done)return;const f=fById(A.fid);
    if(!f||f.stable||f.myFighter||f.retired){A.done=true;return;}
    if(S.week>=A.closes)auctionClose(A);else auctionRound(A);});
  S.auctions=(S.auctions||[]).filter(A=>!A.done||S.week-A.closes<8).slice(-40);
}
// the fighter's ask moves when he's got other bidders
function auctionAsk(f,a){
  const A=auctionOf(f);if(!A||!A.top||f.myFighter)return a;
  A.engaged=true;
  const t=A.top;
  a.bonus=Math.max(a.bonus,Math.round(t.bonus*1.05/500)*500);a.maxCut=Math.min(a.maxCut,t.cut);a.wage=Math.max(a.wage,Math.round(t.wage*1.05/10)*10);a.rival=t;
  return a;
}
function auctionInbox(items){
  if(isBoxer()||isPromo())return;
  (S.auctions||[]).filter(A=>!A.done).slice(0,2).forEach(A=>{const f=fById(A.fid);if(!f||f.stable)return;
    items.push({type:'wrn',icon:'🔨',title:`BIDDING WAR — ${f.name.toUpperCase()}`,
      desc:`${DIVS[f.dIdx].name} #${f.rank} · age ${f.age}. ${A.top?`Best bid: ${A.top.by} at ${money(A.top.bonus)} up front, ${pct(A.top.cut)} cut.`:'No bids yet.'} ${A.bidders.length} promoter${A.bidders.length>1?'s':''} still in. Closes ${wkTxt(A.closes)}.`,
      btns:[{l:'🔨 ENTER THE BIDDING',c:'g',fn:()=>openDeal(f,'sign')}]});});
}
function auctionHTML(){
  const L=(S.auctions||[]).filter(A=>!A.done&&fById(A.fid)&&!fById(A.fid).stable);
  if(!L.length)return '';
  return `<div class="ptitle" style="margin:12px 0 6px">🔨 BIDDING WARS — CLOSING SOON</div><div class="mk-wrap"><table class="mk-table"><thead><tr><th>FIGHTER</th><th>DIV</th><th>BEST BID</th><th>IN THE HUNT</th><th>CLOSES</th><th></th></tr></thead><tbody>`+
    L.map(A=>{const f=fById(A.fid);return `<tr><td>${nb(f.nat)} <a data-pf="${f.id}">${f.name}</a> ${phaseBadge(f)}</td><td>${DIVS[f.dIdx].abbr} #${f.rank}</td><td>${A.top?`<b style="color:var(--gold)">${money(A.top.bonus)}</b> · ${A.top.by}`:'—'}</td><td style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${A.bidders.join(', ')}</td><td>${wkShort(A.closes)}</td><td><button class="btn g" data-mk="deal:${f.id}">BID</button></td></tr>`;}).join('')+`</tbody></table></div>`;
}
function promoterHTML(){
  promoInit();
  const rows=Object.entries(S.promo).map(([n,P])=>{const roster=S.fighters.filter(f=>f.stable===n),champs=roster.reduce((t,f)=>t+getBelts(f.id).length,0);
    return {n,P,roster:roster.length,champs};}).sort((a,b)=>b.champs-a.champs||b.roster-a.roster);
  return `<div class="ptitle" style="margin:12px 0 6px">🏢 RIVAL PROMOTERS</div><div class="snote">Every promoter has a wallet and a type. Big spenders chase stars, others only bid for young talent. The best free agents go to auction for a few weeks — and whoever pays most, wins.</div>
    <div class="mk-wrap"><table class="mk-table"><thead><tr><th>PROMOTER</th><th>STYLE</th><th>WALLET</th><th>FIGHTERS</th><th>BELTS</th><th>SIGNED</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${r.n}</b></td><td>${r.P.focus==='stars'?'Chases stars':r.P.focus==='prospects'?'Young talent':'Balanced'}${r.P.greed>=1.35?' · big spender':r.P.greed<1.05?' · tight':''}</td><td style="color:${r.P.cash>250000?'var(--green)':r.P.cash<60000?'var(--red)':'var(--text)'}">${money(Math.round(r.P.cash/1000)*1000)}</td><td>${r.roster}</td><td>${r.champs||'—'}</td><td>${r.P.signed}</td></tr>`).join('')}</tbody></table></div>`;
}

// ═══════════════════════════════════════════════
// SOUND — all synthesised in the browser: bell, punches, crowd, knockdowns, the winner's sting
// ═══════════════════════════════════════════════
const SFX=(()=>{
  let ctx=null,master=null,crowd=null,on=true,lastHit=0,vol=.55;
  try{on=localStorage.getItem('shq_snd')!=='0';const v=parseFloat(localStorage.getItem('shq_vol'));if(v>=0&&v<=1)vol=v;}catch(e){}
  function ac(){
    if(!on)return null;
    try{
      if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();master=ctx.createGain();master.gain.value=vol;master.connect(ctx.destination);}
      if(ctx.state==='suspended')ctx.resume();
      return ctx;
    }catch(e){return null;}
  }
  function noiseBuf(c,sec){const n=Math.floor(c.sampleRate*sec),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b;}
  function tone(c,f,t0,dur,vol,type,f2){const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur);
    g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+dur+.05);}
  function burst(c,t0,dur,vol,freq,q){const s=c.createBufferSource();s.buffer=noiseBuf(c,dur+.05);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;f.Q.value=q||.7;
    const g=c.createGain();g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t0);}
  return{
    get on(){return on;},get vol(){return vol;},
    setVol(v){vol=Math.max(0,Math.min(1,v));try{localStorage.setItem('shq_vol',String(vol));}catch(e){}if(master)master.gain.value=vol;},
    toggle(){on=!on;try{localStorage.setItem('shq_snd',on?'1':'0');}catch(e){}if(!on)this.stopCrowd();else this.bell(1);return on;},
    bell(n){const c=ac();if(!c)return;for(let k=0;k<n;k++){const t=c.currentTime+k*.55;[1,2.76,5.4,8.9].forEach((m,i)=>tone(c,640*m,t,1.4/(i+1)+.3,.22/(i+1),'sine'));}},
    hit(ex){const c=ac();if(!c||!ex)return;const now=performance.now();
      if(ex.type==='kd'){this.kd();return;}
      if(ex.type==='stop'){this.roar(1);return;}
      if(!(ex.landed>0)||now-lastHit<70)return;lastHit=now;
      const big=/!/.test(ex.act||'')||ex.landed>=3,t=c.currentTime;
      burst(c,t,big?.16:.09,big?.7:.4,big?420:650);tone(c,big?110:150,t,big?.18:.1,big?.6:.35,'sine',45);
      if(big)this.roar(.35);},
    kd(){const c=ac();if(!c)return;const t=c.currentTime;burst(c,t,.3,.9,300);tone(c,90,t,.45,.9,'sine',32);tone(c,60,t+.05,.5,.5,'triangle',30);this.roar(1);},
    startCrowd(){const c=ac();if(!c||crowd)return;const s=c.createBufferSource();s.buffer=noiseBuf(c,3);s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.5;
      const g=c.createGain();g.gain.value=.05;s.connect(f);f.connect(g);g.connect(master);s.start();crowd={s,g};},
    roar(amt){const c=ac();if(!c)return;this.startCrowd();if(!crowd)return;const t=c.currentTime,base=.05;
      crowd.g.gain.cancelScheduledValues(t);crowd.g.gain.setValueAtTime(crowd.g.gain.value,t);crowd.g.gain.linearRampToValueAtTime(base+.22*amt,t+.15);crowd.g.gain.linearRampToValueAtTime(base,t+1.8);},
    stopCrowd(){try{if(crowd){crowd.s.stop();crowd=null;}}catch(e){crowd=null;}},
    roundStart(){this.bell(1);this.startCrowd();},
    // walk-out music: a kick drum, a bass riff and — for the big nights — a horn stab over the crowd
    walkout(big){const c=ac();if(!c)return;const t=c.currentTime+.05,b=.3,riff=[55,55,65.4,73.4,55,82.4,73.4,65.4];
      riff.forEach((f,i)=>{tone(c,f*2,t+i*b,.28,.16,'sawtooth');tone(c,52,t+i*b,.22,.55,'sine',34);if(i%2)burst(c,t+i*b,.06,.18,4200);});
      if(big)[220,277.2,329.6,440].forEach((f,i)=>tone(c,f,t+8*b+i*.02,1.3,.09,'triangle'));
      this.startCrowd();this.roar(big?.85:.5);},
    finish(fs,mine){const c=ac();if(!c)return;this.bell(fs&&fs.winner?3:2);this.roar(.9);
      const t=c.currentTime+1.2;if(mine){[261.6,329.6,392,523.3].forEach((f,i)=>{tone(c,f,t+i*.14,.9,.25,'triangle');tone(c,f*2,t+i*.14,.7,.08,'sine');});}
      setTimeout(()=>this.stopCrowd(),4500);}
  };
})();

(function(){const b=document.getElementById('snd-btn');if(!b)return;const sync=()=>{b.textContent=SFX.on?'🔊':'🔇';};sync();b.onclick=()=>{SFX.toggle();sync();toast(SFX.on?'Sound on':'Sound off','',1500);};})();
// ═══════════════════════════════════════════════
// SETTINGS & HOW TO PLAY
// ═══════════════════════════════════════════════
const SPEEDS=[[1800,'Slow'],[900,'Normal'],[160,'Fast']];
function lsGet(k,d){try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,String(v));}catch(e){}}
function applySpeed(ms){hudSpd=ms;lsSet('shq_spd',ms);document.querySelectorAll('.spd-btn').forEach(b=>b.classList.toggle('on',parseInt(b.dataset.spd)===ms));if(hudIv&&hudStep){clearInterval(hudIv);hudIv=setInterval(hudStep,hudSpd);}}
const GUIDE=[
 ['🗓 The weekly loop',`Press <b>Advance week</b> (or SPACE) to move time on. Each week brings fight offers, news and decisions. Anything urgent lands in your inbox — read it before you advance, because offers expire and deadlines pass.`],
 ['🥊 Build a stable',`Sign fighters from Contracts &amp; Free Agency (8 max). Every deal has four terms: signing bonus, your cut of his purses, weekly wage and number of fights. Better fighters want more — and the best free agents go to a bidding war.`],
 ['📅 Making fights',`Accept offers, or promote your own shows. A fighter needs rest and a camp before a fight; injuries, medical suspensions and long layoffs (ring rust) all matter. Pick sensible opponents — beginners fight four rounds, title fights go twelve.`],
 ['📣 Fight week',`Press conference, face-off and weigh-in change the hype and the fight itself. Trash talk sells tickets and angers fighters. Missing weight costs money and respect.`],
 ['🏆 Titles &amp; rankings',`Four sanctioning bodies (WBA, WBC, IBF, WBO) each rank their own top 15. A belt is only on the line against a challenger that body ranks. Mandatories, interim titles and purse bids all come from them. Reputation gates how big you can go.`],
 ['💰 Money',`Cash runs the whole game. Purses, sponsors, TV and PPV bring it in; wages, camps, staff and overheads take it out. Run out of cash and you're bankrupt. Watch the finance tab, and don't over-sign.`],
 ['👑 Legacy',`Titles, great fights, rivalries, a Hall of Legends and the History book all build your legacy. Your career has up to three save slots — use the start screen to switch between them.`],
];
function guideHTML(){return GUIDE.filter(g=>{const m=GUIDE_MODES[g[0]];return !m||m===obModeKey()||m==='boxer'&&obModeKey()==='am';}).map(g=>`<div style="margin-bottom:11px"><div style="font-weight:700;color:var(--gold);margin-bottom:2px">${g[0]}</div><div style="font-size:calc(14px * var(--fs,1));line-height:1.55;color:var(--text)">${g[1]}</div></div>`).join('');}
function openGuide(first){
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent='HOW TO PLAY';
  body.innerHTML=guideHTML()+`<button class="btn g" id="gd-ok" style="width:100%;padding:9px;margin-top:6px">${first?"LET'S GO":'BACK'}</button>`;
  document.getElementById('gd-ok').onclick=()=>{lsSet('shq_guide','1');first?bg.classList.remove('on'):openSettings();};
  const ag=document.getElementById('ob-again');if(ag)ag.onclick=()=>{obState().hidden=false;bg.classList.remove('on');setTab('home');};
  bg.classList.add('on');
}
function openSettings(){
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent='SETTINGS';
  const spd=+lsGet('shq_spd',1800),fsI=+lsGet('shq_fs',0),vol=Math.round(SFX.vol*100);
  const seg=(items,cur,attr)=>`<div style="display:flex;gap:5px;flex-wrap:wrap">${items.map(([v,l])=>`<button class="btn ${v===cur?'g':''}" ${attr}="${v}" style="flex:1;min-width:70px">${l}</button>`).join('')}</div>`;
  const row=(t,h)=>`<div style="margin-bottom:14px"><div style="font-size:calc(12px * var(--fs,1));letter-spacing:1px;color:var(--dim);margin-bottom:5px">${t}</div>${h}</div>`;
  body.innerHTML=row('SOUND',`<div style="display:flex;gap:10px;align-items:center"><button class="btn ${SFX.on?'g':''}" id="st-snd" style="min-width:90px">${SFX.on?'🔊 ON':'🔇 OFF'}</button><input type="range" id="st-vol" min="0" max="100" value="${vol}" class="wage-sl" style="flex:1"/><b id="st-volv" style="min-width:36px;text-align:right">${vol}%</b></div>`)+
    row('RING ANIMATION',`<button class="btn ${lsGet('shq_ring','1')!=='0'?'g':''}" id="st-ring" style="min-width:120px">${lsGet('shq_ring','1')!=='0'?'🥊 ON':'OFF'}</button> <span style="font-size:calc(12.5px * var(--fs,1));color:var(--dim)">Takes effect from the next fight.</span>`)+
    row('LIVE FIGHT SPEED',seg(SPEEDS,spd,'data-sspd'))+
    (typeof gameReady!=='undefined'&&gameReady?row(`RULES — ${eraLabel().toUpperCase()}`,eraSettingsHTML())+row('BACKUP & TRANSFER',`<button class="btn" id="st-bk" style="min-width:160px">💾 Backup & transfer</button> <span style="font-size:calc(12.5px * var(--fs,1));color:var(--dim)">${S.lastBackup!=null?`Last backup ${wkTxt(S.lastBackup)}`:'Never backed up'}</span>`):'')+
    row('FIGHT-NIGHT TIPS',`<button class="btn ${ftOn()?'g':''}" id="st-ftips" style="min-width:120px">${ftOn()?'💡 ON':'OFF'}</button> <span style="font-size:calc(12.5px * var(--fs,1));color:var(--dim)">Tips in the corner during your next live fight.</span>`)+
    row('TEXT SIZE',seg(FS_STEPS.map((x,i)=>[i,x[1]]),fsI,'data-sfs'))+
    row('SAVE',`<div style="font-size:calc(13.5px * var(--fs,1));color:var(--dim2)">Saves automatically. Playing in <b>slot ${SAVE_SLOT+1}</b> — switch slots from the start screen (reload the page).</div>`)+
    `<div style="display:flex;gap:8px"><button class="btn" id="st-guide" style="flex:1;padding:9px">📖 HOW TO PLAY</button><button class="btn g" id="st-close" style="flex:1;padding:9px">DONE</button></div>`;
  body.querySelector('#st-snd').onclick=()=>{SFX.toggle();const b2=document.getElementById('snd-btn');if(b2)b2.textContent=SFX.on?'🔊':'🔇';openSettings();};
  eraSettingsWire(body,openSettings);
  {const bk=body.querySelector('#st-bk');if(bk)bk.onclick=()=>openBackup();}
  body.querySelector('#st-ftips').onclick=()=>{if(ftOn())ftDone();else ftReset();openSettings();};
  body.querySelector('#st-ring').onclick=()=>{lsSet('shq_ring',lsGet('shq_ring','1')!=='0'?'0':'1');openSettings();};
  body.querySelector('#st-vol').oninput=e=>{SFX.setVol(+e.target.value/100);document.getElementById('st-volv').textContent=e.target.value+'%';};
  body.querySelector('#st-vol').onchange=()=>SFX.bell(1);
  body.querySelectorAll('[data-sspd]').forEach(b=>b.onclick=()=>{applySpeed(+b.dataset.sspd);openSettings();});
  body.querySelectorAll('[data-sfs]').forEach(b=>b.onclick=()=>{applyFS(+b.dataset.sfs);openSettings();});
  body.querySelector('#st-guide').onclick=()=>openGuide(false);
  body.querySelector('#st-close').onclick=()=>bg.classList.remove('on');
  bg.classList.add('on');
}

(function(){
  const b=document.getElementById('set-btn');if(b)b.onclick=openSettings;
  const x=document.getElementById('set-x');if(x)x.onclick=()=>document.getElementById('set-bg').classList.remove('on');
})();
// ═══════════════════════════════════════════════
// RING ANIMATION — two boxers in a ring, driven by the live exchanges
// ═══════════════════════════════════════════════
function makeRing(fa,fb){
  const W=640,H=230,el=document.createElement('div');el.id='ring-wrap';el.className='ring-wrap';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.style.cssText='width:100%;max-width:640px;height:auto;display:block;margin:0 auto;border-radius:4px;background:#0c0a09';
  el.appendChild(cv);
  const g=cv.getContext&&cv.getContext('2d');
  const tone=f=>['#f1c9a5','#d9a273','#b57a4d','#8a5530','#5e3a22'][Math.floor(hashU((f.id||1)*13+5)*5)];
  const side=(f,x,col,dir)=>({f,x,tx:x,home:x,dir,col,skin:tone(f),punch:0,arm:0,hurt:0,down:0,downT:0,recoil:0,bob:Math.random()*6,hp:100,cheer:0});
  const A=side(fa,.3,'#3d7bd9',1),B=side(fb,.7,'#d94a3d',-1);
  let sparks=[],flash=0,bell=0,count=0,raf=0,last=performance.now(),dead=false,msg='',msgT=0;
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lerp(a,b,t){return a+(b-a)*t;}
  function fighter(s,t){
    const base=H*.72,fx=70+s.x*(W-140)+s.recoil*-s.dir*26;
    const bob=Math.sin(t/230+s.bob)*(s.down?0:3),lean=s.hurt?.18*-s.dir:0;
    g.save();g.translate(fx,base);g.scale(1.25,1.25);
    if(s.down){const k=Math.min(1,s.down);g.rotate(-s.dir*k*1.45);g.translate(0,k*18);}
    g.scale(s.dir,1);                                                   // always draw facing right, flip for the other corner
    const step=s.down?0:Math.sin(t/300+s.bob)*5;
    g.strokeStyle=s.skin;g.lineWidth=7;g.lineCap='round';
    g.beginPath();g.moveTo(-6,0);g.lineTo(-16+step,38);g.moveTo(6,0);g.lineTo(18-step,38);g.stroke();     // legs
    g.fillStyle=s.col;g.fillRect(-14,-8,28,18);                                                           // trunks
    g.fillStyle=s.skin;g.save();g.translate(0,-10+bob);g.rotate(lean);
    g.fillRect(-11,-34,22,36);                                                                             // torso
    g.beginPath();g.arc(2,-44,10,0,7);g.fill();                                                            // head
    g.fillStyle='#1a1410';g.fillRect(-3,-52,13,5);                                                         // hair
    const ext=s.punch,ga=s.arm?-8:-18,gx=14+ext*34,gy=ga-ext*3;                                           // lead glove
    g.strokeStyle=s.skin;g.lineWidth=5;g.beginPath();g.moveTo(6,-28);g.lineTo(gx,gy);g.stroke();
    g.fillStyle=s.col;g.beginPath();g.arc(gx+3,gy,8.5,0,7);g.fill();
    g.beginPath();g.moveTo(2,-26);g.lineTo(10,-16);g.stroke();g.beginPath();g.arc(12,-16,8,0,7);g.fill(); // rear glove
    if(s.hurt>.5){g.strokeStyle='#ff5555';g.lineWidth=2;g.beginPath();g.arc(2,-44,13,0,7);g.stroke();}
    g.restore();g.restore();
    // shadow
    g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(fx,base+49,32,6,0,0,7);g.fill();
  }
  function draw(now){
    if(dead||!g)return;raf=requestAnimationFrame(draw);
    const dt=Math.min(50,now-last);last=now;
    g.clearRect(0,0,W,H);
    // crowd
    g.fillStyle='#161210';g.fillRect(0,0,W,H*.38);
    for(let i=0;i<70;i++){const cx=(i*47)%W,cy=H*.12+((i*31)%40);g.fillStyle=`rgba(${60+(i*13)%50},${50+(i*7)%30},${45+(i*5)%25},.9)`;g.beginPath();g.arc(cx,cy+Math.sin(now/500+i)*(flash>0?3:1),7,0,7);g.fill();}
    // floor
    g.fillStyle='#2a2118';g.beginPath();g.moveTo(40,H*.42);g.lineTo(W-40,H*.42);g.lineTo(W-10,H-10);g.lineTo(10,H-10);g.closePath();g.fill();
    g.fillStyle='rgba(233,185,47,.06)';g.fillRect(W/2-60,H*.5,120,H*.4);
    // ropes
    ['#c0392b','#ecf0f1','#2980b9'].forEach((c,i)=>{g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.moveTo(34,H*.42-8+i*13);g.lineTo(W-34,H*.42-8+i*13);g.stroke();});
    g.fillStyle='#555';g.fillRect(30,H*.3,8,H*.3);g.fillRect(W-38,H*.3,8,H*.3);
    g.fillStyle=A.col;g.fillRect(20,H-34,34,22);g.fillStyle=B.col;g.fillRect(W-54,H-34,34,22);       // corners
    // motion
    [A,B].forEach(s=>{
      s.x=lerp(s.x,s.tx,Math.min(1,dt/120));
      s.punch=Math.max(0,s.punch-dt/190);s.recoil=Math.max(0,s.recoil-dt/260);s.hurt=Math.max(0,s.hurt-dt/1400);
      if(s.down>0){s.downT+=dt;if(s.downT<s.dur)s.down=Math.min(1,s.downT/160);else s.down=Math.max(0,s.down-dt/400);}
    });
    if(!reduce){fighter(A,now);fighter(B,now);} else {fighter(A,0);fighter(B,0);}
    // count
    if(count>0){g.fillStyle='rgba(255,230,120,.95)';g.font='bold 44px Impact,sans-serif';g.textAlign='center';g.fillText(String(count),W/2,H*.4);}
    // sparks
    sparks=sparks.filter(p=>(p.l-=dt)>0);
    sparks.forEach(p=>{p.x+=p.vx*dt/16;p.y+=p.vy*dt/16;g.strokeStyle=`rgba(255,${200-p.k*30|0},60,${Math.min(1,p.l/260)})`;g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*2,p.y-p.vy*2);g.stroke();});
    if(flash>0){g.fillStyle=`rgba(255,255,255,${flash/500})`;g.fillRect(0,0,W,H);flash-=dt;}
    if(msgT>0){msgT-=dt;g.fillStyle=`rgba(233,185,47,${Math.min(1,msgT/500)})`;g.font='bold 30px Impact,sans-serif';g.textAlign='center';g.fillText(msg,W/2,H*.3);}
  }
  function burst(x,n,big){const y=H*.72-48;for(let i=0;i<n;i++){const a=Math.random()*6.28,v=2+Math.random()*(big?6:3.5);sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:260+Math.random()*240,k:i%4});}}
  const px=s=>70+s.x*(W-140);
  const api={
    el,
    exch(ex,stepMs){
      if(!g||!ex)return;const att=ex.by==='a'?A:B,def=att===A?B:A,ms=Math.max(30,Math.min(stepMs||180,400));
      // close the distance a little as they trade
      att.tx=Math.min(.82,Math.max(.18,def.home+(att===A?-.2:.2)));def.tx=def.home+(def===A?-.04:.04);
      if(ex.type==='kd'){att.punch=1;att.arm=1-att.arm;def.down=.01;def.downT=0;def.dur=Math.max(500,ms*1.5);def.recoil=1;def.hurt=1;burst(px(def),22,true);flash=240;
        count=0;let n=0;const iv=setInterval(()=>{if(dead||++n>8){clearInterval(iv);count=0;return;}count=n;},Math.max(70,ms/3));return;}
      if(ex.type==='stop'){att.cheer=1;def.hurt=1;def.down=.01;def.downT=0;def.dur=1e9;att.tx=att.home;def.tx=def.home;msg='STOPPED!';msgT=1800;burst(px(def),26,true);flash=300;return;}
      if(ex.type==='cut'){def.hurt=.8;burst(px(def),8,false);return;}
      if(ex.thrown||ex.landed){att.punch=1;att.arm=Math.random()<.5?0:1;
        if(ex.landed>0){const big=/!/.test(ex.act||'')||ex.landed>=3;def.recoil=big?1:.5;def.hurt=Math.max(def.hurt,big?.8:0);burst(px(def),big?12:4,big);if(big)flash=90;}}
    },
    rest(){A.tx=A.home=.3;B.tx=B.home=.7;},
    bell(n){msg='ROUND '+n;msgT=1300;A.tx=A.home;B.tx=B.home;if(A.down<1&&!B.down){A.down=0;B.down=0;}},
    finish(winSide,ko){if(winSide){const w=winSide==='a'?A:B,l=w===A?B:A;w.cheer=1;w.tx=w.home;if(!ko){msg=(winSide==='a'?fa:fb).name.split(' ').pop().toUpperCase()+' WINS';msgT=2500;}}},
    start(){raf=requestAnimationFrame(draw);},
    stop(){dead=true;cancelAnimationFrame(raf);},
  };
  return api;
}

// ═══════════════════════════════════════════════
// CAREER TIMELINES, CAMP EVENTS AND CAMP REPORT CARDS
// ═══════════════════════════════════════════════
const tlTracked=f=>f&&(f.myFighter||(f.rank||99)<=15||(f.starPower||0)>=20);
function fMile(f,icon,text){
  if(!f||!tlTracked(f))return;
  f.tl=f.tl||[];
  if(f.tl[0]&&f.tl[0].text===text&&f.tl[0].wk===S.week)return;
  f.tl.unshift({wk:S.week,icon,text});if(f.tl.length>30)f.tl.pop();
}
// the one notable thing about a fight, for each man's timeline
function timelineAfter(fa,fb,res,ctx){
  if(!res||res.nc)return;
  const how=res.method+(res.koRnd?' R'+res.koRnd:'');
  [fa,fb].forEach(f=>{
    const o=f===fa?fb:fa;
    if(!(f.hist&&f.hist.length)){fMile(f,'🥊',`Pro debut vs ${o.name} — ${res.draw?'draw':res.winner===f?'win':'loss'} (${res.method})`);return;}
    if(res.draw){fMile(f,'🤝',`Drew with ${o.name}`);return;}
    const won=res.winner===f,d=f.dIdx;
    if(ctx&&ctx.title){
      const held=beltsIn(f,d).some(b=>ctx.orgs.includes(b.org));
      if(won)fMile(f,'🏆',held?`Defended the ${ctx.orgs.join('/')} title vs ${o.name} (${how})`:`WON the ${ctx.orgs.join('/')} ${DIVS[d].name} title — beat ${o.name} (${how})`);
      else fMile(f,'💔',held?`Lost the ${ctx.orgs.join('/')} title to ${o.name} (${how})`:`Fell short in a world title fight vs ${o.name} (${how})`);
      return;
    }
    if(won&&(res.method==='KO'||res.method==='TKO')&&(o.rank||99)<=10){fMile(f,'💥',`Stopped #${o.rank} ${o.name} (${how})`);return;}
    if(won&&(f.rank||99)-(o.rank||99)>=12){fMile(f,'😲',`Upset — beat #${o.rank} ${o.name} (${how})`);return;}
    if(!won&&(res.method==='KO'||res.method==='TKO')){fMile(f,'😵',`Stopped by ${o.name} (${how})`);return;}
  });
}
function timelineHTML(f){
  const T=f.tl||[];if(!T.length)return '';
  const wk=w=>wkShort(w);
  return `<details class="car-tl" style="margin-top:8px"><summary style="cursor:pointer;color:var(--gold);font-size:calc(13px * var(--fs,1))">📜 Career timeline (${T.length})</summary>${T.slice(0,14).map(t=>`<div style="font-size:calc(13px * var(--fs,1));padding:2px 0;color:var(--dim2)"><span style="color:var(--dim);display:inline-block;min-width:62px">${wk(t.wk)}</span> ${t.icon} ${t.text}</div>`).join('')}</details>`;
}
// camp: more happens than injuries
function campGrade(c,me){
  let s=0;s+=Math.min(3,(c.wks||0)/2);s+=(c.spar||[]).length*.8;s+=c.int==='std'?.6:c.int==='hard'?.9:.2;s+=c.site&&c.site!=='home'?.8:0;
  if(c.hurt)s-=1.5;if(c.shaken)s-=.5;if(c.film)s-=.3;if(c.mate)s+=.4;if(c.lostSpar)s-=.5;
  return s>=6?['A','var(--green)']:s>=4.6?['B','var(--green)']:s>=3.2?['C','var(--gold)']:s>=2?['D','var(--orange)']:['F','var(--red)'];
}
function campEvent(fight,c,me,opp){
  const hard=c.int==='hard',p=Math.random();
  const elite=c.spar&&(c.spar.includes('elite')||c.spar.includes('power'));
  if(fight.fightWeek-S.week===1&&!c.graded){c.graded=true;const[gr,gc]=campGrade(c,me);
    log(`📋 CAMP REPORT — ${me.name}: grade ${gr}. ${c.wks} week${c.wks>1?'s':''} in camp${c.hurt?', carrying an injury':''}${c.shaken?', a bit shaken by sparring':''}. ${gr==='A'||gr==='B'?'He looks ready.':gr==='C'?'Decent, not perfect.':'Under-cooked — it could show on the night.'}`,gr<='B'?'green':'blue');}
  if(p<.045&&c.site==='fighttown'&&me.age<=30){const k=['speed','power','chin'][rnd(3)];if(me[k]<99){me[k]++;me.rating=Math.round((me.power+me.speed+me.chin)/3);}
    log(`📈 Breakthrough in ${me.name}'s camp — something clicked in the gym. +1 ${k}.`,'green');}
  else if(p<.095&&elite&&!c.shaken){c.shaken=true;adjM(me,-3);
    log(`😳 A sparring partner floors ${me.name} in the gym. He gets up laughing, but the camp goes quiet.${me.trait&&me.trait.id==='hothead'?' He wants to go again — hard.':''}`,'orange');}
  else if(p<.125&&!hard&&!c.film&&c.wks>=2){c.film=true;boostStar(me,1);
    log(`🎥 A documentary crew sets up in ${me.name}'s camp. The exposure helps — the distraction doesn't.`,'blue');}
  else if(p<.15&&(c.spar||[]).length&&!c.lostSpar){c.lostSpar=true;const k=c.spar[c.spar.length-1];c.spar=c.spar.filter(x=>x!==k);
    log(`🚪 ${me.name}'s ${SPAR[k].name.toLowerCase()} sparring partner walks out after a dispute over pay. The camp loses that edge.`,'red');}
}

// ═══════════════════════════════════════════════
// RESUME RANKINGS & REALISTIC DIVISIONS — records, quality wins, form and activity decide the order
// ═══════════════════════════════════════════════
const poolTarget=d=>isW(d)?75:110;
// [stat base, stat spread, min age, age spread, min wins, win spread, min losses, loss spread]
const FTIERS={apex:[62,38,26,9,14,19,0,5],contender:[54,34,25,9,9,16,1,6],vet:[48,32,29,9,12,22,6,13],journeyman:[38,32,28,10,8,21,12,24],prospect:[46,34,19,6,3,9,0,3],debut:[40,30,18,5,0,4,0,2]};
const POOL_MIX=d=>isW(d)?{apex:9,contender:16,vet:14,journeyman:13,prospect:13,debut:10}:{apex:14,contender:24,vet:22,journeyman:20,prospect:18,debut:12};
const qwValue=r=>r<=3?27:r<=5?24:r<=10?20:r<=15?11:r<=25?5:r<=40?2:0.3;
// decorated amateur turning pro: older, polished, and fast-tracked into ranked company
function amStar(f){
  f.age=23+rnd(7);['power','speed','chin'].forEach(k=>f[k]=Math.min(94,Math.max(f[k],58)+8+rnd(14)));
  f.wins=rnd(3);f.losses=0;f.draws=0;f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;
  f.pot=Math.min(96,f.rating+4+rnd(10));f.fastTrack=true;f.rH=[f.rating];f.starPower=(f.starPower||0)+6+rnd(10);
  return f;
}
function fastTrackOn(f){return f.fastTrack&&((f.wins||0)+(f.losses||0)+(f.draws||0))<9&&(f.rank||99)>8;}
function rankScore(f){
  const w=f.wins||0,l=f.losses||0,d=f.draws||0,n=w+l+d;
  const cred=Math.min(1,n/12);                                    // a body of work is what makes a rating believable
  const resume=Math.max(-25,Math.min(40,w*1.8-l*3.2+d*.5));
  let s=(f.rating||50)*(.35+.25*cred)+resume*.9+cred*8;
  (f.hist||[]).slice(0,3).forEach((h,i)=>{s+=(h.r==='W'?1.5:h.r==='L'?-3:0)*(1-i*.2);});
  s+=Math.max(-12,Math.min(60,f.rq!=null?f.rq:(f.qw||0)*8));       // who you beat matters more than how many
  const last=f.hist&&f.hist[0]?f.hist[0].week:null;
  if(last!=null&&typeof S.week==='number'){const idle=S.week-last;if(idle>60)s-=Math.min(8,(idle-60)/8);}
  if(f.age>37)s-=(f.age-37)*1.2;
  if(S.belts&&S.belts[f.dIdx]&&S.belts[f.dIdx].some(b=>b&&b.hId===f.id))s+=18;
  return s;
}
function newImport(d,tier){
  tier=tier||['contender','vet','journeyman','vet','contender'][rnd(5)];
  const f=newF({dIdx:d,tier});
  f.pot=Math.min(95,f.rating+rnd(6));f.nick=genNick(f);f.starPower=rnd(tier==='contender'?16:8);f.rH=[f.rating];
  if(Math.random()<.5){f.stable=RIVALS[rnd(RIVALS.length)];f.contract={until:S.week+30+rnd(70)};}else{f.stable=null;f.contract=null;}
  f.wear=Math.max(0,Math.round((f.age-22)*2.2+Math.min(f.losses||0,12)*2+rnd(8)));
  S.fighters.push(f);return f;
}
// old saves: stock the thin divisions with proper veterans, then re-rank on résumés
function poolMigrate(){
  if(S.poolV>=3)return;
  let added=0;
  for(let d=0;d<DIVS.length;d++){
    let n=S.fighters.filter(f=>f.dIdx===d&&!f.retired).length;const order=['contender','vet','journeyman','vet','contender','prospect','debut','journeyman'];let i=0;
    while(n<poolTarget(d)){const t=order[i++%order.length];newImport(d,t);n++;added++;}
  }
  S.poolV=3;S.fighters.forEach(f=>{if(f.rq==null&&f.qw)f.rq=f.qw*8;});rebuildR();
  if(added)log(`📰 The rankings have been rebuilt on résumés — records, quality wins, form and activity now decide who's ranked where. ${added} more fighters have joined the divisions.`,'hot');
}

const YEAR_WEEKS=52;
const SEASON_TARGETS=[
  {year:1,wins:3,    cash:30000,rep:15,  belts:0, label:'Establish your gym'},
  {year:2,wins:7,    cash:60000,rep:30,  belts:0, label:'Make a name for yourself'},
  {year:3,wins:12,   cash:100000,rep:50, belts:1, label:'Capture a world title'},
  {year:4,wins:18,   cash:180000,rep:70, belts:1, label:'Dominate the rankings'},
  {year:5,wins:25,   cash:300000,rep:85, belts:2, label:'Build a dynasty'},
];
function getYear(){return Math.ceil(S.week/YEAR_WEEKS);}
function getYearWeek(){return((S.week-1)%YEAR_WEEKS)+1;}
function getTargets(){const T=seasonT();return T[Math.max(0,Math.min(seasonIdx(getYear())-1,T.length-1))];}
function updateSeasonBar(){
  const year=getYear(),yw=getYearWeek();
  const el=document.getElementById('season-label');
  const prog=document.getElementById('season-prog');
  const wkLeft=document.getElementById('season-wk-left');
  const rival=document.getElementById('rival-status');
  if(el)el.innerHTML=`<span>${calYearOf(S.week)}</span><span style="color:var(--dim2);font-family:'Barlow Condensed',sans-serif;font-size:calc(14px * var(--fs,1))">${wkDate(S.week).toUTCString().slice(0,3)} ${wkTiny(S.week)}</span>`;
  if(prog)prog.style.width=((yw/YEAR_WEEKS)*100)+'%';
  if(wkLeft)wkLeft.textContent=`${wkLong(S.week)} · week ${yw} of ${YEAR_WEEKS} this season`;
  if(rival&&S.rival){
    const rb=S.rival.belts||0;
    rival.textContent=rb>myBeltCount()?`⚔ IRON SYNDICATE: ${S.rival.wins||0}W ${rb}🏆`:'';
  }
}
function triggerYearEnd(){
  const year=getYear()-1;
  if(isPromo()){const P=prState();milestone('📋',`Season ${year}: ${P.stats.events} events so far, legitimacy ${Math.round(P.legit)}, ${Math.round(prShare()*100)}% of the world top 10s.`);return;}
  if(inAmateurs()){const a=S.boxerAm;milestone('📋',`Amateur season ${year}: ${a.amW}-${a.amL}${a.medals.length?' '+a.medals.map(m=>MEDAL_ICON[m.medal]).join(''):''}.`);return;}
  const T=seasonT(),si=seasonIdx(year);if(si<1)return;const t=T[Math.min(si-1,T.length-1)];
  if(!t)return;
  const winsOK=S.totalWins>=t.wins,cashOK=S.cash>=t.cash,repOK=S.rep>=t.rep,beltsOK=myBeltCount()>=t.belts||t.belts===0;
  const met=[winsOK,cashOK,repOK,beltsOK].filter(Boolean).length;
  const grade=met===4?'A':met===3?'B':met===2?'C':met===1?'D':'F';
  milestone('📋',`Season ${year} review: grade ${grade}.`);
  const gradeColor=met>=3?'var(--green)':met===2?'var(--gold)':'var(--red)';
  let cons='',bon='';
  if(grade==='F'||grade==='D'){
    const leaving=S.sponsors.splice(0,Math.max(1,Math.floor(S.sponsors.length/2)));recalcSp();
    if(leaving.length)cons+=`${leaving.length} sponsor${leaving.length>1?'s':''} withdrew. `;
    gainRep(-10);cons+='Reputation -10.';
    toast('⚠ Poor year — sponsors left!','r',6000);
  } else if(grade==='A'){
    const bonus=25000+(year*5000);ledger('Year-end bonus',bonus);gainRep(10);
    bon=`Performance bonus: +$${bonus.toLocaleString()} · Rep +10`;
    toast(isBoxer()?`★ A YEAR TO REMEMBER — ${seasonYear(year)}!`:`★ MANAGER OF THE YEAR — ${seasonYear(year)}!`,'t',6000);
  } else if(grade==='B'){
    ledger('Solid season bonus',10000);gainRep(5);bon='Bonus: +$10,000 · Rep +5';
  }
  if(S.rival){
    S.rival.power=Math.min(95,(S.rival.power||50)+8);
    S.rival.wins=(S.rival.wins||0)+Math.floor(Math.random()*6)+3;
    const nf=newF({dIdx:Math.floor(Math.random()*DIVS.length)});
    nf.power=Math.min(90,(S.rival.power||60)+Math.floor(Math.random()*15));
    nf.speed=Math.min(90,(S.rival.power||55)+Math.floor(Math.random()*10));
    nf.chin=Math.min(85,(S.rival.power||50)+Math.floor(Math.random()*10));
    nf.rating=Math.round((nf.power+nf.speed+nf.chin)/3);nf.stable='Iron Syndicate';
    S.fighters.push(nf);rebuildR();
    log(`Iron Syndicate grows — signs ${nf.nat.code} ${nf.name} for ${seasonYear(year+1)}.`,'red');
  }
  const tRows=[
    {label:'Total Wins',met:winsOK,actual:S.totalWins,target:t.wins},
    {label:'Cash on hand',met:cashOK,actual:`$${S.cash.toLocaleString()}`,target:`$${t.cash.toLocaleString()}`},
    {label:'Reputation',met:repOK,actual:S.rep,target:t.rep},
    {label:'World titles',met:beltsOK,actual:myBeltCount(),target:t.belts},
  ];
  document.getElementById('review-title').textContent=`${seasonYear(year)} REVIEW`;
  document.getElementById('review-body').innerHTML=`
    <div style="text-align:center;margin-bottom:14px">
      <div class="review-grade" style="color:${gradeColor}">${grade}</div>
      <div style="font-size:calc(14px * var(--fs,1));color:var(--dim);letter-spacing:2px;margin-top:4px">${grade==='A'?'OUTSTANDING':grade==='B'?'SOLID SEASON':grade==='C'?'WORK TO DO':grade==='D'?'DISAPPOINTING':'CRISIS'}</div>
    </div>
    <div style="font-size:calc(13px * var(--fs,1));color:var(--dim);margin-bottom:10px;text-align:center;letter-spacing:.5px">${t.label} — ${seasonYear(year)} targets</div>
    ${tRows.map(r=>`<div class="review-target">
      <span><span class="review-target-icon">${r.met?'✓':'✗'}</span>${r.label}</span>
      <span><span class="${r.met?'review-target-met':'review-target-miss'}">${r.actual}</span><span style="color:var(--dim)"> / ${r.target}</span></span>
    </div>`).join('')}
    ${cons?`<div class="review-consequence">⚠ ${cons}</div>`:''}
    ${bon?`<div class="review-bonus">★ ${bon}</div>`:''}
    <div style="margin-top:12px;font-size:calc(13.5px * var(--fs,1));color:var(--dim);padding:8px;background:#191613;border-radius:3px">
      <b style="color:var(--text)">${seasonYear(year+1)} TARGETS:</b> ${T[Math.min(si,T.length-1)]?.label||'Keep building the dynasty'}
    </div>
    <button class="btn g" onclick="document.getElementById('review-bg').classList.remove('on')" style="width:100%;padding:9px;margin-top:12px;font-size:calc(15px * var(--fs,1))">BEGIN ${seasonYear(year+1)} ▶</button>`;
  document.getElementById('review-bg').classList.add('on');
}
function initRival(){
  S.rival={name:'Iron Syndicate',power:45,wins:0,belts:0,fighters:[]};
  for(let i=0;i<3;i++){
    const f=newF({dIdx:Math.floor(Math.random()*DIVS.length)});
    f.stable='Iron Syndicate';f.power=50+Math.floor(Math.random()*18);f.speed=50+Math.floor(Math.random()*18);f.chin=48+Math.floor(Math.random()*16);
    f.rating=Math.round((f.power+f.speed+f.chin)/3);S.fighters.push(f);S.rival.fighters.push(f.id);
  }
  rebuildR();
  if(!isBoxer()&&!isPromo())log('⚔ IRON SYNDICATE has entered the sport — a ruthless rival operation. Year 1 targets await.','red');
}
function rivalTick(){
  if(!S.rival)return;
  if(S.week%8===0&&Math.random()<.25){
    const d=Math.floor(Math.random()*DIVS.length);
    const pool=S.rankings[d].filter(f=>!f.myFighter&&f.stable===null&&f.rating>50).slice(0,5);
    if(pool.length){const p=pool[Math.floor(Math.random()*pool.length)];p.stable='Iron Syndicate';S.rival.fighters.push(p.id);log(`Iron Syndicate signs ${p.nat.code} ${p.name}.`,'red');}
  }
  const locked=lockedIds();
  const rfs=S.fighters.filter(f=>f.stable==='Iron Syndicate'&&f.coolUntil<=S.week&&!locked.has(f.id));
  rfs.slice(0,2).forEach(f=>{
    const opp=S.rankings[f.dIdx]?.find(x=>x!==f&&x.coolUntil<=S.week&&x.stable!=='Iron Syndicate'&&!x.myFighter&&!locked.has(x.id)&&!holdsBeltIn(x,x.dIdx));
    if(!opp)return;
    const res=simulate(f,opp);recordBout(f,opp,res,titleContext(f,opp,null));awardCand(res,null);
    if(res.draw){drawRecord(f,opp,res);return;}
    if(res.winner===f){f.wins++;tallyKO(f,res.method);S.rival.wins=(S.rival.wins||0)+1;f.streak=(f.streak||0)+1;}else{f.losses++;f.streak=0;}
    res.winner.coolUntil=S.week+calcCD(res.winner===f,res.method==='KO',res.winner.rank);
    res.loser.coolUntil=S.week+calcCD(false,res.method==='KO',res.loser.rank);
    if(res.winner.rank>res.loser.rank)[res.winner.rank,res.loser.rank]=[res.loser.rank,res.winner.rank];
    processBelts(res.winner,res.loser,f.dIdx);
    S.rival.belts=S.fighters.filter(f2=>f2.stable==='Iron Syndicate').reduce((c,f2)=>c+getBelts(f2.id).length,0);
  });
}

