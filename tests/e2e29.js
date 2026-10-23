// Chapter 5 tests
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const oldHtml=fs.readFileSync(process.argv[3],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,seed){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,4).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk||E('S.career.ended'),6000,'adv');await sleep(30);closeAll();};
  console.log('Cutmen');
  const rate=(cm)=>E(`(()=>{S.cutman=${cm?`'${cm}'`:'null'};const me=S.myF[0],o=S.fighters.find(f=>!f.myFighter&&f.dIdx===me.dIdx);let st=0,N=600;
     for(let i=0;i<N;i++){const fs=createFight(me,o);fightRound(fs,'balanced','balanced');if(fs.winner)continue;fs.sides[fs.fa===me?'a':'b'].cut=true;fs.sides[fs.fa===me?'a':'b'].cutSev=1;
       while(!fs.winner&&fs.round<(fs.maxR||12))fightRound(fs,'balanced','balanced');if(/^Cut/.test(fs.stopReason||''))st++;}return Math.round(st/N*100);})()`);
  const none=rate(null),best=rate('cm5');
  ok(best<none,`Cut early in the fight → doctor stops it ${none}% with the house cutman, ${best}% with a 5★ cutman`);
  E(`S.cutman=null;activeTab='staff';renderAll();`);
  let hasPanel=/CUTMAN/.test(d.body.textContent);
  if(!hasPanel){E(`renderStaff(document.getElementById('stage')||document.body)`);hasPanel=/CUTMAN/.test(d.body.textContent);}
  ok(hasPanel,'Staff screen lists cutmen');
  const oh0=E('OH()');const b=d.querySelector('[data-cmhire="cm4"]');ok(!!b,'Hire button');b&&b.click();
  ok(E('S.cutman')==='cm4'&&E('OH()')>oh0,`Hired Rosario Vega: overhead ${oh0} → ${E('OH()')}`);
  ok(E('cmSkillOf(S.myF[0])')===4,'My fighters get his skill');
  // corner report
  E(`window.me=S.myF[0];window.op=S.fighters.find(f=>!f.myFighter&&f.dIdx===me.dIdx);window.F={fa:me,fb:op,isMine:true,purse:1,loc:hometown(op),fightWeek:S.week};startHUD(me,op,F,()=>{});`);
  await sleep(100);
  ok(E(`typeof cutmanReport==='function'&&/Rosario Vega/.test(cutmanReport({sides:{a:{cut:true,cutSev:2.6,cm:4,swell:0}}},'a'))`),'Corner panel report names the cutman and the danger');
  d.getElementById('hud').classList.remove('on');closeAll();
  // old save conversion
  E(`S.cutman=null;S.staff.add('cutman');`);ok(E('myCutman().id')==='cm3'&&!E('S.staff.has("cutman")'),'Old "Elite Cut Man" becomes Mick Dunleavy (3★)');
  E(`saveGame()`);ok(/"cutman":"cm3"/.test(E('saveText(localStorage.getItem("shq_save_v3"))')),'Cutman saved');
  for(let i=0;i<3;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
