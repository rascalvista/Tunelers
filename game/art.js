import {blastDelay,BARREL,MUZZLE,EDGE,VW,VH,W,H,dirs,paint,clamp} from './engine.js?v=1.0.11&hints=soil';
export function surface(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function pixels(c){let a=c.getContext('2d');a.imageSmoothingEnabled=false;return a}
const atlas=new Image();atlas.src=new URL('../atlas.png',import.meta.url).href;
export const sprites=[],stones=[],chips=[];
let tile;
export const ready=atlas.decode().then(()=>{
 // Game atlas: retain the concept's pixel shading and remove its dark playfield.
 function sample(x,y,w,h,test){
  const c=surface(w,h),a=pixels(c);a.drawImage(atlas,x,y,w,h,0,0,w,h);
  const pic=a.getImageData(0,0,w,h),v=pic.data;
  if(test)for(let k=0;k<v.length;k+=4)if(test(v[k],v[k+1],v[k+2],(k/4)%w,Math.floor(k/4/w)))v[k+3]=0;
  a.putImageData(pic,0,0);return c
 }
 const dark=(r,g,b,x,y)=>Math.max(g,b)<25&&r<43&&((y<12||y>103)||x>128||x<8);
 let blue=sample(749,391,196,118,dark);
 for(let team=0;team<4;team++)for(let mark=0;mark<2;mark++){
  let c=surface(196,118),a=pixels(c);a.drawImage(blue,0,0);
  let img=a.getImageData(0,0,196,118),v=img.data;
  for(let i=0;i<v.length;i+=4){
   let x=(i/4)%196,y=Math.floor(i/784),[r,g,b]=[v[i],v[i+1],v[i+2]];
   if(x>119&&y>=39&&y<=65&&mark&&b>46&&g>42){v[i]=Math.min(255,b*1.16);v[i+1]=Math.min(230,g);v[i+2]=b*.045}
   else if(b>r*1.15&&b>g*1.05){
    if(team===1){v[i]=r*.55+g*.42;v[i+1]=b;v[i+2]=r}
    if(team===2){v[i]=b;v[i+1]=g*.53;v[i+2]=r}
    if(team===3){v[i]=b*.8;v[i+1]=g*.56;v[i+2]=b}
   }
  }
  a.putImageData(img,0,0);sprites.push(c);
 }
 const stone=(r,g,b,x,y)=>(r>g*1.55||g<7||r<10)&&Math.hypot((x-129)/129,(y-109)/109)>.66;
 stones.push(sample(127,52,257,223,stone),sample(1266,581,262,222,stone));
 for(let [x,y,w,h] of [[85,39,34,32],[601,107,25,24],[91,711,39,35]]){
  chips.push(sample(x,y,w,h,(r,g,b,u,v)=>r>g*1.79||Math.hypot(u/w-.5,v/h-.5)>.5))
 }
 tile=sample(278,540,225,230);
});
export function tank(a,x,y,side,mark,d,s,move=false,t=0){
 if(!sprites.length)return;
 a.save();a.translate(Math.round(x),Math.round(y));if(d>=3 && d<=5){
  a.scale(-1,1);
  a.rotate((4-d)*Math.PI/4)
 }else a.rotate(d*Math.PI/4);
 const spriteTop=-s*.91*50.5/118; // Centre the painted muzzle on the firing axis.
 const sprite=sprites[side*2+mark];
 a.drawImage(sprite,0,0,139,118,-s*.54,spriteTop,s*1.08,s*.91);
 a.drawImage(sprite,139,0,57,118,s*.54,spriteTop,s*.44*BARREL,s*.91);
 if(move)for(let k=0;k<6;k++){
  a.fillStyle='#ffedcd72';
  let i=((k*3+Math.floor(t/48))%17-8)*s/20;
  for(let j of [-.38,.38])a.fillRect(i,s*j,s/24,s/26)
 }
 a.restore();
}
export function shot(a,x,y,d,k){
 a.save();a.translate(x,y);a.rotate(d*Math.PI/4);
 a.shadowColor='#ff1100';a.shadowBlur=3*k;
 a.fillStyle='#ff0b00';a.fillRect(-2.8*k,-1.13*k,5.6*k,2.26*k);
 a.fillStyle='#ff9387';a.fillRect(-1.95*k,-.46*k,3.8*k,.86*k);a.restore()
}
const hash=(x,y,n=0)=>{let v=Math.imul(x,1597334677)^Math.imul(y,3812015801)^n;v=Math.imul(v^v>>>16,0x45d9f3b);return ((v^v>>>16)>>>0)/4294967296};
function soil(a,x,y,w,h,seed,s){
 if(!tile){a.fillStyle='#74351b';a.fillRect(0,0,w,h);return}
 let t=Math.round(s*37);
 for(let i=Math.floor(x*s/t);i*t<x*s+w;i++)for(let j=Math.floor(y*s/t);j*t<y*s+h;j++){
  a.save();a.translate(i*t-x*s,j*t-y*s);
  let ox=Math.floor(hash(i,j,seed)*70),oy=Math.floor(hash(i,j,seed+87855)*70);
  a.drawImage(tile,ox,oy,150,150,0,0,t,t);a.restore()
 }
 for(let i=Math.floor((x-18)/44);i*44<x+w/s+10;i++)for(let j=Math.floor((y-18)/40);j*40<y+h/s+10;j++){
  let r=hash(i,j,seed);if(r<.61)continue;
  const xx=(i*44+hash(i,j,seed+34111)*32-x)*s, yy=(j*40+hash(i,j,seed+63731)*30-y)*s;
  for(let k=0;k<1+Math.floor((r-.61)*8);k++){
   let size=(k===0?4.6:2+hash(i+k,j)*1.6)*s;
   a.drawImage(chips[k%3],xx+(k===2?-4:4*k)*s,yy+((k*5)%8)*s,size,size)
  }
 }
}
const variants=new Map();
function geology(n){
 const id=n%137;
 if(variants.has(id))return variants.get(id);
 const c=surface(50,50),a=pixels(c),rnd=j=>hash(id*497,j*713,10937);
 const palette=[
 ['#21191a','#453533','#624d48','#937565','#c3a089','#e2c6ac'],
 ['#161419','#36313b','#494552','#686579','#95909f','#bfbac9'],
 ['#201d1c','#413b36','#5c554a','#847868','#ad9f8c','#d6c6ab'],
 ['#151517','#292931','#43424b','#676674','#918d95','#cec8c2']
 ][id%4];
 function poly(points,color){
  a.fillStyle=palette[color];a.beginPath();
  for(const [x,y] of points)a.lineTo(Math.round(x),Math.round(y));
  a.closePath();a.fill()
 }
 const count=7+Math.floor(rnd(12)*8),outer=[],inner=[];
 const cx=19+9*rnd(32),cy=15+9*rnd(33);
 for(let i=0;i<count;i++){
  const t=(i+rnd(i)*.45)*Math.PI*2/count,r=19+5*rnd(i+16),u=Math.cos(t),v=Math.sin(t);
  outer.push([25+r*u,25+r*v]);
  const l=7+rnd(i+50)*7;
  inner.push([cx+l*u,cy+l*v])
 }
 poly(outer,0);poly(inner,4);
 for(let i=0;i<count;i++){
  const j=(i+1)%count,light=clamp(Math.round(2.4-(outer[i][1]-22)*.066-(outer[i][0]-25)*.038+rnd(i+31)),1,5);
  poly([outer[i],outer[j],inner[j],inner[i]],light);
  poly([outer[i],inner[i],inner[j]],Math.max(1,light-1));
  poly([inner[i],inner[j],[cx,cy]],3+Math.floor(rnd(i+89)*2));
  if(i%4===0){
   const [x,y]=inner[i];
   poly([outer[i],[x-1,y],[cx,cy],[x+1,y+1]],0)
  }
 }
 for(let i=0;i<36;i++){
  a.fillStyle=palette[i%2?0:5];a.globalAlpha=.32;
  a.fillRect(12+Math.floor(rnd(i+120)*24),12+Math.floor(rnd(i+180)*24),1+i%2,1)
 }
 variants.set(id,c);return c
}
function stone(a,x,y,r,n){
 a.save();a.translate(x,y);
 if(n%7===0&&stones.length){a.rotate(n%4*Math.PI/2);a.drawImage(stones[n%2],-r*1.09,-r,2.16*r,2*r)}
 else a.drawImage(geology(n),-r*1.14,-r*1.14,2.28*r,2.28*r);
 a.restore()
}
// An original stepped silhouette in the simple palette of DOS-era rocks.
function retroStone(a,x,y,r){
 const rows=[[11,16],[9,17],[7,17],[5,18],[4,17],[2,16],[0,13],[1,11],[3,8]];
 const u=2*r/18,v=1.6*r/rows.length;
 a.fillStyle='#777b7e';
 for(const [i,[l,h]] of rows.entries())a.fillRect(Math.round(x-r+l*u),Math.round(y-.8*r+i*v),Math.ceil((h-l)*u),Math.ceil(v));
 a.fillStyle='#aeb5b6';
 for(const [i,[l,h]] of rows.slice(0,-1).entries())a.fillRect(Math.round(x-r+l*u),Math.round(y-.8*r+i*v),Math.ceil((h-l-1)*u),Math.ceil(v));
}
function base(a,x,y,b){
 a.save();a.translate(x,y);
 const col=b.neutral?'#bcbec7':paint[b.side];
 a.fillStyle='#10101b';a.fillRect(-30,-30,60,60);
 a.fillStyle=col+'24';a.fillRect(-30,-30,60,60);
 a.strokeStyle=col+'60';a.lineWidth=.5;a.strokeRect(-27,-27,54,54);
 for(let side of [-1,1]){
  a.save();a.scale(side,side);
  a.fillStyle='#160c09';a.fillRect(-13,-36,26,10);
  for(let [left,top,width,height] of [[-36,-36,6,72],[-30,-36,17,6],[13,-36,17,6]]){
   a.fillStyle='#09090e';a.fillRect(left,top,width,height);
   a.fillStyle='#666474';a.fillRect(left+.45,top+.45,width-.9,height-.9);
   a.fillStyle='#282833';a.fillRect(left+1,top+1,width-1.6,height-1.6);
  }
  for(let j of [-24,0,24]){
   a.fillStyle='#101119';a.fillRect(-36,j-6,6,12);
   a.fillStyle=col;a.shadowColor=col;a.shadowBlur=9;a.fillRect(-34,j-5,2,10);a.shadowBlur=0
  }
  for(let j of [-1,1]){
   a.fillStyle=col;a.fillRect(j*21-5,-34,10,2);
   a.fillStyle=b.mark?'#ffe327':'#fff';a.fillRect(j*14-1,-35,2,4)
  }
  a.restore()
 }
 a.fillStyle=col;a.shadowColor=col;a.shadowBlur=14;a.fillRect(-8,-2,16,4);a.fillRect(-2,-8,4,16);a.restore()
}
const layer=surface(768,459),bg=pixels(layer);
let cache={};
function build(w,x,y){
 cache={x,y,seed:w.seed,rev:w.rev};
 soil(bg,x,y,768,459,w.seed,3);
 const g=w.g;
 for(let j=0;j<153;j++){
  let yy=y+j;
  for(let i=0;i<256;i++){
   let xx=x+i,n=yy*W+xx,X=i*3,Y=j*3;
   if(xx<EDGE||xx>=W-EDGE||yy<EDGE||yy>=H-EDGE){
    bg.fillStyle=['#302b2f','#393337','#362f34','#2a2529'][hash(xx>>1,yy>>1)*4|0];bg.fillRect(X,Y,3,3);continue;
   }
   if(!g[n]){
    if(g[n+W]||g[n-W]||g[n+1]||g[n-1]){
     let m=hash(xx,yy);bg.fillStyle=m>.7?'#ffc078':m>.3?'#da813d':'#ac5928';bg.fillRect(X,Y,3,3);
     if(m>.6){bg.fillStyle='#ffd38b';bg.fillRect(X,Y,2,1)}
    }
    continue
   }
   const top=!g[n-W]?1:!g[n-W*2]?2:!g[n-W*3]?3:!g[n-W*4]?4:!g[n-W*5]?5:0;
   const side=!g[n-1]||!g[n+1]?1:!g[n-2]||!g[n+2]?2:!g[n-3]||!g[n+3]?3:0;
   const level=top||side||(!g[n+W]?2:!g[n+2*W]?4:0);
   let h=top?hash(xx>>1,yy-top):hash(xx,yy>>1);
   bg.fillStyle=level?['','#ca6a29','#974318','#683010','#411b09','#240d04'][level]:'#160c09';
   bg.fillRect(X,Y,3,3);
   if(level){
    bg.fillStyle=h>.66?'#ffb15344':'#1a060658';bg.fillRect(X,Y,2,3);
    if(h<.24){bg.fillStyle='#150400a0';bg.fillRect(X,Y,1,3)}
   }
  }
 }
 bg.save();bg.scale(3,3);
 for(const c of w.craters){
  const u=c.x-x,v=c.y-y;
  for(let i=0;i<290;i++){
   const h=hash(i,c.x,c.y),d=3+59*hash(c.y,i,c.x);
   const cx=Math.round(c.x+Math.cos(i*2.4)*d),cy=Math.round(c.y+Math.sin(i*2.4)*d);
   if(!g[cy*W+cx])continue;
   bg.fillStyle=h>.5?'#381e13':'#080505';
   bg.fillRect(u+Math.cos(i*2.4)*d,v+Math.sin(i*2.4)*d,h*1.6+.4,.8)
  }
 }
 for(let b of w.bases)base(bg,b.x-x,b.y-y,b);
 for(const c of w.craters){
  const u=c.x-x,v=c.y-y;
  for(let i=-5;i<=5;i++){
   const span=Math.round(Math.sqrt(26-i*i)*1.3);
   bg.fillStyle=i<0?'#080405':'#653827';
   bg.fillRect(u-span,v+i,span*2,1);
   bg.fillStyle='#060304';bg.fillRect(u-span+1,v+i-1,span*2-2,1)
  }
 }
 for(let k of w.rocks)if(Math.abs(k.x-x-128)<156&&Math.abs(k.y-y-76)<100){
  if(k.retro){retroStone(bg,k.x-x,k.y-y,k.r);continue}
  bg.fillStyle='#20191c';bg.beginPath();bg.arc(k.x-x,k.y-y,k.r*.9,0,Math.PI*2);bg.fill();
  stone(bg,k.x-x,k.y-y,k.r,Math.floor(hash(k.x,k.y,w.seed)*100000));
 }
 bg.restore()
}
function drawTracks(a,w,x,y){
 a.save();
 a.fillStyle='#dca16a';
 for(const track of w.tracks||[]){
  const [tx,ty,d,born]=Array.isArray(track)?track:[track.x,track.y,track.d,track.tick];
  const u=(tx-x)*3,v=(ty-y)*3,age=w.tick-born;
  if(age>=540 || u< -24 || u>744 || v< -24 || v>429)continue;
  a.globalAlpha=.38*(1-age/540);
  const [dx,dy]=dirs[d];
  for(const offset of [-17,17]){
   for(let j=-4;j<=4;j+=2){
    const lateral=offset+j;
    a.fillRect(Math.round(u-dy*lateral),Math.round(v+dx*lateral),2,2)
   }
  }
 }
 a.restore()
}
function tremor(a,p,tick){
 if(!p.alive || !p.pulse)return;
 const age=(tick-p.pulse.tick)/72;
 if(age<0 || age>=1)return;
 const [dx,dy]=dirs[p.pulse.d];
 const radius=Math.min(346/Math.abs(dx),188/Math.abs(dy));
 a.save();
 a.globalAlpha=1-age*age;
 for(let i=0;i<55;i++){
  const spread=(hash(i,8)-.5)*110;
  const r=radius-Math.abs(Math.sin(age*7))*hash(i,3)*35;
  a.fillStyle=['#ffd384','#de8b38','#ffefbf'][i%3];
  a.fillRect(Math.round(360+dx*r-dy*spread),Math.round(202+dy*r+dx*spread),3+i%4,3+i%3)
 }
 a.restore()
}
// Cache the pixel cluster once so it stays still as the camera moves.
const gravel=surface(50,36);
{
 const a=pixels(gravel);
 for(const [u,v,s,t] of [[-21,6,1,1],[-13,-7,2,1],[-6,5,3,0],[4,-4,4,0],[13,7,2,1],[19,-10,1,0],[0,15,1,1],[-1,-14,1,1],[22,3,1,1]]){
  a.save();a.translate(25+u,18+v);a.scale(s,s);
  const colors=t?['#512619','#896044','#cb9362']:['#43251c','#907565','#efc797'];
  for(const [i,j,w,h,m] of [[-2,0,4,1,0],[-1,1,2,1,0],[-1,-1,3,1,1],[-1,0,2,1,1],[-1,-1,1,1,2],[0,-2,1,1,2]]){
   a.fillStyle=colors[m];a.fillRect(i,j,w,h)
  }
  a.restore()
 }
}
const disturbed=surface(32,32),flashing=surface(32,32);
{
 const a=pixels(disturbed);
 a.translate(16,16);
 for(const [x,y,w,h,col] of [[-11,1,6,3,'54311f'],[-7,-3,6,3,'42251c'],[-3,-5,7,3,'51301f'],[4,-3,4,3,'331b14'],[8,0,4,3,'60361e'],[2,3,6,3,'382016'],[-6,4,4,2,'4d2a19'],[-14,-3,2,2,'855030'],[6,-7,3,2,'57301b'],[12,5,2,2,'6d4022'],[-9,0,3,2,'845032']]){
  a.fillStyle='#'+col;a.fillRect(x,y,w,h)
 }
 const b=pixels(flashing),glow=b.createRadialGradient(16,16,0,16,16,16);
 b.drawImage(disturbed,0,0);
 glow.addColorStop(0,'#ff1900cc');glow.addColorStop(1,'#ff140000');
 b.fillStyle=glow;b.fillRect(0,0,32,32);
 b.fillStyle='#ff2812';b.fillRect(13,13,6,6);
 b.fillStyle='#ffcb85';b.fillRect(15,15,2,2)
}
function drawGear(a,gear,tick,x,y){
 for(const b of gear.gravel||[])a.drawImage(gravel,Math.round((b.x-x)*3)-25,Math.round((b.y-y)*3)-18);
 for(const box of gear.boxes||[]){
  const u=Math.round((box.x-x)*3),v=Math.round((box.y-y)*3);
  a.fillStyle='#100e0b';a.fillRect(u-15,v-12,30,26);
  a.fillStyle='#74794b';a.fillRect(u-13,v-10,26,20);
  a.fillStyle='#c6c481';a.fillRect(u-13,v-10,26,3);
  a.fillStyle='#343828';a.fillRect(u-13,v-3,26,3);
  for(const stripe of [-10,7])a.fillRect(u+stripe,v-9,3,19);
  a.fillStyle='#ffdc78';a.fillRect(u-3,v-4,6,6)
 }
 for(const hint of gear.soilHints||[]){
  a.drawImage(hint.flash?flashing:disturbed,Math.round((hint.x-x)*3)-16,Math.round((hint.y-y)*3)-16)
 }
 for(const mine of gear.mines||[]){
  const u=Math.round((mine.x-x)*3),v=Math.round((mine.y-y)*3);
  a.fillStyle='#08070a';a.fillRect(u-11,v-6,22,14);
  a.fillStyle=paint[mine.side];a.fillRect(u-9,v-5,18,8);
  a.fillStyle='#313341';a.fillRect(u-6,v-8,12,10);
  a.fillStyle=tick>=mine.armed?'#ff3b18':'#ffd580';
  a.fillRect(u-3,v-7,6,5)
 }
}
function drawShell(a,u,v,d){
 const [dx,dy]=dirs[d];
 for(let i=6;i>0;i--){
  a.fillStyle=['','#ffe29b','#ee8a39','#b28d72aa','#937f7188','#75675b66','#655e5633'][i];
  a.fillRect(u-dx*i*5-i,v-dy*i*5-i,3+i,3+i)
 }
 a.save();a.translate(u,v);a.rotate(d*Math.PI/4);
 a.fillStyle='#5e4944';a.fillRect(-8,-5,15,10);
 a.fillStyle='#e7e1ce';a.fillRect(-7,-3,14,5);
 a.fillStyle='#ffbb47';a.fillRect(6,-2,4,4);
 a.restore()
}
export function scene(a,w,p,t,effects,gear=w){
 let x=Math.round(p.x*3)/3-VW/2,y=Math.round(p.y*3)/3-VH/2;
 if(cache.seed!==w.seed||cache.rev!==w.rev||x<cache.x||x>cache.x+16||y<cache.y||y>cache.y+18)build(w,Math.floor(x)-8,Math.floor(y)-8);
 a.drawImage(layer,Math.round((cache.x-x)*3),Math.round((cache.y-y)*3));
 drawTracks(a,w,x,y);
 drawGear(a,gear,w.tick,x,y);
 for(let o of w.players)if(o.alive){
   let u=(o.x-x)*3,v=(o.y-y)*3;
   tank(a,u,v,o.side,o.mark,o.d,56,o.moving,t);
   if(o.shield>w.tick){a.strokeStyle='#fff4c0';a.lineWidth=2;a.strokeRect(u-29,v-29,58,58)}
   if(o.name&&o.id!==p.id&&u>0&&u<720&&v>0&&v<405){
     a.save();a.font='21px "Jersey 10"';a.textAlign='center';a.lineWidth=4;a.strokeStyle='#120b08';a.fillStyle='#fff2cf';
     a.strokeText(o.name,u,v-33);a.fillText(o.name,u,v-33);a.restore()
   }
   if(o.dig&&o.moving){
    let [dx,dy]=dirs[o.d];
    for(let i=0;i<12;i++){
     let f=(t/240+i*.183)%1,b=(hash(i,Math.floor(t/150))-.5)*(39+f*35);
     a.fillStyle=['#a6531b','#ea9544','#74300f'][i%3];
     a.fillRect(u+(29-f*18)*dx-b*dy,v+(29-f*18)*dy+b*dx,4-f*2,4-f*2)
    }
   }
 }
 for(const s of w.shots){
  if(s.shell)drawShell(a,(s.x-x)*3,(s.y-y)*3,s.d);
  else shot(a,(s.x-x)*3,(s.y-y)*3,s.d,2.1)
 }
 for(let fx of effects){
  let dt=t-fx.born;
  if(fx.type==='fire'){
   if(!fx.shell&&dt<78){
    const o=w.players.find(o=>o.id===fx.id&&o.alive);
    if(o&&o.d===fx.d){
     const [dx,dy]=dirs[fx.d];
     shot(a,(o.x-x+dx*MUZZLE)*3,(o.y-y+dy*MUZZLE)*3,o.d,1.8*(1-dt/90))
    }
   }
   continue
  }
  if(fx.type==='impact'){
   const f=dt/380;
   if(f<1)for(let i=0;i<48;i++){
    const r=36*Math.sqrt(f)*hash(i,fx.n);
    a.fillStyle=f>.65?'#80645399':['#fff7b2','#ff8a21','#ff3915'][i%3];
    a.fillRect((fx.x-x)*3+Math.cos(i*2.4)*r,(fx.y-y)*3+Math.sin(i*2.4)*r,9-7*f,9-7*f)
   }
   continue
  }
  if(fx.rays){
   const f=dt/(fx.mine?2200:1270);
   if(f>=1)continue;
   // Fast hot core, broad sprays and scattered embers. Each particle
   // has its own velocity and lifetime, with no connected streaks.
   for(let j=0;j<810;j++){
    const [rayX,rayY]=fx.rays[j%fx.rays.length];
    const core=j<150;
    const scale=Math.sqrt(hash(j,fx.n))*(core?.44:1.55);
    const scatter=(hash(j,23)-.5)*.51;
    const dx=fx.impacts?fx.impacts.charCodeAt(2*j)-256:(rayX-rayY*scatter)*scale;
    const dy=fx.impacts?fx.impacts.charCodeAt(2*j+1)-256:(rayY+rayX*scatter)*scale;
    const travelMs=Math.max(60,blastDelay(Math.hypot(dx,dy))*1000/60);
    const k=Math.min(1,dt/travelMs);
    const age=dt/(travelMs+110+hash(j,61)*55);
    if(age>=1)continue;
    const size=Math.ceil((1-age)**.58*(fx.mine?1.4:1)*(core?6:1+hash(fx.n,j)*3.1))*3;
    a.fillStyle=core&&age<.56?['#fff7b2','#ffbd32','#fff1a1'][j%3]:
      age>.78?'#b82b0f':['#ff3011','#ff1804','#dc2109','#ff5422','#ff912e'][j%5];
    a.fillRect(3*Math.round(fx.x-x+dx*k),3*Math.round(fx.y-y+dy*k),size,size)
   }
   continue
  }
  const big=fx.type==='out',f=dt/(big?920:250),soil=fx.type==='soil';
  if(f>1||f<0)continue;
  for(let j=0;j<(big?245:12);j++){
   let rad=Math.sqrt(f)*(big?169:24)*hash(j,fx.n);
   a.fillStyle=soil?['#a64919','#ff963c','#8b411e'][j%3]:['#fed372','#ff6314','#ffeea5','#ff2d00'][j%4];
   a.fillRect((fx.x-x)*3+Math.cos(j*2.39)*rad,(fx.y-y)*3+Math.sin(j*2.39)*rad,(1-f)*(big?15:6),(1-f)*(big?15:6))
  }
 }
 if(w.status==='play')tremor(a,p,w.tick);
 if(p.alive&&p.power<=50)interference(a,t,p.power)
}
const tv=surface(180,101),noise=pixels(tv),snow=noise.createImageData(180,101);
let lastPhase=-1;
function interference(a,t,power){
 const level=(50-power)/50,phase=Math.floor(t/71);
 if(lastPhase!==phase){
  lastPhase=phase;
  for(let i=0;i<snow.data.length;i+=4){
   const v=Math.floor(Math.random()*226);
   snow.data[i]=snow.data[i+1]=snow.data[i+2]=v;snow.data[i+3]=255
  }
  noise.putImageData(snow,0,0)
 }
 const period=power<9?1550:2750;
 const drop=power<18&&(t%period)<(power<9?335:160);
 a.save();
 for(let j=0;j<3+level*14;j++){
  const y=hash(j,phase,151)*390|0;
  a.drawImage(a.canvas,0,y,720,8,Math.round((hash(j,phase)-.5)*(12+68*level)),y,720,8)
 }
 a.globalAlpha=drop?1:.13+.29*level;
 a.drawImage(tv,0,0,720,405);
 const y=(t*.21)%490-80;
 a.globalAlpha=drop?.85:.25+level*.38;
 a.drawImage(tv,0,0,180,14,0,y,720,12+level*36);
 a.fillStyle='#15161b';a.fillRect(0,y-6,720,5);
 a.globalAlpha=.22;for(let i=0;i<405;i+=4)a.fillRect(0,i,720,1);
 a.restore()
}
// The menu uses the actual terrain and sprites, with a separate, decorative map.
// Only the light effects and moving sprites need repainting between frames.
export function menuArt(c){
 const w=c.width,h=c.height,portrait=w<h,short=Math.min(w,h);
 const s=clamp(short/375,.7,1.8),unit=Math.max(2,Math.round(2*s));
 const rock=surface(w,h),a=pixels(rock),out=pixels(c);
 soil(a,0,0,w,h,912314,Math.round(2*s));
 const mask=surface(w,h),m=pixels(mask);
 m.fillStyle='#fff';m.strokeStyle='#fff';m.lineJoin='round';m.lineCap='round';
 function tunnel(width,...points){
  m.lineWidth=width*s;m.beginPath();
  for(const [x,y] of points)m.lineTo(x*w,y*h);
  m.stroke()
 }
 const lanes=[];
 if(portrait){
  tunnel(61,[-.12,.01],[.11,.145],[.73,.145],[.92,.28],[1.08,.28]);
  tunnel(34,[.43,.145],[.56,.055],[.56,-.1]);
  tunnel(36,[.13,.14],[.13,.38],[-.12,.5]);
  tunnel(28,[1.05,.46],[.92,.46],[.75,.56],[.75,.73],[.95,.87]);
  tunnel(62,[1.12,.99],[.86,.877],[.2,.877],[.04,.765],[-.1,.765]);
  tunnel(35,[.38,.88],[.38,.96],[.26,1.04]);
  tunnel(26,[-.1,.63],[.15,.63],[.26,.72]);
  lanes.push([.245,.145,.69,0],[.754,.877,.28,1]);
 }else{
  tunnel(59,[-.07,.05],[.093,.30],[.39,.30],[.56,.55],[.75,.55]);
  tunnel(60,[1.07,.97],[.91,.73],[.66,.73],[.42,.48],[.2,.48],[.05,.69],[-.08,.69]);
  tunnel(35,[.21,-.08],[.21,.16],[.31,.3],[.31,.6],[.18,.82],[.18,1.07]);
  tunnel(32,[.91,.73],[.91,.36],[.81,.20],[.68,.20],[.57,-.06]);
  tunnel(30,[.75,.55],[.83,.4],[.83,.22]);
  tunnel(25,[.72,1.1],[.72,.87],[.81,.73]);
  tunnel(33,[.05,.69],[.05,.84],[-.03,.96]);
  lanes.push([.135,.3,.34,0],[.854,.73,.65,1])
 }
 const data=m.getImageData(0,0,w,h).data;
 const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&data[4*(y*w+x)+3]>96;
 for(let y=0;y<h;y+=unit)for(let x=0;x<w;x+=unit){
  const n=hash(x,y,22),dx=Math.floor((hash(x>>3,y>>3)-.5)*unit*3);
  const X=x+dx,Y=y+Math.floor((hash(x>>2,y>>2,482)-.5)*unit*3);
  if(!inside(X,Y))continue;
  const edge=!inside(X,Y-unit)||!inside(X-unit,Y)||!inside(X+unit,Y)||!inside(X,Y+unit);
  a.fillStyle=edge?(n<.65?'#eb913e':'#c56826'):!inside(X,Y-3*unit)?'#994616':
   !inside(X,Y-5*unit)?'#582711':n<.013?'#2a1812':'#100b0b';
  a.fillRect(x,y,unit,unit)
 }
 const formations=portrait?[[.11,.044,16],[.83,.061,12],[.92,.357,24],[.055,.54,20],[.88,.655,15],[.095,.91,18],[.65,.975,22]]:
  [[.042,.405,20],[.146,.115,16],[.33,.79,24],[.126,.905,25],[.884,.10,28],[.96,.48,19],[.80,.908,21],[.715,.35,17]];
 formations.forEach(([u,v,r],i)=>{
  let x=u*w,y=v*h;
  for(let k=1;k<7;k++){
   let f=hash(k,i)*Math.PI*2;
   stone(a,x+Math.cos(f)*r*s*1.35,y+Math.sin(f)*r*s*1.25,s*r*(.1+hash(i,k)*.26),k+i*9)
  }
  stone(a,x,y,r*s,7+i*13)
 });
 const shade=a.createRadialGradient(w/2,h/2,short*.18,w/2,h/2,Math.max(w,h)*.69);
 shade.addColorStop(0,'#0e0706f8');shade.addColorStop(.58,'#16090765');shade.addColorStop(1,'#0d0606a0');
 a.fillStyle=shade;a.fillRect(0,0,w,h);
 // Pixel flecks in the soil catch the light near the open passages.
 for(let k=0;k<110;k++){
  const x=Math.floor(hash(k,187)*w),y=Math.floor(hash(k,915)*h);
  if(inside(x,y))continue;
  a.fillStyle=k%3?'#ffc16850':'#ffb435a0';
  a.fillRect(x,y,unit,unit);a.fillRect(x+unit*2,y+unit,unit,unit)
 }
 function glow(x,y,r,color){
  let g=out.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  out.fillStyle=g;out.fillRect(x-r,y-r,2*r,2*r)
 }
 return function paintMenu(time){
  out.drawImage(rock,0,0);
  for(const [u,v,target,team] of lanes){
   const sign=team?-1:1,phase=(time/1000+team*2.7)%5.4;
   const x=u*w+sign*Math.round(Math.sin(time/1400)*6*s),y=Math.round(v*h);
   const length=41*s,start=x+sign*length*.85,end=target*w;
   glow(x,y,54*s,team?'#68ff484f':'#0d7cff7b');
   tank(out,x,y,team,0,team?4:0,length,true,time);
   for(let j=0;j<3;j++){
    const t=(phase-.32*j)/.95;
    if(t<0||t>=1.2)continue;
    if(t<1){
     const px=Math.round(start+(end-start)*t);
     glow(px,y,13*s,'#ff401e99');shot(out,px,y,team?4:0,1.48*s)
    }else{
     const f=(t-1)*5;out.globalAlpha=1-f;
     glow(end,y,25*s,'#ff8523ae');
     for(let k=0;k<10;k++){
      out.fillStyle=k%2?'#ff4924':'#ffcd63';
      out.fillRect(Math.round(end+Math.cos(k*11)*f*17*s),Math.round(y+Math.sin(k*11)*f*19*s),unit,unit)
     }
     out.globalAlpha=1
    }
   }
  }
 }
}
