// Belts stay in their division: an interim champion who moves weight gives the interim title up, a stray belt (older saves) is vacated, and a drug-test reinstatement needs the fighter to still box at that weight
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
  const dom=makeDom(html);const w=dom.window,d=w.document,E=x=>w.eval(x);
  await waitFor(()=>{const g=d.getElementById('su-go');if(g)g.click();return E("typeof gameReady!=='undefined'&&gameReady");},10000,'init');
  // a division with a held belt and a division above it
  E(`window.P=(()=>{for(let x=1;x<DIVS.length;x++)if(wmUp(x)!=null)for(let o=0;o<4;o++){const b=S.belts[x][o];if(b&&fById(b.hId))return {d:x,oi:o};}})();
    window.B=S.belts[P.d][P.oi];window.CH=fById(B.hId);
    window.IC=S.fighters.find(f=>f.dIdx===P.d&&!f.myFighter&&!getBelts(f.id).length&&f.id!==CH.id);`);

  // 1. interim champion moves up, the champion is out for a long layoff: the interim title is gone, not elevated
  E(`B.interim={hId:IC.id,hName:IC.name,week:S.week-30};wmMove(IC,wmUp(P.d),true);CH.coolUntil=S.week+20;`);
  ok(E('B.interim')===null,'Moving division gives up an interim title too');
  E('sanctionTick()');
  ok(E('S.belts[P.d][P.oi]&&S.belts[P.d][P.oi].hId')===E('CH.id'),'The full champion keeps his belt — nobody from another division is elevated');

  // 2. an interim holder who somehow sits in another division is dropped by the weekly check
  E(`window.IC2=S.fighters.find(f=>f.dIdx!==P.d&&!f.myFighter&&!getBelts(f.id).length);B.interim={hId:IC2.id,hName:IC2.name,week:S.week-30};sanctionTick();`);
  ok(E('B.interim')===null,'An interim holder at another weight is dropped');

  // 3. a stray belt held by a fighter from another division (older saves) is vacated with a news line
  E(`window.SB=S.belts[P.d][P.oi];window.HV=fById(SB.hId);HV.dIdx=wmUp(P.d);sanctionTick();`);
  ok(E('S.belts[P.d][P.oi]')===null||E('S.belts[P.d][P.oi].hId')!==E('HV.id'),'A belt held from another division is vacated');
  ok(/title vacated — .* now boxes at/.test(E('S.news.slice(0,30).map(n=>n.msg).join("|")')),'…and the news says why');
  E('HV.dIdx=P.d');

  // 4. drug-test reinstatement: the wronged man has moved weight in the meantime, so he isn't reinstated
  E(`window.CHEAT=S.fighters.find(f=>f.dIdx===P.d&&!f.myFighter&&!getBelts(f.id).length&&f.id!==HV.id&&f.id!==IC.id);
    window.VIC=S.fighters.find(f=>f.dIdx===P.d&&!f.myFighter&&!getBelts(f.id).length&&f!==CHEAT&&f.id!==IC.id);
    S.belts[P.d][P.oi]={org:ORGS[P.oi],hId:CHEAT.id,hName:CHEAT.name,def:0,wonWeek:S.week,nextMand:S.week+30};
    window.VD=wmUp(P.d);VIC.dIdx=VD;
    resolvePositive({fid:CHEAT.id,oid:VIC.id,won:true,week:S.week,due:S.week,d:P.d,title:true,oHeld:[ORGS[P.oi]],purse:0,mine:false,city:'Las Vegas',comm:'Nevada commission',vada:false});`);
  ok(E('!S.belts[P.d][P.oi]||S.belts[P.d][P.oi].hId!==VIC.id'),'A wronged fighter who has moved weight is not reinstated in his old division');
  ok(E('!S.belts[P.d][P.oi]||S.belts[P.d][P.oi].hId!==CHEAT.id'),'…and the cheat loses the belt either way');

  // nobody anywhere holds a belt outside his division
  const bad=E(`S.belts.flatMap((dv,d)=>dv.filter(b=>b&&fById(b.hId)&&fById(b.hId).dIdx!==d).map(b=>b.hName)).join(',')`);
  ok(!bad,'Every belt holder boxes in that belt\'s division'+(bad?': '+bad:''));
  console.log(errors.length?'ERRORS: '+errors.join('\n'):'ERRORS: none');
  process.exit(0);
})();
