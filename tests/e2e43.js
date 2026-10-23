const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
async function boot(store){
  const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push(e.message)});vc.on('error',(...a)=>errors.push(a.join(' ')));
  const dom=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};
    const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
    w.addEventListener('error',e=>errors.push('window.error: '+e.message));Object.entries(store||{}).forEach(([k,v])=>w.localStorage.setItem(k,v));}});
  const w=dom.window,d=w.document,E=x=>w.eval(x);
  for(let i=0;i<300&&!(d.getElementById('su-go')||E('gameReady'));i++)await sleep(15);
  const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}
  for(let i=0;i<300&&!E('gameReady');i++)await sleep(15);
  return{dom,w,d,E};
}
(async()=>{
  console.log('Settings and guide');
  let {dom,w,d,E}=await boot();
  await sleep(200);
  ok(d.getElementById('set-bg').classList.contains('on')&&/WELCOME/.test(d.getElementById('set-title').textContent),'First career opens a welcome for the mode');
  d.getElementById('ob-guide').click();
  ok(/HOW TO PLAY/.test(d.getElementById('set-title').textContent),'…which leads to the full how-to-play guide');
  d.getElementById('gd-ok').click();
  ok(!d.getElementById('set-bg').classList.contains('on')&&w.localStorage.getItem('shq_guide')==='1','Guide dismissed and remembered');
  d.getElementById('set-btn').click();
  ok(/SETTINGS/.test(d.getElementById('set-title').textContent),'⚙ opens settings');
  d.querySelector('[data-sspd="160"]').click();
  ok(E('hudSpd')===160&&w.localStorage.getItem('shq_spd')==='160','Fight speed set to Fast and saved');
  ok(d.querySelector('.spd-btn[data-spd="160"]').classList.contains('on'),'Fight HUD speed button follows');
  d.querySelector('[data-sfs="1"]').click();
  ok(w.localStorage.getItem('shq_fs')==='1','Text size changed from settings');
  const v=d.getElementById('st-vol');v.value=20;v.dispatchEvent(new w.Event('input'));
  ok(Math.abs(E('SFX.vol')-.2)<.001&&w.localStorage.getItem('shq_vol')==='0.2','Volume slider works and is saved');
  d.getElementById('st-snd').click();ok(E('SFX.on')===false,'Sound toggle in settings');
  d.getElementById('st-guide').click();ok(/HOW TO PLAY/.test(d.getElementById('set-title').textContent),'Guide reachable from settings');
  d.getElementById('gd-ok').click();d.getElementById('st-close').click();ok(!d.getElementById('set-bg').classList.contains('on'),'Closes cleanly');
  const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  ({dom,w,d,E}=await boot({shq_save_v3:sv,shq_spd:'160',shq_guide:'1',shq_snd:'0',shq_vol:'0.3'}));
  await sleep(100);
  ok(E('hudSpd')===160&&E('SFX.on')===false&&Math.abs(E('SFX.vol')-.3)<.001,'Preferences restored on reload');
  ok(!d.getElementById('set-bg').classList.contains('on'),'Guide not shown again');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
