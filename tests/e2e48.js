// Stance (southpaws), pound-for-pound lists, Grand Prix tournaments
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
// advance a week; fight nights are settled with SIM RESULT
async function adv(w,d,E){
  E('advWeek()');await sleep(12);
  for(let g=0;g<12&&d.getElementById('fn-bg').classList.contains('on');g++){
    const b=d.querySelector('#fn-body [data-fns]')||d.getElementById('fn-done');if(b)b.click();await sleep(5);
    if(!d.querySelector('#fn-body [data-fns]')&&d.getElementById('fn-done')){d.getElementById('fn-done').click();await sleep(5);}
    if(g>0&&!d.querySelector('#fn-body [data-fns]'))break;
  }
  if(d.getElementById('fn-bg').classList.contains('on')){E('advWeek()');await sleep(12);}
  MODALS.forEach(id=>d.getElementById(id)?.classList.remove('on'));
}
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  d.getElementById('gd-ok')&&d.getElementById('gd-ok').click();

  console.log('Stance');
  const st=JSON.parse(E('JSON.stringify(S.fighters.reduce((a,f)=>{a[f.stance||"?"]=(a[f.stance||"?"]||0)+1;return a;},{}))'));
  const tot=Object.values(st).reduce((a,b)=>a+b,0);console.log('   stances:',JSON.stringify(st));
  ok(!st['?'],'Every fighter has a stance');
  ok(st.S/tot>.11&&st.S/tot<.24&&st.X/tot<.08&&st.O/tot>.7,'Mostly orthodox, ~1 in 6 southpaw, a few switch-hitters');
  ok(E('(()=>{const f={id:4242};const a=stanceOf(f);delete f.stance;return stanceOf(f)===a;})()'),'Old-save fighters get a stable stance from their id');
  // identical twins, one left-handed (5000 fights: the ~3-4 point edge is well clear of the noise): the southpaw should win more often
  const winRate=(sa,sb,exp)=>E(`(()=>{let wa=0,n=5000;for(let i=0;i<n;i++){const A=newF({dIdx:0}),B=newF({dIdx:0});
    [A,B].forEach(f=>{Object.assign(f,{power:72,speed:72,chin:72,rating:72,styleKey:'BOXER_P',sk:{},morale:70,starPower:0,trait:{id:'none',name:'',desc:'',cls:''}});});
    A.stance='${sa}';B.stance='${sb}';B.spExp=${exp};const fs=createFight(A,B,null);fs.maxR=12;while(!fs.winner&&fs.round<12)fightRound(fs,'balanced','balanced');
    const r=finalizeFight(fs);if(!r.draw&&r.winner===A)wa++;else if(r.draw)wa+=.5;}return wa/n;})()`);
  const even=winRate('O','O',0),lefty=winRate('S','O',0);
  console.log(`   win%: O v O ${Math.round(even*100)} · S v green O ${Math.round(lefty*100)}`);
  ok(lefty>even,'A southpaw beats an orthodox fighter who has never seen one more often');
  ok(E(`(()=>{const A={id:1,stance:'S'},B={id:2,stance:'O',spExp:0},C={id:3,stance:'O',spExp:20};return stanceMult(A,C)<stanceMult(A,B)&&stanceMult(C,A)>stanceMult(B,A);})()`),'Experience against left-handers takes most of the edge away');
  ok(E(`(()=>{const A=newF({dIdx:0}),B=newF({dIdx:0});A.stance='O';B.stance='S';const s0=createFight(A,B,null).sides.a.stPen;
    const fake={camp:{site:'home',spar:['lefty'],int:'std',wks:6,siteWks:6}};A.myFighter=true;const s1=campInit(createFight(A,B,null),fake).sides.a.stPen;A.myFighter=false;return s0>0&&s1<s0*.5;})()`),'Southpaw sparring partner in camp cuts the penalty');
  ok(E('!!SPAR.lefty'),'Southpaw partner offered in the camp screen');
  ok(E(`(()=>{const A=newF({dIdx:0}),B=newF({dIdx:0});A.stance='O';B.stance='S';A.spExp=0;recordBout(A,B,{winner:A,loser:B,method:'KO',koRnd:2,draw:false,nc:false,fa:A,fb:B,judges:[]},null);return A.spExp===1&&!B.spExp;})()`),'Fighting a left-hander adds experience');
  E(`(()=>{const f=S.myF[0];f.stance='S';showProfile(f);})()`);
  ok(/Southpaw/.test(d.getElementById('prof-meta').textContent),'Profile shows the stance');
  d.getElementById('prof-bg').classList.remove('on');
  E(`(()=>{const a=S.myF[0],b=S.rankings[a.dIdx].find(f=>!f.myFighter);showPreFight(a,b,{fa:a,fb:b},()=>{});})()`);
  ok(/Stance/.test(d.getElementById('pf-body').textContent)&&/Southpaw/.test(d.getElementById('pf-body').textContent),'Pre-fight breakdown has a stance row');
  d.getElementById('pf-bg').classList.remove('on');

  console.log('Fight money');
  const money=JSON.parse(E(`(()=>{const a=S.myF[0],b=S.rankings[a.dIdx].find(f=>!f.myFighter);a.optOwed=null;
    const run=(won,opt)=>{a.optOwed=opt?{by:'Apex Boxing',left:1}:null;const f={fa:a,fb:b,purse:30000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,beltStake:[]};
      const r={winner:won?a:b,loser:won?b:a,draw:false,nc:false,method:'Unanimous Decision',evts:[],judges:[],fa:a,fb:b};
      const L=settleFight(f,r).lines;return{com:L.filter(x=>/^Commission/.test(x.l)).length,loss:L.filter(x=>/^Loss/.test(x.l)).length,opt:L.filter(x=>/^Option/.test(x.l)).length};};
    const out={win:run(true),lose:run(false),optLose:run(false,true),optWin:run(true,true)};a.optOwed=null;return JSON.stringify(out);})()`));
  ok(money.win.com===1&&money.win.loss===0,'A win pays the commission once, with no loss costs');
  ok(money.lose.com===1&&money.lose.loss===1,'A loss pays the commission and charges camp & medical costs');
  ok(money.optLose.com===1&&money.optLose.opt===1&&money.optWin.com===1&&money.optWin.opt===1,'Option fights still pay the commission (minus the co-promoter share), win or lose');
  console.log('Pound for pound');
  for(let i=0;i<3;i++)await adv(w,d,E);
  const pm=JSON.parse(E('JSON.stringify(S.p4p.m.map(fById).map(f=>[f.name,f.dIdx,f.rank,boutsOf(f)]))'));
  const pw=JSON.parse(E('JSON.stringify(S.p4p.w.map(fById).map(f=>[f.name,f.dIdx,f.rank,boutsOf(f)]))'));
  console.log('   men No.1-3:',pm.slice(0,3).map(x=>x[0]+' ('+x[1]+')').join(', '));
  ok(pm.length===10&&pw.length===10,'Top 10 lists for men and women');
  ok(pm.every(x=>x[2]<=15&&x[3]>=8)&&pw.every(x=>x[2]<=15&&x[3]>=8),'Only proven, ranked fighters make it');
  ok(new Set(pm.map(x=>x[1])).size>=3,'Men\'s list spans several divisions ('+new Set(pm.map(x=>x[1])).size+')');
  ok(E('S.p4p.m.every(id=>!DIVS[fById(id).dIdx].w)&&S.p4p.w.every(id=>DIVS[fById(id).dIdx].w)'),'Men and women kept apart');
  E(`setTab('rankings');rankOrgFilter='p4p';renderStage();`);
  ok(/Pound for pound — men/.test(d.getElementById('stage').textContent)&&d.querySelectorAll('#stage tr[data-fid]').length===20,'Rankings tab shows both P4P tables');
  // make one of ours the best in the world
  E(`(()=>{const f=S.myF[0];Object.assign(f,{power:99,speed:99,chin:99,rating:99,wins:25,losses:0,rq:60,streak:12,age:28});f.hist=[{week:S.week-2,r:'W'},{week:S.week-8,r:'W'}];rebuildR();})()`);
  await adv(w,d,E);
  ok(E('p4pPos(S.myF[0])')===1||E('isFem(S.myF[0])')&&E('S.p4p.w[0]')===E('S.myF[0].id'),'A 25-0, 99-rated fighter is P4P No.1');
  ok(E('S.p4p.topWks')>=1&&E('S.goals.has("p4p1")')&&E('S.goals.has("p4p10")'),'Weeks at No.1 counted, goals unlocked');
  ok(/P4P No\.1/.test(E('gpProfileLine(S.myF[0])')),'Profile shows the P4P position');

  console.log('Grand Prix');
  // put one of ours in a men's division top 16, then announce until it's that division
  E(`(()=>{const f=S.myF.find(x=>!isFem(x))||S.myF[0];window.__g=f;S.myF.forEach(x=>{if(x!==f&&x.dIdx===f.dIdx)x.dIdx=DIVS.findIndex((_,d)=>d!==f.dIdx&&isW(d)===isW(f.dIdx));});
    Object.assign(f,{power:80,speed:80,chin:80,rating:80,wins:14,losses:1,rq:20,coolUntil:0,injury:null,weightCamp:0,age:27,bookedOnCard:false,drugBan:0,medSusp:0,leavingTo:null});S.rankings[f.dIdx].forEach(x=>{if(!x.myFighter)x.coolUntil=Math.min(x.coolUntil,S.week);});
    S.card=S.card.filter(c=>c.fa!==f&&c.fb!==f);S.offers=S.offers.filter(o=>o.fighter!==f);S.orders=S.orders.filter(o=>o.aId!==f.id&&o.bId!==f.id);
    S.belts[f.dIdx].forEach((b,i)=>{if(b&&b.hId===f.id)S.belts[f.dIdx][i]=null;});if(f.contract)f.contract.fightsRemaining=5;rebuildR();})()`);
  console.log('   our man: #'+E('__g.rank'),E('DIVS[__g.dIdx].name'));
  let tries=0;
  while(tries++<40){E('S.gp=null;gpState().next=S.week;gpTick([])');if(E('gpCur()&&gpCur().d===__g.dIdx&&gpCur().invite'))break;}
  ok(E('gpCur().status')==='open'&&E('gpCur().seeds.length')===8,'Grand Prix announced with eight invitees');
  ok(E('gpCur().seeds.every(id=>{const f=fById(id);return f.rank<=24&&!holdsBeltIn(f,f.dIdx);})'),'Field: ranked contenders, no belt-holders');
  ok(E('buildInbox().some(i=>/GRAND PRIX INVITATION/.test(i.title))'),'Invitation in the inbox');
  E(`setTab('gp');`);ok(d.querySelector('[data-gpe]')!=null,'Grand Prix tab offers ENTER');
  d.querySelector(`[data-gpe="${E('__g.id')}"]`).click();await sleep(10);
  ok(E('gpCur().status')==='running'&&E('gpCur().seeds.includes(__g.id)')&&E('gpCur().mine')===E('__g.id'),'Entered — the draw is made with our man in it');
  ok(E('S.card.some(c=>c.gpId&&c.gpR===0&&(c.fa===__g||c.fb===__g)&&c.isMine&&c.rounds===12)'),'Quarter-final booked on our card (12 rounds)');
  ok(E('gpCur().rounds[0].length')===4&&E('new Set(gpCur().rounds[0].flatMap(m=>[m.a,m.b])).size')===8,'Four quarter-finals, eight different men');
  ok(E('[...lockedIds()].filter(id=>gpCur().seeds.includes(id)).length')===8,'Entrants are locked out of other fights');
  ok(/GRAND PRIX QUARTER-FINAL/.test(E('fightBill(S.card.find(c=>c.gpId)).label')),'Fight billed as a Grand Prix quarter-final');
  // play it out; half-way through, save and reload
  let leaked=0,reloaded=false,guard=0;const gid=E('gpCur().id');
  while(E('gpCur()&&gpCur().id')===gid&&guard++<45){
    await adv(w,d,E);
    leaked+=E('gpCur()?S.card.filter(c=>!c.isMine).filter(c=>gpLocked(c.fa.id)||gpLocked(c.fb.id)).length:0');
    if(!reloaded&&E('gpCur()&&gpCur().r')===1){
      reloaded=true;E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
      dom=makeDom(html,{shq_save_v3:sv});w=dom.window;d=w.document;E=x=>w.eval(x);
      await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
      d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
      E('window.__g=S.myF.find(f=>f.id===gpCur().mine)||fById(gpCur().mine)');
      ok(E('gpCur().r')===1&&E('gpCur().rounds[0].every(m=>m.w)'),'Tournament survives save & reload mid-way');
    }
  }
  const done=JSON.parse(E('JSON.stringify(S.gp.done[0]||null)'));
  console.log('   result:',done&&`${done.name}: ${done.w} beat ${done.ru}${done.mine?' (OURS)':''}`);
  ok(done&&done.id===gid,'Tournament finished and archived');
  ok(leaked===0,'No entrant was booked into a world fight during the tournament');
  const W=E(`fById(S.gp.done[0].wId)?1:0`);
  ok(!W||E('fById(S.gp.done[0].wId).gpWins>=1&&fById(S.gp.done[0].wId).elimFor&&fById(S.gp.done[0].wId).elimFor.d===S.gp.done[0].d'),'Winner gets the trophy and a mandatory shot');
  E('rebuildR()');console.log('   winner\'s rank with that body:',E('(()=>{const f=fById(S.gp.done[0].wId);return f?orgRankTxt(f,f.elimFor.oi):"-";})()'));
  ok(!W||E('(()=>{const x=S.gp.done[0],f=fById(x.wId);const oi=f.elimFor.oi,b=S.belts[x.d][oi];return (b&&b.hId===f.id)||orgRankOf(f,oi)<=3;})()'),'Winner sits near the top of that body\'s rankings');
  ok(!E('gpCur()')&&E('S.gp.next')>E('S.week'),'Next Grand Prix scheduled');
  if(done&&done.mine)ok(E('S.gpWon')===1&&E('S.goals.has("gp")')&&E('legacyRows().find(r=>/Grand Prix/.test(r.l)).n')===1,'Our win counted: goal, legacy');
  else ok(E('S.gpWon||0')===0,'Our fighter didn\'t win, nothing credited');
  ok(/Past winners/.test((E(`setTab('gp')`),d.getElementById('stage').textContent)),'Past winners listed');

  // tiebreak
  ok(E(`(()=>{const A={rank:3},B={rank:9};const r={fa:A,fb:B,judges:[{tA:95,tB:95},{tA:96,tB:94},{tA:94,tB:96}]};const t1=gpTiebreak(r,A,B);r.judges[0].tA=94;return t1===A&&gpTiebreak(r,A,B)===B;})()`),'Draws: cards decide, then the higher-ranked man');

  // withdrawal gives a walkover and releases the fighter
  E(`(()=>{Object.assign(__g,{coolUntil:0,injury:null,bookedOnCard:false,wins:16,losses:1,rq:40,leavingTo:null,weightCamp:0,drugBan:0,medSusp:0,power:85,speed:85,chin:85,rating:85});__g.hist=[];S.orders=S.orders.filter(o=>o.aId!==__g.id&&o.bId!==__g.id);S.belts[__g.dIdx].forEach((b,i)=>{if(b&&b.hId===__g.id)S.belts[__g.dIdx][i]=null;});S.rankings[__g.dIdx].forEach(x=>{if(!x.myFighter)x.coolUntil=Math.min(x.coolUntil,S.week);});S.card=S.card.filter(c=>c.fa!==__g&&c.fb!==__g);if(__g.contract)__g.contract.fightsRemaining=5;rebuildR();})()`);
  tries=0;while(tries++<40){E('S.gp.cur=null;S.gp.next=S.week;gpTick([])');if(E('gpCur()&&gpCur().invite&&gpCur().invite.includes(__g.id)'))break;}
  E('gpEnter(__g.id)');
  if(!E('gpLocked(__g.id)'))console.log('    second GP: rank',E('__g.rank'),'cur',E('JSON.stringify(gpCur()&&{d:gpCur().d,inv:gpCur().invite,st:gpCur().status})'),'g.d',E('__g.dIdx'),'order',!!E('activeOrderFor(__g.id)'),'card',E('S.card.some(c=>c.fa===__g||c.fb===__g)'),'belts',E('getBelts(__g.id).length'));
  ok(E('gpLocked(__g.id)'),'Entered a second Grand Prix');
  E(`(()=>{__g.injury={name:'Broken hand',until:S.week+20};__g.coolUntil=S.week+20;pullFromFights(__g,'injured');})()`);
  await adv(w,d,E);
  ok(E('gpCur().rounds[0].some(m=>m.meth==="Walkover"&&(m.a===__g.id||m.b===__g.id)&&m.w!==__g.id)')&&!E('gpLocked(__g.id)'),'Injured entrant withdraws — opponent gets a walkover');

  // old save migrates
  if(process.argv[3]){
    let old=makeDom(fs.readFileSync(process.argv[3],'utf8'));let ow=old.window,od=ow.document,OE=x=>ow.eval(x);
    await waitFor(()=>{const g=od.getElementById('su-go');if(g){od.querySelector('[data-roster="classic"]')?.click();g.click();}return OE('gameReady');},8000,'init-old');
    for(let i=0;i<3;i++){OE('advWeek()');await sleep(10);MODALS.concat('fn-bg').forEach(id=>od.getElementById(id)?.classList.remove('on'));}
    OE('saveGame()');const sv=ow.localStorage.getItem('shq_save_v3');old.window.close();
    dom=makeDom(html,{shq_save_v3:sv});w=dom.window;d=w.document;E=x=>w.eval(x);
    await waitFor(()=>d.getElementById('btn-continue')&&d.getElementById('splash-menu').classList.contains('on'),8000,'menu');
    d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),8000,'cont');
    for(let i=0;i<3;i++)await adv(w,d,E);
    ok(E('S.fighters.every(f=>stanceOf(f))')&&E('S.p4p.m.length')===10&&E('!!S.gp'),'Old save: stances, P4P and Grand Prix state all appear');
  }
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'ERRORS: none');
})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
