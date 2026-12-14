const sheet=new Image();
sheet.src=new URL('./hangar.webp',import.meta.url).href;
const durations=[870,720,480,380,420,460,680,550,450,700,780];
export const introDuration=durations.reduce((sum,n)=>sum+n,0);
const prepared=new Map();
const barrelAreas={0:[.47,.38,.16,.17],6:[.29,.21,.18,.16],7:[.52,.13,.22,.21]};
function frames(side,mark){
 if(!sheet.complete||!sheet.naturalWidth)return null;
 const key=side+':'+mark;
 if(prepared.has(key))return prepared.get(key);
 const atlas=document.createElement('canvas');
 atlas.width=sheet.width;atlas.height=sheet.height;
 const ctx=atlas.getContext('2d');ctx.drawImage(sheet,0,0);
 if(side||mark){
  const image=ctx.getImageData(0,0,atlas.width,atlas.height),p=image.data;
  for(let i=0;i<p.length;i+=4){
   const r=p[i],g=p[i+1],b=p[i+2];
   if(b<=r+2||b<=g+1)continue;
   const x=(i/4)%atlas.width,y=Math.floor(i/4/atlas.width);
   const area=mark&&barrelAreas[Math.floor(x/480)+3*Math.floor(y/240)];
   const u=x%480/480,v=y%240/240;
   const gold=area&&u>=area[0]&&u<area[0]+area[2]&&v>=area[1]&&v<area[1]+area[3];
   if(!gold&&!side)continue;
   const brightness=Math.min(250,Math.round((b+8)*(side===2?1.83:1.43)));
   const palette=gold?[1,.77,.15]:[[.2,.49,1],[.29,.94,.18],[1,.09,.07],[.79,.29,1]][side];
   for(let c=0;c<3;c++)p[i+c]=brightness*palette[c]+r*.12
  }
  ctx.putImageData(image,0,0)
 }
 prepared.set(key,atlas);return atlas
}
export function drawIntro(canvas,ms,side,mark){
 const ctx=canvas.getContext('2d'),atlas=frames(side,mark);
 ctx.fillStyle='#100b09';ctx.fillRect(0,0,720,360);
 if(!atlas)return -1;
 let shot=0,t=Math.max(0,ms);
 while(shot<10&&t>=durations[shot])t-=durations[shot++];
 const f=Math.min(1,t/durations[shot]),ease=f*f*(3-2*f);
 const zoom=1.015+.043*ease,size=480/zoom;
 const jolt=shot===3?Math.sin(f*22)*4*Math.exp(-f*6):shot>=6&&shot<=9?Math.sin(ms*.085)*.75:0;
 const pan=(480-size)*(.32+.28*ease);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(atlas,shot%3*480+pan,Math.floor(shot/3)*240+(240-size/2)/2+jolt,size,size/2,0,0,720,360);
 // The lid swings down around its rear hinge. Use the painted
 // closed hatch for its upper surface as it turns towards the lens.
 if(shot===1&&f>.3){
  const closing=(f-.3)/.7,angle=closing*closing*Math.PI*.85;
  const height=-Math.cos(angle)*104;
  ctx.save();ctx.translate(337,125);
  if(Math.abs(height)>1){
   ctx.scale(1,height/104);
   ctx.beginPath();ctx.ellipse(0,104,143,104,0,0,Math.PI*2);ctx.clip();
   if(height<0){ctx.fillStyle='#211c1a';ctx.fillRect(-145,0,290,208)}
   else ctx.drawImage(atlas,57,240+28,344,105,-143,0,286,208)
  }
  ctx.restore()
 }
 // Panel lights energize in sequence, exhaust puffs rise and disperse.
 if(shot===5){
  ctx.fillStyle='rgba(16,10,5,'+(.78*(1-ease))+')';ctx.fillRect(0,0,720,360)
 }
 if(shot===6||shot===9){
  for(let i=0;i<16;i++){
   const age=(f*1.6+i*.071)%1;
   const x=(shot===6?92:264)-age*90+Math.sin(i*9+age*4)*10;
   const y=(shot===6?148:143)-age*58;
   ctx.fillStyle='rgba(180,137,94,'+(.28*(1-age))+')';
   const n=4+age*14;ctx.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,n,n)
  }
 }
 if(shot===7){
  ctx.globalCompositeOperation='screen';
  ctx.fillStyle='rgba(255,176,49,'+(.10*Math.sin(f*Math.PI))+')';ctx.fillRect(0,0,720,360);
  ctx.globalCompositeOperation='source-over'
 }
 const fade=shot===0?1-Math.min(1,f*4):shot===10?Math.max(0,(f-.7)/.3):0;
 if(fade){ctx.fillStyle='rgba(10,7,5,'+fade+')';ctx.fillRect(0,0,720,360)}
 return shot
}
