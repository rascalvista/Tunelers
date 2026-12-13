// "Pod povrchem" — 16 bars at 120 BPM. One step = a sixteenth note.
// Render once, then let the audio clock loop it without timers or network requests.
export const rate=24000;
const unit=rate/8;
const roots=[38,34,41,36,38,34,31,33,34,36,38,41,31,34,33,33];
const phrases=[
 [0,62,3,3,65,1,6,69,2,9,67,2,12,65,3],
 [0,62,5,6,60,2,8,58,3,12,62,2,14,65,1],
 [0,69,4,5,72,2,8,69,2,10,67,2,13,65,2],
 [0,64,3,4,60,3,9,67,4,14,64,1],
 [0,62,3,3,65,1,6,69,2,9,72,2,12,74,3],
 [0,70,4,6,69,2,8,65,4,13,62,2],
 [0,67,3,4,65,2,6,62,2,10,58,2,12,55,3],
 [0,57,6,8,61,3,12,64,2,14,69,1],
 [0,70,6,7,69,1,8,65,4,12,62,3],
 [0,67,3,3,69,2,6,72,4,12,76,3],
 [0,74,7,8,69,3,12,65,3],
 [0,72,3,4,69,2,7,67,2,10,65,4],
 [0,67,4,6,70,2,8,74,3,12,72,2,14,70,1],
 [0,65,4,4,62,2,7,65,2,10,70,5],
 [0,69,5,6,64,2,8,61,4,13,57,2],
 [0,64,3,4,67,2,6,64,2,8,61,4,14,57,1]
];
export function renderMarch(){
 const pcm=new Float32Array(256*unit);
 let seed=4371;
 function voice(start,len,pitch,volume,kind){
  const n=Math.floor(len*unit),freq=440*2**((pitch-69)/12);
  let phase=0,prev=0;
  for(let i=0;i<n;i++){
   const t=i/rate,u=i/n;
   let v;
   if(kind==='kick'){
    phase+=(52+115*Math.exp(-t*48))/rate;
    v=Math.sin(6.283185*phase)*Math.exp(-t*16)
   }else if(kind==='snare'||kind==='hat'){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const r=seed/2147483648-1;
    v=(kind==='hat'?r-prev:r*.8+Math.sin(1120*t)*.38)*Math.exp(-5*u);prev=r
   }else{
    phase+=freq*(1+(kind==='lead'&&t>.16?.004*Math.sin(35*t):0))/rate;
    const p=phase%1,tri=1-4*Math.abs(p-.5);
    v=kind==='bass'?tri*.72+(p<.5?.28:-.28):kind==='arp'?(p<.25?.75:-.25):(p<.5?.67:-.67)+tri*.33;
    v*=kind==='arp'?Math.exp(-3*u):1-.34*u
   }
   pcm[(start*unit+i)%pcm.length]+=volume*v*Math.min(1,i/65,(n-i)/220)
  }
 }
 roots.forEach((root,bar)=>{
  const at=16*bar,phrase=phrases[bar],third=[38,31].includes(root)?3:4;
  for(let i=0;i<phrase.length;i+=3){
   const [beat,key,duration]=phrase.slice(i,i+3);
   voice(at+beat,duration-.16,key,.175,'lead');
   voice(at+beat+3,duration-.16,key,.035,'lead')
  }
  for(const beat of [0,3,6,8,11,14])voice(at+beat,beat%8===0?2.7:1.55,root+(beat===6?7:beat===11?12:0),.34,'bass');
  if(bar>=4&&bar<15)for(let beat=0;beat<16;beat+=2)
   voice(at+beat,1.75,root+24+[0,7,third,12][(beat/2)%4],.108,'arp');
  for(const beat of [0,6,8])voice(at+beat,2,0,.36,'kick');
  for(const beat of [4,12])voice(at+beat,1.65,0,.26,'snare');
  for(let beat=2;beat<16;beat+=4)voice(at+beat,.62,0,.085,'hat');
  if(bar%4===3)for(const beat of [10,11,13,14,15])voice(at+beat,.91,0,.11+.016*(beat-10),'snare')
 });
 return pcm
}
