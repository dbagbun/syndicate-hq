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
     window.VEG={code:'US',city:'Las Vegas'};window.TJ={code:'MX',city:'Tijuana'};window.AC={code:'US',city:'Atlantic City'};window.TK={code:'JP',city:'Tokyo'};`);
  const L=x=>E(`(()=>{const r=${x};return r.ok?'ok':(r.fix?'medical':'refused')})()`);

  console.log('1. Commissions');
  ok(E('commOf(VEG).id')==='NV'&&E('commOf({code:"US",city:"New York"}).id')==='NY'&&E('commOf(TJ).id')==='MX'&&E('commOf({code:"UK",city:"London"}).name')==='British Boxing Board','US fights go to the state commission; elsewhere the national one');
  console.log('2. Licensing');
  E('window.F=S.myF[0];F.age=28;F.retinaRisk=false;F.eyeHist=false;F.koStreak=0;F.medSusp=0;F.lic={};F.licFail={};');
  ok(L('licence(F,VEG)')==='ok','Healthy 28-year-old: licensed in Nevada');
  E('F.retinaRisk=true');ok(L('licence(F,VEG)')==='refused'&&L('licence(F,AC)')==='refused'&&L('licence(F,TJ)')==='ok','Untreated retina: refused in Nevada and New Jersey, licensed in Tijuana — '+E('licence(F,VEG).why'));
  E('F.retinaRisk=false;F.eyeHist=true');ok(L('licence(F,TK)')==='refused'&&L('licence(F,AC)')==='ok','Retina repaired: Japan still refuses, New Jersey licenses him');
  E('F.eyeHist=false;F.age=41');ok(L('licence(F,VEG)')==='medical'&&L('licence(F,AC)')==='ok','Age 41: Nevada wants a medical, New Jersey doesn\'t');
  E('F.age=46');ok(L('licence(F,AC)')==='refused'&&L('licence(F,TJ)')==='ok','Age 46: too old for New Jersey, Mexico will still license him');
  E('F.age=28;F.medSusp=S.week+5');ok(L('licence(F,TJ)')==='refused'&&L('licence(F,TJ,S.week+6)')==='ok','Medical suspension honoured everywhere until it ends');
  E('F.medSusp=0');

  console.log('3. Offers');
  E(`(()=>{S.offers=[];genOffers();const o=S.offers.find(o=>o.fighter===F)||S.offers[0];window.O=o;window.F=o.fighter;F.retinaRisk=true;o.loc={...VEG};o.forced=false;o.isRematch=false;o.counter=false;o.purse=20000;o.eligible=true;})()`);
  E("setTab('offers')");await sleep(20);
  ok(/won't license/.test(d.getElementById('stage').textContent)&&d.querySelector('[data-reloc]'),'Offer flags it: '+d.querySelector('.of-lic.bad').textContent.replace(/\s+/g,' ').trim().slice(0,110));
  const i=E('S.offers.indexOf(O)');ok(d.querySelector(`[data-acc="${i}"]`).disabled,'ACCEPT is disabled');
  E('acceptOffer(O,true)');ok(!E('S.card.some(c=>c.fa===F||c.fb===F)'),'Signing is blocked');
  d.querySelector(`[data-reloc="${i}"]`).click();await sleep(20);
  ok(E('O.relocated&&O.purse===18000&&licence(F,O.loc).ok'),'Moved to '+E('O.loc.city')+' ('+E('commOf(O.loc).name')+'), purse $18,000');
  E('acceptOffer(O,true)');ok(E('S.card.some(c=>(c.fa===F||c.fb===F)&&c.loc.city===O.loc.city)'),'Now it signs');
  E('F.retinaRisk=false;S.card=S.card.filter(c=>c.fa!==F&&c.fb!==F);F.bookedOnCard=false;');

  console.log('4. Medicals');
  E('F.age=41;F.lic={};F.licFail={};S.offers=[];genOffers();window.O=S.offers.find(o=>o.fighter===F)||S.offers[0];window.F=O.fighter;F.age=41;F.lic={};F.licFail={};O.loc={...VEG};O.eligible=true;O.forced=false;');
  E("setTab('offers')");await sleep(20);
  const j=E('S.offers.indexOf(O)');ok(!!d.querySelector(`[data-med="${j}"]`),'Over-40 offer in Vegas: '+d.querySelector(`[data-med="${j}"]`)?.textContent);
  E('window.__R0=Math.random;Math.random=()=>.1');d.querySelector(`[data-med="${j}"]`).click();E('Math.random=__R0');await sleep(20);
  ok(E('licence(F,VEG,O.fw).ok&&F.lic.NV>S.week'),'Passed the Nevada medical: '+E('S.news[0].msg'));
  E('F.lic={};withR(.99,()=>takeMedical(F,VEG))');ok(E('licence(F,VEG,O.fw).ok')===false&&/can't reapply/.test(E('licence(F,VEG,O.fw).why')),'Failed medical: '+E('licence(F,VEG,O.fw).why'));
  E('F.age=28;F.licFail={};');

  console.log('5. Suspensions and scans');
  E(`(()=>{const o=S.fighters.find(x=>!x.myFighter);F.koStreak=0;const f={fa:F,fb:o,isMine:true,purse:10000,loc:{code:'US',city:'New York'}};commAfter(f,{winner:o,loser:F,method:'KO',loc:f.loc});})()`);
  ok(E('F.medSusp===S.week+11&&F.coolUntil>=F.medSusp'),E('S.news[0].msg'));
  E(`(()=>{const o=S.fighters.find(x=>!x.myFighter);const f={fa:F,fb:o,isMine:true,purse:10000,loc:{code:'UK',city:'London'}};commAfter(f,{winner:o,loser:F,method:'TKO',loc:f.loc});})()`);
  ok(E('F.scanPending&&licence(F,AC,S.week+30).ok===false&&licence(F,TJ,S.week+30).ok'),'Second KO in a row: brain scan required — lax commissions still license him');
  E("setTab('inbox')");await sleep(20);
  ok(/NEEDS A BRAIN SCAN/.test(d.getElementById('stage').textContent),'Inbox: brain scan decision');
  E('withR(.5,()=>takeScan(F))');ok(!E('F.scanPending')&&!E('F.strictBan'),'Clear scan: '+E('S.news[0].msg'));
  E('F.scanPending=true;withR(.95,()=>takeScan(F))');ok(E('F.strictBan&&!licence(F,AC,S.week+30).ok&&licence(F,TJ,S.week+30).ok'),'Abnormal scan: lax commissions only');
  E('F.strictBan=false;F.medSusp=0;F.koStreak=0;F.coolUntil=S.week;');

  console.log('6. In the ring and at the gate');
  ok(E(`(()=>{const o=S.fighters.find(x=>!x.myFighter);const fs=createFight(F,o,{fa:F,fb:o,loc:{code:'US',city:'New York'}});return fs.docQ===1.3&&fs.comm==='NY'})()`),'New York fight: cautious doctors (×1.3 cut stoppages)');
  const stops=JSON.parse(E(`(()=>{const mk=(id)=>({id,name:'T'+id,nat:NATIONS.find(n=>n.code==='JP'),power:68,speed:60,chin:60,rating:63,styleKey:'BOXER_P',sk:{},morale:60,dIdx:0,dirty:false});const a=mk(1),b=mk(2);b.nat=NATIONS.find(n=>n.code==='UK');
    const run=loc=>{let s=0;for(let i=0;i<3000;i++){const r=simulate(a,b,{fa:a,fb:b,loc});if(/Referee|doctor/.test(r.stopReason))s++;}return s};return JSON.stringify({ny:run({code:'US',city:'New York'}),mx:run({code:'MX',city:'Tijuana'})})})()`));
  ok(stops.ny>stops.mx,`Referee and doctor stoppages: ${(stops.ny/30).toFixed(1)}% under New York rules vs ${(stops.mx/30).toFixed(1)}% in Tijuana`);
  const tax=E(`(()=>{const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===F.dIdx);const v=VENUES[2];const f={fa:F,fb:o,isMine:true,isTitle:false,purse:10000,venue:v,attend:2000,revenue:110000,rentPaid:true,promoter:'player',loc:{...VEG},fightWeek:S.week};const r=simulate(F,o,f);const st=settleFight(f,r);const l=st.lines.find(x=>/gate tax/.test(x.l));return l?l.l+' '+l.v:'none'})()`);
  ok(/Nevada commission — gate tax 6%/.test(tax),'Own promotion pays the gate tax: '+tax);

  console.log('7. Promote and pre-fight');
  E('S.rep=40;F.retinaRisk=true;F.bookedOnCard=false;F.coolUntil=S.week;F.weightCamp=0;F.injury=null;S.myF.forEach(f=>{if(f!==F)f.bookedOnCard=true});');
  d.getElementById('promote-btn').click();await sleep(20);d.querySelector('#promo-body [data-vi]').click();
  const fi=[...d.querySelectorAll('#promo-body [data-fi]')][0];
  if(fi){fi.click();await sleep(10);
    const btns=[...d.querySelectorAll('[data-loc]')];
    ok(btns.some(b=>b.disabled)&&btns.some(b=>!b.disabled&&b.classList.contains('on')),'Where: '+btns.map(b=>b.textContent.trim()+(b.disabled?' [x]':'')).join(' | '));
    ok(/won't license|Lax/.test(d.getElementById('promo-confirm').textContent),'Booking box names the commission: '+(d.getElementById('promo-confirm').textContent.match(/🩺[^\n]*/)||[''])[0].trim().slice(0,80));
  } else ok(false,'no fight');
  closeAll();E('F.retinaRisk=false;S.myF.forEach(f=>f.bookedOnCard=false)');
  E(`(()=>{const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===F.dIdx);showPreFight(F,o,{fa:F,fb:o,isMine:true,purse:10000,loc:{code:'JP',city:'Tokyo'}},()=>{})})()`);await sleep(20);
  ok(/Japan Boxing Commission/.test(d.getElementById('pf-body').textContent),'Pre-fight: '+(d.getElementById('pf-body').textContent.match(/COMMISSION.{0,140}/)||[''])[0].replace(/\s+/g,' '));
  closeAll();E("setTab('officials')");await sleep(20);
  ok(d.querySelectorAll('#stage .comm-t tbody tr').length===29,'Officials tab lists all 29 commissions');
  E('showProfile(F)');await sleep(20);ok(/Licensed/.test(d.getElementById('prof-bg').textContent),'Profile shows licence status');closeAll();

  console.log('8. Save, reload, play on');
  E('F.eyeHist=true;F.lic={NV:S.week+40};saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('S.myF.some(f=>f.eyeHist&&f.lic&&f.lic.NV)'),'Licence records survive a reload');
  for(let i=0;i<20;i++)await adv();ok(true,'Played 20 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('S.offers=[];genOffers();saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('offers')");await sleep(20);for(let i=0;i<6;i++)await adv();ok(true,'Old save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
