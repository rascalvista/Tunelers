import {camera,view,patch,unpack,W,H,advance,dirs,dist,clamp} from './engine.js?v=1.0.11&hints=soil';
export function transmit(w,link,force=false){
 const p=camera(w,link.id),last=link.last;
 if(!p||link.dead)return;
 const time=performance.now();
 const moveWindow=!last||last.id!==p.id||dist(p,last)>15;
 if(force||moveWindow||last.blasts!==w.craters.length||last.rev!==w.rev&&time-last.at>=100){
  const center=moveWindow?p:last;
  const map=patch(w,link.id,center),stamp=map.x+'-'+map.y+'-'+map.r;
  if(force||link.stamp!==stamp){
    link.send({k:'ground',map});link.stamp=stamp;
  }
  link.last={id:p.id,blasts:w.craters.length,x:center.x,y:center.y,at:time,rev:w.rev}
 }
 const frame=view(w,link.id);
 // Send a compact local snapshot every 200 ms. Lost frames self-correct.
 if(force || moveWindow || w.tick%12===0 || link.trackRound!==w.round){
  frame.tracks=w.tracks.filter(t=>Math.abs(t.x-p.x)<135 && Math.abs(t.y-p.y)<83)
   .map(t=>[t.x,t.y,t.d,t.tick]);
  link.trackRound=w.round
 }
 link.send({k:'frame',frame,ack:link.ack||0,appliedSteps:w.tick-(link.inputTick??w.tick),pong:link.pong||0},!force)
}
export class Client {
 constructor(id,link){
  this.offsetX=0;this.offsetY=0;
  this.id=id;this.link=link;this.g=new Uint8Array(W*H);this.rev=0;this.history=[];this.seq=0;this.sent=0;this.previous='';this.burst=0;this.wasFiring=false;this.localFireAt=0;this.lastReply=0;this.rtt=0;this.start=performance.now()
 }
 ground(p){unpack(this.g,p);this.rev++;if(this.state)this.state.rev=this.rev}
 send(input,now){
  if(input.fire&&!this.wasFiring)this.burst++;
  this.wasFiring=input.fire;
  const key=input.dir+'-'+input.fire;
  if(now-this.sent>=45||this.previous!==key){
    this.previous=key;this.sent=now;
    this.link.send({k:'input',...input,n:++this.seq,time:now,burst:this.burst},true)
  }
 }
 receive({frame:f,ack,pong,appliedSteps},now){
  if(this.state&&(this.state.tick>=f.tick||this.state.seed!==f.seed))return false;
  this.start=now;
  if(pong>this.lastReply&&now>=pong){this.rtt=this.rtt?this.rtt*.8+(now-pong)*.2:now-pong;this.lastReply=pong}
  const old=this.state;
  if(!f.tracks)f.tracks=old?.round===f.round?old.tracks:[];
  if(!old||f.alive[this.id]!==old.alive[this.id]||f.round!==old.round)this.history=[];
  const me=f.players.find(p=>p.id===this.id);
  if(!me)return false;
  me.pulse=f.pulse;
  const predicted=old?.players.find(p=>p.id===this.id);
  this.history=this.history.filter(h=>h.n>=ack&&now-h.time<350);
  if(!old||old.craters.length!==f.craters.length)this.rev++;f.rev=this.rev;f.g=this.g;
  let offsetX=0,offsetY=0;
  if(me.alive&&f.status==='play'){
   // An acknowledgement identifies an input, not every future frame
   // rendered while that same input remains held.
   let consumed=Number.isFinite(appliedSteps)?appliedSteps*f.speed/60:Infinity;
   for(const h of this.history){
    let dt=h.dt;
    if(h.n===ack){
     const used=Math.min(dt,consumed);dt-=used;consumed-=used
    }
    if(dt>0)advance(f,me,h.dir,h.fire&&!f.saturated,dt)
   }
   if(predicted?.alive&&old.round===f.round&&old.status==='play'){
    const dx=predicted.x+this.offsetX-me.x,dy=predicted.y+this.offsetY-me.y;
    if(Math.hypot(dx,dy)<20){offsetX=dx;offsetY=dy}
   }
  }
  this.offsetX=offsetX;this.offsetY=offsetY;
  for(const p of f.players)if(p.id!==this.id){
    let before=old?.players.find(o=>o.id===p.id);
    p.tx=p.x;p.ty=p.y;
    if(before&&dist(before,p)<20){p.x=before.x;p.y=before.y}
  }
  this.state=f;return true
 }
 displayWorld(){
  const w=this.state;
  if(!w||(!this.offsetX&&!this.offsetY))return w;
  return {...w,players:w.players.map(p=>p.id===this.id?
   {...p,x:p.x+this.offsetX,y:p.y+this.offsetY}:p)}
 }
 predict(input,dt,now){
  const decay=Math.exp(-dt/.10);
  this.offsetX*=decay;this.offsetY*=decay;
  let w=this.state;if(!w||w.status!=='play'||now-this.start>240)return;
  const me=w.players.find(p=>p.id===this.id);
  dt*=w.speed;
  advance(w,me,input.dir,input.fire&&!w.saturated,dt);
  this.history.push({...input,dt,n:this.seq,time:now});
  if(this.history.length>32)this.history.shift();
  for(let p of w.players)if(p!==me){
    let f=clamp(dt*22,0,1);p.x+=(p.tx-p.x)*f;p.y+=(p.ty-p.y)*f
  }
  for(const s of w.shots){
   const distance=dt*(s.shell?95:174);
   s.x+=dirs[s.d][0]*distance;s.y+=dirs[s.d][1]*distance
  }
 }
}
