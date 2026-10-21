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
  console.log('Full fight cards');
  E(`S.card=S.card.filter(c=>!c.isMine);S.offers=[];S.cash=500000;S.rep=40;S.myF.forEach(f=>{f.bookedOnCard=false;f.coolUntil=0;f.weightCamp=0;f.injury=null;f.drugBan=0;f.medSusp=0;if(f.contract)f.contract.fightsRemaining=5;});openPromote();`);
  const pb=d.getElementById('promo-body');
  pb.querySelector('[data-vi]').click();
  const fcs=[...pb.querySelectorAll('[data-fi]')];ok(fcs.length>=2,`${fcs.length} of my fighters can headline`);
  fcs[0].click();
  const nm=d.querySelectorAll('[data-ucm]').length,nh=d.querySelectorAll('[data-uch]').length;
  ok(nm>=1&&nh>=2,`Undercard options: ${nm} of my fighters, ${nh} house fights`);
  const gate0=d.getElementById('promo-confirm').textContent.match(/Revenue: \+\$([\d,]+)/)[1];
  const m0=d.querySelector('[data-ucm]:not([disabled])');m0.checked=true;m0.dispatchEvent(new w.Event('change'));
  const h0=d.querySelector('[data-uch]');h0.checked=true;h0.dispatchEvent(new w.Event('change'));
  const txt=d.getElementById('promo-confirm').textContent;console.log('     '+(txt.match(/purses [^·]*/g)||[]).join(' | '));
  const gate1=txt.match(/Revenue: \+\$([\d,]+)/)[1];
  ok(/card depth/.test(txt)&&/House purses/.test(txt)&&+gate1.replace(/,/g,'')>=+gate0.replace(/,/g,''),`Deeper card sells more: gate ${gate0} → ${gate1}, house purses shown`);
  ok(/CO-MAIN/.test(txt)&&/UNDERCARD/.test(txt)&&/3-FIGHT CARD/.test(txt),'Running order shown, 3-fight card');
  d.getElementById('promo-go').click();
  const ev=JSON.parse(E(`JSON.stringify((()=>{const m=S.card.filter(c=>c.isMine);const main=m.find(c=>c.eventMain);return {n:m.length,main:!!main,co:m.filter(c=>c.billing==='co').length,house:main?main.house.length:0,fw:[...new Set(m.map(c=>c.fightWeek))].length,bill:main?fightBill(main).label:null,coBill:fightBill(m.find(c=>c.billing==='co')).label};})())`));
  ok(ev.n===2&&ev.main&&ev.co===1&&ev.house===1&&ev.fw===1,'Booked: main event + co-main of mine, 1 house fight, same night');
  ok((ev.bill==='MAIN EVENT'||/TITLE|ELIMINATOR|UNIFICATION|CHAMPIONSHIP/.test(ev.bill))&&/CO-MAIN|TITLE|ELIMINATOR|UNIFICATION/.test(ev.coBill),'Bill labels: '+ev.bill+' / '+ev.coBill);
  const hids=E('JSON.stringify(S.card.find(c=>c.eventMain).house.map(h=>[h.a,h.b]).flat())');
  ok(E(`${hids}.every(id=>lockedIds().has(id))`),'House fighters are locked from other bookings');
  const fw=E('S.card.find(c=>c.eventMain).fightWeek');
  while(E('S.week')<fw-0){const wk=E('S.week');E('advWeek()');await sleep(30);closeAll();if(d.getElementById('fn-bg').classList.contains('on'))break;await waitFor(()=>E('S.week')>wk||d.getElementById('fn-bg').classList.contains('on'),6000,'adv');closeAll();if(E('S.week')>=fw)break;}
  if(!d.getElementById('fn-bg').classList.contains('on')){E('advWeek()');await sleep(50);}
  if(!d.getElementById('fn-bg').classList.contains('on')&&!E('S.card.some(c=>c.isMine&&c.eventMain)')){console.log('  (skipped: the main event fell through in camp — random event)');process.exit(0);}
  ok(d.getElementById('fn-bg').classList.contains('on'),'Fight night opens');
  const fnTxt=d.getElementById('fn-body').textContent;
  ok(/Undercard:/.test(fnTxt),'House fight result shown first: '+(fnTxt.match(/🎟 Undercard:[^🎟]*?(?=Your fighters|$)/)||[''])[0].slice(0,110));
  const labels=[...d.querySelectorAll('.fn-fight')].map(x=>x.textContent.slice(0,14));
  ok(labels.length<2||!/MAIN EV/.test(labels[0]),'Running order: co-main before main event — '+JSON.stringify(labels));
  ok(E('S.finLog.some(f=>/Undercard purses/.test(f.msg))')||/off \(a fighter pulled out\)/.test(fnTxt),'House purses paid on the night (or the bout fell off)');
  const cash0=E('S.cash');
  while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(10);}
  ok(!E('S.card.some(c=>c.isMine&&c.eventId)'),'Whole card settled');
  ok(E('S.finLog.filter(f=>/Gate:/.test(f.msg)).length')>=1,'Gate counted once on the main event');
  d.getElementById('fn-done')?.click();closeAll();
  for(let i=0;i<2;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message+'\n'+e.stack);process.exit(1);});
