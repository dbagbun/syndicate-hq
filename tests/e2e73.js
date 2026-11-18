// Calendar dates and era rules: a starting year, real Saturday dates, 15-round title fights, rules that follow history, fixed and custom rules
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
async function start(year,mode,custom){
  const dom=makeDom(html,{shq_guide:'1'});const w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();
  if(year){const y=d.getElementById('su-year');y.value=String(year);y.dispatchEvent(new w.Event('input'));}
  if(mode)d.querySelector(`[data-era="${mode}"]`).click();
  if(custom)custom(d,w);
  const sum=d.getElementById('era-sum').textContent;
  d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),10000,'start');return {dom,w,d,E,sum};
}
(async()=>{
  console.log('Dates');
  let {dom,w,d,E,sum}=await start(1979);
  ok(/In 1979: 15-round title fights · three-knockdown rule · standing eight count · saved by the bell/.test(sum),'New-career screen, 1979: '+sum);
  ok(E('S.cal.y0')===1979&&E('S.era.mode')==='history','The career starts in 1979, following history');
  const d1=E('wkLong(1)'),d2=E('wkLong(2)');
  ok(/^Saturday \d+(st|nd|rd|th) January 1979$/.test(d1)&&/^Saturday/.test(d2),`Week 1 is ${d1}; week 2 is ${d2}`);
  ok(E('wkLong(53)').endsWith('1980')&&/January/.test(E('wkLong(53)')),'A season later: '+E('wkLong(53)'));
  ok(E('(()=>{for(let w=1;w<1100;w++){const a=wkDate(w),b=wkDate(w+1);if(b.getUTCDay()!==6||(b-a)/864e5<7||(b-a)/864e5>14)return false;}return true;})()'),'Twenty years of weeks: every one a Saturday, always moving forward');
  ok(E('calYearOf(52*20+1)')===1999&&/January/.test(E('wkLong(52*20+1)')),'Still in step with the calendar twenty seasons on: '+E('wkLong(52*20+1)'));
  ok(E("['1st','2nd','3rd','4th','11th','12th','13th','21st','22nd','23rd'].join()")===E("[1,2,3,4,11,12,13,21,22,23].map(ordSfx).join()"),'1st, 2nd, 3rd, 11th, 12th, 13th, 21st…');
  E("setTab('home')");ok(/Saturday .* 1979/.test(d.getElementById('bcast-txt').textContent)&&/1979/.test(d.getElementById('season-label').textContent),'Home and the top bar show the date: '+d.getElementById('bcast-txt').textContent);
  await adv(d,E);
  ok(!/Wk\d/.test(d.getElementById('news-list').textContent)&&/Jan/.test(d.getElementById('news-list').textContent),'The news feed is dated');
  const inbox=E("buildInbox().map(i=>i.desc+' '+i.title).join(' ')");ok(!/\bWeek \d/.test(inbox),'No "Week N" left in the inbox');

  console.log('Era rules, 1979');
  ok(E('eraRules().tr.WBC')===15&&E('eraRules().kd3')&&E('eraRules().s8')&&E('eraRules().bell'),'1979: 15 rounds, three-knockdown rule, standing eight, saved by the bell');
  const tr=E(`(()=>{const d0=S.belts.findIndex((dv,i)=>!isW(i)&&dv.some(b=>b));const b=S.belts[d0].find(x=>x);const c=fById(b.hId),o=S.rankings[d0].find(x=>x.id!==c.id&&!getBelts(x.id).length);return schedRounds(c,o,null);})()`);
  ok(tr===15,'A men\'s world title fight is scheduled for 15 rounds');
  ok(E(`(()=>{const d0=DIVS.findIndex((x,i)=>isW(i));const R=S.rankings[d0];const b=S.belts[d0].find(x=>x);const c=fById(b.hId),o=R.find(x=>x.id!==c.id&&!getBelts(x.id).length);return schedRounds(c,o,null);})()`)===10,'Women\'s title fights stay at 10');
  const t15=E(`(()=>{const d0=S.belts.findIndex((dv,i)=>!isW(i)&&dv.some(b=>b));const b=S.belts[d0].find(x=>x);const c=fById(b.hId),o=S.rankings[d0].find(x=>x.id!==c.id&&!getBelts(x.id).length);const fs=createFight(c,o,null);let n=0;while(!fs.winner&&fs.round<fs.maxR){fightRound(fs,'box','box');n++;}const r=finalizeFight(fs);return JSON.stringify({max:fs.maxR,n,cards:r.judges[0].rounds.length,dec:isDec(r.method)});})()`);
  const T=JSON.parse(t15);ok(T.max===15&&(T.dec?T.cards===15:true),'A 15-round fight runs the distance: '+t15);
  const s8=E(`(()=>{let n=0;for(let i=0;i<200;i++){const a=S.fighters[3],b=S.fighters[8];const fs=createFight(a,b,null);fs.sides.b.h=14;fightRound(fs,'ko','balanced');if(fs.evts[0].exchanges.some(x=>/STANDING EIGHT/.test(x.act)))n++;}return n;})()`);
  ok(s8>0,`Standing eight counts happen to badly hurt fighters (${s8} in 200 tries)`);

  console.log('History moves on');
  E('S.week=52*4');await adv(d,E);
  ok(E('calYearOf(S.week)')===1983&&E('eraRules().tr.WBC')===12&&E('eraRules().tr.WBA')===15,'1983: the WBC goes to 12 rounds, the WBA is still on 15');
  ok(E("S.news.some(n=>/📜 1983: The WBC cuts its world title fights from 15 rounds to 12/.test(n.msg))")&&E("S.career.timeline.some(t=>t.icon==='📜')"),'The news and the timeline report it');
  ok(E("eraTitleRounds(['WBC'])")===12&&E("eraTitleRounds(['WBA'])")===15&&E("eraTitleRounds(['WBC','WBA'])")===15,'A unification with a WBA belt on the line is still 15 rounds');
  E('S.week=52*21');await adv(d,E);
  ok(E('calYearOf(S.week)')===2000&&!E('eraRules().kd3')&&!E('eraRules().s8')&&!E('eraRules().bell')&&Object.values(E('eraRules().tr')).every(v=>v===12),'By 2000: modern rules all round');
  E('openSettings()');ok(/RULES — FOLLOWING HISTORY/.test(d.getElementById('set-body').textContent)&&/Now \(2000\)/.test(d.getElementById('set-body').textContent),'Settings show the rules now in force');
  d.querySelector('[data-setera="classic"]').click();ok(E('S.era.mode')==='classic'&&E('eraRules().tr.WBC')===15,'Settings: switch to Classic rules mid-career');
  d.querySelector('[data-setera="custom"]').click();const ck=d.querySelector('#st-era-custom [data-erak="kd3"]');ck.checked=!ck.checked;ck.dispatchEvent(new w.Event('change'));
  ok(E('S.era.mode')==='custom'&&E('eraRules().kd3')===ck.checked,'Custom: tick the rules one by one');
  d.getElementById('set-bg').classList.remove('on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  ok(/2000/.test(d.getElementById('splash-save').textContent)&&/SAT/.test(d.getElementById('splash-save').textContent),'The start menu shows the saved game\'s date: '+d.getElementById('splash-save').textContent.slice(18,50));
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.cal.y0')===1979&&E('S.era.mode')==='custom','Reload: the calendar and the rules are kept');
  dom.window.close();

  console.log('Fixed rules');
  ({dom,w,d,E,sum}=await start(2010,'classic'));
  ok(/15-round title fights · three-knockdown rule · standing eight count · saved by the bell/.test(sum)&&E('eraRules().tr.IBF')===15&&E('calYearOf(S.week)')===2010,'Classic rules in 2010: 15 rounds and all the old rules');
  E('S.week=52*3');await adv(d,E);ok(E('eraRules().tr.WBC')===15&&!E("S.news.some(n=>/📜/.test(n.msg))"),'…and they never change');
  dom.window.close();
  ({dom,w,d,E,sum}=await start(1975,'custom',(d,w)=>{const s=d.querySelector('#era-custom [data-erak="tr"]');s.value='15';s.dispatchEvent(new w.Event('change'));const k=d.querySelector('#era-custom [data-erak="kd3"]');k.checked=true;k.dispatchEvent(new w.Event('change'));}));
  ok(E('S.era.mode')==='custom'&&E('eraRules().tr.WBA')===15&&E('eraRules().kd3')&&!E('eraRules().s8')&&/15-round title fights · three-knockdown rule/.test(sum),'Custom on the new-career screen: '+sum);
  dom.window.close();
  ({dom,w,d,E,sum}=await start());
  ok(E('S.cal.y0')===E('REAL_YEAR')&&!E('eraRules().kd3')&&E('eraRules().tr.WBC')===12,'Default: this year, modern rules');
  const kd=E(`(()=>{let three=0;for(let i=0;i<300;i++){const a=S.fighters[3],b=S.fighters[8];const fs=createFight(a,b,null);fs.sides.b.h=30;fs.sides.b.chin=20;while(!fs.winner&&fs.round<3)fightRound(fs,'ko','balanced');if(fs.stopReason==='Three knockdowns in a round')three++;}return three;})()`);
  ok(kd===0,'No three-knockdown stoppages under modern rules');
  {let bad=0,seen=0;for(let i=0;i<60;i++){E('S.myF.forEach((f,i)=>{f.coolUntil=0;f.bookedOnCard=false;f.morale=i?80:30;});const r=Math.random;Math.random=()=>0.01;try{triggerEvent();}finally{Math.random=r;}');
    const t=d.getElementById('ev-desc').textContent,c=[...d.querySelectorAll('#ev-choices .evch-btn')].map(b=>b.textContent).join('|'),names=E('S.myF.map(f=>f.name)');
    const a=names.filter(n=>t.includes(n)),b=names.filter(n=>c.includes(n));if(a.length&&b.length){seen++;if(a[0]!==b[0])bad++;}d.getElementById('ev-bg').classList.remove('on');}
   ok(seen>0&&bad===0,`Gym events name the same fighter in the text and on the buttons (${seen} checked)`);}
  E('openGuide(false)');ok(/Dates, eras and rules/.test(d.getElementById('set-body').textContent),'Guide section');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
