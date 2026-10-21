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
  console.log('History book');
  for(let i=0;i<30;i++)await adv();
  ok(E('(S.h2h&&Object.keys(S.h2h).length)')>20,'Every fight goes in the record book: '+E('Object.keys(S.h2h).length')+' pairings');
  ok(E('(S.tHist||[]).length')>0,'World title fights archived: '+E('(S.tHist||[]).length')+' — e.g. '+E('JSON.stringify(S.tHist[0]).slice(0,160)'));
  ok(E('S.lineal.length===DIVS.length&&S.lineal.filter(L=>L.id).length>=8'),'Lineal champions recognised in '+E('S.lineal.filter(L=>L.id).length')+' divisions');
  // lineal passes when the lineal champ loses
  const ln=JSON.parse(E(`(()=>{const d=0,L=S.lineal[d];const ch=fById(L.id);const o=S.rankings[d].find(f=>f!==ch);let r;for(let i=0;i<200;i++){r=simulate(o,ch);if(!r.draw&&r.winner===o)break;}recordBout(o,ch,r,titleContext(o,ch,null));return JSON.stringify({now:S.lineal[d].id===o.id,line:S.lineal[d].line[0].how});})()`));
  ok(ln.now,'Beat the lineal champion, become lineal champion: '+ln.line);
  E(`activeTab='history';renderAll();`);
  const st=d.getElementById('stage').textContent;
  ok(/LINEAL CHAMPIONS/.test(st)&&/WORLD TITLE FIGHTS/.test(st)&&/HEAD TO HEAD/.test(st)&&/COMING UP/.test(st),'History tab: calendar, lineal, title archive, head-to-head');
  const nm=E(`Object.keys(S.h2h).map(k=>fById(+k.split('-')[0])).find(Boolean).name`);
  const q=d.getElementById('h2h-q');q.value=nm;q.dispatchEvent(new w.Event('input'));
  ok(/H2H/.test(d.getElementById('h2h-out').textContent),'Head-to-head lookup for '+nm+': '+d.getElementById('h2h-out').textContent.slice(0,120));
  E(`saveGame()`);const sz=E('localStorage.getItem("shq_save_v3").length');ok(sz<4500000,'Save size OK: '+Math.round(sz/1024)+' KB');
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
