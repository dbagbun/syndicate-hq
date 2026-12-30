// ═══════════════════════════════════════════════
// RATINGS CARD & CONTROL OF THE ROUND — in the spirit of the classic
// stats-driven boxing sims: every fighter gets a card of ratings derived from
// what he already is (Control, Aggressiveness, Accuracy, Power, Defence,
// Knockdown resistance, Recovery, Cut resistance, Endurance); each round one
// man controls the action; and a fighter who runs out of gas fights worse.
// The engine effects are centred on the average fighter, so the world's
// balance stays where it was.
// ═══════════════════════════════════════════════
const TB_STYLE={SWARMER:{cf:-1,ag:9,def:-1},SLUGGER:{cf:-2,ag:8,def:-2},BOXER_P:{cf:1,ag:6,def:0},COUNTER:{cf:1,ag:4,def:2},OUTBOXER:{cf:2,ag:3,def:2}};
const TB_LABELS=[['CF','Control','Who dictates the pace and the range'],['AG','Aggressiveness','Who gets first chance to take the round'],['PA','Accuracy','Clean punches landed (base %)'],['HP','Power','How much each punch hurts'],
  ['DF','Defence','Making him miss'],['KD','Chin','Staying up when he gets caught'],['KR','Recovery','After he has already been down'],['CT','Cut resistance','Skin and scar tissue'],['EN','Endurance','How long his gas tank lasts']];
const tbCl=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)));
// what power, speed, chin, style and age give him, before anything he has learned
function tbBase(f){
  const st=TB_STYLE[f.styleKey||'BOXER_P']||TB_STYLE.BOXER_P,sty=STYLES[f.styleKey||'BOXER_P']||{},sc=f.scars||{},age=f.age||26,wear=f.wear||0;
  return {
    CF:((f.speed||60)*.5+(f.rating||60)*.5-35)/4+st.cf+Math.min(2,(f.wins||0)/15),
    AG:st.ag+(f.trait&&f.trait.id==='hothead'?1:0),
    PA:(.24+(f.speed||60)/420)*(sty.sM||1)*100,
    HP:(f.power||60)/10*(sty.pM||1),
    DF:((f.speed||60)-30)/7+st.def,
    KD:(f.chin||60)/10,
    KR:(f.chin||60)/10-(age>=32?(age-31)*.4:0)-wear/25-(sc.conc||0)*.7,
    CT:7-(sc.cut||0)*1.5-(age>=33?1:0)+(f.styleKey==='OUTBOXER'||f.styleKey==='COUNTER'?1:-0)-(f.styleKey==='SWARMER'?1:0),
    EN:6+((sty.stM||1)-1)*20+(age<=24?1:age>=33?-1:0)+(f.campFocus==='conditioning'?1:0)-wear/30,
  };
}
// with his ring skills added (they count in points out of 20; most scales here are out of 10)
function tbRaw(f){
  const R=tbBase(f),k=skOf(f);
  R.CF+=(k.ctl||0)*.75;R.AG+=(k.agg||0)/2;R.PA*=1+(k.acc||0)*.018;R.DF+=(k.def||0)/2;R.KR+=(k.rec||0)/2;R.CT+=(k.cut||0)/2;R.EN+=(k.end||0)/2;
  return R;
}
const TB_RANGE={CF:[1,15],PA:[1,90]};
function tbRatings(f){
  const R=tbRaw(f);
  Object.keys(R).forEach(k=>{const [a,b]=TB_RANGE[k]||[1,10];R[k]=tbCl(R[k],a,b);});
  return R;
}
// fight setup (outermost link of createFight): the card turns into small engine multipliers
function tbInit(fs){
  ['a','b'].forEach(k=>{const s=fs.sides[k],R=tbRatings(s.f),sk=skOf(s.f);s.tb=R;
    s.endM=1+(5-R.EN)*.02;         // stamina cost per punch (the world's average fighter is about EN 5, KR 5.2, CT 7)
    s.kd2M=1+(5.2-R.KR)*.06;       // knockdown chance once he has been down
    s.cutM=1+(7-R.CT)*.08;         // chance of being cut
    s.accSk=1+(sk.acc||0)*.018;    // his own punches landing
    s.defSk=1-(sk.def||0)*.015;    // the other man's punches landing on him
    s.judgeSk=(sk.ctl||0)*.04;     // judges credit ring generalship
    s.staSk=(sk.end||0)*.7;        // what he gets back on the stool
    s.hSk=(sk.rec||0)*.35;
    s.upSk=1-(sk.rec||0)*.05;      // beating the count
  });
  fs.ctrlR={a:0,b:0};fs.rules=eraRules();return fs;
}
// who controls this round: the more aggressive man gets the first chance, control decides it
function tbControl(fs,T){
  const tAdj={box:1.5,ko:-1.5,body:0,balanced:0,clinch:.5};
  const sc=k=>{const s=fs.sides[k],o=fs.sides[k==='a'?'b':'a'];if(!s.tb)return 0;
    return s.tb.CF+(tAdj[T[k].id]||0)+(s.sta-60)/20+(s.h-70)/25+(s.tb.AG-(o.tb?o.tb.AG:5))*.15+(s.gassed?-2:0)+tbGauss()*2.5;};
  const a=sc('a'),b=sc('b'),rc=a>=b?'a':'b';
  fs.rc=rc;if(fs.ctrlR)fs.ctrlR[rc]++;return rc;
}
function tbGauss(){let u=0;for(let i=0;i<4;i++)u+=Math.random();return (u-2)/.577;}
// the gas tank: under 25 stamina he's running on empty (worse accuracy and defence) until he gets back over 35
function tbGas(fs,x,push){
  const s=fs.sides[x];
  if(!s.gassed&&s.sta<25){s.gassed=true;s.gasN=(s.gasN||0)+1;
    if(s.gasN===1&&push)push({by:x,type:'normal',thrown:0,landed:0,act:`😮‍💨 ${s.f.name} is running on empty — the punches have lost their snap and his hands are dropping.`});}
  else if(s.gassed&&s.sta>35)s.gassed=false;
}
// the profile's ratings card
const PF_GROUPS=[['Attack',[['HP','Power'],['HS','Hand speed'],['PA','Accuracy'],['AG','Aggressiveness']]],
  ['Defence',[['DF','Defence'],['KD','Chin'],['KR','Recovery'],['CT','Cut resistance']]],
  ['Ring',[['CF','Control'],['EN','Endurance']]]];
