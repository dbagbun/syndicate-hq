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
  console.log('Scheduled rounds');
  const mk=(w,l,rank,d)=>`({id:${Math.floor(Math.random()*1e6)+500000},name:'T',nat:NATIONS[0],power:60,speed:60,chin:60,rating:60,styleKey:'BOXER_P',morale:60,dIdx:${d||1},wins:${w},losses:${l},rank:${rank}})`;
  const r=(a,b,f)=>E(`schedRounds(${a},${b},${f||'null'})`);
  ok(r(mk(0,0,40),mk(2,1,40))===4,'Pro debut: 4 rounds');
  ok(r(mk(6,0,30),mk(8,2,30))===6,'6–9 fights: 6 rounds');
  ok(r(mk(12,1,20),mk(11,3,25))===8,'Prospects: 8 rounds');
  ok(r(mk(20,2,5),mk(18,3,8))===10,'Ranked contenders: 10 rounds');
  ok(r(mk(5,0,30),mk(5,0,30),'{titleType:"vacant"}')===12,'World title: 12 rounds');
  const wd=E('DIVS.findIndex(d=>d.w)');
  ok(r(mk(5,0,30,wd),mk(5,0,30,wd),'{titleType:"vacant"}')===10,"Women's world title: 10 rounds");
  ok(r(mk(20,2,5,wd),mk(18,3,8,wd))===10&&r(mk(1,0,40,wd),mk(0,0,40,wd))===4,"Women's novices 4, contenders 10");
  const sim=JSON.parse(E(`(()=>{const a=${mk(1,0,40)},b=${mk(0,1,40)};let max=0;for(let i=0;i<50;i++){const fs=createFight(a,b);while(!fs.winner&&fs.round<(fs.maxR||12))fightRound(fs,'balanced','balanced');max=Math.max(max,fs.round);}return JSON.stringify({max});})()`));
  ok(sim.max===4,'A 4-rounder actually stops at round 4');
  E(`S.card=S.card.filter(c=>!c.isMine);window.me=S.myF[0];window.op=S.rankings[me.dIdx].find(f=>!f.myFighter&&!f.bookedOnCard);S.offers=[{fighter:me,opp:op,purse:1000,desc:'RT',wl:0,eligible:true,isTitle:false,fw:S.week+5,cw:5,exp:S.week+2,counter:false}];me.bookedOnCard=false;acceptOffer(S.offers[0],true);`);
  ok(E('S.card.find(c=>c.fa===me).rounds')>=4,'Distance fixed when signed: '+E('S.card.find(c=>c.fa===me).rounds')+' rounds');
  E(`activeTab='card';renderAll();`);ok(/\d+ ROUNDS/.test(d.body.textContent),'Fight card shows the distance');
  for(let i=0;i<3;i++)await adv();
  console.log('ERRORS: '+(errors.length?errors.join('\n'):'none'));process.exit(0);
})().catch(e=>{console.log('TEST FAILED: '+e.message);process.exit(1);});
