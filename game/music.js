// Each arrangement has sixteen bars. Steps are sixteenth notes.
export const rate=24000;
const tau=2*Math.PI;
export function renderMarch(game=false,choice=0){
 const step=(game?[4500,5000,4000]:[3000,2500,3600])[choice];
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
   }else if(voice==='brass'){
    const swell=Math.min(1,t*21,(1-u)*3);
    sample=swell*(Math.sin(phase)+.36*Math.sin(phase*2.003)+.21*Math.sin(phase*3))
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
 function convoy(bar){
  const at=16*bar;
  const root=[26,26,29,25,26,31,29,24,34,31,26,26,34,36,33,25][bar];
  const pattern=bar%2?[0,1,4,7,8,10,12,15]:[0,3,4,6,8,9,12,14];
  for(const beat of pattern){
   const key=root+(beat===7?7:beat===14?3:0);
   play(at+beat,beat%4===0?1.8:.76,key+12,.35,'riff');
   play(at+beat,1.45,key,.37,'bass')
  }
  for(const beat of [0,3,6,8,10,14])play(at+beat,2,0,.52,'kick');
  for(const beat of [4,12])play(at+beat,2,0,.46,'snare');
  for(let i=0;i<16;i+=2)play(at+i,.84,0,.1,'hat');
  if(bar%4===3)for(const beat of [9,11,13,14,15])play(at+beat,.9,0,.25,'snare');
  if(bar>=4){
   const call=bar%2?[57,53,52,49]:[50,57,60,62];
   call.forEach((key,i)=>play(at+[0,3,6,12][i],3.7,key,.21,'brass'))
  }
 }
 function foundry(bar){
  const at=bar*16;
  const root=[30,30,30,31,30,33,35,28,26,26,28,28,30,33,31,31][bar];
  for(const beat of [0,2,5,8,11,13]){
   play(at+beat,2,root+(beat===5?12:0),.44,'bass');
   if(beat!==2)play(at+beat,beat===0?4:1.6,root+12,.32,'riff')
  }
  for(const beat of [0,5,8,11,13])play(at+beat,2,0,.61,'kick');
  play(at+8,3,0,.46,'snare');
  for(const beat of [2,6,10,14])play(at+beat,1.2,0,.145,'hat');
  if(bar%4===3)for(let beat=12;beat<16;beat++)play(at+beat,.95,0,.27,'snare');
  if(bar<8 || bar>=12){
   play(at,7,root+19,.24,'brass');
   play(at+11,4,root+24,.19,'brass')
  }else play(at,17,root+12,.31,'pad')
 }
 function shaft(bar){
  const at=bar*16;
  const root=[26,26,29,24,26,26,22,24,31,31,29,24,26,22,25,25][bar];
  play(at,22,root+12,.22,'pad');
  play(at,7,root,.31,'bass');
  play(at+10,5,root+7,.18,'bass');
  for(const beat of [0,3])play(at+beat,3,0,beat?.14:.29,'kick');
  if(bar%2===1)play(at+12,3,0,.075,'snare');
  if(bar%4===0 || bar===14){
   const phrase=bar===8?[62,60,57,55]:[57,53,52,50];
   phrase.forEach((key,i)=>{
    play(at+i*5,9,key,.105,'bell');
    play(at+i*5+3,10,key,.032,'bell')
   })
  }
 }
 function patrol(bar){
  const at=bar*16;
  const root=[33,33,28,28,29,29,26,28,33,31,29,28,26,26,28,32][bar];
  for(const beat of [0,3,6,10,12]){
   play(at+beat,2.7,root+(beat===6?7:0),.235,'bass')
  }
  for(const beat of [0,10])play(at+beat,2,0,.24,'kick');
  for(const beat of [2,6,10,14])play(at+beat,.6,0,.04,'hat');
  play(at+8,2,0,.095,'snare');
  if(bar%4===3)for(const beat of [13,14,15])play(at+beat,.85,0,.05,'snare');
  if(bar%2===0)play(at,28,root+12,.15,'pad');
  if(bar>=4 && bar%2===1){
   play(at,8,root+19,.084,'brass');
   play(at+8,6,root+12,.068,'brass')
  }
 }
 const roots=[28,28,31,26,28,28,24,26,24,26,28,31,24,26,23,23];
 roots.forEach((root,bar)=>{
  if(choice===1)return game?shaft(bar):convoy(bar);
  if(choice===2)return game?patrol(bar):foundry(bar);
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
