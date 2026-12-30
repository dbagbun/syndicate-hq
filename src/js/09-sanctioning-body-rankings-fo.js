// ═══════════════════════════════════════════════
// SANCTIONING-BODY RANKINGS — four bodies, four different top 15s
// ═══════════════════════════════════════════════
const ORG_TOP=15;
const ORG_EURLAT=new Set(['UK','DE','ES','IT','FR','MX','AR','PR','IE','UA','RU','PL','CU','VE','CO','DO','NI','PA']);
const ORG_STYLE={
  WBA:'Business-friendly — rewards promoters who pay their sanctioning fees on time.',
  WBC:'Loves a big name — star power moves you up its rankings.',
  IBF:'Goes by the record — strength of résumé, and inactivity costs you.',
  WBO:'Rewards momentum — recent wins count, with a soft spot for Europe and Latin America.',
};
function orgRel(oi){S.orgRel=S.orgRel||[50,50,50,50];return S.orgRel[oi]??50;}
function orgRelAdj(oi,n){S.orgRel=S.orgRel||[50,50,50,50];S.orgRel[oi]=Math.max(0,Math.min(100,(S.orgRel[oi]??50)+n));}
function orgScore(f,oi){
  const org=ORGS[oi];let s=rankScore(f)*.8+f.rating*.2;
  const recent=(f.hist||[]).filter(h=>S.week-h.week<=52).slice(0,4);
  recent.forEach((h,i)=>{s+=(h.r==='W'?2.2:h.r==='L'?-3.5:0)*(1-i*.15);});
  const idle=f.hist&&f.hist[0]?S.week-f.hist[0].week:30;
  if(org==='WBC')s+=(f.starPower||0)*.3;
  if(org==='IBF'){s+=Math.max(-6,Math.min(6,((f.wins||0)-(f.losses||0)*2)*.15));if(idle>30)s-=6;}
  if(org==='WBO'){s+=recent.filter(h=>h.r==='W').length*1.5;if(ORG_EURLAT.has(f.nat.code))s+=1.5;}
  if(org==='WBA')s+=(f.starPower||0)*.1;
  if(f.elimFor&&f.elimFor.oi===oi&&f.elimFor.d===f.dIdx&&S.week-f.elimFor.week<40)s+=25; // a body ranks its own mandatory challenger near the top
  if(f.myFighter)s+=(orgRel(oi)-50)/8;
  s+=(hashU(f.id*7+oi*131)-.5)*7;
  return s;
}
function orgRebuild(){
  S.orgR=[];
  for(let d=0;d<DIVS.length;d++){
    const pool=(S.rankings[d]||[]).filter(f=>!f.retired&&f.age<40);
    S.orgR.push(ORGS.map((_,oi)=>{const b=S.belts&&S.belts[d]&&S.belts[d][oi];
      return pool.filter(f=>!(b&&b.hId===f.id)).map(f=>({f,s:orgScore(f,oi)})).sort((a,b)=>b.s-a.s).slice(0,ORG_TOP).map(x=>x.f.id);}));
  }
}
function orgRankOf(f,oi){
  if(!S.orgR||!S.orgR[f.dIdx])orgRebuild();
  const i=S.orgR[f.dIdx][oi].indexOf(f.id);return i<0?null:i+1;
}
const orgRankTxt=(f,oi)=>{const b=S.belts&&S.belts[f.dIdx]&&S.belts[f.dIdx][oi];if(b&&b.hId===f.id)return 'CHAMP';const r=orgRankOf(f,oi);return r?'#'+r:'NR';};
// Which belts are actually on the line: a body only sanctions a title fight against a challenger it ranks
function stakeFor(a,b,d){
  const out=[];
  if(!S.belts||!S.belts[d])return out;
  const both=holdsBeltIn(a,d)&&holdsBeltIn(b,d);
  S.belts[d].forEach((bl,oi)=>{
    if(!bl)return;
    const champ=bl.hId===a.id?a:bl.hId===b.id?b:null;if(!champ)return;
    const chal=champ===a?b:a;
    if(both||orgRankOf(chal,oi)!=null)out.push(oi);
  });
  return out;
}
function orgRanksLine(f){return ORGS.map((o,oi)=>`<span class="org-r${orgRankTxt(f,oi)==='NR'?' nr':''}">${o} ${orgRankTxt(f,oi)}</span>`).join(' ');}
// Rankings tab: one body's list
let rankOrgFilter='all';
function orgTableHTML(d,oi){
  const ids=(S.orgR&&S.orgR[d]?S.orgR[d][oi]:[]),b=S.belts[d][oi],ch=b&&fById(b.hId);
  const rows=ids.map((id,i)=>{const f=fById(id);if(!f)return '';
    return `<tr class="${f.myFighter?'mr':''}" data-fid="${f.id}"><td class="rnum">${i+1}</td><td>${nb(f.nat)} ${f.name} ${f.myFighter?'<span class="tag tag-my">MY</span>':''}${getBelts(f.id).filter(x=>x.dIdx===d).map(x=>`<span class="tag tag-ch">${x.org}</span>`).join('')}</td>
      <td style="font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${recTxt(f).replace(/ \(.*\)/,'')}</td><td style="color:var(--gold);font-family:'Share Tech Mono',monospace">${rtgTxt(f)}</td><td style="color:var(--dim);font-size:calc(12px * var(--fs,1))">overall #${f.rank}</td></tr>`;}).join('');
  return `<div class="div-hdr">${DIVS[d].name} — ${ORGS[oi]} ${ch?`<span class="div-blt">CHAMPION: ${ch.name}</span>`:'<span class="div-blt">VACANT</span>'}</div>
    <table class="srt rtable"><thead><tr><th>#</th><th>FIGHTER</th><th>REC</th><th>RTG</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}
function orgPoliticsHTML(){
  const fee=oi=>Math.round((6000+S.rep*120)/500)*500;
  return `<div class="snote"><b>Rankings politics.</b> Each body ranks its own top ${ORG_TOP}. A champion's belt is only on the line against a challenger that body ranks — fight an unranked man and it's a non-title fight for that belt. Paying sanctioning fees on time, and keeping the bodies sweet, nudges your fighters up their lists.</div>
  <div class="org-pol">${ORGS.map((o,oi)=>{const[rl,rc]=relLbl(orgRel(oi));return `<div class="org-card"><b>${o}</b> <span style="color:${rc}">${rl}</span><div style="color:var(--dim);font-size:calc(12.5px * var(--fs,1));margin:3px 0 6px">${ORG_STYLE[o]}</div><button class="btn b" data-orgconv="${oi}" ${S.cash<fee(oi)||(S.orgConv&&S.orgConv[oi]>S.week)?'disabled':''}>${S.orgConv&&S.orgConv[oi]>S.week?'SEEN — come back in Wk '+S.orgConv[oi]:`🤝 ATTEND CONVENTION ${money(fee(oi))}`}</button></div>`;}).join('')}</div>`;
}
function orgConvention(oi){
  const fee=Math.round((6000+S.rep*120)/500)*500;if(S.cash<fee)return;
  S.orgConv=S.orgConv||[0,0,0,0];ledger(`${ORGS[oi]} annual convention — hospitality`,-fee);orgRelAdj(oi,12);S.orgConv[oi]=S.week+26;
  log(`🤝 You work the room at the ${ORGS[oi]} convention. Your fighters' names will come up when the ratings committee meets.`,'blue');orgRebuild();
}

