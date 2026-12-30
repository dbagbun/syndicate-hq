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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg','promo-bg','pf-bg','wm-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;});window.withR=(x,fn)=>{const R=Math.random;Math.random=()=>x;try{return fn()}finally{Math.random=R}};
     window.ME=S.myF.find(f=>f.dIdx>0)||S.myF[0];if(ME.dIdx===0)ME.dIdx=6;`);

  console.log('1. Walk-around weights');
  ok(E('S.fighters.every(f=>walkLb(f)>0)'),'Everyone has a walk-around weight, e.g. '+E('S.fighters.slice(0,4).map(f=>f.name+" "+DIVS[f.dIdx].abbr+" "+weightTag(f)).join("; ")'));
  const dist=JSON.parse(E(`(()=>{const c={};S.fighters.filter(f=>divLimit(f.dIdx)).forEach(f=>{const l=cutLbl(cutPct(f))[0];c[l]=(c[l]||0)+1});return JSON.stringify(c)})()`));
  ok(dist['Normal cut']>(dist['Brutal cut']||0),'Most fighters make a normal cut: '+JSON.stringify(dist));
  E('ME.walkLb=Math.round(divLimit(ME.dIdx)*1.15*2)/2');
  ok(E('cutPct(ME)')>=14,`${E('ME.name')}: ${E('weightTag(ME)')} → ${E('cutLbl(cutPct(ME))[0]')}`);
  ok(E('weightMissChance(ME,null)')>E('(()=>{const w=ME.walkLb;ME.walkLb=divLimit(ME.dIdx)*1.08;const r=weightMissChance(ME,null);ME.walkLb=w;return r})()'),'A brutal cut raises the chance of missing weight: '+Math.round(E('weightMissChance(ME,null)')*100)+'%');

  console.log('2. In the ring');
  const r=JSON.parse(E(`(()=>{if(!S.belts)return '{}';const mk=(id,c,p)=>({id,name:'T'+id,nat:NATIONS.find(n=>n.code===c),power:65,speed:65,chin:65,rating:65,styleKey:'BOXER_P',sk:{},morale:60,dIdx:6,walkLb:Math.round(147*(1+p/100)*2)/2,dirty:false});
    const run=(p,cl)=>{const a=mk(1,'JP',p),b=mk(2,'UK',8);let w=0;for(let i=0;i<2500;i++){if(simulate(a,b,{fa:a,fb:b,loc:{code:'MX',city:'Tijuana'},rehyd:cl}).winner===a)w++;}return Math.round(w/25)};
    return JSON.stringify({normal:run(9,false),brutal:run(16,false),brutalClause:run(16,true)})})()`));
  ok(r.normal>r.brutal&&r.brutal>r.brutalClause,`Vs a normal cutter: normal cut wins ${r.normal}%, brutal cut ${r.brutal}%, brutal cut under a rehydration clause ${r.brutalClause}%`);

  console.log('3. Offers and the weigh-in');
  E(`S.offers=[];genOffers();window.O=S.offers.find(o=>!o.forced&&!o.isTitle&&divLimit(o.fighter.dIdx));O.opp.walkLb=Math.round(divLimit(O.opp.dIdx)*1.14*2)/2;O.purse=20000;O.vada=false;O.vadaAsk=false;`);
  E("setTab('offers')");await sleep(20);const i=E('S.offers.indexOf(O)');
  ok(/Brutal cut/.test(d.getElementById('ofr-'+i).textContent),'Offer shows both cuts: '+d.querySelector(`#ofr-${i} .of-wt`).textContent.trim());
  const cb=d.querySelector(`[data-rehyd="${i}"]`);ok(!!cb,'Rehydration clause offered against a big cutter');
  cb.checked=true;cb.dispatchEvent(new w.Event('change'));await sleep(20);
  ok(/\$19,000/.test(d.getElementById('ofr-'+i).textContent),'Purse shown drops 5% to $19,000');
  E('O.eligible=true;O.loc={code:"US",city:"Atlantic City"};O.fighter.drugBan=0;O.fighter.retinaRisk=false;O.fighter.medSusp=0;acceptOffer(O,true)');
  ok(E('S.card.some(c=>c.rehyd&&c.fa===O.fighter)'),'Clause written into the fight');
  E(`window.FC=S.card.find(c=>c.rehyd&&c.fa===O.fighter);FC.fightWeek=S.week+1;startFightWeek(FC,false);FC.fw.pullout=null;FC.fw.press={};FC.fw.faceoff={};openFightWeek(FC)`);await sleep(20);
  ok(/walks around at/.test(d.getElementById('fw-body').textContent)&&/rehydration clause is in force/.test(d.getElementById('fw-body').textContent),'Weigh-in: '+(d.getElementById('fw-body').textContent.match(/\S+ \S+ walks around at[^.]*\.[^.]*\./)||[''])[0]);
  closeAll();
  ok(E('rehydOn({fa:S.fighters[0],fb:S.fighters[1],titleType:"vacant",orgIdx:2})'),'IBF title fights always carry the clause');

  console.log('4. The opponent misses weight');
  E(`(()=>{const c=FC;c.fightWeek=S.week;const opp=c.fb;opp.walkLb=Math.round(divLimit(opp.dIdx)*1.16*2)/2;window.C0=S.cash;withR(.01,()=>oppWeightMiss(c,c.fa));})()`);
  ok(E('FC.oppMiss&&FC.missB')&&E('S.cash')>E('C0'),'He comes in heavy: '+E('S.news.find(n=>/misses weight/.test(n.msg)).msg'));
  E(`(()=>{const d=ME.dIdx;window.CH=S.fighters.find(x=>!x.myFighter&&x.dIdx===d);S.belts[d][1]={hId:CH.id,hName:CH.name,def:0,dIdx:d,org:'WBC',wonWeek:1,nextMand:S.week+40,interim:null};
    window.TF={fa:ME,fb:CH,isMine:true,isTitle:true,beltStake:[0,1,2,3],purse:50000,fightWeek:S.week,loc:{code:'US',city:'Las Vegas'}};withR(.01,()=>oppWeightMiss(TF,ME));})()`);
  ok(E('!S.belts[ME.dIdx][1]&&TF.vacantOn&&TF.vacantOn.eligible===ME.id'),'Champion misses: stripped at the scale — only your fighter can win the belt');

  console.log('5. Moving divisions');
  E('openWM(ME)');await sleep(20);
  ok(/cut/.test(d.getElementById('wm-body').textContent),'Division move shows the cut for each division: '+[...d.querySelectorAll('#wm-body .vc-meta')].slice(0,3).map(x=>x.textContent.trim()).join(' | '));
  closeAll();
  E('ME.age=30;ME.wtNag=0;ME.bookedOnCard=false;for(let i=0;i<200;i++)weightTick()');
  ok(E('S.news.some(n=>/time to think about moving up/.test(n.msg))'),E('S.news.find(n=>/moving up/.test(n.msg)).msg'));
  E('showProfile(ME)');await sleep(20);ok(/walks [\d.]+ · cuts/.test(d.getElementById('prof-bg').textContent),'Profile shows his weight and cut');closeAll();

  console.log('6. Save, reload, play on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const sig=E('JSON.stringify(S.myF.map(f=>f.walkLb))');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('JSON.stringify(S.myF.map(f=>f.walkLb))')===sig,'Walk-around weights survive a reload');
  for(let i=0;i<20;i++)await adv();ok(true,'Played 20 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('offers')");await sleep(20);for(let i=0;i<6;i++)await adv();ok(E('S.myF.every(f=>walkLb(f)>0)'),'Old save: fighters get weights and play on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
