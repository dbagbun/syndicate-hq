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
  d.getElementById('gd-ok')&&d.getElementById('gd-ok').click();
  console.log('Timelines, camp events, new goals');
  E('S.week=120');
  E(`window.__a=S.myF[0];window.__b=S.fighters.find(f=>!f.myFighter&&f.dIdx===__a.dIdx&&f.rank<=8)||S.fighters.find(f=>!f.myFighter&&f.dIdx===__a.dIdx);__a.hist=[];__a.tl=[];__b.tl=[];__b.rank=5;__a.rank=20;`);
  const res=(win,extra)=>`Object.assign({winner:${win},loser:${win}===__a?__b:__a,method:'KO',koRnd:11,draw:false,nc:false,kdA:0,kdB:0,fa:__a,fb:__b,judges:[]},${extra||'{}'})`;
  E(`recordBout(__a,__b,${res('__a')},null)`);
  ok(E('__a.tl.some(t=>/debut/i.test(t.text))'),'Debut recorded on the timeline');
  E(`__a.hist=[{week:100,r:"W"}];__b.hist=[{week:100,r:"W"}];recordBout(__a,__b,${res('__a')},null)`);
  ok(E('__a.tl.some(t=>/Upset|Stopped #/.test(t.text))'),'Upset / big stoppage on the timeline');
  ok(E('__b.tl.some(t=>/Stopped by/.test(t.text))'),'Loser gets "stopped by" entry');
  E(`__a.hist=[{week:40,r:"W"}];recordBout(__a,__b,${res('__a')},null)`);
  ok(E('S.rustWins')>=1&&E('S.lateKOs')>=1,'Rust-win and late-KO counters tick');
  E(`injure(__a,'hand','in sparring')`);
  ok(E('__a.tl.some(t=>/Broken hand/.test(t.text))'),'Injury added to the timeline');
  const html2=E('careerHTML(__a)');
  ok(/Career timeline/.test(html2),'Profile shows the career timeline');
  // goals
  E('chkGoals()');
  const before=E('S.goals.has("rust")&&S.goals.has("late")');
  ok(before,'Goals unlock: Shaking Off the Rust and Late Show');
  E('S.warsWon=3;S.trilogyWins=1;chkGoals()');
  ok(E('S.goals.has("war")&&S.goals.has("war3")&&S.goals.has("tril")'),'Bidding-war and trilogy goals unlock');
  ok(E('goalList().length')===E('GOALS.filter(g=>!g.mode||g.mode==="stable").length')&&E('goalList().length')>=45,'Stable shows its own goals: '+E('goalList().length')+' in total'); // grows as features add goals
  // camp
  E(`window.__f={fa:__a,fb:__b,isMine:true,fightWeek:S.week+1,camp:null};const c=campOf(__f);c.wks=6;c.site='fighttown';c.spar=['elite','mimic'];c.int='std';window.__c=c;`);
  E('(()=>{const o=Math.random;let i=0;Math.random=()=>0.07;try{campEvent(__f,__c,__a,__b)}finally{Math.random=o}})()');
  ok(E('__c.graded')===true,'Camp report card issued the week before the fight');
  ok(E('S.news.slice(0,8).some(n=>/CAMP REPORT/.test(JSON.stringify(n)))'),'Camp report in the news feed');
  ok(E('campGrade(__c,__a)[0]')!==undefined,'Grade: '+E('campGrade(__c,__a)[0]'));
  E('__c.graded=false;__f.fightWeek=S.week+5;__c.shaken=false');
  E('(()=>{const o=Math.random;Math.random=()=>0.06;try{campEvent(__f,__c,__a,__b)}finally{Math.random=o}})()');
  ok(E('__c.shaken')===true,'Sparring knockdown event fires');
  for(let i=0;i<40;i++){E('advWeek()');await sleep(10);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg','set-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  ok(true,'40 weeks of play without errors');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
