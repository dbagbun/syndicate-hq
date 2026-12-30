// ═══════════════════════════════════════════════
//  FIGHT ANALYSIS — every round of your fighters' bouts, kept to look back on
// ═══════════════════════════════════════════════
const REP_MAX=80;   // the newest are kept

// called from recordBout with the finished result
function repSave(res,ctx){
  const fa=res&&res.fa,fb=res&&res.fb;
  if(!fa||!fb||!(fa.myFighter||fb.myFighter)||!(res.evts||[]).length)return;
  const who=f=>({id:f.id,n:f.name,rec:recTxt(f),rank:f.rank||0});
  const ev=[];
  // a round: [a landed, a thrown, b landed, b thrown, times a down, times b down,
  //           a health, b health, a stamina, b stamina (all at the bell), a plan, b plan, who had control]
  const R=res.evts.map(e=>{
    const x=e.exchanges||[],end=x[x.length-1]||e,kd=e.knockdown||{};
    const sum=(k,field)=>x.reduce((t,y)=>t+(y.by===k?y[field]||0:0),0);
    // the moments worth keeping: knockdowns, cuts, fouls, stoppages and the odd line with no punch in it
    x.forEach(y=>{if(y.type!=='normal'||!y.thrown)ev.push([e.round,y.by||'',y.type,y.act]);});
    return [sum('a','landed'),sum('a','thrown'),sum('b','landed'),sum('b','thrown'),kd.a||0,kd.b||0,end.hA,end.hB,end.stA,end.stB,e.tacticA,e.tacticB,e.ctrl||''];
  });
  S.reports=S.reports||[];
  S.reports.unshift({id:(S.reports[0]?S.reports[0].id:0)+1,wk:S.week,d:fa.dIdx,a:who(fa),b:who(fb),
    w:res.draw||res.nc?'':res.winner===fa?'a':'b',nc:res.nc?1:0,m:res.method,r:res.koRnd||0,why:res.stopReason||'',
    org:ctx&&ctx.title&&ctx.orgs?ctx.orgs.join('/'):'',j:(res.judges||[]).map(j=>[j.name,j.rounds.map(x=>[x.a,x.b])]),R,ev:ev.slice(0,30)});
  if(S.reports.length>REP_MAX)S.reports.length=REP_MAX;
}
const repOf=(wk,x,y)=>(S.reports||[]).find(r=>r.wk===wk&&((r.a.id===x&&r.b.id===y)||(r.a.id===y&&r.b.id===x)));
const repById=id=>(S.reports||[]).find(r=>r.id===id);
const repSur=p=>p.n.split(' ').slice(-1)[0];
const repStopped=r=>!!r.r&&!/Decision|Draw/.test(r.m);

function repTotals(r){
  const side=(l,t,down,k)=>{
    const sum=i=>r.R.reduce((s,x)=>s+x[i],0);
    return {l:sum(l),t:sum(t),kd:sum(down),ctl:r.R.filter(x=>x[12]===k).length};
  };
  const a=side(0,1,5,'a'),b=side(2,3,4,'b');   // a's knockdowns are the times b went down
  // who took each scored round, by most of the judges
  const won=(r.j[0]?r.j[0][1]:[]).map((_,i)=>{
    let n=0;r.j.forEach(j=>{const c=j[1][i];if(c)n+=Math.sign(c[0]-c[1]);});
    return n>0?'a':n<0?'b':'';
  });
  a.rw=won.filter(x=>x==='a').length;b.rw=won.filter(x=>x==='b').length;
  const tot=r.j.map(j=>j[1].reduce((s,c)=>[s[0]+c[0],s[1]+c[1]],[0,0]));
  return {a,b,won,tot};
}

