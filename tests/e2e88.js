// Fight analysis: every round of your fighters' bouts is kept and can be reopened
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
  await waitFor(()=>E('gameReady'),'init');
  const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
  const open=()=>$('#rep-bg').classList.contains('on');
  const closeAll=()=>$$('.evbg.on,.mbg.on').forEach(m=>m.classList.remove('on'));

  console.log('A simmed fight night');
  E(`window.o=S.offers.find(o=>(o.eligible||o.isRematch)&&!o.fighter.bookedOnCard);acceptOffer(o,true);
     window.fx=S.card.find(c=>c.isMine);fx.fightWeek=S.week;
     window.__sim=simulate;simulate=(a,b,f)=>{const r=__sim(a,b,f);if(f===fx)window.res=r;return r;};
     openFightNight();`);
  $('[data-fns="0"]').click();await sleep(30);
  ok(E('S.reports.length')===1,'The bout is saved');
  ok(E('S.reports[0].R.length===res.evts.length'),'Every round of it');
  ok(E('S.reports[0].R.reduce((s,x)=>s+x[1],0)===res.punchesA.thrown&&S.reports[0].R.reduce((s,x)=>s+x[2],0)===res.punchesB.landed'),'Punch counts match the fight');
  ok(E('JSON.stringify(S.reports[0].j.map(j=>j[1]))===JSON.stringify(res.judges.map(j=>j.rounds.map(x=>[x.a,x.b])))'),'So do the scorecards');
  const more=$('#fn-body [data-rep]');ok(!!more,'The result offers the round-by-round view');
  more.click();ok(open()&&$('#rep-body').textContent.includes(E('res.fa.name'))&&$('#rep-body').textContent.includes(E('res.fb.name')),'It opens over fight night');
  const n=E('res.evts.length');
  ok($$('#rep-body .rp-rounds li').length===n&&$$('#rep-body .rp-bars button').length===n,'A bar pair and a written line for each round');
  ok($$('#rep-body .rp-story li').length>=1&&$$('#rep-body .rp-stat').length>=5,'What decided it, and the numbers');
  const last=$$('#rep-body .rp-bars button')[n-1];last.click();
  ok($('#rep-body .rp-read').textContent.startsWith(`Round ${n}`)&&last.classList.contains('on'),'Tapping a round reads it out');
  $('#rep-x').click();ok(!open(),'Closes');
  $('#fn-done')?.click();closeAll();

  console.log('From the record');
  E('window.me=res.fa.myFighter?res.fa:res.fb;window.them=me===res.fa?res.fb:res.fa;showProfile(me)');$('[data-pt="record"]').click();
  const btn=$('#prof-hist [data-rep]');ok(!!btn&&/📊/.test(btn.textContent),'The bout can be opened from the record');
  btn.click();ok(open(),'It opens');
  d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));ok(!open(),'Escape closes it');
  E('openReport(S.reports[0].id)');$(`#rep-body [data-rpgo="${E('them.id')}"]`).click();
  ok(!open()&&$('#prof-name').textContent.includes(E('them.name')),'A name opens the profile');
  closeAll();

  console.log('Words');
  ok(E("methodShort('Majority Decision')==='MD'&&methodShort('Split Draw')==='SD'&&methodShort('TKO')==='TKO'"),'Decisions are abbreviated in the record');
  const fake=o=>E(`(()=>{const r=JSON.parse(JSON.stringify(S.reports[0]));Object.assign(r,${JSON.stringify(o)});r.id=999;S.reports.unshift(r);const h=repHTML(r);S.reports.shift();return h;})()`);
  const rd=(al,bl,hb,st)=>[al,40,bl,40,0,0,99,hb,st,st,'balanced','box',''];
  let h=fake({w:'b',m:'TKO',r:3,why:'Referee stoppage',ev:[],a:{id:-1,n:'Al Able',rec:'3-0'},b:{id:-2,n:'Bo Best',rec:'2-1'},
    R:[rd(20,8,90,95),rd(22,8,90,95),rd(12,9,60,95)],j:[['Judge One',[[10,9],[10,9]]],['Judge Two',[[10,9],[10,9]]],['Judge Three',[[10,9],[10,9]]]]});
  ok(/Best won: TKO, round 3/.test(h)&&/It ended in round 3: referee stoppage/.test(h),'A stoppage says how and when');
  ok(/Able was ahead on the cards when it was stopped/.test(h),'And that the loser was winning');
  ok(/Round 3 ended before it could be scored/.test(h),'The unscored round is explained');
  ok(/Health at each bell/.test(h)&&/Neither was short of breath/.test(h),'A chart only where something changed');
  h=fake({w:'',nc:1,m:'No Contest',r:0,R:[rd(3,3,99,99)],j:[['A',[]]],ev:[]});
  ok(/No contest/.test(h)&&/before a round could be scored/.test(h),'No contest');

  console.log('Keeping them');
  E(`const [x,y]=S.rankings[3].filter(f=>!f.myFighter);const c=S.reports.length;recordBout(x,y,simulate(x,y),null);window.same=S.reports.length===c;`);
  ok(E('same'),'Bouts between other people are not kept');
  ok(E("serializeGame().st.reports.length===S.reports.length"),'They are saved with the game');
  E('saveGame()');
  ok(E("parseSave(localStorage.getItem(SAVE_KEY)).st.reports[0].id===S.reports[0].id"),'And come back out of the save');
  E('window.y=S.rankings[me.dIdx].find(f=>!f.myFighter);for(let i=0;i<REP_MAX+5;i++){S.week++;recordBout(me,y,simulate(me,y),null);}');
  ok(E('S.reports.length===REP_MAX&&S.reports[0].wk===S.week&&new Set(S.reports.map(r=>r.id)).size===REP_MAX'),'Only the newest are kept, each with its own number');
  const size=E('JSON.stringify(S.reports).length');
  ok(size<400000,`Small enough to save (${Math.round(size/1000)}k before packing)`);

  console.log(errors.length?errors.map(e=>'  ✗ '+e).join('\n'):'ERRORS: none');
  process.exit(0);
})().catch(e=>{console.log('CRASH',e.message);console.log(errors.slice(0,6).join('\n'));process.exit(1);});
