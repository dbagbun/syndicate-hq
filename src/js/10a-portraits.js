// ═══════════════════════════════════════════════
// FIGHTER PORTRAITS — a head-and-shoulders drawing for every fighter, and the
// "look" (skin, hair, beard) it shares with the boxer in the ring. A look comes
// from his id and nationality, so it never changes; age greys it, cuts scar it
// and a title puts a belt over his shoulder.
// ═══════════════════════════════════════════════
const RG_SKIN=[['#f1c9a5','#d9a883'],['#d9a273','#bb845a'],['#b57a4d','#96603a'],['#8a5530','#6f4123'],['#66402a','#4f2f1e']];
const RG_HAIR=['#17110d','#2d1c10','#4a2c16','#7a5126','#b98a45','#8e3b1c'];
const PT_EYES=['#3b2314','#3b2314','#5a3a1c','#3f5f7a','#4f6b45'];
// how often each skin tone turns up, by where he's from (indexes into RG_SKIN)
const PT_REGION={
  north:  {skin:[0,0,0,0,1],hair:[0,1,2,2,3,3,4,5],eyes:[0,2,3,3,4]},
  south:  {skin:[0,1,1,1,2],hair:[0,0,1,1,2,3],eyes:[0,0,2,4]},
  mixed:  {skin:[0,0,0,1,2,3,3,4],hair:[0,0,1,2,3,4],eyes:[0,0,2,3]},
  latin:  {skin:[1,1,2,2,2,3],hair:[0,0,0,1,1,2],eyes:[0,0,2]},
  carib:  {skin:[1,2,3,3,4,4],hair:[0,0,0,1],eyes:[0,0,2]},
  africa: {skin:[3,3,4,4,4],hair:[0],eyes:[0]},
  eastAsia:{skin:[0,0,1,1],hair:[0,0,0,1],eyes:[0]},
  seAsia: {skin:[1,2,2],hair:[0,0,1],eyes:[0]},
};
const PT_NAT={US:'mixed',UK:'mixed',FR:'mixed',BR:'mixed',AU:'north',RU:'north',UA:'north',IE:'north',DE:'north',PL:'north',HU:'north',
  IT:'south',ES:'south',AR:'south',MX:'latin',CO:'latin',VE:'latin',NI:'latin',PR:'carib',CU:'carib',DR:'carib',JM:'africa',
  NG:'africa',GH:'africa',CM:'africa',JP:'eastAsia',KZ:'eastAsia',UZ:'eastAsia',PH:'seAsia',TH:'seAsia'};