// what decided it, in a few plain sentences
function repStory(r,T){
  const out=[],n=k=>repSur(r[k]),other=k=>k==='a'?'b':'a',plural=(c,w)=>`${c} ${w}${c===1?'':'s'}`;
  const acc=s=>s.t?Math.round(s.l/s.t*100):0;
  if(repStopped(r)){
    out.push(`It ended in round ${r.r}: ${(r.why||r.m).toLowerCase()}.`);
    if(r.w){const l=other(r.w),ahead=T.tot.filter(t=>l==='a'?t[0]>t[1]:t[1]>t[0]).length;
      if(ahead>=2)out.push(`${n(l)} was ahead on the cards when it was stopped.`);}
  }
  if(T.a.kd&&T.b.kd)out.push(`Knockdowns both ways: ${n('a')} scored ${T.a.kd}, ${n('b')} scored ${T.b.kd}.`);
  else if(T.a.kd||T.b.kd){const k=T.a.kd?'a':'b';out.push(`${n(k)} scored ${plural(T[k].kd,'knockdown')}${repStopped(r)?'':', each one costing the other man a point or more on every card'}.`);}
  const top=T.a.l>=T.b.l?'a':'b',low=other(top);
  if(T[top].l-T[low].l>=T[top].l*.15)out.push(`${n(top)} landed more: ${T[top].l} punches to ${T[low].l}, ${acc(T[top])}% accuracy against ${acc(T[low])}%.`);
  else out.push(`Little between them on output: ${T.a.l} punches landed by ${n('a')}, ${T.b.l} by ${n('b')}.`);
  if(r.w&&!repStopped(r)&&T[r.w].l<T[other(r.w)].l*.95)out.push(`${n(r.w)} got the decision while landing fewer: judges reward the cleaner, harder shots over volume.`);
  ['a','b'].forEach(k=>{const i=r.R.findIndex(x=>x[k==='a'?8:9]<35);if(i>=0&&i<r.R.length-1)out.push(`${n(k)} was badly tired from round ${i+1}.`);});
  if(T.won.length>=6){
    const half=Math.floor(T.won.length/2),early=T.won.slice(0,half),late=T.won.slice(half),c=(a,k)=>a.filter(x=>x===k).length;
    ['a','b'].forEach(k=>{if(c(late,k)>c(late,other(k))&&c(early,k)<c(early,other(k)))out.push(`${n(k)} took over late, winning ${c(late,k)} of the last ${late.length} scored rounds.`);});
  }
  const boss=T.a.ctl>=T.b.ctl?'a':'b';
  if(T[boss].ctl>=r.R.length*.65)out.push(`${n(boss)} controlled ${T[boss].ctl} of ${plural(r.R.length,'round')}.`);
  return out.slice(0,4).map(gtx);
}

function repStatRow(label,x,y,unit=''){
  return `<div class="rp-stat"><b>${x}${unit}</b><span>${label}</span><b>${y}${unit}</b><div class="rp-split" aria-hidden="true"><i class="a" style="flex:${x} 1 0"></i><i class="b" style="flex:${y} 1 0"></i></div></div>`;
}
// health or stamina at each bell, both on one 0–100 scale; when neither line ever moved
// far from full there is nothing to see, so say that instead
function repLineChart(r,title,ia,ib,fresh){
  const low=Math.min(...r.R.map(x=>Math.min(x[ia],x[ib])));
  if(low>=fresh)return `<div class="rp-h">${title}</div><div class="pf-note">Neither was ${title==='Health'?'badly hurt':'short of breath'}: ${title.toLowerCase()} never dropped below ${low}%.</div>`;
  const n=r.R.length,pts=i=>r.R.map((x,k)=>`${((k+.5)*100/n).toFixed(2)},${(40-Math.max(0,Math.min(100,x[i]))*.4).toFixed(2)}`).join(' ');
  const line=(i,k)=>n>1?`<polyline class="${k}" points="${pts(i)}"/>`:`<path class="${k}" d="M${pts(i)}h.01"/>`;
  return `<div class="rp-h">${title} at each bell</div><div class="rp-plot">
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><g class="grid"><line x1="0" x2="100" y1="0" y2="0"/><line x1="0" x2="100" y1="20" y2="20"/><line x1="0" x2="100" y1="40" y2="40"/></g>${line(ia,'a')}${line(ib,'b')}</svg>
    <div class="rp-hits">${r.R.map((x,i)=>`<button class="rp-col" data-rd="${i}" aria-label="Round ${i+1} ${title.toLowerCase()}: ${repSur(r.a)} ${x[ia]}, ${repSur(r.b)} ${x[ib]}"></button>`).join('')}</div></div>`;
}
function repReadHTML(r,i){
  const x=r.R[i],line=(k,l,t,h,st)=>`<span><i class="rp-key ${k}"></i>${repSur(r[k])}: ${l} of ${t} landed · health ${h} · stamina ${st}</span>`;
  return `<b>Round ${i+1}</b>${line('a',x[0],x[1],x[6],x[8])}${line('b',x[2],x[3],x[7],x[9])}`;
}

