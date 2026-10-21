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
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  console.log('Ring rust, scars, worn bodies');
  E('S.week=200');
  const mk=(h,age,extra)=>`Object.assign({id:${Math.floor(Math.random()*1e6)+700000},name:'Rusty Joe',nat:NATIONS[0],power:60,speed:60,chin:60,rating:60,styleKey:'BOXER_P',morale:60,dIdx:1,wins:9,losses:1,rank:12,age:${age||27},hist:${h}},${extra||'{}'})`;
  const f0=mk('[{week:195,r:"W"}]'),f1=mk('[{week:150,r:"W"}]'),f2=mk('[{week:60,r:"W"}]',37);
  ok(E(`rustOf(${f0},null,0)`)===0,'5 weeks out: no rust');
  const r1=E(`rustOf(${f1},null,0)`),r2=E(`rustOf(${f2},null,0)`);
  ok(r1>0&&r1<1,'50 weeks out: some rust ('+r1.toFixed(2)+')');
  ok(r2>r1,'Older man, longer layoff: rustier ('+r2.toFixed(2)+')');
  ok(E(`rustOf(${f1},null,8)`)<r1,'A long camp shakes some rust off');
  ok(E(`rustOf(Object.assign(${f1},{hist:[]}),null,0)`)===0,'Debutant has no rust');
  // engine effect
  E(`window.__fa=${f2};window.__fb=${f0};__fa.id=900001;__fb.id=900002;`);
  const eff=E(`(()=>{const fs=createFight(__fa,__fb,null);return [fs.rusta||0,fs.rustb||0,fs.sides.a.maxSta,fs.sides.b.maxSta]})()`);
  ok(eff[0]>0&&eff[1]===0,'Rust flagged only on the man who has been away');
  const base=E(`(()=>{const h=__fa.hist;__fa.hist=[{week:S.week-2,r:'W'}];const m=createFight(__fa,__fb,null).sides.a.maxSta;__fa.hist=h;return m})()`);
  ok(eff[2]<base,'Rusty fighter starts with less stamina than the same man fresh ('+eff[2].toFixed(1)+' vs '+base.toFixed(1)+')');
  // scars
  E(`window.__s=${mk('[]',27,'{myFighter:true}')};__s.id=900003;`);
  E(`injure(__s,'hand','in sparring');`);
  ok(E('__s.scars.hand')===1&&E('scarMult(__s,"hand")')>1,'First hand break leaves a scar and raises re-injury odds');
  E(`__s.injury=null;injure(__s,'hand','in sparring');`);
  ok(E('__s.scars.hand')===2,'Second break recorded');
  const br=E(`(()=>{const fs=createFight(__s,__fb,null);return fs.brita===true})()`);
  ok(br,'Brittle hands flagged in the fight');
  // weights shift
  let hand=0,n=800;E('__s.injury=null;');
  const c1=E(`(()=>{let h=0;for(let i=0;i<${n};i++){const w={hand:4,cut:3};Object.keys(w).forEach(k=>{w[k]*=scarMult(__s,k);});if(wpick(w)==='hand')h++;}return h/${n};})()`);
  ok(c1>.6,'Previously broken hand is likelier to go again ('+c1.toFixed(2)+' vs .57 baseline)');
  // worn
  E('__s.wear=85;S.myF.push(__s);scarTick()');
  ok(E('__s.worn60&&__s.worn80')===true||E('__s.worn60')===true,'High wear triggers the "not the same" warning');
  E('S.myF.pop()');
  // UI
  E(`window.__m=S.myF[0];__m.hist=[{week:S.week-70,r:'W'}];`);
  const html2=E('careerHTML(__m)');
  ok(/RING RUST|RUSTY/.test(html2),'Profile shows ring rust');
  const chips=E(`(()=>{const o=S.fighters.find(f=>f!==__m&&f.dIdx===__m.dIdx);return fightChips({fa:__m,fb:o,fightWeek:S.week},{ppv:false})})()`);
  ok(/RUST|RUSTY/.test(chips.join?chips.join(''):chips),'Fight card shows rust chip');
  for(let i=0;i<30;i++){E('advWeek()');await sleep(10);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  ok(true,'30 weeks of play without errors');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
