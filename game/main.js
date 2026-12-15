import {tr,setupLanguage} from './language.js?v=tunnelers';
import {drawIntro,introDuration,prepareIntro} from './intro.js?v=1.0.7';
import {report,color,drawReport,replay,moleIds} from './report.js?v=gold-en';
import {camera,arena,equipment,step,angle,STEP,view,sides} from './engine.js?v=gold-en';
import {ready,scene} from './art.js?v=gold-en';
import {init,$,pic,hud,drawMenu,animateMenu,thumbnail} from './ui.js?v=tunnelers';
import {Wire,dial,openPeer,randomCode} from './rooms.js?v=gold-en';
import {transmit,Client} from './network.js?v=gold-en';
import * as audio from './audio.js?v=finale';

import {setupDisplay} from './display.js?v=tunnelers';

const switchLanguage=setupLanguage($('language'));
init();
const toggleDisplay=setupDisplay($('full'),$('install'));
let screen='home',kind='solo',count=2,teams=false,speed=1;
let peer=null,room=null,links=[],pending=[],gen=0,bots=0,localID=0,wire=null,client=null,world=null;
let effects=[],lastEvent=0,lastPickup=-1,lastFrame=0,lag=0,stopped=false,paused=false,notice='',noticeUntil=0,alertTimer,joined=false,readyOK=false;
const a=$('screen').getContext('2d',{alpha:false});a.imageSmoothingEnabled=false;

