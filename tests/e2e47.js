// Save slots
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
(async()=>{
  console.log('Big world + quality-win rankings + amateur stars');
  // 1. an old save (22 per division, rating-sorted) migrates
  let old=makeDom(fs.readFileSync(process.argv[3],'utf8'));let w=old.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init-old');
  for(let i=0;i<20;i++){E('advWeek()');await sleep(10);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const oldSize=E('S.fighters.length');old.window.close();
  let dom=makeDom(html,{shq_save_v3:sv});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  const sizes=E('S.rankings.map(r=>r.length)');
  ok(oldSize<1000&&sizes.every((n,i)=>n>=(E(`DIVS[${i}].w`)?56:80)),'Old save: divisions topped up to 80 (women 56): '+sizes.join(','));
  ok(E('S.poolV')===4,'Migration flagged so it only runs once');
  const worstTop=E('Math.max(...S.rankings.map((R,d)=>DIVS[d].w?0:R.slice(0,15).filter(f=>(f.wins||0)+(f.losses||0)<=3&&!S.belts[d].some(b=>b&&b.hId===f.id)).length))');
  console.log('   top15 low-bout:',E('JSON.stringify(S.rankings.flatMap((R,d)=>R.slice(0,15).filter(f=>(f.wins||0)+(f.losses||0)<=3).map(f=>[f.name,d,f.rank,f.wins,f.losses,f.rating,f.myFighter,f.apex,!!(S.belts[d].some(b=>b&&b.hId===f.id))])))'));
  ok(worstTop===0,'No non-champion with 3 or fewer pro fights is in any men\'s top 15');
  ok(E('S.news.slice(0,6).some(n=>/rebuilt on r/.test(JSON.stringify(n)))'),'Player told rankings were rebuilt');
  // 2. the 0-2 fighter
  E(`window.__z=newF({dIdx:1});Object.assign(__z,{wins:0,losses:2,power:92,speed:90,chin:90,age:23,stable:'Apex Boxing'});__z.rating=91;S.fighters.push(__z);rebuildR();`);
  const zr=E('__z.rank');ok(zr>20,'0-2 fighter rated 91 ranks #'+zr+' (was top 3 on rating alone)');
  E(`__z.wins=14;__z.losses=0;__z.hist=[{week:S.week-3,r:'W'},{week:S.week-9,r:'W'},{week:S.week-15,r:'W'}];rebuildR();`);
  ok(E('__z.rank')<zr&&E('__z.rank')<=8,'Same man at 14-0 climbs to #'+E('__z.rank'));
  // 3. veteran with a long losing run falls
  E(`window.__v=S.rankings[1][3];const was=__v.rank;__v.losses+=8;__v.hist=[{week:S.week-1,r:'L'},{week:S.week-8,r:'L'},{week:S.week-15,r:'L'}];rebuildR();window.__was=was;`);
  ok(E('__v.rank')>E('__was'),'Losing streak drops a contender ('+E('__was')+' → '+E('__v.rank')+')');
  // 4. world fights record history and match similar levels
  for(let i=0;i<30;i++){const w0=E('S.week');E('advWeek()');for(let k=0;k<60&&E('S.week')===w0&&!d.getElementById('fn-bg').classList.contains('on');k++)await sleep(10);   // under load a week can take longer than one tick
    ['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg','set-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  ok(E('S.fighters.filter(f=>!f.myFighter&&f.hist&&f.hist.length).length')>100,'World fights now write fight histories');
  ok(E('S.fighters.every(f=>f.rank)'),'Everyone has a rank');
  const sz=E('JSON.stringify(serializeGame()).length')/1024;ok(sz<1800,'Save size sane ('+Math.round(sz)+' KB)');   // includes the last few bouts of every fighter's record

  // 5. quality wins: 3-0 with three top-10 wins reaches the top 8; same record over nobodies does not
  E(`window.__q=newF({dIdx:1});Object.assign(__q,{wins:3,losses:0,power:70,speed:70,chin:70,age:26});__q.rating=70;__q.hist=[{week:S.week-2,r:'W'},{week:S.week-6,r:'W'},{week:S.week-10,r:'W'}];S.fighters.push(__q);
   window.__n=newF({dIdx:1});Object.assign(__n,{wins:3,losses:0,power:70,speed:70,chin:70,age:26});__n.rating=70;__n.hist=__q.hist.slice();S.fighters.push(__n);rebuildR();`);
  const q0=E('__q.rank'),n0=E('__n.rank');
  E(`const R=S.rankings[1];[R[5],R[7],R[9]].forEach(o=>{const res={winner:__q,loser:o,method:'KO',koRnd:5};recordBout(__q,o,res,null);});
     [R[30],R[35],R[40]].forEach(o=>{const res={winner:__n,loser:o,method:'KO',koRnd:5};recordBout(__n,o,res,null);});rebuildR();`);
  console.log('   3-0 vs top10:',q0,'->',E('__q.rank'),'  3-0 vs nobodies:',n0,'->',E('__n.rank'));
  ok(E('__q.rank')<=8&&E('__q.rank')<E('__n.rank'),'3-0 fighter with three top-10 wins ranks #'+E('__q.rank')+' (contender territory, far above the same record over nobodies)');
  ok(E('__n.rank')>15,'3-0 over unranked men stays outside the top 15 (#'+E('__n.rank')+')');
  // 6. amateur stars exist, are older, polished and fast-tracked
  const ams=E('JSON.stringify(S.fighters.filter(f=>f.fastTrack).map(f=>[f.age,f.rating,f.wins+f.losses]))');
  const A=JSON.parse(ams);console.log('   amateur stars:',A.length);
  ok(A.length>=20&&A.every(a=>a[0]>=23),'Decorated amateurs exist ('+A.length+'), all 23+');
  E(`window.__a=newF({dIdx:2});amStar(__a);Object.assign(__a,{wins:0,losses:0,rank:70,coolUntil:0});S.fighters.push(__a);rebuildR();`);
  ok(E('fastTrackOn(__a)'),'Fast-track active for an unbeaten amateur star');
  let hit=0;for(let i=0;i<200&&!hit;i++){E('advWeek()');await sleep(5);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg','set-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));hit=E('__a.hist&&__a.hist.length')?1:0;}
  console.log('   amateur first opp:',E('__a.hist&&__a.hist[0]&&__a.hist[0].opp'),E('__a.hist&&__a.hist[0]&&__a.hist[0].r'));
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
