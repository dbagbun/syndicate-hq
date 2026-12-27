// More words: bigger commentary pools, round-aware lines, more world news, crowd and walk-out text; women read she/her; no real boxers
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

  console.log('Every line renders');
  const bad=E(`(()=>{const a=S.fighters[5],b=S.fighters[9],out=[];
    Object.entries(COMMENTARY).forEach(([k,P])=>P.forEach((fn,i)=>{const s=fn(a,b,7);if(typeof s!=='string'||/undefined|NaN|\\[object/.test(s))out.push(k+i);}));
    BOXING_NEWS.forEach((fn,i)=>{const s=fn(a,a.dIdx);if(typeof s!=='string'||/undefined|NaN|\\[object/.test(s))out.push('news'+i);});
    CROWD_HOME.concat(CROWD_AWAY).forEach((fn,i)=>{const s=fn('Smith','Manchester');if(/undefined/.test(s))out.push('crowd'+i);});
    return out.join(',');})()`);
  ok(bad==='','Commentary, news and crowd templates all produce clean text'+(bad?' → '+bad:''));
  const sizes=JSON.parse(E('JSON.stringify(Object.fromEntries(Object.entries(COMMENTARY).map(([k,v])=>[k,v.length])))'));
  ok(Object.values(sizes).every(n=>n>=4)&&sizes.CLEAN>=9&&sizes.OPENING>=9,'Bigger commentary pools: '+JSON.stringify(sizes));
  ok(E('BOXING_NEWS.length')>=30&&E('WALK_MUSIC.length')>=16&&E('CROWD_HOME.length')>=7,`World news ${E('BOXING_NEWS.length')}, walk-out songs ${E('WALK_MUSIC.length')}, crowd lines ${E('CROWD_HOME.length')+E('CROWD_AWAY.length')}`);

  console.log('In a fight');
  const r=JSON.parse(E(`(()=>{const a=S.rankings[3][4],b=S.rankings[3][6];const seen=new Set();let early=0,champ=0;
    for(let k=0;k<200&&(k<12||!champ||!early);k++){const fs=createFight(a,b,null);fs.maxR=12;while(!fs.winner&&fs.round<12){const ev=fightRound(fs,'balanced','balanced');ev.exchanges.forEach(x=>{seen.add(x.act);if(/Still early|working each other out|Patient start/.test(x.act))early++;if(/championship rounds|digging deep|legs look heavy|bad intentions|Every round counts/.test(x.act))champ++;});}}
    return JSON.stringify({distinct:seen.size,early,champ});})()`));
  ok(r.distinct>=60,`Simulated fights produce ${r.distinct} different lines`);
  ok(r.early>0&&r.champ>0,`Early-round (${r.early}) and championship-round (${r.champ}) commentary`);

  console.log('Details');
  const src=E('BOXING_NEWS.map(fn=>fn.toString()).join(" ")');ok(!/Canelo|GGG|Crawford/.test(src),'No real boxers in the world news');
  const wn=E(`(()=>{const f=S.fighters.find(x=>isW(x.dIdx)&&!x.myFighter);f.rank=3;const keep=S.fighters;S.fighters=[f];const n0=S.news.length;for(let i=0;i<200;i++)fireWorldTicker();S.fighters=keep;return S.news.slice(0,40).map(n=>n.msg).filter(m=>m.includes(f.name)).join(' | ');})()`);
  ok(wn.length>0&&!/\b(his|him|he)\b/i.test(wn.replace(/"[^"]*"/g,'')),"Women fighters' news reads she/her: "+wn.slice(0,90));
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
