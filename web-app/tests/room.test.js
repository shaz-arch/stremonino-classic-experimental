'use strict';
// Room for the film: on by itself on a TV, or once one has been closed mid-film; lighter copies after that; what's kept.
const vm=require('vm'),fs=require('fs'),assert=require('assert');
function app(ua,store={}){const s={navigator:{userAgent:ua},Date,setTimeout(){},document:{getElementById:()=>null,querySelector:()=>null},localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=v;}},window:{sessionStorage:{d:{},getItem(k){return this.d[k]||null;},setItem(k,v){this.d[k]=v;},removeItem(k){delete this.d[k];}},location:{n:0,reload(){this.n++;}}}};s.window.document=s.document;s.window.navigator=s.navigator;vm.createContext(s);for(const n of ['best','core','queue','room'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),s);return s.window;}
const TV='Mozilla/5.0 (Linux; Andr0id 9; VIDAA) Chrome/88 VIDAA/6.0(Hisense;SmartTV;50A7100)',PC='Mozilla/5.0 (X11; Linux x86_64) Chrome/140';
let w=app(TV);assert(w.StremoninoRoom.on());w=app(PC);assert(!w.StremoninoRoom.on());w.StremoninoRoom.clear();assert(!w.StremoninoRoom.cleared());
const c=w.StremoninoCore,S=(gb)=>({url:'u'+gb,name:'1080p',desc:'Film 1080p WEB-DL H.264 '+gb+' GB',quality:1080,bytes:gb*1073741824,provider:'x'}),two=[S(10.5),S(6)];
const before=c.rank(two,null,120)[0].url;c.closed(true);assert(w.StremoninoRoom.on());assert.equal(before,'u10.5');assert.equal(c.rank([S(16),S(6)],null,120)[0].url,'u6');
c.cycle('room');c.cycle('room');assert.equal(c.get('room'),'Off');assert(!w.StremoninoRoom.on());c.cycle('room');
const Q=w.StremoninoQueue,r=(id,b)=>({_id:id,type:'other',name:JSON.stringify(b)});Q.set([r('stremiolite:settings',{subLang:1}),r('stremiolite:moments',[{id:'tt1@5000',type:'',name:'x',year:''}]),r('stremiolite:next',[{id:'tt2',type:'movie',name:'N',year:''}]),{_id:'tt5',type:'movie',name:'M',state:{}}]);
w.StremoninoRoom.clear();assert(w.StremoninoRoom.cleared()&&Q.ready());assert.equal(Q.settings().subLang,1);assert.equal(Q.moments('tt1').length,1);assert(!Q.known('tt5')&&!Q.known('stremiolite:next'));
w.StremoninoRoom.back({id:'tt5',type:'movie',name:'M'},'hi');assert.equal(w.location.n,1);assert.equal(w.StremoninoRoom.left().m.id,'tt5');assert.equal(w.StremoninoRoom.left(),null);
console.log('PASS: room for the film');
