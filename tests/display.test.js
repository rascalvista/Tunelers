import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setupDisplay} from '../game/display.js';

test('Samostatné spuštění v režimu na šířku, všechny ikony i startovní stránka existují',()=>{
 const manifest=JSON.parse(readFileSync('./manifest.webmanifest','utf8'));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.orientation,'landscape');
 assert.deepEqual(manifest.display_override,['fullscreen','standalone']);
 for(const {src,sizes} of manifest.icons){
   const b=readFileSync('./'+src);
   assert.equal(b.readUInt32BE(16)+'x'+b.readUInt32BE(20),sizes)
 }
 const html=readFileSync('./'+manifest.start_url,'utf8');
 assert.ok(html.includes('apple-mobile-web-app-capable" content="yes'));
 assert.ok(html.includes('rel="manifest"'));
 assert.ok(html.includes('viewport-fit=cover'))
});
function setup({touch=true,enabled=true,standalone=false,blocked=false}={}){
 let requests=0,exits=0;
 const button={setAttribute(){}}, hint={};
 const dialog={querySelector:()=>hint,showModal(){this.open=true}};
 globalThis.matchMedia=q=>({matches:q.includes('coarse')?touch:standalone});
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{standalone,userAgent:touch?'iPhone':'Desktop'}});
 globalThis.document={fullscreenEnabled:enabled,addEventListener(){},async exitFullscreen(){this.fullscreenElement=null;exits++},
   documentElement:{async requestFullscreen(opts){requests++;if(blocked)throw Error();document.fullscreenElement=this;this.opts=opts}}};
 return {button,dialog,hint,toggle:setupDisplay(button,dialog),stats:()=>[requests,exits]}
}
test('Na mobilu při startu skryje navigaci a nabízí návrat',async()=>{
 const t=setup();await t.toggle(true);await t.toggle(true);
 assert.equal(document.documentElement.opts.navigationUI,'hide');
 await t.toggle();assert.deepEqual(t.stats(),[1,1])
});
test('Na iPhonu bez fullscreen API funguje tlačítko s návodem a start hry nezdržuje',async()=>{
 const t=setup({enabled:false});
 assert.ok(!t.button.hidden);await t.toggle(true);assert.ok(!t.dialog.open);
 await t.toggle();assert.ok(t.dialog.open);assert.match(t.hint.textContent,/Přidat na plochu/)
});
test('Z plochy bez dalšího přepínání, na počítači jen na vyžádání',async()=>{
 const a=setup({standalone:true});await a.toggle(true);
 assert.ok(a.button.hidden);assert.deepEqual(a.stats(),[0,0]);
 const b=setup({touch:false});await b.toggle(true);assert.deepEqual(b.stats(),[0,0]);
 await b.toggle();assert.deepEqual(b.stats(),[1,0])
});
test('Zamítnutí celé obrazovky neblokuje start',async()=>{
 const t=setup({blocked:true});await t.toggle(true);assert.ok(!t.dialog.open);
 await t.toggle();assert.ok(t.dialog.open)
});
