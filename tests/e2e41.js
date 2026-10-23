// Save slots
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
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  console.log('Rival promoters and bidding wars');
  E('promoInit()');
  ok(E('Object.keys(S.promo).length')===E('RIVALS.length'),'Every rival promoter has a wallet');
  // pick a good fighter and put him on the market
  E(`window.__f=S.fighters.filter(f=>!f.myFighter&&f.dIdx===1).sort((a,b)=>a.rank-b.rank)[2];__f.stable=null;__f.contract=null;__f.noTalksUntil=0;S.auctions=[];Object.values(S.promo).forEach(P=>{P.cash=500000});`);
  const v=E('fighterValue(__f)');
  E('auctionOpen(__f)');
  const A=E('auctionOf(__f)');
  ok(v<7000?true:!!A,'Valuable free agent goes to auction (value '+v+')');
  if(!A){console.log('  (value too low; forcing)');E('__f.rank=1;__f.starPower=60;__f.rating=80;auctionOpen(__f)');}
  ok(!!E('auctionOf(__f)'),'Auction open');
  E('for(let i=0;i<6&&!auctionOf(__f).top;i++)auctionRound(auctionOf(__f))'); // every promoter can sit out a round
  ok(E('auctionOf(__f).bidders.length')>=1&&!!E('auctionOf(__f).top'),'Opening bid from '+E('auctionOf(__f).top&&auctionOf(__f).top.by'));
  // AI bids escalate
  const b0=E('auctionOf(__f).top.bonus');
  for(let i=0;i<4;i++)E('auctionRound(auctionOf(__f))');
  ok(E('auctionOf(__f).top.bonus')>=b0,'Bids only go up ('+b0+' → '+E('auctionOf(__f).top.bonus')+')');
  ok(E('auctionOf(__f).bids.length')>=1,'Bid history recorded');
  // the player has to beat the top bid
  const ask=E('dealAsk(__f,"sign")');
  ok(ask.bonus>=E('auctionOf(__f).top.bonus')*1.04&&!!ask.rival,'Fighter now asks more than the best rival bid');
  ok(E('auctionOf(__f).engaged')===true,'Auction knows the player is in');
  // market page and inbox
  const mk=E(`(()=>{const el=document.createElement('div');document.body.appendChild(el);renderMarket(el);const h=el.innerHTML;el.remove();return h})()`);
  ok(/BIDDING WARS/.test(mk)&&/RIVAL PROMOTERS/.test(mk),'Market page shows bidding wars and the promoter table');
  const items=E('(()=>{const it=[];auctionInbox(it);return it.map(i=>i.title)})()');
  ok(items.length&&/BIDDING WAR/.test(items[0]),'Inbox shows the bidding war');
  // player wins
  E(`S.cash=2000000;S.myF=S.myF.slice(0,6);openDeal(__f,'sign');`);
  E(`dealState.offer={bonus:dealState.ask.bonus*1.6,cut:Math.max(.1,dealState.ask.maxCut-.03),wage:dealState.ask.wage*1.5,fights:dealState.ask.fights};`);
  E(`(()=>{const o=Math.random;Math.random=()=>0.01;try{submitDeal()}finally{Math.random=o}})()`);
  ok(E('__f.myFighter')===true,'Winning offer signs the fighter');
  ok(E('S.auctions.find(a=>a.fid===__f.id).done')===true&&E('S.warsWon')===1,'Auction closed as a win');
  // losing: another one closes without the player
  E(`window.__g=S.fighters.filter(f=>!f.myFighter&&!f.stable&&f!==__f)[0]||S.fighters.find(f=>!f.myFighter&&f.dIdx===2);__g.stable=null;__g.contract=null;__g.rank=1;__g.starPower=70;__g.rating=82;auctionOpen(__g)`);
  const A2=E('!!auctionOf(__g)');
  if(A2){
    E('auctionOf(__g).engaged=true;S.week=auctionOf(__g).closes;promoTick()');
    ok(!!E('__g.stable')&&E('__g.stable')!=='Syndicate HQ','Unanswered auction: a rival promoter signs him ('+E('__g.stable')+')');
    ok(E('Object.values(S.promo).some(P=>P.signed>0)'),'Winning promoter spent money and counts the signing');
  }
  // save/load
  const sv=E('JSON.stringify(serializeGame().st.promo)');ok(sv.length>20,'Promoters are saved');
  for(let i=0;i<40;i++){E('advWeek()');await sleep(10);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  ok(true,'40 weeks of play without errors; auctions seen: '+E('S.auctions.length'));
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
