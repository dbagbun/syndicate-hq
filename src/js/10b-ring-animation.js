// ═══════════════════════════════════════════════
// RING ANIMATION — two boxers, a referee and a crowd on a canvas, driven by the
// live exchanges: real punches (jab, cross, hook, uppercut, body), guards,
// head snaps, knockdowns with a count, stoppages. Purely visual — it never
// touches the fight. Coordinates are a 640×300 stage, scaled for sharp screens.
// ═══════════════════════════════════════════════
const RG_W=640,RG_H=300,RG_FLOOR=248,RG_SCALE=1.2;
const RG_SKIN=[['#f1c9a5','#d9a883'],['#d9a273','#bb845a'],['#b57a4d','#96603a'],['#8a5530','#6f4123'],['#66402a','#4f2f1e']];
const RG_HAIR=['#17110d','#2d1c10','#4a2c16','#7a5126','#b98a45','#2b2b2b'];
const rgClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rgMix=(a,b,t)=>a+(b-a)*t;
const rgEase=t=>t*t*(3-2*t);
// middle joint of a two-part limb from (ax,ay) to (bx,by); side picks which way it bends
function rgJoint(ax,ay,bx,by,l1,l2,side){
  let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||.01;
  const max=l1+l2-.01;if(d>max){bx=ax+dx/d*max;by=ay+dy/d*max;dx=bx-ax;dy=by-ay;d=max;}
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  return [ax+dx/d*a-dy/d*h*side,ay+dy/d*a+dx/d*h*side,bx,by];
}
// which punch a line of commentary describes
function rgPunchType(act,att){
  const t=(act||'').toLowerCase();
  if(/uppercut/.test(t))return 'upper';
  if(/hook/.test(t))return 'hook';
  if(/body|rib|liver|downstairs|midsection|gut/.test(t))return 'body';
  if(/right hand|left hand|cross|straight/.test(t))return 'cross';
  if(/jab/.test(t))return 'jab';
  const r=Math.random(),style=att.f.styleKey||'';
  if(/SWARM|SLUG|BRAWL/.test(style))return r<.35?'hook':r<.55?'body':r<.75?'upper':r<.9?'cross':'jab';
  return r<.4?'jab':r<.65?'cross':r<.8?'hook':r<.9?'body':'upper';
}
function rgGrad(c,x0,y0,x1,y1,stops){
  const gr=c.createLinearGradient&&c.createLinearGradient(x0,y0,x1,y1);
  if(!gr||!gr.addColorStop)return stops[0][1];
  stops.forEach(s=>gr.addColorStop(s[0],s[1]));return gr;
}
function rgGlow(c,x,y,r,col,x2){
  const gr=c.createRadialGradient&&c.createRadialGradient(x,y,0,x,y,r);
  if(!gr||!gr.addColorStop)return;
  gr.addColorStop(0,col);gr.addColorStop(1,x2||'rgba(0,0,0,0)');
  c.fillStyle=gr;c.fillRect(x-r,y-r,r*2,r*2);
}
function rgPoly(c,pts,fill){c.fillStyle=fill;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();}
function rgDot(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill();}
// a limb as two tapered parts with rounded joints
function rgLimb(c,x0,y0,x1,y1,w0,w1,col){
  const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  rgPoly(c,[[x0+nx*w0,y0+ny*w0],[x1+nx*w1,y1+ny*w1],[x1-nx*w1,y1-ny*w1],[x0-nx*w0,y0-ny*w0]],col);
  rgDot(c,x0,y0,w0,col);rgDot(c,x1,y1,w1,col);
}

