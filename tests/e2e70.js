// Ratings card and control of the round: derived ratings, engine multipliers, round control, running on empty, profile and stats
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
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E('gameReady'),10000,'start');
  E(`window.mk=(o)=>Object.assign({id:9e6+Math.floor(Math.random()*1e5),name:'Test Man',nat:NATIONS[0],power:70,speed:70,chin:70,rating:70,styleKey:'BOXER_P',age:27,wins:15,losses:2,morale:65,dIdx:4,stance:'O',wear:0,scars:{},sk:{}},o)`);

  console.log('The ratings card');
  const R=k=>JSON.parse(E(`JSON.stringify(tbRatings(mk(${k})))`));
  const ob=R("{styleKey:'OUTBOXER'}"),sl=R("{styleKey:'SLUGGER'}"),sw=R("{styleKey:'SWARMER'}");
  ok(ob.CF>sl.CF&&ob.DF>sl.DF,`An out-boxer controls and defends better than a slugger (CF ${ob.CF} vs ${sl.CF}, DF ${ob.DF} vs ${sl.DF})`);
  ok(sl.HP>ob.HP&&sw.AG>ob.AG,`The slugger hits harder, the swarmer is more aggressive (HP ${sl.HP} vs ${ob.HP}, AG ${sw.AG} vs ${ob.AG})`);
  ok(ob.EN>sl.EN,`Out-boxers last longer than sluggers (EN ${ob.EN} vs ${sl.EN})`);
  const young=R('{}'),old=R("{age:36,wear:60,scars:{conc:2,cut:3}}");
  ok(old.KR<young.KR&&old.CT<young.CT&&old.KD===young.KD,`Age, wear and old concussions cost recovery (KR ${young.KR}→${old.KR}); scar tissue costs cut resistance (CT ${young.CT}→${old.CT}); the chin itself stays`);
  ok(Object.values(young).every(v=>Number.isFinite(v)),'Every rating is a number');

  console.log('In the engine');
  const m=JSON.parse(E(`(()=>{const a=mk({styleKey:'OUTBOXER',age:23}),b=mk({styleKey:'SLUGGER',age:36,wear:60,scars:{cut:3,conc:2}});const fs=createFight(a,b,null);return JSON.stringify({ea:fs.sides.a.endM,eb:fs.sides.b.endM,ka:fs.sides.a.kd2M,kb:fs.sides.b.kd2M,ca:fs.sides.a.cutM,cb:fs.sides.b.cutM});})()`));
  ok(m.ea<1&&m.eb>1,`Endurance: stamina cost ×${m.ea.toFixed(2)} vs ×${m.eb.toFixed(2)}`);
  ok(m.kb>m.ka&&m.cb>m.ca,`The worn veteran goes down more easily once dropped (×${m.kb.toFixed(2)}) and cuts more (×${m.cb.toFixed(2)})`);
  const avg=JSON.parse(E(`(()=>{let e=0,k=0,c=0,n=0;S.fighters.slice(0,400).forEach((f,i)=>{const o=S.fighters[i+1]||S.fighters[0];const fs=createFight(f,o,null);e+=fs.sides.a.endM;k+=fs.sides.a.kd2M;c+=fs.sides.a.cutM;n++;});return JSON.stringify({e:e/n,k:k/n,c:c/n});})()`));
  ok(Math.abs(avg.e-1)<.03&&Math.abs(avg.k-1)<.08&&Math.abs(avg.c-1)<.08,`Centred on the world's average fighter (×${avg.e.toFixed(2)}, ×${avg.k.toFixed(2)}, ×${avg.c.toFixed(2)})`);

  console.log('Control of the round');
  const c=JSON.parse(E(`(()=>{const a=mk({styleKey:'OUTBOXER',speed:85,rating:78}),b=mk({styleKey:'SLUGGER',speed:55,rating:62});let ca=0,cb=0,rounds=0;const res=[];
    for(let i=0;i<40;i++){const fs=createFight(a,b,null);fs.maxR=12;while(!fs.winner&&fs.round<12){const ev=fightRound(fs,'box','ko');rounds++;if(ev.ctrl==='a')ca++;else if(ev.ctrl==='b')cb++;}res.push(finalizeFight(fs));}
    const r=res[0];return JSON.stringify({ca,cb,rounds,has:!!(r.ctrlR&&r.ctrlR.a+r.ctrlR.b>0)});})()`));
  ok(c.ca+c.cb===c.rounds,'Every round has someone in control');
  ok(c.ca>c.cb*2,`The quicker, smarter out-boxer boxing smart controls most rounds against a slugger going for the KO (${c.ca}-${c.cb})`);
  ok(c.has,'The result keeps the rounds controlled');
  const c2=JSON.parse(E(`(()=>{const a=mk({}),b=mk({});let ca=0,n=0;for(let i=0;i<40;i++){const fs=createFight(a,b,null);fs.maxR=12;while(!fs.winner&&fs.round<12){const ev=fightRound(fs,'balanced','balanced');n++;if(ev.ctrl==='a')ca++;}}return JSON.stringify({ca,n});})()`));
  ok(c2.ca/c2.n>.4&&c2.ca/c2.n<.6,`Even men share control (${Math.round(c2.ca/c2.n*100)}%)`);

  console.log('Running on empty');
  const g=JSON.parse(E(`(()=>{const a=mk({}),b=mk({});const fs=createFight(a,b,null);fs.sides.a.sta=20;const ev=fightRound(fs,'ko','balanced');const msg=ev.exchanges.find(x=>/running on empty/.test(x.act));
    const fs2=createFight(a,b,null);fs2.sides.a.sta=20;fs2.sides.a.gassed=true;fs2.sides.a.gasN=1;fs2.round=0;return JSON.stringify({msg:!!msg,g:fs.sides.a.gasN});})()`));
  ok(g.msg&&g.g===1,'Under 25 stamina: "running on empty" — once per fight');
  const acc=JSON.parse(E(`(()=>{const a=mk({}),b=mk({});let fresh=0,tired=0,tf=0,tt=0;for(let i=0;i<300;i++){let fs=createFight(a,b,null);fs.sides.a.sta=60;fs.sides.a.maxSta=60;fightRound(fs,'balanced','balanced');fresh+=fs.sides.a.punches.landed;tf+=fs.sides.a.punches.thrown;
    fs=createFight(a,b,null);fs.sides.a.sta=20;fs.sides.a.maxSta=20;fightRound(fs,'balanced','balanced');tired+=fs.sides.a.punches.landed;tt+=fs.sides.a.punches.thrown;}return JSON.stringify({f:fresh/tf,t:tired/tt});})()`));
  ok(acc.t<acc.f*.85,`A gassed fighter lands far less (${Math.round(acc.f*100)}% fresh vs ${Math.round(acc.t*100)}% on empty)`);

  console.log('On screen');
  const F=E('S.myF[0].id');E(`showProfile(fById(${F}))`);
  const pt=d.getElementById('prof-attrs').textContent;ok(/Ratings card/.test(pt)&&/Control/.test(pt)&&/Recovery/.test(pt)&&/Endurance/.test(pt),'The profile shows the ratings card');
  d.getElementById('prof-bg').classList.remove('on');
  const rr=E(`(()=>{const a=S.myF[0],b=S.rankings[a.dIdx].find(x=>!x.myFighter);const fs=createFight(a,b,null);fightRound(fs,'box','balanced');return roundReport(fs,fs.evts[0],'a');})()`);
  ok(/controlled the round/.test(rr),'The round report says who controlled the round');
  const ps=E(`(()=>{const a=S.myF[0],b=S.rankings[a.dIdx].find(x=>!x.myFighter);return punchStatsHTML(simulate(a,b));})()`);
  ok(/Rounds controlled/.test(ps),'Fight stats: rounds controlled');
  E('openGuide(false)');ok(/Ratings &amp; control|Ratings & control/.test(d.getElementById('set-body').innerHTML),'Guide section');
  const w0=E('S.week');for(let i=0;i<4;i++)await adv(d,E);ok(E('S.week')===w0+4,'The world keeps turning');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
