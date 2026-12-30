// Boxer mode: create a fighter, live his career, fight round by round with pace & clinch, retire
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,store){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};w.URL.createObjectURL=()=>'blob:x';
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      Object.entries(store||{}).forEach(([k,v])=>w.localStorage.setItem(k,v));
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
const MODALS=['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','set-bg','bid-bg'];
async function adv(d,E){
  E('advWeek()');await sleep(12);
  for(let g=0;g<6&&d.getElementById('fn-bg').classList.contains('on');g++){
    const b=d.querySelector('#fn-body [data-fns]')||d.getElementById('fn-done');if(b)b.click();await sleep(5);
  }
  if(d.getElementById('fn-bg').classList.contains('on')){d.getElementById('fn-bg').classList.remove('on');E('advWeek()');await sleep(12);}
  MODALS.forEach(id=>d.getElementById(id)?.classList.remove('on'));
}
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  w.localStorage.setItem('shq_guide','1');
  await waitFor(()=>d.querySelector('[data-mode="boxer"]'),8000,'setup');

  console.log('Creating a fighter');
  d.querySelector('[data-mode="boxer"]').click();
  d.querySelector('[data-bxstart="pro"]').click();
  ok(d.getElementById('su-boxer').style.display===''&&d.getElementById('su-stable').style.display==='none','Boxer mode swaps the gym fields for character creation');
  d.getElementById('bx-name').value='Danny Bevan';
  d.getElementById('bx-nat').value='UK';d.getElementById('bx-div').value='6';d.getElementById('bx-style').value='COUNTER';d.getElementById('bx-stance').value='S';
  // take all the points out of chin, then try to start with points unspent
  for(let i=0;i<4;i++)d.querySelector('[data-bx="chin:-5"]').click();
  ok(d.getElementById('bx-left').textContent==='15','Points can be taken back (15 unspent)');
  d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();await sleep(30);
  ok(!E('gameReady'),'Can\'t start with points left to spend');
  for(let i=0;i<3;i++)d.querySelector('[data-bx="speed:-5"]').click();
  for(let i=0;i<6;i++)d.querySelector('[data-bx="power:5"]').click();
  ok(d.getElementById('bx-v-power').textContent==='75'&&d.getElementById('bx-left').textContent==='12','Points cap each attribute at 75');
  for(let i=0;i<3;i++)d.querySelector('[data-bx="speed:5"]').click();
  ok(d.getElementById('bx-left').textContent==='0','All 45 points spent');
  d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  const me=JSON.parse(E('JSON.stringify((f=>({n:f.name,nat:f.nat.code,d:f.dIdx,st:f.styleKey,sta:f.stance,age:f.age,w:f.wins,l:f.losses,p:f.power,s:f.speed,c:f.chin,boxer:f.boxer,cut:cutOf(f)}))(S.myF[0]))'));
  console.log('   ',JSON.stringify(me));
  ok(E('S.mode')==='boxer'&&E('S.myF.length')===1,'One fighter: you');
  ok(me.n==='Danny Bevan'&&me.nat==='UK'&&me.d===6&&me.st==='COUNTER'&&me.sta==='S'&&me.age===20&&me.w===0&&me.l===0,'Name, country, division, style, stance as chosen; 20 years old, 0-0');
  ok(me.p===75&&me.s===54&&me.c>=42&&me.c<=46,'Ability as allocated (power 75, speed 54, chin 42 + trait)');
  ok(me.cut===.75,'You keep 75% of purses');
  ok(E('(f=>{const age=f.age;f.age=bodyClock(f);f.trainPts=500;for(let i=0;i<300;i++)["power","speed","chin"].forEach(k=>spendTP(f,k));const r=f.rating<=potOf(f)&&f.rating>=potOf(f)-1;f.age=age;f.power=75;f.speed=54;f.chin=Math.min(f.chin,46);f.rating=Math.round((f.power+f.speed+f.chin)/3);f.trainPts=0;return r;})(S.myF[0])'),'At his peak age, training stops at your potential ('+E('potOf(S.myF[0])')+')');
  ok(E('S.cash')===9000&&E('S.baseOH')===0,'Start with $9,000 savings and no gym rent');
  ok(E('[...document.querySelectorAll(".tab")].filter(t=>["market","tv","academy"].includes(t.dataset.tab)).every(t=>t.style.display==="none")'),'Contracts, TV and Academy tabs hidden');
  ok(!/Academy/.test(d.getElementById('nav-groups').textContent),'No Academy section in the nav');
  ok(d.getElementById('scout-btn').style.display==='none'&&d.getElementById('promote-btn').style.display==='none','No scouting or promoting');
  ok(/YOUR BOXER/.test(d.querySelector('.left .ptitle').textContent),'Left panel says YOUR BOXER');
  ok(!E('goalList().some(g=>["3f","7f","acad","tvdeal","bid"].includes(g.id))')&&E('goalList().length')<E('GOALS.length'),'Gym goals left out ('+E('goalList().length')+' of '+E('GOALS.length')+')');
  ok(E('legacyRows().some(r=>/Peak rating/.test(r.l))')&&E('legacyTier(0).name')==='Club Fighter','Boxer legacy rows and tiers');
  ok(E('getTargets().label')==='Win your first fights','Boxer season targets');

  console.log('Money');
  E(`(()=>{const f=S.myF[0],o=S.rankings[f.dIdx].find(x=>!x.myFighter);
    const fight={fa:f,fb:o,purse:20000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,beltStake:[]};
    const r=w=>({winner:w?f:o,loser:w?o:f,draw:false,nc:false,method:'Unanimous Decision',evts:[],judges:[],fa:f,fb:o});
    window.__win=settleFight(fight,r(true));delete fight._settle;window.__loss=settleFight(fight,r(false));})()`);
  ok(E('__win.total')===15000&&E('__win.lines.length')===1,'A win: $20,000 purse → you take home $15,000');
  ok(E('__loss.total')===13000,'A loss: $15,000 less $2,000 medical');
  ok(E('!__win.lines.some(l=>/TV|Gate|Commission/.test(l.l))'),'No promoter money (TV rights, gate) for a fighter');
  ok(E('OH()')===E('Math.round((staffCost()+lifeSpend(lifeOf(S.myF[0])))*DIFF().oh)'),'Weekly costs: your team plus your lifestyle');
  ok(E('memberIncome()')===0,'No gym membership income');
  E(`(()=>{const f=meF();f.starPower=90;for(let i=0;i<60;i++)lifeTick();})()`);
  ok(E('meF().life.style')==='modest'&&E('meF().life.ent')===0,'Fame doesn\'t change your lifestyle for you');
  E('showProfile(meF())');d.querySelector('[data-lstyle="lavish"]').click();
  ok(E('meF().life.style')==='lavish'&&E('OH()')>=E('4000*DIFF().oh'),'You choose your lifestyle — lavish costs $4,000 a week');
  E(`(()=>{const f=meF();f.starPower=10;lifeTick();})()`);ok(E('meF().starPower')>10,'Living large builds star power');
  d.querySelector('[data-lstyle="modest"]').click();d.getElementById('prof-bg').classList.remove('on');

  console.log('Fight night, round by round');
  E(`(()=>{const f=S.myF[0];f.coolUntil=0;const o=S.rankings[f.dIdx].filter(x=>!x.myFighter&&!x.bookedOnCard).slice(-1)[0];f.bookedOnCard=o.bookedOnCard=true;
    S.card.unshift({fa:f,fb:o,purse:8000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,campWeeks:4});setTab('card');})()`);
  const watch=[...d.querySelectorAll('[data-fi]')].find(b=>!b.disabled);watch.click();
  await waitFor(()=>d.getElementById('pf-go'),3000,'prefight');E('window.__big=FK.big;FK.big=0');   // no big shots, so it can't be over before there's a corner to call from
  d.getElementById('pf-go').click();
  await waitFor(()=>d.getElementById('corner-next-btn'),5000,'game plan');
  ok(d.querySelectorAll('.corner-btn').length===5&&!!d.querySelector('.corner-btn[data-corner="clinch"]'),'Five corner calls, including CLINCH & SURVIVE');
  ok(d.querySelectorAll('.pace-btn').length===3,'Pace: conserve / steady / empty the tank');
  d.querySelector('.pace-btn[data-pace="all"]').click();
  ok(/EMPTY THE TANK/.test(d.getElementById('corner-next-btn').textContent),'Bell button shows the plan and the pace');
  const plan=['ko','clinch','box','body','balanced'],pace=['all','easy','steady'];let calls=0;
  while(true){
    await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'round end');
    if(d.getElementById('h-close').style.display==='block')break;
    if(calls>0){d.querySelector(`.corner-btn[data-corner="${plan[calls%5]}"]`).click();d.querySelector(`.pace-btn[data-pace="${pace[calls%3]}"]`).click();}
    d.getElementById('corner-next-btn').click();calls++;
  }
  console.log('   ',d.getElementById('h-result').textContent.trim().slice(0,80),'· rounds called:',calls);
  ok(calls>=1&&/CLINCH|EMPTY|GO FOR KO/.test(d.getElementById('hlog').textContent+d.getElementById('analytics-wrap')?.textContent),'Fight played out with your calls');
  E('FK.big=window.__big');
  d.getElementById('h-close').click();await sleep(60);
  ok(E('S.totalFights')===1&&E('S.myF[0].wins+S.myF[0].losses+(S.myF[0].draws||0)')===1,'Result recorded on your record');

  console.log('Pace and clinch in the engine');
  const eng=JSON.parse(E(`(()=>{const mk=()=>{const f=newF({dIdx:6});Object.assign(f,{power:70,speed:70,chin:70,rating:70,styleKey:'BOXER_P',sk:{},stance:'O',morale:70,starPower:0,trait:{id:'x',name:'',desc:'',cls:''}});return f;};
    const run=(pace,tac,n)=>{let thrown=0,sta=0,dmg=0,kos=0;for(let i=0;i<n;i++){const A=mk(),B=mk(),fs=createFight(A,B,null);fs.sides.a.pace=pace;fightRound(fs,tac,'ko');
      thrown+=fs.sides.a.punches.thrown;sta+=fs.sides.a.sta;dmg+=100-fs.sides.a.h;}return{thrown:thrown/n,sta:sta/n,dmg:dmg/n};};
    return JSON.stringify({all:run('all','balanced',400),easy:run('easy','balanced',400),steady:run('steady','balanced',400),clinch:run('steady','clinch',400)});})()`));
  console.log('    punches/rd: easy',eng.easy.thrown.toFixed(1),'steady',eng.steady.thrown.toFixed(1),'all',eng.all.thrown.toFixed(1),'· damage taken: balanced',eng.steady.dmg.toFixed(1),'clinch',eng.clinch.dmg.toFixed(1));
  ok(eng.all.thrown>eng.steady.thrown*1.15&&eng.easy.thrown<eng.steady.thrown*.85,'Pace changes how many punches you throw');
  ok(eng.all.sta<eng.steady.sta&&eng.easy.sta>eng.steady.sta,'Empty the tank burns stamina; conserve saves it');
  ok(eng.clinch.dmg<eng.steady.dmg*.95,'Clinching cuts the damage you take');
  ok(E('aiTactic.toString().indexOf("clinch")<0'),'Opponents never clinch (it\'s your survival tool)');

  console.log('A career');
  let fights=E('S.totalFights');
  for(let i=0;i<40;i++){
    E(`(()=>{const o=S.offers.find(x=>x.eligible&&!x.counter);if(o&&!S.card.some(c=>c.isMine))acceptOffer(o,true);})()`);
    await adv(d,E);
  }
  console.log('    after 40 weeks:',E('recTxt(S.myF[0])'),'· rank #'+E('S.myF[0].rank'),'· cash',E('money(S.cash)'),'· fights',E('S.totalFights'));
  ok(E('S.totalFights')>fights,'Took and fought offers through the weeks');
  ok(!E('S.finLog.some(x=>/Gym memberships|TV rights|Wk\\d+ overhead/.test(x.msg)&&x.amt>0)'),'No gym income in the ledger');
  ok(E('S.myF.length')===1&&E('S.myF[0].contract.fightsRemaining')>900,'Still one fighter, never a contract to lose');
  ok(E('!buildInbox().some(i=>/BIDDING WAR|TV DEAL|CONTRACT/.test(i.title))'),'Inbox has no gym business');

  // save and reload keeps the mode
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('isBoxer()')&&E('meF().name')==='Danny Bevan'&&d.getElementById('scout-btn').style.display==='none','Reload: still Boxer mode');

  console.log('Retirement');
  E('showProfile(meF())');
  const rb=[...d.querySelectorAll('#prof-acts button')].find(b=>/RETIRE/.test(b.textContent));
  ok(!!rb&&![...d.querySelectorAll('#prof-acts button')].some(b=>/NEGOTIATE|RELEASE/.test(b.textContent)),'Profile: retire, no contract buttons');
  rb.click();await sleep(60);
  ok(E('S.career.ended')&&E('S.career.status')==='retired','Retiring ends the career');
  ok(d.getElementById('cs-bg').classList.contains('on')&&/as a pro/.test(d.getElementById('cs-body').textContent)&&!d.getElementById('cs-cont'),'Career summary: your pro record, no "keep playing"');
  ok(E('S.boxerSnap&&S.boxerSnap.name')==='Danny Bevan','Your record is kept after retirement');

  console.log('Stable mode untouched');
  dom.window.close();dom=makeDom(html,{shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'stable');
  ok(!E('isBoxer()')&&E('S.myF.length')===3&&E('S.baseOH')===1000&&d.getElementById('scout-btn').style.display!=='none','Default new game is Stable mode, as before');
  ok(E('goalList().length')===E('GOALS.filter(g=>!g.mode||g.mode==="stable").length')&&E('legacyTier(0).name')==='Journeyman Promoter','Stable goals and tiers unchanged');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
