// ═══════════════════════════════════════════════
// FIGHT POSTER — a 1080×1350 bill for a booked fight: the two portraits, what's
// on the line, when and where. Drawn on a canvas so it can be saved and shared.
// ═══════════════════════════════════════════════
function posterData(fight){
  const {fa,fb}=fight,blueFirst=!fb.myFighter||fa.myFighter;
  const A=blueFirst?fa:fb,B=blueFirst?fb:fa,orgs=stakeOrgs(fight),scene=sceneOf(fight);
  const P=fight.promoTitle!==undefined&&isPromo()?prState():null;
  const bill=fightBill(fight);
  const top=P?(orgs.length?`${P.abbr} WORLD TITLE`:fight.posterNum?`${P.abbr} ${fight.posterNum}`:'MAIN EVENT'):(bill.label||(orgs.length?'WORLD TITLE FIGHT':'FIGHT NIGHT')).replace(/^\W+\s*/,'');
  const L=fight.venue&&fight.loc?fight.loc:fight.sceneVenue?null:fightLoc(fight);
  const side=f=>({f,first:f.name.split(' ').slice(0,-1).join(' '),last:f.name.split(' ').slice(-1)[0],nick:f.nick||'The Fighter',
    rec:`${f.wins}-${f.losses}${f.draws?'-'+f.draws:''}`,kos:koOf(f),from:f.nat.name});
  return {a:side(A),b:side(B),orgs,scene,top:top.toUpperCase(),
    sub:`${DIVS[A.dIdx].name} · ${schedRounds(A,B,fight)} rounds`,
    date:wkLong(fight.fightWeek!=null?fight.fightWeek:S.week),
    place:[venueNameOf(fight),L?L.city:''].filter(Boolean).join(' · ')};
}
// an SVG drawing as an image the canvas can paint; null if it won't load
function svgImage(svg,w,h){
  return new Promise(done=>{
    const img=new Image();let over=false;const end=v=>{if(!over){over=true;done(v);}};
    img.onload=()=>end(img);img.onerror=()=>end(null);setTimeout(()=>end(null),4000);
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ',`<svg width="${w}" height="${h}" `));
  });
}
function posterDraw(cv,D,imgs){
  const W=1080,H=1350;cv.width=W;cv.height=H;const g=cv.getContext('2d');if(!g)return false;
  const gold='#E9B92F',txt='#F1EADC',dim='#A39888',head='"Bebas Neue",Impact,"Arial Narrow",sans-serif',body='"Barlow Condensed","Arial Narrow",Arial,sans-serif';
  const BLUE='#2f74e0',RED='#d93a2e';
  g.fillStyle='#0c0a09';g.fillRect(0,0,W,H);
  // the room it's in, fading into black
  g.save();g.scale(W/640,2);sceneBack(g,D.scene,null,true);g.restore();
  g.fillStyle=rgGrad(g,0,0,0,640,[[0,'rgba(12,10,9,.55)'],[.55,'rgba(12,10,9,.7)'],[1,'#0c0a09']]);g.fillRect(0,0,W,660);
  [[260,-1],[820,1]].forEach(([x])=>rgPoly(g,[[x-30,0],[x+30,0],[x+250,860],[x-250,860]],'rgba(255,240,205,.05)'));
  const t=(s,x,y,font,col)=>{g.font=font;g.fillStyle=col;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(s,x,y);};
  const fit=(s,max,size,fam,pre)=>{let n=size;g.font=`${pre||''}${n}px ${fam}`;while(n>20&&(g.measureText(s)||{}).width>max){n-=3;g.font=`${pre||''}${n}px ${fam}`;}return `${pre||''}${n}px ${fam}`;};
  t(D.top,W/2,128,fit(D.top,W-90,104,head),gold);
  t(D.sub.toUpperCase(),W/2,186,fit(D.sub.toUpperCase(),W-120,42,head),txt);
  g.fillStyle=gold;g.fillRect(W/2-140,212,280,4);
  // the two of them
  [[D.a,40,BLUE,0],[D.b,560,RED,1]].forEach(([s,x,col,i])=>{
    const y=250,z=480;
    g.fillStyle='#1c1815';g.fillRect(x,y,z,z);
    if(imgs&&imgs.f[i])g.drawImage(imgs.f[i],x,y,z,z);
    else t((s.first[0]||'')+(s.last[0]||''),x+z/2,y+z/2+60,`170px ${head}`,col);
    g.strokeStyle=col;g.lineWidth=8;g.strokeRect(x,y,z,z);
    g.fillStyle=col;g.fillRect(x,y+z,z,12);
    const cx=x+z/2;
    t(s.first.toUpperCase(),cx,806,fit(s.first.toUpperCase(),z,46,head),txt);
    t(s.last.toUpperCase(),cx,898,fit(s.last.toUpperCase(),z,104,head),col);
    t(`"${s.nick}"`,cx,940,fit(`"${s.nick}"`,z,34,body,'italic '),dim);
    t(s.rec,cx,1006,`70px ${head}`,txt);
    t(`${s.kos} KO${s.kos===1?'':'S'} · ${s.from.toUpperCase()}`,cx,1044,fit(`${s.kos} KOS · ${s.from.toUpperCase()}`,z,30,body),dim);
  });
  rgDot(g,W/2,500,58,'#0c0a09');g.strokeStyle=gold;g.lineWidth=5;g.beginPath();g.arc(W/2,500,58,0,6.2832);g.stroke();
  t('VS',W/2,526,`74px ${head}`,gold);
  // the belts on the line
  const belts=imgs?imgs.b.filter(Boolean):[];
  if(belts.length){const bw=belts.length>2?236:260,bh=bw*.48,x0=W/2-belts.length*bw/2;belts.forEach((im,i)=>g.drawImage(im,x0+i*bw,1064,bw,bh));}
  else if(D.orgs.length)t(D.orgs.join(' · ')+' TITLE ON THE LINE',W/2,1134,fit(D.orgs.join(' · ')+' TITLE ON THE LINE',W-120,56,head),gold);
  else{g.fillStyle=dim;g.fillRect(W/2-220,1110,440,2);}
  t(D.date.toUpperCase(),W/2,1240,fit(D.date.toUpperCase(),W-100,62,head),txt);
  if(D.place)t(D.place.toUpperCase(),W/2,1284,fit(D.place.toUpperCase(),W-120,34,body),gold);
  t('SYNDICATE HQ',W/2,1328,`26px ${head}`,dim);
  g.strokeStyle=gold;g.lineWidth=6;g.strokeRect(12,12,W-24,H-24);
  return true;
}
function openPoster(fight){
  const D=posterData(fight),cv=document.createElement('canvas');
  const snap=imgs=>{try{if(posterDraw(cv,D,imgs)){const u=cv.toDataURL('image/png');return u&&u.startsWith('data:image')?u:'';}}catch(e){}return '';};
  const bg=document.getElementById('set-bg'),body=document.getElementById('set-body');
  document.getElementById('set-title').textContent='FIGHT POSTER';
  const alt=`${D.top}: ${D.a.f.name} against ${D.b.f.name}, ${D.date}`,name=`${D.a.last}-v-${D.b.last}`.replace(/[^A-Za-z0-9\-]+/g,'').toLowerCase();
  const url=snap(null);
  body.innerHTML=`<div class="card-wrap" data-poster="${name}">${url?`<img class="card-img" id="pst-img" src="${url}" alt="${alt}">`:`<div class="card-fallback">${D.top}<br>${D.a.f.name} (${D.a.rec}) vs ${D.b.f.name} (${D.b.rec})<br>${D.sub}<br>${D.date}${D.place?'<br>'+D.place:''}</div>`}</div>
    <div style="display:flex;gap:8px;margin-top:10px">${url?`<a class="btn g" id="pst-dl" href="${url}" download="${name}-poster.png" style="flex:1;text-align:center;text-decoration:none">⬇ SAVE IMAGE</a>`:''}<button class="btn" id="pst-close" style="flex:1">CLOSE</button></div>`;
  bg.classList.add('on');document.getElementById('pst-close').onclick=()=>bg.classList.remove('on');
  // portraits and belts load a moment later: draw it again with them
  if(url)Promise.all([Promise.all([D.a.f,D.b.f].map(f=>svgImage(genAvatar(f),640,640))),Promise.all(D.orgs.map(o=>svgImage(beltSVG(o),400,192)))]).then(([f,b])=>{
    const img=document.getElementById('pst-img');if(!img||img.alt!==alt)return;
    const u=snap({f,b});if(u){img.src=u;document.getElementById('pst-dl').href=u;}
  });
  return D;
}
