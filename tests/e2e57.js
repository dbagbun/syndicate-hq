// Save compression: LZ-packed saves, round trips, old plain-JSON saves still load, slots and export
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
  let dom=makeDom(html,{shq_guide:'1'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('su-go'),8000,'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');

  console.log('The compressor');
  const cases=['','x','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','abcabcabcabcabcabcabc','José Núñez 🥊 “quoted” — Łódź 漢字 ß',JSON.stringify({a:[1,2,3],s:'z'.repeat(3000),u:'é'.repeat(70)})];
  ok(cases.every(c=>w.lzUnpack(w.lzPack(c))===c),'Round trips: empty, repeats, accents, emoji, long runs');
  let r='';for(let i=0;i<120000;i++)r+=String.fromCharCode(32+(i*7919%600));
  const z=w.lzPack(r);ok(w.lzUnpack(z)===r,'Round trip: 120,000 characters of mixed text');
  ok(![...z].some(c=>{const k=c.charCodeAt(0);return k>=0xD800&&k<=0xDFFF;}),'Packed text never contains lone surrogates');

  console.log('Saving');
  E('saveGame()');const raw=w.localStorage.getItem('shq_save_v3'),json=E('JSON.stringify(serializeGame())');
  ok(raw.startsWith('LZ1:'),'Saves are stored compressed');
  ok(raw.length*5<json.length,`About ${Math.round(json.length/raw.length)}× smaller (${Math.round(json.length/1024)} KB → ${Math.round(raw.length/1024)} KB)`);
  ok(E('readSave()&&readSave().st.week')===E('S.week')&&E('readSlot(0).fighters.length')===E('S.fighters.length'),'readSave and the slot list read it back');
  ok(JSON.parse(E('saveText(localStorage.getItem("shq_save_v3"))')).v===3,'Export writes plain JSON');
  for(let i=0;i<3;i++)await (async()=>{E('advWeek()');await sleep(20);['ev-bg','wsum-bg','review-bg','press-bg','celeb'].forEach(id=>d.getElementById(id)?.classList.remove('on'));})();
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3'),wk=E('S.week'),cash=E('S.cash'),ids=E('S.myF.map(f=>f.id).join()');
  dom.window.close();

  console.log('Loading');
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  ok(/\d{4} ·/.test(d.getElementById('splash-slots').textContent),'Start menu reads the compressed slot');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('S.week')===wk&&E('S.cash')===cash&&E('S.myF.map(f=>f.id).join()')===ids,'Continue: week, cash and roster restored');
  const plain=E('JSON.stringify(serializeGame())');dom.window.close();
  dom=makeDom(html,{shq_save_v3:plain,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu2');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont2');
  ok(E('S.week')===wk&&E('S.myF.map(f=>f.id).join()')===ids,'An old plain-JSON save still loads');
  E('saveGame()');ok(w.localStorage.getItem('shq_save_v3').startsWith('LZ1:'),'…and is compressed the next time it saves');
  w.localStorage.setItem('shq_save_v3','LZ1:99:garbage');ok(E('readSave()')===null,'A corrupt save is rejected, not crashed on');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
