// ═══════════════════════════════════════════════
// TITLE BELTS — our own drawings, one design per sanctioning body, as SVG with no
// ids or gradients so dozens can sit on one screen.
// ═══════════════════════════════════════════════
const BELT_ART={
  WBA:{strap:'#1c1c22',stitch:'#8d8f99',plate:'shield',gem:'#c4222a'},
  WBC:{strap:'#12603a',stitch:'#8fd0ac',plate:'octagon',gem:'#2f74e0'},
  IBF:{strap:'#8c1c22',stitch:'#e8a0a4',plate:'burst',gem:'#1f8a5a'},
  WBO:{strap:'#4c2a1a',stitch:'#caa184',plate:'hexagon',gem:'#eef0f2'},
};
function beltSVG(org){
  const B=BELT_ART[org]||{strap:'#17366f',stitch:'#9db7ee',plate:'oval',gem:'#e9e6df'};
  const gold='#e9b92f',dark='#8a6510',light='#fff0a8',pt=a=>a.map(p=>p.map(v=>Math.round(v*10)/10).join(',')).join(' ');
  const poly=(pts,fill,stroke,w)=>`<polygon points="${pt(pts)}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"`:''}/>`;
  const circ=(x,y,r,fill,stroke,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${w}"`:''}/>`;
  const star=(x,y,r,fill)=>poly([...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;return [x+Math.cos(a)*q,y+Math.sin(a)*q];}),fill);
  // strap with stitching and lace holes
  let s=`<path d="M3,32Q52,22 100,22T197,32L197,66Q148,76 100,76T3,66Z" fill="${B.strap}" stroke="#000" stroke-opacity=".5" stroke-width="1.5"/>`+
    `<path d="M8,36.5Q54,27.5 100,27.5T192,36.5M8,61.5Q54,70.5 100,70.5T192,61.5" fill="none" stroke="${B.stitch}" stroke-width="1" stroke-dasharray="3 2.5"/>`+
    [9,16].map(x=>circ(x,44,1.7,'#000')+circ(x,54,1.7,'#000')+circ(200-x,44,1.7,'#000')+circ(200-x,54,1.7,'#000')).join('');
  // side plates
  [40,160].forEach(x=>{s+=circ(x,49,15,gold,dark,2)+circ(x,49,10.5,'none',light,1)+star(x,49,7,dark);});
  // the centre plate
  const cx=100,cy=48;
  if(B.plate==='shield')s+=poly([[cx-34,9],[cx,4],[cx+34,9],[cx+33,55],[cx+18,80],[cx,91],[cx-18,80],[cx-33,55]],gold,dark,3);
  else if(B.plate==='octagon')s+=poly([...Array(8)].map((_,i)=>{const a=Math.PI/8+i*Math.PI/4;return [cx+Math.cos(a)*43,cy+Math.sin(a)*43];}),gold,dark,3);
  else if(B.plate==='burst')s+=poly([...Array(32)].map((_,i)=>{const a=i*Math.PI/16,r=i%2?37:45;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];}),gold,dark,2);
  else if(B.plate==='hexagon')s+=poly([...Array(6)].map((_,i)=>{const a=i*Math.PI/3;return [cx+Math.cos(a)*46,cy+Math.sin(a)*43];}),gold,dark,3);
  else s+=`<ellipse cx="${cx}" cy="${cy}" rx="45" ry="39" fill="${gold}" stroke="${dark}" stroke-width="3"/>`;
  s+=circ(cx,cy,31,'none',light,1.6)+circ(cx,cy,28,'#c79a22',dark,1);
  // a crown, a globe, a laurel
  s+=poly([[88,20],[88,10],[94,15],[100,7],[106,15],[112,10],[112,20]],light,dark,1.4);
  s+=circ(cx,38,11.5,'#2a4f86',light,1.2)+`<path d="M88.5,38h23M100,26.5v23M100,26.5q-12,11.5 0,23M100,26.5q12,11.5 0,23" fill="none" stroke="${light}" stroke-width=".8" opacity=".8"/>`;
  s+=[-1,1].map(d=>[0,1,2,3,4].map(i=>{const a=Math.PI/2+d*(.45+i*.33),x=cx+Math.cos(a)*24,y=cy+Math.sin(a)*24;
    return `<ellipse cx="${Math.round(x*10)/10}" cy="${Math.round(y*10)/10}" rx="4.2" ry="1.9" fill="${light}" transform="rotate(${Math.round(a*57.3+90+d*25)} ${Math.round(x*10)/10} ${Math.round(y*10)/10})"/>`;}).join('')).join('');
  // the name on its ribbon, and the stones
  const name=String(org).slice(0,6).replace(/[<>&"]/g,'');
  s+=poly([[68,52],[132,52],[127,61],[132,70],[68,70],[73,61]],'#14100c',light,1.2);
  s+=`<text x="100" y="66.3" text-anchor="middle" font-family="'Bebas Neue',Impact,'Arial Narrow',sans-serif" font-size="${name.length>4?13:17}" font-weight="bold" letter-spacing="1.5" fill="${light}">${name}</text>`;
  s+=[[100,78.5,3.4],[76,44,2.6],[124,44,2.6]].map(g=>circ(g[0],g[1],g[2],B.gem,light,1)).join('');
  return `<svg class="belt-svg" viewBox="0 0 200 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name} belt">${s}</svg>`;
}
// which bodies' belts are on the line in a fight
function stakeOrgs(fight){
  if(!fight)return [];
  if(fight.vacantOn)return fight.vacantOn.ois.map(i=>ORGS[i]);
  if(fight.promoTitle)return [fight.promoTitle];
  if(fight.titleType==='interim'||fight.titleType==='vacant')return fight.orgIdx!=null?[ORGS[fight.orgIdx]]:[];
  return [...new Set(titleContext(fight.fa,fight.fb,fight).orgs)];
}
const beltRowHTML=(orgs,cls)=>orgs.length?`<div class="belt-row ${cls||''}">${orgs.map(beltSVG).join('')}</div>`:'';

// ═══════════════════════════════════════════════
// VENUES — the room behind the ring, from a back-street club to a stadium night
// ═══════════════════════════════════════════════
const VN_DIM=['#1c1715','#261e1b','#322723'];
// which room a fight is in: its booked venue, else how big a night it is
function sceneOf(fight){
  const v=fight&&(fight.sceneVenue||fight.venue);
  if(v)return v.cap<=300?'club':v.cap<=800?'bar':v.cap<=5000?'hall':v.cap<=18000?'arena':'stadium';
  if(!fight||fight.dream||!fight.fa||!fight.fb)return 'arena';
  const b=fightBill(fight);
  if(b.title)return b.ppv?'stadium':'arena';
  const rank=Math.min(fight.fa.rank||99,fight.fb.rank||99);
  return rank<=10?'arena':rank<=30?'hall':rank<=70?'bar':'club';
}
const venueNameOf=fight=>{const v=fight&&(fight.sceneVenue||fight.venue);return v?v.name:'';};
// the crowd: rows from the back of the room to ringside
const VN_ROWS={
  club:[{y:92,n:12,r:8},{y:118,n:11,r:9}],
  bar:[{y:88,n:18,r:8},{y:115,n:15,r:9}],
  hall:[{y:62,n:24,r:7.4},{y:90,n:22,r:8.4},{y:117,n:19,r:9.6}],
  arena:[{y:44,n:26,r:7},{y:74,n:23,r:8.6},{y:104,n:20,r:10.2}],
  stadium:[{y:74,n:34,r:6},{y:96,n:29,r:7.2},{y:118,n:24,r:8.6}],
};
// draws everything behind the crowd onto a 640×300 stage; plain leaves out the signs and screens
function sceneBack(c,scene,names,plain){
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const sky=(a,b)=>fill(-8,-8,656,316,rgGrad(c,0,0,0,170,[[0,a],[1,b]]));
  const label=(t,x,y,size,col)=>{c.fillStyle=col;c.font=`bold ${size}px "Bebas Neue",Impact,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y);};
  if(scene==='club'){
    sky('#24130f','#3a1f17');
    for(let y=0,row=0;y<170;y+=11,row++)for(let x=-24+(row%2)*14;x<660;x+=28){const h=hashU(row*57+x+91);fill(x,y,26,9,h<.33?'#5a2e22':h<.66?'#4d261c':'#633426');}
    fill(0,0,640,170,'rgba(12,6,4,.38)');
    [[66,26],[484,26]].forEach(([x,y])=>{fill(x,y,90,40,'#0d1420');fill(x+2,y+2,42,36,'#182540');fill(x+46,y+2,42,36,'#15213a');fill(x+44,y,2,40,'#000');});
    if(!plain){fill(212,20,216,36,'#d9cfba');fill(216,24,208,28,'#8e1b20');label('FRIDAY FIGHT NIGHT',320,39,22,'#f3ead8');}
    [196,444].forEach(x=>{fill(x,0,1.4,22,'#111');rgDot(c,x,26,5,'#ffe7ae');});
    c.fillStyle='#14100e';c.fillRect(33,0,2,34);c.beginPath();c.ellipse(34,62,11,30,0,0,6.2832);c.fill();
  }else if(scene==='bar'){
    sky('#140c09','#2a170e');
    for(let x=0;x<640;x+=40){fill(x,0,38,170,hashU(x+3)<.5?'#3a2114':'#341d12');fill(x+38,0,2,170,'#1c0f09');}
    [[36,18],[490,18]].forEach(([x,y],i)=>{fill(x,y,114,56,'#07080b');fill(x+4,y+4,106,48,i?'#1d3f6b':'#1f5a3a');fill(x+4,y+38,106,14,'rgba(0,0,0,.45)');label(i?'ROUND BY ROUND':'LIVE TONIGHT',x+57,y+45,12,'#fff');
      rgDot(c,x+40,y+22,8,'rgba(255,255,255,.35)');rgDot(c,x+72,y+24,8,'rgba(0,0,0,.35)');});
    rgGlow(c,320,38,120,'rgba(255,70,140,.34)');
    if(!plain){c.strokeStyle='#ff6aa8';c.lineWidth=2.4;c.strokeRect(232,20,176,36);label('THE CORNER BAR',320,39,23,'#ffd9ea');}
    fill(0,76,640,3,'#6b4022');
    for(let x=12;x<640;x+=13){if(x>190&&x<450)continue;const h=hashU(x*7),th=10+h*9;fill(x,76-th,5,th,['#3f6b3a','#8a5a1c','#70303a','#b9c2c8'][Math.floor(h*13)%4]);}
  }else if(scene==='hall'){
    sky('#120a0d','#24141a');
    for(let x=0;x<640;x+=26){fill(x,0,13,170,'#4a1620');fill(x+13,0,13,170,'#34101a');}
    fill(0,0,640,170,'rgba(8,4,6,.3)');
    fill(0,24,640,3,'#c9a227');
    for(let i=0;i<46;i++){const h=hashU(i*19+5),x=8+i*14;rgDot(c,x,36+h*3,4,['#4a382c','#382a22','#5a4334'][i%3]);fill(x-6,39+h*3,12,9,h<.2?'#5a2a26':'#241c1a');}
    fill(0,47,640,9,'#5c3a22');fill(0,47,640,2,'#c9a227');
    for(let x=10;x<640;x+=44)fill(x,49,24,5,'#3a2414');
    [120,320,520].forEach(x=>{rgGlow(c,x,12,20,'rgba(255,226,160,.6)');rgDot(c,x,11,3,'#fff2c4');rgDot(c,x-9,15,1.8,'#fff2c4');rgDot(c,x+9,15,1.8,'#fff2c4');});
  }else{
    const stadium=scene==='stadium';
    if(stadium){
      sky('#04081a','#1a2244');
      for(let i=0;i<70;i++)fill(hashU(i*3+1)*640,hashU(i*5+2)*30,1.3,1.3,'rgba(255,255,255,.75)');
      rgPoly(c,[[0,30],[120,22],[520,22],[640,30],[640,70],[0,70]],'#0d0f1b');
      fill(0,29,640,1.5,'rgba(160,180,230,.35)');
    }else sky('#07070a','#17120f');
    // upper tiers: a sea of faces too far off to tell apart
    const top=stadium?33:4,rows=stadium?7:6,cols=['#3a2d26','#4a3a30','#2a2320','#5a2f2a','#2b3a55','#54482a'];
    for(let r=0;r<rows;r++)for(let x=(r%2)*3;x<640;x+=6.4){const h=hashU(Math.round(x*11)+r*997);if(h<.12)continue;rgDot(c,x+h*2,top+r*5.6+(h-.5)*2,1.7+r*.12,cols[Math.floor(h*41)%cols.length]);}
    if(stadium){
      [34,606].forEach(x=>{fill(x-2,8,4,62,'#2b3047');fill(x-22,0,44,17,'#151828');
        for(let i=0;i<4;i++)for(let j=0;j<2;j++){rgDot(c,x-15+i*10,5+j*8,3,'#fffdf0');}rgGlow(c,x,9,52,'rgba(225,235,255,.55)');});
    }else if(!plain){
      [[22,0,'#2f74e0'],[498,1,'#d93a2e']].forEach(([x,i,col])=>{fill(x-2,11,124,42,'#2a2a30');fill(x,13,120,38,'#0a0a0f');fill(x,13,120,3,col);
        label(String((names||[])[i]||'').toUpperCase().slice(0,14),x+60,33,19,'#f2ecdf');fill(x+59,0,2,11,'#2a2a30');});
    }
  }
}
// the lamps over the ring: where they hang, and the colour of their beams
const VN_LIGHTS={
  club:{x:[320],beam:'rgba(255,214,150,.06)',glow:'rgba(255,220,160,.6)'},
  bar:{x:[220,420],beam:'rgba(255,196,160,.04)',glow:'rgba(255,214,190,.55)'},
  hall:{x:[190,450],beam:'rgba(255,230,190,.045)',glow:'rgba(255,238,205,.7)'},
  arena:{x:[190,450],beam:'rgba(255,240,205,.045)',glow:'rgba(255,244,214,.75)'},
  stadium:{x:[140,320,500],beam:'rgba(205,222,255,.05)',glow:'rgba(232,240,255,.85)'},
};
