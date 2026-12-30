// ═══════════════════════════════════════════════
// FIGHTER PROFILE — tabs, scouting report, full fight record
// ═══════════════════════════════════════════════
// Every bout is logged from recordBout with the opponent's record as it was going in:
// [week, opp name, opp id, W, L, D, result, method, round, title orgs, opp rank]
const BL_MAX=100;      // saves keep fewer for other people's fighters (serializeGame)
function boutLog(fa,fb,res,ctx){
  const orgs=ctx&&ctx.title&&ctx.orgs?ctx.orgs.join('/'):'';
  [[fa,fb],[fb,fa]].forEach(([f,o])=>{
    const r=res.nc?'NC':res.draw?'D':res.winner.id===f.id?'W':'L';
    f.bl=f.bl||[];
    f.bl.unshift([S.week,o.name,o.id,o.wins||0,o.losses||0,o.draws||0,r,res.method,res.koRnd||0,orgs,o.rank||0]);
    if(f.bl.length>BL_MAX)f.bl.length=BL_MAX;
  });
}
// newest first; saves from before the log fill in from the short history
function boutRows(f){
  const rows=(f.bl||[]).map(b=>({wk:b[0],opp:b[1],id:b[2],rec:`${b[3]}-${b[4]}${b[5]?'-'+b[5]:''}`,r:b[6],m:b[7],rnd:b[8],title:b[9],rank:b[10]}));
  const from=rows.length?rows[rows.length-1].wk:Infinity;
  (f.hist||[]).forEach(h=>{if(h.week<from)rows.push({wk:h.week,opp:h.opp,r:h.r,m:h.method});});
  return rows;
}
const methodShort=m=>/decision|draw/i.test(m||'')?String(m).split(' ').map(w=>w[0]).join(''):m||'—';

