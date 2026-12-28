// Boxer and Promotion modes at the end: their own documentary and verdict, TKOs counted, and no playing on once retired
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
function makeDom(store){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};
    Object.entries(store).forEach(([k,v])=>w.localStorage.setItem(k,v));}});
}
const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
(async()=>{
  let w=makeDom({shq_guide:'1'}).window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),'setup');
  d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();d.getElementById('bx-name').value='Danny Vale';d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init');

  console.log('A stoppage win is a knockout on the record');
  E(`(()=>{const me=meF(),o=S.rankings[me.dIdx].find(x=>!x.myFighter);const fight={fa:me,fb:o,isMine:true,isTitle:false,purse:5000,venue:null,fightWeek:S.week,beltStake:[]};
    const res=simulate(me,o);Object.assign(res,{draw:false,winner:me,loser:o,method:'TKO'});processFight(fight,res);})()`);
  ok(E('S.totalKOs')===1&&E('koOf(meF())')===1,'TKO win counted: '+E('S.totalKOs'));

  console.log('The documentary is about the fighter');
  E(`const me=meF();Object.assign(me,{wins:20,losses:8,draws:1,kos:9,bestRank:14});S.ppvHeadlined=6`);
  const doc=()=>E(`docChapters().map(c=>c.t+' '+c.sub+' '+c.body).join(' ').replace(/<[^>]*>/g,' ')`);
  let t=doc();
  ok(t.includes('Danny Vale')&&/fighter's story/.test(t)&&/20-8-1, 9 by knockout/.test(t),'Opens on him and his record');
  ok(!/gym|stable|Iron Syndicate/i.test(t),'No gym, stable or promotional war in it');
  ok(E('bxArchetype().title')==='The Showman'&&/He'll be remembered/.test(E('wrapHTML()'))&&!/this gym/.test(E('wrapHTML()')),'Remembered as a fighter');
  ok(!E('bxVote().in')&&/voters rarely look past the belts/.test(E('wrapHTML()')),'No world title, no Hall of Fame ('+E('bxVote().pct')+'%)');
  E('meF().titlesWon=2;S.career.titles=2;S.career.defences=6');
  ok(E('bxArchetype().title')==='The Great Champion'&&E('bxVote().in'),'A long-reigning champion gets in');
  E('meF().titlesWon=0;S.career.titles=0;S.career.defences=0');

  console.log('Retiring ends it');
  E("setTab('legacy')");await sleep(20);d.getElementById('leg-retire').click();await sleep(30);
  ok(E("S.career.ended&&S.career.status==='retired'&&!S.myF.length"),'Retire on the Legacy page retires the fighter');
  const cs=()=>d.getElementById('cs-bg').classList.contains('on'),body=()=>d.getElementById('cs-body').textContent;
  ok(cs()&&!d.getElementById('cs-cont')&&/20-8-1 as a pro · 9 KOs/.test(body())&&!/Greatest fighter|Hall of Legends|this gym/.test(body()),'Final screen: his record, no "keep playing"');
  const wk=E('S.week');d.getElementById('cs-bg').classList.remove('on');E('advWeek()');await sleep(50);
  ok(E('S.week')===wk&&cs(),'No next week: back to the final screen');
  d.getElementById('cs-card').click();await sleep(30);
  ok(cs()&&d.getElementById('set-bg').classList.contains('on'),'Career card opens over the final screen');
  d.getElementById('card-close').click();
  d.getElementById('cs-doc').click();await sleep(20);
  ok(d.getElementById('doc-bg').classList.contains('on')&&/Danny Vale/.test(d.getElementById('doc-body').textContent),'Documentary from the final screen');
  t=doc();ok(/How he'll be remembered/.test(t)&&/Hall of Fame vote/.test(t)&&!/gym|stable/i.test(t),'Retired documentary: verdict and vote');

  console.log('A save retired before this change');
  E(`S.boxerSnap={name:'Danny Vale',nick:'',w:20,l:8,d:1,peak:76,earn:90000};delete S.legends[0].br;S.totalKOs=0;saveGame()`);
  const store={shq_guide:'1'};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k);}
  w=makeDom(store).window;d=w.document;
  await waitFor(()=>d.querySelector('#splash-cont,[data-cont],#splash-menu button'),'splash');
  w.eval('continueGame(readSlot(SAVE_SLOT))');await sleep(100);
  ok(cs()&&!d.getElementById('cs-cont')&&/20-8-1 as a pro/.test(body())&&!/0 KOs/.test(body()),'Reopening shows the final screen; unknown KOs are left out');
  ok(/Danny Vale/.test(w.eval("docChapters()[0].body+docChapters()[0].t")),'Its documentary still works');

  console.log('The promotion has its own documentary');
  w=makeDom({shq_guide:'1'}).window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),'setup2');
  d.querySelector('[data-mode="promo"]').click();d.querySelector('[data-prroster="founding"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init2');
  const pdoc=()=>E(`docChapters().map(c=>c.t+' '+c.sub+' '+c.body).join(' ').replace(/<[^>]*>/g,' ')`);
  t=pdoc();
  ok(/promoter's story/.test(t)&&/No show has been staged/.test(t)&&!/this gym|rented gym|Iron Syndicate came/i.test(t),'A new promotion: its own story, no gym');
  E(`prAutoFill();const P=prState(),e=P.next;S.week=e.wk;prRunCard(false)`);
  await waitFor(()=>E('prState().stats.events')>0,'show');
  d.getElementById('fn-bg').classList.remove('on');
  t=pdoc();const star=E('prStars()[0].f.name');
  ok(t.includes('The rival leagues')&&t.includes('The fighters')&&t.includes(star)&&t.includes('on your shows'),'After a show: rivals and the fighters who boxed on it');
  ok(!/Hall of Fame vote/.test(t)&&E('prArchetype().title')==='The Small-Hall Promoter','Still running: the story so far');
  E(`Object.assign(prState(),{peak:85,legit:85});Object.assign(prState().stats,{events:80,champs:12,ppv:30,titleFights:60})`);
  ok(E('prArchetype().title')==='The Empire Builder'&&E('prVote().in'),'A great promotion is voted in ('+E('prVote().pct')+'%)');
  E('prState().peak=40');ok(!E('prVote().in'),'No national name, no place');E('prState().peak=85');
  E("endCareer('retired')");await sleep(50);
  const pb=d.getElementById('cs-body').textContent;
  ok(/80 shows/.test(pb)&&/as a promoter/.test(pb)&&!/Greatest fighter|this gym|world titles? · /.test(pb),'Final screen is about the promotion');
  ok(/Hall of Fame vote/.test(pdoc())&&/How you'll be remembered/.test(pdoc()),'Its documentary ends with the vote');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