const text=(el,v)=>{if($(el).textContent!==v)$(el).textContent=v};
const visible=(el,v)=>{$(el).hidden=!v};
let dm=false,nick='',summary=null,pieces=[],wanted=null,endAt=0;
let tributeUntil=0;
const clean=v=>typeof v==='string'?v.normalize().replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,14):'';
try{nick=clean(localStorage.tunelerName)}catch{}
for(const id of ['nick','guestNick']){
 $(id).value=nick;
 $(id).oninput=()=>{nick=clean($(id).value);$(id==='nick'?'guestNick':'nick').value=nick;try{localStorage.tunelerName=nick}catch{}}
}
const limit=()=>dm?Number($('limit').value):0;
const labels=()=>Array.from({length:count},(_,i)=>i?links.find(c=>c.id===i)?.nick:nick).map(v=>v||'');
const focus=w=>w.focus===undefined?camera(w,localID):w.players.find(p=>p.id===w.focus);
function watch(){
 if(!world||paused||stopped||world.players.find(p=>p.id===localID)?.alive)return;
 const alive=world.alive||world.players.map(p=>p.alive);
 let id=wanted??focus(world).id;
 for(let i=0;i<alive.length;i++){
  id=(id+1)%alive.length;
  if(alive[id]){wanted=id;if(client)wire.send({k:'watch',id});else world.players[0].watch=id;break}
 }
}
let showRoutes=false,introAt=null,introSide=0,introMark=0,introShot=-1;
$('atlas').addEventListener('click',e=>{if(!e.target.closest('button')){showStats()}});
let stopReplay=null;
function showStats(){
 stopReplay?.();stopReplay=null;
 visible('atlas',false);overlay(true,true)
}
function resultsMap(){
 stopReplay?.();
 text('mapHint',tr('Rekonstrukce zápasu · 12 s'));
 visible('overlay',false);visible('pause',false);visible('watch',false);visible('atlas',true);
 text('mapTitle',winner(world,true));stopReplay=replay($('overview'),summary,()=>showRoutes,()=>{
   stopReplay=null;text('mapHint',tr('Číslo = poslední pozice · × = zničení'))
 });
 $('routes').setAttribute('aria-pressed',String(showRoutes));
 const legend=$('legend'),table=$('stats');legend.replaceChildren();table.replaceChildren();
 function row(values,tint){
   const tr=table.insertRow();
   for(const v of values)tr.insertCell().textContent=v;
   if(tint)tr.cells[0].style.color=tint;
   return tr.cells[0]
 }
 row([tr('Hráč'),...(world.limit?[]:[tr('Kola')]),tr('Fragy'),tr('Úmrtí'),tr('Kopání')]);
 const moles=moleIds(summary.players);
 const total=summary.players.reduce((n,p)=>n+p.dug,0);
 for(const p of summary.players){
  const b=document.createElement('span');b.textContent=(p.id+1)+' '+p.name;b.style.color=color(p);legend.append(b)
 }
 for(const p of [...summary.players].sort((a,b)=>world.scores[b.side]-world.scores[a.side]||b.kills-a.kills||a.deaths-b.deaths)){
  const name=row([(p.id+1)+' '+p.name,...(world.limit?[]:[world.scores[p.side]]),p.kills,p.deaths,Math.round(p.dug*100/(total||1))+' %'],color(p));
  if(moles.has(p.id)){
   const badge=document.createElement('img');
   badge.alt=badge.title=tr('Krtek zápasu');
   badge.style.cssText='width:1.38em;height:1.38em;vertical-align:middle;margin-left:.25em;float:right;image-rendering:pixelated';
   badge.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" shape-rendering="crispEdges">
   <style>
    .glint{opacity:0}
    @media (prefers-reduced-motion:no-preference){
     .shine{animation:sweep 3.8s linear infinite}
     .glint{animation:flash 3.8s steps(3) infinite;transform-origin:15px 4px}
    }
    @keyframes sweep{0%,10%{transform:translateX(0)}29%,100%{transform:translateX(24px)}}
    @keyframes flash{0%,19%,33%,100%{opacity:0;transform:scale(.3)}24%,26%{opacity:1;transform:scale(1)}}
   </style>
   <path stroke="#532705" stroke-width="4" d="M2 18L15 5"/>
   <path stroke="#ce7627" stroke-width="2.5" d="M2 18L15 5"/>
   <path stroke="#ffce6b" d="M2 17L14 5"/>
   <defs><path id="head" d="M2 3h3V2h5v1h3v1h2v2h2v2h1v3h1v5h-1v2h-1v-3h-1v-2h-1v-2h-2V9h-2V7H9V6H7V5H4V4H2Z"/>
   <clipPath id="cut"><use href="#head"/></clipPath></defs>
   <use href="#head" fill="#ffbe13" stroke="#a45307" stroke-width="1.5"/>
   <use href="#head" fill="#ffbf13"/>
   <path fill="#fff49c" d="M2 3h3V2h5v1h3v1h2v2h-2V5h-3V4H2ZM15 6h2v2h1v3h-1V9h-1V8h-1Z"/>
   <path fill="#ed8107" d="M10 6h4v4h-1V9h-2V7h-1Z"/>
   <path fill="#fff280" d="M12 6h2v2h-2Z"/>
   <g clip-path="url(#cut)"><path class="shine" fill="white" d="M-3 0H0L-5 20H-8Z"/></g>
   <g class="glint" fill="white"><path d="M15 0h1v8h-1zM11 4h9v1h-9zM14 3h3v3h-3z"/></g></svg>`);
   name.prepend(badge)
  }
 }
}
function sendPart(c){
 // Reliable ordered channel, with up to eight chunks awaiting acknowledgement.
 while(c.sent<pieces.length&&c.sent<c.part+8){
  const i=c.sent++;
  c.send({k:'report',seed:world.seed,i,last:i===pieces.length-1,data:pieces[i]})
 }
}
const keys=new Set();
function controls(touch){
 $('touch').style.display=touch?'block':'none';
 if(!touch&&(stick||fireId!==null))release()
}
document.addEventListener('pointerdown',e=>controls(e.pointerType!=='mouse'),true);
let stick=null,fireId=null,direction=-1;
function message(t,ms=3800){
 clearTimeout(alertTimer);text('message',t);
 if(ms)alertTimer=setTimeout(()=>text('message',''),ms)
}
function toast(t,ms=2400){notice=t;noticeUntil=performance.now()+ms}
function input(){
 if(paused||stopped||document.hidden)return {dir:-1,fire:false};
 const on=(a,b)=>keys.has(a)||keys.has(b);
 const dx=Number(on('KeyD','ArrowRight'))-Number(on('KeyA','ArrowLeft')),dy=Number(on('KeyS','ArrowDown'))-Number(on('KeyW','ArrowUp'));
 return {dir:direction>=0?direction:dx||dy?angle(dx,dy):-1,fire:fireId!==null||keys.has('Space')}
}
function tap(){
 if(client)client.send({...input(),fire:true},performance.now());
 else if(world?.status==='play')world.players[0].tap=true
}
function release(){
 keys.clear();direction=-1;stick=null;fireId=null;
 $('stick').removeAttribute('style');$('stick').firstChild.style.transform='';$('fire').classList.remove('down')
}
function page(where){
 message('');release();screen=where;
 audio.menu(where!=='game',document.hidden);soundIcon();
 for(let el of document.querySelectorAll('.view'))el.hidden=el.id!==where;
 visible('language',where==='home');
 visible('menu',where!=='game');visible('game',where==='game');visible('pause',where==='game');
 $('app').classList.toggle('play',where==='game');$('menu').classList.toggle('small',where!=='home');
 if(where==='setup'){prepareIntro();settings();setTimeout(()=>audio.prepareTrack(true),50)}
 if(where==='home')drawMenu();
 if(where==='join'){$('code').value='';$('code').focus()}
}
function settings(){
 text('modeTitle',kind==='solo'?tr('Hra s boty'):tr('Založit hru'));
 if(count!==4)teams=false;visible('limitRow',dm);
 visible('modes',count===4);
 $('modes').lastElementChild.textContent=dm?tr('Team DM 2 na 2'):tr('2 proti 2');
 for(let [key,val] of [['dm',+dm],['speed',speed],['count',count],['teams',+teams]])for(let b of document.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',+b.dataset[key]===val);
 text('create',kind==='solo'?tr('Spustit hru'):tr('Vytvořit místnost'))
}
function clearSession(){
 stopReplay?.();stopReplay=null;
 gen++;const active=peer;peer=null;room=null;
 const all=[...links,...pending,wire].filter(Boolean);
 links=[];pending=[];wire=client=world=null;bots=0;localID=0;
 paused=stopped=joined=false;visible('overlay',false);
 $('create').disabled=false;$('connect').disabled=false;
 for(let c of all)c.close();
 active?.destroy()
 release()
}
function leave(msg=''){clearSession();page('home');if(msg)message(msg)}
function roster(n=count,human=links.length+1,ai=bots,id=0,code=room?.code,team=teams,sp=speed,goal=limit(),list=labels()){
 prepareIntro(team?id>>1:id,team?id%2:0);
 $('roomcode').textContent=code;const ico=document.createElement('i');ico.innerHTML=pic('copy');$('roomcode').append(ico);
 text('format',(goal?(team?'Team DM · ':'Deathmatch · ')+goal+tr(' fragů'):team?tr('2 proti 2'):n===2?'Duel':tr('Každý sám'))+' · '+[tr('Pomalu'),tr('Normální'),tr('Rychle'),tr('Supra')][sp]);
 $('roster').replaceChildren();
 for(let i=0;i<n;i++){
   const el=document.createElement('div');el.className='slot';
   el.append(thumbnail(team?i>>1:i,team?i%2:0));
   let type=i===id?tr('Ty'):i===0?tr('Zakladatel'):i<human?tr('Hráč ')+(i+1):i<human+ai?'Bot':tr('Volno');
   el.append(document.createTextNode(i<human?(list[i]||tr('Hráč ')+(i+1))+(i===id?tr(' · Ty'):''):type));
   if(kind==='host'&&i>=human){
    let b=document.createElement('button');b.textContent=i<human+ai?tr('Odebrat'):'+ Bot';b.onclick=()=>{bots+=i<human+ai?-1:1;refreshLobby()};el.append(b)
   }
   $('roster').append(el)
 }
 visible('launch',kind==='host');
 const can=human+ai>=2&&(!team||human+ai===4);
 $('launch').disabled=!can;text('launch',can?tr('Spustit hru'):tr('Čekání na hráče'));
 if(kind==='guest')text('format',$('format').textContent+tr(' · Čekání na start'))
}
function refreshLobby(){
 if(screen!=='lobby'||kind!=='host')return;
 bots=Math.min(bots,count-1-links.length);
 links.forEach((c,i)=>c.id=i+1);roster();
 links.forEach((c,i)=>{
  c.id=i+1;c.send({k:'lobby',args:[count,links.length+1,bots,c.id,room.code,teams,speed,limit(),labels()]})
 })
}
function gone(c){
 if(c===wire&&stopped&&summary){text('details',tr('Zakladatel odešel.'));return}
 if(c===wire){leave(joined?tr('Spojení se zakladatelem skončilo.'):tr('Přímé spojení se nezdařilo. Zkus stejnou Wi-Fi nebo jinou síť.'));return}
 pending=pending.filter(p=>p!==c);
 if(!links.includes(c))return;
 links=links.filter(p=>p!==c);
 if(world){
  const u=world.players[c.id];if(u){u.bot=true;toast(tr('Hráč ')+(c.id+1)+tr(' odešel. Přebírá ho bot.'))}
 }else refreshLobby()
}
function onHost(c,m){
 if(!links.includes(c))return;
 if(m.k==='name'&&c.nick===undefined){c.nick=clean(m.name);if(world&&c.nick)world.players[c.id].name=c.nick;refreshLobby();return}
 if(m.k==='watch'&&world&&!world.players[c.id].alive&&Number.isInteger(m.id)&&world.players[m.id]?.alive){world.players[c.id].watch=m.id;return}
 if(m.k==='part'&&world?.status==='end'&&m.seed===world.seed&&m.i===c.part&&++c.part<pieces.length){sendPart(c);return}
 if(m.k==='mine'&&world?.status==='play'&&m.seed===world.seed&&m.round===world.round){
  const player=world.players[c.id];
  if(player?.alive)player.place=true;
  return
 }
 if(m.k!=='input'||!world||!Number.isInteger(m.n)||m.n<=(c.ack||0)||!Number.isInteger(m.dir)||m.dir< -1||m.dir>7||!Number.isFinite(m.time))return;
 c.ack=m.n;c.inputTick=world.tick;c.pong=m.time;c.lastInput=performance.now();
 const p=world.players[c.id];if(p){p.input={dir:m.dir,fire:m.fire===true};if(Number.isSafeInteger(m.burst)&&m.burst>(c.burst||0)){c.burst=m.burst;p.tap=true}}
}
// Localize only unnamed human slots. A chosen nickname is always literal.
let unnamed=[];
function localNames(state){
 for(const id of unnamed){
  const name=tr('Hráč ')+(id+1);
  const player=state.players.find(p=>p.id===id);
  if(player)player.name=name;
  if(state.labels)state.labels[id]=name
 }
}
function onGuest(c,m){
 if(c!==wire)return;
 if(m.k==='full'){leave(tr('Místnost už je plná.'));return}
 if(m.k==='lobby'&&screen!=='game'&&Array.isArray(m.args)&&Number.isInteger(m.args[0])&&m.args[0]<=4){
   if(!joined)c.send({k:'name',name:nick});joined=true;page('lobby');roster(...m.args);localID=m.args[3];return
 }
 if(m.k==='start'&&Number.isInteger(m.id)&&m.id>0&&m.id<4){
   c.send({k:'name',name:nick});localID=m.id;unnamed=Array.isArray(m.unnamed)?m.unnamed.filter(i=>Number.isInteger(i)&&i>=0&&i<4):[];world=null;client=new Client(localID,c);begin(m.side??localID,m.mark??0);return
 }
 if(!client)return;
 if(m.k==='report'&&world?.status==='end'&&m.seed===world.seed&&m.i===pieces.length){
   pieces.push(m.data);c.send({k:'part',seed:m.seed,i:m.i});
   if(m.last){
     summary=JSON.parse(pieces.join(''));
     localNames(summary)
   }
 }
 if(m.k==='ground')client.ground(m.map);
 if(m.k==='frame'&&client.receive(m,performance.now())){world=client.state;localNames(world);const me=world.players.find(o=>o.id===localID);hud(world,me);observe(world)}
}
async function host(){
 const token=++gen,code=randomCode();
 $('create').disabled=true;message(tr('Zakládám hru…'),0);
 try{
  const owner=await openPeer(code,msg=>{if(gen===token&&screen!=='game')leave(msg)});
  if(token!==gen){owner.destroy();return}
  peer=owner;room={code};page('lobby');refreshLobby();
  owner.on('connection',conn=>{
   if(gen!==token||screen!=='lobby'||conn.label!=='tuneler-v2'||pending.length>=6){conn.close();return}
   const link=new Wire(conn,c=>{
    pending=pending.filter(l=>l!==c);
    if(token!==gen||screen!=='lobby'){c.close();return}
    if(links.length>=count-1){c.send({k:'full'});setTimeout(()=>c.close(),400);return}
    links.push(c);refreshLobby();audio.click()
   },onHost,gone);
   pending.push(link)
  })
 }catch(e){if(token===gen){message(e.message);$('create').disabled=false}}
}
async function connect(){
 const code=$('code').value.trim().toUpperCase();
 if(!/^[A-Z2-9]{6}$/.test(code)){message(tr('Zadej šestimístný kód hry.'));return}
 $('connect').disabled=true;message(tr('Navazuji přímé spojení…'),0);
 const token=++gen;room={code};
 try{
  const guest=await openPeer(null,msg=>{if(token===gen&&!joined)leave(msg)});
  if(token!==gen){guest.destroy();return}
  peer=guest;
  wire=new Wire(dial(guest,code),()=>{},onGuest,gone)
 }catch(e){if(token===gen){clearSession();message(e.message)}}
}
function begin(side=0,mark=0){
 stopReplay?.();stopReplay=null;
 showRoutes=false;introAt=performance.now();introSide=side;introMark=mark;introShot=-1;visible('cinema',true);visible('skipIntro',kind==='solo');
 summary=null;pieces=[];wanted=null;endAt=0;
 for(const id of ['stats','backMap','watch','atlas'])visible(id,false);
 page('game');lastEvent=0;lastPickup=-1;lastFrame=performance.now();lag=0;effects=[];paused=stopped=false;notice='';noticeUntil=0;
 visible('overlay',false);visible('pause',true);text('notice','');text('net','');tributeUntil=0;visible('tribute',false);
 a.fillStyle='#160c09';a.fillRect(0,0,720,405)
}
function launch(rematch=false){
 if(!readyOK){message(tr('Načítám grafiku…'));return}
 if(kind==='guest')return;
 if(kind==='host'&&!rematch){
   for(let c of [...pending])c.close();
   room=null;
 }
 const n=kind==='solo'?count:rematch?world.players.length:links.length+1+bots;
 const botIDs=Array.from({length:n-1},(_,i)=>i+1).filter(id=>!links.some(c=>c.id===id));
 const chosen=labels();
 unnamed=Array.from({length:n},(_,i)=>i).filter(i=>!chosen[i]&&!botIDs.includes(i));
 world=arena(n,teams,speed,botIDs,undefined,limit(),chosen);localNames(world);begin();
 links.forEach(c=>{c.ack=0;c.pong=0;c.burst=0;c.lastInput=0;c.send({k:'start',unnamed,id:c.id,side:world.players[c.id].side,mark:world.players[c.id].mark});transmit(world,c,true)})
}
function overlay(on,ended=false){
 visible('stats',ended);visible('backMap',ended);visible('overlay',on);visible('pause',!on);
 paused=on;release();
 if(!on)return;
 const title=ended?winner(world,true):kind==='solo'?tr('Pauza'):tr('Herní nabídka');
 text('result',title);
 const info=ended?(tr('Kopání = podíl na nových chodbách')+(kind==='guest'?(wire?.dead?tr(' · Zakladatel odešel.'):tr(' · O odvetě rozhoduje zakladatel.')):'')):
 kind==='solo'?tr('Hra s boty je pozastavená.'):kind==='host'?tr('Zápas pokračuje. Odchodem ukončíš hru všem.'):tr('Zápas pokračuje. Po odchodu tě zastoupí bot.');
 text('details',ended&&world.teams&&world.limit?tr('Modří ')+world.scores[0]+' ∶ '+world.scores[1]+tr(' Zelení · ')+info:info);
 visible('again',ended&&kind!=='guest');visible('resume',!ended);text('quit',ended?tr('Hlavní menu'):tr('Ukončit hru'))
}
function winner(w,end=false){
 if(w.winner<0)return tr('Remíza');
 const me=w.players.find(p=>p.id===localID);
 if(me.side===w.winner)return end?tr('Vítězství!'):tr('Kolo je tvoje!');
 if(!w.teams)return (end?tr('Vítěz zápasu · '):tr('Vítěz kola · '))+(w.labels?.[w.winner]||w.players[w.winner].name);
 return tr(sides[w.winner])+(end?tr(' vyhráli zápas'):tr(' vyhráli kolo'))
}
function dropMine(){
 if(paused||stopped||introAt!==null||world?.status!=='play')return;
 const p=world.players.find(o=>o.id===localID);
 if(!p?.alive)return;
 if(!p.stock){toast(tr('Nemáš minu'),1000);return}
 if((world.placed??world.mines.filter(m=>m.owner===localID).length)>=2){toast(tr('Už máš dvě miny v terénu'),1200);return}
 if(client)wire.send({k:'mine',seed:world.seed,round:world.round});
 else p.place=true
}
let feedKey='';
function inventory(w,p){
 visible('mine',p.alive&&!stopped&&!paused);
 text('mine',($('touch').style.display==='block'?'':'M · ')+tr('Mina × ')+(p.stock||0));
 const wait=Math.max(0,(p.reload-w.tick)/60);
 text('ammo',p.alive&&p.shells?tr('Kanón × ')+p.shells+(wait?' · '+wait.toFixed(1)+' s':''):'');
 if(p.pickup&&p.pickup.tick>lastPickup){
  lastPickup=p.pickup.tick;
  toast(p.pickup.item==='mine'?tr('+1 mina'):tr('+10 střel'),1300)
 }
 const feed=w.feed||[];
 const key=w.seed+'-'+feed.map(f=>f.tick+'-'+f.victim).join();
 if(key===feedKey)return;
 feedKey=key;
 $('feed').replaceChildren();
 for(const entry of feed.slice(-3)){
  const line=document.createElement('div');
  for(const id of [entry.killer,entry.victim]){
   const label=document.createElement('span');
   label.textContent=w.labels?.[id]||w.players[id].name;
   label.style.color=color({side:w.teams?id>>1:id,mark:w.teams?id%2:0});
   if(line.childNodes.length){
    if(entry.cause==='mine'&&entry.killer===entry.victim){
     line.append(tr(' ☠ vlastní mina'));
     break
    }
    line.append(entry.cause==='mine'?tr(' ☠ mina · '):' ☠ ')
   }
   line.append(label)
  }
  $('feed').append(line)
 }
}
function observe(w){
 const me=w.players.find(p=>p.id===localID);if(!me)return;
 const now=performance.now();
 for(const e of w.events)if(e.n>lastEvent){
  lastEvent=e.n;
  if(!(client&&!e.shell&&e.type==='fire'&&e.id===localID&&now-client.localFireAt<650))audio.mix(e,focus(w));
  if(!e.audioOnly&&e.type!=='dig')effects.push({...e,born:now})
 }
 if(w.status==='end'&&!stopped){
  stopped=true;endAt=now+1360;
  setTimeout(()=>{if(stopped&&endAt&&screen==='game')audio.prepareTrack(true,true)},350);
  overlay(false);visible('pause',false);
  if(!client){
    summary=report(world);
    pieces=JSON.stringify(summary).match(/[\s\S]{1,6000}/gu);
    for(const c of links){c.sent=c.part=0;sendPart(c)}
  }
 }
}
function tick(now,background=false){
 if(screen!=='game')animateMenu(now);
 const elapsed=Math.max(0,Math.min(.13,(now-lastFrame)/1000));lastFrame=now;
 if(screen==='game'){
  if(introAt!==null){
   const elapsedIntro=now-introAt;
   if(elapsedIntro<introDuration&&!(client&&world?.tick>0)){
    const shot=drawIntro($('introFilm'),elapsedIntro,introSide,introMark);
    if(shot!==introShot){introShot=shot;if(!document.hidden)audio.introCue(shot)}
    if(!background)requestAnimationFrame(tick);
    return
   }
   introAt=null;visible('cinema',false);release();lag=0;audio.menu(false,document.hidden,true);audio.startSound()
  }
  const ctrl=input();
  if(endAt&&now>=endAt&&summary){endAt=0;audio.menu(false,document.hidden,true,true);resultsMap()}
  if(stopped&&summary&&!client){
    const waiting=links.some(c=>c.part<pieces.length);
    $('again').disabled=waiting;text('again',waiting?tr('Posílám mapu…'):tr('Odveta'))
  }
  if(client){
    client.send(ctrl,now);client.predict(ctrl,elapsed,now);
    if(ctrl.fire&&!world?.saturated&&world?.status==='play'&&now-client.localFireAt>255/world.speed){
     const u=world.players.find(p=>p.id===localID);
     if(u?.alive&&!u.shells){client.localFireAt=now;audio.mix({type:'fire',x:u.x,y:u.y},u)}
    }
    if(!stopped&&now-client.start>11000){leave(tr('Spojení se zakladatelem se přerušilo.'));if(!background)requestAnimationFrame(tick);return}
    text('net',stopped?'':now-client.start>1250?tr('Čekám na spojení…'):client.rtt?Math.round(client.rtt)+' ms':'')
  }
  if(world){
   if(!client&&!stopped&&!(paused&&kind==='solo')){
    lag+=elapsed;
    while(lag>=STEP&&world.status!=='end'){
      world.players[0].input=ctrl;
      for(let c of links)if(now-c.lastInput>400)world.players[c.id].input={dir:-1,fire:false};
      step(world);lag-=STEP;
      if(world.tick%3===0||world.status==='end')for(let c of links)transmit(world,c,world.status==='end')
    }
    observe(view(world,localID));
   }
   const p=world.players.find(o=>o.id===localID);
   if(p){
    effects=effects.filter(e=>now-e.born<(e.mine?2250:1320));const display=client?client.displayWorld():world;
    const eye=focus(display);scene(a,display,eye,now,effects,client?display:equipment(world,localID));hud(world,eye);
    inventory(world,p);
    if(p.alive)wanted=null;
    visible('watch',!p.alive&&eye.alive&&!paused&&!stopped);
    text('watch',tr('Sleduješ ')+eye.name+'  ›');
    if(world.limit)$('score').dataset.goal=' / '+world.limit;else delete $('score').dataset.goal;
    const label=world.status==='round'?winner(world)+' · '+Math.ceil(world.wait):stopped?(summary?'':tr('Načítám mapu…')):!p.alive?(world.limit?tr('Návrat za ')+Math.ceil((210-world.tick+p.died)/60)+' s':tr('Tvůj tank je vyřazený')):now<noticeUntil?notice:'';
    text('notice',label);
    if(!tributeUntil&&world.tributeAt!=null)tributeUntil=now+5000;
    visible('tribute',now<tributeUntil);
   }
  }
 }
 if(!background)requestAnimationFrame(tick)
}
setInterval(()=>{if(screen==='game'&&kind!=='solo'&&performance.now()-lastFrame>95)tick(performance.now(),true)},80);
function toggleMenu(){
 if(screen==='game'&&!stopped&&world&&introAt===null)overlay(!paused)
}
function showSelections(){
 for(const button of document.querySelectorAll('[data-track]')){
  const id=Number(button.dataset.track);
  button.setAttribute('aria-pressed',String(audio.selection(id>=3)===id%3))
 }
}
function soundIcon(){
 const off=!audio.playingMusic();
 $('music').classList.toggle('off',audio.musicOff||audio.muted);
 $('music').setAttribute('aria-label',off?tr('Zapnout hudbu'):tr('Vypnout hudbu'));
 $('music').setAttribute('aria-pressed',String(!off));
 $('sound').innerHTML='<i>'+pic(audio.muted?'mute':'sound')+'</i>';
 $('sound').setAttribute('aria-label',audio.muted?tr('Zapnout zvuk'):tr('Vypnout zvuk'))
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.track!==undefined){
  const id=Number(d.track);
  audio.selectTrack(id>=3,id%3);
  showSelections();soundIcon();return
 }
 if(d.action!=='music'&&d.action!=='sound'){audio.unlock();audio.click();soundIcon()}
 if(d.dm){dm=d.dm==='1';settings()}
 if(d.count){count=+d.count;settings()}
 if(d.teams){teams=d.teams==='1';settings()}
 if(d.speed){speed=+d.speed;settings()}
 switch(d.action){
 case 'language':switchLanguage();message('');soundIcon();break;
 case 'mine':dropMine();b.blur();break;
 case 'watch':watch();break;
 case 'skipIntro':if(kind==='solo')introAt=-introDuration;break;
 case 'routes':
  showRoutes=!showRoutes;$('routes').setAttribute('aria-pressed',String(showRoutes));
  if(!stopReplay)drawReport($('overview'),summary,showRoutes);
  break;
 case 'stats':showStats();break;
 case 'map':resultsMap();break;
 case 'music':audio.toggleMusic();soundIcon();break;
 case 'sound':audio.toggle();soundIcon();break;
 case 'full':
  if(screen==='game'&&kind==='solo'&&!document.fullscreenEnabled&&!paused&&!stopped)overlay(true);
  await toggleDisplay();break;
 case 'solo':case 'host':kind=d.action;page('setup');break;
 case 'join':kind='guest';page('join');break;
 case 'back':leave();break;
 case 'scores':showSelections();page('scores');break;
 case 'help':page('help');break;
 case 'create':if(kind==='solo'){if(readyOK)toggleDisplay(true);launch()}else host();break;
 case 'connect':if(/^[A-Z2-9]{6}$/i.test($('code').value.trim()))toggleDisplay(true);connect();break;
 case 'launch':if(readyOK)toggleDisplay(true);launch();break;
 case 'again':launch(true);break;
 case 'copy':
  try{await navigator.clipboard.writeText(room.code);message(tr('Kód je zkopírovaný.'))}catch{message(tr('Kód hry ')+room.code)}break;
 case 'resume':case 'pause':toggleMenu();break;
 }
});
document.addEventListener('click',e=>{
 if(screen!=='game'&&!e.target.closest('button')){audio.unlock();soundIcon()}
});
document.addEventListener('keydown',e=>{
 if(screen!=='game'&&!e.target.closest('#music,#sound')){audio.unlock();soundIcon()}
 if($('install').open)return;
 if(e.code==='Escape'){
  if(screen==='game')toggleMenu();else if(screen!=='home')leave();
  return
 }
 if(screen==='join'&&e.key==='Enter'&&e.target===$('code')){$('connect').click();return}
 if(screen!=='game'||introAt!==null||paused||stopped)return;
 if(e.code==='KeyM'){e.preventDefault();if(!e.repeat)dropMine();return}
 if(e.code==='Tab'&&!$('watch').hidden){e.preventDefault();watch();return}
 if(['Space','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyA','KeyS','KeyW','KeyD'].includes(e.code)){
  e.preventDefault();audio.unlock();controls(false);keys.add(e.code);if(!e.repeat&&input().fire)tap()
 }
});
document.addEventListener('keyup',e=>keys.delete(e.code));
function point(e){
 const el=$('game'),r=el.getBoundingClientRect();
 return innerHeight>innerWidth?[e.clientY-r.top,r.right-e.clientX]:[e.clientX-r.left,e.clientY-r.top]
}
const game=$('game');
function move(e){
 if(!stick||stick.id!==e.pointerId)return;
 const [x,y]=point(e),dx=x-stick.x,dy=y-stick.y,n=Math.hypot(dx,dy),k=Math.min(1,30/(n||1));
 direction=n>8?angle(dx,dy):-1;
 $('stick').firstChild.style.transform='translate('+dx*k+'px,'+dy*k+'px)'
}
game.addEventListener('pointerdown',e=>{
 if(introAt!==null||e.pointerType==='mouse'||paused||stopped||!world||e.target.closest('button'))return;
 e.preventDefault();audio.unlock();const [x,y]=point(e);
 game.setPointerCapture(e.pointerId);
 if(x<game.clientWidth/2&&stick===null){
  stick={x,y,id:e.pointerId};
  $('stick').style.cssText='left:'+x+'px;top:'+y+'px;bottom:auto;transform:translate(-50%,-50%)';move(e)
 }else if(x>=game.clientWidth/2&&fireId===null){
  fireId=e.pointerId;tap();$('fire').classList.add('down')
 }
});
game.addEventListener('pointermove',move);
for(let name of ['pointerup','pointercancel','lostpointercapture'])game.addEventListener(name,e=>{
 if(stick?.id===e.pointerId){stick=null;direction=-1;$('stick').removeAttribute('style');$('stick').firstChild.style.transform=''}
 if(e.pointerId===fireId){fireId=null;$('fire').classList.remove('down')}
});
addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{
 audio.menu(screen!=='game',document.hidden,screen==='game'&&introAt===null,screen==='game'&&stopped&&!endAt);soundIcon();
 release();
 if(document.hidden&&kind==='solo'&&screen==='game'&&!stopped&&introAt===null)overlay(true)
});
addEventListener('resize',()=>{release();if(screen!=='game')drawMenu()});
document.addEventListener('contextmenu',e=>e.preventDefault());
for(const ev of ['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
audio.menu(true,document.hidden);soundIcon();drawMenu();requestAnimationFrame(tick);
ready.then(()=>{readyOK=true;drawMenu()}).catch(()=>message(tr('Grafiku se nepodařilo načíst. Obnov stránku.'),0));

// A home-screen shortcut can resume the same document for days.
let checkingRelease=false;
async function checkRelease(){
 if(checkingRelease||document.hidden||screen!=='home')return;
 checkingRelease=true;
 try{
  const url=new URL('index.html',location.href);
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok)return;
  const html=new DOMParser().parseFromString(await response.text(),'text/html');
  const latest=html.getElementById('release')?.dataset.version;
  if(latest&&latest!==$('release').dataset.version&&screen==='home'){
   url.searchParams.set('v',latest);location.replace(url)
  }
 }catch{}finally{checkingRelease=false}
}
window.addEventListener('pageshow',checkRelease);
document.addEventListener('visibilitychange',checkRelease);
