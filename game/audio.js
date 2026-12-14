import {renderMarch,rate} from './music.js';
let ctx,master,track,source,level,inMenu=false,hidden=false;
export let musicOff=localStorage.getItem('tn-music')==='1';
export function menu(active,background=false){
 inMenu=active;hidden=background;
 const play=ctx&&inMenu&&!hidden&&!muted&&!musicOff;
 if(play&&!source){
  if(!track){
   const data=renderMarch();
   track=ctx.createBuffer(1,data.length,rate);track.getChannelData(0).set(data)
  }
  source=ctx.createBufferSource();source.buffer=track;source.loop=true;
  level=ctx.createGain();level.gain.setValueAtTime(0,ctx.currentTime);
  level.gain.linearRampToValueAtTime(.62,ctx.currentTime+.18);
  source.connect(level);level.connect(master);source.start()
 }else if(!play&&source){
  level.gain.cancelScheduledValues(ctx.currentTime);
  level.gain.setTargetAtTime(0,ctx.currentTime,.018);
  source.stop(ctx.currentTime+.1);source=null
 }
}
export function playingMusic(){return !!source}
export function toggleMusic(){
 musicOff=playingMusic();localStorage.setItem('tn-music',musicOff?'1':'0');
 if(!musicOff){if(muted)toggle();else unlock()}
 menu(inMenu,hidden)
}
export let muted=localStorage.getItem('tn-mute')==='1';
export function unlock(){
 if(muted)return;
 try{
  if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=.29;master.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  menu(inMenu,hidden)
 }catch{}
}
export function toggle(){
 muted=!muted;localStorage.setItem('tn-mute',muted?'1':'0');
 if(!muted)unlock();if(master)master.gain.value=muted?0:.29;menu(inMenu,hidden)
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
 const x=(e.x-me.x)/120,y=(e.y-me.y)/67.5;
 if(Math.abs(x)>1||Math.abs(y)>1)return;
 let v=1/(1+Math.hypot(x,y)*3);
 switch(e.type){
  case 'fire':note(550,85,.145,.38*v,x,'sawtooth');note(0,0,.11,.57*v,x,'noise');break;
  case 'out':note(0,0,.84,2*v,x,'noise');note(115,24,.6,.87*v,x,'sawtooth');break;
  case 'hit':note(185,32,.21,.6*v,x);note(0,0,.2,.9*v,x,'noise');break;
  case 'soil':case 'dig':note(0,0,.115,(e.type==='soil'?.51:.23)*v,x,'noise');break;
  case 'stone':note(1300,360,.15,.23*v,x,'triangle');break;
 }
}

export function introCue(shot){
 if(shot===3){note(175,45,.13,.6,0,'noise');note(85,39,.2,.4,0,'triangle')}
 if(shot===4)note(340,92,.07,.29,0,'square');
 if(shot===5)note(520,645,.12,.16,0,'sine');
 if(shot===6){
  for(let i=0;i<5;i++)note(42+i*5,32+i*4,.14,.29,0,'sawtooth',i*.095);
  note(35,63,.9,.22,0,'triangle',.38)
 }
 if(shot===8||shot===9)note(62,53,.54,.24,0,'triangle')
}
