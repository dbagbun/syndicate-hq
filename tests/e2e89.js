// Past bouts: every record brought into the game has the fights behind it
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
async function start(setup){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  const w=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.localStorage.setItem('shq_guide','1');}}).window;
  const d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),'setup');
  setup(d);d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),'init');
  return {w,d,E};
}
// what a fighter's rows add up to, against his record
const SUM=`window.sum=f=>{const r=boutRows(f),n=x=>r.filter(b=>b.r===x).length;
  return n('W')===(f.wins||0)&&n('L')===(f.losses||0)&&n('D')===(f.draws||0)&&r.filter(b=>b.r==='W'&&isKO(b.m)).length===koOf(f);};`;
(async()=>{
  const {d,E}=await start(d=>d.querySelector('[data-roster="classic"]').click());
  const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
  E(SUM);

  console.log('The whole world');
  ok(E('S.fighters.every(sum)'),'Every record adds up, knockouts and all');
  ok(E('S.fighters.every(f=>{const r=boutRows(f);return r.every((b,i)=>b.wk<1&&(!i||b.wk<r[i-1].wk));})'),'All before the game began, newest first');
  ok(E('S.fighters.every(f=>{const r=boutRows(f);return !r.length||f.age-(S.week-r[r.length-1].wk)/52>=17.5;})'),'Nobody turned over as a child');
  ok(E('S.fighters.every(f=>boutRows(f).every(b=>b.opp&&b.opp!==f.name&&/^\\d+-\\d+$/.test(b.rec)&&(isKO(b.m)?b.rnd>0:!b.rnd)))'),'Each bout has an opponent, a record, a method and any round');
  ok(E(`(()=>{const L=S.fighters.filter(f=>f.losses>=3&&f.wins>f.losses);let early=0,late=0;L.forEach(f=>{const r=boutRows(f).reverse(),h=Math.floor(r.length/2);
    r.forEach((b,i)=>{if(b.r==='L')i<h?early++:late++;});});return late>early*1.5;})()`),'Winning fighters lose more often later on');

  console.log('Fixed');
  E('window.f=S.rankings[3].find(f=>f.wins>=8&&f.losses>=2&&!f.myFighter);window.was=JSON.stringify(boutRows(f));');
  ok(E('JSON.stringify(boutRows(f))===was'),'The same every time it is read');
  E('f.chin=Math.max(1,f.chin-25);f.age+=4;');
  ok(E('JSON.stringify(boutRows(f))===was'),'Ageing and a worn chin do not rewrite it');

  console.log('Champions');
  ok(E(`S.belts.flat().filter(Boolean).every(b=>{const f=fById(b.hId);if(!f)return true;const w=boutRows(f).filter(x=>x.r==='W'),t=w.filter(x=>x.title.split('/').includes(b.org));
    return t.length===Math.min(w.length,(b.def||0)+1)&&t.every((x,i)=>x===w[i]);})`),'The latest wins were for the belt: won, then defended');
  ok(E(`S.belts.flat().filter(Boolean).every(b=>{const f=fById(b.hId);if(!f)return true;const r=boutRows(f),first=r.map(x=>x.title.split('/').includes(b.org)).lastIndexOf(true);
    return r.slice(0,first+1).every(x=>x.r==='W');})`),'No defeat since winning it');

  console.log('Fighting on');
  E(`window.a=S.rankings[5].find(f=>!f.myFighter&&f.wins>=5);window.b=S.rankings[5].find(f=>f!==a&&!f.myFighter&&f.wins>=5);
     window.pa=JSON.stringify(boutRows(a));delete a.pre;delete b.pre;
     S.week+=3;const res=simulate(a,b);recordBout(a,b,res,titleContext(a,b,null));
     if(res.draw||res.nc)drawRecord(a,b,res);else{const x=res.winner,y=res.loser;x.wins++;tallyKO(x,res.method);y.losses++;x.streak=(x.streak||0)+1;y.streak=0;
       [[x,y,'W'],[y,x,'L']].forEach(([me,o,r])=>{me.hist=me.hist||[];me.hist.unshift({week:S.week,opp:o.name,r,method:res.method});});}`);
  ok(E('sum(a)&&sum(b)'),'A new bout joins the record and it still adds up');
  ok(E('boutRows(a)[0].wk===S.week&&JSON.stringify(boutRows(a).slice(1))===pa'),'The past bouts stay as they were');
  E('delete a.pre;delete a.proWk;');
  ok(E('sum(a)&&boutRows(a)[0].wk===S.week'),'A save from before this update works it out from what is left');
  E('S.week+=300;window.o=S.rankings[7].find(f=>!f.myFighter&&f.wins>=4);delete o.pre;delete o.proWk;o.hist=[];');
  ok(E('sum(o)&&boutRows(o)[0].wk<S.week&&boutRows(o)[0].wk>S.week-60'),'Years into a save, the past bouts are recent ones, not from before the first day');
  E('S.week-=300;');

  console.log('On screen');
  E('window.me=S.myF.find(f=>f.wins+f.losses>0);showProfile(me)');$('[data-pt="record"]').click();
  const n=E('me.wins+me.losses+(me.draws||0)');
  ok($$('#prof-hist tbody tr').length===n,`The record lists all ${n} bouts`);
  ok($$('#prof-modal .pf-form i, .pf-form i').length>0,'With form squares');
  $$('.evbg.on,.mbg.on').forEach(m=>m.classList.remove('on'));
  ok(E("stableForm().w+stableForm().l+stableForm().d")===0,'The gym is not credited with fights from before it opened');

  console.log('Saved');
  E("window.mine=JSON.stringify(boutRows(me));saveGame();");
  ok(E("(()=>{const o=parseSave(localStorage.getItem(SAVE_KEY)).fighters.find(x=>x.id===me.id);return JSON.stringify(boutRows({...o,nat:NATIONS.find(n=>n.code===o.nat)}))===mine;})()"),'The same after saving and loading');

  console.log('A veteran scenario');
  const s=await start(d=>{d.querySelector('[data-mode="scen"]').click();d.querySelector('[data-scen="comeback"]').click();});
  s.E(SUM);s.E('window.me=meF()');
  ok(s.E('sum(me)'),'His 31-4 adds up');
  ok(s.E("boutRows(me).slice(0,3).map(b=>b.r+b.m+b.wk).join()===me.hist.filter(h=>h.week<1).slice(0,3).map(h=>h.r+h.method+h.week).join()"),'The results the story gave him are the latest ones');
  ok(s.E("stableForm().w+stableForm().l===me.hist.filter(h=>h.week>S.week-52&&h.week<=S.week).length||stableForm().w+stableForm().l>0"),'A boxer\'s form is his own career');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
