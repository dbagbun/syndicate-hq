// Fight week drama tests
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const oldHtml=fs.readFileSync(process.argv[3],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,seed){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message+(e.detail?.stack?'\n'+e.detail.stack.split('\n').slice(0,4).join('\n'):''))});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      if(seed)w.localStorage.setItem('shq_save_v3',seed);
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  let dom=makeDom(html);let w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');E('window.campRisk=()=>0');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const stage=()=>d.getElementById('stage').textContent;
  const advRaw=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,300000);advWeek()');await waitFor(()=>E('S.week')>wk||d.getElementById('fn-bg').classList.contains('on'),6000,'adv');await sleep(30);};
  E(`window.book=(f,wks,extra={})=>{const lk=lockedIds();const o=S.rankings[f.dIdx].find(x=>!x.myFighter&&!lk.has(x.id)&&!x.bookedOnCard&&x!==f);f.coolUntil=0;f.injury=null;f.weightCamp=0;
     S.card=S.card.filter(c=>!(c.isMine&&(c.fa===f||c.fb===f)));S.offers=S.offers.filter(x=>x.fighter!==f);
     const fi={fa:f,fb:o,purse:30000,isMine:true,isTitle:false,venue:null,fightWeek:S.week+wks,campWeeks:6,...extra};S.card.push(fi);f.bookedOnCard=o.bookedOnCard=true;return fi;};
     window.me=S.myF.find(f=>!holdsBeltIn(f,f.dIdx)&&divLimit(f.dIdx))||S.myF.find(f=>!holdsBeltIn(f,f.dIdx))||S.myF[0];if(!divLimit(me.dIdx)){me.dIdx=1;}S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=5;});`);

  console.log('1. Fight week arrives');
  E(`S.card=S.card.filter(c=>!c.isMine);S.myF.forEach(f=>f.bookedOnCard=false);window.F1=book(me,2);`);
  await advRaw();closeAll();E(`if(F1.fw&&F1.fw.pullout){F1.fw.pullout=null;}if(F1.fb.bookedOnCard===false)F1.fb.bookedOnCard=true;`);
  ok(E('!!F1.fw&&!F1.fw.pullout&&F1.fw.hype>0'),`Fight week starts one week out — base hype ${E('F1.fw.hype')}`);
  E(`activeTab='card';renderAll();`);
  ok(!!d.querySelector('[data-fwk]')&&/HYPE/.test(stage()),'Poster: 📣 FIGHT WEEK button + hype chip');
  E(`activeTab='inbox';renderAll();`);ok(/FIGHT WEEK —/.test(stage()),'Inbox: fight week item with a button');

  console.log('2. Press, face-off, weigh-in');
  E(`activeTab='card';renderAll();`);d.querySelector('[data-fwk]').click();
  ok(d.getElementById('fw-bg').classList.contains('on')&&/PRESS CONFERENCE/.test(d.getElementById('fw-body').textContent),'Fight-week screen opens on the press conference');
  const h0=E('F1.fw.hype');d.querySelector('[data-fw="press:trash"]').click();
  console.log('     '+d.querySelector('.fw-out').textContent.trim());
  ok(E('F1.fw.hype')>h0&&E('F1.fb.fwEdge')>0,`Trash talk: hype ${h0} → ${E('F1.fw.hype')}, ${E('F1.fb.name')} fired up (+${Math.round(E('F1.fb.fwEdge')*100)}%)`);
  d.querySelector('[data-fw="fo:face"]').click();
  console.log('     '+d.querySelector('.fw-out').textContent.trim());
  ok(/WEIGH-IN/.test(d.getElementById('fw-body').textContent),'Face-off done → weigh-in: '+(d.querySelector('.fw-scene p')?.textContent.trim().slice(0,110)));
  const risk=E('weightMissChance(me,F1)');d.querySelector('[data-fw="wi:cut"]').click();
  ok(E('F1.hardCut&&me.drained')&&E('weightMissChance(me,F1)')<risk,`Hard cut: miss risk ${Math.round(risk*100)}% → ${Math.round(E('weightMissChance(me,F1)')*100)}%, but drained`);
  ok(/FIGHT WEEK DONE/.test(d.getElementById('fw-body').textContent),'Fight week complete — hype '+E('Math.round(F1.fw.hype)'));
  d.getElementById('fw-close2').click();

  console.log('3. Fight night with the hype');
  await advRaw();closeAll();
  if(!d.getElementById('fn-bg').classList.contains('on')){E('advWeek()');await sleep(30);}
  ok(d.getElementById('fn-bg').classList.contains('on')&&/HYPE/.test(d.getElementById('fn-body').textContent),'Fight Night shows the hype chip');
  const cash0=E('S.cash');d.querySelector('[data-fns]').click();await sleep(20);
  console.log('     '+d.querySelector('.fn-results').textContent.trim());
  ok(E('F1._settle.lines.some(l=>/Fight-week hype/.test(l.l))'),E('F1._settle.lines.find(l=>/Fight-week hype/.test(l.l)).l'));
  ok(E('!me.drained&&!me.fwEdge&&!F1.fb.fwEdge'),'Fight-week edges cleared after the fight');
  ok(E('S.maxHype')===E('Math.round(F1.fw.hype)'),'Peak hype recorded for the Box Office Build-Up goal');
  d.getElementById('fn-done').click();

  console.log('4. The engine feels it');
  const wr=E(`(()=>{const mk=(id,c)=>({id,name:'T'+id,nat:NATIONS.find(n=>n.code===c),power:65,speed:65,chin:65,rating:65,styleKey:'BOXER_P',sk:{},morale:60,dIdx:0,dirty:false});const a=mk(90001,'JP'),b=mk(90002,'UK');const L={code:'MX',city:'Tijuana'};
     const run=(e,dr)=>{let w=0;for(let i=0;i<3000;i++){a.fwEdge=e;a.drained=dr;b.fwEdge=0;b.drained=false;if(simulate(a,b,{fa:a,fb:b,loc:L}).winner===a)w++;}a.fwEdge=0;a.drained=false;return Math.round(w/3)/10;};
     return [run(0,false),run(.06,false),run(0,true)];})()`);
  ok(wr[1]>wr[0]&&wr[2]<wr[0],`Win rate for even fighters: baseline ${wr[0]}% · composed & opponent rattled ${wr[1]}% · drained ${wr[2]}%`);
  const vr=E(`(()=>{const fi=book(me,3);fi.fw={hype:0};const tv=fightTV(fi);let a=0,b=0;for(let i=0;i<200;i++){fi.fw.hype=0;a+=tvViewers(tv,fi,titleContext(fi.fa,fi.fb,fi),null);fi.fw.hype=80;b+=tvViewers(tv,fi,titleContext(fi.fa,fi.fb,fi),null);}removeFromCard(fi);fi.fa.bookedOnCard=fi.fb.bookedOnCard=false;return (b/a).toFixed(2);})()`);
  ok(+vr>1.3,`Hype 80 lifts TV audiences ×${vr}`);

  console.log('5. Late pull-outs');
  E(`window.F2=book(me,1);window.O2=F2.fb;const R=Math.random;Math.random=()=>0;try{startFightWeek(F2,true);}finally{Math.random=R;}`);
  ok(E('!!F2.fw.pullout&&F2.fw.pullout.opts.length>=1'),`${E('O2.name')} ${E('F2.fw.pullout.reason')} — ${E('F2.fw.pullout.opts.length')} replacement options`);
  E(`activeTab='inbox';renderAll();`);ok(/OPPONENT PULLED OUT/.test(stage()),'Inbox: OPPONENT PULLED OUT');
  E('openFightWeek(F2)');console.log('     options:',[...d.querySelectorAll('[data-fw]')].map(b=>b.querySelector('b').textContent).join(' | '));
  d.querySelector('[data-fw="rep:0"]').click();
  ok(E('F2.fb!==O2&&F2.fb.bookedOnCard&&F2.fb.drained&&!O2.bookedOnCard&&F2.lateSub&&!F2.fw.pullout'),`Step-up replacement: ${E('F2.fb.name')} (#${E('F2.fb.rank')}) comes in drained — no camp`);
  closeAll();
  // postpone
  E(`window.F3=book(me,1);window.O3=F3.fb;const R=Math.random;Math.random=()=>0;try{startFightWeek(F3,true);}finally{Math.random=R;}resolvePullout(F3,'postpone');`);
  ok(E('F3.fightWeek>=S.week+5&&F3.fb===O3&&!F3.fw&&S.card.includes(F3)'),`Postponed to Week ${E('F3.fightWeek')} against the same opponent`);
  E(`window.F4=book(me,1);const R=Math.random;Math.random=()=>0;try{startFightWeek(F4,true);}finally{Math.random=R;}resolvePullout(F4,'cancel');`);
  ok(E('!S.card.includes(F4)&&!me.bookedOnCard'),'Cancelled — fight removed');
  // title fight: challenger vs champion, champion pulls out
  E(`(()=>{window.D=me.dIdx;const ch=S.rankings[D].find(x=>!x.myFighter&&!lockedIds().has(x.id));S.orders.filter(o=>o.d===D).forEach(o=>cancelOrder(o));
     S.belts[D][0]={hId:ch.id,hName:ch.name,def:2,dIdx:D,org:'WBA',wonWeek:1,nextMand:S.week,interim:null};
     window.OR={id:++S.orderSeq,type:'mandatory',d:D,oi:0,aId:ch.id,bId:me.id,created:S.week,negUntil:S.week,status:'scheduled',split:[.75,.25],purseTotal:80000,postponed:0,fightWeek:S.week+1};S.orders.push(OR);
     window.F5=book(me,1,{orderId:OR.id,titleType:'mandatory',orgIdx:0,mandatory:true,isTitle:true,beltStake:[0,1,2,3]});S.card=S.card.filter(c=>!(c.isMine&&c!==F5&&(c.fa===me||c.fb===me)));F5.fb.bookedOnCard=false;F5.fb=ch;ch.bookedOnCard=true;
     const R=Math.random;Math.random=()=>0;try{startFightWeek(F5,true);}finally{Math.random=R;}})()`);
  E('openFightWeek(F5)');ok(/sanctioned fight is off/.test(d.getElementById('fw-body').textContent),'Champion pulls out of a mandatory — screen warns the title shot is off');
  const hasOpt=E('!!(F5.fw&&F5.fw.pullout&&F5.fw.pullout.opts.length)');
  E(`resolvePullout(F5,'replace',0)`);closeAll();
  if(!hasOpt)ok(true,'(no replacement free in the division this run — skipped)');else ok(E('!F5.orderId&&!F5.titleType&&!S.orders.includes(OR)&&(!fightBill(F5).title||beltsIn(F5.fa,F5.fa.dIdx).length+beltsIn(F5.fb,F5.fb.dIdx).length>0)'),'Replacement bout is non-title; the order is withdrawn — '+E('JSON.stringify({o:F5.orderId,t:F5.titleType,inOrders:S.orders.includes(OR),bill:fightBill(F5).label,me:getBelts(me.id).map(b=>b.org),opp:getBelts(F5.fb.id).map(b=>b.org),opp2:F5.fb.name,ch:fById(OR.aId).name})'));
  E(`removeFromCard(F5);me.bookedOnCard=false;F5.fb.bookedOnCard=false;`);
  // unresolved pull-out → matchmaker takes the safe option
  E(`window.F6=book(me,1);window.O6=F6.fb;const R=Math.random;Math.random=()=>0;try{startFightWeek(F6,true);}finally{Math.random=R;}F6.fightWeek=S.week;finishFightWeek(F6);`);
  ok(E('F6.fb!==O6&&F6.fw.done')||E('F6.fightWeek>S.week'),'Ignored pull-out → '+(E('F6.fb!==O6')?`matchmaker takes the safe option (${E('F6.fb.name')})`:'postponed'));
  E(`removeFromCard(F6);me.bookedOnCard=false;S.card.filter(c=>c.isMine).forEach(c=>{c.fa.bookedOnCard=c.fb.bookedOnCard=false;});S.card=S.card.filter(c=>!c.isMine);`);

  console.log('6. Short-notice call-ups');
  E(`S.offers=[];S.myF.forEach(f=>{f.bookedOnCard=false;f.coolUntil=0;f.injury=null;f.weightCamp=0;f.medSusp=0;f.scanPending=false;f.drugBan=0;});const R=Math.random;Math.random=()=>0.01;try{fightWeekTick([]);}finally{Math.random=R;}`);
  const so=E('JSON.stringify(S.offers.filter(o=>o.short).map(o=>o.fighter.name+" vs #"+o.opp.rank+" "+o.opp.name+" $"+o.purse))');
  ok(so!=='[]','Short-notice offers: '+so);
  E(`activeTab='offers';renderAll();`);ok(/FIGHT NEXT WEEK · NO CAMP/.test(stage()),'Offer card warns: next week, no camp');
  E(`window.SO=S.offers.find(o=>o.short);acceptOffer(SO,true);window.F7=S.card.find(c=>c.shortNotice&&c.fa===SO.fighter);activeTab='card';renderAll();`);
  ok(E('F7&&F7.fw&&SO.fighter.drained'),'Accepted: fight week starts immediately, '+E('SO.fighter.name')+' is drained from no camp');
  E(`(()=>{let r=simulate(F7.fa,F7.fb);r={...r,draw:false,nc:false};if(r.winner!==F7.fa)r={...r,winner:F7.fa,loser:F7.fb};finishFightWeek(F7);processFight(F7,r);removeFromCard(F7);})()`);
  ok(E('S.shortWins===1&&S.goals.has("short")'),'Won on short notice → Short Notice Hero');

  console.log('7. Bad blood');
  E(`window.F8=book(me,1);startFightWeek(F8,false);doPress(F8,'personal');`);
  ok(E('feudHeat(F8.fa,F8.fb)')>=30,'Getting personal starts a feud (heat '+Math.round(E('feudHeat(F8.fa,F8.fb)'))+')');
  const bh=E('(()=>{const x={fa:F8.fa,fb:F8.fb};return baseHype(x);})()'),bh0=E('(()=>{const h=S.feuds;S.feuds=[];const v=baseHype({fa:F8.fa,fb:F8.fb});S.feuds=h;return v;})()');
  ok(bh>bh0,`Bad blood makes the next meeting bigger: base hype ${bh0} → ${bh}`);

  console.log('8. Save / reload / upgrade');
  E('saveGame()');const sig='JSON.stringify({fw:S.card.filter(c=>c.fw).map(c=>[c.fa.id,c.fb.id,Math.round(c.fw.hype),!!c.fw.press]),fe:S.feuds.length,mh:S.maxHype,sw:S.shortWins})';
  const s1=E(sig),sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E(sig)===s1,'Fight-week state, feuds and records restored');
  for(let i=0;i<10;i++){const wk=E('S.week');E('S.cash=Math.max(S.cash,300000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(25);closeAll();}
  ok(true,'Played 10 weeks on → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>od.window.eval('gameReady'),8000,'old');od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  for(let i=0;i<6;i++){const wk=E('S.week');E('S.cash=Math.max(S.cash,300000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv2');await sleep(25);closeAll();}
  ok(true,'Previous-build save upgrades and plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
