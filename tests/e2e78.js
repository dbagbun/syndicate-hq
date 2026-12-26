// Phone app: install tags, Settings entry, manifest, icons and the offline worker
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(url){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
async function start(url){
  const dom=makeDom(url),w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){const r=d.querySelector('[data-roster="classic"]');if(r)r.click();g.click();}return E("typeof gameReady!=='undefined'&&gameReady");},10000,'init');
  await sleep(50);d.querySelectorAll('.on[id$="-bg"],#celeb').forEach(e=>e.classList.remove('on'));
  return {w,d,E};
}

// run sw.js against a pretend network and cache
function makeWorker(){
  const on={},stores={},net={down:false,status:200,body:'v1',asked:[]};
  const res=(body,status=200)=>({body,status,ok:status<300,redirected:false,type:'basic',clone(){return res(body,status);}});
  const abs=u=>new URL(typeof u==='string'?u:u.url,'https://me.github.io/syndicate-hq/').href;
  const fetch=async u=>{net.asked.push(abs(u));if(net.down)throw new Error('offline');return res(net.body,net.status);};
  const caches={
    keys:async()=>Object.keys(stores),
    delete:async k=>delete stores[k],
    open:async k=>{const m=stores[k]=stores[k]||new Map();return {
      addAll:async list=>{for(const u of list)m.set(abs(u),await fetch(u));},
      put:async(u,r)=>{m.set(abs(u),r);},
      match:async(u,o)=>{let key=abs(u);if(o&&o.ignoreSearch)key=key.split('?')[0];const r=m.get(key);return r&&r.clone();}};}
  };
  const self={location:new URL('https://me.github.io/syndicate-hq/sw.js'),addEventListener:(n,f)=>on[n]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self,caches,fetch,URL,Promise,setTimeout:(f)=>setTimeout(f,20)});
  const life=async n=>{let p;on[n]({waitUntil:x=>p=x});await p;};
  const get=async(url,method='GET')=>{let answer=null;const waits=[];
    on.fetch({request:{url:abs(url),method},respondWith:p=>answer=p,waitUntil:p=>waits.push(p)});
    if(!answer)return null;const r=await answer;await Promise.all(waits);return r;};
  return {net,stores,life,get};
}

(async()=>{
  console.log('Opened as a file');
  let g=await start('file:///home/me/syndicate-hq.html');
  ok(!g.d.querySelector('link[rel="manifest"]'),'No install tags');
  g.E('openSettings()');
  ok(!/ON YOUR PHONE/.test(g.d.getElementById('set-body').textContent),'No phone entry in Settings');
  ok(!g.d.getElementById('week-d')&&!!g.d.querySelector('.sg-wide #wages-d'),'The top bar has dates, not a week counter; phones hide Wages');

  console.log('On the website');
  g=await start('https://me.github.io/syndicate-hq/syndicate-hq.html');
  ok(g.d.querySelector('link[rel="manifest"]').getAttribute('href')==='manifest.webmanifest'&&!!g.d.querySelector('link[rel="apple-touch-icon"]'),'Manifest and icon tags added');
  g.E('openSettings()');
  const body=()=>g.d.getElementById('set-body').textContent;
  ok(/ON YOUR PHONE/.test(body())&&/Add to Home screen/.test(body()),'Settings says how to install');
  g.w.eval(`appPrompt={prompt(){window.prompted=true;},userChoice:Promise.resolve({outcome:'accepted'})};openSettings()`);
  g.d.getElementById('st-install').click();await sleep(20);
  ok(g.E('window.prompted===true&&appPrompt===null')&&!g.d.getElementById('st-install'),'Where the browser offers it, a button installs');
  g.E(`Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',configurable:true});openSettings()`);
  ok(/Add to Home Screen/.test(body())&&/keeps its own saves/.test(body()),'iPhone gets the Share steps and the warning about saves');
  g.E(`Object.defineProperty(navigator,'standalone',{value:true,configurable:true});openSettings()`);
  ok(/Running as an app/.test(body()),'Says so once installed');

  console.log('Manifest and files');
  const man=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
  const size=f=>{const b=fs.readFileSync(path.join(root,f));return b.readUInt32BE(16)+'x'+b.readUInt32BE(20);};
  ok(man.display==='standalone'&&man.start_url==='syndicate-hq.html'&&man.icons.length===3&&man.icons.every(i=>size(i.src)===i.sizes),'Manifest is complete and its icons are the sizes it says');
  const shell=JSON.parse(fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/const SHELL=(\[.*?\]);/)[1].replace(/'/g,'"'));
  ok(size('icons/apple-touch-icon.png')==='180x180'&&shell.every(f=>f==='./'||fs.existsSync(path.join(root,f))),'Every file the worker saves exists');

  console.log('Offline worker');
  const s=makeWorker();s.stores['shq-v0']=new Map();s.stores['other-site']=new Map();
  await s.life('install');await s.life('activate');
  ok(Object.keys(s.stores).sort().join()==='other-site,shq-v1','Clears its own old cache and nobody else\'s');
  s.net.body='v2';
  ok((await s.get('syndicate-hq.html')).body==='v2','Online: the published version wins over the saved one');
  s.net.down=true;
  ok((await s.get('syndicate-hq.html')).body==='v2'&&(await s.get('syndicate-hq.html?x=1')).body==='v2','Offline: the last version seen is served');
  s.net.down=false;s.net.status=503;s.net.body='broken';
  ok((await s.get('syndicate-hq.html')).body==='v2','Host error: the saved copy is served');
  s.net.status=200;
  ok(await s.get('https://me.github.io/other-project/page.html')===null&&await s.get('https://api.example.com/x')===null&&await s.get('syndicate-hq.html','POST')===null,'Leaves everything else alone');

  console.log(errors.length?'ERRORS:\n'+errors.slice(0,8).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('  ✗ FAIL '+e.message);console.log(errors.slice(0,8).join('\n'));process.exit(1);});
