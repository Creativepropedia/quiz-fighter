// Money Battle 5.1.2-mobile — visual-only painted sprite + pre-rendered PixelFX compositor.
// No changes to game clock, HP, questions, animation playback, audio or transport.
(() => {
 'use strict';
 if(typeof window==='undefined'||typeof document==='undefined')return;
 const fallback=window.MoneyBattleVFX;
 if(fallback?.version==='8.3.1')return;
 const M=window.MoneyBattleVFXAssets;if(!M||!M.assets||!M.roles)return;
 const VERSION='8.4.1', ASSET_VERSION='5.1', MAX_EVENTS=8, MAX_PIXELS=610000, MAX_CACHE=10000000, MAX_LOAD=3;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>1-(1-clamp(t,0,1))**2;
 const aliases={'abacus-master':'budget-queen','budget-bear':'greedy-bear'};
 function idOf(c){let id=String(c?.id??c??'').trim().toLowerCase().replace(/[ ._]+/g,'-');return aliases[id]||id}
 const motion=()=>{try{return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}catch{return false}};
 // Mobile-only safe composition. Fit a complete source frame, preserving
 // aspect ratio, mirror orientation, original atlas/frame and contact timing.
 const mobileQuery=window.matchMedia?.('(max-width: 820px), (max-height: 520px)');
 const mobile=()=>!!mobileQuery?.matches;
 function safeFrame(W,H,x,y,w,h,ox,oy,dir,angle){
  const px=Math.min(12,W*.035),py=Math.min(8,H*.035),cs=Math.cos(angle),sn=Math.sin(angle);
  // Exact rotated bounds, without allocating four corner arrays per layer.
  const x0=-w*ox,x1=w*(1-ox),y0=-h*oy,y1=h*(1-oy);
  const ax=dir*cs,bx=-dir*sn,ay=sn,by=cs;
  const minX=Math.min(ax*x0,ax*x1)+Math.min(bx*y0,bx*y1),maxX=Math.max(ax*x0,ax*x1)+Math.max(bx*y0,bx*y1);
  const minY=Math.min(ay*x0,ay*x1)+Math.min(by*y0,by*y1),maxY=Math.max(ay*x0,ay*x1)+Math.max(by*y0,by*y1);
  const k=Math.min(1,(W-2*px)/Math.max(1,maxX-minX),(H-2*py)/Math.max(1,maxY-minY));
  return {w:w*k,h:h*k,x:clamp(x,px-minX*k,W-px-maxX*k),y:clamp(y,py-minY*k,H-py-maxY*k)};
 }
 const records=new Map(), queue=[],roleLoads=new Map();
 let loading=0,stamp=0,enabled=true,uiEnabled=true,normalEnabled=true,evicted=0,cancelled=0,peakPixels=0;
 const common=Object.keys(M.assets).filter(k=>k.startsWith('common/')),commonSet=new Set(common);
 const pixels=Object.fromEntries(Object.entries(M.assets).map(([k,a])=>[k,a.w*a.h*a.cols*Math.ceil(a.n/a.cols)]));
 const roleForKey=k=>k.startsWith('characters/')?k.split('/')[1]:'';
 const assetPixels=key=>pixels[key]||0;
 function residentPixels(){let total=0;for(const [k,v] of records)if(v.state==='ready')total+=assetPixels(k);return total}
 function protectedKeys(){
  const ids=new Set([...selected,...events.map(e=>e.role),...roleLoads.keys()]);
  return new Set([...common,...[...ids].flatMap(roleKeys)]);
 }
 function cacheBudget(protectedSet=protectedKeys()){return Math.max(MAX_CACHE,[...protectedSet].reduce((n,k)=>n+assetPixels(k),0))}
 function prune(){
  const protectedSet=protectedKeys(),budget=cacheBudget(protectedSet);
  let total=residentPixels();peakPixels=Math.max(peakPixels,total);
  if(total<=budget)return;
  const candidates=[...records].filter(([k,r])=>r.state==='ready'&&!protectedSet.has(k)).sort((a,b)=>a[1].touch-b[1].touch);
  for(const [k,r] of candidates){if(total<=budget)break;total-=assetPixels(k);records.delete(k);r.img=null;evicted++}
 }
 function request(key,urgent=false,speculative=false){
  if(!M.assets[key])return Promise.resolve(false);
  const priority=urgent?3:commonSet.has(key)?2:1;
  if(records.has(key)){
   const r=records.get(key);r.touch=++stamp;r.priority=Math.max(r.priority,priority);
   if(!speculative)r.speculative=false;
   if(r.state==='queued')queue.sort((a,b)=>records.get(b).priority-records.get(a).priority);
   return r.promise;
  }
  let done;const r={state:'queued',img:null,touch:++stamp,priority,speculative,promise:new Promise(resolve=>done=resolve),done};
  records.set(key,r);queue.push(key);queue.sort((a,b)=>records.get(b).priority-records.get(a).priority);pump();return r.promise;
 }
 function cancelStale(){
  for(let i=queue.length-1;i>=0;i--){
   const k=queue[i],r=records.get(k);
   if(r?.speculative&&!selected.has(roleForKey(k))&&!roleLoads.has(roleForKey(k))){
    queue.splice(i,1);records.delete(k);r.done(false);cancelled++;
   }
  }
 }
 function pump(){
  while(loading<MAX_LOAD&&queue.length){
   const key=queue.shift(),r=records.get(key),a=M.assets[key];if(!r||r.state!=='queued')continue;
   r.state='loading';loading++;
   try{
    const img=new window.Image();r.img=img;img.decoding='async';
    const finish=ok=>{if(r.state!=='loading')return;r.state=ok?'ready':'missing';if(!ok)r.img=null;r.touch=++stamp;loading--;r.done(ok);prune();pump()};
    img.onload=()=>{
     const ok=img.naturalWidth===a.w*a.cols&&img.naturalHeight===a.h*Math.ceil(a.n/a.cols);
     if(!ok){finish(false);return}
     // Decode before first contact where supported, with the original loaded-image fallback.
     if(typeof img.decode==='function')img.decode().then(()=>finish(true),()=>finish(true));else finish(true);
    };
    img.onerror=()=>finish(false);
    img.src=new URL('effects/v5/'+a.file+'?v='+ASSET_VERSION,document.baseURI).href;
   }catch(_){r.state='missing';r.img=null;loading--;r.done(false);pump()}
  }
 }
 const ready=k=>records.get(k)?.state==='ready';
 function get(k){const r=records.get(k);if(r?.state==='ready'){r.touch=++stamp;return r.img}return null}
 const roleKey=(role,part)=>'characters/'+role+'/'+part;
 const normalKey=(role,kind)=>roleKey(role,kind+'-art');
 const sharedNormal=kind=>'common/'+kind+'-art';
 function roleKeys(role){
  // All layers referenced by renderEvent. 'slam' was never drawn by the V5.1 renderer;
  // keep that original asset in the repository, but do not decode it on every match.
  return Object.keys(M.assets).filter(k=>k.startsWith('characters/'+role+'/')&&k!==roleKey('mr-million','slam'));
 }
 function preload(role){
  const id=idOf(role);if(roleLoads.has(id))return roleLoads.get(id);
  // Keep the entire selected/preloading role together, including boss support layers.
  // Unselected ordinary atlases can be evicted by the same LRU when memory is tight.
  const p=Promise.resolve().then(()=>Promise.all(roleKeys(id).map(k=>request(k,true)))).finally(()=>{roleLoads.delete(id);prune()});
  roleLoads.set(id,p);return p;
 }
 // Primary art, common sounds-free particles and transitions preload asynchronously. Role support is on demand.
 let selected=new Set(),events=[],host=null,back=null,front=null,bg=null,fg=null,raf=0,lastPaint=-Infinity,rendered=0,fault=null,dropped=0,fallbackCount=0,last=null;
 let transitionCanvas=null,transitionCtx=null,transitionRAF=0,screen=null,won=false,observer=null;
 let layoutObserver=null,geometry=null,geometryDirty=true,selectionKey='',warmTimer=0,geometryReads=0;
 const counts={dash:0,charge:0,punch:0,kick:0,special:0,ko:0,coin:0,reward:0,transition:0};
 const normalCounts={characterSpecific:0,sharedFallback:0};
 function canvas(cls,z){let c=document.createElement('canvas');c.className=cls;c.setAttribute('aria-hidden','true');c.tabIndex=-1;
  Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%',margin:'0',padding:'0',border:'0',pointerEvents:'none',zIndex:String(z),imageRendering:'auto'});return c}
 function clearPixels(){bg?.clearRect(0,0,back.width,back.height);fg?.clearRect(0,0,front.width,front.height)}
 function clear(){
  if(raf)window.cancelAnimationFrame?.(raf);raf=0;events=[];lastPaint=-Infinity;
  try{clearPixels();host?.classList.remove('mb-vfx-ko');fallback?.clear?.()}catch(_){}
 }
 function detach(){
  clear();try{host?.classList.remove('mb-vfx-v5');back?.remove();front?.remove()}catch(_){}
  layoutObserver?.disconnect();layoutObserver=null;geometry=null;geometryDirty=true;host=back=front=bg=fg=null;
 }
 function attach(stage){
  if(!stage?.isConnected)return false;
  if(stage===host&&back?.isConnected&&front?.isConnected)return true;
  detach();host=stage;
  try{back=canvas('mb-v5-layer mb-v5-back',1);front=canvas('mb-v5-layer mb-v5-front',3);
   bg=back.getContext('2d',{alpha:true});fg=front.getContext('2d',{alpha:true});if(!bg||!fg){detach();return false}
   host.classList.add('mb-vfx-v5');const world=host.querySelector(':scope > .mb-camera-world')||host;world.appendChild(back);world.appendChild(front);
   if(typeof ResizeObserver==='function'){layoutObserver=new ResizeObserver(()=>{geometryDirty=true});layoutObserver.observe(host)}
   return true;
  }catch(e){fault=String(e);detach();return false}
 }
 function dims(force=false){
  if(!force&&!geometryDirty&&geometry&&geometry.dpr===window.devicePixelRatio)return geometry;
  geometryReads++;const r=host?.getBoundingClientRect();if(!r||r.width<=0||r.height<=0)return null;
  const q=Math.min(1.25,Number(window.devicePixelRatio)||1,Math.sqrt(MAX_PIXELS/(r.width*r.height)));
  const W=Math.max(1,Math.floor(r.width*q)),H=Math.max(1,Math.floor(r.height*q));
  if(back.width!==W||back.height!==H){back.width=front.width=W;back.height=front.height=H}
  geometryDirty=false;geometry={W,H,w:r.width,h:r.height,dpr:window.devicePixelRatio};return geometry;
 }
 function draw(c,key,progress,x,y,w,h,alpha=1,dir=1,angle=0,painted=false){
  const a=M.assets[key],img=get(key);if(!img||progress<0||progress>=1||alpha<=0||w<=0||h<=0)return false;
  let i;
  if(painted){i=progress<.14?0:progress<.30?1:progress<.57?2:progress<.82?3:4; if(i===4)alpha*=1-clamp((progress-.82)/.18,0,1)}
  else i=Math.min(a.n-1,Math.floor(progress*a.n));
  const sw=a.w,sh=a.h,ox=painted?sw/2:a.origin[0],oy=painted?sh/2:a.origin[1];
  if(mobile()&&(c===bg||c===fg)){
   const W=c===bg?back.width:front.width,H=c===bg?back.height:front.height;
   ({x,y,w,h}=safeFrame(W,H,x,y,w,h,ox/sw,oy/sh,dir,angle));
  }
  c.save();c.globalAlpha=clamp(alpha,0,1);c.translate(x,y);c.scale(dir,1);if(angle)c.rotate(angle);c.imageSmoothingEnabled=painted;
  c.drawImage(img,(i%a.cols)*sw,Math.floor(i/a.cols)*sh,sw,sh,-w*ox/sw,-h*oy/sh,w,h);
  c.restore();return true;
 }
 function art(c,role,p,x,y,h,ratio=1,a=1,dir=1,angle=0){return draw(c,roleKey(role,'art'),p,x,y,h*ratio,h,a,dir,angle,true)}
 function sub(c,key,p,x,y,scale,alpha=1,dir=1){const d=M.assets[key];if(!d)return false;return draw(c,key,p,x,y,d.w*scale,d.h*scale,alpha,dir)}
 function glow(c,x,y,r,col,a){
  if(a<=0||r<1)return;c.save();c.globalAlpha=clamp(a,0,1);
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 // Short, bounded pixel streaks. Distinct role palette; no new textures or RAF.
 function cinematicRays(c, x,y,W,H,p,r,release,dir){
  const boss=!!r?.boss, col=r?.glow||'#ffdc68', size=Math.min(W,H);
  const n=boss?12:8, fade=release?Math.max(0,1-p):Math.sin(Math.PI*p);
  if(fade<=0)return;
  const divine=r?.style==='divine', rupture=r?.style==='rupture';
  c.save();c.globalAlpha=fade*(boss?.85:.66);
  for(let j=0;j<n;j++){
   const a=j*Math.PI*2/n+(divine?.15:rupture?.4:0);
   const radius=size*(release?(.07+p*.48):(.35-p*.30));
   const xx=x+Math.cos(a)*radius, yy=y+Math.sin(a)*radius*.74;
   const len=Math.max(2,Math.round(size*(boss?.065:.045)*(release?1-p:.7+p*.3)));
   const unit=Math.max(1,Math.round(size/160));
   c.fillStyle=j%3===0?'#fff8df':col;
   for(let k=0;k<4;k++){
    const d=len*k/4; c.fillRect(Math.round((xx+Math.cos(a)*d)/unit)*unit,Math.round((yy+Math.sin(a)*d)/unit)*unit,unit*(boss?3:2),unit*2);
   }
  }
  if(release&&boss){
   // Gold blessing: vertical light pillars; platinum rupture: directional fracture.
   c.fillStyle=col;c.globalAlpha=fade*.26;
   if(divine){for(let j=0;j<3;j++){const xx=Math.round(x+(j-1)*size*.26);c.fillRect(xx,0,Math.max(2,Math.round(size*.018)),H);}}
   else if(rupture){for(let j=0;j<3;j++){const yy=y+(j-1)*size*.18;c.fillRect(Math.round(x-dir*size*.17),Math.round(yy),dir*size*.35,Math.max(2,Math.round(size*.016)));}}
  }
  c.restore();
 }
 function renderEvent(e,ms,D){
  const elapsed=ms-e.start;if(elapsed<0)return true;if(elapsed>=e.life)return false;
  const p=elapsed/e.life,W=D.W,H=D.H,x=e.x*W,y=e.y*H,ax=e.ax*W,ay=e.ay*H,g=e.g*H,dir=e.dir;
  const role=e.role,r=M.roles[role],b=!!r?.boss,rm=e.rm,sc=clamp(H/220,.28,3.5);
  if(e.kind==='charge'&&e.cinematic){
   if(!rm){
    bg.save();bg.fillStyle=r?.dark||'#18142b';bg.globalAlpha=(b?.24:.15)*Math.sin(Math.PI*p);bg.fillRect(0,0,W,H);bg.restore();
    glow(bg,ax,ay,Math.min(W,H)*.46,r?.glow||'#ffdc68',.34*Math.sin(Math.PI*p));
    cinematicRays(fg,ax,ay,W,H,p,r,false,dir);
   }
   return true;
  }
  if(e.kind==='dash'||e.kind==='charge'){
   const k=e.kind==='charge'?'common/reward':'common/dust';
   sub(bg,k,p,ax+(x-ax)*ease(p)*.5,g,sc*.86,rm?.45:.75,dir);
   // Same visual token as correct answer; no score/currency balance is changed.
   if(!rm&&e.kind==='dash')sub(fg,'common/coin',p,ax,Math.max(H*.2,g-H*.18),sc*.65,.7,dir);
   return true;
  }
  if(e.kind==='reward'){sub(fg,'common/coin',p,x,g,sc*1.17,.95,dir);sub(bg,'common/reward',p,x,g,sc*1.30,.8,dir);return true}
  if(e.kind==='ko'){
   sub(bg,'common/dust',p,x,g,sc*(b?1.55:1.18),.8,dir);
   sub(fg,'common/critical',p,x,g-H*.12,sc*(b?1.05:.75),.55,dir);
   return true;
  }
  if(e.kind==='punch'||e.kind==='kick'){
   const kick=e.kind==='kick',n=r?.normal?.[e.kind],k=e.primary;
   if(k===normalKey(role,e.kind)&&n&&ready(k)){
    // The hit anchor and lifetime come from the unchanged combat bridge.
    // Contact-local illustration, smaller than the character's arena-wide special.
    const h=Math.min(H*n.size,W*.53/n.ratio),w=h*n.ratio;
    const X=clamp(x+dir*H*n.x,w*.25,W-w*.25),Y=n.ground?clamp(g-h*.36,h*.22,H-h*.22):clamp(y+H*n.y,h*.22,H-h*.22);
    // Peak arrives within the first 13% of the original visual lifetime.
    const q=p<.13?p/.13*.30:.30+(p-.13)/.87*.70;
    if(!rm)glow(bg,X,Y,h*.37,n.glow,.22*Math.sin(Math.PI*p));
    draw(fg,k,q,X,Y,w,h,rm?.85:1,dir,0,true);
    const contact=roleKey(role,'normal-contact');
    const hitKey=ready(contact)?contact:'common/hit';
    sub(fg,hitKey,p*1.35,x,e.exactContact?y:y+sc*19,sc*n.spark,rm?.36:.60,dir);
    if(n.dust&&!rm)sub(bg,'common/dust',p,x-dir*H*.035,g,sc*.62,.44,dir);
   }else{
    // V5.0 shared artwork is retained exactly as the immediate local fallback.
    const h=Math.min(H*(kick?.71:.55),W*(kick?.60:.46));
    draw(fg,sharedNormal(e.kind),p,clamp(x+dir*H*.035,h*.31,W-h*.31),y-(kick?H*.025:0),h*(kick?1.05:1),h,rm?.82:1,dir,0,true);
    sub(fg,'common/hit',clamp(p*1.14,0,1),x,e.exactContact?y:y+sc*24,sc*.92,.64,dir);
    if(kick&&!rm)sub(bg,'common/slash',p,x-dir*H*.13,g,sc*.91,.40,dir);
   }
   return true;
  }
  if(e.kind==='special'&&r){
   const secondary=roleKey(role,'secondary'),s=(b?1.38:1.1)*sc;
   // Full-colour paint remains the focal layer; the secondary particles are deliberately quieter.
   const h=Math.min(H*(b?.96:r.scale||.83),W*.82/(r.ratio||1.15)),w=h*(r.ratio||1.15);
   const X=clamp(x+dir*H*.07,w*.28,W-w*.28),Y=r.ground?g-h*.35:clamp(y-H*.035,h*.37,H-h*.35);
   if(!rm){
    bg.save();bg.fillStyle=r.dark;bg.globalAlpha=(b?.25:.12)*Math.sin(Math.PI*p);bg.fillRect(0,0,W,H);bg.restore();
    glow(bg,X,Y,Math.min(W*.55,H*.8),r.glow,.45*Math.sin(Math.PI*p));
    // Keep the original environment particles; only the single full-size main illustration is drawn below.
    switch(r.style){
     case 'fist': sub(bg,secondary,p,ax-dir*H*.06,g,sc*1.21,.60,dir);break;
     case 'stars':sub(bg,secondary,p,W*.48,g,s, .73,dir);break;
     case 'pressure':sub(bg,secondary,p,X,g,sc*1.35,.67,dir);break;
     case 'jade':sub(bg,secondary,p,X,g,s,.70,dir);break;
     case 'cyber':sub(bg,secondary,p,X,g,s,.70,dir);break;
     case 'thrust':sub(bg,secondary,p,ax-dir*H*.08,y,sc*1.24,.65,dir);break;
     case 'gem':sub(bg,secondary,p,X,g,s,.76,dir);for(let j=0;j<4;j++){let xx=W*(.12+j*.255),yy=H*(.18+(j%2)*.24);sub(bg,roleKey(role,'gem'),(p+j*.19)%1,xx,yy+H*.15,sc*.7,.68*Math.sin(Math.PI*p),dir)}break;
     case 'combo':for(let j=0;j<3;j++){sub(fg,secondary,p*1.8-j*.20,x+dir*(j-1)*H*.09,y+(j%2)*H*.12+sc*12,sc*.92,.54,dir)}break;
     case 'quake':sub(bg,secondary,p,X,g,sc*1.65,.77,dir);sub(bg,'common/dust',p,W*.19,g,sc*1.25,.65,dir);sub(bg,'common/dust',p-.12,W*.81,g,sc*1.1,.57,dir);break;
     case 'paper':sub(bg,secondary,p,W*.50,g,s*1.32,.76,dir);break;
     case 'divine':sub(bg,secondary,p,X,g,s*1.30,.74,dir);sub(bg,secondary,p-.08,W*.20,g,sc*1.1,.39,dir);sub(bg,secondary,p-.12,W*.86,g,sc*1.1,.39,dir);sub(bg,roleKey(role,'star'),p,W*.54,g,sc*1.7,.59,dir);sub(fg,roleKey(role,'smite'),p+.08,X,g,sc*1.5,.38,dir);break;
     case 'rupture':sub(bg,secondary,p,X,g,sc*1.40,.77,dir);sub(fg,roleKey(role,'crit'),p,X+dir*H*.10,g-H*.08,sc*1.1,.49,dir);break;
    }
   }
   // Main sprite behind the existing attacker AND victim, matching the approved pilot.
   art(bg,role,p,X,Y,h,r.ratio||1.1,rm?.85:1,dir);
   if(!rm){
    sub(fg,'common/critical',p*1.9,x,e.exactContact?y:y+sc*20,sc*(b?.93:.70),.44,dir);
    if(e.cinematic&&elapsed<260)cinematicRays(fg,x,y,W,H,elapsed/260,r,true,dir);
   }
   return true;
  }
  return false;
 }
 function frame(now){
  raf=0;
  try{
   if(!enabled||document.hidden||!host?.isConnected){clear();return}
   events=events.filter(e=>{try{return !e.paused?.()&&now-e.start<e.life}catch{return false}});
   if(!events.length){clearPixels();host.classList.remove('mb-vfx-ko');return}
   if(now-lastPaint<28){raf=window.requestAnimationFrame(frame);return}
   lastPaint=now;const D=dims();if(!D){clear();return}
   clearPixels();events=events.filter(e=>renderEvent(e,now,D));rendered++;
   if(events.length)raf=window.requestAnimationFrame(frame);else{clearPixels();host.classList.remove('mb-vfx-ko')}
  }catch(e){fault=String(e);detach()}
 }
 function useFallback(stage,o){try{fallbackCount++;return !!fallback?.emit?.(stage,o)}catch{return false}}
 function emit(stage,o){
  if(!enabled||document.hidden||!o||!['dash','charge','punch','kick','special','ko','reward'].includes(o.kind))return false;
  try{
   if(o.paused?.())return false;
   const role=idOf(o.character),kind=o.kind,r=M.roles[role],rm=motion();
   if(kind==='special'){preload(role)} 
   const isNormal=kind==='punch'||kind==='kick',unique=isNormal?normalKey(role,kind):null;
   // A not-yet-loaded or missing character atlas falls back to the original V5.0 shared visual.
   // Never defer an impact, request audio, send packets, or mutate battle state.
   if(isNormal&&normalEnabled&&r?.normal?.[kind]&&M.assets[unique]){request(unique,true);request(roleKey(role,'normal-contact'),true)}
   const primary=kind==='special'?roleKey(role,'art'):isNormal?(normalEnabled&&r?.normal?.[kind]&&ready(unique)?unique:sharedNormal(kind)):kind==='charge'?'common/reward':kind==='reward'?'common/coin':'common/dust';
   request(primary,true);
   // Never wait on a network operation at an actual hit. Fall back to V4.1 or original spark.
   if((!ready(primary)&&!(kind==='charge'&&o.cinematic))||kind==='special'&&!r){return useFallback(stage,o)}
   if(!attach(stage))return useFallback(stage,o);
   const D=dims(true),hit=o.hit,attack=o.attacker||hit;if(!D||!hit||![hit.x,hit.y,hit.h,attack.x,attack.y].every(Number.isFinite))return false;
   const dir=o.dir===-1?-1:1,travel=clamp(Number(o.duration)||170,100,450);
   const life=kind==='dash'?(rm?travel:travel+480):kind==='charge'?(o.cinematic?clamp(Number(o.duration)||170,100,1200):(rm?travel:travel+150)):kind==='special'?(rm?650:clamp(Number(o.duration)||1300,650,o.cinematic?3400:1850)):kind==='ko'?(rm?300:clamp(Number(o.duration)||800,400,o.cinematic?2000:1250)):kind==='reward'?940:kind==='kick'?(rm?220:565):(rm?200:450);
   const e={kind,role,primary,dir,rm,life,cinematic:!!o.cinematic,exactContact:hit.exactContact===true,start:window.performance.now(),x:clamp(hit.x/D.w,-.08,1.08),y:clamp(hit.y/D.h,.04,.95),ax:clamp(attack.x/D.w,-.08,1.08),ay:clamp(attack.y/D.h,0,1),g:clamp((Number.isFinite(hit.ground)?hit.ground:hit.y+hit.h*.62)/D.h,.20,.99),paused:o.paused};
   if(kind==='special')events=events.filter(e=>e.dir!==dir||e.kind!=='charge');
   // No stack of boss backdrops on KO. Fade the old effect in its own natural timeline.
   if(events.length>=MAX_EVENTS){events.shift();dropped++}
   events.push(e);if(kind==='ko')host.classList.add('mb-vfx-ko');
   counts[kind]++;if(kind==='dash'&&!rm&&ready('common/coin'))counts.coin++;
   last={kind,role,dir,life,primary};
   if(kind==='special'){last.exactContact=e.exactContact;last.contact={x:hit.x,y:hit.y};last.cinematic=e.cinematic;}
   if(isNormal){last.exactContact=e.exactContact;last.contact={x:hit.x,y:hit.y};last.characterSpecific=primary===unique;normalCounts[last.characterSpecific?'characterSpecific':'sharedFallback']++}
   if(!raf)raf=window.requestAnimationFrame(frame);return true;
  }catch(e){fault=String(e);return useFallback(stage,o)}
 }
 function clearTransition(){if(transitionRAF)window.cancelAnimationFrame?.(transitionRAF);transitionRAF=0;try{transitionCanvas?.remove()}catch{}transitionCanvas=transitionCtx=null}
 function transition(kind='slash',root=null){
  if(!enabled||!uiEnabled||motion()||document.hidden)return false;
  root=root||document.getElementById?.('game');const k='common/transition-'+(kind==='diamond'?'diamond':'slash');request(k,true);
  if(!root?.isConnected||!ready(k))return false;
  clearTransition();
  try{
   transitionCanvas=canvas('mb-v5-transition',30);transitionCtx=transitionCanvas.getContext('2d',{alpha:true});
   const a=M.assets[k];transitionCanvas.width=a.w;transitionCanvas.height=a.h;root.appendChild(transitionCanvas);
   const begin=window.performance.now(),duration=420;counts.transition++;
   const paint=t=>{if(!transitionCanvas?.isConnected||!enabled||!uiEnabled||document.hidden||t-begin>=duration){clearTransition();return}
    const q=clamp((t-begin)/duration,0,.999);transitionCtx.clearRect(0,0,a.w,a.h);
    // Source is a full-screen transparent wipe, limited opacity and never blocking interaction.
    draw(transitionCtx,k,q,a.origin[0],a.origin[1],a.w,a.h,.48*Math.sin(Math.PI*q),1);
    transitionRAF=window.requestAnimationFrame(paint);
   };
   transitionRAF=window.requestAnimationFrame(paint);return true;
  }catch(e){fault=String(e);clearTransition();return false}
 }
 function syncVisualUI(){
  try{
   const root=document.getElementById('game');if(!root)return;
   const next=[...root.querySelectorAll('.screen')].find(el=>!el.hidden)?.id||null;
   if(next&&screen&&next!==screen){clear();clearTransition();won=false;
    // Do not cover an in-progress spectator join: transition only menu/join/select and select->fight.
    if(next!=='scr-fight'||screen==='scr-select')transition(next==='scr-fight'?'slash':'diamond',root)}
   screen=next;
   const game=window.__game,S=game?.S,C=game?.CHARS;
   if(S&&C){
    const ids=new Set();
    if(next==='scr-select')for(const t of ['L','R']){
     const idx=S.starting?S.chars?.[t]:(typeof pickOf==='function'?pickOf(t)?.c:S.pick?.[t]?.c);
     const role=idOf(C[idx]);if(M.roles[role])ids.add(role);
    }
    if(next==='scr-fight')for(const t of ['L','R']){const role=idOf(C[S.chars?.[t]]);if(M.roles[role])ids.add(role)}
    const key=next+'|'+[...ids].sort().join('|')+'|'+!!S.starting;
    if(key!==selectionKey){
     selectionKey=key;selected=ids;clearTimeout(warmTimer);cancelStale();prune();
     const warm=()=>{if(selectionKey!==key)return;for(const id of selected){
      // Request each primary art and ordinary contact before decorative support.
      const keys=roleKeys(id).sort((a,b)=>Number(!/\/(art|punch-art|kick-art|normal-contact)$/.test(a))-Number(!/\/(art|punch-art|kick-art|normal-contact)$/.test(b)));
      for(const k of keys)request(k,next==='scr-fight'||S.starting,true);
     }};
     if(next==='scr-fight'||S.starting)warm();else if(ids.size)warmTimer=setTimeout(warm,140);
    }

   }
   const result=document.getElementById('ovResult'),w=result?.dataset?.w,visible=next==='scr-fight'&&result&&!result.hidden;
   if(visible&&!won&&['L','R'].includes(w)&&enabled&&uiEnabled){
    const st=document.getElementById('stage'),rect=st?.getBoundingClientRect(),f=document.getElementById('f-'+w)?.getBoundingClientRect();
    if(rect&&f)emit(st,{kind:'reward',dir:w==='L'?1:-1,hit:{x:f.left-rect.left+f.width*.5,y:f.top-rect.top+f.height*.4,h:f.height,ground:f.bottom-rect.top},paused:()=>document.getElementById('ovResult')?.hidden!==false});
   }
   won=!!visible;
  }catch(e){fault=String(e)}
 }
 function installObserver(){
  try{if(observer)return;const root=document.getElementById?.('game');if(!root||typeof window.MutationObserver!=='function')return;
   observer=new window.MutationObserver(syncVisualUI);observer.observe(root,{subtree:true,attributes:true,attributeFilter:['hidden','data-c','data-w']});syncVisualUI();
  }catch(e){fault=String(e)}
 }
 function audit(chars){
  const list=Array.isArray(chars)?chars:Object.keys(M.roles);const rows=list.map(c=>{const role=idOf(c),r=M.roles[role],k=roleKey(role,'art'),primary=records.get(k)?.state||'not-requested',secondary=records.get(roleKey(role,'secondary'))?.state||'on-demand';
   const punch=records.get(normalKey(role,'punch'))?.state||'not-requested',kick=records.get(normalKey(role,'kick'))?.state||'not-requested',contact=records.get(roleKey(role,'normal-contact'))?.state||'not-requested';
   const states=[primary,punch,kick,contact],status=!r?'FALLBACK':states.every(v=>v==='ready')?'READY':states.includes('missing')?'FALLBACK':states.includes('not-requested')?'ON-DEMAND':'LOADING';
   return {character:c?.id??c,pack:role,effect:r?.name||'fallback',art:primary,punch,kick,contact,secondary,status}});
  console.table(rows);return rows;
 }
 const api=Object.freeze({version:VERSION,emit,clear,preload,transition,audit,sync:syncVisualUI,
  setEnabled(value){enabled=!!value;fallback?.setEnabled?.(enabled);if(!enabled){detach();clearTransition()}return enabled},
  setNormalEnabled(value){normalEnabled=!!value;return normalEnabled},
  setUiEnabled(value){uiEnabled=!!value;if(!uiEnabled)clearTransition();return uiEnabled},
  status(){return {version:VERSION,enabled,uiEnabled,normalEnabled,normalCounts:{...normalCounts},roles:Object.keys(M.roles).length,active:events.length,rendered,dropped,last,fault,counts:{...counts},fallbackCount,reducedMotion:motion(),assets:{ready:[...records].filter(([,r])=>r.state==='ready').length,missing:[...records].filter(([,r])=>r.state==='missing').map(([k])=>k),loading,queued:queue.length,decodedPixels:residentPixels(),budgetPixels:cacheBudget(),baseBudgetPixels:MAX_CACHE,peakPixels,protectedRoles:[...selected],evicted,cancelled,geometryReads}}}
 });
 window.MoneyBattleVFX=api;
 // Homepage warms shared visual/UI assets only. Selected roles are fully prepared on demand.
 for(const key of common)request(key);
 installObserver();
 document.addEventListener?.('DOMContentLoaded',installObserver,{once:true});
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden){clear();clearTransition()}});
 window.addEventListener?.('resize',()=>{geometryDirty=true},{passive:true});
 window.addEventListener?.('pagehide',()=>{detach();clearTransition();observer?.disconnect();observer=null;clearTimeout(warmTimer);selectionKey=''});
 window.addEventListener?.('pageshow',()=>{installObserver();syncVisualUI()});
})();
