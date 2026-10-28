// Promotion business: TV partners, calendar and rival shows, investments, fighter demands, raids, bidding, sanctioning bodies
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
  d.querySelector('[data-mode="promo"]').click();
  d.querySelector('[data-prroster="founding"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');

  console.log('The company screen');
  const vis=t=>E(`document.querySelector('.tab[data-tab="${t}"]').style.display`)!=='none';
  E("setTab('company')");
  ok(vis('company')&&!vis('rivalry')&&/THE COMPANY/.test(d.getElementById('bcast-txt').textContent),'Business → Company tab (no Iron Syndicate rivals page)');
  const st=d.getElementById('stage').textContent;
  ok(/TV partner/.test(st)&&/Investments/.test(st)&&/Sanctioning bodies/.test(st)&&/Rival promotions/.test(st),'TV, calendar, investments, bodies and rivals on one page');
  ok(E('prRivals().length')===3&&E('prRivals().every(r=>r.abbr&&r.legit>0&&r.wk>S.week)'),'Three rival promotions with shows scheduled');
  ok(E('prTv().id')==='regional'&&E('prTv().until')===E('S.week')+26,'Starts on a 26-week regional TV deal');

  console.log('TV partner');
  const tv1=E('prProject(prEv()).tv');
  ok(!E("prTvSign('network')"),'The national network wants more legitimacy');
  E('S.pr.legit=40;S.pr.tvd.until=S.week+3');const c0=E('S.cash');
  ok(E("prTvSign('network')")&&E('prTv().id')==='network'&&E('S.cash')===c0+E('PR_TV.network.sign'),'Network deal signed in the last weeks of the old one, with a signing fee');
  E('S.pr.legit=5');
  ok(E('prProject(prEv()).tv')>tv1*1.3,'Network pays more for the same card');
  ok(!E("prTvSign('spot')"),'Locked in until near the end of the deal');
  E("S.pr.tvd={id:'stream',until:S.week+26,strikes:0}");E('S.pr.legit=80');
  ok(!E('prProject(prEv()).ppvOk'),'StreamMax: no pay-per-view');
  E("S.pr.tvd={id:'regional',until:S.week+26,strikes:0};S.pr.legit=5");

  console.log('Calendar and rival shows');
  const opts=JSON.parse(E('JSON.stringify(prDateOpts())'));
  ok(opts[0]===E('S.week')+1&&opts.length>=8,'Event date can be moved: Weeks '+opts[0]+'–'+opts[opts.length-1]);
  E('prAutoFill()');const r0=E('prRivals()[0].n');
  E(`prRivals()[0].wk=prEv().wk;prRivals()[0].legit=60`);
  const pc=JSON.parse(E('JSON.stringify(prProject(prEv()))'));
  ok(pc.clash&&pc.cut>.15,'A rival show on the same night is a clash ('+Math.round(pc.cut*100)+'% off)');
  ok(E("buildInbox().some(i=>/SAME NIGHT/.test(i.title))")||E('prEv().wk-S.week')>3,'Inbox warns about the clash');
  E("setTab('event')");ok(/⚔/.test(d.getElementById('pr-date').textContent),'Date picker marks the rival show');
  const g0=E('prProject(prEv()).gate'),nb0=E('prEv().bouts.length');E('prRivals().forEach((r,i)=>{if(i)r.wk=prEv().wk+5})');E('prSetDate(prEv().wk+1)');
  ok(E('prProject(prEv()).gate')>g0&&!E('prProject(prEv()).clash'),'Moving the date avoids it');
  E('prRivals()[0].wk=S.week');E('prRivalTick([])');ok(E('prRivals()[0].seq')>0&&E('prRivals()[0].wk')>E('S.week'),'Rivals run their own shows');

  console.log('Investments');
  E('S.cash=5e6');
  ok(!E("prBuy('arena')"),'An arena needs legitimacy');
  E('S.pr.legit=25');const oh0=E('OH()');
  ok(E("prBuy('arena')")&&E('prInv().arena')===1&&E('prEv().venue')==='own'&&E('prVenue(prEv()).own'),'Built a hall — the next show moves in');
  ok(E('prProject(prEv()).rent')===0&&E('OH()')>oh0,'No rent; weekly upkeep instead');
  ok(E("prBuy('stream')")&&E('prInv().stream.subs')===0,'Streaming channel launched');
  ok(E("prBuy('scout')")&&E('prInv().scout')===1,'Scouting network level 1');
  for(let i=0;i<200&&!E('(prInv().finds||[]).length');i++)E('prScoutTick([])');
  ok(E('(prInv().finds||[]).length')>0&&E('fById(prInv().finds[0]).stable')==null,'Scouts find an unsigned prospect');
  const pf=E('S.myF[0].id'),sp0=E(`fById(${pf}).starPower||0`);
  ok(E(`prPush(fById(${pf}))`)&&E(`fById(${pf}).starPower`)>sp0,'Media push raises star power');
  ok(!E(`prPush(fById(${pf}))`),'…once every 8 weeks');

  console.log('Fight night with the new business');
  E('S.myF.forEach(f=>{f.injury=null;f.drugBan=0;f.coolUntil=0;f.prHold=null;f.prDem=null;})');
  E('prEv().bouts=[];prAutoFill()');
  while(E('S.week')<E('prEv().wk'))await advP(d,E);
  E('S.myF.forEach(f=>{f.injury=null;})');
  await advP(d,E);await waitFor(()=>d.getElementById('fn-done'),5000,'results');
  ok(E('S.pr.stats.events')===1&&E('S.pr.lastEv')===E('S.week'),'Event run; the calendar remembers it');
  ok(E('prInv().stream.subs')>0,'Subscribers sign up after the show: '+E('prInv().stream.subs'));
  ok(!E('S.finLog.some(x=>/Venue rent/.test(x.msg))'),'No rent in your own hall');
  d.getElementById('fn-done').click();
  const subs=E('prInv().stream.subs'),cs=E('S.cash');E('prStreamTick()');
  ok(E('S.cash')>cs&&E('prInv().stream.subs')<subs,'Subscribers pay weekly and drift away between shows');

  console.log('Fighter demands');
  E('S.pr.tvd.strikes=0');
  const d6=E('prDivs()[0]');
  const H=JSON.parse(E(`JSON.stringify(prRanks(${d6}).map(f=>f.id))`));
  // a fighter who has outgrown his deal holds out
  E(`fById(${H[0]}).starPower=40;fById(${H[0]}).contract.purse=100;fById(${H[0]}).contract.fightsRemaining=3;fById(${H[0]}).prDem=null;`);
  for(let i=0;i<150&&!E(`fById(${H[0]}).prHold`);i++)E('prDemandTick([])');
  ok(E(`!!fById(${H[0]}).prHold`)&&E(`prHolding(fById(${H[0]}))`),'Underpaid fighter holds out');
  ok(!E(`prFree(fById(${H[0]}))`)&&!!E(`prRefuses(fById(${H[0]}),fById(${H[1]}),false)`),'He can\'t be booked');
  const hi=E(`buildInbox().findIndex(i=>/HOLDING OUT/.test(i.title))`);ok(hi>=0,'Holdout in the inbox');
  E(`buildInbox()[${hi}].btns[0].fn()`);ok(!E(`fById(${H[0]}).prHold`)&&E(`fById(${H[0]}).contract.purse`)>100,'Paid him: back in camp on a new purse');
  // a miserable fighter asks to leave
  E(`fById(${H[1]}).morale=5;fById(${H[1]}).prDem=null;fById(${H[1]}).prHold=null;`);
  for(let i=0;i<10;i++){E(`fById(${H[1]}).morale=5`);E('prDemandTick([])');}
  ok(E(`fById(${H[1]}).prDem&&fById(${H[1]}).prDem.t`)==='release','Miserable for ten weeks: asks for his release');
  const ri=E(`buildInbox().findIndex(i=>/WANTS HIS RELEASE/.test(i.title))`);
  E(`buildInbox()[${ri}].btns[1].fn()`);ok(E(`prHolding(fById(${H[1]}))`)&&E(`fById(${H[1]}).myFighter`),'Refused: he stays but sits out');
  E(`fById(${H[1]}).prHold=null;fById(${H[1]}).morale=5;fById(${H[1]}).prLow=11`);E('prDemandTick([])');
  ok(!E(`fById(${H[1]}).prDem`),'Having been told no, he won\'t ask again for half a year');
  E("S.pr.tvd={id:'regional',until:S.week+20,strikes:1};S.pr.lastEv=S.week-2");E('prTvCheck({bouts:[1,2,3]},{tv:10000})');
  ok(E('S.pr.tvd.strikes')===0,'A clean show wipes a TV breach');
  // ranked men won't fight nobodies
  E('S.pr.legit=99;S.cash=5e6');
  const A=E(`(()=>{const f=S.fighters.find(f=>f.rank<=10&&!f.myFighter&&!getBelts(f.id).length);prSign(f,true,true);return f.id;})()`);
  const B=E(`(()=>{const a=fById(${A});const f=S.fighters.find(f=>f.dIdx===a.dIdx&&f.rank>a.rank+60&&!f.myFighter);prSign(f,false,true);return f.id;})()`);
  ok(!!E(`prRefuses(fById(${A}),fById(${B}),false)`)&&!E(`prAddBout(${A},${B},false,true)`),'A top-10 fighter refuses a nobody');
  // title shot demand
  const td=E(`fById(${A}).dIdx`);E(`(()=>{const ch=fById(${B});S.pr.belts[${td}]={hId:ch.id,hName:ch.name,def:0,wonWeek:S.week};const a=fById(${A});a.streak=5;a.prW=4;})()`);
  E(`S.myF.filter(f=>f.dIdx===${td}&&f.id!==${A}&&f.id!==${B}).forEach(f=>{f.prW=0;f.streak=0;})`);
  E('prDemandTick([])');
  ok(E(`fById(${A}).prDem&&fById(${A}).prDem.t`)==='title'&&E("buildInbox().some(i=>/WANTS HIS TITLE SHOT/.test(i.title))"),'Unbeaten contender demands a title shot');
  ok(E(`prRefuses(fById(${A}),fById(${B}),true)`)===null,'…and only takes the title fight');

  console.log('Raids, bidding and the bodies');
  const rf=E(`fById(${A}).id`);E(`fById(${rf}).contract.fightsRemaining=1;fById(${rf}).prRaid=null;`);
  for(let i=0;i<80&&!E(`fById(${rf}).prRaid`);i++)E('prRaidTick([])');
  ok(E(`!!fById(${rf}).prRaid`)&&E(`prRivals().some(r=>r.n===fById(${rf}).prRaid.by)`),'A rival promotion goes after a contender near the end of his deal');
  E(`fById(${rf}).contract.fightsRemaining=0;fById(${rf}).contract.expiredWeek=S.week-2;`);E('prRaidTick([])');
  ok(E(`fById(${rf}).leavingTo`)===E(`fById(${rf}).prRaid.by`),'Unanswered: he agrees to join them');
  const rc=E(`prResignCost(fById(${rf}))`),base=E(`prAsk(fById(${rf})).bonus`);
  ok(rc>base,'Matching costs more than his normal ask');
  E(`prResign(fById(${rf}))`);ok(!E(`fById(${rf}).leavingTo`)&&!E(`fById(${rf}).prRaid`)&&E(`fById(${rf}).contract.fightsRemaining`)>0,'Matched: he stays');
  const af=E(`(()=>{const f=S.fighters.find(f=>!f.myFighter&&!f.stable&&fighterValue(f)>=7000);if(!f)return null;S.auctions=(S.auctions||[]).filter(a=>a.fid!==f.id);auctionOpen(f);const A=auctionOf(f);if(A&&!A.top)A.top={by:A.bidders[0]||RIVALS[0],bonus:prAsk(f).bonus*3,cut:.2,wage:0,fights:3};return A?f.id:null;})()`);
  if(af)ok(E(`prSignCost(fById(${af}))`)>=E(`auctionOf(fById(${af})).top.bonus`)*1.1&&/🔨/.test(E(`prBidNote(fById(${af}))`)),'Bidding war: you have to beat the rival bid');
  else ok(true,'(no free agent worth a bidding war this run)');
  E('S.pr.legit=45;S.week=Math.ceil(S.week/13)*13;prBodies().offer=null;prBodies().deal=null');E('prBodyTick()');
  ok(!!E('prBodies().offer'),'At legitimacy 40+ a body offers recognition');
  const dr0=E('prDraw({a:'+A+',b:'+B+',title:true})');
  E('S.cash=5e6;prBodyAccept()');ok(E('prRecog()')&&E('prDraw({a:'+A+',b:'+B+',title:true})')>dr0,'Recognised titles draw more');
  const bc=E(`(()=>{for(const d of [0,1,2,3,4,5,6,7,8,9,10,11,12]){const b=(S.belts[d]||[]).find(b=>b&&!fById(b.hId).myFighter);if(b)return b.hId;}return null;})()`);
  if(bc){const org=E(`getBelts(${bc})[0].org`);E('S.pr.legit=99');E(`prSign(fById(${bc}),false,true)`);ok(E(`prBodies().rel['${org}']`)<0,'Signing a body\'s champion sours relations with the '+org);}

  // save & reload
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('prInv().arena')===1&&E('!!prInv().stream')&&E('prRivals().length')===3&&E('prRecog()'),'Reload: investments, rivals and the recognition deal are kept');
  E('S.myF.forEach(f=>{f.prHold=null;f.prDem=null;f.injury=null;})');
  for(let i=0;i<10;i++){E('prAutoFill()');await advP(d,E);if(d.getElementById('fn-done'))d.getElementById('fn-done').click();}
  E("setTab('company')");E("setTab('event')");E("setTab('roster')");E("setTab('market')");
  ok(E('S.pr.stats.events')>=2,'Ten more weeks run cleanly ('+E('S.pr.stats.events')+' events)');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
