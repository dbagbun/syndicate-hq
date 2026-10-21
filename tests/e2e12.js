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
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;});`);
  E(`window.OPPOF=me=>S.fighters.find(x=>!x.myFighter&&!x.bookedOnCard&&x.dIdx===me.dIdx&&!['US','CU',me.nat.code].includes(x.nat.code)&&OFF_NATS[x.nat.code]>=2)||S.fighters.find(x=>!x.myFighter&&!x.bookedOnCard&&x.dIdx===me.dIdx&&!['US','CU',me.nat.code].includes(x.nat.code));`);

  console.log('1. The officials');
  ok(E('offPool().judges.length')===44&&E('offPool().refs.length')===16,'44 judges and 16 referees, e.g. '+E('offPool().judges.slice(0,3).map(j=>j.name+" ("+j.nat+", "+judgeTags(j).map(t=>t[0]).join("/")+")").join("; ")'));
  const r1=JSON.parse(E(`(()=>{const me=S.myF[0],o=OPPOF(me);const L=hometown(o);
    const local=pickOfficials(me,o,L,{}),title=pickOfficials(me,o,L,{title:true}),neu=pickOfficials(me,o,L,{neutral:true});
    const nat=id=>offById(id).nat,cnt=(p,f)=>p.j.filter(id=>f(nat(id))).length,isN=n=>n!==me.nat.code&&n!==o.nat.code&&n!==(me.nat.code==='CU'?'US':me.nat.code);
    return JSON.stringify({avail:offPool().judges.filter(j=>j.nat===L.code).length,loc:L.city,local:cnt(local,n=>n===L.code),titleN:cnt(title,isN),neuN:cnt(neu,isN),refNeu:isN(nat(neu.r))})})()`));
  ok(r1.local>=Math.min(1,r1.avail),`Local fight in ${r1.loc}: ${r1.local} local judges (${r1.avail} on the books there)`);
  ok(r1.titleN>=2,`Title fight: ${r1.titleN} neutral judges`);
  ok(r1.neuN===3&&r1.refNeu,'Neutral officials: 3 neutral judges and a neutral referee');

  console.log('2. In the ring');
  const sc=E(`(()=>{const me=S.myF[0],o=OPPOF(me);const f={fa:me,fb:o,isMine:true,purse:20000,loc:hometown(o)};const r=simulate(me,o,f);window.LASTF=f;window.LASTR=r;return r.judges.map(j=>j.name).join(', ')+' · ref '+r.ref})()`);
  ok(E('LASTR.judges.every(j=>offByName(j.name))&&offByName(LASTR.ref)'),'Scorecards carry real names: '+sc);
  E('buildSC(LASTR)');ok(d.querySelector('#sc-grid .off-scs')&&/REF/.test(d.querySelector('#sc-grid .off-scs').textContent),'Scorecard footer: '+d.querySelector('#sc-grid .off-scs').textContent.replace(/\s+/g,' ').slice(0,120));

  console.log('3. Pre-fight objection');
  E(`(()=>{const f=LASTF;f.isTitle=false;showPreFight(f.fa,f.fb,f,()=>{});})()`);await sleep(20);
  ok(/OFFICIALS/.test(d.getElementById('pf-body').textContent)&&d.querySelectorAll('#pf-body [data-obj]').length===3,'Pre-fight lists the officials with OBJECT buttons');
  const c0=E('S.cash');d.querySelector('#pf-body [data-obj]').click();await sleep(20);
  ok(E('S.cash')<c0&&E('!!LASTF.objected')&&!d.querySelector('#pf-body [data-obj]'),'Objection: '+E('LASTF.objected')+' (cost '+(c0-E('S.cash'))+')');
  closeAll();

  console.log('4. Neutral officials in negotiations');
  E(`(()=>{S.offers=[];genOffers();const o=S.offers[0];o.isTitle=false;o.forced=false;if(o.opp.nat.code===o.fighter.nat.code||o.fighter.nat.code==='CU'||o.opp.nat.code==='CU'){o.opp.nat=NATIONS.find(n=>!['CU','US',o.fighter.nat.code].includes(n.code));o.opp.hometown=null;}o.loc=hometown(o.opp);o.purse=20000;})()`);
  E("setTab('offers')");await sleep(20);
  const cb=d.querySelector('[data-nof]');ok(!!cb,'Away offer offers neutral officials: '+cb?.parentElement.textContent.trim());
  cb.checked=true;cb.dispatchEvent(new w.Event('change'));await sleep(20);
  ok(/\$19,000/.test(d.getElementById('stage').textContent),'Purse shown drops 5% to $19,000');
  E('acceptOffer(S.offers[0],true)');
  ok(E(`(()=>{const c=S.card.find(c=>c.neutralOff);if(!c)return false;const off=fightOfficials(c);const bad=[c.fa.nat.code,c.fb.nat.code];return c.purse===19000&&off.j.every(id=>!bad.includes(offById(id).nat))})()`),'Signed: purse $19,000, no judge from either fighter\'s country');

  console.log('5. Reputations');
  const rob=E(`(()=>{S.disputes=[];S.offers=[];const me=S.myF[1];me.bookedOnCard=false;const o=OPPOF(me);const L=hometown(o);const f={fa:me,fb:o,isMine:true,purse:20000,loc:L};
    let r;for(let g=0;g<400;g++){r=simulate(me,o,f);if(r.winner===o&&/Decision/.test(r.method))break;}
    r={...r,method:'Split Decision',punchesA:{landed:190},punchesB:{landed:120}};homeAfter(f,r);window.D0=S.disputes[0];return D0?D0.card.judge:'none'})()`);
  ok(E('D0&&offById(D0.card.jid)&&offById(D0.card.jid).contro>=1'),'Robbery card blamed on a real judge: '+rob+' (disputed cards: '+E('offById(D0.card.jid).contro')+')');
  E(`(()=>{const R=Math.random;disputeChoice(D0.id,'protest');S.week=D0.resolve;Math.random=()=>.3;try{disputeTick()}finally{Math.random=R}})()`);
  ok(E('offById(D0.card.jid).banUntil>S.week'),'Protest upheld: '+E('S.news.find(n=>/stood down/.test(n.msg)).msg').slice(0,100));
  ok(E(`(()=>{const J=offById(D0.card.jid);for(let i=0;i<200;i++){const p=pickOfficials(S.myF[0],OPPOF(S.myF[0]),{code:J.nat,city:'x'},{});if(p.j.includes(J.id))return false;}return true})()`),'A stood-down judge is never assigned');
  E(`(()=>{const a=S.fighters[5],b=S.fighters[6];const f={fa:a,fb:b,loc:hometown(a)};const r=simulate(a,b,f);worldRobbery({...r,draw:false,nc:false,winner:a,loser:b,fa:a,fb:b,method:'Split Decision',punchesA:{landed:100},punchesB:{landed:150}})})()`);
  ok(/talk of boxing/.test(E('S.news[0].msg')),E('S.news[0].msg').slice(0,140));
  E("setTab('officials')");await sleep(20);
  ok(d.querySelectorAll('#stage .off-t:not(.comm-t) tbody tr').length===60,'Officials tab: 60 officials, most disputed first — '+d.querySelector('#stage .off-t tbody tr').textContent.replace(/\s+/g,' ').trim());

  console.log('6. Save, reload, play on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const sig=E('JSON.stringify(offPool().judges.map(j=>[j.name,j.contro,j.banUntil]))');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('JSON.stringify(offPool().judges.map(j=>[j.name,j.contro,j.banUntil]))')===sig,'Officials and their records survive a reload');
  for(let i=0;i<15;i++)await adv();ok(true,'Played 15 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('S.offers=[];genOffers();saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  for(let i=0;i<6;i++)await adv();ok(E('offPool().judges.length===44'),'Old save gets officials and plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
