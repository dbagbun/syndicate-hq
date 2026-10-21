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
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;f.dirty=false;});
     window.book=(me,wks,o)=>{o=o||S.fighters.find(x=>!x.myFighter&&x.dIdx===me.dIdx&&!x.bookedOnCard);me.bookedOnCard=false;me.coolUntil=S.week;me.injury=null;me.drugBan=0;me.medSusp=0;
       const f={fa:me,fb:o,purse:20000,isMine:true,isTitle:false,venue:null,fightWeek:S.week+wks,campWeeks:6,loc:{code:'US',city:'Atlantic City'}};S.card=S.card.filter(c=>!(c.isMine&&(c.fa===me||c.fb===me)));S.card.push(f);me.bookedOnCard=o.bookedOnCard=true;return f;};`);

  console.log('1. Heavyweights have no limit');
  E(`window.HW=S.myF[0];HW.dIdx=0;window.F1=book(HW,1);F1.fb.dIdx=0;startFightWeek(F1,false);F1.fw.pullout=null;F1.fw.press={k:'x',out:[]};F1.fw.faceoff={k:'x',out:[]};openFightWeek(F1)`);await sleep(20);
  const t=d.getElementById('fw-body').textContent;
  ok(/no limit/i.test(t)&&!/HARD CUT/.test(t)&&!/chance of missing weight/i.test(t),'Heavyweight weigh-in: "'+(t.match(/Heavyweights have no limit[^.]*\./)||[''])[0]+'" — no hard cut, no miss risk');
  ok(E('weightMissChance(HW,F1)')===0,'Miss chance for a heavyweight: 0');
  E(`F1.oppMissRolled=false;(()=>{const R=Math.random;Math.random=()=>0;try{oppWeightMiss(F1,HW)}finally{Math.random=R}})()`);ok(!E('F1.oppMiss'),'A heavyweight opponent can\'t miss weight either');
  closeAll();E('doWeighin(F1,"trust")');ok(/no limit at heavyweight/.test(E('F1.fw.weighin.out.join(" ")')),E('F1.fw.weighin.out.join(" ")'));
  ok(E('weightMissChance(S.myF[1].dIdx>0?S.myF[1]:(S.myF[1].dIdx=5,S.myF[1]),null)')>0,'Other divisions still carry a weight risk');

  console.log('2. Bans and suspensions cancel bookings');
  E(`window.ME=S.myF[1];window.F2=book(ME,4);banFighter(ME);`);
  ok(!E('S.card.includes(F2)')&&!E('ME.bookedOnCard')&&/banned for a failed drug test/.test(E('S.news.slice(0,4).map(n=>n.msg).join()')),'Banned with a fight in 4 weeks: '+E('S.news.find(n=>/banned for a failed/.test(n.msg)).msg'));
  E(`ME.drugBan=0;ME.coolUntil=S.week;window.F3=book(ME,3);banFighter(F3.fb);`);ok(!E('S.card.includes(F3)'),'His opponent gets banned: the fight is off too');
  E(`ME.drugBan=0;ME.coolUntil=S.week;window.F4=book(ME,3);S.dopeQ=[{fid:ME.id,oid:F4.fb.id,won:false,week:S.week,due:S.week,d:ME.dIdx,title:false,oHeld:[],purse:0,mine:true,city:'X',comm:'Y'}];dopeTick();`);
  ok(!E('S.card.includes(F4)'),'Lab result comes back positive with a fight booked: the fight is off');
  ok(!E('EVENTS?EVENTS.find(e=>e.id==="drug").cond(S):false'),'The old random "failed drug test" event (16-week ban that left bookings alone) is retired');
  E(`ME.drugBan=0;ME.coolUntil=S.week;window.F5=book(ME,0);ME.coolUntil=S.week+5;setTab('card')`);await sleep(20);
  const wb=[...d.querySelectorAll('[data-fi]')].find(b=>b.textContent.includes('WATCH'));if(wb){wb.click();await sleep(20);}
  ok(!E('S.card.includes(F5)')&&!d.getElementById('hud').classList.contains('on'),'A suspended fighter can\'t walk out from the fight card');
  E(`ME.coolUntil=S.week;window.F6=book(ME,0);F6.fb.drugBan=S.week+20;openFightNight()`);await sleep(20);
  ok(!E('S.card.includes(F6)'),'Fight night withdraws a fight whose opponent is banned');closeAll();

  console.log('3. Judges\' scorecards');
  const ct=E(`(()=>{const A={id:1};return cardsTxt({winner:A,fa:A,method:'Split Decision',judges:[{tA:115,tB:113},{tA:113,tB:115},{tA:116,tB:112}]})})()`);
  ok(ct===' (115-113, 113-115, 116-112)','Cards text: "'+ct+'"');
  ok(E(`cardsTxt({winner:{id:2},fa:{id:1},method:'KO',judges:[]})`)==='','No cards for a stoppage');
  ok(/#hud>\*\{flex-shrink:0;\}/.test(html)&&/\.scorecard\{flex-shrink:0;/.test(html),'Scorecard no longer squashed to nothing at the end of a live fight');
  E(`window.F7=book(S.myF[2]||S.myF[0],0);(S.myF[2]||S.myF[0]).coolUntil=S.week;fnResults=[];`);
  E(`(()=>{const R=simulate;window.simulate=(a,b,f)=>{let r;for(let i=0;i<60;i++){r=R(a,b,f);if(/Decision/.test(r.method))break;}return r;};})()`);
  E('openFightNight()');await sleep(20);const sb=d.querySelector('[data-fns]');if(sb){sb.click();await sleep(30);}
  const fr=d.getElementById('fn-body').textContent;ok(/\(\d{2,3}-\d{2,3}, \d{2,3}-\d{2,3}, \d{2,3}-\d{2,3}\)/.test(fr)||!/Decision/.test(fr),'Simmed result shows the cards: '+(fr.match(/def\.[^·]*/)||[''])[0].trim());
  ok(/\(\d{2,3}-\d{2,3}/.test(E('S.news.slice(0,8).map(n=>n.msg).join(" | ")'))||!/Decision/.test(fr),'News line has the cards too');
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
