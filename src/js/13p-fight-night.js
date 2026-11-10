// ═══════════════════════════════════════════════
// FIGHT NIGHT FEEL — a report after every round that says what worked and why,
// walk-out music and crowd, a special intro for the fights that matter, and
// tips that walk you through your first live fight.
// Device setting: localStorage shq_ftips ('done' once the tips have run)
// ═══════════════════════════════════════════════
function rrStats(ev,k){let t=0,l=0,kd=0;ev.exchanges.forEach(x=>{if(x.by!==k)return;t+=x.thrown||0;l+=x.landed||0;if(x.type==='kd')kd++;});return{t,l,kd,acc:t?Math.round(l/t*100):0};}
// what happened in the round, and — from your corner — why
function roundReport(fs,ev,side){
  const i=fs.evts.indexOf(ev),prev=i>0?fs.evts[i-1]:null,ln=f=>f.name.split(' ').pop();
  const S0={a:prev?prev.stA:fs.sides.a.maxSta,b:prev?prev.stB:fs.sides.b.maxSta},St={a:ev.stA,b:ev.stB},D={a:ev.dA||0,b:ev.dB||0},T={a:ev.tacticA,b:ev.tacticB};
  const R={a:rrStats(ev,'a'),b:rrStats(ev,'b')},N={a:ln(fs.fa),b:ln(fs.fb)};
  const L=[`👊 ${N.a} landed ${R.a.l} of ${R.a.t} (${R.a.acc}%) · ${N.b} ${R.b.l} of ${R.b.t} (${R.b.acc}%)`];
  if(ev.ctrl)L.push(`🎯 ${N[ev.ctrl]} controlled the round${side?(ev.ctrl===side?' — you dictated the range.':' — he dictated where it was fought.'):'.'}`);
  const dmgLead=D.b>D.a*1.3+2?'a':D.a>D.b*1.3+2?'b':null;
  if(!side){
    L.push(dmgLead?`💢 ${N[dmgLead]} did the damage${R[dmgLead].kd?' — and scored a knockdown':''}.`:'💢 Nothing in it — they shared the damage.');
    L.push(`📋 ${N.a}: ${TACTICS[T.a]?.name||'—'} · ${N.b}: ${TACTICS[T.b]?.name||'—'}`);
  } else {
    const o=side==='a'?'b':'a',me=R[side],op=R[o],drop=Math.round(S0[side]-St[side]),opDrop=Math.round(S0[o]-St[o]);
    const t=T[side],won=ev.judgeA!=null&&(side==='a'?ev.judgeA>ev.judgeB:ev.judgeB>ev.judgeA),lost=ev.judgeA!=null&&(side==='a'?ev.judgeA<ev.judgeB:ev.judgeB<ev.judgeA);
    if(t==='box')L.push(me.acc>=op.acc+5||D[side]<D[o]?`✅ Boxing smart is working: he's missing more than you are.`:`⚠️ You're boxing smart, but he's still getting through.`);
    else if(t==='ko')L.push(D[o]>=D[side]*1.4&&D[o]>4?`✅ The big shots are landing — he's taken real damage.${drop>=8?` It cost you ${drop} stamina.`:''}`:drop>=8?`⚠️ Going for the KO cost you ${drop} stamina and didn't hurt him enough.`:`⚠️ Loading up, but the big shot hasn't landed yet.`);
    else if(t==='body')L.push(opDrop>=6?`✅ The body work is adding up: his stamina is down to ${Math.round(St[o])}.`:`⏳ The body shots haven't slowed him yet — it pays off late.`);
    else if(t==='clinch')L.push(`🤝 Holding slowed the round down and got your breath back.`);
    else L.push(won?`✅ The plan is working.`:lost?`⚠️ He won that round — think about changing something.`:`➖ Even. The plan alone isn't winning rounds.`);
    const ot=T[o];
    if(ot==='ko')L.push(`👀 He's loading up on big shots — dangerous, but it's draining him (stamina ${Math.round(St[o])}).`);
    else if(ot==='body')L.push(`👀 He's digging to your body — your stamina is ${Math.round(St[side])}.`);
    else if(ot==='box')L.push(`👀 He's on the back foot, picking his shots.`);
    else if(dmgLead===o)L.push(`👀 He did the damage in that round.`);
  }
  if(ev.judgeA!=null)L.push(`📝 Judge A: ${ev.judgeA}-${ev.judgeB}${ev.judgeA===ev.judgeB?' (even)':` to ${ev.judgeA>ev.judgeB?N.a:N.b}`}`);
  return `<div class="rr"><div class="rr-t">ROUND ${ev.round} REPORT</div>${L.map(x=>`<div>${isW(fs.fa.dIdx)?sheify(x):x}</div>`).join('')}</div>`;
}
// the fights that mean more get a line of their own before the walk-outs
function bigFightLines(fa,fb,fight){
  const out=[];
  try{
    if(isBoxer()&&typeof bxNem==='function'){const n=bxNem(),me=meF();if(n&&me&&[fa,fb].includes(n)&&[fa,fb].includes(me))out.push(`🔥 The one everybody wanted. ${me.name} and ${n.name} have been circling each other since the day they turned pro.`);}
    if(sfAdj(fa,fb)&&p4pPos(fa)&&p4pPos(fb))out.push(`⭐ A superfight: two pound-for-pound stars from different divisions, one catchweight, no belts — just bragging rights.`);
    [fa,fb].forEach(f=>{if(f.prsFarewell==='yes')out.push(`🎤 One last time. This is ${f.name}'s farewell night, and the building knows it.`);});
    const h=h2hOf(fa,fb);if(h.n>=1)out.push(`🔁 They've met ${h.n===1?'once':h.n+' times'} before — ${h.wa}-${h.wb}${h.dr?'-'+h.dr:''}. ${h.wa===h.wb?'All square.':'Unfinished business.'}`);
    if(fight&&fight.gpId)out.push(`🏆 Grand Prix ${['quarter-final','semi-final','final'][Math.max(0,(fight.gpR||1)-1)]||'bout'}: lose and you're out.`);
  }catch(e){}
  return out.map(l=>isW(fa.dIdx)?sheify(l):l);
}
const fnBig=(fa,fb,fight)=>bigFightLines(fa,fb,fight).length>0;

