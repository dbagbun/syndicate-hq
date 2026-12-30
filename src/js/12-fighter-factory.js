// ═══════════════════════════════════════════════
// FIGHTER FACTORY
// ═══════════════════════════════════════════════
function newF(opts={}){
  const dIdx=opts.dIdx!==undefined?opts.dIdx:Math.floor(Math.random()*DIVS.length);
  const apex=opts.apex||false;
  const base=apex?62:35;
  const nat=rn();const sk=SK[Math.floor(Math.random()*SK.length)];
  const f={
    id:UID++,name:fighterName(nat.code,isW(dIdx)),age:18+Math.floor(Math.random()*18),dIdx,nat,styleKey:sk,stance:rollStance(),
    stable:apex?RIVALS[Math.floor(Math.random()*RIVALS.length)]:null,
    power:base+Math.floor(Math.random()*(100-base)),
    speed:base+Math.floor(Math.random()*(100-base)),
    chin: base+Math.floor(Math.random()*(100-base)),
    wins:apex?6+Math.floor(Math.random()*22):Math.floor(Math.random()*7),
    losses:apex?Math.floor(Math.random()*3):Math.floor(Math.random()*4),
    rank:null,apex,myFighter:opts.mine||false,
    coolUntil:0,bookedOnCard:false,
    campFocus:null,trainPts:0,
    hist:[],lastR:null,streak:0,
    morale:60+Math.floor(Math.random()*30),
    wage:opts.mine?100+Math.floor(Math.random()*100):0,
    weightCamp:0,peakRating:0,
  };
  if(opts.tier&&FTIERS[opts.tier]){const T=FTIERS[opts.tier];f.age=T[2]+Math.floor(Math.random()*T[3]);['power','speed','chin'].forEach(k=>f[k]=Math.min(99,T[0]+Math.floor(Math.random()*T[1])));f.wins=T[4]+Math.floor(Math.random()*T[5]);f.losses=T[6]+Math.floor(Math.random()*T[7]);}
  f.rating=Math.round((f.power+f.speed+f.chin)/3);
  if(opts.tier&&(opts.tier==='debut'||opts.tier==='prospect')&&Math.random()<.14)amStar(f);
  f.peakRating=f.rating;
  f.nick=genNick(f);
  f.trait=assignTrait(f);
  // Apply trait chin bonus
  f.chin=Math.min(99,f.chin+(f.trait.chinBonus||0));
  // Star power — starts low, grows with career
  f.starPower=apex?20+Math.floor(Math.random()*40):Math.floor(Math.random()*15);
  // Natural weight (slightly above division) — affects weight miss risk
  f.naturalWeight=f.dIdx; // same division by default, but "walks around" heavier
  // Journeyman stat cap
  if(f.trait.id==='journeyman'){f.power=Math.min(80,f.power);f.speed=Math.min(80,f.speed);f.chin=Math.min(80,f.chin);}
  f.rating=Math.round((f.power+f.speed+f.chin)/3);
  f.bday=Math.floor(Math.random()*52);f.wear=0;f.rH=[f.rating];f.earnings=0;f.proWk=(typeof S!=='undefined'&&S.week)||1;
  return f;
}

function buildWorld(){
  S.fighters=[];
  for(let d=0;d<DIVS.length;d++){
    const mix=POOL_MIX(d);
    Object.entries(mix).forEach(([tier,n])=>{for(let i=0;i<n;i++)S.fighters.push(newF({dIdx:d,apex:tier==='apex',tier}));});
  }
  S.poolV=4;rebuildR();
}
function rebuildR(){
  S.rankings=[];
  for(let d=0;d<DIVS.length;d++){
    const pool=S.fighters.filter(f=>f.dIdx===d);
    pool.forEach(f=>{f._rs=rankScore(f);});pool.sort((a,b)=>b._rs-a._rs||b.rating-a.rating);
    pool.forEach((f,i)=>{f.rank=i+1;});
    S.rankings.push(pool);
  }
  orgRebuild();
}
function buildStable(){
  for(let i=0;i<3;i++){
    const dIdx=Math.floor(Math.random()*DIVS.length);
    const f=newF({mine:true,dIdx});
    f.wins=1+Math.floor(Math.random()*4);f.losses=Math.floor(Math.random()*2);
    f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;f.nick=genNick(f);
    S.fighters.push(f);S.myF.push(f);
  }
  rebuildR();
}

// Retirement
function shouldRetire(f){
  if(f.myFighter)return false;
  if(f.age>=40||(f.wear||0)>=92)return true;
  const r=(f.hist||[]).slice(0,5);if(r.filter(h=>h.r==='L').length>=3&&f.rank>15)return true;
  if(f.age>=37&&f.losses>f.wins&&f.rank>10)return true;
  return false;
}
function processRetirements(){
  const locked=lockedIds();S.offers.forEach(o=>locked.add(o.opp.id));
  const ret=S.fighters.filter(f=>!f.myFighter&&!locked.has(f.id)&&!(f.nemesisOf!=null&&f.age<36)&&shouldRetire(f));  // a boxer's nemesis sticks around
  ret.forEach(f=>{
    try{trFromRetired(f);}catch(e){}
    hofPoolAdd(f,false);
    S.belts.forEach((div,d)=>div.forEach((b,i)=>{
      if(!b)return;
      if(b.hId===f.id){S.belts[d][i]=null;log(`👋 ${b.org} ${DIVS[d].name} champion ${f.name} retires — the title is vacant.`,'world');}
      else if(b.interim&&b.interim.hId===f.id)b.interim=null;
    }));
    S.fighters=S.fighters.filter(x=>x!==f);
    if(Math.random()<.25)log(`${f.nat.code} ${f.name} (${f.wins}W-${f.losses}L${f.draws?'-'+f.draws+'D':''}) retires.`,'world');
  });
  if(ret.length){rebuildR();DIVS.forEach((_,d)=>checkUndisputed(d));}
}

