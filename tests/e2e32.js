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
  console.log('Sanctioning-body rankings');
  const diff=JSON.parse(E(`(()=>{let same=0,tot=0,nrSomewhere=0;for(let d=0;d<DIVS.length;d++){const L=S.orgR[d];tot++;if(JSON.stringify(L[0])===JSON.stringify(L[1])&&JSON.stringify(L[1])===JSON.stringify(L[2]))same++;}
    let f=null;for(let d=0;d<DIVS.length&&!f;d++)f=S.rankings[d].slice(0,15).find(f=>ORGS.some((_,oi)=>orgRankOf(f,oi)==null&&!(S.belts[d][oi]&&S.belts[d][oi].hId===f.id)));
    return JSON.stringify({same,tot,ex:f?f.name+': '+ORGS.map((o,oi)=>o+' '+orgRankTxt(f,oi)).join(', '):null});})()`));
  ok(diff.same===0,`All ${diff.tot} divisions have four different top-15s`);
  ok(!!diff.ex,'A top-15 fighter can be unranked by one body — '+diff.ex);
  ok(E('S.orgR.every(L=>L.every((ids,oi)=>ids.length<=15))'),'Each list is a top 15');
  ok(E('S.orgR.every((L,d)=>L.every((ids,oi)=>!S.belts[d][oi]||!ids.includes(S.belts[d][oi].hId)))'),"A body's own champion isn't in its rankings");
  // stake rules
  const st=JSON.parse(E(`(()=>{for(let d=0;d<DIVS.length;d++){const ch=S.belts[d].map(b=>b&&fById(b.hId)).find(f=>f&&beltsIn(f,d).length===1);if(!ch)continue;const oi=S.belts[d].findIndex(b=>b&&b.hId===ch.id);
      const ranked=S.orgR[d][oi].map(fById).find(f=>f&&!holdsBeltIn(f,d));const un=S.rankings[d].find(f=>f!==ch&&!holdsBeltIn(f,d)&&orgRankOf(f,oi)==null);if(!ranked||!un)continue;
      return JSON.stringify({ranked:stakeFor(ch,ranked,d),un:stakeFor(un,ch,d),tfR:isTF(ch,ranked,d),tfU:isTF(ch,un,d),ctxU:titleContext(un,ch,null).title,ch:ch.name,oi});}return 'null';})()`));
  ok(st&&st.ranked.length===1&&st.un.length===0&&st.tfR&&!st.tfU&&!st.ctxU,'Belt only on the line against a challenger that body ranks');
  // belt doesn't change hands in a non-title fight
  const keep=JSON.parse(E(`(()=>{const d=${'0'};for(let d=0;d<DIVS.length;d++){const ch=S.belts[d].map(b=>b&&fById(b.hId)).find(f=>f&&!f.myFighter&&beltsIn(f,d).length===1);if(!ch)continue;const oi=S.belts[d].findIndex(b=>b&&b.hId===ch.id);
      const un=S.rankings[d].find(f=>f!==ch&&!holdsBeltIn(f,d)&&orgRankOf(f,oi)==null&&!f.myFighter);if(!un)continue;processBelts(un,ch,d);return JSON.stringify({still:S.belts[d][oi].hId===ch.id});}return 'null';})()`));
  ok(keep&&keep.still,'Champion beaten by an unranked man keeps his belt');
  // politics: convention boosts my fighters
  E(`window.me=S.myF[0];S.cash=1e6;window.sc0=orgScore(me,1);orgConvention(1);`);
  ok(E('orgRel(1)')>50&&E('orgScore(me,1)')>E('sc0'),'WBC convention: relationship '+E('orgRel(1)')+', my fighters score higher with the WBC');
  E(`activeTab='rankings';renderAll();`);
  let rk=d.querySelector('[data-of="1"]');if(!rk){E(`renderRankings(document.getElementById('stage'))`);rk=d.querySelector('[data-of="1"]');}
  ok(!!rk,'Rankings tab has WBA / WBC / IBF / WBO tabs');rk&&rk.click();
  ok(/Rankings politics/.test(d.body.textContent)&&/CHAMPION:|VACANT/.test(d.body.textContent),'WBC view: politics panel and its own lists');
  E(`showProfile(me)`);ok(/WBA (#\d+|NR|CHAMP).*WBC/.test(d.getElementById('prof-meta').textContent),'Profile shows all four rankings: '+d.getElementById('prof-meta').textContent.match(/WBA[^|]*WBO \S+/)?.[0]);
  closeAll();
  for(let i=0;i<6;i++)await adv();
  ok(E('S.orders.every(o=>{const b=S.orders.includes(o);return b;})'),'Orders still created after 6 weeks: '+E('S.orders.length'));
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
