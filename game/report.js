import {tr} from './language.js?v=tunnelers';
import {W,H,paint} from './engine.js?v=gold-en';
export function report(w){
 if(w.status!=='end')throw Error(tr('Zápas ještě běží'));
 const runs=[],stages=[];
 const stage=i=>Math.ceil(w.openedAt[i]*240/Math.max(1,w.tick));
 for(let i=0;i<w.g.length;){
  if(!w.g[i]){i++;continue}
  const start=i++,owner=w.owners[start],at=stage(start);
  while(i%W&&w.g[i]&&w.owners[i]===owner&&stage(i)===at)i++;
  stages.push(String.fromCharCode(65+at));
  runs.push(String.fromCharCode(65+start%W,65+Math.floor(start/W),65+i-start,65+owner))
 }
 return {ticks:w.tick,frames:w.frames.join(''),stages:stages.join(''),runs:runs.join(''),bases:w.bases,rocks:w.rocks,craters:w.craters,players:w.players.map(({id,name,side,mark,x,y,kills,deaths,dug,alive})=>({id,name,side,mark,x,y,kills,deaths,dug,alive}))}
}
export const color=p=>p.mark?['#8adfff','#cbff82'][p.side]:paint[p.side];
export function drawReport(canvas,r,showRoutes=false){
 canvas.width=W;canvas.height=H;
 const a=canvas.getContext('2d');
 a.fillStyle='#61381f';a.fillRect(0,0,W,H);
 const palette=['#150e10',...r.players.map(color)];
 for(let i=0;i<r.runs.length;i+=4){
  const n=k=>r.runs.charCodeAt(i+k)-65;
  a.fillStyle=showRoutes?palette[n(3)]:palette[0];a.fillRect(n(0),n(1),n(2),1)
 }
 for(let k of r.rocks){
  a.fillStyle='#37343d';a.beginPath();a.arc(k.x,k.y,k.r,0,Math.PI*2);a.fill()
 }
 for(let b of r.bases){
  a.strokeStyle=b.neutral?'#c3c4ca':color(b);a.lineWidth=7;a.strokeRect(b.x-33,b.y-33,66,66)
 }
 for(let c of r.craters){
  a.strokeStyle=palette[c.id+1];a.lineWidth=5;a.beginPath();
  for(let d of [-1,1]){a.moveTo(c.x-10,c.y-d*10);a.lineTo(c.x+10,c.y+d*10)}a.stroke()
 }
 // Keep nearby final position labels apart and link them to the actual position.
 const tags=[];
 for(let p of r.players){
  let x=Math.max(26,Math.min(W-26,p.x)),y=Math.max(26,Math.min(H-26,p.y));
  const sign=y>H/2?-1:1;
  while(tags.some(t=>Math.abs(t.x-x)<50&&Math.abs(t.y-y)<50))y+=sign*50;
  tags.push({x,y});a.lineWidth=5;a.strokeStyle='#fff';a.beginPath();a.moveTo(p.x,p.y);a.lineTo(x,y);a.stroke();
  a.fillStyle='#110e12';a.fillRect(x-21,y-21,42,42);a.strokeStyle=color(p);a.strokeRect(x-21,y-21,42,42);
  a.fillStyle='white';a.font='bold 34px monospace';a.textAlign='center';a.fillText(p.id+1,x,y+12)
 }
}

export function moleIds(players){
 const best=Math.max(...players.map(p=>p.dug));
 return new Set(players.filter(p=>best>0&&p.dug===best).map(p=>p.id))
}

// Apply each strip only once. The moving dots are drawn on a separate layer.
export function replay(canvas,r,routes,done){
 if(!r.ticks||!r.stages||!r.frames){drawReport(canvas,r,routes);done();return null}
 const ground=document.createElement('canvas'),palette=['#150e10',...r.players.map(color)];
 const buckets=Array.from({length:241},()=>[]);
 for(let i=0;i<r.stages.length;i++)buckets[r.stages.charCodeAt(i)-65].push(i*4);
 canvas.width=W;canvas.height=H;
 const a=canvas.getContext('2d'),g=ground.getContext('2d');
 let at=-1,tinted,request;
 const start=performance.now(),duration=12000,stride=2*r.players.length;
 function frame(now){
  const progress=Math.min(1,Math.max(0,(now-start)/duration));
  if(progress===1){
   drawReport(canvas,r,routes());done();return
  }
  if(tinted!==routes()){
   tinted=routes();at=-1;
   drawReport(ground,{...r,runs:'',players:[],craters:[]})
  }
  while(at<Math.floor(progress*240)){
   for(const i of buckets[++at]){
    const n=k=>r.runs.charCodeAt(i+k)-65;
    g.fillStyle=palette[tinted?n(3):0];g.fillRect(n(0),n(1),n(2),1)
   }
  }
  a.drawImage(ground,0,0);
  const tick=progress*r.ticks,f=tick/12;
  for(const p of r.players){
   const i=Math.floor(f)*stride+2*p.id;
   let x=r.frames.charCodeAt(i)-65,y=r.frames.charCodeAt(i+1)-65;
   if(!(x>=0))continue;
   const dx=r.frames.charCodeAt(i+stride)-65-x,dy=r.frames.charCodeAt(i+stride+1)-65-y;
   if(Math.hypot(dx,dy)<40){x+=dx*(f%1);y+=dy*(f%1)}
   a.fillStyle=color(p);a.strokeStyle='#fff';a.lineWidth=3;
   a.beginPath();a.arc(x,y,12,0,2*Math.PI);a.fill();a.stroke()
  }
  for(const c of r.craters){
   const age=(progress-c.tick/r.ticks)*duration;
   if(age<0||age>400)continue;
   a.globalAlpha=1-age/400;a.strokeStyle='#ffba46';a.lineWidth=9;
   a.beginPath();a.arc(c.x,c.y,10+age*.13,0,2*Math.PI);a.stroke();a.globalAlpha=1
  }
  request=requestAnimationFrame(frame)
 }
 frame(start);
 return ()=>cancelAnimationFrame(request)
}
