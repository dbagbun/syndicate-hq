// Ring skills (trainable, and they change fights) and scouting estimates for fighters you don't know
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
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init');

  console.log('Ring skills');
  E(`window.me=S.myF.find(f=>!isFem(f))||S.myF[0];me.trainPts=6;me.sk=null;`);
  ok(E('JSON.stringify(skOf(me))===JSON.stringify(skOf(me))&&!me.sk&&Object.values(skOf(me)).every(v=>v>=-4&&v<=4)'),'Untrained skills come from the fighter, the same every time, and are not stored');
  E(`window.k=SK_KEYS.find(k=>skRoom(me,k)&&skCost(me,k)<=6);window.before=pfAttrs(me)[SKILLS[k].rt];window.cost=skCost(me,k);spendSkill(me,k)`);
  ok(E('pfAttrs(me)[SKILLS[k].rt]===before+1&&me.trainPts===6-cost'),'Training a skill adds a point and costs training points');
  ok(E("!skRoom(me,'cut')&&!skRoom(me,'agg')"),'Cut resistance and temperament cannot be coached');
  E("me.trainPts=999;for(let i=0;i<40;i++)spendSkill(me,k)");
  ok(E('skVal(me,k)===skTop(me,k)||pfAttrs(me)[SKILLS[k].rt]===20'),'Each skill has its own ceiling');
  E("S.myF.includes(me)&&(profTab='camp');showProfile(me)");
  ok(d.querySelectorAll('#prof-camp .sk-r').length===7&&d.querySelectorAll('#prof-camp [data-skill]').length===E('SK_KEYS.filter(x=>skRoom(me,x)).length'),'The training tab lists them with a button each');
  E(`window.mk=sk=>{const f=newF({dIdx:4});Object.assign(f,{power:70,speed:70,chin:70,rating:70,styleKey:'BOXER_P',morale:70,starPower:0,stance:'O',age:26,wins:20,losses:2,sk,trait:{id:'none',name:'',desc:'',cls:''}});return f;};
    window.edge=k=>{let w=0;const N=1200;for(let i=0;i<N;i++){const A=mk({[k]:4}),B=mk({[k]:-4}),r=i%2?simulate(A,B):simulate(B,A);w+=r.draw?.5:r.winner===A?1:0;}return w/N;};`);
  for(const [k,l,min] of [['acc','accurate',.54],['def','defensive',.54],['end','fitter',.55]]){const v=E(`edge('${k}')`);ok(v>min,`The more ${l} of two equal men wins more often (${Math.round(v*100)}%)`);}
  ok(E("(()=>{const f=mk({acc:1,def:1,ctl:1,end:1,rec:1,cut:1,agg:1});f.age=38;f.myFighter=false;const e=skVal(f,'end')+skVal(f,'rec');for(let i=0;i<300;i++)skillTick(f);return skVal(f,'end')+skVal(f,'rec')<e;})()"),'Old legs: endurance and recovery slip away');
  ok(E("(()=>{const s=serializeGame();return !!s.fighters.find(f=>f.id===me.id).sk})()"),'Trained skills are saved');

  console.log('Scouting');
  E(`window.u=[...S.rankings[me.dIdx]].reverse().find(f=>!f.myFighter&&fogOf(f)===3&&f.id>0);S.scout={}`);
  ok(E('fogOf(me)===0&&rtgTxt(me)===String(me.rating)'),'Your own fighters are known exactly');
  ok(E("fogOf(u)===3&&rtgTxt(u).startsWith('~')&&rtgTxt(u)===rtgTxt(u)"),'A little-known man is an estimate, and it holds still');
  ok(E("[1,2,3,4,5,6,7,8].every(n=>[30,55,80].every(v=>{const [a,b]=scRange(u,v,n,3,1,99);return a<=v&&v<=b;}))"),'A range always contains the truth');
  E("profTab='overview';showProfile(u)");
  const txt=id=>d.getElementById(id).textContent;
  ok(/estimate/.test(txt('prof-scout'))&&/Not enough is known/.test(txt('prof-scout'))&&!/Strengths/.test(txt('prof-scout')),'No scouting report on him yet');
  ok(/\d+–\d+/.test(txt('prof-attrs'))&&/(estimate)/.test(txt('prof-meta')),'His attributes show as ranges');
  E('window.cash=S.cash=50000');d.querySelector('#prof-attrs [data-scout]').click();
  ok(E('S.cash===cash-scoutFee(u)&&fogOf(u)===0')&&!/\d+–\d+/.test(txt('prof-attrs'))&&/Scouting report/.test(txt('prof-scout'))&&!d.querySelector('#prof-bg [data-scout]'),'A paid report shows everything');
  ok(E('serializeGame().st.scout[u.id]===S.week'),'The report is saved');
  E('S.week+=SC_REPORT_WEEKS');ok(E('fogOf(u)>0'),'And goes out of date after a year');E('S.week-=SC_REPORT_WEEKS;S.scout={}');
  ok(E("(()=>{S.h2h=S.h2h||{};const k=pairKey(me,u),a=knowOf(u);S.h2h[k]=[{wk:1,w:0}];const b=knowOf(u);delete S.h2h[k];return b>a+.4;})()"),'Sharing a ring with one of yours tells you a lot');
  ok(E("(()=>{const c=Object.assign({},u,{starPower:80,rank:2});return fogOf(c)===0;})()"),'A famous contender is well known');
  E('S.fog=false');ok(E('fogOf(u)===0&&rtgTxt(u)===String(u.rating)&&serializeGame().st.fog===false'),'Estimates can be switched off');E('delete S.fog');
  E('openSettings()');ok(!!d.querySelector('#st-fog'),'From Settings');
  d.querySelector('#st-fog').click();ok(E('S.fog===false'),'The switch works');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
