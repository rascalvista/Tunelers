import {tr} from './language.js?v=tunnelers';
import {menuArt,surface,tank} from './art.js?v=gold-en';
import {paint} from './engine.js?v=gold-en';
export const $=id=>document.getElementById(id);
const alphabet={
 T:[127,127,28,28,28,28,28,28,28],
 U:[99,99,99,99,99,99,99,127,62],
 N:[99,115,123,123,111,111,103,99,99],
 E:[127,127,96,96,126,96,96,127,127],
 L:[96,96,96,96,96,96,96,127,127],
 S:[63,127,96,124,62,31,3,127,126],
 R:[126,127,99,99,126,124,110,103,99]
}
export function logo(){
 const title='TUNNELERS',c=$('logo'),s=6;c.width=(8*title.length+1)*s;c.height=12*s;
 const a=c.getContext('2d');
 function draw(color,dx,dy,pad){
  a.fillStyle=color;
  Array.from(title).forEach((letter,i)=>alphabet[letter].forEach((bits,y)=>{
   for(let j=0;j<7;j++)if(bits&(64>>j))a.fillRect((1+i*8+j)*s+dx-pad,(1+y)*s+dy-pad,s+2*pad,s+2*pad)
  }))
 }
 draw('#210d06',1,5,4);draw('#823407',0,8,2);draw('#ba5209',0,5,1);draw('#ffde69',0,-2,0);
 const g=a.createLinearGradient(0,5,0,60);
 for(let [n,color] of [[0,'#fff797'],[.46,'#ffcc42'],[.47,'#ffa326'],[1,'#ff8612']])g.addColorStop(n,color);
 draw(g,0,0,0)
}
const icons={
 bot:'M7 1h2v3h4v2h2v7h-2v2H3v-2H1V6h2V4h4zM3 7v5h10V7zM5 8h2v3H5zm4 0h2v3H9z',
 plus:'M6 1h4v5h5v4h-5v5H6v-5H1V6h5z',
 key:'M1 4h2V2h5v2h2v2h6v5h-2V9h-2v2h-2V9H9v2H8v1H3v-2H1zm3 1v4h3V5z',
 book:'M1 1h12v2h2v12H3v-2H1zm2 2v8h8V3zm1 10v1h9V4h-1v9zM5 5h4v1H5zm0 2h3v1H5z',
 full:'M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zm4 8h2v6H9v-2h4zM1 9h2v4h4v2H1z',
 pause:'M3 2h4v12H3zm6 0h4v12H9z',
 mute:'M1 6h3l4-4v12l-4-4H1zm9-1 2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2-2-2z',
 sound:'M0 6h3l5-4v12l-5-4H0zm10-1h2v6h-2zm2-3h2v2h-2zm2 2h2v8h-2zm-2 8h2v2h-2z',
 bolt:'M7 0h7l-4 6h4L4 16l2-7H2z',
 shield:'M2 1h12v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V3h2zm1 2v5h1v2h2v2h4v-2h2V8h1V3z',
 hit:'M7 0h2v4H7zm0 12h2v4H7zM0 7h4v2H0zm12 0h4v2h-4zM6 6h4v4H6zM2 2h3v2H4v1H2zm9 0h3v3h-2V4h-1zM2 11h2v1h1v2H2zm10 0h2v3h-3v-2h1z',
 copy:'M5 1h10v11H5zm2 2v7h6V3zM1 5h2v8h8v2H1z'
};
export const pic=n=>'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[n]+'"/></svg>';
export function init(){
 logo();for(const i of document.querySelectorAll('[data-pic]'))i.innerHTML=pic(i.dataset.pic);

 for(let el of document.querySelectorAll('.meter div'))el.innerHTML='<span></span>'.repeat(10)
}
let backdrop,lastPaint=-100;
const still=matchMedia('(prefers-reduced-motion: reduce)');
export function animateMenu(time){
 if(!backdrop||still.matches||document.hidden||time-lastPaint<50)return;
 lastPaint=time;backdrop(time)
}
export function drawMenu(){
 const c=$('wall'),k=Math.min(1,1000/innerWidth,750/innerHeight);c.width=Math.round(k*innerWidth);c.height=Math.round(k*innerHeight);backdrop=menuArt(c);backdrop(500)
}
export function thumbnail(side,mark){
 const c=surface(54,34),a=c.getContext('2d');tank(a,20,17,side,mark,0,32);return c
}
let cached='';
export function hud(w,me){
 const key=w.scores.join()+':'+me.hp+':'+me.power+':'+me.side;
 if(key===cached)return;cached=key;
 for(let [n,val] of [['health',me.hp],['energy',me.power]]){
   const el=$(n);el.setAttribute('aria-label',(n==='health'?tr('Štít '):tr('Energie '))+Math.ceil(val)+' %');
   el.querySelectorAll('span').forEach((s,i)=>s.classList.toggle('lit',i*10<val))
 }
 $('score').innerHTML=w.scores.map((n,i)=>'<span style="color:'+(i===me.side?'#ffde8e':'#ffefd2')+'"><em style="--color:'+paint[i]+'"></em>'+Number(n)+'</span>').join('∶')
}
