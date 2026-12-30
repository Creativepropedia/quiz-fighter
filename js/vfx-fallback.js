// Money Battle V4.1 — original 16-bit style procedural visual effects.
// COSMETIC ONLY: no game state, no HP, no audio, no sprite animation access,
// no networking, no setTimeout on gameplay, no Math.random consumption.
(() => {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.MoneyBattleVFX?.version === '4.1') return;
  const VERSION = '4.1', MAX_EVENTS = 8, MAX_PIXELS = 120000;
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
  const counts={dash:0,charge:0,punch:0,kick:0,special:0,ko:0};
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
      const world=stage.querySelector(':scope > .mb-camera-world')||stage;world.appendChild(back);world.appendChild(front); return true;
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
    if(y0===y1){c.fillRect(Math.min(x0,x1)-half,y0-half,Math.abs(x1-x0)+step,step);return;}
    if(x0===x1){c.fillRect(x0-half,Math.min(y0,y1)-half,step,Math.abs(y1-y0)+step);return;}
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
    // Arena dim and stage motifs are drawn once by arenaSpecial, before this local impact layer.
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
        for(let k=0;k<12;k++){const a=k*TAU/12,rr=s*(.55+t*.50);
          ribbon(behind,x+Math.cos(a)*s*.12,y+Math.sin(a)*s*.12,x+Math.cos(a)*rr,y+Math.sin(a)*rr*.72,s*.060,col[2],fade*.86);}
        jaggedImpact(c,x,y,s*.32,dir,col,lead*.86);
        for(let i=0;i<7;i++){const xx=x+(i-3)*s*.13;pixelLine(behind,xx,y-s*.65,xx,y+s*.34,1,col[2],fade*.68);}
        star(c,x,y-s*.47,s*.18,col[2],col[3],lead);break;
      }
      case 'rupture': {
        // Two polygonal rifts pull outward; platinum/gold angular cracks and a broad pressure front.
        for(let i=0;i<7;i++){
          const a=TAU*i/7+q*.4,r=s*(.40+t*.59);
          shard(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.75,s*.19,a,col,fade);
        }
        for(let i=0;i<6;i++){const a=i*TAU/6+.2,rx=x+Math.cos(a)*wave,ry=y+Math.sin(a)*wave*.76;
          lightning(c,x+Math.cos(a)*s*.12,y+Math.sin(a)*s*.12,rx,ry,s*.06,col,lead);}
        ribbon(c,x-dir*s*.86,y-s*.25,x+dir*s*.65,y+s*.19,s*.075,col[3],lead*.90);break;
      }
      default:ring(c,x,y,wave,wave*.72,2,col[2],fade);
    }
  }
  // V4.1: stage-wide spectacle, not a halo repeated at the contact point.
  // All effects are clipped to the stage; fighter silhouettes and HUD are kept readable.
  const isBoss=e=>e.preset.motif==='divine'||e.preset.motif==='rupture';
  const scenePalette=e=>e.preset.motif==='rupture'
    ? ['#211335','#9b71da','#f7d58c','#fff5de'] : e.colors;
  function ribbon(c,x0,y0,x1,y1,wide,color,a=1) {
    const dx=x1-x0,dy=y1-y0,len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len*wide,ny=dx/len*wide;
    poly(c,[[x0,y0],[mix(x0,x1,.60)+nx,y0+dy*.60+ny],[x1,y1],[mix(x0,x1,.38)-nx,y0+dy*.38-ny]],color,a);
  }
  function edgeRays(c,x,y,W,H,p,col,a,boss=false) {
    // Rays from the actual contact point to the scene perimeter, with open centre.
    const n=boss?22:14;
    for(let i=0;i<n;i++){
      const ang=(i+.5)*TAU/n,dx=Math.cos(ang),dy=Math.sin(ang);
      const rx=W*.60,ry=H*.64;
      const inner=.51+p*.15, outer=1.06+(i%3)*.09;
      const x0=x+dx*rx*inner,y0=y+dy*ry*inner;
      const x1=x+dx*rx*outer,y1=y+dy*ry*outer;
      ribbon(c,x1,y1,x0,y0,Math.max(1,H*(boss?.019:.011)),col[i%2+1],a*(i%3===0?1:.68));
      pixelLine(c,x1,y1,x0,y0,1,col[3],a*.62);
    }
  }
  function frameCorners(c,W,H,col,a,boss=false) {
    const t=Math.max(1,H*.025),long=W*(boss?.21:.13),side=H*(boss?.32:.24);
    for(const sx of [0,1])for(const sy of [0,1]){
      const x=sx?W:0,y=sy?H:0,dx=sx?-1:1,dy=sy?-1:1;
      poly(c,[[x,y],[x+dx*long,y],[x+dx*long*.74,y+dy*t],[x+dx*t,y+dy*t],[x+dx*t,y+dy*side*.72],[x,y+dy*side]],col[1],a*.76);
      pixelLine(c,x+dx*t,y+dy*t,x+dx*long*.69,y+dy*t,1,col[3],a*.81);
    }
  }
  function paperTile(c,x,y,w,h,angle,col,a) {
    const co=Math.cos(angle),si=Math.sin(angle);
    const tr=(u,v)=>[x+u*co-v*si,y+u*si+v*co];
    const pts=[tr(-w*.5,-h*.5),tr(w*.5,-h*.5),tr(w*.5,h*.5),tr(-w*.5,h*.5)];
    poly(c,pts,col[0],a);poly(c,pts.map(p=>[mix(x,p[0],.87),mix(y,p[1],.87)]),col[3],a);
    for(let j=0;j<3;j++){const yy=-h*.24+j*h*.22;pixelLine(c,...tr(-w*.27,yy),...tr(w*.25,yy),1,col[1],a*.85);}
  }
  function gem(c,x,y,r,col,a) {
    const pts=[[x-r,y-r*.26],[x-r*.48,y-r*.75],[x+r*.48,y-r*.75],[x+r,y-r*.26],[x,y+r]];
    poly(c,pts,col[0],a);
    poly(c,pts.map(p=>[mix(x,p[0],.88),mix(y,p[1],.88)]),col[1],a);
    poly(c,[[x-r*.83,y-r*.24],[x-r*.25,y-r*.64],[x,y+r*.77],[x-r*.36,y-r*.23]],col[2],a);
    poly(c,[[x-r*.25,y-r*.64],[x+r*.38,y-r*.64],[x+r*.33,y-r*.23],[x-r*.35,y-r*.23]],col[3],a*.92);
    pixelLine(c,x+r*.33,y-r*.23,x,y+r*.77,1,col[3],a*.9);
  }
  function shard(c,x,y,r,angle,col,a) {
    const dx=Math.cos(angle),dy=Math.sin(angle),ox=-dy*r*.30,oy=dx*r*.30;
    poly(c,[[x+dx*r,y+dy*r],[x+ox,y+oy],[x-dx*r*.47,y-dy*r*.47]],col[1],a);
    poly(c,[[x+dx*r,y+dy*r],[x,y],[x-ox*.7,y-oy*.7]],col[3],a*.92);
  }
  function arenaMotion(e,D,elapsed,q,s) {
    const W=D.W,H=D.H,col=e.kind==='charge'?e.colors:['#364f74','#90c4ff','#e1f2ff','#ffffff'];
    const dir=e.dir,ax=e.ax*W,ay=e.ay*H,tx=e.x*W,ty=e.y*H;
    const isCharge=e.kind==='charge', p=clamp(elapsed/(e.travel||170),0,1);
    if(e.reduce)return;
    // Follow the same existing dash start/end; after-images are pure painted speed geometry.
    const px=mix(ax,tx,p*p),py=mix(ay,ty,p);
    const opacity=elapsed<(e.travel||170)?(.72+.24*p):clamp(1-(elapsed-(e.travel||170))/155,0,1)*.88;
    const len=Math.max(H*.28,Math.abs(tx-ax)*(.43+.30*p)), spacing=Math.max(2,H*.035);
    for(let i=0;i<9;i++){
      const yy=py+(i-4)*spacing,shift=(i%3)*H*.045;
      const end=px-dir*(shift+H*.015),start=end-dir*len*(.52+(i%4)*.13);
      ribbon(fg,start,yy,end,yy,Math.max(1,H*(i%3===0?.025:.013)),col[i%2+1],opacity*(i%2?.66:.9));
      pixelLine(fg,mix(start,end,.4),yy,end,yy,1,col[3],opacity*.85);
    }
    // Distinct ground skid ribbons: not the hit spark.
    const floor=e.ground*H;
    for(let i=0;i<5;i++){
      const y=floor-H*.018*(i+1),end=px-dir*H*.09;
      ribbon(bg,end-dir*len*(.7+i*.06),y,end,y-H*.025,Math.max(1,H*.017),col[1+i%2],opacity*.74);
    }
    if(isCharge){
      const boss=isBoss(e),gain=clamp(p*.7+.18,0,1)*opacity;
      rect(bg,0,0,W,H,'#080b1c',gain*(boss?.45:.21));
      // Broad peripheral pre-charge streaks build towards the upcoming strike.
      edgeRays(bg,tx,ty,W,H,0,col,gain*.8,boss);
      frameCorners(fg,W,H,col,gain*.62,boss);
      if(boss){
        const glow=H*(.13+p*.12);
        poly(bg,[[px-glow,0],[px+glow,0],[px+glow*.45,floor],[px-glow*.45,floor]],col[1],gain*.45);
        for(let i=0;i<5;i++)pixelLine(bg,px+(i-2)*glow*.25,0,px+(i-2)*glow*.18,floor,1,col[2],gain*.85);
      }
    }
  }
  function swingTrail(c,e,D,q,s,x,y) {
    if(e.reduce)return;
    const H=D.H,W=D.W,col=e.colors,dir=e.dir;
    const a=clamp(1-q,0,1)**.85;
    // Separate, highly legible swing layer, lasting after the initial impact core.
    if(e.kind==='kick'){
      const r=H*(.24+q*.12),cx=x-dir*r*.22,cy=y+H*.12;
      const from=dir>0?-2.0:Math.PI+2.0, to=dir>0?.54:Math.PI-.54;
      for(let k=0;k<3;k++){
        const pts=[],inner=[],width=H*(.046-k*.014);
        for(let i=0;i<=24;i++){const u=i/24,ang=mix(from,to,u),rr=r*(1-k*.05),th=width*Math.sin(Math.PI*u);
          pts.push([cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr*.86]);
          inner.push([cx+Math.cos(ang)*(rr-th),cy+Math.sin(ang)*(rr-th)*.86]);}
        poly(c,pts.concat(inner.reverse()),k===0?col[0]:k===1?'#ff9b42':'#fff3b3',a*(k===0?.9:1));
      }
      for(let i=0;i<4;i++){
        const yy=y+H*(.08+i*.025),u=H*(.19+i*.04);
        ribbon(c,x-dir*u,yy,x+dir*H*.03,yy-H*.06,2,col[2],a*.60);
      }
    }else{
      const len=Math.min(W*.36,Math.max(H*.45,Math.abs(x-e.ax*W)*.95));
      for(let i=0;i<7;i++){
        const yy=y+(i-3)*H*.041,L=len*(.62+(i%3)*.15),start=x-dir*(L+q*H*.06),end=x+dir*H*.04;
        ribbon(c,start,yy,end,yy,Math.max(1,H*(i===3?.055:.019)),i===3?col[1]:col[0],a*.85);
        ribbon(c,start+dir*L*.17,yy,end,yy,Math.max(1,H*(i===3?.025:.009)),i%2?col[3]:col[2],a*.94);
      }
    }
  }
  function impactBeat(e,D,elapsed,x,y,s) {
    if(e.reduce||elapsed>=e.hold)return;
    const {W,H}=D,col=e.colors,a=1-elapsed/e.hold*.30;
    // Single brief high-contrast contact accent, not a fullscreen white/strobe flash.
    rect(bg,0,0,W,H,'#101426',a*.14);
    const r=Math.max(H*.12,s*.34);
    jaggedImpact(fg,x,y,r,e.dir,col,a*.95);
    for(let i=0;i<6;i++){const ang=(i+.5)*TAU/6,rr=r*(1.55+i%2*.28);
      ribbon(fg,x+Math.cos(ang)*r*.58,y+Math.sin(ang)*r*.58,x+Math.cos(ang)*rr,y+Math.sin(ang)*rr,Math.max(1,H*.012),col[3],a*.87);}
  }
  function arenaSpecial(e,D,q,x,y,ax,ground) {
    if(e.reduce)return;
    const W=D.W,H=D.H,dir=e.dir,col=scenePalette(e),boss=isBoss(e),m=e.preset.motif;
    // Slow fade: dramatic for the existing attack animation, then dissipates naturally.
    const a=clamp((1-q)/.37,0,1)*(.90-q*.16), t=ease(q), gs=H*.17;
    const center=clamp(x,W*.22,W*.78), yC=clamp(y,H*.23,H*.72);
    rect(bg,0,0,W,H,'#080914',a*(boss?.69:.44));
    // Scene colour tint on back layer; fighters and answer panel are never dimmed.
    rect(bg,0,0,W,H,col[0],a*(boss?.52:.35));
    edgeRays(bg,center,yC,W,H,t,col,a*(boss?.73:.53),boss);
    frameCorners(fg,W,H,col,a*(boss?.92:.66),boss);
    // Role-specific large environmental motifs. Use relative W/H positions instead of hit-radius circles.
    switch(m){
      case 'spiral': {
        for(let k=0;k<2;k++){
          const pts=[];
          for(let i=0;i<=42;i++){
            const u=i/42,px=mix(-W*.08,W*1.08,dir>0?u:1-u),py=H*.50+Math.sin(u*TAU*1.62+q*5+k*Math.PI)*H*(.20+.04*t);
            pts.push([px,py]);
          }
          path(bg,pts,Math.max(3,H*.063),col[0],a*.95);
          path(bg,pts,Math.max(2,H*.035),col[k+1],a);
          path(bg,pts,1,col[3],a*.9);
        }
        for(let i=0;i<8;i++){
          const u=(i+.5)/8,px=mix(0,W,dir>0?u:1-u),py=H*(.12+(i%2)*.69)+Math.sin(q*4+i)*H*.04;
          ribbon(fg,px-dir*W*.09,py,px,py-H*.035,Math.max(1,H*.013),col[i%2+1],a*.86);
        }break;
      }
      case 'stars': {
        for(let i=0;i<16;i++){
          const u=(i+.5)/16,px=W*u+dir*W*.04*t,py=H*((i%2===0?.16:.78)+Math.sin(i*2+q*3)*.10);
          const r=H*(.033+(i%3)*.012);
          ribbon(bg,px-dir*W*.13,py+H*.07,px,py,2,col[1],a*.8);
          star(fg,px,py,r,col[2],col[3],a*(.73+.25*(i%2)));
        }
        for(let k=0;k<4;k++){const px=W*(.12+k*.25),py=H*(.27+(k%2)*.41);jaggedImpact(bg,px,py,H*.065,dir,col,a*.70);}
        break;
      }
      case 'heavy': {
        for(let j=0;j<5;j++){
          const yy=H*(.13+j*.185)+Math.sin(q*3+j)*H*.01;
          ribbon(bg,-W*.06,yy-W*.011,W*1.05,yy+H*.02,Math.max(2,H*.048),col[j%2],a*.68);
          pixelLine(bg,W*.05,yy,W*.95,yy,2,col[2],a*.62);
        }
        for(let k=0;k<3;k++){const g=ground+H*(k-1)*.03;crack(fg,W*(.20+k*.30),g,W*.28,dir,col,a*.85);}
        for(let i=0;i<9;i++)shard(fg,W*(i+.5)/9,H*(.15+(i%2)*.62),H*.045,i*.9+q,col,a*.88);
        break;
      }
      case 'abacus': {
        const l=W*.075,r=W*.925,up=H*.115,dn=H*.83;
        path(bg,[[l,up],[r,up],[r,dn],[l,dn],[l,up]],Math.max(2,H*.033),col[1],a*.94);
        for(let row=0;row<4;row++){
          const yy=up+(dn-up)*(row+.5)/4;pixelLine(bg,l,yy,r,yy,2,col[1],a*.72);
          for(let i=0;i<8;i++){const px=l+(r-l)*(i+.5)/8+dir*Math.sin(q*4+row+i*.40)*W*.035;diamond(bg,px,yy,H*.032,col[1],col[2],a*.87);}
        }
        for(let i=0;i<10;i++){const px=W*((i+.5)/10),py=H*(i%2?.9:.065);diamond(fg,px,py,H*.037,col[2],col[3],a);}
        break;
      }
      case 'circuit': {
        for(let i=0;i<7;i++){
          const yy=H*(.10+i*.12),side=i%2?W:0,sign=i%2?-1:1;
          const x1=side+sign*W*(.11+(i%3)*.05),x2=side+sign*W*(.27+(i%2)*.16),y1=yy+(i%2?1:-1)*H*.075;
          path(bg,[[side,yy],[x1,yy],[x1,y1],[x2,y1]],Math.max(1,H*.014),col[1],a*.86);
          rect(bg,x2-H*.018,y1-H*.018,H*.036,H*.036,col[3],a);
        }
        lightning(fg,W*.02,H*.09,W*.43,H*.24+q*H*.07,H*.085,col,a*.92);
        lightning(fg,W*.98,H*.12,W*.62,H*.30,H*.075,col,a*.92);
        lightning(fg,W*.05,H*.88,W*.38,H*.72,H*.09,col,a*.82);
        lightning(fg,W*.98,H*.82,W*.66,H*.69,-H*.09,col,a*.82);
        break;
      }
      case 'thruster': {
        for(let i=0;i<9;i++){
          const yy=H*(.06+i*.105),x0=dir>0?-W*.12:W*1.12,x1=dir>0?W*(.62+(i%4)*.14):W*(.38-(i%4)*.14);
          ribbon(bg,x0,yy+H*.07,x1,yy,Math.max(2,H*.027),col[i%2+1],a*.76);
          ribbon(bg,mix(x0,x1,.35),yy+H*.043,x1,yy,Math.max(1,H*.011),col[3],a*.64);
        }
        for(let i=0;i<5;i++){const xx=W*(i+.5)/5,yy=H*(i%2?.80:.17);
          path(fg,[[xx-dir*H*.08,yy-H*.05],[xx,yy],[xx-dir*H*.08,yy+H*.05]],3,col[2],a*.94);}
        break;
      }
      case 'diamonds': {
        for(let i=0;i<12;i++){
          const px=W*((i+.5)/12)+Math.sin(i*2+q*2)*W*.027,py=H*(i%2?.79:.15)+Math.cos(i*2+q*3)*H*.07;
          gem(fg,px,py,H*(.032+(i%3)*.016),col,a*.94);
          shard(bg,px,py+H*.08,H*.066,i*.7+q,col,a*.74);
        }
        for(let i=0;i<4;i++)star(bg,W*(.10+i*.26),H*(.30+(i%2)*.26),H*.09,col[2],col[3],a*.85);
        break;
      }
      case 'combo': {
        // Three large successive impacts march around the opponent, with fist-like orange streaks near the frame.
        for(let k=0;k<3;k++){
          const phase=clamp((q-k*.10)/.59,0,1);if(q<k*.10)continue;
          const px=clamp(center+dir*(k-1)*W*.105,W*.18,W*.82),py=yC+(k-1)*H*.15;
          const r=H*(.085+phase*.052);jaggedImpact(fg,px,py,r,dir,col,(1-phase)*a*.95);
          ribbon(bg,px-dir*W*.28,py,px,py,Math.max(3,H*.044),col[1],(1-phase)*a*.92);
        }
        for(let i=0;i<6;i++){const yy=H*(i%2?.87:.13)+(i%3)*H*.025,xx=W*(.10+i*.16);
          ribbon(fg,xx-dir*W*.15,yy,xx,yy-H*.035,Math.max(1,H*.018),col[2],a*.86);}
        break;
      }
      case 'quake': {
        const floor=clamp(ground,H*.64,H*.94);
        // A continuous full-arena fault line and rising columns of chunky earth & dust.
        const pts=[];for(let i=0;i<=14;i++)pts.push([W*i/14,floor+Math.sin(i*2.7)*H*.032+Math.cos(i*4)*H*.015]);
        path(fg,pts,Math.max(2,H*.033),col[0],a);path(fg,pts,2,col[2],a);
        for(let i=0;i<10;i++){
          const px=W*(i+.5)/10,ht=H*(.14+(i%3)*.058)*(1-.48*t),yy=floor-ht;
          poly(bg,[[px-H*.10,floor],[px-H*.06,yy+ht*.32],[px-H*.034,yy],[px+H*.044,yy-ht*.17],[px+H*.09,floor]],col[1],a*.62);
          cloud(bg,px,floor-ht*.48,H*.08,col,a*.65);
          const ry=H*(.70-.38*Math.sin(Math.PI*clamp(q+.10,0,1)))*(i%2?.81:1);
          shard(fg,px,ry,H*(.028+(i%3)*.011),i*1.3+q,col,a*.91);
        }break;
      }
      case 'paper': {
        for(let i=0;i<18;i++){
          const u=(i+.5)/18,px=W*u+dir*W*.055*Math.sin(q*4+i),py=H*(i%2?.79:.14)+Math.sin(i*1.7+q*4)*H*.09;
          paperTile(fg,px,py,H*(.049+i%3*.008),H*(.067+i%3*.011),q*3+i*.8,col,a*.95);
          if(i%2===0)ribbon(bg,px-dir*W*.11,py+H*.05,px,py,2,col[2],a*.7);
        }
        break;
      }
      case 'divine': {
        // Golden celestial scenery: broad heavenly beams, cloud banks and ingots raining around BOTH fighters.
        for(let i=0;i<9;i++){
          const px=W*(i+.5)/9,top=H*.015,bottom=H*(.79+.08*Math.sin(i)),w=H*(.025+(i%3)*.014);
          poly(bg,[[px-w*.28,top],[px+w*.28,top],[px+w*1.5,bottom],[px-w*1.5,bottom]],col[1],a*.50);
          poly(bg,[[px-w*.09,top],[px+w*.09,top],[px+w*.56,bottom],[px-w*.56,bottom]],col[2],a*.83);
          pixelLine(bg,px,top,px,bottom,1,col[3],a*.90);
        }
        for(let i=0;i<6;i++){
          const px=W*(i+.5)/6,py=H*(.11+(i%2)*.061)+Math.sin(q*3+i)*H*.018;
          cloud(bg,px,py,H*.086,col,a*.97);cloud(bg,px+W*.028,H*.83+(i%2)*H*.04,H*.073,col,a*.83);
        }
        for(let i=0;i<16;i++){
          const px=W*(i+.5)/16+Math.sin(i*2+q*3)*H*.06,py=H*((i%2?.65:.10)+((q*.35+i%3*.065)% .38));
          ingot(fg,px,py,H*(.037+(i%3)*.007),col,a*.94);
          if(i%2===0)star(fg,px+H*.025,py-H*.085,H*.021,col[2],col[3],a*.84);
        }
        star(bg,clamp(ax,W*.14,W*.86),H*.19,H*.15,col[1],col[3],a*.72);
        break;
      }
      case 'rupture': {
        // Platinum dimensional shatter. Jagged diagonal cracks reach every edge of arena.
        for(let i=0;i<8;i++){
          const px=i%2?W*.99:W*.01,py=H*(.07+Math.floor(i/2)*.27),tx=clamp(center+(i%2?1:-1)*W*.045,0,W),ty=H*(.36+(i%3)*.13);
          const pts=[[px,py],[mix(px,tx,.25),mix(py,ty,.24)+H*(i%2?.09:-.07)],[mix(px,tx,.53),mix(py,ty,.55)-H*(i%2?.075:-.06)],[tx,ty]];
          path(bg,pts,Math.max(3,H*.044),col[0],a*.98);path(bg,pts,Math.max(2,H*.022),col[1],a*.94);path(bg,pts,Math.max(1,H*.009),col[2],a*.90);
          const k=pts[1];path(bg,[k,[k[0]+dir*W*.07,k[1]+H*.13],[k[0]+dir*W*.12,k[1]+H*.18]],2,col[2],a*.79);
        }
        for(let i=0;i<15;i++){
          const px=W*(i+.5)/15+Math.sin(i*2+q)*W*.018,py=H*(i%2?.81:.13)+Math.cos(i+q*3)*H*.08;
          shard(fg,px,py,H*(.065+(i%3)*.022),i*.8+q*.9,col,a*.97);
        }
        // Huge angular energy strike behind the target, distinct from the celestial pillars.
        const sx=dir>0?Math.max(0,center-W*.53):Math.min(W,center+W*.53);
        ribbon(bg,sx,yC-H*.09,center+dir*W*.22,yC+H*.04,H*.12,col[1],a*.70);
        ribbon(bg,sx,yC-H*.09,center+dir*W*.22,yC+H*.04,H*.061,col[2],a*.88);
        ribbon(bg,sx,yC-H*.09,center+dir*W*.22,yC+H*.04,H*.026,col[3],a*.90);
        break;
      }
      default: edgeRays(fg,center,yC,W,H,t,col,a*.76,false);
    }
  }
  function cinematicAftermath(e,D,q,x,y,ground,s) {
    const W=D.W,H=D.H,col=scenePalette(e),boss=isBoss(e),a=clamp((1-q)/.33,0,1)*(.91-q*.26);
    if(e.reduce){ring(fg,x,ground,s*(.42+q*.9),s*.24,2,col[2],a,Math.PI,TAU,18);return;}
    rect(bg,0,0,W,H,'#070713',a*(boss?.63:.48));
    rect(bg,0,0,W,H,col[0],a*.34);
    // Strong cinematic vignette made of opaque-edged graphic panels, no full-screen flashing.
    const t=H*(.09+.02*q);
    poly(bg,[[0,0],[W,0],[W,H*.037],[W*.78,t],[W*.22,t],[0,H*.037]],'#090a15',a*.94);
    poly(bg,[[0,H],[W,H],[W,H-t*.42],[W*.74,H-t],[W*.26,H-t],[0,H-t*.42]],'#090a15',a*.95);
    edgeRays(fg,W*.50,H*.48,W,H,q,col,a*(boss?.96:.84),boss);
    frameCorners(fg,W,H,col,a,boss);
    // A ground-travelling pressure front and environmental debris during the existing down animation.
    const floor=clamp(ground,H*.62,H*.95),len=W*(.18+.9*ease(q));
    ribbon(fg,x-len*.65,floor,x+len*.65,floor,H*.029,col[1],a*.80);
    pixelLine(fg,x-len*.58,floor-H*.015,x+len*.58,floor-H*.015,2,col[3],a*.87);
    for(let i=0;i<(boss?14:9);i++){
      const u=(i+.5)/(boss?14:9),px=W*u,py=floor-H*(.10+(i%4)*.065)*Math.sin(Math.PI*(.12+q*.76));
      if(e.preset.motif==='divine')ingot(fg,px,py,H*.041,col,a*.70);
      else if(e.preset.motif==='rupture')shard(fg,px,py,H*.061,i*.7+q,col,a*.84);
      else shard(fg,px,py,H*.035,i*1.2+q,col,a*.72);
    }
  }
  function eventFrame(e,ms,D) {
    const elapsed=ms-e.start;if(elapsed<0)return true;
    if(elapsed>=e.life)return false;
    const x=e.x*D.W,y=e.y*D.H,ax=e.ax*D.W,ay=e.ay*D.H,ground=e.ground*D.H;
    const s=clamp(e.size*D.H,12,Math.min(92,D.W*.30,D.H*.64));
    const q=clamp((elapsed-(e.reduce?0:e.hold))/(e.life-(e.reduce?0:e.hold)),0,1);
    if(e.kind==='dash'||e.kind==='charge'){
      arenaMotion(e,D,elapsed,q,s);return true;
    }
    if(e.kind==='ko'){
      cinematicAftermath(e,D,q,x,y,ground,s);return true;
    }
    if(e.kind==='special'){
      arenaSpecial(e,D,q,x,y,ax,ground);
      special(fg,bg,e,x,y,ax,ay,ground,s,q,D.W,D.H);
      burst(fg,x,y,s*.96,clamp(q*2,0,1),e.colors,e.dir,'special',e.reduce);
    }else{
      swingTrail(fg,e,D,q,s,x,y);
      // Let the motion trail continue after the 1st local burst.
      burst(fg,x,y,s,clamp(q*1.52,0,1),e.colors,e.dir,e.kind,e.reduce);
    }
    impactBeat(e,D,elapsed,x,y,s);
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
    if(!enabled||document.hidden||!opts||!['dash','charge','punch','kick','special','ko'].includes(opts.kind))return false;
    try {
      if(opts.paused?.())return false;
      if(!attach(stage))return false;
      const D=dimensions();if(!D)return false;
      const p=['charge','special','ko'].includes(opts.kind)?preset(opts.character):basic;
      const hit=opts.hit, attacker=opts.attacker||hit;
      if(!hit||![hit.x,hit.y,hit.h,attacker.x,attacker.y].every(Number.isFinite))return false;
      const rm=reduced(), dir=opts.dir===-1?-1:1;
      // Preserve relative placement on resize, and mirror all directional effects on the right.
      const x=clamp(hit.x/D.w,-.10,1.10),y=clamp(hit.y/D.h,.035,.97);
      const size=clamp(hit.h/D.h,.15,.86)*(opts.kind==='special'?.61*p.force:opts.kind==='ko'?.46:opts.kind==='kick'?.46:.40);
      const travel=clamp(Number(opts.duration)||170,100,450);
      const life=rm?(opts.kind==='ko'?320:opts.kind==='special'?500:opts.kind==='dash'||opts.kind==='charge'?travel:240)
        :opts.kind==='dash'?travel+135:opts.kind==='charge'?travel+80:opts.kind==='special'?clamp(Number(opts.duration)||1300,650,opts.cinematic?3400:1850):opts.kind==='ko'?clamp(Number(opts.duration)||800,400,opts.cinematic?2000:1250):opts.kind==='kick'?565:450;
      const rng=rand((++counter)*173+idOf(opts.character).length*101+(dir===1?1:2));
      const count=rm?0:opts.kind==='special'?32:opts.kind==='kick'?17:opts.kind==='punch'?13:0;
      const fxParticles=Array.from({length:count},()=>{
        const a=rng()*TAU, speed=.38+rng()*1.2;return {vx:Math.cos(a)*speed+.29,vy:Math.sin(a)*speed-.12,gravity:rng()*.28,delay:rng()*.09,life:.48+rng()*.40,size:.40+rng()*.85,color:1+Math.floor(rng()*3)};
      });
      const e={kind:opts.kind,preset:p,colors:p.palette,dir,x,y,ax:clamp(attacker.x/D.w,-.1,1.1),ay:clamp(attacker.y/D.h,0,1),
        ground:clamp((Number.isFinite(hit.ground)?hit.ground:hit.y+hit.h*.62)/D.h,.12,.98),size,start:window.performance.now(),life,travel,hold:opts.kind==='special'?108:opts.kind==='kick'?80:opts.kind==='punch'?66:0,particles:fxParticles,reduce:rm};
      // Switch phases of the same KO; no competing dimming layers stacked at once.
      if(opts.kind==='special')events=events.filter(v=>v.kind!=='charge'||v.dir!==dir);
      if(opts.kind==='ko')events=events.filter(v=>!['charge','special'].includes(v.kind)||v.dir!==dir);
      if(events.length>=MAX_EVENTS){events.shift();dropped++;}
      events.push(e);pausedCheck=typeof opts.paused==='function'?opts.paused:null;
      if(opts.kind==='ko')host.classList.add('mb-vfx-ko');
      counts[e.kind]++;last={kind:e.kind,role:idOf(opts.character),motif:p.motif,dir,life};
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
    status(){return {version:VERSION,enabled,presets:Object.keys(window.MoneyBattleVFXPresets||{}).length,active:events.length,rendered,dropped,last,fault,counts:{...counts},reducedMotion:reduced()};}
  });
  window.MoneyBattleVFX=api;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  window.addEventListener('pagehide',detach);
})();
