import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Czech defaults, English preference and translated UI copy',async()=>{
 const cs=await import('../game/language.js?cs');
 assert.equal(cs.tr('Hráč'),'Hráč');
 globalThis.localStorage={getItem:k=>k==='tn-lang'?'en':null};
 const {tr}=await import('../game/language.js?en');
 assert.equal(tr(' Hráč '),' Player ');
 assert.equal(tr(' ☠ vlastní mina'),' ☠ own mine');
 assert.equal(tr('Team DM 2 na 2'),'Team DM 2 vs 2');
 const html=readFileSync('index.html','utf8');
 for(const [,node,attr] of html.matchAll(/>([^<>]+)<|(?:placeholder|aria-label)="([^"]+)"/g)){
  const s=node||attr; if(s&&/[áčďéěíňóřšťúůýž]/i.test(s))assert.notEqual(tr(s),s)
 }
 for(const file of ['main','display','rooms','ui','report']){
  const code=readFileSync('game/'+file+'.js','utf8');
  for(const [,s] of code.matchAll(/tr\('([^']+)'\)/g))assert.notEqual(tr(s),s)
 }
});

test('Direct language links override the local preference for this visit',async()=>{
 const {initialLanguage}=await import('../game/language.js');
 assert.equal(initialLanguage('?lang=en','cs'),'en');
 assert.equal(initialLanguage('?v=1&lang=cs','en'),'cs');
 assert.equal(initialLanguage('?lang=other','en'),'en');
 assert.equal(initialLanguage(''),'cs')
});
