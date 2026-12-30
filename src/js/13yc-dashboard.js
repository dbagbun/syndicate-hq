// ═══════════════════════════════════════════════
//  HOME DASHBOARD — money trend, form, rank movement and the diary of dates ahead
// ═══════════════════════════════════════════════
const DASH_WKS=26;   // how far ahead the diary looks

// your fighters' rankings, week by week, so movement can be shown
function dashRankTick(){
  S.myF.forEach(f=>{f.rkH=f.rkH||[];f.rkH.push([S.week,f.dIdx,f.rank]);if(f.rkH.length>9)f.rkH.shift();});
}
// places gained (+) or lost (−) over about a month, in the same division
function rankMove(f){
  const h=(f.rkH||[]).filter(x=>x[1]===f.dIdx&&x[2]);
  if(!h.length||!f.rank)return 0;
  const old=h.filter(x=>x[0]<=S.week-4).pop()||h[0];
  return old[2]-f.rank;
}
function moveHTML(f){
  const m=rankMove(f);
  return m?`<span class="mv ${m>0?'up':'down'}" title="${m>0?'Up':'Down'} ${Math.abs(m)} in a month">${m>0?'▲':'▼'}${Math.abs(m)}</span>`:'';
}
// results oldest → newest, the newest on the right
function formHTML(list){
  if(!list.length)return '<span class="form-none">No recent bouts</span>';
  const word={W:'Won',L:'Lost',D:'Drew',NC:'No contest'};
  return `<span class="form" role="img" aria-label="Form: ${list.map(x=>word[x.r]||x.r).join(', ')}">${list.map(x=>
    `<i class="${x.r==='W'?'w':x.r==='L'?'l':'d'}" title="${word[x.r]||x.r} v ${String(x.opp||'').replace(/"/g,'')}${x.method&&x.r!=='NC'?` (${x.method})`:''}">${x.r==='NC'?'N':x.r}</i>`).join('')}</span>`;
}
const formOf=(f,n=5)=>boutRows(f).slice(0,n).reverse().map(b=>({week:b.wk,opp:b.opp,r:b.r,method:b.m}));
// every bout your fighters have had in the last year
function stableForm(){
  const all=[];
  // a gym is judged on what its fighters have done since the game began; a boxer on his own career
  S.myF.forEach(f=>(isBoxer()?formOf(f,99):f.hist||[]).forEach(x=>{if(x.week>S.week-52&&x.week<=S.week)all.push(x);}));
  all.sort((a,b)=>b.week-a.week);
  const n=r=>all.filter(x=>x.r===r).length;
  return {w:n('W'),l:n('L'),d:n('D'),last:all.slice(0,6).reverse()};
}
function dashSpark(v){
  if(v.length<2)return '';
  const lo=Math.min(...v),span=(Math.max(...v)-lo)||1;
  const pts=v.map((y,i)=>`${(i*100/(v.length-1)).toFixed(1)},${(22-(y-lo)/span*20).toFixed(1)}`).join(' ');
  return `<svg class="spark ${v[v.length-1]>=v[0]?'up':'down'}" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
function dashTile(label,value,sub,extra,attr,cls){
  return `<button class="dt" ${attr}><span class="dt-k">${label}</span><span class="dt-v ${cls||''}">${value}</span>${extra||''}<span class="dt-s">${sub}</span></button>`;
}
function dashTiles(){
  const hist=[...(S.cashHistory||[]),S.cash];
  const back=Math.min(8,hist.length-1),diff=S.cash-hist[hist.length-1-back];
  const inc=weekIn(),out=weekOut(),net=inc-out,form=stableForm();
  let h=dashTile('Cash',money(S.cash),back?`${diff>=0?'▲':'▼'} ${money(Math.abs(diff))} in ${back} week${back>1?'s':''}`:'Season just started',dashSpark(hist.slice(-(back+1))),'data-hgo="gym"',S.cash<OH()*4?'neg':'');
  h+=dashTile('Each week',`${net>=0?'+':''}${money(net)}`,`${money(inc)} in · ${money(out)} out`,'','data-hgo="gym"',net<0?'neg':'pos');
  h+=dashTile('Form · 12 months',form.w+form.l+form.d?`${form.w}-${form.l}${form.d?'-'+form.d:''}`:'—',
    isBoxer()?'Your results':'All your fighters',formHTML(isBoxer()&&meF()?formOf(meF(),6):form.last),'data-hgo="roster"');
  const best=isBoxer()?meF():[...S.myF].sort((a,b)=>(a.rank||999)-(b.rank||999))[0];
  const titles=isBoxer()?(best?getBelts(best.id):[]):S.myF.flatMap(f=>getBelts(f.id));
  const top=titles.length&&!isBoxer()?S.myF.find(f=>getBelts(f.id).length):best;
  h+=dashTile(titles.length?`Title${titles.length>1?'s':''} held`:isBoxer()?'World ranking':'Top ranked',
    titles.length?titles.map(b=>b.org).join(' '):top&&top.rank?`#${top.rank}`:'—',
    top?`${isBoxer()?'':top.name+' · '}${DIVS[top.dIdx].name} ${moveHTML(top)}`:'No fighters yet','',
    top?`data-hf="${top.id}"`:'data-hgo="market"',titles.length?'gold':'');
  return `<div class="dash-tiles">${h}</div>`;
}