function repHTML(r){
  const T=repTotals(r),n=r.R.length,sa=repSur(r.a),sb=repSur(r.b),acc=s=>s.t?Math.round(s.l/s.t*100):0;
  const who=k=>{const p=r[k];return `<div class="rp-f ${k}"><i class="rp-key ${k}"></i>${fById(p.id)?`<button class="pf-opp" data-rpgo="${p.id}">${p.n}</button>`:`<b>${p.n}</b>`}<span>${p.rec}${p.rank?` · #${p.rank}`:''} going in</span></div>`;};
  const result=r.nc?'No contest':r.w?`${r[r.w].n} won: ${r.m}${repStopped(r)?`, round ${r.r}`:''}`:r.m;
  const max=Math.max(1,...r.R.map(x=>Math.max(x[0],x[2])));
  const plan=id=>((TACTICS[id]||TACTICS.balanced).name||'').toLowerCase();
  let h=`<div class="rp-top">${wkTxt(r.wk)} · ${DIVS[r.d].name}${r.org?` · ${r.org} title`:''}</div>
    <div class="rp-names">${who('a')}${who('b')}</div><div class="rp-res">${gtx(result)}</div>
    <h4 class="rp-h">What decided it</h4><ul class="rp-story">${repStory(r,T).map(s=>`<li>${s}</li>`).join('')}</ul>
    <h4 class="rp-h">The numbers</h4>
    ${repStatRow('Punches landed',T.a.l,T.b.l)}${repStatRow('Punches thrown',T.a.t,T.b.t)}${repStatRow('Accuracy',acc(T.a),acc(T.b),'%')}
    ${repStatRow('Knockdowns scored',T.a.kd,T.b.kd)}${repStatRow('Rounds in control',T.a.ctl,T.b.ctl)}${T.won.length?repStatRow('Rounds won on the cards',T.a.rw,T.b.rw):''}
    <div class="rp-legend"><span><i class="rp-key a"></i>${sa}</span><span><i class="rp-key b"></i>${sb}</span><em>Tap a round</em></div>
    <div class="rp-read" aria-live="polite"></div>
    <div class="rp-h">Punches landed each round <span>most: ${max}</span></div>
    <div class="rp-bars">${r.R.map((x,i)=>`<button class="rp-col" data-rd="${i}" aria-label="Round ${i+1}: ${sa} landed ${x[0]}, ${sb} landed ${x[2]}"><span class="rp-pair"><i class="a" style="height:${(x[0]/max*100).toFixed(1)}%"></i><i class="b" style="height:${(x[2]/max*100).toFixed(1)}%"></i></span><em>${i+1}</em></button>`).join('')}</div>
    ${repLineChart(r,'Health',6,7,85)}${repLineChart(r,'Stamina',8,9,80)}`;
  if(T.won.length){
    h+=`<h4 class="rp-h">Scorecards</h4><div class="tblwrap"><table class="rp-cards"><thead><tr><th>Rd</th>${r.j.map(j=>`<th title="${j[0]}">${j[0].split(' ').slice(-1)[0]}</th>`).join('')}</tr></thead><tbody>${
      T.won.map((_,i)=>`<tr><td>${i+1}</td>${r.j.map(j=>{const c=j[1][i];return `<td class="${c[0]>c[1]?'a':c[1]>c[0]?'b':''}">${c[0]}–${c[1]}</td>`;}).join('')}</tr>`).join('')
    }<tr class="tot"><td>Total</td>${T.tot.map(t=>`<td class="${t[0]>t[1]?'a':t[1]>t[0]?'b':''}">${t[0]}–${t[1]}</td>`).join('')}</tr></tbody></table></div>
    <div class="pf-note">${sa}'s score comes first.${n>T.won.length?` Round ${n} ended before it could be scored.`:''}</div>`;
  } else h+=`<div class="pf-note">It ended before a round could be scored.</div>`;
  h+=`<h4 class="rp-h">Round by round</h4><ol class="rp-rounds">${r.R.map((x,i)=>`<li><b>${i+1}</b><div>
      <span>${sa} ${x[0]} of ${x[1]} · ${sb} ${x[2]} of ${x[3]}</span>
      <small>Plans: ${plan(x[10])} against ${plan(x[11])}</small>
      ${r.ev.filter(e=>e[0]===i+1).map(e=>`<p>${gtx(e[3])}</p>`).join('')}</div></li>`).join('')}</ol>`;
  return h;
}

function openReport(id){
  const r=repById(id);if(!r)return;
  const body=document.getElementById('rep-body');
  body.innerHTML=repHTML(r);
  const read=body.querySelector('.rp-read');
  const show=i=>{body.querySelectorAll('[data-rd]').forEach(e=>e.classList.toggle('on',+e.dataset.rd===i));read.innerHTML=repReadHTML(r,i);};
  body.querySelectorAll('button[data-rd]').forEach(b=>{b.onclick=b.onmouseenter=b.onfocus=()=>show(+b.dataset.rd);});
  body.querySelectorAll('[data-rpgo]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.rpgo);if(f){closeReport();showProfile(f);}});
  show(0);
  document.getElementById('rep-bg').classList.add('on');
  body.scrollTop=0;
}
const closeReport=()=>document.getElementById('rep-bg').classList.remove('on');
document.getElementById('rep-x').onclick=closeReport;
document.getElementById('rep-bg').addEventListener('click',e=>{if(e.target.id==='rep-bg')closeReport();});
