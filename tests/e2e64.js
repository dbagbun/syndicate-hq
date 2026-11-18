// Awards night, the record book and the Hall of Fame: new award categories, the ceremony, world records, the yearly vote, the History page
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
  const F=E('S.myF[0].id');

  console.log('The record book');
  E('S.recs=null;recTick([])');
  ok(E('S.recs._ready')&&E('Object.keys(S.recs).filter(k=>k[0]!=="_").length')>=6,'Opened from the current world: '+E('Object.keys(S.recs).filter(k=>k[0]!=="_").join(", ")'));
  const champ=E('S.belts.flat().find(b=>b&&b.hId).hId'),cw=E(`fById(${champ}).champWks`);E('recTick([])');
  ok(E(`fById(${champ}).champWks`)===cw+1&&E(`fById(${champ}).maxDef`)>=0,'Champions build up weeks as champion and defences');
  const sr=E('S.recs.streak?S.recs.streak.v:9');E(`fById(${F}).streak=${sr+3}`);E('recTick([])');
  ok(E('S.recs.streak.id')===F&&E('S.recs.streak.mine')&&E('S.recMine')===1,'Your fighter passes the longest winning streak: a record');
  ok(E("S.news.some(n=>/📕 RECORD/.test(n.msg))")&&E("S.career.timeline.some(t=>t.icon==='📕')"),'In the news and on the timeline');
  E(`fById(${F}).streak=${sr+4}`);const nn=E("S.news.filter(n=>/📕 RECORD/.test(n.msg)).length");E('recTick([])');
  ok(E("S.news.filter(n=>/📕 RECORD/.test(n.msg)).length")===nn&&E('S.recs.streak.v')===sr+4,'Extending your own record doesn\'t spam the news');
  E('chkGoals()');ok(E('!!(S.goals&&(S.goals.recbook||S.goals.done&&S.goals.done.recbook))')||E("goalList().some(g=>g.id==='recbook')"),'For the Record Books goal');
  const BR=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.rank===2);recTick([]);return f&&f.bestRank;})()`);ok(BR===2,'Best ranking is remembered');

  console.log('New awards');
  E('S.awards=null;awardsState()');
  const mk=(a,b,m,kr,t)=>`(()=>{const A=fById(${a}),B=fById(${b});awardCand({fa:A,fb:B,winner:A,loser:B,method:'${m}',koRnd:${kr},kdA:0,kdB:0,judges:[]},${t?'{isTitle:true}':'null'});})()`;
  const top=E('S.rankings[S.myF[0].dIdx].filter(x=>!x.myFighter&&x.rank<=10).map(x=>x.id)');
  E(mk(top[1],F,'TKO',4));ok(E(`S.awards.ko[${F}]`)===E('S.week'),'Your fighter is stopped');
  E('S.week+=10');E(mk(F,top[0],'UD',12,true));
  ok(E('S.awards.cb.length')===1&&E('S.awards.cb[0].w')===F,'…and comes back to beat a top-10 man: a Comeback of the Year candidate');
  ok(E('S.awards.gym.__me')>=1,'The gym table counts your wins');
  const pros=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.age<=22&&!isW(x.dIdx));S.awards.wins[f.id]=40;return f.id;})()`);
  const wf=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&isW(x.dIdx));S.awards.wins[f.id]=30;return f.id;})()`);
  E('S.awards.gym["Apex Boxing"]=1');
  E('awardsYear()');const h=E('JSON.stringify(S.awards.hist[0])');
  const H=JSON.parse(h);
  ok(H.pros&&H.pros.id===pros,'Prospect of the Year: '+(H.pros&&H.pros.name));
  ok(H.wfoy&&H.wfoy.id===wf,'Women\'s Fighter of the Year: '+(H.wfoy&&H.wfoy.name));
  ok(H.cb&&H.cb.w===F&&H.cb.mine,'Comeback of the Year: yours');
  ok(H.gym&&H.gym.mine&&H.gym.name===E('S.career.gym'),'Gym of the Year: '+(H.gym&&H.gym.name));
  ok(H.nom&&H.nom.gym.length>=2&&H.nom.foy.length>=2,'Nominees kept for the ceremony');
  ok(E('Object.keys(S.awards.gym).length')===0&&E('S.awards.cb.length')===0,'The race resets for the new year');

  console.log('Awards night');
  const ii=E("buildInbox().findIndex(i=>/AWARDS NIGHT/.test(i.title))");ok(ii>=0,'Awards night in the inbox');
  E(`buildInbox()[${ii}].btns[0].fn()`);
  ok(d.getElementById('set-bg').classList.contains('on')&&/AWARDS/.test(d.getElementById('set-title').textContent)&&/winner is/.test(d.getElementById('set-body').textContent),'The ceremony opens: the first envelope');
  let n=0;while(d.getElementById('aw-next')&&n++<12)d.getElementById('aw-next').click();
  ok(/That's a wrap/.test(d.getElementById('set-body').textContent)&&/award/.test(d.getElementById('set-body').textContent),'Through every envelope to the end: '+d.querySelector('.aw-win').textContent);
  d.getElementById('aw-close').click();ok(!d.getElementById('set-bg').classList.contains('on')&&!E("buildInbox().some(i=>/AWARDS NIGHT/.test(i.title))"),'Seen: it leaves the inbox');

  console.log('Hall of Fame');
  E('S.hof=null;hofState()');
  ok(E('S.hof.ind.length')===6&&E('S.hof.ind.every(c=>c.past&&c.t>=2&&/ /.test(c.name))'),'The Hall opens with six greats from before your time: '+E('S.hof.ind[0].name'));
  E('S.hof.ind=[]');
  const great=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.rank>20);f.titlesWon=3;f.wins=38;f.losses=2;f.maxDef=6;f.champWks=220;f.bestRank=1;hofPoolAdd(f,false);return f.id;})()`);
  const good=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.rank>20&&x.id!==${great});f.titlesWon=0;f.wins=40;f.losses=4;f.maxDef=0;f.champWks=0;f.bestRank=3;hofPoolAdd(f,false);return f.id;})()`);
  E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&x.rank>20&&x.titlesWon==null&&x.wins<20);hofPoolAdd(f,false);})()`);
  ok(E('S.hof.pool.length')===2,'Only notable careers go on the ballot');
  E('hofVoteYear()');ok(E('S.hof.ind.length')===0,'Not eligible until two years after retiring');
  E('S.hof.pool.forEach(c=>c.ret-=110);hofVoteYear()');
  ok(E('S.hof.ind.length')===1&&E('S.hof.ind[0].id')===great&&E('S.hof.ind[0].pct')>=75,`A three-time champion goes in (${E('S.hof.ind[0]&&S.hof.ind[0].pct')}%)`);
  ok(E(`S.hof.pool.some(c=>c.id===${good}&&c.yrs===1)`),'A 40-win contender stays on the ballot for another year');
  const ag=E(`(()=>{const f=S.fighters.find(x=>!x.myFighter&&!lockedIds().has(x.id)&&x.rank>30&&x.id!==${great}&&x.id!==${good});f.age=41;f.titlesWon=2;f.wins=30;f.losses=5;f.nemesisOf=null;processRetirements();return f.id;})()`);
  ok(E(`S.hof.pool.some(c=>c.id===${ag}&&!c.mine)`),'A world champion who retires joins the pool');
  const G=E('S.myF[2].id');E(`(()=>{const f=fById(${G});f.titlesWon=4;f.wins=45;f.losses=1;retireMine(f);})()`);
  ok(E(`S.hof.pool.some(c=>c.id===${G}&&c.mine)`),'So does one of yours');
  E(`S.hof.pool.forEach(c=>c.ret-=110);hofVoteYear()`);
  ok(E(`S.hof.ind.some(c=>c.id===${G}&&c.mine)`)&&E('S.hofMine')===1&&E("S.career.timeline.some(t=>t.icon==='🏛'&&/Hall of Fame/.test(t.text))"),'Your retired champion is inducted');

  console.log('The History page');
  E("setTab('history')");const st=d.getElementById('stage').textContent;
  ok(/THE RECORD BOOK/.test(st)&&/Longest winning streak/.test(st)&&/YOUR GYM'S BEST/.test(st),'Record book and your gym\'s best');
  ok(/YEAR-END AWARDS/.test(st)&&/Comeback of the Year/.test(st)&&/HALL OF FAME/.test(st)&&/Class of \d{4}/.test(st),'Awards by year and the Hall of Fame');
  d.querySelector('[data-awreplay]').click();ok(d.getElementById('set-bg').classList.contains('on'),'Watch the awards again');d.getElementById('set-bg').classList.remove('on');
  E('openGuide(false)');ok(/Awards, records and the Hall of Fame/.test(d.getElementById('set-body').textContent),'Guide section');d.getElementById('set-bg').classList.remove('on');

  console.log('Saving & a natural year end');
  const nrec=E('Object.keys(S.recs).length'),nind=E('S.hof.ind.length');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('Object.keys(S.recs).length')===nrec&&E('S.hof.ind.length')===nind&&E('S.awards.hist.length')>=1,'Reload: records, awards and the Hall of Fame are kept');
  E('S.week=Math.ceil(S.week/52)*52+50');const y0=E('S.awards.hist.length');
  for(let i=0;i<8&&E('S.week%52')!==4;i++)await adv(d,E);
  ok(E('S.awards.hist.length')===y0+1&&E('!!S.awNight&&S.awNight.wk%52===0'),'The year rolls over by itself: awards handed out');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
