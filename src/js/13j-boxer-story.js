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
    ${n?`<div class="bxs-nem"><div><b>${nb(n.nat)} ${n.name}</b> <span style="color:var(--dim)">"${n.nick}" · ${n.stable||'free agent'}</span><div class="bxs-rec">${bxNemRec(n)} · rating ${rtgTxt(n)}</div></div>
      <div class="bxs-heat"><span>Heat</span><div><i style="width:${Math.min(100,Math.round(B.heat))}%"></i></div><b>${B.nemFights?`${B.nemWins}-${B.nemFights-B.nemWins} between you`:'never met'}</b></div></div>`:''}
    ${B.log.length?`<div class="bxs-log">${B.log.slice(0,8).map(x=>`<div><span>${wkShort(x.wk)}</span><b>${x.t}</b> — ${x.c}</div>`).join('')}</div>`:'<div class="snote">Your story is just starting.</div>'}`;
}
GOALS.push({id:'bxnem',icon:'🔥',name:'Settled It',desc:'Beat your nemesis',mode:'boxer',rw:{$:15000,r:0},chk:s=>(s.bxs?.nemWins||0)>=1,pg:s=>({c:Math.min(1,s.bxs?.nemWins||0),m:1})});
GUIDE_MODES['📖 Your story (Boxer mode)']='boxer';
GUIDE.splice(4,0,['📖 Your story (Boxer mode)',`A <b>nemesis</b> turns pro the same year as you — same age, same division, and the press can't stop comparing you. He rises alongside you, and one day the fight everyone wants gets made. Along the way, <b>story moments</b> land in your inbox at the turning points — your first win, your first loss, becoming a contender, the title, family, the crossroads in your thirties — each a choice with consequences. Your story so far is on <b>Fights → Team</b>.`]);

