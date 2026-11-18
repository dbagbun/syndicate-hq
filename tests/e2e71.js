// Dream fights: legends rebuilt at their best, your fighters vs the Hall of Fame, exhibitions that never touch real records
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
  let dom=makeDom(html,{shq_guide:'1'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  E('hofState()');for(let i=0;i<3;i++)await adv(d,E);

  console.log('Legends at their best');
  const L=JSON.parse(E('JSON.stringify(dreamLegend(S.hof.ind[0]))'));
  ok(L.legend&&L.rating>=72&&L.rating<=99&&L.wins===E('S.hof.ind[0].w')&&L.id<0,`${L.name} rebuilt: rating ${L.rating}, ${L.wins}-${L.losses}`);
  ok(E('dreamLegend(S.hof.ind[0]).rating')===L.rating,'The same legend comes back the same every time');
  const pk=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.rank>30);f.titlesWon=3;f.wins=40;f.losses=2;f.peakRating=88;f.rating=74;f.power=78;f.speed=72;f.chin=72;hofPoolAdd(f,false);const c=S.hof.pool.find(x=>x.id===f.id);return JSON.stringify(c.pk);})()`);
  const P=JSON.parse(pk);ok(P.pr===88&&P.p>78,'Future inductees are remembered at their peak ('+pk+')');

  console.log('The dream fight screen');
  E("setTab('history')");d.getElementById('dr-open').click();
  ok(d.getElementById('set-bg').classList.contains('on')&&/DREAM FIGHTS/.test(d.getElementById('set-title').textContent),'History → Hall of Fame → Dream fights');
  const opts=[...d.querySelectorAll('#dr-a option')].map(o=>o.textContent);
  ok(opts.some(o=>/\(yours\)/.test(o))&&opts.some(o=>/^🏛/.test(o))&&opts.some(o=>/^P4P/.test(o)),'Your fighters, the P4P stars and the Hall of Fame to choose from');

  console.log('Simulate');
  const F=E('S.myF[0].id');const before=E(`JSON.stringify((()=>{const f=fById(${F});return [f.wins,f.losses,f.kos,f.hist.length,f.wear||0,S.totalFights];})())`);
  const men=E(`(()=>{const me=fById(${F});const P=dreamPool();const leg=P.find(x=>x.legend&&isW(x.f.dIdx)===isW(me.dIdx));return leg?leg.k:null;})()`);
  ok(!!men,'A legend to fight');
  d.getElementById('dr-a').value='f'+F;d.getElementById('dr-b').value=men;d.getElementById('dr-sim').click();
  ok(E('S.dream.fights')===1&&/DREAM FIGHT/.test(E('S.news[0].msg'))&&d.querySelector('.dr-res'),'Simulated: the result in the news and on screen — '+E('S.news[0].msg').slice(0,110));
  ok(E(`JSON.stringify((()=>{const f=fById(${F});return [f.wins,f.losses,f.kos,f.hist.length,f.wear||0,S.totalFights];})())`)===before,'Your fighter\'s real record, wear and history are untouched');
  ok(!E(`S.fighters.some(f=>f.legend)`)&&!E(`Object.keys(S.h2h||{}).some(k=>k.includes('-'+String(${F}))&&false)`),'Legends never enter the world');
  for(let i=0;i<30&&!E('S.dream.wins');i++){E(`dreamRun('f${F}','${men}',false)`);}
  ok(E('S.dream.fights')>=1,`${E('S.dream.fights')} dream fights, ${E('S.dream.wins')} legend(s) beaten`);
  if(E('S.dream.wins'))ok(E("S.career.timeline.some(t=>t.icon==='🌙')")&&E("goalList().some(g=>g.id==='dreamwin')"),'Beating a Hall of Famer: on the timeline, Dream Come True goal');
  const two=E(`(()=>{const P=dreamPool().filter(x=>x.legend&&!isW(x.f.dIdx));return P.length>=2?[P[0].k,P[1].k]:null;})()`);
  if(two){const n=E('S.dream.fights');E(`dreamRun('${two[0]}','${two[1]}',true)`);ok(E('S.dream.fights')===n+1&&!d.getElementById('hud').classList.contains('on'),'Legend vs legend: simulated (nobody to be the corner for)');}
  const wm=E(`(()=>{const P=dreamPool();const a=P.find(x=>!isW(x.f.dIdx)),b=P.find(x=>isW(x.f.dIdx));return a&&b?dreamRun(a.k,b.k,false):'skip';})()`);
  ok(wm===null||wm==='skip',"Men and women don't meet");
  const cw=E(`(()=>{const a=dreamClone(S.fighters.find(f=>f.dIdx===2&&!f.myFighter)),b=dreamClone(S.fighters.find(f=>f.dIdx===5&&!f.myFighter));a.power=70;const p=a.power;const s=dreamSize(a,b);return JSON.stringify({s,up:a.power-p});})()`);
  ok(/catchweight/.test(JSON.parse(cw).s)&&JSON.parse(cw).up===6,'Three divisions apart: a catchweight, and the bigger man keeps some power');

  console.log('Watch it from your corner');
  E('openDream()');d.getElementById('dr-a').value='f'+F;d.getElementById('dr-b').value=men;d.getElementById('dr-watch').click();
  await waitFor(()=>d.getElementById('corner-next-btn'),5000,'hud');
  ok(d.getElementById('hud').classList.contains('on')&&!d.getElementById('set-bg').classList.contains('on'),'The live fight, you in the corner');
  while(true){await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'r');if(!d.getElementById('corner-next-btn'))break;d.getElementById('corner-next-btn').click();}
  const nf=E('S.dream.fights');d.getElementById('h-close').click();await sleep(400);
  ok(E('S.dream.fights')===nf+1&&E('S.dream.log[0].watched')&&d.getElementById('set-bg').classList.contains('on')&&!d.getElementById('press-bg')?.classList.contains('on'),'Afterwards: recorded, back to the dream fights screen, no press conference');
  ok(E(`JSON.stringify((()=>{const f=fById(${F});return [f.wins,f.losses,f.kos,f.hist.length,f.wear||0,S.totalFights];})())`)===before,'Still no change to the real record');
  console.log('Dream tournaments');
  E('openDream()');
  ok(d.querySelectorAll('[data-dts]').length===8&&d.querySelectorAll('[data-dtpre]').length===3,'Eight seeds and three preset fields');
  const seeds=()=>[...d.querySelectorAll('[data-dts]')].map(s=>s.value);
  ok(new Set(seeds()).size===8,'"Legends v today" fills eight different fighters');
  d.querySelector('[data-dtpre="mine"]').click();ok(seeds().includes('f'+F),'"Your fighters v the legends" puts yours in the draw');
  const before2=E(`JSON.stringify((()=>{const f=fById(${F});return [f.wins,f.losses,f.hist.length,S.totalFights];})())`);
  d.getElementById('dt-run').click();
  const T=JSON.parse(E('JSON.stringify(S.dream.tourneys[0])'));
  ok(T&&T.rounds.length===3&&T.rounds[0].length===4&&T.rounds[1].length===2&&T.rounds[2].length===1,'Quarter-finals, semi-finals, a final');
  ok(T.rounds[2][0].wn===T.champ&&T.rounds[1].map(b=>b.wn).includes(T.rounds[2][0].an)&&T.rounds.flat().every(b=>b.wn===b.an||b.wn===b.bn),'Winners go through, and the final crowns the champion: '+T.champ);
  ok(/Champion/.test(d.getElementById('dt-out').textContent)&&d.getElementById('dt-out').textContent.includes(T.champ),'The bracket is drawn on screen');
  ok(/DREAM TOURNAMENT/.test(E('S.news[0].msg')),'In the news: '+E('S.news[0].msg').slice(0,100));
  ok(E(`JSON.stringify((()=>{const f=fById(${F});return [f.wins,f.losses,f.hist.length,S.totalFights];})())`)===before2,'Nobody\'s real record changes');
  const sel=[...d.querySelectorAll('[data-dts]')];sel[1].value=sel[0].value;d.getElementById('dt-run').click();
  ok(E('S.dream.tourneys.length')===1,'Eight different fighters needed');
  ok(E("goalList().some(g=>g.id==='dreamcup')"),'Greatest of All Time goal');
  d.getElementById('set-bg').classList.remove('on');
  E('openGuide(false)');ok(/Dream fights/.test(d.getElementById('set-body').textContent),'Guide section');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.dream.fights')===nf+8&&E('S.dream.tourneys.length')===1&&E('S.hof.pool.some(c=>c.pk&&c.pk.pr===88)'),'Reload: dream fight results and peak ratings are kept');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
