// ═══════════════════════════════════════════════
// STABLE STORIES — your fighters' careers told from your side of the gym:
// the first win for you, the slump, the rival gym tapping up your hot prospect,
// the title shot, the belt, the veteran who takes a kid under his wing, the
// last dance — and the week the money runs out and an investor calls.
// Stable only. State: S.sst {pend, lastWk, log, inv, crunchWk, loyalTitle}; f.sty {done, base, stood}
// ═══════════════════════════════════════════════
function sst(){if(!S.sst)S.sst={pend:null,lastWk:S.week-3,log:[],inv:null,crunchWk:-99,loyalTitle:0};return S.sst;}
function fsty(f){if(!f.sty)f.sty={done:{},base:f.wins+f.losses+(f.draws||0)};return f.sty;}
const myBouts=f=>f.wins+f.losses+(f.draws||0)-fsty(f).base;      // fights since he joined you
const fT=(f,s)=>f&&isFem(f)?sheify(s):s;
const sTr=f=>{const t=trOf(f);return t?t.name:'his trainer';};
const lossesIn=(f,n)=>(f.hist||[]).slice(0,n).filter(h=>h.r==='L').length;
const sstNet=()=>S.sponsorInc+memberIncome()-OH();

// fighter moments: when(f), title(f), text(f), opts [{l, fx(f), r}]
const SST_F={
  champ:{when:f=>getBelts(f.id).length>0,
    title:f=>`${f.name.toUpperCase()} IS WORLD CHAMPION`,
    text:f=>`${getBelts(f.id).map(b=>b.org).join(' and ')} champion of the world — and the first thing he does is look for you in the crowd.${f.sty.stood?' Not bad for a fighter half the sport had written off.':''}`,
    opts:[{l:'A party for the whole gym ($3,000)',fx:f=>{if(S.cash>=3000)ledger(`Title party — ${f.name}`,-3000);S.myF.forEach(x=>adjM(x,5));boostStar(f,3);},r:'The whole gym is there. Everyone wants to be next.'},
          {l:'Back to work on Monday',fx:f=>{f.trainPts=(f.trainPts||0)+4;adjM(f,3);},r:'The belt goes in the trophy cabinet. Four extra training points.'}]},
  titleshot:{when:f=>S.card.some(c=>c.isMine&&c.isTitle&&(c.fa===f||c.fb===f)&&c.fightWeek>S.week)&&!getBelts(f.id).length,
    title:f=>`${f.name.toUpperCase()} GETS A WORLD TITLE SHOT`,
    text:f=>`It's signed: a world title fight. ${sTr(f)} wants a closed camp. The promoter wants him on every chat show in the country.`,
    opts:[{l:'Big media week',fx:f=>{boostStar(f,4);adjM(f,4);},r:'He loves the cameras and the cameras love him.'},
          {l:'Closed camp, no distractions',fx:f=>{f.trainPts=(f.trainPts||0)+4;},r:'Lights off, phones off. Four extra training points.'}]},
  lastdance:{when:f=>f.age>=33&&(getBelts(f.id).length>0||f.rank<=10)&&((f.peakRating||f.rating)-f.rating>=4||(f.wear||0)>=50),
    title:f=>`${f.name.toUpperCase()}'S LAST DANCE?`,
    text:f=>`${f.age}, still ${getBelts(f.id).length?'a world champion':'a top-10 fighter'} — but he's slower than he was, and you both know it. ${sTr(f)} asks you the question he won't ask himself.`,
    opts:[{l:'One more run',fx:f=>{adjM(f,8);f.retireTalk=S.week+30;},r:'"One more." Everyone in the gym has heard that before.'},
          {l:'Retire on top',fx:f=>{retireMine(f);},r:'He goes out a winner. Not many do.'}]},
  slump:{when:f=>myBouts(f)>=4&&lossesIn(f,4)>=3&&S.week-(f.sty.slumpWk||-99)>=52,   // once a year at most, and only once he's fought a few times for you
    title:f=>`${f.name.toUpperCase()} IS IN A SLUMP`,
    text:f=>`Three losses in four. He's quiet in the gym, and the word going round is "finished". He's waiting to hear what you think.`,
    opts:[{l:'Stand by him',fx:f=>{adjM(f,14);f.sty.stood=true;},r:'"You\'re not finished. Not in my gym." He believes you.'},
          {l:'Rebuild him: back to basics',fx:f=>{adjM(f,5);f.trainPts=(f.trainPts||0)+4;},r:'Pads, drills, conditioning. Four extra training points.'},
          {l:'Let him go',fx:f=>{log(`${f.name} leaves the gym.`,'red');departFighter(f,null);},r:'A hard call. The gym notices.'}],
    after:f=>{f.sty.slumpWk=S.week;f.sty.done.slump=false;}},
  tempted:{when:f=>(f.streak||0)>=4&&f.rank<=25&&f.contract&&f.contract.fightsRemaining>=2&&!getBelts(f.id).length,
    title:f=>`RIVAL GYMS ARE CIRCLING ${f.name.toUpperCase()}`,
    text:f=>`${f.streak} wins in a row and he's #${f.rank}. Bigger gyms are phoning him behind your back. He hasn't said anything — yet.`,
    opts:[{l:'Give him a better deal (−3% cut)',fx:f=>{if(f.contract&&f.contract.cut!=null)f.contract.cut=Math.max(.1,Math.round((f.contract.cut-.03)*100)/100);adjM(f,10);},r:'He signs the new terms on the spot.'},
          {l:'Remind him who built him',fx:f=>{if((f.morale||60)>=60){adjM(f,6);f.sty.stood=true;}else adjM(f,-12);},r:'It lands — or it doesn\'t. Depends how happy he was to start with.'},
          {l:'Say nothing',fx:f=>{adjM(f,-3);},r:'He notices that you didn\'t say anything.'}]},
  firstwin:{when:f=>myBouts(f)>=1&&(f.hist||[])[0]&&f.hist[0].r==='W'&&myBouts(f)<=4,
    title:f=>`${f.name.toUpperCase()}: FIRST WIN FOR THE GYM`,
    text:f=>`His first win in your colours. The lads have the music on in the changing room.`,
    opts:[{l:'Celebrate with the gym',fx:f=>{adjM(f,8);},r:'He belongs here now.'},
          {l:'Keep him humble',fx:f=>{f.trainPts=(f.trainPts||0)+3;},r:'"Good. Now do it again." Three extra training points.'}]},
};
const SST_ORDER=['champ','titleshot','lastdance','slump','tempted','firstwin'];
// a veteran and a kid: the mentor moment (two fighters)
function sstMentorPair(){
  const V=S.myF.filter(f=>f.age>=30&&f.rank<=40&&!fsty(f).done.mentor),P=S.myF.filter(f=>f.age<=23&&!fsty(f).done.mentee);
  for(const v of V)for(const p of P)if(p!==v&&Math.abs(p.dIdx-v.dIdx)<=1&&isW(p.dIdx)===isW(v.dIdx))return [v,p];
  return null;
}

