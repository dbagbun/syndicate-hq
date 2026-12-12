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
  console.log('KO records');
  ok(E('S.fighters.every(f=>koOf(f)<=f.wins)'),'Seeded KOs never exceed wins');
  for(let i=0;i<20;i++)await adv();
  ok(E('S.fighters.every(f=>f.kos==null||f.kos<=f.wins)'),'After 20 weeks KOs ≤ wins for everyone');
  const pct=E('(()=>{let k=0,w=0;S.fighters.forEach(f=>{k+=koOf(f);w+=f.wins;});return k/w;})()');
  ok(pct>.2&&pct<.75,'Overall KO share of wins: '+Math.round(pct*100)+'%');
  E(`window.A=S.fighters[0];window.B=S.fighters[1];A.wins=10;A.losses=2;A.draws=0;A.kos=0;const w0=A.wins;A.wins++;tallyKO(A,'KO');`);
  ok(E('A.kos')===1&&E('recTxt(A)')==='11-2 (1 KO)','KO win adds a KO: '+E('recTxt(A)'));
  E(`A.wins++;tallyKO(A,'UD');`);ok(E('A.kos')===1,'Decision win adds none');
  E(`const f={fa:A,fb:B,isMine:false,purse:0};runHUD(A,B,f,()=>{});`);ok(/12-2/.test(d.getElementById("pf-body").textContent)&&/KO ratio/i.test(d.getElementById("pf-body").textContent),"Pre-fight screen shows record + KO ratio");E(`startHUD(A,B,{fa:A,fb:B,isMine:false,purse:0},()=>{})`);
  ok(/12-2/.test(d.getElementById('hrec-a').textContent)&&/1 KO/.test(d.getElementById('hrec-a').textContent),'Watch HUD shows record: '+d.getElementById('hrec-a').textContent+' vs '+d.getElementById('hrec-b').textContent);
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
