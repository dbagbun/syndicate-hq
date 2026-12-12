// ═══════════════════════════════════════════════
// BOXER STORY — your career as a story: a nemesis who turns pro with you and
// rises alongside you, and story moments at the turning points (first win,
// first loss, the contender years, the title, losing it, family and money,
// the crossroads, the end) — each a choice with consequences.
// State: S.bxs {nem, heat, done{}, log[], pend, fam, nemFights, nemWins, lastWk}
// ═══════════════════════════════════════════════
function bxs(){
  if(!S.bxs){const me=meF(),rel=pick(me&&isFem(me)?['mum','sister','dad']:['mum','brother','sister','dad']);   // sheify would turn a brother into a sister
    S.bxs={nem:null,heat:10,done:{},log:[],pend:null,nemFights:0,nemWins:0,lastWk:S.week-2,
      fam:me?{rel,name:fighterName(me.nat.code,rel==='mum'||rel==='sister').split(' ')[0]}:null};}
  return S.bxs;
}
const bxNem=()=>{const B=S.bxs;const f=B&&B.nem!=null?fById(B.nem):null;return f&&!f.retired?f:null;};
const bxT=s=>isFem(meF())?sheify(s):s;   // women's careers read she/her
const bxTrName=()=>{const t=trOf(meF());return t?t.name:'your trainer';};
const bxFam=()=>{const F=bxs().fam||{rel:'mum',name:'Mum'};return F.rel==='mum'?'your mum':F.rel==='dad'?'your dad':`your ${F.rel} ${F.name}`;};
// the nemesis: someone your age, in your division, at least as gifted, who turned pro around the same time
function bxMakeNem(me){
  const B=bxs();if(bxNem())return bxNem();
  let n=(S.rankings[me.dIdx]||[]).filter(f=>!f.myFighter&&!f.retired&&f.nemesisOf==null&&S.fighters.includes(f)&&Math.abs(f.age-me.age)<=2&&f.wins+f.losses<=8&&potOf(f)>=potOf(me)-4)[0];
  if(!n){n=newProspect(me.dIdx);n.age=me.age+rnd(2);n.wins=me.wins+rnd(2);n.losses=0;
    ['power','speed','chin'].forEach(k=>n[k]=Math.max(30,me[k]+rnd(7)-2));n.rating=Math.round((n.power+n.speed+n.chin)/3);n.peakRating=n.rating;n.rH=[n.rating];
    n.pot=Math.min(96,Math.max(potOf(me)+2,n.rating+12));n.starPower=Math.max(n.starPower||0,(me.starPower||0)+3);n.nick=genNick(n);}
  n.nemesisOf=me.id;n.stable=n.stable||RIVALS[rnd(RIVALS.length)];if(!n.contract)n.contract={until:S.week+80};
  B.nem=n.id;rebuildR();
  return n;
}
// head to head: has he been beating the people you've been beating?
const bxNemRec=n=>`${n.wins}-${n.losses}${n.draws?'-'+n.draws:''}${n.rank?` · #${n.rank}`:''}${getBelts(n.id).length?' · '+getBelts(n.id).map(b=>b.org).join(' '):''}`;

