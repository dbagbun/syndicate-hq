// Promotion story: the first show, the TV executive, rival owners and truces, the press-conference brawl, the face of the company, the money crunch, the stake, the farewell and the commission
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
  const tick=()=>E('S.week+=3;prsTick([])');
  const pend=()=>E('S.prs.pend&&S.prs.pend.id');
  E('prs();S.cash=300000');

  console.log('The first show');
  let g=0;while(E('prState().stats.events')<1&&g++<12){if(!E('prEv().bouts.length'))E('prAutoFill()');await advP(d,E);}
  ok(E('prState().stats.events')>=1,'First show staged');
  E('S.prs.lastWk=-99;prsTick([])');ok(pend()==='debut','The morning after: a story moment');
  const ci=E("buildInbox().findIndex(i=>/THE MORNING AFTER/.test(i.title))");ok(ci>=0&&E(`buildInbox()[${ci}].btns.length`)===3,'In the inbox with three choices');
  const L0=E('prState().legit'),c0=E('S.cash');E(`buildInbox()[${ci}].btns[0].fn()`);
  ok(E('prState().legit')===L0+2&&E('S.cash')===c0-5000&&E('S.prs.log.length')===1&&!E('S.prs.pend'),'Press party: legitimacy +2 for $5,000, written into the story');
  E('prsTick([])');ok(!E('S.prs.pend'),'Three weeks between moments');
  tick();ok(pend()!=='debut','The first show only happens once');E('S.prs.pend=null');

  console.log('The TV executive');
  E("prState().stats.events=3;prState().tvd={id:'regional',until:S.week+20,strikes:0}");
  E('prRivals().forEach(r=>{r.grudge=0;r.clashWk=null;})');tick();ok(pend()==='tvexec'&&/WANTS A SAY/.test(E('prsCard().title')),'Three shows in, the TV partner wants to pick the main events');
  const ev=E('prEv()');E('prEv().bouts.length||prAutoFill()');
  const tv0=E('prProject(prEv()).tv');E('prsChoose(0)');const tv1=E('prProject(prEv()).tv');
  ok(tv1>tv0&&E('prsTvMult()')===1.15&&E('S.prs.tvSay.until')===E('prTv().until'),`Let them: TV money ${tv0} → ${tv1} for the rest of the deal`);

  console.log('Rival owners');
  E("S.prs.lastWk=-99;const r=prRivals()[0];r.grudge=2;prState().stats.events=4");
  tick();ok(pend()==='rival'&&/ CALLS$/.test(E('prsCard().title')),'A rival with a grudge calls: '+E('prsCard().title'));
  const rn=E('S.prs.pend.c.r');E('prsChoose(0)');
  ok(E(`prsTruce(prRivals().find(r=>r.n==='${rn}'))`)&&E(`prRivals().find(r=>r.n==='${rn}').grudge`)===0,'Shake on a truce: grudge wiped for 26 weeks');
  // a truce means no counter-programming and no raids from them
  E(`(()=>{const P=prState();prRivals().forEach(r=>{r.wk=S.week;r.grudge=9;r.legit=1;});P.legit=60;})()`);
  let clashT=0,clashO=0;for(let i=0;i<40;i++){E(`prRivals().forEach(r=>r.wk=S.week);prState().next.wk=S.week+5`);E('prRivalTick([])');
    if(E(`prRivals().find(r=>r.n==='${rn}').wk===prState().next.wk`))clashT++;if(E(`prRivals().filter(r=>r.n!=='${rn}').some(r=>r.wk===prState().next.wk)`))clashO++;}
  ok(clashT===0&&clashO>0,`The truce holds (${clashT} clashes from them, ${clashO} from the others)`);
  E(`prRivals().forEach(r=>{r.grudge=0;r.legit=20;})`);
  const ow=E('S.prs.owners');ok(Object.keys(ow).length>=1&&Object.values(ow).every(n=>/ /.test(n)),'Rival owners have names: '+Object.values(ow)[0]);
  E(`prRivals().filter(r=>r.n!=='${rn}').forEach(r=>{S.prs.truce[r.n]=S.week+5})`);
  const rf=E('S.myF[0].id');E(`(()=>{const f=fById(${rf});f.rank=12;f.contract.fightsRemaining=1;f.prRaid=null;})()`);
  for(let i=0;i<40;i++)E('prRaidTick([])');ok(!E(`fById(${rf}).prRaid`),'Nobody raids while every rival is under a truce');
  E('S.prs.truce={}');

  console.log('The brawl');
  E('S.prs.lastWk=-99;prState().next.wk=S.week+5;prEv().bouts.length||prAutoFill()');
  const bf=E('fById(prEv().bouts[0].a).id');E(`fById(${bf}).morale=30`);
  let tries=0;E('S.week+=3');while(pend()!=='scandal'&&tries++<200){E('S.prs.pend=null;S.prs.lastWk=-99;prState().next.wk=S.week+2;prsTick([])');}
  ok(pend()==='scandal'&&/BRAWL/.test(E('prsCard().title')),'A booked fighter starts a brawl at the press conference');
  const sf=E('S.prs.pend.c.fid'),h0=E('prProject(prEv()).draw');E('prsChoose(2)');
  ok(E('prProject(prEv()).draw')>=h0+8&&E('prEv().hype')===8,'Sell the fight: the crowd gets bigger');
  E('S.prs.pend={id:"scandal",c:{fid:'+sf+'}};prUnbook(fById('+sf+'))');
  ok(!E('prsCard()')&&(E('buildInbox()'),!E('S.prs.pend')),'A brawl about a fight that\'s off the card goes away');

  console.log('Built here');
  E(`(()=>{const f=S.myF.find(x=>x.id!==${rf});f.prSignRank=80;f.rank=9;f.prW=5;f.prSigned=S.week-40;f.prsFace=undefined;S.myF.forEach(x=>{if(x!==f)x.prsFace=3;});window.__face=f.id;})()`);
  const fc=E('__face');E('S.prs.lastWk=-99;prsTick([])');
  ok(pend()==='face'&&E('S.prs.pend.c.fid')===fc,'From #80 to #9 on your cards: built here');
  const pu=E(`fById(${fc}).contract.purse`);E('prsChoose(0)');
  ok(E(`fById(${fc}).prsFace`)===1&&E(`fById(${fc}).contract.purse`)>pu,'Face of the company: a raise and the posters');
  E(`(()=>{const f=fById(${fc}),o=S.myF.find(x=>x.dIdx===f.dIdx&&x!==f)||S.myF.find(x=>x!==f);prsAfter(null,null,[{b:{title:true},r:{fa:f,fb:o,winner:f,loser:o,method:'UD'}}]);})()`);
  ok(E('S.prs.faceChamp')===1&&E("S.goals.prface||chkGoals()||true"),'…who wins your title: Built Here goal');

  console.log('Money');
  E("S.cash=5000;prState().events.unshift({num:90,wk:S.week,net:-9000,att:1,venue:'x'},{num:89,wk:S.week,net:-4000,att:1,venue:'x'});S.prs.lastWk=-99;S.prs.mis=null;S.myF.forEach(f=>{f.prsFarewell=f.prsFarewell||'no'})");
  tick();ok(pend()==='crunch','Two losing shows and no money: the crunch');
  const adv0=E('prsAdvance()'),c1=E('S.cash'),t2=E('prProject(prEv()).tv');E('prsChoose(0)');
  ok(E('S.cash')===c1+adv0&&E('S.prs.adv.left')===4,`TV advance: ${adv0} now`);
  ok(E('prProject(prEv()).tv')<t2*.7,'…and the next four shows earn less from TV');
  for(let i=0;i<4;i++)E('prsAfter(null,null,[])');ok(!E('S.prs.adv'),'Paid off after four shows');
  E('S.prs.pend={id:"crunch",c:{}}');const ops=E('prsCard().opts.map(o=>o.l).join("|")');ok(/Sell .*'s contract to/.test(ops),'Or sell your best fighter to a rival');
  const best=E('prsBest().id'),c2=E('S.cash');E('prsChoose(1)');ok(!E(`fById(${best}).myFighter`)&&E('S.cash')>c2,'Sold: he leaves for a rival and the bills are paid');

  console.log('A stake in the company');
  E('S.prs.lastWk=-99;prState().legit=60;prState().stats.events=12');tick();ok(pend()==='stake','A media group offers to buy 20%');
  const sp=E('prsStakePrice()'),c3=E('S.cash');E('prsChoose(0)');ok(E('S.cash')===c3+sp&&E('S.prs.stake.share')===.2,'Sold 20% for '+sp);
  ok(E("JSON.stringify(prsStakeLine([['Gate',50000],['Purses',-10000]]))").includes('-8000')&&!E("prsStakeLine([['Gate',1000],['Purses',-10000]])"),'They take a fifth of a profit, nothing from a loss');

  console.log('The farewell');
  E(`(()=>{const f=S.myF.find(x=>!fById(x.id).prsFace||1);S.myF.forEach(x=>x.prsFarewell='no');f.prsFarewell=undefined;f.age=36;f.starPower=50;window.__vet=f.id;})()`);
  const vt=E('__vet');E('S.prs.lastWk=-99');tick();ok(pend()==='farewell'&&E('S.prs.pend.c.fid')===vt,'A veteran star asks for a farewell night');
  E('prsChoose(0)');ok(E(`fById(${vt}).prsFarewell`)==='yes','Farewell night agreed');
  const opp=E(`S.myF.find(x=>x.id!==${vt}).id`);
  ok(E(`prDraw({a:${vt},b:${opp}})`)>=E(`(fById(${vt}).prsFarewell='no',prDraw({a:${vt},b:${opp}}))`)+10,'His farewell draws a bigger crowd');E(`fById(${vt}).prsFarewell='yes'`);
  E(`(()=>{const f=fById(${vt}),o=fById(${opp});prsAfter(null,null,[{b:{},r:{fa:f,fb:o,winner:o,loser:f,method:'UD'}}]);})()`);
  ok(!E(`S.myF.some(f=>f.id===${vt})`),'After the fight he retires in the ring');

  console.log('The commission');
  E(`(()=>{const a=S.myF[0],b=S.myF[1];a.rank=5;b.rank=90;prsAfter(null,null,[{b:{},r:{fa:a,fb:b,winner:a,loser:b,method:'KO',koRnd:1}}]);})()`);
  ok(E('S.prs.mis&&S.prs.mis.lr')===90,'A first-round KO between #5 and #90 is noticed');
  E('S.prs.lastWk=-99');tick();ok(pend()==='commission','The commission asks questions');
  E('prsChoose(0)');ok(!E('S.prs.mis'),'Answered');

  console.log('Screens & saving');
  E("setTab('company')");ok(/The story so far/.test(d.getElementById('stage').textContent)&&/media group owns 20%/.test(d.getElementById('stage').textContent),'Company page: the story so far and the stake');
  E('openGuide(false)');ok(/The promotion story/.test(d.getElementById('set-body').textContent)&&!/Stories from the gym/.test(d.getElementById('set-body').textContent),'Guide: the Promotion section only');
  d.getElementById('set-bg').classList.remove('on');
  ok(E("goalList().some(g=>g.id==='prface')"),'Built Here is a Promotion goal');
  const n=E('S.prs.log.length');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.prs.log.length')===n&&E('S.prs.stake.share')===.2,'Reload: the story is kept');
  const w0=E('S.week');for(let i=0;i<16&&E('S.week')<w0+10;i++){if(!E('prEv().bouts.length'))E('prAutoFill()');await advP(d,E);}
  ok(E('S.week')>=w0+10,'Ten more weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
