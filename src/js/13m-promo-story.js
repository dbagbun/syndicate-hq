// ═══════════════════════════════════════════════
// PROMOTION STORY — the people around your league: the TV executive who wants a
// say, the rival owners who call with truces and threats, the fighter who starts
// a brawl at the press conference, the kid you built into a star, the week the
// money runs out, the media group that wants a stake, a legend's farewell night
// and the commission asking about a mismatch.
// Promotion only. State: S.prs {pend, lastWk, log, tv, owners, done, cd, tvSay, adv, stake, mis, faceChamp}
// fighters: f.prsFace, f.prsLoyal, f.prsFarewell, f.prSignRank
// ═══════════════════════════════════════════════
function prs(){
  if(!S.prs)S.prs={pend:null,lastWk:S.week-3,log:[],tv:null,owners:{},truce:{},done:{},cd:{},tvSay:null,adv:null,stake:null,mis:null,faceChamp:0};
  return S.prs;
}
const prsTvName=()=>{const B=prs();if(!B.tv)B.tv=fighterName(pick(['US','GB','IE','CA']),Math.random()<.5);return B.tv;};
const prsOwner=r=>{const B=prs();if(!B.owners[r.n])B.owners[r.n]=fighterName(pick(['US','GB','MX','IE','IT']),Math.random()<.25);return B.owners[r.n];};
const prsTruce=r=>!!(r&&S.prs&&((S.prs.truce||{})[r.n]||0)>S.week);
const prsCool=(k,n)=>S.week-(prs().cd[k]??-999)>=n;
// money hooks used by prProject / prFinish
function prsTvMult(){
  const B=S.prs;if(!B)return 1;let m=1;
  if(B.tvSay&&B.tvSay.until>S.week&&prTv().id===B.tvSay.id)m*=1.15;
  if(B.adv&&B.adv.left>0)m*=1-B.adv.cut;
  return m;
}
function prsStakeLine(lines){
  const st=S.prs&&S.prs.stake;if(!st||st.until<=S.week)return null;
  const net=lines.reduce((t,x)=>t+x[1],0);if(net<=0)return null;
  return ["Investors' share",-Math.round(net*st.share)];
}
const prsBest=()=>S.myF.filter(f=>!prChamp(f.dIdx)||prChamp(f.dIdx)!==f).sort((a,b)=>prAsk(b).bonus-prAsk(a).bonus)[0]||null;
const prsSellPrice=f=>Math.round(prAsk(f).bonus*1.2/500)*500+5000;
const prsAdvance=()=>{const P=prState();return Math.round(Math.max(15000,(10000+P.legit*P.legit*18)*prTvT().m)/1000)*1000;};