// ═══════════════════════════════════════════════
// TRAINING
// ═══════════════════════════════════════════════
function weeklyTrain(){
  if(isPromo())return; // your roster trains in its own gyms
  S.myF.forEach(f=>{
    if(f.bookedOnCard||f.coolUntil>S.week||f.weightCamp>S.week)return;
    const sb=getStaffBonus();
    const ageFactor=f.age<22?1.4:f.age<26?1.2:f.age<30?1.0:f.age<34?.75:.45;
    const traitMult=f.trait?.id==='prospect'&&f.age>=26?1:f.trait?.trainMult||1;   // prospects learn fast only while young
    const upF=S.card.find(fight=>fight.isMine&&(fight.fa===f||fight.fb===f)&&fight.fightWeek>S.week);
    const inCamp=upF&&(upF.fightWeek-S.week)<=8;
    const campMult=(inCamp?(hasStaff('sparring_coach')&&f.rank<=10?sb.campMult:1.5):1)*(inCamp?campTrainMult(upF):1)*gymTrainMult();
    const gain=Math.round(ageFactor*traitMult*(1.5+Math.random()*1.5)*campMult*sb.trainMult*trainerDevMult(f)*(1+.1*facLv('sc'))*(f.boxer?.35:1)); // one man's career should be a climb, not a sprint
    const banked=f.trainPts||0;   // a man who has gone as far as he can for now doesn't store up years of work
    f.trainPts=f.rating>=devCap(f)?Math.max(banked,Math.min(TP_BANK,banked+gain)):banked+gain;
    if(inCamp&&f.campFocus)adjM(f,2);else if(inCamp)adjM(f,-1);
    if(f.trait?.id==='hothead')adjM(f,(Math.random()<.3?3:-4)*sb.moraleDecayMult);
    if(f.trait?.id==='journeyman'){f.power=Math.min(80,f.power);f.speed=Math.min(80,f.speed);f.chin=Math.min(80,f.chin);}
    f.rating=Math.round((f.power+f.speed+f.chin)/3);
    if(!f.boxer)adjM(f,(f.wage||0)>=300?.3:(f.wage||0)>=150?0:-.3);
    if(f.wins>0&&Math.random()<.12)boostStar(f,0.5);
  });
}
function spendTP(f,attr){
  if(!(f.trainPts||0)||f[attr]>=99)return;
  if(f.rating>=devCap(f))return; // you can't train past what you're capable of at this age
  const cost=f[attr]>=85?3:f[attr]>=70?2:1;
  if((f.trainPts||0)<cost)return;
  f.trainPts-=cost;f[attr]=Math.min(99,f[attr]+1);obMark('train');
  f.rating=Math.round((f.power+f.speed+f.chin)/3);
  if(f.rating>f.peakRating)f.peakRating=f.rating;
}

// ═══════════════════════════════════════════════
// WEIGHT MOVE
// ═══════════════════════════════════════════════
function openWM(f){
  if(activeOrderFor(f.id)){toast(`${f.name} is under a sanctioning-body order — settle it first.`,'r',4000);return;}
  if(gpLocked(f.id)){toast(`${f.name} is in the ${gpCur().name} — he can't change division until he's out of it.`,'r',4000);return;}
  document.getElementById('wm-title').textContent=`MOVE ${f.name.toUpperCase()}`;
  const body=document.getElementById('wm-body');
  let html=`<p style="font-size:calc(13.5px * var(--fs,1));color:var(--dim);margin-bottom:10px">2-week weight camp required — no fights during this period.</p>
    <div style="font-size:calc(13.5px * var(--fs,1));margin-bottom:10px">Current: <strong style="color:var(--gold)">${DIVS[f.dIdx].name}</strong> (Rank #${f.rank})</div>`;
  DIVS.forEach((div,d)=>{if(d===f.dIdx||!sameCode(d,f.dIdx))return;html+=`<div class="vc" data-dm="${d}"><div class="vc-name">${div.name}</div><div class="vc-meta">2-week weight camp · ${divCutTxt(f,d)}</div></div>`;});
  body.innerHTML=html;
  body.querySelectorAll('[data-dm]').forEach(c=>{c.onclick=()=>{
    if(cutPct(f,parseInt(c.dataset.dm))>=20){toast(`${f.name} can't get down to ${divLimit(parseInt(c.dataset.dm))} lbs.`,'r');return;}
    const myB=getBelts(f.id);
    if(myB.length&&!confirm(`Moving division vacates ${f.name}'s ${myB.map(b=>b.org).join(', ')} ${DIVS[f.dIdx].name} title${myB.length>1?'s':''}. Continue?`))return;
    const nd=parseInt(c.dataset.dm);wmMove(f,nd);
    document.getElementById('wm-bg').classList.remove('on');
    toast(`⚖️ ${f.name} in weight camp for ${DIVS[nd].name}`,'',3000);
    chkGoals();renderAll();
  };});
  document.getElementById('wm-bg').classList.add('on');
}
document.getElementById('camp-close').onclick=()=>document.getElementById('camp-bg').classList.remove('on');
document.getElementById('wm-close').onclick=()=>document.getElementById('wm-bg').classList.remove('on');

