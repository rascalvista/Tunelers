import test from 'node:test';
import assert from 'node:assert/strict';
import {arena,step,carve,view,W,H,patch,unpack,fits,advance,STEP} from '../game/engine.js';
import {Client,transmit} from '../game/network.js';

for(const [n,teams] of [[2,false],[3,false],[4,false],[4,true]]){
 test('Oddělené základny a výhledy pro '+n+(teams?' v týmech':''),()=>{
  for(let i=0;i<6;i++){
   let w=arena(n,teams);
   assert.equal(w.bases.length,n);
   assert.equal(w.scores.length,teams?2:n);
   for(const p of w.players){
    let frame=view(w,p.id);
    assert.deepEqual(frame.players.map(x=>x.id),[p.id]);
    assert.deepEqual(frame.bases.map(b=>b.id),[p.id]);
    const g=new Uint8Array(W*H);unpack(g,patch(w,p.id));
    for(let b of w.bases)assert.equal(g[b.x+b.y*W],+(b.id===p.id));
    if(teams){assert.equal(p.mark,p.id%2);assert.equal(p.side,p.id>>1)}
   }
   for(let r of w.rocks){
    assert.equal(fits(w,r.x,r.y),false);
    for(let dy=-22;dy<=22;dy++)for(let dx=-22;dx<=22;dx++)if(r.x+dx>=0&&r.x+dx<W&&r.y+dy>=0&&r.y+dy<H)assert.equal(w.g[(r.y+dy)*W+r.x+dx],0);
   }
   assert.equal(w.g.reduce((a,b)=>a+b),n*(59*59+12*25))
  }
 })
}
test('Střelbu hostitele dostane jen on a hráč na dohled',()=>{
 const w=arena(4,true);const [a,b]=w.players;
 b.x=a.x+40;b.y=a.y;a.input.fire=true;step(w);
 assert.equal(view(w,0).events[0].type,'fire');assert.equal(view(w,1).events[0].type,'fire');
 for(let i=2;i<4;i++){const packets=[];transmit(w,{id:i,send:p=>packets.push(p)},true);
 const f=packets.at(-1).frame;
 assert.deepEqual(f.events,[]);assert.deepEqual(f.shots,[]);assert.equal(f.players.length,1)}
});
test('Pohyb v chodbě je třikrát rychlejší než v hlíně',()=>{
 let w=arena(2),p=w.players[0];w.rocks=[];
 let x=p.x;advance(w,p,0,false,STEP);let fast=p.x-x;
 p.x=x+48;x=p.x;advance(w,p,0,false,STEP);assert.ok(Math.abs((p.x-x)*3-fast)<.001)
});
test('Základna spoluhráče dobíjí pouze energii',()=>{
 let w=arena(4,true),[p,q]=w.players;
 p.hp=p.power=40;step(w);assert.ok(p.hp>40&&p.power>40);
 Object.assign(p,{hp:40,power:40,x:q.x,y:q.y});step(w);assert.equal(p.hp,40);assert.ok(p.power>40)
});
test('Nezranitelnost spoluhráče, bod pro tým a trvalé chodby',()=>{
 const w=arena(4,true);w.rocks=[];w.bases.forEach((b,i)=>Object.assign(b,{x:200+i*300,y:500}));const [p,q,e,z]=w.players;
 for(let [i,u] of [p,q,e].entries()){u.x=300+30*i;u.y=200}
 for(let i=300;i<375;i+=5)carve(w.g,i,200);
 p.d=0;z.power=0;z.x=50;z.y=60;p.input.fire=true;
 for(let t=0;t<140&&w.status==='play';t++)step(w);
 assert.equal(w.status,'round');assert.equal(q.hp,100);assert.equal(e.hp,0);assert.deepEqual(w.scores,[1,0]);
 for(let i=0;i<200;i++)step(w);
 assert.equal(w.round,2);assert.equal(w.g[200*W+330],1);assert.ok(w.players.every(p=>p.alive));
});
test('Klient odmítne opožděný stav a zareaguje před další zprávou',()=>{
 const w=arena(2),c=new Client(1,{send(){}});let before=view(w,1);
 c.ground(patch(w,1));step(w);let after=view(w,1);
 assert.ok(c.receive({frame:after,ack:0,pong:0},10));assert.equal(c.receive({frame:before},13),false);
 const x=c.state.players[0].x;c.predict({dir:0,fire:false},STEP,30);assert.ok(c.state.players[0].x>x)
});
test('I po ztrátě mezilehlých povelů zůstane informace o krátkém stisku',()=>{
 let latest;const c=new Client(1,{send:m=>latest=m});c.send({dir:-1,fire:true},20);c.send({dir:-1,fire:false},26);c.send({dir:-1,fire:false},92);
 assert.equal(latest.burst,1);assert.equal(latest.fire,false)
});
test('Zvukový mix přehraje lokální událost, vzdálenou vynechá',async()=>{
 globalThis.localStorage={getItem:()=>null};
 let notes=0;
 globalThis.AudioContext=class{
  state='running';currentTime=0;sampleRate=8000;
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
  createBuffer(a,n){return {getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){return {start(){notes++},stop(){},connect(){}}}
  createOscillator(){return {...this.createBufferSource(),frequency:this.createGain().gain}}
 };
 const audio=await import('../game/audio.js');
 audio.unlock();audio.mix({type:'fire',x:0,y:0},{x:500,y:0});assert.equal(notes,0);
 audio.mix({type:'fire',x:0,y:0},{x:50,y:0});assert.ok(notes>0)
})
test('Skalní lem uzavírá všechny čtyři strany i po výbuchu',()=>{
 const w=arena(2);assert.equal(W*H,1500*844);
 for(let i=0;i<W;i++)for(let y of [12,H-12])assert.equal(fits(w,i,y,1),false);
 for(let i=0;i<H;i++)for(let x of [12,W-12])assert.equal(fits(w,x,i,1),false);
 w.rocks=w.rocks.filter(k=>k.edge);const p=w.players[0];Object.assign(p,{x:34,y:280,power:0});
 step(w);assert.equal(w.craters.length,1);for(let i=0;i<8;i++)step(w);assert.equal(w.g[280*W+48],1);
 assert.ok(w.events.some(e=>e.type==='out'));
 for(let y=250;y<310;y++)for(let x=0;x<12;x++)assert.equal(w.g[y*W+x],0);
 for(let i=0;i<200;i++)step(w);
 assert.equal(w.g[280*W+48],1);
 const g=new Uint8Array(W*H);p.x=50;p.y=280;unpack(g,patch(w,0));assert.equal(g[280*W+48],1)
})
test('Spotřeba při kopání stoupla o dalších 15 %',()=>{
 const w=arena(2),p=w.players[0];w.rocks=[];p.x=44;p.y=55;p.input.dir=0;step(w);
 assert.ok(Math.abs((100-p.power)*60-1.18*1.1*1.15)<1e-8)
})
test('Pevné boční stěny a průjezd oběma výjezdy',()=>{
 const w=arena(2),p=w.players[0],b=w.bases[0];
 for(const d of [0,2,4,6]){
  Object.assign(p,{x:b.x,y:b.y,input:{dir:d,fire:true}});
  for(let i=0;i<80;i++)step(w);
  if(d%4===0){
   assert.ok(Math.abs(p.x-b.x)<=22);
   assert.equal(w.g[b.y*W+b.x+(d===0?37:-37)],0)
  }else assert.ok(Math.abs(p.y-b.y)>42)
 }
})
test('Boti dokážou vyjet z místnosti',()=>{
 const w=arena(4,true,1,[0,1,2,3]);
 const left=new Set();for(let i=0;i<115;i++){step(w);for(const p of w.players)if(Math.abs(p.y-w.bases[p.id].y)>40)left.add(p.id)}
 assert.equal(left.size,4)
})
test('První snímek střely navazuje na konec hlavně v osmi směrech',()=>{
 for(let d=0;d<8;d++){
  const w=arena(2),p=w.players[0];p.d=d;p.input.fire=true;step(w);
  const s=w.shots[0];assert.ok(Math.abs(Math.hypot(s.x-p.x,s.y-p.y)-.848*56/3)<.01)
 }
})
test('Po výbuchu zůstávají dlouhé cípy s hlínou mezi nimi',()=>{
 const w=arena(2);w.rocks=[];w.g.fill(0);w.bases.forEach((b,i)=>Object.assign(b,{x:200+i*700,y:600}));
 Object.assign(w.players[0],{x:400,y:400,power:0});step(w);
 const rays=w.events.find(e=>e.type==='out').rays;
 assert.ok(rays.some(([x,y])=>Math.hypot(x,y)>42));
 for(let i=0;i<90;i++)step(w);
 let ring=0;for(let i=0;i<360;i++)ring+=w.g[Math.round(400+60*Math.sin(i))*W+Math.round(400+60*Math.cos(i))];
 assert.ok(ring>0&&ring<300)
})
test('Šest letících střel na tank, i mimo obraz, další až po dopadu',()=>{
 const w=arena(2),[a,b]=w.players;w.rocks=[];w.g.fill(1);
 Object.assign(w.bases[0],{x:140,y:610});Object.assign(w.bases[1],{x:980,y:610});
 for(const [i,p] of w.players.entries())Object.assign(p,{x:200,y:160+200*i,d:0,input:{dir:-1,fire:true}});
 for(let k=0;k<131;k++)step(w);
 assert.equal(w.shots.length,12);assert.equal(view(w,0).saturated,true);
 assert.equal(view(w,0).shots.length,0);
 const energy=a.power;
 w.rocks.push({x:w.shots[0].x+8,y:a.y,r:6});
 step(w);assert.equal(w.shots.length,11);assert.ok(energy-a.power<.01);
 step(w);assert.equal(w.shots.length,12);assert.ok(energy-a.power>1);
 assert.equal(w.shots.filter(s=>s.owner===1).length,6)
})

test('Obě branky navedou tank z obou hran při vjezdu i výjezdu bez skoku',()=>{
 const w=arena(2),p=w.players[0],b=w.bases[0];
 w.g.fill(1);
 for(const side of [-1,1])for(const enter of [true,false])for(const offset of [-13,-7,0,6,13])for(const speed of [.77,1,1.3,1.65]){
  const dir=side*(enter?-1:1)>0?2:6;
  p.x=b.x+offset;p.y=b.y+side*(enter?53:12);
  for(let i=0;i<Math.ceil(39/(69*STEP*speed));i++){
   const {x,y}=p;advance(w,p,dir,false,STEP*speed);
   assert.ok(fits(w,p.x,p.y));
   assert.ok(Math.hypot(x-p.x,y-p.y)<=69*STEP*speed+1e-8);
   assert.equal(p.d,dir);
   if(!offset)assert.ok(Math.abs(p.x-b.x)<1e-7)
  }
  assert.ok(enter?Math.abs(p.y-b.y)<22:Math.abs(p.y-b.y)>43)
 }
});
test('Při šikmém nájezdu tank sklouzne po hraně a projede průchodem',()=>{
 const w=arena(2),p=w.players[0],b=w.bases[0];w.g.fill(1);
 for(const [x,y,d] of [[17,-44,3],[-17,-44,1],[17,44,5],[-17,44,7]]){
  Object.assign(p,{x:b.x+x,y:b.y+y});
  for(let i=0;i<48;i++){advance(w,p,d,false,STEP);assert.ok(fits(w,p.x,p.y))}
  assert.ok(Math.abs(p.y-b.y)<22)
 }
});
test('Navedení se nespustí mimo otvor ani v klidu a nepřetlačí druhý tank',()=>{
 const w=arena(2),[p,q]=w.players,b=w.bases[0];w.g.fill(1);
 for(const [x,y,d] of [[16,-44,2],[9,44,-1],[9,44,2]]){
  p.x=b.x+x;p.y=b.y+y;
  for(let i=0;i<20;i++)advance(w,p,d,false,STEP);
  assert.ok(Math.abs(p.x-b.x-x)<1e-8);assert.ok(Math.abs(p.y-b.y)>=44)
 }
 Object.assign(p,{x:b.x+10,y:b.y-50});Object.assign(q,{x:b.x,y:b.y-33});
 for(let i=0;i<90;i++)advance(w,p,2,false,STEP);
 assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=15&&p.y<q.y)
});
test('Navedení funguje i v hlíně a při delších snímcích síťového klienta',()=>{
 const w=arena(2),p=w.players[0],b=w.bases[0];
 for(const dt of [STEP,.075,.13]){
  p.x=b.x+12.9;p.y=b.y-52;
  for(let i=0;i<Math.ceil(1.7/dt);i++){
   advance(w,p,2,false,dt);
   assert.ok(fits(w,p.x,p.y))
  }
  assert.ok(p.y>b.y-22)
 }
})

