import {camera,view,patch,unpack,W,H,advance,dirs,dist,clamp} from './engine.js?v=1.0.0';
export function transmit(w,link,force=false){
 const p=camera(w,link.id),last=link.last;
 if(!p||link.dead)return;
 const time=performance.now();
 if(force||!last||last.id!==p.id||last.blasts!==w.craters.length||dist(p,last)>15||last.rev!==w.rev&&time-last.at>=100){
  const map=patch(w,link.id),stamp=map.x+'-'+map.y+'-'+map.r;
  if(force||link.stamp!==stamp){
    link.send({k:'ground',map});link.stamp=stamp;
  }
  link.last={id:p.id,blasts:w.craters.length,x:p.x,y:p.y,at:time,rev:w.rev}
 }
 const frame=view(w,link.id);
 link.send({k:'frame',frame,ack:link.ack||0,pong:link.pong||0},!force)
}
export class Client {
 constructor(id,link){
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
 receive({frame:f,ack,pong},now){
  if(this.state&&(this.state.tick>=f.tick||this.state.seed!==f.seed))return false;
  this.start=now;
  if(pong>this.lastReply&&now>=pong){this.rtt=this.rtt?this.rtt*.8+(now-pong)*.2:now-pong;this.lastReply=pong}
  const old=this.state;
  if(!old||f.alive[this.id]!==old.alive[this.id]||f.round!==old.round)this.history=[];
  const me=f.players.find(p=>p.id===this.id);
  if(!me)return false;
  const predicted=old?.players.find(p=>p.id===this.id);
  this.history=this.history.filter(h=>h.n>ack&&now-h.time<260);
  if(!old||old.craters.length!==f.craters.length)this.rev++;f.rev=this.rev;f.g=this.g;
  if(me.alive&&f.status==='play'){
   for(let h of this.history)advance(f,me,h.dir,h.fire&&!f.saturated,h.dt);
   if(predicted?.alive&&old.round===f.round&&dist(me,predicted)<6){
    me.x=predicted.x*.74+me.x*.26;me.y=predicted.y*.74+me.y*.26
   }
  }
  for(const p of f.players)if(p.id!==this.id){
    let before=old?.players.find(o=>o.id===p.id);
    p.tx=p.x;p.ty=p.y;
    if(before&&dist(before,p)<20){p.x=before.x;p.y=before.y}
  }
  this.state=f;return true
 }
 predict(input,dt,now){
  let w=this.state;if(!w||w.status!=='play'||now-this.start>240)return;
  const me=w.players.find(p=>p.id===this.id);
  dt*=w.speed;
  advance(w,me,input.dir,input.fire&&!w.saturated,dt);
  this.history.push({...input,dt,n:this.seq,time:now});
  if(this.history.length>32)this.history.shift();
  for(let p of w.players)if(p!==me){
    let f=clamp(dt*22,0,1);p.x+=(p.tx-p.x)*f;p.y+=(p.ty-p.y)*f
  }
  for(let s of w.shots){s.x+=dirs[s.d][0]*dt*174;s.y+=dirs[s.d][1]*dt*174}
 }
}