// ── Story moments: when they happen, what they say, and the choices
const BXS_BEATS={
  nemesis:{when:(me,B)=>!!bxNem()&&S.week-(S.proWeek||0)>=1,
    title:()=>`${bxNem().name.toUpperCase()} TURNS PRO TOO`,
    text:(me,B)=>{const n=bxNem();return `${n.name} — "${n.nick}" — came up the same year as you. Same age, same division, and half the writers say he's the better prospect. He's signed with ${n.stable}. A reporter asks what you make of him.`;},
    opts:[
      {l:'"Good luck to him."',fx:(me,B)=>{adjM(me,4);},r:'Classy. The press moves on — for now.'},
      {l:'"I\'ll knock him out when it matters."',fx:(me,B)=>{boostStar(me,3);B.heat+=20;},r:'It runs everywhere. He answers by the evening. Game on.'},
    ]},
  firstwin:{when:me=>me.wins>=1,
    title:()=>'FIRST PRO WIN',
    text:me=>`The hand goes up. ${bxFam()[0].toUpperCase()+bxFam().slice(1)} is crying in the third row and the lads want to go out.`,
    opts:[
      {l:'Celebrate with everyone ($1,500)',fx:me=>{if(S.cash>=1500)ledger('First-win celebration',-1500);adjM(me,10);boostStar(me,1);},r:'A night nobody will remember and nobody will forget.'},
      {l:'Straight back to the gym',fx:me=>{me.trainPts=(me.trainPts||0)+3;me.trBond=Math.min(100,(me.trBond||40)+8);},r:`${bxTrName()} likes that. Three extra training points.`},
    ]},
  firstloss:{when:me=>me.losses>=1,
    title:()=>'THE FIRST LOSS',
    text:me=>`It happens to everyone. It still hurts. ${bxTrName()} sits with you in the changing room. The press want a word.`,
    opts:[
      {l:'Blame the judges',fx:me=>{adjM(me,5);boostStar(me,1);me.trBond=Math.max(0,(me.trBond||40)-8);},r:'The fans lap it up. Your trainer doesn\'t.'},
      {l:'Own it — "he was better tonight"',fx:me=>{me.trainPts=(me.trainPts||0)+4;me.trBond=Math.min(100,(me.trBond||40)+6);},r:'You go back to basics. Four extra training points.'},
      {l:'Take a week off',fx:me=>{adjM(me,12);me.wear=Math.max(0,(me.wear||0)-4);},r:'You switch off and come back hungry.'},
    ]},
  nemrise:{when:(me,B)=>{const n=bxNem();return !!n&&n.rank<=20&&me.rank>n.rank+5;},
    title:()=>`${bxNem().name.toUpperCase()} BREAKS INTO THE TOP 20`,
    text:me=>{const n=bxNem();return `${n.name} (${bxNemRec(n)}) is on TV again: "${me.name.split(' ').pop()}? I don't think about him." You're #${me.rank}.`;},
    opts:[
      {l:'Fire back on social media',fx:(me,B)=>{boostStar(me,3);B.heat+=15;},r:'The clips go round. Everyone wants the fight now.'},
      {l:'Say nothing. Train.',fx:me=>{me.trainPts=(me.trainPts||0)+3;adjM(me,-2);},r:'It eats at you. Three extra training points.'},
    ]},
  nemfight:{when:(me,B)=>{const n=bxNem();return !!n&&me.rank<=50&&n.rank<=50&&Math.abs(me.rank-n.rank)<=20&&B.nemFights<3&&B.nemWins<2&&B.nemFights-B.nemWins<2&&!me.bookedOnCard&&!S.card.some(c=>c.fa===me||c.fb===me)&&bxOkOpp(me,n)&&!me.injury;},
    title:()=>'THE FIGHT EVERYONE WANTS',
    text:me=>{const n=bxNem();return `Both promoters have the same idea: you against ${n.name} (${bxNemRec(n)}). The money is the biggest of your career. So is the risk.`;},
    opts:[
      {l:'Sign it',fx:(me,B)=>{bxNemOffer(me);},r:'The fight is on the Offers page — with a purse to match.'},
      {l:'Not yet',fx:(me,B)=>{B.heat+=10;me.starPower=Math.max(0,(me.starPower||0)-1);B.done.nemfight=false;B.nemAsk=S.week+16;},r:'The fans call it ducking. The offer will come back.'},
    ]},
  contender:{when:me=>me.rank<=10,
    title:()=>'A WORLD CONTENDER',
    text:me=>`World #${me.rank}. The questions change: it's not "how far can he go" any more, it's "when does he fight for a title". Your manager has a view; so does ${bxTrName()}.`,
    opts:[
      {l:'"I want the champion. Now."',fx:me=>{boostStar(me,4);adjM(me,4);},r:'The champion\'s team notices. So do the sanctioning bodies.'},
      {l:'"One fight at a time."',fx:me=>{adjM(me,6);me.trainPts=(me.trainPts||0)+2;},r:'Steady. Two extra training points.'},
    ]},
  family:{when:(me,B)=>me.age>=23&&S.cash>=15000&&S.week-(S.proWeek||0)>=40&&Math.random()<.04,
    title:()=>'FAMILY',
    text:()=>`${bxFam()[0].toUpperCase()+bxFam().slice(1)} needs help: the house, a debt, a bad year. Nobody asks you directly. They don't have to.`,
    opts:[
      {l:'Help out',fx:me=>{ledger('Family',-Math.round(Math.min(S.cash*.2,25000)/500)*500);adjM(me,12);},r:'It costs you. It also means you sleep at night.'},
      {l:'"Not right now."',fx:me=>{adjM(me,-10);},r:'Christmas is going to be awkward.'},
    ]},
  champion:{when:me=>getBelts(me.id).length>0,
    title:()=>'WORLD CHAMPION',
    text:me=>`${getBelts(me.id).map(b=>b.org).join(' and ')} champion of the world. The city wants a parade; ${bxTrName()} wants you back in the gym on Monday.`,
    opts:[
      {l:'Homecoming parade',fx:me=>{boostStar(me,6);adjM(me,10);},r:'The whole town turns out. Star power up.'},
      {l:'Back to work Monday',fx:me=>{me.trainPts=(me.trainPts||0)+4;adjM(me,4);},r:'The belt goes in a drawer. Four extra training points.'},
    ]},
  lostbelt:{when:(me,B)=>!!B.done.champion&&!getBelts(me.id).length&&me.losses>0,
    title:()=>'THE BELT IS GONE',
    text:me=>`You're not the champion any more. Your phone goes quiet — the people who were always around are suddenly busy.`,
    opts:[
      {l:'"I want the rematch."',fx:me=>{adjM(me,6);boostStar(me,1);},r:'You go after it. The hunger is back.'},
      {l:'Rebuild: change something',fx:me=>{me.trainPts=(me.trainPts||0)+5;adjM(me,-2);},r:'A new routine, new sparring. Five extra training points.'},
    ]},
  crossroads:{when:me=>me.age>=32&&((me.peakRating||me.rating)-me.rating>=4||(me.wear||0)>=55),
    title:()=>'THE CROSSROADS',
    text:me=>`${bxTrName()} closes the door. "You're ${me.age}. You've lost a step and you're taking more than you used to. I'll be in your corner whatever you decide — but decide."`,
    opts:[
      {l:'Retire on your own terms',fx:me=>{retireMine(me);},r:'You walk away with your head up.'},
      {l:'One more run',fx:me=>{adjM(me,8);me.retireTalk=S.week+30;},r:'"Then we do it properly." Back to camp.'},
    ]},
};
const BXS_ORDER=['nemesis','firstwin','firstloss','champion','lostbelt','contender','nemfight','nemrise','family','crossroads'];
function bxNemOffer(me){
  const n=bxNem();if(!me||!n)return false;
  S.offers=S.offers.filter(o=>!(o.fighter===me&&o.opp===n));
  const o=bxMakeOffer(me,n,n.rank<me.rank?'step':'level');o.purse=Math.round(o.purse*1.6/100)*100;o.desc='🔥 THE FIGHT EVERYONE WANTS — '+o.desc;o.nem=true;o.exp=S.week+3;
  S.offers.unshift(o);boostStar(me,2);
  log(`🔥 It's signed in principle: ${me.name} vs ${n.name}. ${money(o.purse)} on the table.`,'hot');
  return true;
}

