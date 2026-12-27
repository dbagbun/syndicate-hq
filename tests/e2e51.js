// Promotion mode: a closed league — roster, matchmaking, events, your own champions, legitimacy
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
  await waitFor(()=>d.querySelector('[data-mode="promo"]'),8000,'setup');

  console.log('Founding a promotion');
  d.querySelector('[data-mode="promo"]').click();
  ok(d.getElementById('su-promo').style.display===''&&d.getElementById('su-stable').style.display==='none','Promotion mode shows its own setup');
  d.getElementById('pr-name').value='Bevan Boxing League';d.getElementById('pr-abbr').value='bbl';
  d.querySelector('[data-prhd="4"]').click();d.querySelector('[data-prhd="0"]').click(); // drop MW, add HW → HW, WW, LW
  d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  ok(E('S.mode')==='promo'&&E('S.pr.name')==='Bevan Boxing League'&&E('S.pr.abbr')==='BBL','Name and short name');
  ok(E('S.myF.length')===12&&E('JSON.stringify(prDivs())')==='[0,6,8]','Founding roster: 4 fighters in each of 3 home divisions');
  ok(E('S.myF.every(f=>f.contract.promo&&f.contract.purse>0&&f.contract.fightsRemaining>0&&!getBelts(f.id).length)'),'Everyone on an exclusive per-fight contract');
  ok(E('S.cash')<200000&&E('S.cash')>100000&&E('S.finLog.some(x=>/Signed/.test(x.msg))'),'Signing bonuses paid out of $200,000 ('+E('money(S.cash)')+' left)');
  ok(E('prEv().num')===1&&E('prEv().wk')===E('S.week')+4,'BBL 1 is four weeks away');
  const vis=t=>E(`document.querySelector('.tab[data-tab="${t}"]').style.display`)!=='none';
  E("setTab('event')");ok(vis('event')&&vis('roster')&&!vis('card')&&!vis('offers'),'Fights section: Next event and Roster instead of fight card and offers');
  E("setTab('market')");ok(!vis('tv')&&!vis('staff')&&/SIGN FIGHTERS/.test(d.getElementById('bcast-txt').textContent),'Business: the signing market, no TV deals or gym staff');
  ok(!/Academy/.test(d.getElementById('nav-groups').textContent),'No academy');
  ok(E('goalList().every(g=>g.mode==="promo"||PR_GOALS.has(g.id))')&&E('goalList().length')>=8,'Promotion goals');
  ok(E('legacyRows().some(r=>/Events run/.test(r.l))')&&E('legacyTier(0).name')==='Small-Hall Promoter','Promotion legacy and tiers');

  console.log('Matchmaking');
  const hw=E('JSON.stringify(prRanks(0).map(f=>f.id))'),ww=E('JSON.stringify(prRanks(6).map(f=>f.id))');const H=JSON.parse(hw),Wd=JSON.parse(ww);
  ok(!E(`prAddBout(${H[0]},${Wd[0]},false)`),'Can\'t match fighters from different divisions');
  ok(E(`prAddBout(${H[0]},${H[1]},true)`)&&E('prEv().bouts[0].title'),'#1 v #2 for the vacant title');
  ok(!E(`prAddBout(${H[0]},${H[2]},false)`),'A fighter can only be on the card once');
  E(`prAddBout(${H[2]},${H[3]},true)`);ok(E('prEv().bouts[1].title')===false,'#3 v #4 can\'t fight for the vacant title');
  E('prMain(1)');ok(E(`prEv().bouts[0].a`)===H[2],'Any bout can be made the main event');
  E('prRemoveBout(0);prRemoveBout(0);prAutoFill()');
  ok(E('prEv().bouts.length')===6&&E('prEv().bouts.filter(b=>b.title).length')===3,'Matchmaker fills the card: 6 bouts, 3 vacant titles');
  const pj=JSON.parse(E('JSON.stringify(prProject(prEv()))'));
  ok(pj.att>0&&pj.gate>0&&pj.tv>0&&pj.purses>0&&!pj.ppvOk,`Projection: ${pj.att} fans, gate ${pj.gate}, TV ${pj.tv}, purses ${pj.purses}; no PPV yet`);
  ok(E('S.offers.filter(o=>o.fighter.myFighter).length')===0,'No outside offers for your fighters');

  console.log('Fight night');
  const legit0=E('S.pr.legit'),cash0=E('S.cash');
  while(E('S.week')<E('prEv().wk'))await advP(d,E);
  E('S.myF.forEach(f=>{f.injury=null;f.drugBan=0;})'); // a training injury would (rightly) pull a bout
  await advP(d,E);
  await waitFor(()=>d.getElementById('fn-done'),5000,'results');
  ok(/BBL 1 — results/.test(d.getElementById('fn-body').textContent),'Results screen');
  ok(E('S.pr.stats.events')===1&&E('S.pr.events[0].bouts.length')===6,'Event recorded with 6 results');
  ok(E('S.finLog.some(x=>/BBL 1 — Gate/.test(x.msg))')&&E('S.finLog.some(x=>/BBL 1 — Fighter purses/.test(x.msg))'),'Gate and purses in the ledger');
  ok(E('prBeltCount()')>=1&&E('Object.values(S.pr.belts).every(b=>fById(b.hId).myFighter)'),E('prBeltCount()')+' BBL champion(s) crowned');
  ok(E('S.myF.every(f=>f.contract.fightsRemaining<f.contract.fightsTotal)'),'Every fighter used one fight of his deal');
  ok(E('S.pr.legit')!==legit0&&E('prEv().num')===2&&E('prEv().wk')===E('S.week')+4,'Legitimacy moved; BBL 2 scheduled four weeks out');
  ok(E('S.myF.every(f=>(f.prW||0)+(f.prL||0)+(f.prD||0)===1)'),'Promotion records kept');
  d.getElementById('fn-done').click();

  console.log('Watching the main event live');
  E('S.myF.forEach(f=>{f.injury=null;f.coolUntil=0;})');   // knockouts keep men out: rest the roster so there is a show to watch
  E('prAutoFill()');
  while(E('S.week')<E('prEv().wk'))await advP(d,E);
  E('S.myF.forEach(f=>{f.injury=null;})');
  await advP(d,E,true);
  if(d.getElementById('pf-go'))d.getElementById('pf-go').click();
  let corner=false,rounds=0;
  while(true){
    await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'round');
    if(d.getElementById('h-close').style.display==='block')break;
    if(d.querySelector('.corner-btn'))corner=true;
    d.getElementById('corner-next-btn').click();rounds++;
  }
  ok(!corner,'Spectator mode: no corner calls for a promoter ('+rounds+' rounds watched)');
  d.getElementById('h-close').click();
  await waitFor(()=>d.getElementById('fn-done'),5000,'results2');
  ok(E('S.pr.stats.events')===2&&/BBL 2 — results/.test(d.getElementById('fn-body').textContent),'Then the full results');
  d.getElementById('fn-done').click();

  console.log('A cancelled event');
  E('prEv().bouts=[]');const l2=E('S.pr.legit');
  while(E('S.week')<E('prEv().wk'))await advP(d,E);
  ok(E('buildInbox().some(i=>/HAS NO FIGHTS/.test(i.title))'),'Inbox warns the card is empty');
  await advP(d,E);
  ok(E('S.pr.stats.cancelled')===1&&E('S.pr.legit')<l2&&E('prEv().num')===4,'No fights booked: event cancelled, legitimacy drops');

  console.log('Signing and contracts');
  const fa=E(`(()=>{const f=S.fighters.find(f=>!f.myFighter&&prDivs().includes(f.dIdx)&&f.rank>25&&f.rank<40&&!prCanSign(f)&&prAsk(f).legit<=S.pr.legit);return f&&f.id;})()`);
  E('S.cash+=100000');const c1=E('S.cash'),cost=E(`prSignCost(fById(${fa}))`);
  ok(E(`prSign(fById(${fa}))`)&&E(`fById(${fa}).myFighter`)&&E('S.cash')===c1-cost,'Signed a contender at his asking price (bonus + any buy-out)');
  const top=E(`S.rankings[0][0].id`);
  ok(!E(`prSign(fById(${top}))`)&&!E(`fById(${top}).myFighter`),'The world No.1 won\'t sign with a small promotion');
  E(`S.pr.legit=95;S.cash+=5e6;`);
  const champ=E(`(()=>{const b=S.belts[6].find(b=>b&&!fById(b.hId).myFighter);return b&&b.hId;})()`);
  if(champ){const org=E(`S.belts[6].findIndex(b=>b&&b.hId===${champ})`);ok(E(`prSign(fById(${champ}))`)&&E(`!S.belts[6][${org}]||S.belts[6][${org}].hId!==${champ}`),'A sanctioning champion who signs leaves his belt behind');}
  E('rebuildR()');ok(E('prShare()')>0,'Your fighters show up in the world top 10s: '+Math.round(E('prShare()')*100)+'%');
  const ex=E('S.myF[0].id');E(`fById(${ex}).contract.fightsRemaining=0;fById(${ex}).contract.expiredWeek=S.week;`);
  const it=E(`buildInbox().findIndex(i=>/CONTRACT EXPIRED/.test(i.title)&&i.title.includes(fById(${ex}).name))`);
  ok(it>=0&&/RE-SIGN/.test(E(`buildInbox()[${it}].btns[0].l`)),'Expired contract: re-sign from the inbox');
  E(`buildInbox()[${it}].btns[0].fn()`);ok(E(`fById(${ex}).contract.fightsRemaining`)>0,'Re-signed');
  const ch=E('Object.values(S.pr.belts)[0].hId'),chD=E(`fById(${ch}).dIdx`);
  E(`prRelease(fById(${ch}))`);E('prTick([])');
  ok(!E(`fById(${ch}).myFighter`)&&!E(`prBelt(${chD})`),'Released champion: the title is vacant');

  // save & reload
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('isPromo()')&&E('S.pr.abbr')==='BBL'&&E('S.pr.stats.events')===2&&E('S.myF.every(f=>f.contract.promo)'),'Reload: the promotion, its history and contracts are intact');
  ok(/BBL ROSTER/.test(d.querySelector('.left .ptitle').textContent),'Left panel is the roster');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
