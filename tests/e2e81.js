// Realism: stoppages in line with real boxing, skill still counts, and every fighter matures at his own pace
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  const w=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.localStorage.setItem('shq_guide','1');}}).window;
  const d=w.document,E=x=>w.eval(x);
  const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
  await waitFor(()=>d.getElementById('su-go'),'setup');
  d.querySelector('[data-mode="boxer"]').click();d.querySelector('[data-bxstart="pro"]').click();d.getElementById('bx-name').value='Danny Vale';d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init');

  console.log('Stoppages (real boxing: men stopped 47%, 15% counted out; women 29%, 5%)');
  const r=JSON.parse(E(`(()=>{const T={m:{n:0,ko:0,tko:0},w:{n:0,ko:0,tko:0}};
    for(let i=0;i<5000;i++){const d=i%DIVS.length,R=S.rankings[d].filter(x=>!x.myFighter),f=R[Math.floor(Math.random()*R.length)];
      const near=R.filter(x=>x!==f&&Math.abs(x.rank-f.rank)<=8);const res=simulate(f,aiPickOpp(f,near.length?near:R.filter(x=>x!==f),false));
      const t=T[isW(d)?'w':'m'];t.n++;if(res.method==='KO')t.ko++;if(res.method==='TKO')t.tko++;}
    const p=t=>({stopped:100*(t.ko+t.tko)/t.n,ko:100*t.ko/t.n,tko:100*t.tko/t.n});return JSON.stringify({m:p(T.m),w:p(T.w)});})()`));
  const f=x=>`${Math.round(x.stopped)}% stopped, ${Math.round(x.ko)}% KO, ${Math.round(x.tko)}% TKO`;
  ok(r.m.stopped>39&&r.m.stopped<55&&r.m.ko>10&&r.m.ko<21&&r.m.tko>25&&r.m.tko<41,'Men: '+f(r.m));
  ok(r.w.stopped>22&&r.w.stopped<38&&r.w.ko>2.5&&r.w.ko<10&&r.w.stopped<r.m.stopped,'Women: '+f(r.w));
  const sp=E(`(()=>{const mk=v=>{const f=newF({dIdx:4});Object.assign(f,{power:70,speed:v,chin:70,rating:70,styleKey:'BOXER_P',sk:{},morale:70,starPower:0,stance:'O',trait:{id:'none',name:'',desc:'',cls:''}});return f;};
    let win=0;for(let i=0;i<4000;i++){const A=mk(82),r=simulate(A,mk(70));win+=r.draw?.5:r.winner===A?1:0;}return win/40;})()`);
  ok(sp>54,`Speed still wins fights: the quicker man takes ${Math.round(sp)}% of them`);

  console.log('Punch stats (real boxing: about 56 thrown a round, 45 for heavyweights, three in ten landing)');
  const pn=JSON.parse(E(`(()=>{const G={hw:[],lw:[],men:[]};let whole=true;
    for(let i=0;i<600;i++){const d=[0,8,4][i%3],R=S.rankings[d].filter(x=>!x.myFighter);const fs=createFight(R[i%40],R[(i%40)+1]);const sum=[0,0];
      while(!fs.winner&&fs.round<(fs.maxR||12)){const ev=fightRound(fs,planTactic(fs,'a'),planTactic(fs,'b'));
        ['a','b'].forEach((k,j)=>{let t=0,l=0;ev.exchanges.forEach(x=>{if(x.by===k){t+=x.thrown||0;l+=x.landed||0;}});sum[j]+=t;if(!fs.winner){const v=[t,l];G.men.push(v);if(d===0)G.hw.push(v);if(d===8)G.lw.push(v);}});}
      if(sum[0]!==fs.sides.a.punches.thrown||sum[1]!==fs.sides.b.punches.thrown)whole=false;}
    const s=a=>({t:a.reduce((n,x)=>n+x[0],0)/a.length,l:a.reduce((n,x)=>n+x[1],0)/a.length,lo:Math.min(...a.map(x=>x[0])),hi:Math.max(...a.map(x=>x[0]))});
    return JSON.stringify({hw:s(G.hw),lw:s(G.lw),men:s(G.men),whole});})()`));
  ok(pn.men.t>45&&pn.men.t<62&&pn.men.l/pn.men.t>.27&&pn.men.l/pn.men.t<.39,`A man throws ${Math.round(pn.men.t)} a round and lands ${Math.round(pn.men.l)}`);
  ok(pn.hw.t<pn.lw.t-5,`Heavyweights are less busy: ${Math.round(pn.hw.t)} against ${Math.round(pn.lw.t)} for lightweights`);
  ok(pn.men.lo<30&&pn.men.hi>80,`Rounds vary widely: from ${pn.men.lo} to ${pn.men.hi} thrown`);
  ok(pn.whole,'The live count and the final stats agree');

  console.log('Development');
  const peaks=JSON.parse(E(`JSON.stringify([0,4,9].map(d=>{const a=[];for(let i=0;i<300;i++)a.push(bodyClock(newF({dIdx:d})));return{lo:Math.min(...a),hi:Math.max(...a),avg:a.reduce((s,x)=>s+x,0)/a.length};}))`));
  ok(peaks.every(p=>p.hi-p.lo>=5)&&peaks[0].avg>peaks[1].avg&&peaks[1].avg>peaks[2].avg,`Peak ages differ, heavier men later: HW ${peaks[0].lo}-${peaks[0].hi}, strawweight ${peaks[2].lo}-${peaks[2].hi}`);
  E(`const me=meF();Object.assign(me,{age:20,peakAge:28,power:57,speed:57,chin:57,rating:57,pot:88,d0:null,trainPts:300})`);
  const train=()=>E(`(()=>{const me=meF();for(let i=0;i<200;i++)['power','speed','chin'].forEach(k=>spendTP(me,k));return me.rating;})()`);
  const at20=train();
  ok(at20>=60&&at20<=67,`A 20-year-old can't train to his ceiling yet (${at20} of 88)`);
  E(`showProfile(meF())`);
  ok(/as good as you can be at 20/i.test(d.getElementById('prof-camp').textContent)&&!!d.querySelector('#prof-camp [data-attr][disabled]'),'The profile says why, and that more is to come');
  d.getElementById('prof-bg').classList.remove('on');
  E(`meF().trainPts=0;for(let i=0;i<60;i++){meF().bookedOnCard=false;weeklyTrain();}`);
  ok(E('meF().trainPts')<=6,'Years of points are not stored up while he waits to mature');
  E(`meF().age=23;meF().trainPts=300`);const at23=train();E(`meF().age=27;meF().trainPts=300`);const at27=train();
  ok(at23>at20+6&&at23<at27&&at27>=87,`He grows into it: ${at20} at 20, ${at23} at 23, ${at27} at 27`);

  console.log(errors.length?'ERRORS:\n'+errors.slice(0,8).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('  ✗ FAIL '+e.message);console.log(errors.slice(0,8).join('\n'));process.exit(1);});
