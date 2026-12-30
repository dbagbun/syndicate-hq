// ═══════════════════════════════════════════════
// SCOUTING — you only know a fighter as well as you've seen him
// ═══════════════════════════════════════════════
// Your own are known exactly. Everyone else is as clear as his fame, his time in your ring,
// your film room or scouting network, and any report you've paid for (S.scout[id] = week).
// S.fog===false turns estimates off.
const SC_LEVELS=['Known inside out','Well scouted','Some tape','Little known'];
const SC_REPORT_WEEKS=52;
function knowOf(f){
  if(S.fog===false||!f||f.myFighter||f.custom||f.legend||!(f.id>0))return 1;
  const paid=(S.scout||{})[f.id];
  if(paid!=null&&S.week-paid<SC_REPORT_WEEKS)return 1;
  const r=f.rank||999;
  let k=Math.min(.45,(f.starPower||0)/100*.6)+(r<=5?.3:r<=15?.2:r<=40?.12:r<=70?.05:0)+Math.min(.15,boutsOf(f)/200);
  if(getBelts(f.id).length)k+=.2;
  // you've shared a ring, or you're studying him for a fight that's signed
  if((S.myF||[]).some(m=>(S.h2h||{})[pairKey(m,f)]))k+=.5;
  if((S.card||[]).some(c=>c.isMine&&(c.fa===f||c.fb===f)))k+=.35;
  k+=facLv('film')*.1+(isPromo()?prInv().scout*.1:0);
  return Math.min(1,k);
}
// 0 = exact, 3 = little more than hearsay
const fogOf=f=>{const k=knowOf(f);return k>=.75?0:k>=.45?1:k>=.2?2:3;};
// a fixed misjudgement per fighter and item (-1..1), so an estimate doesn't jump about
const scErr=(f,n)=>hashU(f.id*53+n*311+7)*2-1;
// a range of width 2w that always holds the truth without centring on it
function scRange(f,v,n,w,lo,hi){
  if(!w)return [v,v];
  const mid=v+Math.round(scErr(f,n)*w);
  return [Math.max(lo,mid-w),Math.min(hi,mid+w)];
}
const scTxt=([a,b])=>a===b?String(a):`${a}–${b}`;
const estVal=(f,v,n,step)=>{const w=fogOf(f)*step;return w?Math.max(1,Math.min(99,v+Math.round(scErr(f,n)*w))):v;};
const rtgEst=f=>estVal(f,f.rating,1,3);
// compact, for tables: "~64" is your people's best guess
const rtgTxt=f=>fogOf(f)?'~'+rtgEst(f):String(f.rating);
const potEst=f=>estVal(f,potOf(f),2,4);
function potTxt(f){
  const st=v=>Math.max(1,Math.min(5,Math.round((v-50)/9))),w=fogOf(f);
  if(!w)return '★'.repeat(st(potOf(f)));
  const [a,b]=scRange(f,potOf(f),2,w*4,40,99);
  return st(a)===st(b)?'★'.repeat(st(a))+'?':`${st(a)}–${st(b)}★`;
}
const scoutFee=f=>{const r=f.rank||999;return r<=15?1500:r<=50?800:400;};
function payScout(f){
  if(!fogOf(f))return false;
  const fee=scoutFee(f);
  if(S.cash<fee){toast(`A full report costs ${money(fee)}.`,'r');return false;}
  ledger(`Scouting report: ${f.name}`,-fee);
  S.scout=S.scout||{};
  Object.keys(S.scout).forEach(id=>{if(S.week-S.scout[id]>=SC_REPORT_WEEKS)delete S.scout[id];});
  S.scout[f.id]=S.week;
  log(`🔭 Your scout has watched ${f.name} and filed a full report.`,'blue');
  return true;
}
function fogSettingHTML(){
  return `<button class="btn ${S.fog!==false?'g':''}" id="st-fog" style="min-width:120px">${S.fog!==false?'🔭 ON':'OFF'}</button> <span style="font-size:calc(12.5px * var(--fs,1));color:var(--dim)">Other fighters' numbers are estimates until you know them.</span>`;
}
GUIDE.splice(9,0,['🔭 Scouting',`You know your own fighters exactly. Other people's are <b>estimates</b> (a ~ on the rating, a range on each attribute) that sharpen with their fame, after they've shared a ring with one of yours, while you're studying tape for a signed fight, and with a film room or scouting network. A paid report from their profile shows everything for a year. Settings can turn estimates off.`]);
