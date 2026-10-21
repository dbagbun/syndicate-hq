// Chapter 5 tests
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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const stage=()=>d.getElementById('stage').textContent;
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;});`);

  console.log('1. After the Fall');
  E(`S.story.act=4;S.story.act4Week=S.week-16;S.story.calls=[];S.story.flags.slayer=true;storyTick([]);`);
  ok(E('S.story.calls.some(c=>c.type==="vanetip")'),'Vane calls with a warning: '+E('S.story.calls.find(c=>c.type==="vanetip").text.slice(0,80)')+'…');
  E(`storyChoice(S.story.calls.find(c=>c.type==="vanetip").id,'thanks')`);
  ok(E('S.story.log[0].reply.includes("Beat her")'),'Answered: '+E('S.story.log[0].reply'));

  console.log('2. Chapter 5: The Protégé');
  E(`S.story.act4Week=S.week-22;storyTick([]);window.H=heir();`);
  ok(E('S.story.act===5&&!!H&&H.heir&&H.stable==="Kross Promotions"'),`Kross Promotions launches with ${E('krossFighters().length')} fighters; the Heir is ${E('H.name')} (${E('H.wins')}-0, rating ${E('H.rating')}, potential ${E('H.pot')}, ${E('DIVS[H.dIdx].name')})`);
  ok(E('S.story.calls.some(c=>c.caller==="nadia"&&c.type==="intro")'),'Nadia Kross introduces herself');
  E(`setTab('home')`);ok(/Nadia Kross is on the line/.test(stage()),'Home → This week shows her call');
  E(`storyChoice(S.story.calls.find(c=>c.type==="intro").id,'scraps')`);
  ok(E('S.story.kross.heat===12'),'Answered "Vane\'s leftovers" → heat 12, reply: '+E('S.story.log[0].reply'));
  E(`setTab('rivalry')`);
  ok(/Chapter 5: The Protégé/.test(stage())&&/The Heir/.test(stage())&&/Before her: Iron Syndicate/.test(stage())&&d.querySelector('.vane-mono').textContent==='NK','Rivals page: Nadia\'s panel, the new war, the Heir, her roster — Vane\'s history below');

  console.log('3. Her moves');
  const runMove=m=>E(`(()=>{S.story.calls=[];S.story.kross.cd=0;S.story.kross.cdHeir=S.week+99;const P=pick;window.pick=a=>a.includes('${m}')?'${m}':P(a);const R=Math.random;Math.random=()=>0.01;try{chapter5Tick([]);}finally{Math.random=R;window.pick=P;}return JSON.stringify(S.story.calls.find(c=>c.type==='${m}')||null);})()`);
  let c=runMove('sweep');ok(c!=='null','Free-agent sweep: '+JSON.parse(c).text);
  const ids=JSON.parse(c).data.ids;E(`storyChoice(S.story.calls[0].id,'let')`);
  ok(E(`[${ids}].every(i=>fById(i).stable==="Kross Promotions")`),'Let her → both sign with Kross Promotions');
  E(`acceptTV(tvOfferFor(netById('vanguard')));window.F0=S.tv.deal.fights;`);c=runMove('network');E(`storyChoice(S.story.calls[0].id,'add')`);
  ok(E('S.tv.deal.fights===F0+1'),'Network play: matched her — one more fight owed to Vanguard');
  E(`S.tv.deal=null;S.academy.level=1;const a=newAmateur();a.age=19;a.star=10;S.academy.squad.push(a);window.AM=a;`);
  c=runMove('raid');ok(c!=='null'&&E('S.academy.calls.some(x=>x.id===AM.id&&x.by==="Kross Promotions")'),'Academy raid: '+JSON.parse(c).text);
  E(`amCall(S.academy.calls.find(x=>x.id===AM.id),'go')`);
  ok(E('S.fighters.some(f=>f.name===AM.name&&f.stable==="Kross Promotions")'),'Let him go → '+E('AM.name')+' turns pro with Kross Promotions');
  E(`(()=>{const kf=krossFighters().find(k=>!k.heir);const me=S.myF.find(f=>freeMine(f));kf.dIdx=me.dIdx;kf.bookedOnCard=false;kf.coolUntil=0;rebuildR();window.ME=me;window.KF=kf;})()`);
  c=runMove('callout');ok(c!=='null','Call-out: '+(c!=='null'?JSON.parse(c).text:''));
  if(c!=='null'){E(`storyChoice(S.story.calls[0].id,'yes');window.CF=S.card.find(x=>x.krossCallout);`);
    ok(E('!!CF&&fightChips(CF,fightBill(CF)).includes("KROSS RIVALRY")'),`Booked: ${E('CF.fa.name')} vs ${E('CF.fb.name')} — ⚔ KROSS RIVALRY chip, purse ${E('money(CF.purse)')}`);
    const k0=E('S.story.kross.me');E(`(()=>{let r=simulate(CF.fa,CF.fb);r={...r,draw:false,nc:false};if(r.winner!==CF.fa)r={...r,winner:CF.fa,loser:CF.fb};processFight(CF,r);removeFromCard(CF);})()`);
    ok(E('S.story.kross.me')===k0+5,'Win → +5 in the war against Kross');}

  console.log('4. The Heir');
  E(`S.card.filter(x=>x.isMine).forEach(x=>{x.fa.bookedOnCard=x.fb.bookedOnCard=false;});S.card=S.card.filter(x=>!x.isMine);S.myF.forEach(f=>{f.coolUntil=0;f.bookedOnCard=false;f.injury=null;});
     S.story.calls=[];S.story.kross.cd=S.week+99;S.story.kross.cdHeir=0;H.rank=2;H.bookedOnCard=false;H.coolUntil=0;chapter5Tick([]);`);
  const hc=E('JSON.stringify(S.story.calls.find(c=>c.type==="heir")||null)');
  ok(hc!=='null','The challenge: '+(hc!=='null'?JSON.parse(hc).text:''));
  E(`storyChoice(S.story.calls.find(c=>c.type==="heir").id,'accept');window.HF=S.card.find(x=>x.heirFight);`);
  ok(E('!!HF&&fightChips(HF,fightBill(HF)).includes("THE HEIR")'),`Booked: ${E('HF.fa.name')} vs ${E('HF.fb.name')}${E('HF.catchweight')?' (catchweight)':''} — 👑 THE HEIR`);
  E(`(()=>{const R=Math.random;Math.random=()=>0;try{startFightWeek(HF,true);}finally{Math.random=R;}})()`);
  ok(E('!HF.fw.pullout&&HF.fw.hype>=30'),'No pull-outs; base hype '+E('HF.fw.hype'));
  const kn=E('krossFighters().length');
  E(`(()=>{let r=simulate(HF.fa,HF.fb);r={...r,draw:false,nc:false};if(r.winner!==HF.fa)r={...r,winner:HF.fa,loser:HF.fb};processFight(HF,r);removeFromCard(HF);})()`);
  ok(E('S.story.act===6&&S.story.flags.heirBeaten&&S.goals.has("heir")'),'Chapter 6: Empire — "The Protégé Falls" goal');
  ok(E('krossFighters().length===0&&!H.stable')&&kn>0,`Kross Promotions folds — ${kn} fighters released, the Heir included`);
  ok(E('legacyRows().some(r=>/Heir/.test(r.l)&&r.pts===70)'),'Legacy +70 for beating the Heir');
  ok(E('S.story.calls.some(c=>c.type==="fold")'),'Nadia\'s last call: '+E('S.story.calls.find(c=>c.type==="fold").text.slice(0,80)')+'…');
  // losing branch
  E(`(()=>{S.story.act=5;S.story.flags.heirBeaten=false;S.story.calls=[];H.stable='Kross Promotions';H.heir=true;H.contract={until:S.week+200};H.rank=1;H.coolUntil=0;H.bookedOnCard=false;S.story.kross.cdHeir=0;S.myF.forEach(f=>{f.coolUntil=0;f.bookedOnCard=false;});chapter5Tick([]);})()`);
  if(E('S.story.calls.some(c=>c.type==="heir")')){
    E(`storyChoice(S.story.calls.find(c=>c.type==="heir").id,'accept');window.HF2=S.card.find(x=>x.heirFight);(()=>{let r=simulate(HF2.fa,HF2.fb);if(r.winner===HF2.fa)r={...r,draw:false,nc:false,winner:HF2.fb,loser:HF2.fa};processFight(HF2,r);removeFromCard(HF2);})()`);
    ok(E('S.story.act===5&&S.story.kross.cdHeir===S.week+26&&S.story.calls.some(c=>c.type==="heirwin")'),'Losing branch: the Heir wins, Nadia offers another go in 26 weeks');
  } else ok(false,'second Heir challenge');

  console.log('5. Save, reload, upgrade');
  E('saveGame()');const sig='JSON.stringify({a:S.story.act,k:S.story.kross,h:S.story.heirId,c:S.story.calls.map(c=>c.caller+c.type)})';
  const s1=E(sig),sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E(sig)===s1,'Chapter 5 state restored');
  for(let i=0;i<10;i++)await adv();ok(true,'Played 10 weeks on → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('S.story.act=4;S.story.flags.slayer=true;S.story.cd.vane=S.week-5;saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  for(let i=0;i<4;i++)await adv();
  ok(E('S.story.act>=4'),'A save already in Chapter 4 picks up the new chapter (act '+E('S.story.act')+')');
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