const ptPick=(list,h)=>list[Math.floor(h*list.length)%list.length];
function fighterLook(f){
  const n=f.id||1,h=k=>hashU(n*k+k%11);
  const R=PT_REGION[PT_NAT[f.nat&&f.nat.code]||'mixed'];
  const fem=isW(f.dIdx),si=ptPick(R.skin,h(13)),tone=RG_SKIN[si];
  let hair=RG_HAIR[si>=3?(h(29)<.75?0:1):ptPick(R.hair,h(29))];
  const cuts=fem?['tail','tail','braids','bun','bob','short']
    :si>=3?['crop','fade','fade','bald','curls','afro','cornrows','mohawk']
    :['crop','crop','fade','slick','slick','curls','bald','mohawk'];
  const face=h(41);
  const beard=!fem&&face>.76,stubble=!fem&&!beard&&face>.48,tache=!fem&&!beard&&face>.40&&face<=.48;
  const age=f.age||25;
  if(age>=34&&h(53)<(age-33)/8)hair=age>=40?'#9a9792':'#6d6762';
  // build from his weight — read only, so drawing him never changes him
  const lb=f.walkLb||divLimit(f.dIdx)*1.08||232,bulk=Math.max(0,Math.min(1,(lb-112)/120));
  return {bulk,skin:tone[0],shade:tone[1],hair,cut:ptPick(cuts,h(7)),beard,stubble,tache,fem,
    eyes:PT_EYES[ptPick(R.eyes,h(61))],jaw:h(67),brow:h(71),nose:h(79),mouth:h(83),age};
}
function genAvatar(f){
  const L=fighterLook(f),col=STYLE_COLORS[f.styleKey||'BOXER_P']||'#E9B92F';
  const bulk=L.bulk;
  const r=v=>Math.round(v*10)/10,DARK='#1d130d';
  const path=(d,fill,o)=>`<path d="${d}" fill="${fill}"${o?` opacity="${o}"`:''}/>`;
  const line=(d,c,w,o)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${o?` opacity="${o}"`:''}/>`;
  const oval=(cx,cy,rx,ry,fill,o)=>`<ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${r(rx)}" ry="${r(ry)}" fill="${fill}"${o?` opacity="${o}"`:''}/>`;
  const rx=11.4+bulk*2.4+(L.jaw-.5)*1.4-(L.fem?.8:0),x0=r(32-rx),x1=r(32+rx);
  const jw=r(rx*(L.fem?.62:.7+L.jaw*.2+bulk*.08)),chin=r(43+L.jaw*2);
  const head=`M${x0},24C${x0},5 ${x1},5 ${x1},24L${r(x1-.6)},31Q${r(32+jw)},${r(chin-2)} 37,${chin}Q32,${r(chin+1.6)} 27,${chin}Q${r(32-jw)},${r(chin-2)} ${r(x0+.6)},31Z`;
  const sw=(L.fem?23:27)+bulk*5,nw=r((L.fem?4.6:6)+bulk*2.4);
  let s=`<rect width="64" height="64" fill="#1c1815"/>`+oval(32,22,31,29,col,.24);
  // hair that falls behind the head
  if(L.cut==='afro')s+=oval(32,21,rx+7,18,L.hair);
  if(L.cut==='tail')s+=path(`M${r(x1-3)},14Q${r(x1+11)},17 ${r(x1+7)},42Q${r(x1+2)},36 ${r(x1-2)},28Z`,L.hair);
  if(L.cut==='bob')s+=path(`M${r(x0-2.5)},24C${r(x0-2)},3 ${r(x1+2)},3 ${r(x1+2.5)},24L${r(x1+3.5)},41Q32,47 ${r(x0-3.5)},41Z`,L.hair);
  if(L.cut==='bun')s+=oval(32,8,7,6,L.hair);
  // shoulders, neck, chest
  s+=path(`M${r(32-sw)},64C${r(32-sw+1)},52 ${r(32-sw*.6)},49 ${r(32-nw)},45L${r(32+nw)},45C${r(32+sw*.6)},49 ${r(32+sw-1)},52 ${r(32+sw)},64Z`,L.skin);
  s+=path(`M${r(32-nw)},34V47Q32,52 ${r(32+nw)},47V34Z`,L.shade);
  s+=line(`M${r(32-nw-3)},51Q28,53 31,51.5M33,51.5Q36,53 ${r(32+nw+3)},51`,L.shade,1);
  if(L.fem)s+=path(`M${r(32-sw+6)},64L${r(32-sw*.5)},55Q32,60 ${r(32+sw*.5)},55L${r(32+sw-6)},64Z`,col)+
    line(`M${r(32-sw*.5)},55L${r(32-nw-2)},48M${r(32+sw*.5)},55L${r(32+nw+2)},48`,col,2.6);
  // ears and head
  s+=oval(x0,28.5,2.6,3.8,L.skin)+oval(x1,28.5,2.6,3.8,L.skin)+path(head,L.skin);
  s+=path(`M${r(x1-3.5)},17Q${x1},20 ${x1},24L${r(x1-.6)},31Q${r(32+jw)},${r(chin-2)} 37,${chin}Q${r(x1-4)},32 ${r(x1-3.5)},17Z`,L.shade,.55);
  if(L.stubble)s+=path(`M${r(x0+1)},31Q27,38 32,35.5Q37,38 ${r(x1-1)},31Q${r(32+jw)},${r(chin-2)} 37,${chin}Q32,${r(chin+1.6)} 27,${chin}Q${r(32-jw)},${r(chin-2)} ${r(x0+1)},31Z`,L.hair,.28);
  if(L.beard)s+=path(`M${r(x0+.4)},28Q${r(x0+2)},36 27,36.5Q32,34.5 37,36.5Q${r(x1-2)},36 ${r(x1-.4)},28Q${r(x1+.4)},${r(chin-3)} 37,${r(chin+1)}Q32,${r(chin+3.5)} 27,${r(chin+1)}Q${r(x0-.4)},${r(chin-3)} ${r(x0+.4)},28Z`,L.hair);
  // eyes, brows, nose, mouth
  const by=r(23.6+L.brow*1.2),tilt=r((L.brow-.3)*1.6);
  s+=oval(26.6,27.4,2.6,1.5,'#f4efe8')+oval(37.4,27.4,2.6,1.5,'#f4efe8')+oval(27,27.5,1.25,1.4,L.eyes)+oval(37,27.5,1.25,1.4,L.eyes);
  s+=line(`M23.2,${r(by-tilt*.4)}L29.6,${r(+by+ +tilt*.5)}M40.8,${r(by-tilt*.4)}L34.4,${r(+by+ +tilt*.5)}`,L.hair,L.fem?1.2:1.9);
  const nw2=2.2+L.nose*1.6,broken=(f.losses||0)+(f.wins||0)>24&&L.nose>.55;
  s+=line(broken?`M31.6,27L33.4,30.4L31.2,33.6`:`M31.4,28L30.8,33`,L.shade,1.2)+line(`M${r(32-nw2)},33.8Q32,35.8 ${r(32+nw2)},33.8`,L.shade,1.3);
  const mw=r(3.8+L.mouth*1.8),lip=L.fem?'#a34a4f':L.beard?'#c98d80':'#7c3f36';
  s+=line(`M${r(32-mw)},39Q32,${r(39.4+(L.mouth-.5)*2)} ${r(32+mw)},39`,lip,L.fem?2.1:1.5);
  if(L.tache)s+=path(`M26.6,38.4Q32,34.8 37.4,38.4Q32,37 26.6,38.4Z`,L.hair);
  if(L.age>=35)s+=line(`M24,31.5Q26,32.6 28.6,31.8M35.4,31.8Q38,32.6 40,31.5M28,18.5Q32,17.6 36,18.5`,DARK,.7,.28);
  // hair on top
  const cap=(top,hl)=>path(`M${r(x0-.3)},25C${r(x0-1)},${top} ${r(x1+1)},${top} ${r(x1+.3)},25Q${r(x1-1)},18 ${r(x1-4)},${hl}Q32,${r(hl-2)} ${r(x0+4)},${hl}Q${r(x0+1)},18 ${r(x0-.3)},25Z`,L.hair);
  if(L.cut==='crop'||L.cut==='tail'||L.cut==='bun')s+=cap(4,15.5);
  else if(L.cut==='fade')s+=path(`M${x0},24C${x0},7 ${x1},7 ${x1},24Q32,13 ${x0},24Z`,L.hair,.35)+cap(6,13.5);
  else if(L.cut==='slick')s+=cap(1,15)+line(`M24,13Q32,7 41,12M27,15Q34,10.5 42,15`,'#fff',.8,.18);
  else if(L.cut==='cornrows')s+=cap(5,15)+line(`M26,14.5Q27,10 29,8.6M30.4,13.4Q30.8,9.6 31.6,7.8M34,13.4Q34,9.6 33.4,7.8M38,14.5Q37,10 35.2,8.6`,L.skin,.7,.45);
  else if(L.cut==='short'||L.cut==='bob')s+=cap(2,17);
  else if(L.cut==='braids')s+=cap(4,15)+line(`M${r(x0+1)},20Q${r(x0-5)},36 ${r(x0-2)},56M${r(x1-1)},20Q${r(x1+5)},36 ${r(x1+2)},56`,L.hair,4.4)+line(`M${r(x0-4)},33h4M${r(x0-4)},42h4M${x1},33h4M${x1},42h4`,'#000',.8,.35);
  else if(L.cut==='mohawk')s+=path(`M${x0},24C${x0},8 ${x1},8 ${x1},24Q32,11 ${x0},24Z`,L.hair,.3)+path(`M26,16Q23.5,7 27,6.5L28.5,3.5L31,5.5L33,2.8L35,5.5L37.5,4L37,7Q40.5,8 38,16Q32,11.5 26,16Z`,L.hair);
  else if(L.cut==='curls'||L.cut==='afro')s+=cap(5,15.5)+[[-.95,17],[-.62,11.5],[-.2,8.6],[.22,8.6],[.64,11.5],[.95,17]].map(p=>oval(32+p[0]*rx,p[1],4.3,4.3,L.hair)).join('');
  else s+=oval(28,13.5,5,2.6,'#fff',.16);
  // what the job has done to him
  const cuts=(f.scars||{}).cut||0;
  if(cuts)s+=line(`M38,21.5L42,25.5`,'#f7ded2',1.1,.9)+line(`M38.6,23.8L40.6,22.6M40.2,25.4L42,24`,'#f7ded2',.7,.9);
  if(cuts>1)s+=line(`M22.6,22.6L26,25`,'#f7ded2',1,.9);
  if(f.injury)s+=`<g transform="rotate(-24 24 19)">`+path(`M19,17h10v4h-10Z`,'#f3ead8')+path(`M22.5,17h3v4h-3Z`,'#d9cbb0')+`</g>`;
  if(typeof S!=='undefined'&&S&&S.belts&&getBelts(f.id).length)
    s+=line(`M${r(32-sw+1)},59Q${r(32-sw*.62)},47 ${r(32-nw)},47`,'#5a1b16',6.5)+oval(15,54,7,6,'#e9b92f')+oval(15,54,4.6,3.9,'#b8860b')+oval(15,54,2.2,1.9,'#fff1a8');
  return `<svg class="pt ${L.fem?'pt-f':'pt-m'}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}</svg>`;
}