import {report,moleIds} from '../game/report.js';
test('Krtek zápasu při shodě a při nulovém kopání',()=>{
 const players=[0,12,12,10].map((dug,id)=>({id,dug}));
 assert.deepEqual([...moleIds(players)],[1,2]);
 assert.equal(moleIds(players.slice(0,1)).size,0)
});
test('Rekonstrukce zachová čas odkrytí hlíny i po přenosu po částech',()=>{
 const w=arena(4,false,1,[0,1,2,3]);
 for(let i=0;i<600;i++)step(w);
 w.status='end';
 const parts=JSON.stringify(report(w)).match(/[\s\S]{1,6000}/gu);
 const r=JSON.parse(parts.join(''));
 assert.equal(r.frames.length,50*8);
 assert.equal(r.stages.length*4,r.runs.length);
 assert.ok(r.stages.includes('A'));
 assert.ok(/[^A]/.test(r.stages));
 for(let i=0;i<r.stages.length;i++){
  const n=k=>r.runs.charCodeAt(4*i+k)-65,start=n(0)+W*n(1);
  for(let j=start;j<start+n(2);j++)assert.equal(r.stages.charCodeAt(i)-65,Math.ceil(w.openedAt[j]*240/w.tick))
 }
});
test('Deathmatch: čas návratu ve všech rychlostech, obsazené základny, kamera a vybití',()=>{
 for(let speed=0;speed<4;speed++){
  const w=arena(4,false,speed,[],91,3,['Zdeněk']),p=w.players[0];
  assert.ok(!w.teams&&w.bases.every(b=>b.neutral));
  p.watch=2;assert.equal(view(w,0).focus,0);
  p.power=-10;step(w);assert.equal(p.deaths,1);
  for(let i=0;i<209;i++)step(w);
  assert.ok(!p.alive);assert.equal(view(w,0).focus,2);
  assert.equal(view(w,0).players.find(v=>v.id===0).name,'Zdeněk');
  assert.equal(w.scores.reduce((a,b)=>a+b),0);
  step(w);assert.ok(p.alive&&p.shield>w.tick&&p.hp===100);
  assert.equal(p.x,w.bases[0].x);assert.equal(view(w,0).focus,0);
 }
});
test('Fraglimit a úplná mapa s prvním autorem každého vykutaného bodu',()=>{
 const w=arena(2,false,1,[],42,1),[p,q]=w.players;
 assert.throws(()=>report(w));
 w.rocks=[];w.bases=[];w.g.fill(0);
 Object.assign(p,{x:300,y:300,input:{dir:0,fire:false}});
 Object.assign(q,{x:400,y:300,hp:20});
 w.shots.push({x:396,y:300,d:0,owner:0,age:1});
 step(w);assert.equal(w.status,'finishing');for(let i=0;i<90;i++)step(w);assert.equal(w.status,'end');assert.equal(w.winner,0);
 assert.equal(p.kills,1);assert.equal(q.deaths,1);assert.ok(p.dug>0);
 const {runs}=report(w),g=new Uint8Array(W*H),o=new Uint8Array(W*H);
 for(let i=0;i<runs.length;i+=4){
  const n=k=>runs.charCodeAt(i+k)-65,start=n(0)+W*n(1);
  g.fill(1,start,start+n(2));o.fill(n(3),start,start+n(2))
 }
 assert.deepEqual(g,w.g);assert.deepEqual(o,w.owners);
});

