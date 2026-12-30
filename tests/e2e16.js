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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','cs-bg','promo-bg','pf-bg','wm-bg','camp-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('S.cash=Math.max(S.cash,400000);advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk,6000,'adv');await sleep(30);closeAll();};
  E(`window.injure0=injure;S.cash=400000;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;f.dirty=false;});window.withR=(x,fn)=>{const R=Math.random;Math.random=()=>x;try{return fn()}finally{Math.random=R}};
     window.ME=S.myF[0];window.OPP=S.fighters.find(x=>!x.myFighter&&x.dIdx===ME.dIdx&&!x.bookedOnCard);OPP.dirty=false;
     window.book=()=>{S.card=S.card.filter(c=>!c.isMine);S.myF.forEach(f=>f.bookedOnCard=false);ME.injury=null;ME.coolUntil=S.week;const f={fa:ME,fb:OPP,purse:20000,isMine:true,isTitle:false,venue:null,fightWeek:S.week+8,campWeeks:8,loc:{code:'US',city:'Atlantic City'}};S.card.push(f);ME.bookedOnCard=OPP.bookedOnCard=true;return f;};
     window.F=book();`);

  console.log('1. The camp planner');
  E("setTab('card')");await sleep(20);
  ok(!!d.querySelector('[data-campo]'),'Fight card has a CAMP button');
  d.querySelector('[data-campo]').click();await sleep(20);
  ok(d.getElementById('camp-bg').classList.contains('on')&&d.querySelectorAll('#camp-body [data-csite]').length===4&&d.querySelectorAll('#camp-body [data-cspar]').length===5,'Planner: 4 camp sites, 5 sparring partners, intensity and focus');
  const clk=async s=>{d.querySelector('#camp-body '+s).click();await sleep(15);};
  ok(d.querySelector('#camp-body [data-cspar="elite"]').disabled,'Ranked contender sparring needs a fight-town camp');
  await clk('[data-csite="altitude"]');await clk('[data-cspar="mimic"]');await clk('[data-cspar="speed"]');await clk('[data-cint="hard"]');await clk('[data-cfoc="power"]');
  ok(E('F.camp.site==="altitude"&&F.camp.spar.join()==="mimic,speed"&&F.camp.int==="hard"&&ME.campFocus==="power"&&F.camp.mimicStyle===(OPP.styleKey||"BOXER_P")'),'Altitude camp, style mimic + fast hands, hard intensity, power focus');
  ok(/\$2,400/.test(d.getElementById('camp-body').textContent),'Costs '+(d.querySelector('.camp-sum').textContent.match(/\$[\d,]+/)||[''])[0]+' a week — '+d.querySelector('.camp-sum').textContent.trim());
  await clk('[data-cspar="power"]');ok(E('F.camp.spar.length')===2,'Two partners at most');
  closeAll();E("renderAll()");await sleep(10);
  ok(/Altitude camp · Hard · 2 sparring · POWER focus/.test(d.getElementById('stage').textContent),'Poster shows the camp plan');

  console.log('2. Week by week');
  E('F.fightWeek=S.week+6');const c0=E('S.cash');E('withR(.99,campTick)');
  ok(c0-E('S.cash')===2400&&E('F.camp.wks')===1,'Camp week charged ($2,400) and counted');
  E('F.camp.site="fighttown";F.camp.siteWks=0;');E('openCamp(F)');await sleep(10);ok(!d.querySelector('#camp-body [data-cspar="elite"]').disabled,'At a fight-town camp the ranked contender is available');closeAll();
  E('F.camp.site="altitude";F.camp.siteWks=0;');

  console.log('3. On fight night');
  const eng=JSON.parse(E(`(()=>{F.camp.wks=6;F.camp.siteWks=6;const a=createFight(ME,OPP,F);const c=F.camp;F.camp=null;const b=createFight(ME,OPP,F);F.camp=c;const k=ME===F.fa?'a':'b';return JSON.stringify({sta:[Math.round(a.sides[k].maxSta),Math.round(b.sides[k].maxSta)],acc:[a.sides[k].accCamp.toFixed(3),b.sides[k].accCamp.toFixed(3)],mm:[a.sides[k].mm.toFixed(3),b.sides[k].mm.toFixed(3)]})})()`));
  ok(eng.sta[0]>eng.sta[1]&&eng.acc[0]>eng.acc[1]&&eng.mm[0]>eng.mm[1],`With camp vs without: stamina ${eng.sta.join(' vs ')}, accuracy ×${eng.acc.join(' vs ')}, style matchup ×${eng.mm.join(' vs ')}`);
  const wr=JSON.parse(E(`(()=>{if(!S.belts)return'{}';const mk=(id,c,my)=>({id,name:'T'+id,nat:NATIONS.find(n=>n.code===c),power:65,speed:65,chin:65,rating:65,styleKey:'BOXER_P',sk:{},morale:60,dIdx:0,dirty:false,myFighter:my});
    const a=mk(1,'JP',true),b=mk(2,'UK',false);const run=camp=>{let w=0;for(let i=0;i<2500;i++){if(simulate(a,b,{fa:a,fb:b,loc:{code:'MX',city:'Tijuana'},camp}).winner===a)w++;}return Math.round(w/25)};
    return JSON.stringify({none:run(null),full:run({site:'fighttown',spar:['mimic','elite'],int:'hard',wks:7,siteWks:7,mimicStyle:'BOXER_P'})})})()`));
  ok(wr.full>wr.none+3,`Equal fighters: no camp ${wr.none}% · fight-town camp, mimic + contender sparring, hard ${wr.full}%`);

  console.log('4. Hurt in camp');
  E('withR(.0001,campTick)');ok(E('!!F.camp.inj'),'Injury in sparring: '+E('INJURIES[F.camp.inj.key].name'));
  E("setTab('inbox')");await sleep(20);const st=d.getElementById('stage').textContent;
  ok(/HURT IN CAMP/.test(st)&&/ASK TO POSTPONE/.test(st)&&/FIGHT THROUGH IT/.test(st)&&/PULL OUT/.test(st),'Inbox: postpone, fight through it, or pull out');
  E('campInjuryChoice(F.camp.id,"fight")');ok(E('F.camp.hurt&&!F.camp.inj'),'Fighting through it');
  ok(E(`(()=>{const k=ME===F.fa?'a':'b';const a=createFight(ME,OPP,F).sides[k].camp;F.camp.hurt=false;const b=createFight(ME,OPP,F).sides[k].camp;F.camp.hurt=true;return a<b})()`),'…costs him power on the night');
  E('F.camp.hurt=false;F.camp.inj={key:"cut",exp:S.week+1};window.FW0=F.fightWeek;withR(.3,()=>campInjuryChoice(F.camp.id,"postpone"))');
  ok(E('F.fightWeek===FW0+5&&S.card.includes(F)'),'Postponed to Week '+E('F.fightWeek'));
  E('F.camp.inj={key:"hand",exp:S.week+1};withR(.9,()=>campInjuryChoice(F.camp.id,"postpone"))');
  ok(!E('S.card.includes(F)')&&E('!!ME.injury'),'Opponent won\'t wait: '+E('S.news.find(n=>/won\'t wait/.test(n.msg)).msg'));
  E('window.F=book();campOf(F).inj={key:"ribs",exp:S.week+1};window.R0=S.rep;campInjuryChoice(F.camp.id,"pull")');
  ok(!E('S.card.includes(F)')&&E('S.rep<=R0'),'Pulled out: '+E('S.news.find(n=>/pulls out/.test(n.msg)).msg'));
  E('window.F=book();campOf(F);F.camp.inj={key:"cut",exp:S.week};withR(.3,campTick)');ok(E('!F.camp.inj'),'Ignored: matchmaker asks to postpone');

  console.log('5. Word from the other camp');
  E('window.F=book();F.fightWeek=S.week+3;campOf(F).report=false;OPP.fwEdge=0;withR(.2,campTick)');
  ok(E('F.camp.report&&OPP.fwEdge!==0'),E('S.news.find(n=>/camp/.test(n.msg)&&/📰/.test(n.msg)).msg'));

  console.log('6. Save, reload, play on');
  E('window.F=book();F.camp={id:++S.decSeq,site:"retreat",spar:["power"],int:"light",wks:3,siteWks:3};saveGame()');const sv=w.localStorage.getItem('shq_save_v3');dom.window.close();
  dom=makeDom(html,sv);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c');
  ok(E('S.card.some(c=>c.camp&&c.camp.site==="retreat"&&c.camp.int==="light")'),'Camp plans survive a reload');
  for(let i=0;i<20;i++)await adv();ok(true,'Played 20 weeks → week '+E('S.week'));
  dom.window.close();
  let od=makeDom(oldHtml);await waitFor(()=>{const g=od.window.document.getElementById('su-go');if(g){od.window.document.querySelector('[data-roster="classic"]')?.click();g.click();}return od.window.eval('gameReady');},8000,'old');
  od.window.eval('S.offers=[];genOffers();if(S.offers[0])acceptOffer(S.offers[0],true);saveGame()');const os=od.window.localStorage.getItem('shq_save_v3');od.window.close();
  dom=makeDom(html,os);w=dom.window;d=w.document;E=x=>w.eval(x);
  await waitFor(()=>d.getElementById('splash-menu').classList.contains('on'),8000,'m2');d.getElementById('btn-continue').click();await waitFor(()=>E('gameReady'),5000,'c2');
  E("setTab('card')");await sleep(20);for(let i=0;i<8;i++)await adv();ok(true,'Old save plays on → week '+E('S.week'));
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