// ═══════════════════════════════════════════════
// FIGHT ENGINE — ROUND-BY-ROUND, TACTICS DRIVE THE RESULT
// A fight is a live state object. Each round is simulated only when it
// starts, using the tactic each corner chose — so corner calls matter.
// ═══════════════════════════════════════════════
const TACTICS={
  balanced:{id:'balanced',name:'STICK TO PLAN',icon:'📋',dmg:1,   def:1,   staCost:1,   bodyDrain:1,  acc:1,   kdMult:1,  desc:'Fight your natural style. No extra risk, no extra reward.',fx:'No modifiers'},
  box:     {id:'box',     name:'BOX SMART',   icon:'🥊',dmg:.88, def:1.07,staCost:.82, bodyDrain:1,  acc:1.05,kdMult:.75, desc:'Tight guard, clean shots, win the round on the cards.',fx:'+7% defence · +5% accuracy · -12% power · saves stamina'},
  ko:      {id:'ko',      name:'GO FOR KO',   icon:'💥',dmg:1.12,def:.86, staCost:1.4, bodyDrain:1,  acc:.9,  kdMult:1.5,desc:'Sit down on the punches. Big shots, open guard.',fx:'+12% power · big shots ×1.5 · -14% defence · burns stamina fast'},
  body:    {id:'body',    name:'WORK BODY',   icon:'🎯',dmg:.92, def:1,   staCost:1.05,bodyDrain:1.6,acc:1,   kdMult:.9, desc:'Invest downstairs. Pays off in the late rounds.',fx:'-8% damage now · drains their stamina · slows their recovery all fight'},
};
const TACTIC_KEYS=['balanced','box','ko','body'];
const FK={chip:.55,big:.1,typ:1.75,sharp:1.3,bigDmg:16,kd:.45,bodyAcc:.25,rec:4,staRec:13,judgeNoise:5,   // tuned over 22k simulated fights
  // Finishing, tuned to real results: men stopped about 47% of the time (15% counted out), women about 29% (5%)
  out:.137,ref:.245,refHurt:.68,wave:37,waveP:.67,towel:2.1,raw:.4,wOut:.34,wRef:.56};
// heavier men finish each other more often
const KO_WT={HW:1.4,CW:1.28,LHW:1.15,SMW:1.08,MW:1.02,SWW:.98,WW:.93,SLW:.87,LW:.82,SW:.68};
// short fights are between novices, who get caught; title fights are between men who know how to survive
const KO_LEN={4:2,6:1.6,8:1.08,10:.74,12:.56};
// men going the long haul pace themselves: less damage from each punch
const KO_PACE={10:.88,12:.76};

// Punch counts as a statistician would record them. The engine deals in a few telling shots an
// exchange; these are the volumes around them: about 45 a round for heavyweights and near 60 lower
// down, three in ten landing, varying with the man, his plan, the round and his legs.
const PUNCH_WT={HW:51,CW:56,LHW:58,SMW:61,MW:64,SWW:64,WW:65,SLW:65,LW:66,SW:69};   // before fatigue and style
const PUNCH_W=47;   // women box two-minute rounds
const PUNCH_STYLE={SWARMER:[1.25,.98],OUTBOXER:[1.08,.9],BOXER_P:[1,1.02],COUNTER:[.75,1.08],SLUGGER:[.8,1.2]};   // [how busy, how clean]
const PUNCH_TAC={box:1.02,ko:.78,body:1.06,clinch:.55};
const PUNCH_CONNECT=.31;
function punchVolume(fs,s,tac,pace){
  const d=fs.fa.dIdx,own=.82+hashU((s.f.id||1)*7+3)*.36;   // some are busy, some pick their shots
  const legs=.68+.34*Math.min(100,s.sta)/100,feel=fs.round===1?.78:fs.round===2?.9:1;
  return(isW(d)?PUNCH_W:PUNCH_WT[DIVS[d]?.abbr]||55)*((PUNCH_STYLE[s.f.styleKey]||[1])[0])*(PUNCH_TAC[tac]||1)*pace*own*legs*feel*(.8+Math.random()*.4);
}

