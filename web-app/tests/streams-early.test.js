'use strict';
// Asking for streams: AIOStreams first, the others only when it gives nothing or is slow; early answers shared.
const vm=require('vm'),fs=require('fs'),assert=require('assert');let now=1e12,seq=0,timers=new Map(),calls=[],answer={},storage={};
class D extends Date{static now(){return now;}}
function X(){this.open=(m,u)=>{this.url=u;};this.send=()=>{const host=/\/\/([a-z]+)\./.exec(this.url)[1]+(this.url.includes('/subtitles/')?'-subs':'');calls.push(host);const a=answer[host]||[100,[]];timers.set(++seq,{at:now+a[0],fn:()=>{if(this.gone)return;if(a[1]===null)return this.onerror();this.status=200;this.responseText=JSON.stringify(this.url.includes('/subtitles/')?{subtitles:a[1]}:this.url.endsWith('manifest.json')?a[1]:{streams:a[1]});this.onload();}});};this.abort=()=>{this.gone=true;};}
const window={},scope={window,Date:D,XMLHttpRequest:X,document:{createElement(){let u;return{set href(s){u=new URL(s);},get href(){return u.href;},get protocol(){return u.protocol;},get hostname(){return u.hostname;},get username(){return '';},get password(){return '';}};}},localStorage:{getItem:k=>storage[k],setItem:(k,s)=>storage[k]=s},setTimeout(f,n){timers.set(++seq,{at:now+n,fn:f});return seq;},clearTimeout(i){timers.delete(i);}};
vm.createContext(scope);for(const n of['best','core','media'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),scope);const m=window.StremoninoMedia;
function wait(ms){for(const end=now+ms;now<end;){now+=50;[...timers].forEach(([i,t])=>{if(t.at<=now&&timers.delete(i))t.fn();});}}
const add=(name,host,res)=>({transportUrl:'https://'+host+'.test/manifest.json',manifest:{name,resources:res,types:['movie'],idPrefixes:['tt']}}),S=(n)=>[{name:'1080p',description:n+' 5 GB',url:'https://cdn.test/'+n}];
m.syncAccountAddons([add('Torrentio','torrentio',['stream']),add('AIOStreams (Stick)','aio',['stream']),add('Subs','subs',['subtitles'])]);
const ctx={id:'tt1',type:'movie'};let log=[];const go=c=>m.resolve(c,r=>log.push(['done',now]),r=>log.push([r.streamsIn?'in':'some',now]));
answer={aio:[2000,S('a')],torrentio:[300,S('t')],'subs-subs':[7000,[]]};let t=now;go(ctx);wait(2500);assert.deepEqual(calls,['aio','subs-subs']);assert.equal(log[0][0],'in');assert(log[0][1]-t<2100);wait(6000);assert.equal(log[1][0],'done');
// Asked again within 90 seconds: the same answers, at once, with no more asking.
log=[];go(ctx);assert.equal(log[0][0],'done');assert.equal(calls.length,2);wait(95000);log=[];go(ctx);assert.equal(calls.length,4);wait(9000);
// Early: play joins the round already under way.
calls=[];log=[];const c2={id:'tt2',type:'movie'};let ready=0;m.early(c2,()=>{ready=now;});wait(1500);t=now;go(c2);wait(600);assert.equal(log[0][0],'in');assert(log[0][1]-t<=600);assert.equal(ready,log[0][1]);assert.equal(calls.length,2);wait(9000);
// Nothing from AIOStreams: the others are asked. A slow one: they're asked after six seconds.
calls=[];log=[];answer.aio=[1000,[]];go({id:'tt3',type:'movie'});wait(1500);assert.deepEqual(calls,['aio','subs-subs','torrentio']);assert(log.some(x=>x[0]==='in'));wait(9000);
// For ten minutes after, the others are asked straight away; then AIOStreams first again.
calls=[];log=[];answer.aio=[1000,S('a')];go({id:'tt31',type:'movie'});wait(9000);assert(!calls.includes('aio')&&calls.includes('torrentio'));wait(600000);
calls=[];log=[];answer.aio=[9000,S('a')];t=now;go({id:'tt4',type:'movie'});wait(7000);assert(calls.includes('torrentio'));assert.equal(log[0][0],'some');wait(4000);assert.equal(log[log.length-1][0],'done');
// Leaving stops it, unless it was asked early; one that failed isn't reused.
calls=[];log=[];const stop=go({id:'tt5',type:'movie'});stop();wait(12000);assert.equal(log.length,0);answer.aio=[100,null];answer.torrentio=[100,null];go({id:'tt6',type:'movie'});wait(9000);const n=calls.length;go({id:'tt6',type:'movie'});assert(calls.length>n);
// A subtitle add-on that takes 25 seconds is still heard; the streams don't wait for it.
{answer={aio:[500,S('a')],torrentio:[300,S('t')],'subs-subs':[25000,[{lang:'eng',url:'https://s.test/1.srt'}]]};wait(700000);let at=0,late=0;t=now;m.streams({id:'tt8',type:'movie'},()=>{at=now;});m.resolve({id:'tt8',type:'movie'},r=>{late=r.subtitles.length;});wait(1000);assert(at&&at-t<=600);wait(26000);assert.equal(late,1);}
console.log('asking early: ok');
