// Boxer mode: tabs open, nobody to sign, a corner of your own; old careers shed signed boxers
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
let w,d,E;
const open=store=>{const dom=makeDom(store);w=dom.window;d=w.document;E=x=>w.eval(x);return dom;};
const close=()=>d.querySelectorAll('.on[id$="-bg"],#celeb').forEach(e=>e.classList.remove('on'));
async function start(mode){
  const dom=open({shq_guide:'1'});
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  if(mode==='boxer'){d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();d.getElementById('bx-name').value='Danny Vale';}
  else if(mode==='promo'){d.querySelector('[data-mode="promo"]').click();d.querySelector('[data-prroster="founding"]').click();}
  else d.querySelector('[data-roster="classic"]').click();
  d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),10000,'init '+mode);
  await sleep(50);close();return dom;
}
// click each group from Home, as a player would the first time
const groups=()=>JSON.parse(E(`JSON.stringify(navShown().map(n=>{setTab('home');Object.keys(navLast).forEach(k=>delete navLast[k]);
  document.querySelector('[data-ng="'+n.id+'"]').click();return [n.id,activeTab,navTabs(n)[0]];}))`));
const lands=g=>g.every(([id,at,first])=>at===first);
const events=()=>E(`(()=>{const seen=new Set();S.cash=500000;S.rep=90;const r=Math.random;
  for(let i=0;i<600;i++){triggerEvent();if(document.getElementById('ev-bg').classList.contains('on')){seen.add(document.getElementById('ev-title').textContent);document.getElementById('ev-bg').classList.remove('on');}}
  return [...seen].join('|');})()`);

(async()=>{
  console.log('Boxer');
  let dom=await start('boxer');
  let g=groups();
  ok(lands(g)&&g.some(x=>x[0]==='biz'&&x[1]==='sponsors')&&g.some(x=>x[0]==='fights'&&x[1]==='card'),'Fights and Business open (they used to bounce to Home)');
  ok(E(`(()=>{setTab('home');const at=[];navShown().forEach((n,i)=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:String(i+1)}));at.push(navGroupOf(activeTab).id===n.id);});return at.every(Boolean)})()`),'Number keys match the buttons');
  ok(!/OLYMPIC|HOT PROSPECT/.test(events()),'No signing offers in the weekly events');
  ok(E(`(()=>{openDeal(S.fighters.find(f=>!f.myFighter&&!f.stable),'sign');return !document.getElementById('deal-bg').classList.contains('on')&&S.myF.length===1})()`),'A boxer cannot sign anyone');

  console.log('Your corner');
  close();E(`S.cash=100000;setTab('team')`);
  ok(/Your corner/.test(d.getElementById('stage').textContent)&&d.querySelectorAll('[data-bxgo]').length===3,'Team page offers trainer, cutman and staff');
  d.querySelector('[data-bxgo="trainers"]').click();
  ok(E('activeTab')==='trainers'&&!!d.querySelector('[data-trhire]'),'Hire a trainer opens the trainer market');
  d.querySelector('[data-trhire]').click();
  const first=E('meF().trainerId');
  d.querySelector('[data-trhire]').click();
  ok(!!first&&E('meF().trainerId')!==first&&E('trPool().filter(t=>t.hired).length')===1,'The trainer you hire takes your corner, and only one is paid');
  E(`setTab('team')`);d.querySelector('[data-bxgo="cutman"]').click();
  d.querySelector('[data-cmhire]').click();
  E(`setTab('team')`);d.querySelector('[data-bxgo="staff"]').click();
  d.querySelector('[data-sthire]').click();
  E(`setTab('team')`);
  ok(E(`[trOf(meF()).name,myCutman().name,staffPerson([...S.staff][0]).name].every(n=>document.getElementById('stage').textContent.includes(n))`),'Team page shows who you hired');

  console.log('A career that already signed someone');
  E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&!x.stable);f.myFighter=true;f.stable='Syndicate HQ';f.contract={cut:.3,fightsRemaining:4};f.wage=300;S.myF.push(f);window.strayId=f.id;saveGame();})()`);
  const stray=E('strayId'),sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=open({shq_save_v3:sv,shq_guide:'1'});
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');d.getElementById('btn-continue').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),10000,'resume');
  ok(E(`S.myF.length===1&&S.myF[0].boxer===true&&!fById(${stray}).myFighter&&!fById(${stray}).contract`),'He is released on loading; you stay');
  dom.window.close();

  console.log('Gym and promotion careers');
  dom=await start('stable');g=groups();
  ok(lands(g)&&g.some(x=>x[0]==='fights'&&x[1]==='card'),'Fights opens the fight card, not the promotion screen');
  dom.window.close();
  dom=await start('promo');g=groups();
  ok(lands(g)&&g.some(x=>x[0]==='fights'&&x[1]==='event'),'Promotion still opens on its events');
  ok(!/OLYMPIC|HOT PROSPECT/.test(events()),'No gym signing events in a promotion');

  console.log(errors.length?'ERRORS:\n'+errors.slice(0,8).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('  ✗ FAIL '+e.message);console.log(errors.slice(0,8).join('\n'));process.exit(1);});
