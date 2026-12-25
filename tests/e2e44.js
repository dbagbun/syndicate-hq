const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push(e.message)});vc.on('error',(...a)=>errors.push(a.join(' ')));
  const dom=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    const calls={n:0};w.__calls=calls;
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='canvas'?{}:()=>{calls.n++},set:()=>true});w.confirm=()=>true;w.alert=()=>{};
    const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
    w.addEventListener('error',e=>errors.push('window.error: '+e.message));}});
  const w=dom.window,d=w.document,E=x=>w.eval(x);
  for(let i=0;i<300&&!(d.getElementById('su-go')||E('gameReady'));i++)await sleep(15);
  const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}for(let i=0;i<300&&!E('gameReady');i++)await sleep(15);
  console.log('Ring animation');
  E(`window.__r=makeRing(S.fighters[0],S.fighters[1]);__r.start();`);
  ok(!!E('__r.el.querySelector("canvas")'),'Ring canvas builds');
  ['{by:"a",type:"x",thrown:5,landed:3,act:"jab"}','{by:"b",type:"x",thrown:5,landed:4,act:"A big right hand!"}','{by:"a",type:"kd",act:"down"}','{by:"b",type:"cut",act:"cut"}','{by:"a",type:"stop",act:"stop"}'].forEach(x=>E(`__r.exch(${x},180)`));
  E('__r.bell(3);__r.rest();__r.finish("a",true);__r.finish("b",false);');
  await sleep(300);
  ok(w.__calls.n>50,'Draw loop is running ('+w.__calls.n+' canvas calls)');
  E('__r.stop()');
  // what the ring shows for each kind of event
  const run=async(x,ms=250)=>{E(`window.__r=makeRing(S.fighters[0],S.fighters[1]);__r.start();__r.exch(${x},250)`);await sleep(ms);const s=JSON.parse(E('JSON.stringify(__r.state())'));E('__r.stop()');return s;};
  let s=await run('{by:"a",type:"normal",thrown:1,landed:1,act:"A short uppercut."}',60);
  ok(s.a.punch==='upper','The punch in the commentary is the punch thrown ('+s.a.punch+')');
  s=await run('{by:"a",type:"kd",act:"DOWN GOES the man from a hook"}');
  ok(s.b.down&&!s.a.down&&s.ref==='count'&&/KNOCKDOWN/.test(s.msg),'A knockdown puts him on the canvas and the referee counts');
  s=await run('{by:"a",type:"kd",act:"✋ STANDING EIGHT COUNT!"}');
  ok(!s.b.down&&s.ref==='count','A standing count keeps him on his feet');
  s=await run('{by:"a",type:"stop",act:"🛑 The referee jumps in and WAVES IT OFF!"}');
  ok(s.b.down&&s.ref==='wave','A stoppage: the loser goes down and the referee waves it off');
  s=await run('{by:"a",type:"stop",act:"🛑 The ringside doctor is called in... he\'s waving it off."}');
  ok(!s.b.down&&!s.a.down&&s.ref==='wave','A doctor or corner stoppage: nobody is knocked down');
  // portraits: the same face every time, and drawing one changes nothing
  ok(E(`(()=>{const f=S.fighters[5];delete f.walkLb;const before=JSON.stringify(f),r=Math.random;let used=0;Math.random=()=>{used++;return r();};const x=genAvatar(f),y=genAvatar(f);Math.random=r;return x===y&&x.startsWith('<svg')&&!used&&JSON.stringify(f)===before;})()`),'A portrait is stable and drawing it changes nothing');
  ok(E(`new Set(S.fighters.slice(0,200).map(f=>genAvatar(f))).size`)>150,'Fighters look different from each other');
  s=await run('{by:"a",type:"cut",act:"cut"}',40);
  ok(s.b.bleed===1,'A cut shows on the right man');
  // live fight with the ring
  E(`document.querySelectorAll('.on[id$="-bg"]').forEach(x=>x.classList.remove('on'));window.F={fa:S.fighters.find(f=>f.dIdx===0),fb:S.fighters.filter(f=>f.dIdx===0)[1],isMine:false,purse:10000,loc:hometown(S.fighters[1]),fightWeek:S.week};startHUD(F.fa,F.fb,F,()=>{});`);
  await sleep(200);
  ok(!!d.getElementById('ring-wrap'),'Ring appears on the live fight screen');
  E(`localStorage.setItem('shq_ring','0')`);E(`startHUD(F.fa,F.fb,F,()=>{});`);await sleep(200);
  ok(!d.getElementById('ring-wrap'),'Ring switched off in settings: not shown');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