// ═══════════════════════════════════════════════
// AGEING — every fighter has his own body clock. Speed goes first, then the chin; power is the last thing to go.
// ═══════════════════════════════════════════════
// heavier men mature later and last longer
const PEAK_WT={HW:2,CW:1,LHW:1,SMW:.5,MW:0,SWW:0,WW:-.5,SLW:-.5,LW:-1,SW:-1.5,'W-WW':0,'W-LW':-.5,'W-FW':-1,'W-BW':-1};
function bodyClock(f){
  if(f.peakAge==null){const st={OUTBOXER:-1,SWARMER:-1,BOXER_P:0,COUNTER:1,SLUGGER:1}[f.styleKey||'BOXER_P']||0;
    const wt=PEAK_WT[DIVS[f.dIdx]?.abbr]||0,own=(hashU(f.id*3+1)-.5)*6;   // some bloom early, some late
    f.peakAge=Math.max(24,Math.min(33,Math.round(27.5+st+wt+own+(f.trait&&f.trait.id==='veteran'?2:0))));}
  return f.peakAge;
}
function trackPeaks(f){f.pk=f.pk||{power:f.power,speed:f.speed,chin:f.chin};['power','speed','chin'].forEach(k=>{if(f[k]>f.pk[k])f.pk[k]=f[k];});}
function ageLine(f){
  const pa=bodyClock(f),a=f.age;trackPeaks(f);
  const lost=k=>f.pk[k]-f[k];
  const notes=[];if(lost('speed')>=3)notes.push(`lost ${lost('speed')} speed`);if(lost('chin')>=3)notes.push(`chin down ${lost('chin')}`);if(lost('power')>=3)notes.push(`power down ${lost('power')}`);
  const stage=a<pa-3?'still improving':a<=pa+1?'in his peak years':a<=pa+4?'past his peak — speed going':a<=pa+7?'declining — the chin is going':'on borrowed time';
  return `Body clock: peak around ${pa} · ${stage}${notes.length?` (${notes.join(', ')})`:''}`;
}
function ageTick(f){
  skillTick(f);
  const a=f.age,w=f.wear||0,pa=bodyClock(f),over=a-pa;trackPeaks(f);
  const pS=over>0?.02+over*.025:0,pC=(over>2?.015+(over-2)*.02:0)+(a>=28?w/600:0),pP=over>4?.01+(over-4)*.02:0;
  const vet=f.trait&&f.trait.id==='veteran'?.8:1;let msg=null;
  if(Math.random()<pS*vet&&f.speed>30){f.speed-=over>=6&&Math.random()<.4?2:1;msg='speed';}
  if(Math.random()<pC*vet&&f.chin>25){f.chin--;msg=msg||'chin';}
  if(Math.random()<pP*vet&&f.power>30){f.power--;msg=msg||'power';}
  if(msg){f.rating=Math.round((f.power+f.speed+f.chin)/3);
    if(f.myFighter&&Math.random()<.4)log(msg==='speed'?`⏳ ${f.name} (${a}) has lost a step — the reflexes are always the first thing to go (speed ${f.speed}).`
      :msg==='chin'?`⏳ ${f.name} (${a}) doesn't take a punch the way he used to (chin ${f.chin}).`
      :`⏳ ${f.name} (${a}): even the power is starting to fade now (power ${f.power}).`,'red');}
  if(!f.myFighter&&a<=pa&&f.rating<devCap(f)&&Math.random()<(a<=23?.5:.3)){
    const k=pick(['power','speed','chin']);f[k]=Math.min(99,f[k]+1+rnd(3));f.rating=Math.round((f.power+f.speed+f.chin)/3);
  }
}
// One brutal night can put years on a fighter
function agedOvernight(f,stopped,dmg){
  if(!stopped||f.age<30)return;
  const p=.12+(f.age-30)*.04+((f.koLosses||0)*.06)+(dmg>80?.08:0);
  f.koLosses=(f.koLosses||0)+1;
  if(Math.random()>=p)return;
  const c=2+rnd(3),sp=1+rnd(2);f.chin=Math.max(25,f.chin-c);f.speed=Math.max(30,f.speed-sp);f.rating=Math.round((f.power+f.speed+f.chin)/3);
  f.oldNight=S.week;
  log(`🕰 ${f.name} got old overnight. At ${f.age}, that beating took something he won't get back (chin −${c}, speed −${sp}).`,f.myFighter?'red':'world');
}
// Ring IQ: experience buys back some of what age takes
function ringIQ(f){const n=(f.wins||0)+(f.losses||0)+(f.draws||0);return 1+Math.min(.05,n/800)+(f.age>=bodyClock(f)+3?.01:0);}

