// Onboarding: welcome card per mode, the Getting started checklist, Show me, the mode-aware guide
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
async function start(mode,extra){
  const dom=makeDom(html,{});const w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  if(mode!=='stable')d.querySelector(`[data-mode="${mode}"]`).click();
  if(extra)extra(d);
  d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start '+mode);
  await waitFor(()=>d.getElementById('set-bg').classList.contains('on'),4000,'welcome '+mode);
  return {dom,w,d,E};
}
(async()=>{
  console.log('Stable');
  let {dom,w,d,E}=await start('stable',d=>d.querySelector('[data-roster="classic"]').click());
  ok(/WELCOME — YOUR GYM/.test(d.getElementById('set-title').textContent)&&!!d.getElementById('ob-go'),'First launch: a short welcome for your mode');
  d.getElementById('ob-go').click();
  ok(!d.getElementById('set-bg').classList.contains('on')&&w.localStorage.getItem('shq_guide')==='1','Let\'s go: closed, and it won\'t show again');
  E("setTab('home')");
  ok(!!d.querySelector('.ob-card')&&/1\/5/.test(d.querySelector('.ob-top').textContent),'Getting started on Home: 1/5 (the classic three are already signed)');
  ok(/Accept a fight offer/.test(d.querySelector('.ob-list li.cur').textContent),'Next step: accept a fight offer');
  d.querySelector('[data-obgo]').click();await sleep(150);
  ok(E('activeTab')==='offers'&&E('!!obLastFlash&&obLastFlash.matches("[data-acc]")'),'Show me: opens Offers and highlights an Accept button');
  E('S.offers.filter(o=>o.eligible).slice(0,1).forEach(o=>acceptOffer(o,true))');E("setTab('home')");
  ok(/2\/5/.test(d.querySelector('.ob-top').textContent),'Accepting a fight ticks the step off');
  E('S.cash+=1e6');E("setTab('staff')");d.querySelector('[data-sthire]').click();
  E("facBuild('sc')");E('S.totalWins=1');
  E("setTab('home')");
  ok(!d.querySelector('[data-obgo]')&&/5\/5/.test(d.querySelector('.ob-top').textContent)&&E('S.ob.finished')&&E('S.news.some(n=>/Getting started: all done/.test(n.msg))'),'Staff hired, facility started, a win: checklist complete');
  d.getElementById('ob-hide').click();
  ok(!d.querySelector('.ob-card')&&/Next:/.test(d.querySelector('.ob-next').textContent),'Hidden: a one-line "Next:" hint instead');
  E('openGuide(false)');const gt=d.getElementById('set-body').textContent;
  ok(/Build a stable/.test(gt)&&/Building the gym/.test(gt)&&!/Promotion mode/.test(gt)&&!/Your team \(Boxer mode\)/.test(gt),'The guide shows Stable sections, not the other modes\'');
  d.getElementById('ob-again').click();
  ok(!E('S.ob.hidden')&&!!d.querySelector('.ob-card'),'"Bring the checklist back" from the guide');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.ob.finished')&&!E('S.ob.hidden'),'Reload: checklist state kept');
  ok(E('(()=>{const o=S.ob;S.ob=undefined;const wk=S.week;S.week=30;const h=obState().hidden;S.week=wk;S.ob=o;return h;})()'),'Careers already under way (an old save past week 12) don\'t get the checklist');
  dom.window.close();

  console.log('Empty stable');
  ({dom,w,d,E}=await start('stable'));d.getElementById('ob-go').click();E("setTab('home')");
  d.querySelector('[data-obgo]').click();await sleep(150);
  ok(E('activeTab')==='market'&&E('mktF.sort')==='cheap'&&E('!!obLastFlash&&obLastFlash.matches("[data-mk]")'),'Show me "Sign a fighter": the market, cheapest first, a Negotiate button highlighted');
  dom.window.close();

  console.log('Boxer (pro start)');
  ({dom,w,d,E}=await start('boxer',d=>{d.querySelector('[data-bxstart="pro"]').click();d.getElementById('bx-name').value='Danny Bevan';}));
  ok(/WELCOME — YOUR CAREER/.test(d.getElementById('set-title').textContent),'Boxer welcome');
  d.getElementById('ob-go').click();
  ok(E('obSteps().length')===5&&E('obSteps()[0].id')==='offer','Five Boxer steps, starting with picking a fight');
  E('meF().trainPts=5');E('obSteps().find(s=>s.id==="train").go()');await sleep(150);
  ok(d.getElementById('prof-bg').classList.contains('on')&&E('!!obLastFlash&&obLastFlash.matches("[data-attr]")'),'Show me "training points": your profile, a +1 button highlighted');
  d.querySelector('[data-attr]').click();ok(E('obSteps().find(s=>s.id==="train").done()'),'Spending a point ticks it off');
  d.getElementById('prof-bg').classList.remove('on');
  E("setTab('team')");ok(E('obSteps().find(s=>s.id==="team").done()'),'Visiting Team ticks "Meet your team"');
  E('openGuide(false)');const bg=d.getElementById('set-body').textContent;
  ok(/Your team \(Boxer mode\)/.test(bg)&&!/Build a stable/.test(bg)&&!/Running the promotion/.test(bg),'Boxer guide: Boxer sections only');
  dom.window.close();

  console.log('Boxer (amateur start)');
  ({dom,w,d,E}=await start('boxer',d=>{d.getElementById('bx-name').value='Danny Bevan';}));
  ok(/WELCOME — THE AMATEURS/.test(d.getElementById('set-title').textContent)&&E('obModeKey()')==='am','Amateur welcome');
  d.getElementById('ob-go').click();E("setTab('home')");
  ok(/Enter a tournament/.test(d.querySelector('.ob-list li.cur').textContent),'First step: enter a tournament');
  d.querySelector('[data-obgo]').click();await sleep(150);
  const ame=E('obLastFlash&&obLastFlash.matches("[data-ame]")')?d.querySelector('[data-ame]'):null;ok(!!ame,'Show me highlights an Enter button');
  if(ame){ame.click();E("setTab('home')");ok(E('obSteps()[0].done()'),'Entered: ticked off');}
  dom.window.close();

  console.log('Promotion');
  ({dom,w,d,E}=await start('promo',d=>d.querySelector('[data-prroster="founding"]').click()));
  ok(/WELCOME — YOUR PROMOTION/.test(d.getElementById('set-title').textContent),'Promotion welcome');
  d.getElementById('ob-go').click();E("setTab('home')");
  ok(!!d.querySelector('.ob-card')&&E('obSteps()[0].done()')&&/Book your first card/.test(d.querySelector('.ob-list li.cur').textContent),'Founding roster signed: next, book a card');
  d.querySelector('[data-obgo]').click();await sleep(150);
  ok(E('activeTab')==='event'&&E('!!obLastFlash&&obLastFlash.id==="pr-auto"'),'Show me: the Event page, the matchmaker highlighted');
  d.getElementById('pr-auto').click();E("setTab('company')");E("setTab('home')");
  ok(E('obSteps().filter(s=>s.done()).length')===3,'Card booked and the Company page seen: 3/5');
  E('openGuide(false)');const pg=d.getElementById('set-body').textContent;
  ok(/Running the promotion/.test(pg)&&!/Build a stable/.test(pg),'Promotion guide: Promotion sections');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
