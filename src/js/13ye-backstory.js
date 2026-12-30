// ═══════════════════════════════════════════════
//  PAST BOUTS — the fights behind a record brought into the game
// ═══════════════════════════════════════════════
// Only f.pre is stored: [won, lost, drawn, won inside the distance, winning run, age, belts held
// with their defences, chin] as it stood before the first bout fought in the game. The bouts themselves are rebuilt from the fighter's id,
// so they are the same every time and add nothing to the save. They never touch f.hist, which the
// game's own logic reads.

// the bouts on file that were fought in the game, newest first
function gameRows(f){
  const rows=(f.bl||[]).map(b=>({wk:b[0],opp:b[1],id:b[2],rec:`${b[3]}-${b[4]}${b[5]?'-'+b[5]:''}`,r:b[6],m:b[7],rnd:b[8],title:b[9],rank:b[10]}));
  const from=rows.length?rows[rows.length-1].wk:Infinity;
  (f.hist||[]).forEach(h=>{if(h.week<from&&h.week>=1)rows.push({wk:h.week,opp:h.opp,r:h.r,m:h.method});});
  return rows;
}
// what he had done before; older saves work it out from what has been fought since
function preOf(f){
  if(f.pre)return f.pre;
  const g=gameRows(f),n=r=>g.filter(b=>b.r===r).length,less=(total,c)=>Math.max(0,(total||0)-c);
  const W=less(f.wins,n('W'));
  // belts he has held since before the first day: [body, defences]
  const belts=(getBelts(f.id)||[]).filter(b=>b.wonWeek<=1).map(b=>[b.org,Math.max(0,b.def||0)]);
  return [W,less(f.losses,n('L')),less(f.draws,n('D')),Math.min(W,less(koOf(f),g.filter(b=>b.r==='W'&&isKO(b.m)).length)),g.length?0:Math.min(W,f.streak||0),f.age,belts.length?belts:0,f.chin];
}
// fixed once: recordBout calls this before a fighter's first bout in the game changes his record
function preSet(f){
  if(!f||f.pre)return;
  // an older save does not say when he appeared: his past ends where what is on file begins
  if(f.proWk==null){const g=gameRows(f);f.proWk=g.length?g[g.length-1].wk:S.week;}
  f.pre=preOf(f);
}

// choose `count` of the free places, likelier where the weight is greater
function bsPlaces(R,free,count,weight){
  const out=[],left=free.slice();
  while(out.length<count&&left.length){
    const total=left.reduce((s,i)=>s+weight(i),0);
    let x=R()*total,k=0;
    while(k<left.length-1&&(x-=weight(left[k]))>0)k++;
    out.push(left.splice(k,1)[0]);
  }
  return out;
}
function bsName(f,R){
  const code=R()<.6&&f.nat&&NAT_NAMES[f.nat.code]?f.nat.code:Object.keys(NAT_NAMES)[Math.floor(R()*Object.keys(NAT_NAMES).length)];
  const keys=Object.keys(NAT_NAMES[code]),P=NAME_POOLS[keys[Math.floor(R()*keys.length)]]||NAME_POOLS.anglo;
  const one=a=>a[Math.floor(R()*a.length)];
  return `${one(isW(f.dIdx)?P[1]:P[0])} ${one(P[2]||NAME_POOLS.latin[2])}`;
}