// ═══════════════════════════════════════════════
// GYM CHEMISTRY — stablemate sparring, gym wars, jealousy, and fighters who won't fight each other
// ═══════════════════════════════════════════════
const pairKey=(a,b)=>a.id<b.id?a.id+'-'+b.id:b.id+'-'+a.id;
function chemOf(a,b){S.chem=S.chem||{};return S.chem[pairKey(a,b)]??55;}
function chemAdj(a,b,n){if(!a||!b||a===b)return;S.chem=S.chem||{};const k=pairKey(a,b);S.chem[k]=Math.max(0,Math.min(100,(S.chem[k]??55)+n));}
function gymMood(){
  const F=S.myF;if(F.length<2)return 60;let t=0,n=0;
  for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){t+=chemOf(F[i],F[j]);n++;}
  return Math.round(t/n);
}
const moodLbl=m=>m>=72?['Brotherhood','var(--green)']:m>=58?['Good','var(--green)']:m>=45?['Professional','var(--dim2)']:m>=32?['Tense','var(--orange)']:['Toxic','var(--red)'];
const ego=f=>(f.trait&&f.trait.id==='hothead'?1.6:f.trait&&f.trait.id==='showman'?1.25:1)*(roughOf(f)>1.3?1.2:1);
// training efficiency from the atmosphere in the gym
function gymTrainMult(){const m=gymMood();return m>=72?1.08:m>=58?1.03:m<32?.88:m<45?.95:1;}
// Stablemates a fighter can spar with in camp: same division or one either side, not hurt, not fighting this fortnight
function sparMates(me,fight){
  return S.myF.filter(f=>f!==me&&!f.injury&&Math.abs(f.dIdx-me.dIdx)<=1&&sameCode(f.dIdx,me.dIdx)&&!S.card.some(c=>c!==fight&&c.isMine&&(c.fa===f||c.fb===f)&&c.fightWeek-S.week<=2));
}
function mateCardsHTML(c,me,fight){
  const M=sparMates(me,fight);
  if(!M.length)return `<div class="camp-d" style="padding:4px 0 8px;color:var(--dim)">No stablemates within a division of ${me.name.split(' ')[0]} — sign more fighters to spar in-house.</div>`;
  return `<div class="camp-grid">${M.map(f=>{const on=c.mate===f.id,ch=chemOf(me,f),[cl,cc]=relLbl(ch);
    return `<button class="camp-o${on?' on':''}" data-cmate="${f.id}"><b>🥊 ${f.name}</b><span class="camp-c">Free</span><span class="camp-d">${STYLES[f.styleKey||'BOXER_P'].name} · ${DIVS[f.dIdx].abbr} · rtg ${f.rating} · chemistry <b style="color:${cc}">${cl}</b>${ego(me)*ego(f)>1.4?' · <span style="color:var(--orange)">two egos — could turn into a war</span>':''}</span></button>`;}).join('')}</div>`;
}
// one week of in-house sparring
function mateWeek(fight,c,me){
  const f=c.mate&&fById(c.mate);if(!f||!f.myFighter||f.injury){c.mate=null;return;}
  c.mateWks=(c.mateWks||0)+1;
  const warP=.025*ego(me)*ego(f)*(chemOf(me,f)<40?1.8:chemOf(me,f)>70?.5:1)*(c.int==='hard'?1.6:1);
  if(Math.random()<warP){
    chemAdj(me,f,-18);
    const hurt=Math.random()<.5?me:f;
    log(`🥊 GYM WAR. ${me.name} and ${f.name} stopped sparring and started fighting — the gym had to pull them apart.${hurt===f?` ${f.name} comes off worse.`:''}`,'red');
    if(Math.random()<.35){
      if(hurt===me&&!c.hurt&&!c.inj&&fight.fightWeek-S.week>1){c.inj={key:pick(['cut','hand']),exp:S.week+1};}
      else if(hurt===f&&!f.injury){injure(f,pick(['cut','hand']),'in a gym war with '+me.name);pullFromFights(f);}
    }
    adjM(me,-4);adjM(f,-4);
  } else {
    chemAdj(me,f,3);
    if(Math.random()<.18){const k=pick(['speed','chin','power']);[me,f].forEach(x=>{if(x.age<=30&&x[k]<99&&Math.random()<.5){x[k]++;x.rating=Math.round((x.power+x.speed+x.chin)/3);}});
      log(`🥊 Great rounds in the gym between ${me.name} and ${f.name}. Iron sharpens iron.`,'green');}
  }
}
function mateInit(s,c){if(!c||!c.mate)return;const m=Math.min(1,(c.mateWks||0)/4);s.accCamp*=1+.02*m;s.camp*=1+.01*m;}
// weekly: the mood of the gym, jealousy and everyday friction
function chemTick(){
  if(isPromo())return;
  const F=S.myF;if(F.length<2)return;
  // drift back toward neutral
  if(S.week%4===0){S.chem=S.chem||{};Object.keys(S.chem).forEach(k=>{const v=S.chem[k];S.chem[k]=v+(v<55?1:v>55?-1:0);});}
  // jealousy: two of your fighters in the same division, one getting the big fights
  F.forEach(a=>F.forEach(b=>{if(a.id>=b.id||a.dIdx!==b.dIdx)return;
    const shotA=S.card.some(c=>c.isMine&&(c.fa===a||c.fb===a)&&titleContext(c.fa,c.fb,c).title),shotB=S.card.some(c=>c.isMine&&(c.fa===b||c.fb===b)&&titleContext(c.fa,c.fb,c).title);
    if(shotA!==shotB&&Math.random()<.08*(shotA?ego(b):ego(a))){const j=shotA?b:a,g=shotA?a:b;chemAdj(a,b,-6);adjM(j,-3);
      if(Math.random()<.4)log(`😤 ${j.name} isn't happy that ${g.name} got the title shot in their division. "Where's mine?"`,'red');}}));
  // random friction or bonding
  if(Math.random()<.06){const a=pick(F),b=pick(F.filter(x=>x!==a));if(b){
    if(Math.random()<.45*ego(a)*ego(b)/1.2){chemAdj(a,b,-10);log(`😠 Words between ${a.name} and ${b.name} in the changing room. The gym goes quiet.`,'red');}
    else{chemAdj(a,b,6);log(`🤝 ${a.name} and ${b.name} are training together most days now. Good energy in the gym.`,'green');}}}
  // the mood seeps into morale
  const m=gymMood();if(S.week%2===0){if(m<32)F.forEach(f=>adjM(f,-1));else if(m>=72)F.forEach(f=>adjM(f,1));}
}
// Two of your own: stablemates don't want to fight each other
function stablemateClash(o){
  const A=fById(o.aId),B=fById(o.bId);if(!A||!B||!A.myFighter||!B.myFighter)return false;
  S.stableQ=S.stableQ||[];if(S.stableQ.some(q=>q.oid===o.id))return true;
  S.stableQ.push({id:++S.decSeq,oid:o.id,a:A.id,b:B.id,exp:S.week+3});
  log(`⚖ ${ORGS[o.oi]} has ordered ${A.name} vs ${B.name} — two of YOUR fighters. Neither of them wants it.`,'hot');
  return true;
}
function stableChoice(id,k){
  const q=(S.stableQ||[]).find(x=>x.id===id);if(!q)return;S.stableQ=S.stableQ.filter(x=>x!==q);
  const o=S.orders.find(x=>x.id===q.oid),A=fById(q.a),B=fById(q.b);if(!o||!A||!B)return;
  if(k==='fight'){chemAdj(A,B,-35);adjM(A,-10);adjM(B,-10);log(`🥊 You make ${A.name} and ${B.name} fight each other. The gym splits down the middle.`,'red');o.stableOK=true;}
  else{const fee=Math.round(o.purseTotal*.15/500)*500,ch=holdsBeltIn(A,o.d)?A:B,ot=ch===A?B:A;
    ledger(`In-house step-aside — ${ot.name}`,-fee);chemAdj(A,B,8);adjM(ot,-3);cancelOrder(o);const b=S.belts[o.d][o.oi];if(b)b.nextMand=S.week+20;
    log(`🤝 You pay ${ot.name} ${money(fee)} to step aside rather than fight his stablemate. He keeps his place in line.`,'blue');}
  renderAll();
}
function chemInbox(items){
  (S.stableQ||[]).forEach(q=>{const A=fById(q.a),B=fById(q.b),o=S.orders.find(x=>x.id===q.oid);if(!A||!B||!o)return;
    const fee=Math.round(o.purseTotal*.15/500)*500;
    items.push({type:'urg',icon:'⚖',title:`STABLEMATES ORDERED TO FIGHT — ${A.name.toUpperCase()} vs ${B.name.toUpperCase()}`,
      desc:`${ORGS[o.oi]} wants your two fighters in the ring together. Make them fight and the gym splits; pay the challenger to step aside and he keeps his place in line.`,
      btns:[{l:`🤝 STEP ASIDE ${money(fee)}`,c:'g',fn:()=>stableChoice(q.id,'aside')},{l:'🥊 MAKE THEM FIGHT',c:'r',fn:()=>stableChoice(q.id,'fight')}]});});
  (S.stableQ||[]).slice().forEach(q=>{if(S.week>=q.exp)stableChoice(q.id,'aside');});
}
function gymMoodHTML(){
  const m=gymMood(),[ml,mc]=moodLbl(m),F=S.myF;
  if(F.length<2)return '';
  const pairs=[];for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++)pairs.push([F[i],F[j],chemOf(F[i],F[j])]);
  pairs.sort((x,y)=>x[2]-y[2]);
  const show=[...pairs.slice(0,2),...pairs.slice(-2)].filter((p,i,a)=>a.indexOf(p)===i);
  return `<div class="ptitle" style="margin:14px 0 6px">🏋 GYM CHEMISTRY — <span style="color:${mc}">${ml}</span> <span style="color:var(--dim);font-size:calc(12px * var(--fs,1))">(training ${gymTrainMult()>1?'+':''}${Math.round((gymTrainMult()-1)*100)}%)</span></div>
    <div class="snote">How your fighters get on. Good chemistry makes everyone train harder; a toxic gym drags morale down. In-house sparring builds bonds — unless two egos turn it into a war.</div>
    ${show.map(([a,b,v])=>{const[l,c]=relLbl(v);return `<div style="font-size:calc(13.5px * var(--fs,1));padding:3px 0">${a.name} ↔ ${b.name}: <b style="color:${c}">${l}</b></div>`;}).join('')}`;
}

