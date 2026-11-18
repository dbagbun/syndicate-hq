// ═══════════════════════════════════════════════
// DREAM FIGHTS — the question every boxing fan argues about: who'd win?
// Your fighters, today's pound-for-pound stars and the Hall of Fame greats
// meet in exhibitions that never touch a real record. Watch with you in the
// corner, or simulate. State: S.dream {log, wins, fights}
// ═══════════════════════════════════════════════
function dreamState(){if(!S.dream)S.dream={log:[],wins:0,fights:0};if(!S.dream.tourneys)S.dream.tourneys=[];return S.dream;}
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
  (hofState().ind||[]).forEach((c,i)=>out.push({k:'h'+i,l:`🏛 ${c.name} — ${c.w}-${c.l}${c.t?`, ${c.t}× champion`:''}, ${c.div}`,f:dreamLegend(c),legend:true}));
  (S.customF||[]).forEach((c,i)=>{const f=dreamLegend(c);f.legend=false;f.created=true;f.nick=c.nick||'';out.push({k:'c'+i,l:`✏️ ${c.name} (created) — ${c.w}-${c.l}, ${c.div}`,f});});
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
  body.insertAdjacentHTML('beforeend',dtHTML(pool));dtWire(body,pool);
  bg.classList.add('on');
  const g=id=>document.getElementById(id).value;
  document.getElementById('dr-sim').onclick=()=>dreamRun(g('dr-a'),g('dr-b'),false);
  document.getElementById('dr-watch').onclick=()=>{const a=pool.find(x=>x.k===g('dr-a')),b=pool.find(x=>x.k===g('dr-b'));
    if(!(a&&a.mine)&&!(b&&b.mine)){toast('Watching puts you in the corner — pick one of your fighters, or simulate.','r',3500);return;}dreamRun(g('dr-a'),g('dr-b'),true);};
}
GOALS.push({id:'dreamwin',icon:'🌙',name:'Dream Come True',desc:'Beat a Hall of Famer in a dream fight',rw:{$:5000,r:1},chk:s=>(s.dream?.wins||0)>=1,pg:s=>({c:Math.min(1,s.dream?.wins||0),m:1})});
PR_GOALS.add('dreamwin');
GUIDE.splice(9,0,['🌙 Dream fights',`History → Hall of Fame → <b>Dream fights</b>: put any two fighters in the ring — yours, today's pound-for-pound stars, or Hall of Famers rebuilt at their best — and find out who'd win. Watch it from your corner or simulate it. Exhibitions never touch real records or belts; fighters from different divisions meet at a catchweight, and the bigger man keeps a little extra power.`]);

