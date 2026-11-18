// Plays full careers with a sensible bot and reports outcomes.
// usage: node botcareer.js <html> <diff> <careers> <years> [overrides-json]
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const [,,file,diff,N='4',YEARS='5',OV='']=process.argv;
const html=fs.readFileSync(file,'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,ms=20000){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(5);}throw new Error('timeout');}

const BOT=`
window.botWeek=function(){
  const cash=()=>S.cash;
  // story calls: first sensible answer
  (S.story&&S.story.calls||[]).slice().forEach(c=>{let ch=c.choices[0];if(/\\$/.test(ch.l)&&S.cash<60000)ch=c.choices[c.choices.length-1];if(c.type==='showdown'&&S.cash<(S.story.stake||0)*1.5)ch=c.choices[c.choices.length-1];try{storyChoice(c.id,ch.k);}catch(e){}});
  // career decisions
  (S.decisions||[]).slice().forEach(dc=>{const f=fById(dc.fid);if(!f)return;if(dc.type==='retire')decide(dc,f.age>=37?'retire':'continue');else decide(dc,S.cash>surgeryCost(dc)*3?'surgery':'rehab');});
  // contracts: re-sign anyone worth keeping, see off poachers when affordable
  const resign=f=>{const a=dealAsk(f,'resign');if(S.cash<a.bonus+6000)return false;if(a.bonus)ledger('Signing bonus — '+f.name,-a.bonus);giveContract(f,{bonus:a.bonus,cut:a.maxCut,wage:a.wage,fights:a.fights},a.maxCut);f.leavingTo=null;S.poach=S.poach.filter(p=>p.fid!==f.id);return true;};
  S.poach.slice().forEach(p=>{const f=fById(p.fid);if(!f||!f.myFighter)return;if(!(fighterValue(f)>6000&&resign(f)))resolvePoach(p);});
  S.myF.slice().forEach(f=>{if(f.contract&&(f.contract.fightsRemaining===0||f.leavingTo)&&f.age<36&&f.rating>=40)resign(f);});
  // sanctioning orders
  S.orders.filter(o=>o.status==='negotiating'&&orderPlayerSide(o)).forEach(o=>{try{orderAction(o,'sign');}catch(e){}});
  // licensing: pay for scans, and get unlicensed offers licensed or moved
  if(typeof takeScan==='function'){S.myF.filter(f=>f.scanPending&&S.cash>12000).forEach(f=>takeScan(f));
    S.offers.filter(o=>o.fighter.myFighter&&!offerLicensed(o)).forEach(o=>{const r=licence(o.fighter,offerLoc(o),o.fw);if(r.fix&&S.cash>r.cost*4)takeMedical(o.fighter,offerLoc(o));if(!offerLicensed(o))relocate(o);});}
  // offers: forced rematches and the best eligible offer per fighter
  S.offers.filter(o=>o.forced).forEach(o=>acceptOffer(o,true));
  const best={};S.offers.filter(o=>o.eligible&&!o.counter&&!o.forced).forEach(o=>{const k=o.fighter.id;if(!best[k]||o.purse>best[k].purse)best[k]=o;});
  Object.values(best).forEach(o=>{if(S.offers.includes(o)&&!o.fighter.bookedOnCard)acceptOffer(o,true);});
  // TV
  if(S.tv&&!S.tv.deal){if(S.tv.offers.length)acceptTV(S.tv.offers.slice().sort((a,b)=>b.fee*b.fights-a.fee*a.fights)[0]);else if(S.rep>=10&&S.week>=S.tv.shopCd)openTalks();}
  // sponsors
  getSponsors().forEach(s=>{if(S.cash>=s.fee*2+10000&&S.rep>=s.mR){if(s.fee)ledger('Signed: '+s.name,-s.fee);S.sponsors.push(s);recalcSp();}});
  // sign free agents while the stable is small
  if((S.myF.length<5&&S.cash>50000)||(S.myF.length<3&&S.cash>8000)){const fa=S.fighters.filter(f=>!f.myFighter&&!f.stable&&!f.injury&&(f.noTalksUntil||0)<=S.week&&f.age<=30).map(f=>({f,a:fighterAsk(f,'sign')})).filter(x=>x.a.bonus<S.cash/(S.myF.length<3?2.5:5)).sort((x,y)=>y.f.rating-x.f.rating)[0];
    if(fa){ledger('Signing bonus — '+fa.f.name,-fa.a.bonus);giveContract(fa.f,{bonus:fa.a.bonus,cut:fa.a.maxCut,wage:fa.a.wage,fights:fa.a.fights},fa.a.maxCut);fa.f.myFighter=true;fa.f.stable='Syndicate HQ';S.myF.push(fa.f);}}
  // training and camps
  S.myF.forEach(f=>{let g=0;while((f.trainPts||0)>0&&g++<20){const k=['power','speed','chin'].sort((a,b)=>f[a]-f[b])[0];const before=f.trainPts;spendTP(f,k);if(f.trainPts===before)break;}if(f.bookedOnCard&&!f.campFocus)f.campFocus='conditioning';});
  // staff once wealthy
  if(S.cash>150000){['head_trainer','team_doctor'].forEach(id=>S.staff.add(id));}
  // academy
  const A=S.academy;
  if(A&&!A.level&&S.rep>=20&&S.cash>90000){ledger('Academy',-ACAD[1].cost);A.level=1;holdTrials(true);}
  if(A&&A.level){
    while(A.trials.length&&A.squad.length<ACAD[A.level].cap){const t=A.trials.sort((a,b)=>b.potEst-a.potEst)[0];takeTrialist(A.trials.indexOf(t));}
    A.calls.slice().forEach(c=>{const a=A.squad.find(x=>x.id===c.id);if(!a)return;if(c.type==='poach')amCall(c,S.myF.length<8&&a.age>=18?'pro':S.cash>c.loyalty*3?'loyal':'go');else amCall(c,S.myF.length<8?'pro':'wait');});
    if(S.cash>30000)amEventsBetween(S.week,S.week+3).forEach(ev=>A.squad.forEach(a=>{if(!amEligible(a,ev)&&!(A.entries[ev.key]||[]).includes(a.id)&&S.cash>ev.fee*4)enterAm(ev.key,a.id);}));
  }
};`;

(async()=>{
  const out=[];
  for(let n=0;n<+N;n++){
    const vc=new VirtualConsole();const errs=[];
    vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errs.push(e.message);});
    const dom=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.location.reload=()=>{};
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,2),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,2),...a);
      w.localStorage.clear();
    }});
    const w=dom.window,d=w.document,E=x=>w.eval(x);
    await waitFor(()=>d.getElementById('su-go'));
    d.querySelector(`[data-diff="${diff}"]`).click();d.querySelector(`[data-yrs="${YEARS}"]`).click();d.querySelector('[data-roster="classic"]')?.click();d.querySelector('[data-prroster="founding"]')?.click();d.getElementById('su-go').click();
    await waitFor(()=>E('gameReady'));
    if(OV)E(`Object.assign(DIFFS['${diff}'],${OV});`);
    E(BOT);
    E(`window.ACC={};const L0=ledger;window.ledger=function(m,a){let k=String(m).replace(/Weekly overhead.*/,'Overhead').replace(/—.*$/,'').replace(/\\(.*?\\)/g,'').replace(/[A-Z][a-z]+ [A-Z][a-z]+/g,'·').replace(/:.*$/,'').trim();if(/WIN/.test(m)||/ purse /.test(m))k='Purse commission';if(/loss/.test(m))k='Loss costs';ACC[k]=(ACC[k]||0)+a;return L0(m,a);};`);
    // make the bot run fast: rendering and saving are not part of the simulation
    E(`window.renderAll=()=>{};window.renderStage=()=>{};window.showWSum=()=>{};window.saveGame=()=>true;window.queueSave=()=>{};window.triggerEvent=()=>{};`);
    let minCash=E('S.cash'),guard=0;const yearly=[];
    while(!E('S.career.ended')&&guard++<YEARS*52+20){
      E('botWeek()');
      const wk=E('S.week');E('advWeek()');
      if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();}d.getElementById('fn-bg').classList.remove('on');E('advWeek()');}
      await waitFor(()=>E('S.week')>wk||E('S.career.ended'),8000);await sleep(3);
      ['ev-bg','review-bg','press-bg','celeb','am-bg','fw-bg','deal-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
      minCash=Math.min(minCash,E('S.cash'));
      if(E('S.week')%52===0)yearly.push(E('Math.round(S.cash/1000)'));
    }
    await sleep(30);
    const r=JSON.parse(E(`JSON.stringify({status:S.career.status||'running',week:S.week,cash:Math.round(S.cash),rep:S.rep,legacy:legacyScore().total,tier:legacyTier(legacyScore().total).name,titles:S.career.titles,wins:S.totalWins,fights:S.totalFights,stable:S.myF.length,act:S.story.act,bailout:!!S.career.bailout,tv:S.tv.deals,acad:S.academy.level})`));
    r.minCash=Math.round(minCash);r.acc=JSON.parse(E('JSON.stringify(ACC)'));r.yearly=yearly;r.errs=errs.length;out.push(r);
    dom.window.close();
    process.stderr.write(`${diff} #${n+1}: ${JSON.stringify({...r,acc:undefined})}\n`+Object.entries(r.acc).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,16).map(([k,v])=>`   ${k.padEnd(34)} ${Math.round(v).toLocaleString()}`).join('\n')+'\n');
  }
  const avg=k=>Math.round(out.reduce((t,r)=>t+r[k],0)/out.length);
  const bank=out.filter(r=>r.status==='bankrupt').length;
  console.log(JSON.stringify({diff,careers:out.length,bankrupt:bank,bailouts:out.filter(r=>r.bailout).length,avgLegacy:avg('legacy'),avgTitles:Math.round(out.reduce((t,r)=>t+r.titles,0)/out.length*10)/10,avgWins:avg('wins'),avgFinalCash:avg('cash'),avgMinCash:avg('minCash'),avgRep:avg('rep'),bankruptWeeks:out.filter(r=>r.status==='bankrupt').map(r=>r.week),tiers:out.map(r=>r.tier),acts:out.map(r=>r.act),errs:out.reduce((t,r)=>t+r.errs,0)}));
  process.exit(0);
})().catch(e=>{console.log('FAILED',e.message);process.exit(1);});
