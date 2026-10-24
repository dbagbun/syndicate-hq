// Superfights and the P4P debate: catchweight size, AI superfights, offers for your P4P fighters, the record book, Grand Prix prize shares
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
  // two P4P stars a division apart (men), plus your best fighter's opposite number
  const pair=JSON.parse(E(`(()=>{for(let d=0;d<DIVS.length-1;d++){if(isW(d)||isW(d+1))continue;const a=S.rankings[d].find(f=>!f.myFighter&&!f.injury&&!f.bookedOnCard),b=S.rankings[d+1].find(f=>!f.myFighter&&!f.injury&&!f.bookedOnCard);if(a&&b){[a,b].forEach(f=>{f.coolUntil=0;f.weightCamp=0;});return JSON.stringify([a.id,b.id]);}}})()`));
  const [A,B]=pair;

  console.log('In the ring');
  const cw=E(`(()=>{const a=fById(${A}),b=fById(${B});const fs=sfInit({sides:{a:{f:a,camp:1,chinBonus:0},b:{f:b,camp:1,chinBonus:0}}});const L=b.dIdx>a.dIdx?'b':'a',H=L==='a'?'b':'a';
    return JSON.stringify({cw:fs.catchweight,r:fs.sides[L].camp,c:fs.sides[L].chinBonus,h:fs.sides[H].camp,inFight:!!createFight(a,b,null).catchweight});})()`);
  const C=JSON.parse(cw);ok(C.cw&&C.inFight&&Math.abs(C.r-.96)<1e-9&&C.c===-1.5&&C.h===1,'Catchweight: the man moving up gives away a little size (−4% in the ring, −1.5 chin)');

  console.log('An AI superfight');
  E(`S.p4p.m=[${A},${B},...S.p4p.m.filter(x=>x!==${A}&&x!==${B})];sfState().next=S.week;sfTick([])`);
  ok(E('!!S.sf.ann')&&E(`S.sf.ann.a===${A}&&S.sf.ann.b===${B}`),'Two P4P stars a division apart: signed');
  ok(E(`lockedIds().has(${A})&&lockedIds().has(${B})`),'Both are locked until the night');
  const s0=E(`(fById(${A}).sfWins||0)+(fById(${B}).sfWins||0)`);
  E(`S.week=S.sf.ann.wk;sfTick([])`);
  ok(!E('S.sf.ann')&&E('S.sf.done.length')===1&&E('S.news.some(n=>/SUPERFIGHT:/.test(n.msg))'),'Fight night: the result goes in the record book');
  const won=E(`(fById(${A}).sfWins||0)+(fById(${B}).sfWins||0)`);ok(won===s0+1||/draw/.test(E('S.sf.done[0].w')||'draw'),'The winner has a superfight win');
  const pc=E(`(()=>{const f=fById(${A});const w=f.sfWins;f.sfWins=0;const a=p4pScore(f);f.sfWins=2;const b=p4pScore(f);f.sfWins=w;return a==null||b==null?null:b-a;})()`);
  ok(pc===null||Math.abs(pc-10)<1e-9,'P4P credit: +5 a superfight win'+(pc===null?' (not P4P-eligible this run)':''));

  console.log('Your fighter gets the call');
  const M=E(`(()=>{const f=S.myF[0];f.coolUntil=0;f.injury=null;f.bookedOnCard=false;f.weightCamp=0;S.card=S.card.filter(c=>c.fa!==f&&c.fb!==f);return f.id;})()`);
  const O=E(`(()=>{const f=fById(${M});const d=f.dIdx+(f.dIdx+1<DIVS.length&&isW(f.dIdx+1)===isW(f.dIdx)?1:-1);const o=S.rankings[d].find(x=>!x.myFighter&&!x.injury&&!x.bookedOnCard&&!lockedIds().has(x.id));o.coolUntil=0;o.weightCamp=0;return o.id;})()`);
  E(`S.p4p[isFem(fById(${M}))?'w':'m']=[${M},${O}];S.sf.offerWk=-99;S.offers=S.offers.filter(o=>o.fighter.id!==${M});sfTick([])`);
  ok(E(`S.offers[0].sf&&S.offers[0].fighter.id===${M}&&S.offers[0].opp.id===${O}`),'A superfight offer: P4P #1 v P4P #2 a division apart');
  ok(E("buildInbox().some(i=>/SUPERFIGHT OFFER/.test(i.title))"),'…and it\'s in the inbox');
  ok(E('S.offers[0].purse')>E(`calcPurse(fById(${M}).rank,fById(${M}).dIdx,false)*2`),'A big purse: '+E('money(S.offers[0].purse)'));
  E(`sfAfter({fa:fById(${M}),fb:fById(${O}),isMine:true},{winner:fById(${M}),loser:fById(${O}),draw:false,method:'Unanimous Decision'})`);
  ok(E('S.sf.mineWon')===1&&E('S.sf.done[0].mine')&&E("goalList().some(g=>g.id==='sfwin')"),'Won it: the Superfight goal');

  console.log('The debate and the record book');
  E(`(()=>{const a=fById(${A}),b=fById(${B});window._pl=p4pList;p4pList=w=>w?[]:[{f:a,sc:50},{f:b,sc:49.4}];S.sf.debateWk=-99;sfTick([]);p4pList=window._pl;})()`);
  ok(E('S.news.some(n=>/THE P4P DEBATE/.test(n.msg))'),'Neck and neck at the top: the P4P debate');
  E(`S.sf.top={m:{id:${A},name:'Old King',from:S.week-30}};S.p4p.m=[${B},${A}];sfTick([])`);
  ok(E('S.sf.reigns.some(r=>r.name==="Old King"&&r.wks===30)'),'A reign at No.1 ends and goes in the record book');
  E("setTab('rankings')");E("(()=>{const b=document.querySelector('[data-org=\"p4p\"],[data-rk=\"p4p\"]');if(b)b.click();})()");
  const ph=E('p4pHTML()');ok(/Superfights/.test(ph)&&/Longest reigns/.test(ph)&&/Old King/.test(ph),'P4P page: superfights and the longest reigns');

  console.log('Grand Prix prize shares');
  const c0=E('S.cash');
  E(`(()=>{const f=fById(${M}),o=S.rankings[f.dIdx].find(x=>!x.myFighter);const t={id:99,name:'Test Grand Prix',d:f.dIdx,pot:100000,r:1,mine:f.id,seeds:[],wks:[0,0,0],rounds:[[],[{a:f.id,b:o.id,w:null},{a:o.id,b:o.id,w:null}]]};S.gp.cur=t;
    gpAfter({gpId:99,gpR:1,fa:f,fb:o,isMine:true},{winner:o,loser:f,draw:false,method:'Split Decision'});S.gp.cur=null;})()`);
  ok(E('S.cash')-c0===E(`Math.round(100000*.15*cutOf(fById(${M})))`),'A beaten semi-finalist takes 15% of the pot (your cut): '+E('money(S.cash-'+c0+')'));

  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.sf.mineWon')===1&&E('S.sf.done.length')>=2&&E('S.sf.reigns.length')>=1,'Reload: the record book is kept');
  const w0=E('S.week');for(let i=0;i<14&&E('S.week')<w0+6;i++)await adv(d,E);
  ok(E('S.week')>=w0+6,'Six more weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
