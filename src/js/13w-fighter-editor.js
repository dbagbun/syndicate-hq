// ═══════════════════════════════════════════════
// FIGHTER EDITOR — create your own fighter: name, nickname, country,
// division, age, style, stance, ratings, potential and record. Release him
// into the world as a free agent (anyone can sign him, you included), or keep
// him for dream fights only. State: S.customF (dream-only fighters); world
// fighters you created carry f.custom.
// ═══════════════════════════════════════════════
function cfState(){if(!S.customF)S.customF=[];return S.customF;}
const CF_LIM={power:[30,99],speed:[30,99],chin:[30,99],pot:[40,99],age:[17,45],w:[0,80],l:[0,40],ko:[0,80]};
const cfClamp=(k,v)=>{const[a,b]=CF_LIM[k];return Math.max(a,Math.min(b,Math.round(+v||0)));};
// read and check the form; returns {spec} or {err}
function cfRead(box){
  const v=id=>box.querySelector('#'+id).value,n=id=>+box.querySelector('#'+id).value;
  const name=v('cf-name').trim().replace(/\s+/g,' ');
  if(name.length<3)return {err:'Give him a name (at least 3 letters).'};
  if(S.fighters.some(f=>f.name.toLowerCase()===name.toLowerCase())||cfState().some(c=>c.name.toLowerCase()===name.toLowerCase()))return {err:'There is already a fighter called '+name+'.'};
  const spec={name,nick:v('cf-nick').trim().slice(0,20),nat:v('cf-nat'),d:+v('cf-div'),style:v('cf-style'),stance:v('cf-stance'),
    age:cfClamp('age',n('cf-age')),power:cfClamp('power',n('cf-power')),speed:cfClamp('speed',n('cf-speed')),chin:cfClamp('chin',n('cf-chin')),
    pot:cfClamp('pot',n('cf-pot')),w:cfClamp('w',n('cf-w')),l:cfClamp('l',n('cf-l')),dest:v('cf-dest')};
  spec.ko=Math.min(spec.w,cfClamp('ko',n('cf-ko')));
  spec.pot=Math.max(spec.pot,Math.round((spec.power+spec.speed+spec.chin)/3));
  return {spec};
}
// build the fighter: into the world as a free agent, or kept for dream fights
function cfCreate(spec){
  if(spec.dest==='dream'){
    const r=Math.round((spec.power+spec.speed+spec.chin)/3);
    const c={name:spec.name,nat:spec.nat,w:spec.w,l:spec.l,d:0,ko:spec.ko,t:0,def:0,div:DIVS[spec.d].abbr,fem:isW(spec.d),custom:true,nick:spec.nick,
      pk:{p:spec.power,s:spec.speed,c:spec.chin,st:spec.style,sn:spec.stance,pr:r}};
    cfState().push(c);log(`✏️ ${spec.name} is ready for the dream fights.`,'blue');return c;
  }
  const f=newF({dIdx:spec.d});
  Object.assign(f,{name:spec.name,nick:spec.nick||genNick(f),nat:NATIONS.find(x=>x.code===spec.nat)||f.nat,styleKey:spec.style,stance:spec.stance,age:spec.age,
    power:spec.power,speed:spec.speed,chin:spec.chin,sk:{},pot:spec.pot,wins:spec.w,losses:spec.l,draws:0,kos:spec.ko,streak:0,hist:[],stable:null,contract:null,myFighter:false,custom:true,starPower:Math.min(40,Math.round(spec.w/2))});
  f.rating=Math.round((f.power+f.speed+f.chin)/3);f.peakRating=f.rating;f.rH=[f.rating];
  if(divLimit(f.dIdx))f.walkLb=Math.round(divLimit(f.dIdx)*1.07*2)/2;
  S.fighters.push(f);rebuildR();
  log(`✏️ ${f.name} (${DIVS[f.dIdx].name}, ${f.wins}-${f.losses}) enters the sport as a free agent — world #${f.rank}.`,'blue');
  return f;
}
function cfFormHTML(){
  const nats=NATIONS.slice().sort((a,b)=>a.name.localeCompare(b.name));
  const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${k}"${String(k)===String(v)?' selected':''}>${l}</option>`).join('')}</select>`;
  const num=(id,l,v,k)=>`<label>${l}<input id="${id}" type="number" min="${CF_LIM[k][0]}" max="${CF_LIM[k][1]}" value="${v}"></label>`;
  return `<div class="su-f"><label>Name<input id="cf-name" maxlength="28" placeholder="e.g. Danny Bevan"></label><label>Nickname<input id="cf-nick" maxlength="20" placeholder="optional"></label></div>
    <div class="su-f"><label>Country${sel('cf-nat',nats.map(n=>[n.code,n.name]),'UK')}</label><label>Division${sel('cf-div',DIVS.map((d,i)=>[i,d.name]),6)}</label></div>
    <div class="su-f"><label>Style${sel('cf-style',SK.map(k=>[k,STYLES[k].name]),'BOXER_P')}</label><label>Stance${sel('cf-stance',Object.entries(STANCES).map(([k,s])=>[k,s.name]),'O')}</label></div>
    <div class="cf-grid">${num('cf-power','Power',70,'power')}${num('cf-speed','Speed',70,'speed')}${num('cf-chin','Chin',70,'chin')}${num('cf-pot','Potential',80,'pot')}${num('cf-age','Age',24,'age')}${num('cf-w','Wins',10,'w')}${num('cf-l','Losses',1,'l')}${num('cf-ko','KOs',6,'ko')}</div>
    <div class="su-f"><label>Where he goes${sel('cf-dest',[['world','Into the world — a free agent anyone can sign'],['dream','Dream fights only']],'world')}</label></div>
    <div class="snote" id="cf-prev" style="margin:4px 0"></div>`;
}
function cfPreview(box){
  const R=cfRead(box);const el=box.querySelector('#cf-prev');
  if(R.err&&!/name/.test(R.err)){el.textContent=R.err;return;}
  const s=R.spec||(()=>{const n=id=>+box.querySelector('#'+id).value;return {power:n('cf-power'),speed:n('cf-speed'),chin:n('cf-chin'),style:box.querySelector('#cf-style').value,age:n('cf-age'),w:n('cf-w')};})();
  const r=Math.round((cfClamp('power',s.power)+cfClamp('speed',s.speed)+cfClamp('chin',s.chin))/3);
  const T=tbRatings({sk:{},power:s.power,speed:s.speed,chin:s.chin,rating:r,styleKey:s.style,age:s.age,wins:s.w,scars:{}});
  el.textContent=`Rating ${r} · Control ${T.CF} · Power ${T.HP} · Defence ${T.DF} · Chin ${T.KD} · Endurance ${T.EN}`;
}
function openEditor(msg){
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent='✏️ CREATE A FIGHTER';
  const mine=[...S.fighters.filter(f=>f.custom),...cfState().map((c,i)=>({...c,dreamIdx:i}))];
  body.innerHTML=`${msg?`<div class="dr-res">${msg}</div>`:''}${cfFormHTML()}
    <button class="btn g" id="cf-go" style="width:100%;margin-top:4px">✏️ CREATE</button>
    ${mine.length?`<div class="ptitle" style="margin-top:12px">Fighters you've created</div><div class="bxs-log">${mine.map(f=>`<div>${f.dreamIdx!=null?`<b>${f.name}</b> — dream fights only, ${f.div} · ${f.w}-${f.l} <button class="linkbtn" data-cfdel="${f.dreamIdx}">delete</button>`:`<b>${f.name}</b> — ${DIVS[f.dIdx].abbr} #${f.rank} · ${recTxt(f)} · ${f.myFighter?'yours':f.stable||'free agent'} <button class="linkbtn" data-cfview="${f.id}">profile</button>`}</div>`).join('')}</div>`:''}`;
  bg.classList.add('on');
  body.querySelectorAll('#cf-power,#cf-speed,#cf-chin,#cf-style,#cf-age,#cf-w').forEach(el=>el.oninput=el.onchange=()=>cfPreview(body));cfPreview(body);
  body.querySelector('#cf-go').onclick=()=>{const R=cfRead(body);if(R.err){toast(R.err,'r',3500);return;}const f=cfCreate(R.spec);renderAll();
    openEditor(R.spec.dest==='dream'?`${f.name} is ready for the dream fights (History → Hall of Fame → Dream fights).`:`${f.name} enters the sport as a free agent: ${DIVS[f.dIdx].name} #${f.rank}. Sign him from the market — before someone else does.`);};
  body.querySelectorAll('[data-cfdel]').forEach(b=>b.onclick=()=>{cfState().splice(+b.dataset.cfdel,1);openEditor();});
  body.querySelectorAll('[data-cfview]').forEach(b=>b.onclick=()=>{const f=fById(+b.dataset.cfview);if(f){bg.classList.remove('on');showProfile(f);}});
}
// the button sits on both signing markets
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cfopen]');if(t)openEditor();});
GUIDE.splice(10,0,['✏️ Create a fighter',`On the signing market, <b>Create a fighter</b> lets you build your own: name, nickname, country, division, age, style, stance, power, speed, chin, potential and record. Release him into the world as a <b>free agent</b> — you can sign him, but so can everyone else — or keep him for <b>dream fights</b> only, where he can take on the Hall of Fame.`]);
