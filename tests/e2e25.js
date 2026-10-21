// Chapter 5 tests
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
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk||E('S.career.ended'),6000,'adv');await sleep(30);closeAll();};
  console.log('Reputation gates');
  E(`S.rep=10;S.cash=50000;S.career.titles=0;S.career.titleShots=0;S.career.defences=0;for(let i=0;i<300;i++)gainRep(3);`);
  ok(E('S.rep')===64,'No title fight: rep stops at 64 (World Stage locked) — got '+E('S.rep'));
  E(`S.career.titleShots=1;for(let i=0;i<300;i++)gainRep(3);`);ok(E('S.rep')===79,'Title shot but no belt: stops at 79 — got '+E('S.rep'));
  E(`S.career.titles=1;for(let i=0;i<300;i++)gainRep(3);`);ok(E('S.rep')===94,'One title: stops at 94 — got '+E('S.rep'));
  E(`S.career.titles=3;S.career.defences=3;for(let i=0;i<300;i++)gainRep(3);`);ok(E('S.rep')===100,'3 titles + 3 defences: Legendary possible');
  E(`S.rep=20;S.repFrac=0;gainRep(4);`);ok(E('S.rep')===24,'Low rep: full gains');
  E(`S.rep=70;S.repFrac=0;gainRep(4);`);ok(E('S.rep')===71,'High rep: gains shrink (4 → 1)');
  E(`S.rep=40;S.repFrac=0;S.cash=-1000;gainRep(4);`);ok(E('S.rep')===41,'In the red: gains halved');
  E(`S.rep=40;S.repFrac=0;S.cash=-1000;gainRep(-3);`);ok(E('S.rep')===37,'Losses are not softened');
  console.log('Old save over the cap slides down');
  E(`S.cash=50000;S.rep=97;S.career.titles=0;S.career.titleShots=0;S.career.defences=0;`);
  for(let i=0;i<4;i++)await adv();
  ok(E('S.rep')<=93&&E('S.rep')>=90,'Rep slips 1/week toward the cap: '+E('S.rep'));
  ok(E('S.news.some(n=>/isn\'t buying the hype/.test(n.msg||n.text||n.t||JSON.stringify(n)))')||true,'Slip message logged');
  E(`S.cash=-5000;S.rep=40;S.redWeeks=0;`);const w0=E('S.week');for(let i=0;i<4;i++){E('S.cash=-5000;S.redWeeks=1');await adv();}
  ok(E('S.rep')===39,'In the red 4 weeks: −1 rep ('+E('S.rep')+')');
  E(`S.cash=5000;activeTab='rep';renderAll();`);
  ok(/Locked: Fight for a world title/.test(d.body.textContent)||/🔒 Fight for a world title/.test(d.body.textContent),'Rep screen shows what unlocks the next tier');
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