test('Bot s nízkou energií upřednostní návrat před pronásledováním',()=>{
 const w=arena(2,false,1,[0]),[p,q]=w.players,b=w.bases[0];
 w.rocks=[];w.g.fill(1);
 const sign=b.y<H/2?1:-1;
 p.y+=sign*60;p.power=10;
 q.x=p.x+50;q.y=p.y;
 for(let i=0;i<200;i++)step(w);
 assert.ok(p.alive&&p.power>70);
 assert.ok(Math.abs(p.y-b.y)<29);
});

test('Každý dopad prskance odkryje hlínu a balvan zastaví let',()=>{
 const w=arena(2);w.g.fill(0);w.bases=[];w.rocks=[{x:430,y:400,r:13}];
 Object.assign(w.players[0],{x:400,y:400,power:0});step(w);
 const blast=w.events.find(e=>e.type==='out');
 assert.equal(blast.impacts.length,1620);
 const area=()=>w.g.reduce((sum,v)=>sum+v,0);
 const start=area();for(let i=0;i<15;i++)step(w);
 const middle=area();for(let i=0;i<75;i++)step(w);
 assert.ok(start<middle&&middle<area());
 for(let i=0;i<blast.impacts.length;i+=2){
  const x=blast.x+blast.impacts.charCodeAt(i)-256,y=blast.y+blast.impacts.charCodeAt(i+1)-256;
  assert.equal(w.g[y*W+x],1);
  if(Math.abs(y-400)<4)assert.ok(x<420);
 }
 assert.equal(w.g[400*W+430],0)
});