// ── Fight-night tips: the first live fight on this device
const FT_KEY='shq_ftips';
let ftUsed=false,ftSeen=new Set();
const ftOn=()=>{try{return localStorage.getItem(FT_KEY)!=='done';}catch(e){return false;}};
function ftDone(){try{localStorage.setItem(FT_KEY,'done');}catch(e){}ftUsed=false;}
function ftReset(){try{localStorage.removeItem(FT_KEY);}catch(e){}ftSeen=new Set();}
function ftTip(fs,ev,side){
  if(!side||!ftOn())return '';
  const s=fs.sides[side],box=isBoxer();
  const T=[
    ['pre',!ev,`This is your corner. Before every round you pick a <b>tactic</b> — click one or press keys 1–${box?5:4}. Your trainer suggests one; he's usually right early on.${box?' In Boxer mode you also set your <b>pace</b>: a fast pace throws more but tires you.':''}`],
    ['r1',ev&&ev.round===1,`The <b>round report</b> says what worked. The bars at the top are health (how hurt) and stamina (how tired). A tired fighter lands less and gets hit more.`],
    ['cut',ev&&s.cut,`🩸 You're cut. Cuts get worse every round; your cutman works on it between rounds, and a bad one can get the fight stopped. Boxing smart protects it.`],
    ['r2',ev&&ev.round>=2,`Change tactics when the fight changes: <b>hurt</b> → Box Smart; <b>he's hurt</b> → Go for KO; <b>he's tiring</b> → Work Body; <b>behind late</b> → you need the knockout.`],
    ['late',ev&&ev.round>=Math.max(4,(fs.maxR||12)-3),`Late rounds: the score so far is under the round number. Ahead? Don't get careless. Behind? Take risks — a decision won't save you.`],
  ];
  const t=T.find(([k,c])=>c&&!ftSeen.has(k));if(!t)return '';
  ftSeen.add(t[0]);ftUsed=true;
  return `<div class="ft-tip">💡 <b>Fight-night tip</b> — ${t[2]} <button class="linkbtn" data-ftoff="1">Hide tips</button></div>`;
}
function ftWire(el){el.querySelectorAll('[data-ftoff]').forEach(b=>b.onclick=()=>{ftDone();b.parentElement.remove();toast('Fight-night tips off — turn them back on in Settings.','',2500);});}
// after a live fight: the tips have done their job
function ftAfter(){if(ftUsed)ftDone();ftSeen=new Set();}
GUIDE.splice(7,0,['💡 Fight night',`Watching a fight live, you're in the corner: pick a tactic before each round (keys 1–4), read the <b>round report</b> to see what's working, and change plan when the fight changes. Big nights — a nemesis, a superfight, a rematch, a farewell — get their own introduction. The first live fight comes with tips; turn them back on in Settings.`]);