// ═══════════════════════════════════════════════
// WOMEN'S BOXING — four divisions, ten two-minute rounds, its own champions and stars
// ═══════════════════════════════════════════════
const isW=d=>!!(DIVS[d]&&DIVS[d].w);
const isFem=f=>!!f&&isW(f.dIdx);
const sameCode=(a,b)=>isW(a)===isW(b);
const FNW=['Maria','Alicia','Natasha','Keisha','Yuki','Amanda','Chantelle','Leila','Sofia','Valentina','Ebony','Tamara','Ayesha','Danielle','Jessica','Adaeze','Mikaela','Paola','Rosa','Shannon','Ewa','Hanna','Imani','Lucia','Gabriela','Sakura','Kristina','Olga','Chloe','Nadia','Precious','Erin','Zara','Mei','Alejandra','Tiana','Renata','Katie','Seo-yeon','Fatima'];
const rnameW=()=>FNW[Math.floor(Math.random()*FNW.length)]+' '+LN[Math.floor(Math.random()*LN.length)];
const SHE={"he's":"she's","He's":"She's","he'll":"she'll","He'll":"She'll","he'd":"she'd","He'd":"She'd",he:'she',He:'She',HE:'SHE',him:'her',Him:'Her',HIM:'HER',his:'her',His:'Her',HIS:'HER',himself:'herself',Himself:'Herself',man:'woman',Man:'Woman',MAN:'WOMAN',men:'women',Men:'Women',MEN:'WOMEN',boy:'girl',kid:'kid',brother:'sister',Brother:'Sister',father:'mother',Father:'Mother',king:'queen',King:'Queen',sir:"ma'am"};
function sheify(t){
  if(t==null)return t;
  return String(t).replace(/\b(he's|He's|he'll|He'll|he'd|He'd|himself|Himself|he|He|HE|him|Him|HIM|his|His|HIS|man|Man|MAN|men|Men|MEN|brother|Brother|king|King)\b/g,m=>SHE[m]||m);
}
// Free text: if it's about a woman fighter (and no male fighter), switch the pronouns
let _femCache={wk:-1,n:0,names:[],male:[]};
// does the text name a woman and no man? (headings shout names in capitals, so compare that way)
function aboutWoman(t){
  if(!t||typeof t!=='string'||!S.fighters)return false;
  if(_femCache.wk!==S.week||_femCache.n!==S.fighters.length){const up=f=>f.name.toUpperCase();_femCache={wk:S.week,n:S.fighters.length,names:S.fighters.filter(isFem).map(up),male:S.fighters.filter(f=>!isFem(f)).map(up)};}
  const u=t.toUpperCase();
  return _femCache.names.some(n=>u.includes(n))&&!_femCache.male.some(n=>u.includes(n));
}
function gtx(t){return aboutWoman(t)?sheify(t):t;}
const gtxF=(t,f)=>isFem(f)?sheify(t):t;
const maxRounds=fa=>isW(fa.dIdx)?10:12;
// Scheduled distance: novices box 4s and 6s, prospects 8s, contenders 10s, world titles 12 (women 10)
const boutsOf=f=>(f.wins||0)+(f.losses||0)+(f.draws||0);
function schedRounds(fa,fb,fight){
  if(fight&&fight.rounds)return fight.rounds;
  const w=isW(fa.dIdx),top=w?10:12;
  if(fight&&fight.elim)return top;
  const tOrgs=fight&&fight.orgIdx!=null?[ORGS[fight.orgIdx]]:fight&&fight.vacantOn?fight.vacantOn.ois.map(i=>ORGS[i]):null;
  if(fight&&(fight.titleType||fight.vacantOn))return w?top:eraTitleRounds(tOrgs);
  {const ctx=titleContext(fa,fb,fight);if(ctx.title)return w?top:eraTitleRounds(tOrgs||ctx.orgs);}   // 15 rounds in the old days
  const exp=Math.min(boutsOf(fa),boutsOf(fb)),best=Math.min(fa.rank||99,fb.rank||99),worst=Math.max(fa.rank||99,fb.rank||99);
  let r;
  if(exp<=3&&best>15)r=4;               // novices
  else if(worst<=10)r=10;                // two top-10 men
  else if(best<=15)r=exp>=6?10:8;        // a ranked man on the bill
  else r=exp<=7?6:8;                     // prospects and journeymen
  if(fight&&fight.eventMain&&exp>=10)r=Math.max(r,10);
  if(fight&&fight.billing==='under'&&r>8)r=8;
  return Math.min(r,top);
}
// Old saves: the women's divisions open for business
function womenMigrate(){
  if(!S.belts||S.belts.length>=DIVS.length)return;
  const first=S.belts.length;
  for(let d=first;d<DIVS.length;d++){
    for(let i=0;i<5;i++)S.fighters.push(newF({dIdx:d,apex:true}));
    for(let i=0;i<17;i++)S.fighters.push(newF({dIdx:d}));
  }
  S.fighters.forEach(f=>{if(isW(f.dIdx)&&f.rating==null)f.rating=Math.round((f.power+f.speed+f.chin)/3);});
  rebuildR();
  for(let d=first;d<DIVS.length;d++){
    S.belts.push(ORGS.map(()=>null));
    ORGS.forEach((org,oi)=>{const h=S.rankings[d][oi]||S.rankings[d][0];if(h)S.belts[d][oi]={hId:h.id,hName:h.name,def:rnd(3),dIdx:d,org,wonWeek:S.week,nextMand:S.week+8+rnd(36),interim:null};});
  }
  rebuildR();
  log(`📰 WOMEN'S BOXING: four women's divisions are now on the map — ${DIVS.filter(x=>x.w).map(x=>x.name.replace("Women's ",'')).join(', ')}. Ten two-minute rounds for the titles. New champions, new stars, new fighters to sign.`,'hot');
}

