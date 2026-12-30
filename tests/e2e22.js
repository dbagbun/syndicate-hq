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
  const closeAll=()=>['ev-bg','wsum-bg','review-bg','press-bg','celeb','prof-bg','am-bg','fw-bg','deal-bg','promo-bg','pf-bg','wm-bg','camp-bg','fn-bg'].forEach(id=>d.getElementById(id)?.classList.remove('on'));
  const adv=async()=>{const wk=E('S.week');E('advWeek()');
    if(d.getElementById('fn-bg').classList.contains('on')){while(d.querySelector('[data-fns]')){d.querySelector('[data-fns]').click();await sleep(5);}d.getElementById('fn-done').click();E('advWeek()');}
    await waitFor(()=>E('S.week')>wk||E('S.career.ended'),6000,'adv');await sleep(30);closeAll();};
  E(`window.injure=()=>{};window.campRisk=()=>0;S.myF.forEach(f=>{if(f.contract)f.contract.fightsRemaining=8;f.dirty=false;});`);

  console.log('1. A banned fighter\'s contract');
  E('window.ME=S.myF[0];ME.priorPos=0;window.W0=wages();banFighter(ME)');
  ok(E('ME.drugBan-S.week')===26,'First offence: a six-month ban ('+E('ME.drugBan-S.week')+' weeks)');
  E("setTab('inbox')");await sleep(20);ok(/IS BANNED — WHAT ABOUT (HIS|HER) CONTRACT/.test(d.getElementById('stage').textContent),'Inbox: stop his pay, stand by him, or release him');
  E('banChoice(S.banQ[0].id,"freeze")');ok(E('wages()')===E('W0')-E('ME.wage'),'Morality clause: his wage comes off the bill ($'+E('W0')+' → $'+E('wages()')+'/wk)');
  E('S.week=ME.drugBan;loanTick()');ok(!E('ME.payFrozen'),'Back on the payroll when the ban ends');
  E('window.M2=S.myF[1];M2.priorPos=0;banFighter(M2);banChoice(S.banQ[0].id,"release")');ok(!E('S.myF.includes(M2)'),'Or release him outright');
  E('window.M3=S.myF[1]||S.myF[0];M3.priorPos=1;banFighter(M3);window.BQ=S.banQ[0];S.week=BQ.exp;loanTick()');ok(E('M3.payFrozen')&&E('M3.drugBan-S.week')>=50,'Ignored: lawyers freeze his pay · a second offence is a year');

  console.log('2. Running out of money');
  E('S.cash=-2000;S.redWeeks=0');E("setTab('inbox')");await sleep(20);
  const st=d.getElementById('stage').textContent;ok(/IN THE RED/.test(st)&&/TAKE A LOAN/.test(st)&&/SELL/.test(st),'Inbox: in the red — loan, sell a contract, cut staff');
  E('takeLoan()');ok(E('S.cash')===23000&&E('S.loan.left')===30000,'Loan: +$25,000, $30,000 to repay');
  E('takeLoan()');ok(E('S.cash')===23000,'Only one loan at a time');
  E('loanTick()');ok(E('S.loan.left')===28500&&E('S.cash')===21500,'Repaid $1,500 a week');
  const n0=E('S.myF.length'),c0=E('S.cash');E('sellContract(S.myF[0])');ok(E('S.myF.length')===n0-1&&E('S.cash')>c0,'Sold a contract for '+(E('S.cash')-c0));
  E('S.staff.add("head_trainer");cutStaff()');ok(E('S.staff.size')===0,'Cut all staff');

  console.log('3. A few weeks\' grace');
  E('S.cash=-3000;S.redWeeks=0;S.career.bailout=true;S.loan=null;');
  for(let i=0;i<2;i++){E('S.cash=Math.min(S.cash,-3000)');await adv();}
  ok(!E('S.career.ended')&&E('S.redWeeks')>=1,'Two weeks in the red — still in business ('+E('S.redWeeks')+' weeks)');
  E('S.cash=5000');await adv();ok(E('S.redWeeks')===0,'Back above $0: the clock resets');
  E('S.cash=-3000;S.redWeeks=0');for(let i=0;i<6&&!E('S.career.ended');i++){E('S.cash=Math.min(S.cash,-3000)');await adv();}
  ok(E('S.career.ended')&&E('S.career.status')==='bankrupt','Five weeks in the red: bankrupt');
  console.log('\nERRORS:',errors.length?'\n'+[...new Set(errors)].slice(0,12).join('\n'):'none');
  process.exit(0);
})().catch(e=>{console.log('TEST FAILED:',e.message,e.stack?.split('\n')[1]);console.log('ERRORS:',[...new Set(errors)].join('\n'));process.exit(1);});
