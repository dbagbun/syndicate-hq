// ═══════════════════════════════════════════════
// STANCE — orthodox, southpaw and the rare switch-hitter
// ═══════════════════════════════════════════════
const STANCES={O:{name:'Orthodox',short:'ORTH'},S:{name:'Southpaw',short:'LEFTY'},X:{name:'Switch-hitter',short:'SWITCH'}};
function rollStance(){const r=Math.random();return r<.17?'S':r<.21?'X':'O';}
// Fighters from old saves get a stance from their id, so it never changes between loads
function stanceOf(f){
  if(!f)return 'O';
  if(!f.stance){const r=(Math.imul(f.id||0,2654435761)>>>0)%100;f.stance=r<17?'S':r<21?'X':'O';}
  return f.stance;
}
const isLefty=f=>stanceOf(f)!=='O';
const stanceName=f=>STANCES[stanceOf(f)].name;
const leftySeen=f=>Math.min(1,(f.spExp||0)/8); // 8 fights against left-handers and he's seen it all
// Accuracy edge in the stance matchup: what the attacker gains, and what he loses
function stanceEdge(f,o){
  const a=stanceOf(f),b=stanceOf(o);let bon=0,pen=0;
  if(a==='S'&&b==='O')bon=.05*(1-.6*leftySeen(o));   // the left hand down the middle, against a man who rarely sees it
  if(a==='X')bon=.02;                                 // switches to whatever is working
  if(a==='O'&&b==='S')pen=.035*(1-leftySeen(f));      // it's the orthodox man who has to adjust
  if(a==='O'&&b==='X')pen=.02*(1-leftySeen(f));
  return{bon,pen};
}
function stanceMult(f,o){const e=stanceEdge(f,o);return(1+e.bon)*(1-e.pen);}
function stanceAfter(fa,fb){[[fa,fb],[fb,fa]].forEach(([f,o])=>{if(isLefty(o))f.spExp=Math.min(20,(f.spExp||0)+1);});}
// who the stance match-up favours: 0 nobody, 1 fa, 2 fb
function stanceLead(fa,fb){const ma=stanceMult(fa,fb),mb=stanceMult(fb,fa);return Math.abs(ma-mb)<.01?0:ma>mb?1:2;}
// the orthodox man's experience against left-handers, when it matters
function stanceNote(fa,fb){
  const n=f=>{const o=f===fa?fb:fa;if(!isLefty(o)||isLefty(f))return '';const k=f.spExp||0;
    return `${surname(f)} has faced ${k?k:'no'} left-hander${k===1?'':'s'}${k>=8?' — he has seen it all':k?'':' — expect him to struggle early'}.`;};
  return [n(fa),n(fb)].filter(Boolean).join(' ');
}
const stanceTag=f=>isLefty(f)?`<span class="stance-tag">${STANCES[stanceOf(f)].short}</span>`:'';
SPAR.lefty={name:'Southpaw partner',cost:600,desc:'A left-hander to get his timing right against the other stance. Only matters if the opponent is a southpaw or switch-hitter.'};