// ═══════════════════════════════════════════════
// FIGHT NIGHT BROADCAST — ring walks, the announcer, the cards read out, the punch stats
// ═══════════════════════════════════════════════
const ANNOUNCERS={US:'Lou DeMarco',UK:'Graham Pettit',MX:'Ricardo Salvatierra',JP:'Kenji Morimoto',DE:'Klaus Wernicke',AU:'Mick Thornbury',PH:'Bong Dimaculangan',PR:'Héctor Rivas',def:'Lou DeMarco'};
const WALK_MUSIC=['a thumping hip-hop anthem','an old-school rock track','a mariachi band, live in the aisle','a drill track that shakes the building','a gospel choir','a classic soul record','an anthem from back home','heavy metal and pyro','a reggaeton banger','total silence — just the crowd'];
function announcerFor(loc){return ANNOUNCERS[loc&&loc.code]||ANNOUNCERS.def;}
const rndWords=n=>['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][n-1]||String(n);
function weighedLb(f){const lim=divLimit(f.dIdx);return lim?(lim-(hashU(f.id+S.week)*1.4)).toFixed(1).replace(/\.0$/,''):Math.round(walkLb(f)+(hashU(f.id)*4-2));}
function introOf(f,corner){
  const rec=`${f.wins||0} win${f.wins===1?'':'s'}, ${f.losses||0} loss${f.losses===1?'':'es'}${f.draws?`, ${f.draws} draw${f.draws>1?'s':''}`:''}, with ${koOf(f)} ${koOf(f)===1?'victory':'victories'} by knockout`;
  const belts=beltsIn(f,f.dIdx);
  return `Fighting out of the ${corner} corner... weighing in at ${weighedLb(f)} pounds... with a professional record of ${rec}... from ${hometown(f).city}, ${f.nat.name}...${belts.length?` the reigning, defending ${belts.map(b=>b.org).join(', ')} ${DIVS[f.dIdx].name} champion of the world...`:''} "${f.nick||'The Fighter'}"... ${f.name.toUpperCase()}!`;
}
function walkLine(f,first,loc){
  const pk=typeof persona==='function'?persona(f).k:'';
  const crowd=support(f,loc||hometown(f));
  const reaction=crowd>.55?'The place erupts.':crowd<.2?'A wall of boos follows him to the ring.':pk==='villain'?'Half the arena boos, half of it loves it.':'A big reception.';
  const style=f.trait&&f.trait.id==='showman'?'dancing all the way, hood up, entourage in matching jackets':f.trait&&f.trait.id==='hothead'?'staring straight at the opposite corner the whole way':f.age>=33?'calm, unhurried — he has done this walk many times':'focused, bouncing on his toes';
  return `🎵 ${first?'First to the ring':'And now'} — ${f.name} walks out to ${WALK_MUSIC[Math.floor(hashU(f.id*5+2)*WALK_MUSIC.length)]}, ${style}. ${reaction}`;
}
function broadcastIntro(fsx,fight,bill){
  const fa=fsx.fa,fb=fsx.fb,loc=fsx.loc,ann=announcerFor(loc),rds=fsx.maxR||12,d=fa.dIdx;
  const champ=[fa,fb].find(f=>holdsBeltIn(f,d)),chal=champ?(champ===fa?fb:fa):fb;
  const first=champ?chal:(support(fb,loc)<support(fa,loc)?fb:fa),second=first===fa?fb:fa;
  const ctx=titleContext(fa,fb,fight);
  const what=ctx.title?`${rndWords(rds)} rounds for the ${(ctx.orgs.length?ctx.orgs.join(', '):'')} ${DIVS[d].name} championship of the world`:`${rndWords(rds)} rounds of ${DIVS[d].name.toLowerCase()} action`;
  const lines=[
    walkLine(first,true,loc),walkLine(second,false,loc),
    `🎤 ${ann}: "Ladies and gentlemen${loc?`, live from ${loc.city}`:''}... ${bill&&bill.label?`this is the ${bill.label.replace(/^[★👑⚔ ]+/,'').toLowerCase()}... `:''}scheduled for ${what}!"`,
    `🎤 "${introOf(fb,'red')}"`,
    `🎤 "And his opponent... ${introOf(fa,'blue')}"`,
    `🧑‍⚖️ ${fsx.ref?fsx.ref.name:'The referee'} brings them together: "You've had your instructions. Protect yourselves at all times. Touch gloves — let's go."`,
  ];
  [[fa,fsx.rusta],[fb,fsx.rustb]].forEach(([f,r])=>{if(r>=.35)lines.splice(2,0,`🎙 ${f.name.split(' ').pop()} hasn't fought in ${layoffOf(f)} weeks — the commentators are wondering about ring rust.`);});
  return lines.map(l=>isW(d)?sheify(l):l);
}
function stopTime(res,rds){const len=isW(res.fa.dIdx)?120:180,s=20+Math.floor(hashU((res.koRnd||1)*97+(res.punchesA?res.punchesA.landed:0))*(len-25));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
function broadcastResult(res,fight){
  const fa=res.fa,fb=res.fb,d=fa.dIdx,ann=announcerFor(res.loc),rds=schedRounds(fa,fb,fight);
  const L=[];
  if(res.nc){L.push(`🎤 ${ann}: "Ladies and gentlemen... referee ${res.ref||''} has ruled this bout a NO CONTEST."`);}
  else if(isDec(res.method)){
    const done=res.judges&&res.judges[0]?res.judges[0].rounds.length:rds;
    L.push(`🎤 ${ann}: "Ladies and gentlemen, after ${rndWords(done)} rounds${res.tech?' — and a stoppage caused by an accidental headbutt —':''} we go to the scorecards..."`);
    (res.judges||[]).forEach(j=>{const hi=Math.max(j.tA,j.tB),lo=Math.min(j.tA,j.tB),who=j.tA>j.tB?fa:j.tB>j.tA?fb:null;L.push(`🎤 "${j.name} scores it ${hi}–${lo}${who?` for ${who.name}`:', a draw'}..."`);});
    if(res.draw)L.push(`🎤 "...this contest is declared a ${res.method.toUpperCase()}!"`);
  } else {
    L.push(`🎤 ${ann}: "Ladies and gentlemen, the referee stopped this contest at ${stopTime(res,rds)} of round number ${rndWords(res.koRnd||1)}..."`);
  }
  if(!res.draw&&!res.nc){
    const w=res.winner,ctx=fight?titleContext(fa,fb,fight):titleContext(fa,fb,null);
    const held=holdsBeltIn(w,d),title=ctx.title;
    const kept=beltsIn(w,d).map(b=>b.org).filter(o=>ctx.orgs.includes(o)),gained=ctx.orgs.filter(o=>!kept.includes(o)),dn=DIVS[d].name.toUpperCase();
    const tag=!title?'':kept.length&&gained.length?`AND STILL ${kept.join(', ')} CHAMPION... AND NOW ALSO THE ${gained.join(', ')} ${dn} CHAMPION OF THE WORLD`:kept.length?`AND STILL... ${kept.join(', ')} ${dn} CHAMPION OF THE WORLD`:`AND THE NEW... ${gained.join(', ')} ${dn} CHAMPION OF THE WORLD`;
    L.push(`🎤 "...the winner, by ${res.method.toLowerCase()}${title?'...':''} ${tag}${tag?'... ':''}${w.nick?`'${w.nick}' `:''}${w.name.toUpperCase()}!!!"`);
  }
  return L.map(l=>isW(d)?sheify(l):l);
}
// CompuBox-style numbers
function punchStatsHTML(res){
  const js=f=>({OUTBOXER:.55,BOXER_P:.45,COUNTER:.4,SWARMER:.3,SLUGGER:.25}[f.styleKey||'BOXER_P']||.4);
  const split=(f,p)=>{const j=js(f),jt=Math.round(p.thrown*j),pt=p.thrown-jt;const wJ=j*.75,wP=(1-j)*1.15;const jl=Math.min(jt,Math.round(p.landed*wJ/(wJ+wP)));return{jt,jl,pt,pl:Math.max(0,p.landed-jl)};};
  const A=split(res.fa,res.punchesA),B=split(res.fb,res.punchesB),pc=(l,t)=>t?Math.round(l/t*100)+'%':'—';
  const per={a:[],b:[]};(res.evts||[]).forEach(ev=>{let a=0,b=0;(ev.exchanges||[]).forEach(x=>{if(x.by==='a')a+=x.landed||0;else b+=x.landed||0;});per.a.push(a);per.b.push(b);});
  const max=Math.max(1,...per.a,...per.b);
  const row=(l,x,y)=>`<tr><td>${l}</td><td style="color:var(--blue)">${x}</td><td style="color:var(--red)">${y}</td></tr>`;
  return `<div class="ps-wrap"><div class="analytics-title" style="margin-top:10px"><span>PUNCH STATS</span><span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">landed / thrown</span></div>
    <table class="ps-t"><thead><tr><th></th><th style="color:var(--blue)">${res.fa.name.split(' ').pop()}</th><th style="color:var(--red)">${res.fb.name.split(' ').pop()}</th></tr></thead><tbody>
    ${row('Total punches',`${res.punchesA.landed}/${res.punchesA.thrown} · ${pc(res.punchesA.landed,res.punchesA.thrown)}`,`${res.punchesB.landed}/${res.punchesB.thrown} · ${pc(res.punchesB.landed,res.punchesB.thrown)}`)}
    ${row('Jabs',`${A.jl}/${A.jt} · ${pc(A.jl,A.jt)}`,`${B.jl}/${B.jt} · ${pc(B.jl,B.jt)}`)}
    ${row('Power punches',`${A.pl}/${A.pt} · ${pc(A.pl,A.pt)}`,`${B.pl}/${B.pt} · ${pc(B.pl,B.pt)}`)}
    ${row('Knockdowns',res.kdB||0,res.kdA||0)}${res.ctrlR&&(res.ctrlR.a+res.ctrlR.b)?row('Rounds controlled',res.ctrlR.a,res.ctrlR.b):''}</tbody></table>
    <div class="ps-rounds">${per.a.map((a,i)=>`<div class="ps-r"><div class="ps-bars"><div style="height:${Math.round(a/max*34)}px;background:var(--blue)"></div><div style="height:${Math.round(per.b[i]/max*34)}px;background:var(--red)"></div></div><div class="ps-n">${i+1}</div></div>`).join('')}</div>
    <div style="font-size:calc(12px * var(--fs,1));color:var(--dim);text-align:center">punches landed, round by round</div></div>`;
}

// ═══════════════════════════════════════════════
// HISTORY BOOK — title fight archive, lineal champions, head-to-head, calendar
// ═══════════════════════════════════════════════
const HIST_MAX=600,H2H_MAX=1500;
function hName(f){return f?f.name:'?';}
// Every fight's result passes through here (yours and the world's)
function recordBout(fa,fb,res,ctx){
  if(!fa||!fb||!res)return;
  stanceAfter(fa,fb);
  S.h2h=S.h2h||{};const k=pairKey(fa,fb);
  (S.h2h[k]=S.h2h[k]||[]).push({wk:S.week,w:res.nc?-1:res.draw?0:res.winner.id,m:res.method,r:res.koRnd||null});
  const keys=Object.keys(S.h2h);if(keys.length>H2H_MAX)delete S.h2h[keys[0]];
  if(ctx&&ctx.title){
    S.tHist=S.tHist||[];
    const d=fa.dIdx,held=f=>beltsIn(f,d).map(b=>b.org).filter(o=>ctx.orgs.includes(o));
    S.tHist.unshift({wk:S.week,d,orgs:ctx.orgs.slice(),a:fa.id,an:fa.name,b:fb.id,bn:fb.name,w:res.nc||res.draw?null:res.winner.id,wn:res.nc||res.draw?null:res.winner.name,
      m:res.method,r:res.koRnd||null,cards:cardsTxt(res).trim(),unif:!!ctx.unif,mine:!!(fa.myFighter||fb.myFighter),champ:[...held(fa),...held(fb)].length?(held(fa).length?fa.name:fb.name):null});
    if(S.tHist.length>HIST_MAX)S.tHist.pop();
  }
  preSet(fa);preSet(fb);   // before either record changes
  boutLog(fa,fb,res,ctx);
  try{repSave(res,ctx);}catch(e){console.error(e);}
  try{timelineAfter(fa,fb,res,ctx);}catch(e){}
  if(res&&!res.nc&&!res.draw&&res.winner&&res.loser){const W=res.winner,L=res.loser,lr=L.rank||99,wr=W.rank||99;
    if(W.rq==null)W.rq=(W.qw||0)*8;if(L.rq==null)L.rq=(L.qw||0)*8;
    const base=qwValue(lr);
    // a win is worth more the further up the ladder you jump; beating a lower-ranked man is worth little
    W.rq=Math.min(60,W.rq+(wr<lr?base*.35:base));
    if(lr<=10&&wr>lr)W.qw=Math.min(8,(W.qw||0)+1);
    // losing to a top man is no disgrace; losing to a nobody is
    if(wr<=10&&lr>40)L.rq=Math.max(-12,L.rq-4);else if(wr<=15)L.rq+=Math.min(3,qwValue(wr)*.15);}
  if(res&&!res.nc&&!res.draw&&res.winner&&res.winner.myFighter){const W=res.winner;
    if(layoffOf(W)>=52)S.rustWins=(S.rustWins||0)+1;
    if((res.method==='KO'||res.method==='TKO')&&(res.koRnd||0)>=10)S.lateKOs=(S.lateKOs||0)+1;}
  linealAfter(fa,fb,res);
  rivalAfter(fa,fb,res);
}
// The lineal champion: the man who beat the man
function linealInit(){
  if(S.lineal&&S.lineal.length>=DIVS.length)return;
  S.lineal=S.lineal||[];
  for(let d=S.lineal.length;d<DIVS.length;d++){
    const hs=[...new Set((S.belts[d]||[]).filter(Boolean).map(b=>b.hId))].map(fById).filter(Boolean).sort((x,y)=>beltsIn(y,d).length-beltsIn(x,d).length||y.rating-x.rating);
    const f=hs[0];S.lineal.push(f?{id:f.id,name:f.name,since:S.week,line:[{n:f.name,wk:S.week,how:'recognised as the man to beat'}]}:{id:null,name:null,since:S.week,line:[]});
  }
}
function linealAfter(fa,fb,res){
  if(!S.lineal)linealInit();
  const d=fa.dIdx,L=S.lineal[d];if(!L||res.draw||res.nc)return;
  const w=res.winner,l=res.loser;
  if(L.id&&l.id===L.id&&w.dIdx===d){
    L.id=w.id;L.name=w.name;L.since=S.week;L.line.unshift({n:w.name,wk:S.week,how:`beat ${l.name} (${res.method})`});fMile(w,'👑',`Became the lineal ${DIVS[d].name} champion — beat ${l.name}`);if(L.line.length>12)L.line.pop();
    log(`👑 ${w.name} is the new LINEAL ${DIVS[d].name} champion — the man who beat the man.`,w.myFighter?'hot':'world');
  } else if(!L.id&&(w.rank||99)<=2&&(l.rank||99)<=2){
    L.id=w.id;L.name=w.name;L.since=S.week;L.line.unshift({n:w.name,wk:S.week,how:`won #1 vs #2 against ${l.name}`});
    log(`👑 ${w.name} beats ${l.name} in a #1 vs #2 fight and is recognised as LINEAL ${DIVS[d].name} champion.`,w.myFighter?'hot':'world');
  }
}
function linealTick(){
  linealInit();
  S.lineal.forEach((L,d)=>{if(!L.id)return;const f=fById(L.id);
    if(!f||f.retired||f.dIdx!==d){L.line.unshift({n:'— vacant —',wk:S.week,how:f?(f.dIdx!==d?`${L.name} moved divisions`:`${L.name} retired`):`${L.name} retired`});L.id=null;L.name=null;L.since=S.week;}});
}
const isLineal=f=>!!(S.lineal&&S.lineal[f.dIdx]&&S.lineal[f.dIdx].id===f.id);
function h2hOf(a,b){const L=(S.h2h||{})[pairKey(a,b)]||[];let wa=0,wb=0,dr=0;L.forEach(x=>{if(x.w===a.id)wa++;else if(x.w===b.id)wb++;else if(x.w===0)dr++;});return{n:L.length,wa,wb,dr,list:L};}
// ── The History tab
let histDiv='all',histQ='';
function renderHistory(el){
  document.getElementById('bcast-txt').textContent=`HISTORY BOOK — ${calYearOf(S.week)}`;
  linealInit();
  const wk=w=>wkShort(w);
  const divBtns=`<div class="div-filter"><button class="dft-btn ${histDiv==='all'?'on':''}" data-hd="all">ALL</button>${DIVS.map((x,i)=>`<button class="dft-btn ${histDiv===String(i)?'on':''}" data-hd="${i}">${x.abbr}</button>`).join('')}</div>`;
  const dShow=histDiv==='all'?DIVS.map((_,i)=>i):[+histDiv];
  // upcoming
  const up=[...S.card.filter(c=>c.isMine&&c.fightWeek).map(c=>({wk:c.fightWeek,t:`${c.fa.name} vs ${c.fb.name}`,l:fightBill(c).label||DIVS[c.fa.dIdx].name,mine:true})),
    ...S.orders.filter(o=>o.fightWeek&&o.status==='scheduled').map(o=>({wk:o.fightWeek,t:`${hName(fById(o.aId))} vs ${hName(fById(o.bId))}`,l:`${ORGS[o.oi]} ${DIVS[o.d].name} ${ORDER_LABEL[o.type].toLowerCase()}`}))].sort((a,b)=>a.wk-b.wk).slice(0,12);
  let h=`<div class="ptitle">📅 COMING UP</div>${up.length?`<table class="rtable"><tbody>${up.map(u=>`<tr class="${u.mine?'mr':''}"><td style="white-space:nowrap">${wkTxt(u.wk)}</td><td>${u.t}</td><td style="color:var(--gold);font-size:calc(12.5px * var(--fs,1))">${u.l}</td></tr>`).join('')}</tbody></table>`:'<div class="snote">Nothing scheduled yet.</div>'}`;
  // lineal
  h+=`<div class="ptitle" style="margin-top:14px">👑 LINEAL CHAMPIONS — the man who beat the man</div>${divBtns}<table class="srt rtable"><thead><tr><th>DIVISION</th><th>LINEAL CHAMPION</th><th>SINCE</th><th>THE LINE</th></tr></thead><tbody>${dShow.map(d=>{const L=S.lineal[d];const f=L&&L.id&&fById(L.id);
    return `<tr class="${f&&f.myFighter?'mr':''}"><td>${DIVS[d].name}</td><td>${f?`${nb(f.nat)} <a data-pf="${f.id}">${f.name}</a> <span class="hs-rec">${recTxt(f)}</span>`:'<span style="color:var(--dim)">vacant</span>'}</td><td style="white-space:nowrap">${L?wk(L.since):''}</td><td style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${L?L.line.slice(0,4).map(x=>`${x.n} <i>(${x.how})</i>`).join(' ← '):''}</td></tr>`;}).join('')}</tbody></table>`;
  // title fight archive
  const T=(S.tHist||[]).filter(t=>dShow.includes(t.d)).slice(0,60);
  h+=`<div class="ptitle" style="margin-top:14px">🏆 WORLD TITLE FIGHTS</div>${T.length?`<table class="srt rtable"><thead><tr><th>WHEN</th><th>DIV</th><th>BELTS</th><th>FIGHT</th><th>RESULT</th></tr></thead><tbody>${T.map(t=>`<tr class="${t.mine?'mr':''}"><td style="white-space:nowrap">${wk(t.wk)}</td><td>${DIVS[t.d].abbr}</td><td style="color:var(--gold)">${t.orgs.join(' ')}${t.unif?' ⚔':''}</td><td>${t.an} vs ${t.bn}</td><td>${t.wn?`<b>${t.wn}</b> ${t.m}${t.r?' R'+t.r:''}${t.cards?' '+t.cards:''}${t.champ?(t.wn===t.champ?' · retains':' · NEW CHAMPION'):' · wins vacant title'}`:`${t.m}${t.cards?' '+t.cards:''}`}</td></tr>`).join('')}</tbody></table>`:'<div class="snote">No world title fights recorded yet — the history book starts now.</div>'}`;
  // rivalries
  {const RT=rivalTable();h+=`<div class="ptitle" style="margin-top:14px">🔥 RIVALRIES</div>${RT.length?`<table class="srt rtable"><thead><tr><th>FEUD</th><th>H2H</th><th>STATUS</th></tr></thead><tbody>${RT.map(x=>`<tr class="${x.mine?'mr':''}"><td>${x.A.name} vs ${x.B.name}</td><td><b>${x.rv.wa}–${x.rv.wb}${x.rv.dr?'–'+x.rv.dr:''}</b></td><td style="color:var(--gold)">${x.rv.lbl}</td></tr>`).join('')}</tbody></table>`:'<div class="snote">No real rivalries yet. Wars, split decisions and late knockouts build them; a 1–1 record demands a decider.</div>'}`;}
  // head to head
  h+=`<div class="ptitle" style="margin-top:14px">🔎 HEAD TO HEAD</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><input id="h2h-q" placeholder="Type a fighter's name…" value="${histQ.replace(/"/g,'')}" style="flex:1;min-width:180px;padding:6px;background:#191613;border:1px solid var(--border);color:var(--text);font-size:calc(14px * var(--fs,1))"/></div><div id="h2h-out"></div>`;
  h+=histExtraHTML();
  el.innerHTML=h;
  histExtraWire(el);
  el.querySelectorAll('[data-hd]').forEach(b=>b.onclick=()=>{histDiv=b.dataset.hd;renderHistory(el);});
  el.querySelectorAll('[data-pf]').forEach(a=>a.onclick=()=>{const f=fById(+a.dataset.pf);if(f)showProfile(f);});
  const q=document.getElementById('h2h-q'),out=document.getElementById('h2h-out');
  const show=()=>{histQ=q.value.trim();const f=histQ.length>=3&&S.fighters.find(x=>x.name.toLowerCase().includes(histQ.toLowerCase()));
    if(!f){out.innerHTML=histQ?'<div class="snote">No fighter by that name.</div>':'';return;}
    const opps=Object.entries(S.h2h||{}).filter(([k])=>k.split('-').map(Number).includes(f.id)).map(([k,L])=>{const oid=k.split('-').map(Number).find(x=>x!==f.id);return{o:fById(oid),L};}).filter(x=>x.o);
    out.innerHTML=`<div style="margin-bottom:4px"><b>${f.name}</b> <span class="hs-rec">${recTxt(f)}</span>${isLineal(f)?' · 👑 lineal champion':''}</div>${opps.length?`<table class="srt rtable"><thead><tr><th>OPPONENT</th><th>H2H</th><th>FIGHTS</th></tr></thead><tbody>${opps.map(({o,L})=>{const r=h2hOf(f,o);return `<tr><td>${nb(o.nat)} ${o.name}</td><td><b>${r.wa}-${r.wb}${r.dr?'-'+r.dr:''}</b></td><td style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${L.map(x=>`${wk(x.wk)}: ${x.w===f.id?'W':x.w===o.id?'L':x.w===0?'D':'NC'} ${x.m}${x.r?' R'+x.r:''}`).join(' · ')}</td></tr>`;}).join('')}</tbody></table>`:'<div class="snote">No fights on record against anyone yet (the record book only covers fights since it opened).</div>'}`;};
  q.oninput=show;show();
}

// ═══════════════════════════════════════════════
// RING RUST, SCAR TISSUE AND WORN-OUT BODIES
// ═══════════════════════════════════════════════
const lastBout=f=>{const h=f.hist&&f.hist[0];return h?h.week:null;};
function layoffOf(f,atWeek){const l=lastBout(f);return l==null?0:Math.max(0,(atWeek==null?S.week:atWeek)-l);}
// 0 = sharp, 1 = badly rusty. Starts biting after about 30 weeks out; age makes it worse, a long camp shakes it off
function rustOf(f,atWeek,campWks){
  const L=layoffOf(f,atWeek);if(L<30)return 0;
  let r=Math.min(1,(L-26)/60);
  r*=1+Math.max(0,f.age-32)*.04;
  r*=1-Math.min(.6,(campWks||0)/10);
  if(f.trait&&f.trait.id==='warrior')r*=.85;
  return Math.max(0,Math.min(1.2,r));
}
const rustLbl=r=>r>=.7?['SEVERE RING RUST','var(--red)']:r>=.35?['RING RUST','var(--orange)']:r>0?['SLIGHTLY RUSTY','var(--gold)']:null;
function rustInit(fs,fight){
  ['a','b'].forEach(k=>{const s=fs.sides[k],f=s.f;
    const wks=f.myFighter?((fight&&fight.camp&&fight.camp.wks)||0):6;
    const r=rustOf(f,null,wks);
    if(r>0){s.accCamp*=1-.06*r;s.sta*=1-.07*r;s.maxSta*=1-.07*r;s.chinBonus-=2.5*r;fs['rust'+k]=r;}
    const sc=f.scars||{};
    if(sc.hand>=2){s.camp*=.97;fs['brit'+k]=true;}      // brittle hands: he can't let them go
    if(sc.jaw>=1||sc.conc>=2){s.chinBonus-=Math.min(3,(sc.jaw||0)*1.2+(sc.conc||0)*.8);}
  });
  return fs;
}
// every injury leaves something behind
function scarNote(f,key){
  f.scars=f.scars||{};f.scars[key]=(f.scars[key]||0)+1;const n=f.scars[key];
  if(!f.myFighter)return;
  fMile(f,'🏥',`${INJURIES[key].name}${n>1?' (again)':''}`);
  if(key==='hand'&&n===2)log(`🦴 ${f.name} has broken that hand before. Now it's brittle — he'll never throw it with full trust again.`,'red');
  else if(key==='cut'&&n===3)log(`🩸 ${f.name} has scar tissue over the eye now. It will open up again.`,'red');
  else if(n>=2&&key!=='hand'&&key!=='cut')log(`🩹 It's the second ${INJURIES[key].name.toLowerCase()} for ${f.name}. His body is keeping score.`,'red');
}
const scarMult=(f,key)=>Math.min(2.5,1+.4*((f.scars||{})[key]||0));
// worn-out bodies: "he hasn't been the same since that war"
function scarTick(){
  S.myF.forEach(f=>{const w=f.wear||0;
    if(w>=60&&!f.worn60){f.worn60=true;fMile(f,'🕰','The wars are catching up — worn down');log(`🕰 ${f.name} hasn't been the same since the wars. ${Math.round(w)}/100 punishment — the gym notices it in sparring.`,'red');}
    else if(w>=80&&!f.worn80){f.worn80=true;log(`⚠ The doctor pulls you aside about ${f.name}: "Another bad beating and I'd stop it."`,'red');}
    if(w<45&&f.worn60){f.worn60=false;}
  });
}

