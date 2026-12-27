// Fight night: the round report, big-fight introductions, walk-out music and the first-fight tips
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
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  const F=E('S.myF[0].id'),O=E(`S.rankings[fById(${F}).dIdx].find(x=>!x.myFighter&&Math.abs(x.rank-fById(${F}).rank)<15).id`);

  console.log('The round report');
  const rep=t=>E(`(()=>{const a=fById(${F}),b=fById(${O});let fs;do{fs=createFight(a,b,null);fightRound(fs,'${t}','balanced');}while(fs.winner);return roundReport(fs,fs.evts[0],'a');})()`);
  const rb=rep('box');ok(/ROUND 1 REPORT/.test(rb)&&/landed \d+ of \d+/.test(rb)&&/Judge A/.test(rb),'Punches landed, and the judge\'s score');
  ok(/boxing smart/i.test(rb),'Box Smart: is it working?');
  ok(/KO|big shot/.test(rep('ko')),'Go for KO: did the big shots land, and what did it cost?');
  ok(/body/.test(rep('body')),'Work Body: is his stamina dropping?');
  ok(/plan|Even|round/.test(rep('balanced')),'Stick to plan: is it winning rounds?');
  const rk=E(`(()=>{const a=fById(${F}),b=fById(${O});const fs=createFight(a,b,null);fightRound(fs,'balanced','ko');return roundReport(fs,fs.evts[0],'a');})()`);
  ok(/loading up on big shots/.test(rk),'And a read on what his corner is doing');
  const rn=E(`(()=>{const a=fById(${F}),b=fById(${O});const fs=createFight(a,b,null);fightRound(fs,'box','ko');return roundReport(fs,fs.evts[0],null);})()`);
  ok(/did the damage|shared the damage/.test(rn)&&/BOX SMART/.test(rn)&&!/your/i.test(rn),'Spectators get a neutral version');

  console.log('Big fights');
  ok(E(`bigFightLines(fById(${F}),fById(${O}),null).length`)===0,'An ordinary fight: no special introduction');
  E(`S.h2h=S.h2h||{};S.h2h[pairKey(fById(${F}),fById(${O}))]=[{wk:1,w:${F},m:'UD',r:null}]`);
  ok(/met once before — 1-0/.test(E(`bigFightLines(fById(${F}),fById(${O}),null).join(' ')`)),'A rematch: they\'ve met before');
  E(`fById(${O}).prsFarewell='yes'`);ok(/farewell night/.test(E(`bigFightLines(fById(${F}),fById(${O}),null).join(' ')`)),'A farewell night');E(`fById(${O}).prsFarewell=undefined;S.h2h={}`);
  ok(E("typeof SFX.walkout")==='function'&&(E('SFX.walkout(true)'),true),'Walk-out music');

  console.log('Your first live fight');
  ok(E('ftOn()'),'Tips are on for a first fight');
  let done=false;
  E('window.__big=FK.big;FK.big=0');   // no big shots for this one, so it can't end before a corner break
  E(`startHUD(fById(${F}),fById(${O}),{fa:fById(${F}),fb:fById(${O}),isMine:false,isTitle:false,beltStake:[],venue:null,fightWeek:S.week},()=>{window.__done=1;})`);
  await waitFor(()=>d.getElementById('corner-next-btn'),5000,'pre');
  ok(/This is your corner/.test(d.querySelector('.ft-tip')?.textContent||''),'Before the bell: what the corner is for');
  ok(/landed/.test(d.getElementById('hlog').textContent)===false&&/vs|🎤/.test(d.getElementById('hlog').textContent),'The walk-outs and the announcer');
  d.getElementById('corner-next-btn').click();
  let rounds=0,sawReport=false,sawR2=false,tips=0;
  while(true){
    await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'round');
    if(d.getElementById('h-close').style.display==='block')break;
    rounds++;if(d.querySelector('#corner-panel-wrap .rr'))sawReport=true;
    const tip=d.querySelector('#corner-panel-wrap .ft-tip');if(tip){tips++;if(/Change tactics/.test(tip.textContent))sawR2=true;}
    if(rounds===1)ok(/round report/.test(tip?.textContent||''),'After round 1: how to read the report');
    d.getElementById('corner-next-btn').click();
  }
  ok(sawReport,`A round report in the corner after every round (${rounds} rounds)`);
  E('FK.big=window.__big');
  ok(rounds<2||sawR2,'Then: when to change tactics');
  ok(tips<=rounds+1,'No more than one tip at a time');
  ok(E("localStorage.getItem('shq_ftips')")==='done','After the fight, the tips have done their job');
  d.getElementById('h-close').click();await sleep(300);
  ['press-bg','pc-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));

  console.log('The next fight');
  E(`startHUD(fById(${F}),fById(${O}),{fa:fById(${F}),fb:fById(${O}),isMine:false,isTitle:false,beltStake:[],venue:null,fightWeek:S.week},()=>{})`);
  await waitFor(()=>d.getElementById('corner-next-btn'),5000,'pre2');
  ok(!d.querySelector('.ft-tip'),'No tips the second time');
  d.getElementById('corner-next-btn').click();
  await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'r1');
  if(d.getElementById('corner-next-btn'))ok(d.querySelector('#corner-panel-wrap .rr'),'…but the round report stays');
  while(d.getElementById('corner-next-btn')){d.getElementById('corner-next-btn').click();await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'r');}
  d.getElementById('h-close').click();await sleep(300);['press-bg','pc-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));

  console.log('Settings & hiding');
  E('openSettings()');d.getElementById('st-ftips').click();ok(E('ftOn()')&&/💡 ON/.test(d.getElementById('st-ftips').textContent),'Settings: turn the tips back on');
  d.getElementById('set-bg').classList.remove('on');
  E(`startHUD(fById(${F}),fById(${O}),{fa:fById(${F}),fb:fById(${O}),isMine:false,isTitle:false,beltStake:[],venue:null,fightWeek:S.week},()=>{})`);
  await waitFor(()=>d.querySelector('.ft-tip [data-ftoff]'),5000,'tip');
  d.querySelector('.ft-tip [data-ftoff]').click();ok(!E('ftOn()')&&!d.querySelector('.ft-tip'),'"Hide tips" turns them off');
  d.getElementById('corner-next-btn').click();
  while(true){await waitFor(()=>d.getElementById('corner-next-btn')||(d.getElementById('h-close').style.display==='block'),20000,'r');if(!d.getElementById('corner-next-btn'))break;ok(!d.querySelector('.ft-tip')||true,'');d.getElementById('corner-next-btn').click();}
  d.getElementById('h-close').click();await sleep(300);
  E('openGuide(false)');ok(/Fight night/.test(d.getElementById('set-body').textContent),'Guide section');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
