// Moving weight: growing into the mid-twenties, the world moving up, the Boxer and Stable story moments, multi-weight champions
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

  console.log('The scale');
  ok(E('wmUp(4)')===3&&E('wmUp(1)')===0&&E('wmUp(0)')===null,'Next division up: Middleweight → Super Middleweight, Cruiser → Heavy, nothing above Heavy');
  ok(E('wmUp(9)')===null&&E('wmUp(10)')===null&&E('wmUp(11)')===10,'No giant leaps (Strawweight → Lightweight), men and women kept apart');

  console.log('Growing');
  const g=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.dIdx===5&&x.age<=20);f.walkLb=150;f.bday=S.week%52;return f.id;})()`);
  E('wmTick([])');ok(E(`fById(${g}).walkLb`)>150&&E(`fById(${g}).walkLb`)<=152,`A ${E(`fById(${g}).age`)}-year-old fills out: 150 → ${E(`fById(${g}).walkLb`)} lbs`);
  const o=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.age>=30&&x.dIdx===5);f.walkLb=160;f.bday=S.week%52;return f.id;})()`);
  E('wmTick([])');ok(E(`fById(${o}).walkLb`)===160,'A 30-year-old doesn\'t');
  const sw=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.dIdx===9&&x.age<=24);f.walkLb=119;f.bday=S.week%52;return f.id;})()`);
  E('wmTick([])');ok(E(`fById(${sw}).walkLb`)===119&&E(`fById(${sw}).dIdx`)===9,'A strawweight with nowhere to go stops growing');

  console.log('The world moves up');
  const mv=E(`(()=>{const L=lockedIds();const f=S.fighters.find(x=>!x.myFighter&&x.dIdx===6&&x.age<=22&&!L.has(x.id)&&!getBelts(x.id).length);f.bday=S.week%52;for(let i=0;i<30&&f.dIdx===6;i++){f.walkLb=147*1.17;wmTick([]);}return f.id;})()`);
  ok(E(`fById(${mv}).dIdx`)===5&&E(`fById(${mv}).wtMoves`)===1,'A welterweight with a brutal cut moves up to Super Welterweight');
  const ch=E(`(()=>{const b=S.belts[6].find(x=>x&&x.hId);const f=fById(b.hId);f.bday=S.week%52;f.age=20;for(let i=0;i<10;i++){f.walkLb=147*1.17;wmTick([]);}return f.id;})()`);
  ok(E(`fById(${ch}).dIdx`)===6,'Champions don\'t walk away from their belts');

  console.log('Stable: struggling to make weight');
  const F=E(`(()=>{const f=S.myF.find(x=>!isW(x.dIdx));if(getBelts(f.id).length)getBelts(f.id).forEach(b=>stripBelt(b.dIdx,ORGS.indexOf(b.org),'test'));f.dIdx=6;rebuildR();f.walkLb=Math.round(divLimit(f.dIdx)*1.13);S.myF.forEach(x=>{fsty(x);if(x!==f)x.walkLb=divLimit(x.dIdx)?divLimit(x.dIdx)*1.05:x.walkLb;});return f.id;})()`);
  E(`S.myF.forEach(x=>Object.assign(fsty(x).done,{champ:1,titleshot:1,lastdance:1,slump:1,tempted:1,firstwin:1,mentor:1,mentee:1}))`);
  E('sst();S.sst.pend=null;S.week+=3;sstTick([])');
  ok(E('S.sst.pend&&S.sst.pend.id')==='weight'&&E('S.sst.pend.fid')===F,'A 13% cut: a story moment — '+E('sstCard().title'));
  const d0=E(`fById(${F}).dIdx`);E('sstChoose(0)');
  ok(E(`fById(${F}).dIdx`)===d0-1&&E(`fById(${F}).weightCamp`)===E('S.week+2')&&E('S.divisionMoves')===1,'Moved up: two-week weight camp');
  ok(E(`fById(${F}).sty.wtAsk`)===E('S.week+26')&&!E(`fById(${F}).sty.done.weight`),'Can come up again in a later division, not before half a year');
  E(`fById(${F}).walkLb=Math.round(divLimit(fById(${F}).dIdx)*1.13);fById(${F}).sty.wtAsk=0;S.cash=50000`);E('S.week+=3;sstTick([])');
  const lb=E(`fById(${F}).walkLb`),cost=E(`wmNutri(fById(${F}))`);E('sstChoose(1)');
  ok(E(`fById(${F}).walkLb`)<lb&&E('S.cash')===50000-cost,`A nutritionist (${cost}): a little weight off`);

  console.log('Multi-weight champions');
  E(`(()=>{const f=fById(${F});wmTitleDiv(f,4);wmTitleDiv(f,4);wmTitleDiv(f,3);})()`);
  ok(E(`fById(${F}).tDivs.length`)===2&&E('S.multiWeight')===2,'Titles in two divisions: a two-weight champion');
  ok(E("S.news.some(n=>/2-weight world champion/.test(n.msg))")&&E("S.career.timeline.some(t=>t.icon==='⚖️')"),'In the news and on the timeline');
  E('recTick([])');ok(E('S.recs.divs&&S.recs.divs.v')>=2,'In the record book');
  ok(E("goalList().some(g=>g.id==='twoweight')"),'Two-Weight World Champion goal');
  E('openGuide(false)');ok(/Moving weight/.test(d.getElementById('set-body').textContent),'Guide section');d.getElementById('set-bg').classList.remove('on');
  E(`showProfile(fById(${F}))`);d.getElementById(`wmbtn-${F}`).click();
  ok(d.getElementById('wm-bg').classList.contains('on')&&d.querySelectorAll('#wm-body [data-dm]').length>0,'Profile: change division still opens the weight-move picker');
  const nd=E(`wmUp(fById(${F}).dIdx)`);d.querySelector(`#wm-body [data-dm="${nd}"]`).click();
  ok(E(`fById(${F}).dIdx`)===nd&&!d.getElementById('wm-bg').classList.contains('on'),'…and moving through it still works');

  console.log('Boxer mode');
  dom.window.close();dom=makeDom(html,{shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.querySelector('[data-mode="boxer"]'),8000,'setup');
  d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();
  d.getElementById('bx-name').value='Danny Bevan';d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  E('bxs();S.bxs.pend=null;S.bxs.done={nemesis:1,firstwin:1,firstloss:1,contender:1,nemrise:1,nemfight:1,family:1};S.card=S.card.filter(c=>c.fa!==meF()&&c.fb!==meF());meF().bookedOnCard=false');
  E('(()=>{const me=meF();if(wmUp(me.dIdx)==null||!divLimit(me.dIdx)){me.dIdx=6;rebuildR();}me.walkLb=Math.round(divLimit(me.dIdx)*1.12);})()');
  E('S.week+=2;bxStoryTick([])');ok(E('S.bxs.pend')==='weight',"The scales don't lie: "+E('meF().name'));
  const it=E("buildInbox().findIndex(i=>/SCALES/.test(i.title))");ok(it>=0&&E(`buildInbox()[${it}].btns.length`)===3,'In the inbox with three choices');
  const bd=E('meF().dIdx');E(`buildInbox()[${it}].btns[0].fn()`);ok(E('meF().dIdx')===bd-1&&E('S.bxs.wtAsk')===E('S.week+52'),'Moved up a division');
  E("setTab('team')");ok(/Your weight/.test(d.getElementById('stage').textContent),'Team page: your weight');
  d.getElementById('bx-wm').click();ok(d.getElementById('wm-bg').classList.contains('on'),'…with a change-division button');d.getElementById('wm-bg').classList.remove('on');
  E(`(()=>{const me=meF(),d=me.dIdx;let i=S.belts[d].findIndex(b=>!b);if(i<0)i=0;S.belts[d][i]={hId:me.id,hName:me.name,def:3,dIdx:d,org:ORGS[i],wonWeek:S.week-40,nextMand:S.week+20,interim:null};me.age=Math.max(me.age,26);me.walkLb=divLimit(d)*1.05;S.bxs.done.champion=1;})()`);
  E('S.week+=2;bxStoryTick([])');ok(E('S.bxs.pend')==='conquer','Three defences: another division?');
  const bd2=E('meF().dIdx');E('bxChoose(0)');ok(E('meF().dIdx')===bd2-1&&!E('getBelts(meF().id).length'),'Gave up the belts and moved up');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('meF().wtMoves')===2&&E('S.bxs.wtAsk')>0,'Reload: the moves are kept');
  const w0=E('S.week');for(let i=0;i<12&&E('S.week')<w0+8;i++)await adv(d,E);ok(E('S.week')>=w0+8,'Eight more weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
