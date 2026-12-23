'use strict';
// Playing, without a browser: Play best and its fallbacks, your place, moving, the next episode.
const vm=require('vm'),fs=require('fs'),assert=require('assert');
const nodes={},storage={},writes=[],edits=[],timers=new Map();let seq=0,now=1e12;
function node(){const n={hidden:false,style:{setProperty(){}},className:'',classList:{remove(){},add(){}},children:[],handlers:{},attrs:{},offsetTop:0,offsetHeight:10,clientHeight:100,scrollTop:0,scrollHeight:100,
 appendChild(x){this.children.push(x);x.parentNode=this;return x;},addEventListener(k,fn){(this.handlers[k]=this.handlers[k]||[]).push(fn);},fire(k){(this.handlers[k]||[]).forEach(f=>f({}));},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k]===undefined?null:this.attrs[k];},removeAttribute(k){delete this[k];},click(){this.onclick();},focus(){if(this.onfocus)this.onfocus();},play(){this.paused=false;},pause(){this.paused=true;},load(){},contains(){return false;},getBoundingClientRect(){return {left:0,width:100};}};
 let text='';Object.defineProperty(n,'textContent',{get:()=>text,set(v){text=String(v);n.children=[];}});return n;}
const el=k=>nodes[k]||(nodes[k]=node()),keys=[];
const document={body:node(),documentElement:node(),getElementById:el,querySelector:el,querySelectorAll:()=>[],createElement:node,createElementNS:node,addEventListener(k,f){if(k==='keydown')keys.push(f);}};
class D extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
const window={addEventListener(){},screen:{height:720},innerHeight:720,StremoninoAccount:{state:()=>({connected:true}),edit(op,t,v,done){edits.push([op,v]);done(null);},libraryChange:(ctx,action,h,done)=>{writes.push([ctx.id,action,h.position,h.completed]);done(null);}}};
const scope={window,document,Date:D,localStorage:{getItem:k=>storage[k],setItem:(k,s)=>storage[k]=s},requestAnimationFrame(){},setInterval(fn,n){timers.set(++seq,{fn,n,every:true});return seq;},clearInterval(i){timers.delete(i);},setTimeout(fn,n){timers.set(++seq,{fn,n:n||0,at:now+(n||0)});return seq;},clearTimeout(i){timers.delete(i);}};
vm.createContext(scope);
window.StremoninoQueue={ready:()=>true,moments:()=>[],clock:ms=>String(ms/1000)};window.StremoninoCatalogue={progress:()=>[],libraryState:()=>'ready'};window.StremoninoSkips={find:(id,cb)=>cb(segs),at:(s,t)=>s.find(x=>x.kind==='intro'&&t>=x.start&&t<x.end-1)||null,credits:s=>(s.find(x=>x.kind==='credits')||{start:0}).start};let segs=[];
for(const n of ['best','core','media','kit','carry','player'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),scope);
const p=window.StremoninoPlayer,m=window.StremoninoMedia,v=el('playerVideo'),c=window.StremoninoCore;v.duration=NaN;v.currentTime=0;
const film={id:'tt1234567',type:'movie',metaId:'tt1234567',title:'Test'};let streams=[720,1080,2160],count=0;
m.resolve=(ctx,done)=>{count++;done({streams:streams.map(q=>({provider:'demo',desc:'',quality:q,url:ctx.id+'/'+q,name:String(q)})),subtitles:[],errors:[],matched:1,unsupported:0,count:1});return ()=>{};};
const press=(k,repeat)=>keys.forEach(f=>f({keyCode:k,repeat,preventDefault(){this.defaultPrevented=true;}}));
/** Time passing: due timeouts, and the player's half-second tick. */
function wait(ms){for(let end=now+ms;now<end;){now+=500;[...timers].forEach(([i,t])=>{if(!timers.has(i))return;if(t.every){if(t.n===500)t.fn();}else if(t.at<=now){timers.delete(i);t.fn();}});}}
function error(){v.error={code:4};v.fire('error');v.error=null;}
function playing(at,of){v.duration=of||3600;v.currentTime=at;v.paused=false;v.ended=false;v.readyState=4;v.fire('playing');}
function leave(){for(let i=0;i<5&&p.isOpen();i++)press(461);assert(!p.isOpen());}
/** Opened, and the lights-down count over. */
function go(...a){p.open(...a);if(a[3])wait(3500);}
// The count: the film loads behind it and plays when it's over; OK is as soon as it can, Back leaves, Down goes to the list.
p.open(film,null,null,true);assert.equal(v.src,film.id+'/2160');assert(v.paused!==false);wait(2000);assert(v.paused!==false);assert(!el('lights').hidden);assert.equal(el('lightsNumber').textContent,'1');press(461);assert(!p.isOpen());assert(el('lights').hidden);wait(4000);assert(!v.src&&!p.isOpen());
p.open(film,null,null,true);press(13,true);wait(500);assert(v.paused!==false);press(13);wait(500);assert.equal(v.paused,false);assert(!el('lights').hidden);playing(1);assert(el('lights').hidden);leave();
v.paused=true;p.open(film,null,null,true);wait(3500);assert.equal(v.paused,false);assert(!el('lights').hidden);wait(10000);assert.equal(el('lightsWord').textContent,'Nearly ready');assert.match(el('lightsLine').textContent,/Back to stop/);playing(1);assert(el('lights').hidden);leave();
v.paused=true;p.open(film,null,null,true);press(40);assert(el('lights').hidden);wait(4000);assert(!v.src);assert(v.paused);press(461);assert(!p.isOpen());
// Play best takes the best; one that won't play gives way to the next; then the list, with why.
go(film,null,null,true);assert.equal(v.src,film.id+'/2160');error();assert.equal(v.src,film.id+'/1080');error();assert.equal(v.src,film.id+'/720');error();assert(p.isOpen());assert.match(el('streamNote').textContent,/can't play that kind of file/);assert.equal(el('streamList').children.length,4);press(461);assert(!p.isOpen());assert.equal(writes.length,0);
// Your place is sent once it has played, and not when that's off. Back is pressed twice.
go(film,null,null,true);playing(20);press(461);assert(p.isOpen());press(461);assert(!p.isOpen());assert.deepEqual(writes,[[film.id,'progress',20,false]]);
window.StremoninoCarry.set(false);go(film,null,null,true);v.fire('loadedmetadata');assert.equal(v.currentTime,20);playing(30);leave();assert.equal(writes.length,1);assert.equal(storage['stremonino-web-autosync-v1'],'0');window.StremoninoCarry.set(true);writes.length=0;
// Moving: presses add up, it jumps when they stop, and Back returns to where it was.
go(film,null,null,true);playing(100);press(39);press(39);press(39);assert.equal(v.currentTime,100);wait(1000);assert.equal(v.currentTime,130);press(461);assert.equal(v.currentTime,100);
press(13);assert(v.paused);press(13);assert(!v.paused);press(38);press(38);press(39);wait(3000);assert.equal(v.currentTime,100);press(13);assert.equal(v.currentTime,110); // Up, Up: choosing a spot
for(let i=0;i<8;i++)press(13,i>0);assert.equal(edits.length,1);assert.equal(edits[0][1].at,110000); // OK held: a moment
leave();
// The next episode: only from the end, counting down when that's on, and Back stops it.
const one={...film,type:'series',id:'tt1:1:1',next:true,nextId:'tt1:1:2',nextEpisode:'S1 E2 · Two'},two={...one,id:'tt1:1:2',next:false},next=x=>{assert.equal(x.id,one.id);return two;};
go(one,null,next,true);playing(100);wait(1000);assert(el('pNext').hidden);v.currentTime=3580;wait(1000);assert(!el('pNext').hidden);assert.match(el('pNextLine').textContent,/OK plays it/);wait(20000);assert.equal(v.src,'tt1:1:1/2160');press(13);assert.equal(v.src,'tt1:1:2/2160');assert(m.find(one).completed);leave();
c.set('binge','Auto');m.clear();go(one,null,next,true);playing(3580);wait(1000);assert.match(el('pNextLine').textContent,/Starting in/);press(461);wait(20000);assert.equal(v.src,'tt1:1:1/2160');leave();
m.clear();go(one,null,next,true);playing(3580);wait(11000);assert.equal(v.src,'tt1:1:2/2160');playing(3590);v.ended=true;v.fire('ended');assert(!p.isOpen());assert(m.find(two).completed); // the last one: closes, watched
m.clear();go({...one,nextReleased:'2099-01-01'},null,next,true);playing(3580);wait(12000);assert.equal(v.src,'tt1:1:1/2160');assert(el('pNext').hidden);leave();
// Known credits start it sooner; an intro is skipped on OK, or by itself when that's on.
segs=[{kind:'intro',start:60,end:120},{kind:'credits',start:3000,end:-1}];m.clear();go(one,null,next,true);playing(70);wait(500);assert(!el('pSkip').hidden);press(13);assert.equal(v.currentTime,120);wait(500);assert(el('pSkip').hidden);v.currentTime=3001;wait(500);assert(!el('pNext').hidden);press(461);leave();
c.set('intros','On');m.clear();go(one,null,next,true);playing(70);wait(4000);assert.equal(v.currentTime,120);leave();
// A better resolution beats the one you watched last (the core's rule), and limits leave streams out with a reason.
c.set('intros','Off');segs=[];c.release('tt5',{provider:'demo',quality:1080,group:''});go({...film,id:'tt5',metaId:'tt5'},null,null,true);assert.equal(v.src,'tt5/2160');leave();
c.set('limit',720);go({...film,id:'tt6',metaId:'tt6'},null,null,true);assert.equal(v.src,'tt6/720');leave();streams=[2160];go({...film,id:'tt7',metaId:'tt7'},null,null,true);assert.match(el('streamNote').textContent,/left them all out/);leave();
assert.equal(c.summary({name:'AIO 1080p',desc:'Show.S01E01.1080p.WEB-DL.DDP5.1.H.264-GRP',quality:1080,bytes:4.5*1073741824}),'1080p  H.264 WEB-DL  DD+ 5.1  4.5 GB');
c.set('limit',0);assert(c.silent({name:'1080p BluRay DTS-HD',desc:''})&&!c.silent({name:'1080p DDP5.1',desc:''}));assert.equal(c.rank([{name:'2160p TrueHD',desc:'',quality:2160,url:'a'},{name:'1080p AAC',desc:'',quality:1080,url:'b'}])[0].url,'b');
// A slow add-on doesn't hold up one that has answered; what it adds later still counts.
let late;m.resolve=(ctx,done,progress)=>{const r={streams:[{provider:'a',desc:'',quality:1080,url:'fast',name:'1080'}],subtitles:[],errors:[],matched:2,unsupported:0,count:2};setImmediate(()=>0);late=()=>{r.streams.push({provider:'b',desc:'',quality:720,url:'slow',name:'720'});done(r);};scope.setTimeout(()=>progress(r),500);return ()=>{};};
p.open({...film,id:'tt8',metaId:'tt8'},null,null,true);wait(500);assert.notEqual(v.src,'fast');wait(1500);assert.equal(v.src,'fast');wait(2000);late();assert.equal(v.src,'fast');error();assert.equal(v.src,'slow');leave();
console.log('PASS: Play best and its fallbacks, your place, moving and undo, moments, next episode, credits, intros, remembered release and limits');

// Weight: a long film's huge copy gives way to one the TV can keep up with; the TV's own limit is remembered.
{const S=(q,gb,extra)=>({url:q+'-'+gb+(extra||''),name:q+'p '+(extra||''),desc:gb+' GB',quality:q,provider:'x'}),a=[S(2160,68,'REMUX'),S(1080,34,'REMUX'),S(1080,9),S(720,3)];
assert.equal(c.rank(a,null,190)[0].url,'1080-9');assert.equal(c.rank([S(2160,14),S(1080,8)],null,130)[0].quality,2160);assert.equal(c.minutes('3h 10m'),190);assert.equal(c.minutes('110 min'),110);assert.equal(c.minutes(''),0);
// It keeps stopping: Play best moves to a lighter copy by itself, from the same place, and learns.
m.clear();const keep=m.resolve;m.resolve=(ctx,done)=>{done({streams:[S(2160,19),S(1080,7),S(720,3)],subtitles:[],errors:[],matched:1,unsupported:0,count:1});return ()=>{};};
const long={...film,id:'tt555',metaId:'tt555',minutes:180};function run(s){for(let i=0;i<s*2;i++){v.currentTime+=0.5;wait(500);}}
go(long,null,null,true);const first=v.src;assert.equal(first,'2160-19');playing(600,10800);run(20);for(let i=0;i<4;i++){wait(3000);run(5);}
assert(!el('pSkip').hidden);assert.match(el('pSkip').textContent,/lighter copy/);press(461);run(12);assert.equal(v.src,first);leave(); // Back keeps it
go(long,null,null,true);playing(700,10800);run(20);for(let i=0;i<4;i++){wait(3000);run(5);}run(12);assert.equal(v.src,'1080-7');v.currentTime=0;v.fire('loadedmetadata');assert(v.currentTime>690);assert(c.ceiling()>0);leave();
assert.equal(c.rank([S(2160,19),S(1080,7)],null,180)[0].url,'1080-7');
// A dead stop: the same copy is opened again at the same place, and again an hour on.
go(long,null,null,true);playing(900,10800);run(20);const at=v.currentTime,src=v.src;v.load=()=>{v.loads=(v.loads||0)+1;};let n=v.loads||0;wait(26000);assert.equal(v.loads,n+1);assert.equal(v.src,src);v.currentTime=0;v.fire('loadedmetadata');assert(Math.abs(v.currentTime-at)<2);
playing(v.currentTime,10800);run(80);wait(26000);assert.equal(v.loads,n+2);assert.equal(v.src,src);leave();m.resolve=keep;}
// Dolby Vision gives way to a plain copy, even one played before; a scrambled picture is said once and that kind is avoided.
{const F=(n,q,gb)=>({url:n,name:q+'p '+n,desc:gb+' GB',quality:q,provider:'x',group:n}),dv=F('DV HDR HEVC BluRay',1080,7.5),hdr=F('HDR HEVC',1080,7),hevc=F('x265',1080,5),avc=F('H.264 WEB-DL',1080,6),sd=F('x264',720,3),all=[dv,hdr,hevc,avc,sd];
c.ceiling(60);assert.deepEqual(all.map(c.kind),['dv','hdr','hevc','','']);assert.equal(c.rank(all,null,128)[0].url,avc.url);assert.equal(c.rank([dv,avc],{provider:'x',group:dv.group,quality:1080},128)[0].url,avc.url);assert.equal(c.rank([dv,sd],null,128)[0].url,sd.url);
m.clear();const keep=m.resolve;m.resolve=(ctx,done)=>{done({streams:[dv,hdr],subtitles:[],errors:[],matched:1,unsupported:0,count:1});return ()=>{};};
const f2={...film,id:'tt777',metaId:'tt777',minutes:128};go(f2,null,null,true);assert.equal(v.src,hdr.url);playing(166,7675);press(40);press(40);const row=el('pPanel').children.find(x=>x.children&&x.children.some(y=>/broken up/.test(y.textContent)));assert(row);row.onclick();
assert.equal(v.src,dv.url);assert.equal(c.video().hdr,'no');v.currentTime=0;v.fire('loadedmetadata');assert(Math.abs(v.currentTime-166)<2);leave();
assert(c.breaks(dv)&&c.breaks(hdr)&&!c.breaks(hevc)&&!c.breaks(avc));
// The picture test's answers: a pass lifts the doubt, a fail covers the harder ones, 4K stands on its own.
c.video({hevc:'yes',ten:'yes',hdr:'yes',dv:'yes','hevc-4k':'yes','hdr-4k':'no'});assert.equal(c.verdict('dv-4k'),'no');assert.equal(c.verdict('ten-4k'),'');assert(!c.breaks(dv));assert.equal(c.rank([dv,sd],null,128)[0].url,dv.url);assert.equal(c.sees(F('DV HEVC',1080,7)),'');
assert(c.breaks(F('HDR HEVC big',2160,20)));assert.equal(c.rank([F('HDR HEVC big',2160,14),avc],null,128)[0].url,avc.url);assert.equal(c.rank([F('HEVC big',2160,14),avc],null,128)[0].quality,2160);
assert.equal(c.kind(F('AV1 HDR 10bit',1080,4)),'av1');c.video({hevc:'no'});assert(c.breaks(hdr)&&c.breaks(dv)&&!c.breaks(avc)&&!c.breaks(F('AV1',1080,4)));c.video({});assert(!c.breaks(dv));m.resolve=keep;}
// A placeholder clip (a minute long) gives way to the next; a stream named as another episode is passed over.
{scope.XMLHttpRequest=function(){this.open=this.send=this.abort=()=>{};};c.video({});m.clear();const keep=m.resolve,mk=(u,n)=>({url:u,name:'1080p',desc:n+' 1080p WEB-DL H.264 2 GB',quality:1080,provider:'x',group:''});let list=[mk('wrong','Show.S01E03'),mk('clip','Show.S01E02'),mk('good','Show.S01E01-E02')];
m.resolve=(ctx,done)=>{done({streams:list,subtitles:[{url:'https://s.test/a.srt',lang:'eng',provider:'One'},{url:'https://s.test/b.srt',lang:'eng',provider:'Two'},{url:'https://s.test/f.srt',lang:'fre',provider:'Two'}],errors:[],matched:1,unsupported:0,count:1});return ()=>{};};
const ep={...film,id:'tt88:1:2',metaId:'tt88',type:'series',minutes:45};go(ep,null,null,true);assert.equal(v.src,'clip');v.duration=60;v.fire('loadedmetadata');assert.equal(v.src,'good');v.duration=2700;v.fire('loadedmetadata');wait(500);playing(30,2700);assert.equal(v.src,'good');
// Subtitles picked for a show: kept for its next episode, from the same add-on; or off; or the video's own.
press(40);press(40);const row=t=>el('pPanel').children.find(x=>x.children&&x.children.some(y=>t.test(y.textContent)));row(/French/).onclick();assert.deepEqual([c.subtitles('tt88').v,c.subtitles('tt88').a],['French','Two']);row(/English.*Two/).onclick();assert.equal(c.subtitles('tt88').a,'Two');leave();
go({...ep,id:'tt88:1:1'},null,null,true);playing(30,2700);press(40);press(40);assert(row(/English.*Two/).children[0].className.includes('on'));row(/^off$/).onclick();assert.equal(c.subtitles('tt88').v,'Off');leave();
go({...ep,id:'tt88:1:1'},null,null,true);playing(30,2700);press(40);press(40);assert(row(/^off$/).children[0].className.includes('on'));leave();c.subtitles('tt88',null);assert.equal(c.subtitles('tt88'),null);
// Only a short one: refused once with the reason, then played if you pick it again yourself.
list=[mk('short','Show.S01E02')];go(ep,null,null,true);v.duration=60;v.fire('loadedmetadata');assert(!v.src||v.src!=='short');const pick=el('streamList').children.find(x=>x.children&&x.children.some(y=>/placeholder/.test(y.textContent)));assert(pick);pick.onclick();v.duration=60;v.fire('loadedmetadata');assert.equal(v.src,'short');leave();m.resolve=keep;}
console.log('keeping up: ok');
