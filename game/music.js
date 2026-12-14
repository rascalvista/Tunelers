// Both scores use a descending E–D–B motif. Render once per audio context.
export const rate=24000;
const tau=2*Math.PI;
export function renderMarch(game=false){
 const step=game?4500:3000;
 const mix=new Float32Array(256*step);
 let seed=132;
 function play(start,length,key,gain,voice){
  const n=Math.floor(length*step),hz=440*2**((key-69)/12);
  let previous=0,filtered=0;
  for(let i=0;i<n;i++){
   const t=i/rate,u=i/n,phase=t*hz*tau;
   let sample;
   if(voice==='kick'){
    sample=Math.sin(tau*(49*t+2.9*(1-Math.exp(-52*t))))*Math.exp(-13*t)
   }else if(voice==='snare'||voice==='hat'){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    sample=voice==='hat'?noise-previous:noise+.55*Math.sin(tau*181*t);
    previous=noise;
    sample*=Math.exp(-5*u)
   }else if(voice==='riff'){
    const chord=Math.sin(phase)+.78*Math.sin(phase*1.501)+.4*Math.sin(phase*2.004);
    filtered+=.54*(Math.tanh(3*chord)-filtered);
    sample=filtered*Math.exp(-1.6*u)
   }else if(voice==='pad'){
    sample=(Math.sin(phase)+Math.sin(phase*1.004)+.55*Math.sin(phase*1.5))*.4*Math.sin(Math.PI*u)
   }else if(voice==='bell'){
    sample=Math.sin(phase+1.6*Math.sin(phase*2.01)*Math.exp(-7*t))*Math.exp(-4*u)
   }else{
    sample=(Math.sin(phase)+.34*Math.sin(phase*2)+.18*Math.sin(phase*3))*Math.exp(-1.25*u)
   }
   mix[(start*step+i)%mix.length]+=gain*sample*Math.min(1,i/42,(n-i)/320)
  }
 }
 const roots=[28,28,31,26,28,28,24,26,24,26,28,31,24,26,23,23];
 roots.forEach((root,bar)=>{
  const at=16*bar;
  if(game){
   play(at,20,root+12,.17,'pad');
   for(const beat of [0,6,10])play(at+beat,4,root,.24,'bass');
   play(at,3,0,.29,'kick');
   if(bar%2)play(at+10,2,0,.18,'kick');
   if(bar%4!==3)play(at+8,2,0,.068,'snare');
   if(bar%4===0 || bar===10){
    for(const [beat,key] of [[0,64],[6,62],[12,59]]){
     play(at+beat,8,key,.085,'bell');
     play(at+beat+3,9,key,.026,'bell')
    }
   }
   return
  }
  const riff=bar%4===3?[0,3,6,8,10,12,14]:[0,2,3,6,8,11,14];
  for(const beat of riff){
   const key=root+(beat===11?7:beat===14?2:0);
   const length=beat%8===0?1.85:.87;
   play(at+beat,length,key+12,.31,'riff');
   play(at+beat,length,key,.36,'bass')
  }
  for(const beat of [0,3,6,8,11])play(at+beat,2,0,.57,'kick');
  for(const beat of [4,12])play(at+beat,2,0,.44,'snare');
  for(let beat=0;beat<16;beat+=2)play(at+beat,beat%4?.9:.5,0,.105,'hat');
  if(bar%4===3)for(const beat of [10,11,13,14,15])play(at+beat,.95,0,.19,'snare');
  if(bar>=4 && bar<15){
   const melody=bar%2?[55,59,62]:[64,62,59];
   melody.forEach((key,i)=>play(at+[0,6,10][i],5,key,.2,'bell'))
  }
 });
 for(let i=0;i<mix.length;i++)mix[i]=.94*Math.tanh(mix[i]*1.45);
 return mix
}
