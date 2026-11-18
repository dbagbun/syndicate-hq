// ═══════════════════════════════════════════════
// SUPERFIGHTS & THE POUND-FOR-POUND DEBATE — P4P stars from neighbouring
// divisions meet at a catchweight (the man moving up gives away a little size),
// the winner gets real P4P credit; the press argue about who's No.1, and the
// longest reigns at the top go in the record book. Also: Grand Prix prize
// shares for the beaten finalist and semi-finalists (see gpAfter).
// State: S.sf {next, ann, done[], offerWk, debateWk, reigns[], top}; f.sfWins
// ═══════════════════════════════════════════════
function sfState(){if(!S.sf)S.sf={next:S.week+16+rnd(12),ann:null,done:[],offerWk:-99,debateWk:-99,reigns:[],top:null,mineWon:0};return S.sf;}
const sfAdj=(a,b)=>a.dIdx!==b.dIdx&&isW(a.dIdx)===isW(b.dIdx)&&Math.abs(a.dIdx-b.dIdx)===1;
const sfFree=(f,wk)=>f&&!f.retired&&!f.injury&&!f.bookedOnCard&&!S.card.some(c=>c.fa===f||c.fb===f)&&f.coolUntil<=wk&&!gpLocked(f.id)&&!activeOrderFor(f.id)&&(f.drugBan||0)<=wk&&(f.weightCamp||0)<=wk;
// the world's best pairs across a weight line, best first
function sfPairs(women,mine){
  const P=p4pState(),L=(P[women?'w':'m']||[]).slice(0,8).map(fById).filter(Boolean),out=[];
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];
    if(!sfAdj(a,b))continue;if(mine==null?(a.myFighter||b.myFighter):!(a.myFighter^b.myFighter))continue;
    out.push([a,b,i+j]);}
  return out.sort((x,y)=>x[2]-y[2]);
}
// in the ring: the man moving up gives away a little size
function sfInit(fs){
  const A=fs.sides.a.f,B=fs.sides.b.f;
  if(A.dIdx!==B.dIdx&&isW(A.dIdx)===isW(B.dIdx)){const s=A.dIdx>B.dIdx?fs.sides.a:fs.sides.b;s.camp*=.96;s.chinBonus-=1.5;fs.catchweight=true;}
  return fs;
}
const sfRounds=f=>isW(f.dIdx)?10:12;
function sfAIBout(A,B){
  const fs=createFight(A,B,null);fs.maxR=sfRounds(A);
  while(!fs.winner&&fs.round<fs.maxR)fightRound(fs,aiTactic(fs,'a'),aiTactic(fs,'b'));
  const res=finalizeFight(fs);awardCand(res,{isTitle:false});
  recordBout(A,B,res,titleContext(A,B,{beltStake:[]}));
  if(res.draw)drawRecord(A,B,res);
  else{const w=res.winner,l=res.loser;
    w.wins++;tallyKO(w,res.method);l.losses++;w.streak=(w.streak||0)+1;l.streak=0;
    [w,l].forEach((x,i)=>{x.hist=x.hist||[];x.hist.unshift({week:S.week,opp:(i?w:l).name,r:i?'L':'W',method:res.method});if(x.hist.length>10)x.hist.pop();});
    w.coolUntil=S.week+calcCD(true,false,w.rank);l.coolUntil=S.week+calcCD(false,res.method==='KO',l.rank);}
  return res;
}
// after any superfight: the record book, the winner's P4P credit
function sfSettle(A,B,res,mine){
  const G=sfState(),w=res.draw?null:res.winner,l=w?(w===A?B:A):null;
  if(w){w.sfWins=(w.sfWins||0)+1;boostStar(w,8);boostStar(l,2);}
  else [A,B].forEach(f=>boostStar(f,3));
  G.done.unshift({wk:S.week,a:A.name,b:B.name,da:DIVS[A.dIdx].abbr,db:DIVS[B.dIdx].abbr,w:w?w.name:null,m:res.method,r:res.koRnd||null,mine:!!mine});if(G.done.length>12)G.done.pop();
  const txt=w?`${w.name} beats ${l.name} by ${res.method}${res.koRnd?' in round '+res.koRnd:''}`:`${A.name} and ${B.name} fight to a draw`;
  log(`💥 SUPERFIGHT: ${txt} at a catchweight between ${DIVS[A.dIdx].name} and ${DIVS[B.dIdx].name}.`,mine?(w&&w.myFighter?'hot':'red'):'world');
  if(w&&w.myFighter){G.mineWon=(G.mineWon||0)+1;if(!isBoxer())gainRep(4);}
}
// your superfights go through the normal fight pipeline; this is called from bxAfter
function sfAfter(fight,result){
  const A=fight.fa,B=fight.fb;if(!fight.isMine||!sfAdj(A,B))return;
  sfSettle(A,B,result,true);
}
// an offer for your P4P-rated fighter against a P4P star a division away
function sfOffer(f,o){
  const tf=false,d=Math.min(f.dIdx,o.dIdx);
  const base=calcPurse(1,d,true)*1.4*(isBoxer()?bxPurseMult():1)*(1+((f.starPower||0)+(o.starPower||0))/200);
  const wl=Math.max(0,f.coolUntil-S.week),fw=S.week+Math.max(wl,6)+rnd(4);
  const of={fighter:f,opp:o,purse:Math.round(base/500)*500,desc:`💥 SUPERFIGHT — P4P #${p4pPos(f)} vs P4P #${p4pPos(o)} at a catchweight (${DIVS[o.dIdx].name})`,wl,eligible:wl===0&&f.weightCamp<=S.week,isTitle:tf,fw,cw:fw-S.week,exp:S.week+3,counter:false,unif:false,elim:null,sf:true,bxP:true};
  of.loc=pickLoc(f,o,true);
  S.offers=S.offers.filter(x=>!(x.fighter===f&&x.opp===o));S.offers.unshift(of);
  return of;
}