// the bouts themselves, newest first, in the same shape as gameRows
function backstory(f){
  preSet(f);
  const [W,L,D,KO,run,age,belts,chin]=f.pre,n=W+L+D;
  if(!n)return [];
  const R=seeded((f.id||1)*7+5),res=new Array(n),how=new Array(n);
  // a scenario may have written his last few results already: they stand as the most recent
  const set=(f.hist||[]).filter(h=>h.week<1).slice(0,n);
  set.forEach((h,k)=>{res[n-1-k]=h.r;how[n-1-k]=h.method;});
  const free=()=>[...Array(n).keys()].filter(i=>!res[i]);
  const already=r=>res.filter(x=>x===r).length;
  // defeats tend to come later, against better company; a journeyman's come any time
  const reign=Math.min(W,belts?1+Math.max(...belts.map(b=>b[1])):0);   // nobody loses between winning a belt and holding it
  const late=i=>i>=n-Math.max(run,reign)?.001:L>W?1:Math.pow(i+.3,1.5);
  bsPlaces(R,free(),Math.max(0,L-already('L')),late).forEach(i=>{res[i]='L';});
  bsPlaces(R,free(),Math.max(0,D-already('D')),late).forEach(i=>{res[i]='D';});
  free().forEach(i=>{res[i]='W';});
  // stoppage wins come mostly early, against softer men
  const wins=[...Array(n).keys()].filter(i=>res[i]==='W'&&!how[i]);
  const koLeft=Math.max(0,KO-res.filter((r,i)=>r==='W'&&how[i]&&isKO(how[i])).length);
  const kos=new Set(bsPlaces(R,wins,koLeft,i=>n-i+2));
  const stopped=Math.max(.12,Math.min(.7,.45+(65-(chin||65))/100));   // how often a defeat was inside the distance
  const decision=()=>{const x=R();return x<.74?'Unanimous Decision':x<.87?'Split Decision':'Majority Decision';};
  const inside=()=>R()<.32?'KO':'TKO';
  const met=new Set([f.name]);   // a different man each time, and never himself
  const opponent=()=>{let name=bsName(f,R);for(let t=0;met.has(name)&&t<20;t++)name=bsName(f,R);met.add(name);return name;};
  let wk=f.proWk??1;   // past bouts run back from the day he appeared in this world
  // the latest wins of a champion were for the belt: the first of them won it, the rest kept it
  const stakes={};
  (belts||[]).forEach(([org,def])=>[...Array(n).keys()].filter(i=>res[i]==='W').slice(-(def+1)).forEach(i=>(stakes[i]=stakes[i]||[]).push(org)));
  // weeks between bouts: every couple of months while learning, two or three a year at the top;
  // journeymen take whatever comes, and everyone boxed more often before the mid-eighties
  const busy=wkDate(1).getUTCFullYear()<1985?.7:1;
  const usual=i=>stakes[i]?22:i<8?9:L>W?8:i<16?13:17;
  const steps=Array.from({length:n},(_,k)=>usual(n-1-k)*busy*(.7+R()*.6));
  // squeezed where need be so nobody turns over as a child
  const squeeze=Math.min(1,((age||25)-17.6)*52/steps.reduce((a,b)=>a+b,0));
  const out=[];
  for(let i=n-1;i>=0;i--){
    const k=n-1-i,fixed=k<set.length?set[k]:null,p=i/Math.max(1,n-1),r=res[i];
    wk=fixed?fixed.week:wk-Math.max(2,steps[k]*squeeze);
    const m=how[i]||(r==='D'?(R()<.5?'Split Draw':'Majority Draw'):r==='W'?(kos.has(i)?inside():decision()):R()<stopped?inside():decision());
    const title=stakes[i]?stakes[i].join('/'):'';
    const dist=title?(isW(f.dIdx)?10:12):i<5?4:i<11?6:i<17?8:10;
    // the other man's record going in: novices early, winners by the time he was losing
    // a man with a winning career meets better company as it goes on, and is beaten only by good ones
    const up=W>L*3&&p>.5?7:0;
    const ow=title?14+Math.floor(R()*14):r==='L'?3+up+Math.floor(R()*(4+p*16)):up+Math.floor(R()*(i<2?2:2+p*14));
    const ol=title||r==='L'?Math.floor(R()*4):Math.floor(R()*(4+(1-p)*6));
    out.push({wk:Math.round(wk),opp:opponent(),id:0,rec:`${ow}-${ol}`,r,m,rnd:isKO(m)?1+Math.floor(R()*dist):0,title,rank:0});
  }
  return out;
}
