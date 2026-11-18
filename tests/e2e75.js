// Backup and transfer: save codes, backup files, restoring with a preview, pasting a code into a start-menu slot, the yearly reminder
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
  d.querySelector('[data-roster="classic"]').click();
  const y=d.getElementById('su-year');y.value='1995';y.dispatchEvent(new w.Event('input'));
  d.getElementById('su-go').click();await waitFor(()=>E('gameReady'),10000,'start');
  for(let i=0;i<3;i++)await adv(d,E);
  E("S.career.gym='Bevan Boxing';S.cash=123456");
  const sig=()=>E('JSON.stringify([S.week,S.cash,S.career.gym,S.myF.map(f=>f.name+f.wins),S.cal.y0])');const SIG=sig();

  console.log('Save codes');
  const code=E('bkCode()');
  ok(code.startsWith('SHQ1:')&&/^[A-Za-z0-9+\/=.:]+$/.test(code),`A save code of plain letters and numbers (${Math.round(code.length/1024)} KB)`);
  const R=JSON.parse(E(`JSON.stringify((()=>{const R=bkRead(${JSON.stringify(code)});return R?{week:R.d.st.week,cash:R.d.st.cash,gym:R.d.st.career.gym,n:R.d.myF.length,desc:bkDescribe(R.d)}:null;})())`));
  ok(R&&R.week===E('S.week')&&R.cash===123456&&R.gym==='Bevan Boxing','It reads back to the same career');
  ok(/^Bevan Boxing \(Stable\) — Sat \d+ Jan 1995, \$123,456, 3 fighters$/.test(R.desc),'Preview: '+R.desc);
  ok(E(`!!bkRead(${JSON.stringify(code.replace(/\s/g,'').replace(/(.{60})/g,'$1\n'))})`),'Line breaks added by a messaging app don\'t matter');
  ok(!E("bkRead('SHQ1:not-a-save')")&&!E("bkRead('hello')")&&!E("bkRead('{\"v\":2}')"),'Rubbish is rejected');
  const plain=E('JSON.stringify(serializeGame())');ok(!!E(`bkRead(${JSON.stringify(plain)})`),'A plain backup file is read too');

  console.log('The screen');
  E('openSettings()');ok(/BACKUP & TRANSFER/.test(d.getElementById('set-body').textContent)&&/Never backed up/.test(d.getElementById('set-body').textContent),'Settings: Backup & transfer, never backed up');
  d.getElementById('st-bk').click();ok(/BACKUP & TRANSFER/.test(d.getElementById('set-title').textContent),'Opens the backup screen');
  E('window.__dl=0;URL.createObjectURL=()=>{window.__dl++;return "blob:x";}');d.getElementById('bk-dl').click();
  ok(E('__dl')===1&&E('S.lastBackup')===E('S.week')&&/Backup downloaded/.test(d.querySelector('.dr-res').textContent),'Download a backup file: it remembers when');
  d.getElementById('bk-code').click();ok(d.getElementById('bk-out').value.startsWith('SHQ1:'),'Copy save code: the code appears, ready to copy');

  console.log('Restore');
  E("S.cash=1;S.career.gym='Something Else';saveGame()");
  const ta=d.getElementById('bk-in');ta.value=code;ta.dispatchEvent(new w.Event('input'));
  ok(/Found: Bevan Boxing/.test(d.getElementById('bk-prev').textContent),'Paste a code: a preview of what is in it');
  E('window.__rl=0;location.reload=()=>{window.__rl++;}');
  let msg='';E('window.confirm=m=>{window.__cm=m;return true;}');d.getElementById('bk-paste').click();
  ok(/Restore Bevan Boxing.*replaces the career in slot 1/s.test(E('__cm'))&&/Bevan Boxing/.test(E("saveText(localStorage.getItem('shq_save_v3'))")),'Asked to confirm, then the career is written back to the slot');
  const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  ok(/Bevan Boxing/.test(d.getElementById('splash-slots').textContent)&&/1995/.test(d.getElementById('splash-slots').textContent),'The start menu shows the restored career, with its date');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(sig()===SIG,'Restored exactly: same week, money, gym, fighters and calendar');

  console.log('Moving to another device');
  dom.window.close();dom=makeDom(html,{shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup2');
  ok(!!d.getElementById('su-restore'),'A fresh device opens on the new-career screen, which offers to paste a save code');
  d.getElementById('su-restore').click();const rt=d.querySelector('#su-restorebox textarea');rt.value=code;rt.dispatchEvent(new w.Event('input'));
  ok(/Found: Bevan Boxing/.test(d.getElementById('su-restoreprev').textContent),'With a preview');
  d.getElementById('su-restorego').click();await sleep(50);
  ok(/Bevan Boxing/.test(d.getElementById('splash-slots').textContent),'Loaded into slot 1, and the save slots appear');
  d.querySelector('[data-slot="1"]').click();await sleep(30);d.getElementById('slot-paste').click();d.querySelector('#slot-pastebox textarea').value=code;d.getElementById('slot-pastego').click();await sleep(50);
  ok((d.getElementById('splash-slots').textContent.match(/Bevan Boxing/g)||[]).length===2,'The start menu can paste a code into another slot too');
  d.querySelector('[data-slot="0"]').click();await sleep(30);
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont2');
  ok(E('S.career.gym')==='Bevan Boxing'&&E('S.cash')===123456&&E('S.cal.y0')===1995,'And carry on where you left off');

  console.log('The reminder');
  E('S.week=60;S.lastBackup=undefined');ok(E("buildInbox().some(i=>/BACK UP YOUR CAREER/.test(i.title))"),'A year in with no backup: a reminder in the inbox');
  E("buildInbox().find(i=>/BACK UP YOUR CAREER/.test(i.title)).btns[1].fn()");ok(!E("buildInbox().some(i=>/BACK UP YOUR CAREER/.test(i.title))"),'"Not now" puts it off for six months');
  E('S.lastBackup=S.week-10');ok(!E("buildInbox().some(i=>/BACK UP YOUR CAREER/.test(i.title))"),'No reminder after a recent backup');
  E('openGuide(false)');ok(/Backup & transfer/.test(d.getElementById('set-body').textContent),'Guide section');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