function createFight(fa,fb,fight){
  const sb=getStaffBonus();
  const mk=(f,o)=>{
    const st=STYLES[f.styleKey||'BOXER_P'],se=stanceEdge(f,o);
    const sta=Math.min(110,100*(st.stM||1)*(f.campFocus==='conditioning'?1.1:1)*(f.tempFatigue?.92:1)*(f.drained?.9:1));
    return{
      f,st,mm:SM[f.styleKey||'BOXER_P'][o.styleKey||'BOXER_P'],
      camp:f.campFocus==='power'?1.12:f.campFocus==='speed'?1.04:1,
      accCamp:f.campFocus==='speed'?1.08:1,
      morale:mMod(f.morale||60)*(1+(f.fwEdge||0)),focus:1+(f.fwEdge||0)*1.5,
      chinBonus:(f.myFighter?sb.chinBonus:0)+(f.trait?.chinBonus||0),
      h:100,sta,maxSta:sta,kd:0,cut:false,cutSev:0,body:0,
      punches:{thrown:0,landed:0,units:0},tactics:[],stBon:se.bon,stPen:se.pen,
    };
  };
  const _r=tbInit(sfInit(facInit(foulInit(rustInit(trainerInit(campInit(weightInit(dopeInit(commInit(officialsInit(crowdInit({fa,fb,sides:{a:mk(fa,fb),b:mk(fb,fa)},round:0,jR:[[],[],[]],evts:[],winner:null,method:null,koRnd:null,stopReason:''},fight),fight))),fight),fight)),fight)))));
  _r.maxR=schedRounds(fa,fb,fight);
  _r.pace=KO_PACE[_r.maxR]||1;
  _r.fin=(KO_WT[DIVS[fa.dIdx]?.abbr]||1)*(KO_LEN[_r.maxR]||1);
  for(const s of [_r.sides.a,_r.sides.b])s.raw=1+FK.raw*Math.max(0,12-boutsOf(s.f))/12;   // green men don't know how to hold on
  return _r;
}

// AI corner logic — reads the fight like a real trainer would
function aiTactic(fs,side){
  const s=fs.sides[side],o=fs.sides[side==='a'?'b':'a'];
  const next=fs.round+1;
  const myCards=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.a:x.b),0);
  const oppCards=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.b:x.a),0);
  const behind=myCards<oppCards,wellBehind=oppCards-myCards>=3;
  if(next>=10&&wellBehind)return 'ko';                     // need a knockout
  if(s.h<32)return behind&&next>=9?'ko':'box';             // hurt: survive unless desperate
  if(o.h<38||o.kd>s.kd&&o.h<55)return 'ko';               // opponent is there to be taken
  if(next>=9&&!behind&&myCards-oppCards>=2)return 'box';  // protect the lead
  const r=Math.random();
  switch(s.f.styleKey){
    case 'SWARMER': return r<.5?'body':r<.7?'ko':'balanced';
    case 'SLUGGER': return r<.4?'ko':r<.6?'body':'balanced';
    case 'OUTBOXER':return r<.55?'box':'balanced';
    case 'COUNTER': return r<.45?'box':r<.6?'ko':'balanced';
    default:        return r<.3?'box':r<.5?'body':'balanced';
  }
}