// ── Weekly: one open moment at a time, three weeks apart
function sstTick(evts){
  if(!isStable())return;const B=sst();
  if(B.inv&&B.inv.until<=S.week){log(`💼 The investor's year is up — the gym's purses are all yours again.`,'green');B.inv=null;}
  if(B.pend||S.week-B.lastWk<3)return;
  const open=p=>{B.pend=p;B.lastWk=S.week;const t=sstTitle(p);if(t){log(`📖 ${t}`,'hot');if(evts)evts.push(`📖 ${t}`);}};
  // the gym first: money
  const net=sstNet();
  if(!B.inv&&S.cash<15000&&net<0&&S.cash/Math.max(1,-net)<8&&S.week-B.crunchWk>=26&&S.myF.length){B.crunchWk=S.week;open({id:'crunch'});return;}
  const R=S.myF.slice().sort((a,b)=>a.rank-b.rank);
  for(const id of SST_ORDER)for(const f of R){const y=fsty(f);if(y.done[id]||!SST_F[id].when(f))continue;open({id,fid:f.id});return;}
  const pr=sstMentorPair();if(pr)open({id:'mentor',fid:pr[0].id,pid:pr[1].id});
}
function sstInvest(){return Math.round((25000+S.rep*600)/1000)*1000;}
function sstTitle(p){
  const f=p.fid!=null?fById(p.fid):null,k=p.pid!=null?fById(p.pid):null;
  if(p.id==='crunch')return 'MONEY IS TIGHT';
  if(p.id==='mentor')return f&&k?fT(f,`${f.name.toUpperCase()} AND THE KID`):null;
  return f?fT(f,SST_F[p.id].title(f)):null;
}
function sstCard(){
  const B=S.sst,p=B&&B.pend;if(!p)return null;
  const f=p.fid!=null?fById(p.fid):null,k=p.pid!=null?fById(p.pid):null;
  if(p.id==='crunch')return{title:'MONEY IS TIGHT',text:`${money(S.cash)} in the bank and ${money(-sstNet())} more going out than coming in every week. A local businessman has been watching the gym: ${money(sstInvest())} now, for 15% of everything the gym earns on fight nights for a year.`,
    opts:[{l:`Take the investor's money (${money(sstInvest())})`,fx:()=>{ledger('Investor stake in the gym',sstInvest());B.inv={until:S.week+52,share:.15};},r:'The cheque clears. So does your head — for now.'},
          {l:'Tighten belts',fx:()=>{S.myF.forEach(x=>adjM(x,-6));},r:'No new kit, no team dinners. The fighters notice.'},
          {l:'"We\'ll manage."',fx:()=>{},r:'You hope so.'}]};
  if(p.id==='mentor'){if(!f||!k||!f.myFighter||!k.myFighter)return null;
    return{title:fT(f,`${f.name.toUpperCase()} AND THE KID`),text:`${f.name} (${f.age}, ${recTxt(f)}) has been watching ${k.name} (${k.age}) in sparring. "Give me a month with him," he says.`,
      opts:[{l:'Pair them up',fx:()=>{k.trainPts=(k.trainPts||0)+6;adjM(f,6);adjM(k,6);fsty(k).mentor=f.id;},r:`${k.name} soaks it up. Six extra training points, and the veteran has a new purpose.`},
            {l:'Keep them apart',fx:()=>{},r:'Maybe another time.'}]};}
  if(!f||!f.myFighter)return null;
  const b=SST_F[p.id];return{title:fT(f,b.title(f)),text:fT(f,b.text(f)),opts:b.opts.map(o=>({l:fT(f,o.l),fx:()=>o.fx(f),r:fT(f,o.r)}))};
}
function sstChoose(i){
  const B=sst(),p=B.pend;if(!p)return;const c=sstCard();B.pend=null;B.lastWk=S.week;if(!c)return;
  const o=c.opts[i];if(!o)return;
  const f=p.fid!=null?fById(p.fid):null,k=p.pid!=null?fById(p.pid):null;
  if(p.id==='mentor'){fsty(f).done.mentor=true;fsty(k).done.mentee=true;}
  else if(f&&p.id!=='crunch')fsty(f).done[p.id]=true;
  o.fx();
  if(p.id!=='crunch'&&p.id!=='mentor'&&SST_F[p.id].after&&f)SST_F[p.id].after(f);
  if(p.id==='champ'&&f&&f.sty&&f.sty.stood)B.loyalTitle=(B.loyalTitle||0)+1;
  B.log.unshift({wk:S.week,t:c.title,c:o.l.replace(/"/g,''),r:o.r});if(B.log.length>30)B.log.pop();
  milestone('📖',`${c.title}: ${o.l.replace(/"/g,'')}`);log(`📖 ${o.r}`,'blue');
}
function sstInbox(items){
  if(!isStable()||!S.sst||!S.sst.pend)return;
  const c=sstCard();if(!c){S.sst.pend=null;return;}   // the fighter left before you answered
  items.push({type:'urg',icon:'📖',title:c.title,desc:c.text,btns:c.opts.map((o,i)=>({l:o.l,c:i?'b':'g',fn:()=>sstChoose(i)}))});
}
// fight night: the investor takes his share of what the gym earns
function sstInvLine(L){
  const v=S.sst&&S.sst.inv;if(!isStable()||!v||v.until<=S.week)return null;
  const inc=L.reduce((t,x)=>t+(x.v>0?x.v:0),0);if(!inc)return null;
  return{l:`Investor's share — ${pct(v.share)} of the night's income`,v:-Math.round(inc*v.share),k:"Investor's share"};
}
function sstHTML(){
  const B=S.sst;if(!B||(!B.log.length&&!B.inv))return '';
  return `<div class="ptitle" style="margin:4px 0 7px">📖 STORIES FROM THE GYM</div>
    ${B.inv?`<div class="snote" style="margin:0 0 6px">💼 An investor takes 15% of the gym's fight-night income until ${wkTxt(B.inv.until)}.</div>`:''}
    <div class="bxs-log">${B.log.slice(0,8).map(x=>`<div><span>${wkShort(x.wk)}</span><b>${x.t}</b> — ${x.c}</div>`).join('')}</div>`;
}
GOALS.push({id:'stloyal',icon:'🤝',name:'Loyalty Pays',desc:'Win a world title with a fighter you stood by',mode:'stable',rw:{$:25000,r:3},chk:s=>(s.sst?.loyalTitle||0)>=1,pg:s=>({c:Math.min(1,s.sst?.loyalTitle||0),m:1})});
GUIDE_MODES['📖 Stories from the gym (Stable)']='stable';
GUIDE.splice(4,0,['📖 Stories from the gym (Stable)',`Your fighters' careers come with <b>story moments</b> in the inbox: the first win for your gym, a slump where you decide whether to stand by him, rival gyms tapping up your hot prospect, the title shot, the belt, a veteran who wants to take a kid under his wing, and an ageing champion's last dance. When money runs short an <b>investor</b> may offer cash now for 15% of your fight-night income for a year. Every choice has consequences — and the stories are kept on the Gym page.`]);
