'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const timerQueue=[],requests=[];let imports=0,clears=0;
let nextPoll={result:{authKey:'TEST_SESSION'}};
let createReply={result:{code:'TEST123',link:'https://link.stremio.com/TEST123'}};
const context={window:{StremoninoMedia:{syncAccountAddons:a=>{imports++;assert.equal(a.length,1);return {imported:1}},clearAccountAddons:()=>clears++}},setTimeout:fn=>{timerQueue.push(fn);return fn},clearTimeout:fn=>{let i=timerQueue.indexOf(fn);if(i>=0)timerQueue.splice(i,1)},XMLHttpRequest:function(){
 this.open=(method,url)=>{this.method=method;this.url=url};this.setRequestHeader=()=>{};this.send=body=>{requests.push([this.method,this.url,body]);setImmediate(()=>{if(this.aborted)return;this.status=200;let d;if(this.url.includes('/create?'))d=createReply;else if(this.url.includes('/read?'))d=nextPoll;else {assert.equal(this.url,'https://api.strem.io/api/addonCollectionGet');assert.equal(JSON.parse(body).authKey,'TEST_SESSION');d={result:{addons:[{}]}}}this.responseText=JSON.stringify(d);this.onload()})};this.abort=()=>{this.aborted=true}
}};
vm.createContext(context);['qr','account'].forEach(f=>vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),context));
const account=context.window.StremoninoAccount;
let black=0,white=0;const canvas={getContext:()=>({set fillStyle(v){this.c=v},fillRect(){if(this.c==='#000')black++;else white++}})};
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
let result,shown=false;account.pair((url,code)=>{assert.equal(code,'TEST123');assert.equal(url,'https://link.stremio.com/TEST123');assert(context.window.StremoninoQR(canvas,url)>20);assert(black>100&&white===1);shown=true},(e,s)=>{assert.ifError(e);result=s});await flush();assert(shown);assert(account.state().pairing);
nextPoll={result:null};timerQueue.shift()();await flush();assert(account.state().pairing);assert.equal(imports,0);
nextPoll={result:{authKey:'TEST_SESSION'}};timerQueue.shift()();await flush();await flush();assert(account.state().connected);assert.equal(imports,1);assert.equal(result.imported,1);assert(!account.state().pairing);assert(requests.every(x=>!x[1].includes('TEST_SESSION')));
account.disconnect();assert(!account.state().connected);assert(clears>0);
account.pair(()=>{},()=>{throw Error('Cancelled callback')});await flush();account.cancelPair();assert(!account.state().pairing);assert.equal(timerQueue.length,0);
createReply={result:{code:'BAD123',link:'https://evil.example/QR'}};let err;account.pair(()=>{throw Error('unsafe link accepted')},e=>err=e);await flush();assert(err);assert(!account.state().pairing);
console.log('PASS: QR rendering, trusted URL check, pairing/pending poll, authorised session, add-on import, cancellation and unsafe-link rejection');
})().catch(e=>{console.error(e);process.exitCode=1});