// ═══════════════════════════════════════════════
// ACCESSIBILITY — every clickable thing can be reached with Tab and pressed
// with Enter or Space; close buttons and icons have names; dialogs say they're
// dialogs; toasts are announced; animations calm down for reduced motion.
// ═══════════════════════════════════════════════
const A11Y_NATIVE=new Set(['BUTTON','A','INPUT','SELECT','TEXTAREA','LABEL','OPTION']);
function a11yMark(el){
  if(!el||el.nodeType!==1||A11Y_NATIVE.has(el.tagName)||el.hasAttribute('tabindex')||el.hasAttribute('role'))return;
  if(typeof el.onclick!=='function')return;
  el.setAttribute('tabindex','0');el.setAttribute('role',el.classList.contains('tab')?'tab':'button');
  if(!el.getAttribute('aria-label')){const t=(el.textContent||'').trim();
    if(t==='✕'||t==='×')el.setAttribute('aria-label','Close');else if(!t||t.length<=2)el.setAttribute('aria-label',el.title||t||'Button');}
}
function a11yScan(root){
  if(!root||root.nodeType!==1)return;a11yMark(root);
  const all=root.getElementsByTagName('*');for(let i=0;i<all.length;i++)a11yMark(all[i]);
}
let a11yQ=[],a11yT=null;
function a11yFlush(){a11yT=null;const q=a11yQ;a11yQ=[];q.forEach(a11yScan);}
(function(){
  try{
    ['pf-bg','press-bg','wsum-bg','bid-bg','fn-bg','set-bg','deal-bg','am-bg','fw-bg','doc-bg','cs-bg','ev-bg','promo-bg','camp-bg','wm-bg','prof-bg','review-bg'].forEach(id=>{
      const m=document.getElementById(id);if(m){m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');}});
    document.querySelectorAll('.mclose,[id$="-close"],#set-x').forEach(el=>{if(A11Y_NATIVE.has(el.tagName))return;el.setAttribute('tabindex','0');el.setAttribute('role','button');el.setAttribute('aria-label','Close');});
    const t=document.getElementById('toasts');if(t){t.setAttribute('aria-live','polite');t.setAttribute('role','status');}
    const hl=document.getElementById('hlog');if(hl)hl.setAttribute('aria-live','off');
    // handlers are attached right after each render: scan the new nodes once the render is done
    new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1&&n.id!=='hlog'&&!(n.parentElement&&n.parentElement.id==='hlog'))a11yQ.push(n);}));
      if(a11yQ.length&&!a11yT)a11yT=setTimeout(a11yFlush,30);}).observe(document.body,{childList:true,subtree:true});
    setTimeout(()=>a11yScan(document.body),50);
    // Enter or Space presses a focused pretend-button (before the game's own shortcuts see the key)
    window.addEventListener('keydown',e=>{
      const el=document.activeElement;if(!el||A11Y_NATIVE.has(el.tagName))return;
      const r=el.getAttribute&&el.getAttribute('role');if(r!=='button'&&r!=='tab')return;
      if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();el.click();}
    },true);
  }catch(e){}
})();
