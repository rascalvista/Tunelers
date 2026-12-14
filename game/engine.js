export const MAX_SHOTS=6;
export const BARREL=.7, MUZZLE=(.54+.44*BARREL)*56/3;
export const DRAIN=1.1*1.15;
export const W=1500,H=844,VW=240,VH=135,R=8,STEP=1/60;
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const dirs=Array.from({length:8},(_,d)=>[Math.cos(d*Math.PI/4),Math.sin(d*Math.PI/4)]);
export const angle=(x,y)=>(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8;
export const speeds=[.77,1,1.3,1.65];
export const names=['Modrá','Zelená','Červená','Fialová'];
export const paint=['#308bff','#62df30','#ff5151','#d07aff'];
export const sides=['Modří','Zelení','Červení','Fialoví'];
const rand=(a,b)=>a+Math.random()*(b-a);

export const inside=(a,b,k=0)=>Math.abs(a.x-b.x)<VW/2+k&&Math.abs(a.y-b.y)<VH/2+k;
export function nearBase(p,b,r=29){return Math.max(Math.abs(p.x-b.x),Math.abs(p.y-b.y))<=r}
const GATE=13, INNER=30, OUTER=35;
export function wall(x,y,r=0){
 const u=Math.abs(x),v=Math.abs(y);
 return u<=OUTER+r&&v<=OUTER+r&&(u>=INNER-r||v>=INNER-r&&u>=GATE-r)
}
function carved(g,x,y){return x>=0&&y>=0&&x<W&&y<H&&g[(y|0)*W+(x|0)]===1}
export const EDGE=12;
export function rim(seed){
 const stones=[];
 function side(length,vertical,flip){
  for(let i=0;i<length+12;i+=14){
   let n=(Math.imul(i+11+seed+flip*731+vertical*957,1597334677)>>>0);
   let h=flip?(vertical?W:H)-3:3;
   stones.push({x:vertical?h:i,y:vertical?i:h,r:12+n%8,edge:true});
  }
 }
 for(let flip=0;flip<2;flip++){side(W,0,flip);side(H,1,flip)}
 return stones
}
export function fits(w,x,y,r=R){
 if(x<EDGE+r||y<EDGE+r||x>W-EDGE-r||y>H-EDGE-r)return false;
 if(w.bases.some(b=>wall(x-b.x,y-b.y,r)))return false;
 return !w.rocks.some(k=>Math.abs(k.x-x)<k.r+r&&(x-k.x)**2+(y-k.y)**2<(k.r+r)**2);
}
export function advance(w,p,d,fire,dt) {
 if(d<0||!p.alive){p.dig=false;p.moving=false;return}
 const [dx,dy]=dirs[d];p.d=d;
 p.dig=!carved(w.g,p.x+dx*12,p.y+dy*12);
 const amount=dt*(p.dig?fire?44:23:69);
 // Use short steps for long prediction frames as well as regular game ticks.
 const steps=Math.max(1,Math.ceil(amount/2)),stride=amount/steps;
 p.moving=false;
 for(let i=0;i<steps;i++){
  let nx=p.x+dx*stride,ny=p.y+dy*stride;
  if(d!==0&&d!==4)for(const b of w.bases){
   const x=p.x-b.x,y=p.y-b.y,u=Math.abs(x),v=Math.abs(y);
   if(u>INNER-R||v<INNER-2*R||v>OUTER+2*R)continue;
   const inward=y*dy<0;
   const gap=inward?v-(OUTER+R):INNER-R-v;
   // Ease a straight approach toward the nearest clear lane, preserving speed.
   if((d===2||d===6)&&gap>=0&&u<=GATE&&u>GATE-R-1){
    const shift=Math.min(u-(GATE-R-1),stride*.8);
    nx=p.x-Math.sign(x)*shift;
    ny=p.y+dy*Math.sqrt(stride*stride-shift*shift)
   }
   if(wall(nx-b.x,ny-b.y,R)){
    // Slide along the face toward the opening, then along the jamb.
    if(u<GATE-R)nx=p.x;
    else if(Math.abs(nx-b.x)<u-1e-8)ny=p.y
   }
   break
  }
  if(!fits(w,nx,ny)||w.players.some(o=>o.id!==p.id&&o.alive&&(o.x-nx)**2+(o.y-ny)**2<15**2))break;
  if(nx===p.x&&ny===p.y)break;
  p.x=nx;p.y=ny;p.moving=true
 }
 if(!p.moving)p.dig=false;
}
export function carve(g,x,y,r=10.7,rocks=[],bases=[],owners,owner){
 let changed=false;
 for(let j=Math.max(EDGE,Math.ceil(y-r));j<=Math.min(H-1-EDGE,y+r);j++){
   let span=Math.sqrt(r*r-(y-j)**2);
   for(let i=Math.max(EDGE,Math.ceil(x-span));i<=Math.min(W-1-EDGE,x+span);i++){
     let n=j*W+i;if(!g[n]&&!bases.some(b=>wall(i-b.x,j-b.y))&&!rocks.some(k=>(i-k.x)**2+(j-k.y)**2<=k.r*k.r)){g[n]=1;if(owners&&owner){owners[n]=owner.id+1;owner.dug++}changed=true}
   }
 }
 return changed;
}
export function arena(count=4,teams=false,speed=1,bots=[],seed=Math.floor(Math.random()*1e7),limit=0,labels=[]){
 if(limit)teams=false;
 const spacing=rand(count===2?360:250,count===2?520:355);
 const w={limit,owners:new Uint8Array(W*H),seed,g:new Uint8Array(W*H),rocks:[],craters:[],bases:[],players:[],shots:[],events:[],clock:0,tick:0,speed:speeds[speed],teams:teams&&count===4,
  scores:Array(teams&&count===4?2:count).fill(0),round:1,status:'play',wait:0,winner:-1,rev:1,serial:0};
 for(let i=0;i<count;i++){
  let b,attempts=0;
  do{b={id:i,x:Math.floor(rand(90,W-90)),y:Math.floor(rand(92,H-92)),side:w.teams?i>>1:i,mark:w.teams?i%2:0};attempts++}
  while(w.bases.some(u=>dist(b,u)<Math.max(240,spacing-Math.floor(attempts/35)*20)));
  b.neutral=!!limit;w.bases.push(b);
  for(let dy=-35;dy<=35;dy++)for(let dx=-35;dx<=35;dx++)if(!wall(dx,dy))w.g[(b.y+dy)*W+b.x+dx]=1;
  w.players.push({id:i,side:b.side,mark:b.mark,name:labels[i]||((bots.includes(i)?"Bot ":"Hráč ")+(i+1)),kills:0,deaths:0,dug:0,bot:bots.includes(i)});
 }
 // Irregular chains separated by diggable soil. Leave a safety zone around every base.
 for(let i=0;i<19;i++){
  const group=[];
  let x=rand(65,W-65),y=rand(65,H-65),d=rand(0,Math.PI*2);
  const count=i<6?1:i<14?3:6;
  for(let j=0;j<count;j++){
   let k={x:Math.round(x),y:Math.round(y),r:Math.floor(rand(10,21))};
   if(x<40||x>W-40||y<40||y>H-40||w.bases.some(b=>dist(b,k)<96)||w.rocks.some(b=>dist(b,k)<62))break;
   group.push(k);d+=rand(-.85,.85);x+=Math.cos(d)*(k.r+5);y+=Math.sin(d)*(k.r+5)
  }
  if(!group.length){i--;continue}
  w.rocks.push(...group)
 }
 w.rocks.push(...rim(seed));
 reset(w);
 return w;
}
function reset(w){
 w.shots=[];w.events=[];w.status='play';w.wait=0;w.winner=-1;
 for(const p of w.players)spawn(p,w.bases[p.id]);
}
function spawn(p,b){
  Object.assign(p,{watch:null,shield:0,x:b.x,y:b.y,d:b.y<H/2?2:6,alive:true,hp:100,power:100,cool:0,input:{dir:-1,fire:false},tap:false,moving:false,dig:false,brain:{at:0,visits:new Set(),trail:0,goal:null,seen:null,until:0,avoid:0,returning:false}});
}
function ai(w,p){
 const b=p.brain,t=w.clock;
 if(t<b.at)return;
 b.at=t+rand(.11,.23);
 const home=w.limit?w.bases.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b):w.bases[p.id];
 let enemy=w.players.filter(e=>e.side!==p.side&&e.alive&&inside(p,e)).sort((a,c)=>dist(a,p)-dist(c,p))[0];
 if(enemy&&!b.contact){b.react=t+rand(.22,.48);b.contact=true}
 if(!enemy)b.contact=false;
 if(enemy){b.seen={x:enemy.x,y:enemy.y};b.until=t+3.5}
 if(p.power<30||p.hp<30&&dist(p,home)<160&&!enemy)b.returning=true;
 if(b.returning&&p.power>91&&p.hp>94)b.returning=false;
 if(b.returning&&nearBase(p,home,12)){p.input={dir:-1,fire:false};return}
 // Explore nearby unvisited sectors. Only react to evidence inside this view.
 const cell=(x,y)=>Math.floor(x*8/W)+8*Math.floor(y*6/H);
 b.visits.add(cell(p.x,p.y));
 if(!enemy&&!b.returning&&t>b.trail){
  b.trail=t+2;
  let candidates=[];
  for(let y=-60;y<=60;y+=10)for(let x=-110;x<=110;x+=10){
    let xx=p.x+x,yy=p.y+y;
    if(Math.hypot(x,y)>52&&!b.visits.has(cell(xx,yy))&&carved(w.g,xx,yy))candidates.push({x:xx,y:yy})
  }
  if(candidates.length){b.goal=candidates[Math.random()*candidates.length|0];b.timeout=t+5}
 }
 if(!b.goal||dist(p,b.goal)<20||t>b.timeout){
   let best=Infinity,goal;
   for(let j=0;j<6;j++)for(let i=0;i<8;i++){
     if(b.visits.has(j*8+i))continue;
     let q={x:(i+.5)*W/8+rand(-24,24),y:(j+.5)*H/6+rand(-18,18)};
     let cost=dist(q,p)*.7+Math.hypot(q.x-W/2,q.y-H/2)*.16+rand(0,92);
     if(cost<best){best=cost;goal=q}
   }
   if(!goal)b.visits.clear();
   b.goal=goal||{x:W/2,y:H/2};b.timeout=t+11
 }
 let target=enemy||(b.returning?home:t<b.until?b.seen:b.goal);
 // Route through either doorway, including when returning from the side.
 const u=p.x-home.x,v=p.y-home.y;
 if(!enemy&&Math.abs(u)<28&&Math.abs(v)<46&&!b.returning){
   b.exit??=target.y>=home.y?1:-1;
   p.input={dir:Math.abs(u)>4?(u>0?4:0):b.exit>0?2:6,fire:false};return
 }
 if(!enemy&&b.returning){
   b.exit=null;
   if(Math.abs(u)>4){
     const dir=v>=0?1:-1;
     target=Math.abs(v)<45?{x:p.x,y:home.y+dir*54}:{x:home.x,y:p.y};
   }
 }
 let dx=target.x-p.x,dy=target.y-p.y,d=angle(dx,dy),[vx,vy]=dirs[d];
 const off=Math.abs(dx*vy-dy*vx);
 if(enemy&&off>7&&Math.min(Math.abs(dx),Math.abs(dy))<36)d=Math.abs(dx)>Math.abs(dy)?(dy>0?2:6):(dx>0?0:4);
 let fire=!!enemy&&t>b.react&&off<10&&Math.random()>.1;
 if(!enemy&&p.power>50&&t%7<2.1)fire=true;
 const pass=k=>{let [x,y]=dirs[k];return fits(w,p.x+x*8,p.y+y*8)&&fits(w,p.x+x*3,p.y+y*3)};
 if(b.avoid>t&&pass(b.turn))d=b.turn;
 else if(!pass(d)||(!p.moving&&p.input.dir>=0&&!(enemy&&off<8))){
   let s=Math.random()>.5?1:-1;
   d=[1,-1,2,-2,3,-3,4].map(k=>(d+k*s+8)%8).find(pass)??d;
   b.turn=d;b.avoid=t+.53
 }
 if(fire&&enemy&&off<8&&dist(p,enemy)<60&&pass(angle(dx,dy))){p.d=angle(dx,dy);d=-1}
 p.input={dir:d,fire};
}
function event(w,type,x,y,id){w.events.push({n:++w.serial,type,x:x|0,y:y|0,id,t:w.tick})}
function dig(w,x,y,r,owner){if(carve(w.g,x,y,r,w.rocks.filter(k=>Math.abs(k.x-x)<r+k.r&&Math.abs(k.y-y)<r+k.r),w.bases,w.owners,owner))w.rev++}
function out(w,p){
 if(!p.alive)return;
 p.deaths++;p.died=w.tick;
 w.craters.push({id:p.id,x:Math.round(p.x),y:Math.round(p.y)});
 // Cut branching, tapering channels along the same paths used by the sparks.
 const rays=[];
 dig(w,p.x,p.y,21);
 const phase=rand(0,6.28);
 for(let i=0;i<19;i++){
   let a=phase+(i+rand(-.32,.32))*Math.PI*2/19;
   const length=i%3===0?rand(67,91):rand(28,57),width=rand(4,9);
   let x=p.x,y=p.y;
   for(let d=0;d<length;d+=2){
    a+=rand(-.115,.115);
    x+=2*Math.cos(a);y+=2*Math.sin(a);
    if(!fits(w,x,y,.5))break;
    const r=1+width*(1-d/length)**1.5;
    dig(w,x,y,r);
    if(d>21&&Math.random()<.18){
     let b=a+(Math.random()<.5?-.72:.72);
     const reach=rand(8,22);for(let q=1;q<reach;q+=2){
       const u=x+q*Math.cos(b),v=y+q*Math.sin(b);
       if(!fits(w,u,v,.5))break;
       dig(w,u,v,3.5-2.6*q/reach);
     }
    }
   }
   rays.push([Math.round(x-p.x),Math.round(y-p.y)])
 }
 w.rev++;p.alive=false;p.moving=false;p.dig=false;event(w,'out',p.x,p.y,p.id);w.events.at(-1).rays=rays}
