import {renderMarch,renderFinale,rate} from './music.js?v=finale';
let ctx,master,source,level,inMenu=false,hidden=false,inGame=false,inFinale=false;
const tracks=new Map();
const keyFor=game=>game?'tn-game-track':'tn-menu-track';
// Move every existing installation to the new default pair once.
// Later choices remain personal and are stored normally.
try{
 if(localStorage.getItem('tn-track-defaults-1.0.6')!=='foundry-night'){
  localStorage.setItem('tn-menu-track','2');
  localStorage.setItem('tn-game-track','2');
  localStorage.setItem('tn-track-defaults-1.0.6','foundry-night')
 }
}catch{}
export function selection(game){
 const index=Number(localStorage.getItem(keyFor(game)));
 // The default pair is Slévárna in the menu and Noční hlídka in the arena.
 // A stored choice still wins for returning players.
 return [0,1,2].includes(index)?index:2
}
export function selectTrack(game,index){
 localStorage.setItem(keyFor(game),String(index));
 menu(!game,false,game);
 if(muted || musicOff)toggleMusic();
 else unlock()
}
export let musicOff=localStorage.getItem('tn-music')==='1';
export function prepareTrack(game,finale=false){
 const choice=selection(game);
 const id=finale?6:Number(game)*3+choice;
 if(!ctx || tracks.has(id) || musicOff || muted)return;
 const data=finale?renderFinale():renderMarch(game,choice);
 const buffer=ctx.createBuffer(1,data.length,rate);
 buffer.getChannelData(0).set(data);
 tracks.set(id,buffer)
}
export function menu(active,background=false,game=false,finale=false){
 const fade=inFinale||finale?.5:.1;inFinale=finale;
 inMenu=active;hidden=background;inGame=game;
 const id=finale?6:Number(game)*3+selection(game);
 const play=ctx && (active||game) && !hidden && !muted && !musicOff;
 if(source && (!play || source.buffer!==tracks.get(id))){
  level.gain.cancelScheduledValues(ctx.currentTime);
  level.gain.setTargetAtTime(0,ctx.currentTime,fade/5);
  source.stop(ctx.currentTime+fade);source=null
 }
 if(play && !source){
  prepareTrack(game,finale);
  source=ctx.createBufferSource();source.buffer=tracks.get(id);source.loop=true;
  level=ctx.createGain();level.gain.setValueAtTime(0,ctx.currentTime);
  level.gain.linearRampToValueAtTime(finale?.18:game?.26:.53,ctx.currentTime+(finale?.75:.35));
  source.connect(level);level.connect(master);source.start()
 }
}
export function playingMusic(){return !!source}
export function toggleMusic(){
 musicOff=playingMusic();localStorage.setItem('tn-music',musicOff?'1':'0');
 if(!musicOff){if(muted)toggle();else unlock()}
 menu(inMenu,hidden,inGame,inFinale)
}
export let muted=localStorage.getItem('tn-mute')==='1';
export function unlock(){
 if(muted)return;
 try{
  if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=.29;master.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  menu(inMenu,hidden,inGame,inFinale)
 }catch{}
}
export function toggle(){
 muted=!muted;localStorage.setItem('tn-mute',muted?'1':'0');
 if(!muted)unlock();if(master)master.gain.value=muted?0:.29;menu(inMenu,hidden,inGame,inFinale)
}
function note(from,to,t,volume,pan=0,wave='square',delay=0){
 if(!ctx||muted||ctx.state!=='running')return;
 let at=ctx.currentTime+delay,amp=ctx.createGain(),o;
 if(wave==='noise'){
  let len=Math.ceil(ctx.sampleRate*t),buf=ctx.createBuffer(1,len,ctx.sampleRate),v=buf.getChannelData(0),last=0;
  for(let i=0;i<len;i++){last=.65*last+.35*(Math.random()*2-1);v[i]=last}
  o=ctx.createBufferSource();o.buffer=buf
 }else{
  o=ctx.createOscillator();o.type=wave;
  o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+t)
 }
 amp.gain.setValueAtTime(volume,at);amp.gain.exponentialRampToValueAtTime(.0001,at+t);
 o.connect(amp);if(ctx.createStereoPanner){let p=ctx.createStereoPanner();p.pan.value=pan; amp.connect(p);p.connect(master)}else amp.connect(master);
 o.start(at);o.stop(at+t)
}
export function click(){note(530,720,.078,.28)}
export function startSound(){[330,440,660].forEach((f,i)=>note(f,f,.19,.32,0,'square',i*.09))}
export function mix(e,me){
 const dx=(e.x-me.x)/120,y=(e.y-me.y)/67.5;
 const edge=Math.max(Math.abs(dx),Math.abs(y));
 if(edge>=2)return;
 const x=Math.max(-1,Math.min(1,dx));
 const v=Math.min(1,2-edge)/(1+Math.hypot(dx,y)*3);
 if(e.mine){
  note(1560,1560,.13,.48*v,x,'sine');
  note(69,18,1.25,1.35*v,x,'triangle')
 }
 if(e.shell||e.type==='impact'){
  note(125,29,.39,.86*v,x,'triangle');note(0,0,.32,.82*v,x,'noise');return
 }
 switch(e.type){
  case 'fire':note(550,85,.145,.38*v,x,'sawtooth');note(0,0,.11,.57*v,x,'noise');break;
  case 'out':note(0,0,.84,2*v,x,'noise');note(115,24,.6,.87*v,x,'sawtooth');break;
  case 'hit':note(185,32,.21,.6*v,x);note(0,0,.2,.9*v,x,'noise');break;
  case 'soil':case 'dig':note(0,0,.115,(e.type==='soil'?.51:.23)*v,x,'noise');break;
  case 'stone':note(1300,360,.15,.23*v,x,'triangle');break;
 }
}

export function introCue(cue){
 if(cue===1){note(184,52,.12,.53,0,'noise');note(89,45,.22,.38,0,'triangle');note(312,103,.063,.17,0,'square',.18)}
 if(cue===2){
  for(let i=0;i<4;i++)note(43+i*4,32+i*3,.13,.22,0,'sawtooth',i*.09);
  note(39,58,.93,.28,0,'triangle',.29)
 }
}
