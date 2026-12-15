import test from 'node:test';
import assert from 'node:assert/strict';
import {arena,step,view,W} from '../game/engine.js';

function match(limit=5){
 const w=arena(4,true,1,[],100,limit);
 w.rocks=[];w.bases=[];w.boxes=[];
 w.players.forEach((p,i)=>Object.assign(p,{x:500+i*35,y:400,d:0}));
 return w
}

test('Minu vidí jen její tým, po 3 s zabije majitele a po návratu se nedoplní',()=>{
 const w=match(),p=w.players[0];
 p.place=true;step(w);
 assert.deepEqual(w.players.map(o=>view(w,o.id).mines.length),[1,1,0,0]);
 for(let i=0;i<179;i++)step(w);
 assert.ok(p.alive);
 step(w);
 assert.ok(!p.alive);
 assert.equal(w.feed[0].cause,'mine');
 assert.deepEqual(w.scores,[0,0]);
 w.bases=[{x:800,y:400,id:0}];
 for(let i=0;i<210;i++)step(w);
 assert.ok(p.alive);assert.equal(p.stock,0)
});

test('Nejvýše dvě miny na hráče, společný fraglimit v Team DM',()=>{
 const w=match(1),p=w.players[0];
 p.stock=3;
 for(let i=0;i<3;i++){p.place=true;step(w)}
 assert.equal(p.stock,1);assert.equal(w.mines.length,2);
 p.y=500;w.players[2].x=500;
 for(let i=0;i<400;i++)step(w);
 assert.equal(w.status,'end');assert.equal(w.winner,0);
 assert.deepEqual(w.scores,[1,0]);assert.equal(p.kills,1);
 assert.equal(w.feed[0].victim,2)
});

test('Skrytá bedna, deset ran po 0,75 s a návrat k laseru',()=>{
 const w=match(),p=w.players[0];
 w.boxes=[{x:p.x,y:p.y,item:'shells'}];
 assert.equal(view(w,0).boxes.length,0);
 w.g[p.y*W+p.x]=1;
 p.d=2;p.input.fire=true;
 const shots=[];
 for(let i=0;i<1100;i++){
  step(w);
  for(const e of w.events)if(e.type==='fire'&&e.t===w.tick)shots.push(e)
 }
 assert.equal(p.shells,0);
 assert.deepEqual(shots.filter(s=>s.shell).map(s=>s.t),Array.from({length:10},(_,i)=>1+i*45));
 assert.equal(shots[10].shell,false)
});

test('Kanón ubere polovinu štítu a výbuch otevře okolní zeminu',()=>{
 const w=match(),p=w.players[0],target=w.players[2];
 for(let x=p.x;x<=target.x;x++)w.g[400*W+x]=1;
 p.shells=10;p.tap=true;
 for(let i=0;i<38;i++)step(w);
 assert.equal(target.hp,50);
 assert.equal(w.g[410*W+target.x-8],1);
 assert.equal(w.players[1].hp,100)
});

test('Zvuk za okrajem nezobrazuje výbuch, vzdálené události se neposílají',()=>{
 const w=match();
 w.events=[{x:690,y:400,type:'out',n:1,rays:[1]},{x:741,y:400,type:'fire',n:2}];
 const events=view(w,0).events;
 assert.equal(events.length,1);assert.equal(events[0].audioOnly,true);
 assert.equal(events[0].rays,undefined)
});

test('Osm beden, kamínky jen u zakopaných beden v dohledu',()=>{
 const w=arena(2,false,1,[],100);
 assert.equal(w.boxes.length,8);
 const [p,q]=w.players;
 Object.assign(p,{x:500,y:400});
 Object.assign(q,{x:900,y:400});
 w.g.fill(0);
 w.boxes=[{x:550,y:400,item:'mine'},{x:510,y:400,due:200}];
 assert.deepEqual(view(w,0).gravel,[{x:550,y:400}]);
 assert.deepEqual(view(w,1).gravel,[]);
 w.g[400*W+550]=1;
 assert.deepEqual(view(w,0).gravel,[]);
 assert.equal(view(w,0).boxes.length,1);
 p.x=550;step(w);
 assert.deepEqual(view(w,0).gravel,[]);
 assert.deepEqual(view(w,0).boxes,[])
});

test('Soupeř vidí hlínu a záblesk, tým původní ikonu',()=>{
 const w=match(),p=w.players[0];
 p.place=true;step(w);
 assert.deepEqual(view(w,1).soilHints,[]);
 const hint=()=>view(w,2).soilHints[0];
 assert.deepEqual(hint(),{x:p.x,y:p.y,flash:false});
 w.tick=w.mines[0].armed;
 for(let i=0;i<9;i++,w.tick++)assert.equal(hint().flash,true);
 assert.equal(hint().flash,false);
 while(!hint().flash&&w.tick<w.mines[0].armed+481)w.tick++;
 const gap=w.tick-w.mines[0].armed;
 assert.ok(gap>=300&&gap<=480);
 w.players[2].x+=300;assert.equal(hint(),undefined);
 w.players[2].x-=300;w.mines=[];assert.equal(hint(),undefined)
});