// ── Weekly
function sfTick(evts){
  if(isPromo())return;const G=sfState(),P=p4pState();
  // the record book: reigns at No.1
  ['m','w'].forEach(k=>{const id=(P[k]||[])[0];if(id==null)return;const cur=G.top&&G.top[k];
    if(!cur||cur.id!==id){
      if(cur){const wks=S.week-cur.from;if(wks>0){G.reigns.push({k,id:cur.id,name:cur.name,from:cur.from,wks});G.reigns.sort((a,b)=>b.wks-a.wks);G.reigns.length=Math.min(G.reigns.length,8);}}
      const f=fById(id);G.top=G.top||{};G.top[k]={id,name:f?f.name:'?',from:S.week};
    }});
  // the debate: when No.1 and No.2 are neck and neck
  if(S.week-G.debateWk>=12){const L=p4pList(false);
    if(L.length>=2&&L[0].sc-L[1].sc<1.5){G.debateWk=S.week;const a=L[0].f,b=L[1].f;
      log(`📰 THE P4P DEBATE: ${a.name} or ${b.name}? ${sfAdj(a,b)?`A division apart — there's only one way to settle it.`:a.dIdx===b.dIdx?`Same division — make the fight.`:`Too far apart to fight, so the argument goes on.`}`,'world');}}
  // an AI superfight, announced a month out
  if(G.ann){
    const A=fById(G.ann.a),B=fById(G.ann.b);
    if(S.week>=G.ann.wk){G.ann=null;
      if(A&&B&&!A.myFighter&&!B.myFighter&&!A.injury&&!B.injury&&!A.retired&&!B.retired){const res=sfAIBout(A,B);sfSettle(A,B,res,false);if(evts)evts.push(`💥 Superfight: ${res.draw?'a draw':res.winner.name+' wins'}`);}
      else log(`💥 The superfight is off — one of them can't make it.`,'world');}
  } else if(S.week>=G.next){
    const pr=[...sfPairs(false,null),...sfPairs(true,null)].filter(([a,b])=>sfFree(a,S.week+4)&&sfFree(b,S.week+4))[0];
    G.next=S.week+20+rnd(14);
    if(pr){const[a,b]=pr;G.ann={a:a.id,b:b.id,wk:S.week+4};a.bookedOnCard=b.bookedOnCard=false;a.coolUntil=Math.max(a.coolUntil,S.week+4);b.coolUntil=Math.max(b.coolUntil,S.week+4);
      log(`💥 SUPERFIGHT SIGNED: ${a.name} (P4P #${p4pPos(a)}, ${DIVS[a.dIdx].name}) vs ${b.name} (P4P #${p4pPos(b)}, ${DIVS[b.dIdx].name}) at a catchweight — ${wkTxt(S.week+4)}.`,'hot');
      if(evts)evts.push(`💥 Superfight: ${a.name} v ${b.name}`);}
  }
  // your fighter gets the call
  if(S.week-G.offerWk>=10){
    for(const [a,b] of [...sfPairs(false,true),...sfPairs(true,true)]){const me=a.myFighter?a:b,o=me===a?b:a;
      if(!sfFree(me,S.week+2)||!sfFree(o,S.week+6)||me.contract&&me.contract.fightsRemaining===0||S.offers.some(x=>x.fighter===me&&x.sf))continue;
      G.offerWk=S.week;const of=sfOffer(me,o);
      log(`💥 SUPERFIGHT OFFER: ${me.name} vs ${o.name}, P4P #${p4pPos(o)} from ${DIVS[o.dIdx].name} — ${money(of.purse)}.`,'hot');
      if(evts)evts.push(`💥 Superfight offer for ${me.name}`);break;}
  }
}
function sfInbox(items){
  if(isPromo())return;
  S.offers.filter(o=>o.sf&&o.fighter.myFighter).forEach(o=>items.push({type:'urg',icon:'💥',title:`SUPERFIGHT OFFER — ${o.fighter.name.toUpperCase()} vs ${o.opp.name.toUpperCase()}`,desc:`P4P #${p4pPos(o.opp)||'—'} from ${DIVS[o.opp.dIdx].name}, at a catchweight. ${money(o.purse)} purse. No belts on the line — just the argument about who's the best in the world. ${o.fighter.dIdx>o.opp.dIdx?`${o.fighter.name.split(' ').pop()} is moving up and gives away a little size.`:`${o.opp.name.split(' ').pop()} is moving up to meet him.`} Expires ${wkTxt(o.exp)}.`,act:'offers'}));
}
// the P4P page: superfights and the record book
function sfHTML(){
  const G=sfState(),A=G.ann&&fById(G.ann.a),B=G.ann&&fById(G.ann.b);
  const cur=G.top||{},liveRows=['m','w'].map(k=>cur[k]?{k,name:cur[k].name,wks:S.week-cur[k].from,live:true}:null).filter(Boolean);
  const reigns=[...G.reigns,...liveRows].sort((a,b)=>b.wks-a.wks).slice(0,6);
  return `<div class="div-hdr">💥 Superfights</div>
    <div class="snote" style="margin:2px 0">When P4P stars from neighbouring divisions meet, the lighter man moves up and gives away a little size. Win one and the P4P list takes notice.</div>
    ${A&&B?`<div class="kv"><span>Signed for ${wkTxt(G.ann.wk)}</span><b>${A.name} (${DIVS[A.dIdx].abbr}) vs ${B.name} (${DIVS[B.dIdx].abbr})</b></div>`:''}
    ${G.done.length?G.done.slice(0,6).map(x=>`<div class="kv"><span>${wkShort(x.wk)} · ${x.da}/${x.db}${x.mine?' · yours':''}</span><b>${x.w?`${x.w} def. ${x.w===x.a?x.b:x.a}`:`${x.a} drew with ${x.b}`} — ${x.m}${x.r?' Rd '+x.r:''}</b></div>`).join(''):'<div class="ha-empty">No superfights yet.</div>'}
    <div class="div-hdr">👑 Longest reigns at P4P No.1</div>
    ${reigns.length?reigns.map(r=>`<div class="kv"><span>${r.k==='w'?"Women's":"Men's"}${r.live?' · current':''}</span><b>${r.name} — ${r.wks} week${r.wks===1?'':'s'}</b></div>`).join(''):'<div class="ha-empty">The record book is empty.</div>'}`;
}
GOALS.push({id:'sfwin',icon:'💥',name:'Superfight',desc:'Win a superfight against a P4P star from another division',rw:{$:40000,r:4},chk:s=>(s.sf?.mineWon||0)>=1,pg:s=>({c:Math.min(1,s.sf?.mineWon||0),m:1})});
GUIDE.splice(6,0,['💥 Superfights',`When pound-for-pound stars from neighbouring divisions are both near the top of the list, the fight the world wants is a <b>superfight</b> at a catchweight: no belts, a huge purse, and the lighter man moves up and gives away a little size. Win one and the P4P list takes notice. Your top fighters get the offers; the rest of the world makes them too. The <b>P4P page</b> keeps the superfights and the longest reigns at No.1. In a <b>Grand Prix</b>, beaten semi-finalists and the runner-up now take a share of the prize pot.`]);
