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
  E(`window.mkRob=(mine,title)=>{S.disputes=[];S.offers=[];const me=S.myF[0];me.bookedOnCard=false;me.injury=null;me.coolUntil=S.week;
    const o=S.fighters.find(x=>!x.myFighter&&!x.bookedOnCard&&!x.retired&&x.dIdx===me.dIdx&&x.nat.code!==me.nat.code&&x.nat.code!=='CU');o.coolUntil=S.week;const L=hometown(mine?o:me);
    const fight={fa:me,fb:o,isMine:true,isTitle:!!title,purse:20000,loc:L};const w=mine?o:me,l=mine?me:o;
    const r={winner:w,loser:l,method:'Split Decision',fa:me,fb:o,punchesA:{landed:mine?190:120,thrown:500},punchesB:{landed:mine?120:190,thrown:500},loc:L,judges:[{tA:113,tB:115},{tA:116,tB:112},{tA:110,tB:118}],evts:[]};
    me.losses+=mine?1:0;o.wins+=mine?1:0;me.hist=me.hist||[];if(mine)me.hist.unshift({week:S.week,opp:o.name,r:'L',method:'Split Decision'});
    homeAfter(fight,r);window.ME=me;window.OPP=o;return S.disputes.length;};
    window.withR=(x,fn)=>{const R=Math.random;Math.random=()=>x;try{fn()}finally{Math.random=R}};`);
  const btn=t=>[...d.querySelectorAll('#stage button')].find(b=>b.textContent.includes(t));

  console.log('1. Robbed — protest');
  ok(E('mkRob(true)')===1,'Robbery opens a dispute: '+E('S.news.slice(0,3).map(n=>n.msg).reverse().join(" / ")').slice(0,220)+'…');
  ok(E('feudHeat(ME,OPP)')>=40,'Bad blood: feud heat '+E('feudHeat(ME,OPP)'));
  E("setTab('inbox')");await sleep(30);
  ok(btn('PROTEST')&&btn('GO PUBLIC')&&btn('MOVE ON'),'Inbox: '+(d.getElementById('stage').textContent.match(/[A-Z ]+WAS ROBBED IN [A-Z ]+/)||['?'])[0]);
  const cash=E('S.cash');btn('PROTEST').click();await sleep(20);
  ok(E('S.cash')<cash&&E('S.disputes[0].stage')==='protest','Protest filed for '+(cash-E('S.cash')));
  const L0=E('ME.losses');E(`S.week=S.disputes[0].resolve;withR(.05,disputeTick)`);
  ok(E('ME.losses')===L0-1&&E('ME.hist[0].r')==='NC','Overturned → No Contest: '+E('S.news[0].msg').slice(0,80));
  E('mkRob(true)');E('disputeChoice(S.disputes[0].id,"protest");S.week=S.disputes[0].resolve;withR(.3,disputeTick)');
  ok(E('S.offers.some(o=>o.grudge==="robbed"&&o.opp===OPP)'),'Rematch ordered: '+E('S.offers.find(o=>o.grudge).desc')+' in '+E('S.offers.find(o=>o.grudge).loc.city'));
  E('mkRob(true)');E('disputeChoice(S.disputes[0].id,"protest");S.week=S.disputes[0].resolve;withR(.9,disputeTick)');
  ok(E('!S.disputes.length&&/Protest rejected/.test(S.news[0].msg)'),'Rejected: '+E('S.news[0].msg'));

  console.log('2. Robbed — go public');
  E('mkRob(true)');const st=E('ME.starPower||0');E('disputeChoice(S.disputes[0].id,"public");S.week=S.disputes[0].resolve;withR(.4,disputeTick)');
  ok(E('S.offers.some(o=>o.grudge==="robbed")'),'He takes the bait: '+E('S.news.find(n=>/bait/.test(n.msg)).msg'));
  E('mkRob(true)');const so=E('OPP.starPower||0');E('disputeChoice(S.disputes[0].id,"public");S.week=S.disputes[0].resolve;withR(.9,disputeTick)');
  ok(E('(OPP.starPower||0)')<so&&/people's champion/.test(E('S.news[0].msg')),'He ducks: '+E('S.news[0].msg').slice(0,90));
  E('mkRob(true)');E('disputeChoice(S.disputes[0].id,"move")');ok(E('!S.disputes.length'),'Move on closes it');

  console.log('3. The gift — their camp cries robbery');
  E('mkRob(false)');E("setTab('inbox')");await sleep(20);
  ok(btn('REMATCH — NEUTRAL')&&btn('REFUSE'),'Inbox: their camp demands a rematch');
  btn('REMATCH — NEUTRAL').click();await sleep(20);
  ok(E('S.offers.some(o=>o.grudge==="gift"&&FIGHT_CAPITALS.some(c=>c.city===o.loc.city))'),'Rematch granted on neutral ground: '+E('S.offers.find(o=>o.grudge).loc.city'));
  E('mkRob(false,true)');E('withR(.3,()=>disputeChoice(S.disputes[0].id,"refuse"))');
  ok(E('S.offers.some(o=>o.forced&&o.grudge)'),'Refuse a title rematch → '+E('S.offers.find(o=>o.forced).desc'));
  E('mkRob(false)');E('S.week=S.disputes[0].exp;disputeTick()');ok(E('S.offers.some(o=>o.grudge)'),'Ignored: matchmaker grants the rematch');

  console.log('4. The grudge rematch');
  E('mkRob(true)');E('disputeChoice(S.disputes[0].id,"public");S.week=S.disputes[0].resolve;withR(.4,disputeTick)');
  E("setTab('offers')");await sleep(20);ok(/GRUDGE REMATCH/.test(d.getElementById('stage').textContent),'Offer shows the 🔥 GRUDGE REMATCH chip');
  E('acceptOffer(S.offers.find(o=>o.grudge),true)');
  const c=E('S.card.findIndex(c=>c.grudge)');ok(c>=0,'Signed: card fight is a grudge match');
  ok(E(`baseHype(S.card[${c}])`)>=Math.min(70,E(`(()=>{const f={...S.card[${c}],grudge:null};return baseHype(f)})()`)+10),'Grudge adds hype: '+E(`baseHype(S.card[${c}])`));
  E(`(()=>{const f=S.card[${c}];let r,g=0;do{r=simulate(f.fa,f.fb,f);}while((r.draw||r.winner!==ME)&&g++<80);r={...r,draw:false,nc:false};if(r.winner!==ME)r={...r,winner:ME,loser:ME===f.fa?f.fb:f.fa,method:"TKO",koRnd:9};processFight(f,r);removeFromCard(f);})()`);
  ok(E('S.news.some(n=>/JUSTICE/.test(n.msg))'),E('S.news.find(n=>/JUSTICE/.test(n.msg)).msg').slice(0,100));

  console.log('5. World robberies');
  E(`(()=>{const a=S.fighters[5],b=S.fighters[6];worldRobbery({winner:a,loser:b,fa:a,fb:b,method:'Split Decision',punchesA:{landed:100},punchesB:{landed:150},loc:hometown(a)})})()`);
  ok(/Controversy in/.test(E('S.news[0].msg')),E('S.news[0].msg'));

  console.log('6. Save, reload, play on');
  E('mkRob(true);saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('S.disputes.length===1&&S.disputes[0].type==="robbed"'),'Open dispute survives a reload');
  for(let i=0;i<20;i++)await adv();ok(E('!S.disputes.some(d=>d.stage==="open")'),'Played 20 weeks → week '+E('S.week')+'; unanswered dispute resolved itself');
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  for(let i=0;i<5;i++)await adv();ok(E('Array.isArray(S.disputes)'),'Old save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
