import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync,existsSync} from 'node:fs';
import {Wire,randomCode,dial} from '../game/rooms.js';
import {arena,step} from '../game/engine.js';
import {Client,transmit} from '../game/network.js';
test('Odkazy nezamíří mimo cestu projektu na GitHub Pages',()=>{
 const html=readFileSync('index.html','utf8');
 for(const [,path] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const url=new URL(path,'https://example.org/Tunelers/');
  assert.ok(url.pathname.startsWith('/Tunelers/')&&existsSync(url.pathname.slice("/Tunelers/".length)),path)
 }
});
test('Šestimístný kód vede do správné místnosti',()=>{
 const id=randomCode();
 assert.match(id,/^[A-HJ-NP-Z2-9]{6}$/);
 assert.equal(dial({connect(name,options){assert.equal(options.label,'tuneler-v2');return name}},id),'tuneler-online-v2-'+id)
});
class Channel extends EventEmitter{
 open=true;
 dataChannel={bufferedAmount:0};
 send(msg){this.other.emit('data',structuredClone(msg))}
 close(){this.open=false;this.emit('close')}
}
test('Přenos herní mapy, vstupu a stavu mezi dvěma klienty přes simulovaný kanál',()=>{
 const a=new Channel(),b=new Channel();
 a.other=b;b.other=a;
 const w=arena(2,false,1,[]);let player,closed=0;
 const host=new Wire(a,c=>{c.id=1},(c,m)=>{c.ack=m.n;w.players[1].input={dir:m.dir,fire:m.fire}},()=>closed++);
 const guest=new Wire(b,c=>{player=new Client(1,c)},(_,m)=>{
  if(m.k==='ground')player.ground(m.map);
  else if(m.k==='frame')player.receive(m,performance.now())
 },()=>closed++);
 try{
  a.emit('open');b.emit('open');transmit(w,host,true);
  assert.equal(player.state.tick,0);
  player.send({dir:2,fire:true},performance.now());
  assert.equal(host.ack,1);assert.equal(w.players[1].input.fire,true);
  step(w);transmit(w,host);
  assert.equal(player.state.tick,w.tick);
  a.dataChannel.bufferedAmount=20000;
  step(w);transmit(w,host);
  assert.equal(player.state.tick,w.tick-1);
  transmit(w,host,true);assert.equal(player.state.tick,w.tick)
 }finally{host.close();guest.close();guest.close()}
 assert.equal(closed,2)
});
