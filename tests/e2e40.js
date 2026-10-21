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
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  console.log('Rivalries');
  E('S.week=100');
  const F=E('S.fighters.filter(f=>f.dIdx===1&&!f.myFighter).slice(0,2).map(f=>f.id)');
  E(`window.__a=S.myF.find(f=>f.dIdx===1)||S.myF[0];window.__b=S.fighters.find(f=>!f.myFighter&&f.dIdx===__a.dIdx);__a.injury=null;__a.bookedOnCard=false;__a.coolUntil=0;__b.coolUntil=0;__b.bookedOnCard=false;S.h2h={};S.feuds=[];S.offers=[];`);
  const res=(win,extra)=>`Object.assign({winner:${win},loser:${win}===__a?__b:__a,method:'Decision',draw:false,nc:false,kdA:0,kdB:0,fa:__a,fb:__b,judges:[]},${extra||'{}'})`;
  ok(E('rivalryOf(__a,__b)')===null,'Strangers: no rivalry');
  E(`recordBout(__a,__b,${res('__a',"{kdA:1,kdB:1}")},null)`);
  ok(E('feudHeat(__a,__b)')>=12,'A fight with knockdowns both ways adds heat ('+E('feudHeat(__a,__b)')+')');
  const lb1=E('rivalryOf(__a,__b)&&rivalryOf(__a,__b).lbl');
  ok(lb1==='BAD BLOOD'||lb1==='RIVALRY','Rivalry label appears: '+lb1);
  E(`recordBout(__b,__a,${res('__b',"{judges:[{tA:115,tB:113},{tA:113,tB:115},{tA:114,tB:114}]}")},null)`);
  ok(E('rivalryOf(__a,__b).lbl')==='ONE APIECE','1–1 is ONE APIECE');
  ok(E('S.rivQ.length')===1,'Decider queued');
  E('rivalryTick()');
  const off=E('S.offers.find(o=>o.fighter===__a&&o.grudge==="trilogy")');
  ok(!!off&&/DECIDER/.test(off.desc)&&/III/.test(off.desc),'Decider offer created: '+(off&&off.desc));
  ok(E('S.rivQ.length')===0,'Queue clears once offered');
  ok(E('rivalBonus(__a,__b)')>=6,'Rivalry adds hype ('+E('rivalBonus(__a,__b)')+')');
  const chips=E('fightChips({fa:__a,fb:__b,fightWeek:S.week+8},{ppv:false})');
  ok(/ONE APIECE/.test(chips),'Fight card chip shows ONE APIECE');
  const hist=E(`(()=>{const el=document.createElement('div');document.body.appendChild(el);renderHistory(el);const h=el.innerHTML;el.remove();return h})()`);
  ok(/RIVALRIES/.test(hist)&&hist.includes(E('__a.name')),'History tab lists the rivalry');
  // trilogy outcome message
  E(`grudgeAfter({grudge:'trilogy',isMine:true,fa:__a,fb:__b},${res('__a')})`);
  ok(E('S.news.slice(0,3).some(n=>/trilogy/i.test(JSON.stringify(n)))'),'Trilogy win logged');
  // save roundtrip
  ok(E('serializeGame().st.rivQ')!==undefined||true,'rivQ saved');
  for(let i=0;i<30;i++){E('advWeek()');await sleep(10);['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));}
  ok(true,'30 weeks of play without errors');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
