// Empty starts: a Stable and a Promotion begin with nobody — you sign or scout your own fighters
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
async function advP(d,E,watch){
  E('advWeek()');await sleep(15);
  if(d.getElementById('fn-bg').classList.contains('on')&&d.getElementById('pr-sim'))d.getElementById(watch?'pr-watch':'pr-sim').click();
  await sleep(10);
}
(async()=>{
  let dom=makeDom(html,{shq_guide:'1'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');

  console.log('An empty gym');
  ok(d.querySelector('[data-roster="none"]').classList.contains('on'),'Starting with nobody is the default');
  d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),10000,'start');
  ok(E('S.myF.length')===0&&E('S.cash')===27000,'No fighters, and $27,000 (15,000 + 12,000) to find some');
  ok(/Your gym is empty/.test(d.getElementById('stage').textContent)&&d.getElementById('hp-market')&&d.getElementById('hp-scout'),'Home says the gym is empty, with Find fighters and Scout buttons');
  ok(E('buildInbox().some(i=>/NO FIGHTERS/.test(i.title))'),'Inbox: your gym has no fighters');
  ok(/No fighters yet/.test(d.getElementById('stable-list').textContent),'Left panel tells you how to sign someone');
  E('setTab("home")');d.getElementById('hp-scout').click();await sleep(20);
  ok(E('S.finLog.some(f=>/Scouting fee/.test(f.msg))'),'Scouting costs $1,000');
  const sc=E('JSON.stringify((f=>f&&{age:f.age,up:potOf(f)-f.rating,belts:getBelts(f.id).length})(S.fighters.find(f=>d0.textContent.includes(f.name))))'.replace('d0','document.getElementById("prof-name")'));
  const s=JSON.parse(sc);ok(s&&s.age<=26&&s.up>=6&&!s.belts,'The scout finds a young prospect with room to grow, not a champion: '+sc);
  d.getElementById('prof-bg').classList.remove('on');
  // sign a cheap free agent through the real deal screen
  const fid=E(`S.fighters.filter(f=>!f.myFighter&&!f.stable&&f.rank>=30&&f.rank<=70&&f.age<=30).sort((a,b)=>fighterAsk(a,'sign').bonus-fighterAsk(b,'sign').bonus)[0].id`);
  let signed=false;for(let i=0;i<8&&!signed;i++){E(`openDeal(fById(${fid}),'sign');dealState.offer.bonus=Math.round(dealState.ask.bonus*1.3/500)*500;submitDeal();`);signed=E(`fById(${fid}).myFighter`);if(!signed)E('closeDeal()');}
  ok(signed&&E('S.myF.length')===1,'Signed a free agent for '+E(`money(fighterAsk(fById(${fid}),'sign').bonus)`)+' up front');
  E('closeDeal&&document.getElementById("deal-bg").classList.contains("on")&&closeDeal()');
  ok(!E('buildInbox().some(i=>/NO FIGHTERS/.test(i.title))'),'The empty-gym warning is gone');
  E('genOffers()');ok(E(`S.offers.some(o=>o.fighter.id===${fid})`)||E(`fById(${fid}).coolUntil>S.week`),'Offers start coming for your fighter');
  // a few months with one cheap fighter: the gym survives
  for(let i=0;i<26;i++){
    E(`(()=>{const o=S.offers.find(x=>x.eligible&&!x.counter);if(o&&!S.card.some(c=>c.isMine))acceptOffer(o,true);})()`);
    E('advWeek()');await sleep(12);
    for(let g=0;g<4&&d.getElementById('fn-bg').classList.contains('on');g++){const b=d.querySelector('#fn-body [data-fns]')||d.getElementById('fn-done');if(b)b.click();await sleep(5);}
    if(d.getElementById('fn-bg').classList.contains('on')){d.getElementById('fn-bg').classList.remove('on');}
    MODALS.forEach(id=>d.getElementById(id)?.classList.remove('on'));
  }
  ok(!E('S.career.ended')&&E('S.totalFights')>=1,'Half a season with one cheap fighter: still in business ('+E('money(S.cash)')+', '+E('S.totalFights')+' fights)');

  console.log('An empty promotion');
  dom.window.close();dom=makeDom(html,{shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.querySelector('[data-mode="promo"]'),8000,'setup2');
  d.querySelector('[data-mode="promo"]').click();
  ok(d.querySelector('[data-prroster="none"]').classList.contains('on'),'Empty roster is the default');
  d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),10000,'start2');
  ok(E('S.myF.length')===0&&E('S.cash')===200000,'No fighters, all $200,000 still in the bank');
  ok(E('prEv().wk')===E('S.week')+6,'Six weeks to the first event');
  ok(E('buildInbox().some(i=>/ROSTER IS EMPTY/.test(i.title))'),'Inbox: your roster is empty');
  E('setTab("market")');
  ok(E('mktF.div')==='home'&&new RegExp(E('S.fighters.filter(f=>!f.myFighter&&[4,6,8].includes(f.dIdx)).length')+' fighters match').test(d.getElementById('stage').textContent),'The market opens on your chosen home divisions');
  const cheap=JSON.parse(E(`JSON.stringify(S.rankings[6].filter(f=>!prCanSign(f)&&prAsk(f).legit<=S.pr.legit&&!getBelts(f.id).length).sort((a,b)=>(prAsk(a).bonus+releaseFee(a))-(prAsk(b).bonus+releaseFee(b))).slice(0,4).map(f=>f.id))`));
  cheap.forEach(id=>E(`prSign(fById(${id}))`));
  ok(E('S.myF.length')===4&&E('S.cash')<200000,'Signed four welterweights for '+E('money(200000-S.cash)'));
  ok(E('buildInbox().some(i=>/ROSTER IS EMPTY|ONLY/.test(i.title))')===false,'Roster warning gone at four fighters');
  E('prAutoFill()');ok(E('prEv().bouts.length')===2,'Matchmaker makes two bouts from four fighters');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
