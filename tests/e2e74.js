// Fighter editor: create a fighter, release him into the world or keep him for dream fights, validation, saving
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
  const set=(id,v)=>{const el=d.getElementById(id);el.value=String(v);el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'));};

  console.log('The editor');
  E("setTab('market')");await sleep(50);
  ok(d.querySelector('#stage [data-cfopen]'),'The signing market has a "Create a fighter" button');
  d.querySelector('#stage [data-cfopen]').click();
  ok(d.getElementById('set-bg').classList.contains('on')&&/CREATE A FIGHTER/.test(d.getElementById('set-title').textContent),'It opens the editor');
  ok(/Rating 70 · Control/.test(d.getElementById('cf-prev').textContent),'A live preview of his ratings card: '+d.getElementById('cf-prev').textContent);
  set('cf-power',90);ok(/Rating 77/.test(d.getElementById('cf-prev').textContent),'…which follows the sliders');
  d.getElementById('cf-go').click();ok(/name/.test(E("document.querySelector('.toast:last-child')?.textContent||''"))&&!E('S.fighters.some(f=>f.custom)'),'No name, no fighter');

  console.log('Into the world');
  set('cf-name','Danny Bevan');set('cf-nick','The Bard');set('cf-nat','UK');set('cf-div',4);set('cf-style','COUNTER');set('cf-stance','S');
  set('cf-power',82);set('cf-speed',80);set('cf-chin',78);set('cf-pot',88);set('cf-age',25);set('cf-w',18);set('cf-l',1);set('cf-ko',12);set('cf-dest','world');
  d.getElementById('cf-go').click();
  const f=JSON.parse(E("JSON.stringify((()=>{const f=S.fighters.find(x=>x.name==='Danny Bevan');return f?{rank:f.rank,div:f.dIdx,nick:f.nick,nat:f.nat.code,st:f.styleKey,sn:f.stance,r:f.rating,pot:f.pot,w:f.wins,l:f.losses,ko:f.kos,mine:f.myFighter,stable:f.stable,custom:f.custom}:null;})())"));
  ok(f&&f.div===4&&f.nick==='The Bard'&&f.nat==='UK'&&f.st==='COUNTER'&&f.sn==='S'&&f.r===80&&f.pot===88&&f.w===18&&f.l===1&&f.ko===12,'Danny "The Bard" Bevan: a southpaw counter-puncher, rated 80, 18-1 (12 KOs)');
  ok(f.custom&&!f.mine&&!f.stable&&f.rank>0,'A free agent, ranked #'+f.rank+' at Middleweight');
  ok(/enters the sport as a free agent/.test(d.querySelector('.dr-res').textContent)&&/Danny Bevan/.test(d.getElementById('set-body').textContent),'The editor confirms it and lists him');
  set('cf-name','danny bevan');d.getElementById('cf-go').click();ok(E("S.fighters.filter(x=>x.name.toLowerCase()==='danny bevan').length")===1,'No two fighters with the same name');
  set('cf-name','Kid Ratings');set('cf-power',150);set('cf-chin',5);set('cf-pot',10);set('cf-ko',99);set('cf-w',3);d.getElementById('cf-go').click();
  ok(E("(()=>{const f=S.fighters.find(x=>x.name==='Kid Ratings');return f.power===99&&f.chin===30&&f.kos<=f.wins&&f.pot>=f.rating;})()"),'Ratings are kept within limits (99 max, 30 min, KOs no more than wins)');
  E("setTab('market')");await sleep(50);E("mktF.div='all';mktF.con='free';mktF.lvl='all'");E("setTab('market')");await sleep(80);
  d.getElementById('set-bg').classList.remove('on');
  ok(E("mktList(DIVS.map((x,i)=>i),f=>0).some(x=>x.name==='Danny Bevan')"),'He is on the market');

  console.log('Dream fights only');
  E('openEditor()');set('cf-name','Sugar Ray Jones');set('cf-div',6);set('cf-power',90);set('cf-speed',95);set('cf-chin',85);set('cf-dest','dream');d.getElementById('cf-go').click();
  ok(E('S.customF.length')===1&&!E("S.fighters.some(f=>f.name==='Sugar Ray Jones')"),'Kept out of the world');
  E('openDream()');const opt=[...d.querySelectorAll('#dr-a option')].find(o=>/Sugar Ray Jones \(created\)/.test(o.textContent));
  ok(!!opt,'He is in the dream-fight lists');
  const legend=E("dreamPool().find(x=>x.legend&&!isW(x.f.dIdx)).k");
  E(`dreamRun('${opt.value}','${legend}',false)`);ok(E('S.dream.fights')===1&&E('S.dream.wins')===0,"He can fight a Hall of Famer (a created fighter beating a legend does not count as yours)");
  E('openEditor()');d.querySelector('[data-cfdel="0"]').click();ok(E('S.customF.length')===0,'Dream-only fighters can be deleted');
  E('openGuide(false)');ok(/Create a fighter/.test(d.getElementById('set-body').textContent),'Guide section');
  d.getElementById('set-bg').classList.remove('on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E("S.fighters.some(f=>f.name==='Danny Bevan'&&f.custom)"),'Reload: your created fighter is still out there');
  const w0=E('S.week');for(let i=0;i<4;i++)await adv(d,E);ok(E('S.week')===w0+4,'Weeks run cleanly');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
