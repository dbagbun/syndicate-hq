// Home dashboard (tiles, form, rank movement, diary) and one press = one week
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
async function boot(setup){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  const w=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.localStorage.setItem('shq_guide','1');}}).window;
  const d=w.document,E=x=>w.eval(x);
  const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
  await waitFor(()=>d.getElementById('su-go'),'setup');
  setup(d);d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),'init');
  return {w,d,E,waitFor,$:s=>d.querySelector(s),$$:s=>[...d.querySelectorAll(s)]};
}
(async()=>{
  const {w,d,E,waitFor,$,$$}=await boot(d=>d.querySelector('[data-roster="classic"]').click());
  const home=async()=>{E("setTab('home')");await sleep(30);};
  const closeAll=()=>$$('.evbg.on,.mbg.on').forEach(m=>m.classList.remove('on'));

  console.log('Tiles');
  await home();
  ok($$('.dash-tiles .dt').length===4,'Four tiles');
  const tile=i=>$$('.dash-tiles .dt')[i];
  ok(tile(0).querySelector('.dt-v').textContent===E('money(S.cash)'),'Cash');
  ok(tile(1).querySelector('.dt-v').textContent===E("(weekIn()-weekOut()>=0?'+':'')+money(weekIn()-weekOut())"),'What each week costs');
  E('S.cash=20000;S.cashHistory=[50000,50000,50000,50000,50000,50000,50000,50000,30000,25000]');await home();
  ok(/▼ \$30,000 in 8 weeks/.test(tile(0).textContent)&&!!tile(0).querySelector('.spark.down'),'The trend line and its caption agree');
  ok(!$$('.kv span').some(s=>s.textContent==='Cash'),'Cash is not repeated further down');

  console.log('Form and movement');
  E(`S.week=60;const a=S.myF[0],b=S.myF[1];S.myF.forEach(f=>{f.hist=[];f.rkH=[]});
     a.hist=[{week:59,opp:'X',r:'W',method:'KO'},{week:50,opp:'Y',r:'L',method:'UD'},{week:40,opp:'Z',r:'D',method:'MD'}];
     b.hist=[{week:55,opp:'Q',r:'W',method:'UD'},{week:2,opp:'R',r:'L',method:'UD'}];
     a.rank=20;a.rkH=[[52,a.dIdx,35],[56,a.dIdx,30],[59,a.dIdx,20]];`);
  await home();
  ok(tile(2).querySelector('.dt-v').textContent==='2-1-1','Last twelve months only, all your fighters');
  const row=()=>$(`.hs-row[data-hf="${E('S.myF[0].id')}"]`);
  ok([...row().querySelectorAll('.form i')].map(x=>x.textContent).join('').endsWith('DLW'),'Form runs oldest to newest');
  ok(/^Form: .*Drew, Lost, Won$/.test(row().querySelector('.form').getAttribute('aria-label')),'Form is read out in words');
  ok(/▲10/.test(row().textContent),'Ten places gained over the month');
  E('S.myF[0].rank=40');await home();ok(/▼10/.test(row().textContent),'And places lost');
  E('S.myF[0].rkH=[[59,S.myF[0].dIdx===0?1:0,3]]');await home();ok(!row().querySelector('.mv'),'No arrow after a change of weight');
  E('Object.assign(S.myF[2],{hist:[],bl:[],wins:0,losses:0,draws:0,pre:null})');await home();ok(/No recent bouts/.test($(`.hs-row[data-hf="${E('S.myF[2].id')}"]`).textContent),'Nothing to show says so');

  console.log('Top fighter');
  E("S.myF.forEach((f,i)=>f.rank=50+i);S.myF[1].rank=4");await home();
  ok(tile(3).querySelector('.dt-v').textContent==='#4'&&tile(3).textContent.includes(E('S.myF[1].name')),'Best ranked');
  tile(3).click();ok($('#prof-bg').classList.contains('on')&&$('#prof-name').textContent.includes(E('S.myF[1].name')),'Tapping it opens the profile');
  closeAll();

  console.log('Diary');
  E(`S.card.length=0;S.offers=[];S.auctions=[];S.myF.forEach(f=>{f.injury=null;f.medSusp=0;f.drugBan=0;f.weightCamp=0;});
     const [a,b]=S.myF;a.injury={name:'Cut eye',until:S.week+5,since:S.week};
     S.card.push({isMine:true,fa:a,fb:S.rankings[a.dIdx].find(f=>!f.myFighter),fightWeek:S.week+2});
     const o={fighter:b,opp:S.rankings[b.dIdx][0],exp:S.week+1,purse:1000};S.offers=[o,{...o},{...o,forced:true}];
     S.auctions=[{fid:S.rankings[0][3].id,closes:S.week+3,done:false},{fid:S.rankings[0][4].id,closes:S.week+3,done:true},{fid:S.rankings[0][5].id,closes:S.week+99,done:false}];`);
  const dates=JSON.parse(E('JSON.stringify(dashDiary().map(e=>[e.w-S.week,e.text]))'));
  ok(dates.every((x,i)=>!i||dates[i-1][0]<=x[0]),'Soonest first');
  ok(dates.some(x=>x[0]===1&&/answer 2 fight offers/.test(x[1])),'Offers about to lapse, rematch clauses left out');
  ok(dates.some(x=>x[0]===2&&/ v /.test(x[1])),'Booked fight');
  ok(dates.some(x=>x[0]===5&&/fit again \(cut eye\)/.test(x[1])),'Return from injury');
  ok(dates.filter(x=>/Bidding closes/.test(x[1])).length===1,'Open bidding within six months only');
  await home();
  ok($$('.dy').length>=4&&/in 5 weeks/.test($('.dy-h').parentNode.textContent),'Shown on Home with how far off each is');
  const inj=$$('button.dy').find(x=>/fit again/.test(x.textContent));inj.click();
  ok($('#prof-bg').classList.contains('on'),'A fighter entry opens the profile');closeAll();
  $$('button.dy').find(x=>/answer 2/.test(x.textContent)).click();ok(E("activeTab==='offers'"),'An offer entry opens the offers');

  console.log('One press, one week');
  E('S.card.length=0;S.offers=[];S.auctions=[];S.cash=500000');await home();closeAll();
  const key=(el,k)=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  const busy=()=>$('#advance-overlay').classList.contains('on');
  const settle=async()=>{await waitFor(()=>!busy(),'advance');await sleep(400);closeAll();};
  let wk=E('S.week');
  key(d.body,' ');key(d.body,' ');$('#adv-btn').click();await settle();
  ok(E('S.week')===wk+1,'A second press while the week is turning does nothing');
  wk=E('S.week');key($('#find-btn'),'Enter');key($('#adv-btn'),'Enter');await sleep(700);
  ok(E('S.week')===wk&&!busy(),'Enter on a button is left to the button');
  key(d.body,'Enter');await settle();ok(E('S.week')===wk+1,'Enter elsewhere still advances');
  ok(E('S.myF.every(f=>f.rkH.length&&f.rkH[f.rkH.length-1][0]===S.week)'),'Rankings are noted every week');
  ok(E('JSON.stringify(serializeGame().fighters.find(f=>f.id===S.myF[0].id).rkH)')===E('JSON.stringify(S.myF[0].rkH)'),'And saved');

  console.log('Boxer and Promotion');
  const bx=await boot(d=>{d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();d.getElementById('bx-name').value='Kid Galahad';});
  bx.E("setTab('home')");
  ok(bx.$$('.dash-tiles .dt').length===4&&/World ranking/.test(bx.$('.dash-tiles').textContent)&&!!bx.$('.dy-h'),'A boxer sees his own tiles and diary');
  const pr=await boot(d=>{d.querySelector('[data-mode="promo"]').click();d.querySelector('[data-prroster="founding"]').click();});
  pr.E("setTab('home')");
  ok(/Your show No\. 1/.test(pr.$('#stage').textContent),'A promotion has its next show in the diary');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
