// ═══════════════════════════════════════════════
// FIGHT PLANS — set the plan before the bell: a tactic for the early, middle
// and late rounds, and what to do when he's hurt, when the other man is hurt,
// and when the cards are for or against him late on. Simulated fights follow
// it; in a live fight the corner starts each round on it, and you can let the
// plan run. "Trainer decides" hands that part back to the corner.
// fighters: f.plan {e,m,l,hurt,fin,ahead,behind} — tactic ids or 'auto'
// ═══════════════════════════════════════════════
const PLAN_KEYS=[['e','Early rounds'],['m','Middle rounds'],['l','Late rounds'],['hurt','If he\'s hurt'],['fin','If the other man is hurt'],['ahead','Ahead late'],['behind','Behind late']];
const PLAN_PRESETS={
  auto:   {n:'Trainer decides',p:{e:'auto',m:'auto',l:'auto',hurt:'auto',fin:'auto',ahead:'auto',behind:'auto'}},
  boxer:  {n:'Box and bank rounds',p:{e:'box',m:'box',l:'box',hurt:'box',fin:'balanced',ahead:'box',behind:'ko'}},
  press:  {n:'Break him down',p:{e:'body',m:'body',l:'ko',hurt:'box',fin:'ko',ahead:'balanced',behind:'ko'}},
  fast:   {n:'Start fast',p:{e:'ko',m:'balanced',l:'box',hurt:'box',fin:'ko',ahead:'box',behind:'ko'}},
  late:   {n:'Late surge',p:{e:'box',m:'body',l:'ko',hurt:'box',fin:'ko',ahead:'balanced',behind:'ko'}},
};
const planOf=f=>f&&f.plan?f.plan:null;
const planOn=f=>{const P=planOf(f);return !!P&&PLAN_KEYS.some(([k])=>P[k]&&P[k]!=='auto');};
const planOpts=k=>['auto',...TACTIC_KEYS,...(isBoxer()&&k==='hurt'?['clinch']:[])];
const planName=t=>t==='auto'||!TACTICS[t]?'Trainer decides':TACTICS[t].name[0]+TACTICS[t].name.slice(1).toLowerCase();
// which line of the plan applies to the coming round
function planSlot(fs,side){
  const s=fs.sides[side],o=fs.sides[side==='a'?'b':'a'],next=fs.round+1,maxR=fs.maxR||12;
  const mine=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.a:x.b),0),theirs=fs.jR[0].reduce((t,x)=>t+(side==='a'?x.b:x.a),0);
  if(s.h<32)return 'hurt';
  if(o.h<38)return 'fin';
  const late=next>Math.ceil(maxR*2/3);
  if(late&&mine-theirs>=2)return 'ahead';
  if(late&&theirs-mine>=2)return 'behind';
  return next<=Math.ceil(maxR/3)?'e':late?'l':'m';
}
// the tactic for the coming round: the plan's, or the corner's own call
function planTactic(fs,side){
  const f=fs.sides[side].f,P=planOf(f);
  if(!P||!f.myFighter||isPromo())return aiTactic(fs,side);
  const t=P[planSlot(fs,side)];
  return t&&t!=='auto'&&TACTICS[t]?t:aiTactic(fs,side);
}
function planSummary(f){
  const P=planOf(f);if(!planOn(f))return 'Trainer decides everything';
  return [['e','Early'],['m','middle'],['l','late']].map(([k,l])=>`${l}: ${planName(P[k]||'auto').toLowerCase()}`).join(' · ');
}
function planHTML(f){
  const P=planOf(f)||PLAN_PRESETS.auto.p;
  return `<div class="plan-box" data-plan="${f.id}"><div class="tb-h">📋 Fight plan <span class="plan-sum">${planOn(f)?'':'— the trainer decides'}</span></div>
    <div class="plan-pre">${Object.entries(PLAN_PRESETS).map(([k,v])=>`<button class="btn" data-planpre="${k}">${isFem(f)?sheify(v.n):v.n}</button>`).join('')}</div>
    <div class="plan-grid">${PLAN_KEYS.map(([k,l])=>`<label>${isFem(f)?sheify(l):l}<select data-plank="${k}">${planOpts(k).map(t=>`<option value="${t}"${(P[k]||'auto')===t?' selected':''}>${planName(t)}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="plan-note">Early, middle and late are thirds of the scheduled distance. Simulated fights follow the plan; live, the corner starts each round on it.</div></div>`;
}
function planWire(root,f,onChange){
  const box=root.querySelector(`[data-plan="${f.id}"]`);if(!box)return;
  const sync=()=>{const P=f.plan||PLAN_PRESETS.auto.p;box.querySelectorAll('[data-plank]').forEach(s=>{s.value=P[s.dataset.plank]||'auto';});
    box.querySelector('.plan-sum').textContent=planOn(f)?'':'— the trainer decides';if(onChange)onChange();};
  box.querySelectorAll('[data-plank]').forEach(s=>s.onchange=()=>{f.plan={...PLAN_PRESETS.auto.p,...(f.plan||{})};f.plan[s.dataset.plank]=s.value;sync();});
  box.querySelectorAll('[data-planpre]').forEach(b=>b.onclick=()=>{f.plan={...PLAN_PRESETS[b.dataset.planpre].p};sync();});
}
GUIDE.splice(8,0,['📋 Fight plans',`Set a <b>fight plan</b> on a fighter's profile or on the pre-fight screen: a tactic for the early, middle and late rounds (thirds of the scheduled distance), plus what to do if he's hurt, if the other man is hurt, and when he's ahead or behind on the cards late on. Pick a preset or build your own; anything left on "Trainer decides" is the corner's call. <b>Simulated fights follow the plan</b>. In a live fight the corner starts each round on the plan — change it whenever you like, or press <b>Let the plan run</b> and watch.`]);
