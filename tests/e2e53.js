// World depth: bigger divisions, names that fit the country, backstories, the trainer market, named gym staff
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
async function advP(d,E,watch){
  E('advWeek()');await sleep(15);
  if(d.getElementById('fn-bg').classList.contains('on')&&d.getElementById('pr-sim'))d.getElementById(watch?'pr-watch':'pr-sim').click();
  await sleep(10);
}
const closeAll=d=>MODALS.concat('fn-bg').forEach(id=>d.getElementById(id)?.classList.remove('on'));
(async()=>{
  let dom=makeDom(html,{shq_guide:'1'});let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');

  console.log('A bigger world');
  const sizes=E('JSON.stringify(S.rankings.map(r=>r.length))');
  ok(E('S.rankings.every((r,d)=>r.length>=(DIVS[d].w?75:110))'),'Divisions hold 110 men / 75 women: '+sizes);
  const fa=E('S.fighters.filter(f=>!f.myFighter&&!f.stable).length');
  ok(fa>=330,'More free agents to sign: '+fa);
  ok(E('S.poolV')===4,'New world flagged v4');

  console.log('Names that fit the country');
  const by=JSON.parse(E(`JSON.stringify(['MX','RU','JP','NG','PH','IE'].map(c=>{const f=S.fighters.find(x=>x.nat.code===c&&!isFem(x));return f?[c,f.name]:null;}).filter(Boolean))`));
  console.log('    ',by.map(x=>x.join(': ')).join(' · '));
  const fits=(c,n)=>E(`(()=>{const ln=${JSON.stringify(n.split(' ').slice(1).join(' '))};return Object.keys(NAT_NAMES['${c}']||{anglo:1}).some(p=>(NAME_POOLS[p][2]||NAME_POOLS.latin[2]).includes(ln));})()`);
  ok(by.length>=4&&by.every(([c,n])=>fits(c,n)),'Surnames come from the fighter\'s own country');
  ok(E('S.fighters.filter(isFem).every(f=>{const fn=f.name.split(" ")[0];return Object.values(NAME_POOLS).some(p=>p[1].includes(fn));})'),'Women get women\'s first names');
  ok(E('["IT","PL","ES","UZ","NI","HU"].every(c=>NATIONS.some(n=>n.code===c)&&FLAGS[c]&&CITIES[c])'),'Six new boxing nations, with flags and home cities');
  E(`(()=>{let n=0;for(let i=0;i<400;i++){const f=newF({dIdx:0});if(["IT","PL","ES","UZ","NI","HU"].includes(f.nat.code))n++;}window.__newN=n;})()`);
  ok(E('__newN')>8,'New nations turn up among new fighters ('+E('__newN')+' in 400)');
  const b1=E('bioOf(S.rankings[0][5])'),b2=E('bioOf(S.rankings[0][5])');
  ok(b1.length>40&&b1===b2&&/Born and raised in/.test(b1),'Every fighter has a backstory, the same each time: "'+b1.slice(0,90)+'…"');
  E('showProfile(S.rankings[0][5])');ok(!!d.querySelector('#prof-meta .fbio'),'Backstory on the profile');d.getElementById('prof-bg').classList.remove('on');
  const wb=E('bioOf(S.fighters.find(isFem))');ok(!/\bhe\b|\bhis\b/.test(wb),'Women\'s backstories say she/her');

  console.log('The trainer market');
  ok(E('trPool().length')===60,'60 trainers');
  ok(E('trPool().every(t=>t.spec&&TR_SPEC[t.spec]&&t.w!=null)'),'Each has a speciality and a record');
  ok(E('new Set(trPool().map(t=>t.name)).size')===60,'No two share a name');
  E('setTab("trainers")');
  ok(/THE MARKET — /.test(d.getElementById('stage').textContent)&&d.querySelectorAll('[data-trf]').length>=7,'Trainers page: market with filters');
  d.querySelector('[data-trf="technician"]').click();
  ok([...d.querySelectorAll('.tr-card')].filter(c=>!c.classList.contains('on')).every(c=>/Technician/.test(c.textContent)),'Filter by philosophy');
  ok(/Record with his fighters/.test(d.getElementById('stage').textContent),'Records shown on the cards');
  // speciality matters in the ring
  const eff=E(`(()=>{const a=newF({dIdx:0}),b=newF({dIdx:0});const t=trPool().find(x=>x.stars>=4);t.spec='conditioning';a.trainerId=t.id;a.trBond=80;a.trainerId=null;const s0=createFight(a,b,null).sides.a.maxSta;a.trainerId=t.id;const s1=createFight(a,b,null).sides.a.maxSta;a.trainerId=null;return s1>s0;})()`);
  ok(eff,'A conditioning coach gives his fighter a bigger gas tank');
  // turnover: a year on, the market changes
  E(`(()=>{trPool().slice(0,6).forEach(t=>{t.age=75;t.hired=false;});const r=S.rankings[0][0];S.trQueue=[{name:'Old Champ',nat:'US',phil:'pressure',spec:'power',stars:3,age:40,exF:'40-2, 2× world champion'}];S.week=S.week-S.week%52+26;trTurnover([]);})()`);
  ok(E('trPool().length')===60&&E('trPool().some(t=>t.name==="Old Champ"&&t.exF)')&&E('trPool().filter(t=>t.age>=75).length')===0,'Old trainers retire, an ex-champion opens a gym, assistants step up');
  E(`(()=>{const f=newF({dIdx:0});Object.assign(f,{wins:30,losses:2,titlesWon:2,age:38});S.trQueue=[];for(let i=0;i<40;i++)trFromRetired(f);})()`);
  ok(E('S.trQueue.length')>=1&&E('S.trQueue[0].exF.includes("2× world champion")'),'Retiring champions join the queue to become trainers');

  console.log('Named gym staff');
  E('setTab("staff")');
  ok(d.querySelectorAll('[data-sthire]').length===18,'Three candidates for each of the six roles');
  ok(E('Object.values(staffMkt().c).flat().every(p=>p.name&&p.q>=1&&p.q<=5&&p.fee>0&&STAFF_TRAITS[p.trait])'),'Each candidate: a name, ★ quality, fee, personality');
  E('S.cash=500000;');
  const best=E(`(()=>{const c=staffMkt().c.team_doctor;return c.reduce((b,x,i)=>x.q>c[b].q?i:b,0);})()`),q=E(`staffMkt().c.team_doctor[${best}].q`),fee=E(`staffMkt().c.team_doctor[${best}].fee`);
  d.querySelector(`[data-sthire="team_doctor:${best}"]`).click();
  ok(E('hasStaff("team_doctor")')&&E('staffPerson("team_doctor").q')===q,`Hired a ${q}★ team doctor`);
  ok(E('staffCost()')===fee,'His fee is on the wage bill ('+fee+'/wk)');
  ok(Math.abs(E('getStaffBonus().injRisk')-(1-.5*q/3))<1e-9,'Better staff, bigger effect: injury risk ×'+E('getStaffBonus().injRisk').toFixed(2));
  E(`staffPerson("team_doctor").q=5;staffPerson("team_doctor").trait="ambitious";S.stCalls=[];`);
  let poached=false;for(let i=0;i<600&&!poached;i++){E('staffTick()');poached=E('(S.stCalls||[]).length>0');}
  ok(poached&&E('buildInbox().some(i=>/WANT/.test(i.title)&&i.btns&&/MATCH/.test(i.btns[0].l))'),'A rival gym tries to poach your 5★ doctor');
  const f0=E('staffPerson("team_doctor").fee');E('staffCall(S.stCalls[0].id,"match")');
  ok(E('staffPerson("team_doctor").fee')>f0&&E('hasStaff("team_doctor")'),'Match the offer and keep him (fee up 40%)');
  E('setTab("staff")');d.querySelector('[data-strel="team_doctor"]').click();
  ok(!E('hasStaff("team_doctor")')&&E('staffCost()')===0,'Release him: off the wage bill');
  // old saves: a staff role with no named person gets a standard 3★ one
  E('S.staff.add("nutritionist");delete (S.staffP||{}).nutritionist;');
  ok(E('staffPerson("nutritionist").q')===3&&E('getStaffBonus().recovMult')===0.8,'Old saves: existing staff become a 3★ person, same effect as before');

  console.log('Old saves grow');
  E('S.poolV=3;S.fighters=S.fighters.filter((f,i)=>f.myFighter||i%3);rebuildR();poolMigrate4();');
  ok(E('S.poolV')===4&&E('S.rankings.every((r,d)=>r.length>=(DIVS[d].w?75:110))'),'An old, smaller world is topped up');

  // a few months of play
  for(let i=0;i<20;i++){E('advWeek()');await sleep(12);for(let g=0;g<4&&d.getElementById('fn-bg').classList.contains('on');g++){const b=d.querySelector('#fn-body [data-fns]')||d.getElementById('fn-done');if(b)b.click();await sleep(5);}closeAll(d);}
  const sz=E('JSON.stringify(serializeGame()).length')/1024;
  ok(sz<1700,'Save size still sane ('+Math.round(sz)+' KB)');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,{shq_save_v3:sv,shq_guide:'1'});w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
  d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
  ok(E('trPool().length')>=60&&E('trPool().some(t=>t.name==="Old Champ")')&&E('!!S.staffMkt'),'Reload: trainers and staff market kept');
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
