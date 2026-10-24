// Stable depth: gym facilities, a choice of offers per fighter, call-outs for your fighters (both ways)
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
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');

  console.log('Facilities');
  E("setTab('gym')");ok(/FACILITIES/.test(d.getElementById('stage').textContent)&&d.querySelectorAll('[data-fac]').length===4,'Gym page: four facilities to build');
  E("S.cash=1e6;S.rep=10;setTab('gym')");const oh0=E('OH()'),c0=E('S.cash');
  d.querySelector('[data-fac="sc"]').click();
  ok(E('S.fac.build&&S.fac.build.k')==='sc'&&E('S.cash')===c0-E('FAC_LV[1].cost')&&E('facLv("sc")')===0,'Strength & conditioning under construction (level 1 price)');
  ok(!E("facBuild('med')"),'One project at a time');
  E('S.fac.build.done=S.week;facTick([])');
  ok(E('facLv("sc")')===1&&!E('S.fac.build')&&E('OH()')>oh0,'Opened: level 1, upkeep added to overheads');
  ok(!E("facBuild('sc')")&&/reputation 25/.test(E('facWhy("sc")')),'Level 2 needs reputation 25');
  E('S.fac.med=3;S.fac.film=3;S.fac.media=3');
  const f0=E('S.myF[0].id');
  const injW=lv=>E(`(()=>{S.fac.med=${lv};const f=fById(${f0}),R=Math.random;Math.random=()=>.5;injure(f,'ribs','x');Math.random=R;const w=f.injury.until-S.week;f.injury=null;f.coolUntil=0;return w;})()`);
  const i0=injW(0),i3=injW(3);ok(i3<i0,`Medical room: the same injury takes ${i3} weeks instead of ${i0}`);
  const star=lv=>E(`(()=>{S.fac.media=${lv};const f=fById(${f0}),b=f.starPower;f.starPower=20;boostStar(f,5);const g=f.starPower-20;f.starPower=b;return g;})()`);
  ok(star(3)>star(0)*1.3,'Media suite: star power grows faster');
  const acc=lv=>E(`(()=>{S.fac.film=${lv};const f=fById(${f0}),o=S.fighters.find(x=>!x.myFighter&&x.dIdx===f.dIdx);return createFight(f,o,null).sides.a.accCamp;})()`);
  ok(Math.abs(acc(3)/acc(0)-1.045)<.001,'Film room: +4.5% accuracy at level 3');
  ok(E('(()=>{S.fac.film=3;const f=fById('+f0+'),o=S.fighters.find(x=>!x.myFighter&&x.dIdx===f.dIdx),p=S.fighters.find(x=>!x.myFighter&&x!==o&&x.dIdx===f.dIdx);return createFight(o,p,null).sides.a.accCamp===createFight(o,p,null).sides.a.accCamp;})()'),'Other gyms\' fighters are unaffected');

  console.log('A choice of offers');
  E('S.myF.forEach(f=>{f.coolUntil=0;f.injury=null;f.bookedOnCard=false;f.weightCamp=0;});S.card=S.card.filter(c=>!c.isMine);S.offers=[];genOffers()');
  const per=JSON.parse(E('JSON.stringify(S.myF.map(f=>S.offers.filter(o=>o.fighter===f).length))'));
  ok(per.some(n=>n===2)&&per.every(n=>n<=2),'Fighters get two offers each: '+per.join(', '));
  ok(E('S.myF.every(f=>{const os=S.offers.filter(o=>o.fighter===f);return new Set(os.map(o=>o.opp.id)).size===os.length;})'),'…against different opponents');
  ok(E('S.offers.some(o=>o.stAlt)&&S.offers.filter(o=>o.stAlt).every(o=>S.offers.indexOf(o)>0&&S.offers[S.offers.indexOf(o)-1].fighter===o.fighter)'),'The alternative sits next to the original');
  E('S.rep=65;S.offers=[];genOffers()');ok(E('Math.max(...S.myF.map(f=>S.offers.filter(o=>o.fighter===f).length))')===3,'Reputation 60+: three offers');
  const fi=E('S.offers.findIndex(o=>o.eligible)'),ff=E(`S.offers[${fi}].fighter.id`);E(`acceptOffer(S.offers[${fi}],true)`);
  ok(E(`S.offers.filter(o=>o.fighter.id===${ff}).length`)===0,'Accepting one clears his other offers');

  console.log('Call-outs');
  const cf=E(`S.myF.find(f=>f.id!==${ff}&&!f.bookedOnCard).id`);E(`S.offers=S.offers.filter(o=>o.fighter.id!==${cf})`);
  const tg=JSON.parse(E(`JSON.stringify(stCallTargets(fById(${cf}),3).map(x=>x.o.id))`));
  ok(tg.length>0,'Call-out targets for '+E(`fById(${cf}).name`)+': '+tg.length);
  E(`showProfile(fById(${cf}))`);ok(/CALL OUT #/.test(d.getElementById('prof-acts').textContent),'Your fighter\'s profile lists them');d.getElementById('prof-bg').classList.remove('on');
  let r=null;for(let i=0;i<60&&r!==true;i++){E(`fById(${cf}).callCd=0`);r=E(`bxCallOut(fById(${tg[0]}),fById(${cf}))`);}
  ok(r===true&&E(`S.offers[0].fighter.id===${cf}&&S.offers[0].callout&&fById(${cf}).callOpp===${tg[0]}`),'Accepted: the call-out fight is on the offers page');
  ok(/called someone out/.test(E(`bxCanCall(fById(${tg[1]||tg[0]}),fById(${cf}))`)),'Six-week cooldown per fighter');
  const other=E(`(()=>{const m=S.myF.find(f=>f.id!==${cf}&&f.id!==${ff});if(!m)return null;const o=S.rankings[m.dIdx].find(o=>!bxCanCall(o,m));return o&&o.id;})()`);
  if(other){E(`showProfile(fById(${other}))`);ok(/CALLS HIM OUT/.test(d.getElementById('prof-acts').textContent),'A rival\'s profile: "… CALLS HIM OUT"');d.getElementById('prof-bg').classList.remove('on');}
  const inf=E(`S.myF.find(f=>f.id!==${cf}&&f.id!==${ff}).id`),io=E(`S.rankings[fById(${inf}).dIdx].find(o=>bxOkOpp(fById(${inf}),o)).id`);
  E(`S.offers=S.offers.filter(o=>o.fighter.id!==${inf});S.coIn=[{fid:${inf},oid:${io},exp:S.week+2}]`);
  const ci=E("buildInbox().findIndex(i=>/CALLS OUT/.test(i.title))");ok(ci>=0,'A rival calls out your fighter — inbox');
  E(`buildInbox()[${ci}].btns[0].fn()`);ok(E(`S.offers[0].fighter.id===${inf}&&S.offers[0].callout&&!S.coIn.length`),'Accepted: the fight is offered');
  E(`S.coIn=[{fid:${inf},oid:${io},exp:S.week-1}]`);const s1=E(`fById(${inf}).starPower`);E('coTick([])');
  ok(E(`fById(${inf}).starPower`)<s1,'Left unanswered: he loses star power');
  E(`stCallAfter({fa:fById(${cf}),fb:fById(${tg[0]}),isMine:true},{winner:fById(${cf}),draw:false})`);
  ok(E('S.coWins')===1&&E("goalList().some(g=>g.id==='stcall')"),'Winning the call-out fight counts for the Fighting Words goal');

  // save & reload
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('facLv("sc")')===1&&E('facLv("film")')===3&&E('S.coWins')===1,'Reload: facilities and call-out wins kept');
  const w0=E('S.week');for(let i=0;i<14&&E('S.week')<w0+6;i++)await adv(d,E);   // a fight night can take an extra click
  E("setTab('gym')");E("setTab('offers')");
  ok(E('S.week')>=w0+6,'Six more weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
