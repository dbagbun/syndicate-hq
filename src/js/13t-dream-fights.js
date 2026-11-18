// ═══════════════════════════════════════════════
// DREAM FIGHTS — the question every boxing fan argues about: who'd win?
// Your fighters, today's pound-for-pound stars and the Hall of Fame greats
// meet in exhibitions that never touch a real record. Watch with you in the
// corner, or simulate. State: S.dream {log, wins, fights}
// ═══════════════════════════════════════════════
function dreamState(){if(!S.dream)S.dream={log:[],wins:0,fights:0};return S.dream;}
const DREAM_STYLE={SWARMER:[2,0,-1],SLUGGER:[6,-5,1],OUTBOXER:[-4,6,-1],COUNTER:[0,3,2],BOXER_P:[2,2,-1]};
// a Hall of Famer, rebuilt at his best
function dreamLegend(c){
  const h=Math.floor(hashU(c.name.length*131+c.name.charCodeAt(0)*7+(c.w||0))*1e6);
  const div=Math.max(0,DIVS.findIndex(d=>d.abbr===c.div));
  const st=(c.pk&&c.pk.st)||SK[h%SK.length],D=DREAM_STYLE[st]||[0,0,0];
  const r=c.pk&&c.pk.pr?c.pk.pr:Math.max(72,Math.min(95,Math.round(74+(c.t||0)*3+Math.min(5,(c.def||0)*.5)+((c.w||0)-(c.l||0)*2)/10)));
  const p=c.pk?c.pk.p:Math.min(99,r+D[0]),s=c.pk?c.pk.s:Math.min(99,r+D[1]),ch=c.pk?c.pk.c:Math.min(99,r+D[2]);
  return {id:-100000-(h%800000),name:c.name,nick:'The Legend',nat:NATIONS.find(n=>n.code===c.nat)||NATIONS[0],dIdx:div,styleKey:st,stance:(c.pk&&c.pk.sn)||'O',
    power:p,speed:s,chin:ch,rating:Math.round((p+s+ch)/3),peakRating:r,wins:c.w||0,losses:c.l||0,draws:c.d||0,kos:c.ko||0,age:28,starPower:70,morale:75,wear:0,scars:{},hist:[],
    titlesWon:c.t||0,legend:true,trait:{id:'legend',name:'Legend'},bday:0};
}
// everyone who can be picked: your fighters, the P4P lists, the Hall of Fame
function dreamPool(){
  const out=[];
  S.myF.forEach(f=>out.push({k:'f'+f.id,l:`⭐ ${f.name} (yours) — ${recTxt(f)}, ${DIVS[f.dIdx].abbr}`,f,mine:true}));
  const P=S.p4p||{};[...(P.m||[]),...(P.w||[])].map(fById).filter(f=>f&&!f.myFighter).forEach(f=>out.push({k:'f'+f.id,l:`P4P ${f.name} — ${recTxt(f)}, ${DIVS[f.dIdx].abbr}`,f}));
  ((S.hof||{}).ind||[]).forEach((c,i)=>out.push({k:'h'+i,l:`🏛 ${c.name} — ${c.w}-${c.l}${c.t?`, ${c.t}× champion`:''}, ${c.div}`,f:dreamLegend(c),legend:true}));
  return out;
}
// a clone, so nothing in the exhibition touches the real fighter
const dreamClone=f=>({...f,hist:[],scars:{...(f.scars||{})},campFocus:null,fwEdge:0,tempFatigue:false,drained:false});
function dreamSize(a,b){
  const da=a.dIdx,db=b.dIdx;if(da===db||isW(da)!==isW(db))return '';
  const big=da<db?a:b,n=Math.min(4,Math.abs(da-db));
  big.power=Math.min(99,big.power+2*n);big.chin=Math.min(99,big.chin+1.5*n);big.rating=Math.round((big.power+big.speed+big.chin)/3);
  return `catchweight — ${big.name} is ${n} division${n>1?'s':''} bigger`;
}
function dreamRecord(A,B,res,watched){
  const D=dreamState(),w=res.draw?null:res.winner;
  const me=[A,B].find(f=>f.myFighter);
  D.fights++;if(me&&w&&w.name===me.name&&[A,B].some(f=>f.legend))D.wins++;
  D.log.unshift({wk:S.week,a:A.name,b:B.name,w:w?w.name:null,m:res.method,r:res.koRnd||null,cards:cardsTxt(res).trim(),watched:!!watched});if(D.log.length>25)D.log.pop();
  const line=`🌙 DREAM FIGHT: ${w?`${w.name} beats ${(w.name===A.name?B:A).name} by ${res.method}${res.koRnd?` in round ${res.koRnd}`:''}${cardsTxt(res)}`:`${A.name} and ${B.name} fight to a ${res.method.toLowerCase()}`}.`;
  log(line,me?'blue':'world');
  if(me&&w&&w.name===me.name&&[A,B].some(f=>f.legend)){boostStar(fById(me.id)||me,2);milestone('🌙',`Beat Hall of Famer ${(w.name===A.name?B:A).name} in a dream fight`);}
  return line;
}
function dreamRun(ka,kb,watch){
  const pool=dreamPool(),pa=pool.find(x=>x.k===ka),pb=pool.find(x=>x.k===kb);
  if(!pa||!pb||ka===kb){toast('Pick two different fighters.','r');return null;}
  if(isW(pa.f.dIdx)!==isW(pb.f.dIdx)){toast("Men and women don't meet — even in a dream.",'r');return null;}
  const A=dreamClone(pa.f),B=dreamClone(pb.f),size=dreamSize(A,B);
  if(!A.myFighter&&!B.myFighter)watch=false;
  if(B.myFighter&&!A.myFighter)return dreamRun(kb,ka,watch);
  const fight={fa:A,fb:B,isMine:false,isTitle:false,beltStake:[],venue:null,fightWeek:S.week,dream:true,rounds:12};
  if(watch){document.getElementById('set-bg').classList.remove('on');
    startHUD(A,B,fight,res=>{dreamRecord(A,B,res,true);renderAll();openDream();});return 'watching';}
  const fs=createFight(A,B,fight);fs.maxR=12;
  while(!fs.winner&&fs.round<fs.maxR)fightRound(fs,planTactic(fs,'a'),planTactic(fs,'b'));
  const res=finalizeFight(fs);const line=dreamRecord(A,B,res,false);openDream(line+(size?` (${size})`:''));return res;
}
function openDream(msg){
  const pool=dreamPool(),D=dreamState(),bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent='🌙 DREAM FIGHTS';
  const opt=(sel)=>pool.map((x,i)=>`<option value="${x.k}"${i===sel?' selected':''}>${x.l}</option>`).join('');
  const firstLegend=Math.max(0,pool.findIndex(x=>x.legend));
  body.innerHTML=`<div class="snote" style="margin-top:0">Who'd win? Put any two fighters in the ring — yours, today's pound-for-pound stars, or the Hall of Fame greats at their best. Twelve rounds, no records, no belts. Different divisions fight at a catchweight.</div>
    ${msg?`<div class="dr-res">${msg}</div>`:''}
    <div class="su-f"><label>Red corner<select id="dr-a">${opt(0)}</select></label><label>Blue corner<select id="dr-b">${opt(firstLegend===0?1:firstLegend)}</select></label></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn p" id="dr-watch" style="flex:1">▶ WATCH (YOUR CORNER)</button><button class="btn g" id="dr-sim" style="flex:1">⏩ SIMULATE</button></div>
    ${D.log.length?`<div class="ptitle" style="margin-top:12px">Dream fight results${D.wins?` · you've beaten ${D.wins} Hall of Famer${D.wins>1?'s':''}`:''}</div><div class="bxs-log">${D.log.slice(0,8).map(x=>`<div><span>${wkShort(x.wk)}</span>${x.w?`<b>${x.w}</b> def. ${x.w===x.a?x.b:x.a}`:`${x.a} drew with ${x.b}`} — ${x.m}${x.r?' R'+x.r:''}</div>`).join('')}</div>`:''}`;
  bg.classList.add('on');
  const g=id=>document.getElementById(id).value;
  document.getElementById('dr-sim').onclick=()=>dreamRun(g('dr-a'),g('dr-b'),false);
  document.getElementById('dr-watch').onclick=()=>{const a=pool.find(x=>x.k===g('dr-a')),b=pool.find(x=>x.k===g('dr-b'));
    if(!(a&&a.mine)&&!(b&&b.mine)){toast('Watching puts you in the corner — pick one of your fighters, or simulate.','r',3500);return;}dreamRun(g('dr-a'),g('dr-b'),true);};
}
GOALS.push({id:'dreamwin',icon:'🌙',name:'Dream Come True',desc:'Beat a Hall of Famer in a dream fight',rw:{$:5000,r:1},chk:s=>(s.dream?.wins||0)>=1,pg:s=>({c:Math.min(1,s.dream?.wins||0),m:1})});
PR_GOALS.add('dreamwin');
GUIDE.splice(9,0,['🌙 Dream fights',`History → Hall of Fame → <b>Dream fights</b>: put any two fighters in the ring — yours, today's pound-for-pound stars, or Hall of Famers rebuilt at their best — and find out who'd win. Watch it from your corner or simulate it. Exhibitions never touch real records or belts; fighters from different divisions meet at a catchweight, and the bigger man keeps a little extra power.`]);
