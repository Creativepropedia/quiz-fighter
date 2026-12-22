// Money Battle V4.0 — original 16-bit style procedural visual effects.
// COSMETIC ONLY: no game state, no HP, no audio, no sprite animation access,
// no networking, no setTimeout on gameplay, no Math.random consumption.
(() => {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.MoneyBattleVFX?.version === '4.0') return;
  const VERSION = '4.0', MAX_EVENTS = 8, MAX_PIXELS = 120000;
  const TAU = Math.PI * 2, clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const mix = (a,b,t) => a + (b-a)*t, ease = t => 1-(1-t)**2;
  const aliases = {'abacus-master':'budget-queen','budget-bear':'greedy-bear'};
  const basic = Object.freeze({motif:'impact',name:'Arcade impact',palette:['#8d3a20','#ff872b','#ffd05d','#fff5cb'],force:1});
  const known = new Set(['spiral','stars','heavy','abacus','circuit','thruster','diamonds','combo','quake','paper','divine','rupture']);
  function idOf(value) { const id=String(value?.id ?? value ?? '').toLowerCase().trim().replace(/[ ._]+/g,'-'); return aliases[id]||id; }
  function preset(value) { const p=window.MoneyBattleVFXPresets?.[idOf(value)]; return p&&known.has(p.motif)&&Array.isArray(p.palette)&&p.palette.length===4?p:basic; }
  // Deterministic cosmetic RNG, isolated from the question bank and attack choice.
  function rand(seed) { let x=(seed|0)||1234567; return () => { x^=x<<13;x^=x>>>17;x^=x<<5; return (x>>>0)/4294967296; }; }
  let enabled = true, host = null, back = null, front = null, bg = null, fg = null, raf = 0, events=[], counter=0, rendered=0;
  let fault = '', last = null, dropped = 0, pausedCheck = null;
  const reduced = () => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  function canvas(name,z) {
    const c=document.createElement('canvas'); c.className='mb-vfx-layer mb-vfx-'+name;
    c.setAttribute('aria-hidden','true'); c.setAttribute('role','presentation'); c.tabIndex=-1;
    // Inline safety properties remain even if vfx.css has not loaded.
    Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z),imageRendering:'pixelated'});
    return c;
  }
  function clearPixels() {
    if(bg&&back) bg.clearRect(0,0,back.width,back.height);
    if(fg&&front) fg.clearRect(0,0,front.width,front.height);
  }
  function clear() {
    if(raf) window.cancelAnimationFrame?.(raf); raf=0; events.length=0;
    try { clearPixels(); host?.classList.remove('mb-vfx-ko'); } catch {}
    // Leave only two inert layers for the current arena. No orphan timers or DOM particles.
  }
  function detach() {
    clear();
    try { back?.remove();front?.remove(); } catch {}
    host=null; back=null;front=null;bg=null;fg=null;
  }
  function attach(stage) {
    if (!stage?.isConnected || typeof window.requestAnimationFrame!=='function') return false;
    if(host===stage && back?.isConnected && front?.isConnected && bg && fg) return true;
    detach(); host=stage;
    try {
      back=canvas('back',1);front=canvas('front',3);
      bg=back.getContext('2d',{alpha:true});fg=front.getContext('2d',{alpha:true});
      if(!bg||!fg) {detach(); return false;}
      stage.appendChild(back); stage.appendChild(front); return true;
    } catch(e) {fault=String(e);detach();return false;}
  }
  function dimensions() {
    const r=host.getBoundingClientRect(), w=r.width,h=r.height;
    if(!(w>0&&h>0)) return null;
    // Around 2–4 CSS px per generated pixel. Bound canvas pixel count for tablets and mobile.
    const density=Math.max(2.5,Math.sqrt(w*h/MAX_PIXELS));
    const W=Math.max(1,Math.floor(w/density)),H=Math.max(1,Math.floor(h/density));
    if(back.width!==W||back.height!==H){back.width=front.width=W;back.height=front.height=H;}
    bg.imageSmoothingEnabled=false;fg.imageSmoothingEnabled=false;
    return {W,H,w,h};
  }
  // Draw only native, integer-aligned pixel primitives. No external art assets, gradients or fonts.
  function rect(c,x,y,w,h,color,a=1) {
    if(a<=0||w<=0||h<=0) return; c.globalAlpha=clamp(a,0,1);c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  }
  function pixelLine(c,x0,y0,x1,y1,width,color,a=1) {
    x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
    let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx+dy,n=0;
    const step=Math.max(1,Math.round(width)), half=Math.floor(step/2);
    c.globalAlpha=clamp(a,0,1);c.fillStyle=color;
    while(n++<900){c.fillRect(x0-half,y0-half,step,step);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx}if(e<=dx){err+=dx;y0+=sy}}
  }
  function path(c,pts,width,color,a=1) {
    for(let i=1;i<pts.length;i++)pixelLine(c,...pts[i-1],...pts[i],width,color,a);
  }
  function ring(c,x,y,rx,ry,width,color,a=1,start=0,end=TAU,steps=26) {
    const pts=[];for(let i=0;i<=steps;i++){const v=mix(start,end,i/steps);pts.push([x+Math.cos(v)*rx,y+Math.sin(v)*ry]);}
    path(c,pts,width,color,a);
  }
  // Integer scanline fill for chunky angular arcade impact silhouettes.
  function poly(c,pts,color,a=1) {
    if(a<=0||pts.length<3)return;
    const lo=Math.floor(Math.min(...pts.map(p=>p[1]))),hi=Math.ceil(Math.max(...pts.map(p=>p[1])));
    for(let y=lo;y<=hi;y++){
      const xs=[];
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){
        const [x1,y1]=pts[j],[x2,y2]=pts[i];
        if((y1<=y&&y<y2)||(y2<=y&&y<y1))xs.push(x1+(x2-x1)*(y-y1)/(y2-y1));
      }
      xs.sort((a,b)=>a-b);
      for(let k=0;k+1<xs.length;k+=2)rect(c,Math.ceil(xs[k]),y,Math.max(1,Math.floor(xs[k+1])-Math.ceil(xs[k])+1),1,color,a);
    }
  }
  function jaggedImpact(c,x,y,r,dir,colors,a) {
    const arms=8,pts=[];
    for(let i=0;i<arms*2;i++){
      const ang=i*TAU/(arms*2)+.13;
      const radius=r*(i%2?.30:(i%4?.78:1.0));
      pts.push([x+Math.cos(ang)*radius*1.14,y+Math.sin(ang)*radius*.86]);
    }
    const layer=(k,col)=>poly(c,pts.map(p=>[x+(p[0]-x)*k,y+(p[1]-y)*k]),col,a);
    layer(1,colors[0]);layer(.88,colors[1]);layer(.66,colors[2]);layer(.36,colors[3]);
    diamond(c,x-dir*r*.06,y,r*.18,colors[3],colors[3],a);
  }
  function diamond(c,x,y,r,color,core,a=1) {
    r=Math.max(1,Math.round(r));for(let i=-r;i<=r;i++){const w=r-Math.abs(i);rect(c,x-w,y+i,w*2+1,1,color,a);}
    if(r>2) {rect(c,x-1,y-r+1,2,Math.max(1,r-1),core,a);rect(c,x-r+1,y-1,Math.max(1,r-1),1,core,a);}
  }
  function star(c,x,y,r,color,core,a=1) {
    r=Math.max(1,Math.round(r));rect(c,x-r,y-1,2*r+1,3,color,a);rect(c,x-1,y-r,3,2*r+1,color,a);
    if(r>=3){pixelLine(c,x-r*.56,y-r*.56,x+r*.56,y+r*.56,1,color,a);pixelLine(c,x-r*.56,y+r*.56,x+r*.56,y-r*.56,1,color,a);}
    rect(c,x-1,y-1,3,3,core,a);
  }
  function lightning(c,x,y,tx,ty,offset,colors,a) {
    const pts=[[x,y],[mix(x,tx,.27),mix(y,ty,.27)+offset],[mix(x,tx,.45),mix(y,ty,.45)-offset*.75],[mix(x,tx,.70),mix(y,ty,.70)+offset*.45],[tx,ty]];
    path(c,pts,4,colors[0],a*.85);path(c,pts,2,colors[1],a);path(c,pts,1,colors[3],a);
  }
  function cloud(c,x,y,r,colors,a) {
    const k=Math.max(1,Math.round(r/5));
    for(const [dx,dy,w,h] of [[-5,0,11,3],[-4,-2,4,3],[-1,-4,5,4],[3,-2,4,3]])rect(c,x+dx*k,y+dy*k,w*k,h*k,colors[1],a);
    rect(c,x-3*k,y+k,8*k,k,colors[0],a);rect(c,x-1*k,y-3*k,3*k,k,colors[3],a);
  }
  function ingot(c,x,y,r,colors,a) {
    const k=Math.max(1,Math.round(r/4));
    rect(c,x-4*k,y-k,9*k,2*k,colors[0],a);rect(c,x-3*k,y,7*k,3*k,colors[1],a);
    rect(c,x-2*k,y-2*k,5*k,2*k,colors[2],a);rect(c,x-k,y-2*k,3*k,k,colors[3],a);
    rect(c,x-3*k,y+2*k,7*k,k,colors[0],a);
  }
  function crack(c,x,y,s,dir,colors,a) {
    const pts=[[x-s*.6,y],[x-s*.34,y-s*.08],[x-s*.17,y+s*.05],[x,y],[x+dir*s*.24,y-s*.12],[x+s*.48,y+s*.06],[x+s*.72,y]];
    path(c,pts,2,colors[0],a);path(c,pts,1,colors[2],a*.85);
    path(c,[[x,y],[x-dir*s*.14,y+s*.16],[x-dir*s*.32,y+s*.21]],1,colors[2],a);
  }
  function burst(c,x,y,s,t,colors,dir,kind,reducedMotion) {
    const q=clamp(t,0,1), e=ease(q), fade=(1-q)**.65;
    const r=s*(.13+.66*e), rayN=kind==='punch'?7:kind==='kick'?9:12;
    const coreFade=clamp(1-q*2.4,0,1);
    // Short visual hit-stop: core is held before the rays continue outward.
    if(coreFade>0) {
      const r0=s*(.36+.16*e)*(.78+.22*coreFade);
      jaggedImpact(c,x,y,r0,dir,colors,coreFade);
      if(coreFade>.65)star(c,x,y,s*.10,colors[2],colors[3],coreFade);
    }
    if(!reducedMotion) {
      for(let i=0;i<rayN;i++){
        const a=i*TAU/rayN+(dir>0?.15:-.15), rr=r*(i%3===0?1.16:.82), inner=r*.23;
        const x0=x+Math.cos(a)*inner,y0=y+Math.sin(a)*inner;
        const x1=x+Math.cos(a)*rr,y1=y+Math.sin(a)*rr*.86;
        pixelLine(c,x0,y0,x1,y1,Math.max(2,s*.060),colors[0],fade*.75);
        pixelLine(c,x0,y0,x1,y1,Math.max(1,s*.036),colors[2],fade);
        pixelLine(c,x0,y0,mix(x0,x1,.74),mix(y0,y1,.74),1,colors[3],fade);
      }
    }
    ring(c,x,y,r*.73,r*.64,1,colors[2],fade*.78,0,TAU,16);
  }
  function motionTrail(c,x,y,s,t,colors,dir,kind) {
    const q=clamp(t,0,1), a=(1-q)**1.8;
    if(kind==='kick'){
      // A crescent follows an upward kicking leg, mirrored by direction.
      for(let i=0;i<3;i++){
        const cx=x-dir*s*.18,cy=y+s*.19,rx=s*(.52+i*.065+q*.18),ry=rx*.92;
        // Arc orientation is mirrored for the right-side attacker.
        const aa=dir>0?-1.28:Math.PI+1.28,bb=dir>0?.08:Math.PI-.08;
        ring(c,cx,cy,rx,ry,i===0?4:2,colors[i],a*(1-i*.17),aa,bb,14);
      }
    } else {
      for(let i=0;i<5;i++){
        const yy=y+(i-2)*s*.105+q*(i-2)*2, len=s*(.65- Math.abs(i-2)*.10)*(1-q*.4);
        pixelLine(c,x-dir*(len+s*.12*q),yy,x-dir*(s*.06+q*.16*s),yy,i===2?3:1,colors[i%3+1],a);
      }
    }
  }
  function particles(e,x,y,s,q,c) {
    if(q>=1||e.reduce) return;
    for(const p of e.particles){
      const t=q-p.delay;if(t<0||t>p.life)continue;
      const u=t/p.life,px=x+e.dir*p.vx*s*t,py=y+p.vy*s*t+p.gravity*s*t*t;
      const r=Math.max(1,p.size*(1-u)*s*.075);
      const a=(1-u)*.9;
      if(e.kind==='special'&&e.preset.motif==='diamonds')diamond(c,px,py,r,e.colors[1],e.colors[3],a);
      else if(e.kind==='special'&&e.preset.motif==='stars')star(c,px,py,r*1.35,e.colors[2],e.colors[3],a);
      else if(e.kind==='special'&&e.preset.motif==='paper'){
        rect(c,px-r,py-r,r*2+1,r*2+2,e.colors[3],a);rect(c,px-r+1,py,r*1.5,1,e.colors[1],a);
      } else rect(c,px,py,r,r,e.colors[p.color],a);
    }
  }
  // Every special has a unique silhouette and motion construction in addition to its palette.
  function special(c,behind,e,x,y,ax,ay,ground,s,q,W,H) {
    const col=e.colors,dir=e.dir,t=ease(q),fade=(1-q)**.75, lead=clamp(1-q*1.15,0,1), wave=s*(.2+t*1.2);
    const bx=x-dir*s*.22, by=y;
    if(e.reduce) {
      ring(c,x,y,s*(.40+t*.46),s*(.30+t*.3),2,col[2],fade);
      return;
    }
    // The dimming is behind both fighters and limited to the KO animation; never dim the HUD or answers.
    rect(behind,0,0,W,H,'#070919',Math.min(.29,.29*fade));
    // Brief source streak between the actual attacker and the contact point; stays behind sprites.
    const reach=(x-ax)*dir;
    if(reach>0&&q<.55){
      const sx=x-dir*clamp(reach,s*.20,s*1.17),sy=clamp(ay,y-s*.34,y+s*.34),a=clamp(1-q*1.9,0,1)*.72;
      for(let j=0;j<3;j++)pixelLine(behind,sx,sy+(j-1)*s*.09,x-dir*s*.11,y+(j-1)*s*.08,j===1?3:1,col[j+1],a);
      if(e.preset.motif==='divine'||e.preset.motif==='rupture'){
        ring(behind,sx,sy,s*(.32+t*.30),s*(.44+t*.25),2,col[2],a);
      }
    }
    switch(e.preset.motif){
      case 'spiral': {
        for(let k=0;k<2;k++){
          const pts=[],n=32;
          for(let i=0;i<=n;i++){const u=i/n,ang=u*TAU*1.35+q*4+k*Math.PI;const r=s*(.16+u*.46+t*.12);
            pts.push([bx+dir*(Math.cos(ang)*r+u*s*.18),by+Math.sin(ang)*r*.72]);}
          path(c,pts,5,col[0],fade);path(c,pts,3,col[k+1],fade);path(c,pts,1,col[3],fade);
        }
        ring(c,x,y,wave*.56,wave*.48,2,col[2],fade);
        break;
      }
      case 'stars': {
        for(let i=0;i<5;i++){const u=(i+.5)/5,px=x-dir*s*(1.05-u*.9)+dir*t*s*.32,py=y+Math.sin(i*2.1)*s*.23;
          pixelLine(c,px-dir*s*.18,py,px,py,2,col[1],fade);
          star(c,px,py,s*(.10+(i%2)*.035),col[2],col[3],fade);}
        for(let i=0;i<5;i++){const a=i*TAU/5+q;star(c,x+Math.cos(a)*wave*.68,y+Math.sin(a)*wave*.52,s*.09,col[1],col[3],fade);}
        break;
      }
      case 'heavy': {
        for(let k=0;k<3;k++){
          const p=clamp(q-k*.075,0,1);if(q<k*.075)continue;
          const r=s*(.25+ease(p)*1.02);ring(c,x,y,r,r*.57,k===0?4:2,col[k],(1-p)*.82,0,TAU,18);
        }
        for(let i=0;i<6;i++){const a=i*TAU/6;pixelLine(c,x+Math.cos(a)*s*.22,y+Math.sin(a)*s*.15,x+Math.cos(a)*wave*.85,y+Math.sin(a)*wave*.62,3,col[2],lead);}
        break;
      }
      case 'abacus': {
        // Floating abacus frame with three rods and individually travelling jade beads.
        const px=bx-dir*s*.12, py=y-s*.10, w=s*.96,h=s*.69;
        const l=px-w/2,r=px+w/2,up=py-h/2,dn=py+h/2;
        path(behind,[[l,up],[r,up],[r,dn],[l,dn],[l,up]],3,col[1],fade*.90);
        for(let row=0;row<3;row++){
          const yy=up+h*(row+.5)/3;pixelLine(behind,l+2,yy,r-2,yy,1,col[2],fade*.9);
          for(let b=0;b<4;b++){const xx=l+w*(.15+b*.20)+dir*Math.sin(q*3+row)*s*.055;diamond(c,xx,yy,s*.068,col[1],col[2],fade);}
        }
        for(let k=0;k<3;k++)diamond(c,x+dir*t*s*(.50+k*.19),y+(k-1)*s*.20,s*.07,col[2],col[3],fade);
        break;
      }
      case 'circuit': {
        for(let k=0;k<5;k++){
          const yy=y+(k-2)*s*.19;
          const p0=[x-dir*s*.75,yy],p1=[x-dir*s*.22,yy],p2=[x+dir*s*t*.52,yy+(k%2?1:-1)*s*.09];
          path(c,[p0,p1,p2],1,col[1],fade);rect(c,p0[0]-2,p0[1]-2,4,4,col[2],fade);
          rect(c,p2[0]-2,p2[1]-2,5,5,col[3],fade);
        }
        lightning(c,x-dir*s*.78,y,x+dir*s*(.36+t*.38),y-s*.22,s*.20,col,fade);
        lightning(c,x-dir*s*.32,y+s*.32,x+dir*s*.65,y+s*.18,-s*.14,col,fade*.9);
        break;
      }
      case 'thruster': {
        // Stacked violet/cyan thrust flames and arrow-like acceleration rails.
        for(let k=0;k<4;k++){
          const yy=y+(k-1.5)*s*.12,tip=x+dir*(t*s*.64+s*.20),base=x-dir*s*(.95-k*.07);
          path(c,[[base,yy-s*.08],[mix(base,tip,.65),yy-s*.08],[tip,yy],[mix(base,tip,.65),yy+s*.08],[base,yy+s*.08]],k===1?3:2,col[k%2+1],fade);
          pixelLine(c,base,yy,tip-dir*s*.1,yy,1,col[3],fade*.68);}
        ring(c,x+dir*s*t*.4,y,wave*.35,wave*.24,2,col[2],fade);
        break;
      }
      case 'diamonds': {
        for(let i=0;i<8;i++){const a=i*TAU/8+q*.6,r=s*(.20+t*.69);diamond(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.75,s*(i%3===0?.14:.085),col[1+i%2],col[3],fade);}
        ring(c,bx,y+s*.10,s*(.54+t*.2),s*.46,3,col[1],lead,dir>0?-1.5:.1,dir>0?.2:3.7,16);
        star(c,x-dir*s*.20,y-s*.29,s*.12,col[2],col[3],fade);
        break;
      }
      case 'combo': {
        for(let i=0;i<3;i++){
          const start=i*.12; if(q<start)continue;
          const u=clamp((q-start)/.62,0,1);
          burst(c,x+dir*s*(i-1)*.22,y+(i-1)*s*.15,s*(.58+i*.18),u,col,dir,'punch',false);
          motionTrail(c,x+dir*s*(i-1)*.22,y+(i-1)*s*.15,s*.78,u,col,dir,'punch');
        }
        break;
      }
      case 'quake': {
        const floor=ground-s*.035;
        crack(c,x,floor,s*(.9+t*.75),dir,col,fade);
        for(let i=0;i<3;i++){const r=s*(.26+t*.85+i*.15);ring(c,x,floor,r,r*.23,2,col[i],fade*(1-i*.18),Math.PI,TAU,16);}
        for(let i=0;i<9;i++){const r0=(i-4)/4,xx=x+r0*s*(.35+t*.9),yy=floor-Math.sin(q*Math.PI)*s*(.13+(i%3)*.13);
          rect(c,xx,yy,s*.10,s*.08,col[i%3],fade*.9);rect(c,xx,yy,s*.10,1,col[3],fade*.5);}
        break;
      }
      case 'paper': {
        for(let i=0;i<10;i++){
          const a=i*TAU/10+q,rad=s*(.25+t*.78),px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad*.75,r=s*(.07+(i%3)*.018);
          rect(c,px-r,py-r,r*1.8,r*2.3,col[0],fade*.85);
          rect(c,px-r+1,py-r+1,r*1.8-1,r*2.3-1,col[3],fade);
          for(let j=0;j<2;j++)rect(c,px-r+2,py-r+2+j*2,r*1.05,1,col[1],fade);
        }
        motionTrail(c,x,y,s,q,col,dir,'kick');break;
      }
      case 'divine': {
        for(let i=0;i<4;i++){
          const a=i*TAU/4+q*.35,px=x+Math.cos(a)*s*(.35+t*.52),py=y+Math.sin(a)*s*(.35+t*.26);
          cloud(behind,px,py+s*.18,s*.21,col,fade*.95);
          ingot(c,px,py,s*.12,col,fade);
        }
        ring(behind,x,y,s*(.50+t*.46),s*(.50+t*.38),4,col[1],fade*.85);
        ring(c,x,y,s*(.41+t*.35),s*(.41+t*.28),1,col[3],fade);
        for(let i=0;i<7;i++){const xx=x+(i-3)*s*.13;pixelLine(behind,xx,y-s*.65,xx,y+s*.34,1,col[2],fade*.68);}
        star(c,x,y-s*.47,s*.18,col[2],col[3],lead);break;
      }
      case 'rupture': {
        // Two polygonal rifts pull outward; platinum/gold angular cracks and a broad pressure front.
        for(let i=0;i<2;i++){
          const r=s*(.40+t*.62+i*.17),pts=[];
          for(let k=0;k<=8;k++){const a=k*TAU/8+Math.PI/8;pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r*.77]);}
          path(c,pts,i===0?4:2,col[i+1],fade);
        }
        for(let i=0;i<6;i++){const a=i*TAU/6+.2,rx=x+Math.cos(a)*wave,ry=y+Math.sin(a)*wave*.76;
          lightning(c,x+Math.cos(a)*s*.12,y+Math.sin(a)*s*.12,rx,ry,s*.06,col,lead);}
        ring(behind,x,y,wave*.94,wave*.79,2,col[2],fade);break;
      }
      default:ring(c,x,y,wave,wave*.72,2,col[2],fade);
    }
  }
  function eventFrame(e,ms,D) {
    const elapsed=ms-e.start;if(elapsed<0)return true;
    if(elapsed>=e.life)return false;
    const x=e.x*D.W, y=e.y*D.H, ax=e.ax*D.W,ay=e.ay*D.H,ground=e.ground*D.H;
    const s=clamp(e.size*D.H,12,Math.min(78,D.W*.25,D.H*.52));
    const q=clamp((elapsed-(e.reduce?0:e.hold))/(e.life-(e.reduce?0:e.hold)),0,1);
    if(e.kind==='ko'){
      // The existing K.O. text remains above the ring. No additional sound or duplicate text.
      const alpha=(1-q)**1.2;
      if(!e.reduce) {
        rect(bg,0,0,D.W,D.H,'#0a0c1d',alpha*.25);
        for(let i=0;i<12;i++){
          const a=TAU*i/12,dx=Math.cos(a),dy=Math.sin(a),r=Math.max(D.W,D.H);
          const rr=r*(.30+q*.12);
          pixelLine(fg,D.W/2+dx*rr,D.H/2+dy*rr,D.W/2+dx*(rr+r*.13),D.H/2+dy*(rr+r*.13),2,e.colors[2],alpha*.65);
        }
      }
      ring(fg,x,ground,s*(.38+q*1.3),s*(.09+q*.24),2,e.colors[2],alpha,Math.PI,TAU,18);
      return true;
    }
    if(e.kind==='special'){
      special(fg,bg,e,x,y,ax,ay,ground,s,q,D.W,D.H);
      burst(fg,x,y,s*.90,clamp(q*2,0,1),e.colors,e.dir,'special',e.reduce);
    } else {
      if(!e.reduce)motionTrail(fg,x,y,s,q,e.colors,e.dir,e.kind);
      burst(fg,x,y,s,q,e.colors,e.dir,e.kind,e.reduce);
    }
    particles(e,x,y,s,q,fg);return true;
  }
  function frame(ms) {
    raf=0;
    try {
      if(!enabled||document.hidden||!host?.isConnected||pausedCheck?.()){clear();return;}
      const D=dimensions();if(!D){clear();return;}
      clearPixels();
      events=events.filter(e=>eventFrame(e,ms,D));rendered++;
      bg.globalAlpha=1;fg.globalAlpha=1;
      if(events.length)raf=window.requestAnimationFrame(frame);
      else {clearPixels();host.classList.remove('mb-vfx-ko');}
    }catch(e){fault=String(e);detach();}
  }
  function emit(stage,opts) {
    if(!enabled||document.hidden||!opts||!['punch','kick','special','ko'].includes(opts.kind))return false;
    try {
      if(opts.paused?.())return false;
      if(!attach(stage))return false;
      const D=dimensions();if(!D)return false;
      const p=opts.kind==='special'||opts.kind==='ko'?preset(opts.character):basic;
      const hit=opts.hit, attacker=opts.attacker||hit;
      if(!hit||![hit.x,hit.y,hit.h,attacker.x,attacker.y].every(Number.isFinite))return false;
      const rm=reduced(), dir=opts.dir===-1?-1:1;
      // Preserve relative placement on resize, and mirror all directional effects on the right.
      const x=clamp(hit.x/D.w,-.10,1.10),y=clamp(hit.y/D.h,.035,.97);
      const size=clamp(hit.h/D.h,.15,.86)*(opts.kind==='special'?.48*p.force:opts.kind==='ko'?.40:opts.kind==='kick'?.35:.29);
      const life=rm?(opts.kind==='ko'?320:opts.kind==='special'?500:240)
        :opts.kind==='special'?clamp(Number(opts.duration)||1000,650,1250):opts.kind==='ko'?660:opts.kind==='kick'?410:300;
      const rng=rand((++counter)*173+idOf(opts.character).length*101+(dir===1?1:2));
      const count=rm?0:opts.kind==='special'?23:opts.kind==='ko'?0:opts.kind==='kick'?13:9;
      const fxParticles=Array.from({length:count},()=>{
        const a=rng()*TAU, speed=.38+rng()*1.2;return {vx:Math.cos(a)*speed+.29,vy:Math.sin(a)*speed-.12,gravity:rng()*.28,delay:rng()*.09,life:.48+rng()*.40,size:.40+rng()*.85,color:1+Math.floor(rng()*3)};
      });
      const e={kind:opts.kind,preset:p,colors:p.palette,dir,x,y,ax:clamp(attacker.x/D.w,-.1,1.1),ay:clamp(attacker.y/D.h,0,1),
        ground:clamp((Number.isFinite(hit.ground)?hit.ground:hit.y+hit.h*.62)/D.h,.12,.98),size,start:window.performance.now(),life,hold:opts.kind==='special'?42:opts.kind==='ko'?0:24,particles:fxParticles,reduce:rm};
      if(events.length>=MAX_EVENTS){events.shift();dropped++;}
      events.push(e);pausedCheck=typeof opts.paused==='function'?opts.paused:null;
      if(opts.kind==='ko')host.classList.add('mb-vfx-ko');
      last={kind:e.kind,role:idOf(opts.character),motif:p.motif,dir,life};
      if(!raf)raf=window.requestAnimationFrame(frame);
      return true;
    } catch(e) {fault=String(e);detach();return false;}
  }
  function audit(chars) {
    const list=Array.isArray(chars)?chars:Object.keys(window.MoneyBattleVFXPresets||{});
    const rows=list.map(c=>{const p=preset(c);return {character:typeof c==='string'?c:c?.id,pack:idOf(c),effect:p.name,motif:p.motif,status:p===basic?'FALLBACK':'READY'};});
    console.table(rows);return rows;
  }
  const api=Object.freeze({
    version:VERSION, emit, clear, audit,
    setEnabled(value){enabled=!!value;if(!enabled)clear();return enabled;},
    status(){return {version:VERSION,enabled,presets:Object.keys(window.MoneyBattleVFXPresets||{}).length,active:events.length,rendered,dropped,last,fault,reducedMotion:reduced()};}
  });
  window.MoneyBattleVFX=api;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  window.addEventListener('pagehide',detach);
})();
