const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(seed){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,3).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      w.addEventListener('error',e=>errors.push('window.error: '+e.message));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(40);}throw new Error('timeout: '+label);}

(async()=>{
  // ── 1. Fresh career
  let dom=makeDom();let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  console.log('1. New career started. Week',E('S.week'),'| fighters',E('S.myF.length'),'| cash',E('S.cash'));
  console.log('   Save written on start:',!!w.localStorage.getItem('shq_save_v3'));

  // ── 2. Fight a full live bout, making corner calls
  E(`(()=>{const mf=S.myF[0];S.card=S.card.filter(c=>!(c.isMine&&(c.fa===mf||c.fb===mf)));
     const opp=S.rankings[mf.dIdx].find(f=>!f.myFighter&&!f.bookedOnCard);
     mf.bookedOnCard=opp.bookedOnCard=true;
     S.card.unshift({fa:mf,fb:opp,purse:10000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,campWeeks:4});
     activeTab='card';renderAll();})()`);
  d.querySelector('.spd-btn[data-spd="160"]').click();
  const watch=[...d.querySelectorAll('[data-fi]')].find(b=>!b.disabled);
  watch.click();
  await waitFor(()=>d.getElementById('pf-go'),3000,'prefight');d.getElementById('pf-go').click();
  const picks=['ko','box','body','balanced'];let calls=0;const seen=[];
  while(true){
    await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'round end');
    if(d.getElementById('h-close').style.display==='block')break;
    const p=picks[calls%4];
    d.querySelector(`.corner-btn[data-corner="${p}"]`).click();
    seen.push(d.getElementById('corner-next-btn').textContent.trim().slice(0,40));
    d.getElementById('corner-next-btn').click();calls++;
  }
  const logTxt=d.getElementById('hlog').textContent;
  const roundHeaders=(logTxt.match(/ROUND \d+/g)||[]).length;
  console.log('2. Live fight finished:',d.getElementById('h-result').textContent.trim());
  console.log('   Corner calls made:',calls,'| rounds logged:',roundHeaders,'| sample button:',seen[1]);
  const usesMyCall=/GO FOR KO|BOX SMART|WORK BODY/.test(logTxt);
  console.log('   Round headers show tactics:',usesMyCall);
  console.log('   Scorecard visible:',d.getElementById('scorecard').style.display,'| analytics present:',!!d.getElementById('analytics-wrap'));
  console.log('   Corner-calls summary:',(d.getElementById('analytics-wrap')?.textContent.match(/YOUR CORNER CALLS[^\n]*/)||['none'])[0].trim().slice(0,90));
  console.log('   PFS:',d.getElementById('pfs').style.display,d.getElementById('pfs-rows').textContent.replace(/\s+/g,' ').slice(0,160));
  d.getElementById('h-close').click();
  await sleep(400);
  console.log('   Recorded: totalFights',E('S.totalFights'),'| HUD closed',!d.getElementById('hud').classList.contains('on'));

  // ── 3. Advance weeks
  for(let i=0;i<6;i++){E('advWeek()');await sleep(1450);
    ['ev-bg','wsum-bg','review-bg','press-bg','celeb'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  console.log('3. Advanced to week',E('S.week'),'| cash',E('S.cash'),'| news items',E('S.news.length'));

  // ── 4. Bulk AI fights for runtime errors
  E(`(()=>{for(let i=0;i<400;i++){const d=i%10;const p=S.rankings[d];simulate(p[i%p.length],p[(i+3)%p.length]);}})()`);
  console.log('4. 400 background fights simulated without crash');

  // ── 5. Snapshot, then "reload the page"
  E('saveGame()');
  const snap=JSON.parse(E(`JSON.stringify({week:S.week,cash:S.cash,rep:S.rep,myF:S.myF.map(f=>f.name+'|'+f.wins+'-'+f.losses+'|'+f.trait?.id+'|'+f.nat.code),card:S.card.filter(c=>c.isMine).map(c=>c.fa.name+' v '+c.fb.name+' wk'+c.fightWeek),belts:S.belts.flat().filter(Boolean).map(b=>b.hId).join(','),goals:[...S.goals].length,staff:[...S.staff].length,sponsors:S.sponsors.length,fighters:S.fighters.length,offers:S.offers.length,rival:S.rival?.fighters?.length,news:S.news.length})`));
  const saved=w.localStorage.getItem('shq_save_v3');
  console.log('5. Save size:',(saved.length/1024).toFixed(0)+'KB');
  dom.window.close();

  dom=makeDom(saved);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'start menu');
  console.log('6. Start menu after reload:',d.getElementById('splash-save').textContent.replace(/\s+/g,' ').trim());
  d.getElementById('btn-continue').click();
  await waitFor(()=>E('gameReady'),5000,'continue');
  const after=JSON.parse(E(`JSON.stringify({week:S.week,cash:S.cash,rep:S.rep,myF:S.myF.map(f=>f.name+'|'+f.wins+'-'+f.losses+'|'+f.trait?.id+'|'+f.nat.code),card:S.card.filter(c=>c.isMine).map(c=>c.fa.name+' v '+c.fb.name+' wk'+c.fightWeek),belts:S.belts.flat().filter(Boolean).map(b=>b.hId).join(','),goals:[...S.goals].length,staff:[...S.staff].length,sponsors:S.sponsors.length,fighters:S.fighters.length,offers:S.offers.length,rival:S.rival?.fighters?.length,news:S.news.length})`));
  let mismatch=Object.keys(snap).filter(k=>JSON.stringify(snap[k])!==JSON.stringify(after[k]));
  console.log("   news",snap.news,after.news);console.log('7. Restored world matches save:',mismatch.length?'NO → '+mismatch.join(','):'YES (week, cash, rep, roster, records, traits, card, belts, goals, staff, sponsors, offers, rival, news)');
  // object identity: card fighters must be the same objects as roster fighters
  console.log('   Card/roster linked:',E(`S.card.filter(c=>c.isMine).every(c=>S.fighters.includes(c.fa)&&S.fighters.includes(c.fb))&&S.myF.every(f=>S.fighters.includes(f))`));
  E('advWeek()');await sleep(1500);
  console.log('   Played on after load → week',E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+errors.join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message);console.log('ERRORS:',errors.join('\n'));process.exit(1);});
