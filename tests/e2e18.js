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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg','promo-bg','pf-bg','wm-bg','camp-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;f.dirty=false;});window.withR=(x,fn)=>{const R=Math.random;Math.random=()=>x;try{return fn()}finally{Math.random=R}};window.ME=S.myF[0];ME.starPower=30;ME.align=0;ME.mediaCd=0;`);

  console.log('1. The Media page');
  E("setTab('media')");await sleep(20);
  ok(d.querySelectorAll('#stage .md-card').length===E('S.myF.length')&&/followers/.test(d.getElementById('stage').textContent),'A card per fighter: '+d.querySelector('#stage .md-h').textContent.replace(/\s+/g,' ').trim());
  ok(/AWARDS RACE/.test(d.getElementById('stage').textContent),'Awards race section');

  console.log('2. Call-outs');
  const f0=E('followers(ME)');const tgt=d.querySelector(`[data-mdt="${E('ME.id')}"]`).value;
  d.querySelector(`[data-mdco="${E('ME.id')}"][data-tone="trash"]`).click();await sleep(20);
  ok(E('ME.align')<0&&E('followers(ME)')>f0&&E(`feudHeat(ME,fById(${tgt}))`)>=25,'Trash talk: villain-ward ('+E('ME.align')+'), followers '+f0+' → '+E('followers(ME)')+', bad blood with '+E(`fById(${tgt}).name`));
  ok(d.querySelector(`[data-mdco="${E('ME.id')}"]`).disabled,'One post every 3 weeks');
  E(`(()=>{const q=S.mediaQ.find(q=>q.type==='callout');const t=fById(q.tid);t.bookedOnCard=false;ME.bookedOnCard=false;ME.injury=null;ME.coolUntil=0;S.week=q.due;withR(.05,mediaTick);})()`);
  ok(E('S.offers.some(o=>o.callout&&o.fighter===ME)'),'He answers: '+E('S.offers.find(o=>o.callout).desc'));
  E(`ME.mediaCd=0;S.mediaQ=[];callOut(ME,fById(${tgt}),'trash');S.mediaQ[0].due=S.week;fById(${tgt}).bookedOnCard=false;withR(.99,mediaTick)`);
  ok(/clout-chasing/.test(E('S.news.find(n=>/ignores/.test(n.msg)).msg')),E('S.news.find(n=>/ignores/.test(n.msg)).msg'));

  console.log('3. Reels, charity and the persona');
  E('ME.mediaCd=0;ME.hist=[{r:"W",method:"KO",opp:"x"}];window.S0=ME.starPower;highlightReel(ME)');ok(E('ME.starPower')>E('S0'),'A KO highlight reel goes viral: '+E('S.news[0].msg'));
  E('ME.align=0;ME.mediaCd=0;charityEvent(ME)');ok(E('ME.align')===15,'Charity event: +15 toward hero');
  E('ME.align=50');ok(E('persona(ME).k')==='hero'&&E('personaEndorse(ME)')===1.25,'Fan favourite: endorsements ×1.25');
  const lean=E(`(()=>{const o=S.fighters.find(x=>!x.myFighter&&x.nat.code!==ME.nat.code&&!['US','CU','JP'].includes(x.nat.code));o.align=0;ME.align=60;const L=ME.nat.code==='US'?{code:'JP',city:'Tokyo'}:{code:'US',city:'Las Vegas'}; /* neutral for both, or a home crowd maxes the lean out */const a=createFight(ME,o,{fa:ME,fb:o,loc:L}).lean;ME.align=0;const b=createFight(ME,o,{fa:ME,fb:o,loc:L}).lean;return [a,b].map(x=>x.toFixed(2)).join(' vs ')})()`);
  ok(+lean.split(' vs ')[0]>+lean.split(' vs ')[1],'Neutral crowds back the fan favourite: lean '+lean);
  E('ME.align=-60');ok(E(`(()=>{const o=S.fighters.find(x=>!x.myFighter);const c=titleContext(ME,o,null);const v=ppvScore(ME,o,c);ME.align=0;return v>ppvScore(ME,o,c)})()`),'Villains sell pay-per-views too');
  E(`(()=>{ME.align=0;const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx);window.FP={fa:ME,fb:o,isMine:true,purse:10000,fightWeek:S.week+1,loc:{code:'US',city:'Las Vegas'}};S.card.push(FP);startFightWeek(FP,false);FP.fw.pullout=null;doPress(FP,'personal');})()`);
  ok(E('ME.align')===-10,'Getting personal at the press conference: persona '+E('ME.align'));
  E('S.card=S.card.filter(c=>c!==FP)');

  console.log('4. Media requests');
  E('S.mediaQ=[];ME.starPower=40;withR(.01,mediaTick)');ok(E('S.mediaQ.some(q=>q.type==="req"&&q.fid===ME.id)'),'Request: '+E('S.mediaQ.find(q=>q.type==="req").show'));
  E("setTab('inbox')");await sleep(20);ok(/SAY YES/.test(d.getElementById('stage').textContent),'Inbox: say yes or no');
  E('window.S1=ME.starPower;mediaReq(S.mediaQ.find(q=>q.type==="req").id,"yes")');ok(E('ME.starPower')>E('S1'),E('S.news[0].msg'));

  console.log('5. Awards');
  E(`(()=>{const A=awardsState();A.foty=[];A.koty=[];A.upset=[];A.wins={};const o=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx);o.rating=ME.rating+10;
     awardCand({winner:ME,loser:o,fa:ME,fb:o,method:'KO',koRnd:11,kdA:1,kdB:2,judges:[],punchesA:{landed:200},punchesB:{landed:180}},{isTitle:true,beltStake:[0,1,2,3]});
     const x=S.fighters.filter(f=>!f.myFighter&&f!==o);x[3].rating=Math.max(x[3].rating,x[4].rating); /* the other fight must not be a bigger upset */awardCand({winner:x[3],loser:x[4],fa:x[3],fb:x[4],method:'Unanimous Decision',judges:[{tA:120,tB:108},{tA:120,tB:108},{tA:119,tB:109}],punchesA:{landed:100},punchesB:{landed:60}},null);})()`);
  ok(E('awardsState().foty[0].w===ME.id&&awardsState().koty[0].w===ME.id&&awardsState().upset[0].w===ME.id'),'Your fighter leads FOTY, KOTY and Upset of the Year');
  E("setTab('media')");await sleep(20);ok(d.querySelectorAll('#stage .md-awr.mine').length>=3,'Awards race highlights your fighters');
  E('window.S2=ME.starPower;window.Y0=awardsState().yr;S.week=104;mediaTick()');
  ok(E('awardsState().hist[0].yr===Y0&&awardsState().hist[0].koty.w===ME.id&&ME.starPower>S2'),E('S.news.filter(n=>/🏆/.test(n.msg)).slice(0,4).map(n=>n.msg).join(" | ")').slice(0,220));
  E("setTab('media')");await sleep(20);ok(/PAST WINNERS/.test(d.getElementById('stage').textContent),'Past winners listed');
  E('showProfile(ME)');await sleep(20);ok(/followers|📱/.test(d.getElementById('prof-bg').textContent),'Profile shows followers and persona');closeAll();

  console.log('6. Save, reload, play on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const sig=E('JSON.stringify([ME.align,awardsState().hist.length])');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('JSON.stringify([S.myF[0].align,awardsState().hist.length])')===sig,'Personas and awards survive a reload');
  for(let i=0;i<20;i++)await adv();ok(E('awardsState().foty.length')>0,'Played 20 weeks → week '+E('S.week')+'; FOTY race: '+E('awardsState().foty.slice(0,2).map(c=>c.wn+" vs "+c.ln).join("; ")'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('media')");await sleep(20);for(let i=0;i<6;i++)await adv();ok(true,'Old save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
