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
  console.log('Ageing');
  const pk=JSON.parse(E(`JSON.stringify(S.fighters.slice(0,300).map(bodyClock).reduce((t,a)=>{t.min=Math.min(t.min,a);t.max=Math.max(t.max,a);return t;},{min:99,max:0}))`));
  ok(pk.min>=24&&pk.max<=33&&pk.max-pk.min>=3,`Every fighter has his own peak age (${pk.min}–${pk.max})`);
  const ord=JSON.parse(E(`(()=>{let s=0,c=0,p=0;for(let i=0;i<400;i++){const f={id:200000+i,age:33,power:75,speed:75,chin:75,rating:75,wear:20,styleKey:'BOXER_P',peakAge:28};for(let t=0;t<26;t++)ageTick(f);s+=75-f.speed;c+=75-f.chin;p+=75-f.power;}return JSON.stringify({speed:s/400,chin:c/400,power:p/400});})()`));
  ok(ord.speed>ord.chin&&ord.chin>ord.power,`Speed goes first, then chin, power last (avg lost over 2 yrs at 33: speed ${ord.speed.toFixed(1)}, chin ${ord.chin.toFixed(1)}, power ${ord.power.toFixed(1)})`);
  const on=E(`(()=>{let n=0;for(let i=0;i<300;i++){const f={id:300000+i,name:'T',age:35,power:70,speed:70,chin:70,rating:70,koLosses:1,myFighter:false};agedOvernight(f,true,85);if(f.oldNight)n++;}return n;})()`);
  ok(on>50&&on<200,`Brutal KO at 35 ages a fighter overnight ${Math.round(on/3)}% of the time`);
  ok(E(`(()=>{const f={id:1,name:'Y',age:24,power:70,speed:70,chin:70,rating:70};agedOvernight(f,true,90);return !f.oldNight;})()`),'Never at 24');
  ok(E('ringIQ({id:5,wins:40,losses:5,age:34,peakAge:29})')>E('ringIQ({id:5,wins:2,losses:0,age:22,peakAge:29})'),'Experience gives ring IQ');
  E(`showProfile(S.myF[0])`);ok(/Body clock: peak around \d+/.test(d.getElementById('prof-meta').textContent),'Profile: '+d.getElementById('prof-meta').textContent.match(/Body clock[^)]*\)?[^|]*/)[0].slice(0,90));
  closeAll();for(let i=0;i<5;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
