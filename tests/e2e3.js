// Careers build: contracts, negotiation, free agency, poaching, injuries, ageing, retirement, migration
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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(25);closeAll();};

  console.log('1. A new career');
  const w0=JSON.parse(E(`JSON.stringify({mine:S.myF.map(f=>[f.contract.fightsRemaining,f.contract.cut,f.contract.fairCut]),ai:S.fighters.filter(f=>!f.myFighter).length,fa:S.fighters.filter(f=>!f.myFighter&&!f.stable).length,contracted:S.fighters.filter(f=>!f.myFighter&&f.stable&&f.contract&&f.contract.until).length,bday:S.fighters.every(f=>f.bday!=null&&f.pot!=null&&f.wear!=null)})`));
  ok(w0.mine.every(c=>c[0]===3&&c[1]===.33),'Your 3 fighters start on 3-fight deals at a 33% cut (fair cut for them: '+w0.mine.map(c=>Math.round(c[2]*100)+'%').join(', ')+')');
  ok(w0.fa>20&&w0.contracted>100,`World: ${w0.contracted} fighters under promotional contracts, ${w0.fa} free agents`);
  ok(w0.bday,'Every fighter has a birthday, potential and punishment record');
  E(`activeTab='market';renderAll();`);
  const mt=d.getElementById('stage').textContent;
  ok(/YOUR STABLE — CONTRACTS/.test(mt)&&/FREE AGENTS/.test(mt),'Market tab: contracts + free agents'+(/RUNNING DOWN/.test(mt)?' + contracts running down':''));
  console.log('     top free agents:',[...d.querySelectorAll('.mk-table')[1].querySelectorAll('tbody tr')].slice(0,3).map(r=>r.textContent.replace(/\s+/g,' ').trim().slice(0,90)).join(' | '));

  console.log('2. Contract talks');
  E('S.cash=400000');
  E(`window.fa=S.fighters.filter(f=>!f.myFighter&&!f.stable).sort((a,b)=>fighterValue(b)-fighterValue(a))[0];fa.mgr={type:'oldsch',name:'T M',rel:50};openDeal(fa,'sign');`);
  ok(d.getElementById('deal-bg').classList.contains('on'),'Talks open: '+d.querySelector('.deal-asks').textContent.trim());
  const set=(id,v)=>{const s=d.getElementById(id);s.value=v;s.dispatchEvent(new w.Event('input'));};
  set('dl-bonus',0);set('dl-cut',40);
  console.log('     lowball read:',d.getElementById('dv-read').textContent);
  ok(/No chance|Unlikely/.test(d.getElementById('dv-read').textContent),'Lowball offer reads as a non-starter');
  d.getElementById('dl-go').click();
  ok(/REJECTED/.test(d.getElementById('dv-msg').textContent),'Rejected with agent counter: '+d.getElementById('dv-msg').textContent.trim());
  set('dl-bonus',d.getElementById('dl-bonus').max);set('dl-cut',15);set('dl-wage',d.getElementById('dl-wage').max);
  console.log('     generous read:',d.getElementById('dv-read').textContent);
  const cash0=E('S.cash'),bonus=+d.getElementById('dl-bonus').value;
  let tries=0;while(!/DEAL DONE|COLLAPSE/.test(d.getElementById('dv-msg').textContent)&&tries<4){d.getElementById('dl-go').click();tries++;}
  const signed=E('fa.myFighter');
  ok(signed,'Generous offer accepted → '+E('fa.name')+' signs (cut '+E('pct(cutOf(fa))')+', $'+E('fa.wage')+'/wk)');
  ok(!signed||E(`S.finLog.some(x=>x.msg==='Signing bonus — '+fa.name&&x.amt===-${bonus})`),'Signing bonus paid: '+bonus+' (goal rewards paid on top: '+E(`S.finLog.filter(x=>x.week===S.week&&/^Goal/.test(x.msg)).map(x=>x.msg.slice(6)).join(', ')||'none'`)+')');
  d.getElementById('dl-done')?.click();
  // collapse
  E(`window.fb=S.fighters.filter(f=>!f.myFighter&&!f.stable&&f!==fa).sort((a,b)=>fighterValue(b)-fighterValue(a))[0];fb.mgr={type:'oldsch',name:'T M',rel:50};openDeal(fb,'sign');`);
  for(let i=0;i<5&&d.getElementById('dl-go');i++){set('dl-bonus',0);set('dl-cut',40);set('dl-wage',100);d.getElementById('dl-go').click();}
  ok(/COLLAPSE/.test(d.getElementById('dv-msg').textContent)&&E('fb.noTalksUntil>S.week'),'Keep lowballing → talks collapse, no calls until Week '+E('fb.noTalksUntil'));
  d.getElementById('dl-done').click();

  console.log('3. The cut drives the money');
  E(`window.opp=S.rankings[fa.dIdx].find(x=>!x.myFighter&&!lockedIds().has(x.id)&&x!==fa);fa.coolUntil=0;
     window.cf={fa:fa,fb:opp,purse:50000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,campWeeks:4};S.card.push(cf);
     let r=simulate(fa,opp);r={...r,draw:false,nc:false};if(r.winner!==fa)r={...r,winner:fa,loser:opp};window.cres=r;`);
  const line=E('settleFight(cf,cres).lines[0].l')+' = '+E('settleFight(cf,cres).lines[0].v');
  ok(new RegExp(E('pct(cutOf(fa))')).test(line),'Commission uses his contract cut: '+line);
  E('processFight(cf,cres);removeFromCard(cf)');
  ok(E('fa.earnings')>0&&E('fa.contract.fightsRemaining')===E('fa.contract.fightsTotal')-1,'His take-home recorded ('+E('money(fa.earnings)')+'), one fight used');

  console.log('4. Contracts run out');
  E(`window.ex=S.myF.find(f=>f!==fa);ex.contract.fightsRemaining=1;ex.coolUntil=0;ex.injury=null;S.poach=[];
     S.card=S.card.filter(c=>!(c.isMine&&(c.fa===ex||c.fb===ex)));ex.bookedOnCard=false;S.orders.filter(o=>o.aId===ex.id||o.bId===ex.id).forEach(o=>cancelOrder(o));
     window.o2=S.rankings[ex.dIdx].find(x=>!x.myFighter&&!lockedIds().has(x.id));
     window.ef={fa:ex,fb:o2,purse:20000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,campWeeks:4};S.card.push(ef);
     processFight(ef,simulate(ex,o2));removeFromCard(ef);ex.injury=null;S.decisions=S.decisions.filter(x=>x.fid!==ex.id);`);
  ok(E('ex.contract.fightsRemaining===0&&ex.contract.expiredWeek===S.week'),'Last fight done → contract expired');
  E(`activeTab='inbox';renderAll();`);
  ok(/CONTRACT EXPIRED/.test(d.getElementById('stage').textContent),'Inbox: CONTRACT EXPIRED with a NEGOTIATE button');
  E('genOffers()');ok(E('!S.offers.some(o=>o.fighter===ex)'),'No fight offers without a contract');
  E(`S.poach=[];window._rnd=Math.random;`);
  for(let i=0;i<7;i++){E('S.cash=Math.max(S.cash,200000);S.poach=S.poach.filter(p=>p.fid!==ex.id)');await adv();if(!E('ex.myFighter'))break;}
  ok(E('!ex.myFighter&&!S.myF.includes(ex)'),'Not re-signed in 6 weeks → '+E('ex.name')+' walks ('+(E('ex.stable')||'free agent')+')');

  console.log('5. Rival promoters circle');
  E(`window.pf=S.myF.find(f=>f!==fa)||fa;pf.contract.fightsRemaining=1;pf.leavingTo=null;pf.starPower=60;pf.morale=40;S.poach=[];
     const R=Math.random;Math.random=()=>0.001;try{careerTick([]);}finally{Math.random=R;}`);
  const pr=JSON.parse(E('JSON.stringify(S.poach.find(p=>p.fid===pf.id)||null)'));
  ok(!!pr,pr?`${pr.by} offer ${E('pf.name')} $${pr.bonus} + ${Math.round(pr.cut*100)}% cut + $${pr.wage}/wk`:'no poach');
  E(`activeTab='inbox';renderAll();`);
  ok(!!d.querySelector('[data-ib]')&&/WANT/.test(d.getElementById('stage').textContent),'Inbox: BEAT THE OFFER / LET HIM GO');
  E(`pf.mgr={type:'oldsch',name:'T M',rel:50};openDeal(pf,'resign')`);
  ok(/You'll have to beat that/.test(d.querySelector('.deal-agent').textContent),'Re-sign talks show the rival offer to beat');
  ok(E('dealState.ask.bonus>=Math.round(S.poach.find(p=>p.fid===pf.id).bonus*1.05/500)*500-1&&dealState.ask.maxCut<=S.poach.find(p=>p.fid===pf.id).cut'),'Ask is at least the rival bonus +5% and their cut');
  d.getElementById('dl-walk').click();
  E(`resolvePoach(S.poach.find(p=>p.fid===pf.id))`);
  ok(E('pf.leavingTo')===pr.by,'Let him go → he agrees terms with '+pr.by+' for when his deal ends');
  E(`pf.contract.fightsRemaining=0;pf.bookedOnCard=false;S.card=S.card.filter(c=>!(c.isMine&&(c.fa===pf||c.fb===pf)));S.orders.filter(o=>o.aId===pf.id||o.bId===pf.id).forEach(o=>cancelOrder(o));careerTick([]);`);
  ok(E('!pf.myFighter&&pf.stable')===true||E('pf.stable')===pr.by,'Deal ends → he joins '+E('pf.stable'));

  console.log('6. Injuries');
  E(`window.inj=fa;inj.injury=null;inj.coolUntil=0;S.decisions=[];window.o3=S.rankings[inj.dIdx].find(x=>!x.myFighter&&!lockedIds().has(x.id));
     S.card.push({fa:inj,fb:o3,purse:20000,isMine:true,isTitle:false,venue:null,fightWeek:S.week+5,campWeeks:5});inj.bookedOnCard=o3.bookedOnCard=true;
     window.pw=inj.power;injure(inj,'shoulder','in camp');`);
  ok(E('inj.injury&&inj.injury.key==="shoulder"&&inj.coolUntil>=inj.injury.until'),'Torn rotator cuff → out until Week '+E('inj.injury.until'));
  ok(E('!S.card.some(c=>c.isMine&&(c.fa===inj||c.fb===inj))'),'Pulled from his upcoming fight');
  ok(E('S.decisions.some(x=>x.fid===inj.id&&x.type==="surgery")'),'Surgery decision raised');
  E(`activeTab='inbox';renderAll();`);
  const sb=[...d.querySelectorAll('[data-ib]')].find(b=>/SURGERY/.test(b.textContent));
  const before=E('inj.injury.until'),c0=E('S.cash');sb.click();
  ok(E('S.cash')<c0&&(E('inj.injury.until')<before||E('inj.injury.until')===before+6),`Surgery paid (${c0-E('S.cash')}) → back Week ${E('inj.injury.until')} (was ${before})`);
  E(`showProfile(inj)`);ok(/CAREER/.test(d.getElementById('prof-career').textContent)&&/Torn rotator cuff/.test(d.getElementById('prof-career').textContent),'Profile CAREER panel shows phase, potential, punishment, injury, contract');
  closeAll();
  // post-fight injury rate
  const rate=E(`(()=>{let n=0;for(let i=0;i<2000;i++){const f={...S.fighters[5],myFighter:false,injury:null,coolUntil:0,power:60,speed:60,chin:60};postFightInjury(f,60,i%4===0,i%2===0);if(f.injury)n++;}return n/2000;})()`);
  ok(rate>.05&&rate<.3,'Injury rate after a hard fight: '+Math.round(rate*100)+'%');

  console.log('7. Ageing over three years (world only)');
  const snap=JSON.parse(E(`JSON.stringify(S.fighters.filter(f=>!f.myFighter).map(f=>[f.id,f.age,f.rating]))`));
  E(`(()=>{for(let i=0;i<156;i++){S.week++;careerTick(null);S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=3;});S.poach=[];S.decisions=[];}rebuildR();})()`);
  const now=new Map(JSON.parse(E(`JSON.stringify(S.fighters.map(f=>[f.id,f.age,f.rating]))`)).map(x=>[x[0],x]));
  const grp=(lo,hi)=>{const r=snap.filter(x=>x[1]>=lo&&x[1]<=hi&&now.has(x[0]));return r.length?(r.reduce((t,x)=>t+now.get(x[0])[2]-x[2],0)/r.length).toFixed(1):'n/a';};
  const aged=snap.filter(x=>now.has(x[0])).every(x=>now.get(x[0])[1]-x[1]===3);
  ok(aged,'Everyone is exactly 3 years older');
  console.log(`     avg rating change over 3 yrs — age 18-23: ${grp(18,23)} · 24-29: ${grp(24,29)} · 30-33: ${grp(30,33)} · 34+: ${grp(34,60)}`);
  ok(+grp(18,23)>2&&+grp(34,60)<-2,'Young fighters develop, veterans decline');
  ok(E('DIVS.every((_,d)=>S.fighters.filter(f=>f.dIdx===d).length>=22)'),'Divisions restocked with new pros: '+E('S.fighters.filter(f=>f.rH&&f.rH.length<20&&f.age<=24).length')+' young fighters');

  console.log('8. Retirement');
  E(`window.vet=S.myF[0];vet.age=38;vet.retireTalk=0;vet.bookedOnCard=false;S.card=S.card.filter(c=>!(c.isMine&&(c.fa===vet||c.fb===vet)));S.orders.filter(o=>o.aId===vet.id||o.bId===vet.id).forEach(o=>cancelOrder(o));S.decisions=[];vet.wins=Math.max(vet.wins,16);
     S.belts[vet.dIdx][0]={hId:vet.id,hName:vet.name,def:3,dIdx:vet.dIdx,org:'WBA',wonWeek:S.week-40,nextMand:S.week+20,interim:null};vet.titlesWon=1;
     const R=Math.random;Math.random=()=>0.99;try{careerTick([]);}finally{Math.random=R;}`);
  ok(E('S.decisions.some(x=>x.fid===vet.id&&x.type==="retire")'),'Age 38 → he asks to talk about his future');
  E(`activeTab='inbox';renderAll();`);
  [...d.querySelectorAll('[data-ib]')].find(b=>/RETIRE WITH HONOURS/.test(b.textContent)).click();
  ok(E('!S.fighters.includes(vet)&&S.legends[0].name===vet.name&&S.belts[vet.dIdx][0]===null&&S.goals.has("legend")'),'Retired with honours → Hall of Legends, WBA belt vacated, goal paid');
  E(`activeTab='gym';renderAll();`);ok(/HALL OF LEGENDS/.test(d.getElementById('stage').textContent)&&d.querySelectorAll('.legend').length===1,'Stats tab shows the Hall of Legends');

  console.log('9. Endorsements');
  E(`window.en=S.myF[0];en.starPower=80;en.injury=null;S.finLog=[];careerTick([]);`);
  ok(E('S.finLog.some(x=>/Endorsements/.test(x.msg)&&x.amt>0)'),'Star power pays: '+E('money(S.finLog.find(x=>/Endorsements/.test(x.msg)).amt)')+'/wk your cut from '+E('en.name'));

  console.log('10. Save, reload, and an old save upgraded');
  E('saveGame()');
  const sig=`JSON.stringify({c:S.myF.map(f=>[f.id,f.contract.cut,f.contract.fightsRemaining,f.wage,Math.round(f.earnings)]),l:S.legends.length,p:S.poach.length,d:S.decisions.length,fa:S.fighters.filter(f=>!f.stable).length,a:S.fighters.slice(0,20).map(f=>[f.age,f.bday,Math.round(f.wear),f.pot])})`;
  const s1=E(sig);const saved=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,saved);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'cont');
  ok(E(sig)===s1,'Contracts, earnings, legends, rival offers, decisions and ageing data restored');
  for(let i=0;i<8;i++){E('S.cash=Math.max(S.cash,200000)');await adv();}
  ok(true,'Played 8 more weeks → week '+E('S.week'));
  dom.window.close();
  // old-format save from the previous build
  let od=makeDom(oldHtml);let ow=od.window;await waitFor(()=>ow.eval('gameReady'),8000,'old init');
  ow.eval('S.myF[0].contract={fightsTotal:2,fightsRemaining:0,signedWeek:1};saveGame()');const oldSave=ow.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,oldSave);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'cont2');
  ok(E('S.careersV===1&&S.myF.every(f=>f.contract&&f.contract.cut===.33&&f.contract.fairCut!=null)&&S.fighters.filter(f=>!f.myFighter&&f.stable&&f.contract&&f.contract.until).length>100'),'Previous-build save upgraded: contracts, promoters and free agents assigned');
  ok(E('S.myF[0].contract.expiredWeek!=null'),'An already-expired deal starts its 6-week re-sign window');
  for(let i=0;i<5;i++){E('S.cash=Math.max(S.cash,200000)');await adv();}
  ok(true,'Upgraded career plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
