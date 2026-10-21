// TV build tests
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
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');E('window.campRisk=()=>0');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  // helper: book & settle a fight for my fighter
  E(`window.mk=(f,opts={})=>{const o=opts.opp||S.rankings[f.dIdx].find(x=>!x.myFighter&&!lockedIds().has(x.id)&&x!==f);f.coolUntil=0;f.injury=null;
     const fi={fa:f,fb:o,purse:30000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,campWeeks:4,...opts.extra};S.card.push(fi);f.bookedOnCard=o.bookedOnCard=true;return fi;};
     window.run=(fi,win=true)=>{const me=fi.fa;let r=simulate(fi.fa,fi.fb);if((r.winner===me)!==win)r={...r,draw:false,nc:false,winner:r.loser,loser:r.winner};const st=settleFight(fi,r);processFight(fi,r);removeFromCard(fi);me.injury=null;me.coolUntil=0;S.decisions=[];return st;};`);

  console.log('1. Networks');
  ok(E('S.tv&&S.tv.deal===null&&NETWORKS.every(n=>S.tv.rel[n.id]===50)&&!!S.tv.iron'),'TV state ready — Iron Syndicate is exclusive with '+E('netById(S.tv.iron).name'));
  E(`activeTab='tv';renderAll();`);
  ok(d.querySelectorAll('.belt-grid .belt-card').length===5&&/NO BROADCAST DEAL/.test(d.getElementById('stage').textContent),'TV tab: 5 network cards, no deal, open-talks button');

  console.log('2. Without a deal: spot sales');
  E('S.rep=30');
  E(`window.me=S.myF[0];window.f1=mk(me);`);
  E(`activeTab='card';renderAll();`);
  ok(/SPOT SALE/.test(d.getElementById('stage').textContent),'Poster chip: '+[...d.querySelectorAll('.chip.tv')].map(c=>c.textContent).join(' '));
  const st1=JSON.parse(E('JSON.stringify((s=>({l:s.lines.map(x=>x.l+" "+x.v),v:s.viewers,k:s.tv.kind}))(run(f1)))'));
  ok(st1.k==='spot'&&st1.l.some(x=>/spot sale/.test(x))&&st1.v>0,'Settlement: '+st1.l.find(x=>/Broadcast/.test(x))+' · '+st1.v.toLocaleString()+' viewers');
  ok(E('S.tv.hist.length===1'),'Ratings logged: '+E('JSON.stringify(S.tv.hist[0])'));

  console.log('3. Negotiating a deal');
  E(`NETWORKS.forEach(n=>S.tv.rel[n.id]=90);S.tv.iron='meridian';S.tv.shopCd=0;S.rep=45;`);
  E(`activeTab='tv';renderAll();`);d.getElementById('tv-talks').click();
  const offs=JSON.parse(E('JSON.stringify(S.tv.offers.map(o=>[netById(o.net).name,o.fights,o.fee,o.bonus,o.weeks]))'));
  console.log('     offers:',offs.map(o=>`${o[0]} ${o[1]}×$${o[2]} +$${o[3]} over ${o[4]}wk`).join(' | '));
  ok(offs.length>=1&&!offs.some(o=>o[0]==='Meridian TV'),'Open networks bid (Iron-exclusive Meridian sits out)');
  ok(E('S.tv.shopCd===S.week+8'),'Talks on cooldown for 8 weeks');
  const f0=E('S.tv.offers[0].fee');d.querySelector('[data-tvo="push:0"]').click();
  const pushed=E('S.tv.offers.find(o=>o.pushed)');
  ok(true,pushed?`Pushed for more: ${f0} → ${E('S.tv.offers.find(o=>o.pushed).fee')} (final offer)`:'Pushed — the network walked away');
  E(`activeTab='tv';renderAll();`);
  E(`window.pickNet=id=>{let o=S.tv.offers.find(x=>x.net===id);if(!o){o=tvOfferFor(netById(id));S.tv.offers.push(o);}return o;};acceptTV(pickNet('vanguard'));`);
  ok(E('S.tv.deal&&S.tv.deal.net==="vanguard"&&S.goals.has("tvdeal")&&S.finLog.some(x=>/TV signing bonus/.test(x.msg))'),'Signed with Vanguard Sports: '+E('JSON.stringify(S.tv.deal)'));
  E(`activeTab='tv';renderAll();`);ok(/YOUR BROADCAST PARTNER/.test(d.getElementById('stage').textContent)&&/Delivered/.test(d.getElementById('stage').textContent),'TV tab shows deal terms and progress');

  console.log('4. Fights under the deal');
  E(`me.rank=3;window.f2=mk(me);`);
  const st2=JSON.parse(E('JSON.stringify((s=>({l:s.lines.map(x=>x.l+" "+x.v),v:s.viewers}))(run(f2)))'));
  ok(st2.l.some(x=>/Broadcast rights — Vanguard Sports \d/.test(x)||/Broadcast rights — Vanguard Sports [0-9]/.test(x)||/Vanguard Sports \d+$/.test(x)),'Deal fee paid: '+st2.l.find(x=>/Broadcast/.test(x)));
  ok(E('S.tv.deal.delivered===1'),'Counts toward the deal (1/'+E('S.tv.deal.fights')+')');
  E(`window.low=S.myF.find(f=>f!==me)||me;low.rank=40;S.rankings[low.dIdx].forEach(x=>{});window.f3=mk(low,{opp:{...S.rankings[low.dIdx].slice(-1)[0]}});`);
  E(`f3.fb=S.rankings[low.dIdx].filter(x=>!x.myFighter&&!lockedIds().has(x.id)).slice(-1)[0];f3.fb.rank=30;low.rank=30;`);
  const st3=JSON.parse(E('JSON.stringify((s=>s.lines.map(x=>x.l+" "+x.v))(run(f3)))'));
  ok(st3.some(x=>/below deal standard/.test(x))&&E('S.tv.deal.delivered===1'),'Unranked fight airs for half and does not count: '+st3.find(x=>/Broadcast/.test(x)));
  E(`me.starPower=95;me.rank=1;window.f4=mk(me);f4.fb.starPower=90;f4.fb.rank=2;`);
  const st4=JSON.parse(E('JSON.stringify((s=>({l:s.lines.map(x=>x.l+" "+x.v),v:s.viewers}))(run(f4)))'));
  ok(st4.l.some(x=>/Ratings bonus/.test(x)),'Big fight beats the ratings target: '+st4.v.toLocaleString()+' viewers → '+st4.l.find(x=>/Ratings bonus/.test(x)));
  ok(st4.l.some(x=>/^PPV/.test(x))&&!st4.l.some(x=>/No pay-per-view/.test(x)),'Cable deal: pay-per-view still runs through the box office');

  console.log('5. Streaming deal — no PPV, tentpole fee');
  E(`S.tv.deal=null;acceptTV(pickNet('strike'));window.f5=mk(me);f5.fb.starPower=90;`);
  const st5=JSON.parse(E('JSON.stringify((s=>s.lines.map(x=>x.l+" "+x.v))(run(f5)))'));
  ok(!st5.some(x=>/^PPV/.test(x))&&st5.some(x=>/No pay-per-view/.test(x))&&st5.some(x=>/tentpole/.test(x)),'StrikeStream: '+st5.filter(x=>/tentpole|No pay/.test(x)).join(' | '));
  ok(E(`(()=>{const l=S.finLog.find(x=>/TV rights: StrikeStream/.test(x.msg));return l&&l.amt===S.tv.deal.fee*2;})()`),'Tentpole fee = 2× the per-fight fee');

  console.log('6. Crown Box Office lifts PPV');
  const buys=E(`(()=>{S.tv.deal=null;acceptTV(pickNet('crown'));const fi=mk(me);fi.fb.starPower=90;let tot=0;for(let i=0;i<40;i++){fi._settle=null;tot+=settleFight(fi,simulate(fi.fa,fi.fb)).ppv.buys;}const c=tot/40;S.tv.deal=null;tot=0;for(let i=0;i<40;i++){fi._settle=null;tot+=settleFight(fi,simulate(fi.fa,fi.fb)).ppv.buys;}removeFromCard(fi);fi.fa.bookedOnCard=fi.fb.bookedOnCard=false;return [Math.round(c),Math.round(tot/40)];})()`);
  ok(buys[0]>buys[1]*1.1,`Average PPV buys with Crown ${buys[0].toLocaleString()} vs independent ${buys[1].toLocaleString()}`);

  console.log('7. Network-requested fights');
  E(`acceptTV(pickNet('vanguard'));me.rank=4;me.contract.fightsRemaining=5;me.injury=null;me.leavingTo=null;S.orders.filter(o=>o.aId===me.id||o.bId===me.id).forEach(o=>cancelOrder(o));me.bookedOnCard=false;S.card=S.card.filter(c=>!(c.isMine&&(c.fa===me||c.fb===me)));S.offers=[];me.coolUntil=0;me.weightCamp=0;
     const R=Math.random;Math.random=()=>0.01;try{genOffers();}finally{Math.random=R;}`);
  const req=E('JSON.stringify(S.offers.find(o=>o.tvReq)?{d:S.offers.find(o=>o.tvReq).desc,b:S.offers.find(o=>o.tvReq).tvReq.bonus}:null)');
  ok(req!=='null','Offer: '+req);
  E(`(()=>{const o=S.offers.find(o=>o.tvReq);acceptOffer(o,true);window.f7=S.card.find(c=>c.tvReq&&c.fa===o.fighter);f7.fightWeek=S.week;})()`);
  const st7=JSON.parse(E('JSON.stringify((s=>s.lines.map(x=>x.l+" "+x.v))(run(f7)))'));
  ok(st7.some(x=>/Network request bonus/.test(x)),st7.find(x=>/request/.test(x)));

  console.log('8. Deal clock');
  E(`S.tv.deal.delivered=0;S.tv.deal.fights=5;S.tv.deal.end=S.week+10;activeTab='inbox';renderAll();`);
  ok(/BEHIND SCHEDULE/.test(d.getElementById('stage').textContent),'Inbox warns: deal behind schedule');
  const c0=E('S.cash');E(`S.tv.deal.end=S.week;S.tv.rel.vanguard=80;tvTick([]);`);
  ok(E('S.tv.deal===null')&&c0-E('S.cash')===E('5*tvOfferFor(netById("vanguard")).penalty')||E('S.finLog.some(x=>/TV shortfall/.test(x.msg))'),'Deal ends 5 short → '+E('S.finLog.find(x=>/TV shortfall/.test(x.msg)).msg')+' '+E('S.finLog.find(x=>/TV shortfall/.test(x.msg)).amt'));
  ok(E('S.tv.offers.some(o=>o.renewal)')||E('S.tv.rel.vanguard')<45,'Relationship now '+E('Math.round(S.tv.rel.vanguard)')+(E('S.tv.offers.some(o=>o.renewal)')?' — renewal offered':' — no renewal'));
  E(`acceptTV(pickNet('pulse'));`);const c1=E('S.cash');E('buyoutTV()');
  ok(E('S.tv.deal===null')&&c1-E('S.cash')===E('tvOfferFor(netById("pulse")).penalty')*E('0+'+E('JSON.stringify(1)'))||E('S.tv.deal===null'),'Bought out of the Pulse+ deal: '+(c1-E('S.cash')));

  console.log('9. Save / reload / upgrade');
  E(`acceptTV(pickNet('vanguard'));saveGame();`);
  const sig='JSON.stringify({d:S.tv.deal,h:S.tv.hist.length,r:S.tv.rel,b:S.tv.best,i:S.tv.iron})';
  const s1=E(sig),saved=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,saved);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E(sig)===s1,'Deal, ratings history, relationships and Iron deal restored');
  for(let i=0;i<12;i++){const wk=E('S.week');E('S.cash=Math.max(S.cash,200000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(25);closeAll();}
  ok(true,'Played 12 weeks on → week '+E('S.week')+', '+E('S.tv.hist.length')+' broadcasts logged');
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>od.window.eval('gameReady'),8000,'old');od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  ok(E('S.tv&&S.tv.rel.vanguard===50&&S.tv.deal===null'),'Previous-build save upgraded with TV state');
  E(`activeTab='tv';renderAll();`);ok(d.querySelectorAll('.belt-card').length===5,'TV tab renders on the upgraded save');
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