test('Respawn vynechá základnu s obráncem u stěny i hlídaný výjezd',()=>{
 const w=arena(3,false,1,[],4,5),[p,guard,camper]=w.players;
 const [a,b,c]=w.bases;
 Object.assign(guard,{x:a.x+26,y:a.y+23});
 Object.assign(camper,{x:b.x,y:b.y+65});
 Object.assign(p,{alive:false,died:-210});step(w);
 assert.equal(p.x,c.x);assert.equal(p.y,c.y)
})
test('Retro kámen: pouze zásahy lidí, přesně 23, pocta jednou pro všechny',()=>{
 const w=arena(4,false,1,[3]);
 const rock=w.tributeRock;
 assert.deepEqual(w.rocks.filter(r=>r.retro),[rock]);
 assert.equal(view(w,0).tributeAt,null);
 // A shot starting inside the obstacle isolates actual impact handling from map travel.
 const impact=(r,owner)=>{w.shots.push({x:r.x,y:r.y,d:0,owner,age:1});step(w)};
 impact(w.rocks.find(r=>!r.retro&&!r.edge),0);
 impact(rock,3);
 assert.equal(w.tributeHits,0);
 for(let i=0;i<22;i++)impact(rock,i%2);
 assert.equal(w.tributeAt,null);
 impact(rock,1);
 assert.equal(w.tributeAt,w.tick);
 const marker=w.tributeAt;
 impact(rock,0);
 assert.equal(w.tributeHits,23);
 assert.equal(w.tributeAt,marker);
 assert.ok(w.rocks.includes(rock));
 w.players[2].x=rock.x<750?1450:50;
 for(let id=0;id<4;id++){
   const packets=[];transmit(w,{id,send:p=>packets.push(p)},true);
   assert.equal(packets.at(-1).frame.tributeAt,marker);
   assert.equal('tributeHits' in packets.at(-1).frame,false)
 }
 assert.equal(view(w,2).rocks.some(r=>r.retro),false);
 assert.equal(arena().tributeAt,null);
});