function makeRing(fa,fb){
  const W=RG_W,H=RG_H,FLOOR=RG_FLOOR;
  const el=document.createElement('div');el.id='ring-wrap';el.className='ring-wrap';
  const dpr=rgClamp(window.devicePixelRatio||1,1,2);
  const layer=()=>{const c=document.createElement('canvas');c.width=W*dpr;c.height=H*dpr;const x=c.getContext&&c.getContext('2d');if(x&&x.setTransform)x.setTransform(dpr,0,0,dpr,0,0);return [c,x];};
  const [cv,g]=layer();cv.className='ring-cv';cv.setAttribute('role','img');cv.setAttribute('aria-label',`The ring: ${fa.name} against ${fb.name}`);
  el.appendChild(cv);
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOME_A=240,HOME_B=400;
  const side=(f,x,col,trim,dir)=>{
    const h=hashU((f.id||1)*13+5),h2=hashU((f.id||1)*29+11),h3=hashU((f.id||1)*7+3);
    const tone=RG_SKIN[Math.floor(h*RG_SKIN.length)%RG_SKIN.length];
    const lb=typeof walkLb==='function'?walkLb(f):170,bulk=rgClamp((lb-112)/120,0,1),fem=isW(f.dIdx);
    return {f,x,tx:x,home:x,dir,col,trim,skin:tone[0],shade:tone[1],fem,
      hair:RG_HAIR[Math.floor(h2*RG_HAIR.length)%RG_HAIR.length],cut:fem?'tail':['crop','fade','bald','curls','crop','mohawk'][Math.floor(h3*6)%6],beard:!fem&&hashU((f.id||1)*41+1)>.66,
      wide:(.86+bulk*.36)*(fem?.9:1),tall:(.93+bulk*.11)*(fem?.95:1),
      q:[],punch:null,react:null,hurt:0,down:null,cheer:0,bleed:0,lead:0,phase:Math.random()*6};
  };
  const A=side(fa,HOME_A,'#2f74e0','#cfe1ff',1),B=side(fb,HOME_B,'#d93a2e','#ffd6cf',-1);
  const ref={x:452,mode:'watch',who:null};
  let parts=[],hits=[],flashes=[],white=0,shake=0,excite=0,count=0,countIv=0,msg='',msgSub='',msgT=0,raf=0,last=0,dead=false;

  // ── static layers: the crowd in three rows, and the ring itself
  const crowd=[0,1,2].map(row=>{
    const [c,x]=layer();if(!x)return c;
    const y=44+row*30,n=26-row*3,dim=['#1c1715','#261e1b','#322723'][row];
    for(let i=0;i<=n;i++){
      const h=hashU(row*97+i*31+7),px=i*(W/n)+(h-.5)*14,py=y+(hashU(row*51+i*13)-.5)*9,r=7+row*1.6;
      const shirt=h<.12?'#5a2a26':h<.22?'#233552':h<.28?'#5c4a20':dim;
      x.fillStyle=shirt;x.beginPath();x.ellipse(px,py+r*2,r*1.7,r*1.6,0,3.1416,6.2832);x.fill();x.fillRect(px-r*1.7,py+r*2,r*3.4,14);
      rgDot(x,px,py,r*.82,['#4a382c','#382a22','#5a4334','#2c211b'][Math.floor(h*4)%4]);
      rgDot(x,px,py-r*.3,r*.66,'rgba(0,0,0,.45)');
    }
    return c;
  });
  const [ring,r]=layer();
  if(r){
    // apron and canvas mat
    rgPoly(r,[[10,278],[630,278],[636,H],[4,H]],rgGrad(r,0,278,0,H,[[0,'#171a22'],[1,'#0a0b0f']]));
    rgPoly(r,[[78,160],[562,160],[630,278],[10,278]],rgGrad(r,0,160,0,278,[[0,'#8d9098'],[.45,'#c9c7c1'],[1,'#a9a69f']]));
    r.save();r.translate(320,224);r.scale(1,.34);
    r.strokeStyle='rgba(30,34,48,.35)';r.lineWidth=5;r.beginPath();r.arc(0,0,104,0,6.2832);r.stroke();
    r.fillStyle='rgba(30,34,48,.42)';r.font='bold 40px "Bebas Neue",Impact,sans-serif';r.textAlign='center';r.textBaseline='middle';r.fillText('SYNDICATE HQ',0,0);r.restore();
    r.fillStyle='rgba(233,185,47,.85)';r.fillRect(10,278,620,2);
    r.font='bold 15px "Bebas Neue",Impact,sans-serif';r.textBaseline='middle';r.textAlign='left';r.fillStyle=A.col;r.fillText(fa.name.toUpperCase(),26,290);
    r.textAlign='right';r.fillStyle=B.col;r.fillText(fb.name.toUpperCase(),614,290);
    r.textAlign='center';r.fillStyle='rgba(233,185,47,.8)';r.fillText('CHAMPIONSHIP BOXING',320,290);
  }
  const post=(c,x,top,bot,pad)=>{
    c.fillStyle=rgGrad(c,x-5,0,x+5,0,[[0,'#6b6f78'],[.4,'#d9dce2'],[1,'#41444c']]);c.fillRect(x-4,top,8,bot-top);
    c.fillStyle=pad;c.fillRect(x-7,top+2,14,(bot-top)*.56);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x-5,top+4,4,(bot-top)*.52);
    rgDot(c,x,top,5,'#c9ccd3');
  };
  const rope=(c,x0,y0,x1,y1,col,w,sag)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo((x0+x1)/2,(y0+y1)/2+sag,x1,y1);c.stroke();};
  const ROPES=['#e2453a','#eef0f2','#2f74e0'];
  if(r){
    post(r,78,94,162,'#e9e6df');post(r,562,94,162,'#e9e6df');
    ROPES.forEach((col,i)=>{rope(r,78,104+i*17,562,104+i*17,col,2.6,2);
      rope(r,78,104+i*17,14,176+i*31,col,2.8,3);rope(r,562,104+i*17,626,176+i*31,col,2.8,3);});
  }

  // ── a boxer's pose for this instant, in his own space (facing right, feet at y=0)
  function pose(s,t,dist){
    const still=reduce||!!s.down;
    const bob=still?0:Math.sin(t/190+s.phase),step=still?0:Math.sin(t/260+s.phase*2);
    const moving=still?0:rgClamp(Math.abs(s.tx-s.x)/30,0,1),shuffle=moving*Math.sin(t/70)*7;
    const P={hx:0,hy:-58+bob*1.6,lean:.14,hdx:0,hdy:0,lf:[19+step*2.5+shuffle,0],rf:[-19-step*1.5-shuffle,0],lead:null,rear:null,bend:1};
    const at=()=>{const nx=P.hx+Math.sin(P.lean)*40,ny=P.hy-Math.cos(P.lean)*40;return [nx,ny];};
    const guard=()=>{const[nx,ny]=at();P.lead=[nx+23+bob,ny+5+bob];P.rear=[nx+12,ny-1+bob*.6];};
    let ex=0,pt=null;
    if(s.punch){
      const p=rgClamp(s.punch.t/s.punch.dur,0,1);pt=s.punch.type;
      ex=p<.16?-.18*rgEase(p/.16):p<.46?rgMix(-.18,1,rgEase((p-.16)/.3)):p<.6?1:1-rgEase((p-.6)/.4);
      const e=Math.max(0,ex);
      if(pt==='cross'){P.lean+=.2*e;P.hx+=8*e;}
      if(pt==='hook'){P.lean+=.1*e;P.hx+=5*e;}
      if(pt==='body'){P.hy+=12*e;P.lean+=.3*e;P.hx+=6*e;}
      if(pt==='upper'){P.hy+=p<.3?10*(p/.3):10*(1-rgClamp((p-.3)/.25,0,1));P.lean+=.08*e;}
    }
    if(s.react){
      const k=Math.sin(rgClamp(s.react.t/s.react.dur,0,1)*3.1416)*s.react.pow;
      if(s.react.type==='head'){P.hdx-=11*k;P.hdy-=2*k;P.lean-=.22*k;P.hx-=4*k;}
      else if(s.react.type==='body'){P.lean+=.34*k;P.hy+=6*k;P.hx-=8*k;P.hdy+=3*k;}
      else {P.lean-=.06*k;P.hx-=3*k;}
    }
    if(s.hurt>0&&!still){P.hx+=Math.sin(t/95+s.phase)*4*s.hurt;P.hy+=5*s.hurt;P.lean+=Math.sin(t/140)*.09*s.hurt;}
    guard();
    const[nx,ny]=at();
    if(s.hurt>.35){const d=(s.hurt-.35)*22;P.lead[1]+=d;P.rear[1]+=d*.8;}
    if(s.react&&s.react.type==='block'){const k=Math.sin(rgClamp(s.react.t/s.react.dur,0,1)*3.1416);P.lead=[rgMix(P.lead[0],nx+13,k),rgMix(P.lead[1],ny-9,k)];P.rear=[rgMix(P.rear[0],nx+8,k),rgMix(P.rear[1],ny-12,k)];}
    if(pt){
      const reach=rgClamp(dist-14,34,62),head=[reach,-112],body=[reach-2,-78];
      const to=(hand,tgt,mid)=>{if(ex<=0)return [hand[0]+ex*26,hand[1]-ex*4];
        if(!mid)return [rgMix(hand[0],tgt[0],ex),rgMix(hand[1],tgt[1],ex)];
        const u=1-ex;return [u*u*hand[0]+2*u*ex*mid[0]+ex*ex*tgt[0],u*u*hand[1]+2*u*ex*mid[1]+ex*ex*tgt[1]];};
      if(pt==='jab')P.lead=to(P.lead,head);
      else if(pt==='cross')P.rear=to(P.rear,head);
      else if(pt==='hook'){P.lead=to(P.lead,[head[0]-3,head[1]+1],[head[0]+6,head[1]+30]);P.hookL=true;}
      else if(pt==='upper')P.rear=to(P.rear,[head[0]-6,head[1]-2],[head[0]-16,-58]);
      else if(pt==='body')P.rear=to(P.rear,body,[20,-66]);
    }
    if(s.cheer>0){const hop=reduce?0:Math.abs(Math.sin(t/230))*7;P.hy=-60-hop;P.lf=[16,-hop];P.rf=[-16,-hop];P.lean=0;const[x,y]=at();P.lead=[x+17,y-31];P.rear=[x-17,y-31];}
    P.neck=at();
    return P;
  }

  // ── draw one boxer
  function boxer(s,t,dist){
    const P=pose(s,t,dist),w=s.wide,sc=RG_SCALE*s.tall;
    let fall=0;
    if(s.down){const d=s.down;fall=d.t<330?rgEase(d.t/330):d.t<d.hold?1:1-rgEase(rgClamp((d.t-d.hold)/520,0,1));}
    // shadow
    g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(s.x-s.dir*fall*55,FLOOR+2,34*w+fall*38,6.5,0,0,6.2832);g.fill();
    g.save();g.translate(s.x,FLOOR);g.scale(s.dir*sc,sc);
    if(fall>0){
      g.translate(-6*fall,-9*fall);g.rotate(-1.53*fall);
      const[nx,ny]=P.neck;P.lead=[rgMix(P.lead[0],nx+16,fall),rgMix(P.lead[1],ny+26,fall)];P.rear=[rgMix(P.rear[0],nx-20,fall),rgMix(P.rear[1],ny+18,fall)];
    }
    const{hx,hy}=P,[nx,ny]=P.neck;
    const boot=(f,dark)=>{g.fillStyle=dark?'#1a1c22':'#262a33';g.beginPath();g.ellipse(f[0]+3,f[1]-3,10,5,0,0,6.2832);g.fill();g.fillRect(f[0]-5,f[1]-17,9,14);g.fillStyle=s.trim;g.fillRect(f[0]-5,f[1]-17,9,3);};
    const leg=(hipx,f,dark)=>{const[kx,ky]=rgJoint(hipx,hy+2,f[0],f[1]-12,26,26,-1);
      rgLimb(g,hipx,hy+2,kx,ky,8.4*w,5.6*w,dark?s.shade:s.skin);rgLimb(g,kx,ky,f[0],f[1]-12,5.6*w,3.4,dark?s.shade:s.skin);boot(f,dark);};
    const glove=(x,y,ang,dark)=>{g.save();g.translate(x,y);g.rotate(ang);
      g.fillStyle=s.trim;g.fillRect(-12,-5,6,10);
      g.fillStyle=s.col;g.beginPath();g.ellipse(1,0,10.5,8.8,0,0,6.2832);g.fill();
      rgDot(g,-1,5,4.2,s.col);
      if(dark){g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(1,0,10.5,8.8,0,0,6.2832);g.fill();}
      g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(3,-3.5,4.5,2.4,-.3,0,6.2832);g.fill();g.restore();};
    const arm=(sx,sy,hand,dark,high)=>{
      const col=dark?s.shade:s.skin;
      const[ex,ey,tx,ty]=rgJoint(sx,sy,hand[0],hand[1],22,23,high?-1:1);
      rgLimb(g,sx,sy,ex,ey,6.4*w,4.8*w,col);rgLimb(g,ex,ey,tx,ty,4.8*w,3.6,col);
      glove(tx,ty,Math.atan2(ty-ey,tx-ex),dark);
    };
    // far side first
    leg(hx-5,P.rf,true);
    arm(nx-6*w,ny+8,P.rear,true,false);
    leg(hx+5,P.lf,false);
    // torso
    const ux=Math.cos(P.lean),uy=Math.sin(P.lean);
    const sh=14.5*w,wa=(s.fem?8.2:9.6)*w;
    rgPoly(g,[[hx-wa*ux,hy-wa*uy],[nx-sh*ux-3,ny+9-sh*uy],[nx-6,ny+1],[nx+6,ny+1],[nx+sh*ux,ny+10+sh*uy],[hx+wa*ux+1,hy+wa*uy]],s.skin);
    rgPoly(g,[[hx-wa*ux,hy-wa*uy],[nx-sh*ux-3,ny+9-sh*uy],[nx-4,ny+6],[hx-2,hy]],s.shade);
    if(s.fem){rgPoly(g,[[nx-sh*ux-2,ny+9],[nx+sh*ux+1,ny+11],[nx+sh*ux*.8,ny+23],[nx-sh*ux*.8-2,ny+22]],s.col);}
    else{g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1.2;g.beginPath();g.moveTo(nx-7*w,ny+16);g.quadraticCurveTo(nx+1,ny+21,nx+10*w,ny+15);g.moveTo(rgMix(nx,hx,.45)+2,rgMix(ny,hy,.45));g.lineTo(hx+2,hy-7);g.stroke();}
    // trunks
    const flare=13*w;
    rgPoly(g,[[hx-wa-1,hy-9],[hx+wa+2,hy-8],[hx+flare+6,hy+17],[hx+3,hy+19],[hx,hy+9],[hx-4,hy+19],[hx-flare-5,hy+17]],s.col);
    rgPoly(g,[[hx+wa-2,hy-8],[hx+wa+2,hy-8],[hx+flare+6,hy+17],[hx+flare,hy+17.6]],s.trim);
    g.fillStyle=s.trim;g.fillRect(hx-wa-1,hy-11,wa*2+3,5);
    // neck and head
    rgLimb(g,nx,ny+5,nx+2+P.hdx*.5,ny-4+P.hdy*.5,5.6*w,4.8,s.skin);
    const cx=nx+4+P.hdx,cy=ny-13+P.hdy;
    if(s.cut==='tail'){rgLimb(g,cx-7,cy-3,cx-17,cy+9+(reduce?0:Math.sin(t/150)*2),4.5,2,s.hair);}
    g.fillStyle=s.skin;g.beginPath();g.ellipse(cx,cy,10,11.4,.1,0,6.2832);g.fill();
    rgDot(g,cx+9.2,cy+1.5,2.4,s.skin);                                   // nose
    if(s.beard){g.fillStyle=s.hair;g.beginPath();g.ellipse(cx+3,cy+6.5,7.6,5,0,0,3.1416);g.fill();}
    if(s.cut!=='bald'){
      g.fillStyle=s.hair;
      if(s.cut==='curls'){[[-7,-6],[-2,-10],[4,-10],[8,-6]].forEach(p=>rgDot(g,cx+p[0],cy+p[1],4.4,s.hair));}
      else if(s.cut==='mohawk'){g.beginPath();g.ellipse(cx,cy-11,9,4,0,0,6.2832);g.fill();}
      else{g.beginPath();g.arc(cx-.5,cy-1,10.9,s.cut==='fade'?3.6:2.75,s.cut==='fade'?5.9:6.05);g.closePath();g.fill();}
    }
    rgDot(g,cx-3.5,cy+1,2.3,s.shade);                                    // ear
    g.strokeStyle='#1b120d';g.lineWidth=1.6;g.beginPath();g.moveTo(cx+3.5,cy-3.6);g.lineTo(cx+8.6,cy-2.6);g.stroke();
    rgDot(g,cx+6,cy-.8,1.2,'#1b120d');
    g.beginPath();g.moveTo(cx+5,cy+6);g.lineTo(cx+8.4,cy+5.6);g.stroke();
    if(s.bleed>0){g.strokeStyle='#b3121a';g.lineWidth=1.8;g.beginPath();g.moveTo(cx+5,cy-4);g.quadraticCurveTo(cx+8,cy+1,cx+6,cy+6);g.stroke();}
    // near arm last
    arm(nx+5*w,ny+9,P.lead,false,P.hookL);
    g.restore();
  }

  function referee(t){
    const x=ref.x,base=FLOOR-(ref.mode==='watch'?50:30),bob=reduce?0:Math.sin(t/330)*1.2,mode=ref.mode;
    g.save();g.translate(x,base);g.scale(.88,.88);
    g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(0,2,20,4.5,0,0,6.2832);g.fill();
    const bend=mode==='count'?.42:0,hy=-52+(mode==='count'?8:0),nx=Math.sin(bend)*36*(ref.face||1),ny=hy-Math.cos(bend)*36+bob;
    rgLimb(g,-5,hy,-9,-2,6,3.6,'#14151a');rgLimb(g,5,hy,9,-2,6,3.6,'#14151a');
    g.fillStyle='#0b0b0d';g.fillRect(-15,-4,11,5);g.fillRect(4,-4,11,5);
    rgPoly(g,[[-9,hy+2],[9,hy+2],[nx+11,ny+6],[nx-11,ny+6]],'#d7dade');
    g.fillStyle='#111';g.fillRect(-9,hy-1,18,4);
    rgLimb(g,nx,ny+3,nx,ny-2,4,4,'#c99a74');rgDot(g,nx,ny-11,9,'#c99a74');
    g.fillStyle='#6b6b70';g.beginPath();g.arc(nx,ny-13,9,3.1416,6.2832);g.fill();
    rgPoly(g,[[nx-5,ny+4],[nx,ny+7],[nx+5,ny+4],[nx+5,ny+10],[nx,ny+7],[nx-5,ny+10]],'#111');
    const hand=(sx,hx,hy2)=>{const[ex,ey]=rgJoint(nx+sx,ny+9,hx,hy2,17,18,sx>0?-1:1);
      rgLimb(g,nx+sx,ny+9,ex,ey,4.6,3.6,'#d7dade');rgLimb(g,ex,ey,hx,hy2,3.4,2.6,'#c99a74');rgDot(g,hx,hy2,3.6,'#c99a74');};
    if(mode==='count'){const f=ref.face||1,pump=reduce?0:Math.abs(Math.sin(t/150));hand(-9*f,nx-14*f,ny+30);hand(9*f,nx+24*f,ny-6+pump*30);}
    else if(mode==='wave'){const s=reduce?.6:Math.sin(t/110);hand(-9,nx+s*22,ny-22-Math.abs(s)*5);hand(9,nx-s*22,ny-22-Math.abs(s)*5);}
    else{hand(-9,nx-15,ny+33+bob);hand(9,nx+15,ny+33-bob);}
    g.restore();
  }

  function spray(x,y,n,col,speed){
    for(let i=0;i<n&&parts.length<160;i++){const a=Math.random()*6.2832,v=1+Math.random()*speed;
      parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.4,l:240+Math.random()*320,col,r:1+Math.random()*1.4});}
  }
  // the moment a glove arrives
  function contact(att,def,p){
    const low=p.type==='body',x=def.x+def.dir*(low?4:8),y=FLOOR-(low?80:118)*def.tall*RG_SCALE;
    if(!p.land){if(!def.down){def.react={type:'block',t:0,dur:p.dur*.9,pow:1};spray(x+def.dir*8,y,2,'rgba(255,255,255,.7)',2);}return;}
    if(!def.down)def.react={type:low?'body':'head',t:0,dur:p.big?420:250,pow:p.big?1.35:.75};
    hits.push({x,y,t:0,big:p.big});
    spray(x,y,p.big?14:5,'rgba(214,236,255,.95)',p.big?5:3);
    if(def.bleed>0)spray(x,y,p.big?8:3,'rgba(190,20,30,.95)',3);
    if(p.big){spray(x,y,8,'rgba(255,196,60,.95)',5.5);if(!reduce){shake=Math.max(shake,6);white=Math.max(white,70);}excite=Math.max(excite,.6);}
  }

  function step(dt){
    [A,B].forEach(s=>{
      const speed=s.down?0:Math.min(1,dt/(s.punch?90:170));
      s.x+=(s.tx-s.x)*speed;
      const o=s===A?B:A;
      if(!s.punch&&s.q.length&&!s.down)s.punch=Object.assign({t:0,done:false},s.q.shift());
      if(s.punch){s.punch.t+=dt;if(!s.punch.done&&s.punch.t>=s.punch.dur*.46){s.punch.done=true;contact(s,o,s.punch);}if(s.punch.t>=s.punch.dur)s.punch=null;}
      if(s.react){s.react.t+=dt;if(s.react.t>=s.react.dur)s.react=null;}
      if(s.down){s.down.t+=dt;if(s.down.t>=s.down.hold+520){s.down=null;s.hurt=Math.max(s.hurt,.7);if(ref.who===s){ref.mode='watch';ref.who=null;}count=0;}}
      else s.hurt=Math.max(0,s.hurt-dt/3200);
      s.cheer=Math.max(0,s.cheer-dt/60000);
    });
    const down=A.down?A:B.down?B:null;
    let rx=rgClamp((A.x+B.x)/2+132,110,540);
    if(ref.mode==='count'&&ref.who){rx=rgClamp(ref.who.x+ref.who.dir*34,110,530);ref.face=-ref.who.dir;}
    else if(ref.mode==='wave')rx=down?rgClamp(down.x+down.dir*10,110,530):(A.x+B.x)/2;
    ref.x+=(rx-ref.x)*Math.min(1,dt/220);
    hits=hits.filter(h=>(h.t+=dt)<(h.big?230:140));
    parts=parts.filter(p=>(p.l-=dt)>0);
    parts.forEach(p=>{p.x+=p.vx*dt/16;p.y+=p.vy*dt/16;p.vy+=.18*dt/16;});
    if(!reduce&&Math.random()<dt/900*(1+excite*14))flashes.push({x:20+Math.random()*600,y:26+Math.random()*84,l:120});
    flashes=flashes.filter(f=>(f.l-=dt)>0);
    white=Math.max(0,white-dt*.7);shake=Math.max(0,shake-dt/40);excite=Math.max(0,excite-dt/2600);if(msgT>0)msgT-=dt;
  }

  function paint(t){
    g.clearRect(0,0,W,H);
    g.save();
    if(shake>0)g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake*.7);
    // arena
    g.fillStyle=rgGrad(g,0,0,0,170,[[0,'#07070a'],[1,'#15110f']]);g.fillRect(-8,-8,W+16,H+16);
    crowd.forEach((c,i)=>{const hop=reduce?0:Math.sin(t/(excite>0?90:700)+i*2.1)*(.8+excite*4.5);g.drawImage(c,0,hop-excite*3,W,H);});
    flashes.forEach(f=>{rgGlow(g,f.x,f.y,13,`rgba(255,255,255,${f.l/130})`);rgDot(g,f.x,f.y,1.6,'rgba(255,255,255,.9)');});
    // lights
    [190,450].forEach(x=>{rgPoly(g,[[x-14,-6],[x+14,-6],[x+130,230],[x-130,230]],'rgba(255,240,205,.045)');rgGlow(g,x,6,30,'rgba(255,244,214,.75)');});
    g.drawImage(ring,0,0,W,H);
    rgGlow(g,320,214,190,'rgba(255,248,225,.16)');
    referee(t);
    const dist=Math.abs(B.x-A.x);
    // whoever is punching is drawn in front
    const order=A.down?[A,B]:B.down?[B,A]:(A.punch?[B,A]:B.punch?[A,B]:(A.lead?[B,A]:[A,B]));
    order.forEach(s=>boxer(s,t+s.phase*90,dist/(RG_SCALE*s.tall)));
    hits.forEach(h=>{const k=h.t/(h.big?230:140),r1=(h.big?30:15)*(.4+k*.8);rgGlow(g,h.x,h.y,r1,`rgba(255,236,170,${.95*(1-k)})`);
      g.strokeStyle=`rgba(255,255,255,${1-k})`;g.lineWidth=h.big?2.4:1.5;g.beginPath();for(let i=0;i<8;i++){const a=i*.785+.3;g.moveTo(h.x+Math.cos(a)*r1*.45,h.y+Math.sin(a)*r1*.45);g.lineTo(h.x+Math.cos(a)*r1,h.y+Math.sin(a)*r1);}g.stroke();});
    parts.forEach(p=>{g.globalAlpha=Math.min(1,p.l/220);rgDot(g,p.x,p.y,p.r,p.col);});g.globalAlpha=1;
    // front posts and ropes, see-through enough to watch the fight
    g.globalAlpha=.3;ROPES.forEach((col,i)=>rope(g,14,176+i*31,626,176+i*31,col,3,6));g.globalAlpha=1;
    post(g,14,166,282,A.col);post(g,626,166,282,B.col);
    g.restore();
    g.textAlign='center';g.textBaseline='alphabetic';
    if(count>0){g.font='bold 64px "Bebas Neue",Impact,sans-serif';g.fillStyle='rgba(0,0,0,.55)';g.fillText(String(count),323,139);g.fillStyle='#ffe27a';g.fillText(String(count),320,136);}
    if(msgT>0){const a=Math.min(1,msgT/400),sub=msgSub;g.globalAlpha=a;
      rgPoly(g,[[150,22],[500,22],[488,sub?76:62],[138,sub?76:62]],'rgba(10,8,6,.82)');g.fillStyle='#e9b92f';g.fillRect(150,22,350,2);
      g.font='bold 32px "Bebas Neue",Impact,sans-serif';g.fillText(msg,320,54);
      if(sub){g.font='15px "Barlow Condensed",sans-serif';g.fillStyle='#e8e2d6';g.fillText(sub,320,70);}g.globalAlpha=1;}
    if(white>0){g.fillStyle=`rgba(255,255,255,${Math.min(.35,white/600)})`;g.fillRect(0,0,W,H);}
  }

  function draw(now){
    if(dead||!g)return;raf=requestAnimationFrame(draw);
    const dt=Math.min(50,Math.max(0,now-(last||now)));last=now;
    const hud=el.isConnected&&el.closest('.hud');if(hud&&!hud.classList.contains('on'))return;   // fight screen closed: rest
    step(dt);paint(reduce?0:now);
  }
  const say=(m,sub,ms)=>{msg=m;msgSub=sub||'';msgT=ms||1500;};
  const stopCount=()=>{clearInterval(countIv);count=0;};
  const lastName=f=>f.name.split(' ').pop().toUpperCase();
  function close(att,def){
    const mid=rgClamp((A.x+B.x)/2+(Math.random()-.5)*46,215,425),gap=82+Math.random()*12;
    A.tx=mid-gap/2;B.tx=mid+gap/2;A.lead=att===A?1:0;
  }
  function knockDown(def,att,hold){
    def.down={t:0,hold};def.hurt=1;def.q=[];def.punch=null;def.react=null;
    att.q=[];att.tx=att===A?150:490;
  }
  const api={
    el,
    exch(ex,stepMs){
      if(!g||!ex)return;
      const att=ex.by==='a'?A:B,def=att===A?B:A,ms=rgClamp(stepMs||200,60,500),act=ex.act||'';
      if(ex.type==='kd'){
        stopCount();close(att,def);
        if(/STANDING EIGHT/i.test(act)){def.hurt=1;att.tx=att===A?170:470;ref.mode='count';ref.who=def;say('STANDING COUNT','',900);}
        else{
          att.punch={type:rgPunchType(act,att),t:0,dur:220,land:true,big:true,done:false};
          knockDown(def,att,Math.max(900,ms*2.3));ref.mode='count';ref.who=def;say('KNOCKDOWN!',`${lastName(def.f)} is down`,1100);
          excite=1;if(!reduce){white=240;shake=11;}
        }
        countIv=setInterval(()=>{if(dead||count>=8){clearInterval(countIv);return;}count++;},Math.max(70,ms*2.2/9));
        return;
      }
      if(ex.type==='stop'){
        stopCount();ref.mode='wave';excite=1;
        const off=/disqualif|doctor|corner|won't come out|DQ/i.test(act),dq=/disqualif|DQ/.test(act);
        const loser=def;
        if(!off&&!loser.down){close(att,loser);knockDown(loser,att,1e9);}
        else if(loser.down)loser.down.hold=1e9;
        else{A.tx=HOME_A-30;B.tx=HOME_B+30;}
        say(dq?'DISQUALIFIED':'IT\'S ALL OVER',off?'':'The referee waves it off',2600);
        return;
      }
      if(ex.type==='cut'){def.bleed=1;def.hurt=Math.max(def.hurt,.3);spray(def.x+def.dir*6,FLOOR-132*def.tall,10,'rgba(190,20,30,.95)',3);return;}
      if(ex.type==='foul'){ref.mode='watch';ref.who=null;A.q=[];B.q=[];A.tx=HOME_A-25;B.tx=HOME_B+25;say('FOUL','',900);return;}
      if(!(ex.thrown||ex.landed))return;
      if(def.down||att.down)return;
      close(att,def);ref.mode='watch';ref.who=null;count=0;
      const big=ex.type==='swing'||/!/.test(act)||ex.landed>=3,n=ex.landed>=3?3:ex.thrown>=3?2:1;
      const main=rgPunchType(act,att),dur=rgClamp(ms*1.5/n,150,330);
      att.q=[];
      for(let i=0;i<n;i++){const final=i===n-1;att.q.push({type:final?main:(i===0?'jab':'cross'),dur:final&&big?dur*1.2:dur,land:ex.landed>0&&(final||ex.landed>i),big:big&&final});}
      if(big&&ex.landed>0)def.hurt=Math.max(def.hurt,.45);
      // the other man throws something back
      if(!big&&!def.punch&&Math.random()<.3)def.q=[{type:'jab',dur:dur*1.1,land:false,big:false}];
    },
    rest(){A.tx=A.home=HOME_A;B.tx=B.home=HOME_B;A.q=[];B.q=[];if(ref.mode!=='wave'){ref.mode='watch';ref.who=null;}},
    bell(n){stopCount();say('ROUND '+n,'',1200);A.tx=HOME_A;B.tx=HOME_B;[A,B].forEach(s=>{s.down=null;s.q=[];s.punch=null;s.hurt*=.3;});ref.mode='watch';ref.who=null;},
    finish(winSide,ko){
      stopCount();A.q=[];B.q=[];A.punch=B.punch=null;excite=1;
      if(winSide){const w=winSide==='a'?A:B,l=w===A?B:A;w.cheer=1;w.tx=w===A?265:375;
        if(!l.down)l.tx=l===A?190:450;
        if(!ko){ref.mode='watch';ref.who=null;say(`${lastName(w.f)} WINS`,'',2800);}}
      else say('DRAW','',2500);
    },
    start(){raf=requestAnimationFrame(draw);},
    stop(){dead=true;clearInterval(countIv);cancelAnimationFrame(raf);},
    // for tests and screenshots
    state:()=>({a:{x:A.x,down:!!A.down,punch:A.punch&&A.punch.type,hurt:A.hurt,bleed:A.bleed},b:{x:B.x,down:!!B.down,punch:B.punch&&B.punch.type,hurt:B.hurt,bleed:B.bleed},ref:ref.mode,count,msg:msgT>0?msg:''}),
  };
  return api;
}

