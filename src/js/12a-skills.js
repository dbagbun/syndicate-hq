// ═══════════════════════════════════════════════
// RING SKILLS — craft on top of power, speed and chin
// ═══════════════════════════════════════════════
// f.sk holds points (out of 20) above or below what his body and style alone would give.
// Until he trains or ages it isn't stored: it comes from his id, the same every time.
// acc, def, ctl, end, rec can be coached; cut resistance and aggression are how he was born.
const SKILLS={
  acc:{rt:'PA',l:'Accuracy',train:true,d:'Lands a higher share of what he throws'},
  def:{rt:'DF',l:'Defence',train:true,d:'Makes the other man miss'},
  ctl:{rt:'CF',l:'Control',train:true,d:'Takes charge of rounds'},
  end:{rt:'EN',l:'Endurance',train:true,d:'Tires more slowly'},
  rec:{rt:'KR',l:'Recovery',train:true,d:'Gets over a knockdown'},
  cut:{rt:'CT',l:'Cut resistance',train:false,d:'Skin and scar tissue'},
  agg:{rt:'AG',l:'Aggressiveness',train:false,d:'Temperament'},
};
const SK_KEYS=Object.keys(SKILLS),SK_MIN=-8,SK_MAX=8;
// -4..4, most men near 0
function skSeed(f){
  const out={};
  SK_KEYS.forEach((k,i)=>{out[k]=f.id==null?0:Math.round((hashU(f.id*97+i*131+17)+hashU(f.id*89+i*173+61)-1)*4);});
  return out;
}
const skOf=f=>f.sk||skSeed(f);
const skVal=(f,k)=>skOf(f)[k]||0;
// how far coaching can take each one: everyone has something left to learn, some far more
const skTop=(f,k)=>Math.min(SK_MAX,skSeed(f)[k]+1+Math.floor(hashU((f.id||1)*61+SK_KEYS.indexOf(k)*211+5)*4));
function skAdd(f,k,n){
  if(!f.sk)f.sk=skSeed(f);
  f.sk[k]=Math.max(SK_MIN,Math.min(SK_MAX,(f.sk[k]||0)+n));
}
// training: one point for a learner, three for polishing something already elite
const skCost=(f,k)=>{const v=pfAttrs(f)[SKILLS[k].rt];return v>=17?3:v>=13?2:1;};
const skRoom=(f,k)=>SKILLS[k].train&&skVal(f,k)<skTop(f,k)&&pfAttrs(f)[SKILLS[k].rt]<20;
function spendSkill(f,k){
  if(!skRoom(f,k)||(f.trainPts||0)<skCost(f,k))return;
  f.trainPts-=skCost(f,k);skAdd(f,k,1);obMark('train');
}
// Called with ageTick (every four weeks): young men learn, veterans keep their craft but lose their legs
function skillTick(f){
  const a=f.age,pa=bodyClock(f);
  if(!f.myFighter&&Math.random()<(a<=pa?.08:.02)){
    const k=pick(a<=pa?['acc','def','ctl','end','rec']:['def','ctl']);
    if(skVal(f,k)<skTop(f,k))skAdd(f,k,1);
  }
  if(a>pa+1&&Math.random()<.01+(a-pa)*.008){
    const k=Math.random()<.5?'end':'rec';
    if(skVal(f,k)>SK_MIN){skAdd(f,k,-1);
      if(f.myFighter&&Math.random()<.4)log(k==='end'?`⏳ ${f.name} (${a}) doesn't keep the pace up the way he used to.`:`⏳ ${f.name} (${a}) is slower to shake off a heavy shot than he was.`,'red');}
  }
}