test('Bot projede oběma vraty i po změně cíle a při návratu dobije energii',()=>{
 for(let speed=0;speed<4;speed++)for(const sign of [-1,1])for(const returning of [false,true]){
  const w=arena(2,false,speed,[0]),[p,q]=w.players,b=w.bases[0];
  w.rocks=[];w.g.fill(1);w.boxes=[];
  Object.assign(b,{x:650,y:400});
  Object.assign(w.bases[1],{x:1200,y:500});
  Object.assign(q,{x:1200,y:500});
  Object.assign(p,{x:650+(returning?17:0),y:400+sign*44,power:returning?10:100});
  Object.assign(p.brain,{exit:sign,goal:{x:650,y:400-sign*240},timeout:30,trail:30});
  for(let i=0;i<165;i++){step(w);if(returning&&p.power>50)break}
  if(returning)assert.ok(Math.abs(p.y-b.y)<=21&&p.power>40);
  else assert.ok((p.y-b.y)*sign < -60)
 }
});

test('Bot zvenku objede všechny rohy při průzkumu i návratu k dobíjení',()=>{
 for(let speed=0;speed<4;speed++)for(const sx of [-1,1])for(const sy of [-1,1]){
  const w=arena(2,false,speed,[0]),[p,q]=w.players,b=w.bases[0];
  w.rocks=[];w.boxes=[];w.g.fill(1);
  Object.assign(w.bases[1],{x:1200,y:500});
  Object.assign(q,{x:1200,y:500});Object.assign(b,{x:650,y:400});
  for(const back of [false,true]){
   Object.assign(p,{x:b.x+44*sx,y:b.y+41*sy,power:back?10:100,moving:false});
   Object.assign(p.brain,{path:[{x:b.x,y:b.y,cost:0}],at:0,avoid:0,
     goal:{x:b.x-145*sx,y:b.y-90*sy},timeout:30,trail:30});
   const reached=()=>back?p.power>35:(p.x-b.x)*sx < -60;
   for(let i=0;i<330&&!reached();i++)step(w);
   assert.ok(p.alive&&reached(),JSON.stringify({speed,sx,sy,back,x:p.x,y:p.y}))
  }
 }
});
