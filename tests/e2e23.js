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
  console.log('Offer made while resting becomes acceptable once rest ends');
  E(`S.offers=[];window.f=S.myF.find(x=>!x.bookedOnCard)||S.myF[0];f.bookedOnCard=false;f.coolUntil=S.week+1;f.weightCamp=0;f.banned=0;
     window.opp=S.fighters.find(x=>!x.myFighter&&x.dIdx===f.dIdx&&!x.bookedOnCard&&!S.card.some(c=>c.fa===x||c.fb===x));f.bookedOnCard=false;S.card=S.card.filter(c=>c.fa!==f&&c.fb!==f);
     S.offers.push({fighter:f,opp,purse:10000,desc:'TEST',wl:1,eligible:false,isTitle:false,fw:S.week+5,cw:5,exp:S.week+6,counter:false});
     activeTab='offers';renderAll();`);
  ok(/needs 1 more wk rest/.test(d.body.textContent),'Week 0: shows 1wk rest');
  E(`S.week++;f.coolUntil=S.week;activeTab='offers';renderAll();`);
  const o=E('S.offers.find(x=>x.desc==="TEST")');
  ok(o&&o.eligible&&!/needs 1 more wk rest/.test(d.body.textContent),'Rest over: offer now eligible, warning gone');
  const btn=[...d.querySelectorAll('[data-acc]')].find(b=>E(`S.offers[${b.dataset.acc}].desc`)==='TEST');
  ok(btn&&!btn.disabled,'ACCEPT button enabled');
  E(`f.coolUntil=0;f.weightCamp=S.week+2;S.offers.push({fighter:f,opp,purse:1,desc:'T2',wl:0,eligible:false,fw:S.week+5,exp:S.week+6});activeTab='offers';renderAll();`);
  ok(/weight camp for 2 more wks/.test(d.body.textContent),'Weight-camp block explained correctly');
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
