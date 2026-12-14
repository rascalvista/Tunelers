// Three pre-rendered camera shots keep the film inexpensive on touch devices.
export const introDuration=4600;
const films=new Map();
export function prepareIntro(side=0,mark=0){
 const key=side+'-'+Number(Boolean(mark&&side<2));
 if(films.has(key))return films.get(key);
 const film=document.createElement('video');
 film.muted=true;film.playsInline=true;film.preload='auto';
 film.src=new URL('./hangar-'+key+'.mp4?v=1.0.5',import.meta.url).href;
 films.set(key,film);film.load();return film
}
let previousFilm,previousTime=-1;
export function drawIntro(canvas,ms,side,mark){
 const film=prepareIntro(side,mark),t=Math.max(0,ms/1000);
 const ctx=canvas.getContext('2d');
 if(film!==previousFilm||ms<previousTime){
  previousFilm?.pause();
  film.currentTime=0;
  ctx.fillStyle='#100c0b';ctx.fillRect(0,0,canvas.width,canvas.height);
  film.play().catch(()=>{});
 }
 previousFilm=film;previousTime=ms;
 if(film.readyState>=2){
  // Catch up after a slow load, autoplay restriction or background tab.
  if(!film.seeking&&Math.abs(film.currentTime-t)>.16)film.currentTime=t;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(film,0,0,canvas.width,canvas.height)
 }
 return t<2.66?0:t<3.12?1:2
}
