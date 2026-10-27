// World matchmaking (close fights, no re-runs, champions want the best) and accessibility (keyboard, names, dialogs)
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

  console.log('World matchmaking');
  const r=JSON.parse(E(`(()=>{S.h2h=S.h2h||{};const R=S.rankings[3].filter(x=>!x.myFighter),f=R[30],pk=R.filter(x=>x!==f&&Math.abs(x.rank-f.rank)<=8);
    let dPick=0,dUni=0;for(let i=0;i<400;i++){const o=aiPickOpp(f,pk,false);dPick+=Math.abs(o.rank-f.rank);}pk.forEach(x=>dUni+=Math.abs(x.rank-f.rank));
    const old=pk[0];S.h2h[pairKey(f,old)]=[{wk:S.week-10,w:f.id,m:'UD',r:null}];let again=0;for(let i=0;i<300;i++)if(aiPickOpp(f,pk,false)===old)again++;
    S.h2h[pairKey(f,old)]=[{wk:S.week-60,w:f.id,m:'UD',r:null}];let later=0;for(let i=0;i<600;i++)if(aiPickOpp(f,pk,false)===old)later++;
    const only=aiPickOpp(f,[old],false)===old;S.h2h[pairKey(f,old)]=[{wk:S.week-10,w:f.id,m:'UD',r:null}];const only2=aiPickOpp(f,[old],false)===old;
    const ch=R[0],cp=R.filter(x=>x!==ch&&x.rank<=12);let top5=0;for(let i=0;i<400;i++)if(aiPickOpp(ch,cp,true).rank<=5)top5++;
    return JSON.stringify({avg:dPick/400,uni:dUni/pk.length,again,later,only,only2,top5,n5:cp.filter(x=>x.rank<=5).length,nc:cp.length});})()`));
  ok(r.avg<r.uni,`Opponents close in rank are likelier (average gap ${r.avg.toFixed(1)} vs ${r.uni.toFixed(1)} picking at random)`);
  ok(r.again===0&&r.later>0,'No re-run of a fight from the last year; an old one can come round again');
  ok(r.only&&r.only2,'…unless there is nobody else');
  ok(r.top5/400>r.n5/r.nc+.1,`Champions go after the top five (${Math.round(r.top5/4)}% of picks; ${Math.round(r.n5/r.nc*100)}% of the pool)`);
  const w0=E('S.week');for(let i=0;i<6;i++)await adv(d,E);ok(E('S.week')===w0+6,'The world keeps fighting');

  console.log('Accessibility');
  E("setTab('home')");await sleep(80);
  const tab=d.querySelector('.tab[data-tab="rankings"]');
  ok(tab.getAttribute('role')==='tab'&&tab.getAttribute('tabindex')==='0','Tabs can be reached with the keyboard');
  tab.focus();tab.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await sleep(60);
  ok(E('activeTab')==='rankings','Enter opens a tab');
  await sleep(80);const row=d.querySelector('#stage tr[data-fid]')||d.querySelector('#stage [role="button"]');
  ok(row&&row.getAttribute('tabindex')==='0'&&row.getAttribute('role')==='button','Clickable rows and cards are buttons for screen readers');
  row.focus();row.dispatchEvent(new w.KeyboardEvent('keydown',{key:' ',bubbles:true}));await sleep(60);
  ok(d.getElementById('prof-bg').classList.contains('on'),'Space presses a focused row: the profile opens');
  ok(d.getElementById('prof-close').getAttribute('aria-label')==='Close'&&d.getElementById('prof-bg').getAttribute('role')==='dialog','Close buttons have names; pop-ups are dialogs');
  d.getElementById('prof-bg').classList.remove('on');
  ok(d.getElementById('set-btn').getAttribute('aria-label')&&d.getElementById('toasts').getAttribute('aria-live')==='polite','Icon buttons are named; toasts are announced');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
