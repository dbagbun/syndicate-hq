// Boxer story: a nemesis who turns pro with you, story moments with choices, the fight everyone wants, the crossroads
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
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  w.localStorage.setItem('shq_guide','1');
  await waitFor(()=>d.querySelector('[data-mode="boxer"]'),8000,'setup');
  d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();
  d.getElementById('bx-name').value='Danny Bevan';d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  const tick=()=>E('S.week+=2;bxStoryTick([])');
  E('(()=>{const me=meF();if(divLimit(me.dIdx))me.walkLb=divLimit(me.dIdx)*1.05;})()');   // a comfortable weight: no weight-cut story moments here

  console.log('The nemesis');
  tick();
  const n=E('S.bxs.nem');
  ok(n!=null&&E(`fById(${n}).dIdx===meF().dIdx&&Math.abs(fById(${n}).age-meF().age)<=2&&fById(${n}).nemesisOf===meF().id`),'A nemesis: same division, same age — '+E(`fById(${n}).name`));
  ok(E('S.bxs.pend')==='nemesis','First story moment: he turns pro too');
  const it=E("buildInbox().findIndex(i=>/TURNS PRO TOO/.test(i.title))");
  ok(it>=0&&E(`buildInbox()[${it}].btns.length`)===2,'In the inbox with two choices');
  const sp=E('meF().starPower'),h=E('S.bxs.heat');
  E(`buildInbox()[${it}].btns[1].fn()`);
  ok(!E('S.bxs.pend')&&E('S.bxs.heat')>h&&E('meF().starPower')>sp&&E('S.bxs.log[0].t').includes('TURNS PRO'),'"I\'ll knock him out": star power up, the heat rises, it goes in your story');
  E("setTab('team')");ok(/Your story/.test(d.getElementById('stage').textContent)&&d.getElementById('stage').textContent.includes(E(`fById(${n}).name`)),'Team page: your nemesis and the story so far');

  console.log('Turning points');
  E('bxStoryTick([])');ok(!E('S.bxs.pend'),'At most one moment every couple of weeks');
  E('meF().wins=1');tick();ok(E('S.bxs.pend')==='firstwin','First pro win');
  const tp=E('meF().trainPts||0');E('bxChoose(1)');ok(E('meF().trainPts')===tp+3,'"Straight back to the gym": three training points');
  E('meF().losses=1');tick();ok(E('S.bxs.pend')==='firstloss','First loss');E('bxChoose(1)');
  tick();ok(!E('S.bxs.pend')||E('S.bxs.pend')==='family','Nothing repeats');
  E('S.bxs.pend=null');

  console.log('The fight everyone wants');
  E(`(()=>{const me=meF(),n=fById(${n});me.rank=20;n.rank=14;n.coolUntil=0;n.bookedOnCard=false;me.bookedOnCard=false;me.injury=null;S.card=S.card.filter(c=>c.fa!==me&&c.fb!==me);})()`);
  tick();ok(E('S.bxs.pend')==='nemfight'||E('S.bxs.pend')==='nemrise','Both ranked and close: '+E('S.bxs.pend'));
  if(E('S.bxs.pend')==='nemrise'){E('bxChoose(1)');E(`meF().rank=20;fById(${n}).rank=14`);tick();}
  ok(E('S.bxs.pend')==='nemfight','"The fight everyone wants"');
  E('bxChoose(1)');ok(E('S.bxs.nemAsk')>E('S.week')&&!E('S.bxs.done.nemfight'),'"Not yet": it comes back later');
  E(`S.week=S.bxs.nemAsk;meF().rank=20;fById(${n}).rank=14;S.bxs.lastWk=0`);E('bxStoryTick([])');
  ok(E('S.bxs.pend')==='nemfight','…and here it is again');
  E('bxChoose(0)');ok(E(`S.offers[0].opp.id===${n}&&S.offers[0].nem&&S.offers[0].fighter===meF()`),'Signed: the nemesis fight leads the offers page, with a bigger purse');
  E(`bxStoryAfter({fa:meF(),fb:fById(${n}),isMine:true},{winner:meF(),draw:false})`);
  ok(E('S.bxs.nemWins')===1&&E('S.bxs.nemFights')===1&&E("goalList().some(g=>g.id==='bxnem')"),'Beat him: the Settled It goal');
  ok(E('S.bxs.nemAsk')>E('S.week'),'A rematch will come round');

  // save & reload
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.bxs.nem')===n&&E('S.bxs.nemWins')===1&&E('S.bxs.log.length')>=3,'Reload: the story is kept');

  console.log('A new rival');
  E(`S.fighters=S.fighters.filter(f=>f.id!==${n});rebuildR();S.bxs.pend=null;S.bxs.lastWk=0;bxStoryTick([])`);
  ok(E('S.bxs.nem')!==n&&E('!!bxNem()')&&E('S.bxs.nemWins')===0&&E('S.bxs.pend')==='nemesis','If the nemesis is gone, a new rival steps up — '+E('bxNem().name'));
  ok(E('(()=>{const f=bxNem();const a=f.age;f.age=30;const r=S.fighters.filter(x=>!x.myFighter&&!(x.nemesisOf!=null&&x.age<36)).includes(f);f.age=a;return !r;})()'),'…and is protected from early retirement');
  E('S.bxs.pend=null');
  console.log('The crossroads');
  E('S.bxs.pend=null;S.bxs.done.nemesis=true;S.bxs.done.family=true;S.bxs.done.contender=true;S.bxs.done.nemrise=true;S.bxs.nemAsk=S.week+99;meF().age=33;meF().wear=60;S.bxs.lastWk=0');
  E('bxStoryTick([])');ok(E('S.bxs.pend')==='crossroads','33 and taking punishment: the crossroads');
  E('bxChoose(1)');ok(E('meF().retireTalk')>E('S.week')&&!E('S.career.ended'),'"One more run"');
  E('S.bxs.done.crossroads=false;S.bxs.lastWk=0;bxStoryTick([])');E('bxChoose(0)');
  ok(!E('meF()')||E('S.career.ended')||E('S.boxerSnap&&S.boxerSnap.name')==='Danny Bevan','"Retire on your own terms" ends the career');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
