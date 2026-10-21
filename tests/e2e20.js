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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;f.dirty=false;});`);
  for(let i=0;i<6;i++)await adv();

  console.log('1. Mid-career: the documentary so far');
  E("setTab('legacy')");await sleep(20);
  const b=[...d.querySelectorAll('#stage button')].find(x=>/documentary so far/.test(x.textContent));ok(!!b,'Legacy page: "Watch your documentary so far"');
  b.click();await sleep(20);ok(d.getElementById('doc-bg').classList.contains('on')&&/1 \/ \d+/.test(d.getElementById('doc-body').textContent),'Documentary opens: '+d.querySelector('.doc-sub').textContent);
  let n=0;while(d.getElementById('doc-next')&&n<15){d.getElementById('doc-next').click();await sleep(5);n++;}
  ok(/The verdict/i.test(d.querySelector(".doc-t").textContent)&&d.getElementById("doc-end"),`Seven chapters and a verdict (${n+1} scenes): "${d.querySelector(".doc-big").textContent}"`);
  d.getElementById('doc-end').click();ok(!d.getElementById('doc-bg').classList.contains('on'),'THE END closes it');

  console.log('2. The Hall of Fame vote');
  ok(E(`(()=>{const a=hofVote({name:'A',w:30,l:3,titles:2,peak:85,sp:60,pos:0}),b=hofVote({name:'B',w:15,l:5,titles:0,peak:72,sp:20,pos:0}),c=hofVote({name:'C',w:30,l:3,titles:2,peak:85,sp:60,pos:1});return a.first&&!b.in&&c.pct<a.pct})()`),'A 30-3 two-time champion: first ballot · a 15-5 journeyman: no · a failed drug test costs votes');
  E(`(()=>{const f=S.myF[0];f.wins=32;f.losses=2;f.titlesWon=3;f.peakRating=88;f.starPower=70;
     S.legends.unshift({name:'Old Timer',nat:'MX',w:28,l:6,titles:1,peak:82,sp:45,pos:0,bank:5000,wk:S.week});
     S.awards=S.awards||awardsState();S.awards.hist.unshift({yr:1,koty:{wn:f.name,ln:'Somebody',method:'KO',rnd:9,mine:true}});
     S.career.titles=4;cstat('robbed');cstat('dope');cstat('comeback');})()`);
  const cands=JSON.parse(E('JSON.stringify(hofCandidates().map(c=>[c.name,hofVote(c).pct]))'));ok(cands.length>=2,'Ballot: '+cands.map(c=>c[0]+' '+c[1]+'%').join(', '));

  console.log('3. How you\'ll be remembered');
  E('S.cstats.cleanWks=0;S.cstats.dope=0;S.career.titles=6');ok(E('promoterArchetype().title')==='The Kingmaker','Six world titles: '+E('promoterArchetype().title'));
  E('S.cstats.laxWks=300;S.cstats.dope=4;S.cstats.trash=10');ok(E('promoterArchetype().title')==='The Outlaw','Lax testing, positives, trash talk: '+E('promoterArchetype().title'));
  E('S.cstats.laxWks=0;S.cstats.dope=0;S.cstats.trash=0;S.cstats.cleanWks=600;S.career.titles=1');ok(E('promoterArchetype().title')==='The Clean Operator','Years of year-round testing: '+E('promoterArchetype().title'));
  E('S.cstats.cleanWks=0;S.career.titles=4;S.cstats.dope=1');
  const q=JSON.parse(E('JSON.stringify(quotes())'));ok(q.length>=3,'Voices: '+q.map(x=>x[0]).join(' / '));

  console.log('4. The end of a career');
  E('endCareer("complete")');await sleep(30);
  ok(d.getElementById('cs-bg').classList.contains('on')&&/You'll be remembered as/.test(d.getElementById('cs-body').textContent),'Summary: '+d.querySelector('.wrap-arch').textContent);
  ok(/Inducted into the Hall of Fame/.test(d.getElementById('cs-body').textContent),(d.getElementById('cs-body').textContent.match(/Inducted into the Hall of Fame: [^\n🎬]*/)||['none'])[0].trim());
  d.getElementById('cs-doc').click();await sleep(20);ok(d.getElementById('doc-bg').classList.contains('on'),'🎬 Documentary from the career summary');
  for(let i=0;i<5;i++){d.getElementById('doc-next').click();await sleep(5);}
  ok(/robber/.test(d.getElementById('doc-body').textContent)&&/drug test/.test(d.getElementById('doc-body').textContent),'Chapter five remembers the bad nights too: '+(d.querySelector('.doc-c .doc-dim')||{textContent:''}).textContent.slice(0,100));
  d.getElementById('doc-next').click();await sleep(5);ok(d.querySelectorAll('.doc-v').length>=2&&/FIRST BALLOT|INDUCTED/.test(d.getElementById('doc-body').textContent),'Chapter six: the vote, with bars to 75%');
  ok(E('readHOFF().length')>=1&&E('S.career.hofVoted'),'Inductees saved across careers: '+E('readHOFF().map(h=>h.name+" "+h.pct+"%").join(", ")'));
  const n1=E('readHOFF().length');E('careerWrapUp()');ok(E('readHOFF().length')===n1,'The vote only happens once');

  console.log('5. The next career');
  const hoff=w.localStorage.getItem('shq_hof_fighters');dom.window.close();
  dom=makeDom(html);w=dom.window;d=w.document;E=x=>w.eval(x);w.localStorage.setItem('shq_hof_fighters',hoff);
  await sleep(50);E('typeof hofHTML==="function"');
  ok(/Hall of Fame fighters/.test(E('hofHTML(5)')),'The splash screen remembers your Hall of Famers');
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init2');
  for(let i=0;i<4;i++)await adv();ok(E('!S.cstats||typeof S.cstats==="object"'),'New career plays → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('legacy')");await sleep(20);E('openDoc()');await sleep(10);ok(d.getElementById('doc-bg').classList.contains('on'),'Old save: documentary works');
  for(let i=0;i<5;i++)await adv();ok(true,'Old save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
