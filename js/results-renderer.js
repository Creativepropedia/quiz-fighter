/* Money Battle V7.3 — approved pixel results renderer. Pure drawing; no state or network access. */
(function(root){
'use strict';
const DURATION=7.0;
const P={
 win:{light:'#fff8c5',top:'#ffe37e',main:'#f4b93f',lower:'#b75d1a',dark:'#683316',edge:'#f7b447',back:'#2a1d22',fx:['#fff4b0','#ffb83d','#f87829','#9e643e']},
 lose:{light:'#fff1f4',top:'#ffb1bc',main:'#e55e70',lower:'#98314b',dark:'#4d213b',edge:'#e16c82',back:'#291a31',fx:['#ffb0a3','#e77588','#a54964','#70364e']},
 draw:{light:'#e4f8ff',top:'#cdf5ff',main:'#8ab9e9',lower:'#6275bc',dark:'#324465',edge:'#8babe5',back:'#1b223d',fx:['#e8f9ff','#87c7fc','#b1a0f9','#6485cf']},
 perfect:{light:'#ffffff',top:'#fffbd0',main:'#ffe04e',lower:'#f49a26',dark:'#914616',edge:'#ffdd64',back:'#3a261c',fx:['#fffdf0','#fff68f','#ffca38','#ff851f']}
};
const TEAM=[{edge:'#5dd9f5',dark:'#136b94',light:'#c8f6ff'},{edge:'#ff7895',dark:'#933657',light:'#ffd1de'}];
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),ease=t=>1-Math.pow(1-clamp(t),3),lerp=(a,b,t)=>a+(b-a)*t,ir=n=>Math.round(n);
const R=(c,x,y,w,h,col)=>{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(ir(x),ir(y),Math.max(1,ir(w)),Math.max(1,ir(h)));}
const path=(c,pts,col)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i].map(ir)):c.moveTo(...pts[i].map(ir));c.closePath();c.fill();};
const pxPoly=(c,pts,col)=>{const ys=pts.map(a=>a[1]);for(let y=Math.ceil(Math.min(...ys));y<=Math.floor(Math.max(...ys));y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)R(c,Math.ceil(xs[i]),y,Math.floor(xs[i+1])-Math.ceil(xs[i])+1,1,col);}};
const hash=(i,k=0)=>{let v=Math.sin(i*127.1+k*311.7+64.31)*43758.5453123;return v-Math.floor(v);};
let glyphs;
function configure(g){glyphs=g;}
function glyph(ch){return glyphs.han[ch]||glyphs.latin[ch.toUpperCase()]||glyphs.latin[ch]||glyphs.latin['?'];}
function measure(s,z=1){let w=0,h=7*z;for(const ch of String(s)){if(ch===' '){w+=3*z;continue;}const g=glyph(ch),isHan=!!glyphs.han[ch],k=isHan?Math.max(1,Math.round(z*.65)):z;w+=(g[0].length+1)*k;h=Math.max(h,g.length*k);}return {w:Math.max(0,w-z),h};}
function cells(s,z,slant=0){let a=[],w=0;const h=measure(s,z).h;for(const ch of String(s)){if(ch===' '){w+=3*z;continue;}const g=glyph(ch),k=glyphs.han[ch]?Math.max(1,Math.round(z*.65)):z;for(let j=0;j<g.length;j++)for(let i=0;i<g[j].length;i++)if(g[j][i]==='#')a.push([w+i*k+Math.floor((g.length-1-j)*slant/g.length),Math.floor((h-g.length*k)/2)+j*k,k,j/(g.length-1)]);w+=(g[0].length+1)*k;}return {a,w:Math.max(0,w-z)+slant,h};}
function text(c,s,x,y,z=1,col='#e8edf7',align='left',opts={}){
 const m=cells(s,z,opts.slant||0);let ox=align==='center'?x-m.w/2:align==='right'?x-m.w:x;ox=ir(ox);y=ir(y);
 if(opts.outline)for(const [a,b,k] of m.a)R(c,ox+a-1,y+b-1,k+2,k+2,opts.outline);
 if(opts.shadow)for(const [a,b,k] of m.a)R(c,ox+a+1,y+b+1,k,k,opts.shadow);
 for(const [a,b,k] of m.a)R(c,ox+a,y+b,k,k,col);
 return m;
}
function fitText(c,s,x,y,w,maxZ,col,align='left',opts={}){let z=maxZ;while(z>1&&measure(s,z).w>w)z--;return text(c,s,x,y,z,col,align,opts)}
function outlineTitle(c,s,x,y,z,p,t,flash){
 const slant=Math.max(1,z*1.35|0),m=cells(s,z,slant),ox=ir(x-m.w/2),oy=ir(y),depth=Math.max(2,Math.round(z*.8)),stroke=Math.max(1,Math.floor(z*.38));
 for(let d=depth+1;d>=1;d--)for(const [a,b,k] of m.a)R(c,ox+a+d-stroke,oy+b+d-stroke,k+stroke*2,k+stroke*2,d===depth+1?'#070813':p.dark);
 for(const [a,b,k] of m.a)R(c,ox+a-stroke-1,oy+b-stroke-1,k+2*stroke+2,k+2*stroke+2,'#080b18');
 for(const [a,b,k] of m.a)R(c,ox+a-stroke,oy+b-stroke,k+2*stroke,k+2*stroke,p.dark);
 const shinex=(t%2.7-.18)*m.w/.62;
 for(const [a,b,k,q] of m.a){
  const col=flash?p.light:q<.18?p.light:q<.43?p.top:q<.80?p.main:p.lower;
  R(c,ox+a,oy+b,k,k,col);
  if(k>=3&&q<.19)R(c,ox+a,oy+b,k,1,p.light);
  if(shinex>=0&&Math.abs(a-shinex)<z*1.15&&t>.55)R(c,ox+a,oy+b,k,k,p.light);
 }
 return m;
}
function pixelBox(c,b,fill,edge,shadow='#080b18',cut=4){
 const {x,y,w,h}=b,n=Math.min(cut,Math.floor(Math.min(w,h)/3));
 const shape=(x,y,w,h)=>[[x+n,y],[x+w-n,y],[x+w,y+n],[x+w,y+h-n],[x+w-n,y+h],[x+n,y+h],[x,y+h-n],[x,y+n]];
 pxPoly(c,shape(x+1,y+2,w,h),shadow);pxPoly(c,shape(x,y,w,h),edge);pxPoly(c,shape(x+1,y+1,w-2,h-2),fill);
}
function corners(c,b,p,n=9){
 const {x,y,w,h}=b;for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
  let xx=sx===1?x+1:x+w-2,yy=sy===1?y+1:y+h-2;
  R(c,xx+(sx===-1?-n+1:0),yy,n,2,p.edge);R(c,xx,yy+(sy===-1?-n+1:0),2,n,p.edge);
  R(c,xx+(sx===-1?-n+1:0),yy+(sy===1?2:-1),n-2,1,p.dark);
 }
}
function gridBackdrop(c,W,H,p){R(c,0,0,W,H,'#0a101f');for(let y=0;y<H;y+=5)R(c,0,y,W,1,y%15===0?'#141c30':'#101729');
 for(let x=-H;x<W;x+=36)pxPoly(c,[[x,0],[x+1,0],[x+H+1,H],[x+H,H]],'#171f33');
 const band=24;R(c,0,0,W,band,'#10192d');R(c,0,band-1,W,1,'#38465b');R(c,0,H-2,W,2,p.dark);
}
function layout(W,H){
 const portrait=H>W*1.14,wide=H<=225&&!portrait,m=portrait?5:wide?5:9;
 const headerH=24,footerH=portrait?clamp(Math.round(H*.073),23,31):wide?26:31;
 const footerY=H-m-footerH,stY=headerH+3;
 const avail=footerY-stY-5;
 let stage,stats;
 if(portrait){
  let statH=clamp(Math.round((avail-4)*.45),113,190);
  if(avail-statH<85)statH=Math.max(99,avail-85);
  stage={x:m,y:stY,w:W-2*m,h:avail-statH-5};
  stats={x:m,y:stY+stage.h+5,w:W-2*m,h:statH};
 }else{
  const statW=wide?Math.max(166,Math.floor(W*.43)):Math.max(195,Math.round(W*.38));
  stage={x:m,y:stY,w:W-2*m-statW-6,h:avail};stats={x:stage.x+stage.w+6,y:stY,w:statW,h:avail};
 }
 return {portrait,wide,m,stage,stats,initial:{x:m,y:stY,w:W-2*m,h:avail},footer:{x:m,y:footerY,w:W-2*m,h:footerH}};
}
function mixRect(a,b,t){return Object.fromEntries(['x','y','w','h'].map(k=>[k,ir(lerp(a[k],b[k],t))]));}
function drawCover(c,im,x,y,w,h){const scale=Math.max(w/im.width,h/im.height);const sw=w/scale,sh=h/scale,sx=(im.width-sw)/2,sy=(im.height-sh)*.73;c.imageSmoothingEnabled=false;c.drawImage(im,Math.max(0,sx),Math.max(0,sy),sw,sh,x,y,w,h);}
function sprite(c,assets,id,pose,center,base,scale,flip,t){
 const r=assets.roles[id],a=r.actions[pose],im=assets.images[id+'/'+a.file],b=r.bounds[pose],count=a.count||a.frames,from=a.from||0,fw=im.width/a.frames,fh=im.height;
 let j;if(pose==='ko')j=count-1;else if(pose==='whiff')j=Math.min(count-1,Math.floor(clamp(t/1.6)*count));else{let q=(t/1.6)%2;if(q>1)q=2-q;j=Math.min(count-1,Math.floor(q*count));}
 const sx=(from+j)*fw+b[0],sy=b[1],sw=b[2]-b[0]+1,sh=b[3]-b[1]+1;
 const dw=Math.max(1,ir(sw*scale)),dh=Math.max(1,ir(sh*scale)),dx=ir(center-dw/2),dy=ir(base-(r.baseline-b[1])*scale);
 c.save();if(flip){c.translate(ir(2*center),0);c.scale(-1,1);}
 c.imageSmoothingEnabled=false;c.drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh);c.restore();
 return {x:dx,y:dy,w:dw,h:dh,ratio:dw/dh,sourceRatio:sw/sh};
}
function bar(c,x,y,w,h,hp,side){R(c,x,y,w,h,'#040918');R(c,x+1,y+1,w-2,h-2,'#59435c');R(c,x+2,y+2,w-4,h-4,'#1a2639');
 const fw=Math.round((w-4)*hp/100),xx=side===0?x+2:x+w-2-fw;
 if(fw>0){R(c,xx,y+2,fw,h-4,TEAM[side].dark);R(c,xx,y+2,fw,Math.max(1,h-6),TEAM[side].edge);R(c,xx,y+2,fw,1,TEAM[side].light);}
 for(let i=1;i<10;i++)R(c,x+2+Math.floor((w-4)*i/10),y+2,1,h-4,'#152039');
}
function star(c,x,y,r,col,mid){x=ir(x);y=ir(y);r=Math.max(1,ir(r));R(c,x-r,y,r*2+1,1,col);R(c,x,y-r,1,r*2+1,col);if(r>2){R(c,x-1,y-1,3,3,mid);R(c,x,y,1,1,'#fffbe6');}}
const COIN=['.###.','#####','##.##','##.##','##.##','#####','.###.'];
function coin(c,x,y,scale,p,slim){let w=slim?3:5;for(let j=0;j<COIN.length;j++)for(let i=0;i<w;i++)if(COIN[j][slim?Math.min(4,i+1):i]==='#')R(c,x+i*scale,y+j*scale,scale,scale,j===0||i===0?p.light:j===6||i===w-1?p.lower:p.main);}
function fragments(c,b,p,mode,t,centralX,centralY){
 const {x,y,w,h}=b,k=mode==='perfect'?2:1;
 // The brief impact is a collection of discrete pixel rays rather than an opaque white flash.
 if(t<.65){
  const q=ease(t/.55),fade=1-clamp((t-.28)/.37);
  for(let i=0;i<(mode==='perfect'?42:24);i++){
   let a=i*Math.PI*2/(mode==='perfect'?42:24),r=(15+hash(i,3)*14)+(w*.45)*q,
    r2=r+(5+hash(i,7)*26)*(1-q)*fade;
   let u=Math.cos(a),v=Math.sin(a),cx=centralX+u*r,cy=centralY+v*r*.57;
   if(mode==='lose'&&i%3===0)continue;
   pxPoly(c,[[cx,cy],[centralX+u*r2,centralY+v*r2*.57],[cx-v*(2+k),cy+u*(2+k)]],p.fx[i%4]);
  }
 }
 if(mode==='draw'){
  for(let i=0;i<18;i++){const q=(t*.35+hash(i,4))%1;const xx=x+(i%2?1-q:q)*w,yy=y+15+hash(i,6)*(h*.65);R(c,xx,yy,3+hash(i,8)*9,1,p.fx[i%4]);if(i%5===0)star(c,xx,yy,2,p.light,p.main);}
 }else if(mode==='lose'){
  for(let i=0;i<22;i++){const q=(t*.22+hash(i,4))%1;const xx=x+hash(i,5)*w+(q-.5)*12,yy=y+h*(.14+q*.8);R(c,xx,yy,1+(i%3===0?1:0),3+(i%5===0?3:0),p.fx[(i%3)+1]);}
 }else{
  let n=mode==='perfect'?48:25;
  for(let i=0;i<n;i++){
   let offset=hash(i,15)*2.1,q=((t*.72+offset)%2.1)/2.1,xx=x+hash(i,12)*w+Math.sin(q*6.28+i)*8,yy=y-10+q*(h+20);
   if(i%9===0&&mode==='perfect')coin(c,xx,yy,1+(i%18===0?1:0),p,Math.floor(t*6+i)%3===0);
   else if(i%7===0)star(c,xx,yy,2+(mode==='perfect'?1:0),p.light,p.main);
   else R(c,xx,yy,1+(i%3===0?2:0),1+(i%4===0?2:0),p.fx[i%4]);
  }
 }
}
function emblem(c,x,y,p,mode,z=1){
 // Bespoke 13px pixel trophy / cracked diamond / balanced diamonds; filled block silhouette.
 const art=mode==='draw'?['.....#.#.....','....##.##....','...###.###...','..###...###..','.###.....###.','###.......###','.###.....###.','..###...###..','...###.###...','....##.##....','.....#.#.....']:
 mode==='lose'?['.....###.....','....#####....','...#######...','..#####.###..','.#####.#####.','#####.#######','.#####.#####.','..###.#####..','...###.###...','....#####....','.....###.....']:
 ['.###########.','##.#######.##','##.#######.##','##.#######.##','.###########.','..#########..','....#####....','.....###.....','.....###.....','...#######...','..#########..'];
 for(let j=0;j<art.length;j++)for(let i=0;i<art[j].length;i++)if(art[j][i]==='#'){let col=j<3?p.light:j<7?p.main:p.lower;R(c,x+i*z,y+j*z,z,z,col);}
}
function nameOf(assets,id,lang){return assets.roles[id][lang].name;}
function stagePanel(c,b,assets,d,p,t,lang,options={}){
 const {x,y,w,h}=b;pixelBox(c,b,'#0a1020',p.dark,'#080b15',3);
 c.save();c.beginPath();c.rect(x+2,y+2,w-4,h-4);c.clip();drawCover(c,assets.images['arena/'+d.arena],x+2,y+2,w-4,h-4);
 // The stage is not blurred or scaled nonuniformly. A small, tonal veil isolates the sprites.
 R(c,x+2,y+2,w-4,h-4,'rgba(7,10,25,0.21)');
 for(let yy=y+2;yy<y+Math.min(h*.5,65);yy+=3)R(c,x+2,yy,w-4,2,'rgba(7,10,25,0.24)');
 const big=w>290, pad=big?10:5, bw=Math.floor((w-pad*2-8)/2), hx=x+pad;
 R(c,x+2,y+2,w-4,big?25:20,'rgba(8,13,30,.93)');
 text(c,'P1',hx,y+4,1,TEAM[0].light);text(c,'P2',x+w-pad,y+4,1,TEAM[1].light,'right');
 text(c,d.hp[0]+' HP',hx+bw,y+4,1,d.hp[0]===0?'#ff99a8':TEAM[0].light,'right');
 text(c,d.hp[1]+' HP',x+w-pad-bw,y+4,1,d.hp[1]===0?'#ff99a8':TEAM[1].light);
 bar(c,hx,y+12,bw,big?9:7,d.hp[0],0);bar(c,x+w-pad-bw,y+12,bw,big?9:7,d.hp[1],1);
 const z=Math.max(2,Math.min(7,Math.floor((w-24)/(measure(d.title,1).w+2)),Math.floor(h/47)+1));
 const reveal=ease(t/.23),titleY=y+(big?36:26)+Math.round((1-reveal)*-12);
 const th=z*7, subtitle=lang==='zh'?d.zh:d.en;
 const titleBottom=titleY+th+18,base=y+h-(big?20:18),space=Math.max(30,base-titleBottom-2);
 const pose0=d.winner===-1?'whiff':d.winner===0?'win':d.hp[0]===0?'ko':'whiff',pose1=d.winner===-1?'whiff':d.winner===1?'win':d.hp[1]===0?'ko':'whiff';
 let cs=[x+w*.28,x+w*.72];
 if(d.winner===0)cs=[x+w*.34,x+w*.78];
 if(d.winner===1)cs=[x+w*.22,x+w*.66];
 // Stable union crop; one uniform scale for the two characters, no stretching, no moving center.
 const a=[assets.roles[d.left].bounds[pose0],assets.roles[d.right].bounds[pose1]];
 const cap=(w*.40)/Math.max(a[0][2]-a[0][0]+1,a[1][2]-a[1][0]+1);
 const sf=Math.max(.12,Math.min(space/295,cap));
 // Foot shadows are chunky, translucent pixel steps, attached to the baseline.
 for(let i=0;i<2;i++){let sw=Math.min(w*.22,(a[i][2]-a[i][0])*sf*.72);R(c,cs[i]-sw/2,base-2,sw,2,'rgba(5,8,20,.62)');R(c,cs[i]-sw*.35,base-4,sw*.7,4,'rgba(5,8,20,.32)');}
 // The original arena and sprites are always underneath the new result graphics.
 const bounds=[sprite(c,assets,d.left,pose0,cs[0],base,sf,false,pose0==='whiff'?1.6:Math.min(t,DURATION)),sprite(c,assets,d.right,pose1,cs[1],base,sf,true,pose1==='whiff'?1.6:Math.min(t,DURATION))];
 c.save();c.beginPath();c.rect(x+2,y+(big?27:22),w-4,h-(big?29:24));c.clip();fragments(c,b,p,d.id,t,x+w/2,titleY+th/2);c.restore();
 // Angled pixel banner plus a sculpted bitmap headline.
 const tw=measure(d.title,z).w+Math.max(18,z*7),ribbonW=Math.min(w-10,tw+26),rx=x+(w-ribbonW)/2;
 pxPoly(c,[[rx+9,titleY-5],[rx+ribbonW,titleY-5],[rx+ribbonW-9,titleY+th+7],[rx,titleY+th+7]],p.dark);
 pxPoly(c,[[rx+10,titleY-3],[rx+ribbonW-3,titleY-3],[rx+ribbonW-10,titleY+th+5],[rx+3,titleY+th+5]],'rgba(11,16,31,.90)');
 R(c,rx+12,titleY-3,ribbonW-25,1,p.edge);R(c,rx+7,titleY+th+4,ribbonW-21,1,p.edge);
 if(t>.015)outlineTitle(c,d.title,x+w/2,titleY,z,p,t,false);
 const sm=measure(subtitle,1),sy=titleY+th+9;
 R(c,x+w/2-sm.w/2-5,sy-2,sm.w+10,sm.h+4,'rgba(7,12,29,.88)');
 text(c,subtitle,x+w/2,sy,1,p.light,'center',{shadow:p.dark});
 // Small status strip at ground, not covering the animation itself.
 let label=d.winner<0?(lang==='zh'?'平局':'DRAW'):(lang==='zh'?'胜者 '+nameOf(assets,d.winner===0?d.left:d.right,lang):'WINNER '+nameOf(assets,d.winner===0?d.left:d.right,lang).toUpperCase());
 if(measure(label,1).w>w-16)label=d.winner<0?(lang==='zh'?'平局':'DRAW'):(lang==='zh'?'胜者 P'+(d.winner+1):'WINNER P'+(d.winner+1));
 if(t>1.0){const m=measure(label,1);const ww=Math.min(w-8,m.w+12);R(c,x+(w-ww)/2,y+h-17,ww,14,'#0c1223');fitText(c,label,x+w/2,y+h-16,ww-5,1,p.light,'center');}
 c.restore();corners(c,b,p,Math.min(10,w*.04));return bounds;
}
function portrait(c,assets,id,b,side){const im=assets.images[id+'/portrait.png'];R(c,b.x,b.y,b.w,b.h,TEAM[side].dark);c.save();c.beginPath();c.rect(b.x+1,b.y+1,b.w-2,b.h-2);c.clip();drawCover(c,im,b.x+1,b.y+1,b.w-2,b.h-2);c.restore();R(c,b.x,b.y,b.w,1,TEAM[side].edge);R(c,b.x,b.y,1,b.h,TEAM[side].edge);}
function statsPanel(c,b,assets,d,p,t,lang){
 const {x,y,w,h}=b;
 pixelBox(c,b,'#0f182b',p.edge,'#080c17',5);
 const ultra=h<128,headerH=ultra?13:17;R(c,x+3,y+3,w-6,headerH,p.back);
 const label=lang==='zh'?'答题统计':'MATCH STATS';
 text(c,label,x+w/2,y+(ultra?3:5),1,p.light,'center');R(c,x+6,y+headerH+3,w-12,1,p.dark);
 const compact=h<155,cardH=compact?24:37,top=y+(ultra?17:23),mid=x+w/2,cellW=Math.floor((w-14)/2),pad=5;
 for(let i=0;i<2;i++){
  let xx=i===0?x+5:mid+2, name=nameOf(assets,i===0?d.left:d.right,lang).toUpperCase();
  R(c,xx,top,cellW,cardH,'#18233b');R(c,xx,top,cellW,1,TEAM[i].edge);R(c,xx,top,cellW,2,TEAM[i].dark);
  let pw=compact?19:30,ph=compact?20:30;
  let room=cellW-pw-7;
  if(measure(name,1).w<=room){
   portrait(c,assets,i===0?d.left:d.right,{x:xx+2,y:top+3,w:pw,h:ph},i);
   const nx=xx+pw+5;text(c,'P'+(i+1),nx,top+4,1,TEAM[i].light);
   if(d.winner===i&&room>22)star(c,xx+cellW-5,top+6,2,p.light,p.main);
   text(c,name,nx,top+12,1,'#f1f4fb');
  }else{
   // When the thumbnail would force truncation, retain the complete player name instead.
   text(c,'P'+(i+1),xx+4,top+3,1,TEAM[i].light);
   if(d.winner===i)star(c,xx+cellW-6,top+6,2,p.light,p.main);
   if(measure(name,1).w<=cellW-6){text(c,name,xx+cellW/2,top+11,1,'#f1f4fb','center');}
   else{
    let words=name.split(' '),first=words.shift(),second=words.join(' ');
    if(!second){const n=Math.ceil(first.length/2);second=first.slice(n);first=first.slice(0,n);}
    text(c,first,xx+cellW/2,top+10,1,'#f1f4fb','center');
    text(c,second,xx+cellW/2,top+17,1,'#f1f4fb','center');
   }
  }
 }
 const rowTop=top+cardH+(ultra?2:4),streakH=compact?15:25,streakY=y+h-streakH-4;
 const rowSpace=streakY-rowTop,step=Math.max(12,Math.floor(rowSpace/4));
 const rows=lang==='zh'?['答对','正确率','最高连击','剩余 HP']:['CORRECT','ACCURACY','MAX COMBO','HP LEFT'];
 const values=d.correct.map((n,i)=>[n,n===null||!d.answers[i]?null:Math.round(n/d.answers[i]*100),d.combo[i],d.hp[i]]);
 for(let j=0;j<4;j++){
  let yy=rowTop+j*step,ratio=ease((t-2.18-j*.15)/.55);
  const valY=yy+Math.max(1,Math.floor((step-7)/2)),labelText=rows[j],labelW=measure(labelText,1).w;
  R(c,x+5,yy,w-10,step-1,j%2?'#111c30':'#192640');
  if(t<1.95+j*.13)continue;
  text(c,labelText,mid,valY-(lang==='zh'?2:0),1,'#c7d0e4','center');
  const sideSpace=(w-labelW)/2-8;
  for(let i=0;i<2;i++){
   let n=values[i][j]===null?null:Math.round(values[i][j]*ratio);
   let s=n===null?'--':j===0?n+'/'+d.answers[i]:j===1?n+'%':String(n);
   const z=step>=17&&measure(s,2).w<=sideSpace?2:1;
   const xx=i===0?x+7:x+w-7;
   text(c,s,xx,yy+Math.round((step-7*z)/2),z,t<2.18+j*.15?'#66738a':TEAM[i].light,i===0?'left':'right');
  }
  if(j===1) { // small accurate comparison indicators, kept inside the metric row
   const max=Math.max(8,sideSpace-5),len0=Math.round(max*(values[0][1]||0)*ratio/100),len1=Math.round(max*(values[1][1]||0)*ratio/100);
   if(step>=19){R(c,x+7,yy+step-3,len0,1,TEAM[0].edge);R(c,x+w-7-len1,yy+step-3,len1,1,TEAM[1].edge);}
  }
 }
 const sy=streakY;
 R(c,x+5,sy,w-10,streakH,p.back);R(c,x+5,sy,w-10,1,p.edge);
 if(t>2.75){const label=d.spectator?(lang==='zh'?'老师观战':'SPECTATOR'):(lang==='zh'?'你的连胜':'YOUR WIN STREAK'),yy=sy+Math.round((streakH-measure(label,1).h)/2);
  const zz=compact?1:2;let n=Math.round(d.streak*ease((t-2.75)/.65));
  emblem(c,x+8,sy+2,p,d.id,1);text(c,label,x+25,yy,1,p.light);
  if(!d.spectator)text(c,n,x+w-9,sy+Math.round((streakH-7*zz)/2),zz,p.light,'right');
 }
 corners(c,b,p,8);
}
function button(c,b,textLabel,primary,p,t){
 const bounce=ease((t-3.0)/.35);
 const y=b.y+5*(1-bounce);
 let r={...b,y:ir(y)};
 const fill=primary?p.dark:'#1a2641',edge=primary?p.edge:'#64758e';
 pixelBox(c,r,fill,edge,'#080d19',4);
 R(c,r.x+3,r.y+3,r.w-6,2,primary?p.main:'#3b4a61');
 R(c,r.x+3,r.y+r.h-4,r.w-6,2,primary?'#291c22':'#0e162b');
 const z=r.h>=27&&measure(textLabel,2).w<r.w-16?2:1;
 const m=measure(textLabel,z);
 text(c,textLabel,r.x+r.w/2,r.y+Math.round((r.h-m.h)/2),z,primary?p.light:'#e4ebf5','center',{shadow:'#111423'});
}
function render(c,W,H,caseId,t,lang,assets){
 const d=caseId,p=P[d.palette]||P.win;t=clamp(t,0,DURATION-1/240);
 c.imageSmoothingEnabled=false;gridBackdrop(c,W,H,p);const L=layout(W,H),q=ease((t-1.77)/.48),b=mixRect(L.initial,L.stage,q);
 const topH=L.portrait?19:L.wide?18:24;
 // Useful game title / result section; no decorative numbering.
 fitText(c,'MONEY BATTLE',L.m+1,L.wide?5:L.portrait?5:7,Math.floor(W*.59),L.wide||L.portrait?1:2,'#d5e1f2','left');
 const head=lang==='zh'?'战斗结算':'MATCH RESULT';
 if(W>350)text(c,head,W-L.m-56,7,1,'#91a5bf','right');
 const stageBounds=stagePanel(c,b,assets,d,p,t,lang);
 if(q>.18){
  c.save();const s=L.stats;let shift=L.portrait?10*(1-q):18*(1-q);c.globalAlpha=clamp((q-.18)/.7);
  statsPanel(c,{...s,x:ir(s.x+(L.portrait?0:shift)),y:ir(s.y+(L.portrait?shift:0))},assets,d,p,t,lang);c.restore();
 }
 if(t>2.78){
  const f=L.footer,gap=5,firstW=Math.floor((f.w-gap)*.59);
  c.save();c.globalAlpha=ease((t-2.78)/.3);
  if(!d.spectator)button(c,{x:f.x,y:f.y,w:firstW,h:f.h},lang==='zh'?'再战一局':'REMATCH',true,p,t);
  button(c,d.spectator?f:{x:f.x+firstW+gap,y:f.y,w:f.w-firstW-gap,h:f.h},lang==='zh'?'返回首页':'MAIN MENU',d.spectator,p,t);
  c.restore();
 }
 return {layout:L,stageBounds,phase:t<1.77?'outcome':t<3.25?'stats-in':'complete',case:d.id};
}
root.MBResults={DURATION,P,configure,render,layout,measure};
})(typeof module==='object'?module.exports:window);
