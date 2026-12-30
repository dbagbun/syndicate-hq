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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg','promo-bg','pf-bg','wm-bg','camp-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;f.dirty=false;});window.withR=(x,fn)=>{const R=Math.random;Math.random=()=>x;try{return fn()}finally{Math.random=R}};window.ME=S.myF[0];`);

  console.log('1. The trainers');
  ok(E('trPool().length')===60,'60 trainers, e.g. '+E('trPool().slice(0,3).map(t=>t.name+" "+t.stars+"★ "+TR_PHIL[t.phil].name).join("; ")'));
  ok(E('trPool().filter(t=>t.aiId&&fById(t.aiId).trainerId===t.id).length')>=5,'The famous corners work with top AI fighters: '+E('(()=>{const t=trPool().find(t=>t.aiId);return t.name+" with "+fById(t.aiId).name})()'));

  console.log('2. Hiring and assigning');
  E("setTab('trainers')");await sleep(20);
  ok(d.querySelectorAll('#stage [data-trsel]').length===E('S.myF.length')&&d.querySelectorAll('#stage [data-trhire]').length===60,'Trainers page: a corner for each fighter, 60 to hire');
  const tid=E(`trPool().find(t=>!t.aiId&&t.stars===3&&TR_PHIL[t.phil].fits.includes(ME.styleKey||'BOXER_P'))?.id||trPool().find(t=>!t.aiId&&t.stars===3).id`);
  const c0=E('S.cash');d.querySelector(`[data-trhire="${tid}"]`).click();await sleep(20);
  ok(E(`trById(${tid}).hired`)&&c0-E('S.cash')===600,'Hired a 3★ trainer for $600');
  const sel=d.querySelector(`[data-trsel="${E('ME.id')}"]`);sel.value=String(tid);sel.dispatchEvent(new w.Event('change'));await sleep(20);
  ok(E(`ME.trainerId===${tid}&&ME.trBond>=30`),`${E('ME.name')} now works with ${E(`trById(${tid}).name`)} — bond ${E('ME.trBond')}, ${E(`fitLbl(trFit(trById(${tid}),ME))[0]`)}`);
  E(`S.myF.slice(1).forEach(f=>assignTrainer(f,${tid}));window.X={id:9999,name:'X Y',nat:NATIONS[0],styleKey:'SWARMER',myFighter:true};S.myF.push(X);`);
  ok(E(`assignTrainer(X,${tid})`)===(E(`S.myF.filter(f=>f.trainerId===${tid}).length`)<3),'Each trainer handles three fighters at most');
  E('S.myF=S.myF.filter(f=>f!==X)');
  const fee0=E('S.cash');E('trainerTick()');ok(fee0-E('S.cash')>=600,'Weekly fee charged');

  console.log('3. In the ring');
  const eng=JSON.parse(E(`(()=>{const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx&&!x.trainerId);const t=trOf(ME);t.phil='technician';const a=createFight(ME,o,null);const id=ME.trainerId;ME.trainerId=null;const b=createFight(ME,o,null);ME.trainerId=id;const k=a.fa===ME?'a':'b';
    return JSON.stringify({acc:[a.sides[k].accCamp.toFixed(3),b.sides[k].accCamp.toFixed(3)],rec:a.sides[k].trRec.toFixed(2)})})()`));
  ok(+eng.acc[0]>+eng.acc[1]&&+eng.rec>0,`Technician in the corner: accuracy ×${eng.acc[0]} vs ×${eng.acc[1]}, extra recovery ${eng.rec}`);
  E(`(()=>{const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx);startHUD(ME,o,{fa:ME,fb:o,isMine:true,purse:10000,loc:{code:'US',city:'Atlantic City'}},()=>{});})()`);await sleep(40);
  ok(d.getElementById('hud').textContent.includes(E('trById(ME.trainerId).name')+':'),'The corner talks with the trainer\'s voice: '+(d.getElementById('hud').textContent.match(new RegExp(E('trById(ME.trainerId).name')+':[^—]*'))||[''])[0].slice(0,90));
  d.getElementById('hud').classList.remove('on');
  ok(E(`(()=>{const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx);const fs=createFight(ME,o,null);const k=fs.fa===ME?'a':'b',ok_=k==='a'?'b':'a';fs.round=7;fs.maxR=12;for(let i=0;i<7;i++)fs.jR[0].push(k==='a'?{a:9,b:10}:{a:10,b:9});fs.sides[k].h=15;fs.sides[k].towel=1;const ev=[];withR(0,()=>cornerRetire(fs,x=>ev.push(x),7));window.RT=ev[0];return fs.method==='TKO'&&fs.stopReason==='Corner retirement'&&fs.winner===o})()`),'A beaten fighter is pulled out: '+E('RT.act'));
  ok(E('trainerDevMult(ME)')>1,'Develops faster in training: ×'+E('trainerDevMult(ME).toFixed(2)'));

  console.log('4. Bonds and splits');
  E(`(()=>{const o=S.fighters.find(x=>!x.myFighter);ME.trBond=50;trainerAfter({fa:ME,fb:o},{winner:ME,loser:o,method:'KO'});})()`);
  ok(E('ME.trBond')===58,'A KO win: bond 50 → '+E('ME.trBond'));
  E(`(()=>{const o=S.fighters.find(x=>!x.myFighter);ME.trBond=30;ME.lstreak=1;S.trCalls=[];withR(.1,()=>trainerAfter({fa:ME,fb:o},{winner:o,loser:ME,method:'Unanimous Decision'}));})()`);
  ok(E('S.trCalls.some(c=>c.type==="split"&&c.fid===ME.id)'),'Two losses and a weak bond: '+E('S.news[0].msg'));
  E("setTab('inbox')");await sleep(20);ok(/WANTS A NEW TRAINER/.test(d.getElementById('stage').textContent),'Inbox: back the trainer or make the change');
  E('trCall(S.trCalls[0].id,"change")');ok(!E('ME.trainerId'),'They part ways');

  console.log('5. Poachers and legends');
  E(`S.trCalls=[];withR(.001,trainerTick)`);ok(E('S.trCalls.some(c=>c.type==="poach")'),E('S.news.find(n=>/want/.test(n.msg)&&/raise/.test(n.msg)).msg'));
  const f1=E(`trById(S.trCalls[0].tid).fee`);E('trCall(S.trCalls[0].id,"match")');ok(E(`trById(${tid}).fee`)>f1,'Matched: fee $'+f1+' → $'+E(`trById(${tid}).fee`));
  E(`S.trCalls=[{id:++S.decSeq,type:'poach',tid:${tid},by:'Apex Boxing',exp:S.week+2}];trCall(S.trCalls[0].id,'leave')`);ok(!E(`trById(${tid}).hired`),'Let go: he leaves for Apex Boxing');
  const lg=E('trPool().find(t=>t.aiId&&t.stars===5).id');const ai=E(`trById(${lg}).aiId`);const c1=E('S.cash');
  E(`hireTrainer(trById(${lg}))`);ok(E(`trById(${lg}).hired&&!fById(${ai}).trainerId`)&&c1-E('S.cash')===E(`trById(${lg}).fee*12`),'Prised a 5★ legend away from '+E(`fById(${ai}).name`)+' for '+(c1-E('S.cash')));
  E(`assignTrainer(ME,${lg});trById(${lg}).yw=7;trById(${lg}).stars=4;S.week=104;trainerTick()`);
  ok(/Trainer of the Year/.test(E('S.news.find(n=>/Trainer of the Year/.test(n.msg)).msg'))&&E(`trById(${lg}).stars`)===5,E('S.news.find(n=>/Trainer of the Year/.test(n.msg)).msg'));
  E('showProfile(ME)');await sleep(20);ok(/🧢/.test(d.getElementById('prof-bg').textContent)&&d.getElementById('prof-bg').textContent.includes(E(`trById(${lg}).name`)),'Profile shows his trainer and bond');closeAll();

  console.log('6. Save, reload, play on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const sig=E('JSON.stringify([ME.trainerId,trPool().filter(t=>t.hired).map(t=>t.id)])');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('JSON.stringify([S.myF[0].trainerId,trPool().filter(t=>t.hired).map(t=>t.id)])')===sig,'Trainers and assignments survive a reload');
  for(let i=0;i<20;i++)await adv();ok(true,'Played 20 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('trainers')");await sleep(20);for(let i=0;i<6;i++)await adv();ok(E('trPool().length>=60'),'Old save gets the trainers and plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
