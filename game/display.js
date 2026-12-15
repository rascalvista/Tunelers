import {tr} from './language.js?v=tunnelers';
// Some mobile browsers only offer an edge-to-edge view from the Home Screen.
export function setupDisplay(button, dialog){
 const doc=document, root=doc.documentElement;
 const standalone=matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
 const mobile=matchMedia('(pointer: coarse)');
 const isApple=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
   (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const installed=()=>navigator.standalone===true || (standalone.matches&&!doc.fullscreenElement);
 const supported=()=>doc.fullscreenEnabled&&typeof root.requestFullscreen==='function';
 function refresh(){
  button.hidden=installed()||(!supported()&&!mobile.matches&&!isApple);
  const title=doc.fullscreenElement?tr('Ukončit celou obrazovku'):supported()?tr('Celá obrazovka'):tr('Jak hrát bez lišt');
  button.title=title;button.setAttribute('aria-label',title);
 }
 function explain(){
  dialog.querySelector('p').textContent=!mobile.matches&&!isApple
   ?tr('Prohlížeč nepovolil celou obrazovku. Použij volbu Celá obrazovka v jeho nabídce.')
   :isApple
   ?tr('Otevři hru v Safari. Klepni na Sdílet → Přidat na plochu. Pokud se zobrazí volba Otevřít jako webovou aplikaci, zapni ji. Pak spusť Tunnelers z ikony na ploše.')
   :tr('V nabídce prohlížeče vyber Instalovat aplikaci nebo Přidat na plochu. Pak spusť Tunnelers z nové ikony.');
  if(!dialog.open)dialog.showModal();
 }
 async function toggle(auto=false){
  if(auto&&(!mobile.matches||installed()||!supported()||doc.fullscreenElement))return;
  try{
   if(doc.fullscreenElement)await doc.exitFullscreen();
   else if(supported())await root.requestFullscreen({navigationUI:'hide'});
   else explain();
  }catch{if(!auto)explain()}
 }
 doc.addEventListener('fullscreenchange',refresh);
 doc.addEventListener('languagechange',refresh);
 standalone.addEventListener?.('change',refresh);
 refresh();
 return toggle
}