// ═══════════════════════════════════════════════
// AFTER THE LAST BELL — a fighter's own documentary, verdict and vote; once he retires, the career is over
// ═══════════════════════════════════════════════
// retired (or bankrupt): nothing more happens in this career
const bxDone=()=>isBoxer()&&!!S.career&&((S.career.ended&&S.career.status!=='complete')||(!S.boxerAm&&!S.myF.length));
// the fighter's life, whether he's still boxing or has hung them up
function bxLife(){
  const f=meF(),sn=S.boxerSnap,a=S.boxerAm;
  if(f)return{name:f.name,nick:f.nick||'',w:f.wins,l:f.losses,d:f.draws||0,ko:koOf(f),titles:f.titlesWon||0,br:f.bestRank||(f.rank&&f.rank<=30?f.rank:null),
    sp:f.starPower||0,earn:f.earnings||0,age:f.age,div:DIVS[f.dIdx].name,nat:f.nat.code,fem:isW(f.dIdx),tr:(trOf(f)||{}).name,broke:!!(f.life&&f.life.broke),am:S.amSnap,retired:false};
  if(sn){const L=(S.legends||[]).find(x=>x.name===sn.name)||{},div=sn.div||L.div||'';
    return{name:sn.name,nick:sn.nick||'',w:sn.w,l:sn.l,d:sn.d||0,ko:sn.ko!=null?sn.ko:null,titles:sn.titles!=null?sn.titles:L.titles||0,br:sn.br||null,
      sp:sn.sp!=null?sn.sp:L.sp||0,earn:sn.earn||0,age:sn.age||L.age,div,nat:sn.nat||L.nat,fem:sn.fem!=null?sn.fem:/women/i.test(div),tr:sn.tr,broke:!!sn.broke,am:S.amSnap,retired:true};}
  const n=a?a.name:S.career.gym;
  return{name:n,nick:'',w:0,l:0,d:0,ko:0,titles:0,br:null,sp:0,earn:0,age:a&&a.age,div:a?DIVS[a.dIdx].name:'',nat:a&&a.nat&&a.nat.code,fem:!!(a&&isW(a.dIdx)),broke:false,
    am:a?{w:a.amW,l:a.amL,medals:a.medals.map(m=>MEDAL_ICON[m.medal]).join('')}:S.amSnap,retired:!!S.career.ended};
}
const bxRecTxt=D=>`${D.w}-${D.l}${D.d?'-'+D.d:''}`;
// voters rarely look past the belts: no title, fewer than 30 wins and never top three means no place
const bxHofWorthy=c=>c.titles>0||c.w>=30||(c.br||99)<=3;
function bxArchetype(){
  const D=bxLife(),C=S.career||{},T=s=>D.fem?sheify(s):s,fights=D.w+D.l+D.d;
  const A=(title,line)=>({title,line:T(line)});
  if(S.undisputedWon)return A('The Undisputed','Every belt in the division, and no arguments. For a while there was one champion, and it was him.');
  if(D.titles&&C.defences>=5)return A('The Great Champion','He didn\'t just win it. He kept it, and made them all come and try.');
  if(D.titles)return A('The World Champion','Most fighters never get there. He did, and nobody can take that night away.');
  if(C.status==='bankrupt'||D.broke)return A('The Cautionary Tale','The money went faster than it came in. Boxing has seen it before.');
  if(D.w>=10&&D.ko!=null&&D.ko/D.w>=.7)return A('The Puncher','Nobody wanted to go the distance with him, and very few did.');
  if((S.ppvHeadlined||0)>=4||D.sp>=70)return A('The Showman','People paid to watch him. Win or lose, his nights sold.');
  if(D.br&&D.br<=10)return A('The Nearly Man','Ranked among the best in the world, and one fight short of the belt.');
  if(fights>=15&&D.l>=D.w)return A('The Journeyman','He took the fights other men turned down, often in the other man\'s town. The sport runs on fighters like him.');
  if(fights>=10)return A('The Solid Pro','An honest career, well fought. No belt, but nothing to be ashamed of.');
  return A('The Unfinished Story','Gone before anybody found out how good he might have been.');
}
// the Hall of Fame vote on him; a vote already held stands
function bxVote(){
  const D=bxLife(),C=S.career||{},v=hofVote({name:D.name,w:D.w,l:D.l,titles:D.titles,br:D.br,sp:D.sp,peak:(meF()?meF().peakRating:S.boxerSnap&&S.boxerSnap.peak)||60});
  const inducted=C.hofVoted?(C.inducted||[]).includes(D.name):v.in;
  return{...v,in:inducted,pct:inducted?Math.max(75,v.pct):Math.min(74,v.pct),ballot:D.w+D.l>=10||D.titles>0};
}
function bxQuotes(){
  const D=bxLife(),B=S.bxs,T=s=>D.fem?sheify(s):s,out=[],first=D.name.split(' ')[0],q=(who,line)=>out.push([who,T(line)]);
  const n=B&&B.nem!=null?fById(B.nem):null;
  if(n){const mine=B.nemWins||0,his=(B.nemFights||0)-mine;   // the nemesis speaks in his own pronouns: same sex as you
    q(`${n.name}, the rival`,!B.nemFights?'"We came up together and never shared a ring. That\'s the one I wanted."':mine>his?'"He had my number. I can say that now."':mine<his?'"I beat him when it counted. He knows it."':'"We never did settle it. Maybe that\'s how it should be."');}
  if(D.tr)q(`${D.tr}, trainer`,D.titles?'"The night he won the title is the best night I\'ve had in this game."':D.l>D.w?'"He turned up every single day. You can\'t teach that."':'"A proper fighter to work with. He listened, most of the time."');
  if(B&&B.fam){const F=B.fam;const own=first+(/s$/i.test(first)?'\'':'\'s');q(F.rel==='mum'||F.rel==='dad'?`${own} ${F.rel}`:`${F.name}, ${own} ${F.rel}`,D.retired?'"I watched every fight through my fingers. I\'m glad that part is over."':'"I watch every fight through my fingers. I always will."');}
  q('Boxing writer',D.titles?'"A real world champion. You can\'t say fairer than that."':D.br&&D.br<=15?'"Good enough to make anybody work. Not quite good enough to wear the crown."':D.w>D.l?'"A good fighter who gave the paying public their money\'s worth."':'"The sport is built on fighters like this one, and forgets them too quickly."');
  return out;
}
function bxDocChapters(){
  const C=S.career||{},D=bxLife(),T=s=>D.fem?sheify(s):s,B=S.bxs,TL=(C.timeline||[]).slice().reverse(),sc=legacyScore(),tier=legacyTier(sc.total),arch=bxArchetype();
  const yrs=getYear(),P=s=>`<p>${T(s)}</p>`,mo=x=>`<p class="doc-mo"><span>${wkTxt(x.wk)}</span>${x.icon} ${x.text.replace(/ and enters the Hall of Legends/,'')}</p>`;
  const titleWk=TL.filter(t=>!/retire/i.test(t.text)&&/world (title|champion)|wins the .*(title|belt)/i.test(t.text));
  const mid=[];
  if(D.am&&(D.am.w||D.am.l))mid.push({k:'start',sub:'The amateur days',body:`<p class="doc-big">${D.am.w}-${D.am.l}</p><p class="doc-dim">as an amateur ${D.am.medals||''}</p>${P(D.am.medals?'He came out of the amateurs with something to show for it, and promoters noticed.':'No medals to speak of. He learned the hard way, in small halls.')}`});
  mid.push({k:'rise',sub:'The climb',body:`${TL.filter(x=>!/retire/i.test(x.text)).slice(0,3).map(mo).join('')}${D.br?P(`He got as high as <b>#${D.br}</b> in the world.`):D.w+D.l?P('He never broke into the world\'s top thirty.'):P('The professional story hasn\'t started yet.')}${S.ppvHeadlined?P(`${S.ppvHeadlined} pay-per-view night${S.ppvHeadlined>1?'s':''} with his name on the poster.`):''}${D.earn?P(`Career purses: <b>${money(D.earn)}</b>.`):''}`});
  if(D.w+D.l)mid.push({k:'war',sub:'The title',body:D.titles?`<p class="doc-big">${D.titles} world title${D.titles>1?'s':''}</p>${titleWk.slice(0,3).map(mo).join('')}${C.defences?P(`He defended it ${C.defences} time${C.defences>1?'s':''}.`):''}`:P(D.br&&D.br<=10?'He came close enough to see it. The world title never came.':'The world title never came. Most fighters\' stories end that way.')});
  const n=B&&B.nem!=null?fById(B.nem):null;
  if(n)mid.push({k:'fighters',sub:'The rivalry',body:`<p class="doc-big">${n.name}</p>${B.nemFights?`<p>${B.nemWins}-${B.nemFights-B.nemWins} between them.</p>`:P('They turned pro the same year and never met in the ring.')}`});
  if(B&&B.log.length)mid.push({k:'nights',sub:'The choices',body:B.log.slice(0,5).reverse().map(x=>`<p class="doc-mo"><span>${wkTxt(x.wk)}</span><b>${x.t}</b> — ${x.c}</p>`).join('')});
  const aw=myAwards().filter(a=>a.c.wn===D.name||a.c.name===D.name);
  const contro=[cs('robbed')?`${cs('robbed')} ${cs('robbed')>1?'robberies':'robbery'} suffered`:'',cs('gift')?`${cs('gift')} controversial win${cs('gift')>1?'s':''}`:'',cs('dope')?`${cs('dope')} failed drug test${cs('dope')>1?'s':''}`:'',cs('miss')?`${cs('miss')} missed weight${cs('miss')>1?'s':''}`:''].filter(Boolean);
  if(aw.length||contro.length)mid.push({k:'nights',sub:'Great nights, bad nights',body:`${aw.slice(0,4).map(a=>`<p class="doc-mo">🏆 ${{foty:'Fight of the Year',koty:'Knockout of the Year',upset:'Upset of the Year',foy:'Fighter of the Year'}[a.k]} ${seasonYear(a.yr)}${a.c.ln?` — ${a.c.wn} vs ${a.c.ln}`:''}</p>`).join('')}${contro.length?`<p class="doc-dim">${contro.join(' · ')}</p>`:''}`});
  const v=bxVote();
  if(D.retired||C.ended)mid.push({k:'hof',sub:'The Hall of Fame vote',body:v.ballot?`<div class="doc-v"><b>${D.nat?flag(D.nat):''} ${D.name}</b><div class="doc-vbar"><div style="width:${v.pct}%"></div><i style="left:75%"></i></div><span class="${v.in?'in':''}">${v.pct}% ${v.in?'— INDUCTED':'— not enough votes'}</span></div><p class="doc-dim">75% of the vote gets a fighter in.${v.in||D.titles?'':' Voters rarely look past the belts.'}</p>`:P('Too few fights to make the ballot.')});
  const NUM=['one','two','three','four','five','six','seven','eight'];
  return[{k:'open',t:D.name,sub:`A fighter's story · ${yrs} season${yrs>1?'s':''}`,body:`<p class="doc-big">${D.nick?`"${D.nick}"`:D.name}</p><p>${[D.div,`${DIFF().name} difficulty`].filter(Boolean).join(' · ')}.</p><p>${bxRecTxt(D)}${D.ko!=null&&D.w?`, ${D.ko} by knockout`:''}. ${D.titles} world title${D.titles!==1?'s':''}.</p><p class="doc-dim">This is how it happened.</p>`},
    ...mid.map((c,i)=>({...c,t:`Chapter ${NUM[i]}`})),
    {k:'voices',t:`Chapter ${NUM[mid.length]}`,sub:'What they said',body:bxQuotes().map(([who,x])=>`<blockquote class="doc-q">${x}<cite>— ${who}</cite></blockquote>`).join('')},
    {k:'verdict',t:'The verdict',sub:T(D.retired?'How he\'ll be remembered':'The story so far'),body:`<p class="doc-big">${arch.title}</p><p>${arch.line}</p><p class="doc-dim">Legacy score ${sc.total.toLocaleString()} · ${tier.name}</p>`}];
}
function bxWrapHTML(){
  const D=bxLife(),arch=bxArchetype(),v=bxVote();
  return `<div class="wrap-box"><div class="wrap-arch">${D.fem?'She':'He'}'ll be remembered as <b>${arch.title}</b></div><p class="doc-dim">${arch.line}</p>
    <p>${v.in?'🏛 Voted into the Hall of Fame.':`🏛 Not voted into the Hall of Fame${D.titles?'':' — voters rarely look past the belts'}.`}</p>
    <button class="btn o" id="cs-doc" style="width:100%;padding:9px;font-size:calc(15px * var(--fs,1))">🎬 Watch the documentary</button></div>`;
}