function fightRound(fs,tA,tB){
  if(fs.winner||fs.round>=(fs.maxR||12))return null;
  const r=++fs.round;fs.dedR={a:0,b:0};
  const A=fs.sides.a,B=fs.sides.b,fa=fs.fa,fb=fs.fb;
  const T={a:TACTICS[tA]||TACTICS.balanced,b:TACTICS[tB]||TACTICS.balanced};
  A.tactics.push(T.a.id);B.tactics.push(T.b.id);
  tbControl(fs,T);
  const taken={a:0,b:0},kdThisRound={a:0,b:0},l0={a:A.punches.units,b:B.punches.units},nEx=isW(fs.fa.dIdx)?4:5;
  for(const k of ['a','b'])fs.sides[k].vol=punchVolume(fs,fs.sides[k],T[k].id,(PACE[fs.sides[k].pace]||PACE.steady).vol);
  const exchanges=[];
  const snap=()=>({hA:Math.round(Math.max(0,A.h)),hB:Math.round(Math.max(0,B.h)),stA:Math.round(Math.max(0,A.sta)),stB:Math.round(Math.max(0,B.sta))});
  const push=(o)=>exchanges.push(Object.assign(o,snap()));

  function attack(x){
    const y=x==='a'?'b':'a';
    const att=fs.sides[x],def=fs.sides[y],Ta=T[x],Td=T[y];
    tbGas(fs,x,push);
    const af=att.f,df=def.f;
    // Volume and accuracy
    const Pc=PACE[att.pace]||PACE.steady;
    const thrown=Math.max(1,Math.round((3+Math.floor(Math.random()*4)+(af.styleKey==='SWARMER'?1:0))*Pc.vol));
    const accBase=(.24+af.speed/420)*(att.st.sM||1)*Ta.acc*att.accCamp*(1-Math.min(.25,(df.speed-50)/400))*(att.sta/100*.4+.6)*(att.focus||1)*(att.cut&&att.cutSev>=2?.94:1)*(att.swell>=2?.88:1)*(1+(att.stBon||0))*(1-(att.stPen||0))*(fs.rc===x?1.03:1)*(att.gassed?.88:1)*(att.accSk||1)*(def.defSk||1);
    const landed=Math.max(0,Math.min(thrown,Math.round(thrown*accBase*(.7+Math.random()*.6))));
    att.punches.units+=landed;
    // what goes on the stat sheet: the night's real volume, landing more when this exchange went well
    const nT=Math.max(1,Math.round(att.vol/nEx*(.7+Math.random()*.6)));
    const clean=PUNCH_CONNECT*((PUNCH_STYLE[af.styleKey]||[1,1])[1])*(accBase/.37)*(.5+.5*Math.min(2,landed/thrown/accBase));
    const nL=Math.min(nT,Math.round(nT*Math.max(.08,Math.min(.6,clean))));
    att.punches.thrown+=nT;att.punches.landed+=nL;
    const show={thrown:nT,landed:nL,hits:landed};
    // Damage: steady attrition from clean punches...
    const pw=af.power/80*(att.st.pM||1)*att.mm*att.camp*att.morale*(fs.pace||1);
    const guard=Math.max(.05,Math.min(.8,((df.chin+def.chinBonus)/150)*(def.st.cM||1)*(.7+Math.random()*.3)*Td.def*(def.gassed?.9:1)));
    const staF=.6+att.sta/250;
    let n=landed*FK.chip*pw*Ta.dmg*staF*(1-guard)*(.6+Math.random()*.8);
    // ...plus the occasional big shot that can change a fight
    const hurtSwing=att.h<35&&Math.random()<.1;
    // the man landing more finds the big one more often, so speed and skill earn knockdowns too
    const bigChance=landed>0?FK.big*Math.pow(landed/FK.typ,FK.sharp)*Math.pow(af.power/70,2)*(att.st.pM||1)*Ta.kdMult*(Td.bigDef||(Td.id==='box'?.75:1))*(hurtSwing?2:1):0;
    const bigShot=Math.random()<bigChance;
    if(bigShot)n+=FK.bigDmg*pw*(1.2-df.chin/150)*(.6+Math.random()*.8)*staF;
    def.h-=n;taken[y]+=n;
    if(n>8&&Math.random()<.12*(af.power/70))def.swell=(def.swell||0)+.5+Math.random()*.4;
    att.sta-=(2.2+Math.random()*1.8)*Ta.staCost*Pc.sta*(att.endM||1);
    def.sta-=(1+Math.random()*1.2)*Ta.bodyDrain;
    if(Ta.id==='body')def.body+=n*FK.bodyAcc;
    // Knockdown — only off a big shot, more likely the more worn down the fighter is
    const kdChance=bigShot?FK.kd*(1.35-def.h/100)*(1.5-(df.chin+def.chinBonus)/100)*(def.kd>0?(def.kd2M||1):1):0;
    const RL=fs.rules||{kd3:true};
    if(kdChance>0&&kdThisRound[y]<(RL.kd3?3:4)&&Math.random()<kdChance){
      def.kd++;kdThisRound[y]++;
      def.h=Math.max(10,def.h-4);
      const down=`⚡ DOWN GOES ${df.name.toUpperCase()}! ${kdThisRound[y]>1?`Knockdown ${kdThisRound[y]} in the round`:def.kd>1?`Knockdown ${def.kd} in the fight`:'Knockdown'}`;
      const beats=()=>push({by:x,type:'kd',...show,act:`${down} — he beats the count but he's badly shaken!`});
      const stop=(method,why,act)=>{fs.winner=att.f;fs.method=method;fs.stopReason=why;fs.koRnd=r;push({by:x,type:'stop',thrown:0,landed:0,act});return true;};
      if(kdThisRound[y]>=3&&RL.kd3){beats();return stop('TKO','Three knockdowns in a round',`🛑 Three knockdowns in the round — the referee waves it off! ${af.name} wins by TKO!`);}
      if(kdThisRound[y]>=3&&!RL.kd3&&Math.random()<.7){beats();return stop('TKO','Referee stoppage',`🛑 Down for the third time in the round — the referee has seen enough. ${af.name} wins by TKO!`);}   // no rule needed: most referees have seen enough
      if(fs._lastEx&&RL.bell){beats();push({by:x,type:'normal',thrown:0,landed:0,act:`🔔 ${df.name} is up at seven — and the bell goes! Saved by the bell.`});return false;}
      // can he beat the count? Power, chin, how hurt he was and how often he has been down
      const w=isW(fs.fa.dIdx),fin=fs.fin*def.raw;
      const pOut=FK.out*fin*Math.pow(af.power/70,1.6)*Math.max(.35,1.65-(df.chin+def.chinBonus)/110)*(1.5-def.h/100)*(1+.3*(def.kd-1))*(w?FK.wOut:1)*(def.upSk||1);
      if(Math.random()<Math.min(.8,pOut)){
        push({by:x,type:'kd',...show,act:`${down} — he is not getting up from that!`});
        return stop('KO','Counted out',`🛑 ${df.name} can't beat the count — ${af.name} wins by KNOCKOUT!`);
      }
      beats();
      const kdW=1+.35*(def.kd-1)+.5*(kdThisRound[y]-1); // every trip to the canvas makes the referee warier
      if(Math.random()<Math.min(.85,(def.h<30?FK.refHurt:FK.ref)*kdW*fin*(w?FK.wRef:1))*(fs.refQ?fs.refQ[y]:1))return stop('TKO','Referee stoppage',`🛑 ${df.name} rises on unsteady legs — the referee looks into his eyes and has seen enough. STOPPED!`);
      return false;
    }
    // Referee steps in on a fighter taking sustained punishment
    // the standing eight: a badly hurt fighter gets a count on his feet — it scores as a knockdown
    if(RL.s8&&def.h<16&&n>4&&Math.random()<.3){def.kd++;kdThisRound[y]++;def.h=Math.min(100,def.h+6);def.sta=Math.min(def.maxSta,def.sta+4);
      push({by:x,type:'kd',...show,act:`✋ STANDING EIGHT COUNT! The referee steps in and gives ${df.name} a count on his feet.`});
      if(kdThisRound[y]>=3&&RL.kd3){fs.winner=att.f;fs.method='TKO';fs.stopReason='Three knockdowns in a round';fs.koRnd=r;push({by:x,type:'stop',thrown:0,landed:0,act:`🛑 That's three in the round — the three-knockdown rule ends it! ${af.name} wins by TKO!`});return true;}
      return false;}
    if(def.h<FK.wave&&(bigShot||n>7)&&Math.random()<FK.waveP*fs.fin*def.raw*(isW(fs.fa.dIdx)?FK.wRef:1)*(fs.refQ?fs.refQ[y]:1)){fs.winner=att.f;fs.method='TKO';fs.stopReason='Referee stoppage';fs.koRnd=r;
      push({by:x,type:'stop',...show,act:`🛑 ${df.name} is defenceless on the ropes — the referee jumps in and WAVES IT OFF!`});return true;}
    // Cut
    if(r>=3&&!def.cut&&af.power>=68&&(bigShot||n>7)&&Math.random()<.06*(def.cutM||1)){
      def.cut=true;def.cutSev=1;
      push({by:x,type:'cut',thrown:0,landed:0,act:`🩸 ${df.name} is cut! Blood running from above the eye — the cut man will be busy.`});
    }
    if(def.h<=0){
      def.h=0;fs.winner=att.f;fs.method='KO';fs.stopReason='Knockout';fs.koRnd=r;
      push({by:x,type:'kd',...show,act:`💥 ${df.name.toUpperCase()} IS FLAT ON THE CANVAS! The referee doesn't even count — it's OVER!`});return true;
    }
    if(hurtSwing){push({by:x,type:'swing',...show,act:`💥 MOMENTUM SWING! ${af.name} is hurt but fires back — a desperate shot snaps ${df.name}'s head back!`});return false;}
    const comm=x==='a'?getRichCommentary(fa,fb,A.h,B.h,taken.a,taken.b,r,exchanges.length>>1):getRichCommentary(fb,fa,B.h,A.h,taken.b,taken.a,r,exchanges.length>>1);
    push({by:x,type:'normal',...show,act:crowdLine(fs,x,comm)});
    return false;
  }

  for(let ex=0;ex<nEx;ex++){
    fs._lastEx=ex===nEx-1;
    // Whoever has the faster hands tends to lead the exchange
    const first=fs.rc&&Math.random()<.35?fs.rc:(fa.speed+Math.random()*30)>=(fb.speed+Math.random()*30)?'a':'b';   // the man in control leads more often
    if(attack(first))break;
    if(attack(first==='a'?'b':'a'))break;
    A.sta=Math.max(8,A.sta+1);B.sta=Math.max(8,B.sta+1);
  }
  foulRound(fs,r,T,push);

  if(!fs.winner){
    // Between rounds: cuts worsen, doctor may stop it
    for(const k of ['a','b']){
      const s=fs.sides[k],o=fs.sides[k==='a'?'b':'a'];
      if(!s.cut)continue;
      s.cutSev+=cutGrow(s);
      if(s.cutSev>=3&&r<(fs.maxR||12)&&Math.random()<cutDoc(s)*(fs.docQ||1)){
        cutStopResult(fs,k,r,push);
        break;
      }
    }
    cutmanWork(fs,r,push);
  }

  // Score the round (only completed rounds go to the cards)
  if(!fs.winner||fs.stopReason.startsWith('Cut')){
    const net=kdThisRound.b-kdThisRound.a;
    for(let j=0;j<3;j++){
      let sa=10,sb=10;
      if(net>0)sb=9-net;        // B was dropped more: 10-8 (or worse)
      else if(net<0)sa=9+net;   // A was dropped more
      else{
        const Jd=fs.judges&&fs.judges[j],jl=Jd?Jd.lean:(fs.lean||0)*.15;
        const bias=(taken.b-taken.a)*(Jd?Jd.wd:1)+(Jd?((A.punches.units-l0.a)-(B.punches.units-l0.b))*Jd.wl:0)+jl+(Math.random()-.5)*FK.judgeNoise*(Jd?Jd.noise:1)*(1+(taken.a+taken.b)/30)+(A.cut?-.4:0)+(B.cut?.4:0)+(fs.rc==='a'?.1:fs.rc==='b'?-.1:0)+(A.judgeSk||0)-(B.judgeSk||0);
        const pA=1/(1+Math.exp(-(bias*1.8+(fs.ctrl||0)*1.6+jl*1.5+((fa.starPower||0)-(fb.starPower||0))/120)));if(Math.random()<pA)sb=9;else sa=9;
      }
      fs.jR[j].push({a:Math.max(5,Math.max(7,sa)-(fs.dedR.a||0)),b:Math.max(5,Math.max(7,sb)-(fs.dedR.b||0))});
    }
  }

  cornerRetire(fs,push,r);
  // Corner recovery between rounds
  if(!fs.winner){
    for(const k of ['a','b']){
      const s=fs.sides[k];
      const Pc=PACE[s.pace]||PACE.steady,Tl=TACTICS[s.tactics[s.tactics.length-1]];
      s.h=Math.min(100,s.h+FK.rec+s.f.chin/40+(s.trRec||0)*.5+((Tl&&Tl.heal)||0)+(s.hSk||0));
      s.sta=Math.min(s.maxSta,s.sta+Math.max(3,FK.staRec-s.body*.12)+(s.homeEdge||0)*.5+(s.trRec||0)+Pc.rec+(s.staSk||0));
    }
  }

  const last=fs.jR[0][fs.jR[0].length-1];
  const ev={
    round:r,...snap(),dA:taken.a,dB:taken.b,exchanges,
    act:exchanges[exchanges.length-1]?.act||'Bell!',
    cA:fs.jR[0].reduce((s,x)=>s+x.a,0),cB:fs.jR[0].reduce((s,x)=>s+x.b,0),
    judgeA:last?.a,judgeB:last?.b,
    knockdown:kdThisRound.a||kdThisRound.b?kdThisRound:null,
    cutA:A.cut,cutB:B.cut,kdA:A.kd,kdB:B.kd,tacticA:T.a.id,tacticB:T.b.id,ctrl:fs.rc,ded:fs.dedR.a||fs.dedR.b?{...fs.dedR}:null,
  };
  fs.evts.push(ev);
  return ev;
}

