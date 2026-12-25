// Belts, venue backdrops and the fight poster
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
function makeDom(src,store){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))errors.push('jsdomError: '+e.message)});
  vc.on('error',(...a)=>errors.push('console.error: '+a.join(' ')));
  return new JSDOM(src,{url:'https://shq.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{} ,set:()=>true});
      w.confirm=()=>true;w.alert=()=>{};w.URL.createObjectURL=()=>'blob:x';
      const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,Math.min(ms||0,8),...a);
      const si=w.setInterval.bind(w);w.setInterval=(f,ms,...a)=>si(f,Math.min(ms||0,8),...a);
      w.addEventListener('error',e=>errors.push('window.error: '+e.message+' @'+e.lineno));
      Object.entries(store||{}).forEach(([k,v])=>w.localStorage.setItem(k,v));
    }});
}
async function waitFor(fn,ms=20000,label=''){const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v;}catch(e){}await sleep(15);}throw new Error('timeout: '+label);}
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ FAIL ')+m);

(async()=>{
  const dom=makeDom(html);const w=dom.window,d=w.document,E=x=>w.eval(x),close=()=>d.querySelectorAll('.on[id$="-bg"],#celeb').forEach(e=>e.classList.remove('on'));
  await waitFor(()=>{const g=d.getElementById('su-go');if(g){const r=d.querySelector('[data-roster="classic"]');if(r)r.click();g.click();}return E("typeof gameReady!=='undefined'&&gameReady");},10000,'init');
  await sleep(50);close();

  console.log('Title belts');
  ok(E(`new Set([...ORGS,'SFC'].map(beltSVG)).size`)===5&&E(`[...ORGS,'SFC'].every(o=>beltSVG(o).includes('>'+o+'</text>'))`),'Each body has its own belt, and a promotion gets one too');
  ok(!E(`beltSVG('WBC')`).includes(' id=')&&!E(`beltSVG('<i>')`).includes('<i>'),'No ids, and the name is cleaned');
  E(`window.ME=S.myF[0];window.OPP=S.fighters.find(f=>!f.myFighter&&f.dIdx===ME.dIdx);window.F={fa:ME,fb:OPP,purse:5000,isMine:true,beltStake:[],venue:null,fightWeek:S.week+4}`);
  ok(E('stakeOrgs(F).length')===0,'An ordinary fight has no belt on the line');
  ok(E(`stakeOrgs({...F,titleType:'vacant',orgIdx:2}).join()`)==='IBF','A vacant title fight puts that belt up');
  E(`setTab('belts')`);
  ok(d.querySelectorAll('.belt-card .belt-svg').length===E('DIVS.length*4'),'Every title on the belts screen is drawn');
  ok(!/\bWk \d/.test(d.querySelector('.belt-card').parentNode.parentNode.textContent),'The belts screen uses dates, not week numbers');
  E(`showCelebration(ME.name,'WBA','Heavyweight')`);
  ok(d.querySelectorAll('#celeb .celeb-icon .belt-svg').length===1,'A new champion gets the belt');
  E(`showCelebration(ME.name,'UNDISPUTED','Heavyweight')`);
  ok(d.querySelectorAll('#celeb .celeb-icon .belt-svg').length===4,'Undisputed gets all four');
  E(`showCelebration(ME.name,'GRAND PRIX','Heavyweight')`);
  ok(!d.querySelector('#celeb .celeb-icon .belt-svg'),'The Grand Prix keeps its trophy');
  close();

  console.log('Venues');
  ok(E(`VENUES.map(v=>sceneOf({venue:v})).join()`)==='club,bar,hall,hall,arena,arena,stadium','The booked venue decides the room');
  ok(E(`[5,20,50,90].map(r=>sceneOf({fa:{...ME,rank:r},fb:{...OPP,rank:r+1},beltStake:[],venue:null})).join()`)==='arena,hall,bar,club','Without one, the rankings do');
  ok(['arena','stadium'].includes(E(`sceneOf({...F,titleType:'vacant',orgIdx:0})`))&&E(`sceneOf({dream:true})`)==='arena','Title and dream fights get a big room');
  ok(E(`VENUES.map(v=>{const r=makeRing(ME,OPP,{...F,venue:v});r.start();const s=r.state().scene;r.stop();return s;}).join()`)==='club,bar,hall,hall,arena,arena,stadium','The ring is built for that room');

  console.log('Fight poster');
  const D=JSON.parse(E(`JSON.stringify((({a,b,...r})=>({...r,a:a.f.id,kos:a.kos,b:b.f.id}))(posterData({...F,fa:OPP,fb:ME,venue:VENUES[4]})))`));
  ok(D.a===E('ME.id')&&D.kos===E('koOf(ME)'),'Your fighter takes the blue corner, with the real record');
  ok(D.scene==='arena'&&/Municipal Arena/.test(D.place)&&D.date===E('wkLong(F.fightWeek)'),'It names the venue and the date');
  E(`S.card=[{...F,titleType:'vacant',orgIdx:1,isTitle:true}];setTab('card')`);
  ok(!!d.querySelector('.fight-poster .belt-svg'),'A title fight shows its belt on the card');
  d.querySelector('[data-pst]').click();
  const body=d.getElementById('set-body');
  ok(d.getElementById('set-bg').classList.contains('on')&&body.textContent.includes(E('ME.name')),'The poster opens (text where a canvas cannot export)');
  d.getElementById('pst-close').click();
  ok(!d.getElementById('set-bg').classList.contains('on'),'And closes');
  ok(E(`(()=>{const c=document.createElement('canvas');return [posterData(S.card[0]),posterData(F)].every(x=>posterDraw(c,x,null)&&posterDraw(c,x,{f:[{},{}],b:[{}]}));})()`),'It draws with and without its pictures');

  console.log('ERRORS:',errors.length?errors.slice(0,5).join(' | '):'none');
  process.exit(0);
})().catch(e=>{console.log('  ✗ FAIL '+e.message);console.log('ERRORS:',errors.slice(0,5).join(' | '));process.exit(1);});