// ═══════════════════════════════════════════════
// POUND FOR POUND — the best fighters in the world, whatever the weight
// ═══════════════════════════════════════════════
const P4P_N=10;
function p4pScore(f){
  const n=boutsOf(f);
  if(n<8||!f.rank||f.rank>15)return null;
  const d=f.dIdx;
  let s=f.rating;
  s+=Math.max(-6,Math.min(24,(f.rq||0)*.4));                       // who he has beaten
  s+=beltsIn(f,d).length*5+(S.undisputed&&S.undisputed[d]===f.id?12:0)+(isLineal(f)?4:0);
  s+=(16-f.rank)*.6;
  if(!f.losses&&n>=12)s+=4;
  s+=Math.min(6,(f.streak||0)*.75);
  s+=Math.min(10,(f.sfWins||0)*5);                                   // beat a P4P star from another division
  (f.hist||[]).slice(0,3).forEach(h=>{if(h.r==='L')s-=4;});
  const last=f.hist&&f.hist[0]?f.hist[0].week:null;
  if(last!=null&&S.week-last>40)s-=Math.min(10,(S.week-last-40)/4); // out of sight, out of the list
  if(f.age>36)s-=(f.age-36)*1.5;
  return s;
}
function p4pList(women){
  const out=[];
  (S.rankings||[]).forEach((R,d)=>{if(isW(d)!==women)return;R.slice(0,15).forEach(f=>{const sc=p4pScore(f);if(sc!=null)out.push({f,sc});});});
  return out.sort((a,b)=>b.sc-a.sc).slice(0,P4P_N);
}
function p4pState(){if(!S.p4p)S.p4p={m:[],w:[],prev:{m:[],w:[]},topWks:0};return S.p4p;}
function p4pPos(f){const P=p4pState(),L=P[isFem(f)?'w':'m']||[],i=L.indexOf(f.id);return i<0?null:i+1;}
function p4pTick(evts){
  const P=p4pState();
  ['m','w'].forEach(k=>{
    const L=p4pList(k==='w'),old=P[k]||[];
    P.prev[k]=old.slice();P[k]=L.map(x=>x.f.id);
    const top=L[0]&&L[0].f,lbl=k==='w'?"women's pound-for-pound":'pound-for-pound';
    if(top&&old.length&&old[0]!==top.id){
      if(top.myFighter){gainRep(4);boostStar(top,6);log(`👑 ${top.name} is the new ${lbl} No.1 — the best fighter in the world, at any weight.`,'hot');toast(`👑 ${top.name} is ${lbl} No.1!`,'t',5000);}
      else log(`👑 ${top.name} (${DIVS[top.dIdx].name}) takes over as ${lbl} No.1.`,'world');
      if(evts)evts.push(`👑 New P4P No.1: ${top.name}`);
    }
    L.forEach((x,i)=>{
      const f=x.f;f.p4pBest=Math.min(f.p4pBest||99,i+1);
      if(i===0){f.p4pTopWks=(f.p4pTopWks||0)+1;if(f.myFighter)P.topWks=(P.topWks||0)+1;}
      if(f.myFighter&&old.length&&!old.includes(f.id)&&i>0){gainRep(2);boostStar(f,3);log(`📈 ${f.name} enters the ${lbl} top ${P4P_N} at No.${i+1}.`,'green');}
    });
  });
}
function p4pTableHTML(k){
  const P=p4pState(),ids=P[k]||[],prev=P.prev[k]||[];
  if(!ids.length)return `<div class="empty">Not enough proven fighters yet — the list needs men and women with eight or more pro fights who are ranked in their division's top 15.</div>`;
  const rows=ids.map(fById).filter(Boolean).map((f,i)=>{
    const was=prev.indexOf(f.id),mv=!prev.length?'':was<0?'<span class="trend-up">NEW</span>':was>i?`<span class="trend-up">↑${was-i}</span>`:was<i?`<span class="trend-dn">↓${i-was}</span>`:'<span class="trend-flat">–</span>';
    const fB=beltsIn(f,f.dIdx);
    return `<tr class="${i===0?'rch':''} ${f.myFighter?'mr':''}" data-fid="${f.id}">
      <td class="rnum">${i===0?'♛':i+1}</td><td>${mv}</td>
      <td>${nb(f.nat)} ${f.name}${f.myFighter?' <span class="tag tag-my">MY</span>':''}${fB.map(b=>` <span class="tag tag-ch">${b.org}</span>`).join('')}${isLineal(f)?' 👑':''}${f.gpWins?' 🏆':''}</td>
      <td style="font-size:calc(12px * var(--fs,1))">${DIVS[f.dIdx].abbr} #${f.rank}</td>
      <td style="font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${recTxt(f)}</td>
      <td style="color:var(--gold);font-family:'Share Tech Mono',monospace;font-size:calc(13px * var(--fs,1))">${rtgTxt(f)}</td>
      <td style="font-size:calc(12px * var(--fs,1));color:var(--dim)">${f.p4pTopWks?f.p4pTopWks+' wk at No.1':''}</td></tr>`;
  }).join('');
  return `<table class="srt rtable"><thead><tr><th>#</th><th></th><th>FIGHTER</th><th>DIV</th><th>REC</th><th>RTG</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}
function p4pHTML(){
  const P=p4pState();
  if(!P.m.length&&!P.w.length){P.m=p4pList(false).map(x=>x.f.id);P.w=p4pList(true).map(x=>x.f.id);}
  return `<div class="snote">Pound for pound: who would win if everyone were the same size? Built from ability, who they've beaten, titles held, form and activity — the division doesn't matter. Updated weekly. Your fighters have spent <b>${P.topWks||0}</b> week${P.topWks===1?'':'s'} at No.1.</div>
    <div class="div-hdr">Pound for pound — men</div>${p4pTableHTML('m')}
    <div class="div-hdr">Pound for pound — women</div>${p4pTableHTML('w')}${sfHTML()}`;
}

// ═══════════════════════════════════════════════
// GRAND PRIX — eight-man knockout tournaments: quarter-finals, semis, a final,
// the trophy, prize money and a mandatory title shot for the winner
// ═══════════════════════════════════════════════
const GP_RND=['Quarter-final','Semi-final','Final'];
const GP_PURSE=[.5,.65,.9];
const GP_SHARE=[.05,.15,.35];       // of the prize pot, for going out in each round          // share of a vacant-title purse for each round
const GP_PAIRS=[[0,7],[3,4],[1,6],[2,5]]; // seeds 1 and 2 can only meet in the final
function gpState(){if(!S.gp)S.gp={seq:0,next:Math.max(S.week+6,20)+rnd(10),cur:null,done:[]};return S.gp;}
const gpCur=()=>gpState().cur;
const gpRnds=t=>isW(t.d)?10:12;
function gpOut(t){const s=new Set();t.rounds.flat().forEach(m=>{if(m.w)s.add(m.w===m.a?m.b:m.a);});return s;}
function gpAlive(t){if(!t)return [];const out=gpOut(t);return t.seeds.filter(id=>!out.has(id));}
function gpLocked(id){const t=gpCur();return !!t&&gpAlive(t).includes(id);}
function gpWeekOf(t,r){return t.wks[r];}
// Fighters the organisers would invite
function gpField(d,excl){
  const lk=lockedIds();
  return S.rankings[d].filter(f=>!f.myFighter&&f.rank<=24&&!excl.has(f.id)&&!lk.has(f.id)&&!holdsBeltIn(f,d)&&!activeOrderFor(f.id)
    &&f.age<38&&boutsOf(f)>=6&&(f.drugBan||0)<=S.week&&(f.medSusp||0)<=S.week&&f.coolUntil<=S.week+4&&(f.weightCamp||0)<=S.week);
}
function gpEligibleMine(d,qf){
  if(isPromo())return [];
  return S.myF.filter(f=>f.dIdx===d&&f.rank<=16&&!holdsBeltIn(f,d)&&!activeOrderFor(f.id)&&!f.bookedOnCard&&!S.card.some(c=>c.fa===f||c.fb===f)
    &&!f.injury&&f.coolUntil<=qf-2&&(f.weightCamp||0)<=S.week&&!(f.contract&&f.contract.fightsRemaining===0)&&!f.leavingTo&&(f.drugBan||0)<=S.week);
}
function gpAnnounce(evts){
  const G=gpState();
  const ok=DIVS.map((_,d)=>d).filter(d=>gpField(d,new Set()).length>=10);
  if(!ok.length){G.next=S.week+4;return;}
  const qf=S.week+7,mineDivs=ok.filter(d=>gpEligibleMine(d,qf).length);
  const d=mineDivs.length&&Math.random()<.6?pick(mineDivs):pick(ok);
  const seeds=gpField(d,new Set()).slice(0,8).map(f=>f.id);
  const elig=gpEligibleMine(d,qf).map(f=>f.id);
  const t={id:++G.seq,d,name:`${DIVS[d].name} Grand Prix`,yr:getYear(),ann:S.week,wks:[qf,qf+8,qf+18],seeds,rounds:[],r:0,
    status:'open',entryUntil:S.week+(elig.length?3:1),invite:elig.length?elig:null,mine:null,oi:rnd(4),pot:0};
  G.cur=t;
  log(`🏆 The ${t.name} is announced: eight of the division's best, three rounds, one trophy — and the winner becomes ${ORGS[t.oi]} mandatory challenger. Quarter-finals on ${wkTxt(qf)}.`,elig.length?'hot':'world');
  if(elig.length){toast(`🏆 ${t.name} — your fighters are invited!`,'t',6000);if(evts)evts.push(`🏆 Invited: ${t.name}`);}
  else if(evts)evts.push(`🏆 ${t.name} announced`);
}
function gpEnter(fid){
  const t=gpCur(),f=fById(fid);
  if(!t||t.status!=='open'||!t.invite||!f)return;
  if(!gpEligibleMine(t.d,t.wks[0]).includes(f)){toast(`${f.name} can't enter now — he's booked, hurt or tied up.`,'r',4000);return;}
  // he takes the place of the lowest-ranked invitee
  const worst=t.seeds.map(fById).filter(Boolean).sort((a,b)=>b.rank-a.rank)[0];
  t.seeds=t.seeds.filter(id=>id!==(worst&&worst.id));t.seeds.push(f.id);
  t.mine=f.id;t.invite=null;adjM(f,6);boostStar(f,3);
  S.offers=S.offers.filter(o=>o.fighter!==f||o.forced);
  log(`✍️ ${f.name} enters the ${t.name}.`,'blue');toast(`🏆 ${f.name} is in the ${t.name}!`,'g',4000);
  gpStart(t,null);
}
function gpDecline(){const t=gpCur();if(!t||t.status!=='open')return;t.invite=null;log(`You pass on the ${t.name}.`,'blue');gpStart(t,null);}
function gpStart(t,evts){
  // replace anyone who has dropped out since the announcement
  const keep=t.seeds.map(fById).filter(f=>f&&f.dIdx===t.d&&(f.id===t.mine?f.myFighter:!f.myFighter));
  const ex=new Set(keep.map(f=>f.id));
  gpField(t.d,ex).slice(0,8-keep.length).forEach(f=>keep.push(f));
  if(keep.length<8){log(`The ${t.name} is called off — not enough fighters.`,'world');gpState().cur=null;gpState().next=S.week+12;return;}
  keep.sort((a,b)=>a.rank-b.rank);t.seeds=keep.map(f=>f.id);
  t.status='running';t.r=0;t.invite=null;
  t.pot=Math.round(marketPurse(t.d,keep[0],keep[1],'vacant')*1.2*DIFF().purse/1000)*1000;
  t.rounds=[GP_PAIRS.map(([i,j])=>({a:t.seeds[i],b:t.seeds[j],w:null,wk:t.wks[0]}))];
  log(`🎲 ${t.name} draw: ${t.rounds[0].map(m=>`${fById(m.a).name} v ${fById(m.b).name}`).join(' · ')}.`,t.mine?'hot':'world');
  t.rounds[0].forEach(m=>gpBook(t,m));
}
const gpMineIn=(t,m)=>!!t.mine&&(m.a===t.mine||m.b===t.mine);
const gpFightOf=(t,r)=>S.card.find(c=>c.gpId===t.id&&c.gpR===r);
function gpBook(t,m){
  if(!gpMineIn(t,m))return;
  const me=fById(t.mine),opp=fById(m.a===t.mine?m.b:m.a);if(!me||!opp)return;
  if(me.injury&&me.injury.until>=m.wk){gpWalk(t,m,opp,`${me.name} is injured`);return;}
  me.coolUntil=Math.min(me.coolUntil,m.wk-1);
  const purse=Math.round(marketPurse(t.d,me,opp,'vacant')*GP_PURSE[t.r]*DIFF().purse/500)*500;
  S.card.push({fa:me,fb:opp,purse,isMine:true,isTitle:false,fightWeek:m.wk,campWeeks:m.wk-S.week,venue:null,promoter:'Grand Prix',
    gpId:t.id,gpR:t.r,rounds:gpRnds(t),beltStake:[]});
  me.bookedOnCard=opp.bookedOnCard=true;
  S.offers=S.offers.filter(o=>o.fighter!==me||o.forced);
  log(`📅 ${t.name} ${GP_RND[t.r]}: ${me.name} vs ${opp.name} — ${wkTxt(m.wk)}. Purse ${money(purse)}.`,'blue');
}
function gpWalk(t,m,winner,why){
  m.w=winner.id;m.meth='Walkover';m.txt=`${winner.name} advances — ${why}`;
  log(`🏆 ${t.name}: ${m.txt}.`,gpMineIn(t,m)?'red':'world');
}
// Draws can't stand in a knockout: the man ahead on the judges' combined totals goes through, then the higher-ranked
function gpTiebreak(res,A,B){
  const tA=(res.judges||[]).reduce((s,j)=>s+j.tA,0),tB=(res.judges||[]).reduce((s,j)=>s+j.tB,0);
  return tA!==tB?(tA>tB?res.fa:res.fb):((A.rank||99)<=(B.rank||99)?A:B);
}
function gpAIBout(t,m,evts){
  const A=fById(m.a),B=fById(m.b);
  const fs=createFight(A,B,null);fs.maxR=gpRnds(t);
  while(!fs.winner&&fs.round<fs.maxR)fightRound(fs,aiTactic(fs,'a'),aiTactic(fs,'b'));
  const res=finalizeFight(fs);worldRobbery(res);awardCand(res,null);
  recordBout(A,B,res,titleContext(A,B,{beltStake:[]}));
  let w;
  if(res.draw){drawRecord(A,B,res);w=gpTiebreak(res,A,B);m.txt=`${A.name} and ${B.name} draw (${res.method}) — ${w.name} goes through on the cards`;}
  else{
    w=res.winner;const l=res.loser;
    w.wins++;tallyKO(w,res.method);l.losses++;w.streak=(w.streak||0)+1;l.streak=0;
    [w,l].forEach((x,i)=>{x.hist=x.hist||[];x.hist.unshift({week:S.week,opp:(i?w:l).name,r:i?'L':'W',method:res.method});if(x.hist.length>10)x.hist.pop();});
    w.coolUntil=S.week+calcCD(true,false,w.rank);l.coolUntil=S.week+calcCD(false,res.method==='KO',l.rank);
    boostStar(w,4+t.r*2);
    m.txt=`${w.name} def. ${l.name} by ${res.method}${res.koRnd?' (Rd '+res.koRnd+')':''}`;
  }
  m.w=w.id;m.meth=res.method;
  log(`🏆 ${t.name} ${GP_RND[t.r]}: ${m.txt}.`,'world');
  if(evts&&t.r>0)evts.push(`🏆 GP ${GP_RND[t.r]}: ${w.name} wins`);
}
// A fighter who can't go on is replaced before the quarter-finals, and gives a walkover after
function gpCheck(t,m){
  const okF=f=>f&&S.fighters.includes(f)&&f.dIdx===t.d&&(f.id===t.mine?f.myFighter:!f.myFighter);
  ['a','b'].forEach(k=>{
    if(m.w||okF(fById(m[k])))return;
    const gone=fById(m[k]),other=fById(m[k==='a'?'b':'a']);
    const sub=t.r===0&&S.week<m.wk?gpField(t.d,new Set(t.seeds))[0]:null;
    if(sub){t.seeds[t.seeds.indexOf(m[k])]=sub.id;m[k]=sub.id;log(`🏆 ${t.name}: ${sub.name} replaces ${gone?gone.name:'a withdrawn fighter'}.`,'world');if(gpMineIn(t,m))gpRebook(t,m);return;}
    if(okF(other))gpWalk(t,m,other,`${gone?gone.name:'his opponent'} withdrew`);
    else{const s=gpField(t.d,new Set(t.seeds))[0];if(s){t.seeds.push(s.id);m[k]=s.id;}}
  });
}
function gpRebook(t,m){const c=gpFightOf(t,t.r);if(c){removeFromCard(c);c.fa.bookedOnCard=c.fb.bookedOnCard=false;}gpBook(t,m);}
function gpTick(evts){
  const G=gpState(),t=G.cur;
  if(!t){if(S.week>=G.next)gpAnnounce(evts);return;}
  if(t.status==='open'){if(S.week>=t.entryUntil)gpStart(t,evts);return;}
  const R=t.rounds[t.r];
  R.forEach(m=>{if(!m.w)gpCheck(t,m);});
  // your fighter's bout vanished from the card (injury, suspension, released): the opponent goes through
  R.forEach(m=>{if(!m.w&&gpMineIn(t,m)&&!gpFightOf(t,t.r)){const opp=fById(m.a===t.mine?m.b:m.a),me=fById(t.mine);if(opp)gpWalk(t,m,opp,`${me?me.name:'your fighter'} withdrew`);}});
  if(S.week>=gpWeekOf(t,t.r))R.forEach(m=>{if(!m.w&&!gpMineIn(t,m))gpAIBout(t,m,evts);});
  gpAdvance(t,evts);
}
function gpAdvance(t,evts){
  const R=t.rounds[t.r];
  if(!R.every(m=>m.w))return;
  if(t.r===2){gpFinish(t,evts);return;}
  const ws=R.map(m=>m.w);t.r++;
  t.rounds.push(ws.reduce((a,id,i)=>{if(i%2===0)a.push({a:id,b:ws[i+1],w:null,wk:t.wks[t.r]});return a;},[]));
  log(`🏆 ${t.name} ${GP_RND[t.r]}${t.r===1?'s':''} set: ${t.rounds[t.r].map(m=>`${fById(m.a).name} v ${fById(m.b).name}`).join(' · ')} — ${wkTxt(t.wks[t.r])}.`,t.rounds[t.r].some(m=>gpMineIn(t,m))?'hot':'world');
  t.rounds[t.r].forEach(m=>gpBook(t,m));
}
function gpFinish(t,evts){
  const G=gpState(),fm=t.rounds[2][0],W=fById(fm.w),L=fById(fm.w===fm.a?fm.b:fm.a);
  G.cur=null;G.next=S.week+8+rnd(10);
  if(!W)return;
  W.gpWins=(W.gpWins||0)+1;W.elimFor={d:t.d,oi:t.oi,week:S.week};
  // the body brings its next mandatory forward so the winner actually gets his shot
  {const b=S.belts[t.d][t.oi];if(b&&b.hId!==W.id)b.nextMand=Math.min(b.nextMand==null?Infinity:b.nextMand,Math.max(S.week+6,W.coolUntil-6));}
  G.done.unshift({id:t.id,name:t.name,d:t.d,yr:t.yr,wk:S.week,w:W.name,wId:W.id,ru:L?L.name:'—',mine:!!W.myFighter,mineIn:!!t.mine,meth:fm.meth||''});
  if(G.done.length>20)G.done.pop();
  if(W.myFighter){
    const cut=cutOf(W);
    S.gpWon=(S.gpWon||0)+1;ledger(`${t.name} prize — your ${pct(cut)} of ${money(t.pot)}`,Math.round(t.pot*cut));
    W.earnings=(W.earnings||0)+Math.round(t.pot*fighterTake(W));
    gainRep(12);boostStar(W,15);adjM(W,15);
    log(`🏆 ${W.name} WINS THE ${t.name.toUpperCase()}! The trophy, a ${money(t.pot)} prize — and ${ORGS[t.oi]} mandatory challenger status.`,'hot');
    setTimeout(()=>showCelebration(W.name,'GRAND PRIX',DIVS[t.d].name),600);
  } else {
    boostStar(W,10);
    log(`🏆 ${W.name} wins the ${t.name}${L?`, beating ${L.name} in the final`:''} — next in line for the ${ORGS[t.oi]} title.`,'world');
    if(L&&L.myFighter){gainRep(3);log(`${L.name} falls at the last — runner-up in the ${t.name}.`,'red');}
  }
  if(evts)evts.push(`🏆 ${W.name} wins the ${t.name}`);
}
// A player bout in the tournament has been fought
function gpAfter(fight,result){
  if(!fight.gpId)return;
  const t=gpCur();if(!t||t.id!==fight.gpId)return;
  const m=(t.rounds[fight.gpR]||[]).find(x=>!x.w&&gpMineIn(t,x));if(!m)return;
  const w=result.draw?gpTiebreak(result,fight.fa,fight.fb):result.winner,l=w===fight.fa?fight.fb:fight.fa;
  m.w=w.id;m.meth=result.method;
  m.txt=result.draw?`${fight.fa.name} and ${fight.fb.name} draw — ${w.name} goes through on the cards`:`${w.name} def. ${l.name} by ${result.method}${result.koRnd?' (Rd '+result.koRnd+')':''}`;
  if(w.myFighter){if(fight.gpR<2)log(`🏆 ${w.name} is through to the ${t.name} ${GP_RND[fight.gpR+1].toLowerCase()}${fight.gpR===0?'s':''}!`,'green');}
  else{log(`🏆 ${l.name} is out of the ${t.name} — ${GP_RND[fight.gpR].toLowerCase()} exit.`,'red');
    // the beaten finalist and semi-finalists take a share of the prize pot too
    const sh=GP_SHARE[fight.gpR]||0,v=Math.round(t.pot*sh*cutOf(l));
    if(v>0){ledger(`${t.name} — ${GP_RND[fight.gpR].toLowerCase()} prize share (your ${pct(cutOf(l))} of ${money(Math.round(t.pot*sh))})`,v);l.earnings=(l.earnings||0)+Math.round(t.pot*sh*fighterTake(l));}}
  if(t.r===fight.gpR)gpAdvance(t,null);
}
function gpInbox(items){
  const t=gpCur();if(!t||t.status!=='open'||!t.invite)return;
  const el=t.invite.map(fById).filter(f=>f&&f.myFighter);
  if(!el.length)return;
  items.push({type:'urg',icon:'🏆',title:`GRAND PRIX INVITATION — ${t.name.toUpperCase()}`,
    desc:`Eight fighters, quarter-finals on ${wkTxt(t.wks[0])}, final on ${wkTxt(t.wks[2])}. Purses every round, a prize for the winner and an ${ORGS[t.oi]} mandatory shot. One entry per gym — answer by ${wkTxt(t.entryUntil)}.`,
    btns:[...el.map(f=>({l:`ENTER ${f.name.toUpperCase()}`,c:'g',fn:()=>gpEnter(f.id)})),{l:'DECLINE',c:'r',fn:()=>gpDecline()}]});
}
function gpMatchHTML(t,m){
  const nm=id=>{const f=fById(id);if(!f)return '<span style="color:var(--dim)">TBC</span>';const out=m.w&&m.w!==id;
    return `<div class="gp-f${m.w===id?' w':''}${out?' l':''}${f.myFighter?' mine':''}" data-fid="${f.id}">${nb(f.nat)} ${f.name} <span class="hs-rec">${recTxt(f)}</span></div>`;};
  return `<div class="gp-m">${nm(m.a)}${nm(m.b)}<div class="gp-res">${m.w?m.txt||m.meth:`${wkTxt(m.wk)}`}</div></div>`;
}
function renderGP(el){
  document.getElementById('bcast-txt').textContent=`GRAND PRIX — ${wkTxt(S.week).toUpperCase()}`;
  const G=gpState(),t=G.cur;
  let h=`<div class="snote">Grand Prix tournaments: eight of a division's best, single elimination. Fighters are paid every round, the winner takes the trophy and prize money and becomes mandatory challenger for a world title. Belt-holders stay out of it. A draw goes to whoever is ahead on the judges' combined totals.</div>`;
  if(!t)h+=`<div class="empty">No Grand Prix running. The next one is expected around ${wkTxt(G.next)}.</div>`;
  else if(t.status==='open'){
    const el=(t.invite||[]).map(fById).filter(Boolean);
    h+=`<div class="div-hdr">${t.name} — the field</div><div class="gp-field">${t.seeds.map(fById).filter(Boolean).map(f=>`<div class="gp-f" data-fid="${f.id}">#${f.rank} ${nb(f.nat)} ${f.name} <span class="hs-rec">${recTxt(f)}</span></div>`).join('')}</div>
      <div class="snote">Quarter-finals ${wkTxt(t.wks[0])} · semi-finals ${wkTxt(t.wks[1])} · final ${wkTxt(t.wks[2])}. Winner: ${ORGS[t.oi]} mandatory.</div>`;
    if(el.length)h+=`<div class="gp-acts">${el.map(f=>`<button class="btn g" data-gpe="${f.id}">ENTER ${f.name.toUpperCase()}</button>`).join('')}<button class="btn r" data-gpd="1">DECLINE</button></div>`;
  } else {
    h+=`<div class="div-hdr">${t.name} <span style="font-size:calc(12px * var(--fs,1));color:var(--dim)">prize ${money(t.pot)} · winner becomes ${ORGS[t.oi]} mandatory · ${gpRnds(t)} rounds</span></div>
      <div class="gp-bracket">${GP_RND.map((n,r)=>`<div class="gp-col"><div class="gp-rn">${n.toUpperCase()}${r===1?'S':r===0?'S':''} · WK ${t.wks[r]}</div>${(t.rounds[r]||[]).map(m=>gpMatchHTML(t,m)).join('')||'<div class="gp-m"><div class="gp-res">To be decided</div></div>'}</div>`).join('')}</div>`;
  }
  if(G.done.length)h+=`<div class="div-hdr">Past winners</div><table class="srt rtable"><thead><tr><th>YEAR</th><th>TOURNAMENT</th><th>WINNER</th><th>RUNNER-UP</th></tr></thead><tbody>${G.done.map(x=>`<tr class="${x.mine?'mr':''}"><td>${x.yr}</td><td>${x.name}</td><td>${x.mine?'🏆 ':''}${x.w}</td><td>${x.ru}</td></tr>`).join('')}</tbody></table>`;
  el.innerHTML=h;
  el.querySelectorAll('[data-gpe]').forEach(b=>b.onclick=()=>{gpEnter(+b.dataset.gpe);renderAll();});
  el.querySelectorAll('[data-gpd]').forEach(b=>b.onclick=()=>{gpDecline();renderAll();});
  el.querySelectorAll('[data-fid]').forEach(r=>{const f=fById(+r.dataset.fid);if(f)r.onclick=()=>showProfile(f);});
}
function gpProfileLine(f){
  const t=gpCur(),bits=[];
  if(f.gpWins)bits.push(`🏆 ${f.gpWins}× Grand Prix winner`);
  if(t&&gpAlive(t).includes(f.id))bits.push(`in the ${t.name}`);
  const p=p4pPos(f);if(p)bits.push(`P4P No.${p}`);else if(f.p4pBest&&f.p4pBest<=P4P_N)bits.push(`best P4P No.${f.p4pBest}`);
  return bits.length?` | ${bits.join(' · ')}`:'';
}

GOALS.push(
  {id:'gp',   icon:'🏆',name:'Tournament King',      desc:'Win a Grand Prix',                   rw:{$:40000,r:10},chk:s=>(s.gpWon||0)>=1, pg:s=>({c:Math.min(1,s.gpWon||0),m:1})},
  {id:'p4p10',icon:'📈',name:'Best in the World',    desc:'Have a fighter in a pound-for-pound top 10',rw:{$:15000,r:6},chk:s=>S.myF.some(f=>p4pPos(f)),pg:s=>({c:S.myF.some(f=>p4pPos(f))?1:0,m:1})},
  {id:'p4p1', icon:'👑',name:'Pound-for-Pound King', desc:'Have the pound-for-pound No.1',      rw:{$:50000,r:12},chk:s=>S.myF.some(f=>p4pPos(f)===1),pg:s=>({c:S.myF.some(f=>p4pPos(f)===1)?1:0,m:1})},
);
GUIDE.splice(5,0,['🏆 Grand Prix &amp; pound for pound',`Once or twice a year a division holds a <b>Grand Prix</b>: eight contenders, quarter-finals, semis and a final. If one of yours is ranked in the top 16 you're invited (one entry per gym, answer from the inbox or the Grand Prix tab). The winner gets prize money and becomes a mandatory challenger. The <b>pound-for-pound</b> lists (Rankings tab) rank the best men and women in the world at any weight. Watch out for <b>southpaws</b>: they give fighters who rarely see them trouble, and a southpaw sparring partner in camp helps.`]);