// ── Weekly: at most one open story moment; the nemesis keeps pace with you
function bxStoryTick(evts){
  if(!isBoxer()||S.boxerAm)return;const me=meF();if(!me)return;
  const B=bxs();
  if(B.nem!=null&&!bxNem()){B.nem=null;B.nemFights=0;B.nemWins=0;B.heat=10;B.done.nemesis=false;B.done.nemrise=false;B.done.nemfight=false;}   // gone (retired at last): a new rival steps up
  if(B.nem==null)bxMakeNem(me);
  const n=bxNem();
  if(n){ // he never stops: idle nemeses find a fight against someone near them
    if(n.rating<me.rating-3&&Math.random()<.25){const k=pick(['power','speed','chin']);if(n[k]<95){n[k]++;n.rating=Math.round((n.power+n.speed+n.chin)/3);}}
    if(B.heat>0)B.heat=Math.max(0,B.heat-.2);
  }
  if(B.pend||S.week-B.lastWk<2)return;
  for(const id of BXS_ORDER){
    if(B.done[id]||(id==='nemfight'&&B.nemAsk&&S.week<B.nemAsk))continue;
    const bt=BXS_BEATS[id];if(!bt.when(me,B))continue;
    B.pend=id;B.lastWk=S.week;
    log(bxT(`📖 ${bt.title(me,B)}`),'hot');if(evts)evts.push(bxT(`📖 ${bt.title(me,B)}`));
    break;
  }
}
function bxChoose(i){
  const B=bxs(),me=meF(),bt=B.pend&&BXS_BEATS[B.pend];if(!bt||!me)return;
  const o=bt.opts[i];if(!o)return;
  const title=bt.title(me,B),id=B.pend;B.pend=null;B.done[id]=true;B.lastWk=S.week;
  o.fx(me,B);
  B.log.unshift({wk:S.week,t:title,c:o.l.replace(/"/g,''),r:o.r});if(B.log.length>30)B.log.pop();
  milestone('📖',`${title}: ${o.l.replace(/"/g,'')}`);
  log(bxT(`📖 ${o.r}`),'blue');
}
// after every fight: the nemesis rivalry
function bxStoryAfter(fight,result){
  if(!isBoxer()||!fight.isMine)return;const me=meF(),n=bxNem(),B=bxs();if(!me||!n)return;
  const opp=fight.fa===me?fight.fb:fight.fa;if(opp!==n)return;
  B.nemFights++;B.done.nemfight=true;
  if(!result.draw&&result.winner===me){B.nemWins++;B.heat=Math.max(0,B.heat-30);boostStar(me,5);log(`🔥 ${me.name} beats ${n.name}. Whatever happens now, this one is settled — for now.`,'hot');}
  else if(!result.draw){B.heat+=20;log(`🔥 ${n.name} gets the better of ${me.name}. It isn't over.`,'red');}
  // one apiece (or one up after one) — the rematch will come round again; two wins either way settles it
  if(B.nemFights<3&&B.nemWins<2&&B.nemFights-B.nemWins<2){B.nemAsk=S.week+20;B.done.nemfight=false;}
}
function bxStoryInbox(items){
  if(!isBoxer()||S.boxerAm)return;const me=meF(),B=S.bxs;if(!me||!B||!B.pend)return;
  const bt=BXS_BEATS[B.pend];
  items.push({type:'urg',icon:'📖',title:bxT(bt.title(me,B)),desc:bxT(bt.text(me,B)),btns:bt.opts.map((o,i)=>({l:o.l,c:i?'b':'g',fn:()=>bxChoose(i)}))});
}
// the Team page: your nemesis and the story so far
function bxStoryHTML(){
  const me=meF(),B=S.bxs;if(!me||!B)return '';const n=bxNem();
  return `<div class="div-hdr">📖 Your story</div>
    ${n?`<div class="bxs-nem"><div><b>${nb(n.nat)} ${n.name}</b> <span style="color:var(--dim)">"${n.nick}" · ${n.stable||'free agent'}</span><div class="bxs-rec">${bxNemRec(n)} · rating ${n.rating}</div></div>
      <div class="bxs-heat"><span>Heat</span><div><i style="width:${Math.min(100,Math.round(B.heat))}%"></i></div><b>${B.nemFights?`${B.nemWins}-${B.nemFights-B.nemWins} between you`:'never met'}</b></div></div>`:''}
    ${B.log.length?`<div class="bxs-log">${B.log.slice(0,8).map(x=>`<div><span>${wkShort(x.wk)}</span><b>${x.t}</b> — ${x.c}</div>`).join('')}</div>`:'<div class="snote">Your story is just starting.</div>'}`;
}
GOALS.push({id:'bxnem',icon:'🔥',name:'Settled It',desc:'Beat your nemesis',mode:'boxer',rw:{$:15000,r:0},chk:s=>(s.bxs?.nemWins||0)>=1,pg:s=>({c:Math.min(1,s.bxs?.nemWins||0),m:1})});
GUIDE_MODES['📖 Your story (Boxer mode)']='boxer';
GUIDE.splice(4,0,['📖 Your story (Boxer mode)',`A <b>nemesis</b> turns pro the same year as you — same age, same division, and the press can't stop comparing you. He rises alongside you, and one day the fight everyone wants gets made. Along the way, <b>story moments</b> land in your inbox at the turning points — your first win, your first loss, becoming a contender, the title, family, the crossroads in your thirties — each a choice with consequences. Your story so far is on <b>Fights → Team</b>.`]);
