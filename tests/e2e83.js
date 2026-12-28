// A contractual rematch waits out a medical suspension: the date moves and the fight still gets made
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  const w=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.localStorage.setItem('shq_guide','1');}}).window;
  const d=w.document,E=x=>w.eval(x);
  const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
  await waitFor(()=>d.getElementById('su-go'),'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init');

  console.log('A rematch clause and a medical suspension');
  E(`window.me=S.myF[0];window.them=S.rankings[me.dIdx].find(f=>!f.myFighter);S.card=[];S.offers=[];me.bookedOnCard=them.bookedOnCard=false;
     makeRematchOffer(me,them,true);window.o=S.offers[0];window.first=o.fw;me.medSusp=o.fw+3;acceptOffer(o,true)`);
  ok(E('S.card.some(c=>c.fa===me&&c.fb===them&&c.isRematch)'),'The rematch is still signed');
  ok(E('S.card[0].fightWeek>me.medSusp&&S.card[0].fightWeek>first'),'…on a date after the suspension ends');
  ok(E('licence(me,offerLoc(o),S.card[0].fightWeek).ok'),'…which a commission will license');
  E(`S.card=[];S.offers=[];me.bookedOnCard=them.bookedOnCard=false;me.medSusp=0;makeRematchOffer(me,them,true);window.o=S.offers[0];window.first=o.fw;acceptOffer(o,true)`);
  ok(E('S.card[0].fightWeek===first'),'With no suspension the date stays put');

  E(`S.card=[];S.offers=[];me.bookedOnCard=them.bookedOnCard=false;makeRematchOffer(me,them,true);window.o=S.offers[0];me.medSusp=o.fw+1;S.week=o.fw+20;acceptOffer(o,true)`);
  ok(E('S.card[0].fightWeek>S.week'),'One already stuck in an old save gets a date ahead of today');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
