// Boxer mode: the amateur years (tournaments, medals, Olympics, turning pro) and slower star power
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
  let dom=makeDom(html,{shq_guide:'1'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.querySelector('[data-mode="boxer"]'),8000,'setup');

  console.log('Starting as an amateur');
  d.querySelector('[data-mode="boxer"]').click();
  ok(d.querySelector('[data-bxstart="am"]').classList.contains('on'),'Amateur start is the default');
  ok(/starts at 32, max 62/.test(d.getElementById('bx-rule').textContent)&&d.getElementById('bx-v-power').textContent==='47','Amateurs start rawer: each ability 32 + points, max 62');
  d.querySelector('[data-bxstart="pro"]').click();
  ok(/starts at 42, max 75/.test(d.getElementById('bx-rule').textContent),'Switching to a pro start changes the numbers');
  d.querySelector('[data-bxstart="am"]').click();
  d.getElementById('bx-name').value='Kid Galahad';d.getElementById('bx-div').value='8';d.getElementById('bx-stance').value='S';
  d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  ok(E('inAmateurs()')&&E('S.myF.length')===0&&E('S.boxerAm.age')===17&&E('S.boxerAm.rating')===47,'You are a 17-year-old amateur, rating 47, not yet in the pro rankings');
  ok(E('S.cash')===3000,'Start with $3,000');
  ok(E('[...document.querySelectorAll(".tab")].filter(t=>["card","offers","media","sponsors","market","tv","academy"].includes(t.dataset.tab)).every(t=>t.style.display==="none")'),'Pro-only tabs hidden while you\'re an amateur');
  ok(/Amateur career/.test(d.getElementById('stage').textContent)&&/Tournaments/.test(d.getElementById('stage').textContent),'Home is your amateur page');
  ok(/AM/.test(d.getElementById('stable-list').textContent),'Left panel shows your amateur card');

  console.log('Amateur life');
  const c0=E('S.cash'),tp0=E('S.boxerAm.trainPts');
  E('window.__r=Math.random;Math.random=()=>0.1');E('advWeek()');await sleep(30);E('Math.random=__r');MODALS.concat('fn-bg').forEach(id=>d.getElementById(id)?.classList.remove('on'));
  ok(E('S.cash')===c0+100&&E('S.finLog.some(f=>/Amateur stipend/.test(f.msg))'),'$100/week stipend');
  ok(E('S.boxerAm.trainPts')>tp0,'Training points build up');
  E('S.boxerAm.trainPts=10');const p0=E('S.boxerAm.power');
  E('setTab("home")');d.querySelector('[data-amt="power"]').click();
  ok(E('S.boxerAm.power')===p0+1&&E('S.boxerAm.trainPts')===9,'Spend a point: power +1');
  // continental needs a national medal
  E(`window.__cont=amEventsBetween(S.week,S.week+80).find(e=>e.tier==='continental').key;amEnter(__cont);`);
  ok(!E('S.boxerAm.entered.includes(__cont)'),'Can\'t enter the Continentals without a National medal');
  const reg=E(`(()=>{const e=amEventsBetween(S.week+1,S.week+60).find(e=>e.tier==='regional');amEnter(e.key);return e.wk;})()`);
  ok(E('S.boxerAm.entered.length')===1&&E('S.finLog.some(f=>/Regional Championships entry/.test(f.msg))'),'Entered the Regionals ($150)');
  while(E('S.week')<reg){E('advWeek()');await sleep(25);if(d.getElementById('am-bg').classList.contains('on'))break;MODALS.concat('fn-bg').forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  await waitFor(()=>d.getElementById('am-bg').classList.contains('on'),3000,'results');
  ok(/REGIONAL/.test(d.getElementById('am-title').textContent)&&E('S.boxerAm.amW+S.boxerAm.amL')>=1&&E('S.boxerAm.results.length')===1,'Tournament fought: results screen, amateur record '+E('S.boxerAm.amW')+'-'+E('S.boxerAm.amL'));
  d.getElementById('am-close').click();
  E('triggerYearEnd()');await sleep(20);
  ok(!d.getElementById('review-bg')?.classList.contains('on'),'No pro season review while you\'re an amateur');
  ok(E('careerOver()')===false,'Amateur years don\'t count against the career length');

  // save & reload mid-amateur career
  E('saveGame()');let sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('inAmateurs()')&&E('S.boxerAm.name')==='Kid Galahad'&&/Amateur career/.test(d.getElementById('stage').textContent),'Reload: still an amateur');

  console.log('Medals and turning pro');
  E('S.boxerAm.age=17;renderAll()');   // a birthday may have fallen during the test
  ok(!d.getElementById('am-pro'),'Can\'t turn pro at 17');
  E(`(()=>{const a=S.boxerAm;a.age=19;a.medals.push({tier:'national',medal:'gold',yr:1,wk:10},{tier:'world',medal:'silver',yr:1,wk:40});a.star=35;a.amW=31;a.amL=6;a.power=58;a.speed=60;a.chin=55;a.rating=amR(a);a.pot=Math.max(a.pot,80);})()`);
  ok(E('amStipend(S.boxerAm)')===350&&E('amPedigree(S.boxerAm)'),'Medals raise the stipend and make you a decorated amateur');
  E('renderAll()');ok(!!d.getElementById('am-pro'),'Turn-pro button at 18+');
  d.getElementById('am-pro').click();await sleep(30);
  const f=JSON.parse(E('JSON.stringify((f=>({n:f.name,age:f.age,sp:f.starPower,am:f.amRecord,ft:!!f.fastTrack,boxer:f.boxer,st:f.stance,w:f.wins,p:f.power,rank:f.rank}))(meF()))'));
  console.log('    ',JSON.stringify(f));
  ok(!E('S.boxerAm')&&E('S.myF.length')===1&&f.n==='Kid Galahad'&&f.age===19&&f.boxer&&f.st==='S','You are a professional: same name, age, stance');
  ok(f.am==='31-6'&&f.sp===38&&f.ft,'Amateur record kept; medals give star power 38 and the fast-track');
  ok(f.p>=58&&f.w===0,'Your amateur ability carries over; pro record 0-0');
  ok(E('S.offers.some(o=>o.fighter===meF()&&o.debut)'),'Pro debut offer waiting');
  ok(E('S.proWeek')===E('S.week')&&E('seasonIdx(getYear())')===1,'Pro season 1 starts now');
  ok(E('[...document.querySelectorAll(".tab")].filter(t=>["card","offers"].includes(t.dataset.tab)).every(t=>t.style.display!=="none")')||E('setTab("card"),document.querySelector(\'.tab[data-tab="card"]\').style.display!=="none"'),'Fight tabs are back');
  E(`(()=>{const f=meF();S.offers=[];f.coolUntil=0;f.bookedOnCard=false;genOffers();})()`);
  const fo=E('JSON.stringify(S.offers.filter(o=>o.fighter===meF()).map(o=>o.opp.rank))');console.log('     fast-track offer vs #',fo);
  ok(JSON.parse(fo).some(r=>r<=E('meF().rank')-10),'Fast-track: offered an opponent well above your ranking straight away');
  ok(E('legacyRows().find(r=>r.l==="Amateur medals")')!=null,'Amateur medals count towards legacy');

  console.log('Auto turn-pro at 25');
  dom.window.close();dom=makeDom(html,{shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.querySelector('[data-mode="boxer"]'),8000,'setup2');
  d.querySelector('[data-mode="boxer"]').click();d.getElementById('bx-name').value='Old Amateur';d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start2');
  E('S.boxerAm.age=24;S.boxerAm.bday=(S.week+1)%52');E('advWeek()');await sleep(40);MODALS.concat('fn-bg').forEach(id=>d.getElementById(id)?.classList.remove('on'));
  ok(!E('S.boxerAm')&&E('meF()&&meF().age')===25,'At 25 you turn pro whether you like it or not');

  console.log('Star power');
  const sp=JSON.parse(E(`JSON.stringify((()=>{const f=newF({dIdx:0});f.starPower=0;const a=[];for(let i=0;i<4;i++)boostStar(f,9);a.push(Math.round(f.starPower));f.starPower=80;boostStar(f,20);a.push(+(f.starPower-80).toFixed(1));f.starPower=50;boostStar(f,-5);a.push(f.starPower);return a;})())`));
  console.log('     after 4 debut-level wins:',sp[0],'· a title win at 80:',sp[1]);
  ok(sp[0]>=15&&sp[0]<=25,'Four wins make a prospect a name, not a star ('+sp[0]+')');
  ok(sp[1]>=3&&sp[1]<=6,'At 80 star power, a world title adds only '+sp[1]);
  ok(sp[2]===45,'Losing star power is unchanged');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
