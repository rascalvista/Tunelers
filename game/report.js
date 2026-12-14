import {W,H,paint} from './engine.js?v=1.0.2';
export function report(w){
 if(w.status!=='end')throw Error('Zápas ještě běží');
 const runs=[];
 for(let i=0;i<w.g.length;){
  if(!w.g[i]){i++;continue}
  const start=i++,owner=w.owners[start];
  while(i%W&&w.g[i]&&w.owners[i]===owner)i++;
  runs.push(String.fromCharCode(65+start%W,65+Math.floor(start/W),65+i-start,65+owner))
 }
 return {runs:runs.join(''),bases:w.bases,rocks:w.rocks,craters:w.craters,players:w.players.map(({id,name,side,mark,x,y,kills,deaths,dug,alive})=>({id,name,side,mark,x,y,kills,deaths,dug,alive}))}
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
