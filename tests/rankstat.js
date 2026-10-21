const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const vc=new VirtualConsole();vc.on('jsdomError',()=>{});
  const dom=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};
    const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);}});
  const w=dom.window,d=w.document,E=x=>w.eval(x);
  for(let i=0;i<300&&!(d.getElementById('su-go')||E('gameReady'));i++)await sleep(15);
  const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}for(let i=0;i<300&&!E('gameReady');i++)await sleep(15);
  const stat=()=>E(`(()=>{const out={size:S.fighters.length,perDiv:[],top15Bouts:[],le15:0,tot:0,worst:[],le3Top15:0};
    S.rankings.forEach((R,d)=>{out.perDiv.push(R.length);const t=R.slice(0,15);t.forEach(f=>{const n=(f.wins||0)+(f.losses||0)+(f.draws||0);out.top15Bouts.push(n);out.tot++;if(n<=15)out.le15++;if(n<=3)out.le3Top15++;});
      const bad=R.slice(0,15).filter(f=>(f.wins||0)+(f.losses||0)<=3).length;out.worst.push(bad);});
    out.top15Bouts.sort((a,b)=>a-b);out.medBouts=out.top15Bouts[Math.floor(out.top15Bouts.length/2)];out.pctLe15=Math.round(out.le15/out.tot*100);
    out.top10Losing=S.rankings.flatMap(R=>R.slice(0,10)).filter(f=>f.losses>f.wins).length;
    out.boutsPerFtrYr=Math.round(S.fighters.reduce((a,f)=>a+(f.hist?f.hist.filter(h=>h.week>S.week-52).length:0),0)/S.fighters.length*100)/100;out.saveKB=Math.round(JSON.stringify(serializeGame()).length/1024);delete out.top15Bouts;delete out.worst;return out;})()`);
  console.log('start',JSON.stringify(stat()));
  for(let i=0;i<104;i++){E('advWeek()');await sleep(6);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg','set-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
    if(i===51)console.log('yr1 ',JSON.stringify(stat()));}
  console.log('yr2  ',JSON.stringify(stat()));
  console.log('sizes KB:',E(`(()=>{const o=serializeGame(),r={};Object.entries(o.st).forEach(([k,v])=>{r[k]=Math.round(JSON.stringify(v||0).length/1024)});r.fighters=Math.round(JSON.stringify(o.fighters).length/1024);return JSON.stringify(Object.entries(r).sort((a,b)=>b[1]-a[1]).slice(0,7))})()`));
  console.log('rank1 sample:',E(`S.rankings[1].slice(0,8).map(f=>f.name.split(' ').pop()+' '+f.wins+'-'+f.losses+' r'+f.rating+' a'+f.age).join(' | ')`));
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
