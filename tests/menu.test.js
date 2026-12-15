import test from 'node:test';
import assert from 'node:assert/strict';
import {rate,renderMarch,renderFinale} from '../game/music.js';

test('Smyčka má 32 sekund, žádné přebuzení ani tiché takty',()=>{
 const pcm=renderMarch();
 assert.equal(pcm.length,32*rate);
 for(let i=0;i<16;i++){
  const bar=pcm.subarray(i*2*rate,(i+1)*2*rate);
  assert.ok(bar.every(v=>Math.abs(v)<1));
  assert.ok(bar.some(v=>Math.abs(v)>.2))
 }
});
test('První stisk noty spustí hudbu, během hry i na pozadí ztichne a volba se uloží',async()=>{
 const prefs=new Map();
 globalThis.localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
 let starts=0,stops=0,buffers=0;
 globalThis.AudioContext=class{
  currentTime=0;state='running';
  createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}}}}
  createBuffer(ch,n){buffers++;return {getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){return {connect(){},start(){assert.ok(this.loop);starts++},stop(){stops++}}}
 };
 const audio=await import('../game/audio.js');
 audio.menu(true);assert.equal(starts,0);
 audio.toggleMusic();audio.unlock();audio.menu(true);assert.equal(starts,1);
 audio.menu(false);assert.equal(stops,1);audio.unlock();assert.equal(starts,1);
 audio.menu(true);audio.menu(true,true);assert.equal(stops,2);
 audio.menu(true,false);assert.equal(starts,3);
 audio.toggleMusic();assert.equal(prefs.get('tn-music'),'1');assert.equal(audio.muted,false);
 audio.menu(false);audio.menu(true);assert.equal(starts,3);
 audio.toggleMusic();audio.toggle();assert.equal(stops,4);
 audio.toggle();assert.equal(starts,5);assert.equal(buffers,1);
 audio.menu(false,false,true);assert.equal(starts,6);
 audio.menu(false,false,true,true);assert.equal(starts,7);
 audio.unlock();assert.equal(starts,7);
 audio.menu(false,true,true,true);assert.equal(audio.playingMusic(),false);
 audio.menu(false,false,true,true);assert.equal(starts,8);
 audio.menu(false);assert.equal(audio.playingMusic(),false);
 assert.equal(buffers,3)
});
test('Návrat domů má čtyři fráze po 12 s a plynulý spoj smyčky',()=>{
 const pcm=renderFinale();
 assert.equal(pcm.length,48*rate);
 assert.ok(pcm.every(x=>Math.abs(x)<1));
 assert.ok(Math.abs(pcm[0]-pcm.at(-1))<.05);
 for(let i=0;i<48;i++)assert.ok(pcm.subarray(i*rate,(i+1)*rate).some(x=>Math.abs(x)>.1))
});