// everything with a date on it that concerns you, soonest first
function dashDiary(){
  const out=[],now=S.week,end=now+DASH_WKS;
  const add=(w,icon,text,go)=>{if(w!=null&&w>=now&&w<=end)out.push({w,icon,text,go:go||{}});};
  const promo=isPromo(),boxer=isBoxer();
  if(!promo)S.card.filter(c=>c.isMine).forEach(c=>add(Math.max(now,c.fightWeek),'🥊',`${c.fa.name} v ${c.fb.name}`,{tab:'card'}));
  if(promo){const e=prEv();if(e)add(Math.max(now,e.wk),'🎪',`Your show No. ${e.num}${e.bouts.length?` — ${e.bouts.length} bout${e.bouts.length>1?'s':''} made`:' — no bouts made yet'}`,{tab:'event'});}
  S.myF.forEach(f=>{
    const go={fid:f.id},hurt=f.injury?f.injury.until:0;
    if(hurt>now)add(hurt,'🏥',`${f.name} fit again (${f.injury.name.toLowerCase()})`,go);
    const susp=Math.max(f.medSusp||0,f.drugBan||0);
    if(susp>now&&susp!==hurt)add(susp,'⛔',`${f.name}'s ${(f.drugBan||0)>=(f.medSusp||0)?'ban':'medical suspension'} ends`,go);
    if((f.weightCamp||0)>now)add(f.weightCamp,'⚖️',`${f.name} ready at ${DIVS[f.dIdx].name}`,go);
  });
  if(!promo){
    const by={};
    S.offers.forEach(o=>{if(!o.forced&&o.exp>=now&&o.fighter&&o.fighter.myFighter)by[o.exp]=(by[o.exp]||0)+1;});
    Object.keys(by).forEach(w=>add(+w,'📨',`Last week to answer ${by[w]} fight offer${by[w]>1?'s':''}`,{tab:'offers'}));
  }
  (S.auctions||[]).forEach(a=>{const f=!a.done&&fById(a.fid);if(f)add(a.closes,'🔨',`Bidding closes for ${f.name}`,{tab:'market'});});
  if(!promo&&!boxer&&S.tv&&S.tv.deal)add(S.tv.deal.end,'📺',`${netById(S.tv.deal.net).name} deal ends (${S.tv.deal.delivered}/${S.tv.deal.fights} fights delivered)`,{tab:'tv'});
  const gp=S.gp&&S.gp.cur;
  if(gp){
    const mine=(gp.invite||[]).concat(gp.seeds||[]).some(id=>{const f=fById(id);return f&&f.myFighter;});
    if(mine&&gp.status==='open')add(gp.entryUntil,'🏆',`${gp.name}: entries close`,{tab:'gp'});
    if(mine&&gp.wks)add(gp.wks[gp.r],'🏆',`${gp.name}: ${['quarter-finals','semi-finals','final'][gp.r]||'next round'}`,{tab:'gp'});
  }
  if(isStable()&&S.fac&&S.fac.build)add(S.fac.build.done,'🏗',`${FAC[S.fac.build.k].n} finished (level ${S.fac.build.lv})`,{tab:'gym'});
  if(!promo&&!boxer&&S.academy&&S.academy.level&&S.academy.squad.length){const e=amEventsBetween(now,end)[0];if(e)add(e.wk,'🎓',e.name,{tab:'academy'});}
  if(S.scen&&!S.scen.status)add(S.scen.dl,'⏳','Scenario deadline',{});
  add(Math.ceil(now/YEAR_WEEKS)*YEAR_WEEKS,'🗓','Year-end review and awards',{});
  return out.sort((a,b)=>a.w-b.w);
}
const dashIn=w=>{const n=w-S.week;return n<=0?'this week':n===1?'next week':`in ${n} weeks`;};
function diaryHTML(){
  const all=dashDiary(),rows=all.slice(0,8);
  return `<h3 class="hh dy-h">Diary</h3>${rows.map(e=>{
    const tag=e.go.tab||e.go.fid?'button':'div',attr=e.go.tab?`data-hgo="${e.go.tab}"`:e.go.fid?`data-hf="${e.go.fid}"`:'';
    return `<${tag} class="dy" ${attr}><span class="dy-d">${wkTiny(e.w)}</span><span class="dy-t">${e.icon} ${e.text}</span><span class="dy-in">${dashIn(e.w)}</span></${tag}>`;}).join('')||'<div class="ha-empty">Nothing booked yet.</div>'}
  ${all.length>rows.length?`<div class="dy-more">${all.length-rows.length} more date${all.length-rows.length>1?'s':''} further ahead</div>`:''}`;
}
