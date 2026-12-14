// Coordinates are in metres. The tank's nose points towards negative Z.
export const introDuration=4600;
const TAU=Math.PI*2;
const armor=[[43,81,138],[52,109,55],[178,39,33],[109,61,143]];
const steel=[83,76,71],track=[54,50,48],rubber=[32,29,30],brass=[167,116,57];
const clamp=x=>Math.max(0,Math.min(1,x));
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>v.map(n=>n/(Math.hypot(...v)||1));
const light=unit([-3,6,-3]);
const buffer=document.createElement('canvas');
buffer.width=360;buffer.height=180;
const depth=new Float32Array(360*180);
const g=buffer.getContext('2d',{alpha:false});
let lastKey='';
export function drawIntro(canvas,ms,side=0,mark=0){
 const t=Math.max(0,ms)/1000,shot=t<1.38?0:t<3.12?1:2;
 // The sound switches on the exact exposure where the lid lands.
 const cue=t<2.66?0:t<3.12?1:2;
 const key=[Math.floor(ms/40),side,mark].join('/');
 if(key===lastKey)return cue;
 lastKey=key;
 const paint=armor[side]||armor[0],faces=[];
 const close=clamp((t-1.6)/1.06);
 const lid=(1-close**1.65)*1.46;
 const eye=shot===0?[5.8,3.55,-6.9]:shot===1?[1.48,3.98,-2.36]:[-2.2,2.38,6.35];
 const aim=shot===1?[0,2.28,-.04]:[0,1.08,-.14];
 const forward=unit(minus(aim,eye)),right=unit(cross([0,1,0],forward)),up=cross(forward,right);
 const barrelColor=mark?brass:paint;
 const lens=[268,315,255][shot];
 const project=p=>{const d=minus(p,eye),z=dot(d,forward);return [180+lens*dot(d,right)/z,92-lens*dot(d,up)/z,z,...p]};
 function face(points,col,glow=0){
  const pp=points.map(project);
  if(pp.some(p=>p[2]<.16))return;
  const n=unit(cross(minus(points[1],points[0]),minus(points[2],points[0])));
  if(dot(n,minus(eye,points[0]))<0)n.forEach((v,i)=>n[i]=-v);
  const k=.49+.68*Math.max(0,dot(n,light))+glow;
  const rgb=col.map((v,i)=>Math.min(255,v*k*(i===0?1.12:i===2?.94:1)));
  faces.push({pp,rgb,metal:col===paint||col===steel||col===barrelColor,earth:col[0]-col[1]>23&&col[0]<100})

 }
 function prism(bottom,top,col){
  face(top,col);
  for(let i=0;i<bottom.length;i++){const j=(i+1)%bottom.length;face([bottom[i],bottom[j],top[j],top[i]],col)}
 }
 function ring(x,y,z,w,l,cut){
  return [[-w+cut,-l],[w-cut,-l],[w,-l+cut],[w,l-cut],[w-cut,l],[-w+cut,l],[-w,l-cut],[-w,-l+cut]].map(([a,b])=>[x+a,y,z+b])
 }
 function block(x,y,z,w,h,l,c,cut=.025){
  cut=Math.min(cut,w/3,l/3);prism(ring(x,y,z,w,l,cut),ring(x,y+h,z,w,l,cut),c)
 }
 function tube(start,end,r1,r2,c,count=12){
  const axis=unit(minus(end,start)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const rim=(p,r)=>Array.from({length:count},(_,i)=>p.map((n,j)=>n+r*(u[j]*Math.cos(i*TAU/count)+v[j]*Math.sin(i*TAU/count))));
  prism(rim(start,r1),rim(end,r2),c,count)
 }
 g.fillStyle='#160f10';g.fillRect(0,0,360,180);
 // Layered courses of earth and steel portal with a solid earth face beyond.
 for(let row=0;row<8;row++)for(let i=-6;i<=6;i++){
  const x=i*1.35+(row%2)*.65,z=(shot===2?-6.5:6.5)+.22*Math.sin(i*17+row*7);
  const tone=42+((i*i+row*17+66)%21);
  block(x,row*.66,z,.69,.66,.23,[tone+18,tone*.73,tone*.49],.11)
 }
 const back=shot===2?-1:1;
 for(let s of [-1,1]){
  block(s*2.7,0,back*5.55,.24,4.35,.31,steel);
  for(let i=0;i<6;i++)block(s*2.7,.3+i*.63,back*5.23,.25,.13,.06,i%2?steel:brass);
  block(s*2.7,3.15,back*5.17,.16,.13,.045,[255,173,68])
 }
 block(0,4.08,back*5.5,2.9,.35,.32,steel);
 for(let i=0;i<6;i++)for(const side of [-1,1]){
  const x=side*(3.25+i*.64);
  block(x,0,back*5.74,.22,4.7,.25,[58,51,50]);
  for(let j=0;j<5;j++)block(x,j*.9+.2,back*5.44,.15,.035,.05,brass)
 }
 // Recessed amber worklights and a ribbed side wall frame the hangar.
 const wallX=shot===2?5.8:-5.8;
 for(let j=-5;j<=5;j++){
  block(wallX,0,j*1.35,.17,4.7,.67,[58,48,42],.06);
  block(wallX-Math.sign(wallX)*.22,0,j*1.35,.14,4.7,.09,steel);
  if(j%3===0){
   const lx=wallX-Math.sign(wallX)*.43;
   block(lx,2.77,j*1.35,.11,.44,.30,track);
   block(lx-Math.sign(wallX)*.13,2.86,j*1.35,.04,.21,.23,[255,159,62])
  }
 }
 // Floor plates are drawn before the vehicle to keep contact shadows attached.
 function floor(points,color){
  const pp=points.map(project);if(pp.some(p=>p[2]<=.1))return;
  g.fillStyle=color;g.beginPath();pp.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()
 }
 for(let z=-6;z<6;z++)for(let x=-5;x<5;x++)
  floor([[x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1]],(x+z)%2?'#3b2b23':'#413027');
 floor(ring(.12,.01,.08,1.55,2.13,.37),'#1c1514');
 for(const s of [-1,1]){
  const X=s*1.12;
  block(X,.11,0,.32,.78,1.84,rubber,.28);
  for(let i=-2;i<=2;i++){
   const z=i*.65;
   tube([X,.5,z],[X+s*.335,.5,z],.342,.342,track);
   tube([X+s*.339,.5,z],[X+s*.352,.5,z],.22,.21,steel);
   tube([X+s*.358,.5,z],[X+s*.38,.5,z],.077,.072,brass,8)
  }
  for(let i=0;i<15;i++){
   const z=-1.74+i*.247;
   block(X,.88,z,.333,.085,.097,track);
   block(X,.06,z,.333,.075,.097,track)
  }
  for(const end of [-1,1])for(let i=0;i<5;i++)
   block(X,.19+i*.14,end*(1.79+.085*Math.sin(i*Math.PI/4)),.329,.094,.082,steel)
 }
 prism(ring(0,.62,0,1.12,1.81,.32),ring(0,1.37,0,1.28,1.63,.37),paint);
 block(0,1.37,.02,1.27,.09,1.63,paint,.32);
 for(const s of [-1,1]){
  block(s*1.13,1.13,.06,.36,.13,1.81,paint,.12);
  block(s*.78,1.04,-1.69,.2,.26,.12,steel);
  block(s*.78,1.09,-1.828,.14,.15,.025,[255,195,99]);
  block(s*.86,.98,1.72,.12,.12,.045,[128,40,25]);
  tube([s*.76,1.43,1.21],[s*.76,1.68,1.35],.105,.105,steel)
 }
 for(let i=0;i<7;i++)block(0,1.472,.94+i*.09,.53,.024,.021,track);
 prism(ring(0,1.47,-.22,.87,.91,.32),ring(0,2.06,-.22,.68,.71,.26),paint);
 const barrel=mark?brass:paint;
 tube([0,1.78,-.91],[0,1.78,-1.46],.29,.21,barrel);
 tube([0,1.78,-1.44],[0,1.78,-2.06],.185,.177,barrel);
 tube([0,1.78,-2.06],[0,1.78,-2.074],.119,.12,[19,17,17]);
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const z=-1.24+i*.41;
   tube([side*1.12,1.255,z],[side*1.12,1.28,z],.05,.043,steel,6)
  }
  block(side*.51,1.465,-1.23,.20,.045,.13,steel,.025);
  block(side*.53,1.47,.74,.19,.05,.08,track);
 }
 for(let i=0;i<6;i++)block(-.62+i*.245,.88,1.745,.075,.05,.033,steel);
 // A circular hatch on a fixed transverse hinge. Both sides, rim, bolts
 // and lifting handle share the same rigid rotation around that axle.
 const R=.47,hy=2.09,hz=.42;
 const pivot=(x,y,z)=>[x,hy+y*Math.cos(lid)-z*Math.sin(lid),hz+y*Math.sin(lid)+z*Math.cos(lid)];
 const circle=(r,y)=>Array.from({length:32},(_,i)=>[r*Math.cos(i*TAU/32),y,-R+r*Math.sin(i*TAU/32)]);
 const fixed=circle(R,0).map(([x,,z])=>[x,hy+.004,hz+z]);
 for(let i=0;i<32;i++){
  const j=(i+1)%32,outer=k=>[fixed[k][0]*1.14,hy+.012,hz-R+(fixed[k][2]-hz+R)*1.14];
  face([fixed[i],fixed[j],outer(j),outer(i)],steel)
 }
 face(fixed,[14,13,16]);
 const lower=circle(R,.025).map(v=>pivot(...v)),upper=circle(R,.10).map(v=>pivot(...v));
 face(lower,[64,56,47]);prism(lower,upper,paint);
 tube([-.29,hy+.035,hz],[.29,hy+.035,hz],.067,.067,steel);
 for(let i=0;i<8;i++){
  const a=i*TAU/8,x=.38*Math.cos(a),z=-R+.38*Math.sin(a);
  tube(pivot(x,.101,z),pivot(x,.12,z),.023,.022,steel,6)
 }
 for(const x of [-.135,.135])tube(pivot(x,.1,-.60),pivot(x,.20,-.60),.023,.023,steel,8);
 tube(pivot(-.15,.20,-.60),pivot(.15,.20,-.60),.027,.027,steel,8);
 // Z-buffered faces keep the hatch aperture and the hinge correctly
 // occluded. Texture is sampled in world space so chips rotate with steel.
 const target=g.getImageData(0,0,360,180),pixels=target.data;
 depth.fill(0);
 function triangle(a,b,c,material){
  const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(Math.abs(area)<.002)return;
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(359,Math.ceil(Math.max(a[0],b[0],c[0])));
  const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(179,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const u=((x+.5-a[0])*(c[1]-a[1])-(y+.5-a[1])*(c[0]-a[0]))/area;
   const v=((b[0]-a[0])*(y+.5-a[1])-(b[1]-a[1])*(x+.5-a[0]))/area,w=1-u-v;
   if(u<0||v<0||w<0)continue;
   const iz=w/a[2]+u/b[2]+v/c[2],i=y*360+x;
   if(iz<=depth[i])continue;
   depth[i]=iz;
   const X=(w*a[3]/a[2]+u*b[3]/b[2]+v*c[3]/c[2])/iz;
   const Y=(w*a[4]/a[2]+u*b[4]/b[2]+v*c[4]/c[2])/iz;
   const Z=(w*a[5]/a[2]+u*b[5]/b[2]+v*c[5]/c[2])/iz;
   const hash=(f)=>{let h=Math.imul(Math.floor(X*f),73856093)^Math.imul(Math.floor(Y*f),19349663)^Math.imul(Math.floor(Z*f),83492791);h=Math.imul(h^(h>>>16),73244475);return (h>>>0)/4294967296};
   const fine=hash(81),grain=hash(22),patch=hash(7);
   const variation=material.earth?.72+.40*patch+.23*grain:.91+.10*grain+.06*fine+.05*patch;
   const nick=material.metal&&grain>.985&&fine>.52;
   const warmth=material.earth?8:4;
   pixels[i*4]=material.rgb[0]*variation+(nick?52:0)+warmth;
   pixels[i*4+1]=material.rgb[1]*variation+(nick?36:0);
   pixels[i*4+2]=material.rgb[2]*variation+(nick?16:0)
  }
 }
 for(const material of faces){
  const pp=material.pp;for(let i=1;i<pp.length-1;i++)triangle(pp[0],pp[i],pp[i+1],material)
 }
 g.putImageData(target,0,0);
 // Low beams warm the soil just ahead of the stationary tank.
 if(shot===2){
  const ignition=clamp((t-3.46)*4);
  for(const s of [-1,1]){
   const [x,y]=project([s*.91,1.08,-6.1]);
   const glow=g.createRadialGradient(x,y,1,x,y,32);
   glow.addColorStop(0,'rgba(255,168,54,'+.38*ignition+')');glow.addColorStop(1,'rgba(245,132,34,0)');
   g.fillStyle=glow;g.fillRect(x-32,y-32,64,64)
  }
 }
 // Exhaust drifts upwards in the last, stationary rear view.
 if(shot===2)for(let i=0;i<18;i++){
  const age=(t-3.12-i*.105);if(age<0||age>1.1)continue;
  const [x,y]=project([-.76-.14*age,1.69+age*.64,1.36+age*.55]);
  const r=1+age*3;
  g.fillStyle='rgba(186,159,127,'+(.34*(1-age/1.1))+')';
  g.fillRect(Math.round(x-r),Math.round(y-r),Math.ceil(2*r),Math.ceil(1.6*r))
 }
 const fade=Math.max(clamp(1-t/.20),clamp((t-4.43)/.17));
 if(fade){g.fillStyle='rgba(12,9,10,'+fade+')';g.fillRect(0,0,360,180)}
 const out=canvas.getContext('2d');out.imageSmoothingEnabled=false;out.drawImage(buffer,0,0,canvas.width,canvas.height);
 return cue
}