function finalizeFight(fs){
  const fa=fs.fa,fb=fs.fb,A=fs.sides.a,B=fs.sides.b;
  const judges=fs.jR.map((jr,i)=>({name:fs.judges&&fs.judges[i]?fs.judges[i].name:['JUDGE A','JUDGE B','JUDGE C'][i],rounds:jr,tA:jr.reduce((s,x)=>s+x.a,0),tB:jr.reduce((s,x)=>s+x.b,0)}));
  let winner=fs.tech?null:fs.winner,method=fs.method,draw=!!fs.nc;
  if(!winner){
    const votes=judges.map(j=>j.tA>j.tB?'a':j.tB>j.tA?'b':'d');
    const va=votes.filter(v=>v==='a').length,vb=votes.filter(v=>v==='b').length;
    const vd=3-va-vb;
    // A fighter needs at least two judges, and more than his opponent, to win. Anything else is a draw.
    if((va>vb&&va>=2)||(vb>va&&vb>=2)){
      const w=va>vb?'a':'b';winner=w==='a'?fa:fb;
      const wv=w==='a'?va:vb,lv=w==='a'?vb:va;
      method=wv===3?'Unanimous Decision':lv>=1?'Split Decision':'Majority Decision';
    } else {
      draw=true;winner=fa;method=vd===3?'Unanimous Draw':vd===2?'Majority Draw':'Split Draw';
    }
    if(fs.tech)method=draw?'Technical Draw':method.replace('Decision','Technical Decision');
  }
  return{winner,loser:winner===fa?fb:fa,draw,nc:!!fs.nc,tech:!!fs.tech,dqSide:fs.dqSide||null,deductions:fs.fouls?{a:fs.fouls.a.ded,b:fs.fouls.b.ded}:null,method,evts:fs.evts,judges,koRnd:fs.koRnd,fa,fb,ctrlR:fs.ctrlR,
    punchesA:A.punches,punchesB:B.punches,kdA:A.kd,kdB:B.kd,cutA:A.cut,cutB:B.cut,stopReason:fs.stopReason,
    tacticsA:A.tactics,tacticsB:B.tactics,loc:fs.loc,lean:fs.lean,ref:fs.ref?fs.ref.name:null};
}