export function step(w){
 if(w.status==='end')return;
 w.tick++;
 if(w.status==='round'){
   if((w.wait-=STEP)<=0){w.round++;reset(w)}
   return
 }
 const dt=STEP*w.speed;w.clock+=dt;
 while(w.events.length&&w.events[0].t<w.tick-18)w.events.shift();
 for(const p of w.players){
   if(!p.alive){
     if(w.limit&&w.tick-p.died>=210){
       const free=w.bases.filter(b=>!w.players.some(o=>o.alive&&dist(o,b)<20));
       spawn(p,free[Math.floor(Math.random()*free.length)]);p.shield=w.tick+60;
     }
     continue;
   }
   if(p.bot)ai(w,p);
   const dir=p.input.dir,fire=(p.input.fire||p.tap)&&w.shots.filter(s=>s.owner===p.id).length<MAX_SHOTS;p.tap=false;
   advance(w,p,dir,fire,dt);
   if(p.moving)dig(w,p.x,p.y,10.7,p);
   p.cool-=dt;
   if(fire&&p.cool<=0){
    p.shield=0;p.cool=.255;p.power-=.83*DRAIN;
    const [vx,vy]=dirs[p.d];
    w.shots.push({x:p.x,y:p.y,d:p.d,owner:p.id,age:0});
    event(w,'fire',p.x,p.y,p.id);w.events.at(-1).d=p.d;
   }
   p.power-=DRAIN*dt*(p.moving?p.dig?1.18:.56:.18);
   const base=w.bases.find(b=>nearBase(p,b));
   if(base){
    p.power=Math.min(100,p.power+dt*26);
    if(w.limit||base.id===p.id)p.hp=Math.min(100,p.hp+dt*16)
   }
   if(p.power<=0){p.power=0;out(w,p)}
 }
 w.shots=w.shots.filter(s=>{
   if(w.status==='end')return false;
   let owner=w.players[s.owner];
   // Sweep the barrel on frame one so a wall touching the hull still blocks fire.
   const travel=s.age===0?MUZZLE:dt*174;
   s.age+=dt;
   const [dx,dy]=dirs[s.d];
   let n=Math.ceil(travel);
   for(let k=0;k<n;k++){
    s.x+=dx*travel/n;s.y+=dy*travel/n;
    if(!fits(w,s.x,s.y,1)){event(w,'stone',s.x,s.y,s.owner);return false}
    const target=w.players.find(p=>p.alive&&p.side!==owner.side&&dist(p,s)<8);
    if(target){
      if(target.shield>w.tick)return false;
      target.hp=Math.max(0,target.hp-20);event(w,'hit',s.x,s.y,target.id);
      if(!target.hp){
        out(w,target);owner.kills++;
        if(w.limit&&++w.scores[owner.side]>=w.limit){w.winner=owner.side;w.status='end'}
      }return false;
    }
    if(!carved(w.g,s.x,s.y)){dig(w,s.x,s.y,5,owner);event(w,'soil',s.x,s.y,s.owner);return false}
   }
   return true;
 });
 if(w.limit)return;
 const left=new Set(w.players.filter(p=>p.alive).map(p=>p.side));
 if(left.size<=1){
   w.winner=left.size?[...left][0]:-1;
   if(w.winner>=0)w.scores[w.winner]++;
   w.status=w.scores[w.winner]>=3?'end':'round';w.wait=3.2;
 }
}
export function camera(w,id){
 const me=w.players[id];
 if(me.alive||w.tick-me.died<60||w.status!=='play')return me;
 return w.players.find(p=>p.alive&&p.id===me.watch)||w.players.find(p=>p.alive&&p.side===me.side)||w.players.find(p=>p.alive)||me
}
export function view(w,id){
 const p=camera(w,id),visible=o=>inside(p,o,10);
 return {limit:w.limit,focus:p.id,labels:w.players.map(u=>u.name),saturated:w.shots.filter(s=>s.owner===id).length>=MAX_SHOTS,tick:w.tick,round:w.round,teams:w.teams,seed:w.seed,status:w.status,winner:w.winner,wait:w.wait,scores:w.scores.slice(),speed:w.speed,
  alive:w.players.map(u=>u.alive),players:w.players.filter(o=>o.id===id||o===p||o.alive&&visible(o)).map(({id,name,shield,died,side,mark,x,y,d,alive,power,hp,moving,dig})=>({id,name,shield,died,side,mark,x,y,d,alive,power:Math.ceil(power),hp:Math.ceil(hp),moving,dig})),
  shots:w.shots.filter(visible).map(s=>({...s})),events:w.events.filter(e=>inside(p,e)),bases:w.bases.filter(b=>inside(p,b,56)),craters:w.craters.filter(c=>inside(p,c,65)),rocks:w.rocks.filter(r=>inside(p,r,43))};
}
// Encode just the dug runs in the player's viewport plus a small movement margin.
export function patch(w,id){
 let p=camera(w,id),x=Math.max(0,Math.floor(p.x)-145),y=Math.max(0,Math.floor(p.y)-92);
 let right=Math.min(W,x+290),bottom=Math.min(H,y+184),a=[];
 for(let j=y;j<bottom;j++){
   let row=j*W;
   for(let i=x;i<right;){
    if(!w.g[row+i]){i++;continue}
    const start=i++;while(i<right&&w.g[row+i])i++;
    a.push(String.fromCharCode(j-y+65,start-x+65,i-start+65))
   }
 }
 return {x,y,r:a.join('')};
}
export function unpack(g,{x,y,r}){
 for(let i=0;i<r.length;i+=3){let lo=(y+r.charCodeAt(i)-65)*W+x+r.charCodeAt(i+1)-65;g.fill(1,lo,lo+r.charCodeAt(i+2)-65)}
}
