// ═══════════════════════════════════════════════
// SORTABLE TABLES
// ═══════════════════════════════════════════════
// Tables with class "srt" sort when you tap a heading: best first, then the other way, then back to the
// game's own order. The choice is remembered while you play. (The signing markets sort the whole market,
// not just the rows on screen: see mktTh.) A cell can give its sort value in data-sv.
const tblSort={};   // key -> {i,dir}
const SRT_UP=/^(#|AGE|DIV|WORLD|RANK|CLOSES)$/i;   // columns where the small number comes first
function srtVal(td){
  if(!td)return null;
  if(td.dataset.sv!=null){const v=td.dataset.sv;return v===''?null:isNaN(+v)?v.toLowerCase():+v;}
  const c=td.cloneNode(true);c.querySelectorAll('.nat,.tag,button,small').forEach(x=>x.remove());
  const t=c.textContent.trim();let m;
  if(!t||t==='—'||t==='-')return null;
  if(m=t.match(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/))return Date.parse(`${m[1]} ${m[2]} ${m[3]}`);
  if(t.includes('★')){m=t.match(/^(\d)–(\d)★/);return m?(+m[1]+ +m[2])/2:t.split('★').length-1;}
  if(m=t.match(/^(\d+)-(\d+)(?:-(\d+))?(?!\d)/))return m[1]*1000-m[2]*10+(+m[3]||0);   // a record: wins, then fewest defeats
  if(m=t.match(/^(\d+)–(\d+)/))return (+m[1]+ +m[2])/2;                                  // a scouting range
  if(m=t.match(/^[~≈≤+]*\s*(-?)\s*\$?\s*(\d[\d,]*(?:\.\d+)?)([KM](?![a-z]))?/))
    return (m[1]?-1:1)*(+m[2].replace(/,/g,''))*(m[3]==='M'?1e6:m[3]==='K'?1e3:1);
  if(m=t.match(/#(\d+)/))return +m[1];
  return t.toLowerCase();
}
function srtApply(t){
  const s=tblSort[t.dataset.srtKey],body=t.tBodies[0];if(!body)return;
  [...t.tHead.rows[0].cells].forEach((th,i)=>{
    const on=!!s&&s.i===i;th.classList.toggle('s-asc',on&&s.dir>0);th.classList.toggle('s-desc',on&&s.dir<0);
    if(th.classList.contains('srt-h'))th.setAttribute('aria-sort',on?(s.dir>0?'ascending':'descending'):'none');
  });
  const rows=[...body.rows],was=(a,b)=>a.dataset.o-b.dataset.o;
  rows.sort(!s?was:(a,b)=>{
    const x=srtVal(a.cells[s.i]),y=srtVal(b.cells[s.i]);
    if(x===null||y===null)return (x===null)-(y===null)||was(a,b);   // blanks always go last
    const d=typeof x==='number'&&typeof y==='number'?x-y:typeof x==='number'?-1:typeof y==='number'?1:x.localeCompare(y);
    return d*s.dir||was(a,b);
  });
  rows.forEach(r=>body.appendChild(r));
}
function srtWire(t){
  if(t.dataset.srtKey||!t.tHead||!t.tBodies[0])return;
  const ths=[...t.tHead.rows[0].cells];
  t.dataset.srtKey=activeTab+'|'+ths.map(c=>c.textContent.trim()).join(',');
  [...t.tBodies[0].rows].forEach((r,i)=>r.dataset.o=i);
  ths.forEach(th=>{if(th.textContent.trim()){th.classList.add('srt-h');th.tabIndex=0;}});
  if(tblSort[t.dataset.srtKey])srtApply(t);
}
function srtClick(th){
  const t=th.closest('table'),i=th.cellIndex,key=t.dataset.srtKey,s=tblSort[key];
  const sample=[...t.tBodies[0].rows].map(r=>srtVal(r.cells[i])).find(v=>v!==null);
  const first=typeof sample==='string'||SRT_UP.test(th.textContent.trim())||[...t.tBodies[0].rows].some(r=>/^(overall )?#\d/.test(r.cells[i]?.textContent.trim()))?1:-1;
  if(!s||s.i!==i)tblSort[key]={i,dir:first};
  else if(s.dir===first)tblSort[key]={i,dir:-first};
  else delete tblSort[key];
  document.querySelectorAll('table.srt').forEach(x=>{if(x.dataset.srtKey===key)srtApply(x);});   // every division at once
}
const srtScan=()=>{if(window.document)document.querySelectorAll('table.srt:not([data-srt-key])').forEach(srtWire);};   // the window may be closing
new MutationObserver(srtScan).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const th=e.target.closest&&e.target.closest('table.srt th.srt-h');if(th)srtClick(th);});
// Enter or Space on a heading sorts, before the game's own shortcuts see the key
window.addEventListener('keydown',e=>{
  const el=document.activeElement;
  if(!el||!el.classList.contains('srt-h')||e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();e.stopPropagation();el.click();
},true);

// ═══════════════════════════════════════════════
// FIND A FIGHTER
// ═══════════════════════════════════════════════
const foldTxt=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function findFighters(q){
  const words=foldTxt(q).split(/\s+/).filter(Boolean);if(!words.length)return [];
  return S.fighters.filter(f=>{const h=foldTxt(f.name+' '+(f.nick||''));return words.every(w=>h.includes(w));})
    .sort((a,b)=>(!!a.retired-!!b.retired)||(!!b.myFighter-!!a.myFighter)||(a.rank||999)-(b.rank||999)).slice(0,30);
}
// before you type: your own, and when comparing, the best in the same division
function findSuggest(vs){
  const own=S.myF.filter(f=>f!==vs&&(!vs||isFem(f)===isFem(vs))).sort((a,b)=>(!!vs&&b.dIdx===vs.dIdx)-(!!vs&&a.dIdx===vs.dIdx)||(a.rank||999)-(b.rank||999)).slice(0,8);
  const top=vs?(S.rankings[vs.dIdx]||[]).filter(f=>f!==vs&&!own.includes(f)).slice(0,10):[];
  return own.concat(top);
}
let findVs=null;   // set while picking someone to compare with
function findRowHTML(f){
  return `<div class="find-row"><button class="find-go" data-find="${f.id}">${nbf(f.nat)}<span><b>${f.name}</b><small>${DIVS[f.dIdx].abbr} #${f.rank} · ${f.wins}-${f.losses}${f.draws?'-'+f.draws:''} · ${f.retired?'retired':f.myFighter?'yours':f.stable||'free agent'}</small></span><em>${rtgTxt(f)}</em></button>${findVs?'':`<button class="find-cmp" data-findcmp="${f.id}" aria-label="Compare ${f.name}" title="Compare">⚖</button>`}</div>`;
}
function findRender(){
  const q=document.getElementById('find-q').value,list=document.getElementById('find-list');
  const rows=q.trim()?findFighters(q).filter(f=>f!==findVs):findSuggest(findVs);
  list.innerHTML=rows.map(findRowHTML).join('')||`<div class="snote">${q.trim()?'Nobody by that name.':'Type a name or a nickname.'}</div>`;
  list.querySelectorAll('[data-find]').forEach(b=>b.onclick=()=>{
    const f=fById(+b.dataset.find),vs=findVs;if(!f)return;
    closeFind();
    if(vs)openCompare(vs,f);else showProfile(f);
  });
  list.querySelectorAll('[data-findcmp]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.findcmp);if(f)openFind(f);});
}
function openFind(vs){
  findVs=vs||null;
  document.getElementById('find-title').textContent=findVs?`COMPARE ${surname(findVs).toUpperCase()} WITH…`:'FIND A FIGHTER';
  const q=document.getElementById('find-q');q.value='';findRender();
  document.getElementById('find-bg').classList.add('on');
  if(!noHover())q.focus();   // on a phone the keyboard would cover the list
}
const closeFind=()=>document.getElementById('find-bg').classList.remove('on');

// ═══════════════════════════════════════════════
// SIDE BY SIDE
// ═══════════════════════════════════════════════
// Each row gives both men a value and the range you can be sure of; a side is lit only when it's clearly better
function cmpRows(a,b){
  const exact=v=>[v,v],rtg=f=>{const w=fogOf(f)*3;return [rtgEst(f)-w,rtgEst(f)+w];};
  const edge=(x,y)=>!x||!y?0:x[0]>y[1]?1:y[0]>x[1]?2:0;
  const row=(l,va,vb,ra,rb)=>({l,a:va,b:vb,edge:edge(ra,rb)});
  const form=f=>(f.hist||[]).slice(0,5).map(x=>`<span class="fdot ${x.r==='W'?'w':x.r==='D'||x.r==='NC'?'d':'l'}"></span>`).join('')||'—';
  const belts=f=>getBelts(f.id).map(x=>x.org).join(' ')||'—';
  const same=a.dIdx===b.dIdx,A=pfAttrs(a),B=pfAttrs(b);
  const out=[{g:'Career'},
    row('Record',recTxt(a),recTxt(b)),
    row('Stopped',koPct(a)+'%',koPct(b)+'%',exact(koPct(a)),exact(koPct(b))),
    row('World rank',`#${a.rank}`,`#${b.rank}`,same?exact(-a.rank):null,same?exact(-b.rank):null),
    row('Belts',belts(a),belts(b)),
    row('Form',form(a),form(b)),
    row('Age',a.age,b.age),
    row('Star power',Math.round(a.starPower||0),Math.round(b.starPower||0),exact(Math.round(a.starPower||0)),exact(Math.round(b.starPower||0))),
    {g:'Make-up'},
    row('Style',STYLES[a.styleKey||'BOXER_P'].name,STYLES[b.styleKey||'BOXER_P'].name),
    row('Stance',stanceName(a),stanceName(b)),
    row('Rating',rtgTxt(a),rtgTxt(b),rtg(a),rtg(b))];
  PF_GROUPS.forEach(([g,list])=>{out.push({g});list.forEach(([k,l],i)=>{
    const ra=pfRange(a,k,i,A[k]),rb=pfRange(b,k,i,B[k]);out.push(row(l,scTxt(ra),scTxt(rb),ra,rb));});});
  return out;
}
function openCompare(a,b){
  const rows=cmpRows(a,b),head=(f,side)=>`<div class="cmp-man ${side}"><div class="cmp-pt">${genAvatar(f)}</div><button class="cmp-name" data-cmpgo="${f.id}">${f.name}</button><small>${DIVS[f.dIdx].abbr} · ${f.myFighter?'yours':f.stable||'free agent'}</small>${fogOf(f)?`<small class="cmp-est">🔭 estimates</small>`:''}<button class="btn" data-cmpswap="${side}">CHANGE</button></div>`;
  const n=side=>rows.filter(r=>r.edge===side).length,met=(S.h2h||{})[pairKey(a,b)];
  let h2h='';
  if(met&&met.length){const w=x=>met.filter(m=>m.w===x.id).length;h2h=`<div class="cmp-met">They've met ${met.length} time${met.length>1?'s':''}: ${surname(a)} ${w(a)}, ${surname(b)} ${w(b)}${met.length-w(a)-w(b)?`, ${met.length-w(a)-w(b)} drawn or no contest`:''}.</div>`;}
  document.getElementById('cmp-body').innerHTML=`<div class="cmp-head">${head(a,'l')}<span class="cmp-vs">VS</span>${head(b,'r')}</div>${h2h}
    <div class="cmp-tally">Clearly ahead in <b class="l">${n(1)}</b> · <b class="r">${n(2)}</b></div>`+
    rows.map(r=>r.g?`<div class="cmp-g">${r.g}</div>`:`<div class="cmp-row"><span class="cmp-a${r.edge===1?' on':''}">${r.a}</span><span class="cmp-l">${r.l}</span><span class="cmp-b${r.edge===2?' on':''}">${r.b}</span></div>`).join('');
  const body=document.getElementById('cmp-body');
  body.querySelectorAll('[data-cmpgo]').forEach(x=>x.onclick=()=>{const f=fById(+x.dataset.cmpgo);if(f){closeCompare();showProfile(f);}});
  // changing one side keeps the other
  body.querySelectorAll('[data-cmpswap]').forEach(x=>x.onclick=()=>{const keep=x.dataset.cmpswap==='l'?b:a;closeCompare();openFind(keep);});
  document.getElementById('cmp-bg').classList.add('on');
}
const closeCompare=()=>document.getElementById('cmp-bg').classList.remove('on');

document.getElementById('find-btn').onclick=()=>openFind();
document.getElementById('find-q').oninput=findRender;
document.getElementById('find-q').onkeydown=e=>{
  if(e.key==='Escape')closeFind();
  else if(e.key==='Enter')document.querySelector('#find-list [data-find]')?.click();
};
[['find',closeFind],['cmp',closeCompare]].forEach(([id,close])=>{
  document.getElementById(id+'-x').onclick=close;
  document.getElementById(id+'-bg').onclick=e=>{if(e.target===e.currentTarget)close();};
});
// "/" opens the search from anywhere on the main screen
document.addEventListener('keydown',e=>{
  if(e.key!=='/'||!gameReady||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||document.querySelector('.mbg.on,.evbg.on,.hud.on'))return;
  e.preventDefault();openFind();
});
GUIDE.splice(10,0,['🔎 Find, sort & compare',`The <b>🔍</b> button (or <b>/</b>) finds any fighter by name or nickname. Tap a column heading in the rankings and other tables to sort by it: again to reverse, a third time to go back. <b>⚖ Compare</b>, on a profile or in the search, sets two fighters side by side; a value is lit only when one is clearly ahead, so scouting estimates that overlap count as level.`]);
