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
  console.log('Save slots');
  // 1. fresh start goes straight to setup, saves to slot 1
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  ok(E('SAVE_SLOT')===0&&!!w.localStorage.getItem('shq_save_v3'),'Fresh start saves in slot 1 (original key)');
  E('S.cash=77000;saveGame()');
  const s1=w.localStorage.getItem('shq_save_v3');dom.window.close();
  // 2. reload with slot 1 full: menu shows 3 slots, slot 2 empty
  dom=makeDom(html,{shq_save_v3:s1});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  ok(d.querySelectorAll('[data-slot]').length===3,'Three slot cards shown');
  ok(d.querySelector('[data-slot="1"]').classList.contains('empty'),'Slot 2 shows empty');
  // 3. pick empty slot 2 -> offers new career only
  d.querySelector('[data-slot="1"]').click();await sleep(30);
  ok(E('SAVE_SLOT')===1&&d.getElementById('btn-continue').style.display==='none','Selecting empty slot hides Continue');
  d.getElementById('btn-newgame').click();await sleep(30);
  ok(!!d.getElementById('su-back'),'Setup has a back-to-slots button');
  d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),8000,'init2');
  E('S.cash=11111;saveGame()');
  ok(!!w.localStorage.getItem('shq_save_v3_s2')&&w.localStorage.getItem('shq_save_v3')===s1,'Slot 2 written; slot 1 untouched');
  ok(w.localStorage.getItem('shq_slot')==='1','Active slot remembered');
  const s2=w.localStorage.getItem('shq_save_v3_s2');dom.window.close();
  // 4. reload: remembered slot 2 loads with its own cash
  dom=makeDom(html,{shq_save_v3:s1,shq_save_v3_s2:s2,shq_slot:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu2');
  ok(/Slot 2|SLOT 2/i.test(d.querySelector('.slot-c.on').textContent),'Slot 2 is highlighted on reload');
  d.getElementById('btn-continue').click();
  await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.cash')===11111,'Continue loads slot 2 ($11,111)');
  dom.window.close();
  // 5. switch to slot 1 and continue
  dom=makeDom(html,{shq_save_v3:s1,shq_save_v3_s2:s2,shq_slot:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu3');
  d.querySelector('[data-slot="0"]').click();await sleep(30);
  d.getElementById('btn-continue').click();
  await waitFor(()=>E('gameReady'),8000,'cont1');
  ok(E('S.cash')===77000,'Switching to slot 1 loads $77,000');
  E('saveGame()');ok(w.localStorage.getItem('shq_save_v3_s2')===s2,'Saving slot 1 leaves slot 2 alone');
  dom.window.close();
  // 6. clear slot
  dom=makeDom(html,{shq_save_v3:s1,shq_save_v3_s2:s2,shq_slot:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'menu4');
  d.getElementById('slot-del').click();await sleep(30);
  ok(!w.localStorage.getItem('shq_save_v3_s2')&&!!w.localStorage.getItem('shq_save_v3'),'Clear slot removes only that slot');
  dom.window.close();
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
