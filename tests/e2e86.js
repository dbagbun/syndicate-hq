// Sortable tables, fighter search and side-by-side comparison
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);
(async()=>{
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  const w=new JSDOM(html,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{},set:()=>true});w.confirm=()=>true;w.alert=()=>{};w.localStorage.setItem('shq_guide','1');}}).window;
  const d=w.document,E=x=>w.eval(x);
  const waitFor=async(fn,label)=>{const t=Date.now();while(Date.now()-t<20000){try{if(fn())return;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);};
  await waitFor(()=>d.getElementById('su-go'),'setup');
  d.querySelector('[data-roster="classic"]').click();d.getElementById('su-go').click();
  await waitFor(()=>E("typeof gameReady!=='undefined'&&gameReady"),'init');

  const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
  const col=(t,i)=>[...t.tBodies[0].rows].map(r=>r.cells[i].textContent.trim());
  const go=async tab=>{E(`setTab('${tab}')`);await sleep(30);};
  const enter=el=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));

  console.log('Sorting');
  await go('rankings');
  let t=$('table.rk-table');const head=i=>t.tHead.rows[0].cells[i];
  ok(!!t&&head(4).classList.contains('srt-h')&&head(4).tabIndex===0,'Ranking headings can be tapped and reached by keyboard');
  const before=col(t,1).join(),num=x=>+x.replace('~','');
  head(4).click();let v=col(t,4).map(num);
  ok(v.every((x,i)=>!i||v[i-1]>=x)&&head(4).getAttribute('aria-sort')==='descending','By rating, best first (as shown, estimates included)');
  ok($$('table.rk-table').every(x=>x.tHead.rows[0].cells[4].classList.contains('s-desc')),'Every division follows');
  head(4).click();v=col(t,4).map(num);ok(v.every((x,i)=>!i||v[i-1]<=x),'Again reverses');
  head(4).click();ok(col(t,1).join()===before&&!head(4).classList.contains('s-asc'),'A third time restores the rankings');
  head(1).click();const names=[...t.tBodies[0].rows].map(r=>r.cells[1].dataset.sv);
  ok(names.every((x,i)=>!i||names[i-1].localeCompare(x)<=0),'Names sort A to Z, not by country code');
  E('renderStage()');await sleep(30);t=$('table.rk-table');
  ok(head(1).classList.contains('s-asc'),'The choice is remembered when the screen is redrawn');
  const wk=E('S.week');head(3).focus();enter(head(3));
  ok(head(3).classList.contains('s-desc')&&E('S.week')===wk,'Enter on a heading sorts and does not advance the week');
  const rec=col(t,3).map(x=>{const[a,b]=x.split('-').map(Number);return a*1000-b*10;});
  ok(rec.every((x,i)=>!i||rec[i-1]>=x),'Records sort by wins, then fewest defeats');

  console.log('The market sorts everyone');
  E("mktF.div='all';mktF.con='any';mktF.lvl='all'");await go('market');
  const ageTh=()=>$('th[data-msort="young"]'),ages=()=>[...ageTh().closest('table').tBodies[0].rows].map(r=>+r.cells[2].textContent);
  ageTh().click();await sleep(30);
  ok(ages()[0]===E('Math.min(...S.fighters.filter(f=>!f.myFighter&&!f.retired).map(f=>f.age))')&&ageTh().getAttribute('aria-sort')==='ascending','Youngest of the whole market, not of the first 40 rows');
  ageTh().click();await sleep(30);ok(ages()[0]>=33&&E('mktF.rev'),'Again: oldest first');
  $('[data-mkf="sort:rank"]').click();await sleep(30);ok(E("mktF.sort==='rank'&&!mktF.rev"),'The sort buttons still work');

  console.log('Search');
  E(`window.x=S.fighters.find(f=>!f.myFighter&&!f.retired&&/[áéíóúñü]/.test(f.name))||S.rankings[0][0]`);
  $('#find-btn').click();ok($('#find-bg').classList.contains('on')&&$$('#find-list [data-find]').length===E('S.myF.length'),'Opens with your own fighters');
  const type=q=>{$('#find-q').value=q;$('#find-q').oninput();};
  type(E('foldTxt(x.name)'));ok(!!$(`#find-list [data-find="${E('x.id')}"]`),'Finds a name typed without its accents');
  type('zzzzqq');ok(/Nobody by that name/.test($('#find-list').textContent),'Says when there is nobody');
  type(E('x.name'));$(`#find-list [data-find="${E('x.id')}"]`).click();await sleep(30);
  ok(!$('#find-bg').classList.contains('on')&&$('#prof-bg').classList.contains('on')&&$('#prof-name').textContent.includes(E('x.name')),'Tapping one opens the profile');
  E("document.getElementById('prof-bg').classList.remove('on')");

  console.log('Side by side');
  E(`window.me=S.myF.find(f=>!isFem(f))||S.myF[0];window.them=[...S.rankings[me.dIdx]].reverse().find(f=>!f.myFighter&&fogOf(f)===3)||S.rankings[me.dIdx][50];showProfile(me)`);
  $$('#prof-acts button').find(b=>/COMPARE/.test(b.textContent)).click();
  ok($('#find-bg').classList.contains('on')&&/COMPARE/.test($('#find-title').textContent)&&!$(`#find-list [data-find="${E('me.id')}"]`),'The profile button asks who to compare with');
  ok($$('#find-list [data-find]').every(b=>E(`isFem(fById(${b.dataset.find}))===isFem(me)`)),'Suggestions are of the same sex');
  type(E('them.name'));$(`#find-list [data-find="${E('them.id')}"]`).click();
  const body=()=>$('#cmp-body').textContent;
  ok($('#cmp-bg').classList.contains('on')&&body().includes(E('me.name'))&&body().includes(E('them.name')),'Both are shown');
  ok($$('#cmp-body .cmp-row').length===20&&/estimates/.test(body())&&/\d+–\d+/.test(body()),'Career, make-up and ten ratings; estimates stay estimates');
  ok(E('cmpRows(me,me).every(r=>!r.edge)'),'Nobody is ahead of himself');
  ok(E("(()=>{const r=cmpRows(me,them).find(x=>x.l==='Hand speed'),[lo,hi]=pfRange(them,'HS',1,pfAttrs(them).HS),m=pfAttrs(me).HS;return r.edge===(m>hi?1:lo>m?2:0);})()"),'A side is lit only when it is clearly ahead');
  ok(E("cmpRows(Object.assign({},me,{power:99}),Object.assign({},me,{power:30})).find(r=>r.l==='Power').edge===1"),'And it is lit when the gap is clear');
  E('S.h2h=S.h2h||{};S.h2h[pairKey(me,them)]=[{wk:1,w:me.id}];openCompare(me,them)');
  ok(/They've met 1 time: /.test(body()),'Past meetings are listed');
  $$('#cmp-body [data-cmpswap]')[0].click();ok($('#find-bg').classList.contains('on')&&E('findVs===them'),'Change keeps the other man');
  d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));ok(!$('#find-bg').classList.contains('on'),'Escape closes it');
  E('openCompare(me,them)');$(`#cmp-body [data-cmpgo="${E('them.id')}"]`).click();
  ok(!$('#cmp-bg').classList.contains('on')&&$('#prof-name').textContent.includes(E('them.name')),'A name opens the profile');

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
