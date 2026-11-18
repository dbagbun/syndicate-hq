// ═══════════════════════════════════════════════
// BACKUP & TRANSFER — download a backup file, or copy a "save code" (plain
// letters and numbers, safe to paste into a message or a note) to move a
// career to another device; restore either one, after a preview of what's in
// it. A reminder comes once a year if you haven't backed up.
// State: S.lastBackup (week of the last backup)
// ═══════════════════════════════════════════════
const BK_TAG='SHQ1:';
// the current career as a save code: compressed, then base64 so it survives copy and paste
function bkCode(){
  const z=lzPack(JSON.stringify(serializeGame())),parts=[];
  for(let i=0;i<z.length;i+=4096){let s='';const end=Math.min(z.length,i+4096);for(let j=i;j<end;j++){const c=z.charCodeAt(j);s+=String.fromCharCode(c>>8,c&255);}parts.push(btoa(s));}
  return BK_TAG+parts.join('.');
}
function bkUncode(code){
  const t=code.trim().replace(/\s+/g,'');if(!t.startsWith(BK_TAG))throw new Error('not a save code');
  let z='';t.slice(BK_TAG.length).split('.').forEach(p=>{const s=atob(p);for(let j=0;j+1<s.length;j+=2)z+=String.fromCharCode(s.charCodeAt(j)<<8|s.charCodeAt(j+1));});
  return lzUnpack(z);
}
// a file or a pasted code → the save data, or null
function bkRead(text){
  try{const t=(text||'').trim();const json=t.startsWith(BK_TAG)?bkUncode(t):saveText(t);const d=JSON.parse(json);return d&&d.v===3&&Array.isArray(d.fighters)?{d,json}:null;}catch(e){return null;}
}
function bkDescribe(d){
  const st=d.st||{},C=st.career||{},y0=st.cal&&st.cal.y0?st.cal.y0:REAL_YEAR-(Math.ceil((st.week||1)/52)-1);
  const mode=st.mode==='boxer'?'Boxer':st.mode==='promo'?'Promotion':'Stable';
  return `${C.gym||'A career'} (${mode}) — ${wkTxtFor(st.week||1,y0)}, ${money(st.cash||0)}, ${(d.myF||[]).length} fighter${(d.myF||[]).length===1?'':'s'}`;
}
function bkMark(){S.lastBackup=S.week;try{saveGame();}catch(e){}}
function bkDownload(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(serializeGame())],{type:'application/json'}));
  a.download=`syndicate-hq-${((S.career&&S.career.gym)||'career').replace(/[^A-Za-z0-9]+/g,'-').toLowerCase()}-${wkShort(S.week).replace(/ /g,'-')}.json`;a.click();
  bkMark();toast('⬇ Backup downloaded.','g',2500);
}
// write a save into the current slot and start it
function bkRestore(R){
  if(!confirm(`Restore ${bkDescribe(R.d)}?\n\nThis replaces the career in slot ${SAVE_SLOT+1}.`))return false;
  try{localStorage.setItem(SAVE_KEY,lzPack(R.json));}catch(e){alert('There is not enough storage space on this device for that save.');return false;}
  gameReady=false;clearTimeout(saveTimer);location.reload();return true;
}
function bkPickFile(onText){
  const inp=document.createElement('input');inp.type='file';inp.accept='.json,.txt,application/json,text/plain';
  inp.onchange=()=>{const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>onText(String(r.result));r.readAsText(f);};inp.click();
}
function openBackup(msg){
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent='💾 BACKUP & TRANSFER';
  const last=S.lastBackup!=null?`Last backup: ${wkTxt(S.lastBackup)}.`:'Never backed up.';
  body.innerHTML=`${msg?`<div class="dr-res">${msg}</div>`:''}
    <div class="snote" style="margin-top:0">Your career is saved in this browser automatically. A backup keeps a copy somewhere safe — and moves it to another device. ${last}</div>
    <div class="ptitle">Back up</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" id="bk-dl" style="flex:1">⬇ DOWNLOAD BACKUP FILE</button><button class="btn" id="bk-code" style="flex:1">📋 COPY SAVE CODE</button></div>
    <textarea id="bk-out" class="bk-ta" readonly style="display:none"></textarea>
    <div class="ptitle" style="margin-top:12px">Restore</div>
    <div class="snote" style="margin-top:0">Open a backup file, or paste a save code. You'll see what's in it before anything is replaced.</div>
    <textarea id="bk-in" class="bk-ta" placeholder="Paste a save code (it starts SHQ1:) or the contents of a backup file"></textarea>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="bk-file" style="flex:1">⬆ OPEN BACKUP FILE</button><button class="btn b" id="bk-paste" style="flex:1">📥 RESTORE PASTED CODE</button></div>
    <div class="snote" id="bk-prev" style="margin-top:6px"></div>`;
  bg.classList.add('on');
  body.querySelector('#bk-dl').onclick=()=>{bkDownload();openBackup('Backup downloaded. Keep it somewhere safe — or open it on another device.');};
  body.querySelector('#bk-code').onclick=()=>{const c=bkCode(),ta=body.querySelector('#bk-out');ta.style.display='';ta.value=c;ta.select();
    let copied=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(c);copied=true;}else copied=document.execCommand('copy');}catch(e){}
    bkMark();toast(copied?`📋 Save code copied (${Math.round(c.length/1024)} KB of text). Paste it on the other device.`:'Select the code below and copy it.','g',4000);};
  const prev=R=>{body.querySelector('#bk-prev').textContent=R?`Found: ${bkDescribe(R.d)}.`:'That is not a Syndicate HQ save.';};
  body.querySelector('#bk-in').oninput=()=>{const v=body.querySelector('#bk-in').value;if(v.trim().length>20)prev(bkRead(v));};
  body.querySelector('#bk-paste').onclick=()=>{const R=bkRead(body.querySelector('#bk-in').value);prev(R);if(R)bkRestore(R);};
  body.querySelector('#bk-file').onclick=()=>bkPickFile(t=>{const R=bkRead(t);prev(R);if(R)bkRestore(R);});
}
// once a year: a nudge if there's no recent backup
function bkInbox(items){
  if(S.week<52||(S.lastBackup!=null&&S.week-S.lastBackup<52))return;
  items.push({type:'inf',icon:'💾',title:'BACK UP YOUR CAREER',desc:`${S.lastBackup!=null?`Your last backup was ${wkTxt(S.lastBackup)}.`:'You have never backed up this career.'} A backup file or save code keeps it safe — and lets you carry on on another device.`,
    btns:[{l:'💾 BACKUP & TRANSFER',c:'g',fn:()=>openBackup()},{l:'Not now',c:'b',fn:()=>{S.lastBackup=S.week-26;}}]});
}
GUIDE.splice(11,0,['💾 Backup & transfer',`Settings → <b>Backup & transfer</b>: download a backup file, or copy a <b>save code</b> — plain text you can paste into a message or a note — to move your career to another device (phone to computer, or the other way). Restore from a file or a pasted code; you'll see what's in it before anything is replaced. The start menu can also export, import or paste into any of the three save slots.`]);