// the ratings, all on one 1–20 scale (each one is something the fight engine uses)
function pfAttrs(f){
  const R=tbBase(f),k=skOf(f),c=v=>Math.max(1,Math.min(20,Math.round(v)));
  return {HP:c(R.HP*2),HS:c((f.speed||60)/5),PA:c((R.PA-20)/2+(k.acc||0)),AG:c(R.AG*2+(k.agg||0)),DF:c(R.DF*2+(k.def||0)),
    KD:c(R.KD*2),KR:c(R.KR*2+(k.rec||0)),CT:c(R.CT*2+(k.cut||0)),CF:c(R.CF/15*20+(k.ctl||0)),EN:c(R.EN*2+(k.end||0))};
}
// average and spread of each rating in his division
function pfDivision(f){
  const pool=S.fighters.filter(x=>x.dIdx===f.dIdx&&!x.retired).map(pfAttrs),mine=pfAttrs(f),out={};
  Object.keys(mine).forEach(k=>{
    const n=pool.length||1,avg=pool.reduce((s,a)=>s+a[k],0)/n,sd=Math.sqrt(pool.reduce((s,a)=>s+(a[k]-avg)**2,0)/n)||1;
    out[k]={v:mine[k],avg,z:(mine[k]-avg)/sd};
  });
  return out;
}
const PF_GOOD={HP:'Heavy hands: can end it with one shot',HS:'Quick hands',PA:'Picks his punches and lands a high share',AG:'Takes the fight to the other man',DF:'Hard to hit cleanly',KD:'Takes a punch well',KR:'Recovers quickly when hurt',CT:'His skin rarely splits',CF:'Dictates range and pace',EN:'Strong in the late rounds'};
const PF_BAD={HP:'Little power to keep opponents honest',HS:'Slow of hand',PA:'Wild: misses a lot',AG:'Slow to engage',DF:'There to be hit',KD:'Suspect chin',KR:'Struggles to recover once dropped',CT:'Cuts easily',CF:'Gets led around the ring',EN:'Fades late'};
const PF_PLAN={KD:'He can be dropped: sit down on your shots when the openings come.',KR:'Once you hurt him, go after him.',CT:'Sharp work to the face could get him stopped on cuts.',EN:'Stay with him early and take him into the late rounds.',DF:'Pressure pays: he can be hit.',PA:'Make him miss and counter.',HP:'You can afford to walk him down.',HS:'Beat him to the punch.',CF:'Take the centre of the ring and set the pace.',AG:'Start fast and bank the early rounds.'};
const PF_DANGER={HP:'Don\'t stand and trade with him.',CF:'Don\'t let him settle into his rhythm.',EN:'Don\'t expect him to tire.',HS:'Don\'t get drawn into a speed contest.'};
// the coachable ring skills, on the Training tab
function skillTrainHTML(f){
  const A=pfAttrs(f),pts=f.trainPts||0;
  return `<div class="sk-h">RING SKILLS <span>out of 20</span></div>`+SK_KEYS.map(k=>{const S_=SKILLS[k],v=A[S_.rt],room=skRoom(f,k);
    return `<div class="sk-r"><span class="sk-l">${S_.l}<em>${S_.d}</em></span><b>${v}</b>${S_.train?room?`<button class="tbtn" data-skill="${k}" aria-label="Train ${S_.l}" ${pts<skCost(f,k)?'disabled':''}>+1 · ${skCost(f,k)}pt</button>`:'<span class="sk-n">at its best</span>':'<span class="sk-n">natural</span>'}</div>`;}).join('');
}
function pfScout(f){
  const D=pfDivision(f),keys=Object.keys(D);
  const good=keys.filter(k=>D[k].z>=.8&&D[k].v>=11).sort((a,b)=>D[b].z-D[a].z).slice(0,3);
  const bad=keys.filter(k=>D[k].z<=-.8&&D[k].v<=11).sort((a,b)=>D[a].z-D[b].z).slice(0,3);
  const facts=[],w=f.wins||0,l=f.losses||0,out=w+l?layoffOf(f):0;
  if(w>=3&&!l)facts.push(`Unbeaten in ${boutsOf(f)}.`);
  if(w>=5)facts.push(`${koOf(f)} of ${w} wins inside the distance.`);
  if(out>=26)facts.push(`Out of the ring for ${out} weeks.`);
  const plan=[...bad.slice(0,2).map(k=>PF_PLAN[k]),...good.filter(k=>PF_DANGER[k]).slice(0,1).map(k=>PF_DANGER[k])];
  return {good,bad,facts,plan};
}
// how well you know him, with the offer of a paid report
function pfKnowHTML(f){
  const w=fogOf(f);
  if(S.fog===false||f.myFighter)return '';
  return `<div class="sc-bar"><span>🔭 ${SC_LEVELS[w]}${w?' · numbers are estimates':''}</span>${w?`<button class="btn b" data-scout="${f.id}">SCOUT HIM — ${money(scoutFee(f))}</button>`:''}</div>`;
}
function pfCoreHTML(f){
  return [['POWER',f.power,'#dd4400',3],['SPEED',f.speed,'#0088bb',4],['CHIN',f.chin,'#8844cc',5]].map(([k,v,c,n])=>{
    const [a,b]=scRange(f,v,n,fogOf(f)*4,1,99);
    return `<div class="arow"><div class="aname">${k}</div><div class="abg"><div class="afill" style="width:${a}%;background:${c}"></div>${b>a?`<div class="afill maybe" style="left:${a}%;width:${b-a}%;background:${c}"></div>`:''}</div><div class="aval">${scTxt([a,b])}</div></div>`;}).join('');
}
function pfScoutHTML(f){
  if(fogOf(f)>=2)return `<div class="pf-h">Scouting report</div><div class="pf-li none">Not enough is known to judge him yet. Put one of yours in with him, study him for a signed fight or pay for a report.</div>${pfScout(f).facts.length?`<div class="pf-facts">${pfScout(f).facts.join(' ')}</div>`:''}`;
  const s=pfScout(f),li=(keys,T,cls,none)=>keys.length?keys.map(k=>`<div class="pf-li ${cls}">${T[k]}</div>`).join(''):`<div class="pf-li none">${none}</div>`;
  return `<div class="pf-h">Scouting report <span>against the ${DIVS[f.dIdx].name} division${fogOf(f)?' · early view':''}</span></div>
    <div class="pf-two"><div><div class="pf-sub">Strengths</div>${li(s.good,PF_GOOD,'good','Nothing that stands out')}</div>
    <div><div class="pf-sub">Weaknesses</div>${li(s.bad,PF_BAD,'bad','No obvious hole')}</div></div>
    ${s.plan.length?`<div class="pf-sub">${f.myFighter?'How opponents will come at him':'How to beat him'}</div>${s.plan.map(p=>`<div class="pf-li">${p}</div>`).join('')}`:''}
    ${s.facts.length?`<div class="pf-facts">${s.facts.join(' ')}</div>`:''}`;
}
function pfForm(f){
  const L=boutRows(f).slice(0,6).reverse();
  return L.length?`<span class="pf-form" title="Last ${L.length}, oldest first">${L.map(b=>`<i class="${b.r==='W'?'w':b.r==='L'?'l':'d'}">${b.r==='NC'?'N':b.r}</i>`).join('')}</span>`:'';
}
function pfRecordHTML(f){
  const w=f.wins||0,l=f.losses||0,d=f.draws||0,nc=f.ncs||0,total=w+l+d+nc,rows=boutRows(f);
  const tile=(v,k)=>`<div><b>${v}</b><span>${k}</span></div>`;
  let h=`<div class="pf-tiles">${tile(total,'Fights')}${tile(w,'Won')}${tile(l,'Lost')}${tile(d,'Drawn')}${tile(koOf(f),'Won by KO')}${tile(w?Math.round(koOf(f)/w*100)+'%':'—','KO rate')}</div>`;
  if(!rows.length)return h+`<div class="pf-note">${total?'These bouts happened before he came onto your radar: no details on file.':'Yet to make his debut.'}</div>`;
  h+=`<div class="tblwrap"><table class="srt pf-tbl"><thead><tr><th>Date</th><th></th><th>Opponent</th><th>How</th><th>Rd</th></tr></thead><tbody>`+
    rows.map(b=>`<tr><td class="dt">${wkShort(b.wk)}</td><td><i class="pf-r ${b.r==='W'?'w':b.r==='L'?'l':'d'}">${b.r}</i></td>
      <td>${b.id&&fById(b.id)?`<a class="pf-opp" data-pf="${b.id}">${b.opp}</a>`:b.opp}${b.rec?`<span class="pf-orec">${b.rec}${b.rank?` · #${b.rank}`:''}</span>`:''}${b.title?`<span class="pf-title">${b.title} title</span>`:''}</td>
      <td title="${b.m}" data-sv="${methodShort(b.m)}">${(rp=>rp?`<button class="pf-rep" data-rep="${rp.id}" aria-label="${methodShort(b.m)}: see the fight round by round">${methodShort(b.m)} 📊</button>`:methodShort(b.m))(b.id&&repOf(b.wk,f.id,b.id))}</td><td>${b.rnd||'—'}</td></tr>`).join('')+`</tbody></table></div>`;
  if(rows.some(b=>b.id&&repOf(b.wk,f.id,b.id)))h+=`<div class="pf-note">📊 opens a bout round by round.</div>`;
  if(total>rows.length)h+=`<div class="pf-note">${total-rows.length} earlier bout${total-rows.length>1?'s':''} without details on file.</div>`;
  return h;
}
let profTab='overview';
function pfTabs(f){
  const tabs=[['overview','Overview'],['attrs','Attributes'],['record','Record'],['career','Career'],...(f.myFighter?[['camp','Training']]:[])];
  if(!tabs.some(t=>t[0]===profTab))profTab='overview';
  const bar=document.getElementById('prof-tabs');
  const show=t=>{profTab=t;
    bar.querySelectorAll('button').forEach(b=>{const on=b.dataset.pt===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
    document.querySelectorAll('#prof-bg .ppane').forEach(p=>p.classList.toggle('on',p.dataset.p===t));};
  bar.innerHTML=tabs.map(([k,l])=>`<button role="tab" data-pt="${k}">${l}</button>`).join('');
  bar.querySelectorAll('button').forEach(b=>{b.onclick=()=>show(b.dataset.pt);});
  show(profTab);
}