// an attribute as far as you know it (i is its place in its group, so every screen shows the same range)
const pfRange=(f,k,i,v)=>scRange(f,v,10+i+k.charCodeAt(0),fogOf(f),1,20);
function tbCardHTML(f){
  const D=pfDivision(f),R=tbRatings(f),tip=Object.fromEntries(TB_LABELS.map(([k,,d])=>[k,d]));
  tip.HS='How fast his hands are';tip.PA+=` (${R.PA}% of punches)`;
  const w=fogOf(f);
  return `<div class="tb-card"><div class="tb-h">📇 Ratings card <span>out of 20 · the mark is the division average</span></div><div class="tb-grid">${PF_GROUPS.map(([g,list])=>`<div class="tb-grp"><div class="tb-g">${g}</div>${list.map(([k,l],i)=>{const x=D[k],[a,b]=pfRange(f,k,i,x.v),mid=(a+b)/2,cls=mid>=14?'hi':mid>=9?'mid':'lo';
    return `<div class="tb-r" title="${w?tip[k].replace(/ \(\d+% of punches\)/,''):tip[k]}"><span class="tb-l">${l}</span><div class="tb-bar"><i style="width:${a*5}%" class="${cls}"></i>${b>a?`<i class="maybe ${cls}" style="left:${a*5}%;width:${(b-a)*5}%"></i>`:''}<em style="left:${Math.round(x.avg*5)}%"></em></div><b class="${cls}">${scTxt([a,b])}</b></div>`;}).join('')}</div>`).join('')}</div></div>`;
}
const tbCtrlTxt=res=>{const c=res&&res.ctrlR;if(!c||!(c.a+c.b))return '';return `${c.a}-${c.b}`;};
GUIDE.splice(8,0,['📇 Ratings & control of the round',`Every fighter has a <b>ratings card</b> on his profile, starting from his power, speed, chin, style, age and history and shaped by his <b>ring skills</b> (coach accuracy, defence, control, endurance and recovery on his Training tab; cut resistance and temperament are natural): Control (CF), Aggressiveness, Accuracy, Power, Defence, Chin, <b>Recovery</b> (how well he holds up once he's been down), Cut resistance and Endurance. Each round one fighter <b>controls the action</b> — the more aggressive man gets the first chance, control usually decides it, and boxing smart helps while going for the KO gives it away. The man in control leads more exchanges, lands a little more and catches the judges' eye. Fighters who run their stamina below 25 are <b>running on empty</b>: worse accuracy and defence until they recover.`]);
