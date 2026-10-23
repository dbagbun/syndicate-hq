// Signing markets list every fighter: filters by division, level, contract and price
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
async function advP(d,E,watch){
  E('advWeek()');await sleep(15);
  if(d.getElementById('fn-bg').classList.contains('on')&&d.getElementById('pr-sim'))d.getElementById(watch?'pr-watch':'pr-sim').click();
  await sleep(10);
}
const closeAll=d=>MODALS.concat('fn-bg').forEach(id=>d.getElementById(id)?.classList.remove('on'));
(async()=>{
  let dom=makeDom(html,{shq_guide:'1'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.querySelector('[data-mode="promo"]'),8000,'setup');
  console.log('Promotion market');
  d.querySelector('[data-mode="promo"]').click();d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),10000,'start');
  E('setTab("market")');
  const ranks=()=>[...d.querySelectorAll('#stage tr[data-fid]')].map(r=>E(`fById(${r.dataset.fid}).rank`));
  const n0=E('S.fighters.filter(f=>!f.myFighter&&[4,6,8].includes(f.dIdx)).length');
  ok(/330|3\d\d/.test(d.getElementById('stage').textContent)&&ranks().length===40,`Opens on your 3 home divisions: all ${n0} fighters, 40 at a time`);
  let guard=0;while(d.querySelector('[data-mkmore]')&&guard++<20){d.querySelector('[data-mkmore]').click();}
  ok(ranks().length===n0&&Math.max(...ranks())>=100,'Show more pages through every fighter, down to #'+Math.max(...ranks()));
  d.querySelector('[data-mkf="lvl:low"]').click();
  ok(ranks().length>0&&ranks().every(r=>r>60),'61 and below: '+ranks().length+' fighters, all ranked below #60');
  ok(d.querySelectorAll('#stage [data-prs]').length>0,'Low-ranked fighters can be signed straight away');
  d.querySelector('[data-mkf="con:free"]').click();
  ok([...d.querySelectorAll('#stage tr[data-fid]')].every(r=>!E(`fById(${r.dataset.fid}).stable`)),'Free agents only');
  d.querySelector('[data-mkf="sort:cheap"]').click();
  const asks=[...d.querySelectorAll('#stage tr[data-fid]')].map(r=>E(`prAsk(fById(${r.dataset.fid})).bonus+releaseFee(fById(${r.dataset.fid}))`));
  ok(asks.every((a,i)=>!i||a>=asks[i-1]),'Cheapest first: '+asks.slice(0,3).map(a=>'$'+a).join(', ')+' …');
  d.querySelector('[data-mkf="div:0"]').click();d.querySelector('[data-mkf="lvl:all"]').click();d.querySelector('[data-mkf="con:any"]').click();
  ok([...d.querySelectorAll('#stage tr[data-fid]')].every(r=>E(`fById(${r.dataset.fid}).dIdx`)===0),'Any single division');
  const id=+d.querySelector('#stage [data-prs]').dataset.prs;d.querySelector(`#stage [data-prs="${id}"]`).click();
  ok(E(`fById(${id}).myFighter`),'Sign from the list');

  console.log('Stable market');
  dom.window.close();dom=makeDom(html,{shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup2');d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),10000,'start2');
  E('setTab("market")');
  const fa=E('S.fighters.filter(f=>!f.myFighter&&!f.stable&&!auctionOf(f)).length');
  ok(new RegExp(`${fa} fighters match`).test(d.getElementById('stage').textContent),`All ${fa} free agents listed (was the 12 most expensive)`);
  d.querySelector('[data-mkf="sort:cheap"]').click();
  const first=E(`fighterAsk(fById(${d.querySelector('#stage [data-mk^="deal:"]').dataset.mk.split(':')[1]}),'sign').bonus`);
  ok(first<=E(`Math.min(...S.fighters.filter(f=>!f.myFighter&&!f.stable&&!auctionOf(f)).map(f=>fighterAsk(f,'sign').bonus))`),'Cheapest free agent first: $'+first);
  d.querySelector('[data-mkf="con:any"]').click();
  ok(d.querySelectorAll('#stage [data-mk^="deal:"]').length===40&&/APPROACH/.test(d.getElementById('stage').textContent),'Everyone: fighters under contract can be approached too');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
