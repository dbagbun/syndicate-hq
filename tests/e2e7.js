// Iron Syndicate storyline tests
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
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){d.querySelector('[data-roster="classic"]')?.click();g.click();}return E('gameReady');},8000,'init');
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const stage=()=>d.getElementById('stage').textContent;
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.me=S.myF[0];S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=6;});window.injure=()=>{};window.campRisk=()=>0;`);

  console.log('1. Chapter 1: The Newcomer');
  ok(E('S.story.act===1&&S.story.calls.length===0'),'Story starts in Chapter 1');
  await adv();
  ok(E('S.story.calls.some(c=>c.type==="intro")'),'Week 2: Cyrus Vane calls');
  E(`setTab('home')`);
  ok(/Cyrus Vane is on the line/.test(stage()),'The call is at the top of Home → This week');
  const btn=[...d.querySelectorAll('[data-hb]')].find(b=>/take your belts/.test(b.textContent));
  btn.click();
  ok(E('S.story.heat===12&&S.story.log[0].you.includes("take your belts")'),'Answered: "We\'ll see who\'s small…" — heat 12, reply: '+E('S.story.log[0].reply'));
  E(`setTab('rivalry')`);
  ok(/Chapter 1: The Newcomer/.test(stage())&&d.querySelector('.war-bar')&&/Iron Syndicate fighters/.test(stage()),'Iron Syndicate page: chapter, heat, war bar, conversation log, his roster');

  console.log('2. First blood');
  E(`window.ir=ironFighters()[0];ir.dIdx=me.dIdx;ir.coolUntil=0;ir.bookedOnCard=false;rebuildR();
     S.card=S.card.filter(c=>!c.isMine);S.myF.forEach(f=>f.bookedOnCard=false);
     window.F1={fa:me,fb:ir,purse:30000,isMine:true,isTitle:false,venue:null,fightWeek:S.week,campWeeks:4};S.card.push(F1);me.bookedOnCard=ir.bookedOnCard=true;`);
  ok(E('isIronFight(F1)&&fightChips(F1,fightBill(F1)).includes("SYNDICATE WAR")'),'Fights against his fighters carry a ⚔ SYNDICATE WAR chip');
  ok(E('baseHype(F1)>=12'),'…and start with extra hype ('+E('baseHype(F1)')+')');
  E(`(()=>{let r=simulate(me,ir);r={...r,draw:false,nc:false};if(r.winner!==me)r={...r,winner:me,loser:ir};processFight(F1,r);removeFromCard(F1);})()`);
  ok(E('S.story.war.me>=5&&S.story.flags.beatIron===1&&S.goals.has("vane1")'),'Beat an Iron fighter → war points, "Message Sent" goal');
  E('S.story.calls=[]');

  console.log('3. Chapter 2: Cold War');
  E(`me.coolUntil=0;me.bookedOnCard=false;window.ir2=ironFighters().find(f=>f!==ir)||ir;ir2.dIdx=me.dIdx;ir2.coolUntil=0;ir2.bookedOnCard=false;ir2.injury=null;rebuildR();storyTick([]);`);
  ok(E('S.story.act===2'),'Chapter 2 begins after beating an Iron fighter');
  const cp=E('JSON.stringify(S.story.calls.find(c=>c.type==="copromo")||null)');
  ok(cp!=='null','Vane proposes a co-promotion: '+(cp!=='null'?JSON.parse(cp).text.slice(0,110)+'…':''));
  if(cp!=='null'){
    E(`storyChoice(S.story.calls.find(c=>c.type==="copromo").id,'yes')`);
    ok(E('S.card.some(c=>c.coPromo)'),'Accepted — co-promoted fight booked: '+E('(c=>c.fa.name+" vs "+c.fb.name+", wk "+c.fightWeek+", $"+c.purse)(S.card.find(c=>c.coPromo))'));
    const lines=E(`(()=>{const f=S.card.find(c=>c.coPromo);let r=simulate(f.fa,f.fb);const s=settleFight(f,r);f._settle=null;return s.lines.map(l=>l.l).join(' | ');})()`);
    ok(/Co-promotion/.test(lines),'Settlement includes your half of the co-promoted event');
  }
  console.log('4. Dirty tricks');
  const runMove=m=>E(`(()=>{S.story.calls=[];S.story.cd.move=0;const P=pick;window.pick=a=>a.includes('${m}')?'${m}':P(a);const R=Math.random;Math.random=()=>0.01;try{storyTick([]);}finally{Math.random=R;window.pick=P;}return JSON.stringify(S.story.calls.find(c=>c.type==='${m}')||null);})()`);
  let c=runMove('venue');ok(c!=='null','Venue: '+JSON.parse(c).text);
  E(`storyChoice(S.story.calls[0].id,'fine')`);
  ok(E('storyVenueBlocked(bestVenue())'),`${E('bestVenue().name')} is off-limits for 6 weeks — it disappears from Promote Event`);
  E('openPromote()');ok(![...d.querySelectorAll('#promo-body .vc-name')].some(x=>x.textContent===E('bestVenue().name')),'Promote Event venue list excludes it');d.getElementById('promo-bg').classList.remove('on');
  c=runMove('smear');const rep0=E('S.rep');E(`storyChoice(S.story.calls[0].id,'ignore')`);ok(E('S.rep')===rep0-4,'Smear ignored → reputation −4');
  c=runMove('bidwar');E(`storyChoice(S.story.calls[0].id,'bring')`);
  ok(E('storyBidWar()&&(()=>{let n=0;for(let i=0;i<20;i++){const o={aId:me.id,bId:ir.id,purseTotal:80000,oi:0,d:me.dIdx,type:"mandatory"};if(rivalBids(o).some(b=>b.name==="Iron Syndicate"))n++;}return n===20;})()'),'Bidding war: Iron Syndicate now bids in every purse bid for 12 weeks');
  E(`acceptTV(tvOfferFor(netById('pulse')))`);c=runMove('network');const rel0=E('S.tv.rel.pulse');E(`storyChoice(S.story.calls[0].id,'ignore')`);
  ok(E('S.tv.rel.pulse')===rel0-12,'Network pressure ignored → Pulse+ relationship −12');
  E('S.myF.forEach(f=>{f.starPower=50;})');c=runMove('poach');
  ok(c!=='null'&&E('S.poach.some(p=>p.by==="Iron Syndicate")'),'Poach: '+(c!=='null'?JSON.parse(c).text:''));
  E(`storyChoice(S.story.calls[0].id,'leave');S.poach=[];S.myF.forEach(f=>f.leavingTo=null);`);

  console.log('5. Chapter 3: The Showdown');
  E(`S.card.filter(c=>c.isMine).forEach(c=>{c.fa.bookedOnCard=c.fb.bookedOnCard=false;});S.card=S.card.filter(c=>!c.isMine);S.myF.forEach(f=>{f.coolUntil=0;f.injury=null;f.bookedOnCard=false;});
     S.story.calls=[];S.story.war.me=40;S.story.cd.move=999;storyTick([]);`);
  ok(E('S.story.act===3'),'War score pulls clear → Chapter 3');
  const sc=E('JSON.stringify(S.story.calls.find(c=>c.type==="showdown")||null)');
  ok(sc!=='null','The challenge: '+(sc!=='null'?JSON.parse(sc).text:''));
  E(`storyChoice(S.story.calls.find(c=>c.type==="showdown").id,'shake');window.SD=S.card.find(c=>c.showdown);`);
  ok(E('!!SD&&SD.stake>0&&isIron(SD.fb)'),`Showdown booked: ${E('SD.fa.name')} vs ${E('SD.fb.name')}, week ${E('SD.fightWeek')}, ${E('money(SD.stake)')} side bet`);
  E(`setTab('card')`);ok(/THE SHOWDOWN/.test(stage()),'Poster: ⚔ THE SHOWDOWN chip');
  E(`(()=>{const R=Math.random;Math.random=()=>0;try{startFightWeek(SD,true);}finally{Math.random=R;}})()`);
  ok(E('!SD.fw.pullout')&&E('SD.fw.hype>=30'),'No late pull-outs in the Showdown; base hype '+E('SD.fw.hype'));
  const ironN=E('ironFighters().length'),pow=E('S.rival.power');
  E(`(()=>{window.SDR=simulate(SD.fa,SD.fb);SDR={...SDR,draw:false,nc:false};if(SDR.winner!==SD.fa)SDR={...SDR,winner:SD.fa,loser:SD.fb};window.SDS=settleFight(SD,SDR);processFight(SD,SDR);removeFromCard(SD);})()`);
  ok(E('SDS.lines.some(l=>/Side bet/.test(l.l)&&l.v===SD.stake)'),'Settlement: + side bet won');
  ok(E('S.story.act===4&&S.story.flags.slayer&&S.goals.has("slayer")'),'Chapter 4: After the Fall — Syndicate Slayer goal');
  ok(E('S.rival.power')<pow&&E('ironFighters().length')<ironN,`Iron Syndicate weakened: power ${pow}→${E('S.rival.power')}, ${ironN-E('ironFighters().length')} fighters released to free agency`);
  ok(E('S.story.calls.some(c=>c.type==="aftermath")'),'Vane\'s parting call: '+E('S.story.calls[0].text.slice(0,90)')+'…');
  // the losing branch
  E(`(()=>{S.story.act=3;S.story.flags.slayer=false;S.story.calls=[];S.story.cd.showdown=0;S.myF.forEach(f=>{f.coolUntil=0;f.bookedOnCard=false;});storyTick([]);})()`);
  const sc2=E('S.story.calls.find(c=>c.type==="showdown")?1:0');
  if(sc2){E(`storyChoice(S.story.calls.find(c=>c.type==="showdown").id,'shake');window.SD2=S.card.find(c=>c.showdown);`);
    const cash0=E('S.cash');
    E(`(()=>{let r=simulate(SD2.fa,SD2.fb);if(r.winner===SD2.fa)r={...r,draw:false,nc:false,winner:SD2.fb,loser:SD2.fa};processFight(SD2,r);removeFromCard(SD2);})()`);
    ok(E('S.story.act===3&&S.story.cd.showdown===S.week+26&&S.story.calls.some(c=>c.type==="loss")')&&E('S.finLog.some(f=>/Showdown side bet/.test(f.msg)&&f.amt<0)'),'Losing branch: side bet paid, Vane gloats, rematch challenge in 26 weeks');
  } else ok(false,'second showdown challenge');

  console.log('6. Stealing his fighters');
  E(`(()=>{window.tgt=ironFighters()[0];tgt.contract={until:S.week+4};tgt.mgr={type:'oldsch',name:'T M',rel:50};S.story.calls=[];while(S.myF.length>7)departFighter(S.myF[S.myF.length-1],null);openDeal(tgt,'poach');})()`);
  const set=(id,v)=>{const s=d.getElementById(id);s.value=v;s.dispatchEvent(new w.Event('input'));};
  set('dl-bonus',d.getElementById('dl-bonus').max);set('dl-cut',15);set('dl-wage',d.getElementById('dl-wage').max);
  const w0=E('S.story.war.me');for(let i=0;i<4&&d.getElementById('dl-go');i++)d.getElementById('dl-go').click();
  ok(E('tgt.myFighter')&&E('S.story.war.me')===w0+4&&E('S.story.calls.some(c=>c.type==="stolen")'),'Signed '+E('tgt.name')+' away from Iron Syndicate → +4 war points, Vane calls: '+E('(S.story.calls.find(c=>c.type==="stolen")||{text:""}).text.slice(0,70)'));
  closeAll();

  console.log('7. Save, reload, upgrade');
  E('saveGame()');const sig='JSON.stringify({a:S.story.act,h:S.story.heat,w:S.story.war,c:S.story.calls.length,l:S.story.log.length,r:S.story.results.length,f:S.story.flags})';
  const s1=E(sig),sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E(sig)===s1,'Story state restored');
  for(let i=0;i<12;i++)await adv();
  ok(true,'Played 12 more weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>od.window.eval('gameReady'),8000,'old');od.window.eval('saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E(`setTab('rivalry')`);ok(/Chapter 1/.test(d.getElementById('stage').textContent),'Previous-build save upgraded — story starts at Chapter 1');
  for(let i=0;i<4;i++)await adv();
  ok(E('S.story.calls.length+S.story.log.length')>=1,'…and Vane calls within a few weeks');
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
