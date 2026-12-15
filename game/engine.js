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
export function carve(g,x,y,r=10.7,rocks=[],bases=[],owners,owner,opened,history){
 let changed=false;
 for(let j=Math.max(EDGE,Math.ceil(y-r));j<=Math.min(H-1-EDGE,y+r);j++){
   let span=Math.sqrt(r*r-(y-j)**2);
   for(let i=Math.max(EDGE,Math.ceil(x-span));i<=Math.min(W-1-EDGE,x+span);i++){
     let n=j*W+i;if(!g[n]&&!bases.some(b=>wall(i-b.x,j-b.y))&&!rocks.some(k=>(i-k.x)**2+(j-k.y)**2<=k.r*k.r)){g[n]=1;if(opened)opened.push(n);else if(history)history.openedAt[n]=history.tick;if(owners&&owner){owners[n]=owner.id+1;owner.dug++}changed=true}
   }
 }
 return changed;
}
export function arena(count=4,teams=false,speed=1,bots=[],seed=Math.floor(Math.random()*1e7),limit=0,labels=[]){

 const spacing=rand(count===2?360:250,count===2?520:355);
 const w={openedAt:new Uint32Array(W*H),frames:[],blastQueue:new Map(),limit,owners:new Uint8Array(W*H),seed,g:new Uint8Array(W*H),rocks:[],craters:[],bases:[],players:[],shots:[],events:[],clock:0,tick:0,speed:speeds[speed],teams:teams&&count===4,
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
 // The first six formations are single, isolated boulders.
 w.tributeRock=w.rocks[Math.floor(rand(0,6))];w.tributeRock.retro=true;
 w.tributeHits=0;w.tributeAt=null;
 w.rocks.push(...rim(seed));
 reset(w);
 return w;
}
function reset(w){
 w.mines=[];w.feed=[];w.boxes=[];
 for(let i=0;i<8;i++)w.boxes.push(buriedBox(w));
 w.tracks=[];w.shots=[];w.events=[];w.status='play';w.wait=0;w.winner=-1;
 for(const p of w.players){
  p.stock=1;p.shells=0;p.reload=0;p.pickup=null;
  spawn(p,w.bases[p.id])
 }
}
function respawnBase(w){
 // Exclude the whole room, then compare approaches and incoming fire.
 const alive=w.players.filter(p=>p.alive);
 const empty=w.bases.filter(b=>alive.every(p=>!nearBase(p,b,48)));
 const candidates=empty.map(base=>{
   const distance=Math.min(Infinity,...alive.map(p=>dist(p,base)));
   const incoming=w.shots.some(s=>{
     const [dx,dy]=dirs[s.d],x=base.x-s.x,y=base.y-s.y;
     const ahead=x*dx+y*dy;
     return ahead>=0&&ahead<190&&Math.abs(x*dy-y*dx)<18
   });
   return {base,distance,incoming}
 });
 const clear=candidates.filter(c=>!w.mines.some(m=>nearBase(m,c.base,46)));
 const pool=clear.length?clear:candidates;
 const safe=pool.filter(c=>c.distance>145&&!c.incoming);
 if(safe.length)return safe[Math.floor(Math.random()*safe.length)].base;
 pool.sort((a,b)=>Number(a.incoming)-Number(b.incoming)||b.distance-a.distance);
 return pool[0]?.base
}
function spawn(p,b){
  Object.assign(p,{quiet:0,pulse:null,place:false,watch:null,shield:0,x:b.x,y:b.y,d:b.y<H/2?2:6,alive:true,hp:100,power:100,cool:0,input:{dir:-1,fire:false},tap:false,moving:false,dig:false,brain:{base:b,path:[{x:b.x,y:b.y,cost:0}],at:0,visits:new Set(),trail:0,goal:null,seen:null,until:0,avoid:0,returning:false}});
}
function gateDirection(offset,sign){
 if(Math.abs(offset)>GATE-R-1)return offset>0?4:0;
 return sign>0?2:6
}
// Stay outside the wall until the entire hull has cleared the corner.
// The same rule works on either side and on either end of the room.
function aroundBase(p,base,target){
 const x=p.x-base.x,y=p.y-base.y,tx=target.x-base.x,ty=target.y-base.y;
 const edge=OUTER+R,clear=edge+2;
 const side=Math.abs(x)>edge,end=Math.abs(y)>edge;
 if(!side&&!end)return -1;
 if(Math.sign(x)*tx>edge&&side||Math.sign(y)*ty>edge&&end)return -1;
 if(Math.abs(tx)<=edge&&Math.abs(ty)<=edge){
   if(end&&(!side||Math.abs(y)>=clear))return gateDirection(x,-y);
   return y>=0?2:6
 }
 // A straight pass through both gates is already clear.
 if(Math.abs(x)<GATE-R&&Math.abs(tx)<GATE-R)return -1;
 if(side&&(!end||Math.abs(y)<clear||Math.abs(tx)<=edge)){
   const sign=Math.abs(ty)>edge?ty:y;
   return sign>=0?2:6
 }
 const sign=Math.abs(tx)>edge?tx:x;
 return sign>=0?0:4
}
function ai(w,p){
 const b=p.brain,t=w.clock;
 // Remember the route actually travelled. Nearby revisits erase loops.
 const dock=w.bases.find(q=>nearBase(p,q,21));
 if(dock){
   b.base=dock;b.path=[{x:p.x,y:p.y,cost:0}];
   if(p.power<55)b.returning=true;
   if(b.returning){
     if(p.power<99||((w.limit||dock.id===p.id)&&p.hp<95)){
       p.input={dir:-1,fire:false};return
     }
     b.returning=false;b.exit=null;b.at=0;b.avoid=0
   }
 }
 const home=b.base,route=b.path;
 if(!b.returning&&dist(p,route.at(-1))>=6){
   const loop=route.findIndex(q=>dist(q,p)<5);
   if(loop>=0)route.length=loop+1;
   else route.push({x:p.x,y:p.y,cost:route.at(-1).cost+dist(p,route.at(-1))})
 }
 // A cleared tunnel costs about .01 energy per unit. Allow for tight
 // turns, soil at bends and a reserve for encounters. Retreat beats pursuit.
 if(!dock&&(p.power<14+.019*route.at(-1).cost||
    p.hp<30&&(w.limit||home.id===p.id)&&dist(p,home)<160))b.returning=true;
 const u=p.x-home.x,v=p.y-home.y;
 const clear=OUTER+R+1;
 if(b.returning){
   b.exit=null;
   if(!dock&&nearBase(p,home,55)&&!w.players.some(o=>o.alive&&o.id!==p.id&&dist(p,o)<19)){
     const dir=Math.abs(v)<=OUTER+R&&Math.abs(u)<GATE-R
       ?gateDirection(u,-v):aroundBase(p,home,home);
     if(dir>=0){p.input={dir,fire:false};return}
   }
   while(route.length>1&&dist(p,route.at(-1))<4)route.pop();
   const q=route.length===1&&dist(p,route[0])<4?home:route.at(-1);
   const d=angle(q.x-p.x,q.y-p.y);
   let turn=d;
   if(!p.moving){
     const foe=w.players.find(e=>e.alive&&e.side!==p.side&&dist(p,e)<19);
     if(foe&&p.power>6){p.d=angle(foe.x-p.x,foe.y-p.y);p.input={dir:-1,fire:true};return}
     for(const off of [0,1,-1,2,-2,3,-3,4]){
       const k=(d+off+8)%8,probe={...p};
       advance(w,probe,k,false,STEP*w.speed);
       if(probe.moving){turn=k;break}
     }
   }
   p.input={dir:turn,fire:false};return
 }
 // Commit to one crossing. Recheck alignment every simulation step, even
 // when the slower exploration planner has not picked a new direction yet.
 const inGate=Math.abs(u)<INNER-R&&Math.abs(v)<clear;
 if(!inGate)b.exit=null;
 const nearby=w.bases.find(base=>nearBase(p,base,55));
 if(t<b.at){
   if(inGate&&b.exit)p.input={dir:gateDirection(u,b.exit),fire:false};
   return
 }
 b.at=t+rand(.11,.23);
 let enemy=w.players.filter(e=>e.side!==p.side&&e.alive&&inside(p,e)).sort((a,c)=>dist(a,p)-dist(c,p))[0];
 if(enemy&&!b.contact){b.react=t+rand(.22,.48);b.contact=true}
 if(!enemy)b.contact=false;
 if(enemy){b.seen={x:enemy.x,y:enemy.y};b.until=t+3.5}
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
 const target=enemy||(t<b.until?b.seen:b.goal);
 if(enemy)b.exit=null;
 else if(inGate){
   b.exit??=target.y>=home.y?1:-1;
   b.avoid=0;
   p.input={dir:gateDirection(u,b.exit),fire:false};return
 }
 let dx=target.x-p.x,dy=target.y-p.y,d=angle(dx,dy),[vx,vy]=dirs[d];
 const off=Math.abs(dx*vy-dy*vx);
 if(enemy&&off>7&&Math.min(Math.abs(dx),Math.abs(dy))<36)d=Math.abs(dx)>Math.abs(dy)?(dy>0?2:6):(dx>0?0:4);
 let fire=!!enemy&&t>b.react&&off<10&&Math.random()>.1;
 if(!enemy&&p.dig&&p.power>64&&t%7<1)fire=true;
 const pass=k=>{let [x,y]=dirs[k];return fits(w,p.x+x*8,p.y+y*8)&&fits(w,p.x+x*3,p.y+y*3)};
 const detour=nearby?aroundBase(p,nearby,target):-1;
 if(detour>=0&&pass(detour)&&(p.moving||p.input.dir!==detour)){
   b.avoid=0;p.input={dir:detour,fire:false};return
 }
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
function dig(w,x,y,r,owner,opened){if(carve(w.g,x,y,r,w.rocks.filter(k=>Math.abs(k.x-x)<r+k.r&&Math.abs(k.y-y)<r+k.r),w.bases,w.owners,owner,opened,w))w.rev++}
const blastHash=(x,y,n=0)=>{let v=Math.imul(x,1597334677)^Math.imul(y,3812015801)^n;v=Math.imul(v^v>>>16,0x45d9f3b);return ((v^v>>>16)>>>0)/4294967296};
// Store local offsets as pairs of characters to keep multiplayer frames small.
function blastImpacts(w, event, rays, opened){
 const reach=event.mine?234:132;
 const nearby={rocks:w.rocks.filter(r=>dist(r,event)<=reach+r.r),
   bases:w.bases.filter(b=>dist(b,event)<=reach+52)};
 let offsets='';
 for(let j=0;j<810;j++){
   const [dx,dy]=rays[j%rays.length];
   const scale=Math.sqrt(blastHash(j,event.n))*(j<150?.44:1.55);
   const spread=(blastHash(j,23)-.5)*.51;
   const vx=(dx-dy*spread)*scale,vy=(dy+dx*spread)*scale;
   const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy)/2));
   let x=event.x,y=event.y;
   for(let i=1;i<=steps;i++){
     const nx=event.x+Math.round(vx*i/steps),ny=event.y+Math.round(vy*i/steps);
     if(!fits(nearby,nx,ny,1))break;
     x=nx;y=ny;
   }
   const radius=1.5+2.5*blastHash(j,event.n+17);
   carve(w.g,x,y,radius,nearby.rocks,nearby.bases,null,null,opened);
   offsets+=String.fromCharCode(256+x-event.x,256+y-event.y);
 }
 return offsets
}
function buriedBox(w){
 for(let attempt=0;attempt<100;attempt++){
  const x=Math.floor(rand(45,W-45)),y=Math.floor(rand(45,H-45));
  if(!carved(w.g,x,y)&&fits(w,x,y,6)&&w.boxes.every(b=>b.due||dist(b,{x,y})>90)&&w.bases.every(b=>dist(b,{x,y})>85)){
   return {x,y,item:Math.random()<.5?'mine':'shells'}
  }
 }
 return {due:w.tick+300}
}
export function equipment(w,id){
 const side=w.players[id].side;
 return {
  mines:w.mines.filter(m=>m.side===side),
  soilHints:w.mines.filter(m=>m.side!==side).map(({x,y,armed})=>{
   const period=300+Math.abs(Math.round(x*37+y*71+armed*13))%181;
   const age=w.tick-armed;
   return {x,y,flash:age>=0&&age%period<9}
  }),
  gravel:w.boxes.filter(b=>!b.due&&!carved(w.g,b.x,b.y)).map(({x,y})=>({x,y})),
  boxes:w.boxes.filter(b=>!b.due&&carved(w.g,b.x,b.y))
 }
}
function supplies(w,p){
 if(p.place && p.stock>0 && w.mines.filter(m=>m.owner===p.id).length<2){
  w.mines.push({x:p.x,y:p.y,side:p.side,owner:p.id,armed:w.tick+180});
  p.stock--
 }
 p.place=false;
 for(const b of w.boxes){
  if(b.due || dist(b,p)>12 || !carved(w.g,b.x,b.y))continue;
  if(b.item==='mine')p.stock++;
  else if(p.shells)continue;
  else p.shells=10;
  b.due=w.tick+Math.floor(rand(2700,3601));
  p.pickup={item:b.item,tick:w.tick}
 }
}
function out(w,p,killer=null,cause='energy'){

 if(!p.alive)return;
 const mine=cause==='mine';
 w.feed.push({victim:p.id,killer:killer?.id??p.id,cause,tick:w.tick});
 if(killer&&killer.side!==p.side){
  killer.kills++;
  if(w.limit&&++w.scores[killer.side]>=w.limit)w.winner=killer.side
 }
 p.deaths++;p.died=w.tick;
 w.craters.push({tick:w.tick,id:p.id,x:Math.round(p.x),y:Math.round(p.y)});
 // Broad overlapping bursts with short torn edges and detached splashes.
 // Stop each burst at solid geometry. Keep the same offsets for remote FX.
 const opened=[],rays=[],phase=rand(0,6.28);
 dig(w,p.x,p.y,25,null,opened);
 for(let i=0;i<32;i++){
   const a=phase+(i+rand(-.48,.48))*Math.PI/16;
   const length=(mine?1.65:1)*((i%10===0||Math.random()<.14)?rand(52,76):rand(23,48));
   const width=rand(10,18),dx=Math.cos(a),dy=Math.sin(a);
   let d=0;
   for(;d<length;d+=3){
     const x=p.x+dx*d,y=p.y+dy*d;
     if(!fits(w,x,y,1))break;
     if(d>14)dig(w,x,y,Math.min(14,2+width*(1-d/length)**.64*rand(.72,1.18)),null,opened)
   }
   rays.push([Math.round(dx*d),Math.round(dy*d)]);
   if(d<length)continue;
   for(let j=0;j<2;j++){
     const l=d+rand(4,23),s=rand(-8,8);
     const x=p.x+dx*l-dy*s,y=p.y+dy*l+dx*s;
     if(fits(w,x,y,3))dig(w,x,y,rand(1,3.8),null,opened)
   }
 }
 w.rev++;p.alive=false;p.moving=false;p.dig=false;event(w,'out',p.x,p.y,p.id);const blast=w.events.at(-1);
 blast.mine=mine;blast.rays=rays;blast.impacts=blastImpacts(w,blast,rays,opened);
 // The footprint was generated against solid geometry. Release only fresh
 // soil, in distance order; previously dug tunnels always stay open.
 for(const n of opened){
   const distance=Math.hypot(n%W-blast.x,Math.floor(n/W)-blast.y);
   const delay=blastDelay(distance);
   if(delay===0){w.openedAt[n]=w.tick;continue}
   w.g[n]=0;
   const tick=w.tick+delay;
   if(!w.blastQueue.has(tick))w.blastQueue.set(tick,[]);
   w.blastQueue.get(tick).push(n)
 }
 if(w.limit&&w.winner>=0)w.status=w.blastQueue.size?'finishing':'end'
}
export function blastDelay(distance){return Math.max(0,Math.ceil((distance-6)*.60))}
export function hitsHull(p,shot){
 const x=shot.x-p.x,y=shot.y-p.y;
 if(x*x+y*y<64)return true;
 const [dx,dy]=dirs[p.d];
 // Rounded track corners, measured along the rotated hull.
 const along=Math.max(0,Math.abs(x*dx+y*dy)-6.8);
 const across=Math.max(0,Math.abs(y*dx-x*dy)-5.8);
 return along*along+across*across<=4
}
export function step(w){
 if(w.status==='end')return;
 // Five samples per second, stored only on the host until the match ends.
 if(w.tick%12===0){
   for(const p of w.players)w.frames.push(p.alive?String.fromCharCode(65+Math.round(p.x),65+Math.round(p.y)):'@@')
 }
 w.tick++;
 const cells=w.blastQueue.get(w.tick);
 if(cells){
   for(const n of cells)if(!w.g[n]){w.g[n]=1;w.openedAt[n]=w.tick}
   w.blastQueue.delete(w.tick);w.rev++
 }
 if(w.status==='finishing'){
   if(!w.blastQueue.size)w.status='end';
   return
 }
 if(w.status==='round'){
   if((w.wait-=STEP)<=0){w.round++;reset(w)}
   return
 }
 const dt=STEP*w.speed;w.clock+=dt;
 while(w.feed.length&&w.tick-w.feed[0].tick>=270)w.feed.shift();
 for(let i=0;i<w.boxes.length;i++)if(w.boxes[i].due<=w.tick)w.boxes[i]=buriedBox(w);
 while(w.events.length&&w.events[0].t<w.tick-18)w.events.shift();
 for(const p of w.players){
   if(!p.alive){
     if(w.limit&&w.tick-p.died>=210){
       const base=respawnBase(w);
       if(base){spawn(p,base);p.shield=w.tick+90}
     }
     continue;
   }
   if(p.bot){
    ai(w,p);
    if(p.stock && p.moving && !p.dig && w.tick%300===p.id && !w.bases.some(b=>nearBase(p,b,55)))p.place=true
   }
   supplies(w,p);
   const dir=p.input.dir,fire=(p.input.fire||p.tap)&&w.shots.filter(s=>s.owner===p.id).length<MAX_SHOTS;p.tap=false;
   advance(w,p,dir,fire,dt);
   if(p.moving)dig(w,p.x,p.y,10.7,p);
   if(p.moving&&p.dig&&w.tick%9===0)event(w,'dig',p.x,p.y,p.id);
   const triggered=w.mines.findIndex(m=>m.armed<=w.tick&&dist(m,p)<=10);
   if(triggered>=0&&!(p.shield>w.tick)){
    const [mine]=w.mines.splice(triggered,1);
    out(w,p,w.players[mine.owner],'mine');
    if(w.status!=='play')return;
    continue
   }
   p.cool-=dt;
   if(fire&&p.cool<=0&&w.tick>=p.reload){
    p.shield=0;p.cool=.255;p.power-=.83*DRAIN;
    const shell=p.shells>0;
    if(shell){
     p.shells--;
     if(p.shells)p.reload=w.tick+Math.round(.75/STEP)
    }
    w.shots.push({x:p.x,y:p.y,d:p.d,owner:p.id,age:0,shell});
    event(w,'fire',p.x,p.y,p.id);Object.assign(w.events.at(-1),{d:p.d,shell});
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
   if(w.status==='end'||w.status==='finishing')return false;
   let owner=w.players[s.owner];
   // Sweep the barrel on frame one so a wall touching the hull still blocks fire.
   function impact(type){
    if(s.shell)dig(w,s.x,s.y,12,owner);
    event(w,s.shell?'impact':type,s.x,s.y,s.owner)
   }
   const travel=s.age===0?MUZZLE:dt*(s.shell?95:174);
   s.age+=dt;
   const [dx,dy]=dirs[s.d];
   let n=Math.ceil(travel);
   for(let k=0;k<n;k++){
    s.x+=dx*travel/n;s.y+=dy*travel/n;
    if(!fits(w,s.x,s.y,1)){
      const rock=w.tributeRock;
      if(rock&&!owner.bot&&w.tributeAt===null&&
         (rock.x-s.x)**2+(rock.y-s.y)**2<(rock.r+1)**2&&
         ++w.tributeHits===23)w.tributeAt=w.tick;
      impact('stone');return false
    }
    const target=w.players.find(p=>p.alive&&p.side!==owner.side&&hitsHull(p,s));
    if(target){
      if(s.shell)impact('hit');
      if(target.shield>w.tick)return false;
      target.hp=Math.max(0,target.hp-(s.shell?50:20));
      if(!s.shell)event(w,'hit',s.x,s.y,target.id);
      if(!target.hp)out(w,target,owner,s.shell?'shell':'laser');
      return false;
    }
    if(!carved(w.g,s.x,s.y)){if(!s.shell)dig(w,s.x,s.y,5,owner);impact('soil');return false}
   }
   return true;
 });
 updateClues(w);
 if(w.limit)return;
 const left=new Set(w.players.filter(p=>p.alive).map(p=>p.side));
 if(left.size<=1){
   w.winner=left.size?[...left][0]:-1;
   if(w.winner>=0)w.scores[w.winner]++;
   w.status=w.scores[w.winner]>=3?(w.blastQueue.size?'finishing':'end'):'round';w.wait=3.2;
 }
}
function updateClues(w){
 while(w.tracks.length && w.tick-w.tracks[0].tick>=540)w.tracks.shift();
 for(const p of w.players){
  if(!p.alive)continue;
  if(p.moving && w.tick%6===0){
   w.tracks.push({x:Math.round(p.x),y:Math.round(p.y),d:p.d,tick:w.tick})
  }
  if(p.bot)continue;
  let nearest=null;
  for(const other of w.players){
   if(other.alive && other.side!==p.side && (!nearest || dist(p,other)<dist(p,nearest)))nearest=other
  }
  const contact=w.players.some(o=>o.alive && o.side!==p.side && inside(p,o,10));
  if(!nearest || contact){
   p.quiet=0;
   p.pulse=null;
   continue
  }
  // Give players a minute to explore fresh ground before counting silence.
  if(w.round===1 && w.tick<=60/STEP)continue;
  if(++p.quiet>=25/STEP){
   p.quiet=0;
   p.pulse={tick:w.tick,d:angle(nearest.x-p.x,nearest.y-p.y)}
  }
 }
}
export function camera(w,id){
 const me=w.players[id];
 if(me.alive||w.tick-me.died<60||w.status!=='play')return me;
 return w.players.find(p=>p.alive&&p.id===me.watch)||w.players.find(p=>p.alive&&p.side===me.side)||w.players.find(p=>p.alive)||me
}
export function view(w,id){
 const p=camera(w,id),visible=o=>inside(p,o,10);
 const gear=equipment(w,id);
 const viewer=id;
 const sounds=[];
 for(const e of w.events){
  if(inside(p,e))sounds.push(e);
  else if(Math.abs(e.x-p.x)<VW&&Math.abs(e.y-p.y)<VH){
   sounds.push({type:e.type,n:e.n,id:e.id,x:e.x,y:e.y,shell:e.shell,mine:e.mine,audioOnly:true})
  }
 }
 return {placed:gear.mines.filter(m=>m.owner===id).length,feed:w.feed.slice(),mines:gear.mines.filter(visible),soilHints:gear.soilHints.filter(visible),boxes:gear.boxes.filter(visible),gravel:gear.gravel.filter(visible),pulse:p.pulse,tributeAt:w.tributeAt,limit:w.limit,focus:p.id,labels:w.players.map(u=>u.name),saturated:w.shots.filter(s=>s.owner===id).length>=MAX_SHOTS,tick:w.tick,round:w.round,teams:w.teams,seed:w.seed,status:w.status,winner:w.winner,wait:w.wait,scores:w.scores.slice(),speed:w.speed,
  alive:w.players.map(u=>u.alive),players:w.players.filter(o=>o.id===id||o===p||o.alive&&visible(o)).map(({id,name,shield,died,side,mark,x,y,d,alive,power,hp,moving,dig,stock,shells,reload,pickup})=>({...(id===viewer?{stock,shells,reload,pickup}:{}),id,name,shield,died,side,mark,x,y,d,alive,power:Math.ceil(power),hp:Math.ceil(hp),moving,dig})),
  shots:w.shots.filter(visible).map(s=>({...s})),events:sounds,bases:w.bases.filter(b=>inside(p,b,56)),craters:w.craters.filter(c=>inside(p,c,65)),rocks:w.rocks.filter(r=>inside(p,r,43))};
}
// Encode just the dug runs in the player's viewport plus a small movement margin.
export function patch(w,id,p=camera(w,id)){
 let x=Math.max(0,Math.floor(p.x)-145),y=Math.max(0,Math.floor(p.y)-92);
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
