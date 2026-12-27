// Boxer money: sponsors follow your own name, weekly totals are whole, broadcast offers don't repeat
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(store){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      Object.entries(store||{}).forEach(([k,v])=>w.localStorage.setItem(k,v));
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);

(async()=>{
  let dom=makeDom({shq_guide:'1'}),w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();d.getElementById('bx-name').value='Danny Vale';d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),10000,'init');
  await sleep(50);d.querySelectorAll('.on[id$="-bg"],#celeb').forEach(e=>e.classList.remove('on'));
  const stage=()=>d.getElementById('stage').textContent;
  const names=()=>E(`getSponsors().map(s=>s.name).join('|')`);

  console.log('Sponsors');
  E(`Object.assign(meF(),{wins:0,rank:90,starPower:3});S.sponsors=[];recalcSp();setTab('sponsors')`);
  ok(E('getSponsors().length')===1&&/YOUR WEEK/i.test(stage())&&/STILL TO EARN/i.test(stage())&&/3 professional wins/.test(stage()),'A debutant has one sponsor open and can see what the rest want');
  E(`Object.assign(meF(),{wins:5,rank:55,starPower:40});S.cash=1000;setTab('sponsors')`);
  ok(E('getSponsors().length')===4,'Wins, ranking and star power open more: '+names());
  while(d.querySelector('[data-si]:not([disabled])'))d.querySelector('[data-si]:not([disabled])').click();
  ok(E('S.sponsorInc')===1600&&E('S.cash')>=1000,'All four sign with no fee, $1,600 a week');
  E(`Object.assign(meF(),{rank:1,starPower:80})`);
  ok(E('getSponsors().length')===2,'The top two open to a star');

  console.log('Weekly totals');
  E(`Object.assign(meF(),{starPower:60});S.cash=100000;hireTrainer(trPool().filter(t=>!t.aiId)[0]);renderAll();setTab('sponsors')`);
  const net=E('S.sponsorInc+endorseIncome()-OH()-trainerFees()');
  ok(E('trainerFees()>0&&endorseIncome()>0')&&d.getElementById('net-d').textContent===E(`(n=>(n>=0?'+':'-')+'$'+Math.abs(n).toLocaleString()+'/wk')(${net})`),'"Per week" counts the trainer and endorsements');
  ok(/Endorsements/.test(stage())&&/Trainer/.test(stage()),'The Sponsors page shows the week\'s money line by line');

  console.log('At the ceiling');
  E(`const f=meF();f.pot=f.rating;f.trainPts=3;showProfile(f)`);
  ok(/3 spare points are saved/.test(d.getElementById('prof-camp').textContent),'Spare points are explained');
  E(`const g=meF();g.power-=6;g.rating=Math.round((g.power+g.speed+g.chin)/3);showProfile(g)`);
  ok(!!d.querySelector('#prof-camp [data-attr]:not([disabled])'),'And they can be used once the rating drops');
  d.getElementById('prof-bg').classList.remove('on');

  console.log('Broadcast offers');
  const asked=()=>E(`(()=>{let n=0;S.rep=50;for(let i=0;i<600;i++){triggerEvent();const bg=document.getElementById('ev-bg');
    if(bg.classList.contains('on')){if(document.getElementById('ev-title').textContent==='BROADCAST OPPORTUNITY')n++;bg.classList.remove('on');}}return n;})()`);
  E('S.card=[]');
  ok(asked()===0,'None without a booked fight');
  E(`(()=>{const me=meF();const opp=S.rankings[me.dIdx].find(f=>f!==me&&!f.bookedOnCard);S.card=[{fa:me,fb:opp,isMine:true,fightWeek:S.week+8,purse:5000,orgIds:[]}];me.bookedOnCard=opp.bookedOnCard=true;})()`);
  ok(asked()===1,'Once for a booked fight, never again');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom({shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');d.getElementById('btn-continue').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),10000,'resume');
  ok(E('S.card.length===1')&&asked()===0&&E('S.sponsors.length')===4,'Still once after a reload, and the sponsors are kept');

  console.log(errors.length?'ERRORS:\n'+errors.slice(0,8).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('  ✗ FAIL '+e.message);console.log(errors.slice(0,8).join('\n'));process.exit(1);});