// ── Dream tournaments: eight fighters, one bracket, simulated in one go
const DT_PRESETS={
  legends:{n:'The all-time greats',f:P=>P.filter(x=>x.legend)},
  versus:{n:'Legends v today',f:P=>{const L=P.filter(x=>x.legend),N=P.filter(x=>!x.legend&&!x.mine);return [...L.slice(0,4),...N.slice(0,4),...L.slice(4),...N.slice(4)];}},
  mine:{n:'Your fighters v the legends',f:P=>[...P.filter(x=>x.mine),...P.filter(x=>x.legend)]},
};
// eight of one sex (whichever the first of the list is), the rest of the list as filler
function dtField(pool,preset){
  const L=(DT_PRESETS[preset]||DT_PRESETS.versus).f(pool);if(!L.length)return [];
  const fem=isW(L[0].f.dIdx),same=x=>isW(x.f.dIdx)===fem,out=[];
  [...L,...pool].forEach(x=>{if(out.length<8&&same(x)&&!out.includes(x))out.push(x);});
  return out.length===8?out.map(x=>x.k):[];
}
function dtBout(pool,ka,kb){
  const pa=pool.find(x=>x.k===ka),pb=pool.find(x=>x.k===kb);
  const A=dreamClone(pa.f),B=dreamClone(pb.f);dreamSize(A,B);
  const fight={fa:A,fb:B,isMine:false,isTitle:false,beltStake:[],venue:null,fightWeek:S.week,dream:true,rounds:12};
  const fs=createFight(A,B,fight);fs.maxR=12;
  while(!fs.winner&&fs.round<fs.maxR)fightRound(fs,planTactic(fs,'a'),planTactic(fs,'b'));
  const r=finalizeFight(fs);let w=r.draw?null:r.winner,tb=false;
  if(!w){const sa=r.judges.reduce((t,j)=>t+j.tA,0),sb=r.judges.reduce((t,j)=>t+j.tB,0);w=sa>sb?A:sb>sa?B:(A.rating>=B.rating?A:B);tb=true;}   // a tournament needs a winner
  return {a:ka,b:kb,an:A.name,bn:B.name,w:w===A?ka:kb,wn:w.name,m:tb?'tie-break':r.method,r:r.koRnd||null};
}
function dtRun(keys){
  const pool=dreamPool();
  if(keys.length!==8||new Set(keys).size!==8){toast('A tournament needs eight different fighters.','r');return null;}
  const f=keys.map(k=>pool.find(x=>x.k===k));if(f.some(x=>!x)){toast('Pick eight fighters.','r');return null;}
  if(new Set(f.map(x=>isW(x.f.dIdx))).size>1){toast("Men and women don't meet — even in a dream.",'r');return null;}
  const rounds=[];let cur=[keys[0],keys[7],keys[3],keys[4],keys[1],keys[6],keys[2],keys[5]];   // seeds 1v8, 4v5, 2v7, 3v6
  while(cur.length>1){const R=[];for(let i=0;i<cur.length;i+=2)R.push(dtBout(pool,cur[i],cur[i+1]));rounds.push(R);cur=R.map(b=>b.w);}
  const champ=f.find(x=>x.k===cur[0]),D=dreamState();
  const T={wk:S.week,champ:champ.f.name,mine:!!champ.mine,field:f.map(x=>x.f.name),rounds:rounds.map(R=>R.map(b=>({an:b.an,bn:b.bn,wn:b.wn,m:b.m,r:b.r})))};
  D.tourneys.unshift(T);if(D.tourneys.length>10)D.tourneys.pop();D.fights+=7;
  const F=rounds[2][0],ru=F.wn===F.an?F.bn:F.an;
  log(`🌙 DREAM TOURNAMENT: ${champ.f.name} wins it, beating ${ru} in the final (${F.m}${F.r?' in round '+F.r:''}).`,champ.mine?'hot':'world');
  if(champ.mine){D.tWins=(D.tWins||0)+1;const real=fById(champ.f.id);if(real)boostStar(real,3);milestone('🌙',`${champ.f.name} wins a dream tournament against the greats`);}
  return T;
}
function dtBracketHTML(T){
  const nm=['Quarter-finals','Semi-finals','Final'];
  return `<div class="dt-br">${T.rounds.map((R,i)=>`<div class="dt-col"><div class="dt-h">${nm[i]}</div>${R.map(b=>`<div class="dt-b"><span class="${b.wn===b.an?'w':''}">${b.an}</span><span class="${b.wn===b.bn?'w':''}">${b.bn}</span><em>${b.m}${b.r?' R'+b.r:''}</em></div>`).join('')}</div>`).join('')}
    <div class="dt-col"><div class="dt-h">Champion</div><div class="dt-champ${T.mine?' mine':''}">🏆 ${T.champ}</div></div></div>`;
}
function dtHTML(pool){
  const D=dreamState(),keys=dtField(pool,'versus');
  const opt=k=>pool.map(x=>`<option value="${x.k}"${x.k===k?' selected':''}>${x.l}</option>`).join('');
  return `<div class="ptitle" style="margin-top:14px">🏆 Dream tournament</div>
    <div class="snote" style="margin-top:0">Eight fighters, one bracket (1 v 8, 4 v 5, 2 v 7, 3 v 6), twelve rounds a fight. A draw goes to the judges' tie-break.</div>
    <div class="plan-pre">${Object.entries(DT_PRESETS).map(([k,v])=>`<button class="btn" data-dtpre="${k}">${v.n}</button>`).join('')}</div>
    <div class="dt-seeds">${[0,1,2,3,4,5,6,7].map(i=>`<label>Seed ${i+1}<select data-dts="${i}">${opt(keys[i])}</select></label>`).join('')}</div>
    <button class="btn g" id="dt-run" style="width:100%;margin-top:6px">⏩ RUN THE TOURNAMENT</button>
    <div id="dt-out">${D.tourneys[0]?`<div class="snote">Last tournament (${wkShort(D.tourneys[0].wk)}):</div>${dtBracketHTML(D.tourneys[0])}`:''}</div>`;
}
function dtWire(body,pool){
  const sel=[...body.querySelectorAll('[data-dts]')];
  body.querySelectorAll('[data-dtpre]').forEach(b=>b.onclick=()=>{const k=dtField(pool,b.dataset.dtpre);if(!k.length){toast('Not enough fighters for that field yet.','r');return;}sel.forEach((s,i)=>s.value=k[i]);});
  body.querySelector('#dt-run').onclick=()=>{const T=dtRun(sel.map(s=>s.value));if(!T)return;body.querySelector('#dt-out').innerHTML=dtBracketHTML(T);renderFin();};
}
GOALS.push({id:'dreamcup',icon:'🏆',name:'Greatest of All Time',desc:'Win a dream tournament with one of your fighters',rw:{$:10000,r:2},chk:s=>(s.dream?.tWins||0)>=1,pg:s=>({c:Math.min(1,s.dream?.tWins||0),m:1})});
PR_GOALS.add('dreamcup');