// Auto-sim for AI fights and anything not watched live
function simulate(fa,fb,fight){
  const fs=createFight(fa,fb,fight);
  while(!fs.winner&&fs.round<(fs.maxR||12))fightRound(fs,planTactic(fs,'a'),planTactic(fs,'b'));
  return finalizeFight(fs);
}

// ═══════════════════════════════════════════════
// RICH COMMENTARY ENGINE
// ═══════════════════════════════════════════════
const COMMENTARY={
  OPENING:[
    (a,b)=>`The referee calls them to the centre. Both fighters touch gloves — we're underway.`,
    (a,b)=>`${a.name} is first to move, pawing out the jab to find the range.`,
    (a,b)=>`Cautious opening. ${b.name} circling, ${a.name} behind a high guard.`,
    (a,b)=>`Both men studying each other. The crowd is expectant.`,
  ],
  DOMINANT_A:[
    (a,b)=>`${a.name} is taking over completely. ${b.name} has no answer right now.`,
    (a,b)=>`Tremendous work from ${a.name} — landing at will.`,
    (a,b)=>`This is a masterclass from ${a.name}. ${b.name} is being schooled.`,
    (a,b)=>`${a.name} has found his rhythm and ${b.name} knows it.`,
  ],
  DOMINANT_B:[
    (a,b)=>`${b.name} has completely turned this fight around. ${a.name} is retreating.`,
    (a,b)=>`Huge swing round for ${b.name} — much the cleaner work.`,
    (a,b)=>`${b.name} takes over. This is exactly the fight his corner planned.`,
  ],
  HURT_A:[
    (a,b)=>`${a.name} is hurt! He grabs hold and tries to weather the storm!`,
    (a,b)=>`${a.name} legs have gone — holding on for dear life!`,
    (a,b)=>`The referee is watching very closely. ${a.name} needs to survive this round.`,
    (a,b)=>`${b.name} smells blood! Pouring it on as ${a.name} tries to clinch!`,
  ],
  HURT_B:[
    (a,b)=>`${b.name} is badly hurt! ${a.name} senses the finish and opens up!`,
    (a,b)=>`${b.name} is on instinct alone — just trying to survive.`,
    (a,b)=>`${a.name} going for the stoppage! This could be all over!`,
    (a,b)=>`${b.name} grabs the ropes — the referee warns him!`,
  ],
  CLINCH:[
    (a,b)=>`They tie each other up — referee forces the break.`,
    (a,b)=>`${a.name} smothers the attack, clutching on the inside.`,
    (a,b)=>`Messy wrestling in close — referee steps in.`,
  ],
  BODY:[
    (a,b)=>`${a.name} drops downstairs! A left hook to the body that makes ${b.name} wince.`,
    (a,b)=>`Beautiful body work from ${a.name} — planting seeds for later rounds.`,
    (a,b)=>`${a.name} targeting the ribs. That will slow ${b.name} down in the championship rounds.`,
  ],
  CLEAN:[
    (a,b)=>`Crisp right hand from ${a.name} — ${b.name} felt that one!`,
    (a,b)=>`${a.name} catches ${b.name} clean on the way in. Beautiful timing.`,
    (a,b)=>`Textbook combination from ${a.name} — jab, cross, hook. By the book.`,
    (a,b)=>`${a.name} lands the cleaner shots and takes the round on most scorecards.`,
  ],
  MISS:[
    (a,b)=>`${b.name} slips the jab beautifully — ${a.name} misses by a mile.`,
    (a,b)=>`${a.name} reaches for an overhand right, ${b.name} rolls under it perfectly.`,
    (a,b)=>`Wild swing from ${a.name} — ${b.name} made him miss and countered sharply.`,
  ],
  LATE_ROUND:[
    (a,b)=>`Ten seconds left in the round — both men throwing. The crowd on their feet!`,
    (a,b)=>`${a.name} trying to land something big before the bell. ${b.name} survives!`,
    (a,b)=>`Bell! Both men return to their corners. What a round of professional boxing.`,
  ],
  SWARMER_ATK:[
    (a,b)=>`${a.name} bulldozes forward, landing hooks to the body and head in flurries!`,
    (a,b)=>`${a.name} is relentless — pinning ${b.name} against the ropes and working hard.`,
    (a,b)=>`The pressure from ${a.name} is suffocating. ${b.name} cannot get set.`,
  ],
  SLUGGER_ATK:[
    (a,b)=>`${a.name} loads up — a thunderous right hand that shakes ${b.name} to his boots!`,
    (a,b)=>`One-punch power from ${a.name}. He does not need combinations — just one shot.`,
    (a,b)=>`${a.name} is walking ${b.name} down, stalking, looking for the big left hook.`,
  ],
  OUTBOXER_ATK:[
    (a,b)=>`${a.name} is using the ring beautifully — in and out, never there when ${b.name} swings.`,
    (a,b)=>`Jab, jab, right hand — ${a.name} is doing this by the numbers. A boxing masterclass.`,
    (a,b)=>`${a.name} makes ${b.name} miss and makes him pay. Punch perfect.`,
  ],
  COUNTER_ATK:[
    (a,b)=>`${b.name} commits to the attack and walks into a counter right from ${a.name}!`,
    (a,b)=>`${a.name} is setting the perfect trap — letting ${b.name} come and firing back.`,
    (a,b)=>`Dangerous counters from ${a.name}. ${b.name} is now afraid to throw.`,
  ],
  BOXER_P_ATK:[
    (a,b)=>`${a.name} sets it up with the jab then steps in with a powerful right hand!`,
    (a,b)=>`${a.name} is boxing on the outside and brawling on the inside — a complete fighter.`,
    (a,b)=>`Versatility from ${a.name} — switching between styles to keep ${b.name} guessing.`,
  ],
};
function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
function getRichCommentary(fa,fb,hA,hB,dA,dB,round,exchange){
  if(exchange===0&&round===1)return pick(COMMENTARY.OPENING)(fa,fb);
  if(hA<18)return pick(COMMENTARY.HURT_A)(fa,fb);
  if(hB<18)return pick(COMMENTARY.HURT_B)(fa,fb);
  if(hA<38)return Math.random()<.5?pick(COMMENTARY.HURT_A)(fa,fb):pick(COMMENTARY.CLINCH)(fa,fb);
  if(hB<38)return Math.random()<.5?pick(COMMENTARY.HURT_B)(fa,fb):pick(COMMENTARY.CLINCH)(fa,fb);
  if(dB>dA*2.2)return pick(COMMENTARY.DOMINANT_A)(fa,fb);
  if(dA>dB*2.2)return pick(COMMENTARY.DOMINANT_B)(fa,fb);
  if(exchange===4)return pick(COMMENTARY.LATE_ROUND)(fa,fb);
  if(COMMENTARY.EARLY&&Math.random()<.12){const P=round<=3?COMMENTARY.EARLY:round>=10?COMMENTARY.CHAMP_ROUNDS:COMMENTARY.MIDDLE;return pick(P)(fa,fb,round);}
  const stylePools={SWARMER:COMMENTARY.SWARMER_ATK,SLUGGER:COMMENTARY.SLUGGER_ATK,OUTBOXER:COMMENTARY.OUTBOXER_ATK,COUNTER:COMMENTARY.COUNTER_ATK,BOXER_P:COMMENTARY.BOXER_P_ATK};
  if(Math.random()<.4&&stylePools[fa.styleKey])return pick(stylePools[fa.styleKey])(fa,fb);
  const pool=[...COMMENTARY.CLEAN,...COMMENTARY.MISS,...COMMENTARY.BODY,...COMMENTARY.CLINCH];
  return pick(pool)(fa,fb);
}

