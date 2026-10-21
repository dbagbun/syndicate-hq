// Career mode tests
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const oldHtml=fs.readFileSync(process.argv[3],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,seed,hof){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,4).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};w.location.reload=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
      if(hof)w.localStorage.setItem('shq_hof',hof);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const stage=()=>d.getElementById('stage').textContent;
  const adv=async()=>{const wk=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk||d.getElementById('cs-bg').classList.contains('on'),6000,'adv');await sleep(40);closeAll();};

  console.log('1. Setting up a career');
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  ok(d.querySelectorAll('[data-diff]').length===4&&d.querySelectorAll('[data-yrs]').length===3,'Setup screen: name, gym name, 4 difficulties, 3 career lengths');
  d.getElementById('su-man').value='Dbag';d.getElementById('su-gym').value="Darren's Boxing Club";
  d.querySelector('[data-diff="hard"]').click();d.querySelector('[data-yrs="5"]').click();
  d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),8000,'start');
  ok(E('S.career.diff==="hard"&&S.career.years===5&&S.career.manager==="Dbag"&&S.career.gym==="Darren\'s Boxing Club"'),'Career created: Dbag, Darren\'s Boxing Club, Champion, 5 seasons');
  ok(E('S.cash')===13000&&E('S.rival.power')===55,'Champion difficulty: $13,000 to start, Iron Syndicate at power 55');
  ok(d.querySelector('.logo small').textContent.includes('Champion'),'Top bar shows: '+d.querySelector('.logo small').textContent);
  ok(E('S.career.timeline[0].text').includes("Darren's Boxing Club"),'Timeline opens: '+E('S.career.timeline[0].text'));
  const raw=E('Math.round(S.baseOH+(Math.max(0,S.myF.length-1))*250+wages()+staffCost()+academyUpkeep())');
  ok(E('OH()')===Math.round(raw*1.08),`Overheads ×1.08 (${raw} → ${E('OH()')})`);
  ok(E('document.getElementById("advance-overlay").parentElement.tagName')==='BODY','Week-advance overlay is no longer trapped inside the hidden game-over screen');

  console.log('2. Legacy');
  E(`setTab('legacy')`);
  ok(/Legacy score/.test(stage())&&/Journeyman Promoter/.test(stage())&&/Career timeline/.test(stage()),'Gym → Legacy: score, tier, breakdown, timeline');
  const s0=E('legacyScore().total');
  E(`(()=>{window.me=S.myF[0];const D0=me.dIdx;window.ch=S.rankings[D0].find(x=>!x.myFighter&&!lockedIds().has(x.id));S.orders.filter(o=>o.d===D0).forEach(o=>cancelOrder(o));
     S.belts[D0][0]={hId:ch.id,hName:ch.name,def:2,dIdx:D0,org:'WBA',wonWeek:1,nextMand:S.week+40,interim:null};
     window.F={fa:me,fb:ch,purse:40000,isMine:true,isTitle:true,beltStake:[0,1,2,3],venue:null,fightWeek:S.week,campWeeks:6};S.card.push(F);me.bookedOnCard=ch.bookedOnCard=true;
     let r=simulate(me,ch);r={...r,draw:false,nc:false};if(r.winner!==me)r={...r,winner:me,loser:ch};processFight(F,r);removeFromCard(F);})()`);
  ok(E('S.career.titles')===1,'Winning a world title counts: titles 1');
  const s1=E('legacyScore().total');
  ok(s1-s0>=Math.round(25*1.35),`Legacy ${s0} → ${s1} (title worth 25 × 1.35)`);
  ok(E('S.career.timeline.some(t=>/Belt Around the Waist/.test(t.text))'),'Goal completions land on the timeline');
  E(`(()=>{const o=S.rankings[me.dIdx].find(x=>!x.myFighter&&!lockedIds().has(x.id)&&x!==ch);const F2={fa:me,fb:o,purse:40000,isMine:true,isTitle:true,beltStake:[0,1,2,3],venue:null,fightWeek:S.week,campWeeks:6};S.card.push(F2);let r=simulate(me,o);r={...r,draw:false,nc:false};if(r.winner!==me)r={...r,winner:me,loser:o};processFight(F2,r);removeFromCard(F2);})()`);
  ok(E('S.career.defences')===1,'A successful defence counts');
  E('renderAll()');ok(d.getElementById('legacy-d').textContent===E('legacyScore().total.toLocaleString()'),'Legacy score in the top bar: '+d.getElementById('legacy-d').textContent);

  console.log('3. The end of a 5-season career');
  E(`S.week=5*52;S.cash=500000;S.card=S.card.filter(c=>!c.isMine);S.myF.forEach(f=>f.bookedOnCard=false);`);
  await adv();
  await waitFor(()=>d.getElementById('cs-bg').classList.contains('on'),4000,'summary');
  ok(/Career complete/.test(d.getElementById('cs-body').textContent)&&/Darren's Boxing Club/.test(d.getElementById('cs-body').textContent),'Career summary appears after season 5');
  console.log('     '+d.querySelector('.cs-score').textContent.replace(/\s+/g,' ').trim());
  ok(JSON.parse(E('localStorage.getItem("shq_hof")')).length===1,'Saved to the Hall of Fame');
  const fin=E('legacyScore().total');d.getElementById('cs-cont').click();
  E('S.totalWins+=50;renderAll()');
  ok(E('legacyScore().total')===fin,'Keep playing — the score stays locked at '+fin);
  const hof=E('localStorage.getItem("shq_hof")');
  dom.window.close();

  console.log('4. Hall of Fame and bankruptcy');
  dom=makeDom(html,null,hof);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup2');
  ok(/Your Hall of Fame/.test(d.getElementById('splash-setup').textContent)&&/Darren's Boxing Club/.test(d.getElementById('splash-setup').textContent),'New-career screen lists the Hall of Fame');
  d.querySelector('[data-diff="easy"]').click();d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),8000,'start2');
  ok(E('S.cash')===40000,'Contender: $40,000 to start');
  E('S.cash=-5000');await adv();
  ok(E('S.career.bailout&&S.cash>0'),'Broke on Contender → one investor bailout (cash now '+E('S.cash')+')');
  E('S.cash=-5000;S.redWeeks=4');await adv();
  await waitFor(()=>d.getElementById('cs-bg').classList.contains('on'),4000,'bankrupt');
  ok(/Bankrupt/.test(d.getElementById('cs-body').textContent)&&!d.getElementById('cs-cont'),'Second time: bankrupt — summary with no option to continue');
  ok(JSON.parse(E('localStorage.getItem("shq_hof")')).some(e=>e.status==='bankrupt'),'Bankrupt careers are still recorded');
  dom.window.close();

  console.log('5. Retiring an open-ended career');
  dom=makeDom(html);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'s3');d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),8000,'g3');
  ok(E('S.career.diff==="pro"&&S.career.years===0'),'Defaults: Pro, open-ended');
  E(`setTab('legacy')`);d.getElementById('leg-retire').click();
  await waitFor(()=>d.getElementById('cs-bg').classList.contains('on'),3000,'retire');
  ok(/Retired/.test(d.getElementById('cs-body').textContent),'Retire from the sport → summary');
  d.getElementById('cs-cont').click();
  E('saveGame()');const sv=E('localStorage.getItem("shq_save_v3")');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('S.career.ended&&S.career.status==="retired"&&S.career.final.total===legacyScore().total'),'Career state (and locked score) survives a reload');
  for(let i=0;i<5;i++)await adv();ok(true,'Plays on after retiring → week '+E('S.week'));
  dom.window.close();

  console.log('6. Upgrading an older save');
  let od=makeDom(oldHtml);await waitFor(()=>od.window.eval('gameReady'),8000,'old');od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  ok(E('S.career&&S.career.diff==="pro"&&S.career.years===0&&!S.career.ended'),'Old save becomes an open-ended Pro career');
  E(`setTab('legacy')`);ok(/Legacy score/.test(stage()),'Legacy page works: '+E('legacyScore().total'));
  for(let i=0;i<4;i++)await adv();ok(true,'Plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
