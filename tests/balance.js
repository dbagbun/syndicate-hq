const fs=require('fs');
const STYLES={SWARMER:{pM:1.15,sM:1.1,cM:0.95,stM:0.9},SLUGGER:{pM:1.3,sM:0.85,cM:1.05,stM:0.85},OUTBOXER:{pM:0.85,sM:1.25,cM:1.0,stM:1.1},COUNTER:{pM:1.05,sM:1.1,cM:1.1,stM:1.05},BOXER_P:{pM:1.1,sM:1.05,cM:1.0,stM:1.0}};
const SK=Object.keys(STYLES);const SM={};SK.forEach(a=>{SM[a]={};SK.forEach(b=>SM[a][b]=1)});
const getStaffBonus=()=>({chinBonus:0});const hasStaff=()=>false;const mMod=m=>0.85+(m/100)*0.3;
const getRichCommentary=()=>'x';
eval(fs.readFileSync(process.argv[2],'utf8'));
const F=(p,s,c,st,id)=>({id,name:'F'+id,power:p,speed:s,chin:c,styleKey:st,morale:60});
function run(fa,fb,ta,tb,n=2000){const m={};let aw=0;for(let i=0;i<n;i++){const fsx=createFight(fa,fb);while(!fsx.winner&&fsx.round<12)fightRound(fsx,ta||aiTactic(fsx,'a'),tb||aiTactic(fsx,'b'));const r=finalizeFight(fsx);m[r.method]=(m[r.method]||0)+1;if(r.winner===fa)aw++;}
 return {aWin:(aw/n*100).toFixed(1)+'%',methods:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,(v/n*100).toFixed(1)+'%']))};}
const a=F(70,70,70,'BOXER_P',1),b=F(70,70,70,'BOXER_P',2);
console.log('Even, AI v AI',run(a,b));
console.log('Even, A always KO',run(a,b,'ko'));
console.log('Even, A always BOX',run(a,b,'box'));
console.log('Even, A always BODY',run(a,b,'body'));
console.log('Even, A balanced',run(a,b,'balanced'));
console.log('80 v 65 rated',run(F(80,80,80,'SLUGGER',3),F(65,65,65,'OUTBOXER',4)));
console.log('Power puncher 90/60/60 v 65/75/80',run(F(90,60,60,'SLUGGER',5),F(65,75,80,'OUTBOXER',6)));
