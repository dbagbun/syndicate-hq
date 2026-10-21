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
  console.log('No double-booking');
  E(`S.card=S.card.filter(c=>!c.isMine);S.myF.forEach(f=>{f.bookedOnCard=false;f.coolUntil=0;f.weightCamp=0;f.injury=null;if(f.contract)f.contract.fightsRemaining=5;});S.offers=[];S.cash=500000;S.rep=60;
    window.me=S.myF[0];window.o1=S.fighters.find(x=>!x.myFighter&&x.dIdx===me.dIdx&&!x.bookedOnCard);
    S.offers.push({fighter:me,opp:o1,purse:10000,desc:'TESTOFFER',wl:0,eligible:true,isTitle:false,fw:S.week+5,cw:5,exp:S.week+2,counter:false});
    openPromote();`);
  const pb=d.getElementById('promo-body');
  pb.querySelector('[data-vi]').click();
  const fc=[...pb.querySelectorAll('[data-fi]')].find(c=>c.textContent.includes(E('me.name')));
  ok(!!fc,'Fighter available to promote');fc.click();
  d.getElementById('promo-go').click();
  ok(E('S.card.some(c=>c.isMine&&(c.fa===me||c.fb===me))'),'Own event booked');
  ok(!E('S.offers.some(o=>o.fighter===me)'),'His pending offer is withdrawn');
  E(`activeTab='offers';renderAll();`);ok(!/TESTOFFER/.test(d.body.textContent),'Offer no longer listed');
  // stale offer object accepted directly
  const n0=E('S.card.filter(c=>c.fa===me||c.fb===me).length');
  E(`window.o2=S.fighters.find(x=>!x.myFighter&&x.dIdx===me.dIdx&&!x.bookedOnCard);window.ST={fighter:me,opp:o2,purse:1,desc:'STALE',wl:0,eligible:true,fw:S.week+6,exp:S.week+2};S.offers.push(ST);acceptOffer(ST);`);
  ok(E('S.card.filter(c=>c.fa===me||c.fb===me).length')===n0,'Accepting a stale offer for a booked fighter is refused');
  E(`S.offers.push({fighter:me,opp:o2,purse:1,desc:'FORCED',wl:0,eligible:true,fw:S.week+6,exp:S.week,forced:true});acceptOffer(S.offers[S.offers.length-1],true);`);
  ok(E('S.card.filter(c=>c.fa===me||c.fb===me).length')===n0&&E('S.offers.some(o=>o.desc==="FORCED"&&o.exp===S.week+1)'),'Contractual rematch waits instead of double-booking');
  E(`S.offers=S.offers.filter(o=>!o.forced);window.o3=S.fighters.find(x=>!x.myFighter&&x.dIdx===me.dIdx&&!x.bookedOnCard&&!S.card.some(c=>c.fa===x||c.fb===x));S.card.push({fa:me,fb:o3,purse:1,isMine:true,fightWeek:S.week+20,campWeeks:20});o3.bookedOnCard=true;fixDoubleBookings();`);
  console.log(E(`JSON.stringify(S.card.filter(c=>c.fa===me||c.fb===me||c.fa===o3||c.fb===o3).map(c=>[c.fa.name,c.fb.name,c.fightWeek,c.isMine]))`),E('o3.bookedOnCard'));ok(E('S.card.filter(c=>c.fa===me||c.fb===me).length')===1&&!E('o3.bookedOnCard'),'Existing double booking cleaned up — later fight cancelled, opponent freed');
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
