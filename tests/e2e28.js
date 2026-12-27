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
  console.log('Fouls');
  E(`window.A=S.fighters.find(f=>!f.myFighter&&f.rating>55);window.B=S.fighters.find(f=>!f.myFighter&&f!==A&&f.dIdx===A.dIdx);`);
  // force constant fouling from A
  const dq=JSON.parse(E(`(()=>{let fs,r;for(let t=0;t<300;t++){A.rough=5;A.styleKey='SWARMER';fs=createFight(A,B);fs.foulMult=8;while(!fs.winner&&fs.round<(fs.maxR||12))fightRound(fs,'body','box');r=finalizeFight(fs);A.rough=1;if(r.method==='DQ'&&fs.evts.some(e=>e.exchanges.some(x=>x.type==='foul'&&/DEDUCTED/.test(x.act))))break;}
     return JSON.stringify({m:r.method,w:r.winner===B,why:r.stopReason,ded:fs.fouls.a.ded,warn:fs.fouls.a.warn,hasLog:fs.evts.some(e=>e.exchanges.some(x=>x.type==='foul'&&/DEDUCTED/.test(x.act)))});})()`));
  ok(dq.m==='DQ'&&dq.w&&dq.hasLog,`Serial fouler gets disqualified: ${dq.why} after ${dq.warn} warnings, ${dq.ded} deductions`);
  // deductions reach the cards
  const ded=JSON.parse(E(`(()=>{for(let t=0;t<300;t++){const fs=createFight(A,B);A.rough=2.2;fs.foulMult=2.5;while(!fs.winner&&fs.round<(fs.maxR||12))fightRound(fs,'body','balanced');A.rough=1;
     const e=fs.evts.find(e=>e.ded&&e.ded.a);if(e&&fs.jR[0][e.round-1]){const rr=fs.jR[0][e.round-1];return JSON.stringify({r:e.round,a:rr.a,b:rr.b});}}return 'null';})()`));
  ok(ded&&ded.a<=9,`Point deduction shows on the card: round ${ded&&ded.r} scored ${ded&&ded.a}-${ded&&ded.b}`);
  // accidental headbutt cut: early → NC, later → technical decision
  const hb=(rd)=>JSON.parse(E(`(()=>{const fs=createFight(A,B);for(let i=0;i<${rd-1};i++){fightRound(fs,'balanced','balanced');if(fs.winner)return 'null';}
     fs.sides.b.cut=true;fs.sides.b.cutHB='acc';fs.sides.b.cutSev=50;fs.docQ=100;fightRound(fs,'balanced','balanced');const r=finalizeFight(fs);return JSON.stringify({m:r.method,nc:r.nc,draw:r.draw,j:r.judges[0].rounds.length,why:r.stopReason});})()`));
  let h1=null;for(let i=0;i<100&&!h1;i++){h1=hb(2);if(h1&&!/No Contest/.test(h1.m))h1=null;}
  ok(h1&&h1.nc,'Accidental headbutt cut stops it in round 2 → NO CONTEST');
  let h2=null;for(let i=0;i<200&&!h2;i++){h2=hb(6);if(h2&&!/Technical/.test(h2.m))h2=null;}
  ok(h2&&h2.j===6,`Accidental headbutt cut in round 6 → ${h2&&h2.m} on ${h2&&h2.j} rounds`);
  const h3=JSON.parse(E(`(()=>{for(let t=0;t<50;t++){const fs=createFight(A,B);fightRound(fs,'balanced','balanced');if(fs.winner)continue;fs.sides.b.cut=true;fs.sides.b.cutHB='int';fs.sides.b.cutSev=50;fs.docQ=100;fightRound(fs,'balanced','balanced');if(fs.winner&&fs.method!=='KO'&&fs.stopReason!=='Referee stoppage'){const r=finalizeFight(fs);return JSON.stringify({m:r.method,w:r.winner===B});}}return 'null';})()`));
  ok(h3&&h3.m==='DQ'&&h3.w,'Intentional headbutt cut stops it → the headbutter is DQ\'d');
  // NC through processFight for my fighter
  E(`window.me=S.myF[0];window.op=S.fighters.find(f=>!f.myFighter&&f.dIdx===me.dIdx&&!f.bookedOnCard);me.bookedOnCard=op.bookedOnCard=true;window.FT={fa:me,fb:op,isMine:true,purse:20000,loc:hometown(op),fightWeek:S.week};S.card.push(FT);
     let r;for(let t=0;t<50;t++){const fs=createFight(me,op,FT);fightRound(fs,'balanced','balanced');if(fs.winner)continue;fs.sides.b.cut=true;fs.sides.b.cutHB='acc';fs.sides.b.cutSev=50;fs.docQ=100;fightRound(fs,'balanced','balanced');if(fs.nc){r=finalizeFight(fs);break;}}
     window.RN=r;window.w0=me.wins;window.l0=me.losses;window.d0=me.draws||0;removeFromCard(FT);processFight(FT,RN);`);
  ok(E('me.wins===w0&&me.losses===l0&&(me.draws||0)===d0&&me.ncs===1&&me.hist[0].r==="NC"'),'No contest: no W/L/D, logged as NC');
  E(`document.getElementById('hud').classList.add('on');finishHUD(RN,FT,()=>{});`);
  ok(/NO CONTEST/.test(d.getElementById('h-result').textContent),'Banner: '+d.getElementById('h-result').textContent);
  d.getElementById('hud').classList.remove('on');closeAll();
  ok(E('roughTag({id:1,rough:1.6,styleKey:"SWARMER"})[0]')==='Dirty fighter','Fighter discipline tags');
  for(let i=0;i<4;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
