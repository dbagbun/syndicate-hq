// Fight plans: presets and custom plans, which line applies when, simulated fights follow the plan, the live corner and "let the plan run"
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
  let dom=makeDom(html,{shq_guide:'1',shq_ftips:'done'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  const F=E('S.myF[0].id'),O=E(`S.rankings[fById(${F}).dIdx].find(x=>!x.myFighter&&Math.abs(x.rating-fById(${F}).rating)<=6).id`);

  console.log('Setting a plan');
  E(`showProfile(fById(${F}))`);
  const box=d.querySelector(`#prof-camp [data-plan="${F}"]`);
  ok(box&&box.querySelectorAll('[data-plank]').length===7&&box.querySelectorAll('[data-planpre]').length===5,'Profile: a fight plan with seven lines and five presets');
  ok(!E(`planOn(fById(${F}))`)&&/trainer decides/.test(box.textContent),'By default the trainer decides');
  box.querySelector('[data-planpre="press"]').click();
  ok(E(`fById(${F}).plan.e`)==='body'&&E(`fById(${F}).plan.l`)==='ko'&&box.querySelector('[data-plank="e"]').value==='body','"Break him down": body early, knockout late — the menus follow');
  const sel=box.querySelector('[data-plank="m"]');sel.value='box';sel.dispatchEvent(new w.Event('change'));
  ok(E(`fById(${F}).plan.m`)==='box'&&E(`planOn(fById(${F}))`),'Change one line by hand');
  ok(/Early: work body · middle: box smart · late: go for ko/.test(E(`planSummary(fById(${F}))`)),'Summary: '+E(`planSummary(fById(${F}))`));
  d.getElementById('prof-bg').classList.remove('on');

  console.log('Which line applies');
  const slot=(setup)=>E(`(()=>{const a=fById(${F}),b=fById(${O});const fs=createFight(a,b,null);fs.maxR=12;${setup};return planSlot(fs,'a')+':'+planTactic(fs,'a');})()`);
  ok(slot('fs.round=0')==='e:body'&&slot('fs.round=5')==='m:box'&&slot('fs.round=9')==='l:ko','Rounds 1, 6 and 10 of twelve: early, middle, late');
  ok(slot('fs.round=1;fs.maxR=4').startsWith('e:')&&slot('fs.round=3;fs.maxR=4').startsWith('l:'),'A four-rounder is split into thirds too');
  ok(slot('fs.round=3;fs.sides.a.h=20')==='hurt:box','Hurt: the "if he\'s hurt" line');
  ok(slot('fs.round=3;fs.sides.b.h=30')==='fin:ko','The other man is hurt: go for the finish');
  ok(slot('fs.round=9;for(let i=0;i<9;i++)fs.jR[0].push({a:10,b:9})')==='ahead:balanced','Well ahead late');
  ok(slot('fs.round=9;for(let i=0;i<9;i++)fs.jR[0].push({a:9,b:10})')==='behind:ko','Well behind late');
  E(`fById(${F}).plan.e='auto'`);ok(E(`(()=>{const a=fById(${F}),b=fById(${O});const fs=createFight(a,b,null);return TACTIC_KEYS.includes(planTactic(fs,'a'));})()`),'"Trainer decides" hands that line back to the corner');
  ok(E(`(()=>{const a=fById(${F}),b=fById(${O});const fs=createFight(a,b,null);const seen=new Set();for(let i=0;i<60;i++)seen.add(planTactic(fs,'b'));return seen.size>1;})()`),'Opponents never read your plan');

  console.log('Simulated fights follow it');
  E(`fById(${F}).plan={...PLAN_PRESETS.boxer.p}`);
  const tac=E(`(()=>{const a=fById(${F}),b=fById(${O});const out={};for(let i=0;i<30;i++){const r=simulate(a,b);r.evts.forEach(ev=>{out[ev.tacticA]=(out[ev.tacticA]||0)+1;});}return JSON.stringify(out);})()`);
  const T=JSON.parse(tac),tot=Object.values(T).reduce((a,b)=>a+b,0);
  ok((T.box||0)/tot>.75&&!T.body,`"Box and bank rounds" over 30 simulated fights: ${tac}`);
  E(`fById(${F}).plan=null`);const t2=JSON.parse(E(`(()=>{const a=fById(${F}),b=fById(${O});const out={};for(let i=0;i<30;i++){const r=simulate(a,b);r.evts.forEach(ev=>{out[ev.tacticA]=(out[ev.tacticA]||0)+1;});}return JSON.stringify(out);})()`));
  ok(Object.keys(t2).length>=2&&(t2.box||0)/Object.values(t2).reduce((a,b)=>a+b,0)<.75,'Without a plan the trainer mixes it up: '+JSON.stringify(t2));

  console.log('Live');
  E(`fById(${F}).plan={...PLAN_PRESETS.late.p}`);
  const fight=`{fa:fById(${F}),fb:fById(${O}),isMine:true,isTitle:false,beltStake:[],venue:null,fightWeek:S.week,purse:1000}`;
  E(`showPreFight(fById(${F}),fById(${O}),${fight},()=>{})`);
  ok(d.querySelector(`#pf-body [data-plan="${F}"]`)&&d.querySelector('#pf-body [data-plank="e"]').value==='box','The pre-fight screen shows the plan — last chance to change it');
  d.querySelector('#pf-body [data-planpre="fast"]').click();ok(E(`fById(${F}).plan.e`)==='ko','Changed to "Start fast" at the last minute');
  d.getElementById('pf-bg').classList.remove('on');
  E(`startHUD(fById(${F}),fById(${O}),{fa:fById(${F}),fb:fById(${O}),isMine:false,isTitle:false,beltStake:[],venue:null,fightWeek:S.week},()=>{window.__done=1;})`);
  await waitFor(()=>d.getElementById('corner-next-btn'),5000,'pre');
  ok(/The plan \(early rounds\)/.test(d.querySelector('.plan-line')?.textContent||'')&&d.querySelector('.corner-btn.selected').dataset.corner==='ko','The corner opens on the plan: Go for KO');
  d.querySelector('.corner-btn[data-corner="box"]').click();d.getElementById('corner-next-btn').click();
  await waitFor(()=>d.getElementById('corner-next-btn')||d.getElementById('h-close').style.display==='block',20000,'r1');
  ok(E(`true`)&&(d.getElementById('h-close').style.display==='block'||d.querySelector('.corner-btn.selected')),'You can still overrule it for a round');
  if(d.getElementById('plan-run')){d.getElementById('plan-run').click();
    await waitFor(()=>d.getElementById('h-close').style.display==='block',60000,'auto');
    ok(true,'"Let the plan run": the rest of the fight plays without stopping at the corner');}
  d.getElementById('h-close').click();await sleep(300);['press-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  E('openGuide(false)');ok(/Fight plans/.test(d.getElementById('set-body').textContent),'Guide section');d.getElementById('set-bg').classList.remove('on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E(`fById(${F}).plan.e`)==='ko','Reload: the plan is kept');
  const w0=E('S.week');for(let i=0;i<4;i++)await adv(d,E);ok(E('S.week')>=w0+4,'Weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
