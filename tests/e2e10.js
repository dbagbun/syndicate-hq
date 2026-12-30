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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg','promo-bg','pf-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;});`);

  console.log('1. Hometowns and support');
  ok(E('S.fighters.every(f=>{const h=hometown(f);return h.city&&h.code})'),'Every fighter has a hometown, e.g. '+E('(()=>{const f=S.fighters.find(f=>f.nat.code==="MX");return f.name+" — "+hometown(f).city})()'));
  ok(E(`(()=>{const f=S.fighters[0];const o=f.nat;f.nat=NATIONS.find(n=>n.code==="CU");f.hometown=null;const h=hometown(f);const r=h.city==="Miami"&&h.code==="US"&&support(f,{code:'US',city:'Miami'})===1;f.nat=o;f.hometown=null;return r})()`),'Cuban fighters fight at home in Miami');
  ok(E(`(()=>{const f={nat:NATIONS.find(n=>n.code==="PR"),hometown:'San Juan'};return support(f,{code:'US',city:'New York'})===.7&&support(f,{code:'PR',city:'Bayamón'})===.7&&support(f,{code:'UK',city:'London'})===0})()`),'Puerto Ricans travel well to New York; strangers in London');

  console.log('2. Home advantage in the ring');
  const r=JSON.parse(E(`(()=>{const mk=(id,c)=>({id,name:'Test '+id,wins:15,losses:2,rank:8,nat:NATIONS.find(n=>n.code===c),hometown:null,power:70,speed:70,chin:70,rating:70,styleKey:'BOXER_P',sk:{},morale:60,dIdx:0,dirty:false});
    const a=mk(9001,'MX'),b=mk(9002,'UK');let home=0,neu=0,dec=0,hd=0,nd=0,ndn=0,n=2000;
    for(let i=0;i<n;i++){const r=simulate(a,b,{fa:a,fb:b,loc:hometown(a)});if(!r.draw&&r.winner===a)home++;if(/Decision/.test(r.method)){dec++;if(r.winner===a)hd++;}}
    for(let i=0;i<n;i++){const r=simulate(a,b,{fa:a,fb:b,loc:{code:'JP',city:'Tokyo'}});if(!r.draw&&r.winner===a)neu++;if(/Decision/.test(r.method)){ndn++;if(r.winner===a)nd++;}}
    return JSON.stringify({home:home/n,neu:neu/n,dec:dec/n,hd:hd/dec,nd:nd/ndn})})()`));
  // home advantage lives on the judges' cards; about half of fights are stopped before they get there
  ok(r.hd>r.nd+.02&&r.home>r.neu&&r.home<.8,`Evenly matched: at home he wins ${Math.round(r.hd*100)}% of decisions vs ${Math.round(r.nd*100)}% on neutral ground (${Math.round(r.home*100)}% vs ${Math.round(r.neu*100)}% of all fights)`);

  console.log('3. Offers');
  E('S.offers=[];genOffers()');
  ok(E('S.offers.length>0&&S.offers.every(o=>o.loc&&o.loc.city)'),'Offers come with a location: '+E('S.offers.map(o=>o.loc.city+" ("+crowdTag(o.fighter,o.opp,o.loc).tag+")").join(", ")'));
  E(`(()=>{const o=S.offers[0];o.counter=false;o.forced=false;o.isRematch=false;o.homeTried=false;o.loc=hometown(o.opp);o.awayPrem=true;o.purse=11500;o.opp.starPower=0;o.fighter.starPower=60;})()`);
  E("setTab('offers')");await sleep(30);
  ok(d.querySelector('.of-loc')&&d.querySelector('[data-home]'),'Offer shows the location, crowd and a BRING IT HOME option');
  d.querySelector('[data-home]').click();await sleep(20);
  ok(E('S.offers[0].homeSwap&&S.offers[0].loc.city===hometown(S.offers[0].fighter).city&&S.offers[0].purse===8500'),'Bring it home: moved to '+E('S.offers[0].loc.city')+', purse $11,500 → '+E('S.offers[0].purse'));
  E('acceptOffer(S.offers[0],true)');
  ok(E('S.card.some(c=>c.isMine&&c.loc&&c.homeSwap===undefined&&c.loc.city===hometown(c.fa).city)'),'Signed fight keeps its location');

  console.log('4. Promote your own event');
  E("S.rep=40;");d.getElementById('promote-btn').click();await sleep(20);
  d.querySelector('#promo-body [data-vi]').click();const fi=d.querySelector('#promo-body [data-fi]');
  if(fi){fi.click();await sleep(10);
    ok(d.querySelectorAll('[data-loc]').length>=2,'Pick where: '+[...d.querySelectorAll('[data-loc]')].map(b=>b.textContent.trim()).join(' | '));
    const before=d.getElementById('promo-confirm').textContent;
    const vegas=[...d.querySelectorAll('[data-loc]')].find(b=>/Las Vegas/.test(b.textContent));
    if(vegas){vegas.click();await sleep(10);ok(/Vegas prices/.test(d.getElementById('promo-confirm').textContent),'Vegas: '+d.getElementById('promo-confirm').textContent.match(/Vegas prices[^R]*/)[0].trim());}
    d.querySelector('[data-loc="0"]').click();await sleep(10);
    ok(/local hero/.test(d.getElementById('promo-confirm').textContent),'Hometown: '+d.getElementById('promo-confirm').textContent.match(/local hero[^%]*%[^R]*/)[0].trim());
    const n=E('S.card.length');d.getElementById('promo-go').click();await sleep(10);
    ok(E('S.card.length')===n+1&&E('S.card[S.card.length-1].loc.city===hometown(S.card[S.card.length-1].fa).city'),'Show booked in '+E('S.card[S.card.length-1].venue.name+", "+S.card[S.card.length-1].loc.city'));
  }else ok(false,'no fight to promote');
  closeAll();

  console.log('5. Fight night');
  const f=E(`(()=>{const c=S.card.filter(c=>c.isMine);return S.card.indexOf(c[c.length-1])})()`);
  E(`(()=>{const c=S.card[${f}];const me=c.fa.myFighter?c.fa:c.fb,op=me===c.fa?c.fb:c.fa;if(['US','CU'].includes(op.nat.code)||op.nat.code===me.nat.code){op.nat=NATIONS.find(n=>n.code==='JP');op.hometown=null;}c.fa.campFocus='power';startHUD(c.fa,c.fb,c,()=>{});})()`);await sleep(30);
  ok(/LIVE FROM/.test(d.getElementById('hud-venue').textContent),'HUD: '+d.getElementById('hud-venue').textContent);
  d.getElementById('hud').classList.remove('on');
  const pf=E(`(()=>{try{const c=S.card[${f}];return locPF(c,c.fa,c.fb)}catch(e){return 'ERR '+e.message}})()`);
  ok(/LOCATION/.test(pf)&&/HOME/.test(pf),'Pre-fight shows location and crowd');
  // results
  E(`(()=>{const c=S.card[${f}];const me=c.fa.myFighter?c.fa:c.fb;let r;let g=0;do{r=simulate(c.fa,c.fb,c);}while((r.draw||r.winner!==me)&&g++<60);processFight(c,r);removeFromCard(c);})()`);
  ok(E('S.news.slice(0,12).some(n=>/Hero\'s welcome/.test(n.msg))'),'Win at home: '+E('S.news.find(n=>/Hero/.test(n.msg)).msg'));
  ok(E('S.myF.some(f=>f.hr&&f.hr.hw>=1)'),'Home/away record kept');
  // robbery
  E(`(()=>{const me=S.myF[0],o=S.fighters.find(x=>!x.myFighter&&x.nat.code!==me.nat.code);const L=hometown(o);const fight={fa:me,fb:o,isMine:true,purse:10000,loc:L};
    const r={winner:o,loser:me,method:'Split Decision',fa:me,fb:o,punchesA:{landed:180,thrown:500},punchesB:{landed:120,thrown:480},loc:L,lean:-1,judges:[],evts:[]};homeAfter(fight,r);})()`);
  ok(E('S.news[0].msg.startsWith("⚖ ROBBERY")'),E('S.news[0].msg').slice(0,90)+'…');

  console.log('6. Save and play on');
  E('saveGame()');const sv=w.localStorage.getItem('shq_save_v3');const locs=E('JSON.stringify(S.card.map(c=>c.loc&&c.loc.city))');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('JSON.stringify(S.card.map(c=>c.loc&&c.loc.city))')===locs,'Fight locations survive a reload');
  for(let i=0;i<14;i++)await adv();ok(true,'Played 14 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('S.offers=[];genOffers();saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('offers')");await sleep(20);
  ok(E('S.offers.every(o=>o.loc)')||!E('S.offers.length'),'Old save: offers get a location when shown');
  for(let i=0;i<6;i++)await adv();ok(true,'Old save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
