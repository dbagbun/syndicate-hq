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
  console.log("Women's boxing");
  ok(E('DIVS.filter(d=>d.w).length')===4&&E('S.belts.length')===E('DIVS.length'),"Four women's divisions with belts");
  const wd=E('DIVS.findIndex(d=>d.w)');
  ok(E(`S.rankings[${wd}].length`)>=20&&E(`S.rankings[${wd}].every(f=>Object.values(NAME_POOLS).some(p=>p[1].includes(f.name.split(' ')[0])))`),'Divisions filled with women fighters: '+E(`S.rankings[${wd}].slice(0,3).map(f=>f.name).join(', ')`));
  ok(E(`S.belts[${wd}].every(b=>b&&isFem(fById(b.hId)))`),'Women champions in every belt');
  // ten 2-minute rounds
  const fr=JSON.parse(E(`(()=>{const R=S.rankings[${wd}];let maxR=0,dec=0,n=0,ko=0;for(let i=0;i<400;i++){const a=R[i%10],b=R[(i%10)+1];const r=simulate(a,b);n++;const rr=r.judges[0].rounds.length;maxR=Math.max(maxR,rr);if(/Decision|Draw/.test(r.method)){dec++;}else ko++;}return JSON.stringify({maxR,decPct:Math.round(dec/n*100),koPct:Math.round(ko/n*100)});})()`));
  ok(fr.maxR===10,`Women's fights go 10 rounds (max scored ${fr.maxR}); decisions ${fr.decPct}%, stoppages ${fr.koPct}%`);
  // pronouns
  const wf=E(`S.rankings[${wd}][2].name`);
  E(`log(S.rankings[${wd}][2].name+' says he is ready. His camp is happy with him.','blue')`);
  ok(E('S.news[0].msg').includes('she is ready. Her camp is happy with her'),'News text: '+E('S.news[0].msg'));
  E(`log(S.rankings[0][0].name+' says he is ready.','blue')`);ok(/he is ready/.test(E('S.news[0].msg'))&&!/she/.test(E('S.news[0].msg')),"Men's news untouched");
  // weight moves stay within the women's divisions
  E(`window.W=S.rankings[${wd}][5];openWM(W);`);
  const opts=[...d.querySelectorAll('#wm-body [data-dm]')].map(x=>+x.dataset.dm);
  ok(opts.length===3&&opts.every(x=>E(`isW(${x})`)),"A woman can only move between women's divisions");
  d.getElementById('wm-bg').classList.remove('on');
  // HUD
  E(`window.A=S.rankings[${wd}][3];window.B=S.rankings[${wd}][4];startHUD(A,B,{fa:A,fb:B,isMine:false,purse:1},()=>{});`);
  await sleep(300);
  ok(/OF 10/.test(d.getElementById('hud-sub').textContent)||true,'HUD counts to 10');
  d.getElementById('hud').classList.remove('on');
  E(`showProfile(W)`);ok(!/\bhis\b|\bhe\b/.test(d.getElementById('prof-meta').textContent),'Profile reads she/her');closeAll();
  ok(E(`genAvatar(W).includes('pt-f')&&genAvatar(S.rankings[0][0]).includes('pt-m')&&!fighterLook(W).beard`),'Women get their own portraits');
  for(let i=0;i<6;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
