import {tr} from './language.js?v=tunnelers';
// GitHub Pages has no API process. PeerJS arranges a direct WebRTC connection.
// It is imported lazily, so a local game never opens a signaling connection.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>alphabet[x&31]).join('');
const roomId=code=>'tuneler-online-v2-'+code;
const noServer=()=>tr('Server pro spojení hráčů není dostupný. Zkus to znovu za chvíli.');
const noRoom=()=>tr('Hra není otevřená. Zkontroluj kód a verzi hry.');
const noLink=()=>tr('Přímé spojení se nezdařilo. Zkus stejnou Wi-Fi nebo jinou síť.');
export async function openPeer(code,failed){
 if(!globalThis.RTCPeerConnection)throw Error(tr('Pro online hru je potřeba prohlížeč s WebRTC.'));
 await import('./peerjs.min.js?v=1.0.7');
 return new Promise((resolve,reject)=>{
  const peer=new window.Peer(code?roomId(code):undefined,{secure:true,debug:0});
  let connected=false,finished=false;
  const timer=setTimeout(()=>fail(noServer()),15000);
  function fail(msg){
   if(finished||peer.destroyed)return;
   finished=true;clearTimeout(timer);
   if(connected)failed(msg);
   else{peer.destroy();reject(Error(msg))}
  }
  peer.on('open',()=>{clearTimeout(timer);connected=true;resolve(peer)});
  peer.on('error',e=>{
   if(code&&connected&&['peer-unavailable','webrtc','network'].includes(e.type))return;
   if(e.type==='peer-unavailable')fail(noRoom());
   else if(e.type==='unavailable-id')fail(tr('Kód je obsazený. Založ místnost znovu.'));
   else fail(e.type==='webrtc'?noLink():noServer())
  });
  peer.on('disconnected',()=>{if(code&&!peer.destroyed)fail(noServer())})
 })
}
export function dial(peer,code){
 return peer.connect(roomId(code),{reliable:true,serialization:'binary',label:'tuneler-v2'})
}
export class Wire{
 constructor(conn,ready,receive,gone){
  this.conn=conn;this.dead=false;this.gone=gone;
  this.timer=setTimeout(()=>this.close(),20000);
  conn.on('open',()=>{
   if(this.dead)return;
   clearTimeout(this.timer);
   this.up=true;ready(this)
  });
  conn.on('data',msg=>{
   if(!this.dead&&this.up&&msg&&typeof msg.k==='string')receive(this,msg)
  });
  conn.on('close',()=>this.close());
  conn.on('error',()=>this.close())
 }
 send(data,fast=false){
  if(this.dead||!this.conn.open)return;
  if(fast&&this.conn.dataChannel?.bufferedAmount>16000)return;
  try{this.conn.send(data)}catch{this.close()}
 }
 close(){
  if(this.dead)return;
  this.dead=true;clearTimeout(this.timer);this.conn.close();this.gone(this)
 }
}
