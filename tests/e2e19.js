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

  console.log('1. A life of his own');
  ok(E('S.myF.every(f=>lifeOf(f).bank>0)'),'Every fighter has a bank account, lifestyle, entourage and family: '+E('(()=>{const L=lifeOf(ME);return money(L.bank)+", "+LIFESTYLE[L.style].name+", "+L.ent+" in the entourage, "+FAMILY[L.fam]})()'));
  E('showProfile(ME)');await sleep(20);
  ok(/LIFE OUTSIDE THE RING/.test(d.getElementById('prof-bg').textContent),'Profile: life outside the ring');
  d.querySelector('[data-adv]').click();await sleep(20);ok(E('ME.life.adv')&&/DROP/.test(d.querySelector('[data-adv]').textContent),'Hired a financial adviser from the profile');closeAll();
  E('ME.life.adv=false');

  console.log('2. Money in, money out');
  E('ME.life.bank=10000;ME.life.style="lavish";ME.life.ent=4;ME.life.lastEarn=ME.earnings||0;ME.wage=150;withR(.99,lifeTick)');
  ok(E('ME.life.bank')===10000+120-4600,'A lavish week with four hangers-on: $10,000 → '+E('money(ME.life.bank)'));
  E('ME.earnings=(ME.earnings||0)+20000;withR(.99,lifeTick)');ok(E('ME.life.bank')>10000,'A purse lands: '+E('money(ME.life.bank)'));
  E('ME.life.bank=-3000;ME.life.broke=false;withR(.99,lifeTick)');ok(E('ME.life.broke'),E('S.news.find(n=>/broke/.test(n.msg)).msg'));
  const ask=JSON.parse(E('(()=>{const a=dealAsk(ME,"resign");ME.life.broke=false;const b=dealAsk(ME,"resign");ME.life.broke=true;return JSON.stringify({broke:a.bonus,ok:b.bonus,cb:a.maxCut,co:b.maxCut})})()'));
  ok(ask.broke<ask.ok||ask.ok===0,`Broke fighters come cheap: re-sign bonus ${ask.broke} vs ${ask.ok}, max cut ${ask.cb} vs ${ask.co}`);
  E('ME.life.bank=20000;withR(.99,lifeTick)');ok(!E('ME.life.broke'),'Back in the black');
  E('ME.life.adv=false;ME.life.style="flashy";ME.life.bank=50000;withR(.005,lifeTick)');ok(/tax bill/.test(E('S.news.slice(0,6).map(n=>n.msg).join()')),'No adviser, flashy lifestyle: '+E('S.news.find(n=>/tax bill/.test(n.msg)).msg'));

  console.log('3. Life happens');
  const types=['splurge','trouble','cousin','circus','wedding','baby','venture'];
  E('ME.life.bank=60000;ME.life.ent=6;ME.life.fam="single";S.lifeQ=[];');
  const seen=new Set();for(let i=0;i<80&&seen.size<5;i++){E('S.lifeQ=[];lifeEvent(ME)');seen.add(E('S.lifeQ[0]&&S.lifeQ[0].type'));}
  ok(seen.size>=4,'Events seen: '+[...seen].join(', '));
  E('S.lifeQ=[{id:++S.decSeq,type:"splurge",fid:ME.id,what:"a supercar",cost:20000,exp:S.week+2}]');E("setTab('inbox')");await sleep(20);
  ok(/WANTS TO BUY A SUPERCAR/.test(d.getElementById('stage').textContent),'Inbox: he wants to buy a supercar');
  E('window.B0=ME.life.bank;lifeChoice(S.lifeQ[0].id,"let")');ok(E('ME.life.bank')===E('B0')-20000,E('S.news[0].msg'));
  E('S.lifeQ=[{id:++S.decSeq,type:"trouble",fid:ME.id,exp:S.week+2}];ME.bookedOnCard=false;window.S0=ME.starPower||0;withR(.1,()=>lifeChoice(S.lifeQ[0].id,"leave"))');
  ok(E('(ME.starPower||0)<=S0&&ME.medSusp>S.week'),'Let the night-club incident play out: fined and suspended');
  E('ME.medSusp=0;S.lifeQ=[{id:++S.decSeq,type:"wedding",fid:ME.id,exp:S.week+2}];lifeChoice(S.lifeQ[0].id,"gift")');ok(E('ME.life.fam')==='married','Wedding: '+E('S.news[0].msg'));
  E('S.lifeQ=[{id:++S.decSeq,type:"venture",fid:ME.id,what:"restaurant",amt:20000,exp:S.week+2}];window.B1=ME.life.bank;lifeChoice(S.lifeQ[0].id,"back");S.lifeQ[0].due=S.week;withR(.1,lifeTick)');
  ok(/restaurant is a hit/.test(E('S.news.slice(0,5).map(n=>n.msg).join()')),E('S.news.find(n=>/restaurant/.test(n.msg)).msg'));
  E('S.lifeQ=[{id:++S.decSeq,type:"circus",fid:ME.id,exp:S.week}];ME.life.ent=6;withR(.99,lifeTick)');ok(E('ME.life.ent')===6&&!E('S.lifeQ.some(q=>q.type==="circus")'),'Unanswered: the matchmaker keeps the peace');

  console.log('4. Lifestyle in the gym');
  E('ME.life.ent=6;ME.life.style="lavish"');ok(E('lifeDistract(ME)')>2&&E('lifeWeightGain(ME)')>1.5,'Big entourage + lavish life: more camp distractions ×'+E('lifeDistract(ME)')+', piles on weight ×'+E('lifeWeightGain(ME)'));
  E('ME.life.broke=true;ME.age=36;ME.retireTalk=0;S.decisions=[];ME.bookedOnCard=false;careerTick([])');ok(!E('S.decisions.some(d=>d.type==="retire"&&d.fid===ME.id)'),'Broke at 36: he won\'t talk about retirement');

  console.log('5. Retirement and the comeback');
  E('window.RID=ME.id;window.RN=ME.name;ME.life.bank=5000;ME.life.broke=true;retireMine(ME)');
  ok(E('S.exMine.some(x=>x.id===RID)')&&/almost nothing/.test(E('S.news.slice(0,6).map(n=>n.msg).join()')),E('S.news.find(n=>/almost nothing/.test(n.msg)).msg').slice(0,90));
  E('S.week+=30;S.lifeQ=[];withR(.01,lifeTick)');ok(E('S.lifeQ.some(q=>q.type==="comeback")'),'Thirty weeks later he wants back in');
  E("setTab('inbox')");await sleep(20);ok(/WANTS A COMEBACK/.test(d.getElementById('stage').textContent),'Inbox: '+(d.getElementById('stage').textContent.match(/[A-Z ]+WANTS A COMEBACK/)||[''])[0]);
  E('S.myF=S.myF.slice(0,7);lifeChoice(S.lifeQ.find(q=>q.type==="comeback").id,"yes")');
  ok(E('S.myF.some(f=>f.id===RID)&&S.fighters.some(f=>f.id===RID)&&fById(RID).nat.code'),'He\'s back: '+E('S.news.find(n=>/is back/.test(n.msg)).msg'));
  E('retireMine(fById(RID));S.week+=40;S.lifeQ=[{id:++S.decSeq,type:"comeback",xid:RID,exp:S.week+3}];lifeChoice(S.lifeQ[0].id,"no")');
  ok(E('fById(RID)&&!fById(RID).myFighter'),E('S.news[0].msg'));

  console.log('6. Save, reload, play on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const sig=E('JSON.stringify(S.myF.map(f=>f.life&&f.life.bank))');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('JSON.stringify(S.myF.map(f=>f.life&&f.life.bank))')===sig,'Bank balances survive a reload');
  for(let i=0;i<25;i++)await adv();ok(true,'Played 25 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  for(let i=0;i<6;i++)await adv();ok(E('S.myF.every(f=>f.life)'),'Old save: fighters get a life and play on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
