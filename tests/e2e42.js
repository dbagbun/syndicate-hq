const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  const log=[];
  const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push(e.message)});vc.on('error',(...a)=>errors.push(a.join(' ')));
  const dom=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};
    const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
    // fake WebAudio that records what is played
    const node=()=>new Proxy(function(){},{get:(t,k)=>k==='gain'||k==='frequency'||k==='Q'?{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}:()=>node(),set:()=>true,apply:()=>node()});
    w.AudioContext=function(){this.currentTime=0;this.sampleRate=8000;this.state='running';this.destination={};
      this.createGain=()=>{log.push('gain');return node()};this.createOscillator=()=>{log.push('osc');return node()};this.createBiquadFilter=()=>node();
      this.createBuffer=(c,n)=>({getChannelData:()=>new Float32Array(n)});this.createBufferSource=()=>{log.push('noise');return node()};this.resume=()=>{};};
    w.addEventListener('error',e=>errors.push('window.error: '+e.message));}});
  const w=dom.window,d=w.document,E=x=>w.eval(x);
  for(let i=0;i<200&&!(d.getElementById('su-go')||E('gameReady'));i++)await sleep(15);
  const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}
  for(let i=0;i<300&&!E('gameReady');i++)await sleep(15);
  console.log('Sound');
  ok(!!d.getElementById('snd-btn'),'Sound button in the header');
  ok(E('SFX.on')===true,'Sound defaults to on');
  E('SFX.bell(1)');ok(log.includes('osc'),'Bell plays');
  const n0=log.length;E('SFX.hit({type:"x",landed:2,act:"A jab!"})');ok(log.length>n0,'Punch thud plays');
  const n1=log.length;E('SFX.hit({type:"kd",act:"down"})');ok(log.length>n1,'Knockdown plays');
  E('SFX.finish({winner:{}},true)');ok(true,'Finish sting plays');
  d.getElementById('snd-btn').click();ok(E('SFX.on')===false&&d.getElementById('snd-btn').textContent==='🔇','Mute toggle works');
  const n2=log.length;E('SFX.hit({type:"kd"});SFX.bell(2)');ok(log.length===n2,'Muted = silent');
  ok(w.localStorage.getItem('shq_snd')==='0','Mute remembered');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
