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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg','promo-bg','pf-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;});window.withR=(x,fn)=>{const R=Math.random;Math.random=()=>x;try{return fn()}finally{Math.random=R}};
     window.ME=S.myF[0];window.OPP=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx&&!x.bookedOnCard);OPP.dirty=false;ME.dirty=false;`);

  console.log('1. Gym policy');
  E("setTab('staff')");await sleep(20);
  ok(d.querySelectorAll('#stage .dope-o').length===3&&/Commission tests only/.test(d.querySelector('#stage .dope-o.on').textContent),'Staff tab: three policies, starting on Commission tests only');
  d.querySelector('[data-dope="clean"]').click();await sleep(20);
  ok(E('dopePolicy()')==='clean'&&/Year-round testing/.test(d.querySelector('#stage .dope-o.on').textContent),'Adopted year-round testing');
  const c0=E('S.cash');E('dopeTick()');ok(E('S.finLog?S.finLog.slice(0,8).some(x=>/testing programme/.test(x.m||x.msg||x.l||JSON.stringify(x))):true')&&E('S.cash')<c0,'Programme costs '+(c0-E('S.cash'))+' a week for '+E('S.myF.length')+' fighters');

  console.log('2. In the ring');
  const r=JSON.parse(E(`(()=>{const mk=(id,c)=>({id,name:'T'+id,nat:NATIONS.find(n=>n.code===c),power:65,speed:65,chin:65,rating:65,styleKey:'BOXER_P',sk:{},morale:60,dIdx:0});const a=mk(1,'JP'),b=mk(2,'UK');a.dirty=true;b.dirty=false;let n=2500,h=0;for(let i=0;i<n;i++){if(simulate(a,b,{fa:a,fb:b,loc:{code:'MX',city:'Tijuana'}}).winner===a)h++;}return JSON.stringify({p:Math.round(h/n*100)})})()`));
  ok(r.p>=54&&r.p<=70,`A fighter who's using beats an equal clean fighter ${r.p}% of the time`);

  console.log('3. Caught: your fighter');
  E(`(()=>{S.dope.policy='lax';ME.dirty=true;ME.wins+=1;OPP.losses+=1;ME.hist=ME.hist||[];ME.hist.unshift({week:S.week,opp:OPP.name,r:'W',method:'UD'});
     window.F1={fa:ME,fb:OPP,isMine:true,isTitle:false,purse:40000,loc:{code:'US',city:'New York'}};window.W0=ME.wins;window.R0=S.rep;window.C0=S.cash;
     withR(.01,()=>dopeAfter(F1,{winner:ME,loser:OPP,method:'Unanimous Decision',loc:F1.loc}));})()`);
  ok(E('S.dopeQ.length')===1,'Sample sent to the lab — result due Week '+E('S.dopeQ[0].due'));
  E('S.week=S.dopeQ[0].due;dopeTick()');
  ok(E('ME.drugBan>S.week&&ME.wins===W0-1&&ME.hist[0].r==="NC"'),'Banned a year, win changed to No Contest: '+E('S.news.find(n=>/POSITIVE TEST/.test(n.msg)).msg').slice(0,100));
  ok(E('S.cash')<E('C0')-15000&&E('S.rep')<E('R0'),'Purse withheld, gym fined, reputation '+E('R0')+' → '+E('S.rep'));
  ok(E('!licence(ME,{code:"MX",city:"Tijuana"}).ok')&&/drug test/.test(E('licence(ME,{code:"MX",city:"Tijuana"}).why')),'No commission will license him: '+E('licence(ME,{code:"MX",city:"Tijuana"}).why'));

  console.log('4. Caught: the man who beat you');
  E(`(()=>{window.ME2=S.myF[1];const d=ME2.dIdx;window.OP2=S.fighters.find(x=>!x.myFighter&&x.dIdx===d&&!x.bookedOnCard&&x!==OPP);ME2.drugBan=0;OP2.drugBan=0;OP2.dirty=true;
     S.belts[d][0]={hId:OP2.id,hName:OP2.name,def:0,dIdx:d,org:'WBA',wonWeek:S.week,nextMand:S.week+40,interim:null};
     OP2.wins+=1;ME2.losses+=1;ME2.hist=ME2.hist||[];ME2.hist.unshift({week:S.week,opp:OP2.name,r:'L',method:'SD'});window.L0=ME2.losses;
     S.dopeQ=[{fid:OP2.id,oid:ME2.id,won:true,week:S.week,due:S.week,d,title:true,oHeld:['WBA'],purse:50000,mine:false,city:'London',comm:'British Boxing Board'}];dopeTick();})()`);
  ok(E('ME2.losses===L0-1&&S.belts[ME2.dIdx][0].hId===ME2.id'),'Loss overturned and the WBA reinstates your fighter: '+E('S.news.find(n=>/reinstates/.test(n.msg)).msg'));

  console.log('5. Enhanced testing');
  E(`S.dope.policy='clean';S.offers=[];genOffers();window.O=S.offers.find(o=>!o.forced);O.vadaAsk=false;O.vada=false;O.opp.dirty=true;`);
  E("setTab('offers')");await sleep(20);
  let i=E('S.offers.indexOf(O)');ok(!!d.querySelector(`[data-vada="${i}"]`),'Clean gyms can demand enhanced testing');
  E(`withR(.1,()=>demandTesting(O))`);ok(!E('S.offers.includes(O)'),'A dirty opponent walks away: '+E('S.news[0].msg'));
  E(`S.offers=[];genOffers();window.O=S.offers.find(o=>!o.forced);O.vadaAsk=false;O.vada=false;O.opp.dirty=false;demandTesting(O);O.eligible=true;O.loc={code:'US',city:'Atlantic City'};O.fighter.drugBan=0;O.fighter.retinaRisk=false;acceptOffer(O,true);`);
  ok(E('S.card.some(c=>c.vada&&c.fa===O.fighter)'),'Testing agreed and written into the fight');
  E(`(()=>{const c=S.card.find(c=>c.vada&&c.fa===O.fighter);window.CV=c;c.fb.dirty=true;c.fightWeek=S.week+2;window.C1=S.cash;withR(.1,prefightTests);})()`);
  ok(!E('S.card.includes(CV)')&&E('S.cash')>E('C1')&&E('CV.fb.drugBan>S.week'),'Opponent fails pre-fight testing: '+E('S.news[0].msg').slice(0,120));

  console.log('6. The programme at work');
  E(`(()=>{window.ME3=S.myF[2]||S.myF[1];ME3.drugBan=0;ME3.dirty=true;for(let i=0;i<60&&!ME3.drugBan;i++)dopeTick();})()`);
  ok(E('ME3.drugBan>S.week'),'Year-round testing catches a fighter out of competition: '+E('S.news.find(n=>/out of competition/.test(n.msg)).msg').slice(0,90));
  E(`S.dope.policy='lax';ME3.drugBan=0;ME3.dirty=true;showProfile(ME3)`);await sleep(20);
  ok(/Using — and you know it/.test(d.getElementById('prof-bg').textContent),'Look-the-other-way gyms know who is using');closeAll();
  E(`S.dope.policy='standard'`);

  console.log('7. Save, reload, play on');
  E('S.dopeQ=[{fid:OPP.id,oid:ME.id,won:false,week:S.week,due:S.week+1,d:0,title:false,oHeld:[],purse:0,mine:false,city:"x",comm:"y"}];saveGame()');
  const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('S.dope.policy==="standard"&&S.dopeQ.length===1'),'Policy and pending lab results survive a reload');
  for(let i=0;i<20;i++)await adv();ok(E('!S.dopeQ.length'),'Played 20 weeks → week '+E('S.week')+'; lab result resolved');
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('staff')");await sleep(20);for(let i=0;i<6;i++)await adv();ok(E('dopePolicy()')==='standard','Old save starts on Commission tests only and plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