// moments: who(B,P) → context or null; title(c), text(c), opts(c) [{l, fx, r}]
const PRS_BEATS={
  debut:{once:true,who:(B,P)=>P.stats.events>=1&&P.events[0]?{e:P.events[0]}:null,
    title:c=>`THE MORNING AFTER ${prState().abbr} ${c.e.num}`,
    text:c=>{const P=prState();return `${c.e.att.toLocaleString()} fans came to ${c.e.venue}, and the night ${c.e.net>=0?`made ${money(c.e.net)}`:`lost ${money(-c.e.net)}`}. The reviews are in: "${P.name} — one to watch." Your phone hasn't stopped ringing.`;},
    opts:c=>[{l:'Throw a party for the press ($5,000)',fx:()=>{ledger('Press party',-5000);prState().legit+=2;},r:'Free drinks buy good headlines. Legitimacy +2.'},
             {l:'Thank every fighter in person',fx:()=>S.myF.forEach(f=>adjM(f,5)),r:'The roster notices. Morale up across the board.'},
             {l:'Straight back to work',fx:()=>{},r:'One show is one show. You start on the next.'}]},
  tvexec:{once:true,who:(B,P)=>P.stats.events>=3&&prTv().id!=='spot'?{}:null,
    title:()=>`${PR_TV[prTv().id].n.toUpperCase()} WANTS A SAY`,
    text:()=>`${prsTvName()}, head of boxing at ${PR_TV[prTv().id].n}, takes you to lunch. The network likes the shows — but would like to pick the main events from now on. "Names sell. Let us choose the names."`,
    opts:()=>[{l:'Let the network have its say',fx:()=>{const t=prTv();prs().tvSay={id:t.id,until:t.until};prState().legit=Math.max(0,prState().legit-3);},r:'TV money +15% for the rest of the deal. The press call you the network\'s puppet: legitimacy −3.'},
              {l:'Keep control of the matchmaking',fx:()=>{prState().legit+=1;},r:'"Your league, your call." The fighters respect it. Legitimacy +1.'},
              {l:'Ask for more money instead',fx:()=>{const P=prState();if(P.legit>=30){const v=Math.round((8000+P.legit*300)/500)*500;ledger(`${PR_TV[prTv().id].n} — goodwill bonus`,v);prs().tvBonus=v;}},r:'If you\'re big enough, they pay. If not, they laugh.'}]},
  rival:{who:(B,P)=>{if(P.stats.events<2||!prsCool('rival',20))return null;
      const r=prRivals().filter(x=>!prsTruce(x)&&(x.grudge>=1||(x.clashWk!=null&&S.week-x.clashWk<=6))).sort((a,b)=>b.grudge-a.grudge)[0];return r?{r:r.n}:null;},
    title:c=>`${prsOwner(prsR(c)).toUpperCase()} OF ${c.r.toUpperCase()} CALLS`,
    text:c=>{const r=prsR(c);return `"We're both bleeding money fighting each other," says ${prsOwner(r)}, who runs ${r.n}. "Stay off my dates and I'll stay off your fighters. Six months. Deal?"`;},
    opts:c=>[{l:'Shake on a truce (26 weeks)',fx:()=>{const r=prsR(c);if(r){const B=prs();(B.truce=B.truce||{})[r.n]=S.week+26;r.grudge=0;}},r:'No counter-programming and no raids from them for six months.'},
             {l:'Tell them where to go',fx:()=>{const r=prsR(c);if(r)r.grudge++;S.myF.forEach(f=>adjM(f,3));},r:'The roster loves a fight. So, apparently, does the other lot.'},
             {l:'Go public with the call',fx:()=>{const r=prsR(c);if(r)r.grudge+=2;prState().legit+=2;},r:'"They\'re scared of us." The papers lap it up: legitimacy +2. They won\'t forget it.'}],
    after:()=>{prs().cd.rival=S.week;}},
  scandal:{who:(B,P)=>{const e=P.next;if(!e||!prsCool('scandal',30)||e.wk-S.week<1||e.wk-S.week>3||Math.random()>.12)return null;
      const ids=e.bouts.flatMap(b=>[b.a,b.b]),f=ids.map(fById).filter(x=>x&&x.myFighter&&(persona(x).k==='villain'||(x.morale||60)<45)).sort((a,b)=>(b.starPower||0)-(a.starPower||0))[0];
      return f?{fid:f.id}:null;},
    title:c=>`${fById(c.fid).name.toUpperCase()} STARTS A BRAWL AT THE PRESS CONFERENCE`,
    text:c=>{const f=fById(c.fid),P=prState();return `Chairs, a broken table and a security guard with a black eye. The clip of ${f.name} is everywhere — and ticket sales for ${P.abbr} ${P.next.num} have doubled overnight.`;},
    opts:c=>{const f=fById(c.fid);return [
      {l:'Suspend him (out 4 weeks)',fx:()=>{prUnbook(f);f.prHold={wk:S.week,until:S.week+4,ask:prAsk(f).purse};adjM(f,-10);prState().legit+=2;},r:'You pull him off the card. The commission is impressed: legitimacy +2.'},
      {l:`Fine him (${money(prsFine(f))})`,fx:()=>{ledger(`Fine — ${f.name}`,prsFine(f));adjM(f,-6);},r:'A fifth of his purse, and a talking-to.'},
      {l:'Use it to sell the fight',fx:()=>{const e=prState().next;if(e)e.hype=(e.hype||0)+8;prState().legit=Math.max(0,prState().legit-2);personaShift(f,-10);},r:'You put the clip in the trailer. Bigger crowd, worse headlines: legitimacy −2.'}];},
    after:()=>{prs().cd.scandal=S.week;}},
  face:{who:(B,P)=>{const f=S.myF.filter(x=>!x.prsFace&&(x.prW||0)>=4&&x.rank<=15&&S.week-(x.prSigned||S.week)>=26&&(x.prSignRank==null||x.prSignRank>=x.rank+15))
      .sort((a,b)=>a.rank-b.rank)[0];return f?{fid:f.id}:null;},
    title:c=>`${fById(c.fid).name.toUpperCase()}: BUILT HERE`,
    text:c=>{const f=fById(c.fid),P=prState();return `${f.prSignRank?`World #${f.prSignRank} when he signed`:'Hardly anyone knew his name when he signed'}; ${f.prW} ${P.abbr} wins later he's #${f.rank} in the world. Every one of them on your cards.`;},
    opts:c=>{const f=fById(c.fid);return [
      {l:'Make him the face of the company',fx:()=>{f.prsFace=1;boostStar(f,6);adjM(f,8);prState().legit+=2;if(f.contract&&f.contract.purse)f.contract.purse=Math.round(f.contract.purse*1.2/100)*100;},r:'Posters, billboards, the lot — and a 20% raise. Legitimacy +2.'},
      {l:'Lock him down: a new deal now',fx:()=>{f.prsFace=2;f.prsLoyal=S.week+52;if(f.contract){f.contract.purse=Math.max(f.contract.purse||0,prAsk(f).purse);f.contract.fightsRemaining+=3;f.contract.fightsTotal=(f.contract.fightsTotal||0)+3;}f.prRaid=null;adjM(f,6);},r:'Three more fights at his market rate. Rivals can\'t touch him for a year.'},
      {l:'Let the results speak',fx:()=>{f.prsFace=3;adjM(f,-2);},r:'He\'d hoped for more.'}];}},
  crunch:{who:(B,P)=>S.cash<20000&&P.events.length>=2&&P.events[0].net<0&&P.events[1].net<0&&prsCool('crunch',26)&&!(B.adv&&B.adv.left>0)?{}:null,
    title:()=>'THE MONEY IS RUNNING OUT',
    text:()=>{const P=prState();return `${money(S.cash)} in the bank and the last two shows both lost money. ${prsTvName()} at ${PR_TV[prTv().id==='spot'?'regional':prTv().id].n} has heard — and has an idea.`;},
    opts:()=>{const best=prsBest(),r=prRivals().slice().sort((a,b)=>b.legit-a.legit)[0],o=[
      {l:`Take an advance on your TV rights (${money(prsAdvance())})`,fx:()=>{ledger('TV rights advance',prsAdvance());prs().adv={left:4,cut:.35};},r:'Cash now. Your next four shows earn 35% less from TV.'}];
      if(best&&r)o.push({l:`Sell ${best.name}'s contract to ${r.n} (${money(prsSellPrice(best))})`,fx:()=>{const f=fById(best.id);if(!f||!f.myFighter)return;ledger(`${f.name}'s contract sold to ${r.n}`,prsSellPrice(f));prUnbook(f);departFighter(f,r.n);r.grudge=Math.max(0,r.grudge-1);},r:'Your best fighter goes to a rival. The bills get paid.'});
      o.push({l:'Ride it out',fx:()=>{},r:'You cut the coffee budget and hope the next show is a good one.'});return o;},
    after:()=>{prs().cd.crunch=S.week;}},
  stake:{once:true,who:(B,P)=>P.legit>=55&&P.stats.events>=10?{}:null,
    title:()=>`AN OFFER FOR A STAKE IN ${prState().abbr}`,
    text:()=>`A media group wants 20% of ${prState().name}. They'd pay ${money(prsStakePrice())} now, and take a fifth of every show's profit for two years.`,
    opts:()=>[{l:`Sell 20% (${money(prsStakePrice())})`,fx:()=>{ledger('Sold a 20% stake',prsStakePrice());prs().stake={until:S.week+104,share:.2};},r:'The money lands. For two years, a fifth of every profitable night is theirs.'},
              {l:'Not for sale',fx:()=>{S.myF.forEach(f=>adjM(f,3));prState().legit+=1;},r:'The fighters like that you own it. Legitimacy +1.'}]},
  farewell:{who:(B,P)=>{const f=S.myF.find(x=>!x.prsFarewell&&x.age>=34&&((x.starPower||0)>=35||(x.prW||0)>=6)&&!prHolding(x));return f?{fid:f.id}:null;},
    title:c=>`${fById(c.fid).name.toUpperCase()}'S FAREWELL?`,
    text:c=>{const f=fById(c.fid);return `${f.age} years old, ${recTxt(f)}. ${f.name} comes to your office: "One last night. A proper send-off, top of the bill. Then I'm done."`;},
    opts:c=>{const f=fById(c.fid);return [
      {l:'Give him a farewell night',fx:()=>{f.prsFarewell='yes';adjM(f,10);boostStar(f,3);},r:'His next fight is his last — and it draws a crowd like nothing else.'},
      {l:'"You\'ve still got it"',fx:()=>{f.prsFarewell='no';adjM(f,6);},r:'He grins. "Maybe I have."'}];}},
  commission:{who:(B,P)=>B.mis&&prsCool('commission',20)&&fById(B.mis.w)&&fById(B.mis.l)?{...B.mis}:null,
    title:()=>'THE COMMISSION ASKS QUESTIONS',
    text:c=>`${c.wn} vs ${c.ln} lasted ${c.r} round${c.r>1?'s':''}. The commission want to know why a world #${c.wr} was matched with #${c.lr}${c.lr>=100?' — or anyone that far down':''}.`,
    opts:()=>[{l:'Apologise and fund medical checks ($8,000)',fx:()=>{ledger('Medical checks (commission)',-8000);prState().legit+=1;},r:'The commission is satisfied. Legitimacy +1.'},
              {l:'"It was a fair fight"',fx:()=>{prState().legit=Math.max(0,prState().legit-2);},r:'Nobody believes you. Legitimacy −2.'}],
    after:()=>{const B=prs();B.cd.commission=S.week;B.mis=null;}},
};
const PRS_ORDER=['debut','crunch','commission','farewell','face','scandal','rival','tvexec','stake'];
const prsR=c=>prRivals().find(r=>r.n===c.r)||null;
const prsFine=f=>Math.max(1000,Math.round(((f.contract||{}).purse||5000)*.2/100)*100);
const prsStakePrice=()=>Math.round((100000+prState().legit*3000)/5000)*5000;
const prsFem=c=>{const f=c&&c.fid!=null?fById(c.fid):null;return f;};

// ── Weekly: one open moment at a time, three weeks apart
function prsTick(evts){
  if(!isPromo())return;const B=prs(),P=prState();
  if(B.stake&&B.stake.until<=S.week){B.stake=null;log(`💼 The media group's two years are up — ${P.name} is all yours again.`,'green');}
  if(B.pend||S.week-B.lastWk<3)return;
  for(const k of PRS_ORDER){const b=PRS_BEATS[k];if(b.once&&B.done[k])continue;
    const c=b.who(B,P);if(!c)continue;
    B.pend={id:k,c};B.lastWk=S.week;const t=prsTitleOf(B.pend);
    log(`📖 ${t}`,'hot');if(evts)evts.push(`📖 ${t}`);return;}
}
function prsTitleOf(p){try{return fT(prsFem(p.c),PRS_BEATS[p.id].title(p.c));}catch(e){return null;}}
function prsCard(){
  const B=S.prs,p=B&&B.pend;if(!p)return null;
  if(p.c.fid!=null){const f=fById(p.c.fid);if(!f||!f.myFighter)return null;}
  if(p.id==='rival'&&!prsR(p.c))return null;
  if(p.id==='scandal'&&!(prState().next&&prState().next.bouts.some(b=>b.a===p.c.fid||b.b===p.c.fid)))return null;
  const b=PRS_BEATS[p.id],f=prsFem(p.c);
  return{title:fT(f,b.title(p.c)),text:fT(f,b.text(p.c)),opts:b.opts(p.c).map(o=>({l:fT(f,o.l),fx:o.fx,r:fT(f,o.r)}))};
}
function prsChoose(i){
  const B=prs(),p=B.pend;if(!p)return;const c=prsCard();B.pend=null;B.lastWk=S.week;if(!c)return;
  const o=c.opts[i];if(!o)return;const b=PRS_BEATS[p.id];
  if(b.once)B.done[p.id]=true;
  o.fx();if(b.after)b.after(p.c);
  const P=prState();P.legit=Math.max(0,Math.min(100,P.legit));
  B.log.unshift({wk:S.week,t:c.title,c:o.l.replace(/"/g,''),r:o.r});if(B.log.length>30)B.log.pop();
  milestone('📖',`${c.title}: ${o.l.replace(/"/g,'')}`);log(`📖 ${o.r}`,'blue');
}
function prsInbox(items){
  if(!isPromo()||!S.prs||!S.prs.pend)return;
  const c=prsCard();if(!c){S.prs.pend=null;return;}   // the fighter or the show is gone
  items.push({type:'urg',icon:'📖',title:c.title,desc:c.text,btns:c.opts.map((o,i)=>({l:o.l,c:i?'b':'g',fn:()=>prsChoose(i)}))});
}
// after each show: TV advances run down, farewells, mismatches, the face of the company
function prsAfter(e,pj,res){
  if(!isPromo())return;const B=prs(),P=prState();
  if(B.adv&&B.adv.left>0){B.adv.left--;if(!B.adv.left){B.adv=null;log(`📺 The TV advance is paid off — full rights money from the next show.`,'green');}}
  res.forEach(x=>{const r=x.r;
    [r.fa,r.fb].forEach(f=>{if(f&&f.myFighter&&f.prsFarewell==='yes'){f.prsFarewell='done';
      log(`🎤 ${f.name} takes the microphone in the ring and says goodbye. The crowd won't let him leave.`,'hot');P.legit=Math.min(100,P.legit+2);retireMine(f);}});
    if(!r.draw&&r.winner&&r.loser&&/KO/.test(r.method||'')&&(r.koRnd||12)<=3&&(r.loser.rank||99)-(r.winner.rank||99)>=50)
      B.mis={wk:S.week,w:r.winner.id,l:r.loser.id,wn:r.winner.name,ln:r.loser.name,wr:r.winner.rank,lr:r.loser.rank,r:r.koRnd||1};
    if(x.b.title&&!r.draw&&r.winner&&r.winner.prsFace===1&&!r.winner.prsFaceWon){r.winner.prsFaceWon=true;B.faceChamp=(B.faceChamp||0)+1;}
  });
}
function prsHTML(){
  const B=S.prs;if(!B)return '';
  const notes=[B.tvSay&&B.tvSay.until>S.week?`📺 The network picks your main events (+15% TV money) until ${wkTxt(B.tvSay.until)}.`:'',
    B.adv&&B.adv.left>0?`📺 TV advance: the next ${B.adv.left} show${B.adv.left>1?'s':''} earn ${Math.round(B.adv.cut*100)}% less from TV.`:'',
    B.stake&&B.stake.until>S.week?`💼 A media group owns 20% — a fifth of each show's profit until ${wkTxt(B.stake.until)}.`:'',
    ...prRivals().filter(prsTruce).map(r=>`🤝 Truce with ${r.n} (${prsOwner(r)}) until ${wkTxt(B.truce[r.n])}.`)].filter(Boolean);
  if(!B.log.length&&!notes.length)return '';
  return `<div class="div-hdr">📖 The story so far</div>${notes.map(n=>`<div class="snote" style="margin:2px 0">${n}</div>`).join('')}
    ${B.log.length?`<div class="bxs-log">${B.log.slice(0,8).map(x=>`<div><span>${wkShort(x.wk)}</span><b>${x.t}</b> — ${x.c}</div>`).join('')}</div>`:''}`;
}
GOALS.push({id:'prface',icon:'🌟',name:'Built Here',desc:'Make a fighter the face of your company, then watch him win your title',mode:'promo',rw:{$:40000,r:3},chk:s=>(s.prs?.faceChamp||0)>=1,pg:s=>({c:Math.min(1,s.prs?.faceChamp||0),m:1})});
GUIDE_MODES['📖 The promotion story (Promotion)']='promo';
GUIDE.splice(4,0,['📖 The promotion story (Promotion)',`Running a league brings <b>story moments</b> to your inbox: the reviews after your first show, the TV executive who wants to pick your main events, rival owners calling with truces (no counter-programming, no raids) or threats, a fighter brawling at a press conference, the homegrown star you can make the <b>face of the company</b>, a TV advance when money runs out, a media group offering to buy 20%, a veteran's farewell night and the commission asking about a mismatch. Each choice has consequences — the story so far is on the Company page.`]);
