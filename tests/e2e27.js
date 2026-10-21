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
  console.log('Draws');
  const st=JSON.parse(E(`(()=>{let n=0,dr=0,kinds={};for(let i=0;i<2500;i++){const d=Math.floor(Math.random()*DIVS.length);const pool=S.rankings[d].slice(0,30);const a=pool[Math.floor(Math.random()*pool.length)],b=pool[Math.floor(Math.random()*pool.length)];if(!a||!b||a===b)continue;const r=simulate(a,b);n++;if(r.draw&&!r.nc){dr++;kinds[r.method]=(kinds[r.method]||0)+1;
     const v=r.judges.map(j=>j.tA>j.tB?'a':j.tB>j.tA?'b':'d');const va=v.filter(x=>x==='a').length,vb=v.filter(x=>x==='b').length;if((va>vb&&va>=2)||(vb>va&&vb>=2))throw new Error('bad draw');}
     else if(/Decision/.test(r.method)){const v=r.judges.map(j=>j.tA>j.tB?'a':j.tB>j.tA?'b':'d');const k=r.winner===r.fa?'a':'b';if(v.filter(x=>x===k).length<2)throw new Error('bad decision');}}
     return JSON.stringify({n,dr,pct:Math.round(dr/n*1000)/10,kinds});})()`));
  ok(st.pct>1.5&&st.pct<8,`Draw rate ${st.pct}% of all fights — ${JSON.stringify(st.kinds)}`);
  // my title fight ends in a draw: champion keeps belt, records, rematch offer
  E(`window.me=S.myF[0];const d=me.dIdx;S.card=S.card.filter(c=>!c.isMine);S.offers=[];
     window.ch=S.belts[d].map(b=>b&&fById(b.hId)).find(f=>f&&!f.myFighter);window.org=S.belts[d].findIndex(b=>b&&b.hId===ch.id);
     me.wins=10;me.losses=1;me.draws=0;ch.draws=0;window.w0=ch.wins;window.l0=ch.losses;me.bookedOnCard=ch.bookedOnCard=true;
     window.FT={fa:me,fb:ch,isMine:true,isTitle:true,beltStake:[0,1,2,3],purse:50000,loc:hometown(ch),fightWeek:S.week};S.card.push(FT);
     ["power","speed","chin","rating","styleKey"].forEach(k=>me[k]=ch[k]);let r;for(let i=0;i<4000;i++){r=simulate(me,ch,FT);if(r.draw&&!r.nc)break;}window.RD=r;window.cash0=S.cash;`);
  ok(E('RD.draw'),'Found a draw result: '+E('RD.method'));
  E(`removeFromCard(FT);processFight(FT,RD);`);
  ok(E('me.draws')===1&&E('ch.draws')===1&&E('ch.wins')===w0()&&true,'Both get a draw on their record: '+E('recTxt(me)')+' / '+E('recTxt(ch)'));
  function w0(){return E('w0');}
  ok(E('ch.losses')===E('l0')&&E('me.losses')===1,'Nobody gets a W or L');
  ok(E('S.belts[me.dIdx][org]&&S.belts[me.dIdx][org].hId===ch.id'),'Champion retains');
  ok(E('me.hist[0].r')==='D'&&E('ch.hist[0].r')==='D','History shows D');
  ok(E('S.cash')>E('cash0'),'Purse still paid ('+E('S.cash-cash0')+')');
  ok(E('S.offers.some(o=>o.fighter===me&&o.opp===ch&&/RUN IT BACK/.test(o.desc))'),'Title draw → rematch offer');
  ok(!E('me.bookedOnCard')&&!E('ch.bookedOnCard')&&E('me.coolUntil')>E('S.week'),'Both freed and resting');
  // HUD
  E(`document.getElementById('hud').classList.add('on');finishHUD(RD,FT,()=>{});`);
  const t=d.getElementById('h-result').textContent;ok(/DRAW/.test(t)&&/CHAMPION RETAINS/.test(t)&&/\d+-\d+/.test(t),'Result banner: '+t);
  E(`showPressConf(RD,FT)`);ok(/with/.test(d.getElementById('press-body').textContent),'Press conference handles the draw');
  d.getElementById('hud').classList.remove('on');closeAll();E('S.decisions=[];');
  // AI world draws
  for(let i=0;i<15;i++)await adv();
  ok(E('S.fighters.some(f=>!f.myFighter&&f.draws>0)'),'AI fighters draw too ('+E('S.fighters.filter(f=>f.draws>0).length')+' with draws)');
  ok(E('S.fighters.every(f=>(f.hist||[]).filter(h=>h.r==="D").length<=(f.draws||0))'),'Draw history consistent');
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
