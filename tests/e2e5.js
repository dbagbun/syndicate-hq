// Academy & prospects build tests
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const oldHtml=fs.readFileSync(process.argv[3],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,seed){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,4).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');E('window.campRisk=()=>0');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,300000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);};
  const stage=()=>d.getElementById('stage').textContent;

  console.log('1. The academy');
  E(`activeTab='academy';renderAll();`);
  ok(/NO ACADEMY/.test(stage())&&d.querySelectorAll('.mk-table tbody tr').length===10,'Academy tab: open button + Prospect Watch (top 10 young pros)');
  console.log('     #1 prospect:',d.querySelector('.mk-table tbody tr').textContent.replace(/\s+/g,' ').trim());
  E('S.cash=300000;S.rep=10');d.getElementById('am-up').click();
  ok(E('S.academy.level===1&&S.academy.trials.length===3&&S.goals.has("acad")'),'Opened a Community Boxing Program — 3 trialists, Grassroots goal');
  ok(E('OH()')===E('S.baseOH+(Math.max(0,S.myF.length-1))*250+wages()+staffCost()+400'),'$400/wk upkeep in overheads');
  E(`activeTab='academy';renderAll();`);
  console.log('     trialist:',d.querySelector('.am-grid .am-card').textContent.replace(/\s+/g,' ').trim().slice(0,120));
  d.querySelector('[data-tr="take:0"]').click();d.querySelector('[data-tr="take:0"]').click();
  ok(E('S.academy.squad.length===2&&S.academy.trials.length===1'),'Took two trialists into the squad');
  E(`S.academy.squad.push(newAmateur(),newAmateur());activeTab='academy';renderAll();`);
  d.querySelector('[data-tr="take:0"]').click();
  ok(E('S.academy.squad.length===4&&S.academy.trials.length===1'),'Squad full at 4 — upgrade needed for more');

  console.log('2. Development');
  const r0=E('S.academy.squad.map(amR).reduce((a,b)=>a+b)/4');
  E(`(()=>{const w0=S.week;for(let i=0;i<26;i++){S.week++;academyTick(null);}S.week=w0;S.academy.calls=[];})()`);
  const r1=E('S.academy.squad.map(amR).reduce((a,b)=>a+b)/4');
  ok(r1-r0>=2,`Six months in the gym: average rating ${r0.toFixed(1)} → ${r1.toFixed(1)}`);

  console.log('3. The amateur calendar');
  const evs=JSON.parse(E('JSON.stringify(amEventsBetween(1,208).map(e=>e.tier))'));
  const cnt=t=>evs.filter(x=>x===t).length;
  ok(cnt('regional')===16&&cnt('national')===8&&cnt('continental')===4&&cnt('world')===2&&cnt('olyq')===1&&cnt('olympics')===1,`4-year cycle: ${cnt('regional')} regionals, ${cnt('national')} nationals, ${cnt('continental')} continentals, ${cnt('world')} worlds, 1 Olympic qualifier, 1 Olympics`);
  E(`window.am=S.academy.squad[0];am.age=19;am.injUntil=0;`);
  ok(E(`amEligible(am,{tier:'continental',wk:S.week})`)==='needs a National medal'&&E(`amEligible(am,{tier:'olympics',wk:S.week,yr:4})`)==='not qualified','Pathway rules: Continentals need a National medal, the Olympics need qualification');
  // enter the next regional through the UI and play to it
  E(`activeTab='academy';renderAll();`);
  const sel=[...d.querySelectorAll('.am-sel')].find(s=>/^regional/.test(s.dataset.ev));
  const evKey=sel.dataset.ev,evWk=+evKey.split('-')[1];
  sel.value=E('am.id');sel.dispatchEvent(new w.Event('change'));
  ok(E(`(S.academy.entries['${evKey}']||[]).includes(am.id)`)&&E('S.finLog[0].amt')===-300,`Entered ${E('am.name')} in the Regional Championships (Week ${evWk}, $300)`);
  while(E('S.week')<evWk){await adv();if(E('S.week')<evWk)closeAll();}
  await waitFor(()=>d.getElementById('am-bg').classList.contains('on'),3000,'results modal');
  console.log('     '+d.getElementById('am-title').textContent+' → '+[...d.querySelectorAll('.am-bout')].map(b=>b.textContent.replace(/\s+/g,' ').trim()).join(' | '));
  ok(d.querySelectorAll('.am-bout').length>=1,'Results screen shows each bout');
  d.getElementById('am-close').click();

  console.log('4. Climbing to the Olympics');
  E(`am.power=am.speed=am.chin=88;am.medals=[];am.injUntil=0;`);
  const nat=E(`JSON.stringify(runTournament({key:'national-x',tier:'national',wk:S.week,yr:getYear(),...AM_TIERS.national}).rows)`);
  E(`S.academy.entries['national-y']=[am.id];`);
  const natRes=JSON.parse(E(`JSON.stringify(runTournament({key:'national-y',tier:'national',wk:S.week,yr:getYear(),...AM_TIERS.national}).rows)`));
  ok(natRes[0]&&natRes[0].medal,'National Championships: '+(natRes[0]?.medal||'no medal')+` (${natRes[0]?.bouts.map(b=>b.w?'W':'L').join('')})`);
  E(`am.injUntil=0;am.medals.push({tier:'continental',medal:'gold',yr:4,wk:S.week});S.academy.entries['olyq-z']=[am.id];am.power=am.speed=am.chin=97;`);
  let q=null;for(let i=0;i<6&&!q;i++){E(`S.academy.entries['olyq-z']=[am.id]`);q=E(`(r=>r.rows[0]&&r.rows[0].qual)(runTournament({key:'olyq-z',tier:'olyq',wk:S.week,yr:4,...AM_TIERS.olyq}))`);}
  ok(E('am.olyQ===4'),'Olympic Qualifier medal → qualified for the Games');
  E(`S.academy.entries['olympics-z']=[am.id];am.injUntil=0;`);
  const oly=JSON.parse(E(`JSON.stringify(runTournament({key:'olympics-z',tier:'olympics',wk:S.week,yr:4,...AM_TIERS.olympics}).rows[0])`));
  ok(!!oly,'Olympic Games: '+(oly.medal?oly.medal.toUpperCase()+' MEDAL':'out in the '+oly.bouts.slice(-1)[0].stage)+' — '+oly.bouts.map(b=>`${b.stage}: ${b.w?'W':'L'} ${b.sc}`).join(', '));
  if(oly.medal==='gold')ok(E('S.goals.has("olygold")')||(E('chkGoals()'),E('S.goals.has("olygold")')),'Olympic Glory goal');
  console.log('     pedigree star:',E('am.star'),'| medals:',E('am.medals.map(m=>m.tier+":"+m.medal).join(", ")'));

  console.log('5. Turning pro');
  E(`am.age=17;`);E(`turnPro(am.id)`);ok(E('S.academy.squad.includes(am)'),'Too young at 17 — stays amateur');
  E(`am.age=20;S.myF.slice(3).forEach(()=>{});while(S.myF.length>7){const x=S.myF[S.myF.length-1];departFighter(x,null);}`);
  E(`turnPro(am.id)`);
  ok(E('S.myF.some(f=>f.name===am.name&&f.homegrown&&f.contract.cut===.3&&f.contract.fightsRemaining===5)'),'Turned pro: home-grown, 5-fight deal at 30% — rank #'+E('S.myF.find(f=>f.name===am.name).rank')+', star '+E('S.myF.find(f=>f.name===am.name).starPower'));
  E(`window.grad=S.myF.find(f=>f.name===am.name);activeTab='offers';renderAll();`);
  ok(/PRO DEBUT/.test(stage()),'Pro debut offer waiting: '+E('S.offers.find(o=>o.debut)?.desc+" vs "+S.offers.find(o=>o.debut)?.opp.name'));
  E('showProfile(grad)');ok(/Academy graduate/.test(d.getElementById('prof-career').textContent),'Profile: "Academy graduate · amateur '+E('grad.amRecord')+'"');closeAll();

  console.log('6. Rival promoters & the age-23 rule');
  E(`window.b=S.academy.squad[0]||(S.academy.squad.push(newAmateur()),S.academy.squad[0]);b.age=20;b.star=24;b.loyalUntil=0;S.academy.calls=[];
     const R=Math.random;Math.random=()=>0.001;try{academyTick([]);}finally{Math.random=R;}`);
  const call=JSON.parse(E('JSON.stringify(S.academy.calls.find(c=>c.id===b.id)||null)'));
  ok(call&&call.type==='poach','Medal-winning amateur courted by '+call?.by+' (loyalty bonus '+call?.loyalty+')');
  E(`activeTab='inbox';renderAll();`);ok(/WANT YOUR AMATEUR/.test(stage()),'Inbox flags it');
  E(`amCall(S.academy.calls.find(c=>c.id===b.id),'loyal')`);ok(E('b.loyalUntil===S.week+26'),'Loyalty bonus keeps him for 26 weeks');
  E(`b.loyalUntil=0;const R=Math.random;Math.random=()=>0.001;try{academyTick([]);}finally{Math.random=R;}amCall(S.academy.calls.find(c=>c.id===b.id),'go');`);
  ok(E('!S.academy.squad.includes(b)&&S.fighters.some(f=>f.name===b.name&&f.stable&&!f.myFighter)'),'Let go → he turns pro with '+E('S.fighters.find(f=>f.name===b.name).stable')+' and appears in the world rankings');
  E(`window.c=newAmateur();c.age=23;c.star=0;S.academy.squad.push(c);academyTick([]);`);
  ok(E('S.academy.calls.some(x=>x.id===c.id&&x.type==="age")'),'At 23 he insists on turning pro');

  console.log('7. Prospects in the pros');
  E(`grad.bookedOnCard=false;grad.coolUntil=0;S.offers=S.offers.filter(o=>o.fighter!==grad);S.card=S.card.filter(x=>!(x.fa===grad||x.fb===grad));const R=Math.random;Math.random=()=>0.01;try{genOffers();}finally{Math.random=R;}`);
  const dev=E('JSON.stringify(S.offers.filter(o=>o.fighter===grad).map(o=>o.desc))');
  ok(/DEVELOPMENT|UNDERCARD|RANKED/.test(dev),'Offers for a young pro: '+dev);
  E(`(()=>{const w0=S.week;S.week=52*Math.ceil(S.week/52);S.academy.awards=[];academyTick([]);S.week=w0;})()`);
  ok(E('S.academy.awards.length===1'),'Prospect of the Year: '+E('JSON.stringify(S.academy.awards[0])'));

  console.log('8. Save, reload, upgrade');
  E('saveGame()');
  const sig='JSON.stringify({l:S.academy.level,s:S.academy.squad.map(a=>[a.name,a.power,a.medals.length,a.age]),e:S.academy.entries,m:S.academy.medalCount,g:S.academy.graduates,aw:S.academy.awards.length,grad:S.myF.filter(f=>f.homegrown).map(f=>f.name+f.amRecord)})';
  const s1=E(sig),saved=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,saved);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E(sig)===s1,'Academy, squad, medals, entries, graduates and awards restored');
  for(let i=0;i<10;i++){await adv();closeAll();}
  ok(true,'Played 10 more weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>od.window.eval('gameReady'),8000,'old');od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E(`activeTab='academy';renderAll();`);
  ok(E('S.academy.level===0')&&/NO ACADEMY/.test(d.getElementById('stage').textContent),'Previous-build save upgraded — Academy tab ready');
  for(let i=0;i<4;i++){await adv();closeAll();}
  ok(true,'Upgraded save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
